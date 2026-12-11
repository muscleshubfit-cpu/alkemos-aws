import { describe, expect, it } from "vitest";

import {
  formatAgentSearchMarkdown,
  getDietPlanCatalog,
  getFood,
  getMemberships,
  getPrograms,
  getTools,
  searchAll,
  searchExercises,
  searchFoods,
  validQuery,
} from "@/lib/agent-search";

/**
 * AGENT-READINESS (Phase 576) — behavioral tests for the read-only agent
 * search layer. Laws pinned here:
 *   - bilingual matching (English AND Arabic queries hit the same rows)
 *   - nutrition numbers come from the Food row itself (per-100g truth)
 *   - membership prices come from the live memberships module (never
 *     invented) — TOOL-SERVING-TRUTH for agents
 *   - every result carries BOTH URL variants (en + ar)
 */

describe("agent-search — food search", () => {
  it("finds a food by English name with per-100g row values", () => {
    const rows = searchFoods("chicken breast", 5);
    expect(rows.length).toBeGreaterThan(0);
    const first = rows[0];
    expect(first.nameEn.toLowerCase()).toContain("chicken");
    // TOOL-SERVING-TRUTH: the row's own per-100g reference values.
    expect(first.per100g.calories).toBeGreaterThan(50);
    expect(first.per100g.protein).toBeGreaterThan(0);
    expect(first.urlEn).toContain("/foods/");
    expect(first.urlAr).toContain("/ar/foods/");
  });

  it("finds the same food by Arabic name (bilingual law)", () => {
    const rows = searchFoods("صدور الدجاج", 5);
    expect(rows.length).toBeGreaterThan(0);
    expect(rows[0].nameAr).toContain("دجاج");
    expect(rows[0].urlAr).toContain("/ar/foods/");
  });

  it("respects the limit", () => {
    expect(searchFoods("a", 2).length).toBeLessThanOrEqual(2);
  });

  it("returns [] for empty/noise queries", () => {
    expect(searchFoods("")).toEqual([]);
    expect(searchFoods("zzzzqqqq")).toEqual([]);
  });

  it("getFood resolves a known slug and returns null for junk", () => {
    const chicken = searchFoods("chicken breast", 1)[0];
    const row = getFood(chicken.slug);
    expect(row?.slug).toBe(chicken.slug);
    expect(row?.per100g.calories).toBe(chicken.per100g.calories);
    expect(getFood("this-slug-does-not-exist-xyz")).toBeNull();
  });
});

describe("agent-search — exercise search", () => {
  it("finds exercises by English name with bilingual labels", () => {
    const rows = searchExercises("squat", 5);
    expect(rows.length).toBeGreaterThan(0);
    expect(rows[0].nameEn.toLowerCase()).toContain("squat");
    expect(rows[0].categoryEn.length).toBeGreaterThan(0);
    expect(rows[0].categoryAr.length).toBeGreaterThan(0);
    expect(rows[0].urlEn).toContain("/exercises/");
    expect(rows[0].urlAr).toContain("/ar/exercises/");
  });
});

describe("agent-search — catalog projections (source-of-truth laws)", () => {
  it("memberships: the 4 tiers with the module's own prices", () => {
    const tiers = getMemberships();
    expect(tiers.map((t) => t.id)).toEqual(["free", "premium", "pro", "coaching"]);
    const byId = Object.fromEntries(tiers.map((t) => [t.id, t]));
    expect(byId.free.priceMonthly).toBe(0);
    expect(byId.premium.priceMonthly).toBe(14.99);
    expect(byId.premium.priceYearly).toBe(119);
    expect(byId.pro.priceMonthly).toBe(29.99);
    expect(byId.pro.priceYearly).toBe(239);
    expect(byId.coaching.priceMonthly).toBe(39.99);
    expect(byId.coaching.priceYearly).toBe(359);
    expect(byId.free.aiPlanMonthlyLimit).toBe(0);
    expect(byId.premium.aiPlanMonthlyLimit).toBe(4);
    expect(byId.pro.aiSwapMonthlyLimit).toBe(16);
    expect(tiers[0].urlAr).toContain("/ar/memberships");
  });

  it("programs: the public program list with both URL variants", () => {
    const programs = getPrograms();
    expect(programs.length).toBeGreaterThanOrEqual(7);
    expect(programs[0].urlEn).toContain("/programs/");
    expect(programs[0].urlAr).toContain("/ar/programs/");
  });

  it("tools: the free calculators list", () => {
    const tools = getTools();
    expect(tools.length).toBeGreaterThanOrEqual(8);
    expect(tools.some((t) => t.slug === "calorie-calculator")).toBe(true);
  });

  it("diet plan catalog: 4 systems x 6 calorie levels", () => {
    const catalog = getDietPlanCatalog();
    expect(catalog.systems.length).toBe(4);
    expect(catalog.calorieLevels).toEqual([1200, 1500, 1800, 2000, 2500, 3000]);
    expect(catalog.urlEn).toContain("/diet-plan");
    expect(catalog.urlAr).toContain("/ar/diet-plan");
  });
});

describe("agent-search — unified search", () => {
  it("mixes result types and respects the limit", () => {
    const r = searchAll("protein", { limit: 10 });
    expect(r.count).toBeGreaterThan(0);
    expect(r.results.length).toBeLessThanOrEqual(10);
    const types = new Set(r.results.map((x) => x.type));
    expect(types.size).toBeGreaterThanOrEqual(2);
  });

  it("matches static pages (pricing → memberships)", () => {
    const r = searchAll("membership pricing");
    expect(r.results.some((x) => x.type === "membership" || x.slug === "memberships")).toBe(true);
  });

  it("every result carries both language URLs", () => {
    const r = searchAll("diet plan");
    for (const row of r.results) {
      expect(row.urlEn).toMatch(/^https:\/\/alkemos\.com\//);
      expect(row.urlAr).toMatch(/^https:\/\/alkemos\.com\/ar\//);
    }
  });

  it("validQuery gate", () => {
    expect(validQuery("chicken")).toBe(true);
    expect(validQuery("")).toBe(false);
    expect(validQuery("x")).toBe(false);
    expect(validQuery("q".repeat(201))).toBe(false);
    expect(validQuery(null)).toBe(false);
  });
});

describe("agent-search — markdown formatter", () => {
  it("renders the Search-for-Agents scanner heading contract (EN)", () => {
    const search = searchAll("chicken breast");
    const md = formatAgentSearchMarkdown(search, "en");
    // The SKILL.md law: the body must START with `# Search results for: "<q>"`.
    expect(md.startsWith(`# Search results for: "chicken breast"`)).toBe(true);
    expect(md).toContain("](https://alkemos.com/");
  });

  it("keeps the scanner heading verbatim in Arabic mode + translated subtitle", () => {
    const search = searchAll("صدور الدجاج");
    const md = formatAgentSearchMarkdown(search, "ar");
    expect(md.startsWith(`# Search results for: "صدور الدجاج"`)).toBe(true);
    expect(md).toContain("نتائج البحث في Alkemos");
    expect(md).toContain("](https://alkemos.com/ar/");
  });

  it("renders an honest empty result", () => {
    const md = formatAgentSearchMarkdown({ query: "zzzz", count: 0, results: [] }, "en");
    expect(md).toContain("No matching results");
  });
});
