// F5-ج (owner order 2026-12-02 «نفّذ البند التالي غير المنفذ حسب
// ترتيب الخطة المعتمدة في المستودع» — Wave 5 item 3 of the approved
// nutrition development plan): the CLIENT-SAFE slice of the coach's
// read-only client widgets — pure types, constants, bilingual labels
// and display helpers shared by the coach-page UI and the server core
// (the weekly-card-shared.ts precedent: the server module reads
// Supabase and must never ride a client bundle; no "use client"
// directive on purpose — a pure shared module, no React, no hooks).
// The fifth constraint applies verbatim: ZERO mention of the source
// project on any user-facing surface; these identifiers are internal
// names only.
//
// THE PLAN'S CONTRACT (04-PHASED-PLAN-AR.md §F5-ج): «ودجات داخل /coach
// القائم: التزام التسجيل (أيام مسجلة/7) · اتجاه الوزن (EMA) · بنك
// السعرات الأسبوعي · ملخص مغذيات دقيقة — قراءة فقط عبر is_coach_over.
// معايير القبول: (1) صفر مساس بأسطح المدرب القائمة (إضافة فقط)
// (2) RLS قراءة مدرب فقط لعملائه المسندين (3) أداء: تحميل اللوحة
// ≤500ms (4) ثنائية اللغة.»
//
// HONESTY LAWS riding this module (the F5-أ/F5-ب line):
//   - the adherence/bank/micros window is the trailing 7 UTC days —
//     a day is LOGGED when ≥1 diary ROW EXISTS that day (the F5-ج
//     review-round law, owner order 2026-12-02: the member's actual
//     record — a logged zero-calorie item still proves he opened and
//     logged that day; the flag is NEVER inferred from the calorie
//     sum being > 0). The day's calories stay the honest denormalized
//     sum (0 when nothing measurable was logged); the bank counts
//     unlogged days as zero CONSUMPTION with the explicit honest note
//     (read next to the adherence widget, which explains it);
//   - the weight trend rides the F5-أ engine's OWN series (EMA) — no
//     separate math exists (the F5-ب «same core» law); weeklyRateKg
//     surfaces ONLY when the engine is ready (honest null otherwise);
//   - the micros summary reads each row's OWN frozen
//     nutrition_snapshot (the F2-أ snapshot law — a later catalog edit
//     never rewrites history), scaled by the SAME ×grams/100 law
//     (nutrition-totals), averaged per LOGGED day; a nutrient absent
//     from every row is absent from the display (the F1-ب data-honesty
//     law — never a 0 that reads as measured); neutral wording only,
//     no verdicts (حياد الالتزام).

import { MICROS_18 } from "@/lib/nutrition-totals";
import type { AdaptiveTdeeResult } from "@/lib/nutrition/adaptive-tdee";

/** The trailing window of the adherence / bank / micros widgets (days). */
export const COACH_WIDGETS_WINDOW_DAYS = 7;

/** How far back the feeds are read (the F5-ب feed-window law: the 21-day
 * engine window plus a wide honest margin for the trend display). */
export const COACH_WIDGETS_FEED_DAYS = 60;

/** A row cap so a hostile/degenerate history can never balloon the read
 * (the F5-ب belt-and-braces cap). */
export const COACH_WIDGETS_ROW_CAP = 5000;

/** The weight-trend sparkline trim (points, ascending tail). */
export const COACH_WIDGETS_SERIES_POINTS = 30;

/* ── The payload contract (GET /api/coach/widgets?clientId=…) ─────────── */

/** One window day: the diary day + its logged calories + the honest
 * logged flag — TRUE when ≥1 row EXISTS that day (the record itself,
 * never the calorie sum: a logged 0-kcal item still logs the day). */
export type CoachWidgetDay = {
  /** YYYY-MM-DD (UTC law). */
  date: string;
  /** The day's total logged calories (0 when nothing was logged). */
  calories: number;
  /** True when the member logged ≥1 row that day (row existence). */
  logged: boolean;
};

/** Widget 1 — التزام التسجيل (أيام مسجلة/7). */
export type CoachWidgetsAdherence = {
  loggedDays: number;
  windowDays: number;
  days: CoachWidgetDay[];
};

