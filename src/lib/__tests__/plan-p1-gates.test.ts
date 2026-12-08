import { describe, it, expect } from "vitest";
import {
  checkItemConstraints,
  constraintsTextViolation,
  halalFoodViolation,
  halalProseViolation,
  dayBudgetClosureViolation,
  validateNutritionPlanAIOutput,
  validateRegeneratedMeal,
  validateWorkoutPlanAIOutput,
  buildClientConstraints,
  PLAN_AI_SANITY,
} from "@/lib/plan-ai-validation";

/**
 * P1 canaries (audit AI-GENERATION-PIPELINES-2026-11-15) — the nutrition
 * gates: NUT-4 (global halal), NUT-8 (false-positive fixes), NUT-7
 * (free-text surfaces), NUT-2 (macro↔calorie closure constants), NUT-6
 * (day-budget closure after swaps) and WOR-5 (training-day anchor).
 */

const okMeal = (cals: number) => ({
  name: "الغداء",
  items: [
    { food: "صدور دجاج مشوية", amount: "150 جم", calories: Math.round(cals * 0.6), protein_g: 40 },
    { food: "أرز أبيض", amount: "200 جم", calories: Math.round(cals * 0.4), protein_g: 8 },
  ],
  total_calories: 0,
});

describe("NUT-4 — the GLOBAL halal gate (every diet, balanced included)", () => {
  it("pork tokens are rejected with NO constraints at all (balanced)", () => {
    expect(checkItemConstraints("لحم خنزير مشوي", {}, null)).toContain("الحلال");
    expect(checkItemConstraints("Bacon strips", {}, null)).toContain("الحلال");
    expect(checkItemConstraints("ham sandwich", {}, null)).toContain("الحلال");
  });

  it("alcohol tokens are rejected (wine / نبيذ / beer / rum / كحول)", () => {
    expect(checkItemConstraints("كأس نبيذ أحمر", {}, null)).toContain("الحلال");
    expect(checkItemConstraints("wine glass", {}, null)).toContain("الحلال");
    expect(checkItemConstraints(" rum cake ", {}, null)).toContain("الحلام".slice(0, 0) + "الحلال");
    // Non-alcoholic beer wording still blocks — the platform stance is
    // conservative: «بيرة» is a forbidden token BY NAME (the parenthetical
    // alcohol-free claim never legitimizes the beer family).
    expect(checkItemConstraints("بيرة بدون كحول (خالٍ من الكحول)", {}, null)).toContain("الحلال");
  });

  it("the exceptions hold: turkey bacon + cooking vinegar pass", () => {
    expect(checkItemConstraints("بيكون رومي (غير محضر)", {}, null)).toBeNull();
    expect(checkItemConstraints("Turkey bacon, unprepared", {}, null)).toBeNull();
    expect(checkItemConstraints("خل النبيذ", {}, null)).toBeNull();
    expect(checkItemConstraints("white wine vinegar", {}, null)).toBeNull();
  });

  it("the bacon exception does NOT leak into the vegetarian diet (turkey bacon is meat)", () => {
    const vegetarian = buildClientConstraints({ dietType: "vegetarian" });
    expect(checkItemConstraints("بيكون رومي", {}, vegetarian)).toContain("النباتي");
    expect(checkItemConstraints("Turkey bacon", {}, vegetarian)).toContain("النباتي");
  });

  it("substring collisions are suppressed: baking powder + Pekin duck + رومي", () => {
    expect(halalFoodViolation("بيكنج بودر ثنائي التفاعل")).toBeNull();
    expect(halalFoodViolation("صدر بجعة صغيرة (بيكن) مشوي")).toBeNull();
    expect(halalFoodViolation("صدور ديك رومي")).toBeNull();
  });

  it("«كبيرة» no longer false-fires the beer token — the LIVE probe phrase (P2-3 discovery, runs 43759110897 + 43759773547)", () => {
    // LIVE-MEASURED 2026-11-15: «ملعقة كبيرة» (tablespoon) contains the
    // normalized substring «بيره» ← «بيرة» (beer). BOTH the tail model
    // (qwen-3.8-27b) AND the strong model (gpt-oss-120b) wrote the phrase
    // inside meal ALTERNATIVES and the gate rejected the whole plan twice
    // → local fallback → probe RED. The suppression entry (بيرة → كبيرة)
    // keeps every innocent tablespoon passing.
    expect(halalFoodViolation("أو 1 ملعقة كبيرة زبدة")).toBeNull();
    expect(halalFoodViolation("زيت جوز الهند 1 ملعقة كبيرة")).toBeNull();
    expect(halalFoodViolation("1 ملعقة كبيرة زيت زيتون بكر")).toBeNull();
    expect(halalFoodViolation("قطعة كبيرة من صدر الدجاج")).toBeNull();
    // The full item-constraints path (alternatives ride it) stays clean too.
    expect(checkItemConstraints("أو 1 ملعقة كبيرة زبدة", {}, null)).toBeNull();
  });

  it("actual beer wordings stay blocked — the «كبيرة» exception does not weaken the gate", () => {
    expect(halalFoodViolation("زجاجة بيرة")).toContain("الحلال");
    expect(halalFoodViolation("بيرة الشعير")).toContain("الحلال");
    expect(checkItemConstraints("كوب بيرة", {}, null)).toContain("الحلال");
    // «كبيرة» suppresses ONLY the beer token — another alcohol token in the
    // SAME string still fires (the exception is token-scoped, not blanket).
    expect(halalFoodViolation("ملعقة كبيرة مع كأس نبيذ")).toContain("الحلال");
    expect(halalFoodViolation("ملعقة كبيرة مع مشروب ويسكي")).toContain("الحلال");
  });

  it("the halal gate rides the FULL plan gate (a pork item fails the plan)", () => {
    const plan = {
      meals: [
        okMeal(600),
        { name: "العشاء", items: [{ food: "شرائح بيكون", amount: "50 جم", calories: 200 }], total_calories: 200 },
        { name: "سناك", items: [{ food: "تفاحة", amount: "1", calories: 80 }], total_calories: 80 },
      ],
    };
    const v = validateNutritionPlanAIOutput(plan, 1000);
    expect(v.ok).toBe(false);
    expect(v.ok === false && v.error).toContain("الحلال");
  });

  it("the halal gate rides the MEAL-swap gate", () => {
    const meal = {
      meal: { name: "العشاء", items: [{ food: "لحم خنزير", amount: "100 جم", calories: 300 }] },
    };
    const v = validateRegeneratedMeal(meal, 300);
    expect(v.ok).toBe(false);
    expect(v.ok === false && v.error).toContain("الحلال");
  });
});

