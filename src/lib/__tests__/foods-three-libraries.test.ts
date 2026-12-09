/**
 * foods-three-libraries.test.ts — the FOODS-LIBRARY-VISIBILITY canary
 * (2026-12-10, owner order «إظهار المكتبات الثلاث بوضوح داخل صفحة مكتبة
 * الأطعمة»): the Food Library page carries THREE libraries, each visible,
 * reachable, and searchable on its own —
 *
 *   1. the curated library      (FOODS_COUNT = 8,162)
 *   2. the Egyptian/Arab pack   (EGYPT_ARAB_PACK_COUNT = 303 — the CC0
 *      platform-authored `eg:` family, source=curated_egypt-arab-foods)
 *   3. the open catalog          (CATALOG_TOTAL_ROWS = 148,042)
 *
 * THE LAWS PINNED:
 *   A. THE URL LAW — ?tab= parses/serializes the three values; the Egypt
 *      tab is a first-class URL state, not a filter inside the catalog.
 *   B. THE CONSTANTS LAW — the Egypt/Arab pack's count, source group, and
 *      12 measured categories (live-verified 2026-12-10: one read of all
 *      303 rows; the counts sum to the pack exactly).
 *   C. THE TAB-BAR LAW — FoodsExplorer renders the three tabs (crawlable
 *      hrefs + the variant explorer) and CatalogExplorer carries the
 *      egypt variant with the pack's own category list.
 *   D. THE DOCS LAW — data-credits carries «300 more»/«و300 صنفًا غيرها»
 *      (koshari + molokhia + feteer + 300 = the honest 303) and NEVER
 *      the stale 232-era «229».
 *   E. THE LIBRARY SEARCH LAW — filterFoods (the curated tab's search)
 *      rides the shared normalized law: «ملوخيه»/«الملوخيه» reach the
 *      stored «ملوخية», word order is free, and Latin behavior is
 *      unchanged — zero rows added or renamed, matching only.
 */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import {
  EGYPT_ARAB_CATEGORIES,
  EGYPT_ARAB_LIBRARY,
  EGYPT_ARAB_PACK_COUNT,
  FOODS_COUNT,
  CATALOG_TOTAL_ROWS,
} from "../foods-shared";
import { filterFoods } from "../foods";
import { buildFoodsHref, parseFoodsQuery, EMPTY_FOODS_QUERY, type FoodsQuery } from "../../components/foods/url";
import { DATA_CREDITS_SECTIONS } from "../data-credits-content";

const src = (p: string) =>
  readFileSync(resolve(process.cwd(), p), "utf8");

// ─── A. THE URL LAW ───────────────────────────────────────────────────────

describe("A. ?tab= — the three-library URL state", () => {
  it("parses library (default) / egypt / catalog; unknown values fall back honestly", () => {
    expect(parseFoodsQuery({ tab: "catalog" }).tab).toBe("catalog");
    expect(parseFoodsQuery({ tab: "egypt" }).tab).toBe("egypt");
    expect(parseFoodsQuery({}).tab).toBe("library");
    expect(parseFoodsQuery({ tab: "junk" }).tab).toBe("library");
  });

  it("serializes tab=egypt and tab=catalog; library stays implicit", () => {
    const q = { ...EMPTY_FOODS_QUERY, q: "كشري" };
    expect(buildFoodsHref("/foods", q, { tab: "egypt" })).toBe(
      "/foods?q=%D9%83%D8%B4%D8%B1%D9%8A&tab=egypt",
    );
    expect(buildFoodsHref("/foods", q, { tab: "catalog" })).toBe(
      "/foods?q=%D9%83%D8%B4%D8%B1%D9%8A&tab=catalog",
    );
    expect(buildFoodsHref("/foods", q, { tab: "library" })).toBe(
      "/foods?q=%D9%83%D8%B4%D8%B1%D9%8A",
    );
  });

  it("the shared ?q= rides every tab switch (one search box, three libraries)", () => {
    const q: FoodsQuery = { ...EMPTY_FOODS_QUERY, q: "كشري", tab: "library" };
    const href = buildFoodsHref("/ar/foods", q, { tab: "egypt", page: 1 });
    expect(href).toContain("q=");
    expect(href).toContain("tab=egypt");
  });
});

// ─── B. THE CONSTANTS LAW ─────────────────────────────────────────────────

describe("B. the Egypt/Arab library constants — the measured face", () => {
  it("the pack count and source group (the dedicated tab's read path)", () => {
    expect(EGYPT_ARAB_PACK_COUNT).toBe(303);
    expect(EGYPT_ARAB_LIBRARY.id).toBe("egypt-arab");
    expect(EGYPT_ARAB_LIBRARY.values).toEqual(["curated_egypt-arab-foods"]);
    expect(EGYPT_ARAB_LIBRARY.count).toBe(EGYPT_ARAB_PACK_COUNT);
    expect(EGYPT_ARAB_LIBRARY.ar.length).toBeGreaterThan(0);
    expect(EGYPT_ARAB_LIBRARY.en.length).toBeGreaterThan(0);
  });

  it("the 12 measured categories — bilingual, bounded, summing to the pack exactly", () => {
    expect(EGYPT_ARAB_CATEGORIES).toHaveLength(12);
    const sum = EGYPT_ARAB_CATEGORIES.reduce((acc, c) => acc + c.count, 0);
    expect(sum).toBe(EGYPT_ARAB_PACK_COUNT);
    const values = EGYPT_ARAB_CATEGORIES.map((c) => c.value);
    expect(new Set(values).size).toBe(12); // unique taxonomy values
    for (const c of EGYPT_ARAB_CATEGORIES) {
      expect(c.ar.length).toBeGreaterThan(0);
      expect(c.en.length).toBeGreaterThan(0);
      expect(c.count).toBeGreaterThan(0);
    }
    // The regional values the live DB actually carries (2026-12-10).
    expect(values).toContain("Egyptian Dishes");
    expect(values).toContain("Arab Dishes");
    expect(values).toContain("Egyptian Sweets");
  });

  it("the three counts are the honest distinct layers (never one mixed total)", () => {
    expect(FOODS_COUNT).toBe(8_162);
    expect(CATALOG_TOTAL_ROWS).toBe(148_042);
    // The Egypt/Arab family is a SUBSET of the catalog, not additive to it.
    expect(EGYPT_ARAB_PACK_COUNT).toBeLessThan(CATALOG_TOTAL_ROWS);
    expect(EGYPT_ARAB_PACK_COUNT).toBeLessThan(FOODS_COUNT);
  });
});

