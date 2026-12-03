/**
 * scripts/nutrition/diary-knowledge-sample.mts
 *
 * F4-هـ criterion 3 (the F5-هـ frame — plan 04 §F4-هـ: «الحقن يُحسّن جودة
 * الخطط مقيسًا بعينة»): the SAMPLE MEASUREMENT harness for the diary-fed
 * platform knowledge block. Measures, on a FIXED sample of member
 * contexts, whether plans generated WITH the diary-fed knowledge block
 * differ measurably from plans generated WITHOUT it — through the REAL
 * prompt + validation + audit path (generateNutritionPlanAI), never a
 * mock.
 *
 * WHAT IT MEASURES (per arm — baseline WITHOUT the block vs treatment
 * WITH it):
 *   - |targetDriftPct| — the mean absolute calorie drift from the
 *     member's target (the independent audit's own number riding the
 *     generated content — the plan-generator's existing quality gate);
 *   - critical findings — the audit's critical issue count per arm;
 *   - familiar-food share — the share of plan items whose normalized
 *     name matches one of the diary-fed frequent foods in the block
 *     (the mechanism the block steers: familiar foods as a base with
 *     variety);
 *   - the parse/validation failures (the chain's own gate).
 *
 * HONESTY LAWS:
 *   - The FIXED pattern fixture (committed in this file) carries the
 *     diary signal the canary pins (`logs` — distinct member-days) —
 *     the same shapes the weekly runner writes after this frame.
 *   - Generation is NONDETERMINISTIC (live models + a randomization
 *     seed per call) — the harness therefore generates DRAWS_PER_ARM
 *     plans per context per arm and reports MEANS. Never a single-draw
 *     verdict.
 *   - NOTHING is written anywhere: no DB writes, no job rows — the
 *     plans are generated in-process and discarded (measurement only).
 *
 * USAGE (dispatch-only workflow .github/workflows/diary-knowledge-sample.yml
 * — the grounded-failover-test precedent: REAL calls, REAL keys, NO
 * deploy, NO schedule):
 *   npx --no-install tsx scripts/nutrition/diary-knowledge-sample.mts
 *
 * REQUIRED ENV: at least one AI provider key (the production chain —
 * OPENROUTER_API | OPENROUTER_API_KEY | GROQ_API_KEY | NVIDIA_API_KEY),
 * same env family as evo-weekly-eval.yml.
 *
 * EXIT CODES: 0 = both arms measured and the table printed (the owner
 * reads the verdict — the harness reports, it does not gate);
 * 2 = missing provider keys (nothing measured); 1 = hard failure.
 */

import type { ClientContext } from "../../src/lib/ai-local";

const hasProviderKey = ["OPENROUTER_API", "OPENROUTER_API_KEY", "GROQ_API_KEY", "NVIDIA_API_KEY"].some(
  (k) => Boolean(process.env[k]),
);
if (!hasProviderKey) {
  console.error(
    "[diary-knowledge-sample] ❌ Missing required env: one of OPENROUTER_API | OPENROUTER_API_KEY | GROQ_API_KEY | NVIDIA_API_KEY",
  );
  process.exit(2);
}

/* ── the FIXED sample (committed — stable across runs, per context) ── */

type SampleContext = {
  id: string;
  goal: string;
  ctx: ClientContext;
};

