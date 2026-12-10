"use client";

// InPlaceAddPanel — FOODS-IN-PLACE-ADD (2026-12-10) then
// FOODS-UNIFY-INPLACE-ADD (2026-12-11, owner order «نفّذ مراجعة تصحيحية
// لتجربة إضافة الأطعمة»): the INLINE add surface under a food row — now
// ONE panel for EVERY food surface (the curated tab's cards, the three
// library tabs, /foods/[slug], /foods/catalog/[id]) fed by the ONE
// mapping module (foods-add-shared.ts). NOT a dialog, NOT a drawer, NOT
// a navigation — the member stays on the page, adds several items in a
// row, and only then chooses where to review them.
//
// THE FLOW (per mode):
//   diary — meal-period chips + the gram amount (TOOL-SERVING-TRUTH: the
//     row's DOCUMENTED serving prefills it; a row that documents none
//     starts EMPTY with the honest ask — never a fabricated 100) + the
//     live macro preview (the row's per-100g × grams/100) → a single
//     press writes through addLog(buildLogInsert(...)) — the diary's own
//     frozen-snapshot path, dynamic-imported on press (PHASE-182: public
//     pages ship zero @supabase/ssr in first-load JS).
//   meal — the gram amount (same serving law) + preview → the append to
//     the meal planner's OWN localStorage draft (foods-inplace-add leaf).
//
// AFTER A CONFIRMED ADD (the owner's item 4): a clear success state with
// BOTH review destinations — «راجع يوميتك» and «ابنِ وجبة/راجع الوجبة» —
// plus the session basket counts, so continuing to add more items is the
// natural next action, not a detour.
//
// UNAUTHENTICATED MEMBERS (diary mode): the panel states the honest
// requirement and keeps the LEGACY deep link (/diary?add=catalog:<id> or
// ?add=library:<slug> — the row's own source decides) — the auth bounce
// already preserves the full URL through the login hop, so the item
// survives into the prefilled compose form (LOGIN-FLOW-REPAIR-2). Meal
// mode needs no account (the planner is a public tool with a local
// draft) — it works for everyone.
//
// Client-safe by construction: props in, localStorage + a dynamic import
// out. Zero static data-layer edges.

import { useMemo, useState } from "react";
import Link from "next/link";
import { Loader2, Check, Utensils, Pizza, LogIn, X } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/use-auth";
// TOOL-SERVING-TRUTH: the shared documented-serving resolver — the same
// law the diary compose form and the planner deep-link add use (absent
// means absent, never a fabricated 100).
import { documentedServingGrams } from "@/lib/nutrition-totals";
import {
  addToMealPlannerDraft,
  recordBasketAdd,
  peekFirstMeal,
} from "@/lib/foods-inplace-add";
// FOODS-UNIFY-INPLACE-ADD (2026-12-11): the ONE unified row every food
// source maps into (foods-add-shared.ts) — the panel is source-agnostic.
import type { InPlaceAddRow } from "@/lib/foods-add-shared";

/** The diary's meal periods — the SAME keys/labels DiaryView renders
 * (MEAL_META): one law, both surfaces. */
const DIARY_MEALS: Array<{ key: "breakfast" | "lunch" | "dinner" | "snack"; ar: string; en: string }> = [
  { key: "breakfast", ar: "الفطور", en: "Breakfast" },
  { key: "lunch", ar: "الغداء", en: "Lunch" },
  { key: "dinner", ar: "العشاء", en: "Dinner" },
  { key: "snack", ar: "سناك", en: "Snack" },
];

const n1 = (v: number) => Math.round(v * 10) / 10;

