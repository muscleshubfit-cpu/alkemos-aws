/**
 * LABEL-OCR SERVER CORE — F2-د (Wave 4 item 1 — owner order 2026-11-30
 * «نفّذ البند التالي غير المنفذ حسب ترتيب الخطة المعتمدة في
 * المستودع»): the processor for nutrition-label photo OCR. Runs ONLY
 * in server contexts: the GHA ai_jobs runner (the processor entry lives
 * in ai-job-processors.ts) and the enqueue route's helpers.
 *
 * «نفس خط F2-ج بمخطط مختلف» (the plan's scope line) — the pipeline is
 * F2-ج's VERBATIM: the SAME transient meal-scans bucket (download +
 * delete helpers imported from meal-scan.ts — one transient-image
 * lifecycle, one sweep), the SAME vision chain family, the SAME queue
 * + atomic budget door (enqueue_image_scan, migration 0139). What
 * differs is the SCHEMA (schemas-label-ocr.ts — label units g/ml/
 * serving + printed-value ranges) and the RESULT (a custom-food draft
 * ready to save, not a meal decomposition).
 *
 * LAWS RIDING THIS MODULE:
 *   - AGENTS §8: the AI call rides dispatchAI("diary:label-ocr") — the
 *     registry + the vision chain own routing; NO direct engine call.
 *   - Defense #1: STRICT bounded Zod (schemas-label-ocr.ts) + the
 *     post-normalization range re-check (normalizeLabelToPer100).
 *     NO grounding rides this feature (a documented decision): the
 *     label's printed panel IS the manufacturer's declared truth — an
 *     anchored replacement would corrupt the member's own product data.
 *     The F2-د defenses are the bounds + the HITL sheet (the plan's own
 *     criteria list for this item).
 *   - Defense #3: HITL — the client sheet; nothing saves without the
 *     member's explicit confirm.
 *   - Owner decision 2026-11-30 #5 (carried by «نفس خط F2-ج»): NO
 *     permanent image storage — the object is deleted the moment
 *     processing completes (success here, permanent failure in the
 *     runner, >24h stragglers by the sweep).
 *   - Owner decision #7: zero cost — the vision chain rides free-tier
 *     keys only.
 */

import { dispatchAI } from "@/lib/ai-router";
import { parseJSON } from "@/lib/parse-json";
import {
  validateLabelOcrText,
  normalizeLabelToPer100,
} from "@/lib/ai/schemas-label-ocr";
import {
  downloadMealScanImage,
  deleteMealScanImage,
} from "@/lib/meal-scan";
import type { LabelOcrJobResult } from "@/lib/label-ocr-shared";

/* ───────────────────────── Ops knobs ───────────────────────── */

/** LABEL_SCAN_ENABLED=0 → the feature is paused everywhere (the
 *  CF_ARM kill-switch pattern — zero-deploy rollback, independent from
 *  MEAL_SCAN_ENABLED so either feature can be paused alone). */
export function labelOcrEnabled(): boolean {
  return process.env.LABEL_SCAN_ENABLED !== "0";
}

/** Max bytes the processor will feed the vision chain (the shared
 *  transient-bucket law — same number, same honest rejection). */
export const LABEL_OCR_MAX_IMAGE_BYTES = 4 * 1024 * 1024;

/* ───────────────────────── Prompt (adapted from the MIT source's
 *  label-OCR concept — study §2; bilingual names + the never-estimate
 *  law are the Alkemos layer) ─────────────────────────────────────── */

export const LABEL_OCR_SYSTEM_PROMPT = [
  "You are the Alkemos nutrition-label OCR extractor.",
  "You read the nutrition panels of packaged products — Arabic and English labels, Egyptian/Arabic products are a primary context.",
  "You return ONLY the numbers printed on the label: never estimate, never invent, never complete a missing value.",
  "When a value is not printed, omit it. When only per-serving values are printed, return them in perServing and the serving line in serving.",
  "Answer ONLY compact JSON — no commentary, no markdown fences.",
].join(" ");

export function buildLabelOcrPrompt(lang: "ar" | "en"): string {
  const nameRule =
    lang === "ar"
      ? 'Give "productName" (prefer the Latin/English printed name) and "productNameAr" with the printed Arabic name when the label carries one.'
      : 'Give "productName" as printed (English/Latin preferred; "productNameAr" only when the Arabic name is printed).';
  const lines = [
    "Output JSON immediately without extended thinking.",
    "Read this nutrition label photo and extract the printed panel:",
    "productName (the product name as printed), brand, barcode (ONLY the digits printed as the EAN/barcode number, exactly as printed).",
    nameRule,
    "serving { size, unit } — the serving-size line as printed (unit exactly \"g\" or \"ml\").",
    "per100g { calories, protein, carbs, fat, fiber? } — the values printed PER 100 G/ML (kcal and grams as printed); omit the whole object when the label has no per-100g column.",
    "perServing { ... } — the values printed PER SERVING; omit when not printed.",
    "Numbers only: strip \"<\", \"~\", \"≈\" and unit words. NEVER invent or estimate a value.",
    'Return ONLY a compact JSON object (NOT an array):',
    '{"productName":"Rose Tea Biscuits","productNameAr":"بسكويت الشاي بالفانيلا","brand":"Biscotti","barcode":"6221031492107","serving":{"size":30,"unit":"g"},"per100g":{"calories":470,"protein":6.5,"carbs":71,"fat":16,"fiber":2},"perServing":{"calories":141,"protein":2,"carbs":21.3,"fat":4.8}}',
  ];
  return lines.filter(Boolean).join("\n");
}

/* ───────────────────────── The processor core ──────────────────────── */

/**
 * The label_scan job processor: download → vision chain → strict Zod →
 * per-100g normalization (+ the post-derivation range re-check) → image
 * deletion → the custom-food draft the HITL sheet renders. Throws
 * honestly on any failure (the queue's requeue/backoff law owns
 * retries; a permanently-failed scan releases the member's budget —
 * the success-only convention).
 */
export async function processLabelOcrJob(
  payload: Record<string, unknown>,
): Promise<LabelOcrJobResult> {
  const storagePath = String(payload?.storagePath ?? "");
  if (!storagePath || !/^[^/]+\/[^/]+$/.test(storagePath)) {
    throw new Error("label-ocr: payload carries no valid storagePath");
  }
  const lang: "ar" | "en" = payload?.lang === "en" ? "en" : "ar";

  const image = await downloadMealScanImage(storagePath);
  const startedAt = Date.now();

  // NOTE (guard law, scripts/check-ai-router-guard.sh): the role id rides
  // INLINE as the first argument so the guard's token scan sees the literal.
  const { text, model, provider, qualityTier } = await dispatchAI(
    "diary:label-ocr",
    buildLabelOcrPrompt(lang),
    {
      systemPrompt: LABEL_OCR_SYSTEM_PROMPT,
      images: [{ mimeType: image.mimeType, data: image.data }],
    },
  );

  const parsed = validateLabelOcrText(text, parseJSON as (t: string) => unknown);
  const draft = normalizeLabelToPer100(parsed);

  // The shared no-permanent-storage law: the photo dies the moment
  // processing completes (owner decision #5 — «نفس خط F2-ج»).
  const imageDeleted = await deleteMealScanImage(storagePath);

  return {
    draft,
    model,
    provider,
    qualityTier,
    elapsedMs: Date.now() - startedAt,
    imageDeleted,
  };
}
