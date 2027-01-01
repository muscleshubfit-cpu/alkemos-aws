/**
 * FOODS-SHARED — the client-safe slice of the food database.
 *
 * BUNDLE LAW (performance audit 2026-09-05): src/lib/foods.ts is a
 * 3.3MB data file (8,162 foods). Any client component
 * importing it ships the whole array to the browser — /foods was
 * downloading a ~3MB JS chunk on a mobile-first Egyptian audience.
 *
 * This module contains ONLY types, label constants, the pure nutrition
 * calculator, and a count constant — a few hundred bytes. Client
 * components must import from HERE (or receive data via props from a
 * server component). The array itself (FOODS, getFoodBySlug,
 * filterFoods, getRelatedFoods, …) lives in foods.ts which is
 * server-only (`import "server-only"`).
 *
 * FOODS_COUNT is verified against the real array by
 * src/lib/__tests__/library-counts.test.ts — the test fails if the
 * data file grows without this constant being updated.
 */

import { ACCURACY_TIER_LABELS } from "./accuracy-tier";

export type FoodCategory =
  | "protein"
  | "carb"
  | "fat"
  | "vegetable"
  | "fruit"
  | "dairy"
  | "nuts"
  | "snack"
  | "drink";

export type Food = {
  slug: string;
  nameAr: string;
  nameEn: string;
  category: FoodCategory;
  per100g: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    fiber: number;
    sugar: number;
  };
  defaultServingAr: string;
  defaultServingEn: string;
  defaultGrams: number;
  tags: string[];
};

export const CATEGORY_LABELS: Record<FoodCategory, { ar: string; en: string; emoji: string; image: string }> = {
  protein: { ar: "بروتين", en: "Protein", emoji: "🥩", image: "/images/categories/foods/protein.webp" },
  carb: { ar: "كربوهيدرات", en: "Carbs", emoji: "🍚", image: "/images/categories/foods/carb.webp" },
  fat: { ar: "دهون", en: "Fats", emoji: "🥑", image: "/images/categories/foods/fat.webp" },
  vegetable: { ar: "خضار", en: "Vegetables", emoji: "🥦", image: "/images/categories/foods/vegetable.webp" },
  fruit: { ar: "فواكه", en: "Fruits", emoji: "🍎", image: "/images/categories/foods/fruit.webp" },
  dairy: { ar: "ألبان", en: "Dairy", emoji: "🥛", image: "/images/categories/foods/dairy.webp" },
  nuts: { ar: "مكسرات", en: "Nuts", emoji: "🥜", image: "/images/categories/foods/nuts.webp" },
  snack: { ar: "وجبات خفيفة", en: "Snacks", emoji: "🍫", image: "/images/categories/foods/snack.webp" },
  drink: { ar: "مشروبات", en: "Drinks", emoji: "☕", image: "/images/categories/foods/drink.webp" },
};

export const TAG_LABELS: Record<string, { ar: string; en: string; color: string }> = {
  "high-protein": { ar: "عالي البروتين", en: "High Protein", color: "#0071e3" },
  "low-carb": { ar: "قليل الكربوهيدرات", en: "Low Carb", color: "#34c759" },
  "keto-friendly": { ar: "كيتو", en: "Keto", color: "#ff9500" },
  vegan: { ar: "نباتي صرف", en: "Vegan", color: "#34c759" },
  vegetarian: { ar: "نباتي", en: "Vegetarian", color: "#34c759" },
  "low-fat": { ar: "قليل الدهون", en: "Low Fat", color: "#0071e3" },
  "high-fiber": { ar: "عالي الألياف", en: "High Fiber", color: "#8b5cf6" },
  "no-cook": { ar: "بدون طبخ", en: "No Cook", color: "#6e6e73" },
  "quick-prep": { ar: "تحضير سريع", en: "Quick Prep", color: "#ff9500" },
  "good-for-cutting": { ar: "للتخسيس", en: "For Cutting", color: "#ff3b30" },
  "good-for-bulking": { ar: "للتضخيم", en: "For Bulking", color: "#0071e3" },
};

