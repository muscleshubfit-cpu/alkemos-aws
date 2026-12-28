import { describe, it, expect } from "vitest";
import { FOODS, getRelatedFoods } from "@/lib/foods";
import type { Food } from "@/lib/foods-shared";

/**
 * RELATED-FOODS law canary (SEO-GEO-PHASE2 — SEO_GEO_AUDIT_2026-12
 * P1-5, 2026-12-28): every food page carries 8 same-category discovery
 * links (6-8 band), selected by a deterministic slug-keyed rotation so
 * inbound links distribute across the category instead of piling onto
 * the first array rows. Guards:
 *   1. DEPTH: 8 links on both curated and tail foods.
 *   2. CATEGORY-TIER: every link is same-category (the fill tier only
 *      exists for tiny pools — none in this dataset).
 *   3. NO SELF / NO DUPLICATES.
 *   4. DETERMINISM: same input → same output (ISR-safe, no random).
 *   5. ROTATION SPREADS: not every food links the same 8 rows.
 */

const tailFood = (): Food => {
  const f = FOODS.find((x) => (x.tags?.length ?? 0) === 0);
  if (!f) throw new Error("no tail food in dataset");
  return f;
};

const curatedFood = (): Food => {
  const f = FOODS.find((x) => (x.tags?.length ?? 0) > 0);
  if (!f) throw new Error("no curated food in dataset");
  return f;
};

describe("getRelatedFoods — the 8-link same-category law", () => {
  it("DEPTH: a tail food (no tags) gets 8 related links", () => {
    const related = getRelatedFoods(tailFood());
    expect(related.length).toBe(8);
  });

  it("DEPTH: a curated food (tagged) gets 8 related links", () => {
    const related = getRelatedFoods(curatedFood());
    expect(related.length).toBe(8);
  });

  it("CATEGORY-TIER: every link shares the food's category", () => {
    for (const food of [tailFood(), curatedFood()]) {
      for (const rel of getRelatedFoods(food)) {
        expect(rel.category).toBe(food.category);
      }
    }
  });

  it("NO SELF / NO DUPLICATES in the returned set", () => {
    for (const food of [tailFood(), curatedFood()]) {
      const related = getRelatedFoods(food);
      const slugs = related.map((r) => r.slug);
      expect(slugs).not.toContain(food.slug);
      expect(new Set(slugs).size).toBe(slugs.length);
    }
  });

  it("DETERMINISM: repeated calls return the identical list", () => {
    const food = tailFood();
    expect(getRelatedFoods(food)).toEqual(getRelatedFoods(food));
  });

  it("ROTATION SPREADS: same-category foods do not all link the same rows", () => {
    const cat = tailFood().category;
    const sample = FOODS.filter((f) => f.category === cat).slice(0, 12);
    const union = new Set<string>();
    for (const food of sample) {
      for (const rel of getRelatedFoods(food)) union.add(rel.slug);
    }
    // If every food linked the same 8 rows the union would be exactly 8.
    expect(union.size).toBeGreaterThan(8);
  });
});
