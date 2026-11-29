import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";

import { FOODS } from "@/lib/foods";
import {
  findFoodForAIItem,
  groundItemToLibrary,
} from "@/lib/plan-food-grounding";
import {
  findMergedFoodForAIItem,
  groundItemToMergedLibrary,
  getMergedGroundItemFn,
  enrichGroundedAnchor,
  groundingV2WarmState,
  groundingV2Stats,
  setGroundingV2CatalogForTests,
  clearGroundingV2ForTests,
} from "@/lib/plan-food-grounding-v2";

/**
 * plan-food-grounding-v2.test.ts — F4-أ canary (openCalory integration
 * review Wave 3 item 3 «تأريض v2 — توسعة plan-food-grounding لتقرأ من
 * الكتالوج المدمج (بمايكرو وخيارات وجبة) بنفس المراتب الثلاثة وحارس
 * الكثافة»; docs/opencalory-integration-review-2026-11-28/
 * 04-PHASED-PLAN-AR.md §F4-أ; owner order 2026-11-29 «نفّذ البند التالي
 * غير المنفذ حسب ترتيب الخطة المعتمدة في المستودع»).
 *
 * THE THREE ACCEPTANCE CRITERIA, PROVEN HERE:
 *   1. صفر انحدار — the merged engine reproduces v1's resolution EXACTLY:
 *      the FULL 8,162-row × both-names sweep runs through the MERGED
 *      resolver (with a warm fixture index) and every library name still
 *      resolves to its LIBRARY row; the F3-د 24-pin corpus and both null
 *      pins are re-pinned through the merged resolver; the not-warm state
 *      delegates to v1 byte-identically.
 *   2. تغطية أوسع — catalog-only names (verified v1-null beforehand, live
 *      catalog rows as fixtures) now resolve — the +names ratio itself is
 *      measured by scripts/food-grounding/grounding-v2-bench.ts (the F1-أ
 *      script-measurement precedent; vitest pins the LAW, the script pins
 *      the NUMBER).
 *   3. زمن الاستعلام — pinned structurally: library hits NEVER reach the
 *      catalog tier (groundingV2Stats.catalogTierLookups stays 0 — layer C
 *      only runs when v1 already missed); the per-lookup numbers are
 *      measured by the bench script, not asserted here (timing asserts in
 *      CI are flake, not proof).
 *
 * The fixture index rides the SAME installCatalogIndex path the live warm
 * uses — the index law itself is under test. ZERO network from this file.
 */

/* ── The fixture catalog (live-catalog rows as fixtures — the ids/macros
 * mirror real food_catalog rows; kaniwa/spelt-flour/romanesco queries are
 * verified v1-null BEFORE pinning them here as coverage cases). ───────── */
const FIXTURE_ROWS = [
  // real USDA/CNF/OFF rows (live PostgREST reads, 2026-11-29)
  { id: "usda:169745", name: "Spelt (Uncooked)", calories: 338, protein: 14.6, carbs: 70.2, fat: 2.43, accuracy_tier: 1 },
  { id: "usda:2003587", name: "Flour, Spelt, Whole Grain", calories: 364, protein: 14.5, carbs: 70.7, fat: 2.54, accuracy_tier: 1 },
  { id: "usda:168918", name: "Teff (Cooked)", calories: 555, protein: 3.87, carbs: 19.9, fat: 0.65, accuracy_tier: 1 }, // deliberately BOGUS macros: collides with the library's teff-cooked row — proves tier-0 values win (see the collision pin)
  { id: "off:8414532030107", name: "Romanesco", calories: 36.9, protein: 4, carbs: 5, fat: 0.1, accuracy_tier: 4 },
  // realistic canihua-style rows (the density-guard pair: cooked vs dried)
  { id: "usda:169741", name: "Kaniwa (Cooked)", calories: 149, protein: 5.5, carbs: 30.2, fat: 1.4, accuracy_tier: 2 },
  { id: "off:2090000000001", name: "Kaniwa, Dried", calories: 360, protein: 13, carbs: 68, fat: 2.2, accuracy_tier: 4 },
];

const FIXTURE_ALIASES = [
  // the REAL 0136 kind='id' row measured in the F3-د closure (§5 live proof)
  { slug: "white-rice", catalogId: "usda:2708403" },
];

/* ── The F3-د golden corpus, re-pinned through the MERGED resolver ───── */
const MERGED_PINS: Array<[string, string | null]> = [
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
  ["فريك مطبوخ", null],
  ["طبق خيالي غير موجود إطلاقاً xyz123", null],
];

