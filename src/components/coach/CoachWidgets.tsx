"use client";

// F5-ج (owner order 2026-12-02 «نفّذ البند التالي غير المنفذ حسب ترتيب
// الخطة المعتمدة في المستودع» — Wave 5 item 3, plan 04 §F5-ج): the
// coach's read-only client-analytics widgets — logging adherence
// (logged days/7), the weight EMA trend (the F5-أ engine's OWN series),
// the weekly calorie bank and the micronutrient summary.
//
// READ-ONLY BY DESIGN (the plan's «قراءة فقط عبر is_coach_over»): no
// action, no POST, no accept flow anywhere on this surface — a pure
// view over the client's own logged data, fetched from the coach route
// (server-side coach-over gate) with no-store.
//
// CRITERION 1 (صفر مساس بأسطح المدرب القائمة — إضافة فقط): this is a
// NEW component mounted once on the coach client page's overview tab;
// it touches no existing widget, tab, query or handler.
//
// The weight sparkline is a pure inline SVG (no chart library in the
// coach bundle — recharts stays lazy-loaded on the progress tab where
// the full chart lives).
//
// Bilingual (AR/EN — every string an isAr ternary, the WeeklyAdjustment
// card law). Zero mention of the source project anywhere (the fifth
// constraint — canary-pinned).