const nutrition = (o: Record<string, unknown>) => o;
const SAMPLE: SampleContext[] = [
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

/** The diary-fed knowledge block fixture — the shapes the weekly runner
 * writes after this frame (food_frequency rows carrying `logs` =
 * distinct member-days + calories_by_goal rows carrying `diaries`).
 * The SAME fixture feeds buildPlatformKnowledgeBlock (the REAL
 * injector — zero mock code on the block's path). */
const PATTERN_FIXTURE = [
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

/** Plans per context per arm (the nondeterminism law: means, never a
 * single-draw verdict). */
const DRAWS_PER_ARM = 2;

async function main(): Promise<void> {
  const { generateNutritionPlanAI } = await import("../../src/lib/plan-generator");
  const { buildPlatformKnowledgeBlock, normalizeFoodName } = await import(
    "../../src/lib/evo-nutrition-learning"
  );

  // The REAL injector builds the treatment block from the fixture rows
  // (the same code the plan processor injects in production).
  const knowledgeBlock = buildPlatformKnowledgeBlock(
    PATTERN_FIXTURE.map((r) => ({ ...r, payload: { ...r.payload } })),
  );
  if (!knowledgeBlock.includes("ويوميات أعضائها الحقيقية")) {
    console.error(
      "[diary-knowledge-sample] ❌ the fixture block does not carry the diary signal — aborting (a broken fixture would measure nothing)",
    );
    process.exit(1);
  }
  const familiarFoods = new Set(
    PATTERN_FIXTURE.filter((r) => r.bucket === "food_frequency").map((r) => normalizeFoodName(r.key)),
  );

  type ArmResult = {
    plans: number;
    failures: number;
    absDrifts: number[];
    criticals: number;
    familiarHits: number;
    items: number;
    /** F4-هـ harness observability (added after the first run): the
     * source distribution — if every plan fell to the LOCAL fallback
     * (which structurally ignores the prompt block), the arm comparison
     * is void and the harness must SAY so instead of printing twins. */
    localFallback: number;
    aiServed: number;
  };
  const emptyArm = (): ArmResult => ({
    plans: 0,
    failures: 0,
    absDrifts: [],
    criticals: 0,
    familiarHits: 0,
    items: 0,
    localFallback: 0,
    aiServed: 0,
  });

  const measure = async (arm: "baseline" | "treatment"): Promise<ArmResult> => {
    const out = emptyArm();
    for (const sample of SAMPLE) {
      for (let draw = 0; draw < DRAWS_PER_ARM; draw++) {
        try {
          const res = await generateNutritionPlanAI(
            sample.ctx,
            undefined,
            arm === "treatment" ? knowledgeBlock : "",
          );
          const content = res.content as {
            daily_calories?: number;
            audit?: { targetDriftPct?: number; criticalFindings?: number };
            meals?: Array<{ items?: Array<{ food?: string }> }>;
          };
          if (!content || !Array.isArray(content.meals) || content.meals.length === 0) {
            out.failures += 1;
            continue;
          }
          out.plans += 1;
          if (String(res.source) === "local-fallback") out.localFallback += 1;
          else out.aiServed += 1;
          const drift = Number(content.audit?.targetDriftPct);
          if (Number.isFinite(drift)) out.absDrifts.push(Math.abs(drift));
          out.criticals += Number(content.audit?.criticalFindings) || 0;
          for (const meal of content.meals ?? []) {
            for (const item of meal.items ?? []) {
              out.items += 1;
              const key = normalizeFoodName(String(item.food ?? ""));
              if (key && familiarFoods.has(key)) out.familiarHits += 1;
            }
          }
        } catch {
          out.failures += 1;
        }
      }
    }
    return out;
  };

  console.log("=== F4-هـ diary-knowledge sample measurement (criterion 3) ===");
  console.log(
    `sample: ${SAMPLE.length} contexts × ${DRAWS_PER_ARM} draws per arm · block: the committed diary-fed fixture (${PATTERN_FIXTURE.filter((r) => r.bucket === "food_frequency").length} foods, 3 goals)`,
  );

  const baseline = await measure("baseline");
  const treatment = await measure("treatment");

  const mean = (xs: number[]) => (xs.length === 0 ? null : xs.reduce((s, n) => s + n, 0) / xs.length);
  const fmt = (v: number | null, suffix = "") => (v === null ? "—" : `${v.toFixed(1)}${suffix}`);

  console.log("arm           | plans | fails | mean |drift%| | criticals | familiar-food share | AI-served / local-fallback");
  console.log("--------------|-------|-------|-------------|-----------|--------------------|-------------------------");
  for (const [name, arm] of [["baseline", baseline], ["treatment", treatment]] as const) {
    const share = arm.items > 0 ? (100 * arm.familiarHits) / arm.items : null;
    console.log(
      `${name.padEnd(14)} | ${String(arm.plans).padStart(5)} | ${String(arm.failures).padStart(5)} | ${fmt(mean(arm.absDrifts)).padStart(11)} | ${String(arm.criticals).padStart(9)} | ${fmt(share, "%").padStart(18)} | ${String(arm.aiServed).padStart(9)} / ${String(arm.localFallback).padStart(14)}`,
    );
  }
  // The honest void warning: if every plan in BOTH arms fell to the
  // LOCAL fallback (which structurally ignores the prompt block), the
  // arm comparison measured NOTHING about the block — say it loudly.
  const totalPlans = baseline.plans + treatment.plans;
  const totalAI = baseline.aiServed + treatment.aiServed;
  if (totalPlans > 0 && totalAI === 0) {
    console.log(
      "\n⚠ VOID MEASUREMENT: every plan fell to the LOCAL fallback (which ignores the prompt\n" +
        "block) — the arm comparison above measured nothing about the knowledge block.\n" +
        "Re-dispatch when the provider chain is healthy (the plan:nutrition chain needs\n" +
        "its keys and quota; the local engine is the production fallback, never the\n" +
        "mechanism under test).",
    );
  }
  console.log(
    "\nHONEST READING: generation is nondeterministic (live models + a per-call seed) — read the\n" +
      "means with the sample sizes above; the mechanism under test is the familiar-food base\n" +
      "(the block asks for familiar foods WITH variety, never verbatim copying). The verdict is\n" +
      "the OWNER's read of this table; the harness reports, it does not gate.",
  );
}

main().catch((e: unknown) => {
  console.error(
    "[diary-knowledge-sample] ❌ hard failure:",
    e instanceof Error ? (e.stack ?? e.message) : e,
  );
  process.exit(1);
});
