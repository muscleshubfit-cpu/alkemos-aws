// F5-هـ (owner order «نفّذ البند التالي غير المنفذ حسب ترتيب الخطة
// المعتمدة في المستودع» — Wave 5 item 5 of the approved nutrition
// development plan, docs/opencalory-integration-review-2026-11-28/
// 04-PHASED-PLAN-AR.md §F5-هـ): the CLIENT-SAFE slice of the member's
// nutrition profile page — pure types, constants, bilingual labels and
// the frequent-foods aggregation shared by the page UI and the server
// core (the weekly-card-shared.ts / coach-widgets-shared.ts precedent:
// the server module reads Supabase and must never ride a client bundle;
// no "use client" directive on purpose — a pure shared module, no
// React, no hooks).
//
// THE PLAN'S CONTRACT (04 §F5-هـ): «صفحة ملخص غذائي بالملف (اتجاه ·
// التزام · أطعمة متكررة · ملاحظات) تربط الخطة القادمة والمحادثة مع
// المدرب — مع تغذية F4-هـ.» The four sections ride the SAME cores the
// earlier Wave-5 frames built (no separate math exists — the F5-ب
// «same core» law):
//   - اتجاه — the F5-أ engine's OWN series (weightTrendFromEngine);
//   - التزام — the F5-ج window math (windowDaysFromRows);
//   - أطعمة متكررة — the member's OWN food_logs rows (this module's
//     frequentFoodsFromRows — the F2-أ frequentItems grouping family);
//   - ملاحظات — the honest state notes (the target ladder source, the
//     engine's calibration counters, the last logged day).
//
// HONESTY LAWS riding this module (the F5 family line):
//   - no_targets → the honest guidance state (the F5-ب §2-8 / F5-ج
//     precedent: the target is the bar — the profile's analytical
//     sections are not computed without one; the page renders the
//     guidance card instead of partial numbers);
//   - a day is LOGGED when ≥1 diary row EXISTS that day (the F5-ج
//     record-existence law — never inferred from the calorie sum);
//   - the frequent foods are the member's OWN record, windowed to the
//     feed window, with the days signal (distinct logged days — a
//     habit measure, not a single-day spike) and the honest kcal share;
//     grouping keys on the row's own frozen name (the F2-أ snapshot
//     law — a later catalog edit never rewrites what was logged);
//   - UTC-TIME-LAW-2026-11-21: the window is bounded on UTC calendar
//     days; log_date is a plain DATE.
//
// The fifth constraint applies verbatim: ZERO mention of the source
// project on any user-facing surface.

import {
  COACH_WIDGETS_FEED_DAYS,
  COACH_WIDGETS_ROW_CAP,
  COACH_WIDGETS_WINDOW_DAYS,
  type CoachWidgetsAdherence,
  type CoachWidgetsWeightTrend,
  type FoodLogWidgetRow,
} from "@/lib/nutrition/coach-widgets-shared";

/** The adherence window — the SAME 7-day trailing window as the F5-ج
 * widgets (one adherence law across every Wave-5 surface — an ALIAS of
 * the widgets' own constant, so the two surfaces can never drift). */
export const MEMBER_PROFILE_WINDOW_DAYS = COACH_WIDGETS_WINDOW_DAYS;

/** How far back the profile's feeds are read — the SAME 60-day feed
 * window as the F5-ج widgets (the F5-ب feed-window law, aliased). */
export const MEMBER_PROFILE_FEED_DAYS = COACH_WIDGETS_FEED_DAYS;

/** The row cap so a hostile/degenerate history can never balloon the
 * read (the F5-ب belt-and-braces cap, aliased). */
export const MEMBER_PROFILE_ROW_CAP = COACH_WIDGETS_ROW_CAP;

/** How many frequent foods the profile renders (the display cap). */
export const MEMBER_PROFILE_TOP_FOODS = 12;

/* ── The payload contract (GET /api/my/nutrition-profile) ─────────────── */

/** One of the member's frequent foods — his OWN record (grouped on the
 * row's frozen name — the F2-أ law), windowed to the feed window. */
