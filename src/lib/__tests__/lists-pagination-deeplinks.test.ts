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
// TOOL-SERVING-TRUTH (2026-12-10 corrective review of 7eb265b4): the
// real functions behind the honest-serving law — the canary proves the
// BEHAVIOR (documented → used; absent → absent, never a 100) instead of
// pinning the retired fabricated expression.
import { documentedServingGrams, servingGramsFor } from "../nutrition-totals";
import { mapCatalogRow } from "../food-catalog-search";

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

// ─── D. THE DEEPLINK LAW → THE IN-PLACE-ADD LAW ──────────────────────────
//
// FOODS-IN-PLACE-ADD (2026-12-10, owner order «إصلاح تجربة إضافة الأطعمة»
// items 3+4): the LIBRARY ROWS' two tool actions now ADD IN PLACE — no
// navigation, no drawer — so the member adds several items without
// leaving the library, then reviews via the clear post-add destinations.
// The ?add= deep links remain on the DETAIL PAGES and as the anonymous
// diary ask's login hop (the item still survives login).

describe("D. the action buttons add IN PLACE (the library stays open)", () => {
  const catalog = src("src/components/foods/CatalogExplorer.tsx");
  const detail = src("src/components/foods/CatalogFoodDetailClient.tsx");
  const curated = src("src/app/(en)/foods/[slug]/FoodDetailClient.tsx");
  const diary = src("src/components/views/DiaryView.tsx");
  const planner = src("src/app/(en)/meal-planner/page.tsx");
  const panel = src("src/components/foods/InPlaceAddPanel.tsx");
  const leaf = src("src/lib/foods-inplace-add.ts");
  const bar = src("src/components/foods/SessionBasketBar.tsx");
  const header = src("src/components/SiteHeader.tsx");

  it("the rows: NO navigation — the tool buttons open the INLINE panel (the retired row deep links are gone)", () => {
    // the row surface: zero /diary?add= and zero planner ?add= hrefs —
    // the press opens InPlaceAddPanel under the row instead.
    expect(catalog).not.toContain("/diary?add=catalog:");
    expect(catalog).toContain('import { InPlaceAddPanel }');
    expect(catalog).toContain('<InPlaceAddPanel');
    expect(catalog).toContain('mode: "diary"');
    expect(catalog).toContain('mode: "meal"');
  });

  it("the details law (owner item 1): INLINE expansion, several rows may stay open — never a drawer", () => {
    // the accordion one-at-a-time state is gone (a Set holds the open
    // rows), the button is a toggle in place, and no Dialog/Drawer is
    // involved in the rows' details.
    expect(catalog).toContain("useState<Set<string>>(new Set())");
    expect(catalog).toContain("toggleExpanded");
    expect(catalog).not.toContain("setExpanded(isOpen ? null : key)");
    expect(catalog).not.toContain("Dialog");
  });

  it("the diary panel writes through the diary's OWN path — addLog(buildLogInsert(...)), dynamic-imported on press", () => {
    expect(panel).toContain('await import("@/lib/data/food-logs")');
    expect(panel).toContain("buildLogInsert(");
    expect(panel).toContain("addLog(");
    // the row's identity + frozen snapshot fields ride the insert —
    // FOODS-UNIFY-INPLACE-ADD (2026-12-11): the unified row carries the
    // source/id pair (diary provenance law: "local" rows freeze as
    // "library" — 0135 CHECK + pick()'s own mapping) and freezes fiber,
    // sugar (the curated core documents it) and micros.
    expect(panel).toContain('source_id: row.sourceId ?? null');
    // RESOURCES-UNIFY-INPLACE-USE (2026-12-11): the passthrough law —
    // "local" rows freeze as "library"; every other source value
    // ("catalog", "recipe" [0147]) freezes under its own name.
    expect(panel).toContain('source: row.source === "local" ? "library" : row.source');
    expect(panel).toContain("micros: row.micros");
    expect(panel).toContain("fiber: row.fiber");
    expect(panel).toContain("sugar: row.sugar");
  });

  it("TOOL-SERVING-TRUTH holds in the panel: the documented serving prefills, absence asks (never a 100)", () => {
    expect(panel).toContain("documentedServingGrams");
    expect(panel).toContain('docGrams !== null ? String(docGrams) : ""');
    expect(panel).toContain("المصدر لا يوثّق حصة — أدخل الكمية بالجرام");
  });

  it("the meal panel appends to the planner's OWN draft (the same MealItem shape, first meal)", () => {
    expect(leaf).toContain('"mhe:meal-planner-draft"');
    expect(leaf).toContain("addToMealPlannerDraft");
    expect(panel).toContain("addToMealPlannerDraft(");
    expect(leaf).toContain("sourceId?: string | null");
    // the meal write's source follows the planner's own shape from the
    // unified row ("local" | "catalog") — never hardcoded per surface.
    expect(panel).toContain("source: row.source,");
    expect(leaf).toContain("per100g: { calories: number; protein: number; carbs: number; fat: number }");
  });

  it("after a confirmed add: BOTH review destinations (the owner's item 4)", () => {
    // the panel's success state offers the diary AND the meal builder…
    expect(panel).toContain('href={diaryHref}');
    expect(panel).toContain('const diaryHref = "/diary"');
    expect(panel).toContain('href={plannerBase}');
    expect(panel).toContain("راجع يوميتك");
    expect(panel).toContain("راجع الوجبة وجهّزها");
    // …and the session basket bar carries the live counts + both links.
    expect(bar).toContain("SessionBasketBar");
    expect(bar).toContain('href="/diary"');
    expect(bar).toContain('href={plannerBase}');
    expect(bar).toContain("getBasket()");
    expect(bar).toContain("BASKET_EVENT");
    expect(catalog).toContain("<SessionBasketBar lang={lang} />");
  });

  it("confirmed adds only — the basket records AFTER the write (no phantom, no loss)", () => {
    expect(leaf).toContain("export function recordBasketAdd");
    // the panel records only after addLog/addToMealPlannerDraft succeed:
    expect(panel).toContain('recordBasketAdd({ kind: "diary"');
    expect(panel).toContain('recordBasketAdd({ kind: "meal"');
  });

  it("MOBILE-VIEWPORT-OVERFLOW: the header's closed drawer is CONTAINED (the mobile distortion root fix)", () => {
    // the always-mounted drawer's off-canvas translate must stay inside
    // its fixed container — the translated panel may never leak document
    // overflow (the measured 703px-on-390px layout-viewport expansion).
    expect(header).toContain("fixed inset-0 z-50 overflow-hidden");
  });

  it("MOBILE-VIEWPORT-OVERFLOW: the diary's two non-wrapping rows now WRAP (the measured +313px/+15px expanders)", () => {
    const diary = src("src/components/views/DiaryView.tsx");
    // (1) the quick-actions row — five buttons ≈654px side by side was the
    // PRIMARY expander (sw 703 on a 390px phone);
    // (2) the date-nav row — the native date input + three buttons ≈405px.
    // Both must keep flex-wrap for the life of the component.
    expect(diary).toContain('className="flex flex-wrap gap-2"');
    expect(diary).toContain('className="flex flex-wrap items-center gap-2"');
    expect(diary).not.toContain('className="flex gap-2"');
  });

  it("the anonymous diary ask keeps the preserved deep link (the item survives the login hop)", () => {
    expect(panel).toContain("/auth?next=");
    expect(panel).toContain("/diary?add=catalog:");
  });

  it("the detail pages now ADD IN PLACE too — the SAME panel, the retired visible deep links are gone (the unify law)", () => {
    // FOODS-UNIFY-INPLACE-ADD (2026-12-11, owner order «نفّذ مراجعة
    // تصحيحية لتجربة إضافة الأطعمة» items 1+2): the previous fix left
    // BOTH detail families on the ?add= deep links (they navigated away
    // — one add per visit). Both surfaces now mount the ONE panel with
    // origin="detail" and map their row through the ONE shared module;
    // the ?add= hop survives only as the anonymous diary ask inside the
    // panel (its own pin below) + the legacy-URL consumers (their own
    // pins below).
    expect(detail).toContain("InPlaceAddPanel");
    expect(detail).toContain('origin="detail"');
    expect(detail).toContain("catalogDetailToAddRow(food)");
    expect(detail).not.toContain("/diary?add=catalog:");
    expect(detail).not.toContain("meal-planner?add=catalog:");
    expect(curated).toContain("InPlaceAddPanel");
    expect(curated).toContain('origin="detail"');
    expect(curated).toContain("curatedFoodToAddRow(food, lang)");
    expect(curated).not.toContain("?add=library:");
    expect(curated).not.toContain("/diary?add=library:");
  });

  it("the ORIGINAL curated library tab now carries the SAME in-place actions (the core gap this fix closed)", () => {
    // the curated tab (the /foods default tab — the library that had NO
    // buttons at all) delegates its grid to the CuratedFoodsGrid island:
    // the same two buttons, the same panel, the same basket bar.
    const explorer = src("src/components/foods/FoodsExplorer.tsx");
    const grid = src("src/components/foods/CuratedFoodsGrid.tsx");
    const shared = src("src/lib/foods-add-shared.ts");
    expect(explorer).toContain("<CuratedFoodsGrid foods={visibleFoods}");
    expect(grid).toContain('"سجّله في يوميتك"');
    expect(grid).toContain('"ابنِ وجبة"');
    expect(grid).toContain("<InPlaceAddPanel");
    expect(grid).toContain("curatedFoodToAddRow(food, lang)");
    expect(grid).toContain("<SessionBasketBar lang={lang} />");
    // the card's detail-page link stays crawlable (the SEO law):
    expect(grid).toContain("href={`${base}/${food.slug}`}");
    // the ONE mapping module: the curated rows keep the API pick()
    // contract (name localized, the documented serving as the portion
    // option, fiber + sugar from the data, diary source "library").
    expect(shared).toContain('source: "local"');
    expect(shared).toContain('id: "portion"');
    expect(shared).toContain('unit: lang === "ar" ? "حصة" : "portion"');
    expect(shared).toContain("sugar: food.per100g.sugar");
    expect(shared).toContain("fiber: food.per100g.fiber");
  });

  it("the diary still opens its compose form prefilled from the same API read (the deep-link consumer)", () => {
    expect(diary).toContain('sp.get("add")');
    expect(diary).toContain("/api/catalog-foods?id=${encodeURIComponent(ref)}");
    expect(diary).toContain("&lang=${isAr ? \"ar\" : \"en\"}");
    expect(diary).toContain("setAddOpen(true)");
  });

  it("the planner still ADDS the deep-linked item to the first meal (not a generic page)", () => {
    expect(planner).toContain('sp.get("add")');
    expect(planner).toContain("addItemToMeal(meal.id");
  });

  it("TOOL-SERVING-TRUTH: the planner's add uses the documented serving ONLY — the retired `? row.defaultGrams : 100` fabrication is GONE", () => {
    // THE REMOVED DEFECT (the independent review's exact finding): the
    // deep-link add used to convert a missing serving weight into a
    // default 100 and present it as the item's grams. It must never
    // come back — in EITHER path.
    expect(planner).not.toContain("? row.defaultGrams : 100");
    expect(planner).not.toContain("row.defaultGrams ?? 100");
    expect(diary).not.toContain("r.defaultGrams ?? 100");
    expect(panel).not.toContain("row.defaultGrams ?? 100");
    // the shared documented-serving law drives the add instead…
    expect(planner).toContain("documentedServingGrams");
    expect(diary).toContain("documentedServingGrams(r)");
    // …and an undocumented row ASKS for the quantity (0-grams item in
    // the planner, EMPTY amount in the diary's compose form):
    expect(planner).toContain("grams: doc ?? 0");
    expect(diary).toContain('grams: doc !== null ? String(doc) : ""');
  });

  it("TOOL-SERVING-TRUTH: a FAILED deep-link fetch is SHOWN in both tools — never a silent nothing", () => {
    // the planner's add handler:
    expect(planner).toContain("تعذّر جلب الصنف المحدد");
    expect(planner).toContain("Couldn't load the selected food");
    // the diary's add handler:
    expect(diary).toContain("تعذّر جلب الصنف المحدد");
    expect(diary).toContain("Couldn't load the selected food");
  });

  it("TOOL-SERVING-TRUTH: the row's ID reaches the tools (sourceId in the planner item, frozen source id in the diary)", () => {
    expect(planner).toContain("sourceId: row.catalogId ?? row.slug ?? null");
    expect(planner).toContain("sourceId: r.catalogId ?? r.slug ?? null");
    expect(diary).toContain("setComposeSourceId(r.catalogId ?? r.slug ?? null)");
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
    // FOODS-UNIFY-INPLACE-ADD: the grid moved to the CuratedFoodsGrid
    // island (the server still owns the data — FoodsExplorer passes the
    // page slice only); the card law moved with it unchanged.
    const foods = src("src/components/foods/CuratedFoodsGrid.tsx");
    expect(foods).toContain('dir={dirOf(primaryName)}');
    expect(foods).toContain('dir={dirOf(secondaryName)}');
    expect(foods).toContain("food.defaultServingAr");
    expect(foods).toContain("food.defaultServingEn");
    expect(foods).toContain("${food.defaultGrams}g");
  });

  it("the exercises grid: both names, each with its own dir", () => {
    // RESOURCES-UNIFY-INPLACE-USE (2026-12-11): the card markup moved into
    // the ExerciseCard client island (the add buttons' law) — the
    // bilingual-names law itself is unchanged, pinned at its new home.
    const ex = src("src/components/exercises/ExerciseCard.tsx");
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

// ─── F. THE TOOL-SERVING-TRUTH LAW ────────────────────────────────────────
//
// The 2026-12-10 corrective review of commit 7eb265b4 (the independent
// finding: `row.defaultGrams && row.defaultGrams > 0 ? row.defaultGrams
// : 100` in the meal planner) ordered: a missing serving weight must
// NEVER become a default weight presented as documented. These are the
// BEHAVIOR tests of the shared law — real function calls, real DB-row
// fixtures, no source-string trust.

describe("F. TOOL-SERVING-TRUTH — documented → used · absent → absent (never a 100)", () => {
  it("documentedServingGrams: the row's OWN serving weight wins (the documented truth)", () => {
    expect(documentedServingGrams({ defaultGrams: 150 })).toBe(150);
    expect(
      documentedServingGrams({
        defaultGrams: 150,
        servingOptions: [{ id: "tbsp", grams: 14, defaultAmount: 1 }],
      }),
    ).toBe(150);
  });

  it("documentedServingGrams: no serving weight, a documented household serving → its weight (the card's «حصة موثقة»)", () => {
    // the canola-oil shape: per-100g row, no serving_weight_grams, a
    // documented 1 tbsp = 14g — the card displays «حصة موثقة: 1 tbsp =
    // 14 جم» and the tools must use EXACTLY that (not a 100).
    expect(
      documentedServingGrams({
        servingOptions: [
          { id: "tbsp", grams: 14, defaultAmount: 1 },
          { id: "g", grams: 1, defaultAmount: 100 },
        ],
      }),
    ).toBe(14);
    // the option's own defaultAmount composes (the ServingOptionsPicker
    // resolver law):
    expect(
      documentedServingGrams({
        servingOptions: [{ id: "tbsp", grams: 14, defaultAmount: 2 }],
      }),
    ).toBe(28);
  });

  it("documentedServingGrams: NO documented serving → null — the absence is proven, never converted to a default", () => {
    expect(documentedServingGrams({})).toBeNull();
    expect(documentedServingGrams({ defaultGrams: undefined })).toBeNull();
    expect(documentedServingGrams({ defaultGrams: 0 })).toBeNull();
    expect(documentedServingGrams({ defaultGrams: -5 })).toBeNull();
    expect(documentedServingGrams({ defaultGrams: null })).toBeNull();
    // a bare-weight option is the per-100g BASIS, not a serving:
    expect(
      documentedServingGrams({
        servingOptions: [{ id: "g", grams: 1, defaultAmount: 100 }],
      }),
    ).toBeNull();
    expect(
      documentedServingGrams({
        servingOptions: [{ id: "oz", grams: 28.35, defaultAmount: 1 }],
      }),
    ).toBeNull();
    // a broken option documents nothing:
    expect(
      documentedServingGrams({
        servingOptions: [{ id: "cup", grams: 0, defaultAmount: 1 }],
      }),
    ).toBeNull();
  });

  it("documentedServingGrams: null NEVER equals the retired fallback — the tools ASK instead", () => {
    const doc = documentedServingGrams({});
    // the exact inversion of the removed defect: absence stays absence —
    // the planner adds at 0 grams (the visible ask) and the diary leaves
    // the amount EMPTY; neither may turn null into 100.
    expect(doc).not.toBe(100);
    expect(doc).toBeNull();
  });

  it("mapCatalogRow: a per-100g DB row WITH a serving weight carries its DOCUMENTED defaultGrams", () => {
    const row = mapCatalogRow({
      id: "usda:12345",
      barcode: null,
      source: "usda_sr_legacy",
      accuracy_tier: 3,
      name: "Test food with serving",
      brand: null,
      basis: "per100g",
      serving_size: 30,
      serving_unit: "g",
      serving_weight_grams: 30,
      calories: 120,
      protein: 5,
      carbs: 10,
      fat: 3,
      fiber: 2,
      micronutrients_json: "",
      serving_options_json: "",
      search_rank: 0,
    });
    expect(row).not.toBeNull();
    expect(row!.defaultGrams).toBe(30);
  });

  it("mapCatalogRow: a per-100g DB row WITHOUT a serving weight carries NO defaultGrams — the fabrication is gone", () => {
    // THE removed server-side defect: this row used to get
    // defaultGrams = 100 (the «library fallback law») — presented
    // downstream as if it were a documented serving. It must now carry
    // NOTHING (absent means absent; the tools ask for the quantity).
    const row = mapCatalogRow({
      id: "usda:67890",
      barcode: null,
      source: "usda_sr_legacy",
      accuracy_tier: 3,
      name: "Test food without serving",
      brand: null,
      basis: "per100g",
      serving_size: 0,
      serving_unit: "",
      serving_weight_grams: null,
      calories: 40,
      protein: 1,
      carbs: 9,
      fat: 0.2,
      fiber: null,
      micronutrients_json: "",
      serving_options_json: "",
      search_rank: 0,
    });
    expect(row).not.toBeNull();
    expect(row!.defaultGrams).toBeUndefined();
    // and its household serving option (when documented) still rides:
    const withOption = mapCatalogRow({
      id: "eg:probe",
      barcode: null,
      source: "curated_egypt-arab-foods",
      accuracy_tier: 1,
      name: "Probe oil",
      brand: null,
      basis: "per100g",
      serving_size: 0,
      serving_unit: "",
      serving_weight_grams: null,
      calories: 884,
      protein: 0,
      carbs: 0,
      fat: 100,
      fiber: null,
      micronutrients_json: "",
      serving_options_json:
        '[{"id":"g","label":"g","unit":"g","grams":1,"defaultAmount":100},{"id":"tbsp","label":"1 tbsp","unit":"حصة","grams":14,"defaultAmount":1}]',
      search_rank: 0,
    });
    expect(withOption).not.toBeNull();
    expect(withOption!.defaultGrams).toBeUndefined();
    expect(withOption!.servingOptions?.find((o) => o.id === "tbsp")?.grams).toBe(14);
    // the resolver reads that documented household serving (the card's
    // display and the tools' prefill agree — 14, never 100):
    expect(documentedServingGrams(withOption!)).toBe(14);
  });

  it("the shared source no longer fabricates — the retired expressions are absent from the whole frame", () => {
    expect(src("src/lib/food-catalog-search.ts")).not.toContain("out.defaultGrams = 100");
    expect(src("src/lib/catalog-food-detail.ts")).not.toContain("defaultGrams ?? 100");
    expect(src("src/lib/catalog-food-detail.ts")).not.toContain("household.grams : 100");
    // the pure resolver is the single shared law both tools call:
    expect(src("src/app/(en)/meal-planner/page.tsx")).toContain("documentedServingGrams");
    expect(src("src/components/views/DiaryView.tsx")).toContain("documentedServingGrams");
    // the resolver's own math is the picker's resolver (one law):
    expect(servingGramsFor({ grams: 14, defaultAmount: 1 }, 1)).toBe(14);
  });
});
