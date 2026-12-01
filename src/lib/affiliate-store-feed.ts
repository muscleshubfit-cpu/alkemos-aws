/**
 * AFFILIATE-STORE-FEED — the public machine-readable product feed of the
 * Alkemos Affiliate Store (owner order 2026-12-02 «نفّذ إضافة Product
 * Feed لمتجر Alkemos Affiliate Store» — endpoints GET
 * /affiliate-store/feed.json and /affiliate-store/feed.xml).
 *
 * ONE DATA SOURCE, ZERO PARALLELISM (the order's hard rule): the feed is
 * built from getAffiliateStoreSnapshot() — the SAME cached Supabase
 * snapshot every public store surface renders from (hub, category pages,
 * product pages, the sitemap child, the featured rail). No new table, no
 * parallel product list, no second query family: RLS already limits the
 * snapshot to PUBLISHED products of ACTIVE categories and the 527-G2
 * shelf predicate (image + ASIN) is applied inside it — the feed simply
 * inherits the shelf exactly as shoppers see it, drafts and hidden rows
 * excluded, no pagination.
 *
 * FEED LAWS (each maps to a numbered clause of the owner order):
 *  - STABLE IDS (clause 5): id is the affiliate_store_products.id UUID
 *    exactly as stored — never derived from the title, never regenerated
 *    on update. A title edit keeps the id; the row id survives every
 *    admin edit and every automation sync pass. The RSS mirror keys
 *    every <item> by this same stable id (<guid isPermaLink="false">),
 *    never by the page URL — a slug or category edit may change the
 *    link, never the guid.
 *  - INTERNAL URLS ONLY (clauses 6+7): url is the product page on
 *    alkemos.com (/affiliate-store/{leaf-category}/{slug}). NO prices,
 *    NO Amazon links, NO affiliate tracking, NO Amazon ratings appear
 *    anywhere in the feed — the tagged buy link is built at render time
 *    on the product page only (affiliate-store-link.ts law: never
 *    stored), and this feed never emits it.
 *  - ALKEMOS-HOSTED IMAGES ONLY (clause 9): image_url carries the
 *    product's actual image ONLY when it is hosted on alkemos.com (an
 *    absolute https://alkemos.com URL or a same-origin relative path —
 *    i.e. an alkemos.com og:image). Today every shelf image is an
 *    original m.media-amazon.com photo (527-G1 law), which this feed
 *    FORBIDS: those rows ship image_url "" (the honest empty string —
 *    never a hotlinked Amazon or external URL).
 *  - ALKEMOS SCORE (clause 8): alkemos_score is the store's own
 *    editorial_rating exactly as stored (null when absent) — the
 *    "Alkemos Editorial Score", never an Amazon rating.
 *  - HONEST published_at (clause 10): the store's data model has no
 *    publish-timestamp column; products are BORN PUBLISHED on create
 *    (admin law 527-L2 — an insert saves is_published=true
 *    immediately), so the row's real created_at IS the publication
 *    date. A missing created_at stays null — a missing date is
 *    handled, never fabricated.
 *  - ORDER (clause 10): published_at descending; rows without a
 *    published_at sort LAST. Ties and missing dates fall back to the
 *    snapshot's own recency dimension (updated_at desc — the store's
 *    "Newest" sort), then id, so the feed order is fully
 *    deterministic.
 */

import { getAffiliateStoreSnapshot, type AffiliateStoreProductCard } from "./affiliate-store-server";
import { siteUrl, xmlEscape } from "./sitemap-xml";

/* ───────────────────────── feed view models ───────────────────────── */

/** One feed product — EXACTLY the owner order's ten fields, nothing else. */
export type AffiliateStoreFeedProduct = {
  id: string;
  title: string;
  brand: string | null;
  category: string;
  category_slug: string;
  summary: string;
  alkemos_score: number | null;
  url: string;
  image_url: string;
  published_at: string | null;
};

/** The feed document: generated_at + count + the full product list. */
export type AffiliateStoreFeed = {
  generated_at: string;
  count: number;
  products: AffiliateStoreFeedProduct[];
};

/* ───────────────────────── the image law (clause 9) ───────────────── */

/**
 * Only Alkemos-hosted images survive: absolute https://alkemos.com (or
 * www) URLs are normalized to the apex origin, same-origin relative
 * paths are absolutized, everything else (Amazon CDN, any external
 * host, malformed input) collapses to "" — the honest empty value the
 * owner order mandates instead of a foreign image.
 */
export function toFeedImageUrl(imageUrl: string | null | undefined, origin: string): string {
  const raw = (imageUrl ?? "").trim();
  if (!raw) return "";
  try {
    if (raw.startsWith("/")) return `${origin}${raw}`;
    const parsed = new URL(raw);
    const host = parsed.hostname.toLowerCase();
    if (host === "alkemos.com" || host === "www.alkemos.com") {
      return `https://alkemos.com${parsed.pathname}${parsed.search}`;
    }
    return "";
  } catch {
    return "";
  }
}

