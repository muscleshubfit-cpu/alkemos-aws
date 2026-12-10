"use client";

// SessionBasketBar — FOODS-IN-PLACE-ADD (2026-12-10, owner order «إصلاح
// تجربة إضافة الأطعمة» item 4): the library's live session ledger. After
// ANY in-place add it appears above the results with the session's
// CONFIRMED counts and the two review destinations (the diary / the meal
// planner), so a member adding several items always sees — without
// leaving — what has landed where, and can jump to review when ready.
//
// Session-scoped by design (sessionStorage): it describes THIS library
// visit, never invents history. Updates arrive through the basket custom
// event (foods-inplace-add), so the bar, the rows and any other mounted
// surface stay in sync without a store library.

import { useEffect, useState } from "react";
import Link from "next/link";
import { Utensils, Pizza, X } from "lucide-react";
import {
  getBasket,
  clearBasket,
  BASKET_EVENT,
  type BasketEntry,
} from "@/lib/foods-inplace-add";

export function SessionBasketBar({ lang }: { lang: "en" | "ar" }) {
  const isAr = lang === "ar";
  const [entries, setEntries] = useState<BasketEntry[]>([]);

  // Read on mount + on every basket change (adds, clears — anywhere).
  useEffect(() => {
    const sync = () => setEntries(getBasket());
    sync();
    window.addEventListener(BASKET_EVENT, sync);
    return () => window.removeEventListener(BASKET_EVENT, sync);
  }, []);

  const diaryCount = entries.filter((e) => e.kind === "diary").length;
  const mealCount = entries.filter((e) => e.kind === "meal").length;
  if (diaryCount === 0 && mealCount === 0) return null;

  const last = entries[entries.length - 1];
  const plannerBase = isAr ? "/ar/meal-planner" : "/meal-planner";

  return (
    <div
      className="mt-4 rounded-2xl border border-[var(--edge)] bg-[var(--card)] p-3"
      dir={isAr ? "rtl" : "ltr"}
      role="status"
      aria-live="polite"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-medium text-[var(--text)]">
          {isAr ? "أضفت في هذه الجلسة: " : "Added this session: "}
          {diaryCount > 0 && (
            <span className="text-[var(--muted-foreground)]">
              {diaryCount} {isAr ? (diaryCount === 1 ? "صنف" : "أصناف") : (diaryCount === 1 ? "item" : "items")}{" "}
              {isAr ? "إلى اليومية" : "to the diary"}
            </span>
          )}
          {diaryCount > 0 && mealCount > 0 && " · "}
          {mealCount > 0 && (
            <span className="text-[var(--muted-foreground)]">
              {mealCount} {isAr ? (mealCount === 1 ? "صنف" : "أصناف") : (mealCount === 1 ? "item" : "items")}{" "}
              {isAr ? "إلى بناء الوجبة" : "to the meal"}
            </span>
          )}
          {last && (
            <span className="text-[var(--muted-foreground)]">
              {" — "}
              {isAr ? "آخرها «" : "last: \""}
              {last.name}
              {isAr ? "»" : "\""}
            </span>
          )}
        </p>
        <button
          type="button"
          onClick={() => clearBasket()}
          aria-label={isAr ? "إخفاء شريط الجلسة" : "Dismiss the session strip"}
          className="rounded-lg p-1 text-[var(--muted-foreground)] transition-colors hover:bg-[var(--tint)] hover:text-[var(--text)]"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
      {/* The owner's item 4: BOTH destinations, always one tap away. */}
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <Link
          href="/diary"
          className="inline-flex items-center gap-1.5 rounded-full bg-[var(--tint)] px-3.5 py-1.5 text-xs font-medium text-[var(--text)] ring-1 ring-[var(--edge)] transition-colors hover:bg-[var(--bg)]"
        >
          <Utensils className="h-3.5 w-3.5" aria-hidden="true" />
          {isAr ? "راجع الأطعمة في يوميتك" : "Review the foods in your diary"}
        </Link>
        <Link
          href={plannerBase}
          className="inline-flex items-center gap-1.5 rounded-full bg-[var(--tint)] px-3.5 py-1.5 text-xs font-medium text-[var(--text)] ring-1 ring-[var(--edge)] transition-colors hover:bg-[var(--bg)]"
        >
          <Pizza className="h-3.5 w-3.5" aria-hidden="true" />
          {isAr ? "راجع الوجبة وجهّزها" : "Review & prepare the meal"}
        </Link>
      </div>
    </div>
  );
}
