"use client";

// F5-ب (owner order 2026-12-01/02 «انتقل إلى البند التالي F5-ب (البطاقة
// الأسبوعية)… نفّذه كاملاً»): the weekly adjustment card — the
// member-facing half of the Wave-5 item, and the SAME card rendered
// read-only on the coach's client page (plan 04 §F5-ب criterion 3).
//
// THE CARD ABSORBS THE FULL WeeklyAdjustmentOutcome (the owner order):
//   - the feasible recommendation (current → proposed, ±200 badge, the
//     exact 4/4/9 macros with protein pinned);
//   - the honest lift (liftedForFeasibility — explained, never hidden);
//   - the four honest refusals with their reasons + the blocking
//     arithmetic where the engine carries it;
//   - the calibrating state with its three exact counters.
//
// THE SAFETY LAW (the owner order + F5-أ §9-3): a feasible proposal
// below 800 kcal is NEVER presented as an ordinary adoptable
// recommendation — the card renders it read-only with the
// specialist-supervision guidance and NO accept action; the API
// enforces the same refusal structurally (403 supervision_required).
//
// THE EXPLICIT-PRESS LAW (criterion 1): nothing applies anywhere
// without the member's own action — the accept flow is TWO explicit
// presses (the button, then the confirm dialog restating the exact
// numbers), the POST body is empty, and the server recomputes
// everything at the moment of the press.
//
// THE TIMING LAW (criterion 4): once a week at most — the locked state
// shows the last accepted adjustment and when acceptance reopens.
//
// Bilingual (AR/EN — every string an isAr ternary, the DiaryView law).
// Zero mention of the source project anywhere (the fifth constraint).

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  CalendarCheck,
  Loader2,
  TrendingUp,
  AlertTriangle,
  ShieldAlert,
  Check,
  Lock,
  Info,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import {
  WEEKLY_CARD_LABELS,
  WEEKLY_ADJUSTMENT_COOLDOWN_DAYS,
  refusalText,
  blockingArithmeticText,
  isFeasibleOutcome,
  signedKcal,
  type WeeklyCardPayload,
  type WeeklyAcceptResponse,
} from "@/lib/nutrition/weekly-card-shared";

type LoadState = "loading" | "error" | "ready";

const n1 = (v: number | null | undefined) =>
  v === null || v === undefined || !Number.isFinite(v) ? "—" : `${Math.round(v)}`;

const fmtDate = (iso: string, isAr: boolean) => {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return "—";
  return new Date(t).toLocaleDateString(isAr ? "ar-EG" : "en-US", {
    day: "numeric",
    month: "short",
  });
};

