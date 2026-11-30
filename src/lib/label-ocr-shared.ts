// F2-د (Wave 4 item 1 — owner order 2026-11-30 «نفّذ البند التالي غير
// المنفذ حسب ترتيب الخطة المعتمدة في المستودع»): the CLIENT-SAFE
// slice of the label-OCR feature — pure types, constants and helpers
// shared by the diary UI and the server core (the meal-scan-shared.ts
// precedent verbatim: NO "use client" directive on purpose — a pure
// shared module, so the client bundle and the server core import the
// very same constants). The fifth constraint applies verbatim: ZERO
// mention of the source project on any user-facing surface.

import type { LabelOcrDraft } from "@/lib/ai/schemas-label-ocr";

/** Re-exported for the client panel (the shared-slice law: the sheet
 *  renders the draft type the server core produced). */
export type { LabelOcrDraft };

/** Label photos ride the SAME private transient bucket as meal photos
 * (the plan's «نفس خط F2-ج» law — one transient-image pipeline, one
 * sweep, one 24h safety net; no second bucket, no second lifecycle). */
export { MEAL_SCAN_BUCKET as LABEL_OCR_BUCKET } from "@/lib/meal-scan-shared";

/** The shared image-analysis budget (D-3 §2-1 as generalized to every
 * feature touching meal-image analysis): label scans draw from the
 * SAME 2/day/member + 900/month numbers meal scans draw from — one
 * budget, atomically counted over BOTH job kinds by the
 * enqueue_image_scan RPC (migration 0139). */
export {
  MEAL_SCAN_DAILY_LIMIT as IMAGE_SCAN_DAILY_LIMIT,
  MEAL_SCAN_GLOBAL_MONTHLY_CAP as IMAGE_SCAN_GLOBAL_MONTHLY_CAP,
} from "@/lib/meal-scan-shared";

/** The kill switch env (ops rollback without a deploy — the
 * CF_ARM/MEAL_SCAN_ENABLED pattern). LABEL_SCAN_ENABLED=0 → the
 * enqueue route answers an honest 503 and the sheet shows the paused
 * state. Independent from MEAL_SCAN_ENABLED (per-feature rollback). */
export const LABEL_SCAN_ENABLED_ENV = "LABEL_SCAN_ENABLED";

/** How long the client keeps label-OCR job references for recovery (the
 * PLAN-JOB-RECOVERY law's 24h TTL — a dead tab never loses a finished
 * scan the member already burned budget for). */
export const LABEL_OCR_RECOVERY_TTL_MS = 24 * 60 * 60 * 1000;

/** localStorage key: the member's in-flight/unsaved label-OCR jobs. */
export const LABEL_OCR_JOBS_LS_KEY = "alkemos:label_ocr_jobs";

/** One entry of the client-side recovery list. */
export type LabelOcrJobRef = {
  jobId: string;
  createdAt: number;
};

/** The ai_jobs.result payload of a done label_scan job — the reviewed
 * draft (per-100g basis) + the measurement metadata. */
export type LabelOcrJobResult = {
  draft: LabelOcrDraft;
  model: string;
  provider: string;
  qualityTier?: string;
  /** ms from processor start to finish. */
  elapsedMs?: number;
  imageDeleted?: boolean;
};

/** The enqueue payload (built client-side, sanitized server-side by
 * sanitizeJobPayload's label_scan case). The label carries the truth —
 * no member note rides this prompt (one less injection surface). */
export type LabelOcrEnqueuePayload = {
  storagePath: string;
  lang: "ar" | "en";
};

/** The quota meter shape the panel preflights BEFORE uploading a photo
 * (never upload into a wall) — the SAME shared image-scan budget the
 * /api/ai/quota labelScan block serves. */
export type LabelScanQuota = {
  eligible: boolean;
  used: number;
  limit: number;
  remaining: number;
  globalUsed: number;
  globalCap: number;
  disabled?: boolean;
};

/** The honest statuses the enqueue route can refuse with. */
export type LabelScanRefusalCode =
  | "subscription_required"
  | "daily_exhausted"
  | "global_cap"
  | "disabled";

/** i18n labels (AR/EN — the diary's bilingual law). */
export const LABEL_OCR_LABELS = {
  featureAr: "قراءة ملصق التغذية",
  featureEn: "Nutrition label scan",
  upgradeAr: "قراءة ملصقات التغذية ميزة للعضويات المدفوعة — رقِّ عضويتك للاستفادة",
  upgradeEn: "Nutrition label scanning is a paid-membership feature — upgrade to use it",
  pausedAr: "ميزة قراءة الملصقات متوقفة مؤقتًا للصيانة — عاود لاحقًا",
  pausedEn: "Label scanning is temporarily paused for maintenance — try again later",
  dailyExhaustedAr:
    "استهلكت حصة اليوم من المسح بالصور (وجبات وملصقات) — تتجدد غدًا",
  dailyExhaustedEn:
    "You've used today's image-scan quota (meals and labels) — renews tomorrow",
  globalCapAr: "السعة الشهرية للمسح بالصور على المنصة اكتملت — تعود بداية الشهر القادم",
  globalCapEn: "The platform's monthly image-scan capacity is full — back next month",
  privacyAr:
    "تُقرأ الصورة بذكاء اصطناعي خارجي لاستخراج بيانات الملصق ثم تُحذف فور اكتمال القراءة — لا نحتفظ بها ولا نخزنها",
  privacyEn:
    "The photo is read by an external AI to extract the label's data, then deleted the moment reading completes — we never keep or store it",
  reviewAr: "راجع القيم المستخرجة من الملصق وعدّل ما يلزم ثم أكّد الحفظ",
  reviewEn: "Review the values extracted from the label, edit as needed, then confirm to save",
  printedAr: "مطبوع على الملصق (لكل 100 جرام/مل)",
  printedEn: "Printed on the label (per 100 g/ml)",
  derivedAr: "محسوب من قيم الحصة المطبوعة",
  derivedEn: "Derived from the printed per-serving values",
  servingAr: "الحصة المطبوعة",
  servingEn: "Printed serving",
  saveAr: "حفظ الصنف",
  saveEn: "Save the food",
  processingAr: "جارٍ قراءة الملصق… النتيجة خلال دقائق",
  processingEn: "Reading the label… result in a few minutes",
  failedAr: "تعذّر قراءة الملصق — لم تُخصم حصتك، حاول مجددًا",
  failedEn: "Couldn't read the label — your quota was NOT consumed, try again",
  recoveryAr: "ملصق مقروء — راجع النتيجة واحفظها",
  recoveryEn: "Label read — review and save it",
} as const;

/** Read the recovery list (tolerant of corrupt storage — never throws). */
export function readLabelOcrJobRefs(): LabelOcrJobRef[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LABEL_OCR_JOBS_LS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const now = Date.now();
    return parsed
      .filter(
        (r): r is LabelOcrJobRef =>
          !!r &&
          typeof r.jobId === "string" &&
          typeof r.createdAt === "number" &&
          now - r.createdAt < LABEL_OCR_RECOVERY_TTL_MS,
      )
      .slice(0, 20);
  } catch {
    return [];
  }
}

/** Persist the recovery list (best-effort — storage failures are silent). */
export function writeLabelOcrJobRefs(refs: LabelOcrJobRef[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LABEL_OCR_JOBS_LS_KEY, JSON.stringify(refs.slice(0, 20)));
  } catch {
    /* quota / private mode — recovery degrades to the live session only */
  }
}