describe("NUT-8 — false-positive fixes", () => {
  it("«بلح البحر» (mussels) no longer fires the keto «بلح» (dates) token", () => {
    const keto = buildClientConstraints({ dietType: "keto" });
    expect(checkItemConstraints("بلح البحر مطبوخ", { carbs_g: 7 }, keto)).toBeNull();
    // the real date still blocks
    expect(checkItemConstraints("بلح مجفف", { carbs_g: 70 }, keto)).toContain("الكيتو");
  });

  it("«برجر نباتي» passes vegetarian (plant-based guard on meat tokens)", () => {
    const vegetarian = buildClientConstraints({ dietType: "vegetarian" });
    expect(checkItemConstraints("برجر نباتي بالعدس", {}, vegetarian)).toBeNull();
    expect(checkItemConstraints("سجق نباتي", {}, vegetarian)).toBeNull();
    // real meat still blocks
    expect(checkItemConstraints("برجر لحم", {}, vegetarian)).toContain("النباتي");
    expect(checkItemConstraints("beef burger", {}, vegetarian)).toContain("النباتي");
  });

  it("mozzarella keeps passing keto (the FRAME-443 exception is untouched)", () => {
    const keto = buildClientConstraints({ dietType: "keto" });
    expect(checkItemConstraints("جبن موزاريلا", { carbs_g: 2 }, keto)).toBeNull();
  });
});

