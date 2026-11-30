"use client";

// F2-د (Wave 4 item 1 — owner order 2026-11-30 «نفّذ البند التالي غير
// المنفذ حسب ترتيب الخطة المعتمدة في المستودع»): the nutrition-label
// OCR panel + the HITL review sheet — the member-facing half of the
// label-scan feature (the MealScanPanel precedent, «نفس خط F2-ج بمخطط
// مختلف»).
//
// FLOW (asynchronous by design — the ai_jobs queue):
//   capture → client compression (1024px, the existing image-compress
//   law) → upload (POST /api/upload, the SHARED transient meal-scans
//   bucket) → enqueue (POST /api/ai/jobs type=label_scan — the server
//   owns eligibility + the shared atomic image-scan budget door) →
//   poll (GET /api/ai/jobs?id=) → HITL review (edit the extracted
//   name/brand/barcode/serving/macros) → explicit confirm → save the
//   member's OWN custom food (food_custom — the F2-ب completion law)
//   → the diary's compose form opens prefilled for an immediate log.
//
// THE DEFENSES, CLIENT HALF (plan 04 §F2-د criteria): the sheet renders
// the server's Zod-validated + range-re-checked draft (units g/ml/
// serving printed + the per-100g basis labeled honestly — «مطبوع» vs
// «محسوب من الحصة»), the member edits EVERY value, and NOTHING saves
// without the explicit confirm button.
//
// F2-د REVIEW-FIXES (Phase 554 — owner order 2026-11-30 «أصلح العيبين
// اللذين كشفتهما المراجعة»): the member-edited values are themselves
// validated AFTER the edits and BEFORE the save (validateCustomSheetValues
// — the same bounds family the Zod schema applies to the extracted
// numbers: a typed 99,999 kcal or 300g protein dies HERE, named in both
// languages), and the member-reviewed FIBER now SAVES with the custom
// food (food_custom.fiber, migration 0140) and flows through to the
// diary's frozen daily snapshot (the compose form prefills it).
//
// RECOVERY (the PLAN-JOB-RECOVERY law): job refs persist in
// localStorage (24h TTL) — a dead tab never loses a finished scan the
// member already burned budget for; the panel surfaces a one-click
// recovery banner on the next diary visit.
//
// ELIGIBILITY SURFACE (D-3 بند 4, generalized): non-eligible members
// see an honest upgrade card that links to the memberships page — the
// feature is never hidden, never silently enabled.
//
// Bilingual (AR/EN — every string an isAr ternary, the DiaryView law).
// Zero mention of the source project anywhere (the fifth constraint).

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  FileText,
  Loader2,
  ImageIcon,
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
  buildCustomInsert,
  upsertCustomFood,
  normalizeBarcode,
} from "@/lib/data/food-custom";
// F2-د REVIEW-FIXES (Phase 554 — defect 1): the shared member-edited
// values law — validateCustomSheetValues gates EVERY nutritional value
// AFTER the member's edits and BEFORE the save (one pure law, the same
// bounds family the Zod schema applies to the extracted values).
import {
  validateCustomSheetValues,
  violationMessage,
} from "@/lib/custom-food-values";
import type { FoodCustom } from "@/lib/supabase/types";
import {
  LABEL_OCR_LABELS,
  LABEL_OCR_BUCKET,
  readLabelOcrJobRefs,
  writeLabelOcrJobRefs,
  type LabelOcrJobRef,
  type LabelOcrJobResult,
  type LabelOcrDraft,
  type LabelScanQuota,
} from "@/lib/label-ocr-shared";

type Phase = "capture" | "working" | "review" | "failed";

/** The editable sheet state — a plain string copy of the draft the
 *  member reviews field by field (grams-precision kept for display). */
type SheetDraft = {
  name: string;
  nameAr: string;
  brand: string;
  barcode: string;
  servingSize: string;
  servingUnit: "g" | "ml";
  calories: string;
  protein: string;
  carbs: string;
  fat: string;
  fiber: string;
  basis: "printed" | "derived";
};

