import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  SITEMAP_LASTMOD,
  FAMILY_BASE,
  ENRICHMENT_SHIPPED,
  familyLastmod,
  type SitemapFamily,
} from "@/lib/sitemap-lastmod";

/**
 * SITE-REVIEW M1-5 canary (2026-12-16) — truthful static-family anchors.
 *
 * The defect being pinned (review E-12, measured 2026-12-15): the static
 * children's anchors rotted behind the families' real changes —
 * foods=2026-11-04 · exercises=2026-11-06 · pages=2026-11-11 while all
 * three families had materially changed on 2026-12-10 (the in-place add
 * reached the food + exercise detail pages; the /foods hub pair was
 * reworked) — a weaker recency signal than the site's real work
 * deserved, on the one programmatic recrawl channel the site controls.
 *
 * The mechanism these tests enforce (the M1-5 law in
 * src/lib/sitemap-lastmod.ts): anchor = latest(BASE, ENRICHMENT_SHIPPED).
 *   1. DERIVATION — a family with an enrichment ledger derives as
 *      latest(base, ledger); a family without one is exactly its base.
 *      There is no third source the anchor can silently drift into.
 *   2. THE E-12 REGRESSION GUARD — no anchor is ever BEHIND its family's
 *      enrichment ship date: enrichment data cannot land without its
 *      ledger date (the entry-count pins in the enrichment canaries fail
 *      first), and even a stale ledger can never pull the anchor below
 *      the enrichment date.
 *   3. TRUTHFUL VALUES — every anchor is a valid W3C day and
 *      familyLastmod() serializes it at exact day precision.
 *   4. CURRENT TRUTH PIN — the three M1-5 families carry the verified
 *      last-material-change date 2026-12-10 (FOODS-UNIFY-INPLACE-ADD:
 *      FoodDetailClient + the /foods hub rework; RESOURCES-UNIFY-INPLACE-USE:
 *      ExerciseDetailClient — both 2026-12-10 Cairo). A future family
 *      change updates this pin CONSCIOUSLY (the UPDATE PROTOCOL in
 *      sitemap-lastmod.ts).
 *   5. WIRING — the index route and every static child route read the
 *      SAME central familyLastmod() (the index can never drift from the
 *      children).
 */

const W3C_DAY = /^\d{4}-\d{2}-\d{2}$/;

const FAMILIES = Object.keys(FAMILY_BASE) as SitemapFamily[];

const STATIC_CHILDREN: Array<{ route: string; family: SitemapFamily }> = [
  { route: "src/app/sitemap-pages.xml/route.ts", family: "pages" },
  { route: "src/app/sitemap-commercial.xml/route.ts", family: "commercial" },
  { route: "src/app/sitemap-collections.xml/route.ts", family: "collections" },
  { route: "src/app/sitemap-comparisons.xml/route.ts", family: "comparisons" },
  { route: "src/app/sitemap-exercises.xml/route.ts", family: "exercises" },
  { route: "src/app/sitemap-foods.xml/route.ts", family: "foods" },
];

function latest(...dates: string[]): string {
  return dates.reduce((a, b) => (a >= b ? a : b));
}

describe("M1-5 — derived per-family anchors (latest(BASE, ENRICHMENT_SHIPPED))", () => {
  it("every family's anchor derives exactly from the central ledgers", () => {
    for (const family of FAMILIES) {
      const ledger = (ENRICHMENT_SHIPPED as Record<string, string | undefined>)[family];
      const expected = ledger ? latest(FAMILY_BASE[family], ledger) : FAMILY_BASE[family];
      expect(SITEMAP_LASTMOD[family], family).toBe(expected);
    }
  });

  it("THE E-12 REGRESSION GUARD — no anchor is ever behind its enrichment ship date", () => {
    for (const [family, shipped] of Object.entries(ENRICHMENT_SHIPPED)) {
      // ISO day strings compare lexically.
      expect(
        SITEMAP_LASTMOD[family as SitemapFamily] >= shipped,
        `${family} anchor (${SITEMAP_LASTMOD[family as SitemapFamily]}) must never be behind its enrichment ledger (${shipped})`,
      ).toBe(true);
    }
  });

  it("all anchors are valid W3C day-precision dates in both ledgers", () => {
    for (const family of FAMILIES) {
      expect(SITEMAP_LASTMOD[family], family).toMatch(W3C_DAY);
      expect(FAMILY_BASE[family], `${family} base`).toMatch(W3C_DAY);
    }
    for (const [family, shipped] of Object.entries(ENRICHMENT_SHIPPED)) {
      expect(shipped, `${family} enrichment ledger`).toMatch(W3C_DAY);
    }
  });

  it("familyLastmod serializes at exact day precision (00:00Z)", () => {
    for (const family of FAMILIES) {
      const d = familyLastmod(family);
      expect(d.toISOString(), family).toBe(
        `${SITEMAP_LASTMOD[family]}T00:00:00.000Z`,
      );
    }
  });

  it("CURRENT TRUTH PIN — the three M1-5 families carry 2026-12-10 (verified last material change)", () => {
    // FOODS-UNIFY-INPLACE-ADD (6f0b2601, 2026-12-10 Cairo): in-place add on
    // the 156 curated food detail URLs (both mirrors) + the /foods hub pair
    // rework → pages + foods. RESOURCES-UNIFY-INPLACE-USE (dc2d43b1,
    // 2026-12-10 22:23 Cairo): in-place add on ExerciseDetailClient →
    // exercises. Verified by git (§3.9 — the commit stamp is the
    // reference); nothing later touched these surfaces through 2026-12-16.
    expect(SITEMAP_LASTMOD.pages).toBe("2026-12-10");
    expect(SITEMAP_LASTMOD.foods).toBe("2026-12-10");
    expect(SITEMAP_LASTMOD.exercises).toBe("2026-12-10");
  });
});

describe("M1-5 — index/children wiring (no drift)", () => {
  const read = (p: string) =>
    readFileSync(resolve(process.cwd(), p), "utf-8");

  it("the index route reads the central familyLastmod for every static child", () => {
    const index = read("src/app/sitemap.xml/route.ts");
    for (const { family } of STATIC_CHILDREN) {
      expect(index).toContain(`familyLastmod("${family}")`);
    }
  });

  it("every static child route reads the central familyLastmod (not a local date)", () => {
    for (const { route, family } of STATIC_CHILDREN) {
      const src = read(route);
      expect(src, route).toContain('from "@/lib/sitemap-lastmod"');
      expect(src, route).toContain(`familyLastmod("${family}")`);
      // A locally fabricated date (new Date() / toISOString) on a child is
      // the P-3 defect class — the central anchors are the only source.
      expect(src, route).not.toMatch(/new Date\(\)/);
    }
  });

  it("the enrichment canaries keep pinning entry counts (the ledger's enforcement pair)", () => {
    // The mechanism's data-side enforcement: a batch that adds entries
    // fails the count pins until its ledger date ships in the same frame.
    const foods = read("src/lib/__tests__/foods-enrichment.test.ts");
    const exercises = read("src/lib/__tests__/exercises-enrichment.test.ts");
    expect(foods).toMatch(/enrichedSlugs\.length\)\.toBe\(78\)/);
    expect(exercises).toMatch(/enrichedSlugs\.length\)\.toBe\(EXPECTED_COVERED\)/);
  });
});
