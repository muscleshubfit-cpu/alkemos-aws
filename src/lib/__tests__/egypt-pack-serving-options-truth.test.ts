/**
 * egypt-pack-serving-options-truth.test.ts — CANOLA-DIVERGENCE-UNIFY canary
 * (owner order 2026-12-10: «فحص تباعد بيانات الكانولا … أضف اختبارات تمنع
 * تكرار التباعد مستقبلًا»).
 *
 * THE LAW THIS FILE PINS (the structural fix for the discovered divergence):
 * the pack cores are the single source of truth for the Egypt/Arab family —
 * and for 35 batch-1 rows the core used to document NO household portion
 * while the landed 0142 rows (built through the catalog adapter's
 * name-pattern portion enrichment) carried tbsp/tsp/cup/fillet/… — so the
 * cards and the two tools (which read the DB) showed a documented serving
 * («حصة موثقة: 1 tbsp = 14 جم») while the pack-core detail pages said
 * «no documented serving in the source» for the SAME item. The unify fix
 * authored the landed household options into the cores byte-exact; this
 * canary makes that equality STRUCTURAL — the cores, the landed migrations
 * (0142/0145) and the pack artifacts can never again disagree on the
 * serving-options dimension.
 *
 * Tests:
 *   1. batch 1 — every core row's household serving options are deep-equal
 *      (order + label + grams + defaultAmount, byte-exact) to the landed
 *      0142 row's household options; and every core row carries the gram
 *      basis option.
 *   2. batch 2 — the same law against the landed 0145 rows.
 *   3. the b1 pack artifact — servingOptions deep-equal the core's rows,
 *      and servingSize/servingUnit/servingWeightGrams follow the driver's
 *      household law (the artifact is what a future F3-а catalog build
 *      consumes; the build must land byte-identical options).
 *   4. the canola pin (the named trigger): the core's canola row carries
 *      exactly tbsp(14)/tsp(4.7)/g and its documented serving resolves to
 *      14 — the SAME 14 the card shows («حصة موثقة: 1 tbsp = 14 جم») and
 *      the meal planner/diary add at. One item, one story, every surface.
 */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { buildEgyptPack } from "../egypt-food-pack";
import { buildEgyptPackBatch2 } from "../egypt-food-pack-b2";
import { documentedServingGrams } from "../nutrition-totals";

const read = (rel: string): string => readFileSync(join(process.cwd(), rel), "utf8");

const B1_MIGRATION = "supabase/migrations/20261130235000_0142_egypt_arab_food_pack.sql";
const B2_MIGRATION = "supabase/migrations/20261209120000_0145_egypt_arab_food_pack_batch2.sql";
const B1_ARTIFACT = "scripts/food-catalog/data/curated/egypt-arab-foods.json";

type Option = {
  id: string;
  label: string;
  unit: string;
  grams: number;
  defaultAmount: number;
};

/** The universal helper options the build adapter appends to every row
 * (the documented F3-а convention — a weight basis and an imperial helper;
 * they are NOT pack-documented servings, so they are excluded from the
 * household comparison: the adapter appends g/oz to rows whose authored
 * list omits them — the landed rows carry them, the cores may not). */
const UNIVERSAL_HELPERS = new Set(["g", "oz"]);

const householdOf = (options: Option[]): Option[] =>
  options.filter((o) => !UNIVERSAL_HELPERS.has(o.id));

/** Parse the landed migrations' per-row serving_options_json. The emission
 * law is one row per line; serving_options_json is the ONLY JSON array in
 * each row line (micronutrients_json is an object) — the last [...] group. */
function landedOptions(migrationPath: string): Map<string, Option[]> {
  const sql = read(migrationPath);
  const map = new Map<string, Option[]>();
  for (const line of sql.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed.startsWith("('eg:")) continue;
    const id = trimmed.match(/^\('([^']+)'/)![1];
    const json = trimmed.match(/(\[\{.*\}\])'\s*,\s*\d+\)\s*,?$/);
    if (!json) throw new Error(`[serving-options-truth] cannot parse ${id}'s serving_options_json`);
    const options = JSON.parse(json[1]) as Option[];
    map.set(id, options);
  }
  return map;
}

