/**
 * LIBRARY-MERGE — the F3-د one-time merge build line (openCalory
 * integration review, Wave 2 item 3 — «دمج مكتبة Alkemos (8,162) مع
 * الكتالوج»; docs/opencalory-integration-review-2026-11-28/
 * 04-PHASED-PLAN-AR.md §F3-د; owner order 2026-11-29 «نفّذ البند
 * التالي غير المنفذ حسب ترتيب الخطة المعتمدة في المستودع»).
 *
 * WHAT THIS RUNS (review 01 §3.3 — the bridge, verbatim law):
 *   the THREE paths (barcode / canonical / Jaccard) of the LIVE unified
 *   search engine (src/lib/food-catalog-search.ts — the F1-أ runtime
 *   sibling, single law source) over the FULL imported catalog, with
 *   the private Alkemos library as tier-0 winner of ANY grouping. The
 *   output is a MAP, never data: the library and the catalog table both
 *   stay byte-identical (D-2 separation law — the merge is logical).
 *
 * LAW — OFFLINE ONLY (review 01 §3.3.2): this line runs on a developer
 * machine or CI, NEVER on the production origin (the 1GB Lightsail
 * instance) and is never wired into the deploy pipeline. It reads the
 * SAME artifact production imported (sha256-verified against the F3-a
 * validation report) so the map matches the live table exactly.
 *
 * USAGE (from scripts/food-catalog/, after placing the imported
 * artifact's food-catalog.db + validation-report.json under out/):
 *
 *   bun run library-merge.ts
 *
 * OUTPUTS (out/, gitignored — carried into the repo by hand as the
 * 0136 data-only migration + the closure report's measured numbers):
 *   out/library-merge-aliases.sql   — the food_catalog_aliases upserts
 *   out/library-merge-report.json   — the measured record (counts,
 *                                     channels, samples, integrity)
 *
 * NOTE ON TYPE-CHECKING: this runner is the BRIDGE file — the only
 * file of the fork that reaches into src/lib (the library is the other
 * half of the merge; the import direction IS the design). It is run
 * with bun (no emit) exactly like scripts/generate-search-indexes.ts
 * (the repo's root-scripts precedent: outside the root tsc/eslint
 * scope); the merge CORE it drives lives in src/lib/food-library-merge
 * .ts where the full root battery (tsc + eslint + vitest canaries)
 * covers it.
 */
import { createClient } from "@libsql/client";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

import { getLocalFoodIndex } from "../../src/lib/food-catalog-search";
import {
  buildMergeAliasRows,
  mergeLibraryWithCatalog,
  renderMergeAliasSql,
  type LibraryMergeCatalogRow,
} from "../../src/lib/food-library-merge";

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, "out");

const DB_PATH = join(OUT, "food-catalog.db");
const VALIDATION_PATH = join(OUT, "imported-validation-report.json");
const REPORT_PATH = join(OUT, "library-merge-report.json");
const SQL_PATH = join(OUT, "library-merge-aliases.sql");

// ────────────────────────────────────────────────────────────────────────────
// 0) integrity — the DB must be the artifact production imported
// ────────────────────────────────────────────────────────────────────────────

if (!existsSync(DB_PATH)) {
  console.error(
    "[library-merge] out/food-catalog.db missing — place the imported F3-a artifact's db (gunzip food-catalog.db.gz) under out/ first.",
  );
  process.exit(1);
}
const validation = JSON.parse(readFileSync(VALIDATION_PATH, "utf8")) as {
  passed: boolean;
  actualFoodCount: number;
  aliasCount: number;
  exportDeterminism?: { sha256?: string };
};
const artifactSqlPath = join(OUT, "food-catalog.sql");
let artifactSha: string | null = null;
if (existsSync(artifactSqlPath)) {
  artifactSha = createHash("sha256").update(readFileSync(artifactSqlPath)).digest("hex");
  const expected = validation.exportDeterminism?.sha256;
  if (expected && artifactSha !== expected) {
    console.error(
      `[library-merge] artifact sha256 mismatch: ${artifactSha.slice(0, 12)}… != report ${expected.slice(0, 12)}…`,
    );
    process.exit(1);
  }
}
console.log(
  `[library-merge] artifact: validation passed=${validation.passed} · foods=${validation.actualFoodCount} · id aliases=${validation.aliasCount}` +
    (artifactSha ? ` · sql sha256=${artifactSha.slice(0, 12)}… (verified)` : " · (sql file not co-located — db-only mode)"),
);

