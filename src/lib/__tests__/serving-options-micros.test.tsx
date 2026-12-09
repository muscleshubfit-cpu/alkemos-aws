import { describe, it, expect, vi } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { render, screen, fireEvent } from "@testing-library/react";
import {
  MICROS_18,
  microMeta,
  scaleMicros,
  servingGramsFor,
  scalePer100g,
  type MicroNutrientMeta,
} from "@/lib/nutrition-totals";
import { calculateNutrition, type Food } from "@/lib/foods-shared";
import { buildLogInsert } from "@/lib/data/food-logs";
import { ServingOptionsPicker } from "@/components/foods/ServingOptionsPicker";
import { MicrosPanel } from "@/components/foods/MicrosPanel";
import { FOODS } from "@/lib/foods";

/**
 * serving-options-micros.test.ts — F1-ب canary (openCalory integration
 * review Wave 2 item 2 «خيارات التقديم والمغذيات الدقيقة» — owner order
 * 2026-11-29 «نفّذ البند التالي غير المنفذ حسب ترتيب الخطة المعتمدة في
 * المستودع»: docs/opencalory-integration-review-2026-11-28/
 * 04-PHASED-PLAN-AR.md §F1-ب).
 *
 * Pins the FOUR acceptance criteria:
 *
 *   (1) «defaultGrams القائم لا يُمس (توافق خلفي كامل)» — the library's
 *       defaultGrams values are pinned; the two pick flows keep their
 *       HISTORICAL prefill expressions verbatim; the historical pure math
 *       (scalePer100g / calculateNutrition) is regression-pinned.
 *   (2) «خيار التقديم يُطبَّق بتحجيم per-100g الحالي» — a serving option
 *       resolves to grams ONLY; the macros come from the SAME per-100g
 *       scaling; the surfaces write the grams through the EXISTING
 *       amount/recalc paths (source pins + behavior).
 *   (3) «عرض المغذيات الدقيقة بفلسفة حياد الالتزام (بلا إنذارات
 *       عقابية)» — the rendered panel carries values + units + labels and
 *       NOTHING judgmental: no warnings, no verdicts, no alert roles, no
 *       red/amber coloring.
 *   (4) «مصدر كل قيمة موثق (لا اختلاق — قانون أمانة البيانات)» — the
 *       18-key table maps the catalog pipeline's OWN Micronutrients
 *       interface keys EXACTLY (cross-file pin); absent nutrients are
 *       absent; unknown keys ignored; values freeze into the diary
 *       snapshot as private copies; the panel names its source + tier.
 *
 * Plus the scope laws: zero source-project reference on user-facing
 * surfaces (constraint 5, the 543 احتياط أقصى precedent) and the
 * additive-only shape of every type this frame touched.
 */

const repoRoot = resolve(__dirname, "../../..");
const srcOf = (rel: string) => readFileSync(resolve(repoRoot, rel), "utf8");
const view = () => srcOf("src/components/views/DiaryView.tsx");
const coach = () => srcOf("src/components/views/CoachClientView.tsx");
const picker = () => srcOf("src/components/foods/ServingOptionsPicker.tsx");
const panel = () => srcOf("src/components/foods/MicrosPanel.tsx");

// ── fixtures ───────────────────────────────────────────────────────────────
const fixtureMicros = {
  sodiumMg: 400,
  potassiumMg: 350,
  calciumMg: 120,
  ironMg: 1.2,
  magnesiumMg: 27,
  zincMg: 1.1,
  vitaminAMcg: 15,
  vitaminCMg: 0,
  vitaminDMcg: 0.1,
  vitaminB6Mg: 0.6,
  vitaminB12Mcg: 0.3,
  folateMcg: 4,
  sugarG: 0,
  saturatedFatG: 1.3,
  cholesterolMg: 85,
  caffeineMg: 0,
};

const cupOptions = [
  { id: "cup", label: "cup (158 g)", unit: "cup", grams: 158, defaultAmount: 1 },
  { id: "tbsp", label: "tbsp (16 g)", unit: "tbsp", grams: 16, defaultAmount: 1 },
];

