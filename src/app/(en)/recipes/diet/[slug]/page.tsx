import { RecipesTaxonomyHub, taxonomyMetadata } from "@/components/recipes/RecipesTaxonomyHub";
import { RECIPE_DIETS } from "@/lib/recipes-shared";

/**
 * /recipes/diet/[slug] — diet hub (EN). Plan §9.1: the page explains
 * the RULE behind the listing (dietHubCopy — real value, not list fluff).
 */
export const revalidate = 3600;

export function generateStaticParams() {
  return RECIPE_DIETS.map((slug) => ({ slug }));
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
  return taxonomyMetadata("diet", slug, "en");
}

export default async function DietHubPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <RecipesTaxonomyHub kind="diet" slug={slug} lang="en" />;
}
