"use client";

// ExerciseAddPanel — RESOURCES-UNIFY-INPLACE-USE (2026-12-11, owner
// order «نفّذ مرحلة التوسع الشامل لتجربة الإضافة والاستخدام داخل
// Alkemos»): the training-side twin of InPlaceAddPanel — the INLINE add
// surface under an exercise row (the library's cards, a detail page).
// NOT a dialog, NOT a navigation — the member stays on the page, adds
// several exercises in a row, and only then chooses where to review.
//
// THE NO-FABRICATED-PRESCRIPTION LAW (the TOOL-SERVING-TRUTH twin for
// training): the exercise LIBRARY documents no sets/reps — that is
// each PROGRAM's own prescription. So the panel ASKS: sets + reps
// start EMPTY with neutral placeholders, and the add button stays
// disabled until the member sets both. Nothing is defaulted into
// existence (a program's documented sets/reps ride the program start
// button instead — ProgramDetailClient — and freeze verbatim).
//
// The write path: addToWorkoutDraft (workout-inplace-add.ts) — the
// workout planner's OWN localStorage draft, the exact shape its
// restore path reads. Everyone can add (the planner + draft are
// public — the meal-mode law; no account needed).
//
// AFTER A CONFIRMED ADD: a clear success state with the review
// destination («راجع خطة التمرين») plus the session basket count, so
// continuing to add more exercises is the natural next action.

import { useState } from "react";
import Link from "next/link";
import { Loader2, Check, Dumbbell, X } from "lucide-react";
import { toast } from "sonner";
import {
  addToWorkoutDraft,
  peekFirstDay,
} from "@/lib/workout-inplace-add";
import { recordBasketAdd } from "@/lib/foods-inplace-add";

