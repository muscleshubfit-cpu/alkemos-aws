import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AffiliateStoreProductCard } from "../affiliate-store-server";
import {
  buildAffiliateStoreFeedProducts,
  buildAffiliateStoreFeedRssXml,
  compareFeedCards,
  getAffiliateStoreFeed,
  toFeedImageUrl,
} from "../affiliate-store-feed";

/**
 * AFFILIATE-STORE-FEED CANARIES — the owner order 2026-12-02 «نفّذ
 * إضافة Product Feed لمتجر Alkemos Affiliate Store» battery. Every
 * numbered law of the order gets at least one live assertion:
 *
 *  1. ONE DATA SOURCE (clause 2): the feed is built ONLY from
 *     getAffiliateStoreSnapshot() — the same cached snapshot every
 *     public store surface renders from. Mocked here with fixture
 *     cards; a source-level canary additionally proves the feed lib
 *     never queries Supabase itself (no createClient, no .from).
 *  2. STABLE IDS (clause 5): id is the snapshot card id copied
 *     VERBATIM — never derived from the title, never regenerated.
 *  3. INTERNAL URLS (clauses 6+7): url is the Alkemos product page
 *     /affiliate-store/{leaf-category}/{slug}; NO prices, NO Amazon
 *     links, NO affiliate tracking, NO Amazon ratings anywhere.
 *  4. ALKEMOS SCORE (clause 8): alkemos_score is editorial_rating
 *     exactly as stored — null stays null, nothing is substituted.
 *  5. IMAGES (clause 9): only alkemos.com-hosted URLs survive; the
 *     Amazon-CDN photos the shelf actually uses today collapse to ""
 *     (the honest empty string, never a hotlink).
 *  6. HONEST published_at + ORDER (clause 10): createdAt (products
 *     are born published, admin law 527-L2) maps to published_at,
 *     missing stays null, and the list is published_at DESC with
 *     nulls LAST — never a fabricated date.
 *  7. THE DOCUMENT (clause 3): generated_at + count + products[],
 *     each product EXACTLY the ten ordered fields, no pagination.
 *  8. THE ROUTES (clauses 1+11): public GET, 200, and the order's
 *     exact header pair — application/json (rss+xml) ; charset=utf-8
 *     and Cache-Control: public, max-age=3600.
 *  9. RSS MIRROR (optional clause): feed.xml serializes the SAME
 *     document — one data source, zero duplication. <link> is the
 *     internal product page; <guid isPermaLink="false"> is the STABLE
 *     product id (never the page URL — a slug edit changes the link,
 *     never the guid).
 */

/* The snapshot mock: every test shapes the store's one data source. */
const { snapshotMock } = vi.hoisted(() => ({ snapshotMock: vi.fn() }));
vi.mock("../affiliate-store-server", () => ({
  getAffiliateStoreSnapshot: snapshotMock,
}));

const ORIGIN = "https://alkemos.com";

function card(overrides: Partial<AffiliateStoreProductCard> = {}): AffiliateStoreProductCard {
  return {
    id: "id-0001",
    slug: "whey-isolate-2lb",
    title: "Whey Isolate 2 lb",
    summary: "A cold-filtered whey isolate with a clean ingredient list.",
    brand: "North Peak",
    imageUrl: "https://m.media-amazon.com/images/I/71dMltueu8L._AC_SL1500_.jpg",
    priceUsd: 39.99,
    editorialRating: 8.7,
    isFeatured: false,
    categorySlug: "whey-protein",
    categoryName: "Whey Protein",
    categoryIconKey: null,
    mainCategorySlug: "protein",
    mainCategoryName: "Protein",
    createdAt: "2026-11-10T09:15:00.000Z",
    updatedAt: "2026-11-20T12:00:00.000Z",
    ...overrides,
  };
}

beforeEach(() => {
  snapshotMock.mockReset();
});

/* ───────────────── clause 7: the document shape ───────────────── */

