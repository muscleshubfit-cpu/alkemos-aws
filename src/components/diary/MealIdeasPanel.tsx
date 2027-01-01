"use client";

// F2-هـ (owner order 2026-12-01): the meal-ideas panel + the HITL review
// sheet — the member-facing half of the «أفكار وجبات بالمتبقي» feature
// (Wave 4 item 2, with F4-د).
//
// FLOW (asynchronous by design — the ai_jobs queue, the scan panels'
// law): pick the meal period → enqueue (POST /api/ai/jobs
// type=meal_ideas — the server owns the honest prechecks (no targets /
// depleted), the swap-quota gate and the enqueue) → poll (GET
// /api/ai/jobs?id=) → HITL review (pick ONE idea, edit grams, remove or
// swap items with documented rows) → explicit confirm → save to the
// diary (the food-logs snapshot law).
//
// THE PLAN'S CRITERION 1 («الأفكار تُسلَّم لورقة HITL نفسها (لا حفظ
// مباشر)»): NOTHING saves without the member's explicit confirm — the
// same sheet pattern as the meal-scan panel, byte-for-byte laws.
//
// HONEST SURFACES (every refusal is named, never hidden):
//   - 503 disabled → the paused line;
//   - 400 no_targets → the «generate a plan first» guidance;
//   - 200 depleted → the friendly «you've met today's targets» answer;
//   - 402 subscription_required → the upgrade card linking the
//     memberships page (the D-3 بند 4 pattern — never a hidden button);
//   - 429 swap_quota_exhausted → the renewal line with the date.
//
// RECOVERY (the PLAN-JOB-RECOVERY law): job refs persist in localStorage
// (24h TTL) — a dead tab never loses a finished result the member paid a
// swap unit for; the panel surfaces a one-click recovery banner.
//
// Bilingual (AR/EN — every string an isAr ternary, the DiaryView law).
// Zero mention of the source project anywhere (the fifth constraint).

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Lightbulb,
  Loader2,
  Repeat2,
  ShieldCheck,
  Sparkles,
  Trash2,
  AlertTriangle,
  ChevronLeft,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  buildLogInsert,
  addLogs,
  macrosFromSnapshot,
  type MealKey,
  type NutritionSnapshot,
} from "@/lib/data/food-logs";
import {
  MEAL_IDEAS_LABELS,
  readMealIdeasJobRefs,
  writeMealIdeasJobRefs,
  mealIdeaItemBadge,
  type MealIdeasJobRef,
  type MealIdeasJobResult,
  type MealIdea,
} from "@/lib/meal-ideas-shared";
import { toast } from "sonner";

type Phase = "entry" | "working" | "review" | "empty" | "failed";

const MEALS: MealKey[] = ["breakfast", "lunch", "dinner", "snack"];
const MEAL_TEXT = (m: MealKey, isAr: boolean) =>
  isAr
    ? { breakfast: "الفطور", lunch: "الغداء", dinner: "العشاء", snack: "الوجبة الخفيفة" }[m]
    : { breakfast: "Breakfast", lunch: "Lunch", dinner: "Dinner", snack: "Snack" }[m];

/** The entry default: the meal period the local clock is in (a
 * deterministic, honest default — the member can always change it). */
function defaultMealKey(): MealKey {
  const h = new Date().getHours();
  if (h < 11) return "breakfast";
  if (h < 16) return "lunch";
  if (h < 21) return "dinner";
  return "snack";
}

/** A replace-flow search row (the diary's SearchResult shape, trimmed). */
type PickRow = {
  name: string;
  source: "local" | "catalog" | "openfoodfacts";
  slug?: string;
  catalogId?: string;
  per100g: { calories: number; protein: number; carbs: number; fat: number };
  micros?: Record<string, number>;
};

/** Translate the enqueue route's honest refusals for the failed phase. */
function refusalMessage(
  res: Response,
  body: { error?: string; errorEn?: string; code?: string } | null,
  isAr: boolean,
): string {
  if (body?.code === "disabled") {
    return isAr ? MEAL_IDEAS_LABELS.pausedAr : MEAL_IDEAS_LABELS.pausedEn;
  }
  const ar = body?.error ?? "";
  const en = body?.errorEn ?? body?.error ?? "";
  return (isAr && ar ? ar : en) || (isAr ? "تعذّر بدء التوليد" : "Could not start the generation");
}

