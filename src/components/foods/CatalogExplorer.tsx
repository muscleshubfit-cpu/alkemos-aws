"use client";

/**
 * CatalogExplorer — the Food Library's CATALOG tab (FEATURE-DISCOVERY
 * 2026-12-05): the open food catalog (148,042 records) browsable and
 * searchable from /foods itself, no longer discoverable only through
 * the meal planner's combobox.
 *
 * ARCHITECTURE (the bundle + origin laws):
 *   • ZERO catalog data ships to the browser — every page comes from
 *     /api/catalog-foods (PostgREST read, exactly 20 rows per request).
 *   • CATALOG-PAGINATION (2026-12-10, owner order «ترقيم صفحات القوائم»):
 *     the numbered pager REPLACES the old infinite scroll — every page
 *     is a plain URL (?page=N&csrc=&ctier=&ccat=&q=) that is
 *     shareable, returnable (back/forward), and crawlable; only the
 *     CURRENT 20 rows are ever fetched (never the whole list, never an
 *     ever-growing DOM).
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
 *   • FOODS-IN-PLACE-ADD (2026-12-10, owner order «إصلاح تجربة إضافة
 *     الأطعمة»): the row's two tool actions ADD IN PLACE —
 *     «سجّله في يوميتك» opens the INLINE diary panel (meal period +
 *     the documented serving + a live preview → addLog, the diary's
 *     own frozen-snapshot write path) and «ابنِ وجبة» opens the INLINE
 *     meal panel (→ the planner's own localStorage draft). NO
 *     navigation, NO drawer: the member stays in the library and adds
 *     SEVERAL items in a row (the owner's item 3). After each add the
 *     panel + the SessionBasketBar offer BOTH review destinations —
 *     the diary and the meal builder (item 4). The retired ?add=
 *     deep links remain on the DETAIL pages and behind the anonymous
 *     diary ask (the auth bounce still preserves the item through
 *     login — LOGIN-FLOW-REPAIR-2).
 *   • THE DETAILS LAW (owner item 1): «التفاصيل والمغذيات الدقيقة»
 *     expands INLINE inside the card — never a drawer — and SEVERAL
 *     rows may stay open at once (the retired one-at-a-time accordion
 *     silently closed the previous row's details).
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
import { ServerPagination } from "@/components/ServerPagination";
import { buildFoodsHref, type FoodsQuery } from "@/components/foods/url";
// FOODS-IN-PLACE-ADD (2026-12-10): the INLINE add panel + the session
// basket bar — the row's two tool actions now ADD IN PLACE (no
// navigation, no drawer), so several items can be added in a row.
// FOODS-UNIFY-INPLACE-ADD (2026-12-11): the panel's row now comes from
// the ONE mapping module (foods-add-shared.ts) — same write paths, one
// law for every food surface.
import { InPlaceAddPanel } from "@/components/foods/InPlaceAddPanel";
import { SessionBasketBar } from "@/components/foods/SessionBasketBar";
import { catalogApiRowToAddRow } from "@/lib/foods-add-shared";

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

/** The script-aware direction of a display name — each name gets its OWN
 * dir so an Arabic name never inherits the Latin row's direction (and
 * vice versa); this is what keeps the two names from colliding. */
const dirOf = (s: string): "rtl" | "ltr" =>
  /[\u0600-\u06FF]/.test(s) ? "rtl" : "ltr";

/** The row's documented household serving — the FIRST non-weight option
 * (cup/tbsp/portion…) exactly as the source recorded it; NEVER an
 * invented weight. null when the row documents none. */