export function WeeklyAdjustmentCard({
  isAr,
  mode,
  clientId,
}: {
  isAr: boolean;
  /** member = the accept flow; coach = the read-only same card. */
  mode: "member" | "coach";
  /** the coach's client (coach mode only). */
  clientId?: string;
}) {
  const [state, setState] = useState<LoadState>("loading");
  const [card, setCard] = useState<WeeklyCardPayload | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [accepting, setAccepting] = useState(false);

  const L = WEEKLY_CARD_LABELS;

  const load = useCallback(async () => {
    setState("loading");
    try {
      const url =
        mode === "coach" && clientId
          ? `/api/coach/weekly-adjustment?clientId=${encodeURIComponent(clientId)}`
          : "/api/my/weekly-adjustment";
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) throw new Error("http");
      const payload = (await res.json()) as WeeklyCardPayload;
      setCard(payload);
      setState("ready");
    } catch {
      setState("error");
    }
  }, [mode, clientId]);

  useEffect(() => {
    void load();
  }, [load]);

  const onAccept = useCallback(async () => {
    setAccepting(true);
    try {
      const res = await fetch("/api/my/weekly-adjustment", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({}),
      });
      const body = (await res.json()) as WeeklyAcceptResponse;
      if (body.ok) {
        setCard(body.payload);
        setConfirmOpen(false);
        toast.success(
          isAr ? "تم اعتماد التعديل وتسجيله" : "Adjustment accepted and recorded",
        );
      } else {
        toast.error(isAr ? body.error : body.errorEn);
        // A refusal may be stale-state (e.g. a lock that just started) —
        // refresh the card from the server's own truth.
        void load();
      }
    } catch {
      toast.error(isAr ? L.acceptFailedAr : L.acceptFailedEn);
    } finally {
      setAccepting(false);
    }
  }, [isAr, load, L.acceptFailedAr, L.acceptFailedEn]);

  /* ── the loading / error shells ─────────────────────────────────── */
  if (state === "loading") {
    return (
      <div className="mt-6 flex min-h-[120px] items-center justify-center rounded-2xl border border-[var(--edge)] bg-[var(--card)]">
        <Loader2 className="h-5 w-5 animate-spin text-[var(--muted-foreground)]" />
      </div>
    );
  }
  if (state === "error" || !card) {
    return (
      <div className="mt-6 rounded-2xl border border-[var(--edge)] bg-[var(--card)] p-4 text-sm text-[var(--muted-foreground)]">
        <p className="flex items-center gap-2">
          <AlertTriangle className="h-4 w-4" />
          {isAr ? L.loadFailedAr : L.loadFailedEn}
        </p>
      </div>
    );
  }

  /* ── the no-targets honest guidance (the F2-هـ precedent) ───────── */
  if (card.status === "no_targets") {
    return (
      <div className="mt-6 rounded-2xl border border-[var(--edge)] bg-[var(--card)] p-5">
        <p className="flex items-center gap-2 text-sm font-medium">
          <CalendarCheck className="h-4 w-4 text-[var(--muted-foreground)]" />
          {isAr ? L.titleAr : L.titleEn}
        </p>
        <p className="mt-2 text-sm text-[var(--muted-foreground)]">
          {isAr ? L.noTargetsTitleAr : L.noTargetsTitleEn}
        </p>
        <p className="mt-1 text-sm text-[var(--muted-foreground)]">
          {isAr ? L.noTargetsBodyAr : L.noTargetsBodyEn}
        </p>
        {mode === "member" && (
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="outline" size="sm" asChild>
              <Link href="/plans">{isAr ? "خطة تغذية" : "Nutrition plan"}</Link>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <Link href="/questionnaires">
                {isAr ? "الاستبيان" : "Questionnaire"}
              </Link>
            </Button>
          </div>
        )}
      </div>
    );
  }

  const adaptive = card.adaptive;
  const outcome = card.outcome;
  const feasible = isFeasibleOutcome(outcome);
  const proposal = feasible ? outcome.proposal : null;
  const calibrating = adaptive?.status === "calibrating";
  const supervision = card.supervisionRequired && proposal !== null;
  const locked = !card.timing.canAcceptNow && card.timing.lockedUntil !== null;
  const canOfferAccept =
    mode === "member" &&
    proposal !== null &&
    !supervision &&
    !locked &&
    !accepting;

  /* ── the main card ──────────────────────────────────────────────── */
  return (
    <section className="mt-6 rounded-2xl border border-[var(--edge)] bg-[var(--card)] p-5">
      {/* header */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="flex items-center gap-2 text-sm font-semibold">
            <CalendarCheck className="h-4 w-4 text-[var(--muted-foreground)]" />
            {isAr ? L.titleAr : L.titleEn}
          </p>
          <p className="mt-1 text-xs text-[var(--muted-foreground)]">
            {isAr ? L.subtitleAr : L.subtitleEn}
          </p>
        </div>
        {mode === "coach" && (
          <span className="rounded-full border border-[var(--edge)] bg-[var(--tint)] px-2.5 py-1 text-[10px] text-[var(--muted-foreground)]">
            {isAr ? L.coachNoteAr : L.coachNoteEn}
          </span>
        )}
      </div>

      {/* the calibrating state — the three exact counters */}
      {calibrating && adaptive && (
        <div className="mt-4 space-y-3">
          <p className="flex items-center gap-2 rounded-xl bg-[var(--tint)] px-3 py-2 text-xs font-medium">
            <Info className="h-3.5 w-3.5" />
            {isAr ? L.calibratingAr : L.calibratingEn} —{" "}
            {isAr ? L.calibratingBodyAr : L.calibratingBodyEn}
          </p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {[
              {
                label: isAr ? L.foodDaysAr : L.foodDaysEn,
                now: adaptive.counters.loggedFoodDays,
                need: adaptive.counters.requiredFoodDays,
              },
              {
                label: isAr ? L.weighInDaysAr : L.weighInDaysEn,
                now: adaptive.counters.weighInDays,
                need: adaptive.counters.requiredWeighInDays,
              },
              {
                label: isAr ? L.spanDaysAr : L.spanDaysEn,
                now: adaptive.counters.spanDays,
                need: adaptive.counters.requiredSpanDays,
              },
            ].map((c) => (
              <div
                key={c.label}
                className="rounded-xl border border-[var(--edge)] px-3 py-2"
              >
                <p className="text-sm font-semibold">
                  {c.now}
                  <span className="text-[var(--muted-foreground)]">/{c.need}</span>
                </p>
                <p className="mt-0.5 text-[11px] text-[var(--muted-foreground)]">
                  {c.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* the ready window's numbers */}
      {adaptive && adaptive.status === "ready" && (
        <div className="mt-4 grid grid-cols-2 gap-2 md:grid-cols-4">
          {[
            {
              label: isAr ? L.observedTdeeAr : L.observedTdeeEn,
              value: `${n1(adaptive.observedTdee)}`,
              unit: "kcal",
            },
            {
              label: isAr ? L.weeklyRateAr : L.weeklyRateEn,
              value: `${n1(adaptive.weeklyRateKg)}`,
              unit: isAr ? L.perWeekAr : L.perWeekEn,
            },
            {
              label: isAr ? L.avgCaloriesAr : L.avgCaloriesEn,
              value: `${n1(adaptive.avgCalories)}`,
              unit: "kcal",
            },
            ...(adaptive.mifflinTdeeEstimate !== null
              ? [
                  {
                    label: isAr ? L.mifflinEchoAr : L.mifflinEchoEn,
                    value: `${n1(adaptive.mifflinTdeeEstimate)}`,
                    unit: "kcal",
                  },
                ]
              : []),
          ].map((s) => (
            <div
              key={s.label}
              className="rounded-xl border border-[var(--edge)] px-3 py-2 text-center"
            >
              <p className="text-lg font-semibold">
                {s.value}
                <span className="ms-1 text-[10px] font-normal text-[var(--muted-foreground)]">
                  {s.unit}
                </span>
              </p>
              <p className="mt-0.5 text-[11px] text-[var(--muted-foreground)]">
                {s.label}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* the feasible proposal */}
      {proposal && card.baseline && (
        <div className="mt-4 rounded-xl border border-[var(--edge)] p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs text-[var(--muted-foreground)]">
                {isAr ? L.currentTargetAr : L.currentTargetEn}
              </p>
              <p className="text-lg font-semibold">
                {n1(card.baseline.calories)}
                <span className="ms-1 text-xs font-normal text-[var(--muted-foreground)]">
                  kcal
                </span>
              </p>
            </div>
            <div className="flex items-center gap-2 text-[var(--muted-foreground)]">
              <TrendingUp className="h-4 w-4" />
              <span className="text-sm font-semibold">
                {signedKcal(proposal.deltaCalories)}
              </span>
            </div>
            <div className="text-end">
              <p className="text-xs text-[var(--muted-foreground)]">
                {isAr ? L.proposedTargetAr : L.proposedTargetEn}
              </p>
              <p className="text-2xl font-semibold text-[#b4451c]">
                {n1(proposal.proposedCalories)}
                <span className="ms-1 text-xs font-normal text-[var(--muted-foreground)]">
                  kcal
                </span>
              </p>
            </div>
          </div>

          {/* the macros — the exact 4/4/9 law, protein pinned */}
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              {
                label: isAr ? L.proteinAr : L.proteinEn,
                v: proposal.proposedMacros.proteinG,
                pinned: true,
              },
              { label: isAr ? L.carbsAr : L.carbsEn, v: proposal.proposedMacros.carbsG },
              { label: isAr ? L.fatAr : L.fatEn, v: proposal.proposedMacros.fatG },
              { label: isAr ? L.fiberAr : L.fiberEn, v: proposal.proposedMacros.fiberG },
            ].map((m) => (
              <div
                key={m.label}
                className="rounded-xl bg-[var(--tint)] px-3 py-2 text-center"
              >
                <p className="text-base font-semibold">{n1(m.v)}<span className="ms-0.5 text-[10px] font-normal text-[var(--muted-foreground)]">g</span></p>
                <p className="mt-0.5 text-[11px] text-[var(--muted-foreground)]">
                  {m.label}
                  {m.pinned ? " · " + (isAr ? L.proteinPinnedNoteAr : L.proteinPinnedNoteEn) : ""}
                </p>
              </div>
            ))}
          </div>
          <p className="mt-2 text-[11px] text-[var(--muted-foreground)]">
            {isAr ? L.macrosSumNoteAr : L.macrosSumNoteEn}
          </p>

          {/* the honest lift, explained */}
          {proposal.liftedForFeasibility && (
            <p className="mt-2 flex items-start gap-2 rounded-lg bg-[var(--tint)] px-3 py-2 text-[11px]">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {isAr ? L.liftedAr : L.liftedEn}
            </p>
          )}
        </div>
      )}

      {/* the safety law — supervision required (never an ordinary adoption) */}
      {supervision && proposal && (
        <div className="mt-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4">
          <p className="flex items-center gap-2 text-sm font-semibold text-amber-700 dark:text-amber-400">
            <ShieldAlert className="h-4 w-4" />
            {isAr ? L.supervisionTitleAr : L.supervisionTitleEn}
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-amber-700 dark:text-amber-400">
            {isAr ? L.supervisionBodyAr : L.supervisionBodyEn}
          </p>
        </div>
      )}

      {/* the honest refusals (the four F5-أ reasons) */}
      {outcome && outcome.status === "infeasible" && !calibrating && (
        <div className="mt-4 rounded-xl border border-[var(--edge)] bg-[var(--tint)] p-4">
          <p className="flex items-center gap-2 text-sm font-medium">
            <AlertTriangle className="h-4 w-4 text-[var(--muted-foreground)]" />
            {isAr ? L.refusalTitleAr : L.refusalTitleEn}
          </p>
          <p className="mt-1.5 text-sm text-[var(--muted-foreground)]">
            {refusalText(outcome.reason, isAr)}
          </p>
          {blockingArithmeticText(outcome, isAr) && (
            <p className="mt-1.5 text-[11px] leading-relaxed text-[var(--muted-foreground)]">
              {blockingArithmeticText(outcome, isAr)}
            </p>
          )}
        </div>
      )}

      {/* the timing gate — the applied state + the weekly lock */}
      {card.lastAccepted && (
        <p className="mt-3 flex items-center gap-2 text-[11px] text-[var(--muted-foreground)]">
          <Check className="h-3.5 w-3.5 text-[#1d5f4a]" />
          {(isAr ? L.appliedBodyAr : L.appliedBodyEn)
            .replace(
              "{when}",
              fmtDate(card.lastAccepted.acceptedAt, isAr),
            )
            .replace("{baseline}", `${Math.round(card.lastAccepted.baselineCalories)}`)
            .replace("{applied}", `${Math.round(card.lastAccepted.appliedCalories)}`)
            .replace("{delta}", signedKcal(card.lastAccepted.deltaCalories))}
        </p>
      )}
      {locked && card.timing.lockedUntil && (
        <p className="mt-2 flex items-center gap-2 rounded-lg bg-[var(--tint)] px-3 py-2 text-[11px]">
          <Lock className="h-3.5 w-3.5 shrink-0" />
          <span className="font-medium">
            {isAr ? L.lockedTitleAr : L.lockedTitleEn}
          </span>{" "}
          {(isAr ? L.lockedBodyAr : L.lockedBodyEn)
            .replace("{days}", `${WEEKLY_ADJUSTMENT_COOLDOWN_DAYS}`)
            .replace("{until}", fmtDate(card.timing.lockedUntil, isAr))}
        </p>
      )}

      {/* the explicit accept (member mode only — two explicit presses) */}
      {mode === "member" && proposal && !supervision && (
        <div className="mt-4">
          <Button
            disabled={!canOfferAccept}
            onClick={() => setConfirmOpen(true)}
            className="w-full sm:w-auto"
          >
            {locked
              ? isAr
                ? L.lockedTitleAr
                : L.lockedTitleEn
              : isAr
                ? L.acceptAr
                : L.acceptEn}
          </Button>
        </div>
      )}

      {/* the confirm dialog — the second explicit press, exact numbers */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {isAr ? L.acceptDialogTitleAr : L.acceptDialogTitleEn}
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm leading-relaxed">
            {proposal &&
              card.baseline &&
              (isAr ? L.acceptDialogBodyAr : L.acceptDialogBodyEn)
                .replace("{proposed}", `${Math.round(proposal.proposedCalories)}`)
                .replace("{baseline}", `${Math.round(card.baseline.calories)}`)
                .replace("{delta}", signedKcal(proposal.deltaCalories))}
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmOpen(false)} disabled={accepting}>
              {isAr ? L.cancelAr : L.cancelEn}
            </Button>
            <Button onClick={onAccept} disabled={accepting}>
              {accepting && <Loader2 className="me-1 h-3.5 w-3.5 animate-spin" />}
              {isAr ? L.confirmAr : L.confirmEn}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