/** Convert the server's validated draft into the editable sheet —
 *  every extracted value lands in the sheet for the member's review.
 *  554 round 2 (owner order «أصلح فقدان قيمة الألياف الصفرية»): an
 *  extracted fiber of EXACTLY 0 renders as "0" (an honest answer the
 *  member sees and confirms), NOT as a blank (the old truthiness test
 *  silently turned «الألياف 0جم» into "no fiber data"). Blank stays
 *  the honest rendering of an ABSENT fiber column (undefined ≠ 0).
 *  Exported for the round-2 canary (a pure function, no state). */
export function draftToSheet(draft: LabelOcrDraft): SheetDraft {
  return {
    name: draft.name ?? "",
    nameAr: draft.nameAr ?? "",
    brand: draft.brand ?? "",
    barcode: draft.barcode ?? "",
    servingSize: String(draft.serving?.size ?? 100),
    servingUnit: draft.serving?.unit ?? "g",
    calories: String(draft.per100g.calories ?? 0),
    protein: String(draft.per100g.protein ?? 0),
    carbs: String(draft.per100g.carbs ?? 0),
    fat: String(draft.per100g.fat ?? 0),
    fiber: draft.per100g.fiber != null ? String(draft.per100g.fiber) : "",
    basis: draft.basis,
  };
}

/** Translate the enqueue route's honest refusals for the failed phase. */
function refusalMessage(
  res: Response,
  body: { error?: string; errorEn?: string; code?: string } | null,
  isAr: boolean,
): string {
  if (body?.code === "disabled") {
    return isAr ? LABEL_OCR_LABELS.pausedAr : LABEL_OCR_LABELS.pausedEn;
  }
  const ar = body?.error ?? "";
  const en = body?.errorEn ?? body?.error ?? "";
  return (isAr && ar ? ar : en) || (isAr ? "تعذّر بدء القراءة" : "Could not start the reading");
}

/* F2-د REVIEW-FIXES (defect 1 — the review's finding): the old local
 * num() silently coerced ANY hostile edit (99,999 kcal, "abc", -5) to a
 * plain 0/positive number and the save accepted it — no bound ever ran
 * after the member's modification. The shared validation law replaces
 * it: the sheet's values are validated live (the confirm button refuses
 * while any violation stands, with the honest bilingual message), and
 * the record-building layer (buildCustomInsert) throws on the same law
 * as the belt-and-braces guard. */
const num = (v: string): number => {
  const n = parseFloat(v);
  return Number.isFinite(n) && n >= 0 ? n : 0;
};

