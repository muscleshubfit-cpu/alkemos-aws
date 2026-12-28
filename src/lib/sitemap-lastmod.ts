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
 *   - ENRICHMENT_SHIPPED — the family's enrichment ledger (the batch
 *     log, ENRICHMENT_BATCHES below): each enrichment batch is ONE
 *     atomic {shipped, entries} record — the batch's ship date rides
 *     WITH its data count. The ledger is BOUND to the live enrichment
 *     data by enrichmentLedgerViolation() (the enrichment canaries
 *     call it with the live entry count measured from the data module
 *     itself): a frame that adds or removes enrichment entries
 *     without shipping the batch's dated record fails the binding —
 *     the item count cannot move without the batch date moving with
 *     it. The anchor input (ENRICHMENT_SHIPPED) DERIVES from the LAST
 *     batch's shipped date, so the anchor moves with the ledger
 *     automatically. The E-12 class — family enriched, anchor
 *     forgotten — is structurally closed, and a stale ledger can
 *     never drag the anchor below the enrichment date.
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
 *   commercial 2026-12-28 — SEO-GEO-CLOSURE-VERIFY (2026-12-28 Cairo — §3.9):
 *     the diet-plan matrix's 48 cells (a commercial-family sitemap child —
 *     sitemap-commercial.xml) gained their unique editorial layer across
 *     batches 0-4 (6e6ecd5 + the ladder-completion frame) — a material
 *     served-HTML content change on every cell page. Earlier: 2026-11-11 —
 *     born at the SEO-RECOVERY split ship date (its
 *     URLs moved containers; their last content/link change is this date).
 *   exercises 2026-12-28 — CONTENT-EDIT-POLISH (2026-12-28 Cairo — §3.9): the
 *     barbell-squat page's AR enrichment polished for natural MSA (the
 *     «فرد الأرض بسجاحتها / ثوب تمرين ساق / وثيقة التأمين» MT residue
 *     removed; EN grammar touch-ups). Earlier: 2026-12-27 CONTENT-DATA-DRIFT
 *     (instructions + enrichment re-edited, knee-law conflict fixed);
 *     2026-12-10 RESOURCES-UNIFY-INPLACE-USE (dc2d43b1); 2026-11-06 title
 *     ceiling.
 *   foods 2026-12-28 — CONTENT-EDIT-POLISH (2026-12-28 Cairo — §3.9): the
 *     yeast-extract-spread row's Arabic name repaired («فردة خلاصة الخميرة»
 *     → «معجون خلاصة الخميرة» — MT residue in a served name: the AR/EN
 *     detail pages + the search index). Earlier: 2026-12-10
 *     FOODS-UNIFY-INPLACE-ADD (6f0b2601, 2026-12-10 Cairo): the unified
 *     in-place add landed on FoodDetailClient — the 156 curated detail
 *     URLs across BOTH language mirrors (they share the client).
 *   collections 2026-12-28 — CONTENT-EDIT-POLISH (2026-12-28 Cairo — §3.9):
 *     the vegetables/fruits/protein-per-calorie list pages' AR copy polished
 *     (MT residue removed: «فردة/تابل» class) + EN grammar touch-ups. Earlier:
 *     2026-12-27 CONTENT-DATA-DRIFT (the editorial copy re-anchored to the
 *     tables by slug — 13 lists in both languages); 2026-11-06 SEO-GROWTH
 *     Phase 2 (the lists family joined + the hub deepening).
 *   comparisons 2026-11-05 — SEO-GROWTH-P4: the food-vs-food family joined
 *     (20 URLs, both batches); Freeletics EN+AR title fixes same window.
 */
const FAMILY_BASE = {
  pages: "2026-12-10",
  commercial: "2026-12-28",
  exercises: "2026-12-28",
  foods: "2026-12-28",
  collections: "2026-12-28",
  comparisons: "2026-11-05",
} as const;

/**
 * The enrichment-ledger families (the static families that carry
 * enrichment batches — commercial/collections/comparisons have none).
 */
type EnrichmentLedgerFamily = "foods" | "exercises";

/**
 * ONE enrichment batch — its ship date and its data bound atomically
 * (the record the E-12 law pins; never one without the other).
 */
