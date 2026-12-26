import { buildExercisesRss, EXERCISES_RSS_SITE_URL } from "@/lib/exercises-rss";

/**
 * GET /ar/exercises/rss.xml — Arabic exercises feed (RSS 2.0).
 * SECTION-RSS (2026-12-26): decision ق7 — a dedicated feed per language;
 * item links point at the AR tree (the blog-feed §12.19 P0-2 law).
 */
export const revalidate = 3600;
export const dynamic = "force-static";

export async function GET(): Promise<Response> {
  const xml = await buildExercisesRss({
    title: "مكتبة تمارين Alkemos",
    link: `${EXERCISES_RSS_SITE_URL}/ar/exercises`,
    description:
      "مكتبة 868+ تمرين بالصور والشرح ثنائي اللغة ومستويات الصعوبة — عضلات، أجهزة، وتمارين منزلية على Alkemos.",
    language: "ar",
    selfUrl: `${EXERCISES_RSS_SITE_URL}/ar/exercises/rss.xml`,
  });
  return new Response(xml, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
}
