"use client";

// ExerciseCard — RESOURCES-UNIFY-INPLACE-USE (2026-12-11, owner order
// «نفّذ مرحلة التوسع الشامل لتجربة الإضافة والاستخدام داخل Alkemos»):
// the exercise library's card as a CLIENT island — the SAME marble-card
// markup the server grid rendered before (visual parity byte-for-byte),
// plus the ONE in-place action the expansion adds: «أضف إلى خطة
// التمرين» opens ExerciseAddPanel INSIDE the card (no navigation, no
// drawer — the CuratedFoodsGrid law).
//
// BUNDLE LAW (the explorer's own law): the card receives a MINIMAL
// display row (slug + names + category/equipment/level + imageKey) —
// the full Exercise (instructions, tips, muscles) never crosses the
// server/client boundary for a card.

import { useState } from "react";
import Image from "next/image";
import { Dumbbell } from "lucide-react";
import { ImageWithFallback } from "@/components/ui/image-with-fallback";
import { ExerciseAddPanel } from "@/components/exercises/ExerciseAddPanel";
import {
  getExerciseImages,
  getFallbackSVG,
  getExerciseImageSrcSet,
} from "@/lib/exercise-images";
import {
  CATEGORY_LABELS,
  EQUIPMENT_LABELS,
  LEVEL_LABELS,
  type ExerciseCategory,
  type Equipment,
  type Level,
} from "@/lib/exercises-shared";

/** The minimal serializable row a card needs (built server-side). */
export type ExerciseCardRow = {
  slug: string;
  nameAr: string;
  nameEn: string;
  category: ExerciseCategory;
  equipment: Equipment;
  level: Level;
  imageKey: string;
};

export function ExerciseCard({
  exercise,
  lang,
  base,
}: {
  exercise: ExerciseCardRow;
  lang: "en" | "ar";
  /** The locale-aware library base ("/exercises" | "/ar/exercises"). */
  base: string;
}) {
  const isAr = lang === "ar";
  const imgUrls = getExerciseImages(exercise.imageKey);
  const [adding, setAdding] = useState(false);
  const name = isAr ? exercise.nameAr : exercise.nameEn;

  return (
    <div className="card-hover group overflow-hidden marble-card">
      {/* The card's link body — the whole visual card, exactly as
          before (the CuratedFoodsGrid structure: a linked card body +
          the actions row OUTSIDE the link, so the buttons never nest
          inside an anchor). */}
      <a href={`${base}/${exercise.slug}`} className="block">
        {/* Images — show both side by side */}
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-[var(--card)]">
          {imgUrls.length > 0 ? (
            <div className="grid h-full grid-cols-2 gap-0.5">
              {imgUrls.slice(0, 2).map((url, idx) => (
                <div key={idx} className="relative">
                  {/* P1-2 (PERFORMANCE-AUDIT-2026-11-08): prebuilt
                      responsive srcset (400w/200w) — cards display
                      ~175px per half; ~80% waste measured by the audit
                      is gone. */}
                  <ImageWithFallback
                    src={url}
                    alt={`${name} ${idx + 1}`}
                    fill
                    srcSet={getExerciseImageSrcSet(url)}
                    sizes="(max-width: 640px) 45vw, (max-width: 1024px) 22vw, 15vw"
                    className="object-contain"
                    fallbackSrc={getFallbackSVG(exercise.category)}
                  />
                </div>
              ))}
            </div>
          ) : (
            <Image
              src={getFallbackSVG(exercise.category)}
              alt={name}
              fill
              className="object-contain"
            />
          )}
        </div>
        {/* Content */}
        <div className="p-5">
          <div className="flex items-center gap-2">
            <span className="seal-chip">
              {isAr ? CATEGORY_LABELS[exercise.category].ar : CATEGORY_LABELS[exercise.category].en}
            </span>
            <span
              className="rounded-full px-2 py-0.5 text-[10px] font-medium"
              style={{
                backgroundColor: `${LEVEL_LABELS[exercise.level].color}15`,
                color: LEVEL_LABELS[exercise.level].color,
              }}
            >
              {isAr ? LEVEL_LABELS[exercise.level].ar : LEVEL_LABELS[exercise.level].en}
            </span>
          </div>
          {/* CARD-BILINGUAL-LAW (2026-12-10, owner order «تصميم بطاقات
              العناصر»): the UI language's name is the primary; the
              other language rides below, smaller but readable, each
              with its own dir — the same law as the food cards. */}
          <h3
            className="mt-2 text-lg font-semibold tracking-tight"
            dir={isAr ? "rtl" : "ltr"}
          >
            {name}
          </h3>
          <p
            className="mt-0.5 text-xs font-normal leading-snug text-[var(--muted-foreground)]"
            dir={isAr ? "ltr" : "rtl"}
          >
            {isAr ? exercise.nameEn : exercise.nameAr}
          </p>
          <p className="mt-1 text-xs font-normal text-[var(--muted-foreground)]">
            {isAr ? "المعدات: " : "Equipment: "}
            {isAr ? EQUIPMENT_LABELS[exercise.equipment].ar : EQUIPMENT_LABELS[exercise.equipment].en}
          </p>
          <p className="mt-3 chrome-text text-sm font-semibold">
            {isAr ? "اعرف أكثر ›" : "Learn more ›"}
          </p>
        </div>
      </a>

      {/* Actions — the in-place add (RESOURCES-UNIFY-INPLACE-USE): the
          SAME compact-chip pattern as the food cards. */}
      <div className="px-5 pb-5">
        <div className="flex flex-wrap items-center gap-2 border-t border-[var(--edge)] pt-3">
          <button
            type="button"
            onClick={() => setAdding((a) => !a)}
            aria-expanded={adding}
            title={
              isAr
                ? "أضِف هذا التمرين إلى خطة التمرين هنا — دون مغادرة المكتبة"
                : "Add this exercise to your workout plan right here — without leaving the library"
            }
            className="inline-flex items-center gap-1 rounded-full bg-[var(--tint)] px-3 py-1.5 text-xs font-medium text-[var(--muted-foreground)] transition-colors hover:text-[var(--text)]"
          >
            <Dumbbell className="h-3.5 w-3.5" aria-hidden="true" />
            {isAr ? "أضِف إلى خطة التمرين" : "Add to workout plan"}
          </button>
        </div>
        {/* The INLINE add panel — directly under the actions. */}
        {adding && (
          <ExerciseAddPanel
            name={name}
            exerciseSlug={exercise.slug}
            lang={lang}
            onClose={() => setAdding(false)}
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
}
