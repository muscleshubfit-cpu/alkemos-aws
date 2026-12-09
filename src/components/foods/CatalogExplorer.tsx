"use client";

/**
 * CatalogExplorer — the Food Library's CATALOG tab (FEATURE-DISCOVERY
 * 2026-12-05): the open food catalog (148,042 records) browsable and
 * searchable from /foods itself, no longer discoverable only through
 * the meal planner's combobox.
 *
 * ARCHITECTURE (the bundle + origin laws):
 *   • ZERO catalog data ships to the browser — every page comes from
 *     /api/catalog-foods (PostgREST read, 20-50 rows per request).
 *   • Infinite scroll (IntersectionObserver) + an explicit «load more»
 *     button (mobile reliability) — pagination is server-side.
 *   • The tab's ?q= is SHARED with the curated tab (one search box for
 *     both layers — the unified-search law); typing here updates the
 *     URL so the curated tab inherits the query and vice versa.
 *   • `libraryMatches` (server props): the first curated-library rows
 *     matching the SAME query — the bilingual bridge (the catalog is
 *     ~99.99% Latin-script by the measured import; Arabic queries hit
 *     the curated library, so the strip keeps the search honest in
 *     both directions without a second request).
 *
 * HONESTY LAWS:
 *   • A FAILED fetch is a failure message («تعذر الوصول»), never an
 *     empty list that reads as «no results» (the F1-ج distinction).
 *   • Every row shows its source group + accuracy tier + category —
 *     the data-quality face of the catalog, never hidden.
 *   • The row actions point at REAL surfaces: the diary and the meal
 *     planner (both reach this exact row through the unified search) —
 *     no fake buttons, no dead links.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  Loader2,
  ChevronDown,
  ChevronUp,
  Utensils,
  Pizza,
  AlertTriangle,
  SearchX,
} from "lucide-react";
import {
  CATALOG_SOURCE_GROUPS,
  CATALOG_TIER_LABELS,
  CATALOG_MAIN_CATEGORIES,
  CATALOG_TOTAL_ROWS,
  CATALOG_UNIQUE_NAMES,
  EGYPT_ARAB_CATEGORIES,
  EGYPT_ARAB_LIBRARY,
  EGYPT_ARAB_PACK_COUNT,
  FOODS_COUNT,
} from "@/lib/foods-shared";
import { buildFoodsHref, type FoodsQuery } from "@/components/foods/url";

/** One row as returned by /api/catalog-foods (the additive public shape). */
export type CatalogRow = {
  name: string;
  source: "catalog";
  per100g: { calories: number; protein: number; carbs: number; fat: number };
  barcode?: string;
  micros?: Record<string, number>;
  servingOptions?: Array<{ id: string; label: string; unit: string; grams: number; defaultAmount: number }>;
  brand?: string;
  catalogId?: string;
  accuracyTier?: number;
  defaultGrams?: number;
  category?: string | null;
  sourceCode?: string;
  /** FOODS-LIBRARY-COMPLETION (2026-12-09) — additive display fields:
   * fiber per 100g when documented + the Arabic-name aliases (the pack rows). */
  fiber?: number;
  aliases?: string[];
};

type ApiResponse = {
  rows: CatalogRow[];
  total: number | null;
  page: number;
  limit: number;
  hasMore: boolean;
  catalogTotal: number;
  uniqueNames: number;
  error?: string;
};

/** The curated-library bridge rows (server props — no client fetch). */
export type LibraryMatchRow = {
  slug: string;
  name: string;
  calories: number;
};

const PAGE_SIZE = 20;

/** The micro labels shown in the expanded row (a curated subset — the
 * honest «top values», not a wall of numbers; keys are the catalog's
 * micros record keys, values missing on a row are simply not shown). */