export function ExerciseAddPanel({
  name,
  exerciseSlug,
  lang,
  origin = "library",
  onClose,
  onAdded,
}: {
  /** The exercise's display name (the UI language's name). */
  name: string;
  /** The exercise library slug (rides the draft for the source link). */
  exerciseSlug: string | null;
  lang: "en" | "ar";
  /** The surface the panel lives on — copy only. */
  origin?: "library" | "detail";
  onClose: () => void;
  /** Notifies the parent row (e.g. to refresh the basket bar). */
  onAdded?: () => void;
}) {
  const isAr = lang === "ar";
  const inLibrary = origin === "library";

  // The honest ask: EMPTY by default — the library documents no
  // prescription (the no-fabricated-prescription law).
  const [setsText, setSetsText] = useState("");
  const [repsText, setRepsText] = useState("");
  const [saving, setSaving] = useState(false);
  // Double-fire guard: one press = one add (the no-duplicates law).
  const [done, setDone] = useState<null | { dayName: string; itemCount: number }>(null);
  const [error, setError] = useState<string | null>(null);

  const sets = parseInt(setsText, 10);
  const setsValid = Number.isFinite(sets) && sets > 0 && sets <= 99;
  const reps = repsText.trim();
  const repsValid = reps.length > 0 && reps.length <= 12;

  const addExercise = () => {
    if (!setsValid || !repsValid || saving || done) return;
    setSaving(true);
    setError(null);
    try {
      const res = addToWorkoutDraft({
        name,
        exerciseSlug,
        sets,
        reps,
        isAr,
      });
      recordBasketAdd({
        kind: "workout",
        name,
        detail: `${sets}×${reps}`,
      });
      setDone({ dayName: res.dayName, itemCount: res.itemCount });
      onAdded?.();
      toast.success(
        isAr
          ? `أُضيف «${name}» (${sets}×${reps}) إلى «${res.dayName}» في مخطط التمارين`
          : `Added "${name}" (${sets}×${reps}) to "${res.dayName}" in the workout planner`,
      );
    } catch (e) {
      // Honest failure — shown, never swallowed.
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  const dayAfter = done ? peekFirstDay() : null;
  const workoutBase = isAr ? "/ar/workout-planner" : "/workout-planner";
  const inputId = exerciseSlug ?? name;

  return (
    <div
      className="mt-3 rounded-xl border border-[var(--edge)] bg-[var(--tint)] p-3"
      dir={isAr ? "rtl" : "ltr"}
    >
      {/* ── The success state — the review destination, always shown. */}
      {done ? (
        <div className="flex flex-col gap-3">
          <p className="flex items-center gap-2 text-sm font-medium text-[#1d5f4a]">
            <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
            {isAr
              ? `أُضيف «${name}» (${sets}×${reps}) إلى «${done.dayName}» في مخطط التمارين${dayAfter ? ` (${dayAfter.itemCount} تمرينًا)` : ""}`
              : `Added "${name}" (${sets}×${reps}) to "${done.dayName}" in the workout planner${dayAfter ? ` (${dayAfter.itemCount} exercises)` : ""}`}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={workoutBase}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--text)] px-4 py-2 text-xs font-medium text-[var(--bg)] transition-opacity hover:opacity-90"
            >
              <Dumbbell className="h-3.5 w-3.5" aria-hidden="true" />
              {isAr ? "راجع خطة التمرين وجهّزها" : "Review & finish the workout"}
            </Link>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1 rounded-full px-3 py-2 text-xs font-medium text-[var(--muted-foreground)] transition-colors hover:text-[var(--text)]"
            >
              {isAr
                ? inLibrary
                  ? "متابعة الإضافة من المكتبة"
                  : "إضافة أخرى لنفس التمرين"
                : inLibrary
                  ? "Keep adding from the library"
                  : "Add more of it"}
            </button>
          </div>
        </div>
      ) : (
        /* ── The compose state — inline, in the card, in the library. */
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-semibold">
              {isAr
                ? inLibrary
                  ? "أضِف إلى خطة التمرين — دون مغادرة المكتبة"
                  : "أضِف إلى خطة التمرين — دون مغادرة الصفحة"
                : inLibrary
                  ? "Add to your workout plan — without leaving the library"
                  : "Add to your workout plan — without leaving the page"}
            </p>
            <button
              type="button"
              onClick={onClose}
              aria-label={isAr ? "إغلاق" : "Close"}
              className="rounded-lg p-1 text-[var(--muted-foreground)] transition-colors hover:bg-[var(--card)] hover:text-[var(--text)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* The honest ask — sets/reps are the member's to set (the
              library documents no prescription). */}
          <div className="flex flex-wrap items-end gap-2">
            <div className="w-24">
              <label
                htmlFor={`exercise-sets-${inputId}`}
                className="mb-1 block text-xs font-medium text-[var(--muted-foreground)]"
              >
                {isAr ? "المجموعات" : "Sets"}
              </label>
              <input
                id={`exercise-sets-${inputId}`}
                type="number"
                min={1}
                max={99}
                inputMode="numeric"
                placeholder="3"
                value={setsText}
                onChange={(e) => setSetsText(e.target.value)}
                disabled={saving}
                className="w-full rounded-lg border border-[var(--edge)] bg-[var(--card)] px-3 py-2 text-sm outline-none focus:border-[var(--chrome-edge)]"
              />
            </div>
            <div className="w-32">
              <label
                htmlFor={`exercise-reps-${inputId}`}
                className="mb-1 block text-xs font-medium text-[var(--muted-foreground)]"
              >
                {isAr ? "التكرارات" : "Reps"}
              </label>
              <input
                id={`exercise-reps-${inputId}`}
                type="text"
                inputMode="text"
                maxLength={12}
                placeholder={isAr ? "8-12" : "8-12"}
                value={repsText}
                onChange={(e) => setRepsText(e.target.value)}
                disabled={saving}
                className="w-full rounded-lg border border-[var(--edge)] bg-[var(--card)] px-3 py-2 text-sm outline-none focus:border-[var(--chrome-edge)]"
              />
            </div>
            <p className="pb-2 text-[11px] text-[var(--muted-foreground)]">
              {isAr
                ? "المكتبة لا توصف مجموعات وتكرارات — حدّدها بنفسك (كل برنامج جاهز يوثّق وصفته الخاصة)"
                : "The library documents no sets/reps — set your own (each ready program carries its own prescription)"}
            </p>
          </div>

          {error && (
            <p className="text-xs font-medium text-[#b4451c]" role="alert">
              {isAr ? "تعذّرت الإضافة: " : "Couldn't add: "}
              {error}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={addExercise}
              disabled={!setsValid || !repsValid || saving}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--text)] px-5 py-2 text-xs font-medium text-[var(--bg)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {isAr ? "أضِف إلى خطة التمرين" : "Add to workout plan"}
            </button>
            <span className="text-[11px] text-[var(--muted-foreground)]">
              {isAr
                ? inLibrary
                  ? "ستبقى في المكتبة — أضِف تمارين أخرى ثم راجعها من الشريط أعلى القائمة."
                  : "ستبقى في الصفحة — أضِف ما تشاء ثم راجعه من الروابط أعلاه."
                : inLibrary
                  ? "You'll stay right here — add more exercises, then review them from the strip above the list."
                  : "You'll stay on this page — add what you want, then review it from the links above."}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