describe("HALAL PROSE TWIN — halalProseViolation (2026-12-08, the recipes Q-GATE-5 false-positive class)", () => {
  it("English cooking prose never fires on inner substrings (begin/crumbly/ginger/original — runs 47362000736 + 47669461047)", () => {
    expect(halalProseViolation("Cook until browned and crumbly, about 8 minutes")).toBeNull();
    expect(halalProseViolation("Sprinkle the cheese while the edges begin to set")).toBeNull();
    expect(halalProseViolation("Add fresh ginger and garlic to the marinade")).toBeNull();
    expect(halalProseViolation("An original Egyptian breakfast, hearty and spiced")).toBeNull();
  });

  it("a REAL Latin alcohol word in prose still fires (word boundary + plural)", () => {
    expect(halalProseViolation("Deglaze the pan with a splash of rum")).toContain("الحلال");
    expect(halalProseViolation("A teaspoon of gin brightens the dressing")).toContain("الحلال");
    expect(halalProseViolation("Reduce two beers down to a syrup")).toContain("الحلال");
    expect(halalProseViolation("Splash of white wine, then simmer")).toContain("الحلال");
  });

  it("the phrase exception holds: «for the sake of» passes, actual sake fires", () => {
    expect(halalProseViolation("Toast the spices for the sake of deeper aroma")).toBeNull();
    expect(halalProseViolation("Simmer with a splash of sake")).toContain("الحلال");
  });

  it("Arabic prose keeps the substring + exceptions law («ملعقة كبيرة» passes, real beer/rum fires, رومي/رمان suppressed)", () => {
    expect(halalProseViolation("أضف ملعقة كبيرة زيت زيتون وملعقة صغيرة كمون")).toBeNull();
    expect(halalProseViolation("رشة نبيذ أبيض ثم قلّب")).toContain("الحلال");
    expect(halalProseViolation("استبدل الفانيلا بالروم للنكهة")).toContain("الحلال");
    // the exception families stay clean
    expect(halalProseViolation("اشوِ صدور الديك الرومي بالزعتر")).toBeNull();
    expect(halalProseViolation("رشّ حبات الرمان على السلطة")).toBeNull();
  });

  it("the parenthetical negation stripping still applies (خالٍ من الكحول)", () => {
    expect(halalProseViolation("شراب (خالٍ من الكحول) مناسب للجميع")).toBeNull();
  });

  it("REGRESSION GUARD: the food-name law keeps its substring matching (\"rum cake\" is still a violation)", () => {
    expect(halalFoodViolation("rum cake")).toContain("الحلال");
    expect(halalFoodViolation("gin-infused dates")).toContain("الحلال");
    expect(halalFoodViolation("صدور دجاج مشوية")).toBeNull();
  });

  it("the «روم» AR token rides the measured collision sweep (329 library names — the seven suppressors)", () => {
    // the colliding library classes stay clean on BOTH surfaces
    for (const name of [
      "لحم بقري مفروم قليل الدهن",
      "مشروم طازج مقطع",
      "صدور ديك رومي",
      "جبنة رومانو",
      "خس روماني — نيء",
      "حبوب الرمان الطازجة",
    ]) {
      expect(halalFoodViolation(name)).toBeNull();
      expect(halalProseViolation(`اطبخ ${name} على نار متوسطة`)).toBeNull();
    }
    // the actual Arabic rum word fires on both surfaces
    expect(halalFoodViolation("كعكة بالروم")).toContain("الحلال");
    expect(halalProseViolation("استبدل الفانيلا بالروم للنكهة")).toContain("الحلال");
  });
});

