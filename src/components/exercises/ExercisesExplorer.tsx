import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { PageBanner } from "@/components/PageBanner";
import { SearchX } from "lucide-react";
import { ImageWithFallback } from "@/components/ui/image-with-fallback";
import { ServerPagination } from "@/components/ServerPagination";
import { MembershipPromo, ExploreMore } from "@/components/PageBottomPromo";
import { ExercisesFilters } from "@/components/exercises/ExercisesFilters";
import { ExerciseCard } from "@/components/exercises/ExerciseCard";
import { SessionBasketBar } from "@/components/foods/SessionBasketBar";
import {
  buildExercisesHref,
  type ExercisesQuery,
} from "@/components/exercises/url";
import {
  getExerciseImageUrl,
} from "@/lib/exercise-images";
import { filterExercises } from "@/lib/exercises";
import { MUSCLE_HUBS, EQUIPMENT_HUBS } from "@/lib/hub-collections";
import {
  CATEGORY_LABELS,
  EQUIPMENT_LABELS,
  EXERCISES_COUNT,
  type ExerciseCategory,
  type Equipment,
  type Level,
} from "@/lib/exercises-shared";

/**
 * SERVER-RENDERED exercises explorer (performance audit 2026-09-05).
 *
 * Previously a client component importing the 868-exercise / 1.6MB
 * array. Now the grid renders server-side from URL search params; the
 * array stays on the server; category pills + pagination are links;
 * only search + equipment/level selects are a small client island.
 */

const PAGE_SIZE = 20;

const CATEGORIES: (ExerciseCategory | "all")[] = [
  "all",
  "chest",
  "back",
  "shoulders",
  "legs",
  "biceps",
  "triceps",
  "core",
  "cardio",
];

