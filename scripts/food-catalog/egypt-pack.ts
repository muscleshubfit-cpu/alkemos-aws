/**
 * egypt-pack.ts — the F3-ج one-time pack driver (the library-merge.ts
 * precedent: runs under bun, NO emit, lives OUTSIDE the root tsc include;
 * the core it drives — src/lib/egypt-food-pack.ts — is fully covered by the
 * root battery: tsc + eslint + the egypt-food-pack canary).
 *
 * WHAT IT EMITS (idempotent — re-running rewrites the same bytes):
 *   1. scripts/food-catalog/data/curated/egypt-arab-foods.json — the pack in
 *      the F3-أ build-line FoodItem format. The curated adapter's pack
 *      auto-discovery (adapters/curated.ts readdirSync) picks it up in every
 *      FUTURE catalog build, so the pack is a permanent catalog source (its
 *      tier-1 rows win the build's dedup tier ladder by law).
 *   2. supabase/migrations/20261130235000_0142_egypt_arab_food_pack.sql —
 *      the data-only landing migration (the 0124-0132 pattern: INSERT … ON
 *      CONFLICT (id) DO UPDATE upserts, ONE BEGIN/COMMIT transaction,
 *      attribution header; applied to production by the repo-owned migration
 *      pipeline — never by an agent session).
 *
 * SOURCE-OF-TRUTH LAW: src/lib/egypt-food-pack.ts is the single source of
 * truth. This driver only PROJECTS it into the two artifacts. The canary
 * (src/lib/__tests__/egypt-food-pack.test.ts) pins both artifacts to the
 * core's buildEgyptPack() output — they can never silently drift.
 *
 * Run: bun scripts/food-catalog/egypt-pack.ts
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  buildEgyptPack,
  EGYPT_PACK_LICENSE_HEADER,
  EGYPT_PACK_META,
} from '../../src/lib/egypt-food-pack';
import { loadCuratedFromFiles } from './adapters/curated';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PACK_JSON_PATH = path.join(HERE, 'data', 'curated', 'egypt-arab-foods.json');
const MIGRATION_PATH = path.resolve(
  HERE,
  '../../supabase/migrations/20261130235000_0142_egypt_arab_food_pack.sql',
);

// ── SQL emission law (mirrors export-sql.ts verbatim — one law, two emitters;
//    the fork's own functions are module-private, so the driver mirrors them) ──
function sqlString(value: unknown): string {
  if (value === null || value === undefined) return 'NULL';
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return 'NULL';
    return String(value);
  }
  const text = String(value);
  return `'${text.replace(/'/g, "''")}'`;
}

function sqlNumberOrNull(value: unknown): string {
  if (value === null || value === undefined) return 'NULL';
  const num = Number(value);
  if (!Number.isFinite(num)) return 'NULL';
  return String(num);
}

function sqlIntOrNull(value: unknown): string {
  if (value === null || value === undefined) return 'NULL';
  const num = Number(value);
  if (!Number.isFinite(num)) return 'NULL';
  return String(Math.trunc(num));
}

const FOOD_CATALOG_COLUMNS = [
  'id',
  'barcode',
  'source',
  'accuracy_tier',
  'region',
  'category',
  'name',
  'brand',
  'aliases',
  'basis',
  'serving_size',
  'serving_unit',
  'serving_weight_grams',
  'calories',
  'protein',
  'carbs',
  'fat',
  'fiber',
  'micronutrients_json',
  'serving_options_json',
  'search_rank',
] as const;

type CatalogFoodInput = {
  id: string;
  barcode?: string | null;
  sourceProvider: string;
  accuracyTier: number;
  region: string;
  category: string;
  name: string;
  brand?: string;
  aliases?: string[];
  basis: string;
  servingSize: number;
  servingUnit: string;
  servingWeightGrams?: number | null;
  servingOptions?: Array<{ id: string; label: string; unit: string; grams: number; defaultAmount?: number }>;
  nutrientsPerBasis: { calories: number; protein: number; carbs: number; fat: number; fiber: number };
  micronutrientsPerBasis?: Record<string, number>;
  searchRank: number;
};

const MIGRATION_HEADER = `-- ============================================================================
-- 20261130235000_0142_egypt_arab_food_pack.sql
-- 0142 — OPENCALORY-F3G-EGYPT-ARAB-FOOD-PACK (Wave 4 item 3 of the approved
--        plan docs/opencalory-integration-review-2026-11-28/ — owner order
--        2026-11-30 «نفّذ البند التالي غير المنفذ حسب ترتيب الخطة المعتمدة في
--        المستودع» = F3-ج: the Egyptian/Arab curated CC0 package).
-- ============================================================================
-- WHAT THIS FILE DOES (data-only, idempotent — ZERO DDL, zero touch of any
-- existing table/policy/index; the 0124-0132 data-migration pattern):
--
--   Lands the platform-authored Egyptian/Arab curated food pack into the
--   existing food_catalog table as tier-1 curated rows:
--     * source       = 'curated_egypt-arab-foods' (the F3-أ curated pack
--                      convention — pack filename egypt-arab-foods.json)
--     * accuracy_tier = 1 (curated — the plan's criterion 4)
--     * region       = 'EG'
--     * basis        = 'per100g' for every row (the runtime contract's
--                      honest per-100g law; no scaling surprises)
--   Row count and values are PROJECTED from the single source of truth
--   src/lib/egypt-food-pack.ts (buildEgyptPack()) via the one-time driver
--   scripts/food-catalog/egypt-pack.ts — the repo canary pins the artifact
--   to the core. The pack also lives in the F3-أ build line
--   (scripts/food-catalog/data/curated/egypt-arab-foods.json) so every
--   future catalog build includes it and its tier-1 rows win the build
--   dedup tier ladder.
--
-- DATA ATTRIBUTION (the plan's 05 §1.7 licensing decision):
--   ${EGYPT_PACK_LICENSE_HEADER}
--   The full per-source ledger + the editorial-review + OFF verification
--   records live in scripts/food-catalog/data/curated/EGYPT-ARAB-PACK.md
--   and LICENSES-DATA.md (repo root). Zero rows are copied from Open Food
--   Facts (ODbL) — OFF served ONLY as an independent verification reference.
--
-- HALAL LAW (criterion 3 — the store screening §2-1): the pack carries ZERO
-- pork/alcohol rows (validated structurally by the canary).
--
-- SEPARATION LAW (D-2, migration 0123 header): this file only INSERTs new
-- pack rows by their stable 'eg:*' ids — it never merges, edits, or touches
-- any existing row of food_catalog, the private library, or the aliases map.
-- The runtime query layer (F1-أ's four-channel dedup + tier ladder) handles
-- any logical overlap exactly as it already does for every catalog source.
--
-- Migration law compliance (AGENTS §6 — all in this same commit):
-- INDEX.md row + migration_probes row (strong: source-scoped count past the
-- pack threshold + two sample-row probes) + the egypt-food-pack canary.
-- No types.ts change (data-only — the 0136 precedent).
-- ============================================================================

BEGIN;

`;

function main(): void {
  const rows = buildEgyptPack();

  // ── 1) the pack JSON (the F3-أ FoodItem format) ──────────────────────────
  // Serving law (the imported catalog's convention — the 0124 CNF sample):
  // a per-100g row WITH an authored household portion carries its grams as
  // servingSize/weight (defaultGrams = the portion); a row with ONLY the
  // gram option carries servingSize=100/'g'/weight=null (defaultGrams 100 —
  // the runtime per-100g fallback law). NEVER weight=1 (a 1g default is a
  // lie the runtime would surface as defaultGrams).
  const foodItems = rows.map((r) => {
    const household = r.servingOptions.find((s) => s.id !== "g");
    return {
      id: r.id,
      source: 'catalog',
      accuracyTier: 1,
      category: r.category,
      name: r.name,
      aliases: r.aliases,
      region: 'EG',
      basis: 'per100g',
      servingSize: household ? household.grams : 100,
      servingUnit: household ? household.id : 'g',
      servingWeightGrams: household ? household.grams : null,
      servingOptions: r.servingOptions.map((s) => ({
        id: s.id,
        label: s.label,
        unit: s.unit,
        grams: s.grams,
        defaultAmount: s.defaultAmount,
      })),
      nutrientsPerBasis: r.per100g,
      ...(Object.keys(r.micros).length > 0 ? { micronutrientsPerBasis: r.micros } : {}),
      updatedAt: 1700000000000,
    };
  });

  const packJson = JSON.stringify(foodItems, null, 2) + '\n';
  fs.mkdirSync(path.dirname(PACK_JSON_PATH), { recursive: true });
  fs.writeFileSync(PACK_JSON_PATH, packJson, 'utf8');

  // ── 2) the migration SQL — THROUGH the fork's own adapter transform ──────
  // loadCuratedFromFiles applies the build's quality gate, alias generation,
  // serving enrichment and searchRank — so the landed rows are EXACTLY what
  // a future F3-أ build of this pack would produce (same transform, same law).
  const transformed = loadCuratedFromFiles([
    { filename: 'egypt-arab-foods.json', content: packJson },
  ]);
  if (transformed.length !== rows.length) {
    throw new Error(
      `[egypt-pack] adapter transform changed the row count: ${rows.length} → ${transformed.length}` +
        ' (quality gate drops? fix the pack data — the migration must carry every row)',
    );
  }

  const batches: string[] = [];
  const BATCH = 60;
  for (let i = 0; i < transformed.length; i += BATCH) {
    const chunk = transformed.slice(i, i + BATCH);
    const values = chunk.map((row: CatalogFoodInput) => {
      const v = [
        sqlString(row.id),
        sqlString(row.barcode ?? null),
        sqlString(row.sourceProvider),
        sqlIntOrNull(row.accuracyTier),
        sqlString(row.region),
        sqlString(row.category ?? ''),
        sqlString(row.name),
        sqlString(row.brand ?? ''),
        sqlString((row.aliases ?? []).join(' | ')),
        sqlString(row.basis),
        sqlNumberOrNull(row.servingSize ?? 100),
        sqlString(row.servingUnit ?? 'g'),
        sqlNumberOrNull(row.servingWeightGrams ?? null),
        sqlNumberOrNull(row.nutrientsPerBasis.calories),
        sqlNumberOrNull(row.nutrientsPerBasis.protein),
        sqlNumberOrNull(row.nutrientsPerBasis.carbs),
        sqlNumberOrNull(row.nutrientsPerBasis.fat),
        sqlNumberOrNull(row.nutrientsPerBasis.fiber),
        sqlString(
          row.micronutrientsPerBasis && Object.keys(row.micronutrientsPerBasis).length > 0
            ? JSON.stringify(row.micronutrientsPerBasis)
            : '{}',
        ),
        sqlString(row.servingOptions ? JSON.stringify(row.servingOptions) : '[]'),
        sqlNumberOrNull(row.searchRank),
      ];
      return `(${v.join(', ')})`;
    });
    batches.push(
      `INSERT INTO food_catalog (${FOOD_CATALOG_COLUMNS.join(', ')}) VALUES\n  ${values.join(',\n  ')}\n` +
        `ON CONFLICT (id) DO UPDATE SET\n` +
        FOOD_CATALOG_COLUMNS.filter((c) => c !== 'id')
          .map((c) => `  ${c} = EXCLUDED.${c}`)
          .join(',\n') +
        ';\n',
    );
  }

  const sql =
    MIGRATION_HEADER +
    `-- Pack: ${EGYPT_PACK_META.packId} v${EGYPT_PACK_META.version} — ${rows.length} rows\n` +
    `-- (${rows.filter((r) => r.sourceKind === 'authored_recipe').length} authored recipes · ` +
    `${rows.filter((r) => r.sourceKind === 'authored' || r.sourceKind === 'usda_equiv').length} authored/USDA-equivalent straights · ` +
    `${rows.filter((r) => r.sourceKind === 'nutrient_reference').length} nutrient_reference-verbatim)\n\n` +
    batches.join('\n') +
    '\nCOMMIT;\n';
  fs.writeFileSync(MIGRATION_PATH, sql, 'utf8');

  console.log(`[egypt-pack] ${rows.length} rows`);
  console.log(`[egypt-pack] pack JSON  → ${PACK_JSON_PATH} (${(packJson.length / 1024).toFixed(1)} KB)`);
  console.log(`[egypt-pack] migration  → ${MIGRATION_PATH} (${(sql.length / 1024).toFixed(1)} KB)`);
}

main();
