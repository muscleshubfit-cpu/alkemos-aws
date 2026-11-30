/**
 * LABEL-OCR SCHEMAS — strict Zod validation for the F2-د nutrition-label
 * OCR (Wave 4 item 1 of docs/opencalory-integration-review-2026-11-28/
 * 04-PHASED-PLAN-AR.md §F2-د — owner order 2026-11-30 «نفّذ البند
 * التالي غير المنفذ حسب ترتيب الخطة المعتمدة في المستودع»).
 *
 * ADAPTED, NOT COPIED — the plan's own scope line: «نفس خط F2-ج بمخطط
 * مختلف (label-OCR)». The pipeline (queue + vision chain + transient
 * bucket + HITL) is F2-ج's verbatim; the SCHEMA is the label's own:
 *   - UNITS g/ml/serving are FIRST-CLASS (plan criterion 1): the
 *     serving line carries a numeric size + a "g"|"ml" unit, and the
 *     macro values carry their BASIS (per-100g as printed, per-serving
 *     as printed, or both).
 *   - VALUE-RANGE VALIDATION (plan criterion 2: «تحقق نطاقات القيم
 *     (سعرات ≤5000/100g إلخ)»): the plan's own bound (5,000 kcal/100g)
 *     governs the per-100g basis; the physical macro caps (protein/
 *     carbs/fat ≤ 100 g/100g — a 100g basis cannot carry more grams
 *     than its own weight; fiber ≤ 80 — dry bran) and the portion cap
 *     (5,000 g/ml — a family platter) ride the SAME bounds family the
 *     meal-scan schema established (defense #1: a hallucinated
 *     "9,000 kcal/100g" label dies HERE).
 *   - per-serving values are bounded by the SAME law one level down:
 *     calories/serving ≤ 50 × serving size (≡ ≤5,000 per 100) and
 *     macros/serving ≤ serving size (grams ≤ grams) — checked against
 *     the declared serving, so a "1,500 kcal per 15g serving" lie is
 *     refused at the door instead of corrupting the derived per-100g.
 *   - At least ONE basis must be present (a label without any macro
 *     column is not a nutrition label) — a Zod refinement.
 *
 * The parser is the repo's hardened parseJSON (parse-json.ts) — the
 * same glue validateMealScanText uses. validateLabelOcrText below.
 *
 * NO grounding rides this schema (a deliberate, documented decision):
 * the label's printed panel IS the manufacturer's declared truth —
 * replacing printed numbers with a different anchored row would
 * corrupt the member's own product data. The F2-د defenses are the
 * bounds (here) + the HITL sheet (the member reviews every extracted
 * number before anything is saved) — exactly the plan's criteria list.
 */

import { z } from "zod";

/* ── Anti-hallucination bounds (the plan's literal criterion 2 + the
 *    meal-scan bounds family — one law, two schemas). ─────────────── */
export const LABEL_OCR_BOUNDS = {
  /** The PLAN's explicit bound (04 §F2-د: «سعرات ≤5000/100g إلخ»). */
  per100gCalories: 5000,
  /** Physical: 100g of basis cannot carry >100g of a macro. */
  per100gMacro: 100,
  /** Fiber ceiling (dry bran) — the meal-scan family value. */
  per100gFiber: 80,
  /** Serving size cap (g or ml — a family platter). */
  servingSize: 5000,
  /** Name/brand length caps. */
  nameChars: 80,
  brandChars: 60,
} as const;

/** Numeric-string coercion (models emit strings — the meal-scan law). */
function coerceFiniteNumberInput(val: unknown): unknown {
  if (typeof val === "string") {
    const trimmed = val.trim().replace(/^[<~≈]\s*/, "");
    if (!trimmed) return undefined;
    const parsed = Number(trimmed);
    if (Number.isFinite(parsed)) return parsed;
  }
  return val;
}

const boundedNonNegative = (cap: number) =>
  z.preprocess(
    coerceFiniteNumberInput,
    z
      .number()
      .nonnegative()
      .max(cap, { message: `above the physical ceiling ${cap}` }),
  );

/** The label's macro set — calories (kcal) + the three macros + fiber.
 *  Two SEPARATE bounded objects: the per-100g column carries the plan's
 *  literal bounds (criterion 2 — the schema gate); the per-serving
 *  column carries loose serving-level sanity caps and is re-checked
 *  against the per-100g bounds AFTER derivation inside
 *  normalizeLabelToPer100 (the only place the derived numbers exist). */
