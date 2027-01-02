/**
 * PHASE 624 — FINAL CLOSURE ROUND (2027-01-02 — owner order «نفّذ جولة
 * الإغلاق النهائية للمتبقي من المرحلة 624»): the two residuals §12.7 of
 * docs/SITE-PAGES-REWRITING-PLAN.md recorded for the owner.
 *
 * What this canary pins (behavior + structure, never cosmetic counts):
 *   A. MEAL-SLOT DETECTOR — `detectMealSlot` reads the DEFINITE light-meal
 *      label («الوجبة الخفيفة» and its displayed twins) as the snack slot,
 *      on top of the STORED contract value «سناك» and every legacy keyword.
 *      The change is ADDITIVE: BASE_MEAL_TITLES, the prompt law and every
 *      stored plan row are untouched (owner order), and a legacy-verdict
 *      equivalence sweep proves that no other name changes classification.
 *      Integration: the single save chokepoint (`normalizeNutritionPlan`) and
 *      the local swap builder land the display label back onto the stored
 *      contract title.
 *   B. MEAL SCAN PANEL — the Arabic chip and the review-sheet header read
 *      «الوجبة الخفيفة» (the diary label tables' wording); the MealKey
 *      contract and the English label are untouched, and the old term is
 *      gone from the panel.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import {
  BASE_MEAL_TITLES,
  buildLocalReplacementMeal,
  canonicalMealTitle,
  detectMealSlot,
  type MealSlot,
} from "@/lib/ai-local";
import { normalizeNutritionPlan } from "@/lib/plan-generator";
import { displayMealTitle } from "@/lib/meal-title-display";

const repoRoot = process.cwd();
const src = (rel: string) => readFileSync(resolve(repoRoot, rel), "utf8");

/* ───────────────────────────── A · detector ───────────────────────────── */

