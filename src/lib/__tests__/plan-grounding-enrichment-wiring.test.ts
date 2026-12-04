import { describe, it, expect, beforeAll, beforeEach, afterAll, vi } from "vitest";

/**
 * plan-grounding-enrichment-wiring.test.ts — F4-أ review fix 3 (2026-11-30,
 * independent review): the enrichment bridge (micros + serving options off the
 * anchored catalog counterpart) is ACTUALLY CALLED in the plan generation
 * flow. The closure report's own §6.1 honestly disclosed the bridge had NO
 * plan consumer; generateNutritionPlanAI now runs the bounded, silent-fail
 * enrichment pass over the FINAL validated content (both the AI and the
 * local-fallback paths) — this canary pins the wiring end-to-end:
 *
 *   - the AI path's saved items carry micros + servingOptions (additive jsonb)
 *     for every item whose name anchors to a catalog counterpart;
 *   - un-anchored items stay untouched (honest no-anchor behavior);
 *   - a COLD index → ZERO network, zero noise, items exactly as validated;
 *   - GROUNDING_V2_ENABLED=0 → the whole tier (enrichment included) pauses.
 *
 * The AI router is MOCKED (the engine's behavior around the gate is what is
 * under test — the plan-generator-regen-quality precedent); the grounding
 * v2 module is the REAL one with a fixture index + a stubbed fetch.
 */

const routerState = vi.hoisted(() => ({
  responses: [] as Array<{ text: string }>,
}));

vi.mock("@/lib/ai-router", () => ({
  dispatchAI: vi.fn(async () => {
    const next = routerState.responses.shift();
    if (!next) throw new Error("no scripted response");
    return {
      text: next.text,
      model: "canary-model",
      provider: "canary",
      qualityTier: "strong" as const,
    };
  }),
}));

import { generateNutritionPlanAI } from "@/lib/plan-generator";
import {
  setGroundingV2CatalogForTests,
  clearGroundingV2ForTests,
} from "@/lib/plan-food-grounding-v2";
import type { ClientContext } from "@/lib/ai-local";

const ctx: ClientContext = {
  name: "عميل الاختبار",
  nutrition: {
    gender: "male",
    weight: "80",
    height: "180",
    age: "30",
    target_weight: "75",
    meals: "3",
    diet: "متوازن",
    allergies: "",
    disliked: "",
  },
  fitness: { days: "4", goal: "خسارة الوزن", activity: "متوسط" },
  recent_measurements: [],
  recent_plan_names: [],
};

/** A 3-meal plan closing on ~2000 (the server's Mifflin target for this ctx):
 * every meal = one library-anchored item (its exact grounded calories, so the
 * gate grounds but replaces nothing) + one imaginary no-anchor item. */
const meal = (name: string, cals: number) => ({
  name,
  items: [
    { food: "أرز أبيض مطبوخ", amount: "200 جم", calories: 260, protein_g: 5.4 },
    { food: "صنف خيالي غير موجود xyz123", amount: "100 جم", calories: cals - 260 },
  ],
  total_calories: 99999, // model lie — recomputed by the gate
});
const planJson = () => ({
  overview: "نظرة عامة",
  data_analysis: {},
  daily_calories: 99999,
  macros: { protein_g: 999, carbs_g: 999, fat_g: 999 },
  meals: [meal("الفطور", 667), meal("الغداء", 667), meal("العشاء", 666)],
});

const FIXTURE_ROWS = [
  // the enriched counterpart's own row shape is irrelevant to layer C's
  // macro tier — only the 0136 alias map's id matters for the enrichment.
  { id: "usda:2708403", name: "Rice, white, cooked", calories: 130, protein: 2.7, carbs: 28.2, fat: 0.3, accuracy_tier: 1 },
];
const FIXTURE_ALIASES = [{ slug: "white-rice", catalogId: "usda:2708403" }];

