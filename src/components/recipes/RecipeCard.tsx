"use client";

// RECIPE-CARD — one bilingual recipe card, now a CLIENT island
// (RESOURCES-UNIFY-INPLACE-USE, owner order 2026-12-11 «نفّذ مرحلة
// التوسع الشامل لتجربة الإضافة والاستخدام داخل Alkemos»).
//
// The card keeps its EXACT previous markup (the marble-card +
// ImageWithFallback foods/blog card pattern — the whole visual card is
// the link, exactly as before); the expansion adds the actions row
// UNDER the linked card body (the CuratedFoodsGrid structure — buttons
// never nest inside the anchor): the SAME two in-place add buttons the
// food cards carry.
//
// THE HONEST LAZY-FETCH LAW: the listing summaries carry the computed
// per-serving facts (shown on the card) but NOT the serving weight —
// the add row needs it (per100g conversion + the documented-serving
// prefill). So the buttons lazy-fetch /api/recipes/add-row on press
// (one cached read — recipes-detail's unstable_cache underneath) and
// then open the SAME InPlaceAddPanel inline, under the card. A failed
// fetch is a VISIBLE toast, never a silent nothing.
//
// Facts shown are the COMPUTED per-serving values (never model output —
// the recipes-nutrition law), and the diet/cuisine badges are the
// closed taxonomy labels from recipes-shared.

import { useState } from "react";
import Link from "next/link";
import { Utensils, Pizza, Loader2 } from "lucide-react";
import { ImageWithFallback } from "@/components/ui/image-with-fallback";
import { InPlaceAddPanel } from "@/components/foods/InPlaceAddPanel";
import { fetchRecipeAddRow } from "@/components/recipes/RecipeAddActions";
import type { InPlaceAddRow } from "@/lib/foods-add-shared";
import type { RecipeSummary } from "@/lib/recipes-shared";
import { DIET_LABELS, CUISINE_LABELS } from "@/lib/recipes-shared";