/**
 * Total foods in the CURATED food library ONLY — the foods.ts array
 * (8,162 items). NOT the whole food data: the OPEN CATALOG
 * (food_catalog) is a separate layer with 148,042 records
 * (CATALOG_TOTAL_ROWS — live-verified 2026-12-09 after migration 0145's
 * +71 batch-2 rows) and 129,059 distinct food names
 * (CATALOG_UNIQUE_NAMES), and the Egyptian & Arabic pack family inside
 * it counts 303 documented CC0 foods (EGYPT_ARAB_PACK_COUNT) —
 * different layers, different numbers; do not mix them. Keep in sync
 * with foods.ts (test-enforced by library-counts.test.ts) and with the
 * measured constants below (test-enforced by catalog-constants.test.ts
 * + foods-count-consistency.test.ts).
 */
/**
 * SEO_GEO_AUDIT_2026-12 §P3-17 (owner order 2026-12-28): gram-weighted
 * default servings render their label verbatim — the audit's live finding
 * «Default serving: 100g (100g)» printed the same number twice because
 * the label IS the gram amount. When the serving text already equals the
 * gram weight (e.g. "100g" / "100 جم" / "100 جرام" for defaultGrams 100)
 * the parenthetical is dropped; every other serving keeps the clarifying
 * «label (grams)» shape.
 */
export function defaultServingPhrase(
  servingLabel: string,
  grams: number,
  unit: "g" | "جم",
): string {
  const latinGramOnly =
    servingLabel === `${grams}g` || servingLabel === `${grams} g`;
  const arabicGramOnly =
    servingLabel === `${grams} جم` || servingLabel === `${grams} جرام`;
  if (arabicGramOnly) return servingLabel;
  // SEO-GEO closure 2026-12-28 (P3-17, measured live): the EN label is
  // returned verbatim; an AR surface whose stored label is the Latin
  // gram form ("100g" — the USDA tail rows) gets the Arabic unit so no
  // Latin "g" leaks onto an Arabic page.
  if (latinGramOnly) return unit === "جم" ? `${grams} ${unit}` : servingLabel;
  return `${servingLabel} (${grams}${unit})`;
}

export const FOODS_COUNT = 8162;

// ─────────────────────────────────────────────────────────────────────────────
// FEATURE-DISCOVERY 2026-12-05 — the open food catalog's PUBLIC numbers.
//
// MEASUREMENT PROVENANCE (the live DB is the source of truth — AGENTS §3.1):
// measured 2026-12-05 against production PostgREST (RLS anon read) with
// STABLE pagination (order=id, 148 pages × 1,000 rows — the full table):
//   total rows ........ 147,971  (each row = one deduplicated record with
//                                  its own id — the F3-ب build's contract)
//   distinct names .... 128,988  (case-insensitive; variants keep their own
//                                  data — name+brand pairs: 147,857)
//   distinct categories 366, of which 112,521 rows carry NO category
//                                  (mostly Open Food Facts products).
// The per-source/tier/category constants below are the SAME measurement.
// Re-measure after any catalog refresh (the /api/catalog-foods route's
// `total` is the live value; these constants are the pinned display face
// guarded by src/lib/__tests__/catalog-constants.test.ts).
//
// RE-MEASURED 2026-12-09 (FOODS-LIBRARY-COMPLETION batch 2 — migration 0145
// lands +71 rows of the SAME Egypt/Arab pack family): the projected
// post-landing numbers below are pinned by the egypt-food-pack-b2 canary
// against the pack cores (232 + 71 = 303 family rows) and were LIVE-VERIFIED
// against production PostgREST after the landing: total 148,042 · pack family
// 303 · categorized 35,521 (all 71 new rows carry a category) · distinct
// names 129,059 (the 71 new authored names are unique and disjoint — proven
// by the canary; each new name resolves to exactly one row live).
//   distinct categories 366 → 367 (the batch adds the ONE new taxonomy
//                                  value "Arab Dishes" — 16 rows).
// ─────────────────────────────────────────────────────────────────────────────

/** Total RECORDS in the open catalog (food_catalog) — measured 2026-12-05,
 * +71 batch-2 Egypt/Arab pack rows landed by migration 0145 (2026-12-09,
 * live-verified: 148,042). */
export const CATALOG_TOTAL_ROWS = 148_042;

