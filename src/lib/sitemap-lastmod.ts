/**
 * src/lib/sitemap-lastmod.ts — PER-FAMILY SITEMAP lastmod ANCHORS
 * (Phase 155, SEO-GEO-4.7 — master plan §7.1 #14 · M1-5 mechanism 2026-12-16).
 *
 * WHY + THE E-12 LAW (SITE-REVIEW M1-5, owner order «نفّذ البند التالي غير
 * المنفّذ» 2026-12-16): the anchors used to be bare literals that a comment
 * asked the shipping frame to bump — and they rotted (defect E-12, measured
 * 2026-12-15: pages/commercial=2026-11-11 · foods=2026-11-04 ·
 * exercises=2026-11-06 while recipes=2026-12-15/blog=2026-12-12 carried
 * fresh real dates, and the three static families had in fact materially
 * changed on 2026-12-10). Each static family's anchor is now DERIVED:
 *
 *   anchor = latest(FAMILY_BASE[family], ENRICHMENT_SHIPPED[family])
 *
 *   - FAMILY_BASE — the family's last material NON-enrichment served-HTML
 *     change. The UPDATE PROTOCOL (below) still governs it: the frame that
 *     ships such a change bumps the base in the SAME commit.
 *   - ENRICHMENT_SHIPPED — the family's enrichment ledger: the ship date of
 *     the last real enrichment batch. A frame that adds enrichment data
 *     entries MUST raise its family's ledger date to the batch ship date in
 *     the SAME commit — the enrichment canaries pin the (entry-count,
 *     ledger-date) pair, so the count pin fails until the date moves, and
 *     the anchor then derives forward AUTOMATICALLY. The E-12 class —
 *     family enriched, anchor forgotten — is structurally closed, and a
 *     stale ledger can never drag the anchor below the enrichment date.
 *
 * The value must stay truthful either way: it is the date the family's
 * pages last materially changed (content, schema, or visible structure —
 * not just refactors), in W3C day precision, written in Africa/Cairo time
 * (AGENTS §3.9 — the git commit stamp converted to Cairo is the reference
 * for resolving any dispute).
 *
 * Blog and the recipes detail family stay DYNAMIC (live Supabase dates,
 * computed in their routes) and are NOT listed here — one source of truth
 * per family, never two.
 */

/**
 * FAMILY_BASE — last material NON-enrichment served-HTML change per family
 * (enrichment dates ride separately below and are picked up automatically).
 *
 *   pages 2026-12-10 — FOODS-UNIFY-INPLACE-ADD (6f0b2601, 2026-12-10 Cairo):
 *     the /foods hub pair (a pages-family URL) reworked — FoodsExplorer
 *     reshaped + the CuratedFoodsGrid; the same window carried
 *     FOODS-LIBRARY-VISIBILITY (9cb7c16c, 2026-12-09: AR hub tab +
 *     data-credits 229→300) — the later ship date carries the anchor.
 *     Earlier: SEO-RECOVERY (2026-11-11) internal-linking + the commercial
 *     split; HEALTHY-RECIPES-PLATFORM static surfaces joined 2026-11-10.
 *   commercial 2026-11-11 — born at the SEO-RECOVERY split ship date (its
 *     URLs moved containers; their last content/link change is this date).
 *   exercises 2026-12-10 — RESOURCES-UNIFY-INPLACE-USE (dc2d43b1,
 *     2026-12-10 22:23 Cairo): the in-place add experience reached
 *     ExerciseDetailClient (every detail page's served HTML). Earlier:
 *     the 2026-11-06 title-ceiling family template change.
 *   foods 2026-12-10 — FOODS-UNIFY-INPLACE-ADD (6f0b2601, 2026-12-10 Cairo):
 *     the unified in-place add landed on FoodDetailClient — the 156
 *     curated detail URLs across BOTH language mirrors (they share the
 *     client component).
 *   collections 2026-11-06 — SEO-GROWTH Phase 2: the nutrient-ranked lists
 *     family joined + the ten food-collection hubs gained the ranked-lists
 *     deepening section (the comparisons-family precedent, 2026-11-05).
 *   comparisons 2026-11-05 — SEO-GROWTH-P4: the food-vs-food family joined
 *     (20 URLs, both batches); Freeletics EN+AR title fixes same window.
 */
const FAMILY_BASE = {
  pages: "2026-12-10",
  commercial: "2026-11-11",
  exercises: "2026-12-10",
  foods: "2026-12-10",
  collections: "2026-11-06",
  comparisons: "2026-11-05",
} as const;

/**
 * ENRICHMENT_SHIPPED — the enrichment ledger (the M1-5 mechanism's
 * data-side half). Raise a family's entry to the new batch's ship date in
 * the SAME commit that ships enrichment data — the enrichment canaries
 * (foods-enrichment.test.ts / exercises-enrichment.test.ts) pin the
 * (entry-count, ledger-date) pair, so a batch cannot land without its
 * date, and the derived anchor moves with it automatically.
 *
 *   foods 2026-11-04 — P1-1 batch 4 (FINAL, SEO-ADSENSE-RECOVERY-PLAN ·
 *     owner order 2026-11-01): the unique editorial layer (intro + usage
 *     context + FAQ) covers ALL curated foods across both language
 *     mirrors — batches 1 (20, 2026-11-01) and 2-4 (60, 2026-11-04).
 *   exercises 2026-11-06 — tail batch 2 (batches 15-16, owner order
 *     «حسّن صفحات التمارين الموجودة بالفعل»): ten more classic thin pages
 *     enriched same-day; the P1-2 top-50 scope completed 2026-11-04 —
 *     honest same-ship date, anchor unchanged that day.
 */
const ENRICHMENT_SHIPPED = {
  foods: "2026-11-04",
  exercises: "2026-11-06",
} as const;

export type SitemapFamily = keyof typeof FAMILY_BASE;

/** ISO day-precision strings compare lexically — the later date wins. */
function latest(...dates: string[]): string {
  return dates.reduce((a, b) => (a >= b ? a : b));
}

/**
 * The single derived anchor map — what the index route AND every static
 * child route emit (they can never drift from each other).
 */
export const SITEMAP_LASTMOD: Record<SitemapFamily, string> = {
  pages: FAMILY_BASE.pages,
  commercial: FAMILY_BASE.commercial,
  collections: FAMILY_BASE.collections,
  comparisons: FAMILY_BASE.comparisons,
  foods: latest(FAMILY_BASE.foods, ENRICHMENT_SHIPPED.foods),
  exercises: latest(FAMILY_BASE.exercises, ENRICHMENT_SHIPPED.exercises),
};

/** Exposed for the M1-5 canary (derivation + never-behind guarantees). */
export { FAMILY_BASE, ENRICHMENT_SHIPPED };

/** W3C day-precision Date for a family's lastmod (sitemap-xml contract). */
export function familyLastmod(family: SitemapFamily): Date {
  return new Date(`${SITEMAP_LASTMOD[family]}T00:00:00Z`);
}
