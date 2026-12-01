/**
 * ADAPTIVE-TDEE — F5-أ (Wave-5 item 1 — owner order 2026-12-01 UTC
 * «نفّذ البند التالي غير المنفذ حسب ترتيب الخطة المعتمدة في المستودع»
 * [docs/opencalory-integration-review-2026-11-28/]): the adaptive-TDEE
 * engine — the weight-trend EMA + the observed-TDEE math + the weekly
 * adjustment proposal math, as PURE functions.
 *
 * PROVENANCE (plan doc 03 §1 decision 9 — «تبنٍّ: نقل رياضيات خالصة
 * (MIT)»): the equations are the MIT-licensed reference algorithm
 * documented equation-by-equation in the review's audit report (01 §1.2),
 * REWRITTEN to Alkemos' architecture and conventions — adapted adoption,
 * not a copied file. The two feeds are Alkemos' own tables
 * (progress_entries weight rows via weightEntriesFromProgressRows ·
 * food_logs calorie rows via foodDaysFromLogRows), the window's partial-day
 * bar is the member's CURRENT daily calorie target (the same server-side
 * target ladder the meal-ideas frame resolves: latest committed plan →
 * questionnaire → none), and the proposal baseline is his current macro
 * targets. Internal repo file — the zero-source-reference law (constraint
 * 5) governs user-facing surfaces; NO surface ships in this frame (the
 * card is F5-ب).
 *
 * THE DOCUMENTED CONSTANTS (identical to the reference — canary-pinned):
 *   EMA α = 0.1/day, time-adjusted (gaps weigh more: αeff = 1−(1−α)^gap) ·
 *   trailing window 21 days · readiness thresholds 10 logged food days /
 *   4 weigh-in days / 10-day span · a logged day counts at ≥ 40% of that
 *   day's target · observed TDEE = avg calories − trend slope × 7700
 *   kcal/kg · clamp 1000–6000 · weekly shift cap ±200 kcal · proposal
 *   floor 500 kcal · protein pinned · fat floor 20% of calories · fiber
 *   14 g / 1000 kcal.
 *
 * ACCEPTANCE (plan 04 §F5-أ), all four, structural here:
 *   (1) unit tests with every reference case (calibration / ready /
 *       limits / time gaps) — canary adaptive-tdee-f5a.test.ts;
 *   (2) the honest «قيد المعايرة» state: status 'calibrating' with the
 *       exact missing counters, until ALL thresholds are met — the
 *       engine NEVER fabricates a TDEE below them;
 *   (3) ZERO auto-application: this module WRITES NOTHING — no Supabase
 *       call, no side effect, no apply function at all (the reference's
 *       goals-mutating apply step is deliberately NOT ported — the
 *       explicit-press card + audit log are F5-ب). It imports NOTHING
 *       (zero dependencies, client-safe — the weight-summary.ts law);
 *   (4) ZERO touch of fitness-math.ts: the general calculator stays
 *       byte-identical — this module does not import it; the optional
 *       mifflinTdeeEstimate input is computed by the CALLER via
 *       fitness-math and merely echoed for display comparison.
 *
 * Feed-adaptation laws riding this module:
 *   - UTC-TIME-LAW-2026-11-21: a weigh-in's DAY is its created_at UTC
 *     calendar day (progress_entries carries no explicit date column);
 *     food_logs.log_date is already a plain DATE (no tz) — the diary
 *     day the member logged on.
 *   - Same-day duplicate weigh-ins resolve to the LATEST-created row
 *     (the reference law — the member re-weighed later in the day).
 *   - Alkemos has no per-weekday cycling schedule (decision 03 §1 #10
 *     adopted the math partially), so the proposal rebases the SINGLE
 *     baseline; the reference's per-weekday rebase floor (500 kcal)
 *     rides that one rebase, documented here.
 */

/* -------------------------------------------------------------------------- */
/* The documented constants (exported = canary-pinned, the ACTIVITY_FACTORS  */
/* law in fitness-math.ts)                                                   */
/* -------------------------------------------------------------------------- */

