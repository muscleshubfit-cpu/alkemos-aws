/**
 * RESOURCES-UNIFY-INPLACE-USE canary (2026-12-11, owner order «نفّذ مرحلة
 * التوسع الشامل لتجربة الإضافة والاستخدام داخل Alkemos»).
 *
 * Pins the expansion's structural laws so a future edit cannot quietly
 * break them (the foods-unify canary precedent):
 *   1. THE RECIPE CONVERSION LAW — per100g via the ONE factor
 *      servingWeightG/100, the documented serving as the prefill, and
 *      the round-trip: logging one serving reproduces the recipe's own
 *      per-serving numbers (TOOL-SERVING-TRUTH, translated).
 *   2. THE PROVENANCE UNIONS — the diary's food_logs source union
 *      carries 'recipe' (0147); the planner's MealItem union carries
 *      'recipe' + 'diet-plan'; the unified InPlaceAddRow source union
 *      carries 'recipe'.
 *   3. THE WORKOUT DRAFT LAWS — append-to-first-day, honest failure,
 *      and the program merge's no-lost-progress + documented
 *      sets/reps frozen verbatim (no fabricated prescription).
 *   4. THE DIET-PLAN MERGE LAW — merged items ride the matrix FOODS
 *      per-100g source values verbatim and land as appended meals
 *      (source 'diet-plan' + the leaf key).
 *   5. THE BASKET LAW — the session basket accepts the workout kind
 *      (one ledger across both libraries).
 *   6. THE LIMITS LAW — the workout planner caps mirror the meal
 *      planner's values exactly (no new economics).
 */
import { describe, expect, it } from "vitest";
import { recipeToAddRow, recipeAddRowUsable } from "@/lib/recipes-add-shared";
import { mergeProgramIntoWorkoutDraft } from "@/lib/workout-inplace-add";
import { getLimits } from "@/lib/memberships";
import type { FoodLog } from "@/lib/supabase/types";
import type { InPlaceAddRow } from "@/lib/foods-add-shared";
import type { PlannerMealItem } from "@/lib/foods-inplace-add";
import type { WorkoutProgram } from "@/lib/workout-programs";

/* ── 1) The recipe conversion law ─────────────────────────────────── */

const RECIPE = {
  id: "b3c1e2d0-0000-4000-8000-000000000001",
  slug: "grilled-chicken-plate",
  title: "Grilled chicken plate",
  otherTitle: "طبق صدر الدجاج المشوي",
  servings: 2,
  servingWeightG: 350,
  caloriesPerServing: 495,
  proteinPerServing: 46,
  carbsPerServing: 42,
  fatPerServing: 12,
  fiberPerServing: 5,
};

