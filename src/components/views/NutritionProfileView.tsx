"use client";

// F5-هـ (owner order «نفّذ البند التالي غير المنفذ حسب ترتيب الخطة
// المعتمدة في المستودع» — Wave-5 item 5, plan 04 §F5-هـ: «صفحة ملخص
// غذائي بالملف (اتجاه · التزام · أطعمة متكررة · ملاحظات) تربط الخطة
// القادمة والمحادثة مع المدرب»): the member's own nutrition profile
// page.
//
// READ-ONLY BY DESIGN: no action, no POST, no accept flow anywhere on
// this surface — a pure view over the member's OWN logged data, fetched
// from his own session-scoped route (the session is the row owner — no
// client parameter exists on the route at all).
//
// THE FOUR SECTIONS (the plan's own list): اتجاه — the F5-أ engine's
// own series (the SAME sparkline the coach panel renders); التزام —
// the SAME 7-day window strip as the coach widgets (one adherence law
// across every Wave-5 surface); أطعمة متكررة — the member's own most
// logged foods over the feed window (the habit signal = distinct
// logged days, with the row count, mean portion and honest kcal share
// next to it); ملاحظات — the honest state notes (the target's ladder
// rung, the engine's calibration counters, the last logged day).
//
// THE TWO LINKS (the plan's «تربط الخطة القادمة والمحادثة مع
// المدرب»): the next-plan CTA links the member's plans surface; the
// coach-chat CTA renders ONLY when his coach WhatsApp is available
// (the SAME server-gated /api/my/coach-whatsapp the dashboard card
// rides — active subscription + assigned coach + a saved number;
// zero duplicated gating, zero number leakage to visitors).
//
// no_targets → the honest guidance card (the F5-ب §2-8 / F5-ج
// precedent: the target is the bar — the analytical sections are not
// computed without one; the page shows the way to a target instead of
// partial numbers).
//
// Bilingual (AR/EN — every string an isAr ternary, the DiaryView law).
// Zero mention of the source project anywhere (the fifth constraint).

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  CalendarCheck,
  ClipboardList,
  Eye,
  Loader2,
  MessageCircle,
  NotebookPen,
  RefreshCw,
  TrendingDown,
  TrendingUp,
  UtensilsCrossed,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { TrendSparkline } from "@/components/coach/CoachWidgets";
import {
  signedKg1,
  weekdayAbbrev,
} from "@/lib/nutrition/coach-widgets-shared";
import {
  MEMBER_PROFILE_LABELS as L,
  MEMBER_PROFILE_FEED_DAYS,
  MEMBER_PROFILE_WINDOW_DAYS,
  fillProfileWindow,
  type MemberProfilePayload,
} from "@/lib/nutrition/member-profile-shared";

type LoadState = "loading" | "error" | "ready";

const n0 = (v: number | null | undefined) =>
  v === null || v === undefined || !Number.isFinite(v) ? "—" : `${Math.round(v)}`;

const n1 = (v: number | null | undefined) =>
  v === null || v === undefined || !Number.isFinite(v) ? "—" : `${Math.round(v * 10) / 10}`;

