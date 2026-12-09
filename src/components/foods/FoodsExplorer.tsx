import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { PageBanner } from "@/components/PageBanner";
import { SearchX } from "lucide-react";
import { ImageWithFallback } from "@/components/ui/image-with-fallback";
import { ServerPagination } from "@/components/ServerPagination";
import { MembershipPromo, ExploreMore } from "@/components/PageBottomPromo";
import { FoodsFilters } from "@/components/foods/FoodsFilters";
import { CatalogExplorer, type LibraryMatchRow } from "@/components/foods/CatalogExplorer";
import { buildFoodsHref, type FoodsQuery } from "@/components/foods/url";
import { filterFoods } from "@/lib/foods";
import { FOOD_COLLECTIONS } from "@/lib/hub-collections";
// GROWTH-PLAN batch 11 (owner order «حسّن الروابط الداخلية»): the ranked
// nutrient lists join the library surface — the /foods hub previously
// linked the 10 collections but none of the 15 database-ranked lists,
// leaving the family reachable only from collection hubs and sitemaps.
import { NUTRIENT_LISTS } from "@/lib/food-nutrient-lists";
// FEATURE-DISCOVERY (2026-12-05; cards FEATURE-DISCOVERY-REPAIR
// 2026-12-05): the pinned catalog numbers (records AND unique names —
// both layers' honest counts) + the nutrition-tools cards — one shared
// source for both tabs' surfaces.
import {
  CATEGORY_LABELS,
  TAG_LABELS,
  POPULAR_TAGS,
  FOODS_COUNT,
  CATALOG_TOTAL_ROWS,
  CATALOG_UNIQUE_NAMES,
  EGYPT_ARAB_PACK_COUNT,
  type FoodCategory,
} from "@/lib/foods-shared";
import {
  NUTRITION_TOOLS,
  nutritionToolBadge,
  nutritionToolHref,
} from "@/lib/nutrition-tools-shared";
import { EngravedIcon } from "@/components/ThemeImg";

/**
 * SERVER-RENDERED foods explorer (performance audit 2026-09-05).
 *
 * Previously this whole page was a client component importing the
 * 8,162-food array — a ~3MB JS chunk hit every mobile visitor. Now:
 *   • the grid + filters render on the server from URL search params
 *   • the food array NEVER reaches the browser bundle
 *   • category pills / tag toggles / pagination are plain <Link>s
 *   • only the search + macro inputs are a small client island
 *
 * Rendering is dynamic (searchParams) but the filter is an in-memory
 * scan of a static array (~1-2ms) — negligible serverless cost, and
 * the client saves megabytes. SEO also improves: the grid HTML now
 * contains real food cards + links for crawlers.
 */

const PAGE_SIZE = 20;

const CATEGORIES: (FoodCategory | "all")[] = [
  "all",
  "protein",
  "carb",
  "fat",
  "vegetable",
  "fruit",
  "dairy",
  "nuts",
  "snack",
  "drink",
];

