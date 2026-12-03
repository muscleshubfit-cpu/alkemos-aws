/**
 * scripts/nutrition/diary-knowledge-sample.mts
 *
 * F4-هـ criterion 3 (the F5-هـ frame — plan 04 §F4-هـ: «الحقن يُحسّن جودة
 * الخطط مقيسًا بعينة»): the SAMPLE MEASUREMENT CLI for the diary-fed
 * platform knowledge block. Measures, on the FIXED committed sample
 * (src/lib/nutrition/diary-knowledge-harness.ts — SAMPLE ×
 * DRAWS_PER_ARM), whether plans generated WITH the diary-fed knowledge
 * block differ measurably from plans generated WITHOUT it — through the
 * REAL prompt + validation + audit path (generateNutritionPlanAI),
 * never a mock.
 *
 * THE F5-هـ REVIEW ROUND (2026-12-04) restructure: the pure core (the
 * committed sample, the pattern fixture, the path-separated statistics)
 * moved to src/lib/nutrition/diary-knowledge-harness.ts (type-checked
 * by the repo's tsc gate + pinned by the canary
 * diary-knowledge-sample-harness.test.ts); this file stays the thin
 * LIVE CLI (generation + the printed tables) the dispatch-only
 * workflow runs.
 *
 * PATH SEPARATION (the review round's honest-read fix): the LOCAL
 * fallback structurally IGNORES the knowledge block, so every metric
 * is reported PATH-SEPARATED (ai-served vs local-fallback rows per
 * arm) alongside the arm totals, with the ITEM COUNTS (the share
 * denominators) printed — a mixed-path arm mean is a DILUTED number
 * and the report says so instead of hiding it.
 *
 * HONESTY LAWS:
 *   - Generation is NONDETERMINISTIC (live models + a randomization
 *     seed per call) — the harness generates DRAWS_PER_ARM plans per
 *     context per arm and reports MEANS. Never a single-draw verdict;
 *     and a mean over a tiny mixed sample is a READING, never
 *     statistical proof of quality improvement.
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
 * EXIT CODES: 0 = both arms measured and the tables printed (the owner
 * reads the verdict — the harness reports, it does not gate);
 * 2 = missing provider keys (nothing measured); 1 = hard failure.
 */

import {
  SAMPLE,
  DRAWS_PER_ARM,
  PATTERN_FIXTURE,
  summarizeArmPath,
  countArmFailures,
  armIsMixed,
  type PlanDrawOutcome,
  type ServedPath,
} from "../../src/lib/nutrition/diary-knowledge-harness";

