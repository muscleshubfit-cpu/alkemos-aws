/**
 * PLAN-AI-VALIDATION — the MANDATORY quality gate for every AI plan
 * surface (AI-PLAN-QUALITY 2026-10-24, owner order «جودة التوليد هي
 * الأولوية القصوى لأنها الخدمة المدفوعة الأساسية»).
 *
 * WHY THIS MODULE EXISTS (the measured roots):
 *   - generateNutritionPlanAI accepted ANY JSON with meals.length > 0 —
 *     meals could sum 1500 kcal against a 2900 target (the live incident
 *     class: three contradicting number sets in one plan), items could
 *     carry absurd calories, and model-provided meal totals were trusted.
 *   - Model outputs smuggle STRING numbers ("230") — downstream sums
 *     concatenated them into garbage ("0300…"), and normalizers zeroed
 *     them. Everything numeric is COERCED here exactly once.
 *   - Regeneration results (meal / food item / workout day) were applied
 *     with ZERO validation — a drifted or shapeless payload reached the
 *     member's saved plan.
 *
 * THE LAW (owner order item 5): a provider answering 200 is NOT evidence
 * of quality. Every payload passes one of the validators below BEFORE it
 * is returned to a caller, displayed, or persisted. A failed validation
 * surfaces as { ok:false, error } — the caller retries or fails honestly;
 * it NEVER forwards the bad payload.
 *
 * PURE MODULE: zero imports (structural types only) so the whole gate is
 * unit-testable in isolation. Food-library grounding is injected as a
 * callback (src/lib/plan-food-grounding.ts) — the validator never loads
 * the 3.6MB FOODS array itself.
 */

/* ─────────────────────────── Structural types ─────────────────────────── */

export type AIItemLike = {
  food: string;
  amount: string;
  calories: number;
  protein_g?: number;
  carbs_g?: number;
  fat_g?: number;
  alternatives?: string;
};

export type AIMealLike = {
  name: string;
  time?: string;
  notes?: string;
  items: AIItemLike[];
  total_calories: number;
  total_protein_g?: number;
  /** NUT-1 (audit AI-GENERATION-PIPELINES 2026-11-15, P0-3): up to TWO
   *  complete replacement meals per meal (owner directive #2 — the paid
   *  feature the gate used to strip silently). Validated + normalized by
   *  the same laws as the primary meal's items. */
  meal_alternatives?: AIMealAlternativeLike[];
};

/** NUT-1: one whole-meal alternative — a name, a bounded item list and a
 *  recomputed total (model totals never trusted, same law as meals). */
export type AIMealAlternativeLike = {
  name: string;
  items: AIItemLike[];
  total_calories: number;
};

export type AIWorkoutExerciseLike = {
  name: string;
  sets: number;
  reps: string;
  rest: string;
  notes: string;
};

export type AIWorkoutDayLike = {
  day: string;
  focus: string;
  isRest: boolean;
  exercises: AIWorkoutExerciseLike[];
};

/** Library-grounded macros for one item (see plan-food-grounding.ts). */
export type GroundedMacros = {
  calories: number;
  protein_g?: number;
  carbs_g?: number;
  fat_g?: number;
};

/** Grounding callback contract — pure, synchronous, never throws. */
export type GroundItemFn = (
  item: { food: string; amount: string; calories: number },
) => GroundedMacros | null;

/* ─────────────────────────── Sanity constants ─────────────────────────── */

export const PLAN_AI_SANITY = {
  /** Per-item calorie bounds (an item outside these is hallucinated). */
  itemKcalMin: 1,
  itemKcalMax: 2000,
  /** Per-item protein bound (g). */
  itemProteinMax: 250,
  /** Meals in a full-day plan. */
  mealCountMin: 2,
  mealCountMax: 8,
  /** Items per meal. */
  itemsPerMealMin: 1,
  itemsPerMealMax: 10,
  /** The full plan's meals-sum must close within ±25% of the target. */
  planDriftTolerance: 0.25,
  /** A regenerated meal must close within ±20% of its target (the demo
   * planner's law — now the paid path's law too). */
  mealDriftTolerance: 0.2,
  /** A regenerated food item must stay within ±15% of the original
   * (the prompt's own promise — now enforced). */
  itemDriftTolerance: 0.15,
  /** Trust the food library over the model when the model's calorie
   * estimate deviates beyond this (cooked/raw variance lives below it). */
  groundingTolerance: 0.35,
  /**
   * PLAN-REGEN-CONSTRAINTS 2026-10-24 (owner order item 2): per-item
   * MACRO↔CALORIE coherence band. When an item carries all three macros
   * the Atwater factors (P×4 + C×4 + F×9) must roughly close on the
   * declared calories — an INFLATED-calories hallucination (600 kcal for
   * macros summing 224 = ×2.7) is rejected at this band, which starts at
   * ×1.5 so rounded protein-forward rows (library chicken 248 kcal vs
   * 172-235 naive on mis-scaled grams) never false-fire. The downward
   * direction (macros-kcal far ABOVE calories) gets a wider band:
   * USDA-style rows count fiber inside carbs at 4 kcal/g while
   * physiologically insoluble fiber contributes ~0-2 kcal/g, so
   * high-fiber foods legitimately show declared calories BELOW the naive
   * Atwater sum (measured: wheat bran 100g → 216 kcal declared vs 344
   * naive). No sugar-alcohol correction is applied — the platform's
   * library rows carry no sugar-alcohol fields, so erythritol-style items
   * simply fall inside the wide downward band (documented honestly, not
   * silently "corrected").
   */
  macroCalorieInflationTolerance: 0.5,
  macroCalorieDeflationTolerance: 0.7,
  /** Keto item carb ceiling (g) — the ketogenic band is 20-50g NET for
   * the WHOLE day, so a single item above this is definitionally off-diet. */
  ketoItemCarbsMax: 12,
  /** KETO-LAW 2026-10-25 (owner mandatory correction — «استبعد الحليب
   * العادي والرائب العادي من خطط الكيتو افتراضيًا… ولا تسمح بأي صنف أو
   * وجبة تتجاوز حدود الكيتو المعتمدة»): the MEAL-level net-carb ceiling
   * — one meal may not spend more than half the ketogenic day band
   * (mirrors the local engine's mealCarbBudget law). */
  ketoMealCarbsMax: 25,
  /** Low-carb item carb ceiling (g) — ~25% of kcal as carbs for the day
   * allows a starch SIDE in a low-carb meal, not a >35g carb item. */
  lowCarbItemCarbsMax: 35,
  /** String length ceilings (display safety). */
  foodNameMax: 80,
  amountMax: 80,
  mealNameMax: 60,
  /** NUT-1: whole-meal alternatives per meal — owner directive #2 caps
   *  them at exactly two («بالضبط وجبتين بديلتين كاملتين»). */
  alternativesPerMealMax: 2,
  /** NUT-1: items inside one whole-meal alternative (mirrors the
   *  normalizer's per-alternative item slice in plan-generator.ts). */
  alternativeItemsMax: 12,
  /** GAP-21 (S4-1/NUT-1 live 2026-11-17, plan a2fc0c91): a whole-meal
   *  alternative must close within ±10% of its PRIMARY meal's recomputed
   *  calories — the prompt's own promise («كل بديل بحصة سعرات مكافئة
   *  ±10%»), now a GATE LAW checked on every alternative's recomputed
   *  total instead of trusted from the model's instructions. The live
   *  measured breach: a 1257-kcal substitute for a 345-kcal meal (+264%)
   *  and a 100-kcal one for a 365-kcal meal (−73%) — 6/8 substitutes
   *  outside even ±25%. */
  alternativeCalorieTolerance: 0.1,
  /** Workout day bounds. */
  dayExerciseMin: 3,
  dayExerciseMax: 8,
  dayCountMin: 3,
  dayCountMax: 8,
  setsMin: 1,
  setsMax: 12,
  /** WOR-1: workout plan narrative-field ceilings (display safety). */
  overviewMax: 600,
  weeklyVolumeMax: 200,
  progressionMax: 400,
  /** NUT-2 (audit P1): the declared macros (P×4 + C×4 + F×9) must close
   *  on the declared daily calories within this band — a coach override
   * of 3000g protein against a 2000 kcal target is rejected/rescaled
   * before it can ever be presented as the plan's official numbers. */
  macroClosureTolerance: 0.1,
  /** NUT-6 (audit P1): after a meal/item swap the recomputed DAY total
   * must stay within this band of the plan's declared daily_calories —
   * the ratchet-drift kill (each swap's ±20% meal gate alone compounds
   * without a day-level anchor). Same value as planDriftTolerance by
   * design (one day band, every surface). */
  dayBudgetDriftTolerance: 0.25,
} as const;

/* ─────────────── NUT-2/GAP-22: macro↔calorie closure law (SHARED) ───────────────
 *
 * GAP-22 (S4-1 wave-2 live 2026-11-17, plan 347c88c4): the LOCAL
 * generation path consumed the coach's macro override VERBATIM
 * (ai-local.ts «coach override WIN»), so a {3000g protein, 0, 0} payload
 * shipped macros whose Atwater sum (12,000 kcal) was 575.6% off the
 * 1957-kcal day — while the AI path's computeMacrosForDiet enforced the
 * ±10% closure on the very same numbers. The law below now lives in
 * THIS pure module so BOTH paths import the SAME implementation (one
 * law, every engine — the platform's unification discipline).
 * ──────────────────────────────────────────────────────────────────────── */

/**
 * NUT-2/GAP-22: proportional Atwater rescale of a macro triple onto a
 * calorie target — keeps the ratio, enforces closure (the round-trip
 * lands within a fraction of a percent of target). Pure + total:
 * unusable inputs (non-finite / non-positive) return the input verbatim
 * (the caller's validity checks decide what happens then).
 */
export function enforceMacroClosure(
  macros: { protein_g: number; carbs_g: number; fat_g: number },
  dailyCalories: number,
): { protein_g: number; carbs_g: number; fat_g: number } {
  const kcalFromMacros = macros.protein_g * 4 + macros.carbs_g * 4 + macros.fat_g * 9;
  if (
    !Number.isFinite(kcalFromMacros) ||
    kcalFromMacros <= 0 ||
    !Number.isFinite(dailyCalories) ||
    dailyCalories <= 0
  ) {
    return macros;
  }
  const drift = Math.abs(kcalFromMacros - dailyCalories) / dailyCalories;
  if (drift <= PLAN_AI_SANITY.macroClosureTolerance) return macros;
  const k = dailyCalories / kcalFromMacros;
  return {
    protein_g: Math.max(1, Math.round(macros.protein_g * k)),
    carbs_g: Math.max(1, Math.round(macros.carbs_g * k)),
    fat_g: Math.max(1, Math.round(macros.fat_g * k)),
  };
}

/**
 * NUT-2/GAP-22: the closure drift of a macro triple vs a calorie target
 * (the audit's independent-comparison number — reused by plan-audit
 * findings and the review-flag decision). Null when no verdict exists.
 */
export function macroClosureDriftPct(
  macros: { protein_g: number; carbs_g: number; fat_g: number },
  dailyCalories: number,
): number | null {
  const kcalFromMacros = macros.protein_g * 4 + macros.carbs_g * 4 + macros.fat_g * 9;
  if (!Number.isFinite(kcalFromMacros) || kcalFromMacros <= 0 || !Number.isFinite(dailyCalories) || dailyCalories <= 0) {
    return null;
  }
  return Math.round(((kcalFromMacros - dailyCalories) / dailyCalories) * 1000) / 10;
}

