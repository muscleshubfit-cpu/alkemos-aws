import { NextRequest, NextResponse } from "next/server";
import { catalogBrowseQuerySchema } from "@/lib/validation/schemas";
import { browseFoodCatalog } from "@/lib/food-catalog-search";
import {
  CATALOG_TOTAL_ROWS,
  CATALOG_UNIQUE_NAMES,
} from "@/lib/foods-shared";

/**
 * GET /api/catalog-foods — the Food Library's CATALOG tab read path
 * (FEATURE-DISCOVERY 2026-12-05: the 147,971-row open catalog becomes
 * browsable/searchable from /foods itself — no more planner-only
 * discovery).
 *
 * Params (validated by catalogBrowseQuerySchema):
 *   q        — free text (empty = browse mode); same token law as the
 *              unified search's catalog half (rawQueryTokens + ANDed
 *              ILIKEs, trigram gate — src/lib/food-catalog-search.ts).
 *   page     — 1-based page (default 1).
 *   limit    — page size 1..50 (default 20).
 *   source   — source GROUP id: usda | off | cnf | curated (unknown
 *              ids are ignored — an honest all-rows answer).
 *   tier     — accuracy tier 1..4.
 *   category — the exact DB category string (the taxonomy value).
 *   withCount — "0" skips the exact total (scroll pages ≥2 that already
 *              hold it); default counts.
 *
 * Response:
 *   { rows, total, page, limit, hasMore, catalogTotal, uniqueNames }
 *
 *   rows — CatalogBrowseRow[] (the additive public shape: name/brand/
 *          per100g/barcode/micros/servingOptions/accuracyTier/
 *          defaultGrams + category + sourceCode). Unscaleable
 *          serving-basis rows are skipped by the shared mapCatalogRow
 *          guard — never shown, never lied about.
 *   total — the EXACT matching count (Prefer:count=exact), or the
 *          pinned CATALOG_TOTAL_ROWS on the unfiltered first page
 *          (the same number, without the ~3s full-table count), or
 *          null when withCount=0.
 *   hasMore — the honest pagination verdict.
 *   catalogTotal / uniqueNames — the pinned measurement constants
 *          (147,971 records / 128,988 distinct names) so the UI badge
 *          never hardcodes a stale literal.
 *
 * Failure law: a FAILED catalog read (env missing / network / timeout /
 * non-2xx) is a 503 with { error: "catalog_unavailable" } — the UI says
 * «تعذر الوصول إلى الكتالوج» instead of an empty 200 that would read
 * as «no results» (the honest-empty vs failed distinction, the F1-ج law).
 *
 * Cache: a 60s s-maxage — the catalog refreshes through the pipeline
 * channel only (never per-request writes), so a minute of edge caching
 * is safe and keeps the page-1 cost off the origin (audit budget law:
 * AGENTS §10 — protect the 1GB Lightsail origin).
 */
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const parsed = catalogBrowseQuerySchema.safeParse({
    q: sp.get("q") ?? undefined,
    page: sp.get("page") ?? undefined,
    limit: sp.get("limit") ?? undefined,
    source: sp.get("source") ?? undefined,
    tier: sp.get("tier") ?? undefined,
    category: sp.get("category") ?? undefined,
    withCount: sp.get("withCount") ?? undefined,
  });
  if (!parsed.success) {
    return NextResponse.json(
      { error: "invalid_params" },
      { status: 400 },
    );
  }
  const { q, page, limit, source, tier, category, withCount } = parsed.data;

  const isUnfilteredFirstPage =
    page === 1 && !q && !source && tier === undefined && !category;

  // ONE bounded retry on a failed read — the cold-start insurance (the
  // first PostgREST call after a process restart pays the TLS/DNS setup
  // and can hit the 6s deadline; a single immediate retry recovers it).
  // Still honest: a read that fails TWICE is a real failure → 503.
  let result = await browseFoodCatalog({
    q,
    page,
    limit,
    sourceGroup: source,
    tier,
    category,
    withCount,
  });
  if (result.failed) {
    result = await browseFoodCatalog({
      q,
      page,
      limit,
      sourceGroup: source,
      tier,
      category,
      withCount,
    });
  }

  if (result.failed) {
    return NextResponse.json(
      { error: "catalog_unavailable" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  return NextResponse.json(
    {
      rows: result.rows,
      total:
        result.total ??
        (isUnfilteredFirstPage ? CATALOG_TOTAL_ROWS : null),
      page: result.page,
      limit: result.limit,
      hasMore: result.hasMore,
      // The pinned measurement constants (the UI badge's single source).
      catalogTotal: CATALOG_TOTAL_ROWS,
      uniqueNames: CATALOG_UNIQUE_NAMES,
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
      },
    },
  );
}
