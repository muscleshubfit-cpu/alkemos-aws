/**
 * lists-pagination-deeplinks.test.ts — the CATALOG-PAGINATION +
 * TOOL-DEEPLINKS + CARD-BILINGUAL canary (2026-12-10, owner order
 * «نفّذ مراجعة شاملة وإصلاحًا لتجربة عرض القوائم والبطاقات في مشروع
 * Alkemos»).
 *
 * THE LAWS PINNED:
 *   A. THE URL LAW — the catalog/egypt tabs' filters (csrc/ctier/ccat)
 *      parse + serialize beside ?page= : every list page is a shareable,
 *      returnable URL; unknown values fall back honestly to "all";
 *      defaults NEVER leak into an href (the three-libraries A-law
 *      keeps its exact strings).
 *   B. THE PAGER LAW — CatalogExplorer renders the numbered
 *      ServerPagination (20 rows per page) and the infinite scroll is
 *      GONE (no IntersectionObserver, no load-more append path); the
 *      source param name the explorer sends stays pinned (the browse
 *      read path's contract).
 *   C. THE CARD LAW — the row's names come FIRST (the UI language
 *      primary + the other language secondary, EACH with its own dir),
 *      the badges ride their OWN row below (the mobile squeeze
 *      measured in the owner's screenshots is structural), and the
 *      documented serving is visible WITHOUT expanding.
 *   D. THE DEEPLINK LAW — the row buttons + the detail pages carry the
 *      ROW ITSELF: ?add=catalog:<id> / ?add=library:<slug>; the diary
 *      prefills its compose form from the same API read; the planner
 *      ADDS the item; the auth bounce preserves the full ?add= URL.
 *   E. THE BILINGUAL CARD LAW — the foods grid, the exercises grid, and
 *      the recipe cards all show the second language's name under the
 *      first, each with its own dir.
 */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import {
  buildFoodsHref,
  parseFoodsQuery,
  EMPTY_FOODS_QUERY,
  type FoodsQuery,
} from "../../components/foods/url";

const src = (p: string) =>
  readFileSync(resolve(process.cwd(), p), "utf8");

// ─── A. THE URL LAW ───────────────────────────────────────────────────────

describe("A. csrc/ctier/ccat + page — the catalog tabs' URL state", () => {
  it("parses the three filters + the page (a shared list link reproduces exactly)", () => {
    const q = parseFoodsQuery({
      tab: "catalog",
      page: "3",
      csrc: "curated",
      ctier: "1",
      ccat: "Cheese",
    });
    expect(q.tab).toBe("catalog");
    expect(q.page).toBe(3);
    expect(q.csrc).toBe("curated");
    expect(q.ctier).toBe("1");
    expect(q.ccat).toBe("Cheese");
  });

  it("serializes the filters beside page= so the link round-trips", () => {
    const q: FoodsQuery = {
      ...EMPTY_FOODS_QUERY,
      tab: "catalog",
      page: 2,
      csrc: "curated",
      ctier: "1",
      ccat: "Cheese",
    };
    const href = buildFoodsHref("/foods", q);
    expect(href).toContain("tab=catalog");
    expect(href).toContain("page=2");
    expect(href).toContain("csrc=curated");
    expect(href).toContain("ctier=1");
    expect(href).toContain("ccat=Cheese");
    // the round-trip is lossless (spaces decoded back)
    expect(parseFoodsQuery(Object.fromEntries(new URLSearchParams(href.split("?")[1])))).toEqual(q);
  });

  it("unknown values fall back honestly — never a dead-end filter", () => {
    const q = parseFoodsQuery({ tab: "catalog", csrc: "junk", ctier: "9", ccat: "" });
    expect(q.csrc).toBe("all");
    expect(q.ctier).toBe("all");
    expect(q.ccat).toBe("all");
  });

  it("defaults NEVER leak into an href (the A-law exact strings stay)", () => {
    expect(buildFoodsHref("/foods", { ...EMPTY_FOODS_QUERY, q: "كشري" })).toBe(
      "/foods?q=%D9%83%D8%B4%D8%B1%D9%8A",
    );
    expect(buildFoodsHref("/foods", EMPTY_FOODS_QUERY)).toBe("/foods");
  });

  it("changing a filter resets to page 1 (a new filter is a new list)", () => {
    const catalog = src("src/components/foods/CatalogExplorer.tsx");
    expect(catalog).toContain("{ ...over, page: 1 }");
  });
});

