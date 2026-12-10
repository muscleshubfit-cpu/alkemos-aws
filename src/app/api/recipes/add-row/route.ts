import { NextRequest, NextResponse } from "next/server";
import { fetchRecipeDetail } from "@/lib/recipes-server";
import { recipeDetailToAddRow, recipeAddRowUsable } from "@/lib/recipes-add-shared";
import type { RecipeLanguage } from "@/lib/recipes-shared";

/**
 * RECIPES ADD-ROW — RESOURCES-UNIFY-INPLACE-USE (2026-12-11).
 *
 *   GET /api/recipes/add-row?slug=<listing-slug>&lang=<en|ar>
 *     → { row: InPlaceAddRow }  — the unified in-place-add row for a
 *       PUBLISHED recipe (recipes-add-shared.ts: per100g via the one
 *       conversion factor, the documented serving as the prefill,
 *       source "recipe" + the listing slug).
 *
 * Public + cacheable (anon read of a PUBLISHED pair only — RLS is the
 * gate, migration 0108 — the same channel /api/recipes/suggest uses).
 * The recipe data itself rides fetchRecipeDetail's unstable_cache
 * (revalidate 3600, tag recipes-detail), so card-button presses are a
 * warm cache hit.
 *
 * Consumers:
 *   - the recipe CARDS' add buttons (the listing summaries carry no
 *     servingWeightG — the press lazy-loads the row here, then opens
 *     the panel; the foods catalog rows hold their data client-side,
 *     recipes honestly don't),
 *   - DiaryView's /diary?add=recipe:<slug> deep link (the anonymous
 *     in-place add's post-login landing),
 *   - the meal planner's ?add=recipe:<slug> one-shot handler.
 *
 * 404 when the slug is unknown/unpublished OR the recipe documents no
 * positive serving weight (recipeAddRowUsable — the honest gate: a
 * recipe without a documented serving weight cannot offer a
 * per-serving add; absent means absent, never a fabricated 100).
 */
export const maxDuration = 20;

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const slug = (sp.get("slug") ?? "").trim();
  const lang: RecipeLanguage = sp.get("lang") === "ar" ? "ar" : "en";
  if (!slug || slug.length > 200) {
    return NextResponse.json({ error: "Invalid slug" }, { status: 400 });
  }

  const detail = await fetchRecipeDetail(slug, lang);
  if (!detail) {
    return NextResponse.json({ error: "Recipe not found" }, { status: 404 });
  }
  if (!recipeAddRowUsable(detail)) {
    // The honest gate — no documented serving weight, no per-serving add.
    return NextResponse.json(
      { error: "Recipe documents no serving weight" },
      { status: 404 },
    );
  }

  return NextResponse.json(
    { row: recipeDetailToAddRow(detail, lang) },
    {
      headers: {
        "cache-control": "public, max-age=600, stale-while-revalidate=3600",
      },
    },
  );
}