/** Distinct food NAMES in the open catalog (case-insensitive) — the
 * honest second number the library page shows beside the record count
 * («عدد الأطعمة الفريدة مقابل عدد السجلات» — they differ). */
export const CATALOG_UNIQUE_NAMES = 129_059;

/** The catalog rows that carry a category value (the rest are
 * uncategorized — mostly Open Food Facts products). */
export const CATALOG_CATEGORIZED_ROWS = 35_521;

/** Rows in the open catalog with NO category value. */
export const CATALOG_UNCATEGORIZED_ROWS = 112_521;

/** The accuracy-tier badge labels (accuracy_tier — the F3-a contract:
 * 1 curated · 2 foundation/survey · 3 sr-legacy/cnf · 4 crowd data).
 * Re-exported from the single ladder source `accuracy-tier.ts`
 * (2027-01-02 — one wording for every surface; the classification and
 * the data are untouched). */
export { ACCURACY_TIER_LABELS as CATALOG_TIER_LABELS };

/**
 * The browse filter's SOURCE groups — buckets over the raw `source`
 * column values (measured: 11 distinct values, 2026-12-05). Grouping
 * keeps the filter practical (5 honest choices, not 11 raw codes).
 * `values` are the exact DB strings the API filters with (in.cs.).
 */
export type CatalogSourceGroup = {
  id: string;
  ar: string;
  en: string;
  values: string[];
};

export const CATALOG_SOURCE_GROUPS: CatalogSourceGroup[] = [
  {
    id: "usda",
    ar: "USDA الأمريكي",
    en: "USDA (US)",
    values: ["usda_sr_legacy", "usda_foundation", "usda_fndds", "usda_branded"],
  },
  {
    id: "off",
    ar: "منتجات Open Food Facts",
    en: "Open Food Facts products",
    values: ["openfoodfacts"],
  },
  {
    id: "cnf",
    ar: "الملف الكندي للمغذيات (CNF)",
    en: "Health Canada CNF",
    values: ["cnf"],
  },
  {
    id: "curated",
    ar: "حزم Alkemos المنسّقة",
    en: "Alkemos curated packs",
    values: [
      "curated_egypt-arab-foods",
      "curated_ph-foods",
      "curated_asian-dishes",
      "curated_restaurant-chains",
      "curated_global-dishes",
    ],
  },
];

/**
 * The EXACT per-source row counts — re-measured 2026-12-05
 * (FEATURE-DISCOVERY-REPAIR) with one Prefer:count=exact PostgREST
 * query per source value against production, PLUS a
 * `source=not.in.(the 11 values)` sweep proving ZERO rows carry any
 * other source. The 11 counts sum to CATALOG_TOTAL_ROWS EXACTLY
 * (pinned by catalog-browse-discovery.test.ts) — the phase-564 report
 * carried an earlier mixed-up distribution (sum 147,873) that this
 * constant set supersedes. The Egypt/Arab family count is 303 since
 * 2026-12-09 (batch 2: migration 0145 — canary-cross-pinned to the pack
 * cores 232 + 71).
 */
export const CATALOG_SOURCE_COUNTS: Record<string, number> = {
  openfoodfacts: 112_315,
  usda_branded: 21_818,
  usda_sr_legacy: 5_955,
  usda_fndds: 4_088,
  cnf: 3_076,
  "curated_egypt-arab-foods": 303,
  "curated_ph-foods": 206,
  "curated_asian-dishes": 34,
  "curated_restaurant-chains": 40,
  "curated_global-dishes": 24,
  usda_foundation: 183,
};

/** The per-GROUP totals derived from the same measurement (display hint). */
export const CATALOG_SOURCE_GROUP_TOTALS: Record<string, number> = {
  off: CATALOG_SOURCE_COUNTS.openfoodfacts,
  usda:
    CATALOG_SOURCE_COUNTS.usda_branded +
    CATALOG_SOURCE_COUNTS.usda_sr_legacy +
    CATALOG_SOURCE_COUNTS.usda_fndds +
    CATALOG_SOURCE_COUNTS.usda_foundation,
  cnf: CATALOG_SOURCE_COUNTS.cnf,
  curated:
    CATALOG_SOURCE_COUNTS["curated_egypt-arab-foods"] +
    CATALOG_SOURCE_COUNTS["curated_ph-foods"] +
    CATALOG_SOURCE_COUNTS["curated_asian-dishes"] +
    CATALOG_SOURCE_COUNTS["curated_restaurant-chains"] +
    CATALOG_SOURCE_COUNTS["curated_global-dishes"],
};

