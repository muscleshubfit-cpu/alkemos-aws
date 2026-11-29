/**
 * GROUNDING-V2-BENCH — the F4-أ measurement instrument (openCalory
 * integration review Wave 3 item 3; docs/opencalory-integration-review-
 * 2026-11-28/04-PHASED-PLAN-AR.md §F4-أ acceptance criteria 2+3).
 *
 * WHAT IT MEASURES (the two numeric criteria):
 *   criterion 3 — «زمن الاستعلام ≤ الحالي +20%»: per-lookup latency of the
 *     MERGED engine (library v1 verbatim, then the catalog tier) vs the
 *     current v1 engine, over three honest corpora (library hits / library
 *     misses / catalog-only names). Timing belongs to a script, not to a
 *     vitest assert (CI timing asserts are flake, not proof — the F1-أ
 *     p95-script precedent).
 *   criterion 2 — «تغطية أوسع موثقة بنسبة (كم اسمًا إضافيًا يحل الآن)»: the
 *     additional-names ratio over a real catalog-name sample (live mode)
 *     or a synthetic 150k index (offline mode).
 *
 * TWO MODES:
 *   bun run scripts/food-grounding/grounding-v2-bench.ts
 *     → SYNTHETIC 150,000-row index (deterministic, zero network, CI-safe).
 *   NEXT_PUBLIC_SUPABASE_URL=... NEXT_PUBLIC_SUPABASE_ANON_KEY=... \
 *   bun run scripts/food-grounding/grounding-v2-bench.ts --live
 *     → the REAL catalog through the SAME public PostgREST channel the
 *       production warm uses (the F1-أ law) — the live evidence numbers.
 *
 * NOTE ON TYPE-CHECKING: run with bun (no emit) exactly like
 * scripts/generate-search-indexes.ts / scripts/food-catalog/library-merge.ts
 * (the repo's root-scripts precedent: outside the root tsc/eslint scope).
 */

import { findFoodForAIItem } from "../../src/lib/plan-food-grounding";
import {
  findMergedFoodForAIItem,
  setGroundingV2CatalogForTests,
  clearGroundingV2ForTests,
  groundingV2Stats,
  groundingV2WarmState,
  getMergedGroundItemFn,
} from "../../src/lib/plan-food-grounding-v2";
import { FOODS } from "../../src/lib/foods";

const LIVE = process.argv.includes("--live");

/* ─────────────────── The corpora ─────────────────── */

// (a) library-hit corpus — the plan generator's real bilingual item names
// (the F3-د golden corpus, verbatim).
const LIBRARY_HIT_CORPUS = [
  "شوفان مطبوخ", "صدور دجاج مشوية", "أرز أبيض مطبوخ", "بيض مسلوق",
  "لبن زبادي يوناني", "تونة معلبة في الماء", "خبز أسمر", "زيت زيتون",
  "موز", "تفاح أحمر", "لبن رايب", "فاصوليا خضراء",
  "جبن موزاريلا قليلة الدسم", "Greek Yogurt", "Brown Rice", "Olive Oil",
  "Whole Wheat Bread", "Canned Tuna in Water", "Chicken Breast", "Eggs",
  "Oats", "Salmon", "Sweet Potato",
];
// (b) library-miss corpus — v1-null queries (Arabic AI-style names + the two
// F3-د null pins): the honest worst case for the added catalog tier.
const LIBRARY_MISS_CORPUS = [
  "فريك مطبوخ", "طبق خيالي غير موجود إطلاقاً xyz123",
  "كشري مصري بالحمص والبصل", "ملوخية مطبوخة بالفراخ", "حواوشي باللحمة",
  "بط محمر بالفريك", "سمبوسك بالجبن", "فتة بالفتوش", "بيض أومليت بالجبنة",
  "عيش بلدي فينو", "كبدة إسكندراني", "طعمية بالسمسم",
];

/* ─────────────────── timing helpers ─────────────────── */

function timeLookups(corpus: string[], fn: (q: string) => unknown, rounds: number): number[] {
  const times: number[] = [];
  for (let r = 0; r < rounds; r++) {
    for (const q of corpus) {
      const t0 = performance.now();
      fn(q);
      times.push(performance.now() - t0);
    }
  }
  return times;
}

