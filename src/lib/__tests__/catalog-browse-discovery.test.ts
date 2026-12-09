/**
 * catalog-browse-discovery.test.ts — FEATURE-DISCOVERY 2026-12-05 canary.
 *
 * The owner's order (independent review + implementation): the open
 * food catalog (148,042 records) becomes browsable/searchable from the
 * Food Library page itself, with honest numbers and pagination.
 *
 * THREE LAYERS, one file (the food-library-merge pattern):
 *
 *   A. THE MEASURED CONSTANTS (the pinned display face): the exact
 *      numbers measured live on 2026-12-05 against production PostgREST
 *      with STABLE pagination (order=id, 148 × 1,000 rows): 148,042
 *      records · 129,059 distinct names (case-insensitive) · 35,521
 *      categorized + 112,521 uncategorized = the total · the 4 source
 *      groups covering all 11 measured source codes · the 26 main
 *      categories (non-empty, bounded, positive counts). A future
 *      catalog refresh changes the DB — this canary makes the display
 *      constants change CONSCIOUSLY (the library-counts precedent).
 *
 *   B. THE BROWSE LAW (browseFoodCatalog, mocked PostgREST): the token
 *      law (ANDed ILIKEs, trigram gate), pagination math, the filter
 *      predicates (source group values resolved through the single
 *      source · tier · exact category), the count law (Prefer:count=
 *      exact only when wanted; the unfiltered first page skips it —
 *      the pinned constant covers it), and the honest FAILURE flag
 *      (env missing / non-2xx / network → failed:true, never a fake
 *      empty page).
 *
 *   C. THE ROUTE LAW (/api/catalog-foods): hostile params → 400; the
 *      happy browse returns the pinned constant as `total` on the
 *      unfiltered first page; a failed catalog read → 503 with
 *      catalog_unavailable (the F1-ج honest-failure law — never an
 *      empty 200 that reads as «no results»); withCount=0 flows
 *      through; the response carries catalogTotal/uniqueNames.
 */
import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { NextRequest } from "next/server";

import {
  CATALOG_TOTAL_ROWS,
  CATALOG_UNIQUE_NAMES,
  CATALOG_CATEGORIZED_ROWS,
  CATALOG_UNCATEGORIZED_ROWS,
  CATALOG_SOURCE_GROUPS,
  CATALOG_SOURCE_COUNTS,
  CATALOG_SOURCE_GROUP_TOTALS,
  CATALOG_MAIN_CATEGORIES,
  CATALOG_TIER_LABELS,
} from "@/lib/foods-shared";
import {
  NUTRITION_TOOLS,
  nutritionToolHref,
  nutritionToolBadge,
  NUTRITION_SECTION_TITLE_AR,
  NUTRITION_SECTION_TITLE_EN,
  NUTRITION_SECTION_INTRO_AR,
  NUTRITION_SECTION_INTRO_EN,
  NUTRITION_ACCESS_LABELS,
} from "@/lib/nutrition-tools-shared";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

// ─── A. THE MEASURED CONSTANTS ────────────────────────────────────────────

