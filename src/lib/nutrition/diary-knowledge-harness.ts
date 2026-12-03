/**
 * DIARY-KNOWLEDGE SAMPLE HARNESS CORE — F4-هـ criterion 3 (the F5-هـ
 * frame, plan 04 §F4-هـ: «الحقن يُحسّن جودة الخطط مقيسًا بعينة»), made a
 * PURE, type-checked src module by the F5-هـ review round
 * (2026-12-03).
 *
 * The measurement CLI (scripts/nutrition/diary-knowledge-sample.mts —
 * the dispatch-only workflow's entry) imports THIS core and runs the
 * live generation through it; the canary
 * (src/lib/__tests__/diary-knowledge-sample-harness.test.ts) pins the
 * core directly. Keeping the core HERE means it rides the repo's tsc
 * gate (scripts/ is excluded from the TypeScript program) and stays
 * import-safe for tests with zero CLI guards.
 *
 * WHAT LIVES HERE (pure, deterministic, zero I/O):
 *   - SAMPLE — the FIXED committed measurement sample (6 member
 *     contexts × DRAWS_PER_ARM=2 draws per arm; a fixed spread over
 *     the three goal classes and both languages — never a random or
 *     cherry-picked sample);
 *   - PATTERN_FIXTURE — the diary-fed knowledge-block fixture (the
 *     shapes the weekly runner writes: food_frequency rows carrying
 *     `logs` + calories_by_goal rows carrying `diaries`), fed to the
 *     REAL injector (buildPlatformKnowledgeBlock) by the CLI;
 *   - the PATH-SEPARATED measurement statistics (the review round's
 *     honest-read fix): the LOCAL fallback structurally IGNORES the
 *     knowledge block, so its outcomes are summarized SEPARATELY — a
 *     path's mean/share is computed from that path's draws only.
 *
 * HONESTY LAWS:
 *   - every stat carries its DENOMINATOR (plans, items) — a share
 *     without its denominator is unreadable;
 *   - an empty path answers HONEST NULLS (never a fabricated 0%
 *     from zero items);
 *   - a mean over a small sample is a READING, never statistical
 *     proof of quality improvement — the caller must say so.
 */

import type { ClientContext } from "@/lib/ai-local";

/* ── the FIXED sample (committed — stable across runs, per context) ── */

export type SampleContext = {
  id: string;
  goal: string;
  ctx: ClientContext;
};

const nutrition = (o: Record<string, unknown>) => o;

/** The FIXED sample — the selection method pin: a committed spread (4
 * AR + 2 EN contexts over the three goal classes), never a random or
 * cherry-picked sample. Stable across runs so readings stay
 * comparable. */
export const SAMPLE: SampleContext[] = [
  {
    id: "fat-loss-ar-f-32",
    goal: "خسارة الوزن",
    ctx: {
      name: "سارة",
      nutrition: nutrition({ weight: 78, height: 165, age: 32, gender: "female", target: 70, activity: "moderate" }),
      fitness: { goal: "خسارة الوزن", days: 4 },
    },
  },
  {
    id: "fat-loss-ar-m-40",
    goal: "خسارة الوزن",
    ctx: {
      name: "أحمد",
      nutrition: nutrition({ weight: 95, height: 178, age: 40, gender: "male", target: 85, activity: "light" }),
      fitness: { goal: "تخسيس", days: 3 },
    },
  },
  {
    id: "muscle-ar-m-26",
    goal: "بناء العضل",
    ctx: {
      name: "كريم",
      nutrition: nutrition({ weight: 68, height: 175, age: 26, gender: "male", target: 76, activity: "high" }),
      fitness: { goal: "بناء العضل", days: 5 },
    },
  },
  {
    id: "maintain-ar-f-45",
    goal: "الحفاظ على الوزن",
    ctx: {
      name: "منى",
      nutrition: nutrition({ weight: 64, height: 160, age: 45, gender: "female", target: 64, activity: "moderate" }),
      fitness: { goal: "الحفاظ على الوزن", days: 4 },
    },
  },
  {
    id: "fat-loss-en-m-29",
    goal: "fat loss",
    ctx: {
      name: "Omar",
      nutrition: nutrition({ weight: 88, height: 180, age: 29, gender: "male", target_weight: 80, activity: "moderate" }),
      fitness: { goal: "fat loss", days: 4 },
    },
  },
  {
    id: "muscle-en-m-31",
    goal: "muscle gain",
    ctx: {
      name: "Youssef",
      nutrition: nutrition({ weight: 72, height: 182, age: 31, gender: "male", target_weight: 80, activity: "high" }),
      fitness: { goal: "muscle gain", days: 5 },
    },
  },
];

/** Plans per context per arm (the nondeterminism law: means, never a
 * single-draw verdict — and even the mean is a READING over a small
 * sample, never statistical proof). */
export const DRAWS_PER_ARM = 2;

