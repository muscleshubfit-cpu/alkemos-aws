/**
 * COACH-WIDGETS SERVER CORE — F5-ج (Wave-5 item 3 — owner order
 * 2026-12-02 «نفّذ البند التالي غير المنفذ حسب ترتيب الخطة المعتمدة
 * في المستودع: docs/opencalory-integration-review-2026-11-28/»
 * [04-PHASED-PLAN-AR.md §F5-ج]): the read-only analytics widgets for the
 * coach's client page — logging adherence (logged days/7), the weight
 * EMA trend, the weekly calorie bank and the micronutrient summary.
 *
 * Runs ONLY in server contexts: the coach route (GET — read-only by
 * design, no POST exists anywhere for this surface).
 *
 * LAWS RIDING THIS MODULE:
 *   - Plan 04 §F5-ج, acceptance criterion «قراءة فقط عبر is_coach_over»:
 *     this module performs ZERO writes of ANY kind (pinned by the
 *     canary — the F5-ب criterion-1 structural half, same proof); the
 *     route verifies the coach-over relation server-side before the
 *     first read (admins pass by the platform's is_coach_over
 *     definition; an assigned coach via coach_assignments — the F5-ب
 *     route's exact gate), and the underlying tables' OWN RLS keeps
 *     coach reads assigned-clients-only (0135 food_logs coach SELECT
 *     via public.is_coach_over + zero coach write policies BY DESIGN
 *     — pinned by the canary).
 *   - The weight trend is the F5-أ engine's OWN series (computeAdaptiveTdee
 *     + weightTrendFromEngine) — no separate math exists (the F5-ب
 *     «same core» law, applied to the engine instead of the card).
 *   - The target rides the F5-ب ladder verbatim (fetchMemberTargets —
 *     rung 0 adjustment → plan → questionnaire); NO window math without
 *     a target (the F5-ب §2-8 honest no_targets precedent: the target
 *     is the bar — an adherence/bank/micros window without one would
 *     be a different, dishonest math, so the payload answers the honest
 *     guidance state instead).
 *   - The feeds are the SAME two tables F5-ب reads (progress_entries
 *     weight rows + food_logs calorie rows — the F5-أ row-adapter law),
 *     extended with the row's grams + frozen nutrition_snapshot for the
 *     micros widget (the F2-أ snapshot law: the row's OWN record, never
 *     a food table join; a later catalog edit can never rewrite a
 *     logged row's history).
 *   - UTC-TIME-LAW-2026-11-21: `today` is the server's UTC calendar
 *     day; the feed windows are UTC-bounded reads.
 *   - Performance (criterion 3 «تحميل اللوحة ≤500ms»): TWO indexed
 *     capped reads issued in PARALLEL + the target ladder — no joins,
 *     no jsonb parsing server-side beyond the micros slice (the pure
 *     shared functions do the row math), row cap 5000 so a hostile
 *     history can never balloon the read. Measured: the closure
 *     report's battery (local bench + the live QA-channel measurement).
 */

