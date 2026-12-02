import { NextRequest, NextResponse } from "next/server";
import { requireCoach } from "@/lib/auth-server";
import { supabaseAdmin, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { rateLimit } from "@/lib/rate-limit";
import {
  buildDataExport,
  clientExportFilename,
} from "@/lib/nutrition/data-export";

/**
 * COACH CLIENT DATA EXPORT — F5-د (Wave-5 item 4 — owner order
 * 2026-12-02 «نفّذ البند التالي غير المنفذ حسب ترتيب الخطة المعتمدة
 * في المستودع»
 * [04-PHASED-PLAN-AR.md §F5-د «تصدير CSV لبيانات العميل (يوميات +
 * قياسات) من سطح المدرب»] — review-fixes frame: owner order
 * 2026-12-02 «راجع ونفّذ معالجة الملاحظات المكتشفة في F5-د» (a
 * failed DB read answers an honest 502 JSON — NEVER a success file —
 * remark 2).
 *
 * GET /api/coach/export?clientId=<uuid> → the client's data as ONE
 * RFC-4180 CSV (UTF-8 + BOM, CRLF) — the SAME builder as the member's
 * own export (no separate math exists — the F5-б «same core» law),
 * reached only through the coach-over verification.
 *
 * GATES (server-side, non-spoofable — the F5-б/F5-г routes' exact
 * law, criterion 1 «التصدير بمالك الصف حصرًا» + risk R11):
 *   1. the caller is authenticated staff (requireCoach — admins pass);
 *   2. the caller is coach-over the client: an admin (the platform's
 *      is_coach_over definition — admins are coach-over-everyone) OR an
 *      assigned coach on coach_assignments. A coach over nobody's
 *      client gets the honest 404. The relation is verified
 *      service-side (the SQL function reads auth.uid(), which does
 *      not exist on the service-role client — so the membership is
 *      queried directly, mirroring the function's own definition);
 *   3. rate-limited per coach (30/hour — a coach exports several
 *      clients within a working hour);
 *   4. NO bulk/wildcard surface exists: one clientId per call, one
 *      owner per file — R11's «صفر تصدير جماعي للأدمن بلا سجل».
 *
 * READ-ONLY BY DESIGN: no POST exists on this route (an export must
 * never mutate data).
 */

const EXPORT_RATE_MAX = 30;
const EXPORT_RATE_WINDOW = 60 * 60 * 1000;

export async function GET(request: NextRequest) {
  const auth = await requireCoach(request);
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

  const clientId = request.nextUrl.searchParams.get("clientId") ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(clientId)) {
    return NextResponse.json(
      {
        ok: false,
        code: "bad_request",
        error: "طلب غير صالح",
        errorEn: "Bad request",
      },
      { status: 400 },
    );
  }

  // Gate 2 — coach-over verification (admin passes by definition).
  if (auth.role !== "admin") {
    const { data: assignment } = await supabaseAdmin
      .from("coach_assignments")
      .select("coach_id")
      .eq("client_id", clientId)
      .eq("coach_id", auth.id)
      .limit(1)
      .maybeSingle();
    if (!assignment?.coach_id) {
      // the honest 404 — a coach is never told about a client he is
      // not assigned to (the F5-б/F5-г routes' law)
      return NextResponse.json(
        {
          ok: false,
          code: "not_found",
          error: "غير موجود",
          errorEn: "Not found",
        },
        { status: 404 },
      );
    }
  }

  // Gate 3 — the rate limit (per coach)
  const rl = await rateLimit(`export:coach:${auth.id}`, EXPORT_RATE_MAX, EXPORT_RATE_WINDOW);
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
    const { csv, foodLogs, measurements } = await buildDataExport(clientId);
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${clientExportFilename()}"`,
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