/* ════════════════════════════════════════════════════════════════════════ */
/* §1 — criterion 1: defaultGrams untouched — full backward compat        */
/* ══════════════════════════════════════════════════════════════════════ */
describe("F1-ب criterion 1 — defaultGrams القائم لا يُمس (توافق خلفي كامل)", () => {
  it("the library's defaultGrams values are unchanged (known rows pinned)", () => {
    const by = (slug: string) => FOODS.find((f) => f.slug === slug);
    expect(by("chicken-breast")?.defaultGrams).toBe(150);
    expect(by("eggs")?.defaultGrams).toBe(100);
    expect(by("tuna")?.defaultGrams).toBe(100);
  });

  it("TOOL-SERVING-TRUTH (2026-12-10): the diary's pick prefill is the DOCUMENTED serving — the retired `defaultGrams ?? 100` is gone", () => {
    // the corrective review of 7eb265b4: the member's amount is the
    // row's OWN documented serving (defaultGrams, else its documented
    // household option) — a row that documents none leaves the amount
    // EMPTY and asks (never a fabricated 100).
    expect(view()).toContain("const doc = documentedServingGrams(r);");
    expect(view()).toContain('grams: doc !== null ? String(doc) : ""');
    expect(view()).not.toContain("r.defaultGrams ?? 100");
  });

  it("the coach editor's pick keeps the HISTORICAL prefill ladder (parseGrams ?? defaultGrams ?? 100)", () => {
    expect(coach()).toContain("parseGrams(item.amount) ?? row.defaultGrams ?? 100");
  });

  it("the historical per-100g scaling is regression-pinned (scalePer100g math untouched)", () => {
    const per100g = { calories: 165, protein: 31, carbs: 0, fat: 3.6 };
    expect(scalePer100g(per100g, 150)).toEqual({
      calories: 248, // Math.round(165 × 1.5) = 247.5 → 248
      protein_g: 47, // Math.round(31 × 1.5) = 46.5 → 47
      carbs_g: 0,
      fat_g: 5, // Math.round(3.6 × 1.5) = 5.4 → 5
    });
  });

  it("the public calculator's fiber/sugar math is untouched (calculateNutrition regression)", () => {
    const food: Food = {
      slug: "x",
      nameAr: "اختبار",
      nameEn: "Test",
      category: "protein",
      per100g: { calories: 100, protein: 10, carbs: 20, fat: 3, fiber: 2, sugar: 5 },
      defaultServingAr: "1",
      defaultServingEn: "1",
      defaultGrams: 100,
      tags: [],
    };
    expect(calculateNutrition(food, 200)).toEqual({
      grams: 200,
      calories: 200,
      protein: 20,
      carbs: 40,
      fat: 6,
      fiber: 4,
      sugar: 10,
    });
  });

  it("serving options render ONLY when the row carries them (rows without them leave the amount to the member)", () => {
    // The diary gates the picker behind the row's own field:
    expect(view()).toContain("composeServingOptions && composeServingOptions.length > 0");
    // The coach gates the chips behind the BOUND row's own field:
    expect(coach()).toContain("boundFoods[`${mealIdx}:${itemIdx}`]?.servingOptions?.length");
    // TOOL-SERVING-TRUTH: no serving option ever REPLACES the prefill at
    // pick time — the pick fills form.grams from the row's documented
    // serving only (pinned above); none documented → the member is
    // asked (empty amount + the honest-ask hint).
  });
});

