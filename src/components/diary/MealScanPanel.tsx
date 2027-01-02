"use client";

// F2-ج (owner order 2026-11-30): the meal-photo scan panel + the HITL
// review sheet — the member-facing half of the meal-scan feature.
//
// FLOW (the whole feature is ASYNCHRONOUS by design — the ai_jobs queue):
//   capture → client compression (1024px, the existing image-compress
//   law) → upload (POST /api/upload, bucket meal-scans) → enqueue
//   (POST /api/ai/jobs type=meal_scan — the server owns eligibility +
//   the atomic quota door) → poll (GET /api/ai/jobs?id=) → HITL review
//   (edit grams / remove / swap-with-documented-food) → explicit confirm
//   → save to the diary (the food-logs snapshot law).
//
// THE THREE DEFENSES, CLIENT HALF (plan 04 §F2-ج): the sheet renders the
// server's Zod-validated + grounded items, the member edits grams and
// can swap ANY item with a documented library/catalog row, and NOTHING
// saves without the explicit confirm button (D-3 بند 5 — «لا يُسجَّل أي
// مسح وجبة إلا بعد مراجعة المستخدم… وتأكيده الصريح»).
//
// RECOVERY (the PLAN-JOB-RECOVERY law): job refs persist in
// localStorage (24h TTL) — a dead tab never loses a finished scan the
// member already burned quota for; the panel surfaces a one-click
// recovery banner on the next diary visit.
//
// ELIGIBILITY SURFACE (D-3 بند 4): non-eligible members see an honest
// upgrade card that links to the memberships page — the feature is
// never hidden, never silently enabled.
//
// Bilingual (AR/EN — every string an isAr ternary, the DiaryView law).
// Zero mention of the source project anywhere (the fifth constraint).

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Camera,
  Loader2,
  ImageIcon,
  Trash2,
  Repeat2,
  ShieldCheck,
  Sparkles,
  AlertTriangle,
  ChevronLeft,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { compressImageFile } from "@/lib/image-compress";
import {
  buildLogInsert,
  addLogs,
  macrosFromSnapshot,
  type MealKey,
  type NutritionSnapshot,
} from "@/lib/data/food-logs";
import {
  MEAL_SCAN_LABELS,
  MEAL_SCAN_BUCKET,
  readMealScanJobRefs,
  writeMealScanJobRefs,
  mealScanItemBadge,
  type MealScanJobRef,
  type MealScanJobResult,
  type MealScanResultItem,
  type MealScanQuota,
} from "@/lib/meal-scan-shared";

type Phase = "capture" | "working" | "review" | "failed";

const MEALS: MealKey[] = ["breakfast", "lunch", "dinner", "snack"];
// LABEL-ONLY (2027-01-02, phase 624 closure): the Arabic chip reads the MSA
// «الوجبة الخفيفة» the other diary label tables use (DiaryView · InPlaceAddPanel
// · meal-ideas · MealIdeasPanel). The internal contract is the MealKey
// ("snack") — unchanged — and the English label is untouched.
const MEAL_TEXT = (m: MealKey, isAr: boolean) =>
  isAr
    ? { breakfast: "الفطور", lunch: "الغداء", dinner: "العشاء", snack: "الوجبة الخفيفة" }[m]
    : { breakfast: "Breakfast", lunch: "Lunch", dinner: "Dinner", snack: "Snack" }[m];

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
    return isAr ? MEAL_SCAN_LABELS.pausedAr : MEAL_SCAN_LABELS.pausedEn;
  }
  const ar = body?.error ?? "";
  const en = body?.errorEn ?? body?.error ?? "";
  return (isAr && ar ? ar : en) || (isAr ? "تعذّر بدء التحليل" : "Could not start the analysis");
}

