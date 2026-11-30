import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from "vitest";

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
  enrichPlanItemsWithCatalogMetadata,
  groundingV2WarmState,
  groundingV2Stats,
  setGroundingV2CatalogForTests,
  clearGroundingV2ForTests,
  warmGroundingV2WithFetcherForTests,
  GROUNDING_V2_WARM_WAIT_DEFAULT_MS,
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
  // REVIEW-FIX 2 (2026-11-30): the glued-probe pins — a realistic
  // cooked-white-rice «White Rice» row (glued-exact + longest-prefix probes).
  { id: "cnf:1186", name: "White Rice", calories: 130, protein: 2.7, carbs: 28.2, fat: 0.3, accuracy_tier: 2 },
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

/* ════════════════════════════════════════════════════════════════════════
 * THE INDEPENDENT-REVIEW FIXES (2026-11-30) — three regression blocks:
 *   fix 1 — the warm's all-or-nothing COMPLETENESS law made structural
 *           (full pages + assembled === total + zero duplicate ids) and the
 *           loader's default wait covering the measured live warm.
 *   fix 2 — T3's glued probe: v1's substring reach (glued compounds, stems,
 *           plurals, glued Arabic) restored over the catalog tier, indexed.
 *   fix 3 — the enrichment pass actually consumable from the plan flow
 *           (engine-level law here; the generateNutritionPlanAI wiring is
 *           pinned in plan-grounding-enrichment-wiring.test.ts).
 * ════════════════════════════════════════════════════════════════════ */