/* ════════════════════════════════════════════════════════════════════════ */
/* §2 — criterion 2: the serving rides the EXISTING per-100g scaling      */
/* ══════════════════════════════════════════════════════════════════════ */
describe("F1-ب criterion 2 — خيار التقديم يُطبَّق بتحجيم per-100g الحالي", () => {
  it("servingGramsFor: option.grams × amount — the whole resolution (cup/spoon math)", () => {
    expect(servingGramsFor(cupOptions[0], 1)).toBe(158);
    expect(servingGramsFor(cupOptions[0], 2)).toBe(316);
    expect(servingGramsFor({ grams: 5 }, 1.5)).toBe(7.5);
  });

  it("servingGramsFor: honest nulls — a broken option/amount never yields a guessed grams", () => {
    expect(servingGramsFor(null, 1)).toBeNull();
    expect(servingGramsFor({ grams: 0 }, 1)).toBeNull();
    expect(servingGramsFor({ grams: -5 }, 1)).toBeNull();
    expect(servingGramsFor({ grams: 158 }, 0)).toBeNull();
    expect(servingGramsFor({ grams: 158 }, -1)).toBeNull();
    expect(servingGramsFor({ grams: NaN }, 1)).toBeNull();
  });

  it("the chain: serving → grams → the SAME scalePer100g produces the macros (no separate serving math)", () => {
    const per100g = { calories: 165, protein: 31, carbs: 0, fat: 3.6 };
    const grams = servingGramsFor(cupOptions[0], 1)!; // 158g cup
    expect(grams).toBe(158);
    const macros = scalePer100g(per100g, grams);
    expect(macros.calories).toBe(Math.round(165 * 1.58)); // 261 — one law, one path
    expect(macros.protein_g).toBe(Math.round(31 * 1.58));
  });

  it("the coach chips write the option's grams into the AMOUNT cell through the EXISTING recalc path", () => {
    const src = coach();
    // the chip writes grams + the gram marker — parseGrams reads it on the
    // amount path, and the session-bound per-100g row rescales (untouched).
    expect(src).toContain('updateMealItem(mealIdx, itemIdx, "amount", `${Math.round(o.grams)} ${isAr ? "جرام" : "g"}`)');
  });

  it("the diary picker pushes its resolution into the SAME grams field the compose form owns", () => {
    expect(view()).toContain(
      'onGrams={(grams) => setForm({ ...form, grams: String(grams) })}',
    );
  });

  it("BEHAVIOR — the picker resolves a serving into grams and pushes it (fireEvent)", () => {
    const onGrams = vi.fn();
    render(<ServingOptionsPicker isAr={false} options={cupOptions} onGrams={onGrams} />);
    const amount = screen.getByLabelText("Number of units");
    expect(amount).toBeTruthy();
    fireEvent.change(amount, { target: { value: "2" } });
    expect(onGrams).toHaveBeenLastCalledWith(316); // 158g × 2 — criterion 2
  });
});

/* ════════════════════════════════════════════════════════════════════════ */
/* §3 — criterion 3: حياد الالتزام — neutral display, no punitive alarms   */
/* ══════════════════════════════════════════════════════════════════════ */
describe("F1-ب criterion 3 — عرض المغذيات الدقيقة بفلسفة «حياد الالتزام»", () => {
  const JUDGMENT_RE =
    /تحذير|احذر|خطر|مرتفع|منخفض|تجاوز|ممنوع|سيئ|نقص|exceed|verdict|danger|caution/i;

  it("BEHAVIOR — the rendered panel shows labels + values + units ONLY (no judgmental vocabulary, no alerts)", () => {
    const { container } = render(
      <MicrosPanel isAr={false} micros={fixtureMicros} grams={100} />,
    );
    const text = container.textContent ?? "";
    // values + units render (the fixture's 400mg sodium at 100g = 400):
    expect(text).toContain("Sodium");
    expect(text).toContain("400");
    expect(text).toContain("mg");
    // and NOTHING judgmental rides the surface (حياد الالتزام):
    const judgmental = text.match(JUDGMENT_RE);
    expect(judgmental, `judgmental text found: ${judgmental}`).toBeNull();
  });

  it("BEHAVIOR — no alert/announcement roles, no red/amber verdict coloring on the panel", () => {
    const { container } = render(
      <MicrosPanel isAr={true} micros={fixtureMicros} grams={150} />,
    );
    expect(container.querySelector('[role="alert"]')).toBeNull();
    expect(container.querySelector('[aria-live]')).toBeNull();
    const html = container.innerHTML;
    expect(html).not.toMatch(/text-(red|amber|orange|rose|destructive)|bg-(red|amber|rose)/);
  });

  it("BEHAVIOR — bilingual: the same record renders Arabic labels (ar) and English labels (en)", () => {
    const { container: ar } = render(
      <MicrosPanel isAr={true} micros={fixtureMicros} grams={100} />,
    );
    expect(ar.textContent).toContain("صوديوم");
    expect(ar.textContent).not.toContain("Sodium");
    const { container: en } = render(
      <MicrosPanel isAr={false} micros={fixtureMicros} grams={100} />,
    );
    expect(en.textContent).toContain("Sodium");
    expect(en.textContent).not.toContain("صوديوم");
  });

  it("BEHAVIOR — values scale with the grams the surface holds (the member sees the amount he is logging)", () => {
    const { container } = render(
      <MicrosPanel isAr={false} micros={fixtureMicros} grams={50} />,
    );
    expect(container.textContent).toContain("200"); // 400mg × 0.5
    const { container: full } = render(
      <MicrosPanel isAr={false} micros={fixtureMicros} grams={100} />,
    );
    expect(full.textContent).toContain("400");
  });
});