/** Widget 2 — اتجاه الوزن (EMA): the F5-أ engine's own trend, trimmed. */
export type CoachWidgetsWeightTrend = {
  status: "calibrating" | "ready";
  /** The engine's weigh-in count (valid weigh-ins, latest-wins per day). */
  weighInDays: number;
  latestScaleKg: number | null;
  latestTrendKg: number | null;
  /** kg/week — surfaces ONLY when the engine is ready (honest null). */
  weeklyRateKg: number | null;
  /** The trailing EMA series (ascending, trimmed to the display cap). */
  series: Array<{ date: string; scaleKg: number; trendKg: number }>;
};

/** Widget 3 — بنك السعرات الأسبوعي (the trailing 7-day balance). */
export type CoachWidgetsCalorieBank = {
  targetDailyCalories: number;
  targetWeeklyCalories: number;
  consumedWeeklyCalories: number;
  /** targetWeekly − consumed: positive = under target (credit),
   * negative = overdrawn. Unlogged days count as zero consumption —
   * the honest note explains it (read next to adherence). */
  bankCalories: number;
  days: CoachWidgetDay[];
  /** Where the member's target came from (the F5-ب ladder verbatim). */
  targetSource: "adjustment" | "plan" | "questionnaire";
};

/** One micronutrient average — the row's OWN frozen record, scaled. */
export type CoachWidgetMicro = {
  /** The catalog key (or "fiber"/"sugar" — the two snapshot top-level
   * carried nutrients the MICROS_18 table does not own). */
  key: string;
  labelAr: string;
  labelEn: string;
  unit: "mg" | "mcg" | "g";
  /** The average per LOGGED day (sum ÷ loggedDays). */
  value: number;
};

/** Widget 4 — ملخص مغذيات دقيقة (per logged day, neutral wording). */
export type CoachWidgetsMicros = {
  loggedDays: number;
  micros: CoachWidgetMicro[];
};

/** The GET response contract. no_targets = the honest guidance state
 * (the F5-ب §2-8 precedent: the target is the bar — no window math
 * without it; the F2-هـ no_targets refusal wording). */
export type CoachWidgetsPayload = {
  status: "ok" | "no_targets";
  adherence: CoachWidgetsAdherence | null;
  weightTrend: CoachWidgetsWeightTrend | null;
  calorieBank: CoachWidgetsCalorieBank | null;
  micros: CoachWidgetsMicros | null;
};

/* ── Pure window math (unit-tested; no Supabase, no clock reads) ─────── */

/** The minimal food_logs slice the widgets read (the row's OWN frozen
 * snapshot + its denormalized calories — the F2-أ read-path law). */
export type FoodLogWidgetRow = {
  log_date: string;
  calories: number | null;
  grams: number | null;
  /** The frozen per100g record (nutrition_snapshot jsonb). */
  nutrition_snapshot: {
    fiber?: number | null;
    sugar?: number | null;
    micros?: Record<string, number> | null;
  } | null;
};

/** The trailing 7 UTC days (today−6 … today), each with the day's logged
 * calories and the honest logged flag. Rows outside the window are
 * ignored; a day is LOGGED when ≥1 row EXISTS (the F5-ج review-round
 * law — record existence, never the calorie sum: a logged 0-kcal or
 * null-calorie row still proves the member logged that day, and the
 * day's calories stay the honest sum 0); a day with no row is an
 * empty day (logged=false, 0 kcal). */
export function windowDaysFromRows(
  rows: readonly FoodLogWidgetRow[],
  today: string,
  windowDays: number = COACH_WIDGETS_WINDOW_DAYS,
): CoachWidgetDay[] {
  const byDay = new Map<string, number>();
  const daysWithRows = new Set<string>();
  for (const r of rows ?? []) {
    if (!r || typeof r.log_date !== "string" || r.log_date.length !== 10) continue;
    // the RECORD EXISTS — the day is logged (the review-round law)
    daysWithRows.add(r.log_date);
    const c = typeof r.calories === "number" && Number.isFinite(r.calories) && r.calories > 0
      ? r.calories
      : 0;
    byDay.set(r.log_date, (byDay.get(r.log_date) ?? 0) + c);
  }
  const out: CoachWidgetDay[] = [];
  const todayMs = Date.parse(`${today}T00:00:00Z`);
  if (!Number.isFinite(todayMs)) return out;
  for (let i = windowDays - 1; i >= 0; i--) {
    const d = new Date(todayMs - i * 86_400_000).toISOString().slice(0, 10);
    const calories = byDay.get(d) ?? 0;
    out.push({ date: d, calories, logged: daysWithRows.has(d) });
  }
  return out;
}

