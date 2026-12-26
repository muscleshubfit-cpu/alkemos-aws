import { buildExercisesRss, EXERCISES_RSS_SITE_URL } from "@/lib/exercises-rss";

/**
 * GET /exercises/rss.xml — English exercises feed (RSS 2.0).
 * SECTION-RSS (2026-12-26): the recipes-rss precedent applied to the
 * exercises family — one dedicated feed per language, item links on the
 * feed's own language tree, the pages' own og:image in enclosure +
 * media:content. Static data — cached hourly.
 */
export const revalidate = 3600;
export const dynamic = "force-static";

export async function GET(): Promise<Response> {
  const xml = await buildExercisesRss({
    title: "Alkemos Exercise Library",
    link: `${EXERCISES_RSS_SITE_URL}/exercises`,
    description:
      "Browse 868+ exercises with full instructions, target muscles, and difficulty — chest, back, shoulders, legs, arms, core, and cardio.",
    language: "en",
    selfUrl: `${EXERCISES_RSS_SITE_URL}/exercises/rss.xml`,
  });
  return new Response(xml, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
}