import { supabaseAdmin, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { fetchMemberTargets } from "@/lib/meal-ideas";
import {
  computeAdaptiveTdee,
  weightEntriesFromProgressRows,
  foodDaysFromLogRows,
} from "@/lib/nutrition/adaptive-tdee";
import {
  COACH_WIDGETS_FEED_DAYS,
  COACH_WIDGETS_ROW_CAP,
  COACH_WIDGETS_WINDOW_DAYS,
  windowDaysFromRows,
  bankFromDays,
  microAveragesFromRows,
  weightTrendFromEngine,
  type FoodLogWidgetRow,
  type CoachWidgetsPayload,
} from "@/lib/nutrition/coach-widgets-shared";

/* ── The feed reads (existing tables, service-role after the route's
 * session verification — the F5-ب fetcher pattern, verbatim shape). ── */

/** progress_entries weight rows inside the feed window (ascending). */
async function readWeightRows(
  userId: string,
  sinceIso: string,
): Promise<Array<{ id?: string; weight: number | null; created_at: string }>> {
  if (!isSupabaseAdminConfigured || !supabaseAdmin) return [];
  try {
    const { data } = await supabaseAdmin
      .from("progress_entries")
      .select("id, weight, created_at")
      .eq("client_id", userId)
      .gte("created_at", sinceIso)
      .order("created_at", { ascending: true })
      .limit(COACH_WIDGETS_ROW_CAP);
    return (data ?? []) as Array<{
      id?: string;
      weight: number | null;
      created_at: string;
    }>;
  } catch {
    return [];
  }
}

/**
 * food_logs rows inside the feed window (ascending): the denormalized
 * calories (the F2-أ indexed-read law — no jsonb parse for the sums)
 * + the grams and the frozen nutrition_snapshot slice the micros
 * widget reads (the row's OWN record — never a food table join).
 */
async function readWidgetRows(
  userId: string,
  sinceDay: string,
): Promise<FoodLogWidgetRow[]> {
  if (!isSupabaseAdminConfigured || !supabaseAdmin) return [];
  type WidgetRow = {
    log_date: string;
    calories: number | null;
    grams: number | null;
    nutrition_snapshot: FoodLogWidgetRow["nutrition_snapshot"];
  };
  try {
    const { data } = await supabaseAdmin
      .from("food_logs")
      .select("log_date, calories, grams, nutrition_snapshot")
      .eq("user_id", userId)
      .gte("log_date", sinceDay)
      .order("log_date", { ascending: true })
      .limit(COACH_WIDGETS_ROW_CAP);
    return (data ?? []) as WidgetRow[];
  } catch {
    return [];
  }
}

/**
 * The widgets payload (GET): the read-only analytics state. ZERO
 * writes anywhere on this path (criterion «قراءة فقط» — pinned by
 * the canary's behavioral write-recorder).
 */
export async function buildCoachWidgets(
  userId: string,
): Promise<CoachWidgetsPayload> {
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const today = nowIso.slice(0, 10);
  const sinceIso = new Date(nowMs - COACH_WIDGETS_FEED_DAYS * 86_400_000).toISOString();
  const sinceDay = sinceIso.slice(0, 10);

  // The target ladder AND the two feeds in PARALLEL (criterion 3: the
  // load is the ladder + two capped indexed reads — no sequential
  // round-trips anywhere in this core's own orchestration; the feeds
  // need no target to be READ, only the window math does).
  const [targets, weightRows, widgetRows] = await Promise.all([
    fetchMemberTargets(userId),
    readWeightRows(userId, sinceIso),
    readWidgetRows(userId, sinceDay),
  ]);

  // No target → the honest no_targets guidance — the window is not
  // computed without its bar (the F5-ب §2-8 documented decision,
  // applied verbatim). The feeds were still read in parallel with the
  // ladder (zero waste either way).
  if (!targets) {
    return {
      status: "no_targets",
      adherence: null,
      weightTrend: null,
      calorieBank: null,
      micros: null,
    };
  }

  // The window math (pure shared functions — the client-safe module
  // owns every number the browser renders; this core never invents one).
  const days = windowDaysFromRows(widgetRows, today, COACH_WIDGETS_WINDOW_DAYS);
  const loggedDays = days.filter((d) => d.logged).length;
  const adherence = {
    loggedDays,
    windowDays: COACH_WIDGETS_WINDOW_DAYS,
    days,
  };

  const bank = {
    ...bankFromDays(days, targets.budget.calories),
    targetSource: targets.source,
  };

  const micros = microAveragesFromRows(widgetRows, today, COACH_WIDGETS_WINDOW_DAYS);

  // The F5-أ engine over the member's own two feeds — the weight
  // trend widget rides its OWN series and readiness counters (no
  // separate math exists; mifflinTdeeEstimate stays absent here: the
  // echo is the F5-ب card's display, not this panel's).
  const result = computeAdaptiveTdee({
    weights: weightEntriesFromProgressRows(weightRows),
    foodDays: foodDaysFromLogRows(widgetRows),
    targetCalories: targets.budget.calories,
    today,
  });
  const weightTrend = weightTrendFromEngine(result);

  return {
    status: "ok",
    adherence,
    weightTrend,
    calorieBank: bank,
    micros,
  };
}
