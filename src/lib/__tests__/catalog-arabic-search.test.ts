/**
 * catalog-arabic-search.test.ts — the FOODS-LIBRARY-COMPLETION canary
 * (2026-12-09): pins the Arabic-script catalog matching law + the by-id
 * detail read + the pack-core detail resolver.
 *
 * THE LAWS PINNED:
 *   1. Arabic-script tokens match the curated pack rows' `aliases` column
 *      (where the Egypt/Arab pack lands its Arabic names) — scoped to the
 *      curated source subset (bounded scan, zero recall loss: no other row
 *      carries an Arabic alias). Latin queries stay byte-identical to the
 *      historical predicate.
 *   2. An Arabic query under a NON-curated source filter is honestly empty
 *      (never a scan).
 *   3. getCatalogFoodById validates the id shape (never a wildcard), maps
 *      the row (source + aliases + fiber additive), silent-fails to null.
 *   4. getCatalogFoodPageData resolves the eg: family OFFLINE from the pack
 *      cores (no fetch at all) with the Arabic name, the computed values and
 *      the authored recipe; batch-2 rows resolve with their batch marker.
 */
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  arabicTokenVariants,
  browseFoodCatalog,
  catalogTokenPredicatePart,
  catalogQueryPredicates,
  getCatalogFoodById,
  isValidCatalogId,
  searchFoodCatalog,
  tokenHasArabicScript,
} from "../food-catalog-search";
import { getCatalogFoodPageData, EGYPT_PACK_SOURCE } from "../catalog-food-detail";

const SUPA_URL = "https://stub.supabase.co";

function stubEnv() {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", SUPA_URL);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "test-anon-key");
}