export type MemberProfileFood = {
  /** The grouping key (name.trim().toLowerCase() — the F2-أ
   * frequentItems precedent, one identity law for both surfaces). */
  key: string;
  /** The row's own EN name (name — not null by schema). */
  name: string;
  /** The row's own AR name when it carried one (name_ar — nullable). */
  nameAr: string | null;
  /** The rows logged for this food inside the window. */
  logs: number;
  /** The DISTINCT logged days — the habit signal (a food logged 5× in
   * one day is one day of habit; the count stays honest next to it). */
  days: number;
  /** The mean logged portion in grams (usable rows only, rounded). */
  avgGrams: number;
  /** The food's total logged calories inside the window (rounded). */
  kcal: number;
};

/** The honest state notes (ملاحظات) — where the target came from, the
 * engine's calibration counters, the last logged day. */
export type MemberProfileNotes = {
  /** The F5-ب ladder's winning rung (the SAME fetchMemberTargets). */
  targetSource: "adjustment" | "plan" | "questionnaire";
  /** The effective daily calorie target (the ladder's own number). */
  targetDailyCalories: number;
  /** The F5-أ engine's weigh-in counter (valid weigh-ins in window). */
  weighInDays: number;
  /** The F5-أ engine's logged-food-days counter (its window's own). */
  foodDays: number;
  /** The last day with ≥1 row inside the feed window (null = none). */
  lastLoggedDay: string | null;
};

/** The GET response contract. no_targets = the honest guidance state
 * (the F5-ب §2-8 / F5-ج precedent — the target is the bar). */
export type MemberProfilePayload = {
  status: "ok" | "no_targets";
  /** اتجاه — the F5-أ engine's OWN trend (weightTrendFromEngine). */
  trend: CoachWidgetsWeightTrend | null;
  /** التزام — the F5-ج window math (windowDaysFromRows). */
  adherence: CoachWidgetsAdherence | null;
  /** أطعمة متكررة — the member's own top foods (may be empty — honest). */
  frequentFoods: MemberProfileFood[];
  /** ملاحظات — the honest state notes. */
  notes: MemberProfileNotes | null;
};

/* ── Pure aggregation (unit-tested; no Supabase, no clock reads) ──────── */

/** The minimal food_logs slice the profile reads — the F5-ج widget row
 * (so the SAME rows feed the adherence window math, one shape) extended
 * with the row's own names for the frequent-foods grouping. */
export type MemberProfileFoodRow = FoodLogWidgetRow & {
  name: string;
  name_ar: string | null;
};

/**
 * The member's frequent foods over the feed window (today−(feedDays−1)…
 * today, UTC calendar days): grouped on the row's own frozen name (the
 * F2-أ frequentItems grouping law, applied to the wider profile window),
 * each food carrying its row count, its DISTINCT logged days (the habit
 * signal), its mean portion and its honest calorie share. Rows outside
 * the window are ignored; a food logged 5× in one day counts ONE day
 * (and five logs — both numbers stay honest next to each other).
 * Sorted by days desc → logs desc → name asc (deterministic), capped
 * to `top`.
 */