describe("A. catalog constants — the measured display face (2026-12-05)", () => {
  it("pins the exact measured numbers (records vs unique names — they differ)", () => {
    expect(CATALOG_TOTAL_ROWS).toBe(148_042);
    expect(CATALOG_UNIQUE_NAMES).toBe(129_059);
    // The owner's law: show BOTH numbers because they differ.
    expect(CATALOG_UNIQUE_NAMES).not.toBe(CATALOG_TOTAL_ROWS);
    expect(CATALOG_UNIQUE_NAMES).toBeLessThan(CATALOG_TOTAL_ROWS);
  });

  it("categorized + uncategorized = the total (the honest split)", () => {
    expect(CATALOG_CATEGORIZED_ROWS).toBe(35_521);
    expect(CATALOG_UNCATEGORIZED_ROWS).toBe(112_521);
    expect(CATALOG_CATEGORIZED_ROWS + CATALOG_UNCATEGORIZED_ROWS).toBe(
      CATALOG_TOTAL_ROWS,
    );
  });

  it("the source groups cover the 11 measured source codes exactly once", () => {
    const all = CATALOG_SOURCE_GROUPS.flatMap((g) => g.values);
    expect(new Set(all).size).toBe(all.length); // no code in two groups
    expect(all).toEqual(
      expect.arrayContaining([
        "usda_sr_legacy",
        "usda_foundation",
        "usda_fndds",
        "usda_branded",
        "openfoodfacts",
        "cnf",
        "curated_egypt-arab-foods",
        "curated_ph-foods",
        "curated_asian-dishes",
        "curated_restaurant-chains",
        "curated_global-dishes",
      ]),
    );
    expect(all).toHaveLength(11);
    // Bilingual labels on every group (the parity law).
    for (const g of CATALOG_SOURCE_GROUPS) {
      expect(g.ar.length).toBeGreaterThan(0);
      expect(g.en.length).toBeGreaterThan(0);
    }
  });

  it("the main categories: 26 measured values, bounded, positive counts, descending", () => {
    expect(CATALOG_MAIN_CATEGORIES).toHaveLength(26);
    for (let i = 0; i < CATALOG_MAIN_CATEGORIES.length; i++) {
      const c = CATALOG_MAIN_CATEGORIES[i];
      expect(c.value.length).toBeGreaterThan(0);
      expect(c.value.length).toBeLessThanOrEqual(120); // the DB cap law
      expect(c.ar.length).toBeGreaterThan(0);
      expect(c.en.length).toBeGreaterThan(0);
      expect(c.count).toBeGreaterThan(0);
      if (i > 0) {
        expect(c.count).toBeLessThanOrEqual(CATALOG_MAIN_CATEGORIES[i - 1].count);
      }
    }
  });

  it("the tier labels cover tiers 1-4 bilingually", () => {
    for (const t of [1, 2, 3, 4]) {
      expect(CATALOG_TIER_LABELS[t].ar.length).toBeGreaterThan(0);
      expect(CATALOG_TIER_LABELS[t].en.length).toBeGreaterThan(0);
    }
  });
});

// ─── A2. THE NUTRITION-TOOLS CLUSTER (the discovery law — rebuilt
// FEATURE-DISCOVERY-REPAIR 2026-12-05: NINE independent cards, the
// owner's approved copy, the umbrella smart-scanning card RETIRED) ──

