import { NextRequest, NextResponse } from "next/server";
import { requireCoach } from "@/lib/auth-server";
import { supabaseAdmin, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { buildCoachWidgets } from "@/lib/nutrition/coach-widgets";

/**
 * COACH'S CLIENT ANALYTICS WIDGETS — F5-ج (plan 04 §F5-ج «ودجات داخل
 * /coach القائم… قراءة فقط عبر is_coach_over»): the read-only
 * adherence / weight-trend / calorie-bank / micros panel for the
 * coach's client, built by the same server core for every caller
 * (no separate math exists), rendered on the coach's client page.
 *
 * GET /api/coach/widgets?clientId=<uuid> → CoachWidgetsPayload
 *
 * READ-ONLY BY DESIGN: no POST exists on this route (the widgets are
 * a view over the client's own logged data; nothing is ever accepted,
 * adjusted or written from the coach surface — criterion «قراءة فقط»).
 *
 * GATES (server-side, non-spoofable — the F5-ب route's exact law):
 *   1. the caller is authenticated staff (requireCoach — admins pass);
 *   2. the caller is coach-over the client: an admin (the platform's
 *      is_coach_over definition — admins are coach-over-everyone) OR an
 *      assigned coach on coach_assignments. The relation is verified
 *      service-side (the SQL function reads auth.uid(), which does not
 *      exist on the service-role client — so the same membership is
 *      queried directly, mirroring the function's own definition).
 *      A coach over nobody's client gets the honest 404.
 *
 * MEASUREMENT (the F5-ج review round, owner order 2026-12-02 «تحقيق شرط
 * الأداء الأصلي ≤500ms بقياس حقيقي موثق»): every response carries a
 * Server-Timing header (the F1-أ precedent — a permanent, standard,
 * consumer-ignored measurement surface) decomposing the route's OWN
 * processing — auth / gate / widgets / total — so the plan's criterion
 * 3 «تحميل اللوحة ≤500ms» is measured LIVE on production by the
 * committed battery (scripts/coach-widgets-live-verify-f5g.py): the
 * code's own processing (the total metric) is the criterion's real
 * measured value, and the wall clock from any measurement POINT is
 * additionally reported with its honest network decomposition.
 */

export async function GET(request: NextRequest) {
  const t0 = performance.now();
  const auth = await requireCoach(request);
  if (auth instanceof Response) return auth;
  const tAuth = performance.now();

  if (!isSupabaseAdminConfigured || !supabaseAdmin) {
    return NextResponse.json({ error: "Server not configured" }, { status: 500 });
  }

  const clientId = request.nextUrl.searchParams.get("clientId") ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(clientId)) {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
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
      // the honest 404 — carrying the auth+gate decomposition (the
      // live battery measures THIS route's own auth floor on it)
      return NextResponse.json(
        { error: "Not found" },
        {
          status: 404,
          headers: {
            "Server-Timing": [
              `auth;dur=${Math.round(tAuth - t0)}`,
              `gate;dur=${Math.round(performance.now() - tAuth)}`,
              `total;dur=${Math.round(performance.now() - t0)}`,
            ].join(", "),
          },
        },
      );
    }
  }
  const tGate = performance.now();

  const payload = await buildCoachWidgets(clientId);
  const tWidgets = performance.now();

  // Server-Timing (criterion 3's REAL live measurement surface — the
  // F1-أ law): the route's own processing, decomposed and permanently
  // measurable at the edge. total = the panel's server-side load time.
  const timing = [
    `auth;dur=${Math.round(tAuth - t0)}`,
    `gate;dur=${Math.round(tGate - tAuth)}`,
    `widgets;dur=${Math.round(tWidgets - tGate)}`,
    `total;dur=${Math.round(tWidgets - t0)}`,
  ].join(", ");
  return NextResponse.json(payload, { headers: { "Server-Timing": timing } });
}