describe("F4-أ criterion 1 — zero regression through the MERGED engine", () => {
  beforeAll(() => {
    clearGroundingV2ForTests();
    setGroundingV2CatalogForTests(FIXTURE_ROWS, FIXTURE_ALIASES);
  });
  afterAll(() => {
    clearGroundingV2ForTests();
  });

  it("has a warm fixture index (the same install path the live warm uses)", () => {
    const state = groundingV2WarmState();
    expect(state.warm).toBe(true);
    expect(state.rows).toBe(FIXTURE_ROWS.length);
    expect(state.aliases).toBe(FIXTURE_ALIASES.length);
  });

  it("the FULL 8,162-row sweep: every library name still resolves THROUGH the merged resolver to v1's OWN resolution (both names)", () => {
    expect(FOODS.length).toBe(8162);
    const failures: string[] = [];
    for (const f of FOODS) {
      for (const nm of [f.nameEn, f.nameAr]) {
        if (!nm) continue;
        const v1Anchor = findFoodForAIItem(nm); // v1's own resolution — the law
        const merged = findMergedFoodForAIItem(nm);
        if (!v1Anchor) {
          if (merged !== null) failures.push(`${f.slug} «${nm}» v1=null but merged=${merged.id}`);
          continue;
        }
        if (!merged || merged.source !== "library" || merged.id !== v1Anchor.slug) {
          failures.push(
            `${f.slug} «${nm}» v1=${v1Anchor.slug} but merged=${merged ? `${merged.source}:${merged.id}` : "null"}`,
          );
        }
      }
    }
    expect(failures, failures.slice(0, 5).join(" | ")).toEqual([]);
  });

  it.each(MERGED_PINS)("corpus pin through the merged resolver: %s → %s", (query, expectedSlug) => {
    const anchor = findMergedFoodForAIItem(query);
    expect(anchor?.id ?? null).toBe(expectedSlug);
    if (expectedSlug !== null) expect(anchor?.source).toBe("library");
  });

  it("a library hit NEVER reaches the catalog tier (the structural timing law — layer C only runs when v1 already missed)", () => {
    groundingV2Stats.catalogTierLookups = 0;
    for (const [query] of MERGED_PINS.filter(([, slug]) => slug !== null)) {
      findMergedFoodForAIItem(query);
    }
    expect(groundingV2Stats.catalogTierLookups).toBe(0);
    // one v1-miss query → exactly ONE catalog tier lookup
    findMergedFoodForAIItem("Kaniwa (Cooked)");
    expect(groundingV2Stats.catalogTierLookups).toBe(1);
    groundingV2Stats.catalogTierLookups = 0;
  });

  it("library values NEVER get replaced by source values: a catalog row colliding with a library name loses to the tier-0 library row", () => {
    // fixture row usda:168918 «Teff (Cooked)» (deliberately bogus 555) collides with the
    // library's teff-cooked row — the anchor must stay the LIBRARY's row.
    const v1Row = findFoodForAIItem("Teff (Cooked)")!;
    expect(v1Row.slug).toBe("teff-cooked");
    const anchor = findMergedFoodForAIItem("Teff (Cooked)")!;
    expect(anchor.source).toBe("library");
    expect(anchor.id).toBe("teff-cooked");
    expect(anchor.per100g.calories).toBe(v1Row.per100g.calories);
    expect(anchor.per100g.calories).not.toBe(555); // the fixture's deliberately-bogus source value
  });
});

