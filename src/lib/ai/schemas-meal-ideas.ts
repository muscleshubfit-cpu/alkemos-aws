/**
 * MEAL-IDEAS SCHEMAS — strict Zod validation for F2-هـ (Wave 4 item 2 —
 * owner order 2026-12-01 «نفّذ البند التالي غير المنفذ حسب ترتيب
 * الخطة المعتمدة في المستودع»: «توليد 1-3 أفكار مخصصة للمتبقي من
 * ماكروز اليوم»).
 *
 * THE FRAME'S DECISIVE SCHEMA LAW (criterion 4 — «صفر أصناف غير موجودة
 * بالمكتبة/الكتالوج (تأريض)»): the model NEVER supplies macros. Its job
 * is picking REAL foods + sensible gram portions + an honest reason; the
 * per-100g truth ALWAYS comes from the grounded library/catalog row (the
 * meal-scan engine — findFoodForAIItem + lookupCatalogExactAnchor). So
 * the item schema accepts ONLY {name, nameEn?, grams} — there is no
 * per100g field to hallucinate, one whole anti-hallucination surface
 * removed BY CONSTRUCTION instead of policed by bounds.
 *
 * Alkemos hardening on top:
 *   - ideas 1..3 (the plan's literal count band);
 *   - items 1..6 per idea (a meal idea never needs more — regenerateMeal's
 *     own 2..6 band);
 *   - grams 10..2000 (single-member portions, not family platters);
 *   - name/why length caps;
 *   - numeric-string coercion (models emit strings — the repo law).
 *
 * The parser is the repo's hardened parseJSON (parse-json.ts) — fences,
 * prose and truncation handled; validateMealIdeasText glues them and
 * throws an honest Error (the queue's requeue/backoff law owns retries).
 */
import { z } from "zod";

/** Numeric-string coercion (models emit strings — the repo law). */
function coerceFiniteNumberInput(val: unknown): unknown {
  if (typeof val === "string") {
    const trimmed = val.trim();
    if (!trimmed) return undefined;
    const parsed = Number(trimmed);
    if (Number.isFinite(parsed)) return parsed;
  }
  return val;
}

/** The frame's literal bounds (the plan's «1-3 أفكار» + portion sanity). */
export const MEAL_IDEAS_BOUNDS = {
  ideas: 3,
  itemsPerIdea: 6,
  gramsMin: 10,
  gramsMax: 2000,
  nameChars: 80,
  whyChars: 200,
} as const;

const boundedGrams = z.preprocess(
  coerceFiniteNumberInput,
  z
    .number()
    .int("grams must be a whole number")
    .min(MEAL_IDEAS_BOUNDS.gramsMin, { message: "portion below the sensible floor" })
    .max(MEAL_IDEAS_BOUNDS.gramsMax, { message: "above the single-member ceiling" }),
);

/** One suggested component — a REAL food + a gram portion. No macros:
 *  grounding owns every number (the decisive law above). */
export const MealIdeaItemSchema = z.object({
  /** Display name — the model answers in the member's language. */
  name: z.string().trim().min(1).max(MEAL_IDEAS_BOUNDS.nameChars),
  /** English canonical name (optional; strengthens grounding). */
  nameEn: z.string().trim().min(1).max(MEAL_IDEAS_BOUNDS.nameChars).optional(),
  grams: boundedGrams,
});

/** One idea: a short title, the honest reason it fits the remaining
 *  budget, and its grounded-later items. */
export const MealIdeaSchema = z.object({
  name: z.string().trim().min(1).max(MEAL_IDEAS_BOUNDS.nameChars),
  why: z.string().trim().max(MEAL_IDEAS_BOUNDS.whyChars).optional().default(""),
  items: z.array(MealIdeaItemSchema).min(1).max(MEAL_IDEAS_BOUNDS.itemsPerIdea),
});

/** The whole response — a bare array from the model is wrapped (the
 *  meal-scan preprocessing concept, kept). */
export const MealIdeasResponseSchema = z.preprocess(
  (val) => (Array.isArray(val) ? { ideas: val } : val),
  z.object({
    ideas: z.array(MealIdeaSchema).min(1).max(MEAL_IDEAS_BOUNDS.ideas),
  }),
);

export type MealIdeaInput = z.infer<typeof MealIdeaSchema>;
export type MealIdeaItemInput = z.infer<typeof MealIdeaItemSchema>;
export type MealIdeasResponse = z.infer<typeof MealIdeasResponseSchema>;

/**
 * Parse + validate a raw model output string against the meal-ideas
 * schema. Uses the repo's hardened parseJSON (returns null on
 * unparseable), then the STRICT Zod gate. Throws an honest Error on
 * either failure (a validation failure is a transient-class failure —
 * the job requeues per the backoff law).
 */
export function validateMealIdeasText(
  raw: string,
  parseJson: (t: string) => unknown,
): MealIdeasResponse {
  const parsed = parseJson(raw);
  if (parsed === null || parsed === undefined) {
    throw new Error("meal-ideas: model output was not parseable JSON");
  }
  const result = MealIdeasResponseSchema.safeParse(parsed);
  if (!result.success) {
    const issues = result.error.issues
      .map((i) => `${i.path.join(".") || "root"}: ${i.message}`)
      .join(", ");
    throw new Error(`meal-ideas schema validation failed: ${issues.slice(0, 500)}`);
  }
  return result.data;
}
