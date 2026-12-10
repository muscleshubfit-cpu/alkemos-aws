"use client";

// WORKOUT-IN-PLACE-ADD — RESOURCES-UNIFY-INPLACE-USE (2026-12-11, owner
// order «نفّذ مرحلة التوسع الشامل لتجربة الإضافة والاستخدام داخل
// Alkemos»): the training-side twin of foods-inplace-add.ts — the shared
// client leaf behind the exercise library's IN-PLACE add flow.
//
// THE LAWS THIS LEAF OWNS (mirroring the foods leaf one-for-one):
//   1. THE STAY-IN-THE-LIBRARY LAW — pressing «أضف إلى خطة التمرين» on
//      an exercise row/detail, or «ابدأ هذا البرنامج» on a program
//      page, must write WITHOUT navigating away, so the member can add
//      SEVERAL exercises in a row. The workout planner's draft is the
//      destination; its review surface is /workout-planner.
//   2. THE SAME-DATA-LAWS LAW — the add appends to the workout
//      planner's OWN localStorage draft (`mhe:workout-planner-draft`,
//      the exact WorkoutDraft shape the planner page restores), so
//      nothing is re-implemented and nothing can drift.
//   3. THE SESSION-BASKET LAW — every confirmed add lands in the SAME
//      session basket as the food adds (mhe:foods-basket, kind
//      "workout" — the bar renders one unified review surface across
//      BOTH libraries).
//   4. THE HONEST-FAILURE LAW — a failed write throws to the caller;
//      the basket records only CONFIRMED adds.
//   5. THE NO-FABRICATED-PRESCRIPTION LAW (the TOOL-SERVING-TRUTH
//      twin for training): the exercise LIBRARY documents no sets/reps
//      (that is each PROGRAM's own prescription) — a library add
//      requires the member to set sets/reps himself (the panel's ask);
//      a PROGRAM add freezes the program's DOCUMENTED sets/reps
//      verbatim. Nothing is ever defaulted into existence.
//
// Bundle law: client-safe by construction — localStorage only. The
// 868-exercise array never ships to the browser (the surfaces pass
// minimal display rows; search goes through /api/exercises-search).

/** One exercise inside a workout draft day — the shape the workout
 * planner page restores AND the save route persists (the app's
 * WorkoutExercise contract: name + sets + reps; exerciseSlug keeps the
 * library identity so the row can link back to its source). */
export type WorkoutDraftItem = {
  id: string;
  name: string;
  /** The exercise library slug (null only for hand-named rows the
   * planner itself may add). */
  exerciseSlug: string | null;
  sets: number;
  /** Free-form as the programs document it ("8-12", "30s", "AMRAP"). */
  reps: string;
};

export type WorkoutDraftDay = {
  id: string;
  name: string;
  items: WorkoutDraftItem[];
};

export type WorkoutDraft = {
  days?: WorkoutDraftDay[];
  planTitle?: string;
};

/** The workout planner's draft key (the planner page owns the format —
 * see src/app/(en)/workout-planner/page.tsx). */
const WORKOUT_DRAFT_KEY = "mhe:workout-planner-draft";

const newId = () =>
  Math.random().toString(36).slice(2, 9) + Date.now().toString(36);

function readDraft(): WorkoutDraft {
  try {
    const raw = localStorage.getItem(WORKOUT_DRAFT_KEY);
    const parsed = raw ? (JSON.parse(raw) as WorkoutDraft) : {};
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeDraft(draft: WorkoutDraft) {
  localStorage.setItem(WORKOUT_DRAFT_KEY, JSON.stringify(draft));
}

export type WorkoutAddResult = {
  /** The day the exercise landed in (existing first day, or the one
   * created because the draft was empty/absent). */
  dayName: string;
  /** Exercises now in that day (after the append). */
  itemCount: number;
};

/**
 * Append an exercise to the workout planner's draft (its FIRST day —
 * the same target the planner's own ?add= deep link uses), creating
 * the draft and its first day when absent. The first day's name
 * follows the planner's own preset law ("يوم 1" / "Day 1" by UI
 * language).
 *
 * A corrupted/legacy draft shape never blocks the add: unparseable or
 * day-less drafts get a fresh first day (the planner's own restore
 * path ignores them the same way). A failed persist THROWS (the
 * honest-failure law — the caller shows the error, the basket stays
 * untouched).
 */
export function addToWorkoutDraft(input: {
  name: string;
  exerciseSlug: string | null;
  sets: number;
  reps: string;
  isAr: boolean;
}): WorkoutAddResult {
  const draft = readDraft();
  if (!Array.isArray(draft.days)) draft.days = [];

  let day = draft.days.find(
    (d) => d && typeof d === "object" && Array.isArray(d.items),
  );
  if (!day) {
    day = {
      id: newId(),
      name: input.isAr ? "يوم 1" : "Day 1",
      items: [],
    };
    draft.days.unshift(day);
  }

  day.items.push({
    id: newId(),
    name: input.name,
    exerciseSlug: input.exerciseSlug,
    sets: input.sets,
    reps: input.reps,
  });

  writeDraft(draft);
  return { dayName: day.name, itemCount: day.items.length };
}

/** The structural input of the program merge (WorkoutProgram's days
 * minus the display-only fields — plain data, safe from server
 * components). */
export type ProgramDayInput = {
  name: string;
  isRest?: boolean;
  exercises: Array<{
    name: string;
    exerciseSlug: string;
    sets: number;
    reps: string;
  }>;
};

export type ProgramMergeResult = {
  /** Days now in the draft (after the merge). */
  dayCount: number;
  /** Exercises across the merged program days. */
  itemCount: number;
};

/**
 * Merge a whole ready-made program into the workout planner's draft —
 * APPENDED at the end, additive by design: any days the member already
 * built stay untouched (the no-lost-progress law), and the program
 * lands as its own named days with its DOCUMENTED sets/reps frozen
 * verbatim (the no-fabricated-prescription law — the library's ask
 * never applies here because the program IS the prescription).
 * Rest days ride along as empty days (their honest shape).
 */
export function mergeProgramIntoWorkoutDraft(
  days: ProgramDayInput[],
): ProgramMergeResult {
  const draft = readDraft();
  if (!Array.isArray(draft.days)) draft.days = [];

  let itemCount = 0;
  for (const day of days) {
    if (!day || !Array.isArray(day.exercises)) continue;
    draft.days.push({
      id: newId(),
      name: day.name,
      items: day.exercises.map((ex) => ({
        id: newId(),
        name: ex.name,
        exerciseSlug: ex.exerciseSlug,
        sets: ex.sets,
        reps: ex.reps,
      })),
    });
    itemCount += day.exercises.length;
  }

  writeDraft(draft);
  return { dayCount: draft.days.length, itemCount };
}

/** Read-only peek at the draft's first day (the panel's review copy). */
export function peekFirstDay(): { name: string; itemCount: number } | null {
  try {
    const draft = readDraft();
    const day = Array.isArray(draft?.days)
      ? draft.days.find((d) => d && Array.isArray(d.items))
      : null;
    if (!day) return null;
    return { name: day.name, itemCount: day.items.length };
  } catch {
    return null;
  }
}
