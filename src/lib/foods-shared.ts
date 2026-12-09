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
  vegan: { ar: "نباتي", en: "Vegan", color: "#34c759" },
  vegetarian: { ar: "vegetarian", en: "Vegetarian", color: "#34c759" },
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
 * (food_catalog) is a separate layer with 147,971 records
 * (CATALOG_TOTAL_ROWS) and 128,988 distinct food names
 * (CATALOG_UNIQUE_NAMES) — different layers, different numbers; do
 * not mix them. Keep in sync with foods.ts (test-enforced by
 * library-counts.test.ts).
 */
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
 * 1 curated · 2 foundation/survey · 3 sr-legacy/cnf · 4 crowd data). */
export const CATALOG_TIER_LABELS: Record<number, { ar: string; en: string }> = {
  1: { ar: "منسّق", en: "Curated" },
  2: { ar: "مرجعي", en: "Foundation/Survey" },
  3: { ar: "تراثي/كندي", en: "SR-Legacy/CNF" },
  4: { ar: "بيانات مجتمع", en: "Crowd data" },
};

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
    ar: "المركز الكندي CNF",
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