/**
 * The main browse CATEGORIES — the top 26 measured values that cover
 * the categorized rows (rows with a category: 35,450). Arabic labels
 * are honest translations of the source taxonomy; the select keeps the
 * English original visible for exactness. `value` is the exact DB
 * string; `count` is the measured row count (display hint, honest).
 */
export type CatalogCategoryOption = {
  value: string;
  ar: string;
  en: string;
  count: number;
};

export const CATALOG_MAIN_CATEGORIES: CatalogCategoryOption[] = [
  { value: "Popcorn, Peanuts, Seeds & Related Snacks", ar: "مقرمشات وبذور", en: "Popcorn, Peanuts, Seeds & Snacks", count: 990 },
  { value: "Cheese", ar: "أجبان", en: "Cheese", count: 949 },
  { value: "Ice Cream & Frozen Yogurt", ar: "مثلجات", en: "Ice Cream & Frozen Yogurt", count: 903 },
  { value: "Vegetables and Vegetable Products", ar: "خضروات", en: "Vegetables", count: 892 },
  { value: "Candy", ar: "حلويات وسكاكر", en: "Candy", count: 733 },
  { value: "Baked Products", ar: "مخبوزات", en: "Baked Products", count: 685 },
  { value: "Cookies & Biscuits", ar: "بسكويت وكوكيز", en: "Cookies & Biscuits", count: 674 },
  { value: "Chips, Pretzels & Snacks", ar: "شيبس ومقرمشات", en: "Chips, Pretzels & Snacks", count: 649 },
  { value: "Breads & Buns", ar: "أرغفة وخبز برغر", en: "Breads & Buns", count: 625 },
  { value: "Cakes, Cupcakes, Snack Cakes", ar: "كيك وكب كيك", en: "Cakes & Cupcakes", count: 599 },
  { value: "Snack, Energy & Granola Bars", ar: "ألواح طاقة وجرانولا", en: "Snack & Energy Bars", count: 532 },
  { value: "Fruit & Vegetable Juice, Nectars & Fruit Drinks", ar: "عصائر ونكتار", en: "Juices & Fruit Drinks", count: 526 },
  { value: "Cereal", ar: "حبوب الإفطار", en: "Cereal", count: 507 },
  { value: "Beef Products", ar: "منتجات لحم البقر", en: "Beef Products", count: 491 },
  { value: "Sweets", ar: "حلويات وسكريات", en: "Sweets", count: 485 },
  { value: "Pickles, Olives, Peppers & Relishes", ar: "مخللات وزيتون", en: "Pickles & Olives", count: 482 },
  { value: "Poultry Products", ar: "منتجات الدواجن", en: "Poultry Products", count: 478 },
  { value: "Beverages", ar: "مشروبات", en: "Beverages", count: 469 },
  { value: "Finfish and Shellfish Products", ar: "أسماك ومأكولات بحرية", en: "Fish & Shellfish", count: 457 },
  { value: "Salad Dressing & Mayonnaise", ar: "صلصات السلطة والمايونيز", en: "Salad Dressing & Mayo", count: 436 },
  { value: "Dairy and Egg Products", ar: "ألبان وبيض", en: "Dairy & Egg Products", count: 431 },
  { value: "Other Snacks", ar: "وجبات خفيفة أخرى", en: "Other Snacks", count: 426 },
  { value: "Chocolate", ar: "شوكولاتة", en: "Chocolate", count: 407 },
  { value: "Pre-Packaged Fruit & Vegetables", ar: "فواكه وخضروات معلبة", en: "Pre-Packaged Fruit & Veg", count: 397 },
  { value: "Dips & Salsa", ar: "غموسات وصلصات", en: "Dips & Salsa", count: 393 },
  { value: "Legumes and Legume Products", ar: "بقوليات", en: "Legumes", count: 376 },
];

/** Popular filter tag ids used by the public food list UI. */
export const POPULAR_TAGS = ["high-protein", "low-carb", "keto-friendly", "vegan", "good-for-cutting", "good-for-bulking"];

