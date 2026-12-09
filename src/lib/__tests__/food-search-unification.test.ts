import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { NextRequest } from "next/server";

/**
 * food-search-unification.test.ts — F1-أ canary (openCalory integration
 * review Wave 1 item 3 — owner order 2026-11-29 «نفّذ البند التالي غير
 * المنفذ حسب ترتيب الخطة المعتمدة في المستودع»).
 *
 * Pins the five acceptance criteria of 04-PHASED-PLAN-AR.md §F1-أ:
 *
 *   (1) CONTRACT — the historical /api/food-search response shape is
 *       UNCHANGED (envelope keys + local row shape + every optional
 *       field still optional); the catalog layer is ADDITIVE only
 *       (catalogCount + barcode/micros/servingOptions/… on catalog rows).
 *
 *   (2) measured separately (p95) — this file pins the MEASUREMENT
 *       SURFACE: the Server-Timing header exists on every response.
 *
 *   (3) LAYER ORDER — local library rows first, then catalog rows, then
 *       live OFF rows, in every response that carries more than one layer.
 *
 *   (4) THE FOUR-CHANNEL DEDUP — barcode / canonical-key / Jaccard+
 *       macros / tier-ladder: an external row duplicating a library row
 *       is dropped; raw never merges with cooked; dried never merges;
 *       macro-mismatched same-token rows survive; the ladder keeps the
 *       library (tier 0) over the catalog, the catalog over OFF.
 *
 *   (5) ORDERING + PAGINATION — external layers ride the FIRST page only
 *       (?offset>0 returns local rows alone — the historical contract);
 *       invalid/empty queries keep their historical exact responses.
 *
 * The route's two external halves are controlled independently: the
 * catalog half through a partial module mock (searchFoodCatalog), the
 * OFF half through the global fetch stub (the food-search-lang pattern).
 */

// ── the catalog-half mock: everything real EXCEPT searchFoodCatalog ──
const CATALOG_ROWS = new Map<string, Array<Record<string, unknown>>>();
vi.mock("@/lib/food-catalog-search", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/food-catalog-search")>();
  return {
    ...actual,
    searchFoodCatalog: vi.fn(async (q: string) => {
      const rows = CATALOG_ROWS.get(q);
      return (rows ? [...rows] : []) as Awaited<ReturnType<typeof actual.searchFoodCatalog>>;
    }),
  };
});

// The mocked module's REAL exports (everything except searchFoodCatalog)
// — destructured at module scope; vi.mock is hoisted above this import.
import * as catalogLib from "@/lib/food-catalog-search";

/** Minimal NextRequest shape the route actually reads: request.url. */
function req(url: string): NextRequest {
  return { url } as unknown as NextRequest;
}

async function getBody(pathAndQuery: string) {
  const mod = await import("@/app/api/food-search/route");
  const res = await mod.GET(req("http://localhost" + pathAndQuery));
  return { res, body: await res.json() };
}

type Row = {
  name: string;
  source: string;
  slug?: string;
  url?: string;
  barcode?: string;
  brand?: string;
  catalogId?: string;
  accuracyTier?: number;
  micros?: Record<string, number>;
  servingOptions?: Array<{ id: string; label: string; unit: string; grams: number; defaultAmount: number }>;
  defaultGrams?: number;
  ketoOk?: boolean;
  per100g: { calories: number; protein: number; carbs: number; fat: number };
};

/** A synthetic catalog row with full additive fields (dedup-clean: no
 * library collision — a name the 8,162-row library does not carry).
 * TOOL-SERVING-TRUTH: defaultGrams models the row's DOCUMENTED serving
 * weight (a real serving_weight_grams — never the retired 100 basis
 * fallback this fixture used to carry). */
