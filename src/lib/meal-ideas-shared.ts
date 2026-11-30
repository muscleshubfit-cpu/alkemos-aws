// F2-هـ (owner order 2026-12-01 «نفّذ البند التالي غير المنفذ حسب
// ترتيب الخطة المعتمدة في المستودع» — Wave 4 item 2, with F4-د): the
// CLIENT-SAFE slice of the meal-ideas feature — pure types, constants,
// labels and recovery helpers shared by the diary UI and the server core
// (the meal-scan-shared.ts precedent: the server module imports the AI
// router and must never ride a client bundle). NO "use client" directive
// on purpose — a pure shared module (no React, no hooks; browser APIs are
// guarded by typeof window), so BOTH the client bundle and the server
// core import the very same constants. The fifth constraint applies
// verbatim: ZERO mention of the source project on any user-facing
// surface; these identifiers are internal names only.
//
// QUOTA FAMILY (the frame's documented decision): meal ideas ride the
// UNIFIED MONTHLY SWAP QUOTA (the "meal" family) — NOT the image-scan
// budget. D-3 §2-1 governs «كل ما يمس ميزة تحليل الوجبات من الصور»
// (photo analysis) and meal ideas is a TEXT feature; the plan (04
// §F2-هـ) binds the feature to «الحصص» without naming a new family, and
// the zero-new-structure law (§3.4) forbids inventing a parallel quota.
// The member's existing meal-AI monthly budget (meal swaps + meal ideas
// from ONE pool — the same one-pool philosophy as the unified plan pool)
// is enforced by checkSwapQuota at enqueue and recorded success-only by
// the runner into plan_swaps (job_ref UNIQUE — migration 0110's law: a
// re-run never double-burns). Free tier: 0 → the honest upgrade surface.

import type { MealKey } from "@/lib/data/food-logs";
import type { MealScanItemGrounding } from "@/lib/meal-scan-shared";

/** The kill switch env (ops rollback without a deploy — the CF_ARM
 * pattern, MEAL_SCAN_ENABLED precedent). MEAL_IDEAS_ENABLED=0 → the
 * enqueue route answers an honest 503 and the panel shows the paused
 * state. Independent from the two image switches (a text feature). */
export const MEAL_IDEAS_ENABLED_ENV = "MEAL_IDEAS_ENABLED";

/** How many ideas one job asks the model for (the plan's literal
 * «توليد 1-3 أفكار» — 3 requested, the model may return fewer, the
 * assembler caps at 3). Not client-controllable (no count in the
 * payload — a hostile value cannot inflate the output size). */
export const MEAL_IDEAS_COUNT = 3;

/** The remaining-calories floor: below it the honest answer is «you
 * have met today's targets» — NO ideas are fabricated against a
 * depleted budget. Checked at enqueue (route) AND re-checked at
 * processing time (the truth of the moment governs). */
export const MEAL_IDEAS_REMAINING_FLOOR_KCAL = 100;

/** One item of an idea — GROUNDED BY CONSTRUCTION (criterion 4: zero
 * items outside the library/catalog). The per-100g values are ALWAYS
 * the anchored row's (library or catalog — the meal-scan engine); the
 * model never supplies macros (the schema does not even accept them). */
export type MealIdeaItem = {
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
  grounded: MealScanItemGrounding;
};

/** One idea: a short title, the honest reason it fits, and its items. */
export type MealIdea = {
  name: string;
  why: string;
  items: MealIdeaItem[];
};

/** The ai_jobs.result payload of a done meal_ideas job. */
export type MealIdeasJobResult = {
  ideas: MealIdea[];
  /** The remaining-macro budget the ideas were built against (the
   * server's own math, echoed for the sheet's summary header). */
  remaining: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  };
  /** True when the member already met today's targets — an HONEST empty
   * result (no ideas fabricated; the panel shows the friendly message
   * and the runner does NOT burn a swap unit for it). */
  depleted?: boolean;
  /** True when the targets came from the questionnaire fallback (not a
   * committed plan) — the sheet says it honestly. */
  computedFromQuestionnaire?: boolean;
  model: string;
  provider: string;
  qualityTier?: string;
  /** ms from processor start to finish. */
  elapsedMs?: number;
  /** How many of the returned items anchored to a real row (always ALL
   * surviving items — the grounding is mandatory, criterion 4). */
  groundedCount?: number;
};

/** The enqueue payload (built client-side, sanitized server-side by
 * sanitizeJobPayload's meal_ideas case — ONLY these three fields; the
 * remaining macros, targets and constraints are computed SERVER-side,
 * never trusted from the browser). */
export type MealIdeasEnqueuePayload = {
  logDate: string;
  mealKey: MealKey;
  lang: "ar" | "en";
};

/** The honest refusal codes the enqueue route can answer with. */
export type MealIdeasRefusalCode =
  | "subscription_required"
  | "swap_quota_exhausted"
  | "no_targets"
  | "depleted"
  | "disabled";

/** How long the client keeps idea-job references for recovery (the
 * PLAN-JOB-RECOVERY law's 24h TTL — the swap unit burns on SUCCESS, so
 * a dead tab must never lose a finished result the member paid for). */
export const MEAL_IDEAS_RECOVERY_TTL_MS = 24 * 60 * 60 * 1000;

/** localStorage key: the member's in-flight/unsaved idea jobs. */
export const MEAL_IDEAS_JOBS_LS_KEY = "alkemos:meal_ideas_jobs";