import { useCallback, useEffect, useState } from "react";
import {
  CalendarCheck,
  Loader2,
  TrendingDown,
  TrendingUp,
  Wallet,
  FlaskConical,
  Eye,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import {
  COACH_WIDGETS_LABELS,
  fillWindow,
  signedKg1,
  weekdayAbbrev,
  type CoachWidgetsPayload,
} from "@/lib/nutrition/coach-widgets-shared";

type LoadState = "loading" | "error" | "ready";

const n0 = (v: number | null | undefined) =>
  v === null || v === undefined || !Number.isFinite(v) ? "—" : `${Math.round(v)}`;

const n1 = (v: number | null | undefined) =>
  v === null || v === undefined || !Number.isFinite(v) ? "—" : `${Math.round(v * 10) / 10}`;

// The weekday letters come from the shared module's weekdayAbbrev (the
// F5-ج review-round correction: the calendar-standard distinctive
// Arabic letters ح ن ث ر خ ج س, every date showing its OWN day's letter
// in both locales — unit-tested in the canary, single source here).

/** The pure-SVG EMA sparkline (trendKg polyline + scale dots).
 *
 * EXPORTED (F5-هـ — the member nutrition profile view): the SAME
 * sparkline renders the member's own trend on his profile page — one
 * visual, one implementation (the rendering; the NUMBERS stay the
 * F5-أ engine's own series on every surface). */
export function TrendSparkline({
  series,
}: {
  series: Array<{ date: string; scaleKg: number; trendKg: number }>;
}) {
  if (series.length < 2) return null;
  const w = 260;
  const h = 56;
  const vals = series.flatMap((p) => [p.scaleKg, p.trendKg]).filter(Number.isFinite);
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const span = max - min || 1;
  const x = (i: number) => (i / (series.length - 1)) * (w - 8) + 4;
  const y = (v: number) => h - 6 - ((v - min) / span) * (h - 12);
  const trend = series.map((p, i) => `${x(i)},${y(p.trendKg)}`).join(" ");
  const scale = series.map((p, i) => `${x(i)},${y(p.scaleKg)}`).join(" ");
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className="mt-2 h-14 w-full"
      role="img"
      aria-hidden="true"
      preserveAspectRatio="none"
    >
      <polyline
        points={scale}
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
        strokeDasharray="2 3"
        opacity="0.35"
      />
      <polyline
        points={trend}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** One widget card shell (title + icon + body). */
function Widget({
  title,
  icon,
  children,
}: {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Card className="p-5 shadow-card">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          {title}
        </span>
        <span className="text-primary">{icon}</span>
      </div>
      {children}
    </Card>
  );
}

export function CoachWidgets({ isAr, clientId }: { isAr: boolean; clientId: string }) {
  const [state, setState] = useState<LoadState>("loading");
  const [payload, setPayload] = useState<CoachWidgetsPayload | null>(null);

  const L = COACH_WIDGETS_LABELS;

  const load = useCallback(async () => {
    setState("loading");
    try {
      const res = await fetch(
        `/api/coach/widgets?clientId=${encodeURIComponent(clientId)}`,
        { cache: "no-store" },
      );
      if (!res.ok) throw new Error("http");
      const body = (await res.json()) as CoachWidgetsPayload;
      setPayload(body);
      setState("ready");
    } catch {
      setState("error");
    }
  }, [clientId]);

  useEffect(() => {
    void load();
  }, [load]);

  if (state === "loading") {
    return (
      <Card className="flex items-center gap-3 p-5 shadow-card">
        <Loader2 className="h-4 w-4 animate-spin text-primary" />
        <span className="text-sm text-muted-foreground">
          {isAr ? "جارٍ تحميل لوحة المتابعة…" : "Loading the analytics panel…"}
        </span>
      </Card>
    );
  }

  if (state === "error") {
    return (
      <Card className="p-5 shadow-card">
        <p className="text-sm text-muted-foreground">
          {isAr ? L.loadFailedAr : L.loadFailedEn}
        </p>
      </Card>
    );
  }

  if (!payload) return null;

  return (
    <section className="space-y-3" aria-label={isAr ? L.titleAr : L.titleEn}>
      {/* the panel header — read-only chip is part of the plan's law */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold">
            {isAr ? L.titleAr : L.titleEn}
          </h3>
          <p className="text-xs text-muted-foreground">
            {isAr ? L.subtitleAr : L.subtitleEn}
          </p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-[#f5f5f7] px-2.5 py-1 text-[10px] font-medium text-[#6e6e73]">
          <Eye className="h-3 w-3" />
          {isAr ? L.readOnlyAr : L.readOnlyEn}
        </span>
      </div>

      {payload.status === "no_targets" ? (
        <Card className="p-6 shadow-card">
          <p className="text-sm font-semibold">
            {isAr ? L.noTargetsTitleAr : L.noTargetsTitleEn}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {isAr ? L.noTargetsBodyAr : L.noTargetsBodyEn}
          </p>
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {/* Widget 1 — التزام التسجيل (أيام مسجلة/7) */}
          {payload.adherence && (
            <Widget
              title={isAr ? L.adherenceTitleAr : L.adherenceTitleEn}
              icon={<CalendarCheck className="h-4 w-4" />}
            >
              <p className="mt-3 font-display text-lg font-bold" dir="auto">
                {payload.adherence.loggedDays === 0 ? (
                  <span className="text-sm font-normal text-muted-foreground">
                    {fillWindow(
                      isAr ? L.adherenceEmptyAr : L.adherenceEmptyEn,
                      payload.adherence.windowDays,
                    )}
                  </span>
                ) : (
                  <>
                    {payload.adherence.loggedDays}
                    <span className="text-sm font-normal text-muted-foreground">
                      {" / "}
                      {fillWindow(
                        isAr ? L.adherenceValueAr : L.adherenceValueEn,
                        payload.adherence.windowDays,
                      )}
                    </span>
                  </>
                )}
              </p>
              {/* the 7-day strip: filled = logged, hollow = empty.

                  DIRECTION (the review-round order fix): the strip is a
                  CALENDAR surface — it mirrors with the locale: ltr in
                  English (oldest→today, left→right) and rtl in Arabic
                  (oldest at the RIGHT, today at the LEFT — the natural
                  reading order of an Arabic day strip). The cell content
                  itself (one letter) is direction-neutral. */}
              <div className="mt-3 flex items-center gap-1.5" dir={isAr ? "rtl" : "ltr"}>
                {payload.adherence.days.map((d) => (
                  <span
                    key={d.date}
                    title={`${d.date} · ${n0(d.calories)} ${isAr ? L.kcalAr : L.kcalEn}`}
                    className={`flex h-7 w-7 items-center justify-center rounded-lg text-[10px] font-medium ${
                      d.logged
                        ? "bg-[#34c759]/15 text-[#1d1d1f]"
                        : "border border-dashed border-[#d2d2d7] text-[#c7c7cc]"
                    }`}
                  >
                    {weekdayAbbrev(d.date, isAr)}
                  </span>
                ))}
              </div>
              <p className="mt-2 text-[10px] text-muted-foreground">
                {isAr ? L.adherenceNoteAr : L.adherenceNoteEn}
              </p>
            </Widget>
          )}

          {/* Widget 2 — اتجاه الوزن (EMA) */}
          {payload.weightTrend && (
            <Widget
              title={isAr ? L.weightTitleAr : L.weightTitleEn}
              icon={
                payload.weightTrend.weeklyRateKg !== null &&
                payload.weightTrend.weeklyRateKg < 0 ? (
                  <TrendingDown className="h-4 w-4" />
                ) : (
                  <TrendingUp className="h-4 w-4" />
                )
              }
            >
              {payload.weightTrend.series.length === 0 ? (
                <p className="mt-3 text-sm text-muted-foreground">
                  {isAr ? L.noWeighInsAr : L.noWeighInsEn}
                </p>
              ) : (
                <>
                  <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-muted-foreground">
                        {isAr ? L.latestScaleAr : L.latestScaleEn}
                      </span>
                      <span className="font-medium tabular-nums" dir="ltr">
                        {n1(payload.weightTrend.latestScaleKg)}{" "}
                        <span className="text-[10px] font-normal text-muted-foreground">
                          {isAr ? L.kgAr : L.kgEn}
                        </span>
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-muted-foreground">
                        {isAr ? L.trendAr : L.trendEn}
                      </span>
                      <span className="font-medium tabular-nums" dir="ltr">
                        {n1(payload.weightTrend.latestTrendKg)}{" "}
                        <span className="text-[10px] font-normal text-muted-foreground">
                          {isAr ? L.kgAr : L.kgEn}
                        </span>
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-muted-foreground">
                        {isAr ? L.weeklyRateAr : L.weeklyRateEn}
                      </span>
                      <span
                        className={`font-medium tabular-nums ${
                          payload.weightTrend.weeklyRateKg === null
                            ? "text-muted-foreground"
                            : payload.weightTrend.weeklyRateKg < 0
                              ? "text-[#34c759]"
                              : "text-[#ff9f0a]"
                        }`}
                        dir="ltr"
                      >
                        {signedKg1(payload.weightTrend.weeklyRateKg)}{" "}
                        <span className="text-[10px] font-normal text-muted-foreground">
                          {isAr ? L.perWeekAr : L.perWeekEn}
                        </span>
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-muted-foreground">
                        {isAr ? L.weighInsAr : L.weighInsEn}
                      </span>
                      <span className="font-medium tabular-nums" dir="ltr">
                        {payload.weightTrend.weighInDays}
                      </span>
                    </div>
                  </div>
                  <TrendSparkline series={payload.weightTrend.series} />
                  {payload.weightTrend.status === "calibrating" && (
                    <p className="mt-1 text-[10px] text-muted-foreground">
                      {isAr ? L.calibratingAr : L.calibratingEn}
                      {" · "}
                      {isAr ? L.calibratingBodyAr : L.calibratingBodyEn}
                    </p>
                  )}
                </>
              )}
            </Widget>
          )}

          {/* Widget 3 — بنك السعرات الأسبوعي */}
          {payload.calorieBank && (
            <Widget
              title={isAr ? L.bankTitleAr : L.bankTitleEn}
              icon={<Wallet className="h-4 w-4" />}
            >
              <div className="mt-3 flex items-baseline gap-2">
                <span className="font-display text-2xl font-bold tabular-nums" dir="ltr">
                  {payload.calorieBank.bankCalories > 0 ? "+" : ""}
                  {n0(payload.calorieBank.bankCalories)}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                    payload.calorieBank.bankCalories >= 0
                      ? "bg-[#34c759]/10 text-[#34c759]"
                      : "bg-[#ff9f0a]/10 text-[#ff9f0a]"
                  }`}
                >
                  {payload.calorieBank.bankCalories >= 0
                    ? isAr
                      ? L.underAr
                      : L.underEn
                    : isAr
                      ? L.overAr
                      : L.overEn}
                </span>
                <span className="text-[10px] text-muted-foreground">
                  {isAr ? L.kcalAr : L.kcalEn}
                </span>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-x-4 text-xs">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-muted-foreground">
                    {fillWindow(
                      isAr ? L.consumedAr : L.consumedEn,
                      payload.calorieBank.days.length,
                    )}
                  </span>
                  <span className="font-medium tabular-nums" dir="ltr">
                    {n0(payload.calorieBank.consumedWeeklyCalories)}
                  </span>
                </div>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-muted-foreground">
                    {fillWindow(
                      isAr ? L.weeklyTargetAr : L.weeklyTargetEn,
                      payload.calorieBank.days.length,
                    )}
                  </span>
                  <span className="font-medium tabular-nums" dir="ltr">
                    {n0(payload.calorieBank.targetWeeklyCalories)}
                  </span>
                </div>
              </div>
              {/* the per-day bars: fill = the day's logged share of the
                  daily target — the SAME calendar mirroring as the
                  adherence strip above (rtl in Arabic: oldest at the
                  right, today at the LEFT). */}
              <div className="mt-3 flex items-end gap-1.5" dir={isAr ? "rtl" : "ltr"}>
                {payload.calorieBank.days.map((d) => {
                  const ratio =
                    payload.calorieBank!.targetDailyCalories > 0
                      ? Math.min(1, d.calories / payload.calorieBank!.targetDailyCalories)
                      : 0;
                  return (
                    <div
                      key={d.date}
                      title={`${d.date} · ${n0(d.calories)} ${isAr ? L.kcalAr : L.kcalEn}`}
                      className="flex h-12 w-7 flex-col justify-end"
                    >
                      <div
                        className={`w-full rounded-md ${d.logged ? "bg-primary/70" : "border border-dashed border-[#d2d2d7]"}`}
                        style={d.logged ? { height: `${Math.max(8, ratio * 100)}%` } : { height: "10%" }}
                      />
                    </div>
                  );
                })}
              </div>
              <p className="mt-2 text-[10px] text-muted-foreground">
                {isAr ? L.bankNoteAr : L.bankNoteEn}
              </p>
            </Widget>
          )}

          {/* Widget 4 — ملخص المغذيات الدقيقة */}
          {payload.micros && (
            <Widget
              title={isAr ? L.microsTitleAr : L.microsTitleEn}
              icon={<FlaskConical className="h-4 w-4" />}
            >
              {payload.micros.micros.length === 0 ? (
                <p className="mt-3 text-sm text-muted-foreground">
                  {isAr ? L.microsEmptyAr : L.microsEmptyEn}
                </p>
              ) : (
                <>
                  <p className="mt-2 text-[10px] text-muted-foreground">
                    {fillWindow(
                      isAr ? L.microsPerDayAr : L.microsPerDayEn,
                      7,
                    )}{" "}
                    · {isAr ? L.microsNoteAr : L.microsNoteEn}
                  </p>
                  <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1">
                    {payload.micros.micros.map((m) => (
                      <li
                        key={m.key}
                        className="flex items-baseline justify-between gap-2 text-xs"
                      >
                        <span className="text-muted-foreground">
                          {isAr ? m.labelAr : m.labelEn}
                        </span>
                        <span className="font-medium tabular-nums" dir="ltr">
                          {n1(m.value)}
                          <span className="ms-0.5 text-[10px] font-normal text-muted-foreground">
                            {m.unit}
                          </span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </Widget>
          )}
        </div>
      )}
    </section>
  );
}
