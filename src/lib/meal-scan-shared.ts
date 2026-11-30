// F2-ج (owner order 2026-11-30): the CLIENT-SAFE slice of the meal-scan
// feature — pure types, constants and helpers shared by the diary UI and
// the server core (the foods-shared.ts precedent: the server module
// imports ai-provider and must never ride a client bundle). NO "use
// client" directive on purpose: it is a pure shared module (no React, no
// hooks — browser APIs are guarded by typeof window), so BOTH the client
// bundle and the server core (tier-limits, the route) import the very
// same constants — meter == enforcement can never drift. The fifth
// constraint applies verbatim: ZERO mention of the source project on any
// user-facing surface; these identifiers are internal names only.

import type { MealKey } from "@/lib/data/food-logs";

/** Storage bucket for meal-scan photos (migration 0138 — private,
 *  service-role only, images deleted after processing). F2-د
 *  (2026-11-30): label-OCR photos ride the SAME transient bucket
 *  («نفس خط F2-ج» — one transient-image pipeline, one sweep). */
export const MEAL_SCAN_BUCKET = "meal-scans";

/** The member's daily image-scan quota — ONE flat number for ANY paid
 * tier (owner decision 2026-11-30 #2: «حصة كل عضو صورتان يوميًا، تتجدد
 * يوميًا وليس شهريًا»). NOT aggregated per tier — a stacked member
 * (premium+pro) still gets exactly 2/day. Mirrored in memberships.ts
 * mealScanDailyLimit for the advertised limits (canary pins the
 * equality). F2-د (2026-11-30): the budget is the SHARED image-scan
 * budget — meal photos AND nutrition labels draw from the same 2/day
 * (D-3 §2-1's generalization to every meal-image-analysis feature;
 * enforced atomically over BOTH job kinds by enqueue_image_scan,
 * migration 0139). */
export const MEAL_SCAN_DAILY_LIMIT = 2;

/** The platform-wide monthly operations cap (owner decision #4: «ضع سقفًا
 * إجماليًا أوليًا قدره 900 عملية تحليل شهريًا، مع منع تجاوز السقف حتى لو
 * بقيت حصص فردية») — counted in UTC calendar months over SUCCESSFUL +
 * IN-FLIGHT scans across ALL members. Enforced atomically inside the
 * enqueue_meal_scan RPC (migration 0138). F2-د (2026-11-30): the cap is
 * the SHARED image-scan cap — both job kinds count into the same 900
 * (enqueue_image_scan, migration 0139). */
export const MEAL_SCAN_GLOBAL_MONTHLY_CAP = 900;

/** The kill switch env (ops rollback without a deploy — the CF_ARM
 * pattern). MEAL_SCAN_ENABLED=0 → the enqueue route answers an honest
 * 503 and the client shows the paused state. */
export const MEAL_SCAN_ENABLED_ENV = "MEAL_SCAN_ENABLED";

/** How long the client keeps scan job references for recovery (the PLAN
 * JOB RECOVERY law's 24h TTL — a dead tab must never lose a finished
 * scan the member already paid quota for). */
export const MEAL_SCAN_RECOVERY_TTL_MS = 24 * 60 * 60 * 1000;

/** localStorage key: the member's in-flight/unsaved scan jobs
 * (the plan-job persistence precedent — Survivable State law). */
export const MEAL_SCAN_JOBS_LS_KEY = "alkemos:meal_scan_jobs";

/** One entry of the client-side recovery list. */
export type MealScanJobRef = {
  jobId: string;
  createdAt: number;
  /** The diary date the scan was started on (HITL saves back to it). */
  logDate: string;
  mealKey: MealKey;
};

/** The grounding provenance of one scanned item — what the HITL sheet
 * displays and what the diary save writes as `source`. */
export type MealScanItemGrounding = {
  source: "library" | "catalog";
  /** The grounded row's id (library slug or catalog id). */
  id: string;
  slug?: string;
  nameAr?: string;
  nameEn?: string;
  /** Catalog accuracy tier (1..4) when the anchor is a catalog row. */
  accuracyTier?: number;
};

/** One item of a scan result — what the HITL sheet renders. `per100g`
 * is the FINAL truth (the grounded row's values when grounded —
 * defense #2 — else the model's bounded estimate) and macros at the
 * current grams are recomputed client-side with the diary's own law
 * (macrosFromSnapshot). */
export type MealScanResultItem = {
  name: string;
  nameEn?: string;
  grams: number;
  per100g: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    fiber?: number;
  };
  micros?: Record<string, number>;
  grounded?: MealScanItemGrounding;
  /** True when NO anchor was found — the values are the model's
   *  estimate (labeled honestly in the sheet: «تقدير الذكاء الاصطناعي»). */
  estimated: boolean;
};

/** The ai_jobs.result payload of a done meal_scan job. */
export type MealScanJobResult = {
  items: MealScanResultItem[];
  model: string;
  provider: string;
  qualityTier?: string;
  /** ms from processor start to finish (the measurement frame's
   *  latency metric). */
  elapsedMs?: number;
  /** The grounding hit-rate of this scan (measurement metric). */
  groundedCount?: number;
  imageDeleted?: boolean;
};