async function main(): Promise<void> {
  const hasProviderKey = ["OPENROUTER_API", "OPENROUTER_API_KEY", "GROQ_API_KEY", "NVIDIA_API_KEY"].some(
    (k) => Boolean(process.env[k]),
  );
  if (!hasProviderKey) {
    console.error(
      "[diary-knowledge-sample] ❌ Missing required env: one of OPENROUTER_API | OPENROUTER_API_KEY | GROQ_API_KEY | NVIDIA_API_KEY",
    );
    process.exit(2);
  }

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

  const outcomes: PlanDrawOutcome[] = [];

  const measure = async (arm: "baseline" | "treatment"): Promise<void> => {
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
            outcomes.push({
              arm,
              served: null,
              ok: false,
              absDriftPct: null,
              criticals: 0,
              items: 0,
              familiarHits: 0,
            });
            continue;
          }
          const served: ServedPath =
            String(res.source) === "local-fallback" ? "local-fallback" : "ai";
          let items = 0;
          let familiarHits = 0;
          for (const meal of content.meals ?? []) {
            for (const item of meal.items ?? []) {
              items += 1;
              const key = normalizeFoodName(String(item.food ?? ""));
              if (key && familiarFoods.has(key)) familiarHits += 1;
            }
          }
          const drift = Number(content.audit?.targetDriftPct);
          outcomes.push({
            arm,
            served,
            ok: true,
            absDriftPct: Number.isFinite(drift) ? Math.abs(drift) : null,
            criticals: Number(content.audit?.criticalFindings) || 0,
            items,
            familiarHits,
          });
        } catch {
          outcomes.push({
            arm,
            served: null,
            ok: false,
            absDriftPct: null,
            criticals: 0,
            items: 0,
            familiarHits: 0,
          });
        }
      }
    }
  };

  console.log("=== F4-هـ diary-knowledge sample measurement (criterion 3) ===");
  console.log(
    `sample: ${SAMPLE.length} contexts × ${DRAWS_PER_ARM} draws per arm · block: the committed diary-fed fixture (${PATTERN_FIXTURE.filter((r) => r.bucket === "food_frequency").length} foods, 3 goals)`,
  );

  await measure("baseline");
  await measure("treatment");

  const mean = (xs: number[]) => (xs.length === 0 ? null : xs.reduce((s, n) => s + n, 0) / xs.length);
  const fmt = (v: number | null, suffix = "") => (v === null ? "—" : `${v.toFixed(1)}${suffix}`);

  /* ── the PATH-SEPARATED table (the F5-هـ review round — the honest
   * read): the local fallback structurally ignores the block, so its
   * rows are reported separately from the ai-served rows, with the
   * ITEM COUNTS (the share denominators) printed. ── */
  console.log(
    "\nPATH-SEPARATED RESULTS (the mechanism under test rides the AI-served path ONLY — the local\nfallback ignores the knowledge block structurally, so its rows are a separate reading, never a blend):",
  );
  console.log("arm          | served         | plans | items | mean |drift%| | criticals | familiar share");
  console.log("-------------|----------------|-------|-------|-------------|-----------|---------------");
  for (const arm of ["baseline", "treatment"] as const) {
    for (const served of ["ai", "local-fallback"] as const) {
      const s = summarizeArmPath(outcomes, arm, served);
      console.log(
        `${arm.padEnd(13)} | ${served.padEnd(15)} | ${String(s.plans).padStart(5)} | ${String(s.items).padStart(5)} | ${fmt(s.meanAbsDriftPct).padStart(11)} | ${String(s.criticals).padStart(9)} | ${fmt(s.familiarSharePct, "%").padStart(13)}`,
      );
    }
  }

  /* ── the arm totals (continuity with the previous runs) + the honest
   * per-path source distribution. ── */
  console.log("\nARM TOTALS (both paths blended — read with the path table above):");
  console.log("arm           | plans | fails | mean |drift%| | criticals | familiar-food share | AI-served / local-fallback");
  console.log("--------------|-------|-------|-------------|-----------|--------------------|-------------------------");
  for (const arm of ["baseline", "treatment"] as const) {
    const armOutcomes = outcomes.filter((o) => o.arm === arm && o.ok);
    const ai = summarizeArmPath(outcomes, arm, "ai");
    const local = summarizeArmPath(outcomes, arm, "local-fallback");
    const share =
      ai.items + local.items > 0
        ? (100 * (ai.familiarHits + local.familiarHits)) / (ai.items + local.items)
        : null;
    const drifts = armOutcomes
      .map((o) => o.absDriftPct)
      .filter((d): d is number => d !== null);
    const criticals = armOutcomes.reduce((s, o) => s + o.criticals, 0);
    console.log(
      `${arm.padEnd(14)} | ${String(armOutcomes.length).padStart(5)} | ${String(countArmFailures(outcomes, arm)).padStart(5)} | ${fmt(mean(drifts)).padStart(11)} | ${String(criticals).padStart(9)} | ${fmt(share, "%").padStart(18)} | ${String(ai.plans).padStart(9)} / ${String(local.plans).padStart(14)}`,
    );
  }

  /* ── the honest-read warnings ── */
  const mixedArms = (["baseline", "treatment"] as const).filter((arm) => armIsMixed(outcomes, arm));
  if (mixedArms.length > 0) {
    console.log(
      `\n⚠ MIXED-PATH ARMS (${mixedArms.join(", ")}): part of each arm's plans fell to the LOCAL fallback,\n` +
        "which structurally IGNORES the knowledge block — the arm-total means above are DILUTED blends.\n" +
        "Read the PATH-SEPARATED table for the mechanism's own numbers; treat any small difference as\n" +
        "sample noise until a run with a healthy provider chain (all-AI arms) or a bigger sample agrees.",
    );
  }
  // The honest void warning: if every plan in BOTH arms fell to the
  // LOCAL fallback (which structurally ignores the prompt block), the
  // arm comparison measured NOTHING about the block — say it loudly.
  const totalPlans = outcomes.filter((o) => o.ok).length;
  const totalAI =
    summarizeArmPath(outcomes, "baseline", "ai").plans +
    summarizeArmPath(outcomes, "treatment", "ai").plans;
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
      "means with the sample sizes above (12 plans per arm is a READING, not statistical proof);\n" +
      "the mechanism under test is the familiar-food base on the AI-SERVED path (the block asks for\n" +
      "familiar foods WITH variety, never verbatim copying), and one metric moving directionally on a\n" +
      "small mixed sample is never sufficient evidence of quality improvement — the verdict is the\n" +
      "OWNER's read of these tables; the harness reports, it does not gate.",
  );
}

main().catch((e: unknown) => {
  console.error(
    "[diary-knowledge-sample] ❌ hard failure:",
    e instanceof Error ? (e.stack ?? e.message) : e,
  );
  process.exit(1);
});