/** EMA smoothing coefficient per day (time-adjusted on gaps). */
export const EMA_ALPHA_PER_DAY = 0.1;
/** The trailing window the engine judges readiness on. */
export const WINDOW_DAYS = 21;
/** Minimum logged food days inside the window. */
export const MIN_FOOD_DAYS = 10;
/** Minimum distinct weigh-in days inside the window. */
export const MIN_WEIGH_INS = 4;
/** Minimum days between the window's first and last weigh-in. */
export const MIN_SPAN_DAYS = 10;
/** A logged day counts as a food day at ≥ this ratio of the day's target. */
export const PARTIAL_DAY_RATIO = 0.4;
/** The energy density of one kg of body-weight change (kcal). */
export const KCAL_PER_KG = 7700;
/** Observed-TDEE clamp floor. */
export const TDEE_MIN = 1000;
/** Observed-TDEE clamp ceiling. */
export const TDEE_MAX = 6000;
/** The weekly adjustment proposal can never shift more than this. */
export const MAX_WEEKLY_SHIFT_KCAL = 200;
/** The proposal rebase never proposes below this. */
export const MIN_TARGET_CALORIES = 500;
/** Fat floor: minimum share of calories from fat. */
export const FAT_FLOOR_SHARE = 0.2;
/** Fiber law: grams per 1000 kcal. */
export const FIBER_G_PER_1000_KCAL = 14;

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

/** One weigh-in, already day-resolved (date = the UTC calendar day). */
export interface WeightEntry {
  /** YYYY-MM-DD — the weigh-in day (UTC law for created_at feeds). */
  date: string;
  /** The scale reading in kg (> 0 to count). */
  scaleKg: number;
  /** Creation epoch-ms — the same-day tiebreaker (latest wins). */
  createdAtMs?: number;
  /** The source row id (progress_entries.id), carried for traceability. */
  entryId?: string;
}

/** One member's day of logged calories (from food_logs). */
export interface FoodDayEntry {
  /** YYYY-MM-DD — the diary day (log_date, a plain DATE). */
  date: string;
  /** The day's total logged calories (the denormalized rows' sum). */
  calories: number;
}

/** A weight point with its EMA trend value (trendKg starts at scaleKg). */
export interface WeightTrendPoint {
  date: string;
  scaleKg: number;
  trendKg: number;
  entryId?: string;
}

/** A ready window's observed TDEE (the historical series for display). */
export interface TdeeSeriesPoint {
  date: string;
  observedTdee: number;
  avgCalories: number;
}

export interface AdaptiveTdeeInput {
  /** Weigh-ins (progress_entries → weightEntriesFromProgressRows). */
  weights: readonly WeightEntry[];
  /** Days of logged calories (food_logs → foodDaysFromLogRows). */
  foodDays: readonly FoodDayEntry[];
  /**
   * The member's CURRENT daily calorie target — the honest partial-day
   * bar (a day counts at ≥ 40% of it). The meal-ideas target ladder
   * owns resolving it; this module never guesses a target.
   */
  targetCalories: number;
  /** YYYY-MM-DD — the trailing window's end day. */
  today: string;
  /**
   * Optional formula estimate (the CALLER computes it via fitness-math's
   * calculateCalorieTargets().tdee) — echoed for display comparison
   * only. Absent → null (never guessed here).
   */
  mifflinTdeeEstimate?: number | null;
}

export interface AdaptiveTdeeResult {
  /** 'calibrating' until ALL readiness thresholds hold — honest, always. */
  status: "calibrating" | "ready";
  loggedFoodDays: number;
  requiredFoodDays: number;
  weighInDays: number;
  requiredWeighInDays: number;
  spanDays: number;
  requiredSpanDays: number;
  /** The latest raw scale reading; null with no valid weigh-ins. */
  latestScaleKg: number | null;
  /** The latest EMA trend value; null with no valid weigh-ins. */
  latestTrendKg: number | null;
  /** Trend slope × 7 — kg/week; surfaced ONLY when ready. */
  weeklyRateKg: number | null;
  /** avg calories − trend slope × 7700, clamped 1000–6000; ready only. */
  observedTdee: number | null;
  /** The window's average logged calories (counted days, full values). */
  avgCalories: number | null;
  /** Echoed caller-computed estimate (fitness-math), never guessed. */
  mifflinTdeeEstimate: number | null;
  /** The full EMA trend series (ascending) — display/plot feed. */
  weightSeries: WeightTrendPoint[];
  /** Every ready window in history (ascending) — display/plot feed. */
  tdeeSeries: TdeeSeriesPoint[];
}