/**
 * The weekly calorie bank over the window days: consumed vs target×7.
 * bank = targetWeekly − consumedWeekly (positive = under target).
 */
export function bankFromDays(
  days: readonly CoachWidgetDay[],
  targetDailyCalories: number,
): Omit<CoachWidgetsCalorieBank, "targetSource"> {
  const consumed = Math.round(
    days.reduce((acc, d) => acc + (Number.isFinite(d.calories) ? d.calories : 0), 0),
  );
  const targetDaily = Number.isFinite(targetDailyCalories) && targetDailyCalories > 0
    ? Math.round(targetDailyCalories)
    : 0;
  const targetWeekly = targetDaily * days.length;
  return {
    targetDailyCalories: targetDaily,
    targetWeeklyCalories: targetWeekly,
    consumedWeeklyCalories: consumed,
    bankCalories: targetWeekly - consumed,
    days: [...days],
  };
}

/**
 * The micronutrient averages over the window: every row's OWN frozen
 * snapshot scaled by the ×grams/100 law (the nutrition-totals law —
 * per-100g values scale linearly), summed per key, then averaged over
 * the LOGGED days (≥1 row that day — the SAME record-existence law as
 * the adherence widget, so both widgets on the panel agree on what a
 * logged day is; a day whose rows carry no usable grams contributes
 * nothing to the sums but still counts as logged — honest dilution,
 * never a fabricated denominator). Absent means absent (never a 0 that
 * reads as measured); unknown micro keys are dropped (no invented
 * labels). Fiber and sugar ride the snapshot's own top-level fields
 * (the two nutrients the 18-key catalog record does not own).
 */