describe("the feed document — generated_at + count + the ten-field products (clause 3)", () => {
  it("emits exactly the three top-level keys in the order's order, with a valid ISO generated_at", async () => {
    snapshotMock.mockResolvedValue({ mains: [], subs: [], cards: [card()], brands: [] });
    const feed = await getAffiliateStoreFeed();
    expect(Object.keys(feed)).toEqual(["generated_at", "count", "products"]);
    expect(feed.count).toBe(1);
    expect(new Date(feed.generated_at).toISOString()).toBe(feed.generated_at);
  });

  it("each product carries EXACTLY the ten ordered fields — no price, no ASIN, no tracking key", () => {
    const products = buildAffiliateStoreFeedProducts([card()], ORIGIN);
    expect(Object.keys(products[0])).toEqual([
      "id",
      "title",
      "brand",
      "category",
      "category_slug",
      "summary",
      "alkemos_score",
      "url",
      "image_url",
      "published_at",
    ]);
  });

  it("the full serialized document is free of price/ASIN/Amazon/tracking substrings (clauses 6+7)", () => {
    const products = buildAffiliateStoreFeedProducts(
      [card(), card({ id: "id-0002", slug: "kettlebell-16kg", title: "Cast-Iron Kettlebell 16 kg" })],
      ORIGIN,
    );
    const body = JSON.stringify({ generated_at: "2026-12-02T00:00:00.000Z", count: 2, products });
    for (const banned of ["price", "asin", "amazon", "tag=", "/dp/", "ref=", "clickbank", "commission"]) {
      expect(body.toLowerCase()).not.toContain(banned);
    }
  });
});

/* ───────────────── clause 5: stable ids ───────────────── */

describe("stable ids (clause 5) — the snapshot id, verbatim, never title-derived", () => {
  it("copies the row id unchanged and keeps two same-titled products distinct", () => {
    const twinA = card({ id: "uuid-aaa", title: "Same Name" });
    const twinB = card({ id: "uuid-bbb", title: "Same Name" });
    const products = buildAffiliateStoreFeedProducts([twinA, twinB], ORIGIN);
    expect(products.map((p) => p.id)).toEqual(["uuid-aaa", "uuid-bbb"]); // id asc under full ties
    expect(products[0].title).toBe("Same Name");
    expect(products[1].title).toBe("Same Name");
  });

  it("a title edit keeps the id (the id never re-derives from the title)", () => {
    const before = buildAffiliateStoreFeedProducts([card({ id: "uuid-stable" })], ORIGIN)[0];
    const after = buildAffiliateStoreFeedProducts(
      [card({ id: "uuid-stable", title: "Whey Isolate 5 lb — NEW NAME" })],
      ORIGIN,
    )[0];
    expect(after.id).toBe("uuid-stable");
    expect(after.id).toBe(before.id);
    expect(after.title).not.toBe(before.title);
  });
});

/* ───────────────── clauses 6+7: internal URLs only ───────────────── */

describe("internal Alkemos product URLs (clauses 6+7)", () => {
  it("url is /affiliate-store/{leaf-category}/{slug} on the alkemos origin — no query, no tracking", () => {
    const products = buildAffiliateStoreFeedProducts(
      [card({ slug: "whey-isolate-2lb", categorySlug: "whey-protein" })],
      ORIGIN,
    );
    expect(products[0].url).toBe(`${ORIGIN}/affiliate-store/whey-protein/whey-isolate-2lb`);
    expect(products[0].url).not.toContain("?");
    expect(products[0].url).not.toContain("=");
  });

  it("follows the LEAF category of each product (the URL-owning dimension, not the main)", () => {
    const products = buildAffiliateStoreFeedProducts(
      [card({ categorySlug: "mass-gainers", slug: "mass-gainer-5lb", mainCategorySlug: "protein" })],
      ORIGIN,
    );
    expect(products[0].url).toBe(`${ORIGIN}/affiliate-store/mass-gainers/mass-gainer-5lb`);
    expect(products[0].category_slug).toBe("mass-gainers");
    expect(products[0].category).toBe("Whey Protein"); // leaf NAME passthrough
  });
});

/* ───────────────── clause 9: the image law ───────────────── */

