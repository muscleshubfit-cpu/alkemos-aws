// F5-ب (owner order 2026-12-01/02 «انتقل إلى البند التالي F5-ب (البطاقة
// الأسبوعية) حسب ترتيب الخطة المعتمدة في المستودع. نفّذه كاملاً» — Wave 5
// item 2 of the approved nutrition development plan): the
// CLIENT-SAFE slice of the weekly adjustment card — pure types,
// constants, bilingual labels and display helpers shared by the diary /
// coach-card UI and the server core (the meal-ideas-shared.ts
// precedent: the server module reads Supabase and must never ride a
// client bundle). NO "use client" directive on purpose — a pure shared
// module (no React, no hooks), so BOTH the client bundle and the server
// core import the very same constants. The fifth constraint applies
// verbatim: ZERO mention of the source project on any user-facing
// surface; these identifiers are internal names only.
//
// THE OWNER ORDER'S CALORIE-SAFETY LAW (the F5-أ §9-3 recommendation,
// now binding on this surface): a proposal below MIN_ADOPTABLE_CALORIES
// is NEVER presented as an ordinary adoptable recommendation without
// specialist supervision — the card renders it read-only with the
// medical-supervision guidance, and the accept path (route + RPC)
// refuses it structurally. The engine's own constants (the 500 floor,
// the ±200 cap) are untouched — canary-pinned F5-أ law.
//
// THE TIMING LAW (plan 04 §F5-ب criterion 4 «التوقيت: مرة/أسبوع كحد
// أقصى»): a rolling cooldown of WEEKLY_ADJUSTMENT_COOLDOWN_DAYS from
// the member's LATEST acceptance. The number lives HERE (the single
// source) and travels as a parameter into the atomic RPC (the 0138
// law: SQL is the atomic enforcer, not the policy home).

import type {
  WeeklyAdjustmentOutcome,
  WeeklyAdjustmentProposal,
} from "@/lib/nutrition/adaptive-tdee";

/**
 * The once-a-week rolling cooldown (criterion 4). From the single
 * source here it reaches BOTH the card's display math (lockedUntil)
 * and the RPC's atomic re-check (p_cooldown_days).
 */
export const WEEKLY_ADJUSTMENT_COOLDOWN_DAYS = 7;

/**
 * The adoptable-calorie floor — the owner order's safety law: a
 * recommendation below this level is NEVER adoptable through the
 * normal press (specialist supervision required). The F5-أ §9-3
 * review's documented sources: very-low-calorie diets (≤800 kcal/day)
 * require medical supervision; common guidance keeps unsupervised
 * intake well above this band. From the single source here it reaches
 * the card's supervision mode AND the route's 403 AND the RPC's
 * atomic re-check (p_min_adoptable_calories).
 */
export const MIN_ADOPTABLE_CALORIES = 800;

/** Where the member's current target came from (the ladder's rungs —
 * rung 0 is the F5-ب adjustment, then the F2-هـ ladder verbatim). */
export type WeeklyCardBaselineSource =
  | "adjustment"
  | "plan"
  | "questionnaire";

/** The member's effective target the card measured against. */
export type WeeklyCardBaseline = {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber?: number;
  source: WeeklyCardBaselineSource;
};

/** The three honest readiness counters (the F5-أ calibration state). */
export type WeeklyCardCounters = {
  loggedFoodDays: number;
  requiredFoodDays: number;
  weighInDays: number;
  requiredWeighInDays: number;
  spanDays: number;
  requiredSpanDays: number;
};

/** The adaptive engine's window summary for the card (the trailing
 * 21-day window — the F5-أ result trimmed to what the card renders). */
export type WeeklyCardAdaptive = {
  status: "calibrating" | "ready";
  counters: WeeklyCardCounters;
  latestScaleKg: number | null;
  latestTrendKg: number | null;
  weeklyRateKg: number | null;
  observedTdee: number | null;
  avgCalories: number | null;
  /** The caller-computed formula echo (fitness-math), display-only. */
  mifflinTdeeEstimate: number | null;
};

/** The timing gate's state (criterion 4 — computed from the ledger's
 * latest row; enforced atomically by the RPC on accept). */
export type WeeklyCardTiming = {
  /** The member's latest acceptance (null = never accepted). */
  acceptedAt: string | null;
  /** acceptedAt + the cooldown — null when not locked. */
  lockedUntil: string | null;
  canAcceptNow: boolean;
};

/** The last accepted adjustment, summarized for the applied-state view. */
export type WeeklyCardLastAccepted = {
  acceptedAt: string;
  baselineCalories: number;
  appliedCalories: number;
  deltaCalories: number;
};

