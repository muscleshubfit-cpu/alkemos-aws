/**
 * egypt-pack-b2.ts — the batch-2 pack driver (the egypt-pack.ts precedent:
 * runs under bun, NO emit, lives OUTSIDE the root tsc include; the core it
 * drives — src/lib/egypt-food-pack-b2.ts — is fully covered by the root
 * battery: tsc + eslint + the egypt-food-pack-b2 canary).
 *
 * WHAT IT EMITS (idempotent — re-running rewrites the same bytes):
 *   1. scripts/food-catalog/data/curated/egypt-arab-foods-b2.json — the
 *      batch in the F3-а build-line FoodItem format, carrying an EXPLICIT
 *      "sourceProvider": "curated_egypt-arab-foods" (the adapter's
 *      explicit-source extension) so the auto-discovery keeps the whole pack
 *      family (batch 1 + batch 2 = 303 rows) under ONE source code in every
 *      future F3-а catalog build.
 *   2. supabase/migrations/20261209120000_0145_egypt_arab_food_pack_batch2.sql
 *      — the data-only landing migration (the 0142 pattern: INSERT … ON
 *      CONFLICT (id) DO UPDATE upserts, ONE BEGIN/COMMIT transaction,
 *      attribution header; applied to production by the repo-owned
 *      migration pipeline — never by an agent session).
 *
 * SEPARATION LAW (D-2 + the migration-edit law): batch 1's artifacts are
 * byte-identical and untouched — its APPLIED migration 0142 is immutable and
 * its pack JSON stays pinned to the batch-1 core. This driver only adds the
 * NEW 71 rows by their new 'eg:*' ids (disjointness proven by the canary).
 *
 * Run: bun scripts/food-catalog/egypt-pack-b2.ts
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  buildEgyptPackBatch2,
  EGYPT_PACK_LICENSE_HEADER_B2,
  EGYPT_PACK_META_B2,
} from '../../src/lib/egypt-food-pack-b2';
import { loadCuratedFromFiles } from './adapters/curated';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PACK_JSON_PATH = path.join(HERE, 'data', 'curated', 'egypt-arab-foods-b2.json');
const MIGRATION_PATH = path.resolve(
  HERE,
  '../../supabase/migrations/20261209120000_0145_egypt_arab_food_pack_batch2.sql',
);

// ── SQL emission law (mirrors egypt-pack.ts / export-sql.ts verbatim) ──────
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
-- 20261209120000_0145_egypt_arab_food_pack_batch2.sql
-- 0145 — FOODS-LIBRARY-COMPLETION batch 2 (owner order 2026-12-09 «بناء وإطلاق
--        مكتبة الأطعمة الكاملة داخل مشروع Alkemos الرئيسي» — the second authored
--        expansion of the F3-ج Egyptian/Arab curated CC0 pack; the ledger:
--        scripts/food-catalog/data/curated/EGYPT-ARAB-PACK.md §10).
-- ============================================================================
-- WHAT THIS FILE DOES (data-only, idempotent — ZERO DDL, zero touch of any
-- existing table/policy/index; the 0124-0132/0142 data-migration pattern):
--
--   Lands batch 2 of the platform-authored Egyptian/Arab curated food pack
--   into the existing food_catalog table as tier-1 curated rows:
--     * source       = 'curated_egypt-arab-foods' (ONE pack family — batch 1
--                      (0142, 232 rows) + this batch keep the same source
--                      code; the explicit-sourceProvider adapter extension
--                      keeps future F3-а rebuilds in the same family)
--     * accuracy_tier = 1 (curated)
--     * region       = 'EG'
--     * basis        = 'per100g' for every row (the honest per-100g law)
--   Row count and values are PROJECTED from the single source of truth
--   src/lib/egypt-food-pack-b2.ts (buildEgyptPackBatch2()) via the one-time
--   driver scripts/food-catalog/egypt-pack-b2.ts — the canary pins the
--   artifact to the core. The batch also lives in the F3-а build line
--   (scripts/food-catalog/data/curated/egypt-arab-foods-b2.json) so every
--   future catalog build includes it and its tier-1 rows win the build
--   dedup tier ladder.
--
--   The 71 new rows: 59 authored recipes (values COMPUTED: Σ[ingredient
--   per-100g × grams] ÷ cooked yield — Egyptian mains/soups/sweets/beverages
--   + Levantine/Gulf staples) + 12 documented straight rows (USDA-equivalent
--   via the Alkemos library rows + Health Canada CNF 'Lupins, Salted
--   (Boiled)' = the exact street brined class + USDA 'Coffee, Brewed' for
--   the coffee base).
--
-- DATA ATTRIBUTION (the 05 §1.7 licensing decision — same law as batch 1):
--   ${EGYPT_PACK_LICENSE_HEADER_B2}
--   The full per-source ledger + the batch-2 recipes + the editorial-review
--   + verification records live in scripts/food-catalog/data/curated/
--   EGYPT-ARAB-PACK.md §10 and LICENSES-DATA.md (repo root). Zero rows are
--   copied from Open Food Facts (ODbL) — OFF served ONLY as an independent
--   verification reference (blocked 503 on this batch's attempts — recorded
--   honestly; zero values taken).
--
-- HALAL LAW: the pack carries ZERO pork/alcohol rows (validated structurally
-- by the canary — the same store screening, word-boundary).
--
-- SEPARATION LAW (D-2, migration 0123 header): this file only INSERTs new
-- pack rows by their stable 'eg:*' ids — it never merges, edits, or touches
-- any existing row of food_catalog, the private library, or the aliases map.
-- All 71 ids are DISJOINT from batch 1's 232 (proven by the canary; the eg:
-- ids of this batch did not exist before this file), so on FIRST application
-- every statement is a pure INSERT — the update arm never fires against a
-- pre-existing row. On a re-run the arm fires only against the batch's OWN
-- rows with values regenerated from the same deterministic core
-- (canary-pinned), landing identical values (double-run-proven on SQLite).
--
-- EXCLUDED BY HONESTY: peach (خوخ) — the project's documented sources carry
-- no plain raw-peach row to anchor a verbatim value; refused rather than
-- guessed (the batch-1 excluded-3 precedent).
--
-- Migration law compliance (AGENTS §6 — all in this same commit):
-- INDEX.md row + migration_probes row (strong: family count past the
-- batch-1 threshold 232 + two sample-row probes) + the egypt-food-pack-b2
-- canary. No types.ts change (data-only — the 0136/0142 precedent).
-- ============================================================================

BEGIN;

`;

function main(): void {
  const rows = buildEgyptPackBatch2();

  // ── 1) the pack JSON (the F3-а FoodItem format + the explicit family source)
  const foodItems = rows.map((r) => {
    const household = r.servingOptions.find((s) => s.id !== 'g');
    return {
      id: r.id,
      sourceProvider: 'curated_egypt-arab-foods',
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
  // (quality gate + alias generation + serving enrichment + searchRank — the
  // same law a future F3-а build of this batch would apply)
  const transformed = loadCuratedFromFiles([
    { filename: 'egypt-arab-foods-b2.json', content: packJson },
  ]);
  if (transformed.length !== rows.length) {
    throw new Error(
      `[egypt-pack-b2] adapter transform changed the row count: ${rows.length} → ${transformed.length}` +
        ' (quality gate drops? fix the pack data — the migration must carry every row)',
    );
  }
  for (const t of transformed) {
    if (t.sourceProvider !== 'curated_egypt-arab-foods') {
      throw new Error(
        `[egypt-pack-b2] adapter lost the explicit family source: got '${t.sourceProvider}'`,
      );
    }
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
    `-- Pack: ${EGYPT_PACK_META_B2.packId} v${EGYPT_PACK_META_B2.version} (batch 2) — ${rows.length} rows\n` +
    `-- (family total after this batch: 232 (0142) + ${rows.length} = ${232 + rows.length} rows)\n` +
    `-- (${rows.filter((r) => r.sourceKind === 'authored_recipe').length} authored recipes · ` +
    `${rows.filter((r) => r.sourceKind !== 'authored_recipe').length} documented straights)\n\n` +
    batches.join('\n') +
    '\nCOMMIT;\n';
  fs.writeFileSync(MIGRATION_PATH, sql, 'utf8');

  console.log(`[egypt-pack-b2] ${rows.length} rows`);
  console.log(`[egypt-pack-b2] pack JSON  → ${PACK_JSON_PATH} (${(packJson.length / 1024).toFixed(1)} KB)`);
  console.log(`[egypt-pack-b2] migration  → ${MIGRATION_PATH} (${(sql.length / 1024).toFixed(1)} KB)`);
}

main();