// ─────────────────────────────────────────────────────────────────────────────
// FOODS-LIBRARY-VISIBILITY (2026-12-10): the THIRD library's public constants.
//
// The Food Library page now carries THREE libraries side by side:
//   1. the curated library   (FOODS_COUNT = 8,162 — src/lib/foods.ts)
//   2. the Egyptian/Arab pack (EGYPT_ARAB_PACK_COUNT = 303 — the CC0
//      platform-authored family in food_catalog,
//      source='curated_egypt-arab-foods', migrations 0142+0145)
//   3. the open catalog        (CATALOG_TOTAL_ROWS = 148,042)
//
// The Egypt/Arab family is a SUBSET of the open catalog (its 303 rows live
// in food_catalog), but it gets its OWN tab + OWN search on /foods because
// it is the only fully-bilingual, recipe-carrying, region-authored family
// (owner order 2026-12-10: the three libraries must each be visible,
// reachable, and searchable on their own). The source-group object below is
// deliberately SEPARATE from CATALOG_SOURCE_GROUPS: the catalog tab's
// filter pill "Alkemos curated packs" keeps its historical meaning (all 5
// packs = 607 rows), while this group resolves ONLY the Egypt/Arab family
// for the dedicated tab — one source code, two honest views, no overlap
// inside CATALOG_SOURCE_GROUPS (the 11-code no-overlap law stays intact).
// ─────────────────────────────────────────────────────────────────────────────

/** Total rows in the Egyptian/Arab curated pack (the `eg:` family —
 * measured live: 232 batch-1 rows + 71 batch-2 rows = 303, pinned by the
 * egypt-food-pack + egypt-food-pack-b2 canaries against the pack cores). */
export const EGYPT_ARAB_PACK_COUNT = 303;

/** The exact DB source value of the Egypt/Arab pack family. */
export const EGYPT_ARAB_PACK_SOURCE = "curated_egypt-arab-foods";

/** The Egypt/Arab library as a browse source group — the dedicated tab's
 * read path (/api/catalog-foods?source=egypt-arab) resolves through this
 * object; NOT part of CATALOG_SOURCE_GROUPS (see the law above). */
export const EGYPT_ARAB_LIBRARY: {
  id: string;
  ar: string;
  en: string;
  values: string[];
  count: number;
} = {
  id: "egypt-arab",
  ar: "الأطعمة المصرية والعربية",
  en: "Egyptian & Arabic foods",
  values: [EGYPT_ARAB_PACK_SOURCE],
  count: EGYPT_ARAB_PACK_COUNT,
};

/** The Egypt/Arab pack's OWN category filter — the 12 measured taxonomy
 * values of the `eg:` family (live-verified 2026-12-10: one read of all
 * 303 rows' category column; the counts sum to EGYPT_ARAB_PACK_COUNT
 * exactly). The open catalog's top-26 CATALOG_MAIN_CATEGORIES list does
 * NOT carry this family's regional values — the dedicated tab needs its
 * own honest list, exactly like the catalog tab's. */
export const EGYPT_ARAB_CATEGORIES: CatalogCategoryOption[] = [
  { value: "Egyptian Dishes", ar: "أطباق مصرية", en: "Egyptian dishes", count: 58 },
  { value: "Egyptian Pantry", ar: "مخزون المطبخ المصري", en: "Egyptian pantry staples", count: 62 },
  { value: "Egyptian Vegetables", ar: "خضروات مصرية", en: "Egyptian vegetables", count: 36 },
  { value: "Egyptian Grains & Legumes", ar: "حبوب وبقوليات مصرية", en: "Egyptian grains & legumes", count: 27 },
  { value: "Egyptian Proteins", ar: "بروتينات مصرية", en: "Egyptian proteins", count: 22 },
  { value: "Egyptian Sweets", ar: "حلويات مصرية", en: "Egyptian sweets", count: 19 },
  { value: "Egyptian Dairy", ar: "ألبان مصرية", en: "Egyptian dairy", count: 19 },
  { value: "Egyptian Fruits", ar: "فواكه مصرية", en: "Egyptian fruits", count: 19 },
  { value: "Arab Dishes", ar: "أطباق عربية", en: "Arab dishes", count: 16 },
  { value: "Egyptian Beverages", ar: "مشروبات مصرية", en: "Egyptian beverages", count: 14 },
  { value: "Egyptian Breads", ar: "أخباز مصرية", en: "Egyptian breads", count: 6 },
  { value: "Egyptian Soups", ar: "شوربات مصرية", en: "Egyptian soups", count: 5 },
];

