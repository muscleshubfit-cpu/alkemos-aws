/**
 * egypt-food-pack.test.ts — F3-ج canary (556).
 *
 * Owner order 2026-11-30 («نفّذ البند التالي غير المنفذ حسب ترتيب الخطة
 * المعتمدة في المستودع: docs/opencalory-integration-review-2026-11-28/»
 * = F3-ج: the Egyptian/Arab curated CC0 package). This canary pins the
 * item's FIVE acceptance criteria (plan 04 §F3-ج) plus the repo's frame
 * laws, so neither the authored core nor either artifact can silently
 * drift:
 *
 *   1. كل صف بمصدر موثق (لا اختلاق) — every row carries sourceKind +
 *      evidence; every recipe ingredient resolves to a documented row; and
 *      THE HONESTY CORE: the nutrient_reference transcription is pinned
 *      against migration 0108's actual seed SQL (parsed here as text — the
 *      notifications-retention/539 file-reading pattern) — every NR-sourced
 *      value must equal the seed VERBATIM.
 *   2. أسماء عربية/إنجليزية — every row: Latin name + Arabic-script alias.
 *   3. توافق حلال (نفس غربلة المتجر) — the store screening's forbidden
 *      words (word-boundary) appear NOWHERE in any row surface.
 *   4. طبقة دقة 1 (منسّق) — every row tier 1 (core AND the landed
 *      migration AND the pack JSON artifact).
 *   5. مراجعة تحريرية بعينة قبل النشر — EGYPT_PACK_META.reviewedSample:
 *      a non-empty deterministic sample whose every slug exists in the pack
 *      and whose verdicts/notes are the recorded editorial outcomes.
 *
 * ARTIFACT PINNING: buildEgyptPack() is the single source of truth —
 * (a) the pack JSON (scripts/food-catalog/data/curated/egypt-arab-foods.json)
 * must carry exactly the core's rows (ids + values), and (b) the data-only
 * migration (0142) must carry exactly the pack's ids with the pack source
 * and tier — the artifacts can never drift from the core.
 *
 * Constraint 5 (zero source-project references on user-facing surfaces):
 * the pack's name/alias surfaces carry no source-project mention.
 */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import {
  buildEgyptPack,
  EGYPT_NR_EXCLUDED,
  EGYPT_NR_TABLE,
  EGYPT_PACK_META,
  HALAL_FORBIDDEN_WORDS,
  type EgyptPackRow,
} from "../egypt-food-pack";

const read = (rel: string): string => readFileSync(join(process.cwd(), rel), "utf8");

const PACK_JSON_PATH = "scripts/food-catalog/data/curated/egypt-arab-foods.json";
const MIGRATION_PATH =
  "supabase/migrations/20261130235000_0142_egypt_arab_food_pack.sql";
const NR_SEED_PATH =
  "supabase/migrations/20261110100000_0108_healthy_recipes_foundation.sql";

// ── helpers ─────────────────────────────────────────────────────────────────
type SeedRow = {
  slug: string;
  nameEn: string;
  nameAr: string;
  per100g: {
    calories: number;
    protein_g: number;
    carbs_g: number;
    fat_g: number;
    fiber_g: number;
    sodium_mg?: number;
    sat_fat_g?: number;
    sugar_g?: number;
  };
  sourceName: string;
};

/** Parse migration 0108's nutrient_reference seed (one tuple per line). */
function parseNrSeed(): SeedRow[] {
  const sql = read(NR_SEED_PATH);
  const body = sql.split("insert into public.nutrient_reference")[1];
  const until = body.indexOf(");\n");
  const lines = body.slice(0, until).split("\n");
  const rows: SeedRow[] = [];
  for (const line of lines) {
    const s = line.trim();
    if (!s.startsWith("('")) continue;
    const m = s.match(
      /^\('([^']+)','([^']*)','([^']*)','([^']*)','(\{.*?\})',(NULL|'[^']*'),'([^']*)','([^']*)',(NULL|[\d.]+),'(\{[^}]*\})'[),]{0,2}$/,
    );
    if (!m) throw new Error(`[canary] unparsed 0108 seed line: ${s.slice(0, 80)}`);
    rows.push({
      slug: m[1],
      nameEn: m[2],
      nameAr: m[3],
      per100g: JSON.parse(m[5]),
      sourceName: m[7],
    });
  }
  return rows;
}

const arabicRe = /[\u0600-\u06FF]/;
const latinRe = /[A-Za-z]/;

function surfaceOf(row: EgyptPackRow): string {
  return [row.name, ...row.aliases].join(" ").toLowerCase();
}