const LabelOcrPer100gMacrosSchema = z.object({
  calories: boundedNonNegative(LABEL_OCR_BOUNDS.per100gCalories),
  protein: boundedNonNegative(LABEL_OCR_BOUNDS.per100gMacro),
  carbs: boundedNonNegative(LABEL_OCR_BOUNDS.per100gMacro),
  fat: boundedNonNegative(LABEL_OCR_BOUNDS.per100gMacro),
  fiber: z.preprocess(
    (val) => {
      const coerced = coerceFiniteNumberInput(val);
      return coerced === null || coerced === undefined ? undefined : coerced;
    },
    z
      .number()
      .nonnegative()
      .max(LABEL_OCR_BOUNDS.per100gFiber)
      .optional(),
  ),
});

const LabelOcrPerServingMacrosSchema = z.object({
  // Serving-level sanity caps (loose by design: a 1L-oil "serving" is
  // 8,840 kcal — the REAL per-100g law re-checks the derivation).
  calories: boundedNonNegative(LABEL_OCR_BOUNDS.per100gCalories * 10),
  protein: boundedNonNegative(LABEL_OCR_BOUNDS.per100gMacro * 10),
  carbs: boundedNonNegative(LABEL_OCR_BOUNDS.per100gMacro * 10),
  fat: boundedNonNegative(LABEL_OCR_BOUNDS.per100gMacro * 10),
  fiber: z.preprocess(
    (val) => {
      const coerced = coerceFiniteNumberInput(val);
      return coerced === null || coerced === undefined ? undefined : coerced;
    },
    z
      .number()
      .nonnegative()
      .max(LABEL_OCR_BOUNDS.per100gFiber * 10)
      .optional(),
  ),
});

export type LabelOcrMacros = z.infer<typeof LabelOcrPer100gMacrosSchema>;

/** The serving line (plan criterion 1: units g/ml/serving printed). */
const LabelOcrServingSchema = z.object({
  size: z.preprocess(
    coerceFiniteNumberInput,
    z
      .number()
      .positive()
      .max(LABEL_OCR_BOUNDS.servingSize, {
        message: `above the physical ceiling ${LABEL_OCR_BOUNDS.servingSize}`,
      }),
  ),
  unit: z.preprocess(
    (v) => (typeof v === "string" ? v.trim().toLowerCase() : v),
    z.enum(["g", "ml"]),
  ),
});

/** The whole label response — the extracted panel. The per-basis
 *  objects are optional individually, but at least one must exist
 *  (refinement), and perServing requires the serving line (the
 *  derivation below divides by it). */
export const LabelOcrResponseSchema = z
  .object({
    productName: z.string().trim().min(1).max(LABEL_OCR_BOUNDS.nameChars),
    /** The printed Arabic name, when the label carries one. */
    productNameAr: z
      .string()
      .trim()
      .min(1)
      .max(LABEL_OCR_BOUNDS.nameChars)
      .optional(),
    brand: z.string().trim().min(1).max(LABEL_OCR_BOUNDS.brandChars).optional(),
    /** Barcode digits printed under the bars (reviewed by the member —
     *  the shared normalizeBarcode law applies at save time). */
    barcode: z
      .string()
      .trim()
      .regex(/^\d{8,14}$/, "barcode must be 8-14 digits")
      .optional(),
    serving: LabelOcrServingSchema.optional(),
    per100g: LabelOcrPer100gMacrosSchema.optional(),
    perServing: LabelOcrPerServingMacrosSchema.optional(),
  })
  .superRefine((v, ctx) => {
    if (!v.per100g && !v.perServing) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["per100g"],
        message: "label carries no macro column (neither per100g nor perServing)",
      });
    }
    if (v.perServing && !v.serving) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["serving"],
        message: "perServing values need the serving line to be derivable",
      });
    }
  });

export type LabelOcrResponse = z.infer<typeof LabelOcrResponseSchema>;

/**
 * Parse + validate a raw model output string against the label-OCR
 * schema (the validateMealScanText glue verbatim: hardened parseJSON →
 * STRICT Zod → honest Error on either failure; the job requeues per the
 * backoff law).
 */
export function validateLabelOcrText(
  raw: string,
  parseJson: (t: string) => unknown,
): LabelOcrResponse {
  const parsed = parseJson(raw);
  if (parsed === null || parsed === undefined) {
    throw new Error("label-ocr: model output was not parseable JSON");
  }
  const result = LabelOcrResponseSchema.safeParse(parsed);
  if (!result.success) {
    const issues = result.error.issues
      .map((i) => `${i.path.join(".") || "root"}: ${i.message}`)
      .join(", ");
    throw new Error(`label-ocr schema validation failed: ${issues.slice(0, 500)}`);
  }
  return result.data;
}

