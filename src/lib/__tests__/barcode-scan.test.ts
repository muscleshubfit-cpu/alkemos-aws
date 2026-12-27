import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { NextRequest } from "next/server";

/**
 * barcode-scan.test.ts — F2-ب canary (openCalory integration review
 * Wave 3 item 1 «مسح الباركود» — owner order 2026-11-29 «نفّذ البند
 * التالي غير المنفذ حسب ترتيب الخطة المعتمدة في المستودع»).
 *
 * Pins the FIVE acceptance criteria of 04-PHASED-PLAN-AR.md §F2-ب:
 *
 *   (1) «تطبيع UPC-A→EAN-13 (نفس منطق المصدر)» — a 12-digit UPC-A is
 *       zero-padded to 13 digits BEFORE any rung looks, and the
 *       response carries the NORMALIZED code (never the raw form).
 *
 *   (2) «فحص خادمي للصيغة (8-14 رقمًا)» — anything that is not 8-14
 *       digits is an honest 400, never a lookup key; 8 and 14 digits
 *       are both legal.
 *
 *   (3) «HTTPS شرط الكاميرا» — the scanner component checks
 *       window.isSecureContext + mediaDevices BEFORE any camera
 *       request and keeps the manual-entry fallback always available
 *       (source-pinned structural law — jsdom has no camera).
 *
 *   (4) «منتج OFF ببيانات ناقصة → إكمال يدوي بواجهة HITL مصغرة +
 *       وسم طبقة الدقة» — an OFF product missing any of the four
 *       per-100g macros returns needsCompletion:true + accuracyTier:4;
 *       the diary compose banner routes it to the review-and-complete
 *       flow and the logged source becomes the member's own custom
 *       food (saved to food_custom on log — the data-layer law).
 *
 *   (5) «كاناري: مسح باركود حي لمنتج معروف يرجع الصف الصحيح» — the
 *       resolution ladder: the library-merge alias (tier 0) beats the
 *       catalog's own row for the same barcode; a catalog-only barcode
 *       returns the catalog row; an OFF-only barcode returns the live
 *       product row; nothing anywhere returns the honest empty page.
 *       (The LIVE proof — real PostgREST + real OFF — is the frame's
 *       local smoke battery, reported in the closure report §5.)
 *
 * Plus the frame's scope laws: the food_custom migration contract
 * (0137 shape + RLS + the food_logs source CHECK extension), the
 * migration-law objects in the same commit (INDEX row + heading bump +
 * probes row + types.ts), the html5-qrcode dependency, and constraint 5
 * (zero source-project reference on any user-facing surface).
 */

// ── the two PostgREST rungs: module-mocked (the F1-أ canary pattern —
// everything real EXCEPT the functions the route calls) ──
const ALIAS_ROWS = new Map<string, Array<{ legacy_id: string; canonical_id: string }>>();
const CATALOG_BARCODE_ROWS = new Map<string, Record<string, unknown>>();
vi.mock("@/lib/food-catalog-search", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/food-catalog-search")>();
  return {
    ...actual,
    lookupBarcodeAlias: vi.fn(async (barcode: string) => ALIAS_ROWS.get(barcode) ?? []),
    lookupCatalogBarcode: vi.fn(async (barcode: string) =>
      (CATALOG_BARCODE_ROWS.get(barcode) as Awaited<
        ReturnType<typeof actual.lookupCatalogBarcode>
      >) ?? null,
    ),
  };
});

import { FOODS } from "@/lib/foods";
import { normalizeBarcode } from "@/lib/food-catalog-search";
import {
  buildCustomInsert,
  customRowToSearchRow,
} from "@/lib/data/food-custom";
import type { FoodCustom } from "@/lib/supabase/types";

/** Minimal NextRequest shape the route actually reads: request.url. */
function req(url: string): NextRequest {
  return { url } as unknown as NextRequest;
}

async function getBody(pathAndQuery: string) {
  const mod = await import("@/app/api/food-search/route");
  const res = await mod.GET(req("http://localhost" + pathAndQuery));
  return { res, body: await res.json() };
}

