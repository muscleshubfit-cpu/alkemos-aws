import { NextRequest, NextResponse } from "next/server";
import { requireUser, authRequired } from "@/lib/auth-server";
import { supabaseAdmin, isSupabaseAdminConfigured } from "@/lib/supabase/admin";

/**
 * RECIPES FAVORITES LIST — RESOURCES-UNIFY-INPLACE-USE (2026-12-11).
 *
 *   GET /api/recipes/favorites  → { favorites: FavoriteRecipeView[] }
 *
 * The review surface of the recipe favorite action: the member's saved
 * recipes, newest first, each carrying BOTH published language listings
 * (title + slug per language — the consumer renders its own UI
 * language) plus the shared image. RLS is the real gate (owner-only
 * rows — migration 0108); this handler authenticates only.
 *
 * Unpublished masters drop out honestly (status=published filter) — a
 * recipe the pipeline unpublished is no longer reviewable, exactly like
 * its page.
 */
export const maxDuration = 20;

export type FavoriteRecipeView = {
  /** The recipe_favorites row id (the unfavorite target). */
  id: string;
  recipeId: string;
  createdAt: string;
  imageUrl: string | null;
  imageAltEn: string | null;
  imageAltAr: string | null;
  en: { title: string; slug: string } | null;
  ar: { title: string; slug: string } | null;
};

type VersionRow = {
  title: string | null;
  slug: string | null;
  language: "ar" | "en";
  is_published: boolean;
};

type FavoriteRow = {
  id: string;
  recipe_id: string;
  created_at: string;
  recipes: {
    id: string;
    image_url: string | null;
    image_alt_ar: string | null;
    image_alt_en: string | null;
    recipe_versions: VersionRow[] | null;
  } | null;
};

export async function GET(request: NextRequest) {
  if (!authRequired) return NextResponse.json({ favorites: [], demo: true });
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  if (!isSupabaseAdminConfigured || !supabaseAdmin) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 500 });
  }

  const { data, error } = await supabaseAdmin
    .from("recipe_favorites")
    .select(
      "id, recipe_id, created_at, recipes!inner(id, image_url, image_alt_ar, image_alt_en, recipe_versions(title, slug, language, is_published))",
    )
    .eq("user_id", auth.id)
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const favorites: FavoriteRecipeView[] = ((data ?? []) as unknown as FavoriteRow[])
    .filter((row) => row.recipes)
    .map((row) => {
      const versions = (row.recipes?.recipe_versions ?? []).filter(
        (v) => v.is_published && v.title && v.slug,
      );
      const en = versions.find((v) => v.language === "en");
      const ar = versions.find((v) => v.language === "ar");
      return {
        id: row.id,
        recipeId: row.recipe_id,
        createdAt: row.created_at,
        imageUrl: row.recipes?.image_url ?? null,
        imageAltEn: row.recipes?.image_alt_en ?? null,
        imageAltAr: row.recipes?.image_alt_ar ?? null,
        en: en ? { title: en.title as string, slug: en.slug as string } : null,
        ar: ar ? { title: ar.title as string, slug: ar.slug as string } : null,
      };
    });

  return NextResponse.json({ favorites });
}