describe("the image law (clause 9) — alkemos.com-hosted only, honest \"\" otherwise", () => {
  it("collapses the Amazon CDN photos the shelf actually uses today to the empty string", () => {
    const products = buildAffiliateStoreFeedProducts(
      [card({ imageUrl: "https://m.media-amazon.com/images/I/71dMltueu8L._AC_SL1500_.jpg" })],
      ORIGIN,
    );
    expect(products[0].image_url).toBe("");
  });

  it("keeps and normalizes real alkemos.com images (apex host, https, path+query intact)", () => {
    expect(toFeedImageUrl("https://alkemos.com/affiliate-store-products/kb16.webp", ORIGIN)).toBe(
      "https://alkemos.com/affiliate-store-products/kb16.webp",
    );
    expect(toFeedImageUrl("https://www.alkemos.com/img/x.webp?v=2", ORIGIN)).toBe(
      "https://alkemos.com/img/x.webp?v=2",
    );
    expect(toFeedImageUrl("https://ALKEMOS.com/img/up.webp", ORIGIN)).toBe(
      "https://alkemos.com/img/up.webp",
    );
    expect(toFeedImageUrl("http://alkemos.com/img/insecure.webp", ORIGIN)).toBe(
      "https://alkemos.com/img/insecure.webp",
    );
  });

  it("absolutizes same-origin relative paths onto the alkemos origin", () => {
    expect(toFeedImageUrl("/affiliate-store-products/creatine.webp", ORIGIN)).toBe(
      `${ORIGIN}/affiliate-store-products/creatine.webp`,
    );
    const products = buildAffiliateStoreFeedProducts(
      [card({ imageUrl: "/affiliate-store-products/creatine.webp" })],
      ORIGIN,
    );
    expect(products[0].image_url).toBe(`${ORIGIN}/affiliate-store-products/creatine.webp`);
  });

  it("rejects every foreign host and malformed input with the honest empty string", () => {
    expect(toFeedImageUrl("https://images-na.ssl-images-amazon.com/images/I/71.jpg", ORIGIN)).toBe("");
    expect(toFeedImageUrl("https://ecx.images-amazon.com/images/I/71.jpg", ORIGIN)).toBe("");
    expect(toFeedImageUrl("https://random-cdn.example.net/kb16.webp", ORIGIN)).toBe("");
    expect(toFeedImageUrl("m.media-amazon.com/images/I/71.jpg", ORIGIN)).toBe(""); // no scheme
    expect(toFeedImageUrl("", ORIGIN)).toBe("");
    expect(toFeedImageUrl("   ", ORIGIN)).toBe("");
    expect(toFeedImageUrl(null, ORIGIN)).toBe("");
    expect(toFeedImageUrl(undefined, ORIGIN)).toBe("");
    const products = buildAffiliateStoreFeedProducts([card({ imageUrl: null })], ORIGIN);
    expect(products[0].image_url).toBe("");
  });
});

/* ───────────────── clause 8: the Alkemos score ───────────────── */

describe("the Alkemos score (clause 8) — editorial_rating exactly as stored", () => {
  it("passes the stored score through and keeps a missing score null (never an Amazon rating)", () => {
    const products = buildAffiliateStoreFeedProducts(
      [card({ editorialRating: 9.2 }), card({ id: "id-0002", editorialRating: null })],
      ORIGIN,
    );
    expect(products.find((p) => p.id === "id-0001")?.alkemos_score).toBe(9.2);
    expect(products.find((p) => p.id === "id-0002")?.alkemos_score).toBeNull();
  });
});

/* ───────────────── clause 10: honest dates + order ───────────────── */