function makeFetchCapture() {
  const calls: string[] = [];
  const fn = vi.fn(async (input: unknown) => {
    calls.push(String(input));
    return {
      ok: true,
      status: 200,
      headers: new Headers({ "content-range": "0-1/2" }),
      json: async () => [
        {
          id: "eg:koshari",
          barcode: null,
          source: "curated_egypt-arab-foods",
          accuracy_tier: 1,
          name: "Koshari (Egyptian rice-lentil-pasta)",
          brand: null,
          basis: "per100g",
          serving_size: 350,
          serving_unit: "plate",
          serving_weight_grams: 350,
          calories: 156,
          protein: 5,
          carbs: 25.1,
          fat: 4,
          fiber: 3.6,
          micronutrients_json: '{"sodiumMg":3}',
          serving_options_json: '[{"id":"plate","label":"plate (350g)","unit":"plate","grams":350,"defaultAmount":1}]',
          search_rank: 109,
          region: "EG",
          category: "Egyptian Dishes",
          aliases: "كشري",
        },
      ],
    } as unknown as Response;
  });
  return { fn, calls };
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("the Arabic-script token law (the shared predicate)", () => {
  it("detects Arabic-script tokens", () => {
    expect(tokenHasArabicScript("كشري")).toBe(true);
    expect(tokenHasArabicScript("ملوخية")).toBe(true);
    expect(tokenHasArabicScript("koshari")).toBe(false);
    expect(tokenHasArabicScript("rice")).toBe(false);
  });

  it("Latin tokens keep the historical predicate; Arabic tokens OR name+aliases across variants", () => {
    expect(catalogTokenPredicatePart("rice")).toBe("name.ilike.*rice*");
    // FOODS-LIBRARY-VISIBILITY (2026-12-10): an Arabic token with no
    // expandable shape keeps the exact historical predicate.
    expect(catalogTokenPredicatePart("ملح")).toBe(
      "or(name.ilike.*ملح*,aliases.ilike.*ملح*)",
    );
    // A token with ي expands to its ى twin (both directions) — the
    // variants ride the SAME or(...) form, name + aliases each.
    expect(catalogTokenPredicatePart("كشري")).toBe(
      "or(name.ilike.*كشري*,aliases.ilike.*كشري*,name.ilike.*كشرى*,aliases.ilike.*كشرى*)",
    );
  });

  it("arabicTokenVariants — the query-side orthographic expansion (no fabricated data)", () => {
    // The definite article: BOTH forms stay (a name legitimately
    // carrying «ال» still matches; the stripped form finds «كشري»).
    expect(arabicTokenVariants("الكشري")).toContain("كشري");
    expect(arabicTokenVariants("الكشري")).toContain("الكشري");
    // ة ↔ ه — «ملوخيه» (heh) reaches the stored «ملوخية» (teh-marbuta).
    expect(arabicTokenVariants("ملوخيه")).toContain("ملوخية");
    expect(arabicTokenVariants("ملوخية")).toContain("ملوخيه");
    // COMPOSED: ال-strip + ه→ة together — «الملوخيه» reaches «ملوخية».
    expect(arabicTokenVariants("الملوخيه")).toContain("ملوخية");
    // Bare alef reaches the authored hamza spellings «أرز»/«إسكندراني»
    // (first-occurrence for the multi-alef word — never «أسكندرأني»).
    expect(arabicTokenVariants("ارز")).toContain("أرز");
    expect(arabicTokenVariants("اسكندراني")).toContain("إسكندراني");
    expect(arabicTokenVariants("اسكندراني")).not.toContain("أسكندرأني");
    // ى ↔ ي — «مربي» reaches the stored «مربى».
    expect(arabicTokenVariants("مربي")).toContain("مربى");
    // Diacritics are stripped before anything else.
    expect(arabicTokenVariants("كُشَرِي")).toContain("كشري");
    // Bounded: never more than the cap.
    expect(arabicTokenVariants("ااية", 3).length).toBeLessThanOrEqual(3);
  });

  it("catalogQueryPredicates — the shared variant budget bounds the URL", () => {
    // A real 2-token query: every token's predicate present, ANDed by
    // the caller; Latin tokens untouched.
    const parts = catalogQueryPredicates(["كشري", "مصري"]);
    expect(parts).toHaveLength(2);
    expect(parts[0]).toContain("كشري");
    expect(parts[1]).toContain("مصري");
    // A pathological all-Arabic 12-token query stays bounded: the
    // budget caps the TOTAL extra variants, so the assembled predicate
    // can never explode into a gateway-refusing URL.
    const junk = Array.from({ length: 12 }, (_, i) => `كلمه${i}ة`);
    const junkParts = catalogQueryPredicates(junk);
    expect(junkParts).toHaveLength(12);
    const totalVariants = junkParts.join("").split("ilike.").length - 1;
    expect(totalVariants).toBeLessThanOrEqual((18 + 12) * 2);
  });

  it("isValidCatalogId accepts the real id shapes and refuses everything else", () => {
    expect(isValidCatalogId("eg:koshari")).toBe(true);
    expect(isValidCatalogId("usda:2708403")).toBe(true);
    expect(isValidCatalogId("cnf:3358")).toBe(true);
    expect(isValidCatalogId("curated:global-chicken-shawarma-wrap")).toBe(true);
    expect(isValidCatalogId("eg:")).toBe(false);
    expect(isValidCatalogId("*")).toBe(false);
    expect(isValidCatalogId("food_catalog")).toBe(false);
    expect(isValidCatalogId("x".repeat(500))).toBe(false);
  });
});

describe("searchFoodCatalog — the Arabic half (aliases + curated scoping)", () => {
  it("an Arabic query builds the aliases OR predicate scoped to the curated sources", async () => {
    stubEnv();
    const { fn, calls } = makeFetchCapture();
    vi.stubGlobal("fetch", fn);
    const rows = await searchFoodCatalog("كشري", { limit: 5 });
    expect(rows).toHaveLength(1);
    const url = decodeURIComponent(calls[0]);
    expect(url).toContain("aliases.ilike.");
    // FOODS-LIBRARY-VISIBILITY (2026-12-10): the variant law — the
    // as-typed pattern AND the ى twin both ride the or(...).
    expect(url).toContain(
      "or(name.ilike.*كشري*,aliases.ilike.*كشري*,name.ilike.*كشرى*,aliases.ilike.*كشرى*)",
    );
    expect(url).toContain("source=in.");
    expect(url).toContain("curated_egypt-arab-foods");
    // the row carries fiber additively
    expect(rows[0].fiber).toBe(3.6);
    expect(rows[0].catalogId).toBe("eg:koshari");
  });

  it("a Latin query keeps the historical single-token URL byte-identical", async () => {
    stubEnv();
    const { fn, calls } = makeFetchCapture();
    vi.stubGlobal("fetch", fn);
    await searchFoodCatalog("rice", { limit: 5 });
    const url = decodeURIComponent(calls[0]);
    expect(url).toContain("name=ilike.*rice*");
    expect(url).not.toContain("aliases.ilike");
    expect(url).not.toContain("source=in.");
  });
});

describe("browseFoodCatalog — the Arabic half", () => {
  it("an Arabic query under a NON-Arabic-capable source filter is honestly empty (no scan)", async () => {
    stubEnv();
    const { fn, calls } = makeFetchCapture();
    vi.stubGlobal("fetch", fn);
    const result = await browseFoodCatalog({ q: "كشري", sourceGroup: "usda" });
    expect(result.failed).toBe(false);
    expect(result.rows).toHaveLength(0);
    expect(result.total).toBe(0);
    expect(fn).not.toHaveBeenCalled();
    expect(calls).toHaveLength(0);
  });

  it("an Arabic query with no source filter scopes to the curated subset + aliases", async () => {
    stubEnv();
    const { fn, calls } = makeFetchCapture();
    vi.stubGlobal("fetch", fn);
    const result = await browseFoodCatalog({ q: "كشري" });
    expect(result.failed).toBe(false);
    const url = decodeURIComponent(calls[0]);
    expect(url).toContain("aliases.ilike.");
    expect(url).toContain("curated_egypt-arab-foods");
    // the browse row carries the Arabic-name aliases for display
    expect(result.rows[0].aliases).toEqual(["كشري"]);
  });

  it("FOODS-LIBRARY-VISIBILITY: the dedicated egypt-arab group resolves and searches in Arabic (the Egypt/Arab tab's read path)", async () => {
    stubEnv();
    const { fn, calls } = makeFetchCapture();
    vi.stubGlobal("fetch", fn);
    const result = await browseFoodCatalog({
      q: "الكشري",
      sourceGroup: "egypt-arab",
    });
    expect(result.failed).toBe(false);
    const url = decodeURIComponent(calls[0]);
    // FIXED to the pack's single source value — the tab's law.
    expect(url).toContain(
      'source=in.("curated_egypt-arab-foods")',
    );
    // Arabic works under the group (the pack rows carry the aliases) —
    // and the definite-article variant rides the predicate.
    expect(url).toContain("aliases.ilike.*كشري*");
  });

  it("a Latin query keeps the historical predicate (no aliases, no source scoping)", async () => {
    stubEnv();
    const { fn, calls } = makeFetchCapture();
    vi.stubGlobal("fetch", fn);
    await browseFoodCatalog({ q: "rice" });
    const url = decodeURIComponent(calls[0]);
    expect(url).toContain("name.ilike.*rice*");
    expect(url).not.toContain("aliases.ilike");
  });
});

describe("getCatalogFoodById — the by-id detail read", () => {
  it("refuses invalid ids without any fetch", async () => {
    stubEnv();
    const { fn } = makeFetchCapture();
    vi.stubGlobal("fetch", fn);
    expect(await getCatalogFoodById("*")).toBeNull();
    expect(await getCatalogFoodById("eg:")).toBeNull();
    expect(fn).not.toHaveBeenCalled();
  });

  it("maps the row: source + aliases + fiber + category", async () => {
    stubEnv();
    const { fn } = makeFetchCapture();
    vi.stubGlobal("fetch", fn);
    const row = await getCatalogFoodById("eg:koshari");
    expect(row).not.toBeNull();
    expect(row!.sourceCode).toBe("curated_egypt-arab-foods");
    expect(row!.aliases).toEqual(["كشري"]);
    expect(row!.category).toBe("Egyptian Dishes");
    expect(row!.fiber).toBe(3.6);
    expect(row!.per100g.calories).toBe(156);
  });

  it("silent-fails to null on a failed read (the honest-404 law)", async () => {
    stubEnv();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({ ok: false, status: 502 }) as unknown as Response),
    );
    expect(await getCatalogFoodById("usda:2708403")).toBeNull();
  });
});