function stats(ms: number[]): { n: number; mean: number; p50: number; p95: number } {
  const sorted = [...ms].sort((a, b) => a - b);
  const sum = sorted.reduce((a, b) => a + b, 0);
  const pick = (p: number) =>
    sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))] ?? 0;
  return {
    n: sorted.length,
    mean: Number((sum / Math.max(1, sorted.length)).toFixed(4)),
    p50: Number(pick(0.5).toFixed(4)),
    p95: Number(pick(0.95).toFixed(4)),
  };
}

function ratio(a: number[], b: number[]): number {
  const ma = stats(a).mean || 1e-9;
  const mb = stats(b).mean || 1e-9;
  return Number((mb / ma).toFixed(3));
}

/* ─────────────────── the bench core (both modes) ─────────────────── */

/** Run the three corpora against v1 (the standalone module — layer-C state
 * is irrelevant to it) and the installed merged engine (synthetic seam or
 * the live warm). No mid-run clears: the v1 baseline is the v1 module by
 * construction, so the comparison is honest with the merged index warm. */
function bench(catalogSize: number, warmLabel: string, catalogSample: string[]) {
  const libHit_v1 = timeLookups(LIBRARY_HIT_CORPUS, findFoodForAIItem, 20);
  const libMiss_v1 = timeLookups(LIBRARY_MISS_CORPUS, findFoodForAIItem, 20);
  const catOnly_v1: number[] = [];
  const coverage = { v1Resolved: 0, v2Resolved: 0, v2Catalog: 0 };

  groundingV2Stats.catalogTierLookups = 0;
  const libHit_v2 = timeLookups(LIBRARY_HIT_CORPUS, findMergedFoodForAIItem, 20);
  const libHitTierLookups = groundingV2Stats.catalogTierLookups;
  const libMiss_v2 = timeLookups(LIBRARY_MISS_CORPUS, findMergedFoodForAIItem, 20);
  const catOnly_v2: number[] = [];
  for (const name of catalogSample) {
    let t0 = performance.now();
    const a = findFoodForAIItem(name);
    catOnly_v1.push(performance.now() - t0);
    if (a) coverage.v1Resolved += 1;
    t0 = performance.now();
    const b = findMergedFoodForAIItem(name);
    catOnly_v2.push(performance.now() - t0);
    if (b) coverage.v2Resolved += 1;
    if (b?.source === "catalog") coverage.v2Catalog += 1;
  }

  // (d) the TIERED corpus — the honest marginal cost of layer C's T1/T2
  // passes: NON-exact queries against the warm index (sample names with the
  // last token dropped → T1 specialization; sample names with a token
  // appended → T2 generalization). The exact-match sample alone would hide
  // the tiered path behind the O(1) exact index.
  const tieredQueries: string[] = [];
  for (let i = 0; i < catalogSample.length; i += 2) {
    const parts = catalogSample[i].split(/,\s*/);
    if (parts.length >= 2) tieredQueries.push(parts.slice(0, -1).join(", ")); // T1 shape
    if (catalogSample[i + 1]) tieredQueries.push(`${catalogSample[i + 1]}, unsalted extra`); // T2 shape
  }
  const tiered_v1 = timeLookups(tieredQueries, findFoodForAIItem, 3);
  const tiered_v2 = timeLookups(tieredQueries, findMergedFoodForAIItem, 3);

  // (e) the GLUED corpus — REVIEW-FIX 2 (2026-11-30): the probe path the
  // review wired in. Sample names with every space/comma removed (the
  // AI-emitted glued-compound class «whiterice»); v1's substring scan cannot
  // bridge the space (near-uniformly null), the merged engine resolves them
  // through the indexed glued probes — this corpus measures the probes'
  // marginal cost on the rarest (post-T1/T2/T3-window) path.
  const gluedQueries = catalogSample
    .slice(0, 200)
    .map((n) => n.replace(/[,\s]+/g, ""))
    .filter((g) => g.length >= 4);
  const glued_v1: number[] = [];
  const glued_v2: number[] = [];
  const gluedCoverage = { v1Resolved: 0, v2Resolved: 0 };
  for (const q of gluedQueries) {
    let t0 = performance.now();
    if (findFoodForAIItem(q)) gluedCoverage.v1Resolved += 1;
    glued_v1.push(performance.now() - t0);
    t0 = performance.now();
    if (findMergedFoodForAIItem(q)) gluedCoverage.v2Resolved += 1;
    glued_v2.push(performance.now() - t0);
  }

  const report = {
    mode: warmLabel,
    libraryRows: FOODS.length,
    catalogRowsIndexed: catalogSize,
    timing: {
      libraryHitCorpus: {
        v1: stats(libHit_v1),
        v2: stats(libHit_v2),
        meanRatioV2OverV1: ratio(libHit_v1, libHit_v2),
        catalogTierLookupsForLibraryHits: libHitTierLookups,
        law: "library hits never reach the catalog tier (ratio ≈ 1.0 by structure)",
      },
      libraryMissCorpus: {
        v1: stats(libMiss_v1),
        v2: stats(libMiss_v2),
        meanRatioV2OverV1: ratio(libMiss_v1, libMiss_v2),
      },
      catalogNameCorpus: {
        v1: stats(catOnly_v1),
        v2: stats(catOnly_v2),
        meanRatioV2OverV1: ratio(catOnly_v1, catOnly_v2),
      },
      tieredCorpus: {
        queries: tieredQueries.length,
        v1: stats(tiered_v1),
        v2: stats(tiered_v2),
        meanRatioV2OverV1: ratio(tiered_v1, tiered_v2),
        law: "the marginal layer-C cost on non-exact queries (T1/T2 token-window passes) — the criterion-relevant path",
      },
      gluedCorpus: {
        queries: gluedQueries.length,
        v1: stats(glued_v1),
        v2: stats(glued_v2),
        meanRatioV2OverV1: ratio(glued_v1, glued_v2),
        v1Resolved: gluedCoverage.v1Resolved,
        v2Resolved: gluedCoverage.v2Resolved,
        law: "REVIEW-FIX 2's indexed glued probes (exact de-glued + longest-prefix + query-prefix) — v1's substring reach restored without the linear scan",
      },
    },
    coverage: {
      sample: catalogSample.length,
      v1Resolved: coverage.v1Resolved,
      v2Resolved: coverage.v2Resolved,
      v2ViaCatalogTier: coverage.v2Catalog,
      additionalNamesResolving: coverage.v2Resolved - coverage.v1Resolved,
      libraryNameForms: FOODS.length * 2,
      note: "the sample ratio extrapolates to the indexed catalog rows; every indexed catalog name resolves through layer C by construction (exact tier)",
    },
  };
  console.log(JSON.stringify(report, null, 2));
}

