/**
 * MEAL-SCAN SCHEMAS — strict Zod validation for the F2-ج meal-photo
 * decomposition (owner order 2026-11-30 «ابدأ تنفيذ البند F2-ج … ابدأ
 * بإعادة استخدام مكونات openCalory التي أثبتت الدراسة إمكانية نقلها»).
 *
 * ADAPTED, NOT COPIED — the cost study (docs/archive/
 * MEAL-SCAN-COST-STUDY-F2C-2026-11-29.md §2) transferred the SOURCE'S
 * SCHEMA CONCEPT under its MIT license; Alkemos hardening rides on top:
 *   - POSITIVE + BOUNDED numbers (the source coerced positive but never
 *     bounded the ceiling — anti-hallucination defense #1 of the plan's
 *     three: a hallucinated "9,000 kcal/100g" component dies HERE).
 *   - Items 1..15 (a real meal decomposition never needs more).
 *   - name/nameEn length caps.
 *   - The micros lift-from-aliases preprocessing is preserved verbatim
 *     in concept (models tuck the 18 keys at alternate positions).
 *
 * The parser itself is the repo's hardened parseJSON (parse-json.ts) —
 * the study §2 decision: the source's fence-stripping parser is weaker;
 * parseJSON already handles fences/prose/truncation. validateMealScan
 * below glues them.
 *
 * The 18-key micronutrient record is preserved as-is: food_logs
 * snapshots already freeze `micros` records (F1-ب), so grounded rows
 * carry their own record and AI-estimated rows carry the model's.
 */
import { z } from "zod";

/** The source's 18-key micronutrient set — kept verbatim (study §2). */
export const MEAL_SCAN_MICRO_KEYS = [
  "sodiumMg",
  "potassiumMg",
  "calciumMg",
  "ironMg",
  "magnesiumMg",
  "zincMg",
  "vitaminAMcg",
  "vitaminCMg",
  "vitaminDMcg",
  "vitaminB6Mg",
  "vitaminB12Mcg",
  "folateMcg",
  "sugarG",
  "addedSugarG",
  "saturatedFatG",
  "cholesterolMg",
  "caffeineMg",
  "alcoholG",
] as const;

/** Numeric-string coercion (the source's helper — models emit strings). */
function coerceFiniteNumberInput(val: unknown): unknown {
  if (typeof val === "string") {
    const trimmed = val.trim();
    if (!trimmed) return undefined;
    const parsed = Number(trimmed);
    if (Number.isFinite(parsed)) return parsed;
  }
  return val;
}

/* ── Anti-hallucination bounds (Alkemos hardening — the study carried no
 *    ceilings; the physical world does). Per-100g values: pure fat is
 *    884 kcal/100g (cap 900); protein/carbs cap 100; fiber cap 80
 *    (dry bran); portion grams cap 5,000 (a family platter). ─────────── */
export const MEAL_SCAN_BOUNDS = {
  per100gCalories: 900,
  per100gMacro: 100,
  per100gFiber: 80,
  grams: 5000,
  items: 15,
  nameChars: 80,
} as const;

const boundedNonNegative = (cap: number) =>
  z.preprocess(
    coerceFiniteNumberInput,
    z
      .number()
      .nonnegative()
      .max(cap, { message: `above the physical ceiling ${cap}` }),
  );
const boundedPositive = (cap: number) =>
  z.preprocess(
    coerceFiniteNumberInput,
    z
      .number()
      .positive()
      .max(cap, { message: `above the physical ceiling ${cap}` }),
  );
const optionalNonNegative = z.preprocess(
  (val) => {
    const coerced = coerceFiniteNumberInput(val);
    return coerced === null || coerced === undefined ? undefined : coerced;
  },
  z.number().nonnegative().optional(),
);

/** per100g macros — the four required + fiber defaulting to 0. */
export const MealScanMacrosSchema = z.object({
  calories: boundedNonNegative(MEAL_SCAN_BOUNDS.per100gCalories),
  protein: boundedNonNegative(MEAL_SCAN_BOUNDS.per100gMacro),
  carbs: boundedNonNegative(MEAL_SCAN_BOUNDS.per100gMacro),
  fat: boundedNonNegative(MEAL_SCAN_BOUNDS.per100gMacro),
  fiber: z.preprocess(
    (val) => {
      const coerced = coerceFiniteNumberInput(val);
      return coerced === null || coerced === undefined ? 0 : coerced;
    },
    z.number().nonnegative().max(MEAL_SCAN_BOUNDS.per100gFiber),
  ),
});

/** The 18-key micros record — every key optional (omit-when-zero is the
 *  source's own instruction to the model). */