export interface EnrichmentBatch {
  /** W3C day the batch shipped (Africa/Cairo — AGENTS §3.9). */
  shipped: string;
  /** Live-data entries this batch accounts for (a positive integer). */
  entries: number;
}

/**
 * ENRICHMENT_BATCHES — the enrichment ledger (the M1-5 mechanism's
 * data-side half; hardened 2026-12-17 — owner order «أصلح فقط الخلل
 * المتبقي في تنفيذ M1-5»: the date is bound to the data BY STRUCTURE,
 * not by a convention comment). Each enrichment batch is ONE atomic
 * {shipped, entries} record.
 *
 * THE BINDING LAW: a frame that ships enrichment data (adds or removes
 * entries) appends the batch's record here in the SAME frame with the
 * batch's real ship date. The enrichment canaries
 * (foods-enrichment.test.ts / exercises-enrichment.test.ts) call
 * enrichmentLedgerViolation(family, ENRICHMENT_BATCHES[family], <live
 * entry count measured from the data module itself>) — so an
 * item-count change whose dated record did not ship fails the suite.
 * The M1-5 canary (sitemap-family-lastmod.test.ts) additionally pins
 * the ledger records as CURRENT TRUTH (any record edit — including a
 * count-only edit that keeps the old date — trips the pin) and proves
 * the failure modes NEGATIVELY: the only green path for new entries
 * is appending a new dated batch record. Records are ship-ordered
 * (dates non-decreasing); a same-day batch appends its own record.
 * Every `shipped` date must be a REAL calendar day (isRealCalendarDay
 * below — the residual-note fix 2026-12-17: shape-only validation
 * accepted impossible dates such as 2026-02-30).
 *
 *   foods — P1-1 (SEO-ADSENSE-RECOVERY-PLAN-2026-10-31 · owner orders
 *     2026-11-01/04): batch 1 shipped 20 on 2026-11-01; batches 2-4
 *     (final) shipped 60 on 2026-11-04 — net 58 in today's data after
 *     the 2026-11-12 pork/alcohol deletion removed 2 entries
 *     (pork-tenderloin + bacon — the deletion is not an enrichment
 *     batch and carries no record of its own; entries account for
 *     TODAY's live data). Total live: 78.
 *   exercises — P1-2 batches 1-10 (top-50) shipped 2026-11-04;
 *     SEO-GROWTH tail batch 1 (batches 11-14: core + chest tails,
 *     owner order 2026-11-06 «استكمل تنفيذ خطة استعادة النمو…»)
 *     shipped 20; tail batch 2 (batches 15-16) shipped 10 more the
 *     same day — honest same-ship dates. Total live: 80. Tail batch 3
 *     (17-24) shipped 48 more on 2026-12-28 — the P2-9 thin tail. Total 128.
 */
const ENRICHMENT_BATCHES = {
  foods: [
    { shipped: "2026-11-01", entries: 20 },
    { shipped: "2026-11-04", entries: 58 },
  ],
  exercises: [
    { shipped: "2026-11-04", entries: 50 },
    { shipped: "2026-11-06", entries: 20 },
    { shipped: "2026-11-06", entries: 10 },
    // tail batch 3 (batches 17-24) — SEO-GEO-CLOSURE-VERIFY 2026-12-28 Cairo:
    // the P2-9 thin tail (48 exercises, bilingual). Total live: 128.
    { shipped: "2026-12-28", entries: 48 },
  ],
} as const satisfies Record<EnrichmentLedgerFamily, readonly EnrichmentBatch[]>;

/**
 * ENRICHMENT_SHIPPED — DERIVED, never hand-maintained (hardened
 * 2026-12-17): the anchor input is the LAST batch's ship date, so it
 * rides the ledger and can no longer be forgotten while the data
 * moves. Hand-editing this map is impossible by construction — edit
 * the batch log above instead.
 */
const ENRICHMENT_SHIPPED: Record<EnrichmentLedgerFamily, string> = {
  foods: ENRICHMENT_BATCHES.foods[ENRICHMENT_BATCHES.foods.length - 1]
    .shipped,
  exercises:
    ENRICHMENT_BATCHES.exercises[ENRICHMENT_BATCHES.exercises.length - 1]
      .shipped,
};

