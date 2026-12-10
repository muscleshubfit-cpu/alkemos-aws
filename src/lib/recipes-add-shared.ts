// recipes-add-shared.ts — RESOURCES-UNIFY-INPLACE-USE (2026-12-11, owner
// order «نفّذ مرحلة التوسع الشامل لتجربة الإضافة والاستخدام داخل
// Alkemos»): the recipe → InPlaceAddRow mapping — the ONE law that lets
// the unified in-place add panel (InPlaceAddPanel, foods-add-shared.ts)
// serve published recipes exactly like the curated library and the open
// catalog.
//
// THE CONVERSION LAW (nothing invented, nothing lost):
//   A recipe documents its nutrition PER SERVING plus the serving's own
//   weight (servingWeightG — DB CHECK > 0, migration 0108). The panel's
//   row is per-100g, so every value converts by the SAME single factor
//   servingWeightG/100:
//     per100g = perServing / servingWeightG * 100
//   and the prefill is the DOCUMENTED serving itself (defaultGrams =
//   servingWeightG — TOOL-SERVING-TRUTH: the documented serving is the
//   prefill, never a fabricated 100). Logging one serving (grams =
//   servingWeightG) reproduces the recipe's own per-serving numbers —
//   that round-trip is pinned by the canary test. Precision: 2 decimals
//   (measurement noise only — the foods' own integers are untouched).
//
//   Provenance: source "recipe" — the diary freezes it as 'recipe'
//   (0147 CHECK) with source_id = the listing slug (the stable public
//   identity that resolves back to the page), the planner stores it as
//   "recipe" (PlannerMealItem union). Fiber converts with the same
//   factor; sugar/micros are NOT documented for recipes → absent
//   (never invented).
//
// Plain module by design (no "use client"): the recipe detail page
// (server) maps rows for its client island, and /api/recipes/add-row
// maps the lazy card fetch — one law, both worlds (the
// foods-add-shared.ts convention).

import type { InPlaceAddRow } from "@/lib/foods-add-shared";
import type { RecipeDetail, RecipeLanguage } from "@/lib/recipes-shared";

/** The structural input (RecipeDetail minus its display-only fields —
 * so tests and future callers can construct rows without a DB). */
export type RecipeAddInput = {
  /** The recipe's master id (recipe_favorites' FK — carried for
   * callers that need it; the row itself uses the listing slug). */
  id: string;
  slug: string;
  title: string;
  /** The pair's other-language title (listings carry it; the detail
   * projection leaves it null — absent means absent). */
  otherTitle: string | null;
  servings: number;
  servingWeightG: number;
  caloriesPerServing: number;
  proteinPerServing: number;
  carbsPerServing: number;
  fatPerServing: number;
  fiberPerServing: number;
};

/** Map a recipe's own documented per-serving values into the unified
 * add row — per100g via the one conversion factor, the documented
 * serving as the prefill, source "recipe" with the listing slug. */
export function recipeToAddRow(
  recipe: RecipeAddInput,
  lang: RecipeLanguage,
): InPlaceAddRow {
  // The one conversion factor — servingWeightG is CHECK > 0 (0108), but
  // the mapping stays honest even for a bad row: a non-positive weight
  // falls back to the per-serving values AS per100g ONLY when the
  // serving is exactly 100g, else the row is unusable and the caller
  // must not offer the add (see recipeAddRowUsable).
  const w = recipe.servingWeightG > 0 ? recipe.servingWeightG : 0;
  const f = w > 0 ? 100 / w : 1;
  const isAr = lang === "ar";
  return {
    name: recipe.title,
    nameAr: isAr ? recipe.title : recipe.otherTitle,
    source: "recipe",
    sourceId: recipe.slug,
    per100g: {
      calories: Math.round(recipe.caloriesPerServing * f * 100) / 100,
      protein: Math.round(recipe.proteinPerServing * f * 100) / 100,
      carbs: Math.round(recipe.carbsPerServing * f * 100) / 100,
      fat: Math.round(recipe.fatPerServing * f * 100) / 100,
    },
    ...(recipe.fiberPerServing > 0
      ? { fiber: Math.round(recipe.fiberPerServing * f * 100) / 100 }
      : {}),
    ...(w > 0
      ? {
          defaultGrams: w,
          servingOptions: [
            {
              id: "serving",
              label: isAr ? "حصة" : "serving",
              unit: isAr ? "حصة" : "serving",
              grams: w,
              defaultAmount: 1,
            },
          ],
        }
      : {}),
  };
}

/** A recipe row is usable for the in-place add ONLY when its serving
 * weight is documented (CHECK > 0) — the honest gate for surfaces that
 * decide whether to render the buttons at all. */
export function recipeAddRowUsable(recipe: Pick<RecipeAddInput, "servingWeightG">): boolean {
  return recipe.servingWeightG > 0;
}

/** Map a full detail projection (the detail page / the add-row API). */
export function recipeDetailToAddRow(
  detail: RecipeDetail,
  lang: RecipeLanguage,
): InPlaceAddRow {
  return recipeToAddRow(
    {
      id: detail.id,
      slug: detail.slug,
      title: detail.title,
      otherTitle: detail.otherTitle,
      servings: detail.servings,
      servingWeightG: detail.servingWeightG,
      caloriesPerServing: detail.caloriesPerServing,
      proteinPerServing: detail.proteinPerServing,
      carbsPerServing: detail.carbsPerServing,
      fatPerServing: detail.fatPerServing,
      fiberPerServing: detail.fiberPerServing,
    },
    lang,
  );
}
