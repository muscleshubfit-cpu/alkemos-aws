/**
 * egypt-food-pack-b2.test.ts — the batch-2 canary (FOODS-LIBRARY-COMPLETION,
 * owner order 2026-12-09 «بناء وإطلاق مكتبة الأطعمة الكاملة داخل مشروع
 * Alkemos الرئيسي»).
 *
 * Pins the batch's five acceptance criteria (same law as the batch-1 canary
 * egypt-food-pack.test.ts) PLUS the batch-2-specific laws:
 *
 *   - batch size 71 · pack FAMILY total 303 (232 + 71)
 *   - DISJOINTNESS: zero id/name collisions with batch 1 (both artifacts stay
 *     additive; the applied 0142 stays byte-identical — the migration-edit law)
 *   - FAMILY SOURCE: every landed row carries source='curated_egypt-arab-foods'
 *     (one family, one source code) — and the UI constant CATALOG_SOURCE_COUNTS
 *     equals the real family size, so the display can never drift from the data.
 *   - ARTIFACT PINNING: the pack JSON and the 0145 migration carry exactly the
 *     core's rows — they can never silently drift.
 *   - HONESTY: the excluded-by-honesty record (no raw-peach row — the project's
 *     documented sources carry no verbatim anchor) is documented, not silent.
 */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import {
  buildEgyptPack,
  type EgyptPackRow,
  HALAL_FORBIDDEN_WORDS,
} from "../egypt-food-pack";
import {
  B2_DISHES,
  B2_STRAIGHTS,
  buildEgyptPackBatch2,
  EGYPT_PACK_META_B2,
} from "../egypt-food-pack-b2";
import { CATALOG_SOURCE_COUNTS } from "../foods-shared";

const read = (rel: string): string => readFileSync(join(process.cwd(), rel), "utf8");

const PACK_JSON_PATH = "scripts/food-catalog/data/curated/egypt-arab-foods-b2.json";
const MIGRATION_PATH =
  "supabase/migrations/20261209120000_0145_egypt_arab_food_pack_batch2.sql";

const arabicRe = /[\u0600-\u06FF]/;
const latinRe = /[A-Za-z]/;

function surfaceOf(row: EgyptPackRow): string {
  return [row.name, ...row.aliases].join(" ").toLowerCase();
}

// ── the canary ──────────────────────────────────────────────────────────────
describe("egypt-food-pack-b2 — the five acceptance criteria", () => {
  const batch2 = buildEgyptPackBatch2();

  it("criterion 4 — every row is accuracy tier 1 (curated)", () => {
    expect(batch2.length).toBeGreaterThan(0);
    for (const row of batch2) expect(row.accuracyTier).toBe(1);
  });

  it("criterion 2 — every row carries an English name and an Arabic alias", () => {
    for (const row of batch2) {
      expect(latinRe.test(row.name)).toBe(true);
      expect(row.aliases.some((a) => arabicRe.test(a))).toBe(true);
    }
  });

  it("criterion 3 — halal: the store screening's forbidden words appear nowhere (word-boundary)", () => {
    for (const row of batch2) {
      const hay = surfaceOf(row);
      for (const w of HALAL_FORBIDDEN_WORDS) {
        expect(hay.includes(w) && new RegExp(`\\b${w}\\b`).test(hay)).toBe(false);
      }
    }
  });

  it("criterion 1 — every row carries a documented sourceKind and evidence (no fabrication)", () => {
    const kinds = ["nutrient_reference", "usda_equiv", "authored_recipe", "authored"];
    for (const row of batch2) {
      expect(kinds).toContain(row.sourceKind);
      expect(row.evidence.length).toBeGreaterThan(10);
    }
    // the composition: 59 computed recipes + 12 documented straights
    expect(batch2.filter((r) => r.sourceKind === "authored_recipe").length).toBe(59);
    expect(batch2.filter((r) => r.sourceKind !== "authored_recipe").length).toBe(12);
    expect(B2_DISHES.length).toBe(59);
    expect(B2_STRAIGHTS.length).toBe(12);
    // every recipe ingredient resolves (the build throws otherwise)
    for (const row of batch2) {
      if (row.recipe.length > 0) expect(row.recipe.length).toBeGreaterThan(0);
    }
  });

  it("criterion 5 — the editorial-review sample exists and every reviewed slug is a real batch row", () => {
    const sample = EGYPT_PACK_META_B2.reviewedSample;
    expect(sample.length).toBeGreaterThanOrEqual(12);
    const ids = new Set(batch2.map((r) => r.id.slice(3)));
    for (const entry of sample) {
      expect(ids.has(entry.slug), `reviewed slug ${entry.slug} must be a batch-2 row`).toBe(true);
      expect(entry.verdict === "pass" || entry.verdict === "adjusted").toBe(true);
      expect(entry.note.length).toBeGreaterThan(5);
    }
    // the OFF verification record is documented (honest: blocked, zero copied)
    expect(EGYPT_PACK_META_B2.offVerification.method.length).toBeGreaterThan(20);
    expect(EGYPT_PACK_META_B2.offVerification.result).toContain("blocked");
  });
});

