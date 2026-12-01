import { NextRequest, NextResponse } from "next/server";
import { requireCoach } from "@/lib/auth-server";
import { supabaseAdmin, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { buildWeeklyCard } from "@/lib/nutrition/weekly-card";

/**
 * COACH'S VIEW OF THE CLIENT'S WEEKLY CARD — F5-ب (plan 04 §F5-ب
 * acceptance criterion 3: «المدرب يرى نفس البطاقة بعميله»): the SAME
 * card, built by the SAME server core (buildWeeklyCard), rendered
 * read-only on the coach's client page — no separate math exists, and
 * the acceptance press stays the member's alone (no POST here, by
 * design; the coach surface never accepts on a client's behalf).
 *
 * GET /api/coach/weekly-adjustment?clientId=<uuid> → WeeklyCardPayload
 *
 * GATES (server-side, non-spoofable):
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

  const payload = await buildWeeklyCard(clientId);
  return NextResponse.json(payload);
}
