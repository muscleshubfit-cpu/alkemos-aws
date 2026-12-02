import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth-server";
import { supabaseAdmin, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { rateLimit } from "@/lib/rate-limit";
import {
  buildDataExport,
  memberExportFilename,
} from "@/lib/nutrition/data-export";

/**
 * MY DATA EXPORT — F5-د (Wave-5 item 4 — owner order 2026-12-02 «نفّذ
 * البند التالي غير المنفذ حسب ترتيب الخطة المعتمدة في المستودع»
 * [04-PHASED-PLAN-AR.md §F5-د «+ تصدير عضو لبياناته الخاصة»] —
 * review-fixes frame: owner order 2026-12-02 «راجع ونفّذ معالجة
 * الملاحظات المكتشفة في F5-د» (a failed DB read answers an honest
 * 502 JSON — NEVER a success file — remark 2).
 *
 * GET /api/my/export → the member's OWN data as ONE RFC-4180 CSV
 * (UTF-8 + BOM, CRLF): every food-diary row + every measurement, as
 * stored (the frozen history — never re-derived from any food table).
 *
 * Acceptance criterion 1 «التصدير بمالك الصف حصرًا + حد معدل طلبات»
 * (risk R11): the ONLY identity this route ever exports is the
 * session's own auth.uid() — there is NO client parameter and NO
 * bulk surface anywhere on this path (the builder takes exactly one
 * userId and eq-scopes every read to it), and the request is
 * rate-limited per member (10/hour). READ-ONLY: zero writes.
 */

const EXPORT_RATE_MAX = 10;
const EXPORT_RATE_WINDOW = 60 * 60 * 1000;

export async function GET(request: NextRequest) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;

  if (!isSupabaseAdminConfigured || !supabaseAdmin) {
    return NextResponse.json(
      {
        ok: false,
        code: "not_configured",
        error: "الخادم غير مهيأ للتصدير",
        errorEn: "The server is not configured for export",
      },
      { status: 503 },
    );
  }

  // criterion 1's second half — the rate limit (per member, fixed window)
  const rl = await rateLimit(`export:user:${auth.id}`, EXPORT_RATE_MAX, EXPORT_RATE_WINDOW);
  if (!rl.allowed) {
    return NextResponse.json(
      {
        ok: false,
        code: "rate_limited",
        error: "طلبات تصدير كثيرة — حاول لاحقًا",
        errorEn: "Too many export requests — try again later",
      },
      {
        status: 429,
        headers: { "Retry-After": String(Math.ceil((rl.resetAt - Date.now()) / 1000)) },
      },
    );
  }

  // review-fixes remark 2 — a failed DB read is an ERROR: the honest
  // 502 JSON below, NEVER a success file (a header-only "success"
  // CSV would claim «your export is empty» about data the server
  // could not even read — a lying export).
  try {
    const { csv, foodLogs, measurements } = await buildDataExport(auth.id);
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${memberExportFilename()}"`,
        "Cache-Control": "no-store",
        "X-Export-Rows": String(foodLogs + measurements),
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        code: "export_read_failed",
        error: "تعذّرت قراءة بيانات التصدير — لم يُنشَأ ملف",
        errorEn: "Export data could not be read — no file was created",
        detail: err instanceof Error ? err.message : "read error",
      },
      { status: 502 },
    );
  }
}