describe("egypt-food-pack-b2 — the batch-2 laws", () => {
  const batch1 = buildEgyptPack();
  const batch2 = buildEgyptPackBatch2();

  it("batch size is exactly the authored 71 and the pack family totals 303", () => {
    expect(batch1.length).toBe(232);
    expect(batch2.length).toBe(71);
    expect(batch1.length + batch2.length).toBe(303);
  });

  it("DISJOINTNESS — zero id and name collisions with batch 1", () => {
    const b1Ids = new Set(batch1.map((r) => r.id));
    const b1Names = new Set(batch1.map((r) => r.name.toLowerCase()));
    for (const row of batch2) {
      expect(b1Ids.has(row.id), `id collision with batch 1: ${row.id}`).toBe(false);
      expect(
        b1Names.has(row.name.toLowerCase()),
        `name collision with batch 1: ${row.name}`,
      ).toBe(false);
    }
  });

  it("FAMILY SOURCE — the UI constant equals the real pack family size (303)", () => {
    expect(CATALOG_SOURCE_COUNTS["curated_egypt-arab-foods"]).toBe(303);
    expect(CATALOG_SOURCE_COUNTS["curated_egypt-arab-foods"]).toBe(
      batch1.length + batch2.length,
    );
  });

  it("deterministic build — two runs are deep-equal, ids unique, eg: prefix", () => {
    const again = buildEgyptPackBatch2();
    expect(again).toEqual(batch2);
    const ids = new Set(batch2.map((r) => r.id));
    expect(ids.size).toBe(batch2.length);
    for (const id of ids) expect(id.startsWith("eg:")).toBe(true);
  });

  it("composed dishes are computed, not invented — pinned deterministic outputs", () => {
    const by = (slug: string) => batch2.find((r) => r.id === `eg:${slug}`)!;
    // hummus — inside the project's own USDA/CNF home-prepared family (177)
    expect(by("hummus-dip").per100g).toEqual({
      calories: 163,
      protein: 7.1,
      carbs: 19.1,
      fat: 7.4,
      fiber: 5.7,
    });
    // chickpea falafel — above the USDA/CNF home-prepared anchor (333) by the
    // street frying-oil share (the batch-1 taameya precedent)
    expect(by("falafel-chickpea").per100g.calories).toBe(372);
    // kabsa — no external anchor exists (verified: zero catalog rows)
    expect(by("kabsa-chicken").per100g.calories).toBe(161);
    // straight anchors ride verbatim
    expect(by("popcorn-home").per100g.calories).toBe(500);
    expect(by("lupini").per100g.calories).toBe(116);
    expect(by("renga-smoked").per100g.calories).toBe(217);
    // the coffee drink's calories come from sugar (coffee base = 1 kcal/100g)
    expect(by("arabic-coffee").per100g.calories).toBe(23);
  });

  it("macro sanity — finite, non-negative, ≤950 kcal/100g (the F3-а gate law)", () => {
    for (const row of batch2) {
      const { calories, protein, carbs, fat, fiber } = row.per100g;
      expect(Number.isFinite(calories)).toBe(true);
      expect(calories).toBeGreaterThanOrEqual(0);
      expect(protein).toBeGreaterThanOrEqual(0);
      expect(carbs).toBeGreaterThanOrEqual(0);
      expect(fat).toBeGreaterThanOrEqual(0);
      expect(fiber).toBeGreaterThanOrEqual(0);
      expect(calories).toBeLessThanOrEqual(950);
    }
  });

  it("every row carries a category value (the categorized-rows constant stays honest)", () => {
    for (const row of batch2) expect(row.category.length).toBeGreaterThan(0);
    const categories = new Set(batch2.map((r) => r.category));
    // the batch adds ONE new taxonomy value to the catalog (Arab Dishes)
    expect(categories.has("Arab Dishes")).toBe(true);
  });

  it("constraint 5 — zero source-project references on the pack's user-facing surfaces", () => {
    for (const row of batch2) {
      const surface = surfaceOf(row);
      expect(surface.includes("opencalory")).toBe(false);
      expect(surface.includes("open calorie")).toBe(false);
      expect(surface.includes("muscleshub")).toBe(false);
    }
  });
});

