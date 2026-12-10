import { NextRequest, NextResponse } from "next/server";
import { filterExercises, getExerciseBySlug } from "@/lib/exercises";
import type { ExerciseCategory, Equipment, Level } from "@/lib/exercises-shared";

/**
 * EXERCISES SEARCH — RESOURCES-UNIFY-INPLACE-USE (2026-12-11).
 *
 *   GET /api/exercises-search?q=<text>&limit=20
 *   GET /api/exercises-search?slug=<slug>
 *     → { exercises: ExerciseSearchRow[] }
 *
 * The workout planner's in-page exercise search + the ?add=exercise:
 * deep-link resolver — SERVER-SIDE over the 868-exercise library (the
 * same filterExercises the /exercises explorer uses), returning MINIMAL
 * display rows. BUNDLE LAW (the /api/exercise-mini precedent): the
 * full array (instructions, tips, muscles — 1.6MB) never reaches the
 * browser; ≤20 rows per query.
 *
 * Public + cacheable (static data, no user state).
 */
export const maxDuration = 20;

/** The minimal display/identity row (serializable, client-safe). */
export type ExerciseSearchRow = {
  slug: string;
  nameAr: string;
  nameEn: string;
  category: ExerciseCategory;
  equipment: Equipment;
  level: Level;
};

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;

  // Slug mode — the ?add=exercise:<slug> resolver (exact match, one row).
  const slug = (sp.get("slug") ?? "").trim();
  if (slug) {
    if (slug.length > 200) {
      return NextResponse.json({ error: "Invalid slug" }, { status: 400 });
    }
    const found = getExerciseBySlug(slug);
    const exercises: ExerciseSearchRow[] = found
      ? [
          {
            slug: found.slug,
            nameAr: found.nameAr,
            nameEn: found.nameEn,
            category: found.category,
            equipment: found.equipment,
            level: found.level,
          },
        ]
      : [];
    return NextResponse.json(
      { exercises },
      {
        headers: {
          "cache-control": "public, max-age=86400, stale-while-revalidate=604800",
        },
      },
    );
  }

  // Search mode — the planner's in-page search (both names match, the
  // same case-insensitive contains law filterExercises owns).
  const q = (sp.get("q") ?? "").trim().slice(0, 100);
  if (!q) {
    return NextResponse.json({ exercises: [] });
  }
  const limitRaw = parseInt(sp.get("limit") ?? "20", 10);
  const limit = Number.isFinite(limitRaw) ? Math.min(Math.max(limitRaw, 1), 40) : 20;

  const matches = filterExercises({ search: q }).slice(0, limit);
  const exercises: ExerciseSearchRow[] = matches.map((e) => ({
    slug: e.slug,
    nameAr: e.nameAr,
    nameEn: e.nameEn,
    category: e.category,
    equipment: e.equipment,
    level: e.level,
  }));

  return NextResponse.json(
    { exercises },
    {
      headers: {
        "cache-control": "public, max-age=86400, stale-while-revalidate=604800",
      },
    },
  );
}