export function InPlaceAddPanel({
  row,
  lang,
  mode,
  origin = "library",
  onClose,
  onAdded,
}: {
  /** The unified add row (any food source — foods-add-shared.ts). */
  row: InPlaceAddRow;
  lang: "en" | "ar";
  /** Which tool the member pressed. */
  mode: "diary" | "meal";
  /** The surface the panel lives on — copy only ("library": the tabs'
   * rows; "detail": a food's detail page); the write paths are ONE. */
  origin?: "library" | "detail";
  onClose: () => void;
  /** Notifies the parent row (e.g. to refresh the basket bar). */
  onAdded?: () => void;
}) {
  const isAr = lang === "ar";
  const inLibrary = origin === "library";
  const { profile, loading: authLoading } = useAuth();

  // TOOL-SERVING-TRUTH: the prefill is the row's OWN documented serving
  // (weight first, else its documented household serving). Absent =
  // EMPTY + the honest ask (the exact diary compose law).
  const docGrams = useMemo(
    () =>
      documentedServingGrams({
        defaultGrams: row.defaultGrams,
        servingOptions: row.servingOptions,
      }),
    [row.defaultGrams, row.servingOptions],
  );
  const docServing = useMemo(() => {
    const s = row.servingOptions?.find((o) => o.id !== "g" && o.id !== "oz");
    return s ? { amount: s.defaultAmount, unit: s.unit, grams: s.grams } : null;
  }, [row.servingOptions]);

  const [gramsText, setGramsText] = useState(docGrams !== null ? String(docGrams) : "");
  const [meal, setMeal] = useState<"breakfast" | "lunch" | "dinner" | "snack">("breakfast");
  const [saving, setSaving] = useState(false);
  // Double-fire guard: one press = one add (the no-duplicates law).
  const [done, setDone] = useState<null | { grams: number; mealName?: string; itemCount?: number }>(null);
  const [error, setError] = useState<string | null>(null);

  const grams = parseFloat(gramsText);
  const gramsValid = Number.isFinite(grams) && grams > 0;

  // The live preview — the row's per-100g × grams/100 (the diary's own
  // macrosFromSnapshot math, shown before the press).
  const preview = useMemo(() => {
    if (!gramsValid) return null;
    const f = grams / 100;
    return {
      calories: Math.round(row.per100g.calories * f),
      protein: Math.round(row.per100g.protein * f * 10) / 10,
      carbs: Math.round(row.per100g.carbs * f * 10) / 10,
      fat: Math.round(row.per100g.fat * f * 10) / 10,
    };
  }, [gramsValid, grams, row.per100g]);

  const arabicName = row.nameAr ?? null;

  /* ── The diary add — the SAME write path the diary's compose form
        owns: addLog(buildLogInsert(...)) with the row's source/id,
        barcode, micros, fiber and sugar frozen into the snapshot. */
  const addDiary = async () => {
    if (!profile || !gramsValid || saving || done) return;
    setSaving(true);
    setError(null);
    try {
      // PHASE-182: the data layer loads ON THE PRESS — the public
      // library page never ships @supabase/ssr statically.
      const { addLog, buildLogInsert } = await import("@/lib/data/food-logs");
      const mealLabel = DIARY_MEALS.find((m) => m.key === meal)!;
      await addLog(
        buildLogInsert({
          user_id: profile.id,
          log_date: new Date().toISOString().slice(0, 10),
          meal,
          name: row.name,
          name_ar: arabicName,
          // The diary's own frozen-provenance law (0135 CHECK + 0147's
          // 'recipe' + pick()'s "local" -> "library"): the curated
          // library's rows freeze as "library"; the catalog's as
          // "catalog"; a published recipe's serving freezes as
          // "recipe" (RESOURCES-UNIFY-INPLACE-USE) — every other source
          // value passes through under its own name.
          source: row.source === "local" ? "library" : row.source,
          source_id: row.sourceId ?? null,
          barcode: row.barcode ?? null,
          grams,
          snapshot: {
            calories: row.per100g.calories,
            protein: row.per100g.protein,
            carbs: row.per100g.carbs,
            fat: row.per100g.fat,
            ...(typeof row.fiber === "number" && Number.isFinite(row.fiber)
              ? { fiber: row.fiber }
              : {}),
            // The curated core documents sugar per 100g — frozen like
            // fiber; absent means absent (never invented).
            ...(typeof row.sugar === "number" && Number.isFinite(row.sugar)
              ? { sugar: row.sugar }
              : {}),
            ...(row.micros && Object.keys(row.micros).length
              ? { micros: row.micros }
              : {}),
          },
        }),
      );
      recordBasketAdd({ kind: "diary", name: row.name, grams, meal: mealLabel.key });
      setDone({ grams });
      onAdded?.();
      toast.success(
        isAr
          ? `أُضيف «${row.name}» إلى ${mealLabel.ar}`
          : `Added "${row.name}" to ${mealLabel.en}`,
      );
    } catch (e) {
      // Honest failure — shown, never swallowed (the member pressed a
      // button; a silent nothing is the dishonest failure).
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  /* ── The meal add — the planner's OWN draft (localStorage), the exact
        MealItem shape its restore path reads. */
  const addMeal = () => {
    if (!gramsValid || saving || done) return;
    setSaving(true);
    setError(null);
    try {
      const res = addToMealPlannerDraft({
        name: row.name,
        // The planner's own MealItem shape ("local" | "catalog").
        source: row.source,
        sourceId: row.sourceId ?? null,
        grams,
        per100g: row.per100g,
        isAr,
      });
      recordBasketAdd({ kind: "meal", name: row.name, grams });
      setDone({ grams, mealName: res.mealName, itemCount: res.itemCount });
      onAdded?.();
      toast.success(
        isAr
          ? `أُضيف «${row.name}» إلى «${res.mealName}»`
          : `Added "${row.name}" to "${res.mealName}"`,
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  const mealAfter = done?.mealName ? peekFirstMeal() : null;
  const diaryHref = "/diary";
  const plannerBase = isAr ? "/ar/meal-planner" : "/meal-planner";

  return (
    <div
      className="mt-3 rounded-xl border border-[var(--edge)] bg-[var(--tint)] p-3"
      dir={isAr ? "rtl" : "ltr"}
    >
      {/* ── The success state — the owner's item 4: clear review options. */}
      {done ? (
        <div className="flex flex-col gap-3">
          <p className="flex items-center gap-2 text-sm font-medium text-[#1d5f4a]">
            <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
            {mode === "diary" ? (
              <>
                {isAr
                  ? `أُضيف «${row.name}» (${done.grams} جم) إلى ${DIARY_MEALS.find((m) => m.key === meal)!.ar} في يوميتك`
                  : `Added "${row.name}" (${done.grams}g) to ${DIARY_MEALS.find((m) => m.key === meal)!.en} in your diary`}
              </>
            ) : (
              <>
                {isAr
                  ? `أُضيف «${row.name}» (${done.grams} جم) إلى «${done.mealName}» في مخطط الوجبات${mealAfter ? ` (${mealAfter.itemCount} صنفًا)` : ""}`
                  : `Added "${row.name}" (${done.grams}g) to "${done.mealName}" in the meal planner${mealAfter ? ` (${mealAfter.itemCount} items)` : ""}`}
              </>
            )}
          </p>
          {/* The two review destinations — ALWAYS both (the owner's law),
              so the member decides where to go next, AFTER adding. */}
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={diaryHref}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--text)] px-4 py-2 text-xs font-medium text-[var(--bg)] transition-opacity hover:opacity-90"
            >
              <Utensils className="h-3.5 w-3.5" aria-hidden="true" />
              {isAr ? "راجع يوميتك" : "Review your diary"}
            </Link>
            <Link
              href={plannerBase}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--card)] px-4 py-2 text-xs font-medium text-[var(--text)] ring-1 ring-[var(--edge)] transition-colors hover:bg-[var(--bg)]"
            >
              <Pizza className="h-3.5 w-3.5" aria-hidden="true" />
              {isAr ? "راجع الوجبة وجهّزها" : "Review & finish the meal"}
            </Link>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1 rounded-full px-3 py-2 text-xs font-medium text-[var(--muted-foreground)] transition-colors hover:text-[var(--text)]"
            >
              {isAr
                ? inLibrary
                  ? "متابعة الإضافة من المكتبة"
                  : "إضافة أخرى لنفس الصنف"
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
              {mode === "diary"
                ? isAr
                  ? inLibrary
                    ? "أضِف إلى يوميتك — دون مغادرة المكتبة"
                    : "أضِف إلى يوميتك — دون مغادرة الصفحة"
                  : inLibrary
                    ? "Add to your diary — without leaving the library"
                    : "Add to your diary — without leaving the page"
                : isAr
                  ? inLibrary
                    ? "أضِف إلى بناء الوجبة — دون مغادرة المكتبة"
                    : "أضِف إلى بناء الوجبة — دون مغادرة الصفحة"
                  : inLibrary
                    ? "Add to your meal — without leaving the library"
                    : "Add to your meal — without leaving the page"}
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

          {/* The diary meal period — the diary's own four periods. */}
          {mode === "diary" && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-medium text-[var(--muted-foreground)]">
                {isAr ? "الوجبة:" : "Meal:"}
              </span>
              {DIARY_MEALS.map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setMeal(m.key)}
                  aria-pressed={meal === m.key}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition-all ${
                    meal === m.key
                      ? "bg-[var(--text)] text-[var(--bg)]"
                      : "bg-[var(--card)] text-[var(--muted-foreground)] ring-1 ring-[var(--edge)] hover:text-[var(--text)]"
                  }`}
                >
                  {isAr ? m.ar : m.en}
                </button>
              ))}
            </div>
          )}

          {/* The amount — TOOL-SERVING-TRUTH (documented prefill or the
              honest ask). */}
          <div className="flex flex-wrap items-end gap-2">
            <div className="w-32">
              <label
                htmlFor={`inplace-grams-${mode}-${row.sourceId ?? row.name}`}
                className="mb-1 block text-xs font-medium text-[var(--muted-foreground)]"
              >
                {isAr ? "الكمية (جرام)" : "Amount (grams)"}
              </label>
              <input
                id={`inplace-grams-${mode}-${row.sourceId ?? row.name}`}
                type="number"
                min={1}
                inputMode="decimal"
                value={gramsText}
                onChange={(e) => setGramsText(e.target.value)}
                disabled={saving}
                className="w-full rounded-lg border border-[var(--edge)] bg-[var(--card)] px-3 py-2 text-sm outline-none focus:border-[var(--chrome-edge)]"
              />
            </div>
            {docServing && (
              <p className="pb-2 text-[11px] text-[var(--muted-foreground)]">
                {isAr ? "حصة موثقة:" : "Documented serving:"}{" "}
                <span className="font-medium text-[var(--text)]">
                  {docServing.amount} {docServing.unit} = {docServing.grams}
                  {isAr ? " جم" : "g"}
                </span>
              </p>
            )}
          </div>
          {docGrams === null && !gramsText && (
            <p className="text-[11px] font-medium text-[#8a6116]">
              {isAr
                ? "المصدر لا يوثّق حصة — أدخل الكمية بالجرام"
                : "The source documents no serving — enter the amount in grams"}
            </p>
          )}

          {/* The live preview — per-100g × grams/100. */}
          {preview && (
            <p className="text-xs text-[var(--muted-foreground)]" dir={isAr ? "rtl" : "ltr"}>
              ≈{" "}
              <span className="font-semibold text-[var(--text)]">{preview.calories}</span>{" "}
              {isAr ? "سعرة" : "kcal"} ·{" "}
              <span className="font-semibold text-[#34c759]">{n1(preview.protein)}</span>{" "}
              {isAr ? "بروتين" : "protein"} ·{" "}
              <span className="font-semibold text-[#ff9500]">{n1(preview.carbs)}</span>{" "}
              {isAr ? "كارب" : "carbs"} ·{" "}
              <span className="font-semibold text-[#ff3b30]">{n1(preview.fat)}</span>{" "}
              {isAr ? "دهون" : "fat"}
            </p>
          )}

          {error && (
            <p className="text-xs font-medium text-[#b4451c]" role="alert">
              {isAr ? "تعذّرت الإضافة: " : "Couldn't add: "}
              {error}
            </p>
          )}

          {/* The action — or the honest login ask for anonymous diary adds. */}
          {mode === "meal" || profile ? (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => (mode === "diary" ? void addDiary() : addMeal())}
                disabled={!gramsValid || saving}
                className="inline-flex items-center gap-1.5 rounded-full bg-[var(--text)] px-5 py-2 text-xs font-medium text-[var(--bg)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {mode === "diary"
                  ? isAr
                    ? "أضِف إلى اليومية"
                    : "Add to diary"
                  : isAr
                    ? "أضِف إلى الوجبة"
                    : "Add to meal"}
              </button>
              <span className="text-[11px] text-[var(--muted-foreground)]">
                {isAr
                  ? inLibrary
                    ? "ستبقى في المكتبة — أضِف أصنافًا أخرى ثم راجعها من الشريط أعلى القائمة."
                    : "ستبقى في الصفحة — أضِف ما تشاء ثم راجعه من الروابط أعلاه."
                  : inLibrary
                    ? "You'll stay right here — add more items, then review them from the strip above the list."
                    : "You'll stay on this page — review it from the links above."}
              </span>
            </div>
          ) : authLoading ? (
            <p className="flex items-center gap-2 text-xs text-[var(--muted-foreground)]">
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              {isAr ? "جارٍ التحقق من جلستك…" : "Checking your session…"}
            </p>
          ) : (
            /* Anonymous member + diary add: the honest requirement + the
                preserved deep link (the auth bounce carries the item into
                the prefilled compose form after login). */
            <div className="flex flex-wrap items-center gap-2 rounded-lg bg-[var(--card)] p-2.5 ring-1 ring-[var(--edge)]">
              <p className="text-xs text-[var(--muted-foreground)]">
                {isAr
                  ? "تسجيل الأصناف في يوميتك يحتاج حسابًا مجانيًا — الصنف محفوظ في الرابط:"
                  : "Logging to your diary needs a free account — the item rides the link:"}
              </p>
              <Link
                href={
                  row.sourceId
                    ? `/auth?next=${encodeURIComponent(
                        `/diary?add=${row.source === "local" ? "library" : row.source}:${encodeURIComponent(row.sourceId)}`,
                      )}`
                    : "/auth?next=%2Fdiary"
                }
                className="inline-flex items-center gap-1.5 rounded-full bg-[var(--text)] px-4 py-1.5 text-xs font-medium text-[var(--bg)] transition-opacity hover:opacity-90"
              >
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                {isAr ? "سجّل الدخول وأضِفه" : "Sign in & add it"}
              </Link>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