describe("F4-أ criterion 2 — wider coverage: catalog-only names now resolve", () => {
  beforeAll(() => {
    clearGroundingV2ForTests();
    setGroundingV2CatalogForTests(FIXTURE_ROWS, FIXTURE_ALIASES);
  });
  afterAll(() => {
    clearGroundingV2ForTests();
  });

  it("every coverage case is v1-null FIRST (the honest baseline — no fixture lies about being new coverage)", () => {
    for (const q of [
      "Romanesco", "Kaniwa (Cooked)", "kaniwa", "kaniwa dried",
      "organic kaniwa cooked", "aniwa cooked", "spelt flour",
    ]) {
      expect(findFoodForAIItem(q), `v1 must miss «${q}»`).toBeNull();
    }
  });

  it("exact normalized match anchors the catalog row (with its own per-100g values)", () => {
    const anchor = findMergedFoodForAIItem("Romanesco")!;
    expect(anchor.source).toBe("catalog");
    expect(anchor.id).toBe("off:8414532030107");
    expect(anchor.accuracyTier).toBe(4);
    expect(anchor.per100g.calories).toBe(36.9);
  });

  it("T1 specialization: the row covering every query token with fewest extra wins", () => {
    const anchor = findMergedFoodForAIItem("spelt flour")!;
    expect(anchor.source).toBe("catalog");
    expect(anchor.id).toBe("usda:2003587"); // «Flour, Spelt, Whole Grain» (+2 extra)
    expect(anchor.per100g.calories).toBe(364);
  });

  it("T2 generalization: the row dropping a qualifier wins when the query carries MORE tokens", () => {
    const anchor = findMergedFoodForAIItem("organic kaniwa cooked")!;
    expect(anchor.source).toBe("catalog");
    expect(anchor.id).toBe("usda:169741"); // «Kaniwa (Cooked)» ⊆ query tokens
    expect(anchor.per100g.calories).toBe(149);
  });

  it("T3 bounded containment: a substring-of-row query anchors through the token-overlap window", () => {
    const anchor = findMergedFoodForAIItem("aniwa cooked")!; // ⊂ «kaniwa cooked»
    expect(anchor.source).toBe("catalog");
    expect(anchor.id).toBe("usda:169741");
  });

  it("the density guard: «kaniwa» must anchor the COOKED row, never «Kaniwa, Dried» (+a density multiple)", () => {
    const anchor = findMergedFoodForAIItem("kaniwa")!;
    expect(anchor.id).toBe("usda:169741"); // Kaniwa (Cooked) 149 kcal
    expect(anchor.per100g.calories).not.toBe(360); // the dried row's density
    // …but a query that ASKS for the dried form gets it (no over-blocking)
    const dried = findMergedFoodForAIItem("kaniwa dried")!;
    expect(dried.id).toBe("off:2090000000001");
    expect(dried.per100g.calories).toBe(360);
  });

  it("the arithmetic contract over a catalog anchor: per-100g × grams, 1-2000g bounds, never throws", () => {
    const grounded = groundItemToMergedLibrary({
      food: "Kaniwa (Cooked)",
      amount: "150 جم",
      calories: 999,
    });
    expect(grounded?.calories).toBe(Math.round(149 * 1.5));
    expect(grounded?.protein_g).toBe(Math.round(5.5 * 1.5 * 10) / 10);
    expect(
      groundItemToMergedLibrary({ food: "Kaniwa (Cooked)", amount: "5000 جم", calories: 999 }),
    ).toBeNull();
    expect(() =>
      groundItemToMergedLibrary({ food: "", amount: "", calories: 0 }),
    ).not.toThrow();
  });
});

describe("F4-أ — the degradation law (not warm → v1, byte-identical)", () => {
  beforeAll(() => {
    clearGroundingV2ForTests();
  });
  afterAll(() => {
    clearGroundingV2ForTests();
  });

  it("the cold merged callback delegates to v1 EXACTLY (same values, same nulls)", () => {
    const cases: Array<[string, string]> = [
      ["أرز أبيض مطبوخ", "200 جم"],
      ["Chicken Breast", "150 جم"],
      ["شوفان مطبوخ", "100 جم"],
      ["فريك مطبوخ", "100 جم"],
    ];
    for (const [food, amount] of cases) {
      const viaV1 = groundItemToLibrary({ food, amount, calories: 999 });
      const viaV2 = groundItemToMergedLibrary({ food, amount, calories: 999 });
      expect(viaV2).toEqual(viaV1);
    }
    // and the resolver returns null for everything v1 misses (no cold coverage lies)
    expect(findMergedFoodForAIItem("Kaniwa (Cooked)")).toBeNull();
    expect(findMergedFoodForAIItem("Romanesco")).toBeNull();
  });

  it("getMergedGroundItemFn returns the closure under vitest without ANY network (the VITEST gate)", async () => {
    const fn = await getMergedGroundItemFn(10);
    expect(typeof fn).toBe("function");
    expect(fn).toBe(groundItemToMergedLibrary);
  });

  it("GROUNDING_V2_ENABLED=0 → null (the kill switch — the loader falls back to v1)", async () => {
    const prev = process.env.GROUNDING_V2_ENABLED;
    process.env.GROUNDING_V2_ENABLED = "0";
    try {
      expect(await getMergedGroundItemFn(10)).toBeNull();
    } finally {
      if (prev === undefined) delete process.env.GROUNDING_V2_ENABLED;
      else process.env.GROUNDING_V2_ENABLED = prev;
    }
  });
});