const MICRO_LABELS: Array<{ key: string; ar: string; en: string }> = [
  { key: "calciumMg", ar: "كالسيوم", en: "Calcium" },
  { key: "ironMg", ar: "حديد", en: "Iron" },
  { key: "potassiumMg", ar: "بوتاسيوم", en: "Potassium" },
  { key: "sodiumMg", ar: "صوديوم", en: "Sodium" },
  { key: "magnesiumMg", ar: "مغنيسيوم", en: "Magnesium" },
  { key: "zincMg", ar: "زنك", en: "Zinc" },
  { key: "vitaminCMg", ar: "فيتامين C", en: "Vitamin C" },
  { key: "vitaminB12Mcg", ar: "فيتامين B12", en: "Vitamin B12" },
  { key: "vitaminAMcg", ar: "فيتامين A", en: "Vitamin A" },
  { key: "folateMcg", ar: "فولات", en: "Folate" },
  { key: "vitaminB6Mg", ar: "فيتامين B6", en: "Vitamin B6" },
  { key: "saturatedFatG", ar: "دهون مشبعة", en: "Saturated fat" },
  { key: "sugarG", ar: "سكريات", en: "Sugars" },
  { key: "fiberG", ar: "ألياف", en: "Fiber" },
  { key: "cholesterolMg", ar: "كوليسترول", en: "Cholesterol" },
  { key: "caffeineMg", ar: "كافيين", en: "Caffeine" },
];