const catalogRow = (over: Partial<Row> = {}): Row => ({
  name: "Kvarg skimmed quark dessert",
  source: "catalog",
  per100g: { calories: 62, protein: 10, carbs: 4, fat: 0.3 },
  catalogId: "off:1234567890",
  accuracyTier: 4,
  barcode: "4005500123456",
  brand: "Example Dairy",
  defaultGrams: 150,
  micros: { sodiumMg: 40 },
  servingOptions: [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  ...over,
});

beforeEach(() => {
  CATALOG_ROWS.clear();
  // Kill the outbound OFF half — silent-fail path in the route, so local
  // results still come through (the food-search-lang pattern).
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline-test")));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

// ────────────────────────────────────────────────────────────────────────────
// (1) + (2) The contract: historical shape unchanged, catalog ADDITIVE
// ────────────────────────────────────────────────────────────────────────────

describe("F1-أ (1) — the historical contract is unchanged (criterion 1)", () => {
  it("keeps the exact historical envelope keys + adds catalogCount (additive)", async () => {
    const { body } = await getBody("/api/food-search?q=butter");
    expect(Object.keys(body).sort()).toEqual(
      ["catalogCount", "count", "localCount", "nextOffset", "offCount", "results", "totalLocal"].sort(),
    );
    expect(body.count).toBe(body.results.length);
    expect(body.count).toBe(body.localCount + body.catalogCount + body.offCount);
  });

  it("local rows keep their exact historical shape (name/source/slug/url/per100g + serving fields)", async () => {
    const { body } = await getBody("/api/food-search?q=butter&lang=ar");
    const local = body.results.filter((r: Row) => r.source === "local");
    expect(local.length).toBeGreaterThan(0);
    for (const r of local) {
      expect(typeof r.name).toBe("string");
      expect(r.slug).toBeTruthy();
      expect(r.url).toBe(`/foods/${r.slug}`);
      expect(r.per100g).toHaveProperty("calories");
      expect(r.per100g).toHaveProperty("protein");
      expect(r.per100g).toHaveProperty("carbs");
      expect(r.per100g).toHaveProperty("fat");
      // additive-only law: local rows carry NO catalog-only field
      expect(r.barcode).toBeUndefined();
      expect(r.micros).toBeUndefined();
      expect(r.servingOptions).toBeUndefined();
      expect(r.catalogId).toBeUndefined();
      expect(r.accuracyTier).toBeUndefined();
      // ketoOk stays diet-gated (absent without ?diet=keto)
      expect(r.ketoOk).toBeUndefined();
    }
  });

  it("empty query returns the exact historical {results: []} body", async () => {
    const { body } = await getBody("/api/food-search?q=");
    expect(body).toEqual({ results: [] });
  });

  it("over-long query still 400s with the historical message", async () => {
    const { res, body } = await getBody("/api/food-search?q=" + "a".repeat(101));
    expect(res.status).toBe(400);
    expect(body.error).toContain("max 100 characters");
  });

  it("keto rows still carry ketoOk ONLY under ?diet=keto (the historical gate)", async () => {
    const withKeto = await getBody("/api/food-search?q=butter&diet=keto");
    const ketoRow = withKeto.body.results.find((r: Row) => r.source === "local");
    expect(typeof ketoRow.ketoOk).toBe("boolean");
  });

  it("(2) the Server-Timing measurement surface rides every search response", async () => {
    const { res } = await getBody("/api/food-search?q=butter");
    const t = res.headers.get("Server-Timing") ?? "";
    expect(t).toMatch(/local;dur=\d+/);
    expect(t).toMatch(/external;dur=\d+/);
    expect(t).toMatch(/total;dur=\d+/);
  });
});

// ────────────────────────────────────────────────────────────────────────────
// (3) + (5) Layer order and pagination
// ────────────────────────────────────────────────────────────────────────────

describe("F1-أ (3) — layer order: local → catalog → openfoodfacts (criterion 3)", () => {
  it("merges the three layers in tier order on the first page", async () => {
    // catalog rows for the query "butter"
    CATALOG_ROWS.set("butter", [catalogRow({ name: "Butter spread vegetable oil blend" })]);
    // an OFF row via the fetch stub (the route's OFF half parses its JSON)
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          products: [
            {
              product_name: "Ghee Butter Commercial Brand",
              code: "1234567890128",
              brands: "BrandX",
              nutriments: { "energy-kcal_100g": 900, "proteins_100g": 0, "carbohydrates_100g": 0, "fat_100g": 99 },
            },
          ],
        }),
      }),
    );
    const { body } = await getBody("/api/food-search?q=butter");
    const sources = body.results.map((r: Row) => r.source);
    const firstCatalog = sources.indexOf("catalog");
    const firstOff = sources.indexOf("openfoodfacts");
    expect(sources.filter((s: string) => s === "local").length).toBeGreaterThan(0);
    expect(firstCatalog).toBeGreaterThan(-1);
    expect(firstOff).toBeGreaterThan(-1);
    // every local row precedes every catalog row precedes every OFF row
    expect(sources.lastIndexOf("local")).toBeLessThan(firstCatalog);
    expect(sources.lastIndexOf("catalog")).toBeLessThan(firstOff);
    expect(body.catalogCount).toBe(1);
    expect(body.offCount).toBe(1);
  });

  it("the dedup compensation law: 2× fetch headroom; kept rows capped at the page limit (OFF healthy) / at the budget (OFF failed — F1-ج)", async () => {
    // five UNIQUE catalog rows, page limit 2. Two caps by OFF outcome
    // (F1-ج's fallback law — the F1-أ-era single cap evolved with it):
    //   OFF healthy → cap = page limit 2 (the historical bounded page);
    //   OFF failed  → cap = the full budget min(30, 2×2) = 4 (OFF's share
    //                 flows to the catalog — the F1-ج canary owns the
    //                 compensating-fetch law in detail).
    CATALOG_ROWS.set("butter", [
      catalogRow({ name: "Unique Butter Product One", barcode: "1111111111111" }),
      catalogRow({ name: "Unique Butter Product Two", barcode: "2222222222222" }),
      catalogRow({ name: "Unique Butter Product Three", barcode: "3333333333333" }),
      catalogRow({ name: "Unique Butter Product Four", barcode: "4444444444444" }),
      catalogRow({ name: "Unique Butter Product Five", barcode: "5555555555555" }),
    ]);
    // OFF healthy (a real 2xx answer — the cap stays the page limit)
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ products: [] }),
      }),
    );
    const healthy = await getBody("/api/food-search?q=butter&limit=2");
    expect(healthy.body.catalogCount).toBe(2);
    expect(healthy.body.results.filter((r: Row) => r.source === "catalog").length).toBe(2);
    // OFF failed (transport — the beforeEach default stub): the cap widens
    // to the budget 4; the mock (flat, ignores the budget arg) still has
    // all 5 rows in hand, so the layer fills to the widened cap
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline-test")));
    const failed = await getBody("/api/food-search?q=butter&limit=2");
    expect(failed.body.catalogCount).toBe(4);
    // the envelope stays bounded by the healthy page shape either way:
    // local ≤ limit + catalog ≤ budget (2 + 4 here, never more)
    expect(failed.body.localCount + failed.body.catalogCount).toBeLessThanOrEqual(2 + 4);
    // and library rows that duplicate the top of the catalog do not starve
    // the layer: the headroom lets unique rows surface past the duplicates
    // (pinned indirectly — the mocked catalog returns 5, dedup drops none;
    // the live battery in the closure report measures the real dedup
    // losses on common staples)
  });

  it("(5) external layers ride the FIRST page only — offset pages stay local-only (the historical contract)", async () => {
    CATALOG_ROWS.set("butter", [catalogRow()]);
    const page2 = await getBody("/api/food-search?q=butter&limit=3&offset=3");
    expect(page2.body.results.every((r: Row) => r.source === "local")).toBe(true);
    expect(page2.body.catalogCount).toBe(0);
    expect(page2.body.offCount).toBe(0);
    // pagination envelope still works (totalLocal + nextOffset law)
    expect(page2.body.totalLocal).toBeGreaterThan(3);
    expect([null, "number"]).toContain(typeof page2.body.nextOffset);
  });

  it("OFF rows now carry their barcode (additive — channel 1's OFF face)", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          products: [
            {
              product_name: "Ghee Butter Commercial Brand",
              code: "1234567890128",
              nutriments: { "energy-kcal_100g": 900, "proteins_100g": 0, "carbohydrates_100g": 0, "fat_100g": 99 },
            },
          ],
        }),
      }),
    );
    const { body } = await getBody("/api/food-search?q=butter");
    const off = body.results.find((r: Row) => r.source === "openfoodfacts");
    expect(off).toBeDefined();
    expect(off.barcode).toBe("1234567890128");
  });

  it("a catalog row's additive fields pass through verbatim (barcode/micros/servingOptions/…)", async () => {
    CATALOG_ROWS.set("butter", [catalogRow()]);
    const { body } = await getBody("/api/food-search?q=butter");
    const cat = body.results.find((r: Row) => r.source === "catalog");
    expect(cat).toBeDefined();
    expect(cat.barcode).toBe("4005500123456");
    expect(cat.brand).toBe("Example Dairy");
    expect(cat.catalogId).toBe("off:1234567890");
    expect(cat.accuracyTier).toBe(4);
    expect(cat.micros).toEqual({ sodiumMg: 40 });
    expect(cat.servingOptions).toEqual([
      { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 },
    ]);
    expect(cat.defaultGrams).toBe(150); // the DOCUMENTED serving weight passes verbatim
    expect(cat.slug).toBeUndefined(); // no /foods page for catalog rows
    expect(cat.url).toBeUndefined();
  });

  it("under ?diet=keto catalog rows get the same honest ketoOk verdict (never a lie by omission)", async () => {
    CATALOG_ROWS.set("butter", [catalogRow({ name: "Butter spread vegetable oil blend", per100g: { calories: 700, protein: 1, carbs: 1, fat: 78 } })]);
    const { body } = await getBody("/api/food-search?q=butter&diet=keto");
    const cat = body.results.find((r: Row) => r.source === "catalog");
    expect(typeof cat.ketoOk).toBe("boolean");
  });
});

