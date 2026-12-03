/**
 * MEMBER NUTRITION PROFILE SERVER CORE — F5-هـ (Wave-5 item 5 — owner
 * order «نفّذ البند التالي غير المنفذ حسب ترتيب الخطة المعتمدة في
 * المستودع: docs/opencalory-integration-review-2026-11-28/»
 * [04-PHASED-PLAN-AR.md §F5-هـ]): «صفحة ملخص غذائي بالملف (اتجاه ·
 * التزام · أطعمة متكررة · ملاحظات) تربط الخطة القادمة والمحادثة مع
 * المدرب — مع تغذية F4-هـ».
 *
 * Runs ONLY in server contexts: the member's own profile route (GET —
 * read-only by design; the page links the next plan and the coach chat,
 * it never writes anything).
 *
 * LAWS RIDING THIS MODULE:
 *   - NO SEPARATE MATH (the F5-ب «same core» law, applied to the whole
 *     Wave-5 family): the trend is the F5-أ engine's OWN series
 *     (computeAdaptiveTdee + weightTrendFromEngine — the F5-ج widget's
 *     exact calls), the adherence is the F5-ج window math
 *     (windowDaysFromRows), the target rides the F5-ب ladder verbatim
 *     (fetchMemberTargets — rung 0 adjustment → plan → questionnaire)
 *     and the frequent foods group on the F2-أ frequentItems law
 *     (the row's own frozen name, extended to the profile's wider
 *     window by the shared pure function).
 *   - no_targets → the honest guidance state (the F5-ب §2-8 / F5-ج
 *     precedent: the target is the bar — the profile's analytical
 *     sections are not computed without one; the route answers the
 *     payload with everything analytical null and the page renders
 *     the guidance card instead of partial numbers).
 *   - READ-ONLY: ZERO writes of ANY kind on this path (the diary's
 *     rows are the member's own record — this module only reads; the
 *     canary pins it with a behavioral write-recorder).
 *   - FAIL-CLOSED READS (the F5-هـ review round 2026-12-04): a Supabase
 *     read failure is NEVER silently converted to empty data. The
 *     feeds answer a discriminated result ({ok:true,rows} |
 *     {ok:false,reason}) and the target ladder rides its new read-health
 * bit (fetchMemberTargetsDetailed), so "no data exists" and "the query
 *     failed" are told apart: a failed feed read (or an indeterminate
 *     null ladder) throws MemberProfileReadError — the route answers a
 *     safe 500 and the page renders its error card with retry, NEVER
 *     fabricated analytics (an empty trend/adherence/frequent-foods from
 *     an outage would be exactly that fabrication).
 *   - The feeds are the SAME two tables the F5-ج widgets read
 *     (progress_entries weight rows + food_logs rows — the F5-أ
 *     row-adapter law), extended with the row's own name/name_ar/grams
 *     slice for the frequent foods (the F2-أ snapshot law: the row's
 *     OWN record, never a food table join; a later catalog edit can
 *     never rewrite a logged row's history).
 *   - UTC-TIME-LAW-2026-11-21: `today` is the server's UTC calendar
 *     day; the feed windows are UTC-bounded reads.
 *   - Performance (the F5-ج criterion-3 posture): the target ladder and
 *     the two capped indexed reads issued in PARALLEL — no joins, no
 *     jsonb parsing (the denormalized calories column is already
 *     grams-scaled at logging time — the F2-أ read-path law), row cap
 *     so a hostile history can never balloon the read.
 */