export function ExercisesExplorer({
  lang,
  query,
}: {
  lang: "en" | "ar";
  query: ExercisesQuery;
}) {
  const isAr = lang === "ar";
  const base = isAr ? "/ar/exercises" : "/exercises";

  const filtered = filterExercises({
    // parseExercisesQuery validates values against their sets — casts are safe.
    category: query.cat as ExerciseCategory | "all",
    equipment: query.eq as Equipment | "all",
    level: query.lv as Level | "all",
    search: query.q,
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page = Math.min(query.page, totalPages);
  const visibleExercises = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const hasFilters =
    query.cat !== "all" || query.eq !== "all" || query.lv !== "all" || query.q !== "";

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <SiteHeader variant="landing" />

      <main className="mx-auto max-w-6xl px-4 py-12 md:py-16">
        {/* Owner artwork page banner (Phase 127 — 12 header images are PAGE banners) */}
        <PageBanner section="exercises" className="mb-10" />

        {/* Header */}
        <div className="text-center">
          <h1 className="text-3xl font-semibold tracking-tight md:text-5xl">
            {isAr ? "مكتبة التمارين" : "Exercise Library"}
          </h1>
          <p className="mx-auto mt-3 max-w-md text-base font-normal text-[var(--muted-foreground)] md:text-lg">
            {isAr
              ? "تصفّح تمارين احترافية مع شرح كامل، عضلات مستهدفة، ومستوى الصعوبة."
              : "Browse professional exercises with full instructions, target muscles, and difficulty levels."}
          </p>
          <p className="mt-2 text-sm font-normal text-[var(--muted-foreground)] opacity-80">
            {EXERCISES_COUNT.toLocaleString("en-US")}{" "}
            {isAr ? "تمرين" : "exercises"}
          </p>
          {/* FINAL-CORRECTIVE-REVIEW (2026-12-11, owner order §3): the
              library hub itself carries a direct crawlable entry to the
              manual workout planner — before this the only in-page route
              was the post-add link inside ExerciseAddPanel; the hub
              surface had none. The planner's source grid already links
              back here (the round trip). Bilingual + crawlable (server
              rendered, zero-JS). */}
          <p className="mt-4">
            <Link
              href={isAr ? "/ar/workout-planner" : "/workout-planner"}
              className="inline-flex items-center rounded-full border border-[var(--edge)] bg-[var(--card)] px-4 py-2 text-sm font-medium transition-colors hover:border-[var(--chrome-edge)]"
            >
              {isAr
                ? "ابنِ خطة تمرينك من هذه المكتبة — افتح مخطط التمارين"
                : "Build your workout plan from this library — open the Workout Planner"}
            </Link>
          </p>
        </div>

        {/* Search + Filters */}
        <div className="mt-10 space-y-4">
          <ExercisesFilters lang={lang} query={query} base={base} />

          {/* Category pills — plain links, crawlable, zero-JS */}
          <div className="flex flex-wrap gap-3">
            {CATEGORIES.map((cat) => (
              <ExerciseCategoryPill
                key={cat}
                cat={cat}
                isActive={query.cat === cat}
                isAr={isAr}
                href={
                  query.cat === cat
                    ? buildExercisesHref(base, query, { cat: "all", page: 1 })
                    : buildExercisesHref(base, query, { cat, page: 1 })
                }
              />
            ))}
          </div>

          {/* Access-point fix (2026-09-14): /muscles/* + /equipment/* hub
              discoverability — both hub families join the library surface
              as crawlable server-rendered links (previously near-zero UI
              entry points). Locale-aware mirrors for AR visitors. */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-[var(--muted-foreground)]">
              {isAr ? "حسب المجموعة العضلية:" : "By muscle group:"}
            </span>
            {MUSCLE_HUBS.map((h) => (
              <Link
                key={h.slug}
                href={`${isAr ? "/ar" : ""}/muscles/${h.slug}`}
                className="rounded-full bg-[var(--tint)] px-3 py-1 text-xs font-medium text-[var(--muted-foreground)] transition-colors hover:bg-[var(--card)] hover:text-[var(--text)]"
              >
                {isAr ? CATEGORY_LABELS[h.category].ar : CATEGORY_LABELS[h.category].en}
              </Link>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-[var(--muted-foreground)]">
              {isAr ? "حسب المعدات:" : "By equipment:"}
            </span>
            {EQUIPMENT_HUBS.map((h) => (
              <Link
                key={h.slug}
                href={`${isAr ? "/ar" : ""}/equipment/${h.slug}`}
                className="rounded-full bg-[var(--tint)] px-3 py-1 text-xs font-medium text-[var(--muted-foreground)] transition-colors hover:bg-[var(--card)] hover:text-[var(--text)]"
              >
                {isAr ? EQUIPMENT_LABELS[h.equipment].ar : EQUIPMENT_LABELS[h.equipment].en}
              </Link>
            ))}
          </div>
        </div>

        {/* Results count — anchor for scroll-back on page change */}
        <p id="results-top" className="mt-6 scroll-mt-24 text-sm font-normal text-[var(--muted-foreground)]">
          {filtered.length.toLocaleString("en-US")}{" "}
          {isAr ? "تمرين" : "exercises"}
        </p>

        {/* RESOURCES-UNIFY-INPLACE-USE (2026-12-11): the session basket
            bar — the SAME live ledger the foods library renders, so a
            member adding exercises in place sees the confirmed counts
            and the review destination without leaving. */}
        <SessionBasketBar lang={lang} />

        {/* Exercises grid — server-rendered */}
        {filtered.length === 0 ? (
          <div className="mt-10 marble-card p-12 text-center">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[var(--tint)] border border-[var(--edge)]">
              <SearchX className="h-8 w-8 text-[var(--muted-foreground)]" aria-hidden="true" />
            </div>
            <h3 className="mt-4 text-lg font-semibold">
              {isAr ? "لم نجد نتائج" : "No results found"}
            </h3>
            <p className="mx-auto mt-2 max-w-sm text-sm text-[var(--muted-foreground)]">
              {isAr ? "جرّب تغيير الفلاتر أو البحث بكلمة مختلفة" : "Try adjusting your filters or search term"}
            </p>
            {hasFilters && (
              <Link
                href={base}
                className="mt-6 inline-block rounded-full bg-[#1d1d1f] px-6 py-2.5 text-sm font-normal text-white transition-opacity hover:opacity-90"
              >
                {isAr ? "إعادة ضبط الفلاتر" : "Reset filters"}
              </Link>
            )}
          </div>
        ) : (
          <>
            <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {visibleExercises.map((exercise) => (
                <ExerciseCard
                  key={exercise.slug}
                  exercise={{
                    slug: exercise.slug,
                    nameAr: exercise.nameAr,
                    nameEn: exercise.nameEn,
                    category: exercise.category,
                    equipment: exercise.equipment,
                    level: exercise.level,
                    imageKey: exercise.imageKey,
                  }}
                  lang={lang}
                  base={base}
                />
              ))}
            </div>
            <ServerPagination
              page={page}
              pageSize={PAGE_SIZE}
              total={filtered.length}
              isAr={isAr}
              buildHref={(n) => buildExercisesHref(base, query, { page: n })}
              className="mt-10"
            />
          </>
        )}

        {/* Promotional sections */}
        <MembershipPromo isAr={isAr} />
        <ExploreMore isAr={isAr} exclude="exercises" />
      </main>

        {/* Access-point fix (2026-09-14): shared marble footer — this
            public page now carries the same persistent link grid as the
            homepage (SiteFooter component). */}
        <SiteFooter />
    </div>
  );
}

// ─── Exercise category pill — link version of the old button ───
function ExerciseCategoryPill({
  cat,
  isActive,
  isAr,
  href,
}: {
  cat: ExerciseCategory | "all";
  isActive: boolean;
  isAr: boolean;
  href: string;
}) {
  const isAll = cat === "all";
  const label = isAll ? (isAr ? "الكل" : "All") : (isAr ? CATEGORY_LABELS[cat].ar : CATEGORY_LABELS[cat].en);
  return (
    <Link
      href={href}
      aria-label={label}
      aria-current={isActive ? "true" : undefined}
      className={`group flex w-20 flex-col items-center gap-2 rounded-2xl p-2 transition-all ${
        isActive
          ? "bg-[var(--text)] text-[var(--bg)] ring-2 ring-[var(--chrome-edge)] ring-offset-2"
          : "bg-[var(--tint)] text-[var(--muted-foreground)] hover:bg-[var(--card)] hover:text-[var(--text)] hover:ring-1 hover:ring-[var(--edge)]"
      }`}
    >
      {isAll ? (
        <span className="flex h-16 w-16 items-center justify-center rounded-xl bg-[var(--text)] text-[var(--bg)] text-sm font-bold">
          {isAr ? "الكل" : "All"}
        </span>
      ) : (
        <span className="relative block h-16 w-16">
          <ImageWithFallback
            src={getExerciseImageUrl(CATEGORY_LABELS[cat].image)}
            alt={label}
            fill
            className="rounded-xl object-cover ring-1 ring-black/5"
            fallbackElement={
              <span className="flex h-16 w-16 items-center justify-center rounded-xl bg-[var(--tint)] text-2xl">
                {CATEGORY_LABELS[cat].emoji}
              </span>
            }
          />
        </span>
      )}
      <span className="text-center text-[11px] font-medium leading-tight">
        {label}
      </span>
    </Link>
  );
}