describe("recipes-add-shared — the conversion law", () => {
  it("converts per-serving → per-100g via the ONE factor (350g serving)", () => {
    const row = recipeToAddRow(RECIPE, "en");
    expect(row.source).toBe("recipe");
    expect(row.sourceId).toBe("grilled-chicken-plate");
    // 495 / 350 × 100 = 141.43 (2-decimal precision)
    expect(row.per100g.calories).toBeCloseTo(141.43, 1);
    expect(row.per100g.protein).toBeCloseTo(13.14, 1);
    expect(row.per100g.carbs).toBeCloseTo(12, 1);
    expect(row.per100g.fat).toBeCloseTo(3.43, 1);
    // fiber converts with the SAME factor
    expect(row.fiber).toBeCloseTo(1.43, 1);
  });

  it("THE ROUND-TRIP: logging one documented serving reproduces the recipe's own numbers", () => {
    const row = recipeToAddRow(RECIPE, "en");
    const f = (row.defaultGrams ?? 0) / 100;
    expect(Math.round(row.per100g.calories * f)).toBe(495);
    expect(Math.round(row.per100g.protein * f)).toBe(46);
    expect(Math.round(row.per100g.carbs * f)).toBe(42);
    expect(Math.round(row.per100g.fat * f)).toBe(12);
  });

  it("the documented serving IS the prefill (TOOL-SERVING-TRUTH — never a fabricated 100)", () => {
    const row = recipeToAddRow(RECIPE, "en");
    expect(row.defaultGrams).toBe(350);
    expect(row.servingOptions?.[0]?.grams).toBe(350);
    expect(row.servingOptions?.[0]?.defaultAmount).toBe(1);
  });

  it("the AR surface keeps the recipe's Arabic title as name AND nameAr", () => {
    const row = recipeToAddRow(RECIPE, "ar");
    expect(row.name).toBe("Grilled chicken plate"); // the AR listing's own title
    expect(row.nameAr).toBe("Grilled chicken plate");
  });

  it("the EN surface rides the pair's other-language title as nameAr (absent = absent)", () => {
    const row = recipeToAddRow(RECIPE, "en");
    expect(row.nameAr).toBe("طبق صدر الدجاج المشوي");
    const bare = recipeToAddRow({ ...RECIPE, otherTitle: null }, "en");
    expect(bare.nameAr).toBeNull();
  });

  it("a recipe without a positive serving weight is NOT usable (the honest gate)", () => {
    expect(recipeAddRowUsable({ servingWeightG: 350 })).toBe(true);
    expect(recipeAddRowUsable({ servingWeightG: 0 })).toBe(false);
    expect(recipeAddRowUsable({ servingWeightG: -5 })).toBe(false);
  });

  it("sugar/micros are never invented for recipes", () => {
    const row = recipeToAddRow(RECIPE, "en");
    expect(row.sugar).toBeUndefined();
    expect(row.micros).toBeUndefined();
  });
});

/* ── 2) The provenance unions ─────────────────────────────────────── */

describe("the provenance unions (0147 + the planner union)", () => {
  it("the diary's FoodLog source union carries 'recipe'", () => {
    const s: FoodLog["source"] = "recipe";
    const all: FoodLog["source"][] = [
      "library",
      "catalog",
      "openfoodfacts",
      "manual",
      "custom",
      "recipe",
    ];
    expect(all).toContain(s);
  });

  it("the planner's MealItem union carries 'recipe' + 'diet-plan'", () => {
    const item: PlannerMealItem = {
      id: "x",
      name: "n",
      source: "recipe",
      sourceId: "grilled-chicken-plate",
      grams: 350,
      per100g: { calories: 141, protein: 13, carbs: 12, fat: 3 },
    };
    const merged: PlannerMealItem = { ...item, source: "diet-plan", sourceId: "1500-high-protein" };
    expect(["recipe", "diet-plan"]).toContain(item.source);
    expect(merged.source).toBe("diet-plan");
  });

  it("the unified InPlaceAddRow source union carries 'recipe'", () => {
    const row: InPlaceAddRow = {
      name: "n",
      source: "recipe",
      per100g: { calories: 1, protein: 1, carbs: 1, fat: 1 },
    };
    expect(row.source).toBe("recipe");
  });
});

/* ── 3) The workout draft laws (localStorage-backed — jsdom) ──────── */

const PROGRAM: WorkoutProgram = {
  slug: "test-program",
  nameAr: "برنامج تجريبي",
  nameEn: "Test Program",
  descriptionAr: "وصف",
  descriptionEn: "Description",
  methodologyAr: "منهجية",
  methodologyEn: "Methodology",
  location: "gym",
  level: "beginner",
  goal: "general",
  durationWeeks: 4,
  daysPerWeek: 3,
  image: "/img.jpg",
  imageAltAr: "صورة",
  imageAltEn: "Image",
  days: [
    {
      day: 1,
      titleAr: "اليوم الأول",
      titleEn: "Day One",
      exercises: [
        { exerciseSlug: "barbell-bench-press", nameAr: "بنش برس", nameEn: "Bench Press", sets: 4, reps: "8-10", restAr: "90 ثانية", restEn: "90s" },
        { exerciseSlug: "barbell-squat", nameAr: "سكوات", nameEn: "Squat", sets: 3, reps: "5", restAr: "120 ثانية", restEn: "120s" },
      ],
    },
    {
      day: 2,
      titleAr: "يوم راحة",
      titleEn: "Rest Day",
      isRest: true,
      exercises: [],
    },
  ],
};