/* ───────────────────────── the order law (clause 10) ──────────────── */

/**
 * published_at desc, nulls LAST. Ties and null-null pairs fall back to
 * the card's updated_at desc (the snapshot's own recency — the store's
 * "Newest" dimension), then id asc, so equal-timestamp rows keep a
 * deterministic order (never a fabricated date).
 */
export function compareFeedCards(
  a: Pick<AffiliateStoreProductCard, "id" | "createdAt" | "updatedAt">,
  b: Pick<AffiliateStoreProductCard, "id" | "createdAt" | "updatedAt">,
): number {
  const aPub = a.createdAt ?? null;
  const bPub = b.createdAt ?? null;
  if (aPub !== null && bPub !== null && aPub !== bPub) {
    return aPub < bPub ? 1 : -1;
  }
  if (aPub !== null && bPub === null) return -1;
  if (aPub === null && bPub !== null) return 1;
  if (a.updatedAt !== b.updatedAt) return a.updatedAt < b.updatedAt ? 1 : -1;
  return a.id < b.id ? -1 : 1;
}

/* ───────────────────────── the pure builder ───────────────────────── */

/**
 * Cards → feed products (pure, DB-free — the canary battery exercises
 * every feed law against fixture cards). The input order is replaced
 * by the feed order; the mapping itself is a strict projection of the
 * store's own fields.
 */
export function buildAffiliateStoreFeedProducts(
  cards: AffiliateStoreProductCard[],
  origin: string,
): AffiliateStoreFeedProduct[] {
  const sorted = [...cards].sort(compareFeedCards);
  return sorted.map((card) => ({
    id: card.id,
    title: card.title,
    brand: card.brand ?? null,
    category: card.categoryName,
    category_slug: card.categorySlug,
    summary: card.summary,
    alkemos_score: card.editorialRating ?? null,
    url: `${origin}/affiliate-store/${card.categorySlug}/${card.slug}`,
    image_url: toFeedImageUrl(card.imageUrl, origin),
    published_at: card.createdAt ?? null,
  }));
}

/**
 * THE feed document — one await of the store's one cached snapshot,
 * then the pure builder. Fail-soft by the family law: a missing env /
 * unreachable DB degrades to the honest empty feed (count 0), never a
 * thrown 500.
 */
export async function getAffiliateStoreFeed(): Promise<AffiliateStoreFeed> {
  const origin = siteUrl().replace(/\/+$/, "");
  const { cards } = await getAffiliateStoreSnapshot();
  const products = buildAffiliateStoreFeedProducts(cards, origin);
  return {
    generated_at: new Date().toISOString(),
    count: products.length,
    products,
  };
}

/* ───────────────────────── the RSS mirror (optional) ──────────────── */

/**
 * RSS 2.0 serialization of the SAME feed document (no second data
 * path — /affiliate-store/feed.xml reuses this on the JSON builder's
 * output). <link> carries the internal product URL only, while <guid>
 * carries the STABLE PRODUCT ID (clause 5 — the row UUID, not the page
 * URL) with isPermaLink="false": readers key items by the identity that
 * survives slug/category edits, and a guid that is not a URL must say
 * so per RSS 2.0. <pubDate> only where a real published_at exists; no
 * prices, no Amazon URLs, no images (the image law would allow an
 * alkemos.com <enclosure>, but the current shelf has none — omitted
 * rather than faked).
 */
export function buildAffiliateStoreFeedRssXml(
  feed: AffiliateStoreFeed,
  selfUrl: string,
): string {
  const items = feed.products
    .map((p) => {
      const parts = [
        `<title>${xmlEscape(p.title)}</title>`,
        `<link>${xmlEscape(p.url)}</link>`,
        `<guid isPermaLink="false">${xmlEscape(p.id)}</guid>`,
        `<description>${xmlEscape(p.summary)}</description>`,
        `<category>${xmlEscape(p.category)}</category>`,
      ];
      if (p.published_at) {
        const d = new Date(p.published_at);
        if (!Number.isNaN(d.getTime())) parts.push(`<pubDate>${d.toUTCString()}</pubDate>`);
      }
      return `    <item>\n      ${parts.join("\n      ")}\n    </item>`;
    })
    .join("\n");

  const link = selfUrl.replace(/\/feed\.xml$/, "");

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Alkemos Affiliate Store — Product Feed</title>
    <link>${xmlEscape(link)}</link>
    <description>Curated fitness and nutrition products, editorially reviewed by the Alkemos team — every item links to its Alkemos product page.</description>
    <language>en</language>
    <atom:link rel="self" href="${xmlEscape(selfUrl)}" />
    <lastBuildDate>${new Date(feed.generated_at).toUTCString()}</lastBuildDate>
    <generator>Alkemos Affiliate Store Feed</generator>
${items}
  </channel>
</rss>
`;
}