// ─── C. THE TAB-BAR LAW (the rendered surfaces) ───────────────────────────

describe("C. FoodsExplorer + CatalogExplorer — the three-library surfaces", () => {
  it("FoodsExplorer renders the three tabs + the egypt variant explorer", () => {
    const explorer = src("src/components/foods/FoodsExplorer.tsx");
    // Three crawlable tab hrefs.
    expect(explorer).toContain('tab: "library"');
    expect(explorer).toContain('tab: "egypt"');
    expect(explorer).toContain('tab: "catalog"');
    // The dedicated egypt tab renders the variant explorer (own search).
    expect(explorer).toContain('variant="egypt"');
    // The three-library header line names all three.
    expect(explorer).toContain("ثلاث مكتبات");
    expect(explorer).toContain("Three libraries");
    // Every count derives from the shared constants (single source).
    expect(explorer).toContain("EGYPT_ARAB_PACK_COUNT");
  });

  it("CatalogExplorer carries the egypt variant + the pack's own category list", () => {
    const catalog = src("src/components/foods/CatalogExplorer.tsx");
    expect(catalog).toContain('variant?: "catalog" | "egypt"');
    expect(catalog).toContain('variant = "catalog"');
    expect(catalog).toContain("EGYPT_ARAB_CATEGORIES");
    expect(catalog).toContain("EGYPT_ARAB_LIBRARY.id");
  });

  it("the browse read path resolves the egypt-arab group (the API's source param)", () => {
    // browseFoodCatalog resolves the group from foods-shared — pinned in
    // catalog-arabic-search.test.ts (the Arabic half); here we pin the
    // route-side param name the explorer sends.
    const catalog = src("src/components/foods/CatalogExplorer.tsx");
    expect(catalog).toContain('params.set("source", sourceGroup)');
  });
});

// ─── D. THE DOCS LAW (data-credits' honest numbers) ──────────────────────

describe("D. data-credits — the corrected pack numbers", () => {
  const egyptSection = DATA_CREDITS_SECTIONS.find((s) => s.id === "egypt-pack");
  const allText =
    (egyptSection?.paragraphsEn.join(" ") ?? "") +
    " " +
    (egyptSection?.paragraphsAr.join(" ") ?? "");

  it("koshari + molokhia + feteer + 300 more = the honest 303 (both languages)", () => {
    expect(allText).toContain("and 300 more");
    expect(allText).toContain("و300 صنفًا غيرها");
  });

  it("the stale 232-era «229» is gone", () => {
    expect(allText).not.toContain("229");
  });

  it("the section still states the full pack count and its two batches", () => {
    expect(allText).toContain("303");
    expect(allText).toContain("two batches");
    expect(allText).toContain("على دفعتين");
  });
});

// ─── E. THE LIBRARY SEARCH LAW (the curated tab's Arabic search) ──────────

describe("E. filterFoods — the normalized Arabic matching on the curated tab", () => {
  it("«ملوخيه» (heh) and «الملوخيه» (article + heh) reach the stored «ملوخية»", () => {
    const exact = filterFoods({ category: "all", tags: [], search: "ملوخية" });
    expect(exact.length).toBeGreaterThan(0);
    for (const q of ["ملوخيه", "الملوخيه", "الملوخية", "مَلوخية"]) {
      const hits = filterFoods({ category: "all", tags: [], search: q });
      expect(
        hits.length,
        `query «${q}» should match the ملوخية rows`,
      ).toBe(exact.length);
    }
  });

  it("word order is free and every token must appear (the token law)", () => {
    const one = filterFoods({ category: "all", tags: [], search: "صدور دجاج" });
    const two = filterFoods({ category: "all", tags: [], search: "دجاج صدور" });
    expect(one.length).toBeGreaterThan(0);
    expect(two.length).toBe(one.length);
    // A token that appears in NO name matches nothing (never everything).
    const none = filterFoods({ category: "all", tags: [], search: "كشري" });
    expect(none.length).toBe(0); // the library carries no koshari row
  });

  it("Latin queries keep working (lowercase substring, unchanged semantics)", () => {
    const hits = filterFoods({ category: "all", tags: [], search: "chicken breast" });
    expect(hits.length).toBeGreaterThan(0);
    expect(hits.some((f) => f.slug === "chicken-breast")).toBe(true);
  });

  it("punctuation-only queries never match everything", () => {
    const hits = filterFoods({ category: "all", tags: [], search: "؟؟؟" });
    expect(hits.length).toBe(0);
  });
});