const fmtDay = (iso: string | null, isAr: boolean) => {
  if (!iso) return null;
  const t = Date.parse(`${iso}T00:00:00Z`);
  if (!Number.isFinite(t)) return null;
  return new Date(t).toLocaleDateString(isAr ? "ar-EG" : "en-US", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
};

/** One section card shell (title + icon + body). */
function Section({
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

export function NutritionProfileView() {
  const { lang } = useI18n();
  const isAr = lang === "ar";
  const [state, setState] = useState<LoadState>("loading");
  const [payload, setPayload] = useState<MemberProfilePayload | null>(null);
  // The coach-chat availability — the SAME server-gated endpoint the
  // dashboard card rides (0037): { phone: string | null }.
  const [waPhone, setWaPhone] = useState<string | null>(null);

  const load = useCallback(async () => {
    setState("loading");
    try {
      const res = await fetch("/api/my/nutrition-profile", { cache: "no-store" });
      if (!res.ok) throw new Error("http");
      const body = (await res.json()) as MemberProfilePayload;
      setPayload(body);
      setState("ready");
    } catch {
      setState("error");
    }
  }, []);

  useEffect(() => {
    void load();
    // the coach CTA availability (null = the honest unavailable state)
    fetch("/api/my/coach-whatsapp")
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => setWaPhone(typeof json?.phone === "string" ? json.phone : null))
      .catch(() => setWaPhone(null));
  }, [load]);

  if (state === "loading") {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8">
        <Card className="flex items-center gap-3 p-5 shadow-card">
          <Loader2 className="h-4 w-4 animate-spin text-primary" />
          <span className="text-sm text-muted-foreground">
            {isAr ? "جارٍ تحميل ملفك الغذائي…" : "Loading your nutrition profile…"}
          </span>
        </Card>
      </div>
    );
  }

  if (state === "error") {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8">
        <Card className="p-5 shadow-card">
          <p className="text-sm text-muted-foreground">
            {isAr ? L.loadFailedAr : L.loadFailedEn}
          </p>
          <Button variant="outline" size="sm" className="mt-3" onClick={() => void load()}>
            <RefreshCw className="me-1 h-3.5 w-3.5" />
            {isAr ? L.retryAr : L.retryEn}
          </Button>
        </Card>
      </div>
    );
  }

  if (!payload) return null;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8" dir="auto">
      {/* ── the profile header — read-only chip ─────────────────── */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold">
            {isAr ? L.titleAr : L.titleEn}
          </h1>
          <p className="mt-1 text-xs text-muted-foreground">
            {isAr ? L.subtitleAr : L.subtitleEn}
          </p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-[#f5f5f7] px-2.5 py-1 text-[10px] font-medium text-[#6e6e73]">
          <Eye className="h-3 w-3" />
          {isAr ? L.readOnlyAr : L.readOnlyEn}
        </span>
      </div>

      {payload.status === "no_targets" ? (
        /* ── the honest guidance state (the target is the bar) ──── */
        <Card className="mt-4 p-6 shadow-card">
          <p className="text-sm font-semibold">
            {isAr ? L.noTargetsTitleAr : L.noTargetsTitleEn}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {isAr ? L.noTargetsBodyAr : L.noTargetsBodyEn}
          </p>
        </Card>
      ) : (
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          {/* ── 1 — التزام التسجيل (أيام مسجلة/7) ───────────────── */}
          {payload.adherence && (
            <Section
              title={isAr ? L.adherenceTitleAr : L.adherenceTitleEn}
              icon={<CalendarCheck className="h-4 w-4" />}
            >
              <p className="mt-3 font-display text-lg font-bold" dir="auto">
                {payload.adherence.loggedDays === 0 ? (
                  <span className="text-sm font-normal text-muted-foreground">
                    {fillProfileWindow(
                      isAr ? L.adherenceEmptyAr : L.adherenceEmptyEn,
                      payload.adherence.windowDays,
                    )}
                  </span>
                ) : (
                  <>
                    {payload.adherence.loggedDays}
                    <span className="text-sm font-normal text-muted-foreground">
                      {" / "}
                      {fillProfileWindow(
                        isAr ? L.adherenceValueAr : L.adherenceValueEn,
                        payload.adherence.windowDays,
                      )}
                    </span>
                  </>
                )}
              </p>
              {/* the 7-day strip: filled = logged, hollow = empty — the
                  SAME calendar strip as the coach panel (rtl in Arabic:
                  oldest at the right, today at the left). */}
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
            </Section>
          )}

          {/* ── 2 — اتجاه الوزن (EMA) ────────────────────────────── */}
          {payload.trend && (
            <Section
              title={isAr ? L.trendTitleAr : L.trendTitleEn}
              icon={
                payload.trend.weeklyRateKg !== null && payload.trend.weeklyRateKg < 0 ? (
                  <TrendingDown className="h-4 w-4" />
                ) : (
                  <TrendingUp className="h-4 w-4" />
                )
              }
            >
              {payload.trend.series.length === 0 ? (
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
                        {n1(payload.trend.latestScaleKg)}{" "}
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
                        {n1(payload.trend.latestTrendKg)}{" "}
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
                          payload.trend.weeklyRateKg === null
                            ? "text-muted-foreground"
                            : payload.trend.weeklyRateKg < 0
                              ? "text-[#34c759]"
                              : "text-[#ff9f0a]"
                        }`}
                        dir="ltr"
                      >
                        {signedKg1(payload.trend.weeklyRateKg)}{" "}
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
                        {payload.trend.weighInDays}
                      </span>
                    </div>
                  </div>
                  <TrendSparkline series={payload.trend.series} />
                  {payload.trend.status === "calibrating" && (
                    <p className="mt-1 text-[10px] text-muted-foreground">
                      {isAr ? L.calibratingAr : L.calibratingEn}
                      {" · "}
                      {isAr ? L.calibratingBodyAr : L.calibratingBodyEn}
                    </p>
                  )}
                </>
              )}
            </Section>
          )}

          {/* ── 3 — أطعمتك المتكررة ──────────────────────────────── */}
          <Section
            title={isAr ? L.foodsTitleAr : L.foodsTitleEn}
            icon={<UtensilsCrossed className="h-4 w-4" />}
          >
            {payload.frequentFoods.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">
                {isAr ? L.foodsEmptyAr : L.foodsEmptyEn}
              </p>
            ) : (
              <>
                <p className="mt-2 text-[10px] text-muted-foreground">
                  {fillProfileWindow(
                    isAr ? L.foodsWindowAr : L.foodsWindowEn,
                    MEMBER_PROFILE_FEED_DAYS,
                  )}{" "}
                  · {isAr ? L.foodsNoteAr : L.foodsNoteEn}
                </p>
                <ul className="mt-2 divide-y divide-[var(--edge)]">
                  {payload.frequentFoods.map((f) => (
                    <li
                      key={f.key}
                      className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 py-1.5 text-xs"
                    >
                      <span className="font-medium" dir="auto">
                        {isAr ? f.nameAr ?? f.name : f.name}
                      </span>
                      <span className="flex items-baseline gap-2 text-[10px] text-muted-foreground">
                        <span title={isAr ? L.foodsDaysAr : L.foodsDaysEn}>
                          <span className="font-medium tabular-nums text-[#1d1d1f]">
                            {f.days}
                          </span>{" "}
                          {isAr ? L.foodsDaysAr : L.foodsDaysEn}
                        </span>
                        <span title={isAr ? L.foodsLogsAr : L.foodsLogsEn}>
                          <span className="font-medium tabular-nums text-[#1d1d1f]">
                            {f.logs}
                          </span>{" "}
                          {isAr ? L.foodsLogsAr : L.foodsLogsEn}
                        </span>
                        <span title={isAr ? L.foodsAvgPortionAr : L.foodsAvgPortionEn}>
                          <span className="font-medium tabular-nums text-[#1d1d1f] dir-ltr">
                            {n0(f.avgGrams)}g
                          </span>
                        </span>
                        <span title={isAr ? L.foodsKcalAr : L.foodsKcalEn}>
                          <span className="font-medium tabular-nums text-[#1d1d1f]" dir="ltr">
                            {n0(f.kcal)}
                          </span>{" "}
                          {isAr ? L.kcalAr : L.kcalEn}
                        </span>
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </Section>

          {/* ── 4 — ملاحظات ─────────────────────────────────────── */}
          {payload.notes && (
            <Section
              title={isAr ? L.notesTitleAr : L.notesTitleEn}
              icon={<NotebookPen className="h-4 w-4" />}
            >
              <dl className="mt-3 space-y-1.5 text-xs">
                <div className="flex items-baseline justify-between gap-2">
                  <dt className="text-muted-foreground">
                    {isAr ? L.notesTargetAr : L.notesTargetEn}
                  </dt>
                  <dd className="text-end">
                    <span className="font-medium tabular-nums" dir="ltr">
                      {n0(payload.notes.targetDailyCalories)}{" "}
                      <span className="text-[10px] font-normal text-muted-foreground">
                        {isAr ? L.kcalAr : L.kcalEn}
                      </span>
                    </span>
                    <span className="ms-1.5 rounded-full bg-[#f5f5f7] px-2 py-0.5 text-[10px] font-medium text-[#6e6e73]">
                      {payload.notes.targetSource === "adjustment"
                        ? isAr
                          ? L.sourceAdjustmentAr
                          : L.sourceAdjustmentEn
                        : payload.notes.targetSource === "plan"
                          ? isAr
                            ? L.sourcePlanAr
                            : L.sourcePlanEn
                          : isAr
                            ? L.sourceQuestionnaireAr
                            : L.sourceQuestionnaireEn}
                    </span>
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-2">
                  <dt className="text-muted-foreground">
                    {isAr ? L.notesWeighInsAr : L.notesWeighInsEn}
                  </dt>
                  <dd className="font-medium tabular-nums" dir="ltr">
                    {payload.notes.weighInDays}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-2">
                  <dt className="text-muted-foreground">
                    {isAr ? L.notesFoodDaysAr : L.notesFoodDaysEn}
                  </dt>
                  <dd className="font-medium tabular-nums" dir="ltr">
                    {payload.notes.foodDays}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-2">
                  <dt className="text-muted-foreground">
                    {isAr ? L.notesLastLoggedAr : L.notesLastLoggedEn}
                  </dt>
                  <dd className="font-medium" dir="auto">
                    {fmtDay(payload.notes.lastLoggedDay, isAr) ??
                      (isAr ? L.notesNoneAr : L.notesNoneEn)}
                  </dd>
                </div>
              </dl>
            </Section>
          )}
        </div>
      )}

      {/* ── the two links — الخطة القادمة + المحادثة مع المدرب ────── */}
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card className="p-5 shadow-card">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-semibold">
              {isAr ? L.nextPlanTitleAr : L.nextPlanTitleEn}
            </p>
            <ClipboardList className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            {isAr ? L.nextPlanBodyAr : L.nextPlanBodyEn}
          </p>
          <Button asChild size="sm" className="mt-3">
            <Link href="/plans">{isAr ? L.nextPlanCtaAr : L.nextPlanCtaEn}</Link>
          </Button>
        </Card>
        <Card className="p-5 shadow-card">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-semibold">
              {isAr ? L.coachTitleAr : L.coachTitleEn}
            </p>
            <MessageCircle className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            {isAr ? L.coachBodyAr : L.coachBodyEn}
          </p>
          {waPhone ? (
            <a
              href={`https://wa.me/${waPhone}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center gap-2 rounded-full bg-[#34c759] px-4 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90"
            >
              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
              {isAr ? L.coachCtaAr : L.coachCtaEn}
            </a>
          ) : (
            <p className="mt-3 text-[10px] text-muted-foreground">
              {isAr ? L.coachNoneAr : L.coachNoneEn}
            </p>
          )}
        </Card>
      </div>
    </div>
  );
}
