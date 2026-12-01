/**
 * WEEKLY-CARD SERVER CORE — F5-ب (Wave-5 item 2 — owner order
 * 2026-12-01/02 «انتقل إلى البند التالي F5-ب (البطاقة الأسبوعية) حسب
 * ترتيب الخطة المعتمدة في المستودع. نفّذه كاملاً»
 * [docs/opencalory-integration-review-2026-11-28/]): the server half of
 * the member's weekly check-in card over the F5-أ adaptive-TDEE engine.
 * Runs ONLY in server contexts: the member route (GET card + POST the
 * explicit-press acceptance) and the coach route (the read-only same
 * card for the coach's client).
 *
 * LAWS RIDING THIS MODULE:
 *   - Plan 04 §F5-ب, ALL FOUR acceptance criteria:
 *     (1) the acceptance requires the member's EXPLICIT press — this
 *         module's read path (buildWeeklyCard) performs ZERO writes of
 *         ANY kind (pinned by the canary), and the write path
 *         (acceptWeeklyAdjustment) is reached ONLY from the POST route
 *         after the session gate;
 *     (2) the adjustment is recorded in the audit ledger — migration
 *         0143's append-only nutrition_goal_adjustments, through the
 *         atomic accept_weekly_adjustment RPC (the 0138 pattern), with
 *         the FULL provenance (baseline before / applied after / delta
 *         / the window's numbers / the whole WeeklyAdjustmentOutcome
 *         snapshot / the member_press source);
 *     (3) the coach sees the SAME card for his client — the coach
 *         route calls the very same buildWeeklyCard after the
 *         coach-over verification; no separate math exists;
 *     (4) the timing: once a week at most — a rolling 7-day cooldown
 *         (the single source: weekly-card-shared.ts), displayed
 *         honestly and ENFORCED ATOMICALLY by the RPC's advisory
 *         lock + latest-row re-check under it.
 *   - The owner order's safety law: a proposal below
 *     MIN_ADOPTABLE_CALORIES (800) is NEVER adoptable through the
 *     normal press — the card renders it in the supervision-required
 *     mode (read-only + the medical guidance), the route refuses it
 *     (403 supervision_required), and the RPC re-refuses it atomically
 *     under the lock (defense in depth). The engine's own constants
 *     (the 500 floor, the ±200 cap) are untouched — F5-أ canary law.
 *   - The owner order's absorption law: the card consumes the FULL
 *     WeeklyAdjustmentOutcome union — the feasible proposal, the
 *     liftedForFeasibility marker, the four honest refusals with their
 *     blocking arithmetic, and the calibrating state with its exact
 *     counters. Nothing is paraphrased or hidden.
 *   - Server-side truth (the F2-هـ #3 FIX law): the browser sends NO
 *     numbers anywhere — the POST body is EMPTY; everything is
 *     recomputed here at the moment of the press.
 *   - UTC-TIME-LAW-2026-11-21: `today` for the engine window is the
 *     server's UTC calendar day; feed windows are UTC-bounded reads.
 *
 * DOCUMENTED DECISIONS (for the closure report):
 *   - The goal delta rides the PLATFORM'S OWN goal law verbatim —
 *     plan-generator's detectGoalAdjustmentPct (goal text with Arabic
 *     spelling drift + target-weight diff: −20% / +10% / 0) applied to
 *     the observed TDEE: goalDelta = round(TDEE × pct / 100). No new
 *     goal math is invented; the ±200 clamp dominates either way.
 *   - The Mifflin echo is computed ONLY through fitness-math's
 *     calculateCalorieTargets (the single Mifflin source — the F5-أ
 *     pin), and ONLY when the questionnaire's gender/age/weight/height
 *     are usable AND its activity text maps to a documented
 *     FitnessActivity key (plan-generator's own patterns, in order).
 *     Gender is EXPLICIT known-value matching only (the F5-ب review
 *     note): no default male, no substring sniffing ("prefer not to
 *     say" contains an "f" yet says nothing about gender) — a missing,
 *     unrecognized, or ambiguous gender is an ABSENT echo.
 *     Anything short → null (an ECHO is absent, never guessed — the
 *     plan-generation paths keep their own documented defaults).
 *   - no_targets (no plan, no questionnaire, no adjustment): the card
 *     answers the honest guidance state — the F2-هـ no_targets
 *     precedent. The engine window is NOT computed without a target:
 *     the partial-day bar IS the target (the F5-أ ladder law), so a
 *     window without one would be a different, dishonest math.
 *   - No quota / no tier gate: the plan's F5-ب names none, and the
 *     D-3 exclusivity governs photo analysis only (the F2-هـ
 *     documented decision) — this is pure math over the member's own
 *     recorded data, available to every signed-in member.
 */

