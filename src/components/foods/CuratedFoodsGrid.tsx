"use client";

/**
 * CuratedFoodsGrid — FOODS-UNIFY-INPLACE-ADD (2026-12-11, owner order
 * «نفّذ مراجعة تصحيحية لتجربة إضافة الأطعمة» items 1+2+6): the curated
 * library's own tab (the ORIGINAL food library — /foods default tab) as
 * a client island carrying the SAME two in-place tool actions the
 * catalog tabs got in FOODS-IN-PLACE-ADD (2026-12-10):
 *   • «سجّله في يوميتك» / «Log it in your diary» — the INLINE diary
 *     panel (meal period + the DOCUMENTED serving + a live preview →
 *     addLog, the diary's own frozen-snapshot write path)
 *   • «ابنِ وجبة» / «Build a meal» — the INLINE meal panel (→ the
 *     planner's own localStorage draft).
 * NO navigation, NO drawer: the member stays in the library and adds
 * SEVERAL items in a row; after each add the panel's success state +
 * the SessionBasketBar offer BOTH review destinations.
 *
 * ARCHITECTURE (the bundle laws preserved):
 *   • The server (FoodsExplorer) stays the data source — this island
 *     receives ONLY the current page's 20 rows as props; the 8,162-food
 *     array NEVER reaches the browser bundle (the performance-audit
 *     law from 2026-09-05).
 *   • The card keeps its crawlable detail-page link (the card's name),
 *     so the grid's HTML still carries real food links for crawlers.
 *   • The panel's row comes from the ONE mapping module
 *     (curatedFoodToAddRow — foods-add-shared.ts): the same panel, the
 *     same write paths, the same review destinations as every other
 *     food surface.
 *
 * LAYOUT (the panel-needs-room law): the inline panel needs the row
 * width the catalog tabs already proved on mobile (single column
 * ≈350px on a 390px phone — the E2E-verified layout of the previous
 * fix). The grid therefore runs 1 column on mobile and 2/3 from sm/lg
 * up (≈296px/362px cards) instead of the old 2/3/4 columns — the cards
 * keep their content (bilingual names, the documented serving, the
 * per-100g macro quartet) and gain the actions row.
 */

import { useState } from "react";
import Link from "next/link";
import { Utensils, Pizza } from "lucide-react";
import { InPlaceAddPanel } from "@/components/foods/InPlaceAddPanel";
import { SessionBasketBar } from "@/components/foods/SessionBasketBar";
import { curatedFoodToAddRow } from "@/lib/foods-add-shared";
import { CATEGORY_LABELS, type Food } from "@/lib/foods-shared";

/** The script-aware direction of a display name — each name gets its OWN
 * dir so an Arabic name never inherits the Latin row's direction (and
 * vice versa). */
const dirOf = (s: string): "rtl" | "ltr" =>
  /[\u0600-\u06FF]/.test(s) ? "rtl" : "ltr";