export function microAveragesFromRows(
  rows: readonly FoodLogWidgetRow[],
  today: string,
  windowDays: number = COACH_WIDGETS_WINDOW_DAYS,
): CoachWidgetsMicros {
  // The window's rows only (log_date within today−(window−1)…today).
  const todayMs = Date.parse(`${today}T00:00:00Z`);
  const sums = new Map<string, number>();
  const loggedDays = new Set<string>();
  if (Number.isFinite(todayMs)) {
    for (const r of rows ?? []) {
      if (!r || typeof r.log_date !== "string" || r.log_date.length !== 10) continue;
      const dayMs = Date.parse(`${r.log_date}T00:00:00Z`);
      if (!Number.isFinite(dayMs)) continue;
      const age = Math.round((todayMs - dayMs) / 86_400_000);
      if (age < 0 || age > windowDays - 1) continue;
      // the RECORD EXISTS inside the window — the day is logged (the
      // record-existence law, same as the adherence window above)
      loggedDays.add(r.log_date);
      const grams =
        typeof r.grams === "number" && Number.isFinite(r.grams) && r.grams > 0
          ? r.grams
          : 0;
      if (grams <= 0) continue; // nothing scalable — honest skip
      const factor = grams / 100;
      loggedDays.add(r.log_date);
      const snap = r.nutrition_snapshot;
      const add = (key: string, raw: unknown) => {
        const n = typeof raw === "number" ? raw : Number(raw);
        if (!Number.isFinite(n) || n <= 0) return; // absent means absent
        sums.set(key, (sums.get(key) ?? 0) + n * factor);
      };
      add("fiber", snap?.fiber);
      add("sugar", snap?.sugar);
      if (snap?.micros && typeof snap.micros === "object") {
        for (const [k, v] of Object.entries(snap.micros)) {
          // sugarG is the catalog record's twin of the snapshot's
          // top-level sugar — the SAME nutrient, never two rows for it
          // (a row carries one carrier or the other; the bucket unites
          // both shapes honestly).
          add(k === "sugarG" ? "sugar" : k, v);
        }
      }
    }
  }
  const logged = loggedDays.size;
  if (logged === 0 || sums.size === 0) {
    return { loggedDays: logged, micros: [] };
  }
  const out: CoachWidgetMicro[] = [];
  // Fiber + sugar first (the two snapshot-carried nutrients), then the
  // 18 catalog keys in the MICROS_18 order — the display order.
  const EXTRA: Array<{ key: "fiber" | "sugar"; labelAr: string; labelEn: string; unit: "g" }> = [
    { key: "fiber", labelAr: "ألياف", labelEn: "Fiber", unit: "g" },
    { key: "sugar", labelAr: "سكر", labelEn: "Sugar", unit: "g" },
  ];
  for (const e of EXTRA) {
    const s = sums.get(e.key);
    if (s !== undefined) {
      out.push({ key: e.key, labelAr: e.labelAr, labelEn: e.labelEn, unit: e.unit, value: round1(s / logged) });
    }
  }
  for (const m of MICROS_18) {
    const s = sums.get(m.key);
    if (s !== undefined) {
      out.push({
        key: m.key,
        labelAr: m.labelAr,
        labelEn: m.labelEn,
        unit: m.unit,
        value: round1(s / logged),
      });
    }
  }
  return { loggedDays: logged, micros: out };
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

/**
 * Widget 2 from the F5-أ engine result — the engine's OWN trend series
 * and numbers, trimmed to the display cap (no separate math exists).
 */
export function weightTrendFromEngine(
  result: AdaptiveTdeeResult,
  seriesPoints: number = COACH_WIDGETS_SERIES_POINTS,
): CoachWidgetsWeightTrend {
  const series = result.weightSeries.slice(-seriesPoints).map((p) => ({
    date: p.date,
    scaleKg: p.scaleKg,
    trendKg: p.trendKg,
  }));
  return {
    status: result.status,
    weighInDays: result.weighInDays,
    latestScaleKg: result.latestScaleKg,
    latestTrendKg: result.latestTrendKg,
    weeklyRateKg: result.weeklyRateKg,
    series,
  };
}

/** "+1.2" / "−0.8" / "0" — the weekly rate badge (honest sign, 1 dp). */
export function signedKg1(rateKg: number | null): string {
  if (rateKg === null || !Number.isFinite(rateKg)) return "—";
  const r = Math.round(rateKg * 10) / 10;
  return r > 0 ? `+${r}` : `${r}`;
}

/* ── The weekday strip letters (the review-round correction) ────────── */

/** The ARABIC weekday abbreviations, indexed by getUTCDay()
 * (0=الأحد … 6=السبت) EXACTLY like the Latin "SMTWTFS" lookup: the
 * calendar-standard DISTINCTIVE letter of each day name — ح (الأحد) ·
 * ن (الإثنين) · ث (الثلاثاء) · ر (الأربعاء) · خ (الخميس) · ج (الجمعة) ·
 * س (السبت). Every date shows ITS OWN day's letter in both locales
 * (the F5-ج review round, owner order 2026-12-02 «تصحيح اختصارات أيام
 * الأسبوع العربية وترتيبها»: the previous lookup string was a
 * scrambled 8-letter run whose index mapping showed the wrong letter
 * for every day — Sunday rendered ج, Tuesday ح …; this table is the
 * corrected, one-letter-per-day mapping in the SAME getUTCDay()
 * order as the Latin lookup, and the strips it feeds read RTL in
 * Arabic — oldest day at the right, today at the left). */
export const WEEKDAYS_AR = "حنثرخجس" as const;

/** The LATIN weekday abbreviations, indexed by getUTCDay()
 * (0=Sun … 6=Sat) — the historical lookup, unchanged. */
export const WEEKDAYS_EN = "SMTWTFS" as const;

/** A short weekday letter for the day strips (locale-aware — pure,
 * unit-tested: every ISO date resolves to its OWN day's letter). */
export function weekdayAbbrev(iso: string, isAr: boolean): string {
  const t = Date.parse(`${iso}T00:00:00Z`);
  if (!Number.isFinite(t)) return "·";
  const d = new Date(t).getUTCDay(); // 0=Sun … 6=Sat
  return (isAr ? WEEKDAYS_AR : WEEKDAYS_EN).charAt(d);
}

/* ── The bilingual labels (every user-facing string of the widgets) ──── */

export const COACH_WIDGETS_LABELS = {
  titleAr: "لوحة متابعة العميل",
  titleEn: "Client analytics",
  subtitleAr:
    "قراءة فقط من بيانات عميلك المسجّلة — الالتزام واتجاه الوزن وبنك السعرات والمغذيات الدقيقة",
  subtitleEn:
    "Read-only, from your client's own logged data — adherence, weight trend, calorie bank and micronutrients",
  // widget 1 — adherence
  adherenceTitleAr: "التزام التسجيل",
  adherenceTitleEn: "Logging adherence",
  adherenceValueAr: "أيام مسجّلة / {window}",
  adherenceValueEn: "logged days / {window}",
  adherenceEmptyAr: "لا تسجيل في آخر {window} أيام",
  adherenceEmptyEn: "No logging in the last {window} days",
  adherenceNoteAr: "اليوم غير المسجّل يوم فارغ — لا يُحتسب صفرًا مقيسًا",
  adherenceNoteEn: "An unlogged day is an empty day — never counted as a measured zero",
  // widget 2 — weight trend
  weightTitleAr: "اتجاه الوزن (EMA)",
  weightTitleEn: "Weight trend (EMA)",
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
  calibratingBodyAr: "المعدل الأسبوعي يظهر باكتمال بيانات النافذة",
  calibratingBodyEn: "The weekly rate appears once the data window completes",
  noWeighInsAr: "لا وزنات مسجّلة بعد",
  noWeighInsEn: "No weigh-ins recorded yet",
  // widget 3 — calorie bank
  bankTitleAr: "بنك السعرات الأسبوعي",
  bankTitleEn: "Weekly calorie bank",
  bankBalanceAr: "رصيد البنك",
  bankBalanceEn: "Bank balance",
  consumedAr: "المسجّل خلال {window} أيام",
  consumedEn: "Logged over {window} days",
  weeklyTargetAr: "هدف {window} الأيام",
  weeklyTargetEn: "{window}-day target",
  underAr: "تحت الهدف",
  underEn: "under target",
  overAr: "فوق الهدف",
  overEn: "over target",
  bankNoteAr:
    "الأيام غير المسجّلة تُحسب استهلاكًا صفرًا — اقرأ الرصيد بجوار الالتزام",
  bankNoteEn:
    "Unlogged days count as zero consumption — read the balance next to adherence",
  // widget 4 — micros
  microsTitleAr: "ملخص المغذيات الدقيقة",
  microsTitleEn: "Micronutrient summary",
  microsPerDayAr: "متوسط اليوم المسجّل (آخر {window} أيام)",
  microsPerDayEn: "per logged day (last {window} days)",
  microsEmptyAr: "الأصناف المسجّلة لا تحمل مغذيات دقيقة",
  microsEmptyEn: "The logged items carry no micronutrient data",
  microsNoteAr: "من لقطة كل صنف وقت تسجيله — قيم محايدة بلا أي تقييم",
  microsNoteEn: "From each item's snapshot at logging time — neutral values, no verdicts",
  // shared
  noTargetsTitleAr: "لا يوجد هدف يومي بعد",
  noTargetsTitleEn: "No daily target yet",
  noTargetsBodyAr:
    "لا تُحسب اللوحة بلا هدف — العميل يحتاج خطة أو استبيان تغذية مكتملًا أولًا",
  noTargetsBodyEn:
    "The panel is not computed without a target — the client needs a plan or a completed nutrition questionnaire first",
  loadFailedAr: "تعذّر تحميل لوحة المتابعة",
  loadFailedEn: "Could not load the analytics panel",
  readOnlyAr: "عرض فقط",
  readOnlyEn: "Read-only",
  kgAr: "كجم",
  kgEn: "kg",
  kcalAr: "سعرة",
  kcalEn: "kcal",
} as const;

/** The plan-named window (7) as a display template fill. */
export function fillWindow(template: string, windowDays: number): string {
  return template.replace("{window}", `${windowDays}`);
}