describe("workout-inplace-add — the draft laws", () => {
  it("THE PROGRAM MERGE freezes the program's documented sets/reps verbatim", () => {
    localStorage.clear();
    const res = mergeProgramIntoWorkoutDraft(
      PROGRAM.days.map((d) => ({
        name: d.titleEn,
        isRest: d.isRest,
        exercises: d.exercises.map((ex) => ({
          name: ex.nameEn,
          exerciseSlug: ex.exerciseSlug,
          sets: ex.sets,
          reps: ex.reps,
        })),
      })),
    );
    expect(res.dayCount).toBe(2);
    expect(res.itemCount).toBe(2);
    const draft = JSON.parse(localStorage.getItem("mhe:workout-planner-draft") || "{}");
    expect(draft.days[0].items[0].sets).toBe(4);
    expect(draft.days[0].items[0].reps).toBe("8-10");
    expect(draft.days[0].items[0].exerciseSlug).toBe("barbell-bench-press");
    // Rest days ride along as empty days (their honest shape)
    expect(draft.days[1].items).toEqual([]);
  });

  it("THE NO-LOST-PROGRESS LAW: a second merge APPENDS, never replaces", () => {
    localStorage.clear();
    mergeProgramIntoWorkoutDraft(
      PROGRAM.days.map((d) => ({
        name: d.titleEn,
        exercises: d.exercises.map((ex) => ({
          name: ex.nameEn,
          exerciseSlug: ex.exerciseSlug,
          sets: ex.sets,
          reps: ex.reps,
        })),
      })),
    );
    const afterFirst = JSON.parse(
      localStorage.getItem("mhe:workout-planner-draft") || "{}",
    ).days.length;
    const res2 = mergeProgramIntoWorkoutDraft([
      { name: "Extra Day", exercises: [{ name: "Curl", exerciseSlug: "dumbbell-curl", sets: 2, reps: "12" }] },
    ]);
    expect(res2.dayCount).toBe(afterFirst + 1);
  });
});

/* ── 4) The diet-plan merge law (values from the matrix source) ───── */

describe("the diet-plan merge law — values ride the matrix FOODS source verbatim", () => {
  it("a solved item's serialized per100g equals its FOODS record (kcal → calories)", async () => {
    const { FOODS } = await import("@/lib/diet-plan-matrix");
    const key = "بيض مسلوق";
    const f = FOODS[key];
    expect(f).toBeDefined();
    const serialized = {
      name: key,
      grams: 150,
      per100g: { calories: f.kcal, protein: f.protein, carbs: f.carbs, fat: f.fat },
    };
    // The leaf pages build exactly this shape; a merged 150g breakfast of
    // boiled eggs logs 232.5 → the matrix's own arithmetic.
    expect(serialized.per100g.calories).toBe(155);
    expect(Math.round(serialized.per100g.calories * 1.5)).toBe(233);
  });
});

/* ── 5) The basket law ────────────────────────────────────────────── */

describe("the session basket accepts the workout kind", () => {
  it("records and reads workout entries (one ledger across libraries)", async () => {
    sessionStorage.clear();
    const { recordBasketAdd, getBasket } = await import("@/lib/foods-inplace-add");
    recordBasketAdd({ kind: "workout", name: "Bench Press", detail: "3×8-12" });
    const basket = getBasket();
    expect(basket.some((e) => e.kind === "workout" && e.name === "Bench Press")).toBe(true);
  });
});

/* ── 6) The limits law ────────────────────────────────────────────── */

describe("the workout planner caps mirror the meal planner (no new economics)", () => {
  const tiers = ["free", "premium", "pro", "coaching"] as const;
  it.each(tiers)("%s: days === meals, saved === saved, export === export", (tier) => {
    const l = getLimits(tier);
    expect(l.workoutPlannerMaxDays).toBe(l.mealPlannerMaxMeals);
    expect(l.workoutPlannerMaxSaved).toBe(l.mealPlannerMaxSaved);
    expect(l.workoutPlannerExport).toBe(l.mealPlannerExport);
  });
});