import { supabaseAdmin, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { fetchMemberTargetsDetailed } from "@/lib/meal-ideas";
import {
  computeAdaptiveTdee,
  weightEntriesFromProgressRows,
  foodDaysFromLogRows,
} from "@/lib/nutrition/adaptive-tdee";
import {
  windowDaysFromRows,
  weightTrendFromEngine,
} from "@/lib/nutrition/coach-widgets-shared";
import {
  frequentFoodsFromRows,
  MEMBER_PROFILE_FEED_DAYS,
  MEMBER_PROFILE_ROW_CAP,
  MEMBER_PROFILE_WINDOW_DAYS,
  type MemberProfileFoodRow,
  type MemberProfilePayload,
} from "@/lib/nutrition/member-profile-shared";

/* ── The feed reads (existing tables, service-role after the route's
 * session verification — the F5-ج fetcher pattern, verbatim shape) —
 * the F5-هـ review round: every read answers a DISCRIMINATED result —
 * {ok:true, rows} on success, {ok:false, reason} on ANY failure (query
 * error, thrown transport error, missing config). An empty rows array
 * is a HONEST empty feed (nothing logged in the window); a failed read
 * is never presented as one. ── */

/** A feed read's discriminated result (the read-failure law). */
type FeedRead<T> = { ok: true; rows: T } | { ok: false; reason: string };

/** progress_entries weight rows inside the feed window (ascending). */
async function readWeightRows(
  userId: string,
  sinceIso: string,
): Promise<FeedRead<Array<{ id?: string; weight: number | null; created_at: string }>>> {
  if (!isSupabaseAdminConfigured || !supabaseAdmin) {
    return { ok: false, reason: "progress_entries: supabase admin not configured" };
  }
  try {
    const { data, error } = await supabaseAdmin
      .from("progress_entries")
      .select("id, weight, created_at")
      .eq("client_id", userId)
      .gte("created_at", sinceIso)
      .order("created_at", { ascending: true })
      .limit(MEMBER_PROFILE_ROW_CAP);
    if (error) {
      return { ok: false, reason: `progress_entries: ${error.message}` };
    }
    return {
      ok: true,
      rows: (data ?? []) as Array<{
        id?: string;
        weight: number | null;
        created_at: string;
      }>,
    };
  } catch (e) {
    return {
      ok: false,
      reason: `progress_entries: ${e instanceof Error ? e.message : String(e)}`,
    };
  }
}

/**
 * food_logs rows inside the feed window (ascending): the denormalized
 * calories (the F2-أ indexed-read law) + the row's own name/name_ar and
 * grams slice the frequent-foods aggregation reads (the row's OWN
 * record — never a food table join).
 */
async function readFoodRows(
  userId: string,
  sinceDay: string,
): Promise<FeedRead<MemberProfileFoodRow[]>> {
  if (!isSupabaseAdminConfigured || !supabaseAdmin) {
    return { ok: false, reason: "food_logs: supabase admin not configured" };
  }
  try {
    const { data, error } = await supabaseAdmin
      .from("food_logs")
      .select("log_date, name, name_ar, grams, calories, nutrition_snapshot")
      .eq("user_id", userId)
      .gte("log_date", sinceDay)
      .order("log_date", { ascending: true })
      .limit(MEMBER_PROFILE_ROW_CAP);
    if (error) {
      return { ok: false, reason: `food_logs: ${error.message}` };
    }
    return { ok: true, rows: (data ?? []) as MemberProfileFoodRow[] };
  } catch (e) {
    return {
      ok: false,
      reason: `food_logs: ${e instanceof Error ? e.message : String(e)}`,
    };
  }
}

/**
 * The read-failure law's typed error (the F5-هـ review round): the
 * profile is NOT computed from incomplete reads. Thrown when any feed
 * read failed or the target ladder's null is indeterminate (a failed
 * rung read); the route catches it and answers a SAFE 500 (the detail
 * stays in the server log; the response never leaks internals).
 */
export class MemberProfileReadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MemberProfileReadError";
  }
}

/**
 * The member's nutrition profile payload (GET): the read-only summary
 * state. ZERO writes anywhere on this path (the page links the next
 * plan and the coach chat — nothing is ever accepted, adjusted or
 * written from the profile surface).
 */