describe("A2. nutrition-tools cluster — the discovery single source (9 cards)", () => {
  it("NINE cards — the owner's approved list, in order, nothing merged", () => {
    expect(NUTRITION_TOOLS).toHaveLength(9);
    expect(NUTRITION_TOOLS.map((t) => t.nameEn)).toEqual([
      "Food Diary",
      "Product Barcode Scanner",
      "AI Meal Photo Analysis",
      "Nutrition Label Scanner",
      "Your Nutrition Profile",
      "Food Library & Open Catalog",
      "Meal Planner",
      "Meal Ideas & Weekly Summary",
      "Export Your Data",
    ]);
    expect(NUTRITION_TOOLS.map((t) => t.nameAr)).toEqual([
      "يومية الطعام",
      "مسح باركود المنتجات",
      "تحليل الوجبة بالتصوير",
      "قراءة الملصق الغذائي بالتصوير",
      "ملفك الغذائي",
      "مكتبة الأطعمة والكتالوج المفتوح",
      "مخطط الوجبات",
      "أفكار الوجبات والبطاقة الأسبوعية",
      "تصدير بياناتك",
    ]);
  });

  it("the scan trio is SEPARATE — barcode (member) vs the two AI scans (paid, shared quota)", () => {
    const barcode = NUTRITION_TOOLS.find((t) => t.nameEn === "Product Barcode Scanner")!;
    const mealScan = NUTRITION_TOOLS.find((t) => t.nameEn === "AI Meal Photo Analysis")!;
    const labelScan = NUTRITION_TOOLS.find((t) => t.nameEn === "Nutrition Label Scanner")!;
    // No umbrella "smart scanning" card survives.
    expect(NUTRITION_TOOLS.some((t) => t.nameEn.includes("Smart scanning"))).toBe(false);
    // The barcode works for EVERY signed-in member (free tier included).
    expect(barcode.access).toBe("member");
    expect(nutritionToolBadge(barcode, true)).toBe("بحساب مجاني");
    // Both AI scans are subscriber features riding the SHARED 2/day quota —
    // the badges state the shared allowance in the owner's approved wording.
    expect(mealScan.access).toBe("paid");
    expect(labelScan.access).toBe("paid");
    expect(nutritionToolBadge(mealScan, true)).toBe(
      "للمشتركين — ضمن الحد اليومي المشترك البالغ عمليتي مسح.",
    );
    expect(nutritionToolBadge(labelScan, true)).toBe(
      "للمشتركين — وتُحتسب مع تحليل صور الوجبات ضمن الحد اليومي المشترك البالغ عمليتي مسح.",
    );
    expect(nutritionToolBadge(mealScan, false)).toBe(
      "Subscribers — included in the shared limit of 2 daily scans.",
    );
    expect(nutritionToolBadge(labelScan, false)).toBe(
      "Subscribers — included in the same shared limit of 2 daily scans with meal photo analysis.",
    );
  });

  it("COPY-FIX 2026-12-05: the Arabic badge copy stays in sync with the enforced shared quota", async () => {
    // The two AI scans draw from ONE shared daily allowance — the Arabic
    // badges say «الحد اليومي المشترك البالغ عمليتي مسح» (dual = 2). This
    // canary pins the copy to the quota constant: changing the limit
    // without re-wording the badges (or vice versa) fails here (the
    // library-counts "conscious update" precedent).
    const { MEAL_SCAN_DAILY_LIMIT } = await import("@/lib/meal-scan-shared");
    expect(
      MEAL_SCAN_DAILY_LIMIT,
      "the badges say عمليتي مسح (dual = 2) — update the badge copy when the quota changes",
    ).toBe(2);
    const mealScan = NUTRITION_TOOLS.find(
      (t) => t.nameEn === "AI Meal Photo Analysis",
    )!;
    const labelScan = NUTRITION_TOOLS.find(
      (t) => t.nameEn === "Nutrition Label Scanner",
    )!;
    for (const badge of [mealScan.badgeAr!, labelScan.badgeAr!]) {
      expect(badge).toContain("الحد اليومي المشترك");
      expect(badge).toContain("عمليتي مسح");
    }
    // The label scan's badge must say it counts WITH the meal scans —
    // ONE shared allowance, not a quota per feature.
    expect(labelScan.badgeAr).toContain("وتُحتسب مع تحليل صور الوجبات");
  });

  it("the honest access badge on every card + the approved section copy", () => {
    for (const t of NUTRITION_TOOLS) {
      expect(["free", "member", "paid"]).toContain(t.access);
      expect(t.nameAr.length).toBeGreaterThan(0);
      expect(t.nameEn.length).toBeGreaterThan(0);
      expect(t.descAr.length).toBeGreaterThan(10);
      expect(t.descEn.length).toBeGreaterThan(10);
      expect(t.icon.length).toBeGreaterThan(0);
      // every entry resolves a badge in both languages
      expect(nutritionToolBadge(t, true).length).toBeGreaterThan(3);
      expect(nutritionToolBadge(t, false).length).toBeGreaterThan(3);
    }
    // the owner's approved section title + intro (exact copy)
    expect(NUTRITION_SECTION_TITLE_AR).toBe("أدوات التغذية والمتابعة");
    expect(NUTRITION_SECTION_TITLE_EN).toBe("Nutrition & Food Tracking Tools");
    expect(NUTRITION_SECTION_INTRO_AR).toBe(
      "كل ما تحتاجه لتنظيم أكلك ومتابعة تقدمك: ابحث عن الأطعمة، خطط وجباتك، سجّل ما تتناوله، وتابع بياناتك الغذائية من مكان واحد.",
    );
    expect(NUTRITION_SECTION_INTRO_EN).toBe(
      "Everything you need to organize your nutrition and track your progress: discover foods, plan meals, log what you eat, and understand your nutrition data in one place.",
    );
  });

  it("each card reaches the ACTUAL feature (href audit — the real surfaces)", () => {
    const byName = Object.fromEntries(NUTRITION_TOOLS.map((t) => [t.nameEn, t.href]));
    expect(byName["Food Diary"]).toBe("/diary");
    expect(byName["Product Barcode Scanner"]).toBe("/diary?tool=barcode");
    expect(byName["AI Meal Photo Analysis"]).toBe("/diary?tool=meal-scan");
    expect(byName["Nutrition Label Scanner"]).toBe("/diary?tool=label-scan");
    expect(byName["Your Nutrition Profile"]).toBe("/nutrition-profile");
    expect(byName["Food Library & Open Catalog"]).toBe("/foods");
    expect(byName["Meal Planner"]).toBe("/meal-planner");
    expect(byName["Meal Ideas & Weekly Summary"]).toBe("/diary?tool=ideas");
    // The export card leads to the DIARY (where the export button actually
    // lives) — NOT to the memberships page (the repair's explicit order).
    expect(byName["Export Your Data"]).toBe("/diary?tool=export");
    expect(NUTRITION_TOOLS.some((t) => t.href.startsWith("/memberships"))).toBe(false);
    // The library card's description carries the catalog record count
    // (derived from the pinned constant — no hardcoded drift).
    const lib = NUTRITION_TOOLS.find((t) => t.nameEn === "Food Library & Open Catalog")!;
    expect(lib.descAr).toContain("148,042");
    expect(lib.descEn).toContain("148,042");
  });

  it("the app-shell href law: diary/profile NEVER get an /ar prefix (no 404s)", () => {
    const appShellTools = NUTRITION_TOOLS.filter((t) => t.appShell);
    // the five in-diary tools + the profile
    expect(appShellTools.map((t) => t.nameEn)).toEqual([
      "Food Diary",
      "Product Barcode Scanner",
      "AI Meal Photo Analysis",
      "Nutrition Label Scanner",
      "Your Nutrition Profile",
      "Meal Ideas & Weekly Summary",
      "Export Your Data",
    ]);
    for (const t of appShellTools) {
      expect(nutritionToolHref(t, true)).toBe(t.href);
      expect(nutritionToolHref(t, true)).not.toContain("/ar/diary");
      expect(nutritionToolHref(t, true)).not.toContain("/ar/nutrition-profile");
    }
    // Public surfaces DO get the mirror.
    const catalog = NUTRITION_TOOLS.find((t) => t.href === "/foods")!;
    expect(nutritionToolHref(catalog, true)).toBe("/ar/foods");
    expect(nutritionToolHref(catalog, false)).toBe("/foods");
    const planner = NUTRITION_TOOLS.find((t) => t.href === "/meal-planner")!;
    expect(nutritionToolHref(planner, true)).toBe("/ar/meal-planner");
  });

  it("the badge fallback law — no override falls back to the access labels", () => {
    const diary = NUTRITION_TOOLS.find((t) => t.nameEn === "Food Diary")!;
    expect(nutritionToolBadge(diary, true)).toBe(NUTRITION_ACCESS_LABELS.member.ar);
    expect(nutritionToolBadge(diary, false)).toBe(NUTRITION_ACCESS_LABELS.member.en);
    const exportTool = NUTRITION_TOOLS.find((t) => t.nameEn === "Export Your Data")!;
    expect(nutritionToolBadge(exportTool, false)).toBe("For subscribers");
  });

  it("the source pins — the surfaces render through the shared laws (no hand-built hrefs)", () => {
    const toolsPage = readFileSync(
      resolve(__dirname, "../../app/(en)/tools/page.tsx"),
      "utf8",
    );
    // THE BUG THIS REPAIR CLOSED: the tools hub manually prefixed /ar onto
    // app-shell routes (/ar/diary = live 404). The manual prefix is banned
    // and the resolver is mandatory.
    expect(toolsPage).not.toContain("`/ar${tool.href}`");
    expect(toolsPage).toContain("href={nutritionToolHref(tool, isAr)}");
    expect(toolsPage).toContain('id="nutrition-tools"');
    expect(toolsPage).toContain("NUTRITION_SECTION_TITLE_AR");
    // The nine deep links are wired in DiaryView (each card reaches the
    // actual tool — the param reads on mount).
    const diary = readFileSync(
      resolve(__dirname, "../../components/views/DiaryView.tsx"),
      "utf8",
    );
    expect(diary).toContain('tool === "barcode"');
    expect(diary).toContain('tool === "meal-scan"');
    expect(diary).toContain('tool === "label-scan"');
    expect(diary).toContain('tool === "ideas"');
    expect(diary).toContain('tool === "export"');
    expect(diary).toContain('id="export-csv"');
    // The homepage band renders readable CARDS (not bare chips) from the
    // same source, and the drawer routes to the anchored section.
    const landing = readFileSync(
      resolve(__dirname, "../../components/views/LandingView.tsx"),
      "utf8",
    );
    expect(landing).toContain("NUTRITION_SECTION_TITLE_AR");
    expect(landing).toContain("nutritionToolBadge(tool, isAr)");
    const header = readFileSync(
      resolve(__dirname, "../../components/SiteHeader.tsx"),
      "utf8",
    );
    expect(header).toContain("/ar/tools#nutrition-tools");
    // The dashboard renders the same cluster.
    const dash = readFileSync(
      resolve(__dirname, "../../components/views/DashboardView.tsx"),
      "utf8",
    );
    expect(dash).toContain("nutritionToolHref(tool, isAr)");
  });
});