/** The member's current macro baseline the proposal rebases. */
export interface BaselineMacros {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG?: number;
}

export interface ProposedMacros {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
}

/**
 * The weekly adjustment RECOMMENDATION (pure value — nothing applies it;
 * acceptance 3: zero auto-application, the card is F5-ب's explicit press).
 */
export interface WeeklyAdjustmentProposal {
  observedTdee: number;
  weeklyRateKg: number;
  /** The baseline the proposal measured against (single day's target). */
  currentBaselineCalories: number;
  proposedCalories: number;
  /** proposed − baseline (within ±200 kcal by construction). */
  deltaCalories: number;
  proposedMacros: ProposedMacros;
}

/* -------------------------------------------------------------------------- */
/* Pure date math (UTC — the repo time law; YYYY-MM-DD strict)                */
/* -------------------------------------------------------------------------- */

function isFiniteNum(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v);
}

function clampNum(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

/** Round to the nearest 10 kcal (the reference's target granularity). */
function roundTo10(v: number): number {
  return Math.round(v / 10) * 10;
}

/** Strict YYYY-MM-DD → epoch-ms (UTC midnight); null on any other shape. */
function parseIsoDay(date: string): number | null {
  const m =
    typeof date === "string"
      ? date.match(/^(\d{4})-(\d{2})-(\d{2})$/)
      : null;
  if (!m) return null;
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

/** Whole days between two strict YYYY-MM-DD values (0 when unparseable). */
function dayDiff(from: string, to: string): number {
  const a = parseIsoDay(from);
  const b = parseIsoDay(to);
  if (a === null || b === null) return 0;
  return Math.round((b - a) / 86_400_000);
}

/** YYYY-MM-DD + n days → YYYY-MM-DD (UTC arithmetic). */
function addDays(date: string, n: number): string {
  const t = parseIsoDay(date);
  if (t === null) return date;
  return new Date(t + n * 86_400_000).toISOString().slice(0, 10);
}

/* -------------------------------------------------------------------------- */
/* Row feeds (pure mappers — Supabase rows in, engine inputs out)             */
/* -------------------------------------------------------------------------- */

/** The progress_entries slice the weight feed reads (weight + created_at). */
export interface ProgressWeightRow {
  id?: string;
  weight: number | null;
  /** timestamptz ISO string (or a bare YYYY-MM-DD) — the UTC law applies. */
  created_at: string;
}

/**
 * progress_entries → WeightEntry[]: the weigh-in DAY is the created_at
 * UTC calendar day (UTC-TIME-LAW-2026-11-21 — stored timestamps are UTC;
 * the agent-environment clock is never a reference). Rows without a
 * usable weight (null / non-finite / ≤ 0) or without a parseable
 * timestamp are dropped — an honest engine never invents a weigh-in.
 */
export function weightEntriesFromProgressRows(
  rows: readonly ProgressWeightRow[],
): WeightEntry[] {
  const out: WeightEntry[] = [];
  for (const r of rows ?? []) {
    if (!r || !isFiniteNum(r.weight) || r.weight <= 0) continue;
    const day = utcDayFromTimestamp(r.created_at);
    if (day === null) continue;
    const t = Date.parse(r.created_at);
    out.push({
      date: day,
      scaleKg: r.weight,
      ...(Number.isFinite(t) ? { createdAtMs: t } : {}),
      ...(r.id != null ? { entryId: r.id } : {}),
    });
  }
  return out;
}

/**
 * A timestamptz/ISO string → its UTC calendar day (null when unusable).
 * An explicit designator (Z / ±hh:mm) resolves the TRUE UTC day — an
 * offset can push the moment across UTC midnight; a bare date (or an
 * offset-less string) IS its own UTC day — a deterministic choice that
 * never depends on the host clock.
 */
function utcDayFromTimestamp(ts: string): string | null {
  if (typeof ts !== "string" || ts.length < 10) return null;
  const head = ts.slice(0, 10);
  if (parseIsoDay(head) === null) return null;
  if (ts.length > 10 && /(?:Z|z|[+-]\d{2}:\d{2})\s*$/.test(ts.slice(10))) {
    const epoch = Date.parse(ts);
    if (Number.isFinite(epoch)) {
      return new Date(epoch).toISOString().slice(0, 10);
    }
  }
  return head;
}

/** The food_logs slice the calorie feed reads (log_date + calories). */
export interface FoodLogCalorieRow {
  log_date: string;
  calories: number | null;
}

/**
 * food_logs → FoodDayEntry[]: calories summed per diary day (log_date is
 * a plain DATE — no tz — the day the member logged on; the denormalized
 * calories column is already grams-scaled at logging time). Rows with
 * unusable values are dropped; the output is ascending by date.
 */
export function foodDaysFromLogRows(
  rows: readonly FoodLogCalorieRow[],
): FoodDayEntry[] {
  const byDay = new Map<string, number>();
  for (const r of rows ?? []) {
    if (!r || parseIsoDay(r.log_date) === null) continue;
    if (!isFiniteNum(r.calories)) continue;
    byDay.set(r.log_date, (byDay.get(r.log_date) ?? 0) + r.calories);
  }
  return [...byDay.entries()]
    .sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))
    .map(([date, calories]) => ({ date, calories }));
}