describe("F4-أ review fix 1 — the warm's all-or-nothing completeness law (structural)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    clearGroundingV2ForTests();
  });

  /** A page-serving stub: `total` rows across full 1,000-row pages; the
   * per-offset overrides simulate channel truncation / drift; `corruptAt`
   * patches rows at ABSOLUTE offsets (REVIEW-FIX 4 — isWarmRow rejects) —
   * the channel still delivers the full count; only the row's DATA is bad. */
  const pageServer = (
    total: number,
    override: Record<number, number> = {},
    duplicateAt: Record<number, number> = {},
    corruptAt: Record<number, Record<string, unknown>> = {},
  ) => {
    const mkPage = (off: number, count: number) => {
      const rows = Array.from({ length: count }, (_, i) => ({
        id: `syn:${off + i}`,
        name: `Row ${off + i}`,
        calories: 50,
        protein: 5,
        carbs: 5,
        fat: 1,
        accuracy_tier: 2,
      }));
      for (const [index, dupOf] of Object.entries(duplicateAt)) {
        if (Number(index) + off < rows.length && rows[Number(index)]) {
          rows[Number(index)] = { ...rows[Number(index)], id: `syn:${dupOf}` };
        }
      }
      for (const [absOff, patch] of Object.entries(corruptAt)) {
        const idx = Number(absOff) - off;
        if (idx >= 0 && idx < rows.length && rows[idx]) {
          rows[idx] = { ...rows[idx], ...patch };
        }
      }
      return new Response(JSON.stringify(rows), {
        status: 200,
        headers: {
          "content-type": "application/json",
          "content-range": `0-${rows.length - 1}/${total}`,
        },
      });
    };
    return vi.fn(async (url: string | URL) => {
      const off = Number(/offset=(\d+)/.exec(String(url))?.[1] ?? 0);
      const pages = Math.ceil(total / 1000);
      const isFinal = off / 1000 === pages - 1;
      const count = override[off] ?? (isFinal ? total - off : 1000);
      return mkPage(off, count);
    });
  };

  it("a COMPLETE page set installs the verified index (assembled === total)", async () => {
    clearGroundingV2ForTests();
    const fetcher = pageServer(2500);
    const res = await warmGroundingV2WithFetcherForTests(fetcher as unknown as typeof fetch);
    expect(res.rows).toBe(2500);
    const state = groundingV2WarmState();
    expect(state.warm).toBe(true);
    expect(state.rows).toBe(2500);
  });

  it("a TRUNCATED middle page installs NOTHING (v1 verbatim — never a partial index)", async () => {
    clearGroundingV2ForTests();
    // page at offset 1000 delivers only 600 rows — the channel truncated it.
    const fetcher = pageServer(2500, { 1000: 600 });
    await expect(
      warmGroundingV2WithFetcherForTests(fetcher as unknown as typeof fetch),
    ).rejects.toThrow(/short warm page 1/);
    expect(groundingV2WarmState().warm).toBe(false); // all-or-nothing
  });

  it("a COUNT drift (assembled != total) installs NOTHING", async () => {
    clearGroundingV2ForTests();
    // the final page delivers 499 of the promised 500 — the count no longer closes.
    const fetcher = pageServer(2500, { 2000: 499 });
    await expect(
      warmGroundingV2WithFetcherForTests(fetcher as unknown as typeof fetch),
    ).rejects.toThrow(/warm count mismatch/);
    expect(groundingV2WarmState().warm).toBe(false);
  });

  it("a DUPLICATE row id across pages (insertion drift) installs NOTHING", async () => {
    clearGroundingV2ForTests();
    // page at offset 1000 repeats row 500's id — pagination drift duplicated
    // one row while another silently vanished (the count alone would pass).
    const fetcher = pageServer(2500, {}, { 0: 500 });
    await expect(
      warmGroundingV2WithFetcherForTests(fetcher as unknown as typeof fetch),
    ).rejects.toThrow(/duplicate row id/);
    expect(groundingV2WarmState().warm).toBe(false);
  });

  it("an EMPTY page installs NOTHING (the pre-existing law, kept)", async () => {
    clearGroundingV2ForTests();
    const fetcher = pageServer(2500, { 1000: 0 });
    await expect(
      warmGroundingV2WithFetcherForTests(fetcher as unknown as typeof fetch),
    ).rejects.toThrow(/empty warm page/);
    expect(groundingV2WarmState().warm).toBe(false);
  });

  it("REVIEW-FIX 4 (isWarmRow gap): accepted < total installs NOTHING — the lock REFUSES an incomplete index", async () => {
    clearGroundingV2ForTests();
    // row 1,500 (page 1) carries a non-finite macro: the CHANNEL delivered
    // the full count (assembled === total — every page-level guard PASSES)
    // but isWarmRow rejects that one row. Before the fix the index still
    // installed and LOCKED silently shrunken (2,499 of 2,500 accepted) for
    // the whole process lifetime; now the warm fails outright → v1 verbatim.
    const fetcher = pageServer(2500, {}, {}, { 1500: { calories: "n/a" } });
    await expect(
      warmGroundingV2WithFetcherForTests(fetcher as unknown as typeof fetch),
    ).rejects.toThrow(/warm accepted 2499 of 2500 rows/);
    expect(groundingV2WarmState().warm).toBe(false); // all-or-nothing
  });

  it("REVIEW-FIX 4 (isWarmRow gap): an EMPTY-NAME row is the same refusal — every isWarmRow reject family trips the guard", async () => {
    clearGroundingV2ForTests();
    // the second reject family (r.name.length > 0): a name-less row is a
    // data-quality reject, NOT a silently dropped row.
    const fetcher = pageServer(2500, {}, {}, { 2499: { name: "" } });
    await expect(
      warmGroundingV2WithFetcherForTests(fetcher as unknown as typeof fetch),
    ).rejects.toThrow(/warm accepted 2499 of 2500 rows/);
    expect(groundingV2WarmState().warm).toBe(false);
  });

  it("REVIEW-FIX 4 control: a COMPLETE page set with ZERO rejects still installs (accepted === total)", async () => {
    clearGroundingV2ForTests();
    // the positive control — the new guard must not over-fire: a clean,
    // fully-accepted page set installs exactly as before.
    const fetcher = pageServer(2500, {}, {}, {});
    const res = await warmGroundingV2WithFetcherForTests(fetcher as unknown as typeof fetch);
    expect(res.rows).toBe(2500);
    expect(groundingV2WarmState().warm).toBe(true);
    expect(groundingV2WarmState().rows).toBe(2500);
  });

  it("the loader's default wait COVERS the measured live warm (21.0-23.4s) — one consistent engine state per generation", () => {
    // REVIEW-FIX 1: raised 8s → 30s so the first plan generation of a process
    // grounds every item through the COMPLETED index (no mid-plan tier switch).
    expect(GROUNDING_V2_WARM_WAIT_DEFAULT_MS).toBeGreaterThanOrEqual(25_000);
  });
});