export function frequentFoodsFromRows(
  rows: readonly MemberProfileFoodRow[],
  today: string,
  feedDays: number = MEMBER_PROFILE_FEED_DAYS,
  top: number = MEMBER_PROFILE_TOP_FOODS,
): MemberProfileFood[] {
  const todayMs = Date.parse(`${today}T00:00:00Z`);
  if (!Number.isFinite(todayMs)) return [];
  const minMs = todayMs - (feedDays - 1) * 86_400_000;

  type Acc = {
    key: string;
    name: string;
    nameAr: string | null;
    logs: number;
    days: Set<string>;
    gramSum: number;
    gramRows: number;
    kcal: number;
  };
  const groups = new Map<string, Acc>();

  for (const r of rows ?? []) {
    if (!r || typeof r.log_date !== "string" || r.log_date.length !== 10) continue;
    const dayMs = Date.parse(`${r.log_date}T00:00:00Z`);
    if (!Number.isFinite(dayMs) || dayMs < minMs || dayMs > todayMs) continue;
    const rawName = typeof r.name === "string" ? r.name.trim() : "";
    if (!rawName) continue;
    const key = rawName.toLowerCase();
    const g = groups.get(key) ?? {
      key,
      name: rawName,
      nameAr: null,
      logs: 0,
      days: new Set<string>(),
      gramSum: 0,
      gramRows: 0,
      kcal: 0,
    };
    g.logs += 1;
    g.days.add(r.log_date);
    // the AR name fills when present (first-wins — the frequentItems
    // display law; a later row without one never erases it)
    if (g.nameAr === null && typeof r.name_ar === "string" && r.name_ar.trim()) {
      g.nameAr = r.name_ar.trim();
    }
    const grams = typeof r.grams === "number" && Number.isFinite(r.grams) && r.grams > 0
      ? r.grams
      : null;
    if (grams !== null) {
      g.gramSum += grams;
      g.gramRows += 1;
    }
    const kcal = typeof r.calories === "number" && Number.isFinite(r.calories) && r.calories > 0
      ? r.calories
      : 0;
    g.kcal += kcal;
    groups.set(key, g);
  }

  return [...groups.values()]
    .sort(
      (a, b) =>
        b.days.size - a.days.size ||
        b.logs - a.logs ||
        a.name.localeCompare(b.name),
    )
    .slice(0, top)
    .map((g) => ({
      key: g.key,
      name: g.name,
      nameAr: g.nameAr,
      logs: g.logs,
      days: g.days.size,
      avgGrams: g.gramRows > 0 ? Math.round(g.gramSum / g.gramRows) : 0,
      kcal: Math.round(g.kcal),
    }));
}

/* ── The bilingual labels (every user-facing string of the page) ──────── */

