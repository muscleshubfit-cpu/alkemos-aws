/**
 * catalog-detail-pages.test.ts — the FOODS-LIBRARY-COMPLETION page canary
 * (2026-12-09): pins the /foods/catalog/[id] + /ar/foods/catalog/[id] routes'
 * structural laws (the catalog-browse-discovery source-reading precedent).
 *
 * THE LAWS PINNED:
 *   1. generateStaticParams prerenders EXACTLY the Egypt/Arab pack family
 *      (232 + 71 = 303 ids — both batches, no more, no less) — the flagship
 *      bilingual rows render from the pack cores with ZERO build-time
 *      network.
 *   2. The indexing law: the bilingual pack family is INDEXABLE with the
 *      reciprocal hreflang pair; every other catalog row renders complete
 *      metadata but noindex,follow (the honest thin-tail policy).
 *   3. The detail surface carries the requirement set: bilingual names,
 *      per-100g values incl. fiber, the per-gram calculator, the per-record
 *      source + accuracy tier, the data-credits/methodology links, and the
 *      diary/meal-planner bridges — all free (no auth gate on the route).
 *   4. The JSON-LD contract: Breadcrumb + NutritionInformation (with
 *      fiberContent when documented) + the reviewed WebPage (inLanguage).
 */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { buildEgyptPack } from "../egypt-food-pack";
import { buildEgyptPackBatch2 } from "../egypt-food-pack-b2";

const read = (rel: string): string =>
  readFileSync(join(process.cwd(), rel), "utf8");

const EN_PAGE = "src/app/(en)/foods/catalog/[id]/page.tsx";
const AR_PAGE = "src/app/(ar)/ar/foods/catalog/[id]/page.tsx";
const CLIENT = "src/components/foods/CatalogFoodDetailClient.tsx";

describe("catalog detail pages — the structural laws", () => {
  const family = [...buildEgyptPack(), ...buildEgyptPackBatch2()];
  const familyIds = new Set(family.map((r) => r.id));

  it("the pack family is exactly 303 rows (both batches, the gSP source)", () => {
    expect(buildEgyptPack().length).toBe(232);
    expect(buildEgyptPackBatch2().length).toBe(71);
    expect(familyIds.size).toBe(303);
  });

  it("both pages prerender exactly the pack family from the cores (no network)", async () => {
    for (const pagePath of [EN_PAGE, AR_PAGE]) {
      const src = read(pagePath);
      // the gSP law: the pack cores feed the params — zero build-time fetch
      expect(src).toContain("buildEgyptPack()");
      expect(src).toContain("buildEgyptPackBatch2()");
      expect(src).toContain("export const revalidate = 86400");
      expect(src).toContain("generateStaticParams");
      // the on-demand path for every other id stays open
      expect(src).toContain("dynamicParams = true");
      // resolution goes through the shared resolver (pack core OR anon lens)
      expect(src).toContain("getCatalogFoodPageData");
    }
    // the resolver module itself carries the offline/lens law
    const resolver = read("src/lib/catalog-food-detail.ts");
    expect(resolver).toContain("id.startsWith(\"eg:\")");
    expect(resolver).toContain("getCatalogFoodById");
  });

  it("the indexing law: pack family indexable + hreflang; others noindex,follow", () => {
    const en = read(EN_PAGE);
    const ar = read(AR_PAGE);
    for (const page of [en, ar]) {
      expect(page).toContain("food.isEgyptPack");
      expect(page).toContain("robots: { index: false, follow: true }");
    }
    // the reciprocal hreflang pair on the indexable branch (EN declares ar,
    // AR declares en — the same pair both ways)
    expect(en).toContain("languages:");
    expect(en).toContain("ar: `https://alkemos.com/ar/foods/catalog/");
    expect(ar).toContain("en: `https://alkemos.com/foods/catalog/");
    // no auth gate on the route (the free-library law): no redirect, no
    // AuthGate import anywhere on the pages or the client surface
    for (const src of [en, ar, read(CLIENT)]) {
      expect(src).not.toContain("AuthGate");
      expect(src).not.toContain("redirect(");
    }
  });

  it("the detail surface carries the requirement set", () => {
    const client = read(CLIENT);
    // bilingual names
    expect(client).toContain("arabicName");
    // the per-100g reference incl. FIBER
    expect(client).toContain("fiber");
    // the per-gram calculator (input + presets + computed results)
    expect(client).toContain("type=\"range\"");
    expect(client).toContain("Calculator");
    // the per-record source + accuracy tier
    expect(client).toContain("Data source & accuracy");
    expect(client).toContain("CATALOG_TIER_LABELS");
    expect(client).toContain("CATALOG_SOURCE_GROUPS");
    // the authored recipe transparency (pack dishes)
    expect(client).toContain("The recipe behind the values");
    // the tools bridges + the licensing/methodology links —
    // FOODS-UNIFY-INPLACE-ADD (2026-12-11): the two tool actions now ADD
    // IN PLACE through the SAME panel every food surface uses; the
    // diary/meal-planner bridges live INSIDE the panel (its success
    // state's review destinations + the anonymous ask's preserved
    // ?add= hop), so the detail surface pins the panel itself.
    expect(client).toContain("data-credits");
    expect(client).toContain("methodology");
    expect(client).toContain("InPlaceAddPanel");
    expect(client).toContain('origin="detail"');
    expect(client).toContain("catalogDetailToAddRow(food)");
  });

  it("the JSON-LD contract on both pages", () => {
    for (const pagePath of [EN_PAGE, AR_PAGE]) {
      const src = read(pagePath);
      expect(src).toContain("Breadcrumb");
      expect(src).toContain("NutritionInformation");
      expect(src).toContain("fiberContent");
      expect(src).toContain("getReviewedWebPageSchema");
    }
    // inLanguage: the EN page declares "en", the AR mirror "ar" (the
    // inLanguage law, 2026-12-08)
    expect(read(EN_PAGE)).toContain('inLanguage: "en"');
    expect(read(AR_PAGE)).toContain('inLanguage: "ar"');
  });

  it("the catalog tab links its rows to the detail pages (discovery law)", () => {
    const explorer = read("src/components/foods/CatalogExplorer.tsx");
    // CATALOG-PAGINATION rewrite (2026-12-10): the row link is
    // `${base}/catalog/<id>` — base carries /foods or /ar/foods (the
    // FOODS-LIBRARY-VISIBILITY fix for the old double-path 404). The
    // discovery LAW is unchanged: every row opens its detail page.
    expect(explorer).toContain("${base}/catalog/${encodeURIComponent(row.catalogId)}");
    // the Arabic name rides the row (the bilingual-names law)
    expect(explorer).toContain("row.aliases");
    // fiber surfaces in the expanded row
    expect(explorer).toContain("row.fiber");
  });
});
