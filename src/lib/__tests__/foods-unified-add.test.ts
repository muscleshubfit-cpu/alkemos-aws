// foods-unified-add.test.ts — FOODS-UNIFY-INPLACE-ADD (2026-12-11, owner
// order «نفّذ مراجعة تصحيحية لتجربة إضافة الأطعمة» item 6): BEHAVIORAL
// tests for the ONE mapping module behind the unified in-place add
// (src/lib/foods-add-shared.ts) — the previous fix's gap was structural
// (the panel hardcoded source "catalog" + row.catalogId), so these tests
// exercise the three mappers against REAL data shapes and pin the
// source-of-truth conventions the writes freeze:
//   • diary provenance: "local" rows freeze as "library" (the 0135 CHECK
//     + the diary pick()'s own mapping), catalog rows as "catalog";
//   • planner provenance: "local" | "catalog" (the MealItem shape);
//   • the curated mapping mirrors the /api/catalog-foods?slug= pick()
//     contract EXACTLY (verified against the route): name localized by
//     UI language, the documented serving as the one "portion" option
//     (grams = the food's own defaultGrams), fiber + sugar from the data.
import { describe, expect, it } from "vitest";
import {
  catalogApiRowToAddRow,
  catalogDetailToAddRow,
  curatedFoodToAddRow,
  type InPlaceAddRow,
} from "../foods-add-shared";
import { getFoodBySlug, FOODS } from "../foods";

const banana = getFoodBySlug("banana");
// a real curated food with a household serving + fiber + sugar
if (!banana) throw new Error("fixture food banana missing");

describe("the unified add row — the diary/planner provenance pair", () => {
  it("the diary source VALUE follows the frozen-provenance law: local rows map to \"library\", catalog rows stay \"catalog\"", () => {
    // the panel's own expression, exercised on both row kinds:
    const local: InPlaceAddRow = curatedFoodToAddRow(banana!, "en");
    const catalog: InPlaceAddRow = catalogDetailToAddRow({
      id: "eg:canola-oil",
      name: "Canola oil",
      per100g: { calories: 884, protein: 0, carbs: 0, fat: 100 },
    });
    const diarySource = (r: InPlaceAddRow) =>
      r.source === "local" ? "library" : "catalog";
    expect(diarySource(local)).toBe("library");
    expect(diarySource(catalog)).toBe("catalog");
    // the planner's source follows the MealItem shape unchanged:
    expect(local.source).toBe("local");
    expect(catalog.source).toBe("catalog");
  });
});

describe("curatedFoodToAddRow — the ORIGINAL library's mapping (the pick() contract)", () => {
  it("localizes the name by UI language and freezes the Arabic name + the slug", () => {
    const en = curatedFoodToAddRow(banana!, "en");
    const ar = curatedFoodToAddRow(banana!, "ar");
    expect(en.name).toBe(banana!.nameEn);
    expect(ar.name).toBe(banana!.nameAr);
    expect(en.nameAr).toBe(banana!.nameAr);
    expect(ar.nameAr).toBe(banana!.nameAr);
    expect(en.source).toBe("local");
    expect(en.sourceId).toBe(banana!.slug);
  });

  it("carries the nutrition data untouched: per-100g quartet + fiber + sugar", () => {
    const row = curatedFoodToAddRow(banana!, "en");
    expect(row.per100g).toEqual({
      calories: banana!.per100g.calories,
      protein: banana!.per100g.protein,
      carbs: banana!.per100g.carbs,
      fat: banana!.per100g.fat,
    });
    expect(row.fiber).toBe(banana!.per100g.fiber);
    expect(row.sugar).toBe(banana!.per100g.sugar);
  });

  it("the DOCUMENTED serving rides as the one portion option — its grams are the food's own defaultGrams (TOOL-SERVING-TRUTH, never a 100)", () => {
    for (const lang of ["en", "ar"] as const) {
      const row = curatedFoodToAddRow(banana!, lang);
      expect(row.defaultGrams).toBe(banana!.defaultGrams);
      expect(row.servingOptions).toHaveLength(1);
      const s = row.servingOptions![0];
      expect(s.id).toBe("portion");
      expect(s.grams).toBe(banana!.defaultGrams);
      expect(s.defaultAmount).toBe(1);
      expect(s.label).toBe(lang === "ar" ? banana!.defaultServingAr : banana!.defaultServingEn);
      expect(s.unit).toBe(lang === "ar" ? "حصة" : "portion");
    }
  });

  it("maps EVERY real curated food without inventing anything (the full-array sweep)", () => {
    for (const food of FOODS) {
      const row = curatedFoodToAddRow(food, "en");
      expect(row.sourceId, food.slug).toBe(food.slug);
      expect(row.defaultGrams).toBe(food.defaultGrams);
      expect(row.fiber).toBe(food.per100g.fiber);
      expect(row.sugar).toBe(food.per100g.sugar);
      // no serving option's grams may differ from the food's documented
      // serving weight:
      for (const s of row.servingOptions ?? []) {
        expect(s.grams, food.slug).toBe(food.defaultGrams);
      }
    }
  });
});