describe("honest published_at and the published_at-desc order (clause 10)", () => {
  it("orders by published_at descending with missing dates LAST (never fabricated)", () => {
    const cards = [
      card({ id: "old", createdAt: "2026-09-01T00:00:00.000Z" }),
      card({ id: "newest", createdAt: "2026-11-28T00:00:00.000Z" }),
      card({ id: "nodate", createdAt: null }),
      card({ id: "mid", createdAt: "2026-10-15T00:00:00.000Z" }),
    ];
    const products = buildAffiliateStoreFeedProducts(cards, ORIGIN);
    expect(products.map((p) => p.id)).toEqual(["newest", "mid", "old", "nodate"]);
    expect(products.find((p) => p.id === "nodate")?.published_at).toBeNull();
    expect(products.find((p) => p.id === "newest")?.published_at).toBe("2026-11-28T00:00:00.000Z");
  });

  it("a card with no createdAt field at all (the pre-FEED shape) degrades to null, still last", () => {
    const { createdAt: _omit, ...legacyShape } = card({ id: "legacy" });
    const products = buildAffiliateStoreFeedProducts(
      [card({ id: "dated", createdAt: "2026-11-01T00:00:00.000Z" }), legacyShape],
      ORIGIN,
    );
    expect(products.map((p) => p.id)).toEqual(["dated", "legacy"]);
    expect(products.find((p) => p.id === "legacy")?.published_at).toBeNull();
  });

  it("ties fall back to the snapshot's own recency (updated_at desc), then id asc — deterministic", () => {
    expect(
      compareFeedCards(
        card({ id: "a", createdAt: "2026-11-01T00:00:00.000Z", updatedAt: "2026-11-01T00:00:00.000Z" }),
        card({ id: "b", createdAt: "2026-11-01T00:00:00.000Z", updatedAt: "2026-11-09T00:00:00.000Z" }),
      ),
    ).toBe(1); // b is fresher → a sorts after b
    expect(
      compareFeedCards(
        card({ id: "a", createdAt: "2026-11-01T00:00:00.000Z", updatedAt: "2026-11-05T00:00:00.000Z" }),
        card({ id: "b", createdAt: "2026-11-01T00:00:00.000Z", updatedAt: "2026-11-05T00:00:00.000Z" }),
      ),
    ).toBe(-1); // full tie → id asc
    const products = buildAffiliateStoreFeedProducts(
      [
        card({ id: "zz", createdAt: "2026-11-01T00:00:00.000Z", updatedAt: "2026-11-05T00:00:00.000Z" }),
        card({ id: "aa", createdAt: "2026-11-01T00:00:00.000Z", updatedAt: "2026-11-05T00:00:00.000Z" }),
        card({ id: "mm", createdAt: "2026-11-01T00:00:00.000Z", updatedAt: "2026-11-08T00:00:00.000Z" }),
      ],
      ORIGIN,
    );
    expect(products.map((p) => p.id)).toEqual(["mm", "aa", "zz"]);
  });
});

/* ───────────────── clause 2: one data source ───────────────── */