// ─── B. THE PAGER LAW ─────────────────────────────────────────────────────

describe("B. the numbered pager — 20 rows, shareable pages, zero infinite scroll", () => {
  const catalog = src("src/components/foods/CatalogExplorer.tsx");

  it("renders the shared ServerPagination with the URL-preserving href builder", () => {
    expect(catalog).toContain('from "@/components/ServerPagination"');
    expect(catalog).toContain("ServerPagination");
    expect(catalog).toContain("buildHref={(n)");
    expect(catalog).toContain("#catalog-results-top");
  });

  it("20 rows per page — the same page size on both list surfaces", () => {
    expect(catalog).toContain("const PAGE_SIZE = 20;");
    expect(src("src/components/foods/FoodsExplorer.tsx")).toContain("const PAGE_SIZE = 20;");
    expect(src("src/components/exercises/ExercisesExplorer.tsx")).toContain("const PAGE_SIZE = 20;");
  });

  it("the infinite scroll is GONE — no observer, no append, no load-more", () => {
    expect(catalog).not.toContain("IntersectionObserver");
    expect(catalog).not.toContain("loadMore");
    expect(catalog).not.toContain("تحميل المزيد");
    // rows are REPLACED per page, never appended
    expect(catalog).not.toContain("[...prev,");
  });

  it("the browse read path's source param name stays pinned (the API contract)", () => {
    expect(catalog).toContain('params.set("source", sourceGroup)');
  });

  it("an out-of-range page folds back to the LAST honest page (never a fake empty)", () => {
    // the client-side clamp: page > maxPages → router.replace to maxPages
    expect(catalog).toContain("targetPage > maxPages");
    expect(catalog).toContain("buildFoodsHref(base, query, { page: maxPages })");
    // the server-side half: a PostgREST 416 (count=exact + an offset
    // beyond the result set) carries the exact total in content-range —
    // it is a POSITION answer, never a catalog failure
    const search = src("src/lib/food-catalog-search.ts");
    expect(search).toContain("res.status === 416");
    expect(search).toContain("failed: false");
  });

  it("the egypt variant + the pack's own category list stay (the three-library C-law)", () => {
    expect(catalog).toContain('variant?: "catalog" | "egypt"');
    expect(catalog).toContain('variant = "catalog"');
    expect(catalog).toContain("EGYPT_ARAB_CATEGORIES");
    expect(catalog).toContain("EGYPT_ARAB_LIBRARY.id");
  });
});

// ─── C. THE CARD LAW ──────────────────────────────────────────────────────

describe("C. the row card — names first, badges on their own row, serving visible", () => {
  const catalog = src("src/components/foods/CatalogExplorer.tsx");

  it("the UI language's name is the primary; the other language rides below, each with its own dir", () => {
    expect(catalog).toContain("const dirOf = (s: string)");
    expect(catalog).toContain("primaryName");
    expect(catalog).toContain("secondaryName");
    expect(catalog).toContain('dir={dirOf(primaryName)}');
    expect(catalog).toContain('dir={dirOf(secondaryName)}');
  });

  it("the badges ride their OWN wrapping row below the names — never beside them", () => {
    // the old layout: flex justify-between with the name squeezed beside
    // the badges (the measured mobile squeeze). The new one stacks.
    expect(catalog).not.toContain("flex flex-wrap items-start justify-between gap-2");
    expect(catalog).toContain('className="mt-2 flex flex-wrap items-center gap-1.5"');
  });

  it("the documented serving is visible WITHOUT expanding", () => {
    expect(catalog).toContain("documentedServing");
    expect(catalog).toContain("حصة موثقة:");
    expect(catalog).toContain("Documented serving:");
  });
});

