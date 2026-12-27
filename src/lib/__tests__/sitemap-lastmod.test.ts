import { describe, it, expect } from "vitest";
import { SITEMAP_LASTMOD, familyLastmod } from "@/lib/sitemap-lastmod";
import { CONTENT_LAST_REVIEWED } from "@/lib/seo";
import { buildUrlSet, type SitemapUrl } from "@/lib/sitemap-xml";

/**
 * Phase 155 (SEO-GEO-4.7, §7.1 #14) — sitemap lastmod anchors.
 *
 * Pins the properties the feature depends on:
 *   1. SHIP-DATE PINNING: family anchors follow the UPDATE PROTOCOL —
 *      a batch that materially changes a family's served HTML pins
 *      that family to its ship date. The exercises family was first
 *      (batch 2 of §12.53, 2026-09-16: image self-hosting); the foods
 *      family followed on 2026-11-01 (P1-1 batch 1 — SEO-ADSENSE-
 *      RECOVERY-PLAN-2026-10-31, owner order 2026-11-01: the unique
 *      editorial layer changed the served HTML of 20 of the 80
 *      curated foods across both language mirrors). A content-HTML
 *      change is NOT a content review — CONTENT_LAST_REVIEWED (the
 *      E-E-A-T review date, src/lib/seo.ts) stays as-is and keeps
 *      serving the reviewedBy schema; only the sitemap recency
 *      anchor moves.
 *      M1-5 (2026-12-16, SITE-REVIEW): anchors now DERIVE as
 *      latest(FAMILY_BASE, ENRICHMENT_SHIPPED) in sitemap-lastmod.ts
 *      (the E-12 mechanism) — the literals below pin the DERIVED
 *      values; the derivation law itself is pinned by
 *      sitemap-family-lastmod.test.ts.
 *   2. FORMAT: every family value is W3C day precision, and
 *      buildUrlSet actually serializes it as <lastmod>.
 */

const W3C_DAY = /^\d{4}-\d{2}-\d{2}$/;

describe("sitemap lastmod anchors (#14)", () => {
  it("foods carries the family's real last material change (M1-5 derivation)", () => {
    // latest(FOODS base 2026-12-28 — CONTENT-EDIT-POLISH: the
    // yeast-extract-spread nameAr repaired on its served detail pages;
    // ENRICHMENT_SHIPPED 2026-11-04 — P1-1 batch 4).
    expect(SITEMAP_LASTMOD.foods).toBe("2026-12-28");
  });

  it("foods pin is NEWER than the E-E-A-T review anchor it was decoupled from", () => {
    // The decoupling must always move FORWARD — a family lastmod older
    // than CONTENT_LAST_REVIEWED would mean the anchor regressed to a
    // stale date while the pages visibly changed (the drift this file
    // exists to prevent).
    expect(SITEMAP_LASTMOD.foods > CONTENT_LAST_REVIEWED).toBe(true);
  });

  it("exercises carries the family's real last material change (M1-5 derivation)", () => {
    // latest(EXERCISES base 2026-12-28 — CONTENT-EDIT-POLISH (Cairo §3.9):
    // the barbell-squat page's AR enrichment polished (MT residue removed);
    // earlier base 2026-12-27 — CONTENT-DATA-DRIFT re-edited instructions +
    // enrichment in both languages,
    // ENRICHMENT_SHIPPED 2026-11-06 — SEO-GROWTH tail batch 2 supersedes
    // the 2026-11-04 P1-2 enrichment date).
    expect(SITEMAP_LASTMOD.exercises).toBe("2026-12-28");
  });

  it("pages + comparisons carry their latest material ship dates (foods-hub rework 12-10 · food-comparison pilot 11-05)", () => {
    // M1-5 (2026-12-16, SITE-REVIEW): the pages family's last material
    // change = FOODS-UNIFY-INPLACE-ADD (6f0b2601, 2026-12-10 Cairo) —
    // the /foods hub pair rework (FoodsExplorer + CuratedFoodsGrid);
    // history: recipes static surfaces joined 2026-11-10, SEO-RECOVERY
    // internal-linking + commercial split 2026-11-11.
    expect(SITEMAP_LASTMOD.pages).toBe("2026-12-10");
    // SEO-GROWTH-P4 (2026-11-05): the food-vs-food comparison pilot (8
    // new URLs — audit 03 §4.2) is a material family change, so the
    // comparisons anchor moved to the ship date (the UPDATE PROTOCOL).
    expect(SITEMAP_LASTMOD.comparisons).toBe("2026-11-05");
  });

  it("collections pinned to the nutrient-lists family's last material change (SEO-GROWTH Phase 2 joined 2026-11-06 · CONTENT-DATA-DRIFT re-anchored the copy 2026-12-27 · CONTENT-EDIT-POLISH polished 2026-12-28)", () => {
    // The nutrient-ranked «الأطعمة الغنية بـ…» family (audit 03 §4.3)
    // joining sitemap-collections.xml is a material family change, so
    // the anchor moved to the ship date (the UPDATE PROTOCOL — same
    // precedent as comparisons 2026-11-05). CONTENT-DATA-DRIFT
    // (2026-12-27 Cairo §3.9): the 13 list pages' editorial copy re-anchored
    // to their tables by slug in both languages. CONTENT-EDIT-POLISH
    // (2026-12-28 Cairo §3.9): the vegetables/fruits/protein-per-calorie
    // AR copy polished (MT residue removed) — the anchor moves to the
    // frame's ship date again (UPDATE PROTOCOL).
    expect(SITEMAP_LASTMOD.collections).toBe("2026-12-28");
  });

  it("every family is a W3C day-precision date", () => {
    for (const [family, value] of Object.entries(SITEMAP_LASTMOD)) {
      expect(value, family).toMatch(W3C_DAY);
    }
  });

  it("familyLastmod serializes to the same W3C day (UTC midnight)", () => {
    for (const family of Object.keys(SITEMAP_LASTMOD) as Array<keyof typeof SITEMAP_LASTMOD>) {
      const d = familyLastmod(family);
      expect(d.toISOString().slice(0, 10)).toBe(SITEMAP_LASTMOD[family]);
      expect(d.toISOString().endsWith("T00:00:00.000Z")).toBe(true);
    }
  });

  it("buildUrlSet emits <lastmod> when lastModified is set", () => {
    const urls: SitemapUrl[] = [
      { loc: "https://alkemos.com/exercises/push-up", lastModified: familyLastmod("exercises") },
    ];
    const xml = buildUrlSet(urls);
    expect(xml).toContain(
      `<lastmod>${SITEMAP_LASTMOD.exercises}</lastmod>`,
    );
  });

  it("buildUrlSet omits <lastmod> when lastModified is absent (no fake dates)", () => {
    const xml = buildUrlSet([{ loc: "https://alkemos.com/x" }]);
    expect(xml).not.toContain("<lastmod>");
  });
});
