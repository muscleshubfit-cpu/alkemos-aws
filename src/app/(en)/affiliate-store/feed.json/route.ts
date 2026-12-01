import { getAffiliateStoreFeed } from "@/lib/affiliate-store-feed";

/**
 * GET /affiliate-store/feed.json — the Alkemos Affiliate Store public
 * product feed (owner order 2026-12-02 «نفّذ إضافة Product Feed لمتجر
 * Alkemos Affiliate Store»).
 *
 * - PUBLIC BY DESIGN: no auth, no login, no gate — the path is open to
 *   every anonymous visitor and crawler (route handlers never run the
 *   (en) layout, so no locale cookie is ever written here either).
 * - ONE DATA SOURCE: getAffiliateStoreFeed() awaits the store's one
 *   cached Supabase snapshot — the same source the hub, category and
 *   product pages render from. Published + shelf-qualified products
 *   only, no pagination, drafts and hidden rows excluded.
 * - ISR (revalidate 3600): the route renders through the store's one
 *   unstable_cache snapshot (itself hourly), and generated_at always
 *   states the actual (re)generation moment.
 * - Response headers are the order's exact pair:
 *     Content-Type: application/json; charset=utf-8
 *     Cache-Control: public, max-age=3600
 *   MEASURED LIVE (2026-12-02): this route deliberately mirrors the
 *   /sitemap-affiliate-store.xml pattern (revalidate, NO
 *   force-static) — production evidence shows force-static routes
 *   (/recipes/rss.xml) get their Cache-Control REPLACED by Next's
 *   s-maxage, while revalidate routes keep the custom header verbatim
 *   (the sitemap child serves `public, max-age=3600, …` today).
 *
 * EN ONLY (governing law §0 — same as every store surface: no /ar
 * mirror, no hreflang pair). The pattern is the sitemap child beside
 * the [category] dynamic segment — static wins, no conflict.
 */
export const revalidate = 3600;

export async function GET(): Promise<Response> {
  const feed = await getAffiliateStoreFeed();
  return new Response(JSON.stringify(feed), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