/** The enqueue payload (built client-side, sanitized server-side by
 * sanitizeJobPayload's meal_scan case). */
export type MealScanEnqueuePayload = {
  storagePath: string;
  lang: "ar" | "en";
  note?: string;
  mealKey: MealKey;
  logDate: string;
};

/** The quota meter shape the /api/ai/quota mealScan block serves and the
 * client preflights BEFORE uploading a photo (never upload into a wall). */
export type MealScanQuota = {
  eligible: boolean;
  used: number;
  limit: number;
  remaining: number;
  globalUsed: number;
  globalCap: number;
  disabled?: boolean;
};

/** The honest statuses the enqueue route can refuse with. */
export type MealScanRefusalCode =
  | "subscription_required"
  | "daily_exhausted"
  | "global_cap"
  | "disabled";

/** i18n labels (AR/EN — the diary's bilingual law). */
export const MEAL_SCAN_LABELS = {
  featureAr: "مسح صورة الوجبة",
  featureEn: "Meal photo scan",
  upgradeAr: "مسح صور الوجبات ميزة للعضويات المدفوعة — رقِّ عضويتك للاستفادة",
  upgradeEn: "Meal photo scanning is a paid-membership feature — upgrade to use it",
  pausedAr: "ميزة مسح الصور متوقفة مؤقتًا للصيانة — عاود لاحقًا",
  pausedEn: "Photo scanning is temporarily paused for maintenance — try again later",
  dailyExhaustedAr: "استهلكت حصة اليوم من مسح الصور (تتجدد غدًا)",
  dailyExhaustedEn: "You've used today's photo-scan quota (renews tomorrow)",
  globalCapAr: "السعة الشهرية للميزة على المنصة اكتملت — تعود بداية الشهر القادم",
  globalCapEn: "The platform's monthly scan capacity is full — back next month",
  privacyAr:
    "تُحلَّل الصورة بذكاء اصطناعي خارجي لإستخراج مكونات الوجبة ثم تُحذف فور اكتمال التحليل — لا نحتفظ بها ولا نخزنها",
  privacyEn:
    "The photo is analyzed by an external AI to extract the meal components, then deleted the moment analysis completes — we never keep or store it",
  reviewAr: "راجع الأصناف والكميات وعدّل ما يلزم ثم أكّد الحفظ",
  reviewEn: "Review the items and amounts, edit as needed, then confirm to save",
  groundedLibraryAr: "مثبّت من المكتبة",
  groundedLibraryEn: "Grounded (library)",
  groundedCatalogAr: "مثبّت من الكتالوج",
  groundedCatalogEn: "Grounded (catalog)",
  estimatedAr: "تقدير الذكاء الاصطناعي — راجعه",
  estimatedEn: "AI estimate — review it",
  removeAr: "حذف",
  removeEn: "Remove",
  replaceAr: "استبدال بصنف موثق",
  replaceEn: "Swap with a documented food",
  saveAr: "حفظ الوجبة",
  saveEn: "Save meal",
  processingAr: "جارٍ تحليل الصورة… النتيجة خلال دقائق",
  processingEn: "Analyzing the photo… result in a few minutes",
  failedAr: "تعذّر تحليل الصورة — لم تُخصم حصتك، حاول مجددًا",
  failedEn: "Couldn't analyze the photo — your quota was NOT consumed, try again",
  recoveryAr: "مسح مكتمل — راجع النتيجة واحفظها",
  recoveryEn: "Scan complete — review and save it",
} as const;

/** The item-source badge text (the diary's SOURCE_LABEL vocabulary). */
export function mealScanItemBadge(
  item: MealScanResultItem,
  isAr: boolean,
): string {
  if (item.grounded?.source === "library")
    return isAr ? MEAL_SCAN_LABELS.groundedLibraryAr : MEAL_SCAN_LABELS.groundedLibraryEn;
  if (item.grounded?.source === "catalog")
    return isAr ? MEAL_SCAN_LABELS.groundedCatalogAr : MEAL_SCAN_LABELS.groundedCatalogEn;
  return isAr ? MEAL_SCAN_LABELS.estimatedAr : MEAL_SCAN_LABELS.estimatedEn;
}

/** Read the recovery list (tolerant of corrupt storage — never throws). */
export function readMealScanJobRefs(): MealScanJobRef[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(MEAL_SCAN_JOBS_LS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const now = Date.now();
    return parsed
      .filter(
        (r): r is MealScanJobRef =>
          !!r &&
          typeof r.jobId === "string" &&
          typeof r.createdAt === "number" &&
          now - r.createdAt < MEAL_SCAN_RECOVERY_TTL_MS,
      )
      .slice(0, 20);
  } catch {
    return [];
  }
}

/** Persist the recovery list (best-effort — storage failures are silent). */
export function writeMealScanJobRefs(refs: MealScanJobRef[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(MEAL_SCAN_JOBS_LS_KEY, JSON.stringify(refs.slice(0, 20)));
  } catch {
    /* quota / private mode — recovery degrades to the live session only */
  }
}