describe("catalogApiRowToAddRow — the catalog tabs' mapping", () => {
  it("picks the Arabic alias for name_ar and the catalog id for sourceId", () => {
    const row = catalogApiRowToAddRow({
      name: "Canola oil",
      catalogId: "eg:canola-oil",
      aliases: ["زيت الكانولا", "Canola"],
      per100g: { calories: 884, protein: 0, carbs: 0, fat: 100 },
      fiber: 0,
      defaultGrams: 14,
      servingOptions: [
        { id: "tbsp", label: "tbsp", unit: "tbsp", grams: 14, defaultAmount: 1 },
      ],
    });
    expect(row.nameAr).toBe("زيت الكانولا");
    expect(row.source).toBe("catalog");
    expect(row.sourceId).toBe("eg:canola-oil");
    expect(row.name).toBe("Canola oil");
    expect(row.defaultGrams).toBe(14);
    expect(row.servingOptions?.[0].grams).toBe(14);
  });

  it("absent means absent: no aliases → no nameAr; no documented serving → no defaultGrams", () => {
    const row = catalogApiRowToAddRow({
      name: "Some product",
      per100g: { calories: 10, protein: 1, carbs: 2, fat: 3 },
    });
    expect(row.nameAr).toBeNull();
    expect(row.sourceId).toBeNull();
    expect(row.defaultGrams).toBeUndefined();
    expect(row.servingOptions).toBeUndefined();
  });
});

describe("catalogDetailToAddRow — the catalog detail page's mapping", () => {
  it("carries the record's id, the Arabic name, micros, barcode and the documented serving", () => {
    const row = catalogDetailToAddRow({
      id: "eg:koshari",
      name: "Koshari",
      arabicName: "كشري",
      per100g: { calories: 180, protein: 6, carbs: 30, fat: 3 },
      fiber: 2.4,
      micros: { sodiumMg: 300 },
      barcode: "1234567890",
      defaultGrams: 250,
      servingOptions: [
        { id: "plate", label: "plate", unit: "plate", grams: 250, defaultAmount: 1 },
      ],
    });
    expect(row.source).toBe("catalog");
    expect(row.sourceId).toBe("eg:koshari");
    expect(row.nameAr).toBe("كشري");
    expect(row.micros).toEqual({ sodiumMg: 300 });
    expect(row.barcode).toBe("1234567890");
    expect(row.defaultGrams).toBe(250);
    expect(row.fiber).toBe(2.4);
  });

  it("null servingOptions/micros stay absent (never invented)", () => {
    const row = catalogDetailToAddRow({
      id: "x",
      name: "X",
      per100g: { calories: 1, protein: 1, carbs: 1, fat: 1 },
      servingOptions: null,
      micros: null,
    });
    expect(row.servingOptions).toBeUndefined();
    expect(row.micros).toBeUndefined();
  });
});
