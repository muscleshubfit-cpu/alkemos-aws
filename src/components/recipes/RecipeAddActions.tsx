"use client";

// RecipeAddActions — RESOURCES-UNIFY-INPLACE-USE (2026-12-11, owner
// order «نفّذ مرحلة التوسع الشامل لتجربة الإضافة والاستخدام داخل
// Alkemos»): the recipe detail page's in-place add actions — the SAME
// two buttons the food surfaces carry («سجّلها في يوميتك» diary +
// «ابنِ وجبة» meal), fed by the SAME InPlaceAddPanel through the SAME
// unified row (recipes-add-shared.ts maps the recipe's own documented
// per-serving values — nothing invented).
//
// The row arrives as a prop, mapped SERVER-side by the detail page
// (RecipeDetailView) — the panel never fetches on the detail surface.
// The CARD surfaces (RecipeCard) lazy-fetch the same row through
// /api/recipes/add-row on first press — the listing summaries honestly
// carry no serving weight.

import { useState } from "react";
import { Utensils, Pizza } from "lucide-react";
import { InPlaceAddPanel } from "@/components/foods/InPlaceAddPanel";
import type { InPlaceAddRow } from "@/lib/foods-add-shared";

export function RecipeAddActions({
  row,
  lang,
}: {
  row: InPlaceAddRow;
  lang: "en" | "ar";
}) {
  const isAr = lang === "ar";
  const [adding, setAdding] = useState<null | "diary" | "meal">(null);

  return (
    <div className="flex flex-col gap-2 print:hidden" dir={isAr ? "rtl" : "ltr"}>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setAdding(adding === "diary" ? null : "diary")}
          aria-expanded={adding === "diary"}
          title={
            isAr
              ? "سجّل حصة من هذه الوصفة في يوميتك هنا — دون مغادرة الصفحة"
              : "Log a serving of this recipe to your diary right here — without leaving the page"
          }
          className="inline-flex items-center gap-1 rounded-full bg-[var(--tint)] px-3 py-1.5 text-xs font-medium text-[var(--muted-foreground)] transition-colors hover:text-[var(--text)]"
        >
          <Utensils className="h-3.5 w-3.5" aria-hidden="true" />
          {isAr ? "سجّل حصة في يوميتك" : "Log a serving to your diary"}
        </button>
        <button
          type="button"
          onClick={() => setAdding(adding === "meal" ? null : "meal")}
          aria-expanded={adding === "meal"}
          title={
            isAr
              ? "أضِف حصة من هذه الوصفة إلى بناء الوجبة هنا — دون مغادرة الصفحة"
              : "Add a serving of this recipe to your meal build right here — without leaving the page"
          }
          className="inline-flex items-center gap-1 rounded-full bg-[var(--tint)] px-3 py-1.5 text-xs font-medium text-[var(--muted-foreground)] transition-colors hover:text-[var(--text)]"
        >
          <Pizza className="h-3.5 w-3.5" aria-hidden="true" />
          {isAr ? "أضِف إلى بناء الوجبة" : "Add to a meal"}
        </button>
      </div>
      {adding && (
        <InPlaceAddPanel
          row={row}
          lang={lang}
          mode={adding}
          origin="detail"
          onClose={() => setAdding(null)}
          onAdded={() => {
            /* The basket event re-syncs any mounted bar; the panel
               keeps its success state mounted. */
          }}
        />
      )}
    </div>
  );
}

/** The shared lazy row loader for the CARD surfaces (RecipeCard) —
 * fetches the unified add row for a listing slug on first press.
 * Returns null on any failure (the caller shows the honest toast). */
export async function fetchRecipeAddRow(
  slug: string,
  lang: "en" | "ar",
): Promise<InPlaceAddRow | null> {
  try {
    const res = await fetch(
      `/api/recipes/add-row?slug=${encodeURIComponent(slug)}&lang=${lang}`,
    );
    if (!res.ok) return null;
    const data = (await res.json()) as { row?: InPlaceAddRow };
    return data.row ?? null;
  } catch {
    return null;
  }
}
