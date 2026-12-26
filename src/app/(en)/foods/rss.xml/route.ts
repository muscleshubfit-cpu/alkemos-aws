import { buildFoodsRss, FOODS_RSS_SITE_URL } from "@/lib/foods-rss";

/**
 * GET /foods/rss.xml — English foods feed (RSS 2.0).
 * SECTION-RSS (2026-12-26): the recipes-rss precedent applied to the
 * foods family — one dedicated feed per language, the curated
 * sitemap-advertised slice (tags.length > 0, the Phase 141 law), the
 * pages' own og:image in enclosure + media:content. Frozen reference
 * data — cached hourly.
 */
export const revalidate = 3600;
export const dynamic = "force-static";

export async function GET(): Promise<Response> {
  const xml = await buildFoodsRss({
    title: "Alkemos Food Database",
    link: `${FOODS_RSS_SITE_URL}/foods`,
    description:
      "Food database: 8,162 curated foods, 303 Egyptian & Arabic foods, plus a 148,042-record open catalog — per-100g macros, Arabic/English search, gram math.",
    language: "en",
    selfUrl: `${FOODS_RSS_SITE_URL}/foods/rss.xml`,
  });
  return new Response(xml, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
}