/* ─────────────────── synthetic mode (offline, CI-safe) ─────────────────── */

const BASES = [
  "quinoa", "millet", "sorghum", "triticale", "buckwheat", "kaniwa", "teff",
  "spelt", "kamut", "amaranth", "farro", "einkorn", "emmer", "fonio",
  "jicama", "chayote", "nopales", "celeriac", "salsify", "romanesco",
  "kohlrabi", "turnip", "rutabaga", "parsnip", "sunchoke", "yuca", "taro",
  "lentil", "chickpea", "fava bean", "mung bean", "adzuki bean", "black bean",
  "kidney bean", "pinto bean", "navy bean", "lima bean", "split pea", "green pea",
  "cashew", "almond", "walnut", "pecan", "pistachio", "hazelnut", "macadamia",
  "barley", "rye", "oat bran", "wheat germ", "rice bran", "cornmeal", "polenta",
  "cassava", "plantain", "breadfruit", "jackfruit", "durian", "mangosteen",
  "persimmon", "papaya", "guava", "passion fruit", "lychee", "rambutan",
  "dragon fruit", "star fruit", "mulberry", "gooseberry", "currant", "elderberry",
  "arugula", "endive", "radicchio", "frisee", "watercress", "bok choy",
  "napa cabbage", "broccolini", "kale", "chard", "collard greens", "purslane",
];
const MODIFIERS = [
  "cooked", "raw", "dried", "ground", "whole grain", "flour", "roasted",
  "boiled", "steamed", "frozen", "canned", "organic", "fresh", "powder",
  "concentrated", "dehydrated", "toasted", "puffed", "sprouted", "malted",
];

type BenchRow = {
  id: string;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  accuracy_tier?: number;
};