/** One entry of the client-side recovery list. */
export type MealIdeasJobRef = {
  jobId: string;
  createdAt: number;
  /** The diary date the ideas were asked for (HITL saves back to it). */
  logDate: string;
  mealKey: MealKey;
};

/** i18n labels (AR/EN — the diary's bilingual law). */
export const MEAL_IDEAS_LABELS = {
  featureAr: "أفكار للوجبات",
  featureEn: "Meal ideas",
  explainerAr:
    "اقتراحات وجبات مخصصة لما تبقى من سعرات وماكروز يومك — من أصناف موثقة تراجعها قبل الحفظ",
  explainerEn:
    "Personalized meal suggestions for what's left of today's calories and macros — documented foods you review before saving",
  upgradeAr:
    "أفكار الوجبات ميزة لمشتركي بريميوم وأعلى وتُخصم من حصة التبديلات الشهرية — رقِّ عضويتك للاستفادة",
  upgradeEn:
    "Meal ideas are a Premium-and-above feature drawing from your monthly swap quota — upgrade to use them",
  exhaustedAr: "استهلكت حصة التبديلات لهذه الدورة — تتجدد مع دورة الاشتراك",
  exhaustedEn: "You've used this cycle's swap quota — it renews with your subscription cycle",
  pausedAr: "أفكار الوجبات متوقفة مؤقتًا للصيانة — عاود لاحقًا",
  pausedEn: "Meal ideas are temporarily paused for maintenance — try again later",
  noTargetsAr:
    "لا توجد أهداف غذائية مسجلة لديك — أنشئ خطة تغذية أولًا (قسم الخطط) لتظهر أفكار مبنية على أهدافك",
  noTargetsEn:
    "You have no nutrition targets on file — generate a nutrition plan first (Plans section) so ideas can follow your targets",
  depletedAr: "استكملت أهداف اليوم بالفعل — لا متبقي يقترح عليه. عاود غدًا أو قلّل ما سجّلته",
  depletedEn: "You've already met today's targets — nothing left to suggest for. Come back tomorrow or trim what you logged",
  processingAr: "جارٍ تجهيز الأفكار… النتيجة خلال دقائق",
  processingEn: "Preparing the ideas… result in a few minutes",
  failedAr: "تعذّر توليد الأفكار — لم تُخصم حصتك، حاول مجددًا",
  failedEn: "Couldn't generate the ideas — your quota was NOT consumed, try again",
  remainingAr: "المتبقي من أهداف اليوم",
  remainingEn: "Left of today's targets",
  computedFromQuestionnaireAr: "الأهداف محسوبة من استبيانك (لا خطة معتمدة مسجلة)",
  computedFromQuestionnaireEn: "Targets computed from your questionnaire (no committed plan on file)",
  pickIdeaAr: "اختر فكرة",
  pickIdeaEn: "Pick an idea",
  groundedLibraryAr: "مثبّت من المكتبة",
  groundedLibraryEn: "Grounded (library)",
  groundedCatalogAr: "مثبّت من الكتالوج",
  groundedCatalogEn: "Grounded (catalog)",
  removeAr: "حذف",
  removeEn: "Remove",
  replaceAr: "استبدال بصنف موثق",
  replaceEn: "Swap with a documented food",
  reviewAr: "راجع الأصناف والكميات وعدّل ما يلزم ثم أكّد الحفظ",
  reviewEn: "Review the items and amounts, edit as needed, then confirm to save",
  saveAr: "حفظ الوجبة",
  saveEn: "Save meal",
  recoveryAr: "أفكار مكتملة — راجعها واحفظها",
  recoveryEn: "Ideas ready — review and save",
  noIdeasAr: "لم تنجح أي فكرة بمعايير التوثيق — جرب مرة أخرى",
  noIdeasEn: "No idea passed the documentation bars — try again",
} as const;

/** The item-source badge text (the diary's SOURCE_LABEL vocabulary —
 *  every item is grounded, so there is NO estimate branch). */
export function mealIdeaItemBadge(
  item: MealIdeaItem,
  isAr: boolean,
): string {
  if (item.grounded.source === "library")
    return isAr ? MEAL_IDEAS_LABELS.groundedLibraryAr : MEAL_IDEAS_LABELS.groundedLibraryEn;
  return isAr ? MEAL_IDEAS_LABELS.groundedCatalogAr : MEAL_IDEAS_LABELS.groundedCatalogEn;
}

/** Read the recovery list (tolerant of corrupt storage — never throws). */
export function readMealIdeasJobRefs(): MealIdeasJobRef[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(MEAL_IDEAS_JOBS_LS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const now = Date.now();
    return parsed
      .filter(
        (r): r is MealIdeasJobRef =>
          !!r &&
          typeof r.jobId === "string" &&
          typeof r.createdAt === "number" &&
          now - r.createdAt < MEAL_IDEAS_RECOVERY_TTL_MS,
      )
      .slice(0, 20);
  } catch {
    return [];
  }
}

/** Persist the recovery list (best-effort — storage failures are silent). */
export function writeMealIdeasJobRefs(refs: MealIdeasJobRef[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(MEAL_IDEAS_JOBS_LS_KEY, JSON.stringify(refs.slice(0, 20)));
  } catch {
    /* quota / private mode — recovery degrades to the live session only */
  }
}