/* -------------------------------------------------------------------------- */
/* The engine                                                                  */
/* -------------------------------------------------------------------------- */

/**
 * One point per calendar day — the LATEST-CREATED weigh-in wins (the
 * member re-weighed later that day), ascending by date, trend seeded at
 * scale (computeEmaTrendSeries fills the trend).
 */
export function resolveDailyWeights(
  entries: readonly WeightEntry[],
): WeightTrendPoint[] {
  const byDate = new Map<string, WeightEntry>();
  for (const e of entries ?? []) {
    if (!e || !isFiniteNum(e.scaleKg) || e.scaleKg <= 0) continue;
    if (parseIsoDay(e.date) === null) continue;
    const prev = byDate.get(e.date);
    if (!prev || (e.createdAtMs ?? 0) >= (prev.createdAtMs ?? 0)) {
      byDate.set(e.date, e);
    }
  }
  return [...byDate.values()]
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
    .map((e) => ({
      date: e.date,
      scaleKg: e.scaleKg,
      trendKg: e.scaleKg,
      ...(e.entryId != null ? { entryId: e.entryId } : {}),
    }));
}

/**
 * Time-adjusted EMA over the daily weight points: αeff = 1−(1−0.1)^gap
 * — a gap of days weighs MORE than a single day (the reference law; the
 * first point seeds the trend). Gap is clamped to ≥ 1 (same-day points
 * still move the trend by one α step).
 */
export function computeEmaTrendSeries(
  points: readonly WeightTrendPoint[],
): WeightTrendPoint[] {
  const out: WeightTrendPoint[] = [];
  let trend: number | null = null;
  let prevDate: string | null = null;
  for (const p of points ?? []) {
    if (!p || !isFiniteNum(p.scaleKg)) continue;
    if (trend === null || prevDate === null) {
      trend = p.scaleKg;
    } else {
      const gap = Math.max(1, dayDiff(prevDate, p.date));
      const alphaEff = 1 - Math.pow(1 - EMA_ALPHA_PER_DAY, gap);
      trend = trend + alphaEff * (p.scaleKg - trend);
    }
    prevDate = p.date;
    out.push({ ...p, trendKg: trend });
  }
  return out;
}

interface WindowCalc {
  loggedFoodDays: number;
  weighInDays: number;
  spanDays: number;
  avgCalories: number | null;
  observedTdee: number | null;
  weeklyRateKg: number | null;
  ready: boolean;
}

