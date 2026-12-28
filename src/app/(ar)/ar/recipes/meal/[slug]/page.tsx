import { RecipesTaxonomyHub, taxonomyMetadata } from "@/components/recipes/RecipesTaxonomyHub";
import { RECIPE_MEAL_TYPES } from "@/lib/recipes-shared";

/** /ar/recipes/meal/[slug] — Arabic mirror of the meal-type hub. */
export const revalidate = 3600;

export function generateStaticParams() {
  return RECIPE_MEAL_TYPES.map((slug) => ({ slug }));
}

// SEO_GEO_AUDIT_2026-12 §P0-2 (vercel/next.js#97000 — the full law
// comment lives on the (en)/exercises/[slug] route): this route's full
// slug set is compile-time data enumerated by generateStaticParams, so
// the dynamicParams fallback is CLOSED — an unknown slug now gets the
// prerendered full-HTML 404 instead of the empty RSC-only shell (zero
// valid slug is lost).
export const dynamicParams = false;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return taxonomyMetadata("meal", slug, "ar");
}

export default async function MealHubPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <RecipesTaxonomyHub kind="meal" slug={slug} lang="ar" />;
}