function documentedServing(
  row: CatalogRow,
): { amount: number; unit: string; grams: number } | null {
  const s = row.servingOptions?.find((o) => o.id !== "g" && o.id !== "oz");
  if (!s) return null;
  return { amount: s.defaultAmount, unit: s.unit, grams: s.grams };
}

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

  // ── The URL is the single source of truth (CATALOG-PAGINATION law):
  // page + every filter come from the parsed ?searchParams — shareable,
  // back/forward-safe, and honest about what is on screen.
  const page = query.page;
  const sourceGroup = isEgypt ? EGYPT_ARAB_LIBRARY.id : query.csrc;
  const tier = query.ctier;
  const category = query.ccat;

  const [search, setSearch] = useState(query.q);
  const [rows, setRows] = useState<CatalogRow[]>([]);
  const [total, setTotal] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  // FOODS-IN-PLACE-ADD — the details law (owner order item 1): the
  // «التفاصيل والمغذيات الدقيقة» button expands INLINE inside the card
  // (never a drawer, never a navigation) and SEVERAL rows may be open at
  // once — the retired single-`expanded` accordion silently closed the
  // previous row when a second was opened, which read as details
  // "disappearing" while comparing foods.
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  // The row currently showing the in-place add panel (one at a time —
  // the panel is a focused action, unlike the passive details).
  const [adding, setAdding] = useState<{ key: string; mode: "diary" | "meal" } | null>(null);

  const toggleExpanded = (key: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  // The debounced search text — the EFFECTIVE query the URL will carry.
  const [debounced, setDebounced] = useState(query.q);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sync the input when the URL's q changes EXTERNALLY (tab switch,
  // back/forward — the curated tab shares the same param). Only when it
  // differs from our own debounced value — never clobber in-flight
  // typing while our own router.replace is still landing.
  useEffect(() => {
    if (query.q !== debounced) {
      setSearch(query.q);
      setDebounced(query.q);
    }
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
    // A FRESH query (a real keystroke settle) resets to page 1 — but a
    // mount/back/forward (debounced === the URL's q) NEVER rewrites the
    // URL: a shared ?page=N link must survive its own load (the measured
    // defect: opening ?q=…&page=2 directly was bounced back to page 1).
    if (debounced === query.q) return;
    const href = buildFoodsHref(base, query, {
      q: debounced,
      tab: isEgypt ? "egypt" : "catalog",
      page: 1,
    });
    router.replace(href, { scroll: false });
  }, [debounced]);

  /** Fetch the URL's CURRENT page — exactly PAGE_SIZE rows, replaced
   * (never appended). The exact count is requested only while unknown
   * for the current filter set (`countedFor` signature); pagination
   * within the same result set reuses the held total (no repeated
   * full-table counts on every page hop). */
  const countedFor = useRef<string | null>(null);
  const fetchGeneration = useRef(0);

  const fetchPage = useCallback(
    async (targetPage: number) => {
      const signature = `${debounced}|${sourceGroup}|${tier}|${category}`;
      const wantCount = countedFor.current !== signature;
      const generation = ++fetchGeneration.current;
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
        if (!wantCount) params.set("withCount", "0");
        const res = await fetch(`/api/catalog-foods?${params.toString()}`);
        if (!res.ok) throw new Error(String(res.status));
        const data = (await res.json()) as ApiResponse;
        if (generation !== fetchGeneration.current) return; // superseded
        // The clamp's truth: the response's total when it carries one,
        // else the HELD total (withCount=0 pages reuse it) — either way
        // an out-of-range page link folds back to the LAST honest page.
        const effectiveTotal = data.total ?? (wantCount ? null : total);
        if (effectiveTotal !== null) {
          const maxPages = Math.max(1, Math.ceil(effectiveTotal / PAGE_SIZE));
          if (targetPage > maxPages) {
            // An out-of-range page link (a stale share under a list that
            // shrank) folds back to the LAST honest page — the URL stays
            // the truth; an empty page-999 response is never shown as
            // «no results» (that would be a lie).
            if (data.total !== null) {
              setTotal(data.total);
              countedFor.current = signature;
            }
            router.replace(
              buildFoodsHref(base, query, { page: maxPages }) +
                "#catalog-results-top",
              { scroll: false },
            );
            return; // the page change re-runs the fetch with the clamped page
          }
        }
        if (data.total !== null) {
          setTotal(data.total);
          countedFor.current = signature;
        } else if (wantCount) {
          // The count was skipped/failed but was wanted — keep it unknown
          // so the next fetch tries again (never a guessed total).
          setTotal(null);
        }
        setRows(data.rows);
      } catch {
        if (generation !== fetchGeneration.current) return;
        setFailed(true);
        setRows([]);
      } finally {
        if (generation === fetchGeneration.current) setLoading(false);
      }
    },
    [debounced, sourceGroup, tier, category],
  );

  // The URL state drives every read: mount, page change, filter change,
  // back/forward — one law, one path. The q in the URL is authoritative
  // (it equals `debounced` after the debounce settle).
  useEffect(() => {
    void fetchPage(page);
    setExpanded(new Set());
    setAdding(null);
  }, [fetchPage, page]);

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
    router.push(
      buildFoodsHref(base, query, {
        ...(isEgypt ? {} : { csrc: "all", ctier: "all" }),
        ccat: "all",
        page: 1,
      }),
    );
  };

  const setFilter = (over: Partial<FoodsQuery>) => {
    router.push(buildFoodsHref(base, query, { ...over, page: 1 }));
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
              ? `من المكتبة المنسقة (${libraryMatches.length}+)، بأسماء عربية وإنجليزية:`
              : `From the curated library (${libraryMatches.length}+), with Arabic & English names:`}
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

      {/* Practical filters — URL-state links (CATALOG-PAGINATION law):
          the catalog tab: source group (pills) + tier + category. The
          Egypt tab: ONLY its own 12-category filter (the source is the
          pack itself, and every row is tier 1). Every choice lands in
          the URL and resets to page 1 — shareable + back-safe. */}
      <div className="mt-4 space-y-3">
        {!isEgypt && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-[var(--muted-foreground)]">
              {isAr ? "المصدر:" : "Source:"}
            </span>
            <FilterPill
              active={sourceGroup === "all"}
              label={isAr ? "الكل" : "All"}
              onClick={() => setFilter({ csrc: "all" })}
            />
            {CATALOG_SOURCE_GROUPS.map((g) => (
              <FilterPill
                key={g.id}
                active={sourceGroup === g.id}
                label={isAr ? g.ar : g.en}
                onClick={() => setFilter({ csrc: g.id })}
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
                onChange={(e) => setFilter({ ctier: e.target.value })}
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
              onChange={(e) => setFilter({ ccat: e.target.value })}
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

      {/* The count line — exact when counted, honest otherwise. The
          pager's anchor: a page hop lands here, not at the page top. */}
      <p
        id="catalog-results-top"
        className="mt-6 scroll-mt-24 text-sm font-normal text-[var(--muted-foreground)]"
        aria-live="polite"
      >
        {failed
          ? isAr
            ? "تعذر الوصول إلى الكتالوج. حاول مرة أخرى"
            : "Could not reach the catalog. Try again"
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
              ? "انقطع الاتصال بمصدر البيانات. لا يعني ذلك عدم وجود نتائج. أعد المحاولة."
              : "The data source could not be reached. That does not mean there are no results. Try again."}
          </p>
          <button
            type="button"
            onClick={() => void fetchPage(page)}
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
                ? "تضم هذه المكتبة 303 أصناف مصرية وعربية موثقة. جرّب كلمة أبسط أو ابحث بالإنجليزية، أو انتقل إلى المكتبات الأوسع."
                : "This library carries 303 documented Egyptian & Arabic foods. Try a simpler word or the English spelling, or switch to the wider libraries."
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

      {/* The session basket bar — FOODS-IN-PLACE-ADD item 4: after any
          in-place add, the live counts + the two review destinations sit
          ABOVE the results (survives pagination — session-scoped). */}
      <SessionBasketBar lang={lang} />

      {/* The rows. */}
      {rows.length > 0 && (
        <ul className="mt-4 space-y-3" aria-busy={loading}>
          {rows.map((row) => {
            const key = row.catalogId ?? row.name;
            const isOpen = expanded.has(key);
            const addingThis = adding?.key === key ? adding : null;
            const group = CATALOG_SOURCE_GROUPS.find((g) =>
              row.sourceCode ? g.values.includes(row.sourceCode) : false,
            );
            const catLabel = row.category
              ? catMap.get(row.category)
              : undefined;
            // CARD-BILINGUAL-LAW (2026-12-10): the UI language's name is
            // the PRIMARY (clear size + weight); the other language rides
            // BELOW it, smaller but readable, each with its OWN dir —
            // the mobile squeeze measured in the owner's screenshots
            // (names crushed beside the badges) is structurally gone.
            const arabicAlias = row.aliases?.find((a) =>
              /[\u0600-\u06FF]/.test(a),
            );
            const primaryName = isAr
              ? arabicAlias ?? row.name
              : row.name;
            const secondaryName =
              isAr
                ? arabicAlias && arabicAlias !== row.name
                  ? row.name
                  : undefined
                : arabicAlias && arabicAlias !== row.name
                  ? arabicAlias
                  : undefined;
            const serving = documentedServing(row);
            // FOODS-IN-PLACE-ADD: the retired deep-link hrefs (diary /
            // planner) are gone from the rows — the buttons now add in
            // place. The DETAIL PAGES keep their deep links (the
            // in-place panel is the library-rows surface).
            return (
              <li key={key} className="marble-card overflow-hidden">
                <div className="p-4">
                  {/* Names FIRST — full width, never squeezed beside badges. */}
                  <div className="min-w-0">
                    <h3
                      className="text-[15px] font-semibold leading-snug tracking-tight"
                      dir={dirOf(primaryName)}
                    >
                      {/* FOODS-LIBRARY-COMPLETION (2026-12-09): every row
                          now opens its own detail page — bilingual names,
                          the per-gram calculator, the record's source +
                          accuracy tier + recipe (the pack dishes).
                          FOODS-LIBRARY-VISIBILITY (2026-12-10): base +
                          /catalog/<id> is the correct route. */}
                      {row.catalogId ? (
                        <Link
                          href={`${base}/catalog/${encodeURIComponent(row.catalogId)}`}
                          className="transition-colors hover:text-[#0071e3]"
                        >
                          {primaryName}
                        </Link>
                      ) : (
                        primaryName
                      )}
                    </h3>
                    {/* the other language's name — its own direction, so
                        the two never collide. */}
                    {secondaryName && (
                      <p
                        className="mt-0.5 text-xs font-normal leading-snug text-[var(--muted-foreground)]"
                        dir={dirOf(secondaryName)}
                      >
                        {secondaryName}
                      </p>
                    )}
                    {row.brand && (
                      <p className="mt-0.5 text-xs text-[var(--muted-foreground)]" dir="auto">
                        {row.brand}
                      </p>
                    )}
                  </div>

                  {/* Badges — their OWN wrapping row, below the names. */}
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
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

                  {/* The DOCUMENTED serving — visible without expanding
                      (owner order 2026-12-10: the serving weight/size
                      must not hide behind the drawer). Absent = absent. */}
                  {serving && (
                    <p
                      className="mt-2 text-[11px] font-normal text-[var(--muted-foreground)]"
                      dir={isAr ? "rtl" : "ltr"}
                    >
                      <span className="font-medium text-[var(--text)]">
                        {isAr ? "حصة موثقة:" : "Documented serving:"}
                      </span>{" "}
                      {serving.amount} {serving.unit} = {serving.grams}
                      {isAr ? " جم" : "g"}
                    </p>
                  )}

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

                  {/* Expand / actions — FOODS-IN-PLACE-ADD (owner order
                      2026-12-10 items 1+3): the details button expands
                      INLINE (several rows may stay open — the details
                      law), and the two tool buttons ADD IN PLACE — a
                      press opens the INLINE add panel under the row (no
                      navigation, no drawer): the member stays in the
                      library and can add several items in a row. */}
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleExpanded(key)}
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
                          ? "أضِف هذا الصنف إلى يوميتك هنا دون مغادرة المكتبة"
                          : "Add this food to your diary right here without leaving the library"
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
                          addingThis?.mode === "meal"
                            ? null
                            : { key, mode: "meal" },
                        )
                      }
                      aria-expanded={addingThis?.mode === "meal"}
                      title={
                        isAr
                          ? "أضِف هذا الصنف إلى بناء الوجبة هنا دون مغادرة المكتبة"
                          : "Add this food to your meal build right here without leaving the library"
                      }
                      className="inline-flex items-center gap-1 rounded-full bg-[var(--tint)] px-3 py-1.5 text-xs font-medium text-[var(--muted-foreground)] transition-colors hover:text-[var(--text)]"
                    >
                      <Pizza className="h-3.5 w-3.5" aria-hidden="true" />
                      {isAr ? "ابنِ وجبة" : "Build a meal"}
                    </button>
                  </div>

                  {/* The INLINE add panel — the focused in-place action
                      (diary or meal mode), directly under the actions.
                      FOODS-UNIFY-INPLACE-ADD: the row is mapped through
                      the ONE shared module — the panel is source-agnostic. */}
                  {addingThis && (
                    <InPlaceAddPanel
                      row={catalogApiRowToAddRow(row)}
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
                      {/* TOOL-SERVING-TRUTH: defaultGrams now means ONLY the
                          documented serving weight (mapCatalogRow sets it
                          solely from serving_weight_grams — the retired
                          100 basis fallback is gone), so presence alone
                          decides: a genuinely documented 100g serving
                          shows too; absence = absent. */}
                      {row.defaultGrams && (
                        <p className="mt-2 text-[11px] text-[var(--muted-foreground)]">
                          {isAr
                            ? `الحصة الافتراضية الموثقة: ${row.defaultGrams} جم`
                            : `Documented default portion: ${row.defaultGrams}g`}
                        </p>
                      )}
                      <p className="mt-2 text-[10px] text-[var(--muted-foreground)] opacity-80">
                        {isAr
                          ? "القيم لكل 100 جم كما وثّقها المصدر. تجميد القيم يحدث لحظة التسجيل في اليومية."
                          : "Values per 100g as documented by the source. Freezing happens at diary logging time."}
                      </p>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {/* Loading. */}
      {loading && (
        <div className="mt-6 flex items-center justify-center gap-2 py-4 text-sm text-[var(--muted-foreground)]">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          {isAr ? "جارٍ التحميل…" : "Loading…"}
        </div>
      )}

      {/* CATALOG-PAGINATION: the numbered pager — plain links, 20 rows per
          page, every page URL shareable (page + q + all filters), the
          anchor scrolls back to the results top. Zero infinite scroll,
          zero unbounded DOM. */}
      {!loading && !failed && total !== null && total > 0 && (
        <ServerPagination
          page={page}
          pageSize={PAGE_SIZE}
          total={total}
          isAr={isAr}
          buildHref={(n) =>
            buildFoodsHref(base, query, { page: n }) + "#catalog-results-top"
          }
          className="mt-10"
        />
      )}

      {/* The pinned measurement footer — records vs unique names; the
          Egypt tab pins its own family count + provenance instead. */}
      <p className="mt-8 text-center text-xs text-[var(--muted-foreground)] opacity-80">
        {isEgypt ? (
          isAr ? (
            <>
              الأطعمة المصرية والعربية: {fmt(EGYPT_ARAB_PACK_COUNT)} صنفًا موثقًا، ألّفها فريق Alkemos من مصادر موثقة وأُصدرت برخصة النطاق العام (CC0). انظر{" "}
              <Link href="/ar/data-credits" className="underline underline-offset-2 hover:opacity-80">
                مصادر البيانات والإسناد
              </Link>
            </>
          ) : (
            <>
              Egyptian & Arabic foods: {fmt(EGYPT_ARAB_PACK_COUNT)} documented foods, authored by the Alkemos team from documented sources and released CC0. See{" "}
              <Link href="/data-credits" className="underline underline-offset-2 hover:opacity-80">
                data sources &amp; credits
              </Link>
            </>
          )
        ) : isAr ? (
          <>
            الكتالوج المفتوح: {fmt(CATALOG_TOTAL_ROWS)} سجلًا غذائيًا ·{" "}
            {fmt(CATALOG_UNIQUE_NAMES)} اسمًا فريدًا ·{" "}
            <Link href="/ar/data-credits" className="underline underline-offset-2 hover:opacity-80">
              مصادر البيانات والإسناد
            </Link>
          </>
        ) : (
          <>
            Open catalog: {fmt(CATALOG_TOTAL_ROWS)} records ·{" "}
            {fmt(CATALOG_UNIQUE_NAMES)} unique names ·{" "}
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