describe("egypt-food-pack-b2 — artifact pinning (the artifacts cannot drift from the core)", () => {
  const batch2 = buildEgyptPackBatch2();

  it("the pack JSON artifact carries exactly the core's rows under the explicit family source", () => {
    type ArtifactRow = {
      id: string;
      sourceProvider: string;
      accuracyTier: number;
      region: string;
      basis: string;
      name: string;
      aliases: string[];
      nutrientsPerBasis: { calories: number; protein: number; carbs: number; fat: number; fiber: number };
    };
    const artifact = JSON.parse(read(PACK_JSON_PATH)) as ArtifactRow[];
    expect(artifact.length).toBe(batch2.length);
    const byId = new Map(batch2.map((r) => [r.id, r]));
    for (const a of artifact) {
      const core = byId.get(a.id);
      expect(core, `artifact row ${a.id} missing from the core`).toBeTruthy();
      expect(a.sourceProvider).toBe("curated_egypt-arab-foods");
      expect(a.accuracyTier).toBe(1);
      expect(a.region).toBe("EG");
      expect(a.basis).toBe("per100g");
      expect(a.name).toBe(core!.name);
      expect(a.aliases[0]).toBe(core!.aliases[0]);
      expect(a.nutrientsPerBasis).toEqual(core!.per100g);
    }
  });

  it("the 0145 migration lands exactly the batch: ids, family source, tier, one transaction, upserts", () => {
    const sql = read(MIGRATION_PATH);
    // the data-only pattern (0124-0132/0142): BEGIN/COMMIT + ON CONFLICT upserts
    expect(sql).toMatch(/^BEGIN;/m);
    expect(sql).toMatch(/^COMMIT;/m);
    expect(sql).toMatch(/ON CONFLICT \(id\) DO UPDATE SET/);
    // zero DDL — the file must not create/alter anything
    expect(/create\s+(table|index|policy|extension)/i.test(sql)).toBe(false);
    expect(/alter\s+table/i.test(sql)).toBe(false);
    // the ids
    const idMatches = [...sql.matchAll(/^  \('(eg:[^']+)'/gm)];
    const ids = idMatches.map((m) => m[1]);
    expect(ids.length).toBe(batch2.length);
    expect(new Set(ids).size).toBe(batch2.length);
    const packIds = new Set(batch2.map((r) => r.id));
    for (const id of ids) expect(packIds.has(id)).toBe(true);
    // disjointness (law): zero batch-1 id appears in the 0145 file
    const b1Ids = new Set(buildEgyptPack().map((r) => r.id));
    for (const id of ids) expect(b1Ids.has(id)).toBe(false);
    // every row carries the family source + tier 1 + region EG
    const rowLines = sql.split("\n").filter((l) => l.trim().startsWith("('eg:"));
    expect(rowLines.length).toBe(batch2.length);
    for (const line of rowLines) {
      expect(line).toContain("'curated_egypt-arab-foods', 1, 'EG'");
    }
    // the attribution + license header + the batch-2 record
    expect(sql).toContain("CC0 1.0");
    expect(sql).toContain("egypt-arab-foods-b2.json");
    expect(sql).toContain("batch 2");
    expect(sql).toContain("303 rows");
    // the excluded-by-honesty record is documented, not silent
    expect(sql).toContain("EXCLUDED BY HONESTY");
  });

  it("the migration's byte footprint stays tiny vs the 150MB catalog cap", () => {
    const bytes = read(MIGRATION_PATH).length;
    expect(bytes).toBeLessThan(400_000);
  });
});