describe("getCatalogFoodPageData — the pack-core offline resolution", () => {
  it("resolves an eg: row OFFLINE (zero fetch) with the Arabic name + values — decoding the URL-encoded param", async () => {
    stubEnv();
    const { fn } = makeFetchCapture();
    vi.stubGlobal("fetch", fn);
    // the URL-encoded form Next hands the page (eg%3Akoshari) resolves too
    const food = await getCatalogFoodPageData("eg%3Akoshari");
    expect(food).not.toBeNull();
    expect(food!.fromPackCore).toBe(true);
    expect(food!.isEgyptPack).toBe(true);
    expect(food!.id).toBe("eg:koshari");
    expect(food!.sourceCode).toBe(EGYPT_PACK_SOURCE);
    expect(food!.arabicName).toBe("كشري");
    expect(food!.fiber).toBe(3.6);
    expect(food!.sourceGroupId).toBe("curated");
    const foodRaw = await getCatalogFoodPageData("eg:koshari");
    expect(foodRaw!.per100g).toEqual({ calories: 156, protein: 5, carbs: 25.1, fat: 4 });
    // double-encoding fails the id validator (honest 404)
    expect(await getCatalogFoodPageData("eg%253Akoshari")).toBeNull();
    expect(fn).not.toHaveBeenCalled();
  });

  it("resolves a batch-2 recipe row with its recipe + batch marker", async () => {
    stubEnv();
    const { fn } = makeFetchCapture();
    vi.stubGlobal("fetch", fn);
    const food = await getCatalogFoodPageData("eg:taameya-sandwich");
    expect(food).not.toBeNull();
    expect(food!.recipe).toBeDefined();
    expect(food!.recipe!.length).toBe(9);
    expect(food!.sourceKind).toContain("authored_recipe");
    expect(food!.sourceKind).toContain("batch 2");
    expect(food!.evidence).toContain("9 ingredients");
  });

  it("resolves a non-eg row through the live lens", async () => {
    stubEnv();
    const { fn } = makeFetchCapture();
    vi.stubGlobal("fetch", fn);
    const food = await getCatalogFoodPageData("eg:koshari".replace("eg:", "usda:"));
    expect(food).not.toBeNull();
    expect(food!.fromPackCore).toBe(false);
    expect(food!.isEgyptPack).toBe(false);
    // the stub returns source curated_*; group resolution follows the ROW
    expect(food!.sourceGroupId).toBe("curated");
  });

  it("refuses an unknown eg: id offline (honest null)", async () => {
    stubEnv();
    const { fn } = makeFetchCapture();
    vi.stubGlobal("fetch", fn);
    const food = await getCatalogFoodPageData("eg:not-a-real-row");
    expect(food).toBeNull();
    expect(fn).not.toHaveBeenCalled();
  });
});
