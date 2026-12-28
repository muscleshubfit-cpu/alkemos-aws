import { describe, it, expect } from "vitest";
import {
  getReviewedWebPageSchema,
  CONTENT_LAST_REVIEWED,
  jsonLd,
} from "@/lib/seo";
import { AHMED_ZAKE } from "@/lib/authors";

/**
 * Phase SEO-GEO-4.5 (§7.1 #6+#7) — YMYL E-E-A-T schema canaries.
 *
 * The food (8,162) + exercise (868) detail pages × 2 language mirrors now
 * carry a WebPage JSON-LD node with `lastReviewed` + `reviewedBy`.
 * These tests pin the invariants:
 *   - the node is strictly schema.org-valid (WebPage carries lastReviewed;
 *     reviewedBy is legal via CreativeWork ancestry — NOT stamped on the
 *     NutritionInformation/HowTo nodes, which sit under Intangible)
 *   - the reviewer is the institutional Alkemos Team Organization
 *     (@id-stable, the same unified identity Article.author references —
 *     owner order 2026-12-28; the founder keeps Organization.founder)
 *   - the review date is a real ISO calendar date (single source, not
 *     per-page drift)
 *   - jsonLd() serialization stays script-safe for Arabic names (contains
 *     no raw `<` breakout even with RTL content)
 */

describe("YMYL reviewed-WebPage schema (SEO-GEO-4.5)", () => {
  const schema = getReviewedWebPageSchema({
    url: "https://alkemos.com/foods/chicken-breast",
    name: "Chicken Breast — Nutrition Facts (per 100 g)",
  });

  it("is a WebPage node with url + name", () => {
    expect(schema["@type"]).toBe("WebPage");
    expect(schema.url).toBe("https://alkemos.com/foods/chicken-breast");
    expect(schema.name).toContain("Chicken Breast");
  });

  it("carries lastReviewed from the single CONTENT_LAST_REVIEWED source", () => {
    expect(CONTENT_LAST_REVIEWED).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(schema.lastReviewed).toBe(CONTENT_LAST_REVIEWED);
  });

  it("explicit lastReviewed param overrides the default", () => {
    const custom = getReviewedWebPageSchema({
      url: "https://alkemos.com/exercises/squat",
      name: "Squat — Proper Form & Instructions",
      lastReviewed: "2026-10-01",
    });
    expect(custom.lastReviewed).toBe("2026-10-01");
  });

  it("reviewedBy resolves to the institutional Alkemos Team Organization (owner order 2026-12-28)", () => {
    const reviewer = schema.reviewedBy as Record<string, unknown>;
    expect(reviewer["@type"]).toBe("Organization");
    expect(reviewer["name"]).toBe("Alkemos Team");
    expect(reviewer["@id"]).toBe("https://alkemos.com/authors/alkemos-team");
    expect(reviewer.alternateName).toBe("فريق Alkemos");
    // an institutional reviewer carries NO invented personal credentials
    expect(reviewer.hasCredential).toBeUndefined();
  });

  it("AR mirror node keeps the Arabic page URL and Arabic name", () => {
    const ar = getReviewedWebPageSchema({
      url: "https://alkemos.com/ar/foods/chicken-breast",
      name: "صدور الفراخ — القيم الغذائية (لكل 100 جرام)",
    });
    expect(ar.url).toBe("https://alkemos.com/ar/foods/chicken-breast");
    expect(/[\u0600-\u06FF]/.test(ar.name as string)).toBe(true);
  });

  it("jsonLd() serialization is script-safe (no raw <) even with Arabic names", () => {
    const serialized = jsonLd(
      getReviewedWebPageSchema({
        url: "https://alkemos.com/ar/exercises/squat",
        name: "سكوات — الأداء الصحيح والتعليمات",
      }),
    );
    expect(serialized).not.toContain("</script>");
    expect(() => JSON.parse(serialized)).not.toThrow();
  });

  // GEO-AEO INLANGUAGE (2026-12-08 audit): YMYL review nodes now declare
  // the page's language when the caller passes it — pinned as canary so the
  // signal can never silently regress.
  it("omits inLanguage when not passed (backward-compatible)", () => {
    expect(schema).not.toHaveProperty("inLanguage");
  });

  it("emits inLanguage when the caller passes it (AR mirror)", () => {
    const ar = getReviewedWebPageSchema({
      url: "https://alkemos.com/ar/foods/chicken-breast",
      name: "صدور الفراخ — القيم الغذائية (لكل 100 جرام)",
      inLanguage: "ar",
    });
    expect(ar.inLanguage).toBe("ar");
  });
});
