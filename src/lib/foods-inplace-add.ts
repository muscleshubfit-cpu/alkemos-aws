"use client";

// FOODS-IN-PLACE-ADD (2026-12-10, owner order «إصلاح تجربة إضافة الأطعمة» —
// items 3 + 4): the shared client leaf behind the food library's IN-PLACE
// add flow.
//
// THE LAWS THIS LEAF OWNS:
//   1. THE STAY-IN-THE-LIBRARY LAW — pressing «سجّله في يوميتك» or
//      «ابنِ وجبة» on a catalog row must add the item WITHOUT navigating
//      away, so the member can add SEVERAL items in a row (the owner's
//      item 3). The old ?add= deep links navigated to /diary (a compose
//      form) and /meal-planner — the library was lost after every single
//      add.
//   2. THE SAME-DATA-LAWS LAW — the in-place add writes through the SAME
//      data paths the two tools own: the diary add goes through
//      addLog(buildLogInsert(...)) (the frozen-snapshot law — values are
//      copied at logging time, macros computed from the copy), and the
//      meal add appends to the meal planner's OWN localStorage draft
//      (`mhe:meal-planner-draft`, the exact MealItem shape the planner
//      restores), so nothing is re-implemented and nothing can drift.
//   3. THE SESSION-BASKET LAW — every successful add lands in a
//      session-scoped basket (sessionStorage, so it survives the
//      library's full-page pagination but never pretends to be history)
//      and a custom event lets every mounted surface (the basket bar,
//      other rows' panels) re-read it live. The basket is the owner's
//      item 4: after adding, CLEAR options to review the diary or the
//      meal — without leaving until the member chooses to.
//   4. THE HONEST-FAILURE LAW — a failed write throws to the caller (the
//      panel shows the error); the basket only ever records CONFIRMED
//      adds, never optimistic ones (no phantom items, no lost items).
//
// Bundle law: this module is client-safe by construction — it touches
// only localStorage/sessionStorage + events. The Supabase diary write is
// NOT imported here; the panel dynamic-imports @/lib/data/food-logs on
// the member's press (the PHASE-182 law: public pages ship zero
// @supabase/ssr in first-load JS).

/** The basket entry — one CONFIRMED in-place add. */
export type BasketEntry = {
  /** The added food's display name (the row's primary name). */
  name: string;
  /** The gram quantity actually written. */
  grams: number;
  /** "diary" — logged to the member's food diary; "meal" — appended to
   * the meal-planner draft's first meal. */
  kind: "diary" | "meal";
  /** The diary meal period (diary adds only) — for the review copy. */
  meal?: string;
  /** ISO timestamp (recency ordering in the bar). */
  at: string;
};

const BASKET_KEY = "mhe:foods-basket";
export const BASKET_EVENT = "mhe:foods-basket-changed";

/** The meal-planner draft's own localStorage key (the planner page owns
 * the format — see src/app/(en)/meal-planner/page.tsx M43). */
const PLANNER_DRAFT_KEY = "mhe:meal-planner-draft";

/** The planner's MealItem shape (kept structurally identical so the
 * planner's restore path needs zero changes). */
export type PlannerMealItem = {
  id: string;
  name: string;
  source: "local" | "catalog" | "openfoodfacts";
  sourceId?: string | null;
  grams: number;
  per100g: { calories: number; protein: number; carbs: number; fat: number };
};

type PlannerDraft = {
  meals?: Array<{ id: string; name: string; items: PlannerMealItem[] }>;
  planTitle?: string;
};

const newId = () =>
  Math.random().toString(36).slice(2, 9) + Date.now().toString(36);

/* ── The session basket ────────────────────────────────────────────────── */

function readBasket(): BasketEntry[] {
  try {
    const raw = sessionStorage.getItem(BASKET_KEY);
    const parsed = raw ? (JSON.parse(raw) as BasketEntry[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeBasket(entries: BasketEntry[]) {
  try {
    // Session-scoped by design: the basket describes THIS library visit.
    // A hard cap keeps pathological sessions from growing without bound.
    sessionStorage.setItem(BASKET_KEY, JSON.stringify(entries.slice(-60)));
  } catch {}
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(BASKET_EVENT));
  }
}

/** Every confirmed add so far this session (oldest → newest). */
export function getBasket(): BasketEntry[] {
  return readBasket();
}

/** Record a CONFIRMED add (called only after the write succeeded). */
export function recordBasketAdd(entry: Omit<BasketEntry, "at">) {
  writeBasket([...readBasket(), { ...entry, at: new Date().toISOString() }]);
}

/** Clear the session basket (the bar's explicit dismiss). */
export function clearBasket() {
  writeBasket([]);
}

/* ── The meal-planner draft append ─────────────────────────────────────── */

export type DraftAddResult = {
  /** The meal the item landed in (existing first meal, or the one
   * created because the draft was empty/absent). */
  mealName: string;
  /** Items now in that meal (after the append). */
  itemCount: number;
};

/**
 * Append an item to the meal planner's draft (its FIRST meal — the same
 * target the planner's own ?add= deep link uses), creating the draft and
 * its first meal when absent. The first meal's name follows the planner's
 * own preset law ("الفطور" / "Breakfast" by UI language).
 *
 * A corrupted/legacy draft shape never blocks the add: unparseable or
 * meal-less drafts are replaced with a fresh first meal (the planner's
 * own restore path ignores them the same way).
 */
export function addToMealPlannerDraft(input: {
  name: string;
  source: "local" | "catalog" | "openfoodfacts";
  sourceId?: string | null;
  grams: number;
  per100g: { calories: number; protein: number; carbs: number; fat: number };
  isAr: boolean;
}): DraftAddResult {
  let draft: PlannerDraft = {};
  try {
    const raw = localStorage.getItem(PLANNER_DRAFT_KEY);
    if (raw) draft = JSON.parse(raw) as PlannerDraft;
  } catch {
    draft = {};
  }
  if (!Array.isArray(draft.meals)) draft.meals = [];

  let meal = draft.meals.find(
    (m) => m && typeof m === "object" && Array.isArray(m.items),
  );
  if (!meal) {
    meal = {
      id: newId(),
      name: input.isAr ? "الفطور" : "Breakfast",
      items: [],
    };
    draft.meals.unshift(meal);
  }

  meal.items.push({
    id: newId(),
    name: input.name,
    source: input.source,
    sourceId: input.sourceId ?? null,
    grams: input.grams,
    per100g: input.per100g,
  });

  try {
    localStorage.setItem(PLANNER_DRAFT_KEY, JSON.stringify(draft));
  } catch (e) {
    // The honest-failure law: a failed persist (quota/private mode) must
    // surface, never silently "succeed" — the caller shows the error and
    // the basket stays untouched.
    throw new Error(
      e instanceof Error ? e.message : "meal-planner draft write failed",
    );
  }
  return { mealName: meal.name, itemCount: meal.items.length };
}

/** Read-only peek at the draft's first meal (the panel's review copy). */
export function peekFirstMeal(): { name: string; itemCount: number } | null {
  try {
    const raw = localStorage.getItem(PLANNER_DRAFT_KEY);
    if (!raw) return null;
    const draft = JSON.parse(raw) as PlannerDraft;
    const meal = Array.isArray(draft?.meals)
      ? draft.meals.find((m) => m && Array.isArray(m.items))
      : null;
    if (!meal) return null;
    return { name: meal.name, itemCount: meal.items.length };
  } catch {
    return null;
  }
}