// ─── D. THE DEEPLINK LAW ──────────────────────────────────────────────────

describe("D. the action buttons carry the row itself", () => {
  const catalog = src("src/components/foods/CatalogExplorer.tsx");
  const detail = src("src/components/foods/CatalogFoodDetailClient.tsx");
  const curated = src("src/app/(en)/foods/[slug]/FoodDetailClient.tsx");
  const diary = src("src/components/views/DiaryView.tsx");
  const planner = src("src/app/(en)/meal-planner/page.tsx");

  it("the rows: «سجّله في يوميتك» and «ابنِ وجبة» both carry ?add=catalog:<id>", () => {
    expect(catalog).toContain("/diary?add=catalog:");
    expect(catalog).toContain("?add=catalog:${encodeURIComponent(row.catalogId)}");
  });

  it("the catalog detail page's two actions carry the record's id", () => {
    expect(detail).toContain("/diary?add=catalog:${encodeURIComponent(food.id)}");
    expect(detail).toContain("?add=catalog:${encodeURIComponent(food.id)}");
  });

  it("the curated detail page carries the slug (?add=library:<slug>) on both actions", () => {
    expect(curated).toContain("?add=library:${encodeURIComponent(food.slug)}");
    expect(curated).toContain("/diary?add=library:");
  });

  it("the diary opens the compose form prefilled from the same API read", () => {
    expect(diary).toContain('sp.get("add")');
    expect(diary).toContain("/api/catalog-foods?id=${encodeURIComponent(ref)}");
    expect(diary).toContain("&lang=${isAr ? \"ar\" : \"en\"}");
    expect(diary).toContain("setAddOpen(true)");
  });

  it("the planner ADDS the item to the first meal (not a generic page)", () => {
    expect(planner).toContain('sp.get("add")');
    expect(planner).toContain("addItemToMeal(meal.id");
    expect(planner).toContain("row.defaultGrams && row.defaultGrams > 0 ? row.defaultGrams : 100");
  });

  it("the API serves the single-row reads behind both deep links", () => {
    const route = src("src/app/api/catalog-foods/route.ts");
    expect(route).toContain("getCatalogFoodById");
    expect(route).toContain("getFoodBySlug");
    const schemas = src("src/lib/validation/schemas.ts");
    expect(schemas).toContain("id: z");
    expect(schemas).toContain("slug: z");
  });

  it("the auth bounce preserves the full ?add= URL through the login hop", () => {
    const gate = src("src/app/(app)/auth-gate.tsx");
    expect(gate).toContain("authNextHref(window.location.pathname, window.location.search)");
  });
});

// ─── E. THE BILINGUAL CARD LAW ────────────────────────────────────────────

describe("E. the second language's name on every list card", () => {
  it("the curated foods grid: both names, each with its own dir + the documented serving", () => {
    const foods = src("src/components/foods/FoodsExplorer.tsx");
    expect(foods).toContain('dir={isAr ? "rtl" : "ltr"}');
    expect(foods).toContain('dir={isAr ? "ltr" : "rtl"}');
    expect(foods).toContain("food.defaultServingAr");
    expect(foods).toContain("food.defaultServingEn");
  });

  it("the exercises grid: both names, each with its own dir", () => {
    const ex = src("src/components/exercises/ExercisesExplorer.tsx");
    expect(ex).toContain('dir={isAr ? "rtl" : "ltr"}');
    expect(ex).toContain('dir={isAr ? "ltr" : "rtl"}');
    expect(ex).toContain("exercise.nameEn : exercise.nameAr");
  });

  it("the recipe cards: the pair's sibling title under the card's own", () => {
    const card = src("src/components/recipes/RecipeCard.tsx");
    expect(card).toContain("recipe.otherTitle");
    expect(card).toContain('dir={isAr ? "ltr" : "rtl"}');
    const shared = src("src/lib/recipes-shared.ts");
    expect(shared).toContain("otherTitle: string | null");
    const server = src("src/lib/recipes-server.ts");
    expect(server).toContain("recipe_versions(language, title)");
  });
});