// ── the canary ──────────────────────────────────────────────────────────────
describe("F3-ج egypt-food-pack — the five acceptance criteria", () => {
  const pack = buildEgyptPack();

  it("criterion 4 — every row is accuracy tier 1 (curated)", () => {
    expect(pack.length).toBeGreaterThan(0);
    for (const row of pack) expect(row.accuracyTier).toBe(1);
  });

  it("criterion 2 — every row carries an English name and an Arabic alias", () => {
    for (const row of pack) {
      expect(latinRe.test(row.name)).toBe(true);
      expect(row.aliases.some((a) => arabicRe.test(a))).toBe(true);
    }
  });

  it("criterion 3 — halal: the store screening's forbidden words appear nowhere (word-boundary)", () => {
    for (const row of pack) {
      const hay = surfaceOf(row);
      for (const w of HALAL_FORBIDDEN_WORDS) {
        expect(hay.includes(w) && new RegExp(`\\b${w}\\b`).test(hay)).toBe(false);
      }
    }
  });

  it("criterion 1 — every row carries a documented sourceKind and evidence (no fabrication)", () => {
    const kinds = ["nutrient_reference", "usda_equiv", "authored_recipe", "authored"];
    for (const row of pack) {
      expect(kinds).toContain(row.sourceKind);
      expect(row.evidence.length).toBeGreaterThan(10);
    }
    // every recipe ingredient resolves to a documented row (the build throws otherwise)
    const recipeRows = pack.filter((r) => r.recipe.length > 0);
    expect(recipeRows.length).toBe(58);
  });

  it("criterion 1 (honesty core) — the NR transcription equals migration 0108's seed VERBATIM (169/169)", () => {
    const seed = parseNrSeed();
    expect(seed.length).toBe(169);
    expect(Object.keys(EGYPT_NR_TABLE).length).toBe(169);
    for (const s of seed) {
      const t = EGYPT_NR_TABLE[s.slug];
      expect(t, `NR row ${s.slug} missing from the transcription`).toBeTruthy();
      expect(t.kcal).toBe(s.per100g.calories);
      expect(t.p).toBe(s.per100g.protein_g);
      expect(t.c).toBe(s.per100g.carbs_g);
      expect(t.f).toBe(s.per100g.fat_g);
      expect(t.fib).toBe(s.per100g.fiber_g);
      expect(t.nameEn).toBe(s.nameEn);
      expect(t.nameAr).toBe(s.nameAr);
      expect(t.micros?.sodium ?? null).toBe(
        s.per100g.sodium_mg ?? null,
      );
      expect(t.micros?.satFat ?? null).toBe(s.per100g.sat_fat_g ?? null);
      expect(t.micros?.sugar ?? null).toBe(s.per100g.sugar_g ?? null);
      expect(t.regional).toBe(s.sourceName.includes("Egyptian/Arab"));
    }
  });

  it("criterion 1 — the emitted NR-sourced pack rows carry the seed values verbatim", () => {
    const seed = new Map(parseNrSeed().map((r) => [r.slug, r]));
    const nrRows = pack.filter((r) => r.sourceKind === "nutrient_reference");
    expect(nrRows.length).toBe(169 - EGYPT_NR_EXCLUDED.length);
    for (const row of nrRows) {
      const s = seed.get(row.id.slice(3));
      expect(s, `seed row for ${row.id}`).toBeTruthy();
      expect(row.per100g.calories).toBe(s!.per100g.calories);
      expect(row.per100g.protein).toBe(s!.per100g.protein_g);
      expect(row.per100g.carbs).toBe(s!.per100g.carbs_g);
      expect(row.per100g.fat).toBe(s!.per100g.fat_g);
      expect(row.per100g.fiber).toBe(s!.per100g.fiber_g);
      expect(row.micros.sodiumMg ?? null).toBe(s!.per100g.sodium_mg ?? null);
      expect(row.micros.satFatG ?? null).toBe(s!.per100g.sat_fat_g ?? null);
      expect(row.micros.sugarG ?? null).toBe(s!.per100g.sugar_g ?? null);
    }
    // the excluded rows are documented, not silent
    for (const slug of EGYPT_NR_EXCLUDED)
      expect(pack.find((r) => r.id === `eg:${slug}`)).toBeUndefined();
  });

  it("criterion 5 — the editorial-review sample exists and every reviewed slug is a real pack row", () => {
    const sample = EGYPT_PACK_META.reviewedSample;
    expect(sample.length).toBeGreaterThanOrEqual(12);
    const ids = new Set(pack.map((r) => r.id.slice(3)));
    for (const entry of sample) {
      expect(ids.has(entry.slug)).toBe(true);
      expect(entry.verdict === "pass" || entry.verdict === "adjusted").toBe(true);
      expect(entry.note.length).toBeGreaterThan(5);
    }
    // the OFF verification record is documented
    expect(EGYPT_PACK_META.offVerification.method.length).toBeGreaterThan(20);
  });

  it("the pack honors the plan's 200-400 target and the wave-4 200+ closure criterion", () => {
    expect(pack.length).toBeGreaterThanOrEqual(200);
    expect(pack.length).toBeLessThanOrEqual(400);
    expect(pack.length).toBe(232);
  });

  it("deterministic build — two runs are deep-equal, ids unique, eg: prefix", () => {
    const again = buildEgyptPack();
    expect(again).toEqual(pack);
    const ids = new Set(pack.map((r) => r.id));
    expect(ids.size).toBe(pack.length);
    for (const id of ids) expect(id.startsWith("eg:")).toBe(true);
  });

  it("composed dishes are computed, not invented — pinned deterministic outputs", () => {
    const by = (slug: string) => pack.find((r) => r.id === `eg:${slug}`)!;
    // koshari — independently verified against an OFF product (159 kcal)
    expect(by("koshari").per100g).toEqual({
      calories: 156,
      protein: 5,
      carbs: 25.1,
      fat: 4,
      fiber: 3.6,
    });
    // taameya — the honest middle between USDA falafel (333) and street style
    expect(by("taameya").per100g.calories).toBe(383);
    // feteer — the traditional-home middle (OFF commercial 310, rich classic 560)
    expect(by("feteer-meshaltet").per100g.calories).toBe(518);
    // NR-verbatim regional row rides the seed value
    expect(by("ghee").per100g.calories).toBe(876);
    expect(by("baladi-bread").per100g.calories).toBe(240);
  });

  it("macro sanity — the F3-أ build quality-gate law (finite, non-negative, ≤950 kcal/100g)", () => {
    for (const row of pack) {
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

  it("constraint 5 — zero source-project references on the pack's user-facing surfaces", () => {
    for (const row of pack) {
      const surface = surfaceOf(row);
      expect(surface.includes("opencalory")).toBe(false);
      expect(surface.includes("open calorie")).toBe(false);
      expect(surface.includes("muscleshub")).toBe(false);
    }
  });
});

describe("F3-ج artifact pinning — the artifacts cannot drift from the core", () => {
  const pack = buildEgyptPack();

  it("the pack JSON artifact carries exactly the core's rows (ids + values + tier + region)", () => {
    type ArtifactRow = {
      id: string;
      accuracyTier: number;
      region: string;
      basis: string;
      name: string;
      aliases: string[];
      nutrientsPerBasis: { calories: number; protein: number; carbs: number; fat: number; fiber: number };
    };
    const artifact = JSON.parse(read(PACK_JSON_PATH)) as ArtifactRow[];
    expect(artifact.length).toBe(pack.length);
    const byId = new Map(pack.map((r) => [r.id, r]));
    for (const a of artifact) {
      const core = byId.get(a.id);
      expect(core, `artifact row ${a.id} missing from the core`).toBeTruthy();
      expect(a.accuracyTier).toBe(1);
      expect(a.region).toBe("EG");
      expect(a.basis).toBe("per100g");
      expect(a.name).toBe(core!.name);
      expect(a.aliases[0]).toBe(core!.aliases[0]);
      expect(a.nutrientsPerBasis).toEqual(core!.per100g);
    }
  });

  it("the 0142 migration lands exactly the pack: ids, source, tier, one transaction, upserts", () => {
    const sql = read(MIGRATION_PATH);
    // the data-only pattern (0124-0132): BEGIN/COMMIT + ON CONFLICT upserts
    expect(sql).toMatch(/^BEGIN;/m);
    expect(sql).toMatch(/^COMMIT;/m);
    expect(sql).toMatch(/ON CONFLICT \(id\) DO UPDATE SET/);
    // zero DDL — the file must not create/alter anything
    expect(/create\s+(table|index|policy|extension)/i.test(sql)).toBe(false);
    expect(/alter\s+table/i.test(sql)).toBe(false);
    // the ids
    const idMatches = [...sql.matchAll(/^  \('(eg:[^']+)'/gm)];
    const ids = idMatches.map((m) => m[1]);
    expect(ids.length).toBe(pack.length);
    expect(new Set(ids).size).toBe(pack.length);
    const packIds = new Set(pack.map((r) => r.id));
    for (const id of ids) expect(packIds.has(id)).toBe(true);
    // every row carries the pack source + tier 1 + region EG
    const rowLines = sql.split("\n").filter((l) => l.trim().startsWith("('eg:"));
    expect(rowLines.length).toBe(pack.length);
    for (const line of rowLines) {
      expect(line).toContain("'curated_egypt-arab-foods', 1, 'EG'");
    }
    // the attribution + license header (the 05 §1.7 decision)
    expect(sql).toContain("CC0 1.0");
    expect(sql).toContain("egypt-arab-foods.json");
    expect(sql).toContain("F3-ج");
  });

  it("the migration's byte footprint stays tiny vs the 150MB catalog cap (R9)", () => {
    const bytes = read(MIGRATION_PATH).length;
    expect(bytes).toBeLessThan(400_000);
  });
});