// ── file contents (the migration-contract pins) ──
const read = (p: string) => readFileSync(join(process.cwd(), p), "utf8");
const MIGRATION_0137 = read(
  "supabase/migrations/20261129160000_0137_food_custom_barcode_foundation.sql",
);
const MIGRATION_0135 = read(
  "supabase/migrations/20261129080000_0135_food_logs_diary_foundation.sql",
);
const INDEX_MD = read("supabase/migrations/INDEX.md");
const PROBES_PY = read("scripts/db/migration_probes.py");
const TYPES_TS = read("src/lib/supabase/types.ts");
const SCANNER_TSX = read("src/components/foods/BarcodeScanner.tsx");
const DIARY_VIEW_TSX = read("src/components/views/DiaryView.tsx");
const ROUTE_TS = read("src/app/api/food-search/route.ts");
const PACKAGE_JSON = read("package.json");

// ── fixtures ──

/** A real library slug that exists in FOODS (verified below). */
const REAL_SLUG = "candies-hard";

/** A 12-digit UPC-A form of the candies barcode (0010700517227 minus
 * its leading zero — the RAW shape a US scanner delivers). */
const UPC_A_RAW = "010700517227";
const CANDIES_EAN13 = "0010700517227";

/** A catalog-only barcode (no alias row). */
const CATALOG_ONLY = "8000500225615";

/** An OFF-only barcode (both PostgREST rungs miss). */
const OFF_ONLY = "3017620422003";