export const MealScanMicrosSchema = z.object({
  sodiumMg: optionalNonNegative,
  potassiumMg: optionalNonNegative,
  calciumMg: optionalNonNegative,
  ironMg: optionalNonNegative,
  magnesiumMg: optionalNonNegative,
  zincMg: optionalNonNegative,
  vitaminAMcg: optionalNonNegative,
  vitaminCMg: optionalNonNegative,
  vitaminDMcg: optionalNonNegative,
  vitaminB6Mg: optionalNonNegative,
  vitaminB12Mcg: optionalNonNegative,
  folateMcg: optionalNonNegative,
  sugarG: optionalNonNegative,
  addedSugarG: optionalNonNegative,
  saturatedFatG: optionalNonNegative,
  cholesterolMg: optionalNonNegative,
  caffeineMg: optionalNonNegative,
  alcoholG: optionalNonNegative,
});

/** Lift micros from the model's alternate nesting positions (the source's
 *  normalizeMealItemInput concept: top-level / per100g / micronutrients /
 *  micros / micronutrientsPer100g → microsPer100g). */
function liftMicros(val: unknown): unknown {
  if (!val || typeof val !== "object" || Array.isArray(val)) return val;
  const item = val as Record<string, unknown>;
  const lifted: Record<string, unknown> = {};
  let hasLifted = false;
  const liftFrom = (source: unknown) => {
    if (!source || typeof source !== "object" || Array.isArray(source)) return;
    const obj = source as Record<string, unknown>;
    for (const key of MEAL_SCAN_MICRO_KEYS) {
      if (obj[key] !== undefined && obj[key] !== null) {
        lifted[key] = obj[key];
        hasLifted = true;
      }
    }
  };
  liftFrom(item);
  liftFrom(item.per100g);
  liftFrom(item.micronutrients);
  liftFrom(item.micros);
  liftFrom(item.micronutrientsPer100g);
  if (!hasLifted) return val;
  const existing =
    item.microsPer100g && typeof item.microsPer100g === "object" && !Array.isArray(item.microsPer100g)
      ? (item.microsPer100g as Record<string, unknown>)
      : {};
  return { ...item, microsPer100g: { ...lifted, ...existing } };
}

/** One decomposed meal component. */
export const MealScanItemSchema = z.preprocess(
  liftMicros,
  z.object({
    /** Display name — the model answers in the member's language. */
    name: z.string().trim().min(1).max(MEAL_SCAN_BOUNDS.nameChars),
    /** English canonical name (optional; strengthens grounding). */
    nameEn: z.string().trim().min(1).max(MEAL_SCAN_BOUNDS.nameChars).optional(),
    grams: boundedPositive(MEAL_SCAN_BOUNDS.grams),
    per100g: MealScanMacrosSchema,
    microsPer100g: MealScanMicrosSchema.nullable()
      .optional()
      .transform((v) => v ?? undefined),
  }),
);

/** The whole response — a bare array from the model is wrapped (source
 *  preprocessing concept, kept). */
export const MealScanResponseSchema = z.preprocess(
  (val) => (Array.isArray(val) ? { items: val } : val),
  z.object({
    items: z.array(MealScanItemSchema).min(1).max(MEAL_SCAN_BOUNDS.items),
  }),
);

export type MealScanMacros = z.infer<typeof MealScanMacrosSchema>;
export type MealScanMicros = z.infer<typeof MealScanMicrosSchema>;
export type MealScanItem = z.infer<typeof MealScanItemSchema>;
export type MealScanResponse = z.infer<typeof MealScanResponseSchema>;

/**
 * Parse + validate a raw model output string against the meal-scan
 * schema. Uses the repo's hardened parseJSON (fences/prose/truncation,
 * returns null on unparseable) — the study §2 transfer decision — then
 * the STRICT Zod gate. Throws an honest Error on either failure (the
 * job requeues per the backoff law; a validation failure is a
 * transient-class failure).
 */
export function validateMealScanText(
  raw: string,
  parseJson: (t: string) => unknown,
): MealScanResponse {
  const parsed = parseJson(raw);
  if (parsed === null || parsed === undefined) {
    throw new Error("meal-scan: model output was not parseable JSON");
  }
  const result = MealScanResponseSchema.safeParse(parsed);
  if (!result.success) {
    const issues = result.error.issues
      .map((i) => `${i.path.join(".") || "root"}: ${i.message}`)
      .join(", ");
    throw new Error(`meal-scan schema validation failed: ${issues.slice(0, 500)}`);
  }
  return result.data;
}

/* ── Adapted from the MIT-licensed source project (study §2 — license
 *    notice preserved verbatim per its terms; internal repo file, never
 *    a user-facing surface — the fifth constraint's literal exception).
 *    Source: muscleshubfit-cpu/openCalory @ 436b5b8, src/lib/ai/schemas.ts
 *    (MIT License — Copyright (c) 2026 openCalory Contributors). */