/* ════════════════════════════════════════════════════════════════════════ */
/* §4 — criterion 4: مصدر كل قيمة موثق — لا اختلاق                        */
/* ══════════════════════════════════════════════════════════════════════ */
describe("F1-ب criterion 4 — مصدر كل قيمة موثق (لا اختلاق — قانون أمانة البيانات)", () => {
  it("the 18-key table maps the catalog pipeline's OWN Micronutrients interface keys EXACTLY (cross-file pin)", () => {
    const pipelineTypes = srcOf("scripts/food-catalog/src/types.ts");
    const block = pipelineTypes.match(/export interface Micronutrients \{([\s\S]*?)\n\}/);
    expect(block).toBeTruthy();
    const pipelineKeys = (block![1].match(/^\s{2}(\w+)\??:/gm) ?? []).map((k) =>
      k.trim().replace("?:", "").replace(":", ""),
    );
    // the pipeline interface carries the 18 keys + its index signature —
    // the index signature line ([key: string]...) is NOT a nutrient.
    const nutrientKeys = pipelineKeys.filter((k) => !k.startsWith("["));
    const tableKeys = MICROS_18.map((m) => m.key);
    expect(nutrientKeys.sort()).toEqual([...tableKeys].sort());
    expect(tableKeys.length).toBe(18);
  });

  it("MICROS_18: 18 unique keys, every label bilingual and non-empty, units valid", () => {
    expect(new Set(MICROS_18.map((m) => m.key)).size).toBe(18);
    for (const m of MICROS_18 as MicroNutrientMeta[]) {
      expect(m.labelAr.length).toBeGreaterThan(1);
      expect(m.labelEn.length).toBeGreaterThan(1);
      expect(["mg", "mcg", "g"]).toContain(m.unit);
    }
  });

  it("microMeta: a known key resolves, an unknown key resolves to null (no invented labels)", () => {
    expect(microMeta("sodiumMg")?.labelEn).toBe("Sodium");
    expect(microMeta("inventedNutrient")).toBeNull();
  });

  it("scaleMicros: absent means absent — unknown keys ignored, non-finite dropped, never a zero that reads as measured", () => {
    expect(scaleMicros({ sodiumMg: 400 }, 100)).toEqual({ sodiumMg: 400 });
    expect(scaleMicros({ inventedKey: 12 }, 100)).toEqual({});
    expect(scaleMicros({ sodiumMg: NaN, potassiumMg: "abc" as unknown as number }, 100)).toEqual({});
    expect(scaleMicros(undefined, 100)).toEqual({});
    expect(scaleMicros({ sodiumMg: 400 }, 0)).toEqual({});
    expect(scaleMicros({ sodiumMg: 400 }, -10)).toEqual({});
  });

  it("scaleMicros: the SAME ×grams/100 law with 1-decimal rounding (fiber/sugar precedent)", () => {
    expect(scaleMicros({ ironMg: 1.2 }, 250)).toEqual({ ironMg: 3 }); // 1.2 × 2.5 = 3
    expect(scaleMicros({ ironMg: 1.2 }, 50)).toEqual({ ironMg: 0.6 });
    expect(scaleMicros({ sodiumMg: 400 }, 50)).toEqual({ sodiumMg: 200 });
  });

  it("BEHAVIOR — the panel renders NOTHING when the record is empty (absent means absent)", () => {
    const { container } = render(<MicrosPanel isAr={false} micros={{}} grams={100} />);
    expect(container.innerHTML).toBe("");
    const { container: nil } = render(
      <MicrosPanel isAr={false} micros={undefined} grams={100} />,
    );
    expect(nil.innerHTML).toBe("");
  });

  it("BEHAVIOR — the panel NAMES its source + accuracy tier (documented values, not anonymous ones)", () => {
    const { container } = render(
      <MicrosPanel
        isAr={true}
        micros={fixtureMicros}
        grams={100}
        source={{ source: "catalog", accuracyTier: 2 }}
      />,
    );
    const text = container.textContent ?? "";
    expect(text).toContain("المصدر: كتالوج الأغذية المفتوح");
    expect(text).toContain("مستوى دقة 2 من 4");
    expect(text).toContain("بلا أي تقييم");
  });

  it("BEHAVIOR — without a source, no source line is invented", () => {
    const { container } = render(
      <MicrosPanel isAr={false} micros={fixtureMicros} grams={100} />,
    );
    expect(container.textContent).not.toContain("Source:");
  });

  it("the diary snapshot freezes the picked row's micros as a PRIVATE COPY (mutation immunity)", () => {
    const liveRowMicros = { sodiumMg: 400, potassiumMg: 350 };
    const insert = buildLogInsert({
      user_id: "user-a",
      log_date: "2026-11-29",
      meal: "lunch",
      name: "Catalog row",
      source: "catalog",
      grams: 100,
      snapshot: {
        calories: 165,
        protein: 31,
        carbs: 0,
        fat: 3.6,
        micros: liveRowMicros,
      },
    });
    const frozen = insert.nutrition_snapshot.micros;
    expect(frozen).toEqual({ sodiumMg: 400, potassiumMg: 350 });
    expect(frozen).not.toBe(liveRowMicros); // a copy, not a reference
    liveRowMicros.sodiumMg = 99999; // the "later catalog edit"
    expect(frozen!.sodiumMg).toBe(400); // never reaches the logged row
  });

  it("the snapshot carries NO micros key when the picked row had none (honest absence)", () => {
    const insert = buildLogInsert({
      user_id: "user-a",
      log_date: "2026-11-29",
      meal: "lunch",
      name: "Plain row",
      source: "library",
      grams: 150,
      snapshot: { calories: 165, protein: 31, carbs: 0, fat: 3.6 },
    });
    expect(insert.nutrition_snapshot).not.toHaveProperty("micros");
  });

  it("the snapshot freeze filters non-finite entries (garbage never rides into the row)", () => {
    const insert = buildLogInsert({
      user_id: "user-a",
      log_date: "2026-11-29",
      meal: "lunch",
      name: "Dirty row",
      source: "catalog",
      grams: 100,
      snapshot: {
        calories: 100,
        protein: 5,
        carbs: 1,
        fat: 1,
        micros: { sodiumMg: 400, badKey: Number.NaN },
      },
    });
    expect(insert.nutrition_snapshot.micros).toEqual({ sodiumMg: 400 });
  });
});