// ─── A3. THE MEASURED SOURCE DISTRIBUTION (FEATURE-DISCOVERY-REPAIR
// 2026-12-05 — re-measured live: one count=exact query per source value
// + a not.in sweep proving ZERO other sources; the 11 counts sum to the
// catalog total EXACTLY. The phase-564 report's earlier distribution
// summed to 147,873 — 98 rows unexplained — and is superseded.) ─────

describe("A3. the source distribution — every source counted, the sum is the total", () => {
  it("the 11 measured source counts sum to CATALOG_TOTAL_ROWS exactly", () => {
    expect(Object.keys(CATALOG_SOURCE_COUNTS)).toHaveLength(11);
    const sum = Object.values(CATALOG_SOURCE_COUNTS).reduce((a, b) => a + b, 0);
    expect(sum).toBe(CATALOG_TOTAL_ROWS); // 148,042 — zero unexplained rows
  });

  it("every source-group value carries a measured count (no group value uncounted)", () => {
    for (const g of CATALOG_SOURCE_GROUPS) {
      for (const v of g.values) {
        expect(CATALOG_SOURCE_COUNTS[v]).toBeDefined();
        expect(CATALOG_SOURCE_COUNTS[v]).toBeGreaterThan(0);
      }
    }
    // the counts cover EXACTLY the grouped values (nothing invented)
    expect(new Set(Object.keys(CATALOG_SOURCE_COUNTS))).toEqual(
      new Set(CATALOG_SOURCE_GROUPS.flatMap((g) => g.values)),
    );
  });

  it("the per-group totals derive from the same measurement", () => {
    expect(CATALOG_SOURCE_GROUP_TOTALS.off).toBe(112_315);
    expect(CATALOG_SOURCE_GROUP_TOTALS.usda).toBe(32_044);
    expect(CATALOG_SOURCE_GROUP_TOTALS.cnf).toBe(3_076);
    expect(CATALOG_SOURCE_GROUP_TOTALS.curated).toBe(607); // 303 egypt (b1+b2) + 206 ph + 34 asian + 40 chains + 24 global
    // …and the four group totals also sum to the total.
    expect(
      CATALOG_SOURCE_GROUP_TOTALS.off +
        CATALOG_SOURCE_GROUP_TOTALS.usda +
        CATALOG_SOURCE_GROUP_TOTALS.cnf +
        CATALOG_SOURCE_GROUP_TOTALS.curated,
    ).toBe(CATALOG_TOTAL_ROWS);
  });

  it("the honest layer counts render without mixing (the library page states both layers + unique names)", () => {
    const foods = readFileSync(
      resolve(__dirname, "../../components/foods/FoodsExplorer.tsx"),
      "utf8",
    );
    expect(foods).toContain("CATALOG_UNIQUE_NAMES");
    expect(foods).toContain("المكتبة المنسّقة");
    expect(foods).toContain("الكتالوج المفتوح");
    // The homepage proof strip states the CATALOG records (the platform's
    // full food-data footprint) — never FOODS_COUNT posing as the total.
    const landing = readFileSync(
      resolve(__dirname, "../../components/views/LandingView.tsx"),
      "utf8",
    );
    expect(landing).toContain("value: CATALOG_TOTAL_ROWS");
    expect(landing).not.toContain("value: FOODS_COUNT,\n      suffix: \"+\",\n      labelAr: \"صنفًا غذائيًا\"");
    // …while the curated library keeps its OWN number, labeled as curated.
    expect(landing).toContain("صنفًا غذائيًا منسقًا");
    expect(landing).toContain("CURATED FOODS");
  });
});

