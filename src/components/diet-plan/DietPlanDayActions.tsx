"use client";

// DietPlanDayActions — RESOURCES-UNIFY-INPLACE-USE (2026-12-11, owner
// order «نفّذ مرحلة التوسع الشامل لتجربة الإضافة والاستخدام داخل
// Alkemos»): the ready-made diet-plan leaf's merge action — «أضف يوم
// الخطة إلى مخطط الوجبات» appends the page's OWN solved day (meals +
// items + grams + the matrix FOODS per100g values, mapped server-side)
// to the meal planner's draft, IN PLACE — no navigation, no re-entry.
//
// THE MERGE LAW (foods-inplace-add.ts mergeMealsIntoPlannerDraft): the
// day's meals are APPENDED at the end — anything the member already
// built stays untouched (the no-lost-progress law), and every merged
// item carries the "diet-plan" source with the leaf key as its
// sourceId (honest provenance).
//
// Everyone can merge (the meal planner + its draft are public — the
// meal-mode law; no account needed). The success state shows the
// review destination + the merged counts.

import { useState } from "react";
import Link from "next/link";
import { Loader2, Check, Pizza } from "lucide-react";
import { toast } from "sonner";
import {
  mergeMealsIntoPlannerDraft,
  recordBasketAdd,
  type MergeMealInput,
} from "@/lib/foods-inplace-add";

export function DietPlanDayActions({
  meals,
  lang,
  dayTitle,
}: {
  /** The solved day's meals, serialized server-side (names localized,
   * per100g from the matrix FOODS source values — nothing derived
   * client-side). */
  meals: MergeMealInput[];
  lang: "en" | "ar";
  /** The leaf's own day title (for the confirmation copy). */
  dayTitle: string;
}) {
  const isAr = lang === "ar";
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState<null | { mealCount: number; itemCount: number }>(null);
  const [error, setError] = useState<string | null>(null);

  const merge = () => {
    if (saving || done) return;
    setSaving(true);
    setError(null);
    try {
      const res = mergeMealsIntoPlannerDraft(meals);
      recordBasketAdd({
        kind: "meal",
        name: dayTitle,
      });
      setDone(res);
      toast.success(
        isAr
          ? `أُضيف «${dayTitle}» (${meals.length} وجبات) إلى مخطط الوجبات`
          : `Added "${dayTitle}" (${meals.length} meals) to the meal planner`,
      );
    } catch (e) {
      // Honest failure — shown, never swallowed.
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  const plannerBase = isAr ? "/ar/meal-planner" : "/meal-planner";

  return (
    <div
      className="rounded-2xl border border-[var(--edge)] bg-[var(--tint)] p-4"
      dir={isAr ? "rtl" : "ltr"}
    >
      {done ? (
        <div className="flex flex-col gap-3">
          <p className="flex items-center gap-2 text-sm font-medium text-[#1d5f4a]">
            <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
            {isAr
              ? `أُضيف «${dayTitle}» إلى مخطط الوجبات — ${meals.length} وجبات بـ${done.itemCount} صنفًا (أصنافك السابقة محفوظة كما هي)`
              : `Added "${dayTitle}" to the meal planner — ${meals.length} meals with ${done.itemCount} items (anything you had built stays untouched)`}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={plannerBase}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--text)] px-4 py-2 text-xs font-medium text-[var(--bg)] transition-opacity hover:opacity-90"
            >
              <Pizza className="h-3.5 w-3.5" aria-hidden="true" />
              {isAr ? "راجع الخطة وجهّزها" : "Review & finish the plan"}
            </Link>
            <button
              type="button"
              onClick={() => setDone(null)}
              className="inline-flex items-center gap-1 rounded-full px-3 py-2 text-xs font-medium text-[var(--muted-foreground)] transition-colors hover:text-[var(--text)]"
            >
              {isAr ? "إعادة الإضافة" : "Add it again"}
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <div>
            <p className="text-sm font-semibold">
              {isAr
                ? "استخدم هذا اليوم في خطتك"
                : "Use this day in your own plan"}
            </p>
            <p className="mt-1 text-xs font-normal leading-relaxed text-[var(--muted-foreground)]">
              {isAr
                ? "أضِف وجبات هذا اليوم بأصنافها وغراماتها وقيمها إلى مخطط الوجبات — دون مغادرة الصفحة ودون فقدان ما بنيته سابقًا — ثم عدّل الكميات كما تشاء."
                : "Add this day's meals with their items, grams and values to the meal planner — without leaving the page and without losing anything you already built — then adjust the amounts as you like."}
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
              onClick={merge}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--text)] px-5 py-2 text-xs font-medium text-[var(--bg)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {isAr ? "أضِف يوم الخطة إلى مخطط الوجبات" : "Add this day to the meal planner"}
            </button>
            <span className="text-[11px] text-[var(--muted-foreground)]">
              {isAr
                ? "ستبقى في الصفحة — راجع الخطة من الرابط بعد الإضافة."
                : "You'll stay on this page — review the plan from the link after adding."}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
