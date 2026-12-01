import { buildAffiliateStoreFeedRssXml, getAffiliateStoreFeed } from "@/lib/affiliate-store-feed";
import { siteUrl } from "@/lib/sitemap-xml";

/**
 * GET /affiliate-store/feed.xml — the optional RSS 2.0 mirror of the
 * product feed (owner order 2026-12-02: «يمكن إضافة RSS في
 * /affiliate-store/feed.xml إذا كان بسيطاً ولا يسبب ازدواجية في مصدر
 * بيانات» — one condition, honored: this route serializes the SAME
 * getAffiliateStoreFeed() document the JSON endpoint serves, so there
 * is exactly ONE data source and zero duplication).
 *
 * Same laws as feed.json: public, hourly ISR (revalidate, NO
 * force-static — the sitemap-child pattern that keeps the custom
 * Cache-Control in production), internal Alkemos product URLs only in
 * <link> (<guid> is the STABLE product id with isPermaLink="false" —
 * never the page URL), no prices / Amazon links / tracking, honest
 * pubDate only where a real published_at exists.
 */
export const revalidate = 3600;

export async function GET(): Promise<Response> {
  const feed = await getAffiliateStoreFeed();
  const xml = buildAffiliateStoreFeedRssXml(
    feed,
    `${siteUrl().replace(/\/+$/, "")}/affiliate-store/feed.xml`,
  );
  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