export function LabelOcrPanel({
  open,
  onClose,
  isAr,
  profileId,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  isAr: boolean;
  profileId: string;
  /** Receives the SAVED custom row — the diary prefills its compose
   *  form for an immediate log (the barcode flow's completion law). */
  onSaved: (row: FoodCustom) => void;
}) {
  const [phase, setPhase] = useState<Phase>("capture");
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [workingLabel, setWorkingLabel] = useState("");
  const [jobId, setJobId] = useState<string | null>(null);
  const [failMsg, setFailMsg] = useState<string | null>(null);
  const [quota, setQuota] = useState<LabelScanQuota | null>(null);

  // The HITL sheet state (the editable copy of the extracted draft).
  const [sheet, setSheet] = useState<SheetDraft | null>(null);
  const [saving, setSaving] = useState(false);
  const [reviewed, setReviewed] = useState(false);

  // The recovery banner (never loses a finished scan).
  const [recovery, setRecovery] = useState<LabelOcrJobRef | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const stopPolling = useCallback(() => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }, []);

  const dropRef = useCallback((id: string) => {
    writeLabelOcrJobRefs(readLabelOcrJobRefs().filter((r) => r.jobId !== id));
  }, []);

  /* ── The recovery sweep: on mount, look for unfinished/unsaved refs
   * (the PLAN-JOB-RECOVERY law — a closed tab must never cost the member
   * his scan). One ref at a time; the banner is one click. ─────────── */
  useEffect(() => {
    if (typeof window === "undefined") return;
    const refs = readLabelOcrJobRefs();
    if (refs.length === 0) return;
    const candidate = refs[0];
    fetch(`/api/ai/jobs?id=${encodeURIComponent(candidate.jobId)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((job: { status?: string } | null) => {
        if (!job) {
          writeLabelOcrJobRefs(refs.slice(1));
          return;
        }
        if (job.status === "queued" || job.status === "processing" || job.status === "done") {
          setRecovery(candidate);
        } else {
          // failed → release the ref (the budget was honestly not consumed).
          writeLabelOcrJobRefs(refs.slice(1));
        }
      })
      .catch(() => {
        /* offline/probe failure — keep the ref, the next visit retries */
      });
  }, []);

  /* ── Quota preflight on open (never upload into a wall — the shared
   *  image-scan budget verdict, served under the labelScan key). ──── */
  useEffect(() => {
    if (!open) return;
    setQuota(null);
    fetch("/api/ai/quota")
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { labelScan?: LabelScanQuota } | null) => {
        if (data?.labelScan) setQuota(data.labelScan);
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
    setJobId(null);
    setFailMsg(null);
    setSheet(null);
    setReviewed(false);
  }, [stopPolling]);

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
            result?: LabelOcrJobResult;
            error_message?: string | null;
          };
          if (job.status === "done" && job.result?.draft) {
            stopPolling();
            setSheet(draftToSheet(job.result.draft));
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

  /* ── Capture: pick + compress (1024px — the existing law). ───────── */
  const onPickFile = async (f: File | null) => {
    if (!f) return;
    if (!f.type.startsWith("image/")) {
      toast.error(isAr ? "اختر صورة الملصق" : "Pick a label photo");
      return;
    }
    // Client compression FIRST (the image-compress pattern).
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
      form.append("bucket", LABEL_OCR_BUCKET);
      const upRes = await fetch("/api/upload", { method: "POST", body: form });
      if (!upRes.ok) {
        const data = (await upRes.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error ?? "upload failed");
      }
      const up = (await upRes.json()) as { path: string };
      setWorkingLabel(isAr ? LABEL_OCR_LABELS.processingAr : LABEL_OCR_LABELS.processingEn);
      const enqRes = await fetch("/api/ai/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "label_scan",
          payload: {
            storagePath: up.path,
            lang: isAr ? "ar" : "en",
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
        throw new Error(isAr ? "تعذّر بدء القراءة" : "Could not start the reading");
      }
      setJobId(enq.jobId);
      writeLabelOcrJobRefs([
        { jobId: enq.jobId, createdAt: Date.now() },
        ...readLabelOcrJobRefs().filter((r) => r.jobId !== enq.jobId),
      ]);
      startPolling(enq.jobId);
    } catch (e) {
      setPhase("failed");
      setFailMsg(e instanceof Error ? e.message : String(e));
    }
  };

  /* ── The recovery open (one click). ─────────────────────────────── */
  const openRecovery = async () => {
    if (!recovery) return;
    setJobId(recovery.jobId);
    setPhase("working");
    setWorkingLabel(isAr ? LABEL_OCR_LABELS.processingAr : LABEL_OCR_LABELS.processingEn);
    try {
      const res = await fetch(`/api/ai/jobs?id=${encodeURIComponent(recovery.jobId)}`);
      const job = res.ok
        ? ((await res.json()) as {
            status?: string;
            result?: LabelOcrJobResult;
            error_message?: string | null;
          })
        : null;
      setRecovery(null);
      if (job?.status === "done" && job.result?.draft) {
        setSheet(draftToSheet(job.result.draft));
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

  /* ── The live validation verdict (F2-د REVIEW-FIXES, defect 1): every
   *  nutritional value the member edited is checked against the shared
   *  bounds family — the confirm button refuses while ANY violation
   *  stands, and the honest bilingual message names it. This is the
   *  AFTER-edit/BEFORE-save gate the review demanded. ──────────────── */
  const violations = sheet ? validateCustomSheetValues(sheet) : [];

  /* ── Confirm save: the reviewed values become the member's OWN custom
   *  food (the F2-ب completion law — buildCustomInsert + upsert; the
   *  barcode rides the SHARED normalizeBarcode law when present). The
   *  member-edited values are re-validated HERE (defense in depth — the
   *  same pure law the disabled button already enforces), the FIBER the
   *  member reviewed/edited now SAVES with the custom food (defect 2),
   *  and buildCustomInsert's own guard is the last belt-and-braces. ── */
  const confirmSave = async () => {
    if (!sheet || !profileId) return;
    const errs = validateCustomSheetValues(sheet);
    if (errs.length > 0) {
      toast.error(violationMessage(errs[0], isAr));
      return;
    }
    setSaving(true);
    try {
      const barcode = normalizeBarcode(sheet.barcode);
      const row = await upsertCustomFood(
        buildCustomInsert({
          user_id: profileId,
          barcode,
          name: sheet.name,
          name_ar: sheet.nameAr || null,
          brand: sheet.brand || null,
          calories: num(sheet.calories),
          protein: num(sheet.protein),
          carbs: num(sheet.carbs),
          fat: num(sheet.fat),
          fiber: sheet.fiber.trim(),
        }),
      );
      if (jobId) dropRef(jobId);
      toast.success(isAr ? "تم حفظ الصنف بعد مراجعتك" : "Food saved after your review");
      onSaved(row);
      onClose();
    } catch (e) {
      toast.error(isAr ? "تعذّر الحفظ — حاول مجددًا" : "Could not save — try again");
      console.error("[LabelOcrPanel] save failed:", e instanceof Error ? e.message : e);
    } finally {
      setSaving(false);
    }
  };

  const set = (patch: Partial<SheetDraft>) =>
    setSheet((prev) => (prev ? { ...prev, ...patch } : prev));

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
            {isAr ? LABEL_OCR_LABELS.recoveryAr : LABEL_OCR_LABELS.recoveryEn}
          </span>
          <ChevronLeft className="h-4 w-4 shrink-0 text-[var(--muted-foreground)] rtl:rotate-180" />
        </button>
      )}

      <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
        <DialogContent className={phase === "review" ? "max-w-xl" : "max-w-md"}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              {isAr ? LABEL_OCR_LABELS.featureAr : LABEL_OCR_LABELS.featureEn}
            </DialogTitle>
          </DialogHeader>

          {/* ── The eligibility surface (D-3 بند 4 — upgrade, never hide) */}
          {quota && !quota.eligible ? (
            <div className="rounded-2xl border border-[var(--edge)] bg-[var(--tint)] p-4 text-sm">
              <p className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
                {isAr ? LABEL_OCR_LABELS.upgradeAr : LABEL_OCR_LABELS.upgradeEn}
              </p>
              <Button asChild className="mt-3" size="sm">
                <Link href={isAr ? "/ar/memberships" : "/memberships"} onClick={onClose}>
                  {isAr ? "عرض العضويات" : "View memberships"}
                </Link>
              </Button>
            </div>
          ) : phase === "capture" ? (
            <div className="space-y-3">
              {/* Quota line — the honest preflight (the shared budget). */}
              {quota && quota.eligible && (
                <p className="text-xs text-[var(--muted-foreground)]">
                  {isAr
                    ? `حصة المسح بالصور اليوم (وجبات وملصقات): ${quota.used}/${quota.limit} — تتجدد يوميًا`
                    : `Today's image-scan quota (meals and labels): ${quota.used}/${quota.limit} — renews daily`}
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
                   * the raw img is the honest tool for ephemeral object URLs. */
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={previewUrl}
                    alt={isAr ? "صورة الملصق" : "Label photo"}
                    className="max-h-48 w-auto rounded-xl object-contain"
                  />
                ) : (
                  <>
                    <ImageIcon className="h-6 w-6" />
                    {isAr
                      ? "التقط صورة لملصق التغذية أو اخترها من جهازك"
                      : "Take a photo of the nutrition label or pick one from your device"}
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

              <p className="text-xs text-[var(--muted-foreground)]">
                {isAr ? LABEL_OCR_LABELS.privacyAr : LABEL_OCR_LABELS.privacyEn}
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
                {isAr ? "اقرأ الملصق" : "Read the label"}
              </Button>
            </div>
          ) : phase === "working" ? (
            <div className="space-y-3 py-6 text-center">
              <Loader2 className="mx-auto h-6 w-6 animate-spin text-[var(--muted-foreground)]" />
              <p className="text-sm">{workingLabel}</p>
              <p className="text-xs text-[var(--muted-foreground)]">
                {isAr
                  ? "يمكنك إغلاق النافذة والعودة — النتيجة تُستعاد تلقائيًا ولا تُخصم حصتك إلا عند نجاح القراءة."
                  : "You can close this and come back — the result is recovered automatically, and your quota is only consumed on a successful read."}
              </p>
            </div>
          ) : phase === "failed" ? (
            <div className="space-y-3">
              <p className="flex items-start gap-2 text-sm text-[#b4451c]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                {failMsg ? failMsg.slice(0, 220) : isAr ? LABEL_OCR_LABELS.failedAr : LABEL_OCR_LABELS.failedEn}
              </p>
              <p className="text-xs text-[var(--muted-foreground)]">
                {isAr ? LABEL_OCR_LABELS.failedAr : LABEL_OCR_LABELS.failedEn}
              </p>
              <Button variant="outline" className="w-full" onClick={resetCapture}>
                {isAr ? "محاولة أخرى" : "Try again"}
              </Button>
            </div>
          ) : (
            /* ── The HITL review sheet — every extracted value is
                editable, nothing saves without the explicit confirm. ── */
            sheet && (
              <div className="space-y-3">
                <p className="rounded-xl bg-[var(--tint)] p-2.5 text-xs">
                  {isAr ? LABEL_OCR_LABELS.reviewAr : LABEL_OCR_LABELS.reviewEn}
                </p>

                {/* The basis line — the honesty label (printed vs derived). */}
                <p className="text-xs text-[var(--muted-foreground)]">
                  {sheet.basis === "printed"
                    ? isAr
                      ? LABEL_OCR_LABELS.printedAr
                      : LABEL_OCR_LABELS.printedEn
                    : isAr
                      ? LABEL_OCR_LABELS.derivedAr
                      : LABEL_OCR_LABELS.derivedEn}
                </p>

                <div className="max-h-[46vh] space-y-2 overflow-y-auto pe-1">
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <Input
                      value={sheet.name}
                      onChange={(e) => set({ name: e.target.value })}
                      maxLength={80}
                      placeholder={isAr ? "اسم الصنف (إنجليزي)" : "Food name (English)"}
                    />
                    <Input
                      value={sheet.nameAr}
                      onChange={(e) => set({ nameAr: e.target.value })}
                      maxLength={80}
                      placeholder={isAr ? "الاسم العربي (اختياري)" : "Arabic name (optional)"}
                    />
                    <Input
                      value={sheet.brand}
                      onChange={(e) => set({ brand: e.target.value })}
                      maxLength={60}
                      placeholder={isAr ? "العلامة التجارية (اختياري)" : "Brand (optional)"}
                    />
                    <Input
                      value={sheet.barcode}
                      onChange={(e) => set({ barcode: e.target.value })}
                      inputMode="numeric"
                      maxLength={14}
                      placeholder={isAr ? "الباركود (اختياري — 8-14 رقمًا)" : "Barcode (optional — 8-14 digits)"}
                    />
                  </div>

                  {/* The serving line (units g/ml — the plan's criterion 1). */}
                  <div className="flex items-center gap-2 rounded-2xl border border-[var(--edge)] bg-[var(--card)] p-3">
                    <span className="text-xs text-[var(--muted-foreground)]">
                      {isAr ? LABEL_OCR_LABELS.servingAr : LABEL_OCR_LABELS.servingEn}
                    </span>
                    <Input
                      value={sheet.servingSize}
                      onChange={(e) => set({ servingSize: e.target.value })}
                      inputMode="numeric"
                      className="h-8 w-24 text-xs"
                    />
                    <div className="flex gap-1">
                      {(["g", "ml"] as const).map((u) => (
                        <button
                          key={u}
                          type="button"
                          onClick={() => set({ servingUnit: u })}
                          className={`rounded-full border px-2.5 py-0.5 text-xs transition-colors ${
                            sheet.servingUnit === u
                              ? "border-transparent bg-[var(--foreground)] text-[var(--background)]"
                              : "border-[var(--edge)] text-[var(--muted-foreground)] hover:bg-[var(--tint)]"
                          }`}
                        >
                          {u}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* The per-100g macros (the editable truth the member
                      confirms — the food_custom contract). */}
                  <div className="grid grid-cols-2 gap-2 rounded-2xl border border-[var(--edge)] bg-[var(--card)] p-3 sm:grid-cols-3">
                    <label className="text-xs">
                      <span className="text-[var(--muted-foreground)]">
                        {isAr ? "سعرات / 100" : "kcal / 100"}
                      </span>
                      <Input
                        value={sheet.calories}
                        onChange={(e) => set({ calories: e.target.value })}
                        inputMode="decimal"
                        className="mt-1 h-8 text-xs"
                      />
                    </label>
                    <label className="text-xs">
                      <span className="text-[var(--muted-foreground)]">
                        {isAr ? "بروتين / 100غ" : "Protein g / 100"}
                      </span>
                      <Input
                        value={sheet.protein}
                        onChange={(e) => set({ protein: e.target.value })}
                        inputMode="decimal"
                        className="mt-1 h-8 text-xs"
                      />
                    </label>
                    <label className="text-xs">
                      <span className="text-[var(--muted-foreground)]">
                        {isAr ? "كارب / 100غ" : "Carbs g / 100"}
                      </span>
                      <Input
                        value={sheet.carbs}
                        onChange={(e) => set({ carbs: e.target.value })}
                        inputMode="decimal"
                        className="mt-1 h-8 text-xs"
                      />
                    </label>
                    <label className="text-xs">
                      <span className="text-[var(--muted-foreground)]">
                        {isAr ? "دهون / 100غ" : "Fat g / 100"}
                      </span>
                      <Input
                        value={sheet.fat}
                        onChange={(e) => set({ fat: e.target.value })}
                        inputMode="decimal"
                        className="mt-1 h-8 text-xs"
                      />
                    </label>
                    <label className="text-xs">
                      <span className="text-[var(--muted-foreground)]">
                        {isAr ? "ألياف / 100غ" : "Fiber g / 100"}
                      </span>
                      <Input
                        value={sheet.fiber}
                        onChange={(e) => set({ fiber: e.target.value })}
                        inputMode="decimal"
                        placeholder="—"
                        className="mt-1 h-8 text-xs"
                      />
                    </label>
                  </div>
                </div>

                {/* The honest validation hints (F2-د REVIEW-FIXES, defect
                    1): every disallowed edited value is named here, in
                    both languages, BEFORE the save — nothing out of
                    bounds is ever written. */}
                {violations.length > 0 && (
                  <ul className="space-y-1 rounded-2xl border border-[#b4451c]/40 bg-[#b4451c]/10 p-3 text-xs text-[#b4451c]">
                    {violations.map((v, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        {violationMessage(v, isAr)}
                      </li>
                    ))}
                  </ul>
                )}

                {/* The explicit review checkbox + confirm (the HITL law). */}
                <label className="flex items-start gap-2 text-xs text-[var(--muted-foreground)]">
                  <input
                    type="checkbox"
                    checked={reviewed}
                    onChange={(e) => setReviewed(e.target.checked)}
                    className="mt-0.5"
                  />
                  {isAr
                    ? "راجعت القيم المستخرجة من الملصق وأؤكد حفظها كصنف خاص بي."
                    : "I reviewed the values extracted from the label and confirm saving them as my own food."}
                </label>

                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={onClose} disabled={saving}>
                    {isAr ? "لاحقًا" : "Later"}
                  </Button>
                  {/* F2-د REVIEW-FIXES (defect 1): the confirm refuses
                      while ANY edited nutritional value is disallowed —
                      the save gate is live, not after-the-fact. */}
                  <Button
                    disabled={saving || !reviewed || !sheet.name.trim() || violations.length > 0}
                    onClick={() => void confirmSave()}
                  >
                    {saving && <Loader2 className="me-1 h-4 w-4 animate-spin" />}
                    {isAr ? LABEL_OCR_LABELS.saveAr : LABEL_OCR_LABELS.saveEn}
                  </Button>
                </div>
              </div>
            )
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