export function FoodsExplorer({
  lang,
  query,
}: {
  lang: "en" | "ar";
  query: FoodsQuery;
}) {
  const isAr = lang === "ar";
  const base = isAr ? "/ar/foods" : "/foods";

  const filtered = filterFoods({
    // parseFoodsQuery validates cat against the category set — cast is safe.
    category: query.cat as FoodCategory | "all",
    tags: query.tags,
    search: query.q,
    minProtein: query.minp ? Number(query.minp) : undefined,
    maxCarbs: query.maxc ? Number(query.maxc) : undefined,
    maxCalories: query.maxcal ? Number(query.maxcal) : undefined,
  });

  // FEATURE-DISCOVERY (2026-12-05): the CATALOG tab's bilingual bridge —
  // the curated-library rows matching the SAME ?q= (server-computed, so
  // Arabic queries land on real results even though the open catalog is
  // ~99.99% Latin-script; zero extra requests).
  const libraryMatches: LibraryMatchRow[] =
    query.tab === "catalog"
      ? filterFoods({ category: "all", tags: [], search: query.q })
          .slice(0, 8)
          .map((f) => ({
            slug: f.slug,
            name: isAr ? f.nameAr : f.nameEn,
            calories: f.per100g?.calories ?? 0,
          }))
      : [];

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page = Math.min(query.page, totalPages);
  const visibleFoods = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const hasFilters =
    query.cat !== "all" ||
    query.q !== "" ||
    query.tags.length > 0 ||
    query.minp !== "" ||
    query.maxc !== "" ||
    query.maxcal !== "";

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <SiteHeader variant="landing" />

      <main className="mx-auto max-w-6xl px-4 py-12 md:py-16">
        {/* Owner artwork page banner (Phase 127 — 12 header images are PAGE banners) */}
        <PageBanner section="foods" className="mb-10" />

        {/* Header */}
        <div className="text-center">
          <h1 className="text-3xl font-semibold tracking-tight md:text-5xl">
            {isAr ? "مكتبة الأطعمة" : "Food Library"}
          </h1>
          <p className="mx-auto mt-3 max-w-md text-base font-normal text-[var(--muted-foreground)] md:text-lg">
            {isAr
              ? "ابحث عن الأطعمة، واستعرض السعرات والماكروز، واحسب الجرامات التي تحتاجها."
              : "Search foods, see calories and macros, and calculate the grams you need."}
          </p>
          {/* FOODS-LIBRARY-VISIBILITY (2026-12-10; supersedes the
              FEATURE-DISCOVERY-REPAIR two-layer line): the honest THREE
              libraries, each named and counted — the curated library, the
              Egyptian/Arab pack (its own library surface now, not a
              filter inside the catalog), and the open catalog with BOTH
              honest numbers (records AND unique names differ — keep
              stating both). */}
          <p className="mt-2 text-sm font-normal text-[var(--muted-foreground)] opacity-80">
            {isAr ? (
              <>
                ثلاث مكتبات في صفحة واحدة — <strong className="font-semibold">المكتبة المنسّقة</strong>: {FOODS_COUNT.toLocaleString("en-US")} صنفًا مراجَعًا · <strong className="font-semibold">الأطعمة المصرية والعربية</strong>: {EGYPT_ARAB_PACK_COUNT.toLocaleString("en-US")} صنفًا موثقًا · <strong className="font-semibold">الكتالوج المفتوح</strong>: {CATALOG_TOTAL_ROWS.toLocaleString("en-US")} سجلًا غذائيًا ({CATALOG_UNIQUE_NAMES.toLocaleString("en-US")} اسمًا فريدًا)
              </>
            ) : (
              <>
                Three libraries on one page — the <strong className="font-semibold">curated library</strong>: {FOODS_COUNT.toLocaleString("en-US")} reviewed foods · <strong className="font-semibold">Egyptian &amp; Arabic foods</strong>: {EGYPT_ARAB_PACK_COUNT.toLocaleString("en-US")} documented foods · the <strong className="font-semibold">open catalog</strong>: {CATALOG_TOTAL_ROWS.toLocaleString("en-US")} food records ({CATALOG_UNIQUE_NAMES.toLocaleString("en-US")} unique names)
              </>
            )}
          </p>
          {/* SITE-CONTENT-SYNC 2026-12-05 (updated by FEATURE-DISCOVERY the
            same day): the sources/credits line stays; the catalog
            DISCOVERY itself moved from this sentence to the tab bar below
            (its own surface, per the owner's order). */}
          <p className="mt-1 text-xs font-normal text-[var(--muted-foreground)] opacity-70">
            {isAr ? (
              <a href="/ar/data-credits" className="underline underline-offset-2 hover:opacity-80">
                مصادر البيانات والإسناد
              </a>
            ) : (
              <a href="/data-credits" className="underline underline-offset-2 hover:opacity-80">
                data sources &amp; credits
              </a>
            )}
          </p>
        </div>

        {/* FEATURE-DISCOVERY-REPAIR (2026-12-05): the nutrition-tools
            cards — the library's natural companions, one tap away, each
            with its DESCRIPTION and the honest entitlement badge (free /
            with a free account / subscribers — the AI scans state their
            shared 2/day quota). The library's own card is excluded (the
            visitor is ON this page). */}
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {NUTRITION_TOOLS.filter((t) => t.href !== "/foods").map((tool) => (
            <Link
              key={tool.nameEn}
              href={nutritionToolHref(tool, isAr)}
              className="flex items-start gap-3 rounded-2xl bg-[var(--tint)] p-4 ring-1 ring-[var(--edge)] transition-transform duration-300 hover:-translate-y-0.5"
            >
              <EngravedIcon
                name={tool.icon}
                alt=""
                size={40}
                className="h-10 w-10 shrink-0"
              />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-[var(--text)]">
                  {isAr ? tool.nameAr : tool.nameEn}
                </span>
                <span
                  className={`mt-1 inline-flex max-w-full items-center rounded-full px-2 py-0.5 text-[10px] font-medium leading-snug ${
                    tool.access === "free"
                      ? "bg-[#34c759]/15 text-[#1d5f4a]"
                      : tool.access === "member"
                        ? "bg-[#0071e3]/12 text-[#0071e3]"
                        : "bg-[#8a6116]/15 text-[#8a6116]"
                  }`}
                >
                  {nutritionToolBadge(tool, isAr)}
                </span>
                <span className="mt-1.5 block text-xs font-normal leading-relaxed text-[var(--muted-foreground)]">
                  {isAr ? tool.descAr : tool.descEn}
                </span>
              </span>
            </Link>
          ))}
        </div>

        {/* FOODS-LIBRARY-VISIBILITY (2026-12-10): the THREE-library TAB
            BAR — the curated library, the Egyptian/Arab pack (its OWN
            tab + OWN search, no longer a filter buried inside the
            catalog), and the open catalog: crawlable links, counts on
            all three, shared ?q= (one search box, three libraries). */}
        <div
          role="tablist"
          aria-label={isAr ? "مكتبات الأطعمة الثلاث" : "The three food libraries"}
          className="mt-8 grid grid-cols-3 gap-1.5 rounded-2xl bg-[var(--tint)] p-1.5 sm:gap-2"
        >
          <Link
            role="tab"
            aria-selected={query.tab !== "catalog" && query.tab !== "egypt"}
            href={buildFoodsHref(base, query, { tab: "library", page: 1 })}
            className={`rounded-xl px-2 py-2.5 text-center text-[11px] font-medium leading-tight transition-all sm:px-4 sm:text-sm ${
              query.tab !== "catalog" && query.tab !== "egypt"
                ? "bg-[var(--text)] text-[var(--bg)] shadow-sm"
                : "text-[var(--muted-foreground)] hover:text-[var(--text)]"
            }`}
          >
            {isAr ? "المكتبة المنسّقة" : "Curated library"}{" "}
            <span className="text-[10px] font-normal opacity-70 sm:text-xs">
              ({FOODS_COUNT.toLocaleString("en-US")})
            </span>
          </Link>
          <Link
            role="tab"
            aria-selected={query.tab === "egypt"}
            href={buildFoodsHref(base, query, { tab: "egypt", page: 1 })}
            className={`rounded-xl px-2 py-2.5 text-center text-[11px] font-medium leading-tight transition-all sm:px-4 sm:text-sm ${
              query.tab === "egypt"
                ? "bg-[var(--text)] text-[var(--bg)] shadow-sm"
                : "text-[var(--muted-foreground)] hover:text-[var(--text)]"
            }`}
          >
            {isAr ? "المصرية والعربية" : "Egyptian & Arabic"}{" "}
            <span className="text-[10px] font-normal opacity-70 sm:text-xs">
              ({EGYPT_ARAB_PACK_COUNT.toLocaleString("en-US")})
            </span>
          </Link>
          <Link
            role="tab"
            aria-selected={query.tab === "catalog"}
            href={buildFoodsHref(base, query, { tab: "catalog", page: 1 })}
            className={`rounded-xl px-2 py-2.5 text-center text-[11px] font-medium leading-tight transition-all sm:px-4 sm:text-sm ${
              query.tab === "catalog"
                ? "bg-[var(--text)] text-[var(--bg)] shadow-sm"
                : "text-[var(--muted-foreground)] hover:text-[var(--text)]"
            }`}
          >
            {isAr ? "الكتالوج المفتوح" : "Open catalog"}{" "}
            <span className="text-[10px] font-normal opacity-70 sm:text-xs">
              ({CATALOG_TOTAL_ROWS.toLocaleString("en-US")})
            </span>
          </Link>
        </div>

        {query.tab === "catalog" ? (
          /* ── The CATALOG tab: server-rendered intro (crawlable, honest
             numbers) + the client explorer (paginated API reads — zero
             catalog data in the browser bundle). ── */
          <div className="mt-6">
            <p className="mb-4 text-sm font-normal leading-relaxed text-[var(--muted-foreground)]">
              {isAr
                ? "الكتالوج المفتوح: سجلات من USDA الأمريكي والمركز الكندي CNF ومنتجات Open Food Facts وحزم Alkemos المنسّقة — لكل سجل سعراته وماكروزه لكل 100 جم، وكثير منها يحمل المغذيات الدقيقة وخيارات التقديم والباركود. النتائج مرتّبة بجودة البيانات أولًا، وكل سجل يعرض مصدره ومستوى دقته. البحث بالعربية يعمل على الأسماء العربية الموثقة (حزمة الأطعمة المصرية/العربية في مقام أول)؛ بقية السجلات أسماؤها لاتينية."
                : "The open food catalog: records from USDA FoodData, Health Canada CNF, Open Food Facts products, and Alkemos curated packs — every record with per-100g calories and macros, many with micronutrients, serving options, and barcodes. Results rank by data quality first, and every row shows its source and accuracy tier. Arabic-script search matches the documented Arabic names (the Egyptian/Arab pack first); the remaining records carry Latin names."}
            </p>
            <CatalogExplorer
              lang={lang}
              query={query}
              base={base}
              libraryMatches={libraryMatches}
            />
          </div>
        ) : query.tab === "egypt" ? (
          /* ── FOODS-LIBRARY-VISIBILITY (2026-12-10): the EGYPT/ARAB tab —
             the 303-food CC0 pack as its OWN library: authored by the
             Alkemos team from documented sources (never copied), fully
             bilingual (the Arabic name rides every row), recipes for the
             composed dishes on their detail pages, and its own search
             (Arabic + English). A dedicated subset of the open catalog —
             shown pure: no rows from any other library mix in here. ── */
          <div className="mt-6">
            <p className="mb-4 text-sm font-normal leading-relaxed text-[var(--muted-foreground)]">
              {isAr
                ? "الأطعمة المصرية والعربية: 303 أصناف ألّفها فريق Alkemos من مصادر موثقة (وليست منسوخة) وأصدرها للنطاق العام برخصة CC0 — الكشري والملوخية والفطير والمشويات والحلويات والمشروبات، بثنائية اللغة لكل صنف ووصفة مؤلفة لكل طبق مركّب في صفحة تفاصيله. ابحث بالعربية أو الإنجليزية."
                : "Egyptian & Arabic foods: 303 foods authored by the Alkemos team from documented sources (never copied) and released to the public domain under CC0 — koshari, molokhia, feteer, grills, sweets, and drinks, every row bilingual, every composed dish carrying its authored recipe on its detail page. Search in Arabic or English."}
            </p>
            <CatalogExplorer
              lang={lang}
              query={query}
              base={base}
              libraryMatches={[]}
              variant="egypt"
            />
          </div>
        ) : (
          <>
        {/* Search + Filters */}
        <div className="mt-10 space-y-4">
          <FoodsFilters lang={lang} query={query} base={base} />

          {/* Category pills — plain links, crawlable, zero-JS */}
          <div className="flex flex-wrap gap-3">
            {CATEGORIES.map((cat) => (
              <FoodsCategoryPill
                key={cat}
                cat={cat}
                isActive={query.cat === cat}
                isAr={isAr}
                href={
                  query.cat === cat
                    ? buildFoodsHref(base, query, { cat: "all", page: 1 })
                    : buildFoodsHref(base, query, { cat, page: 1 })
                }
              />
            ))}
          </div>

          {/* Access-point fix (2026-09-14): /collections/* discoverability —
              the goal-based food collections join the library surface as
              crawlable server-rendered links (previously they had near-zero
              UI entry points). Locale-aware mirrors for AR visitors. */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-[var(--muted-foreground)]">
              {isAr ? "مجموعات جاهزة:" : "Curated collections:"}
            </span>
            {FOOD_COLLECTIONS.map((c) => (
              <Link
                key={c.slug}
                href={`${isAr ? "/ar" : ""}/collections/${c.slug}`}
                className="rounded-full bg-[var(--tint)] px-3 py-1 text-xs font-medium text-[var(--muted-foreground)] transition-colors hover:bg-[var(--card)] hover:text-[var(--text)]"
              >
                {isAr ? c.h1Ar : c.h1En}
              </Link>
            ))}
          </div>

          {/* GROWTH-PLAN batch 11: ranked lists discoverability — the 15
              database-ranked «الأطعمة الغنية بـ…» lists join the hub beside
              the collections (locale-aware mirrors). */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-[var(--muted-foreground)]">
              {isAr ? "قوائم مرتبة من قاعدة البيانات:" : "Ranked lists from the database:"}
            </span>
            {NUTRIENT_LISTS.map((l) => (
              <Link
                key={l.slug}
                href={`${isAr ? "/ar" : ""}/foods/lists/${l.slug}`}
                className="rounded-full bg-[var(--tint)] px-3 py-1 text-xs font-medium text-[var(--muted-foreground)] transition-colors hover:bg-[var(--card)] hover:text-[var(--text)]"
              >
                {isAr ? l.h1Ar : l.h1En}
              </Link>
            ))}
          </div>

          {/* Tags — plain links; clicking a tag toggles it in the URL */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-[var(--muted-foreground)]">
              {isAr ? "تصفية:" : "Filter:"}
            </span>
            {POPULAR_TAGS.map((tag) => {
              const active = query.tags.includes(tag);
              const nextTags = active
                ? query.tags.filter((t) => t !== tag)
                : [...query.tags, tag];
              return (
                <Link
                  key={tag}
                  href={buildFoodsHref(base, query, { tags: nextTags, page: 1 })}
                  aria-pressed={active}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition-all ${
                    active
                      ? "text-white"
                      : "bg-[var(--tint)] text-[var(--muted-foreground)] hover:text-[var(--text)]"
                  }`}
                  style={
                    active
                      ? { backgroundColor: TAG_LABELS[tag]?.color || "#1d1d1f" }
                      : {}
                  }
                >
                  {isAr ? TAG_LABELS[tag]?.ar : TAG_LABELS[tag]?.en}
                </Link>
              );
            })}
          </div>
        </div>

        {/* Results count — anchor for scroll-back on page change */}
        <p id="results-top" className="mt-6 scroll-mt-24 text-sm font-normal text-[var(--muted-foreground)]">
          {filtered.length.toLocaleString("en-US")}{" "}
          {isAr ? "صنف غذائي" : "foods"}
        </p>

        {/* Foods grid — server-rendered */}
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
            {/* FEATURE-DISCOVERY + FOODS-LIBRARY-VISIBILITY: the unified-search
                bridge — a curated miss gets two honest suggestions: the same
                query against the Egyptian/Arab library (303 — the likeliest
                hit for an Arabic dish query) and the open catalog
                (148,042 records). */}
            {query.q !== "" && (
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                <Link
                  href={buildFoodsHref(base, query, { tab: "egypt", page: 1 })}
                  className="rounded-full bg-[#1d1d1f] px-6 py-2.5 text-sm font-normal text-white transition-opacity hover:opacity-90"
                >
                  {isAr
                    ? `ابحث عن «${query.q}» في الأطعمة المصرية والعربية (${EGYPT_ARAB_PACK_COUNT.toLocaleString("en-US")} صنفًا)`
                    : `Search "${query.q}" in the Egyptian & Arabic foods (${EGYPT_ARAB_PACK_COUNT.toLocaleString("en-US")} foods)`}
                </Link>
                <Link
                  href={buildFoodsHref(base, query, { tab: "catalog", page: 1 })}
                  className="rounded-full bg-[var(--tint)] px-6 py-2.5 text-sm font-normal text-[var(--text)] ring-1 ring-[var(--edge)] transition-opacity hover:opacity-90"
                >
                  {isAr
                    ? `ابحث في الكتالوج المفتوح (${CATALOG_TOTAL_ROWS.toLocaleString("en-US")} سجلًا)`
                    : `Search the open catalog (${CATALOG_TOTAL_ROWS.toLocaleString("en-US")} records)`}
                </Link>
              </div>
            )}
            {hasFilters && (
              <Link
                href={base}
                className="mt-4 inline-block rounded-full bg-[var(--tint)] px-6 py-2.5 text-sm font-normal text-[var(--text)] ring-1 ring-[var(--edge)] transition-opacity hover:opacity-90"
              >
                {isAr ? "إعادة ضبط الفلاتر" : "Reset filters"}
              </Link>
            )}
          </div>
        ) : (
          <>
            <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {visibleFoods.map((food) => (
                <a
                  key={food.slug}
                  href={`${base}/${food.slug}`}
                  className="card-hover group marble-card"
                >
                  {/* Content */}
                  <div className="p-3">
                    <span className="text-[10px] font-medium text-[var(--muted-foreground)]">
                      {isAr ? CATEGORY_LABELS[food.category].ar : CATEGORY_LABELS[food.category].en}
                    </span>
                    {/* CARD-BILINGUAL-LAW (2026-12-10, owner order «تصميم بطاقات
                        العناصر»): the UI language's name is the PRIMARY —
                        clear size + weight — and the other language rides
                        below it, smaller but readable, EACH with its own
                        dir so the two scripts never collide. */}
                    <h3
                      className="mt-1 text-sm font-semibold tracking-tight"
                      dir={isAr ? "rtl" : "ltr"}
                    >
                      {isAr ? food.nameAr : food.nameEn}
                    </h3>
                    <p
                      className="mt-0.5 text-[11px] font-normal leading-snug text-[var(--muted-foreground)]"
                      dir={isAr ? "ltr" : "rtl"}
                    >
                      {isAr ? food.nameEn : food.nameAr}
                    </p>
                    {/* The DOCUMENTED serving — visible on the card itself
                        (owner order 2026-12-10: serving weight/size must
                        not hide behind a click). Real data only. */}
                    <p className="mt-1.5 text-[10px] font-normal leading-snug text-[var(--muted-foreground)]" dir={isAr ? "rtl" : "ltr"}>
                      {isAr
                        ? `${food.defaultServingAr} · ${food.defaultGrams} جم`
                        : `${food.defaultServingEn} · ${food.defaultGrams}g`}
                    </p>
                    {/* Macros per 100g — HOME-REFINE-286 (owner order):
                        all FOUR facts clearly labeled (Calories ·
                        Protein · Carbs · Fat) in the food detail
                        page's own color convention (kcal blue ·
                        protein green · carbs orange · fat red) — the
                        homepage's Food Library preview rides the SAME
                        format. Real database values, nothing invented. */}
                    <div className="mt-2 grid grid-cols-2 gap-1">
                      <div className="rounded bg-white px-1.5 py-1 text-center">
                        <p className="text-xs font-semibold leading-tight text-[#0071e3]">{food.per100g.calories}</p>
                        <p className="text-[9px] font-normal leading-tight text-[var(--muted-foreground)]">{isAr ? "سعرة/100جم" : "kcal/100g"}</p>
                      </div>
                      <div className="rounded bg-white px-1.5 py-1 text-center">
                        <p className="text-xs font-semibold leading-tight text-[#34c759]">{isAr ? `${food.per100g.protein} جم` : `${food.per100g.protein}g`}</p>
                        <p className="text-[9px] font-normal leading-tight text-[var(--muted-foreground)]">{isAr ? "بروتين" : "Protein"}</p>
                      </div>
                      <div className="rounded bg-white px-1.5 py-1 text-center">
                        <p className="text-xs font-semibold leading-tight text-[#ff9500]">{isAr ? `${food.per100g.carbs} جم` : `${food.per100g.carbs}g`}</p>
                        <p className="text-[9px] font-normal leading-tight text-[var(--muted-foreground)]">{isAr ? "كربوهيدرات" : "Carbs"}</p>
                      </div>
                      <div className="rounded bg-white px-1.5 py-1 text-center">
                        <p className="text-xs font-semibold leading-tight text-[#ff3b30]">{isAr ? `${food.per100g.fat} جم` : `${food.per100g.fat}g`}</p>
                        <p className="text-[9px] font-normal leading-tight text-[var(--muted-foreground)]">{isAr ? "دهون" : "Fat"}</p>
                      </div>
                    </div>
                  </div>
                </a>
              ))}
            </div>
            <ServerPagination
              page={page}
              pageSize={PAGE_SIZE}
              total={filtered.length}
              isAr={isAr}
              buildHref={(n) => buildFoodsHref(base, query, { page: n })}
              className="mt-10"
            />
          </>
        )}
          </>
        )}

        {/* Promotional sections */}
        <MembershipPromo isAr={isAr} />
        <ExploreMore isAr={isAr} exclude="foods" />

        {/* Phase 318 (P1-8): the hub cites its own reference — sources,
            per-100g convention, citation format. One line, both locales. */}
        <div className="mt-8 text-center text-sm">
          <Link
            href={isAr ? "/ar/foods/methodology" : "/foods/methodology"}
            className="text-[var(--muted-foreground)] underline underline-offset-4 transition-opacity hover:opacity-80"
          >
            {isAr
              ? "منهجية قاعدة الأطعمة — المصادر والأعراف وكيفية الاستشهاد"
              : "Food database methodology — sources, conventions, and how to cite"}
          </Link>
        </div>
      </main>

        {/* Access-point fix (2026-09-14): shared marble footer — this
            public page now carries the same persistent link grid as the
            homepage (SiteFooter component). */}
        <SiteFooter />
    </div>
  );
}

// ─── Food category pill — link version of the old button ───
function FoodsCategoryPill({
  cat,
  isActive,
  isAr,
  href,
}: {
  cat: FoodCategory | "all";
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
            src={CATEGORY_LABELS[cat].image}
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