export function RecipeCard({
  recipe,
  lang,
  priority = false,
}: {
  recipe: RecipeSummary;
  lang: "en" | "ar";
  priority?: boolean;
}) {
  const isAr = lang === "ar";
  const href = isAr ? `/ar/recipes/${recipe.slug}` : `/recipes/${recipe.slug}`;
  const totalMin = recipe.prepMinutes + recipe.cookMinutes;
  const cuisine = recipe.cuisines[0];
  const diet = recipe.diets[0];

  // The lazy add state — the row arrives on first press (the honest
  // lazy-fetch law); panel keeps its own success state after that.
  const [loadingMode, setLoadingMode] = useState<null | "diary" | "meal">(null);
  const [openMode, setOpenMode] = useState<null | "diary" | "meal">(null);
  const [row, setRow] = useState<InPlaceAddRow | null>(null);

  const press = async (mode: "diary" | "meal") => {
    if (loadingMode) return;
    // Toggle like the foods cards: pressing the open mode closes it.
    if (openMode === mode) {
      setOpenMode(null);
      return;
    }
    if (row) {
      setOpenMode(mode);
      return;
    }
    setLoadingMode(mode);
    const fetched = await fetchRecipeAddRow(recipe.slug, lang);
    setLoadingMode(null);
    if (!fetched) {
      const { toast } = await import("sonner");
      toast.error(
        isAr
          ? "تعذّر تجهيز الوصفة للإضافة — جرّب من صفحة الوصفة نفسها"
          : "Couldn't prepare the recipe for adding — try from the recipe's own page",
      );
      return;
    }
    setRow(fetched);
    setOpenMode(mode);
  };

  return (
    <div className="card-hover group marble-card overflow-hidden">
      <Link href={href} className="block">
        {recipe.imageUrl ? (
          <div className="relative aspect-[4/3] w-full overflow-hidden bg-[var(--tint)]">
            <ImageWithFallback
              src={recipe.imageUrl}
              alt={recipe.imageAlt ?? recipe.title}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 280px"
              className="object-cover transition-transform duration-300 group-hover:scale-105"
              {...(priority ? { priority: true } : {})}
            />
          </div>
        ) : null}

        <div className="p-3">
          {/* taxonomy line */}
          <span className="text-[10px] font-medium text-[var(--muted-foreground)]">
            {cuisine ? (isAr ? CUISINE_LABELS[cuisine].ar : CUISINE_LABELS[cuisine].en) : ""}
            {cuisine && diet ? " · " : ""}
            {diet ? (isAr ? DIET_LABELS[diet].ar : DIET_LABELS[diet].en) : ""}
          </span>

          <h3 className="mt-1 line-clamp-2 text-sm font-semibold tracking-tight" dir={isAr ? "rtl" : "ltr"}>
            {recipe.title}
          </h3>

          {/* CARD-BILINGUAL-LAW (2026-12-10): the pair's other-language title
              below the card's own — smaller but readable, its OWN dir so the
              two scripts never collide (the same law as the food/exercise
              cards). Absent = absent. */}
          {recipe.otherTitle && (
            <p
              className="mt-0.5 line-clamp-1 text-[11px] font-normal leading-snug text-[var(--muted-foreground)]"
              dir={isAr ? "ltr" : "rtl"}
            >
              {recipe.otherTitle}
            </p>
          )}

          {/* computed per-serving facts (kcal blue · protein green · carbs orange · fat red) */}
          <div className="mt-2 grid grid-cols-2 gap-1">
            <div className="rounded bg-white px-1.5 py-1 text-center">
              <p className="text-xs font-semibold leading-tight text-[#0071e3]">
                {recipe.caloriesPerServing.toLocaleString("en-US")}
              </p>
              <p className="text-[9px] font-normal leading-tight text-[var(--muted-foreground)]">
                {isAr ? "سعرة/حصة" : "kcal/serving"}
              </p>
            </div>
            <div className="rounded bg-white px-1.5 py-1 text-center">
              <p className="text-xs font-semibold leading-tight text-[#34c759]">
                {isAr ? `${recipe.proteinPerServing} جم` : `${recipe.proteinPerServing}g`}
              </p>
              <p className="text-[9px] font-normal leading-tight text-[var(--muted-foreground)]">
                {isAr ? "بروتين" : "Protein"}
              </p>
            </div>
            <div className="rounded bg-white px-1.5 py-1 text-center">
              <p className="text-xs font-semibold leading-tight text-[#ff9500]">
                {isAr ? `${recipe.carbsPerServing} جم` : `${recipe.carbsPerServing}g`}
              </p>
              <p className="text-[9px] font-normal leading-tight text-[var(--muted-foreground)]">
                {isAr ? "كربوهيدرات" : "Carbs"}
              </p>
            </div>
            <div className="rounded bg-white px-1.5 py-1 text-center">
              <p className="text-xs font-semibold leading-tight text-[#ff3b30]">
                {isAr ? `${recipe.fatPerServing} جم` : `${recipe.fatPerServing}g`}
              </p>
              <p className="text-[9px] font-normal leading-tight text-[var(--muted-foreground)]">
                {isAr ? "دهون" : "Fat"}
              </p>
            </div>
          </div>

          {/* time + servings line */}
          <p className="mt-2 text-[11px] font-normal text-[var(--muted-foreground)]">
            ⏱ {totalMin} {isAr ? "دقيقة" : "min"} ·{" "}
            {isAr
              ? recipe.servings === 1
                ? "حصة واحدة"
                : `${recipe.servings} حصص`
              : recipe.servings === 1
                ? "1 serving"
                : `${recipe.servings} servings`}
          </p>
        </div>
      </Link>

      {/* Actions — the SAME two in-place tool buttons as the food cards
          (the unify law); the row lazy-loads on first press (the honest
          lazy-fetch law — the listing summary carries no serving
          weight). */}
      <div className="px-3 pb-3">
        <div className="flex flex-wrap items-center gap-2 border-t border-[var(--edge)] pt-2.5">
          <button
            type="button"
            onClick={() => void press("diary")}
            aria-expanded={openMode === "diary"}
            disabled={loadingMode !== null}
            title={
              isAr
                ? "سجّل حصة من هذه الوصفة في يوميتك هنا — دون مغادرة القائمة"
                : "Log a serving of this recipe to your diary right here — without leaving the list"
            }
            className="inline-flex items-center gap-1 rounded-full bg-[var(--tint)] px-3 py-1.5 text-xs font-medium text-[var(--muted-foreground)] transition-colors hover:text-[var(--text)] disabled:opacity-60"
          >
            {loadingMode === "diary" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Utensils className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {isAr ? "سجّلها في يوميتك" : "Log it in your diary"}
          </button>
          <button
            type="button"
            onClick={() => void press("meal")}
            aria-expanded={openMode === "meal"}
            disabled={loadingMode !== null}
            title={
              isAr
                ? "أضِف حصة من هذه الوصفة إلى بناء الوجبة هنا — دون مغادرة القائمة"
                : "Add a serving of this recipe to your meal build right here — without leaving the list"
            }
            className="inline-flex items-center gap-1 rounded-full bg-[var(--tint)] px-3 py-1.5 text-xs font-medium text-[var(--muted-foreground)] transition-colors hover:text-[var(--text)] disabled:opacity-60"
          >
            {loadingMode === "meal" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Pizza className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {isAr ? "ابنِ وجبة" : "Build a meal"}
          </button>
        </div>
        {openMode && row && (
          <InPlaceAddPanel
            row={row}
            lang={lang}
            mode={openMode}
            origin="library"
            onClose={() => setOpenMode(null)}
            onAdded={() => {
              /* The basket event re-syncs any mounted bar; the panel
                 keeps its success state mounted. */
            }}
          />
        )}
      </div>
    </div>
  );
}