describe("F4-أ review fix 2 — T3's glued probe restores v1's substring reach (indexed)", () => {
  beforeAll(() => {
    clearGroundingV2ForTests();
    setGroundingV2CatalogForTests(FIXTURE_ROWS, FIXTURE_ALIASES);
  });
  afterAll(() => {
    clearGroundingV2ForTests();
  });

  it("honest baseline: the glued/stemmed queries are v1-null FIRST (no fixture lies about new coverage)", () => {
    for (const q of ["whiterice", "romanesc", "romanescos", "whitericeflour", "kaniwadried", "speltflour"]) {
      expect(findFoodForAIItem(q), `v1 must miss «${q}»`).toBeNull();
    }
  });

  it("glued exact: «whiterice» anchors the spaced «White Rice» row — beyond v1 itself", () => {
    const anchor = findMergedFoodForAIItem("whiterice")!;
    expect(anchor.source).toBe("catalog");
    expect(anchor.id).toBe("cnf:1186");
    expect(anchor.per100g.calories).toBe(130);
  });

  it("glued plural: «romanescos» anchors «Romanesco» via the longest-prefix probe (v1's row ⊆ query direction)", () => {
    const anchor = findMergedFoodForAIItem("romanescos")!;
    expect(anchor.source).toBe("catalog");
    expect(anchor.id).toBe("off:8414532030107");
  });

  it("glued compound extension: «whitericeflour» anchors «White Rice» (the longest glued form prefixing the query)", () => {
    const anchor = findMergedFoodForAIItem("whitericeflour")!;
    expect(anchor.source).toBe("catalog");
    expect(anchor.id).toBe("cnf:1186");
  });

  it("query-prefix range: «romanesc» anchors «Romanesco» (v1's query ⊆ row direction — shortest/closest row wins)", () => {
    const anchor = findMergedFoodForAIItem("romanesc")!;
    expect(anchor.source).toBe("catalog");
    expect(anchor.id).toBe("off:8414532030107");
  });

  it("a glued query naming the density form anchors the DRIED row (T3 carries no density guard — v1's own law)", () => {
    const anchor = findMergedFoodForAIItem("kaniwadried")!;
    expect(anchor.id).toBe("off:2090000000001");
    expect(anchor.per100g.calories).toBe(360);
  });

  it("glued Arabic through the MERGED engine = v1's own resolution (layer L delegation — the library tier keeps its reach)", () => {
    const v1 = findFoodForAIItem("شوفانمطبوخ"); // v1's T3 substring scan: «شوفان» ⊂ «شوفانمطبوخ»
    expect(v1).not.toBeNull();
    const merged = findMergedFoodForAIItem("شوفانمطبوخ")!;
    expect(merged.source).toBe("library");
    expect(merged.id).toBe(v1!.slug);
  });

  it("a glued query with NO glued relation still resolves to nothing (no hallucinated anchoring)", () => {
    expect(findMergedFoodForAIItem("speltflour")).toBeNull();
  });
});