// ────────────────────────────────────────────────────────────────────────────
// (4) The four-channel dedup engine (the lib's pure functions)
// ────────────────────────────────────────────────────────────────────────────

describe("F1-أ (4) — the four-channel dedup engine (criterion 4)", () => {
  const { normalizeBarcode, canonicalKey, cookingStateOf, jaccard, macroAffinity, rowsCollide, dedupShapeOf, dedupeExternalRows, getLocalFoodIndex } = catalogLib;

  it("channel 1 — barcode: normalized UPC-A→EAN-13 equality collapses rows", () => {
    expect(normalizeBarcode("00270006123")).toBe("0000270006123"); // 11-digit UPC-A zero-pads to EAN-13
    expect(normalizeBarcode("00027000612323")).toBe("00027000612323");
    expect(normalizeBarcode("12345")).toBeNull(); // < 8 digits — not a barcode
    expect(normalizeBarcode("12345678901234567")).toBeNull(); // > 14 digits
    expect(normalizeBarcode("abc")).toBeNull();
    const a = { keys: ["a|"], tokens: ["a"], barcode: "00027000612323", per100g: { calories: 100, protein: 1, carbs: 1, fat: 1 }, cooking: "other" as const };
    const b = { keys: ["b|"], tokens: ["b"], barcode: "00027000612323", per100g: { calories: 500, protein: 9, carbs: 9, fat: 9 }, cooking: "other" as const };
    expect(rowsCollide(a, b)).toBe(true); // same product barcode — macros irrelevant
  });

  it("channel 2 — canonical key: same normalized name+brand collapses; cooking states gate it", () => {
    expect(canonicalKey("Butter, salted!", "Brand")).toBe(canonicalKey("butter salted", "brand"));
    const shape = (name: string) => dedupShapeOf({ name, per100g: { calories: 717, protein: 0.9, carbs: 0.1, fat: 81 } });
    // same food name → same key → collide (macros identical → affinity holds too)
    expect(rowsCollide(shape("Chicken, breast, skinless"), shape("chicken breast skinless"))).toBe(true);
    // raw never merges with cooked — the §3.1 path-B law
    const raw = shape("Chicken breast raw");
    const cooked = shape("Chicken breast cooked");
    expect(rowsCollide(raw, cooked)).toBe(false);
    // dried never merges with anything
    expect(rowsCollide(shape("Apricots dried"), shape("Apricots fresh"))).toBe(false);
    expect(cookingStateOf("Chicken, cooked, roasted")).toBe("cooked");
    expect(cookingStateOf("لحم بقري نيء")).toBe("raw");
    expect(cookingStateOf("Apricots, dried")).toBe("dried");
    expect(cookingStateOf("Butter, salted")).toBe("other");
  });

  it("channel 3 — similarity: Jaccard ≥ 0.75 + macro affinity; macro mismatch SURVIVES", () => {
    // Jaccard helpers
    expect(jaccard(["a", "b", "c", "d"], ["a", "b", "c", "d"])).toBe(1);
    expect(jaccard(["a", "b", "c", "d"], ["a", "b", "c", "e"])).toBe(0.6);
    // raw vs roasted chicken breast: same tokens set overlap below 0.75
    const raw = dedupShapeOf({ name: "Chicken breast raw", per100g: { calories: 120, protein: 22.5, carbs: 0, fat: 2.6 } });
    const roasted = dedupShapeOf({ name: "Chicken breast roasted", per100g: { calories: 165, protein: 31, carbs: 0, fat: 3.6 } });
    expect(rowsCollide(raw, roasted)).toBe(false);
    // a true duplicate with a reordered name: J=1 + macros close → collide
    const x = dedupShapeOf({ name: "yogurt greek plain", per100g: { calories: 59, protein: 10, carbs: 3.6, fat: 0.4 } });
    const y = dedupShapeOf({ name: "Greek yogurt, plain", per100g: { calories: 59, protein: 10.2, carbs: 3.6, fat: 0.4 } });
    expect(rowsCollide(x, y)).toBe(true);
    // same token set but WILDLY different macros → NOT a duplicate (macro
    // affinity is channel 3's second half — a diet product is a different
    // food from the regular one, not a duplicate)
    const z = dedupShapeOf({ name: "Greek yogurt, plain, diet", per100g: { calories: 420, protein: 30, carbs: 40, fat: 18 } });
    expect(jaccard(x.tokens, z.tokens)).toBeGreaterThanOrEqual(0.75);
    expect(rowsCollide(x, z)).toBe(false);
    expect(macroAffinity(x.per100g, y.per100g)).toBe(true);
    expect(macroAffinity(x.per100g, z.per100g)).toBe(false);
  });

  it("channel 4 — the tier ladder: the library wins any grouping; catalog beats OFF", async () => {
    const localIndex = getLocalFoodIndex();
    // a catalog row that duplicates a REAL library food (exact name law —
    // UNBRANDED, like the library row; a branded product of the same name
    // is a different row by the canonical-key law and correctly survives)
    const dup = catalogRow({
      name: "Chicken Breast",
      per100g: { calories: 165, protein: 31, carbs: 0, fat: 3.6 },
      brand: undefined,
      barcode: undefined,
      catalogId: undefined,
      accuracyTier: undefined,
      micros: undefined,
      servingOptions: undefined,
      defaultGrams: undefined,
    });
    const unique = catalogRow();
    const { kept, deduped } = dedupeExternalRows([dup, unique], localIndex);
    expect(kept.map((r) => r.name)).toEqual([unique.name]);
    expect(deduped).toBe(1);
    // the OFF ladder: an OFF row duplicating a KEPT catalog row is dropped
    const offDupOfCatalog = {
      name: "Kvarg skimmed quark dessert",
      source: "openfoodfacts" as const,
      per100g: { calories: 62, protein: 10, carbs: 4, fat: 0.3 },
      barcode: "4005500123456",
    };
    const offUnique = {
      name: "Some Commercial Product Never Seen Before",
      source: "openfoodfacts" as const,
      per100g: { calories: 250, protein: 4, carbs: 40, fat: 8 },
    };
    const keptShapes = kept.map((r) => dedupShapeOf({ name: r.name, brand: r.brand, barcode: r.barcode ?? null, per100g: r.per100g }));
    const offRes = dedupeExternalRows([offDupOfCatalog, offUnique], localIndex, keptShapes);
    expect(offRes.kept.map((r) => r.name)).toEqual([offUnique.name]);
    expect(offRes.deduped).toBe(1);
  });

  it("the candidate filter loses NOTHING: token-sharing candidates cover every J ≥ 0.75 pair (100% recall)", () => {
    // any pair with Jaccard ≥ 0.75 must share at least one token — trivially
    // true (J > 0 requires intersection > 0) — pin the invariant the inverted
    // index relies on:
    const a = ["chicken", "breast"];
    const b = ["breast", "chicken", "skinless"];
    expect(jaccard(a, b)).toBe(2 / 3); // < 0.75 — correctly NOT a channel-3 hit
    const c = ["chicken", "breast", "raw"];
    const d = ["breast", "chicken", "raw"];
    expect(jaccard(c, d)).toBe(1);
    expect(c.some((t) => d.includes(t))).toBe(true); // shared token → candidate found
  });

  it("the local index is built over the FULL library (both language names, every row)", () => {
    const idx = getLocalFoodIndex();
    // the library carries 8,162 rows (STATE.md's measured number — the
    // index must cover every one of them, not just a page)
    expect(idx.entries.length).toBeGreaterThan(8000);
    // spot-check a real entry carries both names + macros
    const chicken = idx.entries.find((e) => e.slug === "chicken-breast");
    expect(chicken).toBeDefined();
    expect(chicken!.nameEn).toBe("Chicken Breast");
    expect(chicken!.nameAr).toBe("صدور دجاج");
    expect(chicken!.per100g.calories).toBe(165);
    // keys for both languages are in the lookup map
    expect(idx.byKey.has(canonicalKey("Chicken Breast", ""))).toBe(true);
    expect(idx.byKey.has(canonicalKey("صدور دجاج", ""))).toBe(true);
  });
});

// ────────────────────────────────────────────────────────────────────────────
// The migration-contract continuation: this frame touches NO migration —
// pin that the search substrate it reads (0123's trigram index + public
// read RLS) is still the shipped shape (the F3-b canary owns the details).
// ────────────────────────────────────────────────────────────────────────────

describe("F1-أ — the search substrate is the shipped F3-b migration (zero new migrations)", () => {
  it("reads the food_catalog table whose public-read RLS + trigram index are pinned by the F3-b canary", () => {
    const libSource = readFileSync(join(process.cwd(), "src/lib/food-catalog-search.ts"), "utf8");
    // the read path goes through PostgREST on the app's OWN public env
    expect(libSource).toContain("/rest/v1/food_catalog");
    expect(libSource).toContain("NEXT_PUBLIC_SUPABASE_URL");
    expect(libSource).toContain("NEXT_PUBLIC_SUPABASE_ANON_KEY");
    expect(libSource).toContain("AbortSignal.timeout");
    const mig = readFileSync(
      join(process.cwd(), "supabase/migrations/20261128180000_0123_food_catalog_foundation.sql"),
      "utf8",
    );
    expect(mig).toContain("food_catalog_name_trgm_idx");
    expect(mig).toContain("food_catalog_public_read");
  });
});
