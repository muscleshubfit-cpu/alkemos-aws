import { NextRequest, NextResponse } from "next/server";
import { requireUser } from "@/lib/auth-server";
import { isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { buildMemberProfile } from "@/lib/nutrition/member-profile";

/**
 * MY NUTRITION PROFILE — F5-هـ (owner order «نفّذ البند التالي غير المنفذ
 * حسب ترتيب الخطة المعتمدة في المستودع» — Wave-5 item 5, plan
 * docs/opencalory-integration-review-2026-11-28/04-PHASED-PLAN-AR.md
 * §F5-هـ: «صفحة ملخص غذائي بالملف (اتجاه · التزام · أطعمة متكررة ·
 * ملاحظات) تربط الخطة القادمة والمحادثة مع المدرب»).
 *
 * GET /api/my/nutrition-profile → MemberProfilePayload
 *
 * READ-ONLY BY DESIGN: no POST exists on this route (the profile is a
 * summary VIEW over the member's own logged data; the page links the
 * next plan and the coach chat — nothing is ever accepted, adjusted or
 * written from the profile surface).
 *
 * GATE (the F5-د member-surface law, verbatim): the SESSION IS THE ROW
 * OWNER — requireUser resolves the caller and the payload is built for
 * auth.id ALONE; NO client parameter exists on this route AT ALL (a
 * spoofed ?clientId=… is simply ignored — the session is the only
 * identity the core ever receives).
 *
 * The underlying tables' OWN RLS keeps the service-role read
 * member-scoped server-side (the F5-ج read posture: the reads run
 * only AFTER the session gate).
 *
 * MEASUREMENT (the F5-ج route law): every response carries a
 * Server-Timing header (auth / profile / total) — the route's own
 * processing, decomposed and permanently measurable at the edge.
 *
 * READ-FAILURE LAW (the F5-هـ review round 2026-12-03): a failed feed
 * read NEVER becomes a fake empty profile — buildMemberProfile throws
 * MemberProfileReadError on any failed read and this route answers a
 * SAFE 500 (the raw reasons stay in the server log; the response body
 * leaks nothing internal). The page's own error card with retry renders
 * on the non-ok status — the member is never shown fabricated
 * analytics from an outage.
 */

export async function GET(request: NextRequest) {
  const t0 = performance.now();
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const tAuth = performance.now();

  if (!isSupabaseAdminConfigured) {
    return NextResponse.json({ error: "Server not configured" }, { status: 500 });
  }

  // The session is the identity — a ?clientId=… parameter is IGNORED
  // (never read, never honored; the F5-د member-surface law).
  let payload;
  try {
    payload = await buildMemberProfile(auth.id);
  } catch (err) {
    // The read-failure law: the detail stays SERVER-SIDE (the log); the
    // response body carries a generic, non-leaking error only.
    console.error(
      "[nutrition-profile] read failure — answering 500, never fabricated analytics:",
      err instanceof Error ? err.message : err,
    );
    const tFail = performance.now();
    const timing = [
      `auth;dur=${Math.round(tAuth - t0)}`,
      `profile;dur=${Math.round(tFail - tAuth)}`,
      `total;dur=${Math.round(tFail - t0)}`,
    ].join(", ");
    return NextResponse.json(
      { error: "Nutrition profile temporarily unavailable" },
      { status: 500, headers: { "Server-Timing": timing } },
    );
  }
  const tProfile = performance.now();

  const timing = [
    `auth;dur=${Math.round(tAuth - t0)}`,
    `profile;dur=${Math.round(tProfile - tAuth)}`,
    `total;dur=${Math.round(tProfile - t0)}`,
  ].join(", ");
  return NextResponse.json(payload, { headers: { "Server-Timing": timing } });
}