/** The GET /api/my/weekly-adjustment (and coach) response contract. */
export type WeeklyCardPayload = {
  status: "ok" | "no_targets";
  /** The effective target (the ladder with the F5-ب rung 0) — null on
   * no_targets (the honest refusal needs no numbers). */
  baseline: WeeklyCardBaseline | null;
  adaptive: WeeklyCardAdaptive | null;
  /** The FULL F5-أ union, verbatim — the card renders either side of
   * it, never a paraphrase (the owner order: استيعاب
   * WeeklyAdjustmentOutcome — التوصية الصالحة، والرفع لأسباب الجدوى،
   * وحالات الرفض وأسبابها، وحالة المعايرة). */
  outcome: WeeklyAdjustmentOutcome | null;
  /** True when a FEASIBLE proposal's level sits below the adoptable
   * floor — the supervision-required presentation (the owner order's
   * safety law; never an ordinary adoptable recommendation). */
  supervisionRequired: boolean;
  timing: WeeklyCardTiming;
  lastAccepted: WeeklyCardLastAccepted | null;
};

/** The POST accept path's honest refusal codes (the route explains
 * each bilingually; the card surfaces the same wording). */
export type WeeklyAcceptRefusalCode =
  | "no_targets"
  | "not_feasible"
  | "supervision_required"
  | "weekly_locked"
  | "not_configured"
  | "rpc_error";

/** The POST /api/my/weekly-adjustment response: either the accepted
 * state (with the fresh card payload to re-render from) or a refusal
 * carrying its code + the bilingual message the route already built. */
export type WeeklyAcceptResponse =
  | { ok: true; payload: WeeklyCardPayload }
  | {
      ok: false;
      code: WeeklyAcceptRefusalCode;
      error: string;
      errorEn: string;
      /** Present on weekly_locked — when the member may accept again. */
      lockedUntil?: string;
    };

/* ── Pure display/gate helpers (shared by the server core + the card) ── */

/**
 * The supervision law as a function (the single source — the card, the
 * route and the canary all ask this one question the same way).
 */
export function supervisionRequiredFor(proposedCalories: number): boolean {
  return (
    Number.isFinite(proposedCalories) &&
    proposedCalories < MIN_ADOPTABLE_CALORIES
  );
}

/**
 * The timing gate's display math (pure mirror of the RPC's atomic
 * check): lockedUntil = acceptedAt + the cooldown. Null inputs → null
 * (never locked, never fabricated).
 */
export function lockedUntilFrom(
  acceptedAtIso: string | null,
  nowMs: number,
  cooldownDays: number = WEEKLY_ADJUSTMENT_COOLDOWN_DAYS,
): string | null {
  if (!acceptedAtIso) return null;
  const t = Date.parse(acceptedAtIso);
  if (!Number.isFinite(t)) return null;
  return new Date(t + cooldownDays * 86_400_000).toISOString();
}

/** "+200" / "−140" / "0" — the delta badge text (the sign is honest). */
export function signedKcal(delta: number): string {
  if (!Number.isFinite(delta)) return "0";
  return delta > 0 ? `+${Math.round(delta)}` : `${Math.round(delta)}`;
}

/** The goal-delta badge (rounded, honest sign) — same law, smaller use. */
export function signedKcalRounded(delta: number): string {
  return signedKcal(Math.round(delta / 10) * 10);
}

/* ── The bilingual labels (every user-facing string of the card) ── */