/* ─────────────────────────── Coercion helpers ─────────────────────────── */

/**
 * Coerce a model-supplied number: handles 230, "230", " 230 ", 230.0,
 * AND Arabic-Indic/Persian digit strings ("٢٥٠" / "۴۵۰").
 * Returns null when not finite (NEVER 0 — 0 is a valid cooking value
 * and must not mask a missing field).
 *
 * REGEN-RELIABILITY FIX 2026-10-24 (owner order item 2 — the live measured
 * rejection class, run 40091765755): models answering in Arabic routinely
 * emit calories as Arabic-Indic numerals, and the old `[\\d.-]` strip
 * DELETED every ٠-۹/۰-۹ glyph (JS \d matches [0-9] only) — "٢٥٠" parsed to
 * NaN → null → the gate rejected a perfectly good item with «calories
 * outside 1-2000». parseGrams (nutrition-totals) already normalizes these
 * digits; the gate now shares the same law (parity, not a new policy).
 */
const ARABIC_INDIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";
const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹";

function normalizeDigits(v: string): string {
  return v.replace(/[٠-٩]/g, (d) => String(ARABIC_INDIC_DIGITS.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String(PERSIAN_DIGITS.indexOf(d)));
}

export function coerceNumber(v: unknown): number | null {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v === "string") {
    const n = parseFloat(
      normalizeDigits(v)
        .replace(/[٫,]/g, ".")
        .replace(/[^\d.\-]/g, ""),
    );
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function str(v: unknown, max: number): string {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

/* ─────────────── Client-constraint compliance (PLAN-REGEN-CONSTRAINTS) ───────────────
 *
 * OWNER ORDER 2026-10-24 (items 1+2 — the measured keto-loss bug): the
 * client's COMMITTED constraints — diet type, allergies, banned/disliked
 * foods — are MANDATORY at every generation/regeneration stage (plan,
 * meal, single item). A provider answering 200 with a rice dish inside a
 * keto plan is as rejected as one answering garbage JSON.
 *
 * PURE MODULE law preserved: the token tables below are DATA (no
 * imports); matching is conservative substring containment over an
 * Arabic-aware normalization, and KNOWN dairy-alternative / keto-flour
 * wordings are guarded so plant milks and almond/coconut flour do not
 * false-trigger the dairy/grain tokens.
 * ──────────────────────────────────────────────────────────────────────── */

/** Diets the gate enforces on ITEMS (balanced = unconstrained). */
export type ConstraintDietType = "keto" | "low_carb" | "vegetarian" | "vegan";

/** The constraint bundle handed to every validator below. */
export type ClientItemConstraints = {
  dietType?: ConstraintDietType | null;
  /** Allergen tokens (already expanded by buildClientConstraints). */
  allergyTokens?: string[];
  /** Disliked / banned food tokens from the questionnaire. */
  bannedTokens?: string[];
  /** NUT-12 (fix order 2026-11-16): clinically PROHIBITED food tokens
   * derived from the member's declared health conditions (e.g. the
   * concentrated-sugar family for a diabetic member) — gated exactly like
   * allergens: a plan carrying one is REJECTED and repaired, never saved.
   * Built by the caller from plan-clinical-safety's fixed tables (never
   * from raw model output). */
  clinicalTokens?: string[];
};

/** Normalize a food name / token for matching: lowercase Latin, strip
 * Arabic diacritics + tatweel, unify alef/ya/ta-marbuta shapes, collapse
 * spaces. Best-effort — identical in spirit to the grounding module's
 * normalizeFoodName but kept LOCAL so this module stays import-free. */
function normFood(s: string): string {
  return String(s || "")
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[إأآا]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/ال(?=\S)/g, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/* ─────────────── NUT-4: GLOBAL HALAL GATE (audit AI-GENERATION-PIPELINES
 * 2026-11-15, P1 bucket 1) ───────────────
 *
 * MEASURED GAP: the diet tables below restrict keto/low_carb/vegetarian/
 * vegan ONLY — a `balanced` plan (the default) had ZERO token policing, so
 * a model answering 200 with «لحم خنزير» / «بيكون» / «كأس نبيذ» inside a
 * balanced plan sailed past checkItemConstraints to the member. The
 * 2026-11-12 food-base purge (666 pork/alcohol rows deleted) protects the
 * GROUNDING only — the model's free text was never scanned. For the
 * platform's Egypt/Gulf audience this is a brand-level incident class.
 *
 * THE LAW: the halal table applies to EVERY diet (balanced included) and
 * runs BEFORE the per-constraint early return — it is a platform law, not
 * a diet preference. Exceptions ride the SAME TOKEN_MATCH_EXCEPTIONS
 * mechanism the diet tables use (each entry: the colliding token → the
 * LONGER halal term that suppresses the hit):
 *   - «بيكون رومي» / «Turkey bacon» — a real library row
 *     (foods.ts turkey-bacon-unprepared) — bacon/بيكون/بيكن suppressed
 *     when the name carries رومي/turkey.
 *   - «بيكنج بودر» (baking powder) and «بجعة بيكن» (Pekin duck) contain
 *     the substring بيكن — suppressed by their longer terms.
 *   - «خل النبيذ» / «wine vinegar» — the cooking-vinegar class (halal in
 *     practice — the acetic-acid product, not the intoxicant) — wine/
 *     نبيذ suppressed when the name carries خل/vinegar.
 *   - «روم» (rum) collides with «رومي» (turkey) — suppressed by رومي.
 *   - «كحول» inside negation claims («خالٍ من الكحول») never reaches the
 *     matcher — stripNegationClaims removes parenthetical negations first.
 */
const HALAL_FORBIDDEN_TOKENS: string[] = [
  // ── pork class ──
  "خنزير", "لحم خنزير", "بيكون", "بيكن", "لحم مقدد", "مقدد",
  "pork", "bacon", "ham", "lard", "prosciutto", "pancetta", "chorizo",
  // ── alcohol class (the intoxicant beverages, NOT barley/vinegar) ──
  // 2026-12-08: «روم» joins the AR tokens — the Q-GATE-5 threat model
  // quotes «استبدل الفانيلا بالروم» verbatim, yet the AR word was never
  // in the list (the روم→رومي exception entry existed over a missing
  // token — dead law). The رومي (turkey) and رمان (pomegranate)
  // collisions stay suppressed via HALAL_TOKEN_EXCEPTIONS.
  "نبيذ", "كحول", "خمر", "بيرة", "جعة", "فودكا", "ويسكي", "شمبانيا", "روم",
  "wine", "beer", "rum", "vodka", "whisky", "whiskey", "gin", "liqueur",
  "brandy", "champagne", "tequila", "vermouth", "marsala", "mirin", "sake",
];

/** The halal violation for ONE food name — null when compliant. Runs for
 *  EVERY diet (balanced included) and on free-text surfaces (alternatives/
 *  notes/suggestions) via halalTextViolation. Exported for the audit layer
 *  and the food-search ranking (one law, every surface). */
export function halalFoodViolation(food: string): string | null {
  const name = normFood(stripNegationClaims(String(food || "")));
  if (!name) return null;
  for (const rawTok of HALAL_FORBIDDEN_TOKENS) {
    const tok = normFood(rawTok);
    if (!tok || tok.length < 2) continue;
    if (name.includes(tok)) {
      // The halal-only exceptions (see HALAL_TOKEN_EXCEPTIONS — turkey
      // bacon, wine vinegar, baking powder/Pekin-duck collisions).
      const longer = HALAL_TOKEN_EXCEPTIONS[tok] ?? HALAL_TOKEN_EXCEPTIONS[rawTok];
      if (!longer?.some((t) => name.includes(normFood(t)))) {
        return `الصنف «${food}» غير متوافق مع الحلال (يحتوي «${tok}») — ممنوع على المنصة بغضّ النظر عن نوع النظام`;
      }
    }
  }
  return null;
}

/** HALAL PROSE SCAN (recipes Q-GATE-5 twin — fixed 2026-12-08, runs
 *  47362000736 + 47669461047): halalFoodViolation is the FOOD-NAME law —
 *  substring matching is CORRECT there (short names, "rum cake" must
 *  match). On FREE NARRATIVE the same substring law measured as a
 *  false-positive machine that held fully halal recipes through their
 *  whole repair budget twice: «gin» inside "while the edges begin to
 *  set" (2026-12-04, spinach omelette ×3 r3 reruns) and «rum» inside
 *  "browned and crumbly" (2026-12-06, turkey eggplant ×2) — and the
 *  same class endangers every "ginger/imagine/original" in English
 *  prose. HERE the LATIN tokens match on WORD BOUNDARIES (optional
 *  plural s); the ARABIC tokens keep the substring + exceptions law
 *  (Arabic scriptio continua has no word boundaries — «بيرة» inside
 *  «ملعقة كبيرة» stays suppressed by the existing exceptions map, the
 *  measured 2026-11-15 tradeoff). Same token table, same exceptions,
 *  same negation stripping — only the Latin matching shape differs,
 *  scoped to prose surfaces; the food-name law is untouched. */
export function halalProseViolation(text: string): string | null {
  const cleaned = normFood(stripNegationClaims(String(text || "")));
  if (!cleaned) return null;
  for (const rawTok of HALAL_FORBIDDEN_TOKENS) {
    const tok = normFood(rawTok);
    if (!tok || tok.length < 2) continue;
    const isLatinToken = /^[a-z]+$/.test(rawTok);
    const hit = isLatinToken
      ? new RegExp(`(?:^|[^a-z])${tok}s?(?:[^a-z]|$)`).test(cleaned)
      : cleaned.includes(tok);
    if (hit) {
      const longer = HALAL_TOKEN_EXCEPTIONS[tok] ?? HALAL_TOKEN_EXCEPTIONS[rawTok];
      if (!longer?.some((t) => cleaned.includes(normFood(t)))) {
        return `النص يذكر «${rawTok}» — غير متوافق مع الحلال (ممنوع على المنصة بغضّ النظر عن نوع النظام)`;
      }
    }
  }
  return null;
}

/** NUT-7/NUT-4: scan a FREE-TEXT surface (item alternatives, meal notes,
 *  swap suggestions) for forbidden-food mentions. Negated/avoidance
 *  clauses («بدون سكر»، «تجنب الأرز»، «خالٍ من الكحول») are stripped
 *  BEFORE matching — a warning about a forbidden food is advice, not an
 *  ingredient. Returns the violation message or null. */
export function constraintsTextViolation(
  text: string,
  constraints?: ClientItemConstraints | null,
): string | null {
  const raw = String(text || "");
  if (!raw.trim()) return null;
  // Strip parenthetical negation claims, then negation/avoidance clauses.
  const cleaned = stripNegationClaims(raw)
    .replace(
      /(?:تجنب|ابتعد عن|استبعد|لا تأكل|لا تاكل|ممنوع|تحريم|بدون|بلا|خال[ٍي]? من|لا يحوي|لا يحتوي|ليس فيه|free|without|avoid)\s+[^،,؛;.()\n]{1,40}/gi,
      " ",
    )
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return null;
  const halal = halalFoodViolation(cleaned);
  if (halal) return halal;
  if (!hasItemConstraints(constraints)) return null;
  // Diet tokens + allergy/banned tokens against the cleaned text (same
  // exceptions + plant guard as items — one law, two surfaces).
  const scan = (tokens: string[]): string | null => {
    for (const rawTok of tokens) {
      const tok = normFood(rawTok);
      if (!tok || tok.length < 2) continue;
      if (VEGAN_DAIRY_TOKENS.includes(rawTok) && PLANT_BASED_GUARD.test(normFood(cleaned))) continue;
      if (VEGAN_MEAT_TOKENS.includes(rawTok) && PLANT_BASED_GUARD.test(normFood(cleaned))) continue;
      if (normFood(cleaned).includes(tok)) {
        const longer = TOKEN_MATCH_EXCEPTIONS[tok] ?? TOKEN_MATCH_EXCEPTIONS[rawTok];
        if (!longer?.some((t) => normFood(cleaned).includes(normFood(t)))) {
          return tok;
        }
      }
    }
    return null;
  };
  if (constraints?.dietType) {
    const hit = scan(DIET_FORBIDDEN_TOKENS[constraints.dietType]);
    if (hit) return `النص يذكر «${hit}» — مخالف لنظام ${constraints.dietType}`;
  }
  if (constraints?.allergyTokens?.length) {
    const hit = scan(constraints.allergyTokens);
    if (hit) return `النص يذكر «${hit}» — من ضمن حساسيات العميل المسجلة`;
  }
  if (constraints?.bannedTokens?.length) {
    const hit = scan(constraints.bannedTokens);
    if (hit) return `النص يذكر «${hit}» — من ضمن الأطعمة الممنوعة/غير المحببة للعميل`;
  }
  return null;
}

/** Per-diet forbidden-token tables (normalized on first use). */
const DIET_FORBIDDEN_TOKENS: Record<ConstraintDietType, string[]> = {
  keto: [
    // grains & starches
    "ارز", "رز ابيض", "خبز", "عيش", "توست", "شوفان", "مكرونه", "مكرونة", "باستا", "سباجيتي",
    "بطاطس", "بطاطا", "كينوا", "برغل", "بلغر", "كسكسي", "فريك", "ذره", "ذرة", "فطير", "بيتزا", "كريب", "بان كيك",
    // ARAB-CONTEXT 2026-10-25 (owner order item 3): soy proteins are not
    // keto-default foods in the Arab culinary context — blocked for keto
    // and low_carb by name (vegan/vegetarian tables never list them).
    "توفو", "تمبه", "سييتان",
    // legumes (net-carb dense — not ketogenic protein sources)
    "عدس", "حمص", "فاصوليا", "فول مدمس", "لوبيا", "بقول",
    // sugars & syrups
    "سكر", "عسل", "مربي", "عصير", "غازيه", "مشروب سكري",
    // dried & high-sugar fruits
    "تمر", "بلح", "زبيب", "موز", "مانجو", "عنب", "تين", "اناناس", "بطيخ", "مشمس مجفف",
    // english
    "rice", "bread", "toast", "oats", "oatmeal", "pasta", "spaghetti", "potato", "sweet potato",
    "quinoa", "bulgur", "couscous", "corn", "pizza", "pancake", "sugar", "honey", "jam", "juice",
    "dates", "raisins", "banana", "mango", "grapes", "figs", "pineapple", "watermelon", "soda",
    "lentils", "chickpeas", "beans", "edamame", "tofu", "tempeh", "seitan",
  ],
  low_carb: [
    // dense sugar sources only — starch portions ride the carb-gram ceiling
    "سكر", "عسل", "مربي", "عصير", "غازيه", "تمر", "بلح", "زبيب", "حلاوه", "حلاوة", "كيك", "بسكويت", "جاتو",
    // ARAB-CONTEXT 2026-10-25: same soy-protein default block as keto.
    "توفو", "تمبه", "سييتان",
    "sugar", "honey", "jam", "juice", "dates", "raisins", "cake", "cookies", "soda", "tofu", "tempeh", "seitan",
  ],
  vegetarian: [
    "لحم", "دجاج", "فراخ", "سمك", "سلطات بحريه", "سلمون", "تونه", "تونة", "جمبري", "روبيان", "استاكوزا", "كابوريا",
    "انشوجه", "سردين", "ماكريل", "كفته", "كباب", "برجر", "سجق", "بسطرمه", "مرقه لحم", "مرقه دجاج", "ستيك",
    // NUT-4 (P1): turkey-bacon wordings are MEAT — the halal exception
    // (رومي) must never leak into the vegetarian/vegan diet tables.
    "بيكون", "بيكن", "رومي", "ديك رومي",
    "meat", "beef", "lamb", "mutton", "chicken", "turkey", "fish", "salmon", "tuna", "shrimp", "prawn",
    "crab", "lobster", "anchovy", "sardine", "mackerel", "burger", "sausage", "bacon", "steak", "kebab", "meatball",
  ],
  vegan: [
    // vegetarian table + animal products + dairy (dairy tokens carry the
    // plant-alternative guard below — coconut/soy/oat/almond milks pass)
    "لحم", "دجاج", "فراخ", "سمك", "سلمون", "تونه", "تونة", "جمبري", "روبيان", "استاكوزا", "كابوريا", "انشوجه", "سردين",
    "ماكريل", "كفته", "كباب", "برجر", "سجق", "بسطرمه", "مرقه لحم", "مرقه دجاج", "ستيك",
    // NUT-4 (P1): same turkey-bacon wordings as the vegetarian table.
    "بيكون", "بيكن", "رومي", "ديك رومي",
    "بيض", "بيضه", "بيضة", "اومليت", "جلاتين",
    "جبن", "جبنة", "لبنه", "حليب", "زبادي", "قريش", "موزاريلا", "شيدر", "بارميزان",
    "كريمه", "كريمة", "زبده", "زبدة", "سمن", "عسل", "كاسترد", "بوظه", "ايس كريم",
    "meat", "beef", "lamb", "chicken", "turkey", "fish", "salmon", "tuna", "shrimp", "prawn", "crab",
    "lobster", "anchovy", "sardine", "mackerel", "burger", "sausage", "bacon", "steak", "kebab", "meatball",
    "egg", "omelette", "omelet", "gelatin",
    "cheese", "milk", "yogurt", "yoghurt", "cream", "butter", "ghee", "whey", "casein", "honey", "custard", "ice cream", "gelato",
  ],
};

/** Vegan dairy tokens carry a plant-alternative guard (coconut/soy/oat/
 * almond milks are vegan staples — they must NOT trip the dairy match).
 * Applies to BOTH the vegan diet tokens AND dairy-allergy family tokens.
 * KETO-LAW 2026-10-25: the guard now ALSO covers the keto dairy class and
 * grew English plant terms (coconut/almond/soy/oat/rice) — "Coconut Milk"
 * was a measured vegan false-positive class (the guard was Arabic-only). */
const VEGAN_DAIRY_TOKENS = [
  "جبن", "جبنة", "لبنه", "لبن زبادي", "حليب", "زبادي", "قريش", "موزاريلا", "شيدر", "بارميزان",
  "كريمه", "كريمة", "زبده", "زبدة", "عسل", "كاسترد", "بوظه", "ايس كريم",
  "cheese", "milk", "yogurt", "yoghurt", "cream", "butter", "whey", "casein", "honey", "custard", "ice cream", "gelato",
];
const PLANT_BASED_GUARD = /جوز هند|جوزهند|صويا|نباتي|شوفان|لوز|بذر الكتان|ارز|رز|coconut|almond|soy|soya|oat|rice|plant/;

/** NUT-8 (audit P1 — the false-positive class): the MEAT tokens of the
 *  vegetarian/vegan tables. A name that itself says it is plant-based
 *  («برجر نباتي» · «سجق نباتي» · "veggie burger" · "plant-based sausage")
 *  is a meat SUBSTITUTE, not meat — the PLANT_BASED_GUARD suppresses the
 *  meat token exactly the way it already suppresses dairy tokens on
 *  plant milks. The plain meat wordings («برجر لحم» · "beef burger")
 *  keep matching — the gate is not weakened, only its aim corrected. */
const VEGAN_MEAT_TOKENS = [
  "لحم", "دجاج", "فراخ", "كفته", "كباب", "برجر", "سجق", "بسطرمه", "ستيك",
  "meat", "beef", "lamb", "mutton", "chicken", "turkey", "burger", "sausage", "bacon", "steak", "kebab", "meatball",
];

/** PLAN-PROBE-ROOTCAUSE-2 (frame 443 — live run 42252228333, the SECOND
 *  root cause the honest-completion law unmasked): a forbidden token must
 *  NOT fire when the name carries a LONGER known food whose spelling
 *  merely CONTAINS the token. MEASURED: the keto token «موز» (banana)
 *  rejected «جبن موزاريلا» — a cheese the KETO DAIRY LAW explicitly
 *  protects («Cheeses and creams are untouched — keto staples») — because
 *  «موزاريلا» starts with «موز». The map lists, per colliding token, the
 *  LONGER term that suppresses the hit: the name IS that food, not one
 *  containing the token (mozzarella contains no banana — the exception is
 *  factually correct on every surface: diet tables, allergy tokens and
 *  disliked tokens all ride the same hits()). The real banana keeps
 *  matching (موز · موزة · عصير الموز…) — the gate is not weakened, only
 *  its aim corrected. */
const TOKEN_MATCH_EXCEPTIONS: Record<string, string[]> = {
  موز: ["موزاريلا"],
  // NUT-8 (audit P1 — false-positive class): «بلح البحر» (mussels) must
  // not fire the keto token «بلح» (dates) — the LONGER seafood name
  // suppresses the date hit (mussels carry ~7g carbs/100g, well inside
  // the item ceiling; the date keeps matching every other wording).
  بلح: ["بلح البحر"],
  // NUT-4 (P1): «بيكنج بودر» (baking powder) contains the meat token
  // «بيكن» — vegetarian/vegan baking must never false-fire.
  بيكن: ["بيكنج"],
  // NUT-8 (P1, exposed by the NUT-7 notes scan): «تين» (figs) is a
  // SUBSTRING of «بروتين» (protein) and «جلاتين» (gelatin) — the keto
  // fig token used to reject the local engine's «ركّز على البروتين»
  // note and any whey-protein food name. The longer words suppress the
  // hit; actual figs (تين مجفف · تين) keep matching.
  تين: ["بروتين", "جلاتين"],
  // GAP-18 (specialist review 2026-11-17 — the dates token enters the
  // DIABETES clinical gate): «تمر» is a SUBSTRING of «تمرين/تمارين/
  // يتمرن» (exercise wordings) — a note or alternative saying «قبل
  // تمارين الصباح» must never fire the diabetes (or keto) date token.
  // The longer words suppress the hit; actual dates (تمر · تمر مجفف ·
  // بلح) keep matching on every surface that rides hits().
  تمر: ["تمرين", "تمارين", "يتمرن"],
  // GAP-18 (specialist review): «عصير ليمون» is the default Egyptian
  // salad-dressing phrase (a culinary acid, not a sugary drink) — a
  // diabetic/keto plan with «سلطة بعصير ليمون» must not be rejected.
  // The longer term suppresses the hit; every other juice wording
  // (عصير برتقال · عصائر…) keeps matching — the same measured tradeoff
  // as بيرة→كبيرة above.
  عصير: ["عصير ليمون"],
};

/** NUT-4: the HALAL-ONLY exception map — deliberately SEPARATE from
 *  TOKEN_MATCH_EXCEPTIONS because the halal semantics differ from the
 *  diet semantics for the same words: «بيكون رومي» (turkey bacon) is
 *  HALAL but still MEAT (the vegetarian/vegan tables keep blocking it
 *  via their own turkey/meat tokens — sharing the map would have
 *  smuggled turkey bacon into vegetarian plans). Same for wine VINEGAR:
 *  halal as the cooking-vinegar class, irrelevant to the diet tables. */
const HALAL_TOKEN_EXCEPTIONS: Record<string, string[]> = {
  bacon: ["رومي", "turkey"],
  بيكون: ["رومي", "turkey"],
  بيكن: ["بيكنج", "بجعة", "رومي", "turkey"],
  // 2026-12-08: «روم» joins the AR tokens — the Q-GATE-5 threat model
  // quotes «استبدل الفانيلا بالروم» verbatim, yet the AR word was never
  // in the list (the روم→رومي exception entry existed over a missing
  // token — dead law). MEASURED collision sweep over the 8,162-food
  // library + the Egypt pack: 329 AR names contain «روم»; these SEVEN
  // longer words suppress every one of them (مفروم ground/minced ·
  // مشروم mushroom · رومي turkey · رومانو Romano · روماني romaine ·
  // رمان pomegranate · مكروم rare baby-food word) — 0 uncovered. The
  // residual hole is pathological (a text carrying BOTH real rum and
  // one of the colliding words) and documented here.
  روم: ["رومي", "رمان", "رومانو", "روماني", "مفروم", "مشروم", "مكروم"],
  wine: ["خل", "vinegar"],
  نبيذ: ["خل", "vinegar"],
  // «جعة» (beer) is a substring of «بجعة» (duck) — a real library food
  // name (Pekin duck rows). The longer word suppresses the beer token;
  // actual beer wordings (بيرة · جعة الشعير · beer) keep matching.
  جعة: ["بجعة"],
  // P2-3 LIVE VERIFICATION DISCOVERY (probe runs 43759110897 + 43759773547,
  // 2026-11-15): «بيرة» (beer) is a substring of «كبيرة» (large) — the
  // ubiquitous cooking phrase «ملعقة كبيرة» (tablespoon) inside a meal
  // ALTERNATIVE killed the whole plan twice in a row: BOTH the tail model
  // (qwen-3.8-27b: «أو 1 ملعقة كبيرة زبدة») AND the strong model
  // (gpt-oss-120b: «زيت جوز الهند 1 ملعقة كبيرة») wrote it and the gate
  // rejected both attempts → local fallback → probe RED. The longer word
  // suppresses the hit; actual beer wordings (بيرة · بيرة الشعير · زجاجة
  // بيرة) keep matching — the same measured tradeoff as جعة→بجعة above
  // (a beer phrasing that also carries «كبيرة» is suppressed; that rare
  // miss is the price of not rejecting every tablespoon in Arabic).
  بيرة: ["كبيرة"],
  // PROSE TWIN (2026-12-08): «sake» the rice wine vs the everyday English
  // phrase "for the sake of" — a legitimate tips phrase that would hold a
  // fully halal recipe under word-boundary matching. The phrase suppresses
  // the token; the actual drink (sake · rice sake · cooking sake) never
  // carries it.
  sake: ["for the sake of"],
};

/** FRAME 443 (PLAN-PROBE-ROOTCAUSE-3 — live runs 42259406260 + 42261551330,
 *  measured twice AFTER the item-names prompt law landed): models write
 *  CLAIMS inside parentheses in item names — «جبن كريمي كامل الدسم (لا
 *  يحوي سكر مضاف)» and «زبادي يوناني كامل الدسم (نفس الطعم بدون سكر)» —
 *  and the literal token matcher fires on the negated word («سكر») INSIDE
 *  the claim, rejecting a compliant plan. A parenthetical carrying a
 *  NEGATION marker is a claim ABOUT the food, not part of its name: strip
 *  it before matching. The FOOD words outside the parentheses still match
 *  («عصير (بدون سكر)» stays forbidden juice; «حليب (بدون سكر)» stays the
 *  excluded regular-milk class — the claim never was the food). */
const NEGATION_CLAIM_PAREN =
  /\s*\([^)]*(?:بدون|لا يحوي|لا يحتوي|لا يوجد|ليس فيه|ليس بها|خال|بلا|صفر|منزوع|نفس الطعم|sugar[-\s]?free|no added|without|zero)[^)]*\)/gi;

/** The name used for constraint MATCHING: negation claims stripped. */
function stripNegationClaims(name: string): string {
  const stripped = name.replace(NEGATION_CLAIM_PAREN, " ").replace(/\s+/g, " ").trim();
  return stripped || name;
}

/* ─────────────── KETO DAIRY LAW 2026-10-25 (owner mandatory correction) ───────────────
 *
 * MEASURED PRODUCTION EVIDENCE (read read-only, 2026-10-25):
 *   - the approved keto plan of ai_jobs#a26cf95e's client carried
 *     «لبن رايب» in BOTH breakfast and lunch (11.8g carbs at 245g — under
 *     the 12g item ceiling, so the gram gate never fired);
 *   - the same day's live food_item_regenerate (row 2384a8a9, done) fell
 *     back to the local DB and answered «زبادي عادي قليل الدسم» — regular
 *     low-fat yogurt AS the keto replacement (7g carbs/100g).
 *
 * THE LAW: under keto, REGULAR milk (any fat % — «كامل الدسم وحده لا
 * يكفي»), rayeb/buttermilk, and regular yogurt are excluded BY DEFAULT;
 * UNSWEETENED Greek yogurt («زبادي يوناني») stays allowed (its
 * 3.6g/100g density still rides the 12g item + 25g meal carb ceilings);
 * any SWEETENED/flavored dairy (محلى/بالفواكه/بنكهة…) is blocked outright
 * (ميّز بين المنتجات غير المحلاة والمضاف إليها سكر). Cheeses and creams
 * are untouched (keto staples). Plant milks ride the guard above. The
 * name alone is the trigger here because the dairy CLASS is banned — the
 * per-quantity carb math still governs everything else.
 * One law, three surfaces: local generation pools (safeFoodsFor), the
 * external-generation gate, and the meal/item swap gates — all consume
 * checkItemConstraints.
 * ────────────────────────────────────────────────────────────────────────────────── */

/** Milk/rayeb/regular-yogurt class tokens (matched on normFood(name)). */
const KETO_DAIRY_TOKENS = [
  "حليب", "لبن", "رايب", "رائب", "زبادي", "زبادى",
  "milk", "yogurt", "yoghurt", "buttermilk", "laban", "rayeb", "labneh", "kefir",
];
/** Unsweetened Greek yogurt — the one yogurt-family exception. */
const KETO_DAIRY_EXCEPTIONS = ["يوناني", "greek"];
/** Sweetened/flavored markers — hard block under keto even for the
 * exception (fruit/vanilla/chocolate wordings are SUGARED dairy: the
 * library carries «زبادي يوناني بالفراولة/بالفانيليا» rows that must
 * never ride the Greek exception). */
const KETO_SWEETENED_MARKERS = [
  "محلى", "محلي", "بالسكر", "سكر مضاف", "مضاف", "بالفواكه", "فواكه", "فاكهه", "بنكهه", "نكهه", "بالعسل", "شوكولاته", "شوكولاتة", "معسل",
  "فراوله", "فانيلا", "فانيليا", "توت", "خوخ", "مشمش", "كرز",
  "sweetened", "flavored", "flavour", "fruit", "chocolate", "sugar", "honey", "candied",
  "vanilla", "strawberry", "berry", "berries", "peach", "blueberry", "raspberry",
];

/** The keto dairy-class violation for ONE food name — null when compliant.
 * Pure + normFood-matched; exported for the food-search ranking (same law,
 * one definition). Order of checks (each one a hard law):
 *   1. dairy CLASS match? (milk/rayeb/regular yogurt families)
 *   2. sweetened/flavored? → violation (even Greek, even plant milks —
 *      «حليب اللوز المحلى» is a sugar drink, not a keto staple)
 *   3. plant milk (unsweetened)? → pass (vegan/keto staple)
 *   4. unsweetened Greek? → pass (carb ceilings govern the portion)
 *   5. otherwise → the class violation */
export function ketoDairyViolation(food: string): string | null {
  // FRAME 443 (ROOTCAUSE-3): claims stripped from the RAW name (normFood
  // replaces parentheses with spaces — the strip must see them).
  const name = normFood(stripNegationClaims(String(food || "")));
  if (!name) return null;
  const isDairyClass = KETO_DAIRY_TOKENS.some((t) => name.includes(normFood(t)));
  if (!isDairyClass) return null;
  if (KETO_SWEETENED_MARKERS.some((m) => name.includes(normFood(m)))) {
    return `الصنف «${food}» منتج ألبان محلى/بنكهة — ممنوع في الكيتو (السكر المضاف يخرج عن النطاق المعتمد)`;
  }
  if (PLANT_BASED_GUARD.test(name)) return null; // unsweetened plant milks pass
  const isException = KETO_DAIRY_EXCEPTIONS.some((e) => name.includes(normFood(e)));
  if (isException) return null; // unsweetened Greek yogurt — carb ceilings govern
  return `الصنف «${food}» من الحليب/الرائب العادي — مستبعد من الكيتو افتراضيًا (اللاكتوز يرفع الكربوهيدرات الصافية مهما كانت نسبة الدسم)`;
}

/** Allergen category → family expansion (CONSERVATIVE: category words
 * only — a named single food stays a plain containment token). */
const ALLERGEN_EXPANSION: Array<{ category: RegExp; family: string[] }> = [
  { category: /مكسرات|نوت|nuts?\b|peanut|فول سوداني|فولسوداني/, family: [
    "جوز", "عين جمل", "بندق", "كاجو", "فستق", "لوز", "مكسرات", "فول سوداني", "فولسوداني", "زبدة الفول السوداني", "نوتيلا",
    "walnut", "hazelnut", "cashew", "pistachio", "almond", "nut", "peanut", "nutella",
  ] },
  { category: /بيض|eggs?\b/, family: ["بيض", "بيضه", "بيضة", "اومليت", "مايونيز", "egg", "omelette", "mayonnaise"] },
  { category: /البان|لبان|اجبان|dairy|milk|حليب|لبن/, family: [
    "حليب", "لبن", "زبادي", "جبن", "جبنة", "قريش", "لبنه", "موزاريلا", "شيدر", "كريمه", "كريمة", "زبده", "زبدة", "سمن",
    "milk", "yogurt", "cheese", "cream", "butter", "ghee", "whey", "casein",
  ] },
  // SWAP-ROOTCAUSE 2026-10-25: sesame joins the expansion families — the
  // new tahini row is a staple fat, and sesame is a top-9 allergen; the
  // family keeps the expansion CONSERVATIVE (seeds + paste only).
  { category: /سمسم|طحينه|طحينة|sesame|tahini/, family: [
    "طحينة", "طحينه", "سمسم", "حلاوه طحينيه", "حلاوة طحينية",
    "sesame", "tahini", "halva",
  ] },
  { category: /سمك|اسماك|أسم|seafood|fish\b/, family: [
    "سمك", "سلمون", "تونه", "تونة", "جمبري", "روبيان", "استاكوزا", "كابوريا", "سردين", "ماكريل", "انشوجه", "بلح البحر",
    "fish", "salmon", "tuna", "shrimp", "prawn", "crab", "lobster", "sardine", "anchovy",
  ] },
  { category: /جلوتين|gluten|قمح|wheat\b/, family: [
    "خبز", "عيش", "توست", "مكرونه", "مكرونة", "شعير", "برغل", "فريك", "سباجيتي", "باستا",
    "bread", "pasta", "spaghetti", "barley", "bulgur", "toast",
  ] },
  { category: /صويا|soy|soya/, family: ["صويا", "توفو", "soy", "tofu", "edamame"] },
];

/** Stop words stripped when tokenizing the allergy/disliked free text. */
const TOKEN_STOP_WORDS = new Set([
  "حساسيه", "حساسية", "من", "و", "او", "أو", "لا", "يوجد", "ولا", "انا", "أنا", "عند", "عندي", "مع", "بدون",
  // SWAP-ROOTCAUSE 2026-10-25: negation/quantity fillers measured in live
  // questionnaires («اوقات الجبن والعيش» → «اوقات»; «مفيش» = nothing) —
  // they are noise, never foods, and «مفيش» as a banned token would
  // shadow nothing while polluting the repair message.
  "اوقات", "احيانا", "أحيانا", "مفيش", "مفيش.", "لا شيء", "لاشيء", "none", "nothing", "لا يوجد", "يوجد",
  "allergy", "allergic", "to", "and", "or", "no", "none", "i", "have", "am",
]);

/** Tokenize a free-text allergy/disliked line into matchable tokens,
 * expanding category words to their food families. */
export function tokenizeConstraintText(raw: unknown): string[] {
  const text = String(raw || "");
  if (!text.trim()) return [];
  const normText = normFood(text);
  // SWAP-ROOTCAUSE 2026-10-25: Arabic attaches the conjunction و to the
  // next word («الجبن والعيش» → token «وعيش» that never matches any food
  // name). Split each word on its leading و too — both shapes enter the
  // token set, the bare one («عيش») reaches real names.
  const words = normText.split(/[\s،,؛;/·+|]+/).flatMap((w) =>
    w.length >= 4 && w.startsWith("و") ? [w, w.slice(1)] : [w],
  ).filter(Boolean);
  const tokens = new Set<string>();
  for (const w of words) {
    if (w.length < 2 || TOKEN_STOP_WORDS.has(w)) continue;
    tokens.add(w);
    for (const { category, family } of ALLERGEN_EXPANSION) {
      // Category matched on the normalized word, the normalized FULL text
      // (hamza/article shapes like «ألبان» → «لبان» resolve here), or the
      // raw lowercased text (English categories) — union of the three.
      if (category.test(w) || category.test(normText) || category.test(text.toLowerCase())) {
        for (const f of family) tokens.add(normFood(f));
      }
    }
  }
  return [...tokens].filter(Boolean);
}

/** Build the constraint bundle from the raw client fields (pure). The
 * NUT-12 clinical tokens ride a fixed allowlist — pass the arrays from
 * plan-clinical-safety.clinicalForbiddenTokens verbatim; they are NOT
 * free-text derived. */
export function buildClientConstraints(opts: {
  dietType?: unknown;
  allergyText?: unknown;
  dislikedText?: unknown;
  clinicalTokens?: string[];
}): ClientItemConstraints {
  const dietRaw = String(opts.dietType ?? "").trim().toLowerCase();
  const dietType = (["keto", "low_carb", "vegetarian", "vegan"] as const).includes(
    dietRaw as ConstraintDietType,
  )
    ? (dietRaw as ConstraintDietType)
    : null;
  const allergyTokens = tokenizeConstraintText(opts.allergyText);
  const bannedTokens = tokenizeConstraintText(opts.dislikedText);
  const clinicalTokens = (Array.isArray(opts.clinicalTokens) ? opts.clinicalTokens : []).map(String).filter(Boolean);
  return {
    ...(dietType ? { dietType } : {}),
    ...(allergyTokens.length > 0 ? { allergyTokens } : {}),
    ...(bannedTokens.length > 0 ? { bannedTokens } : {}),
    ...(clinicalTokens.length > 0 ? { clinicalTokens } : {}),
  };
}

/** True when the constraints carry anything enforceable. */
export function hasItemConstraints(c?: ClientItemConstraints | null): boolean {
  return Boolean(
    c &&
      (c.dietType ||
        (c.allergyTokens?.length ?? 0) > 0 ||
        (c.bannedTokens?.length ?? 0) > 0 ||
        (c.clinicalTokens?.length ?? 0) > 0),
  );
}

/**
 * Check ONE item against the client's constraints. Returns the violation
 * message (Arabic — it rides the repair directive verbatim) or null when
 * compliant / unconstrained.
 */
export function checkItemConstraints(
  food: string,
  macros: { carbs_g?: number | null },
  constraints?: ClientItemConstraints | null,
): string | null {
  // NUT-4 (audit AI-GENERATION-PIPELINES 2026-11-15, P1 bucket 1): the
  // halal gate runs for EVERY diet — balanced/unconstrained included —
  // BEFORE the per-constraint early return. It is a platform law, not a
  // diet preference: pork/alcohol tokens must never reach a member's
  // plan regardless of which diet (or none) was committed.
  const halal = halalFoodViolation(food);
  if (halal) return halal;
  if (!hasItemConstraints(constraints)) return null;
  // FRAME 443 (PLAN-PROBE-ROOTCAUSE-3): match the FOOD, not the model's
  // parenthetical claims — negation parentheticals are stripped from the
  // RAW name FIRST (normFood replaces parentheses with spaces, so the
  // strip must run before it), then every literal match below (tokens,
  // plant guard, dairy class) runs on the food itself.
  const name = normFood(stripNegationClaims(String(food || "")));
  if (!name) return null;

  const hits = (tokens: string[]): string | null => {
    for (const rawTok of tokens) {
      const tok = normFood(rawTok);
      if (!tok || tok.length < 2) continue;
      // Plant-based guard: dairy tokens never fire on coconut/soy/oat/
      // almond milk or plant-cheese wordings ("حليب جوز الهند" is vegan).
      if (VEGAN_DAIRY_TOKENS.includes(rawTok) && PLANT_BASED_GUARD.test(name)) {
        continue;
      }
      // NUT-8: the SAME guard for meat tokens — "برجر نباتي" is a veggie
      // burger, not meat (the vegetarian/vegan tables keep blocking every
      // plain meat wording).
      if (VEGAN_MEAT_TOKENS.includes(rawTok) && PLANT_BASED_GUARD.test(name)) {
        continue;
      }
      if (name.includes(tok)) {
        // FRAME 443 (PLAN-PROBE-ROOTCAUSE-2): the name may be a LONGER
        // known food that merely CONTAINS the token (موزاريلا ⊃ موز) —
        // the exception suppresses the hit; the token still matches every
        // other wording (موزة · موز بلح…).
        const longer = TOKEN_MATCH_EXCEPTIONS[tok] ?? TOKEN_MATCH_EXCEPTIONS[rawTok];
        if (!longer?.some((t) => name.includes(normFood(t)))) {
          return tok;
        }
      }
    }
    return null;
  };

  if (constraints?.dietType) {
    const forbidden = hits(DIET_FORBIDDEN_TOKENS[constraints.dietType]);
    if (forbidden) {
      return `الصنف «${food}» مخالف لنظام ${constraints.dietType === "keto" ? "الكيتو" : constraints.dietType === "low_carb" ? "قليل الكربوهيدرات" : constraints.dietType === "vegan" ? "النباتي الصرف" : "النباتي"} (يحتوي «${forbidden}»)`;
    }
    // KETO DAIRY LAW 2026-10-25 — the milk/rayeb/regular-yogurt class with
    // the Greek-unsweetened exception and the sweetened hard-block. Runs for
    // keto ONLY (low_carb's 50-150g day band legitimately fits liquid dairy).
    if (constraints.dietType === "keto") {
      const dairy = ketoDairyViolation(food);
      if (dairy) return dairy;
    }
    const carbs = typeof macros.carbs_g === "number" ? macros.carbs_g : null;
    if (constraints.dietType === "keto" && carbs !== null && carbs > PLAN_AI_SANITY.ketoItemCarbsMax) {
      return `الصنف «${food}» يحمل ${Math.round(carbs)}جم كربوهيدرات — أعلى من سقف صنف الكيتو (${PLAN_AI_SANITY.ketoItemCarbsMax}جم)`;
    }
    if (constraints.dietType === "low_carb" && carbs !== null && carbs > PLAN_AI_SANITY.lowCarbItemCarbsMax) {
      return `الصنف «${food}» يحمل ${Math.round(carbs)}جم كربوهيدرات — أعلى من سقف صنف قليل الكربوهيدرات (${PLAN_AI_SANITY.lowCarbItemCarbsMax}جم)`;
    }
  }
  if (constraints?.allergyTokens?.length) {
    const allergen = hits(constraints.allergyTokens);
    if (allergen) {
      return `الصنف «${food}» يحتوي «${allergen}» — من ضمن حساسيات العميل المسجلة`;
    }
  }
  if (constraints?.bannedTokens?.length) {
    const banned = hits(constraints.bannedTokens);
    if (banned) {
      return `الصنف «${food}» يحتوي «${banned}» — من ضمن الأطعمة الممنوعة/غير المحببة للعميل`;
    }
  }
  // NUT-12 (fix order 2026-11-16): the clinical gate — a food PROHIBITED by
  // the member's declared health condition (concentrated sugars for a
  // diabetic, …) is rejected exactly like an allergen. Same hits() matcher,
  // its own wording so the repair directive tells the model the TRUE reason.
  if (constraints?.clinicalTokens?.length) {
    const clinical = hits(constraints.clinicalTokens);
    if (clinical) {
      return `الصنف «${food}» يحتوي «${clinical}» — ممنوع إكلينيكيًا بحالة العميل الصحية المعلنة (استبدله بخيار متوافق)`;
    }
  }
  return null;
}

/* ─────────────────────────── Item normalization ─────────────────────────── */

export type ItemVerdict =
  | { ok: true; value: AIItemLike }
  | { ok: false; error: string };

/** Unwrap one level of common model wrappers around a single item:
 * {item:{…}} · {replacement:{…}} · {food_item:{…}} · {new_item:{…}} —
 * REGEN-RELIABILITY FIX 2026-10-24 (owner order item 2, the live measured
 * class from run 40091765755): providers kept answering 200 with the
 * replacement NESTED under a wrapper key (16-token payloads) while the
 * gate read food/name only at the TOP level → «item has no food name»
 * rejections → the job failed permanently although the data inside was
 * fine. Same unwrap law the plan-level gate (unwrapMeals) already has. */
const ITEM_WRAPPER_KEYS = ["item", "replacement", "food_item", "new_item"] as const;

function unwrapItem(raw: Record<string, unknown>): Record<string, unknown> {
  const hasName = typeof raw.food === "string" || typeof raw.name === "string";
  if (hasName) return raw;
  for (const key of ITEM_WRAPPER_KEYS) {
    const inner = raw[key];
    if (inner && typeof inner === "object" && !Array.isArray(inner)) {
      return inner as Record<string, unknown>;
    }
  }
  return raw;
}

/**
 * Normalize ONE food item: coerce calories/protein, bound them, and —
 * when a grounding callback is provided — cross-check the model's calorie
 * estimate against the food library (per-100g × parsed grams). A
 * deviation beyond PLAN_AI_SANITY.groundingTolerance REPLACES the model's
 * numbers with the library's (the owner order: use the real database,
 * not invented values).
 */
export function normalizeAIItem(
  raw: unknown,
  groundItem?: GroundItemFn | null,
): ItemVerdict {
  const rawObj = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const it = unwrapItem(rawObj);
  const food = str(it.food ?? it.name, PLAN_AI_SANITY.foodNameMax);
  if (!food) return { ok: false, error: "item has no food name" };
  const amount = str(it.amount, PLAN_AI_SANITY.amountMax);

  let calories = coerceNumber(it.calories ?? it.kcal ?? it.calories_g);
  if (calories === null || calories < PLAN_AI_SANITY.itemKcalMin || calories > PLAN_AI_SANITY.itemKcalMax) {
    return { ok: false, error: `item "${food}" calories outside ${PLAN_AI_SANITY.itemKcalMin}-${PLAN_AI_SANITY.itemKcalMax}` };
  }
  const proteinRaw = coerceNumber(it.protein_g ?? it.protein);
  let protein_g: number | null =
    proteinRaw !== null && proteinRaw >= 0 && proteinRaw <= PLAN_AI_SANITY.itemProteinMax
      ? proteinRaw
      : null;
  const carbsRaw = coerceNumber(it.carbs_g ?? it.carbs);
  let carbs_g: number | null =
    carbsRaw !== null && carbsRaw >= 0 && carbsRaw <= PLAN_AI_SANITY.itemProteinMax ? carbsRaw : null;
  const fatRaw = coerceNumber(it.fat_g ?? it.fat);
  let fat_g: number | null =
    fatRaw !== null && fatRaw >= 0 && fatRaw <= PLAN_AI_SANITY.itemProteinMax ? fatRaw : null;

  // ── Food-library grounding (owner order item 3: «الاستفادة الصحيحة من
  //    قاعدة الأطعمة بدل اختلاق بيانات غير موثوقة»). The callback itself
  //    is total (never throws, never rejects) — a grounding miss is a
  //    no-op and the model's bounded estimate stands.
  if (groundItem) {
    try {
      const grounded = groundItem({ food, amount, calories: Math.round(calories) });
      if (grounded && Number.isFinite(grounded.calories) && grounded.calories > 0) {
        const deviation = Math.abs(calories - grounded.calories) / grounded.calories;
        if (deviation > PLAN_AI_SANITY.groundingTolerance) {
          calories = Math.round(grounded.calories);
          if (Number.isFinite(grounded.protein_g)) protein_g = grounded.protein_g as number;
          if (Number.isFinite(grounded.carbs_g)) carbs_g = grounded.carbs_g as number;
          if (Number.isFinite(grounded.fat_g)) fat_g = grounded.fat_g as number;
        }
      }
    } catch {
      /* grounding is best-effort by contract */
    }
  }

  const alternatives = str(it.alternatives, 200) || undefined;

  // ── MACRO↔CALORIE coherence (PLAN-REGEN-CONSTRAINTS 2026-10-24, owner
  //    order item 2: «كشف التناقض بين السعرات المحسوبة من الماكروز والسعرات
  //    المعلنة»). Runs on the FINAL numbers (post-grounding). Asymmetric
  //    bands — see PLAN_AI_SANITY above for the fiber rationale. Only
  //    fires when the model supplied ALL THREE macros; partial macro sets
  //    are estimates, not contradictions (documented honest limit).
  if (protein_g !== null && carbs_g !== null && fat_g !== null) {
    const kcalFromMacros = protein_g * 4 + carbs_g * 4 + fat_g * 9;
    if (kcalFromMacros > 0) {
      if (calories > kcalFromMacros * (1 + PLAN_AI_SANITY.macroCalorieInflationTolerance)) {
        return {
          ok: false,
          error: `item "${food}" calories (${Math.round(calories)}) contradict its macros (P${Math.round(protein_g)}·C${Math.round(carbs_g)}·F${Math.round(fat_g)} → ${Math.round(kcalFromMacros)} kcal by 4/4/9) — inflated calories`,
        };
      }
      if (kcalFromMacros > calories * (1 + PLAN_AI_SANITY.macroCalorieDeflationTolerance)) {
        return {
          ok: false,
          error: `item "${food}" macros (P${Math.round(protein_g)}·C${Math.round(carbs_g)}·F${Math.round(fat_g)} → ${Math.round(kcalFromMacros)} kcal) contradict its declared ${Math.round(calories)} kcal`,
        };
      }
    }
  }

  return {
    ok: true,
    value: {
      food,
      amount,
      calories: Math.round(calories),
      ...(protein_g !== null ? { protein_g: Math.round(protein_g * 10) / 10 } : {}),
      ...(carbs_g !== null ? { carbs_g: Math.round(carbs_g * 10) / 10 } : {}),
      ...(fat_g !== null ? { fat_g: Math.round(fat_g * 10) / 10 } : {}),
      ...(alternatives ? { alternatives } : {}),
    },
  };
}

/** Recompute meal totals from normalized items — model totals never trusted. */
function recomputeMealTotals(meal: AIMealLike): AIMealLike {
  const items = meal.items ?? [];
  const anyProtein = items.some((i) => typeof i.protein_g === "number");
  return {
    ...meal,
    total_calories: items.reduce((s, i) => s + (i.calories || 0), 0),
    // When the model gave per-item protein we recompute; when it gave NO
    // item-level protein at all we keep its meal-level estimate (if any)
    // rather than displaying a misleading 0.
    total_protein_g: anyProtein
      ? Math.round(items.reduce((s, i) => s + (i.protein_g || 0), 0) * 10) / 10
      : meal.total_protein_g,
  };
}

/**
 * GAP-21 (S4-1/NUT-1 live 2026-11-17): the ±10% calorie-equivalence
 * verdict for ONE whole-meal alternative vs its primary meal — both
 * sides are RECOMPUTED integer totals (model-provided totals are never
 * trusted anywhere in this gate).
 *
 * Edge cases (the gap's «عالج القيم المفقودة والحالات الحدّية دون
 * قبول بدائل غير صالحة»):
 *   - a missing/non-finite value on either side can never PROVE
 *     equivalence → NOT equivalent (dropped, never accepted);
 *   - a non-positive total (a primary the gate cannot price, or an
 *     alternative whose items carried no usable calories) → NOT
 *     equivalent — an unpriced substitute is an invalid substitute;
 *   - the 0.01 kcal slack is float-artifact headroom ONLY (the compared
 *     values are integers; exactly ±10.0% passes, anything beyond it
 *     fails — mirroring the keto gate's 0.05g rounding pin).
 */
export function alternativeCaloriesEquivalent(
  primaryTotalCalories: number,
  alternativeTotalCalories: number,
): boolean {
  if (
    !Number.isFinite(primaryTotalCalories) ||
    !Number.isFinite(alternativeTotalCalories) ||
    primaryTotalCalories <= 0 ||
    alternativeTotalCalories <= 0
  ) {
    return false;
  }
  return (
    Math.abs(alternativeTotalCalories - primaryTotalCalories) <=
    primaryTotalCalories * PLAN_AI_SANITY.alternativeCalorieTolerance + 0.01
  );
}

/** Unwrap common model wrappers ({plan:{meals}}, {day_plan:{meals}}…). */
function unwrapMeals(raw: unknown): unknown[] | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  if (Array.isArray(obj.meals)) return obj.meals;
  for (const key of ["plan", "day_plan", "dayPlan", "day", "result", "data"]) {
    const inner = obj[key];
    if (inner && typeof inner === "object" && Array.isArray((inner as Record<string, unknown>).meals)) {
      return (inner as Record<string, unknown>).meals as unknown[];
    }
  }
  return null;
}

/** KETO-LAW 2026-10-25: the MEAL-level carb ceiling — one keto meal may
 * not exceed ketoMealCarbsMax net carbs. Only fires when at least one
 * item carries carbs data (a meal with zero carb fields is token-checked
 * per item, not gram-checked — library grounding normally fills numbers). */
function ketoMealCarbViolation(mealName: string, mealItems: AIItemLike[], constraints?: ClientItemConstraints | null): string | null {
  if (constraints?.dietType !== "keto") return null;
  const measured = mealItems.filter((i) => typeof i.carbs_g === "number");
  if (measured.length === 0) return null;
  const sum = measured.reduce((s, i) => s + (i.carbs_g || 0), 0);
  // 0.05g rounding tolerance — the per-item carbs are 0.1g-rounded values;
  // a 25.04g sum is a rounding artifact, not a band breach (same law as
  // the item ceiling's 12.05 pin in the canary battery).
  if (sum > PLAN_AI_SANITY.ketoMealCarbsMax + 0.05) {
    return `الوجبة «${mealName}» تجمع ${Math.round(sum)}جم كربوهيدرات — أعلى من سقف وجبة الكيتو (${PLAN_AI_SANITY.ketoMealCarbsMax}جم)`;
  }
  return null;
}

/* ─────────────────── NUT-6: day-budget closure after swaps ───────────────────
 *
 * The audit's measured defect (AI-GENERATION-PIPELINES 2026-11-15 NUT-6):
 * the swap anchor is the meal's CURRENT total (±20%), so every swap can
 * ratchet the day +20% and the NEXT swap anchors on the inflated total —
 * unbounded day drift across consecutive swaps. THE FIX (the audit's
 * named recipe: «إعادة فحص ±25% على مستوى اليوم بعد التجسيد»): every
 * meal/item-swap apply path (the runner's materialization AND the
 * member's client-side apply) re-verifies the recomputed DAY total
 * against the plan's declared daily_calories and REJECTS the swap when
 * it breaches — a pure, central, one-definition law. */
export function dayBudgetClosureViolation(
  dailyCalories: unknown,
  mealsTotalCalories: number,
): string | null {
  const target =
    typeof dailyCalories === "number" && dailyCalories > 0
      ? dailyCalories
      : coerceNumber(dailyCalories) ?? 0;
  // No declared budget (legacy/edge plans) → honest skip, no enforcement
  // (same law as the plan gate's targetCalories > 0 guard).
  if (target <= 0 || mealsTotalCalories <= 0) return null;
  const drift = Math.abs(mealsTotalCalories - target) / target;
  if (drift > PLAN_AI_SANITY.dayBudgetDriftTolerance) {
    return `استبدال الوجبة يُخرج ميزانية اليوم (${Math.round(mealsTotalCalories)} سعرة) عن نطاق ±${Math.round(
      PLAN_AI_SANITY.dayBudgetDriftTolerance * 100,
    )}% من الهدف اليومي (${Math.round(target)} سعرة) — مرفوض للحفاظ على اتساق الخطة`;
  }
  return null;
}

/* ─────────────────── Full nutrition plan validation ─────────────────── */

export type NutritionPlanVerdict =
  | { ok: true; value: { meals: AIMealLike[]; meals_total_calories: number } }
  | { ok: false; error: string };

/**
 * The FULL-PLAN gate for generateNutritionPlanAI: meals bounded, items
 * bounded + coerced + grounded, totals recomputed from items, and the
 * whole day closes within ±25% of the server-computed target. This is
 * the gate the paid service owes its customers.
 */
export function validateNutritionPlanAIOutput(
  parsed: unknown,
  targetCalories: number,
  groundItem?: GroundItemFn | null,
  /** PLAN-REGEN-CONSTRAINTS 2026-10-24: the client's committed diet +
   * allergy/banned tokens — enforced per item (a rice dish inside a keto
   * plan is rejected exactly like a shapeless payload). */
  constraints?: ClientItemConstraints | null,
): NutritionPlanVerdict {
  const mealsRaw = unwrapMeals(parsed);
  if (!mealsRaw) return { ok: false, error: "model returned no meals array" };
  if (mealsRaw.length < PLAN_AI_SANITY.mealCountMin || mealsRaw.length > PLAN_AI_SANITY.mealCountMax) {
    return {
      ok: false,
      error: `plan must carry ${PLAN_AI_SANITY.mealCountMin}-${PLAN_AI_SANITY.mealCountMax} meals (got ${mealsRaw.length})`,
    };
  }

  const meals: AIMealLike[] = [];
  for (const m of mealsRaw) {
    const meal = (m && typeof m === "object" ? m : {}) as Record<string, unknown>;
    const name = str(meal.name, PLAN_AI_SANITY.mealNameMax);
    if (!name) return { ok: false, error: "a meal has no name" };
    const rawItems = Array.isArray(meal.items)
      ? meal.items
      : Array.isArray(meal.foods)
        ? meal.foods
        : [];
    if (rawItems.length < PLAN_AI_SANITY.itemsPerMealMin || rawItems.length > PLAN_AI_SANITY.itemsPerMealMax) {
      return {
        ok: false,
        error: `meal "${name}" must carry ${PLAN_AI_SANITY.itemsPerMealMin}-${PLAN_AI_SANITY.itemsPerMealMax} items (got ${rawItems.length})`,
      };
    }
    const items: AIItemLike[] = [];
    for (const rawItem of rawItems) {
      const v = normalizeAIItem(rawItem, groundItem);
      if (!v.ok) return { ok: false, error: `meal "${name}": ${v.error}` };
      const violation = checkItemConstraints(v.value.food, v.value, constraints);
      if (violation) return { ok: false, error: `meal "${name}": ${violation}` };
      // NUT-7 (audit P1): the free-text ALTERNATIVES of the item ride the
      // same constraint law — «أو 2 ملاعق زبدة فول سوداني» must never
      // reach a nut-allergic member, and «أو كأس نبيذ» never reaches
      // anyone (the halal half of the scan runs for every diet).
      if (v.value.alternatives) {
        const altViolation = constraintsTextViolation(v.value.alternatives, constraints);
        if (altViolation) {
          return { ok: false, error: `meal "${name}": بدائل الصنف «${v.value.food}» — ${altViolation}` };
        }
      }
      items.push(v.value);
    }
    // KETO-LAW 2026-10-25: the meal-level carb ceiling on the FULL plan too
    // (the item ceilings alone let randomized draws accumulate past it).
    const mealCarbs = ketoMealCarbViolation(name, items, constraints);
    if (mealCarbs) return { ok: false, error: `meal "${name}": ${mealCarbs}` };
    // NUT-7 (audit P1): meal NOTES are a free-text surface too — a note
    // suggesting a forbidden/haram food rides the same law as the items.
    const rawNotes = str(meal.notes, 300);
    if (rawNotes) {
      const notesViolation = constraintsTextViolation(rawNotes, constraints);
      if (notesViolation) {
        return { ok: false, error: `meal "${name}": ملاحظات الوجبة — ${notesViolation}` };
      }
    }
    const modelTotalProtein = coerceNumber(meal.total_protein_g ?? meal.total_protein);
    // NUT-1 (audit AI-GENERATION-PIPELINES 2026-11-15, P0-3): the
    // whole-meal alternatives ride the gate instead of being stripped —
    // the prompt demands them (owner directive #2's paid feature), the
    // normalizer normalizes them, and until now NOTHING arrived because
    // this gate rebuilt each meal without them. Validation law: every
    // alternative's items pass the SAME normalizeAIItem + constraint +
    // keto checks as the primary meal's; a violating alternative is
    // DROPPED (an honest skip — the violating content never reaches the
    // member) rather than shipped or allowed to fail the whole plan,
    // because alternatives are optional enrichment capped at two while
    // the primary meal remains the gate's product.
    //
    // GAP-21 (2026-11-18): the equivalence verdict needs the PRIMARY
    // meal's own recomputed total, so the primary is rebuilt FIRST and
    // every surviving alternative is compared against it (±10% — see
    // alternativeCaloriesEquivalent).
    const primaryMeal = recomputeMealTotals({
      name,
      time: str(meal.time, 60) || undefined,
      notes: str(meal.notes, 300) || undefined,
      items,
      total_calories: 0,
      ...(modelTotalProtein !== null && modelTotalProtein > 0
        ? { total_protein_g: modelTotalProtein }
        : {}),
    });
    const rawAlts = Array.isArray(meal.meal_alternatives) ? meal.meal_alternatives : [];
    const meal_alternatives: AIMealAlternativeLike[] = [];
    for (const rawAlt of rawAlts.slice(0, PLAN_AI_SANITY.alternativesPerMealMax)) {
      const alt = (rawAlt && typeof rawAlt === "object" ? rawAlt : {}) as Record<string, unknown>;
      const altItemsRaw = Array.isArray(alt.items)
        ? alt.items
        : Array.isArray(alt.foods)
          ? alt.foods
          : [];
      if (
        altItemsRaw.length < PLAN_AI_SANITY.itemsPerMealMin ||
        altItemsRaw.length > PLAN_AI_SANITY.alternativeItemsMax
      ) {
        continue; // drop the malformed alternative
      }
      const altItems: AIItemLike[] = [];
      let altViolated = false;
      for (const rawItem of altItemsRaw) {
        const v = normalizeAIItem(rawItem, groundItem);
        if (!v.ok) {
          altViolated = true;
          break;
        }
        const violation = checkItemConstraints(v.value.food, v.value, constraints);
        if (violation) {
          altViolated = true;
          break;
        }
        altItems.push(v.value);
      }
      if (altViolated || altItems.length === 0) continue; // dropped, not shipped
      const altCarbs = ketoMealCarbViolation(name, altItems, constraints);
      if (altCarbs) continue; // a keto plan's alternative may not spend past the ceiling either
      const altMeal = recomputeMealTotals({
        name: str(alt.name, PLAN_AI_SANITY.mealNameMax) || "بديل",
        items: altItems,
        total_calories: 0,
      }) as AIMealAlternativeLike;
      // GAP-21: the calorie-equivalence gate — an alternative outside
      // ±10% of the primary meal's recomputed total is DROPPED, exactly
      // like a constraint-violating one (an honest skip, never an
      // out-of-band substitute shipped to the member). A non-positive
      // total on either side can never PROVE equivalence → dropped too.
      if (!alternativeCaloriesEquivalent(primaryMeal.total_calories, altMeal.total_calories)) {
        continue;
      }
      meal_alternatives.push(altMeal);
    }
    meals.push(
      // NUT-1: the validated alternatives ride the meal into the
      // normalizer (absent when the model sent none / all were dropped).
      meal_alternatives.length > 0
        ? { ...primaryMeal, meal_alternatives }
        : primaryMeal,
    );
  }

  const mealsTotal = meals.reduce((s, m) => s + (m.total_calories || 0), 0);
  if (targetCalories > 0) {
    const drift = Math.abs(mealsTotal - targetCalories) / targetCalories;
    if (drift > PLAN_AI_SANITY.planDriftTolerance) {
      return {
        ok: false,
        error: `meals sum ${mealsTotal} kcal drifted beyond ±${Math.round(PLAN_AI_SANITY.planDriftTolerance * 100)}% of the ${targetCalories} target`,
      };
    }
  }
  return { ok: true, value: { meals, meals_total_calories: mealsTotal } };
}

/* ─────────────────── Single-meal regeneration gate ─────────────────── */

export type MealRegenVerdict =
  | { ok: true; value: AIMealLike }
  | { ok: false; error: string };

/** Wrapper keys providers nest the regenerated MEAL under (the measured
 *  2026-10-24/25 drift class). The FIRST key whose value is an object
 *  carrying an items/foods array wins; a flat meal object passes through
 *  unchanged. Mirrors unwrapItem's law one level up. */
const MEAL_WRAPPER_KEYS = ["meal", "replacement", "new_meal", "regenerated_meal", "result", "data"] as const;

function unwrapMealPayload(obj: Record<string, unknown>): Record<string, unknown> {
  const hasItems = (v: unknown): v is Record<string, unknown> =>
    Boolean(v) && typeof v === "object" && !Array.isArray(v) &&
    (Array.isArray((v as Record<string, unknown>).items) || Array.isArray((v as Record<string, unknown>).foods));
  // A flat meal already carrying items IS the meal — never look deeper.
  if (hasItems(obj)) return obj;
  for (const key of MEAL_WRAPPER_KEYS) {
    const inner = obj[key];
    if (hasItems(inner)) return inner as Record<string, unknown>;
    // One extra nesting level ({result:{meal:{items}}}): the free tier
    // measured both shapes; a bounded second hop stays deterministic.
    if (inner && typeof inner === "object" && !Array.isArray(inner)) {
      for (const key2 of MEAL_WRAPPER_KEYS) {
        const inner2 = (inner as Record<string, unknown>)[key2];
        if (hasItems(inner2)) return inner2 as Record<string, unknown>;
      }
    }
  }
  return obj;
}

/**
 * The MEAL-REGENERATION gate: one meal, items coerced + grounded, totals
 * recomputed, and the replacement closes within ±20% of the meal's own
 * calorie target (the exact promise the prompt makes).
 */
export function validateRegeneratedMeal(
  raw: unknown,
  targetCalories: number,
  groundItem?: GroundItemFn | null,
  /** PLAN-REGEN-CONSTRAINTS 2026-10-24: diet/allergy constraints of the
   * plan the meal belongs to — a keto plan's replacement meal may not
   * come back with rice at matching calories. */
  constraints?: ClientItemConstraints | null,
): MealRegenVerdict {
  const obj = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  // SWAP-ROOTCAUSE 2026-10-25: unwrap common model wrappers around the MEAL
  // before reading items — the same measured wrapper class the item gate
  // already handles (REGEN-RELIABILITY FIX 2026-10-24: providers answer 200
  // with the replacement NESTED under {replacement|result|data}). The old
  // meal gate read `obj.meal` or the FLAT object only, so a perfectly good
  // {replacement:{items:[…]}} payload died as «وصلت 0» — the exact live
  // rejection that burned the production swap's three attempts.
  const mealRaw = unwrapMealPayload(obj);
  const name = str(mealRaw.name, PLAN_AI_SANITY.mealNameMax) || "وجبة بديلة";
  const rawItems = Array.isArray(mealRaw.items)
    ? mealRaw.items
    : Array.isArray(mealRaw.foods)
      ? mealRaw.foods
      : [];
  if (rawItems.length < PLAN_AI_SANITY.itemsPerMealMin || rawItems.length > PLAN_AI_SANITY.itemsPerMealMax) {
    return {
      ok: false,
      error: `الوجبة البديلة لازم تحمل ${PLAN_AI_SANITY.itemsPerMealMin}-${PLAN_AI_SANITY.itemsPerMealMax} أصناف (وصلت ${rawItems.length})`,
    };
  }
  const items: AIItemLike[] = [];
  for (const rawItem of rawItems) {
    const v = normalizeAIItem(rawItem, groundItem);
    if (!v.ok) return { ok: false, error: v.error };
    const violation = checkItemConstraints(v.value.food, v.value, constraints);
    if (violation) return { ok: false, error: violation };
    // NUT-7: the regenerated item's free-text alternatives ride the same
    // law (the swap gate already enforces the item itself).
    if (v.value.alternatives) {
      const altViolation = constraintsTextViolation(v.value.alternatives, constraints);
      if (altViolation) return { ok: false, error: `بدائل الصنف — ${altViolation}` };
    }
    items.push(v.value);
  }
  // KETO-LAW 2026-10-25: the meal-level carb ceiling rides the swap gate
  // too — a "keto" replacement meal summing past the ceiling is rejected
  // with the same named reason (the repair directive names the exact meal).
  const mealCarbs = ketoMealCarbViolation(name, items, constraints);
  if (mealCarbs) return { ok: false, error: mealCarbs };
  // NUT-7: the regenerated meal's notes ride the same free-text law.
  const regenNotes = str(mealRaw.notes, 300);
  if (regenNotes) {
    const notesViolation = constraintsTextViolation(regenNotes, constraints);
    if (notesViolation) return { ok: false, error: `ملاحظات الوجبة — ${notesViolation}` };
  }
  const modelTotalProtein = coerceNumber(mealRaw.total_protein_g ?? mealRaw.total_protein);
  const meal = recomputeMealTotals({
    name,
    time: str(mealRaw.time, 60) || undefined,
    notes: str(mealRaw.notes, 300) || undefined,
    items,
    total_calories: 0,
    ...(modelTotalProtein !== null && modelTotalProtein > 0 ? { total_protein_g: modelTotalProtein } : {}),
  });

  if (targetCalories > 0) {
    const drift = Math.abs(meal.total_calories - targetCalories) / targetCalories;
    if (drift > PLAN_AI_SANITY.mealDriftTolerance) {
      return {
        ok: false,
        error: `مجموع الوجبة البديلة (${meal.total_calories} سعرة) ابتعد أكتر من ±${Math.round(PLAN_AI_SANITY.mealDriftTolerance * 100)}% عن المطلوب (${targetCalories} سعرة)`,
      };
    }
  }
  return { ok: true, value: meal };
}

/* ─────────────────── Single food-item regeneration gate ─────────────────── */

export type FoodItemRegenVerdict =
  | { ok: true; value: AIItemLike }
  | { ok: false; error: string };

/**
 * The ITEM-REGENERATION gate: a valid replacement food/amount with
 * calories within ±15% of the original item (the prompt's promise —
 * finally enforced). Library grounding runs BEFORE the bound check, so
 * an inflated model estimate is pulled toward the per-100g truth first;
 * a grounded value still outside the band is honestly rejected (the
 * repair retry then asks for adjusted grams).
 */
export function validateRegeneratedFoodItem(
  raw: unknown,
  originalCalories: number,
  groundItem?: GroundItemFn | null,
  /** PLAN-REGEN-CONSTRAINTS 2026-10-24: diet/allergy constraints — the
   * ±15% calorie-equivalent replacement must ALSO respect the client's
   * committed diet and allergies (owner order item 1). */
  constraints?: ClientItemConstraints | null,
): FoodItemRegenVerdict {
  const v = normalizeAIItem(raw, groundItem);
  if (!v.ok) return { ok: false, error: v.error };
  const violation = checkItemConstraints(v.value.food, v.value, constraints);
  if (violation) return { ok: false, error: violation };
  // NUT-7: the replacement item's free-text alternatives ride the same
  // law (the halal half runs for every diet).
  if (v.value.alternatives) {
    const altViolation = constraintsTextViolation(v.value.alternatives, constraints);
    if (altViolation) return { ok: false, error: `بدائل الصنف — ${altViolation}` };
  }
  const target = Math.max(1, originalCalories);
  const drift = Math.abs(v.value.calories - target) / target;
  if (drift > PLAN_AI_SANITY.itemDriftTolerance + 1e-9) {
    return {
      ok: false,
      error: `سعرات الصنف البديل (${v.value.calories}) خارج نطاق ±${Math.round(PLAN_AI_SANITY.itemDriftTolerance * 100)}% من الأصل (${Math.round(target)})`,
    };
  }
  return { ok: true, value: v.value };
}

/* ─────────────────── Workout validation ─────────────────── */

function normalizeExercise(raw: unknown): AIWorkoutExerciseLike | null {
  const ex = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const name = str(ex.name, 80);
  if (!name) return null;
  let sets = coerceNumber(ex.sets);
  if (sets === null || sets < PLAN_AI_SANITY.setsMin) sets = 3;
  sets = clamp(Math.round(sets), PLAN_AI_SANITY.setsMin, PLAN_AI_SANITY.setsMax);
  return {
    name,
    sets,
    reps: str(ex.reps, 40) || "10-12",
    rest: str(ex.rest, 40) || "90 ثانية",
    notes: str(ex.notes, 300),
  };
}

export type WorkoutDayRegenVerdict =
  | { ok: true; value: AIWorkoutDayLike }
  | { ok: false; error: string };

/**
 * The DAY-REGENERATION gate: 3-8 exercises, each with a real name and
 * bounded sets — a day with zero or two exercises is rejected instead of
 * silently hollowing the member's week.
 */
export function validateRegeneratedWorkoutDay(
  raw: unknown,
  originalDay: { day: string; focus: string },
): WorkoutDayRegenVerdict {
  const obj = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const rawExercises = Array.isArray(obj.exercises) ? obj.exercises : [];
  if (rawExercises.length < PLAN_AI_SANITY.dayExerciseMin || rawExercises.length > PLAN_AI_SANITY.dayExerciseMax) {
    return {
      ok: false,
      error: `اليوم البديل لازم يحمل ${PLAN_AI_SANITY.dayExerciseMin}-${PLAN_AI_SANITY.dayExerciseMax} تمارين (وصلت ${rawExercises.length})`,
    };
  }
  const exercises: AIWorkoutExerciseLike[] = [];
  for (const rawEx of rawExercises) {
    const ex = normalizeExercise(rawEx);
    if (!ex) return { ok: false, error: "أحد التمارين بلا اسم صالح" };
    exercises.push(ex);
  }
  const day = str(obj.day, 80) || originalDay.day;
  const focus = str(obj.focus, 120) || originalDay.focus;
  return { ok: true, value: { day, focus, isRest: false, exercises } };
}

export type WorkoutPlanVerdict =
  | {
      ok: true;
      value: {
        days: AIWorkoutDayLike[];
        /** WOR-1 (audit AI-GENERATION-PIPELINES 2026-11-15, P0-4): the
         *  plan's "brain" — overview / weekly_volume / progression were
         *  generated and prompted for, then DROPPED here, so every AI
         *  workout plan shipped with an empty overview and no progression
         *  (the local fallback looked richer than the paid path). They now
         *  ride the gate (bounded + coerced) into the normalizer. */
        overview?: string;
        weekly_volume?: string;
        progression?: string;
      };
    }
  | { ok: false; error: string };

/**
 * The FULL-WORKOUT gate for generateWorkoutPlanAI: 3-8 days, training
 * days carrying 3-8 real exercises with bounded sets, rest days emptied.
 *
 * WOR-5 (audit AI-GENERATION-PIPELINES 2026-11-15, P1 bucket 4): when the
 * caller passes the REQUESTED training-day count (the coach/member asked
 * for N days/week), the plan's TRAINING days (non-rest) must equal it —
 * the demo planner's own law (ai-workout-planner.ts). A request for 6
 * days answering 3 training + 3 rest was passing silently; now it is a
 * named rejection the repair retry can fix (fresh draw carries the same
 * request). Counting the TRAINING days (not the array length) matches
 * the demo law and the prompt's «أدخل أيام راحة بين أيام التدريب».
 */
export function validateWorkoutPlanAIOutput(
  parsed: unknown,
  expectedTrainingDays?: number,
): WorkoutPlanVerdict {
  const obj = (parsed && typeof parsed === "object" ? parsed : {}) as Record<string, unknown>;
  const daysRaw = Array.isArray(obj.days) ? obj.days : [];
  if (daysRaw.length < PLAN_AI_SANITY.dayCountMin || daysRaw.length > PLAN_AI_SANITY.dayCountMax) {
    return {
      ok: false,
      error: `البرنامج لازم يحمل ${PLAN_AI_SANITY.dayCountMin}-${PLAN_AI_SANITY.dayCountMax} أيام (وصلت ${daysRaw.length})`,
    };
  }
  const days: AIWorkoutDayLike[] = [];
  for (const d of daysRaw) {
    const day = (d && typeof d === "object" ? d : {}) as Record<string, unknown>;
    const name = str(day.day, 40);
    if (!name) return { ok: false, error: "أحد الأيام بلا اسم" };
    const focus = str(day.focus, 120) || "تدريب";
    const isRest = day.isRest === true || /راحة|rest/i.test(focus);
    if (isRest) {
      days.push({ day: name, focus, isRest: true, exercises: [] });
      continue;
    }
    const rawExercises = Array.isArray(day.exercises) ? day.exercises : [];
    if (rawExercises.length < PLAN_AI_SANITY.dayExerciseMin || rawExercises.length > PLAN_AI_SANITY.dayExerciseMax) {
      return {
        ok: false,
        error: `اليوم "${name}" لازم يحمل ${PLAN_AI_SANITY.dayExerciseMin}-${PLAN_AI_SANITY.dayExerciseMax} تمارين (وصلت ${rawExercises.length})`,
      };
    }
    const exercises: AIWorkoutExerciseLike[] = [];
    for (const rawEx of rawExercises) {
      const ex = normalizeExercise(rawEx);
      if (!ex) return { ok: false, error: `تمرين بلا اسم في اليوم "${name}"` };
      exercises.push(ex);
    }
    days.push({ day: name, focus, isRest: false, exercises });
  }
  // WOR-1: the plan-level narrative fields ride the verdict — bounded by
  // the display-safety ceilings, kept only when non-empty (absent fields
  // stay absent, never blank strings on the wire).
  const overview = str(obj.overview, PLAN_AI_SANITY.overviewMax);
  const weekly_volume = str(obj.weekly_volume, PLAN_AI_SANITY.weeklyVolumeMax);
  const progression = str(obj.progression, PLAN_AI_SANITY.progressionMax);
  // WOR-5: the training-day anchor — enforce the requested count AFTER the
  // per-day validation loop (rest days detected by isRest/focus wording).
  const expected =
    typeof expectedTrainingDays === "number" &&
    Number.isFinite(expectedTrainingDays) &&
    expectedTrainingDays > 0
      ? Math.round(expectedTrainingDays)
      : null;
  if (expected !== null) {
    const trainingDays = days.filter((d) => !d.isRest).length;
    if (trainingDays !== expected) {
      return {
        ok: false,
        error: `البرنامج يحمل ${trainingDays} يوم تدريب بينما المطلوب ${expected} — يجب أن يتطابق عدد أيام التدريب مع طلب العميل`,
      };
    }
  }
  return {
    ok: true,
    value: {
      days,
      ...(overview ? { overview } : {}),
      ...(weekly_volume ? { weekly_volume } : {}),
      ...(progression ? { progression } : {}),
    },
  };
}