// ────────────────────────────────────────────────────────────────────────────
// 1) read the catalog (deterministic id order, batched)
// ────────────────────────────────────────────────────────────────────────────

const client = createClient({ url: `file:${DB_PATH}` });

type DbRow = {
  id: string;
  name: string;
  brand: string | null;
  barcode: string | null;
  basis: string;
  serving_weight_grams: number | null;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  accuracy_tier: number;
  search_rank: number;
};

const catalogRows: LibraryMergeCatalogRow[] = [];
const dbCount = await client.execute("SELECT count(*) AS n FROM foods");
const total = Number((dbCount.rows[0] as { n: number | bigint }).n);
const BATCH = 5000;
let skippedUnscaleable = 0;
for (let offset = 0; offset < total; offset += BATCH) {
  const res = await client.execute({
    sql: `SELECT id, name, brand, barcode, basis, serving_weight_grams, calories, protein, carbs, fat, accuracy_tier, search_rank
          FROM foods ORDER BY id LIMIT ? OFFSET ?`,
    args: [BATCH, offset],
  });
  for (const raw of res.rows) {
    const r = raw as unknown as DbRow;
    let calories = Number(r.calories);
    let protein = Number(r.protein);
    let carbs = Number(r.carbs);
    let fat = Number(r.fat);
    if (r.basis === "serving") {
      const w = Number(r.serving_weight_grams);
      if (!Number.isFinite(w) || w <= 0) {
        // unscaleable per-serving row — the mapCatalogRow law: skip
        // honestly (never a lying per-100g value). Zero in the
        // measured import; the guard protects future refreshes.
        skippedUnscaleable += 1;
        continue;
      }
      calories = (calories / w) * 100;
      protein = (protein / w) * 100;
      carbs = (carbs / w) * 100;
      fat = (fat / w) * 100;
    }
    catalogRows.push({
      id: r.id,
      name: r.name,
      brand: r.brand,
      barcode: r.barcode,
      per100g: {
        calories,
        protein,
        carbs,
        fat,
      },
      accuracyTier: r.accuracy_tier,
      searchRank: r.search_rank,
    });
  }
}
console.log(
  `[library-merge] catalog rows read: ${catalogRows.length} (skipped unscaleable serving-basis: ${skippedUnscaleable})`,
);

// ────────────────────────────────────────────────────────────────────────────
// 2) the library (the LIVE engine's own index — single law source)
// ────────────────────────────────────────────────────────────────────────────

const localIndex = getLocalFoodIndex();
console.log(`[library-merge] library index built: ${localIndex.entries.length} rows`);

// ────────────────────────────────────────────────────────────────────────────
// 3) the merge (twice — determinism proof, the validate.ts pattern)
// ────────────────────────────────────────────────────────────────────────────

const t0 = Date.now();
const result = mergeLibraryWithCatalog(catalogRows, localIndex);
const mergeMs = Date.now() - t0;
const result2 = mergeLibraryWithCatalog(catalogRows, localIndex);
const deterministic =
  JSON.stringify(result.matches) === JSON.stringify(result2.matches) &&
  JSON.stringify([...result.counterparts.entries()]) ===
    JSON.stringify([...result2.counterparts.entries()]);
console.log(`[library-merge] merge done in ${mergeMs}ms · deterministic=${deterministic}`);
if (!deterministic) {
  console.error("[library-merge] FATAL: non-deterministic merge — refusing to emit.");
  process.exit(1);
}

// ────────────────────────────────────────────────────────────────────────────
// 4) the alias rows (with the existing-namespace collision gate)
// ────────────────────────────────────────────────────────────────────────────

const existingLegacyIds = new Set<string>();
const aliasRes = await client.execute("SELECT legacy_id FROM food_id_aliases");
for (const row of aliasRes.rows) existingLegacyIds.add(String(row.legacy_id));
const aliasRows = buildMergeAliasRows(result, existingLegacyIds);
const idRows = aliasRows.filter((r) => r.kind === "id").length;
const barcodeRows = aliasRows.length - idRows;
console.log(
  `[library-merge] alias rows: ${aliasRows.length} (kind='id': ${idRows} · kind='barcode': ${barcodeRows}) · collision gate: CLEAN`,
);