/* ════════════════════════════════════════════════════════════════════════ */
/* §5 — scope laws: constraint 5 + additive-only types                     */
/* ══════════════════════════════════════════════════════════════════════ */
describe("F1-ب scope laws — zero source references on user-facing surfaces + additive-only", () => {
  it("constraint 5: no source-project reference on the user-facing surfaces (الاحتياط الأقصى — 543 precedent)", () => {
    for (const [name, src] of [
      ["DiaryView", view()],
      ["ServingOptionsPicker", picker()],
      ["MicrosPanel", panel()],
    ] as const) {
      expect(src.match(/opencalory/gi), `${name} carries a source reference`).toBeNull();
    }
  });

  it("NutritionSnapshotJson extends ADDITIVELY (jsonb schemaless — zero migration, F2-أ §6.2 promise)", () => {
    const types = srcOf("src/lib/supabase/types.ts");
    // the four macros + fiber/sugar remain required/optional as 0135 set them:
    expect(types).toMatch(/calories: number;\s*\n\s*protein: number;/);
    // micros rides as the additive optional field:
    expect(types).toContain("micros?: Record<string, number>;");
  });

  it("the search contract's additive fields ride untouched (the route and its module are not re-edited by this frame)", () => {
    // The F1-أ route already carries servingOptions/micros as additive
    // optional fields — this frame consumes them, it does not reshape them.
    const route = srcOf("src/app/api/food-search/route.ts");
    expect(route).toContain("servingOptions?:");
    expect(route).toContain("micros?: Record<string, number>;");
  });
});