/* ── The per-100g normalization (the custom-food contract) ────────── */

/** The normalized draft the HITL sheet renders — everything on the
 *  per-100g basis (the food_custom / diary compose law), with the
 *  serving line kept for display and the basis honestly labeled. */
export type LabelOcrDraft = {
  name: string;
  nameAr?: string;
  brand?: string;
  barcode?: string;
  serving: { size: number; unit: "g" | "ml" };
  per100g: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    fiber?: number;
  };
  /** "printed" = the label printed a per-100g column; "derived" = the
   *  values were recomputed from the per-serving column (displayed
   *  honestly in the sheet). */
  basis: "printed" | "derived";
};

const round1 = (v: number) => Math.round(v * 10) / 10;

/**
 * Normalize the validated label to the per-100g basis (plan criterion 2
 * applied AFTER derivation): when the label prints a per-100g column it
 * is used AS PRINTED; otherwise the per-serving column is divided by
 * the serving size. The RESULT is then re-checked against the plan's
 * ≤5,000 kcal/100g bound (and the macro caps) — a per-serving lie that
 * only becomes visible after division (e.g. 1,500 kcal per 15g serving
 * = 10,000/100g) is refused HERE, never silently saved.
 */
export function normalizeLabelToPer100(label: LabelOcrResponse): LabelOcrDraft {
  const serving =
    label.serving ??
    (label.per100g ? { size: 100, unit: "g" as const } : { size: 100, unit: "g" as const });
  let macros: LabelOcrMacros | undefined = label.per100g;
  let basis: "printed" | "derived" = "printed";
  if (!macros && label.perServing && label.serving) {
    const f = 100 / label.serving.size;
    macros = {
      calories: label.perServing.calories * f,
      protein: label.perServing.protein * f,
      carbs: label.perServing.carbs * f,
      fat: label.perServing.fat * f,
      ...(label.perServing.fiber !== undefined
        ? { fiber: label.perServing.fiber * f }
        : {}),
    };
    basis = "derived";
  }
  if (!macros) {
    // Unreachable past the schema refinement — kept honest anyway.
    throw new Error("label-ocr: no macro column to normalize");
  }
  // The plan's criterion 2 re-check on the FINAL per-100g numbers.
  if (macros.calories > LABEL_OCR_BOUNDS.per100gCalories) {
    throw new Error(
      `label-ocr: derived calories ${Math.round(macros.calories)} exceed the ${LABEL_OCR_BOUNDS.per100gCalories}/100g ceiling`,
    );
  }
  for (const key of ["protein", "carbs", "fat"] as const) {
    if (macros[key] > LABEL_OCR_BOUNDS.per100gMacro) {
      throw new Error(
        `label-ocr: derived ${key} ${Math.round(macros[key])}g exceeds the ${LABEL_OCR_BOUNDS.per100gMacro}g/100g ceiling`,
      );
    }
  }
  if ((macros.fiber ?? 0) > LABEL_OCR_BOUNDS.per100gFiber) {
    throw new Error(
      `label-ocr: derived fiber ${Math.round(macros.fiber ?? 0)}g exceeds the ${LABEL_OCR_BOUNDS.per100gFiber}g/100g ceiling`,
    );
  }
  return {
    name: label.productName,
    ...(label.productNameAr ? { nameAr: label.productNameAr } : {}),
    ...(label.brand ? { brand: label.brand } : {}),
    ...(label.barcode ? { barcode: label.barcode } : {}),
    serving: {
      size: label.serving?.size ?? 100,
      unit: label.serving?.unit ?? "g",
    },
    per100g: {
      calories: round1(macros.calories),
      protein: round1(macros.protein),
      carbs: round1(macros.carbs),
      fat: round1(macros.fat),
      // 554 round 2 (owner order 2026-11-30 «أصلح فقدان قيمة الألياف
      // الصفرية»): a fiber of EXACTLY 0 is an HONEST answer — the label
      // printed «الألياف 0جم» — so it RIDES the draft (undefined remains
      // the only "no fiber column" state; the >0 test silently turned a
      // printed zero into "unknown", which the sheet then showed blank).
      ...(macros.fiber !== undefined
        ? { fiber: round1(macros.fiber) }
        : {}),
    },
    basis,
  };
}

/* ── Adapted from the MIT-licensed source project's label-OCR concept
 *    (study §2 + the 01 audit §4 — license notice preserved per its
 *    terms; internal repo file, never a user-facing surface — the
 *    fifth constraint's literal exception). Source:
 *    muscleshubfit-cpu/openCalory @ 436b5b8 (MIT License — Copyright
 *    (c) 2026 openCalory Contributors). */