export function MealScanPanel({
  open,
  onClose,
  isAr,
  profileId,
  date,
  mealKey,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  isAr: boolean;
  profileId: string;
  date: string;
  mealKey: MealKey;
  onSaved: () => void;
}) {
  const [phase, setPhase] = useState<Phase>("capture");
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [meal, setMeal] = useState<MealKey>(mealKey);
  const [workingLabel, setWorkingLabel] = useState("");
  const [jobId, setJobId] = useState<string | null>(null);
  const [failMsg, setFailMsg] = useState<string | null>(null);
  const [quota, setQuota] = useState<MealScanQuota | null>(null);

  // The HITL sheet state: editable copies of the result items.
  const [items, setItems] = useState<MealScanResultItem[]>([]);
  const [gramsEdits, setGramsEdits] = useState<Record<number, string>>({});
  const [removed, setRemoved] = useState<Set<number>>(new Set());
  const [saving, setSaving] = useState(false);
  const [reviewed, setReviewed] = useState(false);

  // The replace flow (swap one item with a documented row).
  const [replaceIdx, setReplaceIdx] = useState<number | null>(null);
  const [replaceQuery, setReplaceQuery] = useState("");
  const [replaceResults, setReplaceResults] = useState<PickRow[]>([]);
  const [replaceSearching, setReplaceSearching] = useState(false);

  // The recovery banner (never loses a finished scan).
  const [recovery, setRecovery] = useState<MealScanJobRef | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const stopPolling = useCallback(() => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }, []);

  const dropRef = useCallback((id: string) => {
    writeMealScanJobRefs(readMealScanJobRefs().filter((r) => r.jobId !== id));
  }, []);

  /* ── The recovery sweep: on mount, look for unfinished/unsaved refs
   * (the PLAN-JOB-RECOVERY law — a closed tab must never cost the member
   * his scan). One ref at a time; the banner is one click. ─────────── */
  useEffect(() => {
    if (typeof window === "undefined") return;
    const refs = readMealScanJobRefs();
    if (refs.length === 0) return;
    const candidate = refs[0];
    fetch(`/api/ai/jobs?id=${encodeURIComponent(candidate.jobId)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((job: { status?: string } | null) => {
        if (!job) {
          writeMealScanJobRefs(refs.slice(1));
          return;
        }
        if (job.status === "queued" || job.status === "processing" || job.status === "done") {
          setRecovery(candidate);
        } else {
          // failed → release the ref (the quota was honestly not consumed).
          writeMealScanJobRefs(refs.slice(1));
        }
      })
      .catch(() => {
        /* offline/probe failure — keep the ref, the next visit retries */
      });
  }, []);

  /* ── Quota preflight on open (never upload into a wall). ─────────── */
  useEffect(() => {
    if (!open) return;
    setQuota(null);
    fetch("/api/ai/quota")
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { mealScan?: MealScanQuota } | null) => {
        if (data?.mealScan) setQuota(data.mealScan);
      })
      .catch(() => {
        /* meter unavailable — the enqueue route still enforces honestly */
      });
  }, [open]);

  const resetCapture = useCallback(() => {
    stopPolling();
    setPhase("capture");
    setFile(null);
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setNote("");
    setJobId(null);
    setFailMsg(null);
    setItems([]);
    setGramsEdits({});
    setRemoved(new Set());
    setReviewed(false);
    setReplaceIdx(null);
    setMeal(mealKey);
  }, [mealKey, stopPolling]);

  useEffect(() => {
    if (open) resetCapture();
  }, [open, resetCapture]);

  useEffect(() => () => stopPolling(), [stopPolling]);

  /* ── The poll loop: queued → done (open the HITL) | failed. ──────── */
  const startPolling = useCallback(
    (id: string) => {
      stopPolling();
      pollRef.current = setInterval(async () => {
        try {
          const res = await fetch(`/api/ai/jobs?id=${encodeURIComponent(id)}`);
          if (!res.ok) return;
          const job = (await res.json()) as {
            status?: string;
            result?: MealScanJobResult;
            error_message?: string | null;
          };
          if (job.status === "done" && job.result?.items) {
            stopPolling();
            setItems(job.result.items);
            setGramsEdits(
              Object.fromEntries(
                job.result.items.map((it, i) => [i, String(Math.round(it.grams))]),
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

  /* ── Capture: pick + compress (1024px — the source-proven size, via
   * the repo's own compressImageFile law). ─────────────────────────── */
  const onPickFile = async (f: File | null) => {
    if (!f) return;
    if (!f.type.startsWith("image/")) {
      toast.error(isAr ? "اختر صورة للوجبة" : "Pick a meal photo");
      return;
    }
    // Client compression FIRST (plan criterion 4 — the existing pattern).
    const compressed = await compressImageFile(f, { maxDim: 1024, quality: 0.8 });
    setFile(compressed);
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(compressed);
    });
  };

  /* ── Submit: upload → enqueue → poll. The SERVER owns every gate. ── */
  const submit = async () => {
    if (!file) return;
    setPhase("working");
    setWorkingLabel(isAr ? "جارٍ رفع الصورة…" : "Uploading the photo…");
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("bucket", MEAL_SCAN_BUCKET);
      const upRes = await fetch("/api/upload", { method: "POST", body: form });
      if (!upRes.ok) {
        const data = (await upRes.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error ?? "upload failed");
      }
      const up = (await upRes.json()) as { path: string };
      setWorkingLabel(isAr ? MEAL_SCAN_LABELS.processingAr : MEAL_SCAN_LABELS.processingEn);
      const enqRes = await fetch("/api/ai/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "meal_scan",
          payload: {
            storagePath: up.path,
            lang: isAr ? "ar" : "en",
            note: note.trim() || undefined,
            mealKey: meal,
            logDate: date,
          },
        }),
      });
      const enq = (await enqRes.json().catch(() => null)) as {
        jobId?: string;
        error?: string;
        errorEn?: string;
        code?: string;
      } | null;
      if (!enqRes.ok) {
        setPhase("failed");
        setFailMsg(refusalMessage(enqRes, enq, isAr));
        return;
      }
      if (!enq?.jobId) {
        throw new Error(isAr ? "تعذّر بدء التحليل" : "Could not start the analysis");
      }
      setJobId(enq.jobId);
      writeMealScanJobRefs([
        {
          jobId: enq.jobId,
          createdAt: Date.now(),
          logDate: date,
          mealKey: meal,
        },
        ...readMealScanJobRefs().filter((r) => r.jobId !== enq.jobId),
      ]);
      startPolling(enq.jobId);
    } catch (e) {
      setPhase("failed");
      setFailMsg(e instanceof Error ? e.message : String(e));
    }
  };

  /* ── The HITL totals (the diary's own math law). ─────────────────── */
  const activeItems = useMemo(
    () =>
      items
        .map((it, i) => ({ it, i }))
        .filter(({ i }) => !removed.has(i))
        .map(({ it, i }) => {
          const grams = Math.max(
            1,
            parseFloat(gramsEdits[i] ?? String(it.grams)) || it.grams,
          );
          return { it, i, grams };
        }),
    [items, gramsEdits, removed],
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

  /* ── The replace flow: search the documented rows. ───────────────── */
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
    setItems((prev) =>
      prev.map((it, i) =>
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
                source:
                  row.source === "catalog" ? "catalog" : "library",
                id: row.catalogId ?? row.slug ?? row.name,
                slug: row.slug,
              },
              estimated: false,
            }
          : it,
      ),
    );
    setReplaceIdx(null);
    setReplaceQuery("");
    setReplaceResults([]);
    setReviewed(false);
  };

  /* ── Confirm save (D-3 بند 5 — the explicit confirm button). ─────── */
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
            name_ar: it.grounded?.nameAr ?? (isAr ? it.name : null),
            source: it.grounded
              ? it.grounded.source === "catalog"
                ? "catalog"
                : "library"
              : "manual",
            source_id: it.grounded?.id ?? null,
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
      console.error("[MealScanPanel] save failed:", e instanceof Error ? e.message : e);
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
    setWorkingLabel(isAr ? MEAL_SCAN_LABELS.processingAr : MEAL_SCAN_LABELS.processingEn);
    // A fresh fetch decides: done → straight into the HITL sheet.
    try {
      const res = await fetch(`/api/ai/jobs?id=${encodeURIComponent(recovery.jobId)}`);
      const job = res.ok
        ? ((await res.json()) as {
            status?: string;
            result?: MealScanJobResult;
            error_message?: string | null;
          })
        : null;
      setRecovery(null);
      if (job?.status === "done" && job.result?.items) {
        setItems(job.result.items);
        setGramsEdits(
          Object.fromEntries(
            job.result.items.map((it, i) => [i, String(Math.round(it.grams))]),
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
            {isAr ? MEAL_SCAN_LABELS.recoveryAr : MEAL_SCAN_LABELS.recoveryEn}
          </span>
          <ChevronLeft className="h-4 w-4 shrink-0 text-[var(--muted-foreground)] rtl:rotate-180" />
        </button>
      )}

      <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
        <DialogContent className={phase === "review" ? "max-w-2xl" : "max-w-md"}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Camera className="h-4 w-4" />
              {isAr ? MEAL_SCAN_LABELS.featureAr : MEAL_SCAN_LABELS.featureEn}
            </DialogTitle>
          </DialogHeader>

          {/* ── The eligibility surface (D-3 بند 4 — upgrade, never hide) */}
          {quota && !quota.eligible ? (
            <div className="rounded-2xl border border-[var(--edge)] bg-[var(--tint)] p-4 text-sm">
              <p className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
                {isAr ? MEAL_SCAN_LABELS.upgradeAr : MEAL_SCAN_LABELS.upgradeEn}
              </p>
              <Button asChild className="mt-3" size="sm">
                <Link href={isAr ? "/ar/memberships" : "/memberships"} onClick={onClose}>
                  {isAr ? "عرض العضويات" : "View memberships"}
                </Link>
              </Button>
            </div>
          ) : phase === "capture" ? (
            <div className="space-y-3">
              {/* Quota line — the honest preflight */}
              {quota && quota.eligible && (
                <p className="text-xs text-[var(--muted-foreground)]">
                  {isAr
                    ? `حصتك اليوم: ${quota.used}/${quota.limit} — تتجدد يوميًا`
                    : `Today's quota: ${quota.used}/${quota.limit} — renews daily`}
                  {quota.globalCap > 0 && quota.globalUsed >= quota.globalCap
                    ? isAr
                      ? " — السعة الشهرية للمنصة مكتملة"
                      : " — the platform's monthly capacity is full"
                    : ""}
                </p>
              )}

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex w-full flex-col items-center gap-2 rounded-2xl border border-dashed border-[var(--edge)] bg-[var(--card)] p-6 text-sm text-[var(--muted-foreground)] transition-colors hover:bg-[var(--tint)]"
              >
                {previewUrl ? (
                  /* A LOCAL blob preview of the member's just-picked photo —
                   * next/image is inapplicable to ephemeral object URLs (no
                   * remote pattern, no caching value); the raw img is the
                   * honest tool here. */
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={previewUrl}
                    alt={isAr ? "صورة الوجبة" : "Meal photo"}
                    className="max-h-48 w-auto rounded-xl object-contain"
                  />
                ) : (
                  <>
                    <ImageIcon className="h-6 w-6" />
                    {isAr
                      ? "التقط صورة للوجبة أو اخترها من جهازك"
                      : "Take a photo of your meal or pick one from your device"}
                  </>
                )}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={(e) => void onPickFile(e.target.files?.[0] ?? null)}
              />

              <Input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={400}
                placeholder={
                  isAr
                    ? "ملاحظة اختيارية (مثال: 2 ملعقة زيت — أرز أبيض)"
                    : "Optional note (e.g. 2 tbsp oil — white rice)"
                }
              />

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

              <p className="text-xs text-[var(--muted-foreground)]">
                {isAr ? MEAL_SCAN_LABELS.privacyAr : MEAL_SCAN_LABELS.privacyEn}
              </p>

              <Button
                className="w-full"
                disabled={
                  !file ||
                  (quota?.eligible === true &&
                    (quota.remaining <= 0 || quota.globalUsed >= quota.globalCap))
                }
                onClick={() => void submit()}
              >
                <Sparkles className="me-1 h-4 w-4" />
                {isAr ? "حلّل الصورة" : "Analyze the photo"}
              </Button>
            </div>
          ) : phase === "working" ? (
            <div className="space-y-3 py-6 text-center">
              <Loader2 className="mx-auto h-6 w-6 animate-spin text-[var(--muted-foreground)]" />
              <p className="text-sm">{workingLabel}</p>
              <p className="text-xs text-[var(--muted-foreground)]">
                {isAr
                  ? "يمكنك إغلاق النافذة والعودة — النتيجة تُستعاد تلقائيًا ولا تُخصم حصتك إلا عند نجاح التحليل."
                  : "You can close this and come back — the result is recovered automatically, and your quota is only consumed on a successful analysis."}
              </p>
            </div>
          ) : phase === "failed" ? (
            <div className="space-y-3">
              <p className="flex items-start gap-2 text-sm text-[#b4451c]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                {failMsg ? failMsg.slice(0, 220) : isAr ? MEAL_SCAN_LABELS.failedAr : MEAL_SCAN_LABELS.failedEn}
              </p>
              <p className="text-xs text-[var(--muted-foreground)]">
                {isAr ? MEAL_SCAN_LABELS.failedAr : MEAL_SCAN_LABELS.failedEn}
              </p>
              <Button variant="outline" className="w-full" onClick={resetCapture}>
                {isAr ? "محاولة أخرى" : "Try again"}
              </Button>
            </div>
          ) : (
            /* ── The HITL review sheet (defense #3 — nothing saves
                without the member's explicit confirm) ─────────────── */
            <div className="space-y-3">
              <p className="rounded-xl bg-[var(--tint)] p-2.5 text-xs">
                {isAr ? MEAL_SCAN_LABELS.reviewAr : MEAL_SCAN_LABELS.reviewEn}
              </p>

              <div className="max-h-[46vh] space-y-2 overflow-y-auto pe-1">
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
                          <p
                            className={`text-xs ${
                              it.estimated ? "text-[#b4451c]" : "text-[var(--muted-foreground)]"
                            }`}
                          >
                            {mealScanItemBadge(it, isAr)}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setReplaceIdx(replaceIdx === i ? null : i)}
                            title={isAr ? MEAL_SCAN_LABELS.replaceAr : MEAL_SCAN_LABELS.replaceEn}
                            className="rounded-lg p-1.5 text-[var(--muted-foreground)] transition-colors hover:bg-[var(--tint)] hover:text-[var(--foreground)]"
                          >
                            <Repeat2 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setRemoved((prev) => new Set(prev).add(i))}
                            title={isAr ? MEAL_SCAN_LABELS.removeAr : MEAL_SCAN_LABELS.removeEn}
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

              {/* D-3 بند 5: the explicit review checkbox + confirm */}
              <label className="flex items-start gap-2 text-xs text-[var(--muted-foreground)]">
                <input
                  type="checkbox"
                  checked={reviewed}
                  onChange={(e) => setReviewed(e.target.checked)}
                  className="mt-0.5"
                />
                {isAr
                  ? "راجعت الأصناف والكميات والتقديرات وأؤكد حفظها في يوميتي."
                  : "I reviewed the items, amounts and estimates and confirm saving them to my diary."}
              </label>

              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={onClose} disabled={saving}>
                  {isAr ? "لاحقًا" : "Later"}
                </Button>
                <Button
                  disabled={saving || !reviewed || activeItems.length === 0}
                  onClick={() => void confirmSave()}
                >
                  {saving && <Loader2 className="me-1 h-4 w-4 animate-spin" />}
                  {isAr ? MEAL_SCAN_LABELS.saveAr : MEAL_SCAN_LABELS.saveEn}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