/**
 * The trailing 21-day window ending on endDate: counts food days (each
 * at ≥ 40% of the CURRENT target — a partial day counts as a full
 * eating day with its own actual calories), weigh-in days, the span
 * between the window's first and last weigh-in, then the trend math:
 * weeklyRate = Δtrend/span × 7 and observed TDEE = avg − Δtrend/span ×
 * 7700, clamped 1000–6000. Ready = ALL THREE thresholds + a computable
 * TDEE.
 */
function computeWindow(
  endDate: string,
  series: readonly WeightTrendPoint[],
  dayKcal: ReadonlyMap<string, number>,
  targetCalories: number,
): WindowCalc {
  const startDate = addDays(endDate, -(WINDOW_DAYS - 1));

  let foodDays = 0;
  let kcalSum = 0;
  const threshold = isFiniteNum(targetCalories)
    ? PARTIAL_DAY_RATIO * targetCalories
    : 0;
  for (const [date, kcal] of dayKcal) {
    if (date < startDate || date > endDate) continue;
    if (kcal > 0 && kcal >= threshold) {
      foodDays += 1;
      kcalSum += kcal;
    }
  }

  const win = series.filter((p) => p.date >= startDate && p.date <= endDate);
  const first = win[0];
  const last = win[win.length - 1];
  const spanDays = first && last ? dayDiff(first.date, last.date) : 0;
  const avgCalories = foodDays > 0 ? kcalSum / foodDays : null;

  let observedTdee: number | null = null;
  let weeklyRateKg: number | null = null;
  if (first && last && spanDays > 0) {
    const deltaTrend = last.trendKg - first.trendKg;
    weeklyRateKg = (deltaTrend / spanDays) * 7;
    if (avgCalories !== null) {
      const raw = avgCalories - (deltaTrend / spanDays) * KCAL_PER_KG;
      if (Number.isFinite(raw)) {
        observedTdee = clampNum(raw, TDEE_MIN, TDEE_MAX);
      }
    }
  }
  if (weeklyRateKg !== null && !Number.isFinite(weeklyRateKg)) {
    weeklyRateKg = null;
  }

  const ready =
    foodDays >= MIN_FOOD_DAYS &&
    win.length >= MIN_WEIGH_INS &&
    spanDays >= MIN_SPAN_DAYS &&
    observedTdee !== null;

  return {
    loggedFoodDays: foodDays,
    weighInDays: win.length,
    spanDays,
    avgCalories,
    observedTdee,
    weeklyRateKg,
    ready,
  };
}

/**
 * The adaptive TDEE over the member's own two feeds. The trailing window
 * ends on `today` (or the last weigh-in day when today is unparseable);
 * every weigh-in day in history ALSO gets its own trailing window for
 * the display series (ready windows only). The result is a frozen value:
 * same inputs → same outputs, always (determinism canary).
 */
export function computeAdaptiveTdee(
  input: AdaptiveTdeeInput,
): AdaptiveTdeeResult {
  const { weights, foodDays, targetCalories, today } = input;
  const series = computeEmaTrendSeries(resolveDailyWeights(weights ?? []));

  const dayKcal = new Map<string, number>();
  for (const d of foodDays ?? []) {
    if (!d || !isFiniteNum(d.calories) || parseIsoDay(d.date) === null) {
      continue;
    }
    dayKcal.set(d.date, (dayKcal.get(d.date) ?? 0) + d.calories);
  }

  const endDate =
    parseIsoDay(today) !== null
      ? today
      : (series[series.length - 1]?.date ?? today);
  const calc = computeWindow(endDate, series, dayKcal, targetCalories);

  const tdeeSeries: TdeeSeriesPoint[] = [];
  for (const p of series) {
    const c = computeWindow(p.date, series, dayKcal, targetCalories);
    if (c.ready && c.observedTdee !== null && c.avgCalories !== null) {
      tdeeSeries.push({
        date: p.date,
        observedTdee: c.observedTdee,
        avgCalories: c.avgCalories,
      });
    }
  }

  const latest = series[series.length - 1];
  const estimate =
    input.mifflinTdeeEstimate != null &&
    isFiniteNum(input.mifflinTdeeEstimate)
      ? input.mifflinTdeeEstimate
      : null;

  return {
    status: calc.ready ? "ready" : "calibrating",
    loggedFoodDays: calc.loggedFoodDays,
    requiredFoodDays: MIN_FOOD_DAYS,
    weighInDays: calc.weighInDays,
    requiredWeighInDays: MIN_WEIGH_INS,
    spanDays: calc.spanDays,
    requiredSpanDays: MIN_SPAN_DAYS,
    latestScaleKg: latest ? latest.scaleKg : null,
    latestTrendKg: latest ? latest.trendKg : null,
    weeklyRateKg: calc.ready ? calc.weeklyRateKg : null,
    observedTdee: calc.ready ? calc.observedTdee : null,
    avgCalories: calc.avgCalories,
    mifflinTdeeEstimate: estimate,
    weightSeries: series,
    tdeeSeries,
  };
}