export const WEEKLY_CARD_LABELS = {
  titleAr: "مراجعة الأهداف الأسبوعية",
  titleEn: "Weekly goal review",
  subtitleAr:
    "توصية محسوبة من وزنك وسعراتك المسجّلة فعلًا خلال آخر 21 يومًا — لا شيء يُطبَّق تلقائيًا",
  subtitleEn:
    "Computed from your actual weigh-ins and logged calories over the last 21 days — nothing is applied automatically",
  // calibration
  calibratingAr: "قيد المعايرة",
  calibratingEn: "Calibrating",
  calibratingBodyAr:
    "أكمل التسجيل ليوم حساب توصياتك الأسبوعية بدقة",
  calibratingBodyEn:
    "Keep logging to unlock your weekly recommendation",
  foodDaysAr: "أيام طعام مسجّلة",
  foodDaysEn: "Logged food days",
  weighInDaysAr: "أيام وزن",
  weighInDaysEn: "Weigh-in days",
  spanDaysAr: "المدى بين الوزنات",
  spanDaysEn: "Span between weigh-ins",
  // the ready window's numbers
  observedTdeeAr: "صرفك اليومي الملحوظ",
  observedTdeeEn: "Your observed TDEE",
  weeklyRateAr: "اتجاه الوزن",
  weeklyRateEn: "Weight trend",
  perWeekAr: "كجم/أسبوع",
  perWeekEn: "kg/week",
  avgCaloriesAr: "متوسط السعرات المسجّلة",
  avgCaloriesEn: "Average logged calories",
  mifflinEchoAr: "تقدير المعادلة (للمقارنة)",
  mifflinEchoEn: "Formula estimate (for comparison)",
  latestScaleAr: "آخر وزن",
  latestScaleEn: "Latest weight",
  trendAr: "الاتجاه (EMA)",
  trendEn: "Trend (EMA)",
  // the proposal
  currentTargetAr: "هدفك الحالي",
  currentTargetEn: "Your current target",
  proposedTargetAr: "الهدف المقترح",
  proposedTargetEn: "Proposed target",
  deltaLabelAr: "التغيير",
  deltaLabelEn: "Change",
  proteinAr: "بروتين",
  proteinEn: "Protein",
  carbsAr: "كارب",
  carbsEn: "Carbs",
  fatAr: "دهون",
  fatAr2: "دهون",
  fatEn: "Fat",
  fiberAr: "ألياف",
  fiberEn: "Fiber",
  proteinPinnedNoteAr: "بروتينك مثبت كما هو",
  proteinPinnedNoteEn: "Your protein stays pinned",
  // the honest lift (liftedForFeasibility)
  liftedAr:
    "رُفع المستوى قليلًا عن الهدف المحسوب ليستوعب بروتينك المثبت وأرضية الدهون — دون تجاوز سقف ±200 سعرة",
  liftedEn:
    "The level was lifted slightly above the computed target so your pinned protein and the fat floor fit — never past the ±200 weekly cap",
  // the honest refusals (the four F5-أ reasons)
  refusalTitleAr: "لا توصية هذا الأسبوع",
  refusalTitleEn: "No recommendation this week",
  refusalResultNotReadyAr:
    "نافذة البيانات غير مكتملة بعد — أكمل التسجيل أولًا",
  refusalResultNotReadyEn:
    "The data window is not complete yet — keep logging first",
  refusalBaselineUnusableAr:
    "هدفك الحالي غير قابل للقياس عليه — راجع خطة تغذيتك أو استبيانك",
  refusalBaselineUnusableEn:
    "Your current target cannot be measured against — check your nutrition plan or questionnaire",
  refusalFloorCapConflictAr:
    "خط أساسك منخفض جدًا بحيث لا تتسع نافذة التعديل (±200 سعرة) فوق الأرضية الدنيا — استشر مدربك قبل أي تغيير",
  refusalFloorCapConflictEn:
    "Your baseline is so low the ±200 adjustment window cannot fit above the minimum floor — consult your coach before any change",
  refusalConstraintsInfeasibleAr:
    "بروتينك المثبت وأرضية الدهون لا يتسعان حتى بسقف النافذة (+200 سعرة)",
  refusalConstraintsInfeasibleEn:
    "Your pinned protein and the fat floor cannot fit even at the window's cap (+200 kcal)",
  blockingArithmeticAr:
    "حساب المنع: البروتين المثبت {protein} سعرة + أرضية الدهون عند السقف {fat} سعرة = {min} سعرة أدنى من مستوى {cap} سعرة",
  blockingArithmeticEn:
    "Blocking arithmetic: pinned protein {protein} kcal + fat floor at the cap {fat} kcal = {min} kcal needed above the {cap} kcal level",
  // the supervision law (the owner order)
  supervisionTitleAr: "هذا المستوى يتطلب إشرافًا مختصًا",
  supervisionTitleEn: "This level requires specialist supervision",
  supervisionBodyAr:
    "التوصية أقل من 800 سعرة يوميًا — الأنظمة منخفضة السعرات جدًا لا تُعتمد دون إشراف طبي أو مختص تغذية. القيم معروضة للعلم فقط، والاعتماد غير متاح من هنا: ننصحك بمناقشة هدفك مع مدربك.",
  supervisionBodyEn:
    "The recommendation is below 800 kcal/day — very-low-calorie levels are never adopted without medical or nutrition-specialist supervision. The values are shown for information only and cannot be accepted here: please discuss your target with your coach.",
  // the explicit-accept flow
  acceptAr: "اعتماد التعديل",
  acceptEn: "Accept adjustment",
  acceptDialogTitleAr: "تأكيد اعتماد التعديل",
  acceptDialogTitleEn: "Confirm the adjustment",
  acceptDialogBodyAr:
    "سيصبح هدفك اليومي {proposed} سعرة (من {baseline}) — التغيير {delta} سعرة. يُسجَّل التعديل بسجل التدقيق، ويمكنك مراجعته مع مدربك. لن يُطبَّق أي شيء آخر تلقائيًا.",
  acceptDialogBodyEn:
    "Your daily target will become {proposed} kcal (from {baseline}) — a {delta} kcal change. The adjustment is recorded in the audit log and stays reviewable with your coach. Nothing else is applied automatically.",
  confirmAr: "نعم، اعتمد",
  confirmEn: "Yes, accept",
  cancelAr: "إلغاء",
  cancelEn: "Cancel",
  acceptingAr: "جارٍ التسجيل…",
  acceptingEn: "Recording…",
  // the timing gate
  lockedTitleAr: "سبق أن اعتمدت تعديلًا هذا الأسبوع",
  lockedTitleEn: "You already accepted an adjustment this week",
  lockedBodyAr: "الاعتماد متاح مرة كل {days} أيام — متاح مجددًا {until}.",
  lockedBodyEn:
    "Acceptance is available once every {days} days — available again {until}.",
  // the applied state
  appliedTitleAr: "آخر تعديل معتمد",
  appliedTitleEn: "Last accepted adjustment",
  appliedBodyAr: "اعتمدت في {when}: {baseline} ← {applied} سعرة ({delta})",
  appliedBodyEn:
    "Accepted {when}: {baseline} → {applied} kcal ({delta})",
  // no targets
  noTargetsTitleAr: "لا يوجد هدف يومي بعد",
  noTargetsTitleEn: "No daily target yet",
  noTargetsBodyAr:
    "أنشئ خطة تغذية أو أكمل استبيان التغذية أولًا — البطاقة تقيس على هدفك الحالي.",
  noTargetsBodyEn:
    "Generate a nutrition plan or complete the nutrition questionnaire first — the card measures against your current target.",
  // the coach view
  coachNoteAr: "عرض فقط — الاعتماد بيد العضو حصرًا",
  coachNoteEn: "Read-only — acceptance is the member's alone",
  // macros sum note (the F5-أ exact-sum law, surfaced)
  macrosSumNoteAr: "السعرات المعلنة = مجموع الماكروز (4/4/9) بالضبط",
  macrosSumNoteEn: "The announced calories equal the macros' exact 4/4/9 sum",
  // errors
  loadFailedAr: "تعذّر تحميل البطاقة الأسبوعية",
  loadFailedEn: "Could not load the weekly card",
  acceptFailedAr: "تعذّر تسجيل الاعتماد",
  acceptFailedEn: "Could not record the acceptance",
} as const;

