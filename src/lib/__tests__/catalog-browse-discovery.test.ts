/**
 * catalog-browse-discovery.test.ts — FEATURE-DISCOVERY 2026-12-05 canary.
 *
 * The owner's order (independent review + implementation): the open
 * food catalog (147,971 records) becomes browsable/searchable from the
 * Food Library page itself, with honest numbers and pagination.
 *
 * THREE LAYERS, one file (the food-library-merge pattern):
 *
 *   A. THE MEASURED CONSTANTS (the pinned display face): the exact
 *      numbers measured live on 2026-12-05 against production PostgREST
 *      with STABLE pagination (order=id, 148 × 1,000 rows): 147,971
 *      records · 128,988 distinct names (case-insensitive) · 35,450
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
  CATALOG_MAIN_CATEGORIES,
  CATALOG_TIER_LABELS,
} from "@/lib/foods-shared";
import {
  NUTRITION_TOOLS,
  nutritionToolHref,
} from "@/lib/nutrition-tools-shared";

// ─── A. THE MEASURED CONSTANTS ────────────────────────────────────────────

describe("A. catalog constants — the measured display face (2026-12-05)", () => {
  it("pins the exact measured numbers (records vs unique names — they differ)", () => {
    expect(CATALOG_TOTAL_ROWS).toBe(147_971);
    expect(CATALOG_UNIQUE_NAMES).toBe(128_988);
    // The owner's law: show BOTH numbers because they differ.
    expect(CATALOG_UNIQUE_NAMES).not.toBe(CATALOG_TOTAL_ROWS);
    expect(CATALOG_UNIQUE_NAMES).toBeLessThan(CATALOG_TOTAL_ROWS);
  });

  it("categorized + uncategorized = the total (the honest split)", () => {
    expect(CATALOG_CATEGORIZED_ROWS).toBe(35_450);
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

// ─── A2. THE NUTRITION-TOOLS CLUSTER (the discovery law) ──────────────────

describe("A2. nutrition-tools cluster — the discovery single source", () => {
  it("every implemented nutrition feature has an entry (the owner's list)", () => {
    const hrefs = NUTRITION_TOOLS.map((t) => t.href);
    expect(hrefs).toContain("/diary"); // يومية الطعام
    expect(hrefs).toContain("/nutrition-profile"); // الملف الغذائي
    expect(hrefs).toContain("/foods?tab=catalog"); // البحث الموسع
    expect(hrefs).toContain("/meal-planner"); // المخطط
    expect(hrefs).toContain("/memberships"); // التصدير (paid)
    // The smart-scanning entry points INSIDE the diary (honest — that
    // is where the tools live).
    const scan = NUTRITION_TOOLS.find(
      (t) => t.nameEn.startsWith("Smart scanning"),
    );
    expect(scan?.href).toBe("/diary");
    expect(scan?.descEn).toContain("barcode");
  });

  it("every entry carries the honest access badge + bilingual copy", () => {
    for (const t of NUTRITION_TOOLS) {
      expect(["free", "member", "paid"]).toContain(t.access);
      expect(t.nameAr.length).toBeGreaterThan(0);
      expect(t.nameEn.length).toBeGreaterThan(0);
      expect(t.descAr.length).toBeGreaterThan(10);
      expect(t.descEn.length).toBeGreaterThan(10);
    }
  });

  it("the app-shell href law: diary/profile NEVER get an /ar prefix (no 404s)", () => {
    const diary = NUTRITION_TOOLS.find((t) => t.href === "/diary")!;
    const profile = NUTRITION_TOOLS.find((t) => t.href === "/nutrition-profile")!;
    expect(diary.appShell).toBe(true);
    expect(profile.appShell).toBe(true);
    // Arabic consumers get the SAME path (verified live: /ar/diary is 404 —
    // the authed app renders Arabic by language context, not by path).
    expect(nutritionToolHref(diary, true)).toBe("/diary");
    expect(nutritionToolHref(profile, true)).toBe("/nutrition-profile");
    // Public surfaces DO get the mirror.
    const catalog = NUTRITION_TOOLS.find((t) => t.href === "/foods?tab=catalog")!;
    expect(nutritionToolHref(catalog, true)).toBe("/ar/foods?tab=catalog");
    expect(nutritionToolHref(catalog, false)).toBe("/foods?tab=catalog");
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
        return okResponse([SAMPLE_ROW], "0-0/147971");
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
    expect(body.catalogTotal).toBe(147_971);
    expect(body.uniqueNames).toBe(128_988);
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