const ENRICHMENT_ROW = {
  id: "usda:2708403",
  name: "Rice, white, long-grain, regular, enriched, cooked",
  micronutrients_json: '{"sodiumMg": 1, "calciumMg": 10, "ironMg": 0.2, "potassiumMg": 29}',
  serving_options_json: '[{"id":"cup","label":"كوب مطبوخ","unit":"cup","grams":158,"defaultAmount":1}]',
};

const stubEnrichmentFetch = () => {
  const spy = vi.fn(async (url: string | URL) => {
    expect(String(url)).toContain(
      "food_catalog?select=id,name,micronutrients_json,serving_options_json&id=eq.usda%3A2708403&limit=1",
    );
    return new Response(JSON.stringify([ENRICHMENT_ROW]), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  });
  vi.stubGlobal("fetch", spy);
  return spy;
};

type PlanItem = {
  food: string;
  calories?: number;
  micros?: Record<string, number>;
  servingOptions?: Array<{ id: string; label: string; unit: string; grams: number; defaultAmount: number }>;
};

const allItems = (content: { meals: Array<{ items: unknown[] }> }): PlanItem[] =>
  content.meals.flatMap((m) => m.items as PlanItem[]);

beforeEach(() => {
  clearGroundingV2ForTests();
  routerState.responses.length = 0;
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks(); // the local-fallback test's Math.random pin (see there)
});

afterAll(() => {
  clearGroundingV2ForTests();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("F4-أ review fix 3 — generateNutritionPlanAI actually calls the enrichment (AI path)", () => {
  const stubEnv = () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://test-alkemos.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "test-anon");
  };

  it("the SAVED plan items carry the counterpart's micros + serving options (additive jsonb)", async () => {
    stubEnv();
    setGroundingV2CatalogForTests(FIXTURE_ROWS, FIXTURE_ALIASES);
    const fetchSpy = stubEnrichmentFetch();
    routerState.responses.push({ text: JSON.stringify(planJson()) });

    const res = await generateNutritionPlanAI(ctx);
    const content = res.content as { meals: Array<{ items: PlanItem[] }> };
    const items = allItems(content);

    // every «أرز أبيض مطبوخ» item anchored the library row whose 0136
    // counterpart (usda:2708403) carried micros + serving options — the
    // enrichment pass actually ran INSIDE the generation flow.
    const riceItems = items.filter((i) => i.food === "أرز أبيض مطبوخ");
    expect(riceItems).toHaveLength(3);
    for (const item of riceItems) {
      expect(item.micros).toEqual({ sodiumMg: 1, calciumMg: 10, ironMg: 0.2, potassiumMg: 29 });
      expect(item.servingOptions).toEqual([
        { id: "cup", label: "كوب مطبوخ", unit: "cup", grams: 158, defaultAmount: 1 },
      ]);
    }
    // the no-anchor items stay untouched (honest) — and the pass is additive
    // (their gate-validated calories ride along unchanged).
    const imaginary = items.filter((i) => i.food !== "أرز أبيض مطبوخ");
    expect(imaginary).toHaveLength(3);
    for (const item of imaginary) {
      expect(item.micros).toBeUndefined();
      expect(item.servingOptions).toBeUndefined();
      expect(item.calories).toBeGreaterThan(0);
    }
    // ONE enrichment fetch for the ONE unique counterpart id (deduped across
    // the three rice items, then served from cache).
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it("a COLD index → ZERO network, zero noise — the plan saves exactly as the gate validated it", async () => {
    // index deliberately NOT installed (cold = v1-only tier behavior).
    const fetchSpy = vi.fn(async () => {
      throw new Error("must not be called");
    });
    vi.stubGlobal("fetch", fetchSpy);
    routerState.responses.push({ text: JSON.stringify(planJson()) });

    const res = await generateNutritionPlanAI(ctx);
    const items = allItems(res.content as { meals: Array<{ items: PlanItem[] }> });
    expect(items).toHaveLength(6);
    for (const item of items) {
      expect(item.micros).toBeUndefined();
      expect(item.servingOptions).toBeUndefined();
    }
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("GROUNDING_V2_ENABLED=0 pauses the enrichment with the whole tier (one kill switch)", async () => {
    setGroundingV2CatalogForTests(FIXTURE_ROWS, FIXTURE_ALIASES);
    const fetchSpy = vi.fn(async () => {
      throw new Error("must not be called");
    });
    vi.stubGlobal("fetch", fetchSpy);
    const prev = process.env.GROUNDING_V2_ENABLED;
    process.env.GROUNDING_V2_ENABLED = "0";
    try {
      routerState.responses.push({ text: JSON.stringify(planJson()) });
      const res = await generateNutritionPlanAI(ctx);
      const items = allItems(res.content as { meals: Array<{ items: PlanItem[] }> });
      for (const item of items) {
        expect(item.micros).toBeUndefined();
        expect(item.servingOptions).toBeUndefined();
      }
      expect(fetchSpy).not.toHaveBeenCalled();
    } finally {
      if (prev === undefined) delete process.env.GROUNDING_V2_ENABLED;
      else process.env.GROUNDING_V2_ENABLED = prev;
    }
  });

  it("the LOCAL-FALLBACK path enriches its items too (the pass rides BOTH generation paths)", async () => {
    stubEnv();
    // FLAKE FIX (FEATURE-DISCOVERY 2026-12-05): the local generator
    // shuffles its food pools for variety ("different each generation"
    // — ai-local.ts), so with REAL randomness the plan sometimes
    // carries NO «خبز أسمر» — the only aliased food in this fixture —
    // and the canary flaked red on exactly that premise (CI attempts
    // on 2a7562ec + reproduced locally 2/8 runs; 1/10 on the PREVIOUS
    // commit too — a pre-existing lottery, not a regression of any
    // frame). Pinning Math.random to a constant makes the generator
    // deterministic: 0.45 provably places «خبز أسمر» in breakfast
    // (verified against the real generator), so the enrichment premise
    // holds on EVERY run. Test-only — zero production code touched.
    vi.spyOn(Math, "random").mockReturnValue(0.45);
    // the local generator's balanced breakfast carries «خبز أسمر» — the
    // library's whole-wheat-bread row (the F3-د corpus pin); its 0136
    // counterpart in this fixture is usda:180694.
    const rows = [
      { id: "usda:180694", name: "Bread, whole-wheat, commercially prepared", calories: 247, protein: 12.8, carbs: 41, fat: 3.4, accuracy_tier: 1 },
    ];
    const aliases = [{ slug: "whole-wheat-bread", catalogId: "usda:180694" }];
    setGroundingV2CatalogForTests(rows, aliases);
    let calls = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string | URL) => {
        calls += 1;
        expect(String(url)).toContain("id=eq.usda%3A180694");
        return new Response(
          JSON.stringify([
            {
              id: "usda:180694",
              name: "Bread, whole-wheat, commercially prepared",
              micronutrients_json: '{"sodiumMg": 400, "ironMg": 2.5}',
              serving_options_json: '[{"id":"slice","label":"شريحة","unit":"slice","grams":43,"defaultAmount":2}]',
            },
          ]),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      }),
    );
    // no scripted AI response → the provider path throws → the local
    // fallback runs (the nutrition-fallback law) — and enriches its items.
    const res = await generateNutritionPlanAI(ctx);
    expect(res.source).toBe("local-fallback");
    const items = allItems(res.content as { meals: Array<{ items: PlanItem[] }> });
    const enriched = items.filter((i) => i.micros);
    expect(enriched.length).toBeGreaterThan(0);
    for (const item of enriched) {
      expect(item.micros).toEqual({ sodiumMg: 400, ironMg: 2.5 });
      expect(item.servingOptions).toEqual([
        { id: "slice", label: "شريحة", unit: "slice", grams: 43, defaultAmount: 2 },
      ]);
    }
    expect(calls).toBeGreaterThanOrEqual(1);
  });
});