/**
 * REAL calendar-day check (the M1-5 residual-note fix, 2026-12-17 —
 * owner order «نفّذ إصلاح الملاحظة المتبقية في M1-5»): W3C day-precision
 * SHAPE alone is not validity — it accepts calendar-impossible dates
 * (2026-02-30 · 2026-13-01 · 2026-00-15 · 2026-01-32 · 2027-02-29 on a
 * non-leap year). A ledger date must EXIST on the calendar: month
 * 01–12 and a day within that month's real length (leap years
 * honored). Exported for the M1-5 canary, which also holds the
 * anchors themselves to the same calendar truth.
 */
export function isRealCalendarDay(day: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  if (!m) return false;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const date = Number(m[3]);
  if (month < 1 || month > 12) return false;
  // Day 0 of the NEXT month (UTC, 0-based month index = our 1-based
  // month) is the real last day of THIS month — the Date constructor
  // carries the leap-year rule (2026-02 → 28 · 2028-02 → 29).
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return date >= 1 && date <= lastDay;
}

/**
 * The ledger law as a pure check — exported for the enrichment
 * canaries (the green binding against each family's LIVE data) and
 * for the M1-5 canary's NEGATIVE tests (which prove the failure
 * modes). Returns null when the ledger is bound to its data;
 * otherwise a message naming the flaw.
 *
 * Checks: non-empty · REAL calendar days (W3C day-precision SHAPE
 * plus calendar POSSIBILITY — the residual-note fix 2026-12-17: a
 * shape-only regex accepted impossible dates like 2026-02-30 or
 * 2026-13-01, so a typo'd ledger date could pass validation while
 * never existing on any calendar) · positive integer entries ·
 * ship-ordered (non-decreasing) dates · the batch records account
 * for EXACTLY the live enrichment entry count — the binding that
 * makes «تحديث عدد العناصر دون تحديث تاريخ الدفعة» fail the
 * suite (a count change cannot land green without its dated record).
 */
export function enrichmentLedgerViolation(
  family: string,
  batches: readonly EnrichmentBatch[],
  liveEntries: number,
): string | null {
  if (batches.length === 0) {
    return `${family} enrichment ledger: no batch records — a family with live enrichment data must carry its batches' dated records`;
  }
  let recorded = 0;
  let prev = "";
  for (let i = 0; i < batches.length; i++) {
    const batch = batches[i];
    if (!isRealCalendarDay(batch.shipped)) {
      return `${family} enrichment ledger batch #${i + 1}: shipped "${batch.shipped}" is not a real W3C calendar day (YYYY-MM-DD shape AND a calendar-possible date — month 01–12, a real day of that month, leap years honored)`;
    }
    if (!Number.isInteger(batch.entries) || batch.entries < 1) {
      return `${family} enrichment ledger batch #${i + 1}: entries ${batch.entries} must be a positive integer`;
    }
    if (prev !== "" && batch.shipped < prev) {
      return `${family} enrichment ledger batch #${i + 1}: shipped ${batch.shipped} regresses behind the previous batch (${prev}) — records are ship-ordered`;
    }
    prev = batch.shipped;
    recorded += batch.entries;
  }
  if (recorded !== liveEntries) {
    return `${family} enrichment ledger is out of sync with its data: the batch records account for ${recorded} entries but the live enrichment data carries ${liveEntries} — ship the batch's date WITH its data (append its {shipped, entries} record in the SAME frame; the E-12 law, sitemap-lastmod.ts)`;
  }
  return null;
}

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

/** Exposed for the M1-5 canary (derivation + binding + never-behind
 * guarantees; ENRICHMENT_SHIPPED is derived — see above). */
export { FAMILY_BASE, ENRICHMENT_SHIPPED, ENRICHMENT_BATCHES };

/** W3C day-precision Date for a family's lastmod (sitemap-xml contract). */
export function familyLastmod(family: SitemapFamily): Date {
  return new Date(`${SITEMAP_LASTMOD[family]}T00:00:00Z`);
}
