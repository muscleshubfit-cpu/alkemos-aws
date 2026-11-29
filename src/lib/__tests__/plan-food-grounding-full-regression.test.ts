import { describe, it, expect } from "vitest";

import { FOODS } from "@/lib/foods";
import { findFoodForAIItem, groundItemToLibrary, normalizeFoodName } from "@/lib/plan-food-grounding";

/**
 * plan-food-grounding-full-regression.test.ts — the F3-د acceptance
 * criterion 2 («grounding يظل يحل كل اسم كان يحله قبل الدمج — اختبار
 * انحدار كامل» — docs/opencalory-integration-review-2026-11-28/
 * 04-PHASED-PLAN-AR.md §F3-د; owner order 2026-11-29).
 *
 * WHY THIS FILE EXISTS: F3-د records the library↔catalog merge map in
 * food_catalog_aliases (migration 0136) — the merge is LOGICAL (the
 * library's values stay canonical, the catalog table stays verbatim),
 * so grounding's resolution set CANNOT change. This canary proves it
 * exhaustively and FOREVER: the FULL sweep (every one of the 8,162
 * library rows, both language names) must keep resolving, and a
 * bilingual corpus of AI-style item names is pinned to its CURRENT
 * resolutions — any future change to the matcher or the library (the
 * F4-أ grounding extension is the planned next touch) that breaks a
 * resolution fails this suite loudly.
 *
 * The sweep is fast by construction: every library name hits the exact
 * normalized index (O(1) per lookup — the containment tiers never
 * run for exact names).
 */

describe("F3-د criterion 2 — FULL regression: every library name still resolves", () => {
  it("ALL 8,162 rows: nameEn resolves (non-null) — the exact-tier guarantee", () => {
    expect(FOODS.length).toBe(8162);
    const failures: string[] = [];
    for (const f of FOODS) {
      if (!f.nameEn) continue; // defensive — every row carries nameEn
      const hit = findFoodForAIItem(f.nameEn);
      if (!hit) failures.push(`nameEn unresolved: ${f.slug} «${f.nameEn}»`);
    }
    expect(failures, failures.slice(0, 5).join(" | ")).toEqual([]);
  });

  it("ALL rows with nameAr: the Arabic name resolves too", () => {
    const failures: string[] = [];
    for (const f of FOODS) {
      if (!f.nameAr) continue;
      const hit = findFoodForAIItem(f.nameAr);
      if (!hit) failures.push(`nameAr unresolved: ${f.slug} «${f.nameAr}»`);
    }
    expect(failures, failures.slice(0, 5).join(" | ")).toEqual([]);
  });

  it("the exact-tier resolution returns the FIRST row owning that normalized name (the deterministic anchor)", () => {
    // the exact index is first-wins per normalized name — pin that law
    // so the anchor identity is stable across frames. One pass builds
    // the first-owner map (O(n)); the sweep compares against it.
    const firstOwner = new Map<string, string>();
    for (const f of FOODS) {
      const k = normalizeFoodName(f.nameEn);
      if (k && !firstOwner.has(k)) firstOwner.set(k, f.slug);
    }
    const failures: string[] = [];
    for (const f of FOODS) {
      const hit = findFoodForAIItem(f.nameEn);
      if (!hit) continue;
      const k = normalizeFoodName(f.nameEn);
      if (normalizeFoodName(hit.nameEn) !== k) continue;
      const first = firstOwner.get(k);
      if (first && hit.slug !== first) {
        failures.push(`${f.slug} → ${hit.slug} (first owner is ${first})`);
      }
    }
    expect(failures, failures.slice(0, 5).join(" | ")).toEqual([]);
  });

  it("criterion 1's value law: the anchor's per-100g is the LIBRARY's own row (never source values)", () => {
    // grounding values come from the resolved library row itself — for
    // every row that resolves to its own first-owner row, the grounded
    // numbers ARE that row's numbers (× grams), by construction. Pin
    // the arithmetic on a measured sample plus the identity sweep:
    const chicken = findFoodForAIItem("Chicken Breast")!;
    const grounded = groundItemToLibrary({ food: "Chicken Breast", amount: "150 جم", calories: 600 });
    expect(grounded?.calories).toBe(Math.round(chicken.per100g.calories * 1.5));
    // identity sweep: the anchor for every exact name equals the first
    // owner's macros (already pinned above); here assert the resolver
    // carries the library row OBJECT (the values live in foods.ts).
    expect(chicken).toHaveProperty("per100g");
    expect(chicken).toHaveProperty("slug");
  });
});

describe("F3-د criterion 2 — the AI-item corpus pins (current resolutions, both languages)", () => {
  // Measured 2026-11-29 against the live matcher (the golden values of
  // this frame) — the corpus mixes exact hits, T1 specialization, T2
  // generalization, and the null case (no hallucinated anchoring).
  const pins: Array<[string, string | null]> = [
    // Arabic queries — the plan generator's real item names
    ["شوفان مطبوخ", "cereals-oats-regular-and-quick-unenriched-cooked-with-water-"],
    ["صدور دجاج مشوية", "chicken-breast"],
    ["أرز أبيض مطبوخ", "white-rice"],
    ["بيض مسلوق", "egg-whole-cooked-hard-boiled"],
    ["لبن زبادي يوناني", "greek-yogurt"],
    ["تونة معلبة في الماء", "tuna"],
    ["خبز أسمر", "whole-wheat-bread"],
    ["زيت زيتون", "olive-oil"],
    ["موز", "banana"],
    ["تفاح أحمر", "apples-raw-red-delicious-with-skin"],
    ["لبن رايب", "milk-buttermilk-fluid-whole"],
    ["فاصوليا خضراء", "beans-snap-green-raw"],
    ["جبن موزاريلا قليلة الدسم", "cheese-mozzarella-part-skim-milk"],
    // English queries
    ["Greek Yogurt", "greek-yogurt"],
    ["Brown Rice", "brown-rice"],
    ["Olive Oil", "olive-oil"],
    ["Whole Wheat Bread", "whole-wheat-bread"],
    ["Canned Tuna in Water", "tuna"],
    ["Chicken Breast", "chicken-breast"],
    ["Eggs", "eggs"],
    ["Oats", "oats"],
    ["Salmon", "salmon"],
    ["Sweet Potato", "sweet-potato"],
  ];

  it.each(pins)("%s → %s", (query, expectedSlug) => {
    const hit = findFoodForAIItem(query);
    expect(hit?.slug ?? null).toBe(expectedSlug);
  });

  it("the no-anchor cases stay null (no hallucinated anchoring, ever)", () => {
    expect(findFoodForAIItem("طبق خيالي غير موجود إطلاقاً xyz123")).toBeNull();
    expect(findFoodForAIItem("فريك مطبوخ")).toBeNull();
  });
});

describe("F3-د criterion 2 — grounding keeps its arithmetic contract after the merge record", () => {
  it("groundItemToLibrary: per-100g × grams with the 1-2000g bounds and the no-crash law", () => {
    const grounded = groundItemToLibrary({ food: "أرز أبيض مطبوخ", amount: "200 جم", calories: 999 });
    const rice = findFoodForAIItem("أرز أبيض مطبوخ")!;
    expect(grounded?.calories).toBe(Math.round(rice.per100g.calories * 2));
    // out-of-bounds grams never anchor
    expect(
      groundItemToLibrary({ food: "أرز أبيض مطبوخ", amount: "5000 جم", calories: 999 }),
    ).toBeNull();
    // total contract: never throws
    expect(() =>
      groundItemToLibrary({ food: "", amount: "", calories: 0 }),
    ).not.toThrow();
  });
});