export function CuratedFoodsGrid({
  foods,
  lang,
  base,
}: {
  /** The server's current page slice (20 rows — never the full array). */
  foods: Food[];
  lang: "en" | "ar";
  /** The tab's URL base ("/foods" | "/ar/foods"). */
  base: string;
}) {
  const isAr = lang === "ar";
  // One panel at a time by design (the focused in-place action — same
  // law as the catalog tabs); closing frees the member to open another
  // card's panel and keep adding.
  const [adding, setAdding] = useState<{
    key: string;
    mode: "diary" | "meal";
  } | null>(null);

  return (
    <>
      {/* The session basket bar — the library's live session ledger:
          after any in-place add (from ANY surface), the confirmed counts
          + the two review destinations sit above the results. */}
      <SessionBasketBar lang={lang} />

      {/* The cards — the curated tab's own grid, now with the actions. */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {foods.map((food) => {
          const key = food.slug;
          const addingThis = adding?.key === key ? adding : null;
          const primaryName = isAr ? food.nameAr : food.nameEn;
          const secondaryName = isAr ? food.nameEn : food.nameAr;
          return (
            <div key={key} className="card-hover group marble-card">
              {/* Content — the card's existing anatomy, unchanged. */}
              <div className="p-3">
                <span className="text-[10px] font-medium text-[var(--muted-foreground)]">
                  {isAr
                    ? CATEGORY_LABELS[food.category].ar
                    : CATEGORY_LABELS[food.category].en}
                </span>
                {/* CARD-BILINGUAL-LAW: the UI language's name is the
                    PRIMARY (a crawlable detail-page link), the other
                    language rides below it, each with its OWN dir. */}
                <h3
                  className="mt-1 text-sm font-semibold tracking-tight"
                  dir={dirOf(primaryName)}
                >
                  <Link
                    href={`${base}/${food.slug}`}
                    className="transition-colors hover:text-[#0071e3]"
                  >
                    {primaryName}
                  </Link>
                </h3>
                <p
                  className="mt-0.5 text-[11px] font-normal leading-snug text-[var(--muted-foreground)]"
                  dir={dirOf(secondaryName)}
                >
                  {secondaryName}
                </p>
                {/* The DOCUMENTED serving — visible on the card itself
                    (the serving law). Real data only. */}
                <p
                  className="mt-1.5 text-[10px] font-normal leading-snug text-[var(--muted-foreground)]"
                  dir={isAr ? "rtl" : "ltr"}
                >
                  {isAr
                    ? `${food.defaultServingAr} · ${food.defaultGrams} جم`
                    : `${food.defaultServingEn} · ${food.defaultGrams}g`}
                </p>
                {/* Macros per 100g — the page's own color convention
                    (kcal blue · protein green · carbs orange · fat red).
                    Real database values, nothing invented. */}
                <div className="mt-2 grid grid-cols-2 gap-1">
                  <div className="rounded bg-white px-1.5 py-1 text-center">
                    <p className="text-xs font-semibold leading-tight text-[#0071e3]">
                      {food.per100g.calories}
                    </p>
                    <p className="text-[9px] font-normal leading-tight text-[var(--muted-foreground)]">
                      {isAr ? "سعرة/100جم" : "kcal/100g"}
                    </p>
                  </div>
                  <div className="rounded bg-white px-1.5 py-1 text-center">
                    <p className="text-xs font-semibold leading-tight text-[#34c759]">
                      {isAr ? `${food.per100g.protein} جم` : `${food.per100g.protein}g`}
                    </p>
                    <p className="text-[9px] font-normal leading-tight text-[var(--muted-foreground)]">
                      {isAr ? "بروتين" : "Protein"}
                    </p>
                  </div>
                  <div className="rounded bg-white px-1.5 py-1 text-center">
                    <p className="text-xs font-semibold leading-tight text-[#ff9500]">
                      {isAr ? `${food.per100g.carbs} جم` : `${food.per100g.carbs}g`}
                    </p>
                    <p className="text-[9px] font-normal leading-tight text-[var(--muted-foreground)]">
                      {isAr ? "كربوهيدرات" : "Carbs"}
                    </p>
                  </div>
                  <div className="rounded bg-white px-1.5 py-1 text-center">
                    <p className="text-xs font-semibold leading-tight text-[#ff3b30]">
                      {isAr ? `${food.per100g.fat} جم` : `${food.per100g.fat}g`}
                    </p>
                    <p className="text-[9px] font-normal leading-tight text-[var(--muted-foreground)]">
                      {isAr ? "دهون" : "Fat"}
                    </p>
                  </div>
                </div>

                {/* Actions — the SAME two in-place tool buttons as the
                    catalog tabs (the unify law): a press opens the INLINE
                    panel inside the card — no navigation, no drawer. */}
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setAdding(
                        addingThis?.mode === "diary"
                          ? null
                          : { key, mode: "diary" },
                      )
                    }
                    aria-expanded={addingThis?.mode === "diary"}
                    title={
                      isAr
                        ? "أضِف هذا الصنف إلى يوميتك هنا — دون مغادرة المكتبة"
                        : "Add this food to your diary right here — without leaving the library"
                    }
                    className="inline-flex items-center gap-1 rounded-full bg-[var(--tint)] px-3 py-1.5 text-xs font-medium text-[var(--muted-foreground)] transition-colors hover:text-[var(--text)]"
                  >
                    <Utensils className="h-3.5 w-3.5" aria-hidden="true" />
                    {isAr ? "سجّله في يوميتك" : "Log it in your diary"}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setAdding(
                        addingThis?.mode === "meal" ? null : { key, mode: "meal" },
                      )
                    }
                    aria-expanded={addingThis?.mode === "meal"}
                    title={
                      isAr
                        ? "أضِف هذا الصنف إلى بناء الوجبة هنا — دون مغادرة المكتبة"
                        : "Add this food to your meal build right here — without leaving the library"
                    }
                    className="inline-flex items-center gap-1 rounded-full bg-[var(--tint)] px-3 py-1.5 text-xs font-medium text-[var(--muted-foreground)] transition-colors hover:text-[var(--text)]"
                  >
                    <Pizza className="h-3.5 w-3.5" aria-hidden="true" />
                    {isAr ? "ابنِ وجبة" : "Build a meal"}
                  </button>
                </div>

                {/* The INLINE add panel — the focused in-place action
                    (diary or meal mode), directly under the actions. */}
                {addingThis && (
                  <InPlaceAddPanel
                    row={curatedFoodToAddRow(food, lang)}
                    lang={lang}
                    mode={addingThis.mode}
                    onClose={() => setAdding(null)}
                    onAdded={() => {
                      /* The basket bar syncs through the basket event —
                         nothing to do here beyond keeping the panel
                         mounted for its success state. */
                    }}
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