export const MEMBER_PROFILE_LABELS = {
  titleAr: "ملفك الغذائي",
  titleEn: "Your nutrition profile",
  subtitleAr:
    "ملخص غذائي من بياناتك المسجّلة بنفسك — الاتجاه والالتزام وأطعمتك المتكررة وملاحظات حالتك",
  subtitleEn:
    "A nutrition summary from your own logged data — trend, adherence, your frequent foods and state notes",
  // section — trend
  trendTitleAr: "اتجاه الوزن (EMA)",
  trendTitleEn: "Weight trend (EMA)",
  latestScaleAr: "آخر وزن بالميزان",
  latestScaleEn: "Latest scale weight",
  trendAr: "الاتجاه (EMA)",
  trendEn: "Trend (EMA)",
  weeklyRateAr: "معدل الأسبوع",
  weeklyRateEn: "Weekly rate",
  perWeekAr: "كجم/أسبوع",
  perWeekEn: "kg/week",
  weighInsAr: "وزنات صالحة",
  weighInsEn: "valid weigh-ins",
  calibratingAr: "قيد المعايرة",
  calibratingEn: "Calibrating",
  calibratingBodyAr: "المعدل الأسبوعي يظهر باكتمال بيانات نافذة المحرك",
  calibratingBodyEn: "The weekly rate appears once the engine's data window completes",
  noWeighInsAr: "لا وزنات مسجّلة بعد",
  noWeighInsEn: "No weigh-ins recorded yet",
  // section — adherence
  adherenceTitleAr: "التزام التسجيل",
  adherenceTitleEn: "Logging adherence",
  adherenceValueAr: "أيام مسجّلة / {window}",
  adherenceValueEn: "logged days / {window}",
  adherenceEmptyAr: "لا تسجيل في آخر {window} أيام",
  adherenceEmptyEn: "No logging in the last {window} days",
  adherenceNoteAr: "اليوم غير المسجّل يوم فارغ — لا يُحتسب صفرًا مقيسًا",
  adherenceNoteEn: "An unlogged day is an empty day — never counted as a measured zero",
  // section — frequent foods
  foodsTitleAr: "أطعمتك المتكررة",
  foodsTitleEn: "Your frequent foods",
  foodsWindowAr: "آخر {window} يومًا",
  foodsWindowEn: "last {window} days",
  foodsEmptyAr: "لا أطعمة مسجّلة في نافذة الملف بعد",
  foodsEmptyEn: "No foods logged in the profile window yet",
  foodsDaysAr: "أيام",
  foodsDaysEn: "days",
  foodsLogsAr: "تسجيلات",
  foodsLogsEn: "logs",
  foodsAvgPortionAr: "متوسط الحصة",
  foodsAvgPortionEn: "Avg portion",
  foodsKcalAr: "إجمالي السعرات",
  foodsKcalEn: "Total kcal",
  foodsNoteAr: "من اسم كل صنف وقت تسجيله — التجميع على أسجلك أنت لا الكتالوج",
  foodsNoteEn: "From each item's own logged name — grouped on your record, not the catalog",
  // section — notes
  notesTitleAr: "ملاحظات",
  notesTitleEn: "Notes",
  notesTargetAr: "هدفك اليومي",
  notesTargetEn: "Your daily target",
  kcalAr: "سعرة",
  kcalEn: "kcal",
  sourceAdjustmentAr: "تعديل معتمد بضغطتك",
  sourceAdjustmentEn: "An adjustment you accepted",
  sourcePlanAr: "خطتك المعتمدة",
  sourcePlanEn: "Your approved plan",
  sourceQuestionnaireAr: "استبيان التغذية",
  sourceQuestionnaireEn: "The nutrition questionnaire",
  notesWeighInsAr: "وزنات صالحة (نافذة المحرك)",
  notesWeighInsEn: "Valid weigh-ins (engine window)",
  notesFoodDaysAr: "أيام طعام مسجّلة (نافذة المحرك)",
  notesFoodDaysEn: "Logged food days (engine window)",
  notesLastLoggedAr: "آخر يوم مسجّل",
  notesLastLoggedEn: "Last logged day",
  notesNoneAr: "لا شيء بعد",
  notesNoneEn: "Nothing yet",
  // CTAs — the plan's «تربط الخطة القادمة والمحادثة مع المدرب»
  nextPlanTitleAr: "خطتك القادمة",
  nextPlanTitleEn: "Your next plan",
  nextPlanBodyAr: "افتح خططك وولّد خطتك القادمة على أهدافك المحيّنة",
  nextPlanBodyEn: "Open your plans and generate your next plan on your updated goals",
  nextPlanCtaAr: "افتح خططي",
  nextPlanCtaEn: "Open my plans",
  coachTitleAr: "محادثة مدربك",
  coachTitleEn: "Chat with your coach",
  coachBodyAr: "شارك ملفك مع مدربك وناقش الخطوة القادمة",
  coachBodyEn: "Share your profile with your coach and discuss the next step",
  coachCtaAr: "راسل مدربك",
  coachCtaEn: "Message your coach",
  coachNoneAr: "زرار مراسلة مدربك يظهر بعد تفعيل اشتراكك وإسناد مدربك",
  coachNoneEn: "The coach button appears once your subscription is active and your coach is assigned",
  // honest states
  noTargetsTitleAr: "لا يوجد هدف يومي بعد",
  noTargetsTitleEn: "No daily target yet",
  noTargetsBodyAr:
    "لا يُحسب الملف بلا هدف — أكمل استبيان التغذية أو اعتمد خطة أولًا ثم عد لملفك",
  noTargetsBodyEn:
    "The profile is not computed without a target — complete the nutrition questionnaire or approve a plan first, then come back",
  loadFailedAr: "تعذّر تحميل ملفك الغذائي",
  loadFailedEn: "Could not load your nutrition profile",
  retryAr: "إعادة المحاولة",
  retryEn: "Retry",
  readOnlyAr: "عرض فقط",
  readOnlyEn: "Read-only",
  kgAr: "كجم",
  kgEn: "kg",
} as const;

/** The plan-named window as a display template fill. */
export function fillProfileWindow(template: string, windowDays: number): string {
  return template.replace("{window}", `${windowDays}`);
}
