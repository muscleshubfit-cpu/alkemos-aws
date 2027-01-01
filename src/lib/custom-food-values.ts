// F2-د REVIEW-FIXES (Phase 554 — owner order 2026-11-30 «أصلح العيبين
// اللذين كشفتهما المراجعة في F2-د»): the SHARED validation law for the
// member-edited nutritional values of a custom food — ONE law, client-safe
// and pure (the foods-shared.ts posture: no "use client" directive, no
// Supabase, no React — the label HITL sheet, the barcode completion and
// the record-building layer all import the very same constants).
//
// DEFECT 1 (the independent review on the F2-د closure): the F2-د
// defenses validated the OCR-EXTRACTED numbers (the strict Zod schema +
// the post-derivation re-check — server-side, before the sheet), but
// NOTHING re-validated the values AFTER the member edited them in the
// HITL sheet: a member could type 99,999 kcal or 300g protein per 100g
// and the save (buildCustomInsert → food_custom) accepted it silently.
// This module is the fix's single source:
//   - validateCustomSheetValues(): the SHEET gate — every nutritional
//     value (calories, protein, carbs, fat, and the optional fiber) is
//     checked after the user's modification and BEFORE the save;
//   - violationMessage(): the honest bilingual wording (AR/EN — the
//     diary's bilingual law, one wording for every caller);
//   - assertCustomFoodBounds(): the RECORD-BUILDING-LAYER guard — the
//     additional protection that refuses (throws) any out-of-bounds
//     value no matter who calls buildCustomInsert, so no future surface
//     can smuggle an impossible value into food_custom.
//
// The bounds are the SAME bounds family the F2-د schema established
// (plan 04 §F2-د criterion 2 «سعرات ≤5000/100g إلخ» — calories ≤5000,
// macros ≤100g/100g, fiber ≤80): the label's extracted values and the
// member's edited values live under ONE law, never two. The canary pins
// these constants against LABEL_OCR_BOUNDS to make the equality a hard
// contract (zero drift).
//
// Bilingual (AR/EN — every message an isAr ternary). Zero mention of
// any source project (the fifth constraint).

/** The five nutritional fields of the member-edited custom-food sheet. */
export type CustomFoodValueField = "calories" | "protein" | "carbs" | "fat" | "fiber";

/**
 * The shared per-field ceilings — the plan's criterion-2 bounds family
 * (the SAME numbers LABEL_OCR_BOUNDS pins for the extracted values;
 * the canary asserts the equality so the two never drift).
 */
export const CUSTOM_FOOD_BOUNDS: Record<CustomFoodValueField, number> = {
  calories: 5000,
  protein: 100,
  carbs: 100,
  fat: 100,
  fiber: 80,
};

/** A disallowed value, honestly named. */
export type CustomFoodValueViolation = {
  field: CustomFoodValueField;
  /** "empty" = a required field left blank · "not-a-number" = unparseable
   *  text · "negative" = below zero · "above-max" = past the ceiling. */
  kind: "empty" | "not-a-number" | "negative" | "above-max";
  /** The ceiling the value crossed (present for "above-max"). */
  max?: number;
};

/** The field labels (bilingual — one wording, every surface). */
export const CUSTOM_FOOD_FIELD_LABELS: Record<CustomFoodValueField, { ar: string; en: string }> = {
  calories: { ar: "السعرات", en: "Calories" },
  protein: { ar: "البروتين", en: "Protein" },
  carbs: { ar: "الكربوهيدرات", en: "Carbs" },
  fat: { ar: "الدهون", en: "Fat" },
  fiber: { ar: "الألياف", en: "Fiber" },
};

/**
 * Validate ALL nutritional values AFTER the user's modification and
 * BEFORE the save (defect 1's sheet gate). Input is the raw sheet
 * strings; output is the honest list of violations (empty list = valid
 * and safe to save). Fiber is OPTIONAL (blank = no fiber data — the
 * data-honesty law); the other four are required.
 */