// ─── B. THE BROWSE LAW (mocked PostgREST) ─────────────────────────────────

const SB_URL = "https://test-project.supabase.co";
const SB_KEY = "test-anon-key";

type FetchCall = { url: string; init: RequestInit };

let calls: FetchCall[] = [];

function okResponse(rows: unknown[], contentRange?: string): Response {
  const headers = new Map<string, string>();
  if (contentRange) headers.set("content-range", contentRange);
  return {
    ok: true,
    status: 200,
    json: async () => rows,
    headers: {
      get: (k: string) => headers.get(k.toLowerCase()) ?? null,
    },
  } as unknown as Response;
}

const SAMPLE_ROW = {
  id: "usda:1",
  barcode: null,
  source: "usda_sr_legacy",
  accuracy_tier: 1,
  name: "Pears (Raw)",
  brand: "",
  basis: "per100g",
  serving_size: 100,
  serving_unit: "g",
  serving_weight_grams: 178,
  calories: 57,
  protein: 0.36,
  carbs: 15.2,
  fat: 0.14,
  micronutrients_json: '{"ironMg":0.18}',
  serving_options_json: "[]",
  search_rank: 125,
  category: "Fruits and Fruit Juices",
};

import { browseFoodCatalog } from "@/lib/food-catalog-search";