export function CatalogExplorer({
  lang,
  query,
  base,
  libraryMatches,
  variant = "catalog",
}: {
  lang: "en" | "ar";
  query: FoodsQuery;
  base: string;
  libraryMatches: LibraryMatchRow[];
  /** FOODS-LIBRARY-VISIBILITY (2026-12-10): "catalog" renders the open
   * catalog explorer (the historical tab); "egypt" renders the dedicated
   * Egyptian/Arab pack tab — the same rows/pagination/detail links, but
   * FIXED to the pack's source (no source pills), the pack's OWN 12
   * category values (not the catalog's top-26), no tier filter (every
   * pack row is tier 1 curated), its own search placeholder, and its own
   * empty-state/footer copy. The read path is the SAME API with
   * source=egypt-arab. */
  variant?: "catalog" | "egypt";
}) {
  const isAr = lang === "ar";
  const isEgypt = variant === "egypt";
  const router = useRouter();

  const [search, setSearch] = useState(query.q);
  const [sourceGroup, setSourceGroup] = useState<string>(
    isEgypt ? EGYPT_ARAB_LIBRARY.id : "all",
  );
  const [tier, setTier] = useState<string>("all");
  const [category, setCategory] = useState<string>("all");

  const [rows, setRows] = useState<CatalogRow[]>([]);
  const [total, setTotal] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);

  // The debounced search text — the EFFECTIVE query the API sees.
  const [debounced, setDebounced] = useState(query.q);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sync the input when the URL's q changes externally (tab switch,
  // back/forward — the curated tab shares the same param).
  useEffect(() => {
    setSearch(query.q);
  }, [query.q]);

  // Debounce the input → the effective query + URL sync (?q= shared).
  useEffect(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setDebounced(search), 350);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [search]);

  useEffect(() => {
    const href = buildFoodsHref(base, query, {
      q: debounced,
      tab: isEgypt ? "egypt" : "catalog",
      page: 1,
    });
    const current = window.location.pathname + window.location.search;
    if (href !== current) router.replace(href, { scroll: false });
  }, [debounced]);

  /** Fetch one page (page 1 resets; the count is requested on the first
   * page of every fresh search/filter, skipped on scroll pages). */
  const fetchPage = useCallback(
    async (targetPage: number, replace: boolean) => {
      setLoading(true);
      setFailed(false);
      try {
        const params = new URLSearchParams();
        if (debounced) params.set("q", debounced);
        params.set("page", String(targetPage));
        params.set("limit", String(PAGE_SIZE));
        if (sourceGroup !== "all") params.set("source", sourceGroup);
        if (tier !== "all") params.set("tier", tier);
        if (category !== "all") params.set("category", category);
        if (targetPage > 1) params.set("withCount", "0");
        const res = await fetch(`/api/catalog-foods?${params.toString()}`);
        if (!res.ok) throw new Error(String(res.status));
        const data = (await res.json()) as ApiResponse;
        setRows((prev) => (replace ? data.rows : [...prev, ...data.rows]));
        setHasMore(data.hasMore);
        if (data.total !== null) setTotal(data.total);
        setPage(targetPage);
      } catch {
        setFailed(true);
        if (replace) {
          setRows([]);
          setHasMore(false);
        }
      } finally {
        setLoading(false);
      }
    },
    [debounced, sourceGroup, tier, category],
  );

  // A fresh search/filter → page 1 (full reset + exact count).
  useEffect(() => {
    void fetchPage(1, true);
    setExpanded(null);
  }, [fetchPage]);

  // Infinite scroll sentinel — fires the NEXT page while hasMore.
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const loadMore = useCallback(() => {
    if (!loading && hasMore && !failed) void fetchPage(page + 1, false);
  }, [loading, hasMore, failed, fetchPage, page]);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) loadMore();
      },
      { rootMargin: "600px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [loadMore]);

  const catMap = new Map(
    (isEgypt ? EGYPT_ARAB_CATEGORIES : CATALOG_MAIN_CATEGORIES).map((c) => [
      c.value,
      c,
    ]),
  );
  const fmt = (n: number) => n.toLocaleString("en-US");
  const anyFilter =
    category !== "all" || (!isEgypt && (sourceGroup !== "all" || tier !== "all"));

  const resetFilters = () => {
    setSourceGroup(isEgypt ? EGYPT_ARAB_LIBRARY.id : "all");
    setTier("all");
    setCategory("all");
  };

  return (
    <div>
      {/* The search box — SHARED ?q= across all three tabs. */}
      <div className="relative">
        <Search
          className="absolute start-3 top-1/2 h-5 w-5 -translate-y-1/2 text-[var(--muted-foreground)]"
          aria-hidden="true"
        />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={
            isEgypt
              ? isAr
                ? "ابحث في الأطعمة المصرية والعربية… (بالعربية أو الإنجليزية)"
                : "Search the Egyptian & Arabic foods… (Arabic or English)"
              : isAr
                ? "ابحث في الكتالوج المفتوح… (الأسماء العربية تعمل على الحزم المنسّقة؛ البقية لاتينية)"
                : "Search the open catalog… (Latin names mostly)"
          }
          aria-label={
            isEgypt
              ? isAr
                ? "ابحث في الأطعمة المصرية والعربية"
                : "Search the Egyptian & Arabic foods"
              : isAr
                ? "ابحث في كتالوج الأطعمة المفتوح"
                : "Search the open food catalog"
          }
          className="w-full rounded-full border border-[var(--edge)] bg-[var(--tint)] ps-11 pe-4 py-3 text-base font-normal outline-none focus:border-[var(--chrome-edge)]"
        />
      </div>

      {/* The bilingual bridge: curated-library matches for the SAME query
          (server-computed, zero extra requests) — Arabic queries land
          here, with a one-tap switch to the curated tab. */}
      {libraryMatches.length > 0 && (
        <div className="mt-3 rounded-2xl border border-[var(--edge)] bg-[var(--tint)] p-3">
          <p className="text-xs font-medium text-[var(--muted-foreground)]">
            {isAr
              ? `من المكتبة المنسقة (${libraryMatches.length}+) — أسماء عربية وإنجليزية:`
              : `From the curated library (${libraryMatches.length}+) — Arabic & English names:`}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {libraryMatches.slice(0, 6).map((m) => (
              <Link
                key={m.slug}
                href={`${base}/${m.slug}`}
                className="rounded-full bg-[var(--card)] px-3 py-1 text-xs font-medium text-[var(--text)] ring-1 ring-[var(--edge)] transition-colors hover:bg-[var(--bg)]"
              >
                {m.name} · {m.calories} {isAr ? "سعرة" : "kcal"}
              </Link>
            ))}
            <Link
              href={buildFoodsHref(base, query, { tab: "library", page: 1 })}
              className="rounded-full bg-[var(--text)] px-3 py-1 text-xs font-medium text-[var(--bg)]"
            >
              {isAr ? "كل نتائج المكتبة المنسقة ←" : "All curated-library results →"}
            </Link>
          </div>
        </div>
      )}

      {/* Practical filters — the catalog tab: source group (pills) +
          tier + category. The Egypt tab: ONLY its own 12-category filter
          (the source is the pack itself, and every row is tier 1). */}
      <div className="mt-4 space-y-3">
        {!isEgypt && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-[var(--muted-foreground)]">
              {isAr ? "المصدر:" : "Source:"}
            </span>
            <FilterPill
              active={sourceGroup === "all"}
              label={isAr ? "الكل" : "All"}
              onClick={() => setSourceGroup("all")}
            />
            {CATALOG_SOURCE_GROUPS.map((g) => (
              <FilterPill
                key={g.id}
                active={sourceGroup === g.id}
                label={isAr ? g.ar : g.en}
                onClick={() => setSourceGroup(g.id)}
              />
            ))}
          </div>
        )}
        <div className={isEgypt ? "" : "grid grid-cols-1 gap-3 sm:grid-cols-2"}>
          {!isEgypt && (
            <div>
              <label
                htmlFor="catalog-tier"
                className="mb-1 block text-xs font-medium text-[var(--muted-foreground)]"
              >
                {isAr ? "جودة البيانات" : "Data quality"}
              </label>
              <select
                id="catalog-tier"
                value={tier}
                onChange={(e) => setTier(e.target.value)}
                className="w-full rounded-lg border border-[var(--edge)] bg-[var(--card)] px-3 py-2 text-sm font-normal outline-none focus:border-[var(--chrome-edge)]"
              >
                <option value="all">{isAr ? "كل المستويات" : "All tiers"}</option>
                {[1, 2, 3, 4].map((t) => (
                  <option key={t} value={String(t)}>
                    {isAr ? CATALOG_TIER_LABELS[t].ar : CATALOG_TIER_LABELS[t].en}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div>
            <label
              htmlFor={isEgypt ? "egypt-category" : "catalog-category"}
              className="mb-1 block text-xs font-medium text-[var(--muted-foreground)]"
            >
              {isAr ? "التصنيف" : "Category"}
            </label>
            <select
              id={isEgypt ? "egypt-category" : "catalog-category"}
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-lg border border-[var(--edge)] bg-[var(--card)] px-3 py-2 text-sm font-normal outline-none focus:border-[var(--chrome-edge)]"
            >
              <option value="all">
                {isAr ? "كل التصنيفات" : "All categories"}
              </option>
              {(isEgypt ? EGYPT_ARAB_CATEGORIES : CATALOG_MAIN_CATEGORIES).map((c) => (
                <option key={c.value} value={c.value}>
                  {isAr ? `${c.ar} (${fmt(c.count)})` : `${c.en} (${fmt(c.count)})`}
                </option>
              ))}
            </select>
          </div>
        </div>
        {anyFilter && (
          <button
            type="button"
            onClick={resetFilters}
            className="text-xs font-medium text-[#0071e3] hover:underline"
          >
            {isAr ? "إعادة ضبط الفلاتر" : "Reset filters"}
          </button>
        )}
      </div>

      {/* The count line — exact when counted, honest otherwise. */}
      <p id="catalog-results-top" className="mt-6 text-sm font-normal text-[var(--muted-foreground)]" aria-live="polite">
        {failed
          ? isAr
            ? "تعذر الوصول إلى الكتالوج — حاول مرة أخرى"
            : "Could not reach the catalog — try again"
          : total !== null
            ? isAr
              ? `${fmt(total)} سجلًا مطابقًا`
              : `${fmt(total)} matching records`
            : loading
              ? isAr
                ? "جارٍ البحث…"
                : "Searching…"
              : ""}
      </p>

      {/* Failure state — a FAILURE is never an empty list. */}
      {failed && (
        <div className="mt-6 marble-card p-8 text-center">
          <AlertTriangle
            className="mx-auto h-8 w-8 text-[#8a6116]"
            aria-hidden="true"
          />
          <h3 className="mt-3 text-base font-semibold">
            {isAr ? "تعذر الوصول إلى الكتالوج" : "Catalog unavailable"}
          </h3>
          <p className="mx-auto mt-2 max-w-sm text-sm text-[var(--muted-foreground)]">
            {isAr
              ? "انقطع الاتصال بمصدر البيانات. لا يعني ذلك عدم وجود نتائج — أعد المحاولة."
              : "The data source could not be reached. That does not mean no results — try again."}
          </p>
          <button
            type="button"
            onClick={() => void fetchPage(1, true)}
            className="mt-4 rounded-full bg-[#1d1d1f] px-6 py-2.5 text-sm font-normal text-white transition-opacity hover:opacity-90"
          >
            {isAr ? "إعادة المحاولة" : "Retry"}
          </button>
        </div>
      )}

      {/* Empty state — only for an HONEST empty search. */}
      {!failed && !loading && rows.length === 0 && (
        <div className="mt-6 marble-card p-8 text-center">
          <SearchX className="mx-auto h-8 w-8 text-[var(--muted-foreground)]" aria-hidden="true" />
          <h3 className="mt-3 text-base font-semibold">
            {isEgypt
              ? isAr
                ? "لا نتائج في الأطعمة المصرية والعربية"
                : "No results in the Egyptian & Arabic foods"
              : isAr
                ? "لا نتائج في الكتالوج المفتوح"
                : "No catalog results"}
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-[var(--muted-foreground)]">
            {isEgypt
              ? isAr
                ? "هذه المكتبة 303 أصناف مصرية وعربية موثقة — جرّب كلمة أبسط أو ابحث بالإنجليزية، أو انتقل إلى المكتبات الأوسع."
                : "This library carries 303 documented Egyptian & Arabic foods — try a simpler word or the English spelling, or switch to the wider libraries."
              : isAr
                ? "الكتالوج المفتوح أسماؤه لاتينية في الغالب (منتجات وUSDA)؛ البحث العربي يعمل على الأسماء العربية الموثقة في الحزم المنسّقة. جرّب الكلمة بالإنجليزية، أو ابحث في المكتبة المنسقة ذات الأسماء العربية."
                : "The open catalog carries mostly Latin names (products + USDA); Arabic-script search matches the documented Arabic names in the curated packs. Try the English word, or search the curated library with Arabic names."}
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <Link
              href={buildFoodsHref(base, query, { tab: "library", page: 1 })}
              className="rounded-full bg-[#1d1d1f] px-6 py-2.5 text-sm font-normal text-white transition-opacity hover:opacity-90"
            >
              {isAr
                ? `ابحث في المكتبة المنسّقة (${FOODS_COUNT.toLocaleString("en-US")})`
                : `Search the curated library (${FOODS_COUNT.toLocaleString("en-US")})`}
            </Link>
            <Link
              href={buildFoodsHref(base, query, {
                tab: isEgypt ? "catalog" : "egypt",
                page: 1,
              })}
              className="rounded-full bg-[var(--tint)] px-6 py-2.5 text-sm font-normal text-[var(--text)] ring-1 ring-[var(--edge)] transition-opacity hover:opacity-90"
            >
              {isEgypt
                ? isAr
                  ? `ابحث في الكتالوج المفتوح (${CATALOG_TOTAL_ROWS.toLocaleString("en-US")} سجلًا)`
                  : `Search the open catalog (${CATALOG_TOTAL_ROWS.toLocaleString("en-US")} records)`
                : isAr
                  ? `الأطعمة المصرية والعربية (${EGYPT_ARAB_PACK_COUNT.toLocaleString("en-US")} صنفًا)`
                  : `Egyptian & Arabic foods (${EGYPT_ARAB_PACK_COUNT.toLocaleString("en-US")} foods)`}
            </Link>
          </div>
        </div>
      )}

      {/* The rows. */}
      {rows.length > 0 && (
        <ul className="mt-4 space-y-3" aria-busy={loading}>
          {rows.map((row) => {
            const key = row.catalogId ?? row.name;
            const isOpen = expanded === key;
            const group = CATALOG_SOURCE_GROUPS.find((g) =>
              row.sourceCode ? g.values.includes(row.sourceCode) : false,
            );
            const catLabel = row.category
              ? catMap.get(row.category)
              : undefined;
            return (
              <li key={key} className="marble-card overflow-hidden">
                <div className="p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <h3
                        className="text-sm font-semibold tracking-tight"
                        dir="auto"
                      >
                        {/* FOODS-LIBRARY-COMPLETION (2026-12-09): every row
                            now opens its own detail page — bilingual names,
                            the per-gram calculator, the record's source +
                            accuracy tier + recipe (the pack dishes).
                            FOODS-LIBRARY-VISIBILITY (2026-12-10): the href
                            was DOUBLE-PATHED («/foods/foods/catalog/…» —
                            base already carries /foods) and 404'd every
                            row click on BOTH locales; measured live by
                            clicking the koshari row from the Egypt tab.
                            base + /catalog/<id> is the correct route. */}
                        {row.catalogId ? (
                          <Link
                            href={`${base}/catalog/${encodeURIComponent(row.catalogId)}`}
                            className="transition-colors hover:text-[#0071e3]"
                          >
                            {row.name}
                          </Link>
                        ) : (
                          row.name
                        )}
                      </h3>
                      {/* the pack rows' Arabic name rides the aliases — shown
                          beside the Latin name (the bilingual-names law). */}
                      {row.aliases &&
                        row.aliases.find((a) => /[\u0600-\u06FF]/.test(a)) && (
                          <p
                            className="mt-0.5 text-xs text-[var(--muted-foreground)]"
                            dir="rtl"
                          >
                            {row.aliases.find((a) => /[\u0600-\u06FF]/.test(a))}
                          </p>
                        )}
                      {row.brand && (
                        <p className="mt-0.5 text-xs text-[var(--muted-foreground)]" dir="auto">
                          {row.brand}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-full bg-[var(--tint)] px-2 py-0.5 text-[10px] font-medium text-[var(--muted-foreground)]">
                        {isAr ? group?.ar ?? "كتالوج" : group?.en ?? "Catalog"}
                      </span>
                      {row.accuracyTier !== undefined && (
                        <span className="rounded-full bg-[var(--tint)] px-2 py-0.5 text-[10px] font-medium text-[var(--muted-foreground)]">
                          {isAr
                            ? CATALOG_TIER_LABELS[row.accuracyTier]?.ar ?? `طبقة ${row.accuracyTier}`
                            : CATALOG_TIER_LABELS[row.accuracyTier]?.en ?? `Tier ${row.accuracyTier}`}
                        </span>
                      )}
                      {row.category && (
                        <span className="rounded-full bg-[var(--tint)] px-2 py-0.5 text-[10px] font-medium text-[var(--muted-foreground)]" dir="auto">
                          {isAr ? catLabel?.ar ?? row.category : catLabel?.en ?? row.category}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Macros per 100g — the page's own color convention. */}
                  <div className="mt-3 grid grid-cols-4 gap-1.5">
                    <div className="rounded bg-white px-1.5 py-1 text-center">
                      <p className="text-xs font-semibold leading-tight text-[#0071e3]">
                        {row.per100g.calories}
                      </p>
                      <p className="text-[9px] font-normal leading-tight text-[var(--muted-foreground)]">
                        {isAr ? "سعرة" : "kcal"}
                      </p>
                    </div>
                    <div className="rounded bg-white px-1.5 py-1 text-center">
                      <p className="text-xs font-semibold leading-tight text-[#34c759]">
                        {row.per100g.protein}
                      </p>
                      <p className="text-[9px] font-normal leading-tight text-[var(--muted-foreground)]">
                        {isAr ? "بروتين" : "Protein"}
                      </p>
                    </div>
                    <div className="rounded bg-white px-1.5 py-1 text-center">
                      <p className="text-xs font-semibold leading-tight text-[#ff9500]">
                        {row.per100g.carbs}
                      </p>
                      <p className="text-[9px] font-normal leading-tight text-[var(--muted-foreground)]">
                        {isAr ? "كربوهيدرات" : "Carbs"}
                      </p>
                    </div>
                    <div className="rounded bg-white px-1.5 py-1 text-center">
                      <p className="text-xs font-semibold leading-tight text-[#ff3b30]">
                        {row.per100g.fat}
                      </p>
                      <p className="text-[9px] font-normal leading-tight text-[var(--muted-foreground)]">
                        {isAr ? "دهون" : "Fat"}
                      </p>
                    </div>
                  </div>

                  {/* Expand / actions. */}
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setExpanded(isOpen ? null : key)}
                      aria-expanded={isOpen}
                      className="inline-flex items-center gap-1 rounded-full bg-[var(--tint)] px-3 py-1.5 text-xs font-medium text-[var(--muted-foreground)] transition-colors hover:text-[var(--text)]"
                    >
                      {isOpen ? (
                        <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {isAr ? "التفاصيل والمغذيات الدقيقة" : "Details & micronutrients"}
                    </button>
                    <Link
                      href="/diary"
                      className="inline-flex items-center gap-1 rounded-full bg-[var(--tint)] px-3 py-1.5 text-xs font-medium text-[var(--muted-foreground)] transition-colors hover:text-[var(--text)]"
                      title={
                        isAr
                          ? "افتح يومية الطعام — هذا الصنف متاح من بحثها الموحد (المسار بلا مرآة عربية — الواجهة تتبع لغتك)"
                          : "Open the food diary — this row is reachable from its unified search"
                      }
                    >
                      <Utensils className="h-3.5 w-3.5" aria-hidden="true" />
                      {isAr ? "سجّله في يوميتك" : "Log it in your diary"}
                    </Link>
                    <Link
                      href={isAr ? "/ar/meal-planner" : "/meal-planner"}
                      className="inline-flex items-center gap-1 rounded-full bg-[var(--tint)] px-3 py-1.5 text-xs font-medium text-[var(--muted-foreground)] transition-colors hover:text-[var(--text)]"
                      title={
                        isAr
                          ? "ابنِ وجبة من هذا الصنف في مخطط الوجبات"
                          : "Build a meal around it in the meal planner"
                      }
                    >
                      <Pizza className="h-3.5 w-3.5" aria-hidden="true" />
                      {isAr ? "ابنِ وجبة" : "Build a meal"}
                    </Link>
                  </div>

                  {/* The expanded detail — micros (per 100g, source-documented),
                      serving options, barcode. Absent means absent. */}
                  {isOpen && (
                    <div className="mt-3 rounded-xl bg-[var(--tint)] p-3">
                      {row.micros && Object.keys(row.micros).length > 0 ? (
                        <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 sm:grid-cols-3">
                          {MICRO_LABELS.filter(
                            (m) =>
                              row.micros &&
                              Number.isFinite(row.micros[m.key]) &&
                              row.micros[m.key] > 0,
                          ).map((m) => (
                            <p key={m.key} className="text-[11px] text-[var(--muted-foreground)]">
                              <span className="font-medium text-[var(--text)]">
                                {row.micros![m.key]}
                              </span>{" "}
                              {isAr ? m.ar : m.en}
                            </p>
                          ))}
                        </div>
                      ) : (
                        <p className="text-[11px] text-[var(--muted-foreground)]">
                          {isAr
                            ? "لا مغذيات دقيقة موثقة لهذا السجل."
                            : "No micronutrients documented for this record."}
                        </p>
                      )}
                      {row.servingOptions && row.servingOptions.length > 0 && (
                        <p className="mt-2 text-[11px] text-[var(--muted-foreground)]">
                          <span className="font-medium text-[var(--text)]">
                            {isAr ? "خيارات التقديم:" : "Serving options:"}
                          </span>{" "}
                          {row.servingOptions.map((s) => s.label).join(" · ")}
                        </p>
                      )}
                      {row.fiber != null && (
                        <p className="mt-2 text-[11px] text-[var(--muted-foreground)]">
                          <span className="font-medium text-[var(--text)]">
                            {isAr ? `الألياف: ${row.fiber} جم` : `Fiber: ${row.fiber}g`}
                          </span>{" "}
                          {isAr ? "لكل 100 جم كما وثّقها المصدر" : "per 100g as documented by the source"}
                        </p>
                      )}
                      {row.barcode && (
                        <p className="mt-2 text-[11px] text-[var(--muted-foreground)]" dir="ltr">
                          <span className="font-medium text-[var(--text)]">
                            {isAr ? "الباركود:" : "Barcode:"}
                          </span>{" "}
                          {row.barcode}
                        </p>
                      )}
                      {row.defaultGrams && row.defaultGrams !== 100 && (
                        <p className="mt-2 text-[11px] text-[var(--muted-foreground)]">
                          {isAr
                            ? `الحصة الافتراضية الموثقة: ${row.defaultGrams} جم`
                            : `Documented default portion: ${row.defaultGrams}g`}
                        </p>
                      )}
                      <p className="mt-2 text-[10px] text-[var(--muted-foreground)] opacity-80">
                        {isAr
                          ? "القيم لكل 100 جم كما وثّقها المصدر — تجميد القيم يحدث لحظة التسجيل في اليومية."
                          : "Values per 100g as documented by the source — freezing happens at diary logging time."}
                      </p>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {/* Loading + the infinite-scroll sentinel + the explicit button. */}
      <div ref={sentinelRef} aria-hidden="true" className="h-px" />
      {loading && (
        <div className="mt-6 flex items-center justify-center gap-2 py-4 text-sm text-[var(--muted-foreground)]">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          {isAr ? "جارٍ التحميل…" : "Loading…"}
        </div>
      )}
      {!loading && hasMore && !failed && (
        <div className="mt-6 text-center">
          <button
            type="button"
            onClick={loadMore}
            className="rounded-full bg-[var(--tint)] px-7 py-2.5 text-sm font-medium text-[var(--text)] transition-colors hover:bg-[var(--card)]"
          >
            {isAr ? "تحميل المزيد" : "Load more"}
          </button>
        </div>
      )}

      {/* The pinned measurement footer — records vs unique names; the
          Egypt tab pins its own family count + provenance instead. */}
      <p className="mt-8 text-center text-xs text-[var(--muted-foreground)] opacity-80">
        {isEgypt ? (
          isAr ? (
            <>
              الأطعمة المصرية والعربية: {fmt(EGYPT_ARAB_PACK_COUNT)} صنفًا موثقًا — ألّفها فريق Alkemos من مصادر موثقة وأُصدرت برخصة النطاق العام (CC0) —{" "}
              <Link href="/ar/data-credits" className="underline underline-offset-2 hover:opacity-80">
                مصادر البيانات والإسناد
              </Link>
            </>
          ) : (
            <>
              Egyptian & Arabic foods: {fmt(EGYPT_ARAB_PACK_COUNT)} documented foods — authored by the Alkemos team from documented sources, released CC0 —{" "}
              <Link href="/data-credits" className="underline underline-offset-2 hover:opacity-80">
                data sources &amp; credits
              </Link>
            </>
          )
        ) : isAr ? (
          <>
            الكتالوج المفتوح: {fmt(CATALOG_TOTAL_ROWS)} سجلًا غذائيًا ·{" "}
            {fmt(CATALOG_UNIQUE_NAMES)} اسمًا فريدًا —{" "}
            <Link href="/ar/data-credits" className="underline underline-offset-2 hover:opacity-80">
              مصادر البيانات والإسناد
            </Link>
          </>
        ) : (
          <>
            Open catalog: {fmt(CATALOG_TOTAL_ROWS)} records ·{" "}
            {fmt(CATALOG_UNIQUE_NAMES)} unique names —{" "}
            <Link href="/data-credits" className="underline underline-offset-2 hover:opacity-80">
              data sources &amp; credits
            </Link>
          </>
        )}
      </p>
    </div>
  );
}

function FilterPill({
  active,
  label,
  onClick,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`rounded-full px-3 py-1 text-xs font-medium transition-all ${
        active
          ? "bg-[var(--text)] text-[var(--bg)]"
          : "bg-[var(--tint)] text-[var(--muted-foreground)] hover:text-[var(--text)]"
      }`}
    >
      {label}
    </button>
  );
}