/* -------------------------------------------------------------------------- */
/* The weekly adjustment proposal (RECOMMENDATION ONLY — never applied)      */
/* -------------------------------------------------------------------------- */

/**
 * The weekly adjustment math (the reference's suggestion, Alkemos'
 * single-baseline adaptation): target = roundTo10(observedTdee +
 * goalDelta) clamped to baseline ± 200 kcal (and never below the 500
 * floor); protein stays PINNED at the member's current target; fat
 * never drops under 20% of the proposed calories; carbs absorb the
 * remainder; fiber rides at 14 g / 1000 kcal.
 *
 * Returns null unless the result is ready (acceptance 2's honest
 * calibrating gate — no proposal is ever built on incomplete data),
 * and returns a PURE VALUE (acceptance 3 — nothing writes it anywhere).
 */
export function buildWeeklyAdjustmentProposal(input: {
  result: AdaptiveTdeeResult;
  /** The member's current macro baseline (his current targets). */
  baseline: BaselineMacros;
  /** The member's goal delta (cut −500 / maintain 0 / bulk +400…) — 0 default. */
  goalDeltaKcal?: number;
}): WeeklyAdjustmentProposal | null {
  const { result, baseline } = input;
  if (
    result.status !== "ready" ||
    !isFiniteNum(result.observedTdee) ||
    !isFiniteNum(result.weeklyRateKg)
  ) {
    return null;
  }
  const baselineCalories = baseline.calories;
  if (!isFiniteNum(baselineCalories) || baselineCalories <= 0) return null;

  const goalDelta = isFiniteNum(input.goalDeltaKcal) ? input.goalDeltaKcal! : 0;
  const target = roundTo10(result.observedTdee + goalDelta);
  const proposedCalories = Math.max(
    MIN_TARGET_CALORIES,
    clampNum(
      target,
      baselineCalories - MAX_WEEKLY_SHIFT_KCAL,
      baselineCalories + MAX_WEEKLY_SHIFT_KCAL,
    ),
  );
  const deltaCalories = proposedCalories - baselineCalories;

  // Protein is pinned (the reference law «تثبيت البروتين»): the member's
  // current protein target is held, never scaled, never cut.
  const proteinG = Math.max(0, Math.round(baseline.proteinG));
  // Fat: never below the 20% floor, otherwise scaled with the rebase.
  const fatFloorG = Math.round((proposedCalories * FAT_FLOOR_SHARE) / 9);
  const fatScaledG = Math.round(
    baseline.calories > 0
      ? Math.max(0, baseline.fatG) * (proposedCalories / baseline.calories)
      : fatFloorG,
  );
  const fatG = Math.max(fatFloorG, fatScaledG);
  // Carbs absorb whatever calories remain (never negative).
  const carbsG = Math.max(
    0,
    Math.round((proposedCalories - proteinG * 4 - fatG * 9) / 4),
  );
  const proposedMacros: ProposedMacros = {
    calories: proposedCalories,
    proteinG,
    carbsG,
    fatG,
    fiberG: Math.max(
      0,
      Math.round((proposedCalories / 1000) * FIBER_G_PER_1000_KCAL),
    ),
  };

  return {
    observedTdee: result.observedTdee,
    weeklyRateKg: result.weeklyRateKg,
    currentBaselineCalories: baselineCalories,
    proposedCalories,
    deltaCalories,
    proposedMacros,
  };
}