// ─────────────────────────────────────────────────────────────────────────────
// The shared Arabic-aware food-text normalizer — moved here from
// food-catalog-search.ts (FOODS-LIBRARY-VISIBILITY 2026-12-10) by the
// normalizeBarcode precedent: this module is the client-safe slice, and the
// server-only foods.ts (filterFoods) needed the law for the library tab's
// Arabic search WITHOUT importing food-catalog-search (which imports
// foods.ts — a cycle). food-catalog-search re-exports it so every existing
// server-side importer (the /api/food-search route · the canaries) keeps
// importing from there unchanged — one law, two exports.
// ─────────────────────────────────────────────────────────────────────────────

/**
 * The shared food-text normalizer — lowercase Latin, strip Arabic
 * diacritics + tatweel, unify alef/ya/ta-marbuta shapes, drop punctuation,
 * collapse spaces, remove the definite article. BOTH sides (query + name)
 * must be normalized before comparing — the in-memory law.
 *
 * FOODS-LIBRARY-VISIBILITY (2026-12-10): the definite-article strip was
 * DEAD CODE since its birth — `\bال` never matched, because JavaScript's
 * \b is ASCII-\w-based and Arabic letters are NOT \w, so no word boundary
 * exists between a space and «ا» (measured: «الملوخيه».replace(/\bال…/)
 * stayed «الملوخيه»). The `(^|\s)ال(?=\S)` form strips the article at the
 * start and after spaces — and ONLY there: «بالملح» keeps its preposition
 * («بال» is not the article). This fixes the curated tab's search AND the
 * unified /api/food-search local half (both ride this law); the
 * plan-ai-validation copy keeps its own frozen law by its bundle law.
 */
export function normalizeFoodText(s: string): string {
  return String(s || "")
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[إأآٱا]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/ـ/g, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/(^|\s)ال(?=\S)/g, "$1");
}

/** The shared stop-word set (bilingual — Arabic + English connectors). */
export const FOOD_TEXT_STOP_WORDS = new Set([
  "و", "او", "أو", "من", "مع", "في", "and", "or", "the", "of", "with",
]);

/**
 * Pure nutrition calculator — no data dependency, safe for client use.
 * (Moved from foods.ts; re-exported there for server-side callers.)
 */
export function calculateNutrition(food: Food, grams: number) {
  if (!grams || grams <= 0 || isNaN(grams)) return null;
  const factor = grams / 100;
  return {
    grams,
    calories: Math.round(food.per100g.calories * factor),
    protein: Math.round(food.per100g.protein * factor * 10) / 10,
    carbs: Math.round(food.per100g.carbs * factor * 10) / 10,
    fat: Math.round(food.per100g.fat * factor * 10) / 10,
    fiber: Math.round(food.per100g.fiber * factor * 10) / 10,
    sugar: Math.round(food.per100g.sugar * factor * 10) / 10,
  };
}

/**
 * The barcode normalizer — digits only, 8-14 length, UPC-A (≤12 digits)
 * zero-padded to EAN-13; anything else is not a barcode (null) — never a
 * crash, never a wildcard. THE shared law of the whole barcode surface
 * (the dedup engine's channel 1 · the F2-ب route param · the client-side
 * manual-entry check — one law, three sides).
 *
 * Moved here from food-catalog-search.ts (F2-ب 2026-11-29) by the
 * calculateNutrition precedent: that module imports the server-only
 * FOODS array, and the client-side scanner/data layer needed the law —
 * the client-safe slice is its home now. Re-exported from
 * food-catalog-search for every existing server-side importer (the
 * canary pins BOTH copies to the same behavior — one law, two exports).
 */
export function normalizeBarcode(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const digits = String(raw).trim();
  if (!/^\d{8,14}$/.test(digits)) return null;
  return digits.length <= 12 ? digits.padStart(13, "0") : digits;
}
