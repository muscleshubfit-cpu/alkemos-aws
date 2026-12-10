"use client";

import { useI18n, type Lang } from "@/lib/i18n";
import { useState } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { ShareButtons } from "@/components/ShareButtons";
import { ExerciseAddPanel } from "@/components/exercises/ExerciseAddPanel";
import { SessionBasketBar } from "@/components/foods/SessionBasketBar";
import { getExerciseImages, getFallbackSVG, getExerciseImageSrcSet } from "@/lib/exercise-images";
import {
  CATEGORY_LABELS,
  EQUIPMENT_LABELS,
  LEVEL_LABELS,
  MUSCLE_LABELS,
  type Exercise,
} from "@/lib/exercises-shared";
import type { ExerciseEnrichment } from "@/lib/exercises-enrichment";
import { ArrowLeft, Dumbbell, Target, AlertCircle, CheckCircle2, XCircle } from "lucide-react";
import Image from "next/image";
import { ImageWithFallback } from "@/components/ui/image-with-fallback";
import type { HubLinkMini } from "@/lib/hub-collections";

/**
 * Client component for exercise detail page.
 * Receives the exercise (+ related exercises) as props from the server
 * component (which generates metadata + JSON-LD schemas server-side).
 * BUNDLE LAW (2026-09-05): labels/types come from exercises-shared
 * (tiny); the full 868-exercise array is server-only — `related` is
 * computed server-side and passed as a prop.
 * Accepts an optional `lang` prop — the /ar/exercises/[slug] mirror
 * passes lang="ar" to force Arabic rendering (ProgramDetailClient
 * pattern). Internal links stay inside the current language's URL
 * space so the AR mirror never bounces Arabic users (or crawlers)
 * back to the EN canonical route — and so every Arabic detail page
 * has crawlable Arabic internal links (SEO 404 fix, 2026-09-01).
 */