export function MealIdeasPanel({
  open,
  onClose,
  isAr,
  profileId,
  date,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  isAr: boolean;
  profileId: string;
  date: string;
  onSaved: () => void;
}) {
  const [phase, setPhase] = useState<Phase>("entry");
  const [meal, setMeal] = useState<MealKey>(defaultMealKey);
  const [jobId, setJobId] = useState<string | null>(null);
  const [failMsg, setFailMsg] = useState<string | null>(null);
  const [upgrade, setUpgrade] = useState(false);
  const [recovery, setRecovery] = useState<MealIdeasJobRef | null>(null);

  // The HITL sheet state: the ideas + the SELECTED one's editable items.
  const [ideas, setIdeas] = useState<MealIdea[]>([]);
  const [remaining, setRemaining] = useState<MealIdeasJobResult["remaining"] | null>(null);
  const [computedFromQuestionnaire, setComputedFromQuestionnaire] = useState(false);
  const [selected, setSelected] = useState(0);
  const [gramsEdits, setGramsEdits] = useState<Record<number, string>>({});
  const [removed, setRemoved] = useState<Set<number>>(new Set());
  const [saving, setSaving] = useState(false);
  const [reviewed, setReviewed] = useState(false);

  // The replace flow (swap one item with a documented row — the same
  // sheet's law; every replacement keeps the grounding promise).
  const [replaceIdx, setReplaceIdx] = useState<number | null>(null);
  const [replaceQuery, setReplaceQuery] = useState("");
  const [replaceResults, setReplaceResults] = useState<PickRow[]>([]);
  const [replaceSearching, setReplaceSearching] = useState(false);

  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  /* ── The recovery sweep: on mount, look for unfinished/unsaved refs
   * (the PLAN-JOB-RECOVERY law — a closed tab must never cost the member
   * his finished result). One ref at a time; the banner is one click. */
  useEffect(() => {
    if (typeof window === "undefined") return;
    const refs = readMealIdeasJobRefs();
    if (refs.length === 0) return;
    const candidate = refs[0];
    fetch(`/api/ai/jobs?id=${encodeURIComponent(candidate.jobId)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((job: { status?: string } | null) => {
        if (!job) {
          writeMealIdeasJobRefs(refs.slice(1));
          return;
        }
        if (job.status === "queued" || job.status === "processing" || job.status === "done") {
          setRecovery(candidate);
        } else {
          // failed → release the ref (the swap unit was honestly not consumed).
          writeMealIdeasJobRefs(refs.slice(1));
        }
      })
      .catch(() => {
        /* offline/probe failure — keep the ref, the next visit retries */
      });
  }, []);

  const stopPolling = useCallback(() => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }, []);

  const dropRef = useCallback((id: string) => {
    writeMealIdeasJobRefs(readMealIdeasJobRefs().filter((r) => r.jobId !== id));
  }, []);

  useEffect(() => () => stopPolling(), [stopPolling]);

  const resetEntry = useCallback(() => {
    stopPolling();
    setPhase("entry");
    setMeal(defaultMealKey());
    setJobId(null);
    setFailMsg(null);
    setUpgrade(false);
    setIdeas([]);
    setRemaining(null);
    setComputedFromQuestionnaire(false);
    setSelected(0);
    setGramsEdits({});
    setRemoved(new Set());
    setReviewed(false);
    setReplaceIdx(null);
    setReplaceQuery("");
    setReplaceResults([]);
  }, [stopPolling]);

  useEffect(() => {
    if (open) resetEntry();
  }, [open, resetEntry]);

  /* ── Poll (8s — the scan panels' cadence). ─────────────────────── */
  const startPolling = useCallback(
    (id: string) => {
      stopPolling();
      pollRef.current = setInterval(async () => {
        try {
          const res = await fetch(`/api/ai/jobs?id=${encodeURIComponent(id)}`);
          if (!res.ok) return;
          const job = (await res.json()) as {
            status?: string;
            result?: MealIdeasJobResult;
            error_message?: string | null;
          };
          if (job.status === "done" && job.result) {
            stopPolling();
            if (job.result.depleted || !job.result.ideas?.length) {
              setPhase("empty");
              return;
            }
            setIdeas(job.result.ideas);
            setRemaining(job.result.remaining ?? null);
            setComputedFromQuestionnaire(job.result.computedFromQuestionnaire === true);
            setGramsEdits(
              Object.fromEntries(
                job.result.ideas[0].items.map((it, i) => [i, String(Math.round(it.grams))]),
              ),
            );
            setPhase("review");
          } else if (job.status === "failed") {
            stopPolling();
            dropRef(id);
            setPhase("failed");
            setFailMsg(job.error_message ?? null);
          }
        } catch {
          /* transient network — the next tick retries */
        }
      }, 8_000);
    },
    [stopPolling, dropRef],
  );

  /* ── Submit: enqueue → poll. The SERVER owns every gate. ───────── */
  const submit = async () => {
    setPhase("working");
    setUpgrade(false);
    setFailMsg(null);
    try {
      const enqRes = await fetch("/api/ai/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "meal_ideas",
          payload: { logDate: date, mealKey: meal, lang: isAr ? "ar" : "en" },
        }),
      });
      const enq = (await enqRes.json().catch(() => null)) as {
        jobId?: string;
        depleted?: boolean;
        error?: string;
        errorEn?: string;
        code?: string;
        subscriptionRequired?: boolean;
      } | null;
      if (!enqRes.ok) {
        if (enq?.code === "no_targets" || enq?.subscriptionRequired) {
          setUpgrade(enq?.subscriptionRequired === true);
        }
        setPhase("failed");
        setFailMsg(refusalMessage(enqRes, enq, isAr));
        return;
      }
      // The honest depleted answer — a friendly 200, no job, no quota.
      if (enq?.depleted) {
        setPhase("empty");
        return;
      }
      if (!enq?.jobId) {
        throw new Error(isAr ? "تعذّر بدء التوليد" : "Could not start the generation");
      }
      setJobId(enq.jobId);
      writeMealIdeasJobRefs([
        { jobId: enq.jobId, createdAt: Date.now(), logDate: date, mealKey: meal },
        ...readMealIdeasJobRefs().filter((r) => r.jobId !== enq.jobId),
      ]);
      startPolling(enq.jobId);
    } catch (e) {
      setPhase("failed");
      setFailMsg(e instanceof Error ? e.message : String(e));
    }
  };

  /* ── The HITL totals (the diary's own math law). ───────────────── */
  const activeItems = useMemo(
    () =>
      (ideas[selected]?.items ?? [])
        .map((it, i) => ({ it, i }))
        .filter(({ i }) => !removed.has(i))
        .map(({ it, i }) => {
          const grams = Math.max(
            1,
            parseFloat(gramsEdits[i] ?? String(it.grams)) || it.grams,
          );
          return { it, i, grams };
        }),
    [ideas, selected, gramsEdits, removed],
  );

  const totals = useMemo(() => {
    return activeItems.reduce(
      (acc, { it, grams }) => {
        const snap: NutritionSnapshot = {
          calories: it.per100g.calories,
          protein: it.per100g.protein,
          carbs: it.per100g.carbs,
          fat: it.per100g.fat,
        };
        const m = macrosFromSnapshot(snap, grams);
        return {
          calories: acc.calories + m.calories,
          protein: acc.protein + m.protein,
          carbs: acc.carbs + m.carbs,
          fat: acc.fat + m.fat,
        };
      },
      { calories: 0, protein: 0, carbs: 0, fat: 0 },
    );
  }, [activeItems]);

  /* ── Pick an idea → reset the editable sheet (one idea is saved). ─ */
  const pickIdea = (idx: number) => {
    if (idx === selected) return;
    setSelected(idx);
    setGramsEdits(
      Object.fromEntries(
        (ideas[idx]?.items ?? []).map((it, i) => [i, String(Math.round(it.grams))]),
      ),
    );
    setRemoved(new Set());
    setReviewed(false);
    setReplaceIdx(null);
    setReplaceResults([]);
  };

  /* ── The replace flow: search the documented rows. ─────────────── */
  useEffect(() => {
    if (replaceIdx === null) return;
    const q = replaceQuery.trim();
    if (q.length < 2) {
      setReplaceResults([]);
      return;
    }
    setReplaceSearching(true);
    const t = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/food-search?q=${encodeURIComponent(q)}&lang=${isAr ? "ar" : "en"}&limit=8`,
        );
        const data = res.ok ? await res.json() : null;
        setReplaceResults((data?.results ?? []).slice(0, 8));
      } catch {
        setReplaceResults([]);
      } finally {
        setReplaceSearching(false);
      }
    }, 350);
    return () => clearTimeout(t);
  }, [replaceQuery, replaceIdx, isAr]);

  const applyReplace = (row: PickRow) => {
    if (replaceIdx === null) return;
    setIdeas((prev) =>
      prev.map((idea, k) =>
        k === selected
          ? {
              ...idea,
              items: idea.items.map((it, i) =>
                i === replaceIdx
                  ? {
                      ...it,
                      name: row.name,
                      per100g: {
                        calories: row.per100g.calories,
                        protein: row.per100g.protein,
                        carbs: row.per100g.carbs,
                        fat: row.per100g.fat,
                      },
                      micros: row.micros,
                      grounded: {
                        source: row.source === "catalog" ? "catalog" : "library",
                        id: row.catalogId ?? row.slug ?? row.name,
                        slug: row.slug,
                      },
                    }
                  : it,
              ),
            }
          : idea,
      ),
    );
    setReplaceIdx(null);
    setReplaceQuery("");
    setReplaceResults([]);
    setReviewed(false);
  };

  /* ── Confirm save (the plan's criterion 1 — the explicit confirm). ─ */
  const confirmSave = async () => {
    if (activeItems.length === 0) return;
    setSaving(true);
    try {
      await addLogs(
        activeItems.map(({ it, grams }) =>
          buildLogInsert({
            user_id: profileId,
            log_date: date,
            meal,
            name: it.name,
            name_ar: it.grounded.nameAr ?? (isAr ? it.name : null),
            source: it.grounded.source === "catalog" ? "catalog" : "library",
            source_id: it.grounded.id,
            grams,
            snapshot: {
              calories: it.per100g.calories,
              protein: it.per100g.protein,
              carbs: it.per100g.carbs,
              fat: it.per100g.fat,
              ...(typeof it.per100g.fiber === "number" && it.per100g.fiber > 0
                ? { fiber: it.per100g.fiber }
                : {}),
              ...(it.micros && Object.keys(it.micros).length
                ? { micros: it.micros }
                : {}),
            },
          }),
        ),
      );
      if (jobId) dropRef(jobId);
      toast.success(isAr ? "تم حفظ الوجبة بعد مراجعتك" : "Meal saved after your review");
      onSaved();
      onClose();
    } catch (e) {
      toast.error(isAr ? "تعذّر الحفظ — حاول مجددًا" : "Could not save — try again");
      console.error("[MealIdeasPanel] save failed:", e instanceof Error ? e.message : e);
    } finally {
      setSaving(false);
    }
  };

  /* ── The recovery open (one click). ─────────────────────────────── */
  const openRecovery = async () => {
    if (!recovery) return;
    setMeal(recovery.mealKey);
    setJobId(recovery.jobId);
    setPhase("working");
    try {
      const res = await fetch(`/api/ai/jobs?id=${encodeURIComponent(recovery.jobId)}`);
      const job = res.ok
        ? ((await res.json()) as {
            status?: string;
            result?: MealIdeasJobResult;
            error_message?: string | null;
          })
        : null;
      setRecovery(null);
      if (job?.status === "done" && job.result) {
        if (job.result.depleted || !job.result.ideas?.length) {
          setPhase("empty");
          return;
        }
        setIdeas(job.result.ideas);
        setRemaining(job.result.remaining ?? null);
        setComputedFromQuestionnaire(job.result.computedFromQuestionnaire === true);
        setGramsEdits(
          Object.fromEntries(
            job.result.ideas[0].items.map((it, i) => [i, String(Math.round(it.grams))]),
          ),
        );
        setPhase("review");
        return;
      }
      if (job?.status === "failed") {
        dropRef(recovery.jobId);
        setPhase("failed");
        setFailMsg(job.error_message ?? null);
        return;
      }
      setPhase("working");
      startPolling(recovery.jobId);
    } catch {
      setRecovery(null);
      setPhase("working");
      startPolling(recovery.jobId);
    }
  };

  const n1 = (v: number) => Math.round(v);

  /* ── Render ──────────────────────────────────────────────────────── */
  return (
    <>
      {/* The recovery card (PLAN-JOB-RECOVERY law) — only when closed. */}
      {!open && recovery && (
        <button
          onClick={() => void openRecovery()}
          className="mb-3 flex w-full items-center gap-2 rounded-2xl border border-[var(--edge)] bg-[var(--tint)] p-3 text-start text-sm transition-colors hover:bg-[var(--card)]"
        >
          <Sparkles className="h-4 w-4 shrink-0 text-[var(--muted-foreground)]" />
          <span className="flex-1">
            {isAr ? MEAL_IDEAS_LABELS.recoveryAr : MEAL_IDEAS_LABELS.recoveryEn}
          </span>
          <ChevronLeft className="h-4 w-4 shrink-0 text-[var(--muted-foreground)] rtl:rotate-180" />
        </button>
      )}

      <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
        <DialogContent className={phase === "review" ? "max-w-2xl" : "max-w-md"}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Lightbulb className="h-4 w-4" />
              {isAr ? MEAL_IDEAS_LABELS.featureAr : MEAL_IDEAS_LABELS.featureEn}
            </DialogTitle>
          </DialogHeader>

          {phase === "entry" ? (
            <div className="space-y-3">
              <p className="text-sm text-[var(--muted-foreground)]">
                {isAr ? MEAL_IDEAS_LABELS.explainerAr : MEAL_IDEAS_LABELS.explainerEn}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {MEALS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMeal(m)}
                    className={`rounded-full border px-3 py-1 text-xs transition-colors ${
                      meal === m
                        ? "border-transparent bg-[var(--foreground)] text-[var(--background)]"
                        : "border-[var(--edge)] text-[var(--muted-foreground)] hover:bg-[var(--tint)]"
                    }`}
                  >
                    {MEAL_TEXT(m, isAr)}
                  </button>
                ))}
              </div>
              <Button className="w-full" onClick={() => void submit()}>
                <Sparkles className="me-1 h-4 w-4" />
                {isAr ? "اقترح أفكارًا" : "Suggest ideas"}
              </Button>
              <p className="text-xs text-[var(--muted-foreground)]">
                {isAr
                  ? "تُخصم فكرة واحدة من حصة التبديلات الشهرية عند نجاح التوليد فقط."
                  : "One unit draws from your monthly swap quota — only on a successful generation."}
              </p>
            </div>
          ) : phase === "working" ? (
            <div className="space-y-3 py-6 text-center">
              <Loader2 className="mx-auto h-6 w-6 animate-spin text-[var(--muted-foreground)]" />
              <p className="text-sm">
                {isAr ? MEAL_IDEAS_LABELS.processingAr : MEAL_IDEAS_LABELS.processingEn}
              </p>
              <p className="text-xs text-[var(--muted-foreground)]">
                {isAr
                  ? "يمكنك إغلاق النافذة والعودة — النتيجة تُستعاد تلقائيًا ولا تُخصم حصتك إلا عند نجاح التوليد."
                  : "You can close this and come back — the result is recovered automatically, and your quota is only consumed on a successful generation."}
              </p>
            </div>
          ) : phase === "empty" ? (
            <div className="space-y-3">
              <p className="flex items-start gap-2 text-sm">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#1d5f4a]" />
                {isAr ? MEAL_IDEAS_LABELS.depletedAr : MEAL_IDEAS_LABELS.depletedEn}
              </p>
              <Button variant="outline" className="w-full" onClick={() => setPhase("entry")}>
                {isAr ? "فهمت" : "Got it"}
              </Button>
            </div>
          ) : phase === "failed" ? (
            <div className="space-y-3">
              {upgrade ? (
                <div className="rounded-2xl border border-[var(--edge)] bg-[var(--tint)] p-4 text-sm">
                  <p className="flex items-start gap-2">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
                    {failMsg ? failMsg.slice(0, 240) : isAr ? MEAL_IDEAS_LABELS.upgradeAr : MEAL_IDEAS_LABELS.upgradeEn}
                  </p>
                  <Button asChild className="mt-3" size="sm">
                    <Link href={isAr ? "/ar/memberships" : "/memberships"} onClick={onClose}>
                      {isAr ? "عرض العضويات" : "View memberships"}
                    </Link>
                  </Button>
                </div>
              ) : (
                <>
                  <p className="flex items-start gap-2 text-sm text-[#b4451c]">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    {failMsg ? failMsg.slice(0, 220) : isAr ? MEAL_IDEAS_LABELS.failedAr : MEAL_IDEAS_LABELS.failedEn}
                  </p>
                  <p className="text-xs text-[var(--muted-foreground)]">
                    {isAr ? MEAL_IDEAS_LABELS.failedAr : MEAL_IDEAS_LABELS.failedEn}
                  </p>
                </>
              )}
              <Button variant="outline" className="w-full" onClick={() => setPhase("entry")}>
                {isAr ? "محاولة أخرى" : "Try again"}
              </Button>
            </div>
          ) : (
            /* ── The HITL review sheet (criterion 1 — nothing saves
                without the member's explicit confirm) ─────────────── */
            <div className="space-y-3">
              <p className="rounded-xl bg-[var(--tint)] p-2.5 text-xs">
                {isAr ? MEAL_IDEAS_LABELS.reviewAr : MEAL_IDEAS_LABELS.reviewEn}
              </p>

              {/* The remaining-budget summary (the server's own math). */}
              {remaining && (
                <div className="rounded-2xl border border-[var(--edge)] bg-[var(--card)] p-3 text-xs">
                  <p className="font-medium">
                    {isAr ? MEAL_IDEAS_LABELS.remainingAr : MEAL_IDEAS_LABELS.remainingEn}
                    {computedFromQuestionnaire &&
                      ` — ${isAr ? MEAL_IDEAS_LABELS.computedFromQuestionnaireAr : MEAL_IDEAS_LABELS.computedFromQuestionnaireEn}`}
                  </p>
                  <p className="mt-1 text-[var(--muted-foreground)]">
                    {n1(remaining.calories)} {isAr ? "سعرة" : "kcal"} ·{" "}
                    {isAr ? "بروتين" : "P"} {n1(remaining.protein)} ·{" "}
                    {isAr ? "كارب" : "C"} {n1(remaining.carbs)} ·{" "}
                    {isAr ? "دهون" : "F"} {n1(remaining.fat)}
                  </p>
                </div>
              )}

              {/* The idea cards — pick ONE (they are alternatives). */}
              <div className="space-y-2">
                {ideas.map((idea, k) => (
                  <button
                    key={`${k}-${idea.name}`}
                    type="button"
                    onClick={() => pickIdea(k)}
                    className={`flex w-full items-start gap-2 rounded-2xl border p-3 text-start transition-colors ${
                      k === selected
                        ? "border-transparent bg-[var(--tint)] ring-1 ring-[var(--chrome-edge)]"
                        : "border-[var(--edge)] hover:bg-[var(--tint)]"
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                        k === selected
                          ? "border-transparent bg-[var(--foreground)] text-[var(--background)]"
                          : "border-[var(--edge)]"
                      }`}
                    >
                      {k === selected && <Check className="h-3 w-3" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{idea.name}</span>
                      {idea.why && (
                        <span className="mt-0.5 block text-xs text-[var(--muted-foreground)]">
                          {idea.why}
                        </span>
                      )}
                      <span className="mt-0.5 block text-xs text-[var(--muted-foreground)]">
                        {idea.items.length} {isAr ? "أصناف موثقة" : "documented items"}
                      </span>
                    </span>
                  </button>
                ))}
              </div>

              {/* The selected idea's editable items. */}
              <div className="max-h-[40vh] space-y-2 overflow-y-auto pe-1">
                {activeItems.map(({ it, i, grams }) => {
                  const snap: NutritionSnapshot = {
                    calories: it.per100g.calories,
                    protein: it.per100g.protein,
                    carbs: it.per100g.carbs,
                    fat: it.per100g.fat,
                  };
                  const m = macrosFromSnapshot(snap, grams);
                  return (
                    <div
                      key={i}
                      className="rounded-2xl border border-[var(--edge)] bg-[var(--card)] p-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">{it.name}</p>
                          <p className="text-xs text-[var(--muted-foreground)]">
                            {mealIdeaItemBadge(it, isAr)}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setReplaceIdx(replaceIdx === i ? null : i)}
                            title={isAr ? MEAL_IDEAS_LABELS.replaceAr : MEAL_IDEAS_LABELS.replaceEn}
                            className="rounded-lg p-1.5 text-[var(--muted-foreground)] transition-colors hover:bg-[var(--tint)] hover:text-[var(--foreground)]"
                          >
                            <Repeat2 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setRemoved((prev) => new Set(prev).add(i))}
                            title={isAr ? MEAL_IDEAS_LABELS.removeAr : MEAL_IDEAS_LABELS.removeEn}
                            className="rounded-lg p-1.5 text-[var(--muted-foreground)] transition-colors hover:bg-[var(--tint)] hover:text-[#b4451c]"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[var(--muted-foreground)]">
                        <Input
                          value={gramsEdits[i] ?? String(grams)}
                          onChange={(e) =>
                            setGramsEdits((prev) => ({ ...prev, [i]: e.target.value }))
                          }
                          inputMode="numeric"
                          className="h-8 w-20 text-xs"
                        />
                        <span>{isAr ? "جرام" : "g"}</span>
                        <span className="ms-auto">
                          {n1(m.calories)} {isAr ? "سعرة" : "kcal"} ·{" "}
                          {isAr ? "بروتين" : "P"} {n1(m.protein)} ·{" "}
                          {isAr ? "كارب" : "C"} {n1(m.carbs)} ·{" "}
                          {isAr ? "دهون" : "F"} {n1(m.fat)}
                        </span>
                      </div>

                      {replaceIdx === i && (
                        <div className="mt-2 space-y-1.5 rounded-xl bg-[var(--tint)] p-2">
                          <Input
                            value={replaceQuery}
                            onChange={(e) => setReplaceQuery(e.target.value)}
                            placeholder={isAr ? "ابحث عن صنف موثق…" : "Search a documented food…"}
                            className="h-8 text-xs"
                            autoFocus
                          />
                          {replaceSearching && (
                            <p className="flex items-center gap-1.5 text-xs text-[var(--muted-foreground)]">
                              <Loader2 className="h-3 w-3 animate-spin" />
                              {isAr ? "جارٍ البحث…" : "Searching…"}
                            </p>
                          )}
                          {replaceResults.map((row) => (
                            <button
                              key={`${row.source}-${row.catalogId ?? row.slug ?? row.name}`}
                              type="button"
                              onClick={() => applyReplace(row)}
                              className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-start text-xs transition-colors hover:bg-[var(--card)]"
                            >
                              <span className="min-w-0 flex-1 truncate">{row.name}</span>
                              <span className="shrink-0 text-[var(--muted-foreground)]">
                                {n1(row.per100g.calories)} kcal/100g
                              </span>
                            </button>
                          ))}
                          {replaceQuery.trim().length >= 2 && !replaceSearching && replaceResults.length === 0 && (
                            <p className="text-xs text-[var(--muted-foreground)]">
                              {isAr ? "لا نتائج — جرب اسمًا آخر" : "No results — try another name"}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-between rounded-2xl bg-[var(--tint)] p-3 text-sm">
                <span className="text-xs text-[var(--muted-foreground)]">
                  {MEAL_TEXT(meal, isAr)} · {activeItems.length} {isAr ? "صنفًا" : "items"}
                </span>
                <span className="font-medium">
                  {n1(totals.calories)} {isAr ? "سعرة" : "kcal"} ·{" "}
                  {isAr ? "بروتين" : "P"} {n1(totals.protein)} ·{" "}
                  {isAr ? "كارب" : "C"} {n1(totals.carbs)} ·{" "}
                  {isAr ? "دهون" : "F"} {n1(totals.fat)}
                </span>
              </div>

              {/* The explicit review checkbox + confirm (criterion 1). */}
              <label className="flex items-start gap-2 text-xs text-[var(--muted-foreground)]">
                <input
                  type="checkbox"
                  checked={reviewed}
                  onChange={(e) => setReviewed(e.target.checked)}
                  className="mt-0.5"
                />
                {isAr
                  ? "راجعت الأصناف والكميات وأؤكد حفظ هذه الفكرة في يوميتي."
                  : "I reviewed the items and amounts and confirm saving this idea to my diary."}
              </label>

              <DialogFooter>
                <Button variant="outline" onClick={onClose} disabled={saving}>
                  {isAr ? "لاحقًا" : "Later"}
                </Button>
                <Button
                  disabled={saving || !reviewed || activeItems.length === 0}
                  onClick={() => void confirmSave()}
                >
                  {saving && <Loader2 className="me-1 h-4 w-4 animate-spin" />}
                  {isAr ? MEAL_IDEAS_LABELS.saveAr : MEAL_IDEAS_LABELS.saveEn}
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