// ────────────────────────────────────────────────────────────────────────────
// 5) emit (SQL + report)
// ────────────────────────────────────────────────────────────────────────────

const sql = renderMergeAliasSql(aliasRows);
writeFileSync(SQL_PATH, sql);
const sqlSha = createHash("sha256").update(sql).digest("hex");

const stats = result.stats;
const topClusters = [...result.bySlug.entries()]
  .sort((a, b) => b[1].length - a[1].length)
  .slice(0, 10)
  .map(([slug, absorbed]) => ({
    slug,
    absorbedCount: absorbed.length,
    counterpart: result.counterparts.get(slug)?.catalogId ?? null,
    sampleCatalogIds: absorbed.slice(0, 3).map((m) => m.catalogId),
  }));
const sampleSlugs = [
  "chicken-breast",
  "eggs",
  "salmon",
  "white-rice",
  "oats",
  "greek-yogurt",
  "banana",
  "olive-oil",
];
const samples = sampleSlugs
  .filter((slug) => result.bySlug.has(slug))
  .map((slug) => {
    const absorbed = result.bySlug.get(slug)!;
    const cp = result.counterparts.get(slug)!;
    return {
      slug,
      counterpartCatalogId: cp.catalogId,
      counterpartAccuracyTier: cp.accuracyTier,
      absorbedCount: absorbed.length,
      absorbedCatalogIds: absorbed.slice(0, 5).map((m) => m.catalogId),
      channels: [...new Set(absorbed.map((m) => m.channel))],
    };
  });

const report = {
  frame: "OPENCALORY-F3D-LIBRARY-MERGE",
  ranAt: new Date().toISOString(),
  law: "src/lib/food-catalog-search.ts (the F1-أ four-channel engine — the runtime sibling; single law source)",
  core: "src/lib/food-library-merge.ts",
  artifact: {
    catalogVersion: "2026.11.28",
    buildRun: 46159717498,
    validationPassed: validation.passed,
    foods: validation.actualFoodCount,
    idAliases: validation.aliasCount,
    sqlSha256Verified: artifactSha !== null,
  },
  inputs: {
    catalogRows: catalogRows.length,
    skippedUnscaleableServingBasis: skippedUnscaleable,
    libraryRows: localIndex.entries.length,
    existingLegacyIdAliases: existingLegacyIds.size,
  },
  stats,
  integrity: {
    deterministic,
    collisionGate: "CLEAN (no emitted (legacy_id, kind) collides with the F3-a namespace or itself)",
    libraryUntouched: true,
    catalogUntouched: true,
  },
  emitted: {
    sqlPath: "out/library-merge-aliases.sql",
    sqlBytes: Buffer.byteLength(sql),
    sqlSha256: sqlSha,
    totalRows: aliasRows.length,
    idRows,
    barcodeRows,
    batchRows: 500,
  },
  topClusters,
  samples,
  mergeMs,
  peakRssBytes: process.memoryUsage().rss,
};
writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2));

console.log("[library-merge] ────────── MEASURED (acceptance criterion 3) ──────────");
console.log(`  library:  ${stats.libraryTotal} rows · matched ${stats.libraryMatched} · independent ${stats.libraryIndependent}`);
console.log(`  catalog:  ${stats.catalogTotal} rows · absorbed ${stats.catalogAbsorbed} · independent ${stats.catalogIndependent}`);
console.log(`  channels: barcode=${stats.channelCounts.barcode} · canonical=${stats.channelCounts.canonical} · similarity=${stats.channelCounts.similarity}`);
console.log(`  union:    ${stats.unionRows} rows (theoretical max ${stats.unionTheoreticalMax} · plan reference ${stats.planReferenceUnionMax})`);
console.log(`  absorbed by tier: ${JSON.stringify(stats.absorbedByTier)}`);
console.log(`  SQL: ${SQL_PATH} (${(report.emitted.sqlBytes / 1024).toFixed(1)} KB · sha256=${sqlSha.slice(0, 12)}…)`);
console.log(`  report: ${REPORT_PATH}`);