export default function ExerciseDetailClient({
  exercise,
  slug,
  related: relatedProp,
  hubLinks: hubLinksProp,
  enrichment,
  lang: langProp,
}: {
  exercise: Exercise | null;
  slug: string;
  related?: Exercise[];
  /** Phase 155 (#11): server-resolved muscle/equipment hub links
   *  (locale-free hrefs — this component prefixes /ar for the AR mirror,
   *  same URL-space law as `base` below). */
  hubLinks?: {
    muscle: HubLinkMini | null;
    equipment: HubLinkMini | null;
  } | null;
  /** P1-2 (2026-11-04): per-exercise unique editorial layer for the
   *  top-50 demand pages — undefined for the rest of the library, so
   *  nothing changes on the 818 unaudited pages. */
  enrichment?: ExerciseEnrichment | null;
  lang?: Lang;
}) {
  const { lang: ctxLang } = useI18n();
  const lang = langProp ?? ctxLang;
  const isAr = lang === "ar";
  const base = isAr ? "/ar/exercises" : "/exercises";
  // RESOURCES-UNIFY-INPLACE-USE: the inline add panel's open state (must
  // sit BEFORE the not-found early return — the hooks law).
  const [adding, setAdding] = useState(false);

  if (!exercise) {
    return (
      <div className="min-h-screen bg-white text-[#1d1d1f]">
        <SiteHeader variant="landing" />
        <main className="mx-auto max-w-2xl px-4 py-20 text-center">
          <h1 className="text-3xl font-semibold tracking-tight">
            {isAr ? "التمرين غير موجود" : "Exercise not found"}
          </h1>
          <a
            href={base}
            className="mt-6 inline-block rounded-full bg-[#0071e3] px-6 py-2.5 text-sm font-normal text-white"
          >
            {isAr ? "العودة للمكتبة" : "Back to library"}
          </a>
        </main>
      </div>
    );
  }

  const imgUrls = getExerciseImages(exercise.imageKey);
  const imgUrl = imgUrls[0] || null;
  // Server-computed related exercises (prop) — no client data dependency.
  const related = relatedProp ?? [];
  const categoryLabel = isAr ? CATEGORY_LABELS[exercise.category].ar : CATEGORY_LABELS[exercise.category].en;
  const levelLabel = isAr ? LEVEL_LABELS[exercise.level].ar : LEVEL_LABELS[exercise.level].en;
  const equipmentLabel = isAr ? EQUIPMENT_LABELS[exercise.equipment].ar : EQUIPMENT_LABELS[exercise.equipment].en;

  return (
    <div className="min-h-screen bg-white text-[#1d1d1f]">
      <SiteHeader variant="landing" />

      <main className="mx-auto max-w-4xl px-4 py-8 md:py-12">
        {/* #17 fix: visible breadcrumb trail */}
        <nav aria-label="breadcrumb" className="mb-6 flex items-center gap-1.5 text-sm text-[#6e6e73]">
          <a href={isAr ? "/ar" : "/"} className="hover:text-[#0071e3]">{isAr ? "الرئيسية" : "Home"}</a>
          <span className="text-[#d2d2d7]">›</span>
          <a href={base} className="hover:text-[#0071e3]">{isAr ? "التمارين" : "Exercises"}</a>
          <span className="text-[#d2d2d7]">›</span>
          <span className="font-medium text-[#1d1d1f]">{isAr ? exercise.nameAr : exercise.nameEn}</span>
        </nav>

        {/* Header */}
        <div className="mt-6 grid gap-8 md:grid-cols-2">
          {/* Images — show both (start + end position) */}
          <div className="overflow-hidden rounded-3xl bg-[#f5f5f7]">
            <div className="grid grid-cols-2 gap-1">
              {imgUrls.length > 0 ? (
                imgUrls.map((url, idx) => (
                  <div key={idx} className="relative aspect-square w-full">
                    {/* P1-2 (PERFORMANCE-AUDIT-2026-11-08): prebuilt
                        responsive srcset — each half displays ~180-210px;
                        mobile now ships 3-8KB per frame instead of
                        12-22KB. */}
                    <ImageWithFallback
                      src={url}
                      alt={`${isAr ? exercise.nameAr : exercise.nameEn} — ${idx === 0 ? (isAr ? "البداية" : "Start") : (isAr ? "النهاية" : "End")}`}
                      fill
                      srcSet={getExerciseImageSrcSet(url)}
                      sizes="(max-width: 768px) 45vw, 208px"
                      className="object-contain"
                      fallbackSrc={getFallbackSVG(exercise.category)}
                    />
                  </div>
                ))
              ) : (
                <div className="relative col-span-2 aspect-square w-full">
                  <Image
                    src={getFallbackSVG(exercise.category)}
                    alt={isAr ? exercise.nameAr : exercise.nameEn}
                    fill
                    className="object-contain"
                  />
                </div>
              )}
            </div>
            {/* Labels under images */}
            {imgUrls.length > 1 && (
              <div className="grid grid-cols-2 gap-1 px-2 pb-2 pt-1">
                <p className="text-center text-[10px] font-normal text-[#6e6e73]">{isAr ? "البداية" : "Start"}</p>
                <p className="text-center text-[10px] font-normal text-[#6e6e73]">{isAr ? "النهاية" : "End"}</p>
              </div>
            )}
          </div>

          {/* Info */}
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#0071e3]/10 px-3 py-1 text-xs font-medium text-[#0071e3]">
                {categoryLabel}
              </span>
              <span
                className="rounded-full px-3 py-1 text-xs font-medium"
                style={{
                  backgroundColor: `${LEVEL_LABELS[exercise.level].color}15`,
                  color: LEVEL_LABELS[exercise.level].color,
                }}
              >
                {levelLabel}
              </span>
              <span className="rounded-full bg-[#6e6e73]/10 px-3 py-1 text-xs font-medium text-[#6e6e73]">
                {equipmentLabel}
              </span>
            </div>

            <h1 className="mt-4 text-3xl font-semibold tracking-tight md:text-4xl">
              {isAr ? exercise.nameAr : exercise.nameEn}
            </h1>
            <p className="mt-1 text-base font-normal text-[#6e6e73]" dir="ltr">
              {isAr ? exercise.nameEn : exercise.nameAr}
            </p>

            {/* RESOURCES-UNIFY-INPLACE-USE (2026-12-11): the in-place
                add — the SAME action the library's cards carry, on the
                detail surface too (the foods unify law). The panel opens
                inline; the member adds several exercises in a row and
                reviews from the basket bar below. */}
            <div className="mt-4">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAdding((a) => !a)}
                  aria-expanded={adding}
                  title={
                    isAr
                      ? "أضِف هذا التمرين إلى خطة التمرين هنا — دون مغادرة الصفحة"
                      : "Add this exercise to your workout plan right here — without leaving the page"
                  }
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#0071e3] px-4 py-2 text-xs font-medium text-white transition-opacity hover:opacity-90"
                >
                  <Dumbbell className="h-3.5 w-3.5" aria-hidden="true" />
                  {isAr ? "أضِف إلى خطة التمرين" : "Add to workout plan"}
                </button>
              </div>
              {adding && (
                <ExerciseAddPanel
                  name={isAr ? exercise.nameAr : exercise.nameEn}
                  exerciseSlug={exercise.slug}
                  lang={lang}
                  origin="detail"
                  onClose={() => setAdding(false)}
                  onAdded={() => {
                    /* The basket bar below re-syncs through the basket
                       event. */
                  }}
                />
              )}
              {/* The session basket bar — the live ledger + review
                  destination (the foods detail law). */}
              <SessionBasketBar lang={lang} />
            </div>

            {/* Target muscles */}
            <div className="mt-6">
              <h3 className="flex items-center gap-2 text-sm font-semibold">
                <Target className="h-4 w-4 text-[#0071e3]" />
                {isAr ? "العضلات المستهدفة" : "Target Muscles"}
              </h3>
              <div className="mt-2 flex flex-wrap gap-2">
                {exercise.primaryMuscles.map((m, i) => (
                  <span key={i} className="rounded-lg bg-[#0071e3]/10 px-3 py-1 text-xs font-normal text-[#0071e3]">
                    {isAr ? (MUSCLE_LABELS[m]?.ar ?? m) : m}
                  </span>
                ))}
                {exercise.secondaryMuscles.map((m, i) => (
                  <span key={`s${i}`} className="rounded-lg bg-[#6e6e73]/10 px-3 py-1 text-xs font-normal text-[#6e6e73]">
                    {isAr ? (MUSCLE_LABELS[m]?.ar ?? m) : m}
                  </span>
                ))}
              </div>
              {exercise.secondaryMuscles.length > 0 && (
                <p className="mt-2 text-xs font-normal text-[#6e6e73]">
                  {isAr ? "الأزرق = أساسي · الرمادي = مساعد" : "Blue = primary · Gray = secondary"}
                </p>
              )}
            </div>

            {/* CTA */}
            <div className="mt-8 rounded-2xl border border-[#0071e3]/20 bg-[#0071e3]/5 p-4">
              <p className="text-sm font-normal text-[#1d1d1f]">
                {isAr
                  ? "هل تريد خطة تمارين مخصصة بناءً على مستواك وأهدافك؟"
                  : "Want a personalized workout plan based on your level and goals?"}
              </p>
              <a
                href={isAr ? "/ar/memberships" : "/memberships"}
                className="mt-3 inline-block rounded-full bg-[#0071e3] px-5 py-2 text-xs font-normal text-white hover:opacity-90"
              >
                {isAr ? "احصل على خطة مخصصة ›" : "Get a personalized plan ›"}
              </a>
            </div>
          </div>
        </div>

        {/* P1-2 ENRICHMENT (2026-11-04) — unique intro prose. The header
            grid above is shared chrome across all 868 exercise pages; this
            paragraph is the per-exercise unique layer that lifts the top-50
            demand pages past the plan's 600-word G2 gate. Nothing renders
            for non-enriched exercises. */}
        {enrichment && (
          <section className="mt-10">
            <p className="text-base leading-relaxed text-[#1d1d1f]">
              {isAr ? enrichment.intro.ar : enrichment.intro.en}
            </p>
          </section>
        )}

        {/* P1-2 ENRICHMENT — how the muscles act in THIS movement. */}
        {enrichment && (
          <section className="mt-8">
            <h2 className="text-xl font-semibold tracking-tight">
              {isAr ? `كيف تعمل العضلات في ${exercise.nameAr}` : `How the muscles work in the ${exercise.nameEn}`}
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[#1d1d1f]">
              {isAr ? enrichment.sections.ar.muscles : enrichment.sections.en.muscles}
            </p>
          </section>
        )}

        {/* Instructions */}
        <section className="mt-10 rounded-3xl bg-[#f5f5f7] p-6 md:p-8">
          <h2 className="flex items-center gap-2 text-xl font-semibold tracking-tight">
            <Dumbbell className="h-5 w-5 text-[#0071e3]" />
            {isAr ? "خطوات التنفيذ" : "How to perform"}
          </h2>
          <ol className="mt-4 space-y-3">
            {(isAr ? exercise.instructionsAr : exercise.instructionsEn).map((step, i) => (
              <li key={i} className="flex gap-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#0071e3] text-xs font-semibold text-white">
                  {i + 1}
                </span>
                <p className="pt-0.5 text-base font-normal leading-relaxed text-[#1d1d1f]">{step}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Tips */}
        <section className="mt-6 rounded-3xl border border-[#ff9500]/20 bg-[#ff9500]/5 p-6 md:p-8">
          <h2 className="flex items-center gap-2 text-xl font-semibold tracking-tight">
            <AlertCircle className="h-5 w-5 text-[#ff9500]" />
            {isAr ? "نصائح مهمة" : "Important tips"}
          </h2>
          <ul className="mt-4 space-y-2">
            {(isAr ? exercise.tipsAr : exercise.tipsEn).map((tip, i) => (
              <li key={i} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#ff9500]" />
                <p className="text-base font-normal leading-relaxed text-[#1d1d1f]">{tip}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* P1-2 ENRICHMENT — common mistakes with fixes. */}
        {enrichment && (
          <section className="mt-8">
            <h2 className="text-xl font-semibold tracking-tight">
              {isAr ? "أخطاء شائعة وكيف تصححها" : "Common mistakes and how to fix them"}
            </h2>
            <div className="mt-4 space-y-4">
              {(isAr ? enrichment.sections.ar.mistakes : enrichment.sections.en.mistakes).map((m, i) => (
                <div key={i} className="rounded-2xl border border-[#d2d2d7] p-5">
                  <p className="flex items-start gap-2 text-sm font-medium text-[#1d1d1f]">
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#ff3b30]" aria-hidden="true" />
                    {m.error}
                  </p>
                  <p className="mt-2 flex items-start gap-2 text-sm leading-relaxed text-[#6e6e73]">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#34c759]" aria-hidden="true" />
                    {m.fix}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* P1-2 ENRICHMENT — alternatives / progression / programming / safety. */}
        {enrichment && (
          <section className="mt-8 grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl bg-[#f5f5f7] p-5">
              <h3 className="text-sm font-semibold text-[#1d1d1f]">
                {isAr ? "بدائل حسب المعدات" : "Equipment alternatives"}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#6e6e73]">
                {isAr ? enrichment.sections.ar.alternatives : enrichment.sections.en.alternatives}
              </p>
            </div>
            <div className="rounded-2xl bg-[#f5f5f7] p-5">
              <h3 className="text-sm font-semibold text-[#1d1d1f]">
                {isAr ? "الصعوبة والتدرج" : "Difficulty and progression"}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#6e6e73]">
                {isAr ? enrichment.sections.ar.progression : enrichment.sections.en.progression}
              </p>
            </div>
            <div className="rounded-2xl bg-[#f5f5f7] p-5">
              <h3 className="text-sm font-semibold text-[#1d1d1f]">
                {isAr ? "المجموعات والتكرارات والراحة" : "Sets, reps and rest"}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#6e6e73]">
                {isAr ? enrichment.sections.ar.programming : enrichment.sections.en.programming}
              </p>
            </div>
            {(isAr ? enrichment.sections.ar.safety : enrichment.sections.en.safety) && (
              <div className="rounded-2xl border border-[#ff9500]/25 bg-[#ff9500]/5 p-5">
                <h3 className="text-sm font-semibold text-[#1d1d1f]">
                  {isAr ? "إرشادات السلامة" : "Safety notes"}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#6e6e73]">
                  {isAr ? enrichment.sections.ar.safety : enrichment.sections.en.safety}
                </p>
              </div>
            )}
          </section>
        )}

        {/* P1-2 ENRICHMENT — per-exercise FAQ (visible HTML only;
            FAQPage JSON-LD is retired — seo.ts law 2026-05). */}
        {enrichment && (
          <section className="mt-10">
            <h2 className="text-xl font-semibold tracking-tight">
              {isAr ? `أسئلة شائعة عن ${exercise.nameAr}` : `${exercise.nameEn} — frequently asked questions`}
            </h2>
            <div className="mt-4 divide-y divide-[#d2d2d7]">
              {(isAr ? enrichment.faq.ar : enrichment.faq.en).map((item) => (
                <div key={item.q} className="py-4">
                  <h3 className="text-base font-medium text-[#1d1d1f]">{item.q}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#6e6e73]">{item.a}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* P1-2 ENRICHMENT — verified internal links (articles, tools,
            programs, sibling exercises). hrefs are language-space-explicit
            (blog slugs differ per language) so no prefixing happens here. */}
        {enrichment && enrichment.links.length > 0 && (
          <section className="mt-10">
            <h2 className="text-xl font-semibold tracking-tight">
              {isAr ? "اقرأ أيضًا" : "Read next"}
            </h2>
            <div className="mt-4 flex flex-wrap gap-3">
              {enrichment.links.map((l) => (
                <a
                  key={l.hrefEn + l.hrefAr}
                  href={isAr ? l.hrefAr : l.hrefEn}
                  className="rounded-full bg-[#f5f5f7] px-4 py-2 text-sm font-medium text-[#1d1d1f] transition-opacity hover:opacity-90"
                >
                  {isAr ? l.labelAr : l.labelEn}
                  <span aria-hidden="true" className="ms-1 text-[#6e6e73]">›</span>
                </a>
              ))}
            </div>
          </section>
        )}

        {/* Share buttons */}
        <div className="mt-6 flex items-center justify-between gap-4 rounded-2xl bg-[#f5f5f7] p-4">
          <p className="text-sm font-medium text-[#1d1d1f]">
            {isAr ? "شارك هذا التمرين" : "Share this exercise"}
          </p>
          <ShareButtons
            path={`/exercises/${slug}`}
            title={isAr ? `${exercise.nameAr} | Alkemos` : `${exercise.nameEn} | Alkemos`}
            text={isAr ? exercise.instructionsAr[0] : exercise.instructionsEn[0]}
          />
        </div>

        {/* Related exercises */}
        {related.length > 0 && (
          <section className="mt-10">
            <h2 className="text-xl font-semibold tracking-tight">
              {isAr ? "تمارين مشابهة" : "Related exercises"}
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
              {related.map((rel) => {
                const relImgUrls = getExerciseImages(rel.imageKey);
                const relImg = relImgUrls[0] || null;
                return (
                  <a
                    key={rel.slug}
                    href={`${base}/${rel.slug}`}
                    className="group overflow-hidden rounded-2xl bg-[#f5f5f7] transition-opacity hover:opacity-90"
                  >
                    <div className="relative aspect-square w-full bg-white">
                      {relImg ? (
                        <ImageWithFallback
                          src={relImg}
                          alt={isAr ? rel.nameAr : rel.nameEn}
                          fill
                          srcSet={getExerciseImageSrcSet(relImg)}
                          sizes="(max-width: 640px) calc(100vw - 32px), 270px"
                          className="object-contain"
                          fallbackSrc={getFallbackSVG(rel.category)}
                        />
                      ) : (
                        <Image
                          src={getFallbackSVG(rel.category)}
                          alt={isAr ? rel.nameAr : rel.nameEn}
                          fill
                          className="object-contain"
                        />
                      )}
                    </div>
                    <div className="p-3">
                      <p className="text-sm font-semibold">{isAr ? rel.nameAr : rel.nameEn}</p>
                      <p className="mt-0.5 text-xs font-normal text-[#6e6e73]">
                        {isAr ? LEVEL_LABELS[rel.level].ar : LEVEL_LABELS[rel.level].en}
                      </p>
                    </div>
                  </a>
                );
              })}
            </div>
          </section>
        )}

        {/* Phase 155 (#11): spoke→hub links — muscle group + equipment hubs */}
        {hubLinksProp && (hubLinksProp.muscle || hubLinksProp.equipment) && (
          <section className="mt-10">
            <h2 className="text-xl font-semibold tracking-tight">
              {isAr ? "تصفّح حسب التصنيف" : "Browse by category"}
            </h2>
            <div className="mt-4 flex flex-wrap gap-3">
              {[hubLinksProp.muscle, hubLinksProp.equipment]
                .filter((l): l is HubLinkMini => l !== null)
                .map((l) => (
                  <a
                    key={l.href}
                    href={`${isAr ? "/ar" : ""}${l.href}`}
                    className="rounded-full bg-[#f5f5f7] px-4 py-2 text-sm font-medium text-[#1d1d1f] transition-opacity hover:opacity-90"
                  >
                    {isAr ? l.labelAr : l.labelEn}
                    <span aria-hidden="true" className="ms-1 text-[#6e6e73]">›</span>
                  </a>
                ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