describe("A · detectMealSlot reads the definite light-meal label (additive)", () => {
  it("the stored contract value and every legacy keyword keep their verdict", () => {
    for (const name of ["سناك", "سناك صباحي", "سناك مسائي", "سناك 1", "سناك 2", "سناك قبل النوم", "سناكس ذرة"]) {
      expect(detectMealSlot(name), name).toBe("snack");
    }
    for (const name of ["وجبة خفيفة", "وجبه خفيفه", "سندويتش", "وجبة خفيفة قبل النوم", "snack", "afternoon snack"]) {
      expect(detectMealSlot(name), name).toBe("snack");
    }
    // pre-existing and deliberately UNCHANGED: the English keywords match
    // lowercase only (registered as an observation — out of this order's scope)
    expect(detectMealSlot("Snack")).toBeNull();
    expect(detectMealSlot("Breakfast")).toBeNull();
    expect(detectMealSlot("الفطار")).toBe("breakfast");
    expect(detectMealSlot("الغداء")).toBe("lunch");
    expect(detectMealSlot("العشاء")).toBe("dinner");
  });

  it("the DEFINITE forms the member surfaces display are snack keywords now", () => {
    const definite = [
      // the diary label and the display bridge's output
      "الوجبة الخفيفة",
      "وجبة الخفيفة",
      // the bridge's qualified twins
      "الوجبة الخفيفة الصباحية",
      "الوجبة الخفيفة المسائية",
      // numbered + legacy compounds built on the definite label
      "الوجبة الخفيفة 1",
      "الوجبة الخفيفة قبل النوم",
      // the taa-marbuta / ha spelling pair on both nouns
      "وجبة الخفيفه",
      "وجبه الخفيفة",
      "وجبه الخفيفه",
      "الوجبه الخفيفه",
    ];
    for (const name of definite) expect(detectMealSlot(name), name).toBe("snack");
  });

  it("names that must NOT read as a snack (no over-match)", () => {
    // «وجبة» alone is not the light-meal phrase; a LIGHT lunch/dinner is still
    // its own slot (the masculine adjective «خفيف» is no snack keyword).
    expect(detectMealSlot("وجبة المتوسطي الأولى")).toBeNull();
    expect(detectMealSlot("وجبات اليوم")).toBeNull();
    expect(detectMealSlot("وجبة 1")).toBeNull();
    expect(detectMealSlot("غداء خفيف")).toBe("lunch");
    expect(detectMealSlot("عشاء خفيف")).toBe("dinner");
    expect(detectMealSlot("")).toBeNull();
    expect(detectMealSlot("   ")).toBeNull();
    expect(detectMealSlot(undefined)).toBeNull();
    expect(detectMealSlot(null)).toBeNull();
  });

  it("LEGACY EQUIVALENCE — outside the definite phrase, every verdict is the pre-change one", () => {
    // The pre-change detector, frozen verbatim (the 2027-01-02 baseline).
    const legacySlot = (rawName: string | undefined | null): MealSlot | null => {
      const n = String(rawName || "");
      if (!n.trim()) return null;
      if (/سناك|سناكس|وجبه خفيفه|وجبة خفيفة|خفيفه|snack|سندويتش/.test(n)) return "snack";
      if (/افطار|إفطار|فطور|فطار|breakfast/.test(n)) return "breakfast";
      if (/غداء|غدا|lunch/.test(n)) return "lunch";
      if (/عشاء|عشا|dinner/.test(n)) return "dinner";
      return null;
    };
    const DEFINITE = /وجب[ةه]\s+الخفيف[ةه]/;
    const prefixes = ["", "ال", "وجبة ", "وجبة ال", "وجبات ", "وجبة خفيفة ", "الوجبة الخفيفة ", "سناك ", "قبل النوم ", "بعد التمرين ", "وجبة الخفيفة "];
    const cores = [
      "فطار", "الفطار", "إفطار", "فطور", "غداء", "الغداء", "عشاء", "العشاء", "سناك", "سناك صباحي",
      "خفيفه", "خفيفة", "خفيف", "وجبة خفيفة", "وجبة الخفيفة", "وجبة الخفيفه", "وجبه خفيفه", "وجبه الخفيفه",
      "سندويتش", "Snack", "Lunch", "Breakfast", "Dinner", "1", "2", "البحرية", "بالحليب", "",
    ];
    let compared = 0;
    let changed = 0;
    for (const p of prefixes) {
      for (const c of cores) {
        const name = p + c;
        if (!name.trim()) continue;
        const now = detectMealSlot(name);
        if (DEFINITE.test(name)) {
          // the ONLY class allowed to differ — and it must be the snack slot
          if (now !== legacySlot(name)) changed++;
          expect(now, name).toBe("snack");
        } else {
          expect(now, name).toBe(legacySlot(name));
        }
        compared++;
      }
    }
    expect(compared).toBeGreaterThan(250);
    // the definite phrase did add recognitions (the sweep is not vacuous)
    expect(changed).toBeGreaterThan(0);
  });

  it("canonicalization lands the display label onto the STORED contract title", () => {
    // positional index 0 of a 3-meal layout used to make this «الفطار»
    expect(canonicalMealTitle("الوجبة الخفيفة", 0, 3)).toBe("سناك");
    expect(canonicalMealTitle("الوجبة الخفيفة", 2, 4)).toBe("سناك");
    expect(canonicalMealTitle("الوجبة الخفيفة الصباحية", 1, 5)).toBe("سناك صباحي");
    expect(canonicalMealTitle("الوجبة الخفيفة المسائية", 5, 6)).toBe("سناك مسائي");
    expect(canonicalMealTitle("وجبة الخفيفه", 1, 4)).toBe("سناك");
    // the display bridge's own output survives a detect→canonical→display round trip
    for (const stored of ["سناك", "سناك صباحي", "سناك مسائي"]) {
      const shown = displayMealTitle(stored);
      expect(displayMealTitle(canonicalMealTitle(shown, 2, 4)), stored).toBe(shown);
    }
  });

  it("INTEGRATION · the save chokepoint writes the contract title for a definite-labelled plan", () => {
    // a coach-typed 4-meal plan carrying the Arabic label the UI shows
    const typed = normalizeNutritionPlan({
      meals: [
        { name: "الفطار", items: [{ food: "شوفان", amount: "60 جم", calories: 220 }] },
        { name: "الغداء", items: [{ food: "صدر دجاج", amount: "150 جم", calories: 250 }] },
        { name: "الوجبة الخفيفة", items: [{ food: "زبادي يوناني", amount: "200 جم", calories: 120 }] },
        { name: "العشاء", items: [{ food: "سمك مشوي", amount: "150 جم", calories: 200 }] },
      ],
    });
    expect(typed.meals.map((m) => m.name)).toEqual(["الفطار", "الغداء", "سناك", "العشاء"]);
    // every display form in one plan: qualified twins keep their qualifier,
    // two plain snacks are numbered by the canonicalizer (the existing law)
    const allForms = normalizeNutritionPlan({
      meals: [
        { name: "الوجبة الخفيفة", items: [{ food: "موز", amount: "100 جم", calories: 90 }] },
        { name: "الوجبة الخفيفة الصباحية", items: [{ food: "تمر", amount: "30 جم", calories: 85 }] },
        { name: "الوجبة الخفيفة المسائية", items: [{ food: "لوز", amount: "15 جم", calories: 87 }] },
        { name: "سناك", items: [{ food: "تفاح", amount: "100 جم", calories: 52 }] },
      ],
    });
    expect(allForms.meals.map((m) => m.name)).toEqual(["سناك 1", "سناك صباحي", "سناك مسائي", "سناك 2"]);
    // what the member then SEES stays the MSA label
    expect(allForms.meals.map((m) => displayMealTitle(m.name))).toEqual([
      "وجبة خفيفة 1",
      "وجبة خفيفة صباحية",
      "وجبة خفيفة مسائية",
      "وجبة خفيفة 2",
    ]);
    // the stored contract constant is byte-identical
    expect(BASE_MEAL_TITLES).toEqual({ breakfast: "الفطار", lunch: "الغداء", dinner: "العشاء", snack: "سناك" });
  });

  it("INTEGRATION · the local swap builder titles a definite-labelled meal as the snack slot", () => {
    const meal = buildLocalReplacementMeal({
      originalMeal: { name: "الوجبة الخفيفة", items: [{ food: "زبادي يوناني", amount: "200 جم", calories: 120 }] },
      targetCalories: 250,
    });
    expect(meal).not.toBeNull();
    // positional index 1 of a 3-meal layout used to make this «الغداء»
    expect(meal!.name).toBe("سناك");
    expect(meal!.items.length).toBeGreaterThanOrEqual(2);
  });

  it("the regeneration path keeps reading the slot through the same detector", () => {
    const gen = src("src/lib/plan-generator.ts");
    expect(gen).toMatch(/function detectSlotIndex\(mealName: string \| undefined \| null\): number \{\s*const slot = detectMealSlot\(mealName\);/);
    expect(gen).toContain('if (slot === "snack") return 2;');
    expect(gen).toContain("detectSlotIndex(meal.name),");
  });
});

/* ─────────────────────── B · meal scan panel label ─────────────────────── */

describe("B · MealScanPanel shows «الوجبة الخفيفة» with the contract untouched", () => {
  const panel = src("src/components/diary/MealScanPanel.tsx");

  /** Run the component's own MEAL_TEXT definition for every key × language. */
  function runMealText() {
    const lines = panel.split("\n");
    const start = lines.findIndex((l) => l.startsWith("const MEAL_TEXT = (m: MealKey, isAr: boolean) =>"));
    expect(start).toBeGreaterThan(-1);
    const body = lines.slice(start, start + 4).join("\n").replace("const MEAL_TEXT = ", "return ");
    // the definition evaluates to the arrow itself — invoke the factory once
    const factory = new Function(`${body.replace("(m: MealKey, isAr: boolean)", "(m, isAr)")};`) as () => (
      m: "breakfast" | "lunch" | "dinner" | "snack",
      isAr: boolean,
    ) => string;
    const fn = factory();
    const keys = ["breakfast", "lunch", "dinner", "snack"] as const;
    return { ar: keys.map((k) => fn(k, true)), en: keys.map((k) => fn(k, false)) };
  }

  it("the Arabic labels read the diary's MSA wording and the old term is gone", () => {
    const { ar, en } = runMealText();
    expect(ar).toEqual(["الفطور", "الغداء", "العشاء", "الوجبة الخفيفة"]);
    expect(en).toEqual(["Breakfast", "Lunch", "Dinner", "Snack"]);
    expect(panel).not.toContain("سناك");
    for (const label of ar) expect(label).not.toMatch(/[A-Za-z]/);
  });

  it("the MealKey contract and both render sites are unchanged", () => {
    expect(panel).toContain('const MEALS: MealKey[] = ["breakfast", "lunch", "dinner", "snack"];');
    expect(panel).toMatch(/import \{[^}]*type MealKey[^}]*\} from "@\/lib\/data\/food-logs";/);
    // exactly the two render sites call the one label function
    expect(panel.match(/MEAL_TEXT\(/g)).toHaveLength(2);
    expect(panel).toContain("{MEAL_TEXT(m, isAr)}");
    expect(panel).toContain("{MEAL_TEXT(meal, isAr)}");
  });

  it("the sibling diary table carries the same Arabic snack label (one wording)", () => {
    const ideas = src("src/components/diary/MealIdeasPanel.tsx");
    const pick = (text: string) => text.match(/snack: "([^"]+)"/)![1];
    expect(pick(ideas)).toBe("الوجبة الخفيفة");
    expect(pick(panel)).toBe(pick(ideas));
  });
});