describe("F4-أ review fix 3 — the plan-flow enrichment pass (engine-level law)", () => {
  const stubEnv = () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://test-alkemos.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "test-anon");
  };
  afterAll(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    clearGroundingV2ForTests();
  });

  it("enriches the ANCHORED items (library-with-counterpart + catalog anchors) and touches nothing else", async () => {
    clearGroundingV2ForTests();
    setGroundingV2CatalogForTests(FIXTURE_ROWS, FIXTURE_ALIASES);
    stubEnv();
    let calls = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string | URL) => {
        calls += 1;
        const u = String(url);
        const id = u.includes("usda%3A2708403")
          ? "usda:2708403"
          : "off:8414532030107";
        return new Response(
          JSON.stringify([
            {
              id,
              name: id === "usda:2708403" ? "Rice, white, cooked" : "Romanesco",
              micronutrients_json: `{"sodiumMg": ${id === "usda:2708403" ? 1 : 12}}`,
              serving_options_json:
                id === "usda:2708403"
                  ? '[{"id":"cup","label":"كوب مطبوخ","unit":"cup","grams":158,"defaultAmount":1}]'
                  : "[]",
            },
          ]),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      }),
    );
    const items: Array<{ food: string; calories?: number; micros?: Record<string, number>; servingOptions?: Array<{ id: string; label: string; unit: string; grams: number; defaultAmount: number }> }> = [
      { food: "أرز أبيض مطبوخ", calories: 260 }, // library anchor + 0136 counterpart
      { food: "Romanesco", calories: 37 }, // catalog anchor (its own row id)
      { food: "طبق خيالي غير موجود إطلاقاً xyz123", calories: 500 }, // no anchor
    ];
    const enriched = await enrichPlanItemsWithCatalogMetadata(items);
    expect(enriched).toBe(2);
    expect(items[0].micros).toEqual({ sodiumMg: 1 });
    expect(items[0].servingOptions).toEqual([
      { id: "cup", label: "كوب مطبوخ", unit: "cup", grams: 158, defaultAmount: 1 },
    ]);
    expect(items[1].micros).toEqual({ sodiumMg: 12 });
    expect(items[1].servingOptions).toBeUndefined(); // [] → omitted
    expect(items[2].micros).toBeUndefined(); // honest: no anchor → untouched
    // the pass is ADDITIVE — pre-existing keys survive untouched
    expect(items[2].calories).toBe(500);
    // one fetch per unique counterpart id, cached per process
    const second = await enrichPlanItemsWithCatalogMetadata(items);
    expect(second).toBe(2);
    expect(calls).toBe(2); // the second pass served from cache — zero refetch
  });

  it("a spent budget skips the fetches silently (bounded by law)", async () => {
    clearGroundingV2ForTests();
    setGroundingV2CatalogForTests(FIXTURE_ROWS, FIXTURE_ALIASES);
    stubEnv();
    const fetchSpy = vi.fn(async () => {
      throw new Error("must not be called");
    });
    vi.stubGlobal("fetch", fetchSpy);
    const items: Array<{ food: string; calories?: number; micros?: Record<string, number>; servingOptions?: Array<{ id: string; label: string; unit: string; grams: number; defaultAmount: number }> }> = [{ food: "أرز أبيض مطبوخ", calories: 260 }];
    await expect(enrichPlanItemsWithCatalogMetadata(items, { budgetMs: 0 })).resolves.toBe(0);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(items[0].micros).toBeUndefined();
  });

  it("a COLD index means ZERO network and zero noise (v1-only behavior)", async () => {
    clearGroundingV2ForTests();
    stubEnv();
    const fetchSpy = vi.fn(async () => {
      throw new Error("must not be called");
    });
    vi.stubGlobal("fetch", fetchSpy);
    const items: Array<{ food: string; calories?: number; micros?: Record<string, number>; servingOptions?: Array<{ id: string; label: string; unit: string; grams: number; defaultAmount: number }> }> = [{ food: "أرز أبيض مطبوخ", calories: 260 }];
    await expect(enrichPlanItemsWithCatalogMetadata(items)).resolves.toBe(0);
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(items[0].micros).toBeUndefined();
  });

  it("GROUNDING_V2_ENABLED=0 pauses the enrichment pass too (one switch, whole tier)", async () => {
    clearGroundingV2ForTests();
    setGroundingV2CatalogForTests(FIXTURE_ROWS, FIXTURE_ALIASES);
    stubEnv();
    const fetchSpy = vi.fn(async () => {
      throw new Error("must not be called");
    });
    vi.stubGlobal("fetch", fetchSpy);
    const prev = process.env.GROUNDING_V2_ENABLED;
    process.env.GROUNDING_V2_ENABLED = "0";
    try {
      const items: Array<{ food: string; calories?: number; micros?: Record<string, number>; servingOptions?: Array<{ id: string; label: string; unit: string; grams: number; defaultAmount: number }> }> = [{ food: "أرز أبيض مطبوخ", calories: 260 }];
      await expect(enrichPlanItemsWithCatalogMetadata(items)).resolves.toBe(0);
      expect(fetchSpy).not.toHaveBeenCalled();
      expect(items[0].micros).toBeUndefined();
    } finally {
      if (prev === undefined) delete process.env.GROUNDING_V2_ENABLED;
      else process.env.GROUNDING_V2_ENABLED = prev;
    }
  });
});
