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
 */

export async function GET(request: NextRequest) {
  const auth = await requireCoach(request);
  if (auth instanceof Response) return auth;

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
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
  }

  const payload = await buildCoachWidgets(clientId);
  return NextResponse.json(payload);
}
