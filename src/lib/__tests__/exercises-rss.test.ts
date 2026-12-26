import { describe, it, expect } from "vitest";
import { buildExercisesRss } from "@/lib/exercises-rss";
import { EXERCISES } from "@/lib/exercises";

/**
 * SECTION-RSS (2026-12-26) — /exercises/rss.xml + /ar/exercises/rss.xml.
 *
 * Pins the owner-order laws:
 *  - the feed mirrors the ACTUAL data source (EXERCISES — the same 868-row
 *    static library the pages and sitemap-exercises.xml serve);
 *  - strict AR/EN separation (item links on the feed's own language tree);
 *  - every item carries its page's own og:image (the real self-hosted
 *    0.webp photo with the ?v=4 cache-bust) in enclosure + media:content,
 *    with MEASURED byte length from public/ (never invented);
 *  - titles/descriptions reuse the pages' own generateMetadata text.
 */

const EN_CHANNEL = {
  title: "Alkemos Exercise Library",
  link: "https://alkemos.com/exercises",
  description: "Browse 868+ exercises with full instructions.",
  language: "en" as const,
  selfUrl: "https://alkemos.com/exercises/rss.xml",
};

const AR_CHANNEL = {
  title: "مكتبة تمارين Alkemos",
  link: "https://alkemos.com/ar/exercises",
  description: "مكتبة 868+ تمرين بالصور والشرح.",
  language: "ar" as const,
  selfUrl: "https://alkemos.com/ar/exercises/rss.xml",
};

function links(xml: string): string[] {
  return [...xml.matchAll(/<link>([^<]+)<\/link>/g)].map((m) => m[1]);
}

describe("buildExercisesRss — EN feed", () => {
  it("mirrors the full library: one item per exercise, zero duplicates", async () => {
    const xml = await buildExercisesRss(EN_CHANNEL);
    const items = (xml.match(/<item>/g) ?? []).length;
    expect(items).toBe(EXERCISES.length);
    const itemLinks = links(xml).filter((l) => l.includes("/exercises/"));
    expect(new Set(itemLinks).size).toBe(EXERCISES.length);
  });

  it("keeps every item link on the EN tree (never /ar/)", async () => {
    const xml = await buildExercisesRss(EN_CHANNEL);
    const itemLinks = links(xml).filter((l) => l.includes("/exercises/"));
    expect(itemLinks.length).toBe(EXERCISES.length);
    for (const l of itemLinks) {
      expect(l.startsWith("https://alkemos.com/exercises/")).toBe(true);
    }
    expect(xml).not.toContain("https://alkemos.com/ar/exercises/");
  });

  it("reuses the page's own title/description construction (first row: 3/4 Sit-Up)", async () => {
    const xml = await buildExercisesRss(EN_CHANNEL);
    expect(xml).toContain("<title>3/4 Sit-Up — Proper Form &amp; Instructions</title>");
    expect(xml).toContain(
      "Learn proper form for 3/4 Sit-Up. Target muscles: Abs. Equipment: Bodyweight. Level: Beginner.",
    );
  });

  it("carries the page's REAL og:image with measured length and true geometry", async () => {
    const xml = await buildExercisesRss(EN_CHANNEL);
    expect(xml).toContain(
      '<enclosure url="https://alkemos.com/images/exercises/3_4_Sit-Up/0.webp?v=4" type="image/webp" length="11226" />',
    );
    expect(xml).toContain(
      '<media:content url="https://alkemos.com/images/exercises/3_4_Sit-Up/0.webp?v=4" type="image/webp" medium="image" width="640" height="427" />',
    );
  });

  it("has an enclosure + media:content on EVERY item (all real on-disk photos)", async () => {
    const xml = await buildExercisesRss(EN_CHANNEL);
    expect((xml.match(/<enclosure /g) ?? []).length).toBe(EXERCISES.length);
    expect((xml.match(/<media:content /g) ?? []).length).toBe(EXERCISES.length);
    // every enclosure carries a measured positive byte length
    const lengths = [...xml.matchAll(/<enclosure [^>]*length="(\d+)"[^>]*>/g)].map((m) => Number(m[1]));
    expect(lengths.length).toBe(EXERCISES.length);
    for (const n of lengths) expect(n).toBeGreaterThan(0);
    // every enclosure URL is the real self-hosted photo family (or the branded fallback card)
    const urls = [...xml.matchAll(/<enclosure url="([^"]+)"/g)].map((m) => m[1]);
    for (const u of urls) {
      expect(u.startsWith("https://alkemos.com/images/")).toBe(true);
    }
  });

  it("emits well-formed XML with the media namespace resolving on every item", async () => {
    const xml = await buildExercisesRss(EN_CHANNEL);
    const doc = new DOMParser().parseFromString(xml, "text/xml");
    expect(doc.querySelector("parsererror")).toBeNull();
    expect(doc.getElementsByTagName("item").length).toBe(EXERCISES.length);
    expect(doc.getElementsByTagNameNS("http://search.yahoo.com/mrss/", "content").length).toBe(
      EXERCISES.length,
    );
    expect(doc.querySelector("channel > language")?.textContent).toBe("en-us");
    expect(doc.querySelector("channel > lastBuildDate")?.textContent).toMatch(/GMT$/);
  });
});

describe("buildExercisesRss — AR feed (strict language separation)", () => {
  it("links every item to the /ar/ tree with the page's Arabic title", async () => {
    const xml = await buildExercisesRss(AR_CHANNEL);
    const itemLinks = links(xml).filter((l) => l.includes("/exercises/"));
    expect(itemLinks.length).toBe(EXERCISES.length);
    for (const l of itemLinks) {
      expect(l.startsWith("https://alkemos.com/ar/exercises/")).toBe(true);
    }
    expect(xml).not.toContain("https://alkemos.com/exercises/");
    expect(xml).toContain("<title>ست أب ثلاثة أرباع — طريقة الأداء الصحيحة والخطوات</title>");
    expect(xml).toContain("<language>ar-eg</language>");
  });

  it("reuses the page's own Arabic description (MUSCLE_LABELS — no Latin leakage)", async () => {
    const xml = await buildExercisesRss(AR_CHANNEL);
    expect(xml).toContain(
      "تعلّم كيف تؤدي تمرين ست أب ثلاثة أرباع بأداء صحيح. العضلات المستهدفة: البطن. المعدات: وزن الجسم. المستوى: مبتدئ.",
    );
    expect(xml).not.toContain("Proper Form");
    expect(xml).not.toContain("Target muscles:");
  });

  it("shares the same real photo URL (one image file per exercise — the pair law)", async () => {
    const xml = await buildExercisesRss(AR_CHANNEL);
    expect(xml).toContain(
      '<enclosure url="https://alkemos.com/images/exercises/3_4_Sit-Up/0.webp?v=4" type="image/webp" length="11226" />',
    );
    expect((xml.match(/<media:content /g) ?? []).length).toBe(EXERCISES.length);
  });

  it("parses as well-formed XML with the AR channel language", async () => {
    const xml = await buildExercisesRss(AR_CHANNEL);
    const doc = new DOMParser().parseFromString(xml, "text/xml");
    expect(doc.querySelector("parsererror")).toBeNull();
    expect(doc.getElementsByTagName("item").length).toBe(EXERCISES.length);
    expect(doc.querySelector("channel > language")?.textContent).toBe("ar-eg");
  });
});