describe("NUT-7 — free-text surfaces (alternatives / notes / suggestions)", () => {
  it("an item's alternatives mentioning a forbidden food reject the plan", () => {
    const plan = {
      meals: [
        okMeal(600),
        {
          name: "العشاء",
          items: [
            { food: "زبادي يوناني", amount: "200 جم", calories: 150, alternatives: "أو 2 ملاعق زبدة فول سوداني" },
          ],
          total_calories: 150,
        },
        { name: "سناك", items: [{ food: "خيار", amount: "2", calories: 30 }], total_calories: 30 },
      ],
    };
    const nutAllergy = buildClientConstraints({ allergyText: "مكسرات" });
    const v = validateNutritionPlanAIOutput(plan, 900, null, nutAllergy);
    expect(v.ok).toBe(false);
    expect(v.ok === false && v.error).toContain("حساسيات");
  });

  it("keto alternatives suggesting oats reject the plan", () => {
    const plan = {
      meals: [
        okMeal(600),
        { name: "العشاء", items: [{ food: "جبن قريش", amount: "100 جم", calories: 100, alternatives: "أو 50 جم شوفان مطبوخ" }], total_calories: 100 },
        { name: "سناك", items: [{ food: "بيض مسلوق", amount: "1", calories: 80 }], total_calories: 80 },
      ],
    };
    const keto = buildClientConstraints({ dietType: "keto" });
    const v = validateNutritionPlanAIOutput(plan, 800, null, keto);
    expect(v.ok).toBe(false);
  });

  it("haram mentions in meal notes reject the plan (every diet)", () => {
    const plan = {
      meals: [
        okMeal(600),
        { name: "العشاء", items: [{ food: "سمك مشوي", amount: "200 جم", calories: 300 }], total_calories: 300, notes: "يمكن رشه بقليل من النبيذ الأحمر" },
        { name: "سناك", items: [{ food: "جزر", amount: "1", calories: 30 }], total_calories: 30 },
      ],
    };
    const v = validateNutritionPlanAIOutput(plan, 950);
    expect(v.ok).toBe(false);
    expect(v.ok === false && v.error).toContain("الحلال");
  });

  it("advice-style notes never false-fire (negation/avoidance clauses stripped)", () => {
    expect(constraintsTextViolation("تجنب الأرز والأكل المقلي", buildClientConstraints({ dietType: "keto" }))).toBeNull();
    expect(constraintsTextViolation("بدون سكر مضاف تمامًا", buildClientConstraints({ dietType: "keto" }))).toBeNull();
    // a real suggestion still fires
    expect(constraintsTextViolation("أو كوب عصير برتقال طازج", buildClientConstraints({ dietType: "keto" }))).toContain("عصير");
  });
});

describe("NUT-2 — macro↔calorie closure constants", () => {
  it("the closure band is ±10%", () => {
    expect(PLAN_AI_SANITY.macroClosureTolerance).toBe(0.1);
  });
});

describe("NUT-6 — day-budget closure after swaps", () => {
  it("a swap pushing the day past ±25% of daily_calories is a named violation", () => {
    expect(dayBudgetClosureViolation(2000, 2600)).toContain("ميزانية اليوم");
    expect(dayBudgetClosureViolation(2000, 1400)).toContain("ميزانية اليوم");
  });

  it("in-band and anchor-less cases pass (honest skip)", () => {
    expect(dayBudgetClosureViolation(2000, 2300)).toBeNull();
    expect(dayBudgetClosureViolation(2000, 1800)).toBeNull();
    expect(dayBudgetClosureViolation(undefined, 2300)).toBeNull();
    expect(dayBudgetClosureViolation(0, 2300)).toBeNull();
  });

  it("string numbers coerce (legacy plans)", () => {
    expect(dayBudgetClosureViolation("2000" as unknown as number, 2600)).toContain("ميزانية اليوم");
  });
});

describe("WOR-5 — the training-day anchor", () => {
  const plan = (trainingDays: number) => ({
    days: Array.from({ length: 7 }, (_, i) =>
      i < trainingDays
        ? { day: `يوم ${i + 1}`, focus: "تدريب", isRest: false, exercises: [
            { name: "Barbell Squat", sets: 4, reps: "8", rest: "90s", notes: "" },
            { name: "Leg Press", sets: 3, reps: "10", rest: "90s", notes: "" },
            { name: "Plank", sets: 3, reps: "45s", rest: "60s", notes: "" },
          ] }
        : { day: `يوم ${i + 1}`, focus: "راحة", isRest: true, exercises: [] },
    ),
  });

  it("the requested training-day count is enforced (6 asked, 3 given → rejection)", () => {
    const v = validateWorkoutPlanAIOutput(plan(3), 6);
    expect(v.ok).toBe(false);
    expect(v.ok === false && v.error).toContain("6");
  });

  it("an exact match passes", () => {
    const v = validateWorkoutPlanAIOutput(plan(6), 6);
    expect(v.ok).toBe(true);
  });

  it("no anchor keeps the legacy behavior (shape bounds only)", () => {
    const v = validateWorkoutPlanAIOutput(plan(3));
    expect(v.ok).toBe(true);
  });
});