import { supabaseAdmin, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { fetchMemberTargets } from "@/lib/meal-ideas";
import {
  computeAdaptiveTdee,
  weightEntriesFromProgressRows,
  foodDaysFromLogRows,
  buildWeeklyAdjustmentProposal,
  type BaselineMacros,
  type WeeklyAdjustmentOutcome,
} from "@/lib/nutrition/adaptive-tdee";
import { detectGoalAdjustmentPct } from "@/lib/plan-generator";
import {
  calculateCalorieTargets,
  isValidCalculatorInput,
  type FitnessActivity,
  type FitnessGender,
} from "@/lib/fitness-math";
import {
  WEEKLY_ADJUSTMENT_COOLDOWN_DAYS,
  MIN_ADOPTABLE_CALORIES,
  supervisionRequiredFor,
  lockedUntilFrom,
  isFeasibleOutcome,
  type WeeklyAcceptRefusalCode,
  type WeeklyCardAdaptive,
  type WeeklyCardPayload,
  type WeeklyAcceptResponse,
} from "@/lib/nutrition/weekly-card-shared";

/** How far back the two feeds are read (the 21-day window plus a wide
 * honest margin for the latest-scale/trend display). */
const FEED_WINDOW_DAYS = 60;

/** A row cap so a hostile/degenerate history can never balloon the
 * read (the values are tiny per row; this is belt-and-braces). */
const FEED_ROW_CAP = 5000;

/* ── The questionnaire slice (the same two tables the F2-هـ ladder
 * reads — nutrition + fitness, latest row wins). ─────────────────── */

async function latestQuestionnaireData(
  userId: string,
  table: "nutrition_questionnaires" | "fitness_questionnaires",
): Promise<Record<string, unknown> | null> {
  if (!isSupabaseAdminConfigured || !supabaseAdmin) return null;
  try {
    const { data } = await supabaseAdmin
      .from(table)
      .select("data")
      .eq("client_id", userId)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    const d = (data as { data?: unknown } | null)?.data;
    return d && typeof d === "object" && !Array.isArray(d)
      ? (d as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

/** The KNOWN female gender values — the platform's own questionnaire
 * key plus its documented Arabic vocabulary. EXACT full-string
 * matching only, after trim+lowercase (the F5-ب review note).
 */
const FEMALE_GENDER_VALUES = new Set([
  "female",
  "أنثى",
  "بنت",
  "امرأة",
  "إمرأة",
  "حرم",
]);

/** The KNOWN male gender values — the same explicit law as above. */
const MALE_GENDER_VALUES = new Set(["male", "ذكر", "رجل"]);

/**
 * The Mifflin echo — fitness-math ONLY, and only when the
 * questionnaire honestly maps (the module's documented decision). The
 * activity patterns are plan-generator's own, in its own order; a
 * non-matching activity yields null (absent, never guessed).
 */
function mifflinEchoFromQuestionnaires(
  nutrition: Record<string, unknown> | null,
  fitness: Record<string, unknown> | null,
): number | null {
  if (!nutrition) return null;
  const num = (v: unknown): number => {
    const n = typeof v === "number" ? v : parseFloat(String(v ?? ""));
    return Number.isFinite(n) ? n : NaN;
  };
  const age = num(nutrition.age);
  const weightKg = num(nutrition.weight);
  const heightCm = num(nutrition.height);
  if (!isValidCalculatorInput(age, weightKg, heightCm)) return null;

  // Gender — EXPLICIT known-value matching (the F5-ب review note):
  // NO male-by-default when the value is missing or unrecognized, and
  // NO substring sniffing — "prefer not to say" contains an "f" yet
  // says nothing about gender. Missing / unrecognized / ambiguous →
  // the echo is absent (null), never guessed (§2-7's honest-absence
  // law; the plan-generation paths keep their own documented
  // defaults — their detection law is theirs, not this echo's).
  const genderRaw = String(nutrition.gender ?? "").trim().toLowerCase();
  let gender: FitnessGender | null = null;
  if (FEMALE_GENDER_VALUES.has(genderRaw)) gender = "female";
  else if (MALE_GENDER_VALUES.has(genderRaw)) gender = "male";
  if (gender === null) return null;

  // Activity — plan-generator's own patterns, in its own order, mapped
  // to fitness-math's keys; no match → null (the echo stays absent).
  const a = String(fitness?.activity ?? "").toLowerCase();
  let activity: FitnessActivity | null = null;
  if (/sedentary|خفيف جدا|قليل الحركة|مكتبي/.test(a)) activity = "sedentary";
  else if (/light|خفيف|1-3/.test(a)) activity = "light";
  else if (/moderate|متوسط|معتدل|3-5/.test(a)) activity = "moderate";
  else if (/very active|نشط جدا|6-7|رياضي ثقيل/.test(a)) activity = "active";
  else if (/athlete|extra active|رياضي محترف|تدريب يومي/.test(a))
    activity = "very_active";
  if (activity === null) return null;

  // fitness-math is the ONLY Mifflin source (the F5-أ structural pin).
  return calculateCalorieTargets({
    gender,
    age,
    weightKg,
    heightCm,
    activity,
    goal: "maintain",
  }).tdee;
}

/* ── The feed reads (existing tables, service-role after the route's
 * session verification — the F2-هـ fetcher pattern). ──────────────── */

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
      .limit(FEED_ROW_CAP);
    return (data ?? []) as Array<{
      id?: string;
      weight: number | null;
      created_at: string;
    }>;
  } catch {
    return [];
  }
}

/** food_logs calorie rows inside the feed window (ascending). */
async function readCalorieRows(
  userId: string,
  sinceDay: string,
): Promise<Array<{ log_date: string; calories: number | null }>> {
  if (!isSupabaseAdminConfigured || !supabaseAdmin) return [];
  try {
    const { data } = await supabaseAdmin
      .from("food_logs")
      .select("log_date, calories")
      .eq("user_id", userId)
      .gte("log_date", sinceDay)
      .order("log_date", { ascending: true })
      .limit(FEED_ROW_CAP);
    return (data ?? []) as Array<{
      log_date: string;
      calories: number | null;
    }>;
  } catch {
    return [];
  }
}

/** The ledger's latest row (the timing gate's truth + the applied
 * state's display). Null when the member never accepted. */
async function readLatestAdjustment(userId: string): Promise<{
  accepted_at: string;
  baseline_calories: number;
  applied_calories: number;
  delta_calories: number;
} | null> {
  if (!isSupabaseAdminConfigured || !supabaseAdmin) return null;
  try {
    const { data } = await supabaseAdmin
      .from("nutrition_goal_adjustments")
      .select(
        "accepted_at, baseline_calories, applied_calories, delta_calories",
      )
      .eq("user_id", userId)
      .order("accepted_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    return (data ?? null) as {
      accepted_at: string;
      baseline_calories: number;
      applied_calories: number;
      delta_calories: number;
    } | null;
  } catch {
    return null;
  }
}

/* ── The card computation (pure assembly over the feeds + the F5-أ
 * engine — ZERO writes anywhere on this path). ───────────────────── */

/** The internal computation result: the card payload + the values the
 * acceptance path needs (never sent to the browser). */
interface WeeklyCardComputation {
  payload: WeeklyCardPayload;
  /** The goal delta the proposal was computed with (audit provenance). */
  goalDeltaKcal: number;
  /** The engine result's status — mirrored in payload.adaptive. */
  feasibleOutcome: WeeklyAdjustmentOutcome | null;
}

async function computeWeeklyCard(
  userId: string,
): Promise<WeeklyCardComputation> {
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const today = nowIso.slice(0, 10);
  const sinceIso = new Date(nowMs - FEED_WINDOW_DAYS * 86_400_000).toISOString();
  const sinceDay = new Date(nowMs - FEED_WINDOW_DAYS * 86_400_000)
    .toISOString()
    .slice(0, 10);

  // The timing gate's truth + the applied state (the append-only ledger).
  const latest = await readLatestAdjustment(userId);
  const lockedUntil = lockedUntilFrom(latest?.accepted_at ?? null, nowMs);
  const canAcceptNow =
    lockedUntil === null || Date.parse(lockedUntil) <= nowMs;
  const timing = {
    acceptedAt: latest?.accepted_at ?? null,
    lockedUntil,
    canAcceptNow,
  };
  const lastAccepted = latest
    ? {
        acceptedAt: latest.accepted_at,
        baselineCalories: latest.baseline_calories,
        appliedCalories: latest.applied_calories,
        deltaCalories: latest.delta_calories,
      }
    : null;

  // The effective target — the F2-هـ ladder with the F5-ب rung 0 (the
  // latest accepted adjustment overrides the budget; fetchMemberTargets
  // owns the whole ladder, this same commit).
  const targets = await fetchMemberTargets(userId);
  if (!targets) {
    // The honest no_targets guidance (the F2-هـ precedent) — the
    // window is NOT computed without its bar (the module's documented
    // decision).
    return {
      payload: {
        status: "no_targets",
        baseline: null,
        adaptive: null,
        outcome: null,
        supervisionRequired: false,
        timing,
        lastAccepted,
      },
      goalDeltaKcal: 0,
      feasibleOutcome: null,
    };
  }

  const baseline = {
    calories: targets.budget.calories,
    protein: targets.budget.protein,
    carbs: targets.budget.carbs,
    fat: targets.budget.fat,
    source: targets.source,
  };

  // The two feeds (existing tables, pure row adapters — the F5-أ law).
  const [weightRows, calorieRows, nutritionQ, fitnessQ] = await Promise.all([
    readWeightRows(userId, sinceIso),
    readCalorieRows(userId, sinceDay),
    latestQuestionnaireData(userId, "nutrition_questionnaires"),
    latestQuestionnaireData(userId, "fitness_questionnaires"),
  ]);

  // The Mifflin echo (fitness-math only, honest absence otherwise).
  const mifflinTdeeEstimate = mifflinEchoFromQuestionnaires(
    nutritionQ,
    fitnessQ,
  );

  // The F5-أ engine over the member's own two feeds.
  const result = computeAdaptiveTdee({
    weights: weightEntriesFromProgressRows(weightRows),
    foodDays: foodDaysFromLogRows(calorieRows),
    targetCalories: baseline.calories,
    today,
    mifflinTdeeEstimate,
  });
  const adaptive: WeeklyCardAdaptive = {
    status: result.status,
    counters: {
      loggedFoodDays: result.loggedFoodDays,
      requiredFoodDays: result.requiredFoodDays,
      weighInDays: result.weighInDays,
      requiredWeighInDays: result.requiredWeighInDays,
      spanDays: result.spanDays,
      requiredSpanDays: result.requiredSpanDays,
    },
    latestScaleKg: result.latestScaleKg,
    latestTrendKg: result.latestTrendKg,
    weeklyRateKg: result.weeklyRateKg,
    observedTdee: result.observedTdee,
    avgCalories: result.avgCalories,
    mifflinTdeeEstimate: result.mifflinTdeeEstimate,
  };

  // The goal delta — the PLATFORM'S OWN goal law (detectGoalAdjustmentPct
  // on the member's questionnaire, applied to the observed TDEE).
  let goalDeltaKcal = 0;
  if (result.status === "ready" && result.observedTdee !== null) {
    const weightRaw = nutritionQ?.weight;
    const targetRaw = nutritionQ?.target ?? nutritionQ?.target_weight;
    const weightKg =
      Number.isFinite(Number(weightRaw)) && Number(weightRaw) > 0
        ? Number(weightRaw)
        : null;
    const targetWeightKg =
      Number.isFinite(Number(targetRaw)) && Number(targetRaw) > 0
        ? Number(targetRaw)
        : null;
    const pct = detectGoalAdjustmentPct(
      fitnessQ?.goal,
      weightKg ?? 0,
      targetWeightKg,
    );
    goalDeltaKcal = Math.round((result.observedTdee * pct) / 100);
  }

  // The F5-أ proposal (the pure union — the card renders either side).
  const baselineMacros: BaselineMacros = {
    calories: baseline.calories,
    proteinG: baseline.protein,
    carbsG: baseline.carbs,
    fatG: baseline.fat,
  };
  const outcome = buildWeeklyAdjustmentProposal({
    result,
    baseline: baselineMacros,
    goalDeltaKcal,
  });

  // The owner order's safety law: a feasible level below the adoptable
  // floor is NEVER an ordinary adoptable recommendation.
  const supervisionRequired =
    isFeasibleOutcome(outcome) &&
    supervisionRequiredFor(outcome.proposal.proposedCalories);

  return {
    payload: {
      status: "ok",
      baseline,
      adaptive,
      outcome,
      supervisionRequired,
      timing,
      lastAccepted,
    },
    goalDeltaKcal,
    feasibleOutcome: outcome,
  };
}

/**
 * The card payload (GET): the read-only weekly recommendation state.
 * ZERO writes anywhere on this path (criterion 1's structural half —
 * pinned by the canary).
 */
export async function buildWeeklyCard(
  userId: string,
): Promise<WeeklyCardPayload> {
  const { payload } = await computeWeeklyCard(userId);
  return payload;
}

/* ── The acceptance path (the member's explicit press — POST only) ── */

/** Bilingual refusal builders (the honest-surfaces law). */
function refusal(
  code: WeeklyAcceptRefusalCode,
  error: string,
  errorEn: string,
  lockedUntil?: string,
): WeeklyAcceptResponse {
  return { ok: false, code, error, errorEn, ...(lockedUntil ? { lockedUntil } : {}) };
}

/**
 * The explicit-press acceptance (criterion 1): reached ONLY from the
 * member route's POST, with an EMPTY body — everything is recomputed
 * server-side at the moment of the press (the server-side-truth law),
 * then written ONCE through the atomic RPC (criterion 2's audit row +
 * criterion 4's atomic timing gate).
 */
export async function acceptWeeklyAdjustment(
  userId: string,
): Promise<WeeklyAcceptResponse> {
  if (!isSupabaseAdminConfigured || !supabaseAdmin) {
    return refusal(
      "not_configured",
      "الخادم غير مهيأ لتسجيل التعديلات",
      "The server is not configured to record adjustments",
    );
  }

  // Full recomputation — the truth of the moment governs.
  const { payload, goalDeltaKcal, feasibleOutcome } =
    await computeWeeklyCard(userId);

  if (payload.status === "no_targets" || payload.baseline === null) {
    return refusal(
      "no_targets",
      "لا يوجد هدف يومي بعد — أنشئ خطة أو أكمل الاستبيان أولًا",
      "No daily target yet — generate a plan or complete the questionnaire first",
    );
  }
  if (!isFeasibleOutcome(feasibleOutcome)) {
    return refusal(
      "not_feasible",
      "لا توجد توصية مجدية هذا الأسبوع",
      "There is no feasible recommendation this week",
    );
  }
  const proposal = feasibleOutcome.proposal;

  // The owner order's safety law — NEVER adoptable through the normal
  // press (specialist supervision required below the floor).
  if (supervisionRequiredFor(proposal.proposedCalories)) {
    return refusal(
      "supervision_required",
      "التوصية أقل من 800 سعرة يوميًا ولا تُعتمد دون إشراف مختص — ناقش هدفك مع مدربك",
      "The recommendation is below 800 kcal/day and cannot be accepted without specialist supervision — discuss your target with your coach",
    );
  }
  // The display-level timing gate (the RPC re-checks atomically under
  // its lock — this early answer keeps the UI honest without a write).
  if (!payload.timing.canAcceptNow && payload.timing.lockedUntil) {
    return refusal(
      "weekly_locked",
      "الاعتماد متاح مرة كل 7 أيام",
      "Acceptance is available once every 7 days",
      payload.timing.lockedUntil,
    );
  }

  // The atomic door (0143's RPC): advisory-locked once-a-week re-check
  // + the adoptable-floor re-check + the append-only ledger insert.
  const { data, error } = await supabaseAdmin.rpc("accept_weekly_adjustment", {
    p_user_id: userId,
    p_cooldown_days: WEEKLY_ADJUSTMENT_COOLDOWN_DAYS,
    p_min_adoptable_calories: MIN_ADOPTABLE_CALORIES,
    p_baseline_calories: Math.round(proposal.currentBaselineCalories),
    p_baseline_macros: {
      protein: payload.baseline.protein,
      carbs: payload.baseline.carbs,
      fat: payload.baseline.fat,
    },
    p_applied_calories: Math.round(proposal.proposedCalories),
    p_applied_macros: {
      protein: proposal.proposedMacros.proteinG,
      carbs: proposal.proposedMacros.carbsG,
      fat: proposal.proposedMacros.fatG,
      fiber: proposal.proposedMacros.fiberG,
    },
    p_delta_calories: Math.round(proposal.deltaCalories),
    p_observed_tdee: proposal.observedTdee,
    p_weekly_rate_kg: proposal.weeklyRateKg,
    p_window_counters: payload.adaptive
      ? payload.adaptive.counters
      : {
          loggedFoodDays: 0,
          weighInDays: 0,
          spanDays: 0,
        },
    p_outcome_snapshot: feasibleOutcome,
    p_goal_delta_kcal: goalDeltaKcal,
  });

  if (error) {
    return refusal(
      "rpc_error",
      "تعذّر تسجيل التعديل — حاول مرة أخرى",
      "Could not record the adjustment — please try again",
    );
  }
  const rpcResult = (data ?? {}) as {
    ok?: boolean;
    code?: string;
    locked_until?: string;
  };
  if (rpcResult.ok !== true) {
    // The atomic gate's honest answers (a race another press won — or
    // the floor re-check): surface the same bilingual refusals.
    if (rpcResult.code === "weekly_locked") {
      return refusal(
        "weekly_locked",
        "الاعتماد متاح مرة كل 7 أيام",
        "Acceptance is available once every 7 days",
        typeof rpcResult.locked_until === "string"
          ? rpcResult.locked_until
          : undefined,
      );
    }
    if (rpcResult.code === "below_adoptable_floor") {
      return refusal(
        "supervision_required",
        "التوصية أقل من 800 سعرة يوميًا ولا تُعتمد دون إشراف مختص — ناقش هدفك مع مدربك",
        "The recommendation is below 800 kcal/day and cannot be accepted without specialist supervision — discuss your target with your coach",
      );
    }
    return refusal(
      "rpc_error",
      "تعذّر تسجيل التعديل — حاول مرة أخرى",
      "Could not record the adjustment — please try again",
    );
  }

  // The fresh card (the applied state + the new cooldown) — the client
  // re-renders from the server's own truth, never from its echo.
  const fresh = await buildWeeklyCard(userId);
  return { ok: true, payload: fresh };
}
