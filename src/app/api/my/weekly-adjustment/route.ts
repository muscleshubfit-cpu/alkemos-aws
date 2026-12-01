import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth-server";
import { supabaseAdmin, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import {
  buildWeeklyCard,
  acceptWeeklyAdjustment,
} from "@/lib/nutrition/weekly-card";

/**
 * MY WEEKLY ADJUSTMENT CARD — F5-ب (Wave-5 item 2 of the approved plan
 * docs/opencalory-integration-review-2026-11-28/ — owner order
 * 2026-12-01/02 «انتقل إلى البند التالي F5-ب (البطاقة الأسبوعية)… نفّذه
 * كاملاً»).
 *
 * GET  /api/my/weekly-adjustment → WeeklyCardPayload (the read-only
 *      card: the effective target, the calibration counters, the FULL
 *      WeeklyAdjustmentOutcome, the supervision flag, the timing gate).
 *      ZERO writes on this path — nothing anywhere auto-applies.
 *
 * POST /api/my/weekly-adjustment → the member's EXPLICIT acceptance
 *      press (plan 04 §F5-ب criterion 1). The body is EMPTY by design
 *      (the server-side-truth law): everything is recomputed at the
 *      moment of the press, the safety law (below 800 kcal → never
 *      adoptable without specialist supervision) and the once-a-week
 *      timing gate are enforced server-side, and the audit row lands
 *      through the atomic accept_weekly_adjustment RPC (0143).
 *
 * The honest refusals (bilingual, never hidden): no_targets ·
 * not_feasible · supervision_required (403) · weekly_locked (429) ·
 * not_configured (503) · rpc_error (502).
 */

export async function GET(request: NextRequest) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;

  if (!isSupabaseAdminConfigured || !supabaseAdmin) {
    return NextResponse.json({ error: "Server not configured" }, { status: 500 });
  }

  const payload = await buildWeeklyCard(auth.id);
  return NextResponse.json(payload);
}

export async function POST(request: NextRequest) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;

  if (!isSupabaseAdminConfigured || !supabaseAdmin) {
    return NextResponse.json(
      {
        ok: false,
        code: "not_configured",
        error: "الخادم غير مهيأ لتسجيل التعديلات",
        errorEn: "The server is not configured to record adjustments",
      },
      { status: 503 },
    );
  }

  const result = await acceptWeeklyAdjustment(auth.id);
  if (result.ok) {
    return NextResponse.json(result);
  }
  const status =
    result.code === "supervision_required"
      ? 403
      : result.code === "weekly_locked"
        ? 429
        : result.code === "rpc_error"
          ? 502
          : 409;
  return NextResponse.json(result, { status });
}