export async function buildMemberProfile(
  userId: string,
): Promise<MemberProfilePayload> {
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const today = nowIso.slice(0, 10);
  const sinceIso = new Date(nowMs - MEMBER_PROFILE_FEED_DAYS * 86_400_000).toISOString();
  const sinceDay = sinceIso.slice(0, 10);

  // The target ladder AND the two feeds in PARALLEL (the F5-ج posture:
  // the load is the ladder + two capped indexed reads — no sequential
  // round-trips anywhere in this core's own orchestration). The ladder
  // rides its read-health bit (fetchMemberTargetsDetailed) and the
  // feeds answer discriminated results (the read-failure law).
  const [ladder, weightRes, foodRes] = await Promise.all([
    fetchMemberTargetsDetailed(userId),
    readWeightRows(userId, sinceIso),
    readFoodRows(userId, sinceDay),
  ]);

  // The read-failure law (the F5-هـ review round): distinguish "no data
  // exists" from "the query failed" — the profile is NEVER computed
  // from incomplete reads (a fabricated-empty trend/adherence/frequent
  // list from an outage is silent wrong data, exactly what this law
  // forbids). Any failed feed read — or ANY failed ladder read (the
  // top-priority rung may be unreadable; a lower-rung target must never
  // silently replace it on this surface) — throws; the route answers
  // the safe error and the page renders its retry card.
  if (ladder.readFailed) {
    throw new MemberProfileReadError(
      "member-profile: target ladder (adjustment/plan/questionnaires) read failed — a null target is indeterminate (no data vs a failed query) and the profile is not computed from incomplete reads",
    );
  }
  if (!weightRes.ok) {
    throw new MemberProfileReadError(
      `member-profile: progress_entries read failed — the profile is not computed from incomplete reads (${weightRes.reason})`,
    );
  }
  if (!foodRes.ok) {
    throw new MemberProfileReadError(
      `member-profile: food_logs read failed — the profile is not computed from incomplete reads (${foodRes.reason})`,
    );
  }
  const targets = ladder.targets;
  const weightRows = weightRes.rows;
  const foodRows = foodRes.rows;

  // No target → the honest no_targets guidance (the F5-ب §2-8 / F5-ج
  // documented decision, applied verbatim: the target is the bar —
  // the profile's analytical sections are not computed without one).
  if (!targets) {
    return {
      status: "no_targets",
      trend: null,
      adherence: null,
      frequentFoods: [],
      notes: null,
    };
  }

  // اتجاه + التزام — the SAME cores the F5-ج widgets ride (no separate
  // math exists): the window days from the member's own rows, then the
  // F5-أ engine over the member's own two feeds.
  const days = windowDaysFromRows(foodRows, today, MEMBER_PROFILE_WINDOW_DAYS);
  const adherence = {
    loggedDays: days.filter((d) => d.logged).length,
    windowDays: MEMBER_PROFILE_WINDOW_DAYS,
    days,
  };

  const result = computeAdaptiveTdee({
    weights: weightEntriesFromProgressRows(weightRows),
    foodDays: foodDaysFromLogRows(foodRows),
    targetCalories: targets.budget.calories,
    today,
  });
  const trend = weightTrendFromEngine(result);

  // أطعمة متكررة — the member's own top foods over the feed window.
  const frequentFoods = frequentFoodsFromRows(foodRows, today);

  // ملاحظات — the honest state notes: where the target came from (the
  // ladder's winning rung), the engine's calibration counters, the
  // last day with ≥1 row (the record-existence law — never the calorie
  // sum).
  let lastLoggedDay: string | null = null;
  for (const r of foodRows) {
    if (typeof r?.log_date === "string" && r.log_date.length === 10) {
      if (lastLoggedDay === null || r.log_date > lastLoggedDay) {
        lastLoggedDay = r.log_date;
      }
    }
  }

  return {
    status: "ok",
    trend,
    adherence,
    frequentFoods,
    notes: {
      targetSource: targets.source,
      targetDailyCalories: targets.budget.calories,
      weighInDays: result.weighInDays,
      foodDays: result.loggedFoodDays,
      lastLoggedDay,
    },
  };
}
