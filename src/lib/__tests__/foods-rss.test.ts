import { describe, it, expect } from "vitest";
import { buildFoodsRss } from "@/lib/foods-rss";
import { FOODS } from "@/lib/foods";

/**
 * SECTION-RSS (2026-12-26) — /foods/rss.xml + /ar/foods/rss.xml.
 *
 * Pins the owner-order laws:
 *  - the feed mirrors the family's ACTUAL advertised surface — the curated
 *    slice `tags.length > 0` (the Phase 141 crawl-budget law, the same
 *    criterion as sitemap-foods.xml and generateStaticParams);
 *  - strict AR/EN separation (AR rows carry their real curated Arabic
 *    names; links on the feed's own language tree);
 *  - titles/descriptions reuse the food pages' own generateMetadata text
 *    with the rows' REAL numbers (never invented);
 *  - every item carries the page's OWN og:image (the branded family card
 *    the /foods/[slug] pages declare) in enclosure + media:content with
 *    the file's measured byte length from public/.
 */

const CURATED = FOODS.filter((f) => (f.tags?.length ?? 0) > 0);

const EN_CHANNEL = {
  title: "Alkemos Food Database",
  link: "https://alkemos.com/foods",
  description: "Food database: curated foods with per-100g macros.",
  language: "en" as const,
  selfUrl: "https://alkemos.com/foods/rss.xml",
};

const AR_CHANNEL = {
  title: "مكتبة أطعمة Alkemos",
  link: "https://alkemos.com/ar/foods",
  description: "مكتبة أطعمة بالسعرات والماكروز لكل 100 جرام.",
  language: "ar" as const,
  selfUrl: "https://alkemos.com/ar/foods/rss.xml",
};

function links(xml: string): string[] {
  return [...xml.matchAll(/<link>([^<]+)<\/link>/g)].map((m) => m[1]);
}

describe("buildFoodsRss — the curated surface (the sitemap law)", () => {
  it("mirrors the curated slice exactly: same rows, same slugs, no duplicates", async () => {
    const xml = await buildFoodsRss(EN_CHANNEL);
    const items = (xml.match(/<item>/g) ?? []).length;
    expect(items).toBe(CURATED.length);
    const itemLinks = links(xml).filter((l) => l.includes("/foods/"));
    expect(new Set(itemLinks).size).toBe(CURATED.length);
    for (const food of CURATED) {
      expect(itemLinks).toContain(`https://alkemos.com/foods/${food.slug}`);
    }
  });

  it("keeps every item link on the EN tree", async () => {
    const xml = await buildFoodsRss(EN_CHANNEL);
    for (const l of links(xml)) {
      if (l.includes("/foods/")) expect(l.startsWith("https://alkemos.com/foods/")).toBe(true);
    }
    expect(xml).not.toContain("https://alkemos.com/ar/foods/");
  });
});

describe("buildFoodsRss — EN item shape (real data, real image)", () => {
  it("reuses the page's own title and REAL nutrition numbers", async () => {
    const xml = await buildFoodsRss(EN_CHANNEL);
    expect(xml).toContain("<title>Chicken Breast — Calories, Macros &amp; Nutrition per 100g</title>");
    expect(xml).toContain(
      "Chicken Breast nutrition facts: 165 kcal, 31g protein, 0g carbs, 3.6g fat per 100g. Default serving: 1 medium breast (150g).",
    );
    expect(xml).toContain("<link>https://alkemos.com/foods/chicken-breast</link>");
  });

  it("carries the page's OWN og:image (the branded family card) with measured length", async () => {
    const xml = await buildFoodsRss(EN_CHANNEL);
    expect((xml.match(
      /<enclosure url="https:\/\/alkemos\.com\/images\/og\/og-home-en\.png\?v=4" type="image\/png" length="\d+" \/>/g,
    ) ?? []).length).toBe(CURATED.length);
    expect(xml).toContain(
      '<media:content url="https://alkemos.com/images/og/og-home-en.png?v=4" type="image/png" medium="image" width="1200" height="630" />',
    );
  });

  it("emits well-formed XML with the media namespace resolving on every item", async () => {
    const xml = await buildFoodsRss(EN_CHANNEL);
    const doc = new DOMParser().parseFromString(xml, "text/xml");
    expect(doc.querySelector("parsererror")).toBeNull();
    expect(doc.getElementsByTagName("item").length).toBe(CURATED.length);
    expect(doc.getElementsByTagNameNS("http://search.yahoo.com/mrss/", "content").length).toBe(
      CURATED.length,
    );
    expect(doc.querySelector("channel > language")?.textContent).toBe("en-us");
  });
});

describe("buildFoodsRss — AR feed (strict language separation)", () => {
  it("links every item to the /ar/ tree with the real curated Arabic names", async () => {
    const xml = await buildFoodsRss(AR_CHANNEL);
    const itemLinks = links(xml).filter((l) => l.includes("/foods/"));
    expect(itemLinks.length).toBe(CURATED.length);
    for (const l of itemLinks) {
      expect(l.startsWith("https://alkemos.com/ar/foods/")).toBe(true);
    }
    expect(xml).not.toContain("https://alkemos.com/foods/");
    expect(xml).toContain("<title>صدور دجاج — السعرات والماكروز لكل 100 جرام</title>");
    expect(xml).toContain("<link>https://alkemos.com/ar/foods/chicken-breast</link>");
    expect(xml).toContain("<language>ar-eg</language>");
  });

  it("reuses the page's own Arabic description with the REAL numbers", async () => {
    const xml = await buildFoodsRss(AR_CHANNEL);
    expect(xml).toContain(
      "القيمة الغذائية لـ صدور دجاج: 165 سعرة، 31 جرام بروتين، 0 جرام كربوهيدرات، 3.6 جرام دهون لكل 100 جرام. الحصة الافتراضية: 1 صدر متوسط (150 جرام).",
    );
  });

  it("uses the AR family card (the AR pages' own og:image)", async () => {
    const xml = await buildFoodsRss(AR_CHANNEL);
    expect(xml).toContain(
      '<media:content url="https://alkemos.com/images/og/og-home-ar.png?v=4" type="image/png" medium="image" width="1200" height="630" />',
    );
    expect(xml).not.toContain("og-home-en.png");
  });

  it("parses as well-formed XML", async () => {
    const xml = await buildFoodsRss(AR_CHANNEL);
    const doc = new DOMParser().parseFromString(xml, "text/xml");
    expect(doc.querySelector("parsererror")).toBeNull();
    expect(doc.getElementsByTagName("item").length).toBe(CURATED.length);
  });
});
