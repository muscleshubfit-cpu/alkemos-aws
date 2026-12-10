import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { requireUser, authRequired } from "@/lib/auth-server";
import { isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { getLimits, type MembershipTier } from "@/lib/memberships";
import { savedWorkoutPlanBodySchema } from "@/lib/validation/schemas";

/**
 * POST /api/tools/save-workout-plan
 *
 * Saves a workout plan from the Workout Planner tool
 * (RESOURCES-UNIFY-INPLACE-USE 2026-12-11) — the exact
 * /api/tools/save-meal-plan twin over the workout_plans table
 * (migration 0146).
 *
 * Enforces membership limits (the meal planner's values mirrored to the
 * training domain — no new economics):
 *   Free: 1 plan, Premium: 10, Pro: 50, Coaching: 50
 * Staff (coach/admin) are UNLIMITED — owner decree 2026-09-01:
 * «الادمن بلا حدود في كل وظائف الموقع».
 *
 * Body:
 *   {
 *     title?: string,
 *     plan_data: {
 *       days: Array<{
 *         name: string,
 *         items: Array<{ name, exerciseSlug, sets, reps }>
 *       }>
 *     }
 *   }
 *
 * The body passes the central zod gate FIRST (title ≤200 chars,
 * plan_data ≤32KB — the savedMealPlanBodySchema twin), then the route
 * walks days/items structurally (the legacy meal-plan contract style:
 * days without items are legal and stored) and computes the honest
 * aggregates (day_count / total_sets / total_exercises — nothing
 * invented, no nutrition ever derived here).
 */
export async function POST(request: NextRequest) {
  if (!authRequired) {
    return NextResponse.json({ ok: true, demo: true });
  }

  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;

  const body = await request.json().catch(() => ({}));
  const parsed = savedWorkoutPlanBodySchema.safeParse(body);
  if (!parsed.success) {
    // Legacy response preserved verbatim (the meal-plan compat law):
    const raw = (body ?? {}) as { plan_data?: { days?: unknown } };
    if (!raw.plan_data || !Array.isArray(raw.plan_data?.days)) {
      return NextResponse.json(
        { error: "Missing plan_data.days" },
        { status: 400 },
      );
    }
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid request" },
      { status: 400 },
    );
  }
  const { title, plan_data } = parsed.data as {
    title?: string;
    plan_data: { days?: unknown } & Record<string, unknown>;
  };

  if (!plan_data || !Array.isArray(plan_data.days)) {
    return NextResponse.json(
      { error: "Missing plan_data.days" },
      { status: 400 },
    );
  }

  // Validate structure + cap day count by tier (the meal-plan law).
  const tier: MembershipTier = auth.membership_tier;
  const limits = getLimits(tier);
  const maxDays = limits.workoutPlannerMaxDays;
  const maxSaved = limits.workoutPlannerMaxSaved;
  const unlimited = auth.is_staff === true;

  if (!unlimited && maxDays !== null && plan_data.days.length > maxDays) {
    return NextResponse.json(
      {
        error: "Too many days",
        limit: maxDays,
        current: plan_data.days.length,
        message: `Your ${tier} plan allows up to ${maxDays} days per plan.`,
      },
      { status: 403 },
    );
  }

  // Compute the honest aggregates — sets/exercises counts only.
  let totalSets = 0;
  let totalExercises = 0;
  for (const day of plan_data.days) {
    if (!Array.isArray(day.items)) continue;
    for (const item of day.items) {
      totalExercises += 1;
      totalSets += Math.max(0, Math.round(Number(item.sets) || 0));
    }
  }

  if (!isSupabaseAdminConfigured) {
    return NextResponse.json({ error: "Server not configured" }, { status: 500 });
  }
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // Count current plans for this user (the saved-cap gate).
  //
  // FAIL-CLOSED (corrective review 2026-12-11, owner order «نفّذ مراجعة
  // تصحيحية نهائية»): the count query's error is NO LONGER ignored.
  // Comparing with the meal-plan twin exposed the shared defect — a failed
  // count returned `null`, which `(count || 0)` silently read as ZERO, so
  // the save proceeded WITHOUT a verified cap. The law now: when the count
  // cannot be read, the limit cannot be verified — refuse the save (503)
  // instead of guessing. Staff (unlimited) are untouched: their cap needs
  // no verification, so a count failure never blocks them (the 2026-09-01
  // owner decree «الادمن بلا حدود» keeps its exact meaning).
  const { count, error: countError } = await supabase
    .from("workout_plans")
    .select("*", { count: "exact", head: true })
    .eq("user_id", auth.id);

  if (countError && !unlimited && maxSaved !== null) {
    console.error(
      "[api/tools/save-workout-plan] Count query failed — refusing to save (limit unverifiable):",
      countError.message,
    );
    return NextResponse.json(
      {
        error: "Could not verify limit",
        message: "We could not verify your saved-plan limit. Please try again.",
      },
      { status: 503 },
    );
  }

  if (!unlimited && maxSaved !== null && (count || 0) >= maxSaved) {
    return NextResponse.json(
      {
        error: "Limit reached",
        limit: maxSaved,
        current: count,
        message: `You've reached your limit of ${maxSaved} saved workout plans. Upgrade your membership for more.`,
      },
      { status: 403 },
    );
  }

  const { data, error } = await supabase
    .from("workout_plans")
    .insert({
      user_id: auth.id,
      title: title || null,
      plan_data,
      day_count: plan_data.days.length,
      total_sets: totalSets,
      total_exercises: totalExercises,
    })
    .select("id, created_at")
    .single();

  if (error) {
    console.error("[api/tools/save-workout-plan] Insert failed:", error.message);
    return NextResponse.json({ error: "Could not save plan" }, { status: 500 });
  }

  return NextResponse.json({ ok: true, id: data.id, createdAt: data.created_at });
}