function synthRows(count: number): BenchRow[] {
  // Realistic name-shape permutations (word order varies across real catalog
  // sources) with NO v1 filtering — generation is pure string math (fast);
  // the coverage sample then measures v1's own resolution honestly.
  const rows: BenchRow[] = [];
  let n = 0;
  outer: for (let i = 0; i < BASES.length; i++) {
    for (let j = 0; j < MODIFIERS.length; j++) {
      for (let k = 0; k < MODIFIERS.length; k++) {
        if (k === j) continue;
        // five word orders per pair — the mirror-of-reality shape variation
        for (const name of [
          `${BASES[i]}, ${MODIFIERS[j]}, ${MODIFIERS[k]}`,
          `${MODIFIERS[j]}, ${BASES[i]}, ${MODIFIERS[k]}`,
          `${MODIFIERS[j]}, ${MODIFIERS[k]}, ${BASES[i]}`,
          `${BASES[i]}, ${MODIFIERS[k]}, ${MODIFIERS[j]}`,
          `${MODIFIERS[k]}, ${MODIFIERS[j]}, ${BASES[i]}`,
        ]) {
          n += 1;
          rows.push({
            id: `syn:${n}`,
            name,
            calories: 40 + ((n * 7) % 360),
            protein: Number((1 + ((n * 13) % 20)).toFixed(1)),
            carbs: Number((2 + ((n * 11) % 60)).toFixed(1)),
            fat: Number((0.2 + ((n * 17) % 15)).toFixed(1)),
            accuracy_tier: 1 + (n % 4),
          });
          if (rows.length >= count) break outer;
        }
      }
    }
  }
  return rows;
}

/* ─────────────────── live mode (real PostgREST channel) ─────────────────── */

async function restGet(path: string): Promise<unknown> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
  const res = await fetch(`${url}/rest/v1/${path}`, {
    signal: AbortSignal.timeout(10_000),
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      Accept: "application/json",
    },
  });
  if (!res.ok) throw new Error(`rest ${res.status}`);
  return res.json();
}

async function liveSampleNames(): Promise<string[]> {
  // 1,000 names sampled across the table's id space (10 pages × 100 rows at
  // evenly spread offsets — a deterministic spread sample, not a random one).
  const names: string[] = [];
  const total = 147_739; // the measured import count (0123 header; refresh-safe: probe first)
  const pages = 10;
  for (let p = 0; p < pages; p++) {
    const offset = Math.floor(((p + 0.5) / pages) * (total - 100));
    const rows = (await restGet(
      `food_catalog?select=name&order=id.asc&limit=100&offset=${offset}`,
    )) as Array<{ name?: string }>;
    for (const r of rows) if (typeof r.name === "string" && r.name) names.push(r.name);
  }
  return names;
}

/* ─────────────────── main ─────────────────── */

if (LIVE) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
  if (!url || !key) {
    console.error("live mode needs NEXT_PUBLIC_SUPABASE_URL + NEXT_PUBLIC_SUPABASE_ANON_KEY");
    process.exit(1);
  }
  const t0 = performance.now();
  const heapBefore = process.memoryUsage().heapUsed;
  await getMergedGroundItemFn(110_000); // wait for the REAL warm (all-or-nothing)
  const warmMs = performance.now() - t0;
  const heapAfter = process.memoryUsage().heapUsed;
  const state = groundingV2WarmState();
  if (!state.warm || state.rows === null) {
    console.error("live warm failed (silent-fail law — no partial index)");
    process.exit(1);
  }
  const names = await liveSampleNames();
  const warmReport = {
    mode: "live-warm",
    warmMs: Number(warmMs.toFixed(0)),
    rows: state.rows,
    aliases: state.aliases,
    heapDeltaMB: Number(((heapAfter - heapBefore) / 1048576).toFixed(1)),
    rssMB: Number((process.memoryUsage().rss / 1048576).toFixed(1)),
  };
  console.log(JSON.stringify(warmReport, null, 2));
  bench(state.rows, "live", names);
  clearGroundingV2ForTests();
} else {
  const t0 = performance.now();
  const rows = synthRows(150_000);
  const synthMs = performance.now() - t0;
  const installT0 = performance.now();
  setGroundingV2CatalogForTests(rows);
  const buildMs = performance.now() - installT0;
  const info = {
    mode: "synthetic-warm",
    synthMs: Number(synthMs.toFixed(0)),
    indexBuildMs: Number(buildMs.toFixed(0)),
  };
  console.log(JSON.stringify(info, null, 2));
  bench(rows.length, "synthetic-150k", rows.slice(0, 1000).map((r) => r.name));
  clearGroundingV2ForTests();
}