describe("F4-أ — the 0136 enrichment bridge (micros + serving options)", () => {
  beforeAll(() => {
    clearGroundingV2ForTests();
    setGroundingV2CatalogForTests(FIXTURE_ROWS, FIXTURE_ALIASES);
  });
  afterAll(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    clearGroundingV2ForTests();
  });

  it("a library anchor carries its 0136 counterpart id (kind='id' map)", () => {
    const anchor = findMergedFoodForAIItem("أرز أبيض مطبوخ")!;
    expect(anchor.source).toBe("library");
    expect(anchor.id).toBe("white-rice");
    expect(anchor.catalogCounterpartId).toBe("usda:2708403");
  });

  it("enrichGroundedAnchor fetches the counterpart row's micros + serving options (bounded, cached per process)", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://test-alkemos.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "test-anon");
    let calls = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string | URL) => {
        calls += 1;
        expect(String(url)).toContain(
          "food_catalog?select=id,name,micronutrients_json,serving_options_json&id=eq.usda%3A2708403",
        );
        return new Response(
          JSON.stringify([
            {
              id: "usda:2708403",
              name: "Rice, white, long-grain, regular, enriched, cooked",
              micronutrients_json:
                '{"sodiumMg": 1, "calciumMg": 10, "ironMg": 0.2, "potassiumMg": 29}',
              serving_options_json:
                '[{"id":"cup","label":"كوب مطبوخ","unit":"cup","grams":158,"defaultAmount":1}]',
            },
          ]),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      }),
    );

    const anchor = findMergedFoodForAIItem("أرز أبيض مطبوخ")!;
    const enrichment = await enrichGroundedAnchor(anchor, 1000);
    expect(enrichment).not.toBeNull();
    expect(enrichment!.catalogId).toBe("usda:2708403");
    expect(enrichment!.micros).toEqual({ sodiumMg: 1, calciumMg: 10, ironMg: 0.2, potassiumMg: 29 });
    expect(enrichment!.servingOptions).toEqual([
      { id: "cup", label: "كوب مطبوخ", unit: "cup", grams: 158, defaultAmount: 1 },
    ]);
    // cached per process — the second call never refetches
    const again = await enrichGroundedAnchor(anchor, 1000);
    expect(again).toEqual(enrichment);
    expect(calls).toBe(1);
  });

  it("a catalog anchor enriches its OWN row id; a library anchor with no counterpart returns null honestly", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://test-alkemos.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "test-anon");
    let calls = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string | URL) => {
        calls += 1;
        expect(String(url)).toContain("id=eq.off%3A8414532030107");
        return new Response(
          JSON.stringify([
            {
              id: "off:8414532030107",
              name: "Romanesco",
              micronutrients_json: '{"vitaminCMg": 32}',
              serving_options_json: "[]",
            },
          ]),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      }),
    );
    const anchor = findMergedFoodForAIItem("Romanesco")!;
    expect(anchor.source).toBe("catalog");
    const enrichment = await enrichGroundedAnchor(anchor, 1000);
    expect(enrichment?.micros).toEqual({ vitaminCMg: 32 });
    expect(enrichment?.servingOptions).toBeUndefined(); // [] → null → omitted
    expect(calls).toBe(1);
    // no counterpart, no catalog id → honest null (e.g. «جبن موزاريلا قليلة الدسم» has no 0136 row in the fixture map)
    const plain = findMergedFoodForAIItem("جبن موزاريلا قليلة الدسم")!;
    expect(plain.source).toBe("library");
    expect(plain.catalogCounterpartId).toBeUndefined();
    expect(await enrichGroundedAnchor(plain, 1000)).toBeNull();
  });

  it("silent-fail law: a failing enrichment fetch degrades to null (never throws, never cached-negative on network errors)", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://test-alkemos.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "test-anon");
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("network down");
      }),
    );
    // a catalog anchor whose id was NOT cached by the earlier enrichment tests
    const anchor = findMergedFoodForAIItem("Kaniwa (Cooked)")!;
    expect(anchor.id).toBe("usda:169741");
    await expect(enrichGroundedAnchor(anchor, 200)).resolves.toBeNull();
  });
});
