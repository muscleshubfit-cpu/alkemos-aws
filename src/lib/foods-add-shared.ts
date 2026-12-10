// foods-add-shared.ts — FOODS-UNIFY-INPLACE-ADD (2026-12-11, owner order
// «نفّذ مراجعة تصحيحية لتجربة إضافة الأطعمة» item 6): the ONE shared row
// behind the in-place add, plus the ONE mapping per food source.
//
// THE UNIFY LAW (the owner's item 6 — «وحّد تجربة الإضافة بين جميع مصادر
// الأطعمة دون تكرار تنفيذ آليات مختلفة»): before this module the
// in-place add existed ONLY on the catalog tabs' rows (FOODS-IN-PLACE-ADD
// 2026-12-10) and hardcoded `source: "catalog"` + `row.catalogId`; the
// curated library tab and BOTH detail-page families still navigated away
// through ?add= deep links. Now every surface feeds the SAME panel
// (InPlaceAddPanel) through the SAME row type from THIS module — the
// write mechanisms stay single-copy (addLog's frozen snapshot · the
// planner's own draft) and only the tiny source mapping is per-family,
// because the three data shapes genuinely differ (curated Food · the
// catalog API row · the catalog detail page row).
//
// SOURCE-OF-TRUTH CONVENTIONS each mapping preserves (nothing invented):
//   • diary source values follow the diary's OWN frozen-provenance law
//     (0135 CHECK: 'library' | 'catalog' | 'openfoodfacts' | 'manual';
//     the diary's pick() maps "local" → "library" — same law here).
//   • planner source values follow the planner's MealItem shape
//     ("local" | "catalog" | "openfoodfacts").
//   • the curated mapping mirrors the /api/catalog-foods?slug= pick()
//     contract EXACTLY (verified against the route): name localized by
//     UI language, the documented serving as the one "portion" serving
//     option (its grams are the food's own defaultGrams), fiber from
//     the data — plus the curated core's own sugar, which the API row
//     does not carry (an honest enrichment, never a rewrite).
//
// Plain module by design (no "use client"): server components
// (FoodsExplorer) and client components (the panel, the grids, the
// detail clients) import the same mappings — one law, both worlds.

import type { Food } from "@/lib/foods-shared";

/** The unified in-place-add row — ONE shape for every food source.
 * `source`/`sourceId` are the provenance pair the writes freeze:
 * the diary stores source "library"|"catalog"|"recipe" + source_id
 * (0135 CHECK + 0147's 'recipe' extension), the planner stores source
 * "local"|"catalog"|"recipe"|"diet-plan" + sourceId (MealItem). */
export type InPlaceAddRow = {
  /** The row's primary name — the UI language's name for curated foods
   * (the API pick() contract), the row's own name for catalog rows. */
  name: string;
  /** The row's Arabic name (frozen as the diary's name_ar). */
  nameAr?: string | null;
  /** "local" = the curated library (diary "library" · planner "local");
   * "catalog" = the open catalog's rows (both tools "catalog");
   * "recipe" = a published recipe serving (diary "recipe" [0147] ·
   * planner "recipe") — RESOURCES-UNIFY-INPLACE-USE. */
  source: "catalog" | "local" | "recipe";
  /** The row's stable id — a curated slug or a catalog id. */
  sourceId?: string | null;
  per100g: { calories: number; protein: number; carbs: number; fat: number };
  fiber?: number;
  /** Curated-core only (per100g.sugar) — frozen into the snapshot when
   * the source documents it; absent means absent. */
  sugar?: number;
  micros?: Record<string, number>;
  barcode?: string | null;
  /** TOOL-SERVING-TRUTH: the DOCUMENTED serving weight — the prefill,
   * never a fabricated 100. */
  defaultGrams?: number;
  servingOptions?: Array<{
    id: string;
    label: string;
    unit: string;
    grams: number;
    defaultAmount: number;
  }>;
};

/** The first Arabic-script string of a list (the pack rows' Arabic name
 * rides `aliases`; absent = absent). */
function firstArabic(values: Array<string | undefined | null>): string | null {
  for (const v of values) {
    if (v && /[\u0600-\u06FF]/.test(v)) return v;
  }
  return null;
}

/** The structural input of the catalog tabs' mapping (the API row the
 * explorer already holds — CatalogRow minus its client-only fields). */