beforeEach(() => {
  vi.resetModules();
  ALIAS_ROWS.clear();
  CATALOG_BARCODE_ROWS.clear();
  // The OFF rung is controlled everywhere (never a real network call
  // in a unit canary — the F1-ج law): default stub = honest not-found.
  global.fetch = vi.fn().mockImplementation(() =>
    Promise.resolve({ ok: true, json: async () => ({ status: 0 }) }),
  );
  ALIAS_ROWS.set(CANDIES_EAN13, [
    { legacy_id: CANDIES_EAN13, canonical_id: `alkemos:${REAL_SLUG}` },
  ]);
  CATALOG_BARCODE_ROWS.set(CANDIES_EAN13, {
    name: "Candies, Hard",
    source: "catalog",
    per100g: { calories: 394, protein: 0, carbs: 98, fat: 0.2 },
    catalogId: "usda:167990",
    accuracyTier: 3,
    barcode: CANDIES_EAN13,
  });
  CATALOG_BARCODE_ROWS.set(CATALOG_ONLY, {
    name: "Nutella Ferrero",
    source: "catalog",
    per100g: { calories: 539, protein: 6.3, carbs: 57.5, fat: 30.9 },
    catalogId: "off:8000500225615",
    accuracyTier: 4,
    barcode: CATALOG_ONLY,
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

// ────────────────────────────────────────────────────────────────────────────
// Criterion 1 — UPC-A → EAN-13 normalization (the shared law)
// ────────────────────────────────────────────────────────────────────────────

describe("F2-ب (1) — UPC-A→EAN-13 normalization (نفس منطق المصدر)", () => {
  it("normalizeBarcode: 12-digit UPC-A zero-pads to 13; 13/14 stay; anything else is null", () => {
    expect(normalizeBarcode("010700517227")).toBe("0010700517227"); // UPC-A → EAN-13
    expect(normalizeBarcode("3017620422003")).toBe("3017620422003"); // EAN-13 unchanged
    expect(normalizeBarcode("12345678")).toBe("0000012345678"); // EAN-8 → padded 13
    expect(normalizeBarcode("12345678901234")).toBe("12345678901234"); // 14 stays
    expect(normalizeBarcode("10700517a27")).toBeNull(); // letters — never a key
    expect(normalizeBarcode("1234567")).toBeNull(); // 7 digits
    expect(normalizeBarcode("123456789012345")).toBeNull(); // 15 digits
    expect(normalizeBarcode(null)).toBeNull();
  });

  it("the ROUTE normalizes BEFORE any rung looks: a raw UPC-A scan hits the rungs padded", async () => {
    const calls: string[] = [];
    const { lookupBarcodeAlias, lookupCatalogBarcode } = await import(
      "@/lib/food-catalog-search"
    );
    const aliasMock = vi.mocked(lookupBarcodeAlias);
    const catalogMock = vi.mocked(lookupCatalogBarcode);
    aliasMock.mockImplementation(async (b: string) => {
      calls.push(`alias:${b}`);
      return ALIAS_ROWS.get(b) ?? [];
    });
    catalogMock.mockImplementation(async (b: string) => {
      calls.push(`catalog:${b}`);
      return (CATALOG_BARCODE_ROWS.get(b) as never) ?? null;
    });

    const { res, body } = await getBody(`?barcode=${UPC_A_RAW}`);
    expect(res.status).toBe(200);
    // every rung saw the PADDED EAN-13 — exactly the two rung calls,
    // in ladder order, never the raw 12-digit form
    expect(calls).toEqual([`alias:${CANDIES_EAN13}`, `catalog:${CANDIES_EAN13}`]);
    // the response carries the NORMALIZED code
    expect(body.barcode).toBe(CANDIES_EAN13);
    expect(body.results[0].barcode).toBe(CANDIES_EAN13);
  });
});

// ────────────────────────────────────────────────────────────────────────────
// Criterion 2 — the server-side format check (8-14 digits)
// ────────────────────────────────────────────────────────────────────────────

describe("F2-ب (2) — فحص خادمي للصيغة (8-14 رقمًا)", () => {
  it.each([
    ["1234567", "7 digits — too short"],
    ["123456789012345", "15 digits — too long"],
    ["10700517a27", "letters mixed in"],
    ["0107-0051", "punctuation"],
  ])("%s → 400", async (code) => {
    const { res, body } = await getBody(`?barcode=${encodeURIComponent(code)}`);
    expect(res.status).toBe(400);
    expect(body.error).toContain("8 to 14 digits");
  });

  it("an EMPTY barcode param is not barcode mode (the historical text-mode contract)", async () => {
    // ?barcode= (explicitly empty) → the text path with its own empty-q
    // law: the historical { results: [] } 200 — never a barcode 400.
    const { res, body } = await getBody("?barcode=");
    expect(res.status).toBe(200);
    expect(body).toEqual({ results: [] });
  });

  it.each([
    ["12345678", "8 digits — the legal floor"],
    ["12345678901234", "14 digits — the legal ceiling"],
  ])("%s → 200 (legal shape, honest empty when unknown)", async (code) => {
    const { res, body } = await getBody(`?barcode=${code}`);
    expect(res.status).toBe(200);
    expect(body.results).toEqual([]);
    expect(body.count).toBe(0);
    // the honest empty page still carries the normalized code
    expect(typeof body.barcode).toBe("string");
  });

  it("the text mode is UNTOUCHED when the param is absent (the historical contract)", async () => {
    global.fetch = vi.fn().mockImplementation(() =>
      Promise.resolve({ ok: true, json: async () => ({ products: [] }) }),
    );
    const { res, body } = await getBody("?q=chicken&limit=3");
    expect(res.status).toBe(200);
    expect(Array.isArray(body.results)).toBe(true);
    expect(body.barcode).toBeUndefined(); // no additive field on text mode
  });
});

// ────────────────────────────────────────────────────────────────────────────
// Criterion 3 — HTTPS is the camera's gate; manual entry always available
// ────────────────────────────────────────────────────────────────────────────

describe("F2-ب (3) — HTTPS شرط الكاميرا + الإدخال اليدوي", () => {
  it("the scanner checks isSecureContext + mediaDevices BEFORE any camera request", () => {
    // the gate law, structurally pinned (jsdom has no camera — the
    // source pin is the honest canary for a browser-only behavior)
    expect(SCANNER_TSX).toContain("window.isSecureContext");
    expect(SCANNER_TSX).toContain("navigator.mediaDevices");
    expect(SCANNER_TSX).toMatch(
      /if \(!open \|\| !secure \|\| !hasCameraApi\) return;/,
    );
  });

  it("manual entry is ALWAYS rendered (the fallback is not an afterthought)", () => {
    expect(SCANNER_TSX).toContain("submitManual");
    // the manual path applies the SAME normalizeBarcode law client-side
    expect(SCANNER_TSX).toContain("normalizeBarcode(manual.trim())");
    // the insecure-context copy names HTTPS honestly
    expect(SCANNER_TSX).toMatch(/HTTPS|اتصالًا آمنًا/);
  });

  it("the camera is stopped on close/unmount (zero live streams — the F1-ج spirit)", () => {
    expect(SCANNER_TSX).toMatch(/return \(\) => void stopScanner\(\);/);
    expect(SCANNER_TSX).toContain("await s.stop();");
  });

  it("html5-qrcode loads LAZILY (never a static import — the bundle law)", () => {
    expect(SCANNER_TSX).toContain('await import("html5-qrcode")');
    expect(SCANNER_TSX).not.toMatch(/^import .*html5-qrcode/m);
  });
});

// ────────────────────────────────────────────────────────────────────────────
// Criterion 4 — OFF partial data → HITL completion + tier tagging
// ────────────────────────────────────────────────────────────────────────────

describe("F2-ب (4) — منتج OFF ببيانات ناقصة → إكمال يدوي + وسم طبقة الدقة", () => {
  /** An OFF product missing carbs + fat (the partial shape). */
  const offPartial = () =>
    vi.fn().mockImplementation(() =>
      Promise.resolve({
        ok: true,
        json: async () => ({
          status: 1,
          product: {
            product_name: "Juhayna Low Fat Milk",
            code: OFF_ONLY,
            brands: "Juhayna",
            nutriments: {
              "energy-kcal_100g": 46,
              "proteins_100g": 3.3,
              // carbohydrates_100g + fat_100g MISSING — the gap
            },
          },
        }),
      }),
    );

  it("a partial OFF product returns needsCompletion:true + accuracyTier:4 (the honest tags)", async () => {
    global.fetch = offPartial();
    const { res, body } = await getBody(`?barcode=${OFF_ONLY}`);
    expect(res.status).toBe(200);
    const row = body.results[0];
    expect(row.source).toBe("openfoodfacts");
    expect(row.needsCompletion).toBe(true);
    expect(row.accuracyTier).toBe(4);
    // the values the source DID carry ride along (prefill the HITL form)
    expect(row.per100g.calories).toBe(46);
    expect(row.per100g.protein).toBe(3.3);
    expect(row.name).toBe("Juhayna Low Fat Milk");
  });

  it("a COMPLETE OFF product carries NO needsCompletion (all four keys present)", async () => {
    global.fetch = vi.fn().mockImplementation(() =>
      Promise.resolve({
        ok: true,
        json: async () => ({
          status: 1,
          product: {
            product_name: "Full Product",
            code: OFF_ONLY,
            nutriments: {
              "energy-kcal_100g": 100,
              "proteins_100g": 5,
              "carbohydrates_100g": 10,
              "fat_100g": 3,
            },
          },
        }),
      }),
    );
    const { body } = await getBody(`?barcode=${OFF_ONLY}`);
    expect(body.results[0].needsCompletion).toBe(false);
    expect(body.results[0].accuracyTier).toBe(4);
  });

  it("the OFF product fetch rides the SAME hardened window + UA policy (F1-ج law)", async () => {
    const captured: Array<{ url: string; headers: Record<string, string> }> = [];
    global.fetch = vi.fn().mockImplementation((url: string, init?: RequestInit) => {
      captured.push({ url, headers: (init?.headers ?? {}) as Record<string, string> });
      return Promise.resolve({
        ok: true,
        json: async () => ({ status: 0 }),
      });
    });
    await getBody(`?barcode=${OFF_ONLY}`);
    expect(captured).toHaveLength(1);
    expect(captured[0].url).toBe(
      `https://world.openfoodfacts.org/api/v2/product/${OFF_ONLY}.json?fields=product_name,brands,nutriments,image_front_small_url,code`,
    );
    expect(captured[0].headers["User-Agent"]).toBe(
      "Alkemos/1.0 (https://alkemos.com; contact via site support)",
    );
  });

  it("zero pending timers when the OFF rung ends (the closed window)", async () => {
    vi.useFakeTimers();
    try {
      // an abortable-fetch mock: never settles on its own — only the
      // controller's deadline rejects it (exactly the closed window).
      global.fetch = vi.fn().mockImplementation(
        (_url: string, init?: RequestInit) =>
          new Promise((_resolve, reject) => {
            init?.signal?.addEventListener("abort", () =>
              reject(new DOMException("Aborted", "AbortError")),
            );
          }),
      );
      const mod = await import("@/app/api/food-search/route");
      const p = mod.GET(req(`http://localhost?barcode=${OFF_ONLY}`));
      // advance past the 2.5s closed window
      await vi.advanceTimersByTimeAsync(2600);
      const res = await p;
      const body = await res.json();
      expect(body.results).toEqual([]); // honest empty — never a hang
      expect(vi.getTimerCount()).toBe(0); // zero pending timers
    } finally {
      vi.useRealTimers();
    }
  });

  it("the diary banner routes needsCompletion to the review-and-complete flow (wiring pin)", () => {
    // the banner's three states exist in the view source
    expect(DIARY_VIEW_TSX).toContain("scanFlow");
    expect(DIARY_VIEW_TSX).toMatch(/راجع وأكمل القيم قبل التسجيل|review and complete the values/i);
    expect(DIARY_VIEW_TSX).toMatch(/لا يوجد منتج بهذا الرقم|No product found for this code/i);
    expect(DIARY_VIEW_TSX).toMatch(/تم التعرف على المنتج|Product recognized/i);
    // the tier tag rides the banner (criterion 4's وسم طبقة الدقة)
    expect(DIARY_VIEW_TSX).toContain("TIER_TEXT");
  });

  it("the data layer maps a saved custom row to the compose shape with tier 4 + source custom", () => {
    const row: FoodCustom = {
      id: "uuid-1",
      user_id: "user-1",
      barcode: OFF_ONLY,
      name: "Juhayna Low Fat Milk",
      name_ar: "لبن جهينة قليل الدسم",
      brand: "Juhayna",
      calories: 46,
      protein: 3.3,
      carbs: 5,
      fat: 1.5,
      // 0140: the saved fiber rides the row (NULL when no fiber data).
      fiber: null,
      created_at: "2026-11-29T10:00:00Z",
      updated_at: "2026-11-29T10:00:00Z",
    };
    const ar = customRowToSearchRow(row, true);
    expect(ar.name).toBe("لبن جهينة قليل الدسم");
    expect(ar.source).toBe("custom");
    expect(ar.barcode).toBe(OFF_ONLY);
    expect(ar.accuracyTier).toBe(4);
    const en = customRowToSearchRow(row, false);
    expect(en.name).toBe("Juhayna Low Fat Milk");
  });

  it("buildCustomInsert clamps hostile values honestly (no negatives, trimmed name)", () => {
    const ins = buildCustomInsert({
      user_id: "u1",
      barcode: OFF_ONLY,
      name: "  Milk  ",
      calories: -5,
      protein: 3,
      carbs: NaN,
      fat: 1,
    });
    expect(ins.name).toBe("Milk");
    expect(ins.calories).toBe(0);
    expect(ins.protein).toBe(3);
    expect(ins.carbs).toBe(0);
    expect(ins.fat).toBe(1);
  });
});

// ────────────────────────────────────────────────────────────────────────────
// Criterion 5 — the resolution ladder (a known barcode returns the RIGHT row)
// ────────────────────────────────────────────────────────────────────────────

describe("F2-ب (5) — كاناري السلم: مسح باركود معروف يرجع الصف الصحيح", () => {
  it("rung 1 — the library-merge alias WINS over the catalog's own row (tier 0 law)", async () => {
    const { body } = await getBody(`?barcode=${CANDIES_EAN13}`);
    expect(body.results).toHaveLength(1);
    const row = body.results[0];
    // the LIBRARY row (not the catalog's "Candies, Hard")
    expect(row.source).toBe("local");
    const lib = FOODS.find((f) => f.slug === REAL_SLUG);
    expect(lib).toBeDefined();
    expect(row.slug).toBe(REAL_SLUG);
    expect(row.name).toBe(lib!.nameEn);
    expect(row.barcode).toBe(CANDIES_EAN13);
    expect(body.localCount).toBe(1);
    expect(body.catalogCount).toBe(0);
  });

  it("rung 1 honors ?lang=ar (the library row's Arabic name)", async () => {
    const { body } = await getBody(`?barcode=${CANDIES_EAN13}&lang=ar`);
    const lib = FOODS.find((f) => f.slug === REAL_SLUG);
    expect(body.results[0].name).toBe(lib!.nameAr);
  });

  it("rung 2 — a catalog-only barcode returns the catalog row (full additive shape)", async () => {
    global.fetch = vi.fn(); // OFF must NEVER be called (rung 3 unreachable)
    const { body } = await getBody(`?barcode=${CATALOG_ONLY}`);
    expect(body.results).toHaveLength(1);
    const row = body.results[0];
    expect(row.source).toBe("catalog");
    expect(row.name).toBe("Nutella Ferrero");
    expect(row.catalogId).toBe("off:8000500225615");
    expect(row.barcode).toBe(CATALOG_ONLY);
    expect(body.catalogCount).toBe(1);
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it("rung 3 — an OFF-only barcode returns the live product row", async () => {
    global.fetch = vi.fn().mockImplementation(() =>
      Promise.resolve({
        ok: true,
        json: async () => ({
          status: 1,
          product: {
            product_name: "Nutella",
            code: OFF_ONLY,
            brands: "Ferrero",
            nutriments: {
              "energy-kcal_100g": 539,
              "proteins_100g": 6.3,
              "carbohydrates_100g": 57.5,
              "fat_100g": 30.9,
            },
          },
        }),
      }),
    );
    const { body } = await getBody(`?barcode=${OFF_ONLY}`);
    expect(body.results).toHaveLength(1);
    const row = body.results[0];
    expect(row.source).toBe("openfoodfacts");
    expect(row.name).toBe("Nutella");
    expect(row.brand).toBe("Ferrero");
    expect(row.needsCompletion).toBe(false);
    expect(body.offCount).toBe(1);
  });

  it("nothing anywhere → the honest empty page (the client offers custom creation)", async () => {
    global.fetch = vi.fn().mockImplementation(() =>
      Promise.resolve({ ok: true, json: async () => ({ status: 0 }) }),
    );
    const { body } = await getBody(`?barcode=4210000000000`);
    expect(body.results).toEqual([]);
    expect(body.count).toBe(0);
    expect(body.barcode).toBe("4210000000000");
  });

  it("an OFF transport failure is silent (never a 500 — the ladder's law)", async () => {
    global.fetch = vi.fn().mockImplementation(() => Promise.reject(new Error("network")));
    const { res, body } = await getBody(`?barcode=4210000000000`);
    expect(res.status).toBe(200);
    expect(body.results).toEqual([]);
  });

  it("the Server-Timing decomposition rides the barcode response (measurement surface)", async () => {
    const res = await (
      await import("@/app/api/food-search/route")
    ).GET(req(`http://localhost?barcode=${CATALOG_ONLY}`));
    const timing = res.headers.get("Server-Timing") || "";
    expect(timing).toContain("catalog;dur=");
    expect(timing).toContain("total;dur=");
    expect(timing).not.toContain("off;dur="); // rung 3 never ran
  });

  it("the barcode param REPLACES the text query (mutually exclusive modes)", async () => {
    const { body } = await getBody(`?q=nutella&barcode=${CATALOG_ONLY}`);
    // the barcode won: exactly the catalog row, no text results
    expect(body.results).toHaveLength(1);
    expect(body.results[0].name).toBe("Nutella Ferrero");
    expect(body.totalLocal).toBe(0);
  });
});

// ────────────────────────────────────────────────────────────────────────────
// The migration contract — 0137 + the migration-law objects in this commit
// ────────────────────────────────────────────────────────────────────────────

describe("F2-ب — the 0137 migration contract (food_custom + CHECK extension)", () => {
  it("food_custom carries the ownership/scan columns with honest guards", () => {
    expect(MIGRATION_0137).toMatch(
      /barcode text check \(barcode is null or barcode ~ '\^\[0-9\]\{8,14\}\$'\)/,
    );
    expect(MIGRATION_0137).toMatch(
      /user_id uuid not null references public\.profiles\(id\) on delete cascade/,
    );
    expect(MIGRATION_0137).toMatch(/calories real not null check \(calories >= 0\)/);
    expect(MIGRATION_0137).toMatch(/name text not null/);
  });

  it("RLS: the member's four owner policies + NO coach policy + anon revoked", () => {
    for (const p of [
      "food_custom_owner_select",
      "food_custom_owner_insert",
      "food_custom_owner_update",
      "food_custom_owner_delete",
    ]) {
      expect(MIGRATION_0137).toContain(`drop policy if exists ${p} on public.food_custom`);
    }
    expect(MIGRATION_0137).toMatch(
      /create policy food_custom_owner_insert on public\.food_custom\s+for insert to authenticated\s+with check \(auth\.uid\(\) = user_id\)/,
    );
    expect(MIGRATION_0137).toMatch(
      /create policy food_custom_owner_update on public\.food_custom\s+for update to authenticated\s+using \(auth\.uid\(\) = user_id\)\s+with check \(auth\.uid\(\) = user_id\)/,
    );
    // NO coach policy by design (the diary rows are the coach-visible truth)
    expect(MIGRATION_0137).not.toMatch(/is_coach_over/);
    // anon gets NOTHING
    expect(MIGRATION_0137).toMatch(/revoke all on public\.food_custom from anon/);
  });

  it("the upsert key is a FULL unique index (ON CONFLICT inferable; NULLS DISTINCT)", () => {
    expect(MIGRATION_0137).toMatch(
      /create unique index if not exists food_custom_user_barcode_uniq\s+on public\.food_custom \(user_id, barcode\);/,
    );
    expect(MIGRATION_0137).not.toMatch(/where barcode is not null/); // never partial
  });

  it("the food_logs source CHECK extends ADDITIVELY with 'custom' — 0135's file untouched", () => {
    expect(MIGRATION_0137).toMatch(
      /alter table public\.food_logs drop constraint if exists food_logs_source_check;/,
    );
    expect(MIGRATION_0137).toMatch(
      /check \(source in \('library', 'catalog', 'openfoodfacts', 'manual', 'custom'\)\)/,
    );
    // 0135's own file still carries the HISTORICAL four-value CHECK (unedited)
    expect(MIGRATION_0135).toMatch(
      /check \(source in \('library', 'catalog', 'openfoodfacts', 'manual'\)\)/,
    );
  });

  it("idempotent: every CREATE carries IF NOT EXISTS and the policy sweep runs first", () => {
    for (const kind of ["table", "index", "unique index"]) {
      const re = new RegExp(`create ${kind}(?! if not exists)`, "i");
      expect(MIGRATION_0137).not.toMatch(re);
    }
    expect(MIGRATION_0137).toMatch(/drop policy if exists \w+ on public\.food_custom/);
  });

  it("INDEX.md carries the 0137 row and the heading is bumped (the migration-law pin)", () => {
    expect(INDEX_MD).toContain("| 0137 |");
    expect(INDEX_MD).toContain("0137_food_custom_barcode_foundation.sql");
    // bumped 0137 → 0138 by the F2-ج meal-scan frame (2026-11-30), then
    // 0138 → 0139 by the F2-د label-scan frame (2026-11-30, Wave 4), then
    // 0139 → 0140 by the F2-د review-fixes frame (Phase 554, 2026-11-30 —
    // the food_custom fiber column), then 0140 → 0141 by the same frame's
    // clean-stack guard (the 0111/0113 precedent — run #49 evidence): the
    // pin exists to force exactly this same-commit update.
    expect(INDEX_MD).toMatch(/الترقيم 0001 → 0153/); // bumped 0152→0153 by MIGRATION-GATE-57014 STABILITY (2026-12-27) — same-commit law
  });

  it("the probe registry carries the strong 0137 row (structural — the born-empty posture)", () => {
    expect(PROBES_PY).toContain('"20261129160000_0137_food_custom_barcode_foundation.sql"');
    expect(PROBES_PY).toContain('"0137 FOOD-CUSTOM-BARCODE-FOUNDATION"');
    expect(PROBES_PY).toMatch(/"table": "food_custom"/);
  });

  it("types.ts carries food_custom + the extended source union + the row export", () => {
    expect(TYPES_TS).toContain("food_custom: {");
    expect(TYPES_TS).toContain(
      '"library" | "catalog" | "openfoodfacts" | "manual" | "custom"',
    );
    expect(TYPES_TS).toContain(
      'export type FoodCustom = Database["public"]["Tables"]["food_custom"]["Row"]',
    );
  });
});

// ────────────────────────────────────────────────────────────────────────────
// The dependency + constraint 5 (zero source-project reference)
// ────────────────────────────────────────────────────────────────────────────

describe("F2-ب — the html5-qrcode dependency + constraint 5", () => {
  it("html5-qrcode is a declared dependency", () => {
    expect(PACKAGE_JSON).toMatch(/"html5-qrcode": "\^2\.\d+\.\d+"/);
  });

  it("ZERO source-project reference on any user-facing surface (constraint 5)", () => {
    // the USER-FACING surfaces: the scanner component + the diary view
    // (their strings render in the browser). The API route's comments
    // are internal repo files — the law's explicit exception (0135's
    // canary checked VIEW + PAGE, the same posture).
    for (const [name, src] of [
      ["scanner", SCANNER_TSX],
      ["diary view", DIARY_VIEW_TSX],
    ] as const) {
      expect(src.toLowerCase()).not.toContain("opencalory");
    }
  });

  it("the manual-entry + banner strings are bilingual (the DiaryView law)", () => {
    // every user-facing string an isAr ternary — spot pins
    expect(SCANNER_TSX).toMatch(/isAr \? "مسح الباركود" : "Scan a barcode"/);
    expect(DIARY_VIEW_TSX).toMatch(/"صنفك" : "Your food"/);
  });
});