describe("B. browseFoodCatalog — the paginated read path", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", SB_URL);
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", SB_KEY);
    calls = [];
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("missing env → the honest failure flag (never a fake empty page)", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    const r = await browseFoodCatalog({ q: "rice" });
    expect(r.failed).toBe(true);
    expect(r.rows).toEqual([]);
  });

  it("the trigram gate: a query with NO trigram-effective token matches nothing", async () => {
    const r = await browseFoodCatalog({ q: "ab" });
    expect(r.failed).toBe(false);
    expect(r.rows).toEqual([]);
    expect(r.total).toBe(0); // the honest zero, not a failure
    expect(calls).toHaveLength(0); // no DB scan at all
  });

  it("browse mode: page 1 unfiltered SKIPS the count (the pinned constant covers it)", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init: RequestInit) => {
        calls.push({ url, init });
        return okResponse(Array(20).fill(SAMPLE_ROW));
      }),
    );
    const r = await browseFoodCatalog({ page: 1, limit: 20 });
    expect(r.total).toBeNull(); // the route supplies the pinned constant
    expect(r.hasMore).toBe(true); // 20 rows = a full page
    expect(calls[0].init.headers).not.toHaveProperty("Prefer");
    // The order law (quality first) and pagination ride the URL.
    expect(calls[0].url).toContain("order=accuracy_tier.asc%2Csearch_rank.desc%2Cname.asc");
    expect(calls[0].url).toContain("limit=20");
    expect(calls[0].url).toContain("offset=0");
    // The mapped row shape (additive fields ride along).
    expect(r.rows[0].name).toBe("Pears (Raw)");
    expect(r.rows[0].category).toBe("Fruits and Fruit Juices");
    expect(r.rows[0].sourceCode).toBe("usda_sr_legacy");
    expect(r.rows[0].accuracyTier).toBe(1);
  });

  it("search mode: ANDed ILIKEs + the exact count from content-range", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init: RequestInit) => {
        calls.push({ url, init });
        return okResponse([SAMPLE_ROW], "0-0/2622");
      }),
    );
    const r = await browseFoodCatalog({ q: "brown rice", page: 1, limit: 20 });
    expect(r.total).toBe(2622);
    expect(r.hasMore).toBe(true);
    const url = decodeURIComponent(calls[0].url);
    expect(url).toContain("name.ilike.*brown*");
    expect(url).toContain("name.ilike.*rice*");
    expect(calls[0].init.headers).toMatchObject({ Prefer: "count=exact" });
  });

  it("filters: the source group resolves through the single source; tier + category ride `and`", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init: RequestInit) => {
        calls.push({ url, init });
        return okResponse([SAMPLE_ROW], "0-0/1");
      }),
    );
    await browseFoodCatalog({
      q: "cheese",
      sourceGroup: "usda",
      tier: 2,
      category: "Cheese",
    });
    const url = decodeURIComponent(calls[0].url);
    expect(url).toContain(
      'source=in.("usda_sr_legacy","usda_foundation","usda_fndds","usda_branded")',
    );
    expect(url).toContain("accuracy_tier.eq.2");
    expect(url).toContain("category.eq.Cheese");
    expect(url).toContain("name.ilike.*cheese*");
  });

  it("invalid filter ids are IGNORED (honest all-rows answer, never an error)", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init: RequestInit) => {
        calls.push({ url, init });
        return okResponse([SAMPLE_ROW], "0-0/148042");
      }),
    );
    const r = await browseFoodCatalog({
      // hostile inputs (type-valid, runtime-invalid — the route's zod
      // schema and the read path's guards are the law under test)
      sourceGroup: "hack' OR 1=1",
      tier: 99,
      category: "",
    });
    expect(r.failed).toBe(false);
    const url = decodeURIComponent(calls[0].url);
    expect(url).not.toContain("source=");
    expect(url).not.toContain("accuracy_tier.eq");
    expect(url).not.toContain("category.eq");
  });

  it("page 2: offset advances; withCount=false skips the count", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init: RequestInit) => {
        calls.push({ url, init });
        return okResponse(Array(20).fill(SAMPLE_ROW));
      }),
    );
    const r = await browseFoodCatalog({ page: 2, limit: 20, withCount: false });
    expect(calls[0].url).toContain("offset=20");
    expect(calls[0].init.headers).not.toHaveProperty("Prefer");
    expect(r.total).toBeNull();
  });

  it("a non-2xx answer → failed:true (the UI shows «تعذر الوصول», not «لا نتائج»)", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({ ok: false, status: 500 }) as unknown as Response),
    );
    const r = await browseFoodCatalog({ q: "rice" });
    expect(r.failed).toBe(true);
  });

  it("unscaleable serving-basis rows are skipped honestly (mapCatalogRow's guard)", async () => {
    const badRow = { ...SAMPLE_ROW, basis: "serving", serving_weight_grams: null };
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => okResponse([badRow, SAMPLE_ROW], "0-1/2")),
    );
    const r = await browseFoodCatalog({ q: "pears" });
    expect(r.rows).toHaveLength(1);
    expect(r.rows[0].name).toBe("Pears (Raw)");
  });

  // ─── FEATURE-DISCOVERY-REPAIR (2026-12-05): the RAW-COUNT pagination
  // law — hasMore rides the RAW rows received (and the matching total),
  // never the post-mapping count. A dropped row must not end the scroll
  // one page early (the independent review's finding #1). ────────────
  it("a dropped row NEVER ends the scroll early (the raw-count law, total skipped)", async () => {
    // Page 2 of an infinite scroll (withCount=0 → total null): PostgREST
    // returned a FULL raw page of 20, one row is unscaleable → 19 usable
    // rows. The OLD post-mapping math (rows.length === limit) read 19 < 20
    // as "the end" and stopped the scroll. The raw-count law keeps
    // hasMore TRUE — the client fetches page 3 and reaches the rest.
    const badRow = { ...SAMPLE_ROW, basis: "serving", serving_weight_grams: null };
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => okResponse([badRow, ...Array(19).fill(SAMPLE_ROW)])),
    );
    const r = await browseFoodCatalog({ page: 2, limit: 20, withCount: false });
    expect(r.rows).toHaveLength(19); // the guard still drops the bad row
    expect(r.hasMore).toBe(true); // ← the repair: the RAW page was full
  });

  it("with the exact total, the drop changes neither hasMore nor the total", async () => {
    const badRow = { ...SAMPLE_ROW, basis: "serving", serving_weight_grams: null };
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => okResponse([badRow, ...Array(19).fill(SAMPLE_ROW)], "20-39/2622")),
    );
    const r = await browseFoodCatalog({ q: "rice", page: 2, limit: 20 });
    expect(r.total).toBe(2622);
    expect(r.rows).toHaveLength(19);
    // offset 20 + raw 20 = 40 < 2622 → more pages exist (the dropped row
    // must not shorten the offset arithmetic either).
    expect(r.hasMore).toBe(true);
  });

  it("a short RAW page is the honest end (no scroll past the last row)", async () => {
    const badRow = { ...SAMPLE_ROW, basis: "serving", serving_weight_grams: null };
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => okResponse([badRow, SAMPLE_ROW, SAMPLE_ROW])),
    );
    const r = await browseFoodCatalog({ page: 74, limit: 20, withCount: false });
    expect(r.rows).toHaveLength(2);
    expect(r.hasMore).toBe(false); // 3 raw rows < limit → the real end
  });
});