/** The diary-fed knowledge-block fixture — the shapes the weekly
 * runner writes (food_frequency rows carrying `logs` = distinct
 * member-days + calories_by_goal rows carrying `diaries`). The CLI
 * feeds it to the REAL injector (buildPlatformKnowledgeBlock — zero
 * mock code on the block's path). */
export const PATTERN_FIXTURE = [
  { bucket: "calories_by_goal", key: "fat-loss", payload: { count: 9, avg: 1650, min: 1400, max: 1900, diaries: 6 }, sample_size: 9 },
  { bucket: "calories_by_goal", key: "muscle-gain", payload: { count: 7, avg: 2750, min: 2400, max: 3100, diaries: 4 }, sample_size: 7 },
  { bucket: "calories_by_goal", key: "maintain", payload: { count: 6, avg: 2100, min: 1800, max: 2400, diaries: 3 }, sample_size: 6 },
  { bucket: "macros_by_goal", key: "fat-loss", payload: { count: 9, avg_protein: 132, avg_carbs: 150, avg_fat: 46 }, sample_size: 9 },
  { bucket: "meal_count", key: "4", payload: { count: 14 }, sample_size: 14 },
  { bucket: "food_frequency", key: "بيض مسلوق", payload: { plans: 5, logs: 21, display: "بيض مسلوق" }, sample_size: 26 },
  { bucket: "food_frequency", key: "صدر دجاج", payload: { plans: 4, logs: 18, display: "صدر دجاج مشوي" }, sample_size: 22 },
  { bucket: "food_frequency", key: "أرز", payload: { plans: 3, logs: 15, display: "أرز" }, sample_size: 18 },
  { bucket: "food_frequency", key: "شوفان", payload: { plans: 3, logs: 12, display: "شوفان" }, sample_size: 15 },
  { bucket: "food_frequency", key: "زبادي يوناني", payload: { plans: 2, logs: 11, display: "زبادي يوناني" }, sample_size: 13 },
  { bucket: "food_frequency", key: "بطاطا", payload: { plans: 2, logs: 9, display: "بطاطا حلوة" }, sample_size: 11 },
] as const;

/* ── the path-separated measurement core (the review round's fix) ── */

/** The served path of a generated plan (the separation axis: the
 * local fallback structurally ignores the knowledge block). */
export type ServedPath = "ai" | "local-fallback";

/** One draw's measured outcome — the harness's measurement unit (pure
 * data; a failed draw carries ok:false with served:null and no
 * numbers). */
export type PlanDrawOutcome = {
  arm: "baseline" | "treatment";
  /** null when the draw failed before a plan existed. */
  served: ServedPath | null;
  ok: boolean;
  /** |targetDriftPct| from the independent audit (null when absent). */
  absDriftPct: number | null;
  criticals: number;
  items: number;
  familiarHits: number;
};

/** The path-separated summary of one arm (the honest read: means and
 * shares computed WITHIN a single served path only — the local path
 * never dilutes the ai path's numbers and vice versa). */
export type PathStats = {
  plans: number;
  items: number;
  familiarHits: number;
  criticals: number;
  meanAbsDriftPct: number | null;
  familiarSharePct: number | null;
};

/** Summarize ONE (arm, served-path) cell from the draw outcomes. Only
 * successful draws of that arm AND that path enter — failures (served
 * null) and the other path's draws are never counted in. */
export function summarizeArmPath(
  outcomes: readonly PlanDrawOutcome[],
  arm: "baseline" | "treatment",
  served: ServedPath,
): PathStats {
  let plans = 0;
  let items = 0;
  let familiarHits = 0;
  let criticals = 0;
  const absDrifts: number[] = [];
  for (const o of outcomes) {
    if (o.arm !== arm || o.served !== served || !o.ok) continue;
    plans += 1;
    items += o.items;
    familiarHits += o.familiarHits;
    criticals += o.criticals;
    if (o.absDriftPct !== null) absDrifts.push(o.absDriftPct);
  }
  return {
    plans,
    items,
    familiarHits,
    criticals,
    meanAbsDriftPct: absDrifts.length === 0 ? null : absDrifts.reduce((s, n) => s + n, 0) / absDrifts.length,
    familiarSharePct: items === 0 ? null : (100 * familiarHits) / items,
  };
}

/** Generation failures of one arm (a failed draw has no served path —
 * it belongs to the arm's own failure count, never to a path). */
export function countArmFailures(
  outcomes: readonly PlanDrawOutcome[],
  arm: "baseline" | "treatment",
): number {
  return outcomes.filter((o) => o.arm === arm && !o.ok).length;
}

/** True when the arm carried BOTH served paths — the arm-level blend
 * of a mixed arm is a DILUTED number (the local half structurally
 * ignores the block); the report must say so instead of hiding it. */
export function armIsMixed(
  outcomes: readonly PlanDrawOutcome[],
  arm: "baseline" | "treatment",
): boolean {
  return (
    summarizeArmPath(outcomes, arm, "ai").plans > 0 &&
    summarizeArmPath(outcomes, arm, "local-fallback").plans > 0
  );
}