/** The four F5-أ refusal reasons as bilingual card text. */
export function refusalText(
  reason:
    | "result-not-ready"
    | "baseline-unusable"
    | "floor-cap-conflict"
    | "constraints-infeasible",
  isAr: boolean,
): string {
  switch (reason) {
    case "result-not-ready":
      return isAr
        ? WEEKLY_CARD_LABELS.refusalResultNotReadyAr
        : WEEKLY_CARD_LABELS.refusalResultNotReadyEn;
    case "baseline-unusable":
      return isAr
        ? WEEKLY_CARD_LABELS.refusalBaselineUnusableAr
        : WEEKLY_CARD_LABELS.refusalBaselineUnusableEn;
    case "floor-cap-conflict":
      return isAr
        ? WEEKLY_CARD_LABELS.refusalFloorCapConflictAr
        : WEEKLY_CARD_LABELS.refusalFloorCapConflictEn;
    case "constraints-infeasible":
      return isAr
        ? WEEKLY_CARD_LABELS.refusalConstraintsInfeasibleAr
        : WEEKLY_CARD_LABELS.refusalConstraintsInfeasibleEn;
  }
}

/**
 * The blocking-arithmetic sentence for the two arithmetic refusals
 * (floor-cap-conflict / constraints-infeasible), with the F5-أ numbers
 * filled in; empty string for the non-arithmetic reasons.
 */
export function blockingArithmeticText(
  outcome: WeeklyAdjustmentOutcome,
  isAr: boolean,
): string {
  if (outcome.status !== "infeasible") return "";
  if (
    outcome.reason !== "floor-cap-conflict" &&
    outcome.reason !== "constraints-infeasible"
  ) {
    return "";
  }
  const tpl = isAr
    ? WEEKLY_CARD_LABELS.blockingArithmeticAr
    : WEEKLY_CARD_LABELS.blockingArithmeticEn;
  return tpl
    .replace("{protein}", `${Math.round(outcome.pinnedProteinKcal)}`)
    .replace("{fat}", `${Math.round(outcome.fatFloorKcalAtCap)}`)
    .replace("{min}", `${Math.round(outcome.minimumMacrosKcal)}`)
    .replace("{cap}", `${Math.round(outcome.capCalories)}`);
}

/** Type guard the card uses to narrow the union's feasible side. */
export function isFeasibleOutcome(
  outcome: WeeklyAdjustmentOutcome | null,
): outcome is { status: "feasible"; proposal: WeeklyAdjustmentProposal } {
  return outcome !== null && outcome.status === "feasible";
}
