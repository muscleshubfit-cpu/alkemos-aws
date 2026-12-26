import { describe, it, expect, vi } from "vitest";
import { buildRecipesRss } from "@/lib/recipes-rss";
import type { RecipeFeedItem } from "@/lib/recipes-server";

/**
 * SECTION-RSS (2026-12-26) — the recipes feeds' item images.
 *
 * The owner order: every recipes-feed item carries its REAL share image
 * (the recipe page's own og:image = recipes.image_url) in BOTH
 * <enclosure> and <media:content>, ADDITIVELY — titles, links, guids,
 * descriptions and pubDates stay byte-identical to the pre-image feed,
 * and an item without an image degrades to the exact old shape.
 *
 * UNIFIED-IMAGE-ASSET-SYSTEM (2026-12-26): the page's og:image is now
 * the official 1200×630 JPEG derivative (the same unified spec the
 * blog declares) — the feed carries THAT URL, so the pinned URL below
 * is the raw DB form and the feed output is its sized derivative.
 */

const RAW_DB_URL =
  "https://images.pexels.com/photos/21482823/pexels-photo-21482823.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200";

const PEXELS_URL =
  "https://images.pexels.com/photos/21482823/pexels-photo-21482823.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=630&w=1200&fm=jpeg";

vi.mock("@/lib/recipes-server", () => ({
  listRecipesForFeed: vi.fn(async (lang: "en" | "ar"): Promise<RecipeFeedItem[]> => [
    {
      title: "Crunchy Tofu Cashew Stir-Fry",
      slug: "tofu-cashew-stir-fry-2",
      excerpt: "Elevate your lunch with this vibrant, protein-packed stir-fry.",
      published_at: "2026-12-25T14:09:37.000Z",
      imageUrl: RAW_DB_URL,
    },
    {
      title: lang === "ar" ? "وصفة بلا صورة" : "Recipe Without Image",
      slug: "no-image-recipe",
      excerpt: "Honest degradation — the exact pre-image item shape.",
      published_at: "2026-12-24T14:12:36.000Z",
      imageUrl: null,
    },
  ]),
}));

vi.mock("@/lib/rss-images", () => ({
  // Deterministic stub — no network in unit tests.
  resolveFeedImageMeta: vi.fn(async (url: string) => ({
    type: "image/jpeg",
    length: 2206026,
    ...(url.includes("h=630") ? { width: 1200, height: 630 } : {}),
  })),
  mimeFromImageUrl: vi.fn(() => "image/jpeg"),
}));

const CHANNEL = (lang: "en" | "ar") => ({
  title: lang === "ar" ? "وصفات Alkemos الصحية" : "Alkemos Healthy Recipes",
  link: lang === "ar" ? "https://alkemos.com/ar/recipes" : "https://alkemos.com/recipes",
  description: lang === "ar" ? "وصفات صحية" : "Healthy recipes",
  language: lang,
  selfUrl:
    lang === "ar" ? "https://alkemos.com/ar/recipes/rss.xml" : "https://alkemos.com/recipes/rss.xml",
});

describe("buildRecipesRss — item images (SECTION-RSS)", () => {
  it("declares the MRSS media namespace on the root", async () => {
    const xml = await buildRecipesRss(CHANNEL("en"));
    expect(xml).toContain('<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/">');
  });

  it("adds an enclosure pointing at the item's REAL og:image (the unified 1200×630 derivative, escaped, real type/length)", async () => {
    const xml = await buildRecipesRss(CHANNEL("en"));
    const escaped = PEXELS_URL.replace(/&/g, "&amp;");
    expect(xml).toContain(
      `<enclosure url="${escaped}" type="image/jpeg" length="2206026" />`,
    );
  });

  it("adds media:content for the SAME image with medium/width/height (the unified 1200×630 crop dims)", async () => {
    const xml = await buildRecipesRss(CHANNEL("en"));
    const escaped = PEXELS_URL.replace(/&/g, "&amp;");
    expect(xml).toContain(
      `<media:content url="${escaped}" type="image/jpeg" medium="image" width="1200" height="630" />`,
    );
  });

  it("keeps every existing field byte-identical (title/link/guid/description/pubDate)", async () => {
    const xml = await buildRecipesRss(CHANNEL("en"));
    expect(xml).toContain("<title>Crunchy Tofu Cashew Stir-Fry</title>");
    expect(xml).toContain("<link>https://alkemos.com/recipes/tofu-cashew-stir-fry-2</link>");
    expect(xml).toContain('<guid isPermaLink="true">https://alkemos.com/recipes/tofu-cashew-stir-fry-2</guid>');
    expect(xml).toContain("<description>Elevate your lunch with this vibrant, protein-packed stir-fry.</description>");
    expect(xml).toContain("<pubDate>Fri, 25 Dec 2026 14:09:37 GMT</pubDate>");
  });

  it("renders an imageless item in the EXACT pre-image shape (no empty enclosure/media)", async () => {
    const xml = await buildRecipesRss(CHANNEL("en"));
    // The description is directly followed by pubDate — nothing injected.
    expect(xml).toContain(
      "      <description>Honest degradation — the exact pre-image item shape.</description>\n      <pubDate>Thu, 24 Dec 2026 14:12:36 GMT</pubDate>",
    );
    // exactly ONE enclosure / ONE media:content in the whole feed (the imaged item only)
    expect((xml.match(/<enclosure /g) ?? []).length).toBe(1);
    expect((xml.match(/<media:content /g) ?? []).length).toBe(1);
    expect((xml.match(/<item>/g) ?? []).length).toBe(2);
  });

  it("keeps AR items on the /ar/ tree with the same image tags", async () => {
    const xml = await buildRecipesRss(CHANNEL("ar"));
    expect(xml).toContain("<link>https://alkemos.com/ar/recipes/tofu-cashew-stir-fry-2</link>");
    expect(xml).toContain("<language>ar-eg</language>");
    const escaped = PEXELS_URL.replace(/&/g, "&amp;");
    expect(xml).toContain(`<enclosure url="${escaped}"`);
    expect(xml).toContain(`<media:content url="${escaped}"`);
  });

  it("produces well-formed XML with the media namespace resolving", async () => {
    const xml = await buildRecipesRss(CHANNEL("en"));
    const doc = new DOMParser().parseFromString(xml, "text/xml");
    expect(doc.querySelector("parsererror")).toBeNull();
    expect(doc.getElementsByTagName("item").length).toBe(2);
    expect(
      doc.getElementsByTagNameNS("http://search.yahoo.com/mrss/", "content").length,
    ).toBe(1);
  });
});