export function validateCustomSheetValues(sheet: {
  calories: string;
  protein: string;
  carbs: string;
  fat: string;
  fiber: string;
}): CustomFoodValueViolation[] {
  const violations: CustomFoodValueViolation[] = [];
  const fields: CustomFoodValueField[] = ["calories", "protein", "carbs", "fat"];
  for (const field of fields) {
    const raw = sheet[field].trim();
    if (!raw) {
      violations.push({ field, kind: "empty" });
      continue;
    }
    const v = Number(raw);
    if (!Number.isFinite(v)) {
      violations.push({ field, kind: "not-a-number" });
      continue;
    }
    if (v < 0) {
      violations.push({ field, kind: "negative" });
      continue;
    }
    if (v > CUSTOM_FOOD_BOUNDS[field]) {
      violations.push({ field, kind: "above-max", max: CUSTOM_FOOD_BOUNDS[field] });
    }
  }
  // fiber — optional: blank means "no fiber data" and is HONEST.
  const rawFiber = sheet.fiber.trim();
  if (rawFiber) {
    const v = Number(rawFiber);
    if (!Number.isFinite(v)) {
      violations.push({ field: "fiber", kind: "not-a-number" });
    } else if (v < 0) {
      violations.push({ field: "fiber", kind: "negative" });
    } else if (v > CUSTOM_FOOD_BOUNDS.fiber) {
      violations.push({ field: "fiber", kind: "above-max", max: CUSTOM_FOOD_BOUNDS.fiber });
    }
  }
  return violations;
}

/** The honest bilingual message for one violation (the sheet surfaces
 *  these BEFORE the save — the member fixes the value, nothing corrupt
 *  is ever written). */
export function violationMessage(v: CustomFoodValueViolation, isAr: boolean): string {
  const label = isAr
    ? CUSTOM_FOOD_FIELD_LABELS[v.field].ar
    : CUSTOM_FOOD_FIELD_LABELS[v.field].en;
  switch (v.kind) {
    case "empty":
      return isAr ? `أدخل قيمة ${label} (لكل 100 جرام)` : `Enter the ${label} value (per 100g)`;
    case "not-a-number":
      return isAr ? `قيمة ${label} ليست رقمًا صالحًا` : `The ${label} value is not a valid number`;
    case "negative":
      return isAr ? `قيمة ${label} لا يمكن أن تكون سالبة` : `The ${label} value cannot be negative`;
    case "above-max":
      return isAr
        ? `قيمة ${label} تتجاوز الحد المسموح (${v.max} لكل 100 جرام)`
        : `The ${label} value exceeds the allowed ceiling (${v.max} per 100g)`;
  }
}

/**
 * The RECORD-BUILDING-LAYER guard (defect 1's additional protection):
 * refuses — by THROWING — any nutritional value past the shared
 * ceilings. buildCustomInsert calls this after its honest coercion
 * (negatives/NaN → 0, the F2-ب law), so an impossible value can never
 * reach food_custom even from a future surface that forgets the sheet
 * gate. At-bound values (exactly 5000 / 100 / 80) are LEGAL — the
 * boundaries are inclusive, the same law the Zod schema applies
 * (.max() is inclusive).
 */
export function assertCustomFoodBounds(values: {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber?: number | null;
}): void {
  const fields: CustomFoodValueField[] = ["calories", "protein", "carbs", "fat", "fiber"];
  for (const field of fields) {
    const v = values[field];
    if (v === undefined || v === null) continue; // fiber may be absent
    if (Number.isFinite(v) && v > CUSTOM_FOOD_BOUNDS[field]) {
      throw new Error(
        `food-custom: ${field} ${v} exceeds the ${CUSTOM_FOOD_BOUNDS[field]} per-100g ceiling`,
      );
    }
  }
}

/** The honest fiber coercion for the record build (554 round 2 — owner
 *  order 2026-11-30 «أصلح فقدان قيمة الألياف الصفرية»): fiber rides
 *  when it is a finite NON-NEGATIVE number — 0 is an HONEST zero (the
 *  label printed 0g or the member typed 0: the food verifiably has no
 *  fiber, and that answer SAVES and flows to the daily snapshot).
 *  Blank/unparseable/negative → NULL = "no fiber data" (the data-honesty
 *  law — a value that was never a real answer is never stored as one). */
export function fiberOrNull(v: number | string | null | undefined): number | null {
  const n = typeof v === "number" ? v : parseFloat(String(v ?? "").trim());
  return Number.isFinite(n) && n >= 0 ? n : null;
}