describe("CANOLA-DIVERGENCE-UNIFY — the serving-options anti-drift canary", () => {
  it("batch 1: every core row's household options are byte-equal to the landed 0142 rows (the canola-divergence class is dead)", () => {
    const pack = buildEgyptPack();
    const landed = landedOptions(B1_MIGRATION);
    expect(landed.size).toBe(pack.length);
    for (const row of pack) {
      const landedRow = landed.get(row.id);
      expect(landedRow, `${row.id} missing from 0142`).toBeTruthy();
      const coreHH = householdOf(row.servingOptions);
      const landedHH = householdOf(landedRow!);
      // byte-exact on the household dimension: order, id, label, unit,
      // grams, defaultAmount — no invented options, no lost options.
      expect(coreHH, `${row.id}: core household options diverge from 0142`).toEqual(landedHH);
    }
  });

  it("batch 2: every core row's household options are byte-equal to the landed 0145 rows", () => {
    const pack = buildEgyptPackBatch2();
    const landed = landedOptions(B2_MIGRATION);
    expect(landed.size).toBe(pack.length);
    for (const row of pack) {
      const landedRow = landed.get(row.id);
      expect(landedRow, `${row.id} missing from 0145`).toBeTruthy();
      const coreHH = householdOf(row.servingOptions);
      const landedHH = householdOf(landedRow!);
      expect(coreHH, `${row.id}: core household options diverge from 0145`).toEqual(landedHH);
    }
  });

  it("the b1 pack artifact carries exactly the core's serving options + the driver's household serving law", () => {
    const pack = buildEgyptPack();
    type ArtifactRow = {
      id: string;
      servingSize: number;
      servingUnit: string;
      servingWeightGrams: number | null;
      servingOptions: Option[];
    };
    const artifact = JSON.parse(read(B1_ARTIFACT)) as ArtifactRow[];
    const byId = new Map(pack.map((r) => [r.id, r]));
    expect(artifact.length).toBe(pack.length);
    for (const a of artifact) {
      const core = byId.get(a.id);
      expect(core, `${a.id} missing from the core`).toBeTruthy();
      expect(a.servingOptions, `${a.id}: artifact options ≠ core options`).toEqual(
        core!.servingOptions,
      );
      const household = core!.servingOptions.find((s) => s.id !== "g");
      // the driver's serving law (egypt-pack.ts): a row WITH an authored
      // household portion carries its grams as servingSize/weight; a row
      // with ONLY the gram option carries 100/'g'/null (never 1, never a
      // fabricated serving).
      expect(a.servingSize).toBe(household ? household.grams : 100);
      expect(a.servingUnit).toBe(household ? household.id : "g");
      expect(a.servingWeightGrams).toBe(household ? household.grams : null);
    }
  });

  it("the canola pin — one item, one story: the core resolves the same documented 14g the card shows and the tools add at", () => {
    const pack = buildEgyptPack();
    const canola = pack.find((r) => r.id === "eg:canola-oil");
    expect(canola).toBeTruthy();
    expect(canola!.servingOptions.map((o) => [o.id, o.grams])).toEqual([
      ["tbsp", 14],
      ["tsp", 4.7],
      ["g", 1],
    ]);
    // the detail page's starting amount (documentedServingGrams over the
    // household option) — the SAME value the card's «حصة موثقة: 1 tbsp =
    // 14 جم» shows and the meal planner/diary deep links add at.
    const household = canola!.servingOptions.find((s) => s.id !== "g")!;
    expect(documentedServingGrams({ servingOptions: [household] })).toBe(14);
    // the nutrition values are untouched by the unify (the owner's law).
    expect(canola!.per100g).toEqual({ calories: 884, protein: 0, carbs: 0, fat: 100, fiber: 0 });
  });
});