export type CatalogApiRowInput = {
  name: string;
  catalogId?: string;
  aliases?: string[];
  per100g: { calories: number; protein: number; carbs: number; fat: number };
  fiber?: number;
  micros?: Record<string, number>;
  barcode?: string;
  defaultGrams?: number;
  servingOptions?: InPlaceAddRow["servingOptions"];
};

/** Map an open-catalog tab row (CatalogExplorer's API row) — the mapping
 * the previous fix did inline; now one named law. */
export function catalogApiRowToAddRow(row: CatalogApiRowInput): InPlaceAddRow {
  return {
    name: row.name,
    nameAr: firstArabic(row.aliases ?? []),
    source: "catalog",
    sourceId: row.catalogId ?? null,
    per100g: row.per100g,
    ...(typeof row.fiber === "number" && Number.isFinite(row.fiber)
      ? { fiber: row.fiber }
      : {}),
    ...(row.micros && Object.keys(row.micros).length
      ? { micros: row.micros }
      : {}),
    ...(row.barcode ? { barcode: row.barcode } : {}),
    ...(typeof row.defaultGrams === "number" && row.defaultGrams > 0
      ? { defaultGrams: row.defaultGrams }
      : {}),
    ...(row.servingOptions && row.servingOptions.length
      ? { servingOptions: row.servingOptions }
      : {}),
  };
}

/** Map a curated-library food (the ORIGINAL library — the unified fix's
 * core gap) following the /api/catalog-foods?slug= pick() contract
 * exactly: name localized by UI language, the documented serving as the
 * one "portion" option (grams = the food's own defaultGrams), fiber +
 * sugar from the data. */
export function curatedFoodToAddRow(food: Food, lang: "en" | "ar"): InPlaceAddRow {
  return {
    name: lang === "ar" ? food.nameAr : food.nameEn,
    nameAr: food.nameAr,
    source: "local",
    sourceId: food.slug,
    per100g: {
      calories: food.per100g.calories,
      protein: food.per100g.protein,
      carbs: food.per100g.carbs,
      fat: food.per100g.fat,
    },
    ...(typeof food.per100g.fiber === "number" && Number.isFinite(food.per100g.fiber)
      ? { fiber: food.per100g.fiber }
      : {}),
    ...(typeof food.per100g.sugar === "number" && Number.isFinite(food.per100g.sugar)
      ? { sugar: food.per100g.sugar }
      : {}),
    ...(typeof food.defaultGrams === "number" && food.defaultGrams > 0
      ? {
          defaultGrams: food.defaultGrams,
          servingOptions: [
            {
              id: "portion",
              label: lang === "ar" ? food.defaultServingAr : food.defaultServingEn,
              unit: lang === "ar" ? "حصة" : "portion",
              grams: food.defaultGrams,
              defaultAmount: 1,
            },
          ],
        }
      : {}),
  };
}

/** The structural input of the catalog detail mapping (CatalogFoodPageData
 * minus its display-only fields). */
export type CatalogDetailInput = {
  id: string;
  name: string;
  arabicName?: string;
  per100g: { calories: number; protein: number; carbs: number; fat: number };
  fiber?: number;
  micros?: Record<string, number> | null;
  barcode?: string;
  defaultGrams?: number;
  servingOptions?: InPlaceAddRow["servingOptions"] | null;
};

/** Map a catalog detail page's row (/foods/catalog/[id]) — the same
 * write provenance the row's former deep link produced (catalog id +
 * the Arabic name), now in place. */
export function catalogDetailToAddRow(food: CatalogDetailInput): InPlaceAddRow {
  return {
    name: food.name,
    nameAr: food.arabicName ?? null,
    source: "catalog",
    sourceId: food.id,
    per100g: food.per100g,
    ...(typeof food.fiber === "number" && Number.isFinite(food.fiber)
      ? { fiber: food.fiber }
      : {}),
    ...(food.micros && Object.keys(food.micros).length
      ? { micros: food.micros }
      : {}),
    ...(food.barcode ? { barcode: food.barcode } : {}),
    ...(typeof food.defaultGrams === "number" && food.defaultGrams > 0
      ? { defaultGrams: food.defaultGrams }
      : {}),
    ...(food.servingOptions && food.servingOptions.length
      ? { servingOptions: food.servingOptions }
      : {}),
  };
}