// ─── C. THE ROUTE LAW (/api/catalog-foods) ────────────────────────────────

import { GET as catalogFoodsGET } from "@/app/api/catalog-foods/route";

function makeReq(path: string): NextRequest {
  return new NextRequest(`https://alkemos.test${path}`);
}

describe("C. /api/catalog-foods — the route law", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", SB_URL);
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", SB_KEY);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("hostile params → 400 (never a lookup key)", async () => {
    for (const bad of [
      "?page=0",
      "?limit=999",
      "?tier=9",
      `?q=${"x".repeat(101)}`,
      "?page=abc",
    ]) {
      const res = await catalogFoodsGET(makeReq(`/api/catalog-foods${bad}`));
      expect(res.status).toBe(400);
    }
  });

  it("the unfiltered first page: total = the pinned constant; the constants ride along", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => okResponse(Array(20).fill(SAMPLE_ROW))),
    );
    const res = await catalogFoodsGET(makeReq("/api/catalog-foods"));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.total).toBe(CATALOG_TOTAL_ROWS);
    expect(body.catalogTotal).toBe(148_042);
    expect(body.uniqueNames).toBe(129_059);
    expect(body.hasMore).toBe(true);
    expect(body.rows).toHaveLength(20);
    expect(res.headers.get("Cache-Control")).toContain("s-maxage=60");
  });

  it("a search: the exact count flows through", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => okResponse([SAMPLE_ROW], "0-0/2622")),
    );
    const res = await catalogFoodsGET(
      makeReq("/api/catalog-foods?q=rice&limit=10"),
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.total).toBe(2622);
    expect(body.limit).toBe(10);
  });

  it("a failed catalog read → 503 catalog_unavailable (the honest-failure law)", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({ ok: false, status: 502 }) as unknown as Response),
    );
    const res = await catalogFoodsGET(makeReq("/api/catalog-foods?q=rice"));
    expect(res.status).toBe(503);
    const body = await res.json();
    expect(body.error).toBe("catalog_unavailable");
    expect(res.headers.get("Cache-Control")).toBe("no-store");
  });

  it("withCount=0: the total is null (the client already holds it)", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => okResponse(Array(10).fill(SAMPLE_ROW))),
    );
    const res = await catalogFoodsGET(
      makeReq("/api/catalog-foods?q=rice&page=2&withCount=0"),
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.total).toBeNull();
  });
});