describe("one data source, zero parallelism (clause 2)", () => {
  it("the feed lib builds ONLY from the store snapshot — it never queries Supabase itself", async () => {
    const { readFileSync } = await import("node:fs");
    const { resolve } = await import("node:path");
    const source = readFileSync(resolve(__dirname, "../affiliate-store-feed.ts"), "utf-8");
    expect(source).toContain("getAffiliateStoreSnapshot");
    expect(source).not.toContain("createClient");
    expect(source).not.toContain(".from(");
    expect(source).not.toMatch(/select\(/);
  });

  it("degrades to the honest empty feed when the snapshot is empty (never a thrown 500)", async () => {
    snapshotMock.mockResolvedValue({ mains: [], subs: [], cards: [], brands: [] });
    const feed = await getAffiliateStoreFeed();
    expect(feed.count).toBe(0);
    expect(feed.products).toEqual([]);
    expect(new Date(feed.generated_at).toISOString()).toBe(feed.generated_at);
  });
});

/* ───────────────── clauses 1+11: the live route handlers ───────────────── */

describe("GET /affiliate-store/feed.json — the real route handler (clauses 1+11)", () => {
  const FIXTURES: AffiliateStoreProductCard[] = [
    card({ id: "id-0001", createdAt: "2026-11-10T09:15:00.000Z" }),
    card({ id: "id-0002", slug: "kettlebell-16kg", title: "Cast-Iron Kettlebell 16 kg", createdAt: "2026-11-25T10:00:00.000Z", categorySlug: "kettlebells", categoryName: "Kettlebells" }),
    card({ id: "id-0003", slug: "creatine-monohydrate", title: "Creatine Monohydrate 300 g", createdAt: null, editorialRating: null, brand: null }),
  ];

  it("serves 200 with the order's exact header pair and the full document", async () => {
    snapshotMock.mockResolvedValue({ mains: [], subs: [], cards: FIXTURES, brands: [] });
    const { GET } = await import("../../app/(en)/affiliate-store/feed.json/route");
    const res = await GET();
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/json; charset=utf-8");
    expect(res.headers.get("cache-control")).toBe("public, max-age=3600");
    const body = JSON.parse(await res.text()) as { generated_at: string; count: number; products: Array<{ id: string; url: string; published_at: string | null }> };
    expect(body.count).toBe(3);
    expect(body.products).toHaveLength(3);
    expect(body.products.map((p) => p.id)).toEqual(["id-0002", "id-0001", "id-0003"]); // published_at desc, nulls last
    for (const p of body.products) {
      expect(p.url.startsWith(`${ORIGIN}/affiliate-store/`)).toBe(true);
    }
  });
});

describe("GET /affiliate-store/feed.xml — the RSS mirror (the optional clause)", () => {
  const FIXTURES: AffiliateStoreProductCard[] = [
    card({ id: "id-0001", title: "Whey & Isolate <2 lb> — \"Cold Filtered\"", createdAt: "2026-11-10T09:15:00.000Z" }),
    card({ id: "id-0002", slug: "kettlebell-16kg", title: "Cast-Iron Kettlebell 16 kg", createdAt: null, editorialRating: null }),
  ];

  it("serves 200 with the RSS content type + the order's cache pair", async () => {
    snapshotMock.mockResolvedValue({ mains: [], subs: [], cards: FIXTURES, brands: [] });
    const { GET } = await import("../../app/(en)/affiliate-store/feed.xml/route");
    const res = await GET();
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/rss+xml; charset=utf-8");
    expect(res.headers.get("cache-control")).toBe("public, max-age=3600");
  });

  it("serializes the SAME document: item count, internal links, stable-id guids, XML escaping", async () => {
    snapshotMock.mockResolvedValue({ mains: [], subs: [], cards: FIXTURES, brands: [] });
    const { GET } = await import("../../app/(en)/affiliate-store/feed.xml/route");
    const xml = await (await GET()).text();
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(xml).toContain('<rss version="2.0"');
    expect((xml.match(/<item>/g) ?? []).length).toBe(2);
    expect(xml).toContain("<title>Whey &amp; Isolate &lt;2 lb&gt; — &quot;Cold Filtered&quot;</title>");
    // guid = the STABLE product id (never the page URL) with isPermaLink="false" per RSS 2.0
    expect(xml).toContain(`<guid isPermaLink="false">id-0001</guid>`);
    expect(xml).toContain(`<guid isPermaLink="false">id-0002</guid>`);
    expect(xml).not.toContain(`isPermaLink="true"`);
    expect(xml).not.toContain(`<guid isPermaLink="false">${ORIGIN}`); // the URL lives in <link>, never in <guid>
    expect(xml).toContain(`<link>${ORIGIN}/affiliate-store/whey-protein/whey-isolate-2lb</link>`);
    expect(xml).toContain('<atom:link rel="self" href="https://alkemos.com/affiliate-store/feed.xml" />');
  });

  it("emits pubDate ONLY where a real published_at exists, and never any Amazon artifact", async () => {
    snapshotMock.mockResolvedValue({ mains: [], subs: [], cards: FIXTURES, brands: [] });
    const { GET } = await import("../../app/(en)/affiliate-store/feed.xml/route");
    const xml = await (await GET()).text();
    expect(xml).toContain("<pubDate>Tue, 10 Nov 2026 09:15:00 GMT</pubDate>");
    expect((xml.match(/<pubDate>/g) ?? []).length).toBe(1); // the null-date item stays dateless
    for (const banned of ["amazon", "price", "asin", "tag=", "/dp/"]) {
      expect(xml.toLowerCase()).not.toContain(banned);
    }
  });

  it("an empty shelf degrades to an honest empty RSS channel (never a 500)", async () => {
    snapshotMock.mockResolvedValue({ mains: [], subs: [], cards: [], brands: [] });
    const { GET } = await import("../../app/(en)/affiliate-store/feed.xml/route");
    const res = await GET();
    const xml = await res.text();
    expect(res.status).toBe(200);
    expect(xml).toContain("<channel>");
    expect((xml.match(/<item>/g) ?? []).length).toBe(0);
  });
});
