import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  SITEMAP_LASTMOD,
  FAMILY_BASE,
  ENRICHMENT_SHIPPED,
  ENRICHMENT_BATCHES,
  enrichmentLedgerViolation,
  isRealCalendarDay,
  familyLastmod,
  type SitemapFamily,
} from "@/lib/sitemap-lastmod";
import { FOODS_ENRICHMENT } from "@/lib/foods-enrichment";
import { EXERCISES_ENRICHMENT } from "@/lib/exercises-enrichment";

/**
 * SITE-REVIEW M1-5 canary (2026-12-16; hardened 2026-12-17 — owner order
 * «أصلح فقط الخلل المتبقي في تنفيذ M1-5») — truthful static-family
 * anchors.
 *
 * The defect being pinned (review E-12, measured 2026-12-15): the static
 * children's anchors rotted behind the families' real changes —
 * foods=2026-11-04 · exercises=2026-11-06 · pages=2026-11-11 while all
 * three families had materially changed on 2026-12-10 (the in-place add
 * reached the food + exercise detail pages; the /foods hub pair was
 * reworked) — a weaker recency signal than the site's real work
 * deserved, on the one programmatic recrawl channel the site controls.
 *
 * The mechanism these tests enforce (the M1-5 law in
 * src/lib/sitemap-lastmod.ts): anchor = latest(BASE, ENRICHMENT_SHIPPED).
 *   1. DERIVATION — a family with an enrichment ledger derives as
 *      latest(base, ledger); a family without one is exactly its base.
 *      ENRICHMENT_SHIPPED itself DERIVES from the LAST batch record in
 *      ENRICHMENT_BATCHES (the enrichment ledger) — there is no third
 *      source the anchor can silently drift into.
 *   2. THE E-12 REGRESSION GUARD — no anchor is ever BEHIND its family's
 *      enrichment ship date: enrichment data cannot land without its
 *      dated batch record (the binding below), and even a stale ledger
 *      can never pull the anchor below the enrichment date.
 *   3. TRUTHFUL VALUES — every anchor is a real W3C calendar day
 *      (shape AND calendar-possible — the 2026-12-17 residual-note
 *      fix) and familyLastmod() serializes it at exact day precision.
 *   4. CURRENT TRUTH PIN — the three M1-5 families carry the verified
 *      last-material-change date 2026-12-10 (FOODS-UNIFY-INPLACE-ADD:
 *      FoodDetailClient + the /foods hub rework; RESOURCES-UNIFY-INPLACE-USE:
 *      ExerciseDetailClient — both 2026-12-10 Cairo). A future family
 *      change updates this pin CONSCIOUSLY (the UPDATE PROTOCOL in
 *      sitemap-lastmod.ts).
 *   5. WIRING — the index route and every static child route read the
 *      SAME central familyLastmod() (the index can never drift from the
 *      children), and the enrichment canaries bind their family's
 *      ledger to the LIVE data count.
 *   6. THE DATA BINDING (the 2026-12-17 hardening): each enrichment
 *      batch is ONE atomic {shipped, entries} record in the ledger —
 *      the batch's date rides WITH its data. The ledger is bound to the
 *      live enrichment data (enrichmentLedgerViolation, called with the
 *      count measured from the data module itself), the records are
 *      pinned as CURRENT TRUTH, and the NEGATIVE tests below prove the
 *      owner's exact case FAILS: «تحديث عدد العناصر دون تحديث تاريخ
 *      الدفعة» cannot keep the suite green — the only green path for
 *      new entries is appending a new DATED batch record.
 */

const W3C_DAY = /^\d{4}-\d{2}-\d{2}$/;

const FAMILIES = Object.keys(FAMILY_BASE) as SitemapFamily[];

const LEDGER_FAMILIES = Object.keys(ENRICHMENT_BATCHES) as Array<
  keyof typeof ENRICHMENT_BATCHES
>;

/** The LIVE enrichment entry counts, measured from the data modules. */
const LIVE_LEDGER_COUNT: Record<keyof typeof ENRICHMENT_BATCHES, number> = {
  foods: Object.keys(FOODS_ENRICHMENT).length,
  exercises: Object.keys(EXERCISES_ENRICHMENT).length,
};

const STATIC_CHILDREN: Array<{ route: string; family: SitemapFamily }> = [
  { route: "src/app/sitemap-pages.xml/route.ts", family: "pages" },
  { route: "src/app/sitemap-commercial.xml/route.ts", family: "commercial" },
  { route: "src/app/sitemap-collections.xml/route.ts", family: "collections" },
  { route: "src/app/sitemap-comparisons.xml/route.ts", family: "comparisons" },
  { route: "src/app/sitemap-exercises.xml/route.ts", family: "exercises" },
  { route: "src/app/sitemap-foods.xml/route.ts", family: "foods" },
];

function latest(...dates: string[]): string {
  return dates.reduce((a, b) => (a >= b ? a : b));
}

describe("M1-5 — derived per-family anchors (latest(BASE, ENRICHMENT_SHIPPED))", () => {
  it("every family's anchor derives exactly from the central ledgers", () => {
    for (const family of FAMILIES) {
      const batches = (
        ENRICHMENT_BATCHES as Record<
          string,
          readonly { shipped: string; entries: number }[] | undefined
        >
      )[family];
      const ledger = batches ? batches[batches.length - 1].shipped : undefined;
      const expected = ledger ? latest(FAMILY_BASE[family], ledger) : FAMILY_BASE[family];
      expect(SITEMAP_LASTMOD[family], family).toBe(expected);
    }
  });

  it("THE E-12 REGRESSION GUARD — no anchor is ever behind its enrichment ship date", () => {
    for (const [family, shipped] of Object.entries(ENRICHMENT_SHIPPED)) {
      // ISO day strings compare lexically.
      expect(
        SITEMAP_LASTMOD[family as SitemapFamily] >= shipped,
        `${family} anchor (${SITEMAP_LASTMOD[family as SitemapFamily]}) must never be behind its enrichment ledger (${shipped})`,
      ).toBe(true);
    }
  });

  it("all anchors are REAL W3C calendar days in both ledgers (shape AND calendar possibility)", () => {
    // The 2026-12-17 residual-note fix: a shape-only regex accepted
    // calendar-impossible dates (2026-02-30 · 2026-13-01 …). Every
    // anchor and every ledger date must EXIST on the calendar.
    for (const family of FAMILIES) {
      expect(SITEMAP_LASTMOD[family], family).toMatch(W3C_DAY);
      expect(isRealCalendarDay(SITEMAP_LASTMOD[family]), family).toBe(true);
      expect(isRealCalendarDay(FAMILY_BASE[family]), `${family} base`).toBe(true);
    }
    for (const [family, shipped] of Object.entries(ENRICHMENT_SHIPPED)) {
      expect(isRealCalendarDay(shipped), `${family} enrichment ledger`).toBe(true);
    }
    for (const family of LEDGER_FAMILIES) {
      for (const batch of ENRICHMENT_BATCHES[family]) {
        expect(isRealCalendarDay(batch.shipped), `${family} batch ${batch.shipped}`).toBe(true);
      }
    }
  });

  it("familyLastmod serializes at exact day precision (00:00Z)", () => {
    for (const family of FAMILIES) {
      const d = familyLastmod(family);
      expect(d.toISOString(), family).toBe(
        `${SITEMAP_LASTMOD[family]}T00:00:00.000Z`,
      );
    }
  });

  it("CURRENT TRUTH PIN — the M1-5 families carry their verified last material change", () => {
    // FOODS-UNIFY-INPLACE-ADD (6f0b2601, 2026-12-10 Cairo): in-place add on
    // the 156 curated food detail URLs (both mirrors) + the /foods hub pair
    // rework → pages + foods. RESOURCES-UNIFY-INPLACE-USE (dc2d43b1,
    // 2026-12-10 22:23 Cairo): in-place add on ExerciseDetailClient →
    // exercises base. CONTENT-DATA-DRIFT (2026-12-27 Cairo §3.9): the
    // barbell-squat instructions + enrichment re-edited in both languages →
    // exercises anchor; the 13 nutrient-list pages' copy re-anchored →
    // collections anchor. CONTENT-EDIT-POLISH (2026-12-28 Cairo §3.9):
    // the squat AR enrichment + 3 lists' AR copy polished (MT residue)
    // and the yeast-extract-spread nameAr repaired → exercises +
    // collections + foods anchors. Verified by git (§3.9 — the commit
    // stamp is the reference).
    expect(SITEMAP_LASTMOD.pages).toBe("2026-12-10");
    expect(SITEMAP_LASTMOD.foods).toBe("2026-12-28");
    expect(SITEMAP_LASTMOD.exercises).toBe("2026-12-28");
    expect(SITEMAP_LASTMOD.collections).toBe("2026-12-28");
  });
});

describe("M1-5 — the enrichment ledger is bound to its data (the 2026-12-17 hardening)", () => {
  it("both families' ledgers account for EXACTLY their live enrichment data", () => {
    // THE GREEN BINDING: the ledger records must sum to the LIVE entry
    // count measured from the data modules themselves (never a
    // test-local constant). This is the assertion a data-side change
    // without its dated batch record fails.
    for (const family of LEDGER_FAMILIES) {
      expect(
        enrichmentLedgerViolation(family, ENRICHMENT_BATCHES[family], LIVE_LEDGER_COUNT[family]),
        family,
      ).toBeNull();
    }
  });

  it("the ledger records are pinned as CURRENT TRUTH — the (entry-count, ledger-date) pair is ONE unit", () => {
    // foods: batch 1 (20 @ 2026-11-01) + batches 2-4 (net 58 @ 2026-11-04
    // — 60 shipped, 2 removed by the 2026-11-12 pork/alcohol deletion).
    expect(ENRICHMENT_BATCHES.foods).toEqual([
      { shipped: "2026-11-01", entries: 20 },
      { shipped: "2026-11-04", entries: 58 },
    ]);
    // exercises: P1-2 top-50 (50 @ 2026-11-04) + tail batch 1 (20) +
    // tail batch 2 (10), both 2026-11-06 + tail batch 3 (48 @ 2026-12-28 —
    // SEO-GEO-CLOSURE-VERIFY, the P2-9 thin tail; bilingual).
    expect(ENRICHMENT_BATCHES.exercises).toEqual([
      { shipped: "2026-11-04", entries: 50 },
      { shipped: "2026-11-06", entries: 20 },
      { shipped: "2026-11-06", entries: 10 },
      { shipped: "2026-12-28", entries: 48 },
    ]);
    // A future batch updates BOTH records' pins CONSCIOUSLY: a count
    // change cannot pass through this pin without the record — date
    // included — being touched.
  });

  it("ENRICHMENT_SHIPPED derives from the LAST batch — the anchor input rides the ledger", () => {
    for (const family of LEDGER_FAMILIES) {
      const batches = ENRICHMENT_BATCHES[family];
      expect(
        ENRICHMENT_SHIPPED[family],
        family,
      ).toBe(batches[batches.length - 1].shipped);
    }
  });

  it("NEGATIVE — an item-count update without its dated batch record FAILS (the owner's exact case)", () => {
    // The scenario the hardening exists for: a frame ships enrichment
    // data (the live count moves) and forgets the ledger — the batch
    // records, dates included, stay untouched. The binding MUST report
    // the mismatch, i.e. the suite goes RED until a dated batch record
    // ships with the data («لا يمكن تحديث عدد العناصر دون تحديث تاريخ
    // الدفعة مع بقاء الاختبارات ناجحة»).
    for (const family of LEDGER_FAMILIES) {
      const violation = enrichmentLedgerViolation(
        family,
        ENRICHMENT_BATCHES[family],
        LIVE_LEDGER_COUNT[family] + 1,
      );
      expect(violation, family).not.toBeNull();
      expect(violation, family).toMatch(/out of sync with its data/);
    }
    // A realistic new batch (foods 78 → 100) against the untouched
    // ledger: the mismatch is reported with both counts named.
    const stale = enrichmentLedgerViolation("foods", ENRICHMENT_BATCHES.foods, 100);
    expect(stale).toMatch(
      /account for 78 entries but the live enrichment data carries 100/,
    );
  });

  it("NEGATIVE — a count-only ledger edit (date kept) trips the CURRENT-TRUTH pin", () => {
    // The sneakier shape: the new entries were folded into an existing
    // batch's record while KEEPING its old date. The sum can be made to
    // match (so the binding above would pass) — but the pinned records
    // no longer equal the ledger, so the pin test above goes RED: the
    // only green path for new entries is a NEW dated batch record.
    const last = ENRICHMENT_BATCHES.foods[ENRICHMENT_BATCHES.foods.length - 1];
    const tampered = [
      ...ENRICHMENT_BATCHES.foods.slice(0, -1),
      { shipped: last.shipped, entries: last.entries + 22 },
    ];
    const tamperedLive = tampered.reduce((n, b) => n + b.entries, 0);
    expect(tamperedLive).toBe(100);
    // The binding alone would let the sum-matched tampering through…
    expect(enrichmentLedgerViolation("foods", tampered, tamperedLive)).toBeNull();
    // …but the pinned records reject the tampered ledger — the pin test
    // above (toEqual) fails on it.
    expect(tampered).not.toEqual(ENRICHMENT_BATCHES.foods);
  });

  it("NEGATIVE — ledger integrity: malformed records are rejected", () => {
    // A date regressing behind an earlier batch (records are ship-ordered).
    expect(
      enrichmentLedgerViolation("foods", [
        { shipped: "2026-11-04", entries: 50 },
        { shipped: "2026-11-01", entries: 28 },
      ], 78),
    ).toMatch(/regresses behind the previous batch/);
    // A non-W3C date (shape).
    expect(
      enrichmentLedgerViolation("foods", [
        { shipped: "2026-11-04", entries: 78 },
        { shipped: "2026/11/05", entries: 1 },
      ], 79),
    ).toMatch(/not a real W3C calendar day/);
    // A non-positive entry count.
    expect(
      enrichmentLedgerViolation("foods", [{ shipped: "2026-11-04", entries: 0 }], 0),
    ).toMatch(/must be a positive integer/);
    // A family with live data but no batch records at all.
    expect(enrichmentLedgerViolation("foods", [], 78)).toMatch(/no batch records/);
  });

  it("NEGATIVE — calendar-impossible dates are rejected (the 2026-12-17 residual-note fix)", () => {
    // The flaw being pinned: the ledger's date validation used to be a
    // SHAPE-only regex (/^\d{4}-\d{2}-\d{2}$/) — every date below has the
    // RIGHT SHAPE but can never exist on a calendar, and the old check
    // let all of them through. A typo'd ledger date (e.g. 2026-02-30 for
    // a batch really shipped 2026-11-30) had to fail — now it does, with
    // a message naming the calendar truth the date must satisfy.
    const IMPOSSIBLE = [
      "2026-02-30", // February 30 — never exists
      "2027-02-29", // Feb 29 on a NON-leap year
      "2026-13-01", // month 13
      "2026-00-15", // month 00
      "2026-01-32", // day 32
      "2026-04-31", // April 31 (30-day month)
      "2026-06-31", // June 31 (30-day month)
      "2026-02-00", // day 00
      "2026-11-00", // day 00 (the swapped-month typo class)
    ];
    for (const day of IMPOSSIBLE) {
      // The pure calendar predicate itself.
      expect(isRealCalendarDay(day), day).toBe(false);
      // …and the ledger law through the exported check: a single-batch
      // ledger whose only record carries the impossible date is
      // rejected BEFORE the count binding is even evaluated.
      expect(
        enrichmentLedgerViolation("foods", [{ shipped: day, entries: 78 }], 78),
        day,
      ).toMatch(/not a real W3C calendar day/);
    }
    // Positive controls — real calendar days (including the leap-year
    // edge) stay green through the same ledger shape.
    expect(isRealCalendarDay("2028-02-29")).toBe(true); // leap year
    expect(isRealCalendarDay("2026-12-31")).toBe(true);
    expect(
      enrichmentLedgerViolation("foods", [{ shipped: "2028-02-29", entries: 78 }], 78),
    ).toBeNull();
    // The impossible date is rejected even when it is NOT the first
    // record — a mid-ledger typo fails at its own batch index.
    expect(
      enrichmentLedgerViolation("exercises", [
        { shipped: "2026-11-04", entries: 50 },
        { shipped: "2026-11-30", entries: 20 },
        { shipped: "2026-02-30", entries: 10 },
      ], 80),
    ).toMatch(/batch #3: shipped "2026-02-30" is not a real W3C calendar day/);
  });

  it("the only green path for new entries is a new DATED batch record — the anchor derives forward with it", () => {
    // A hypothetical future batch (22 new foods @ 2027-01-05): with its
    // dated record appended, the ledger is bound again and the anchor
    // input moves WITH the data — the derivation is exactly what
    // ENRICHMENT_SHIPPED does at runtime (see the derivation test above).
    const future = [
      ...ENRICHMENT_BATCHES.foods,
      { shipped: "2027-01-05", entries: 22 },
    ];
    expect(
      enrichmentLedgerViolation("foods", future, LIVE_LEDGER_COUNT.foods + 22),
    ).toBeNull();
    const futureLedgerDate = future[future.length - 1].shipped;
    expect(futureLedgerDate).toBe("2027-01-05");
    expect(latest(FAMILY_BASE.foods, futureLedgerDate)).toBe("2027-01-05");
  });
});

describe("M1-5 — index/children wiring (no drift)", () => {
  const read = (p: string) =>
    readFileSync(resolve(process.cwd(), p), "utf-8");

  it("the index route reads the central familyLastmod for every static child", () => {
    const index = read("src/app/sitemap.xml/route.ts");
    for (const { family } of STATIC_CHILDREN) {
      expect(index).toContain(`familyLastmod("${family}")`);
    }
  });

  it("every static child route reads the central familyLastmod (not a local date)", () => {
    for (const { route, family } of STATIC_CHILDREN) {
      const src = read(route);
      expect(src, route).toContain('from "@/lib/sitemap-lastmod"');
      expect(src, route).toContain(`familyLastmod("${family}")`);
      // A locally fabricated date (new Date() / toISOString) on a child is
      // the P-3 defect class — the central anchors are the only source.
      expect(src, route).not.toMatch(/new Date\(\)/);
    }
  });

  it("the enrichment canaries carry the ledger binding against their live data", () => {
    // The data-side enforcement (2026-12-17 hardening): each family's
    // canary binds the ledger to the LIVE count measured from its own
    // data module — a data change without its dated batch record fails
    // THERE first, at the family that changed.
    const foods = read("src/lib/__tests__/foods-enrichment.test.ts");
    const exercises = read("src/lib/__tests__/exercises-enrichment.test.ts");
    expect(foods).toMatch(
      /enrichmentLedgerViolation\(\s*"foods",\s*ENRICHMENT_BATCHES\.foods,\s*enrichedSlugs\.length/,
    );
    expect(exercises).toMatch(
      /enrichmentLedgerViolation\(\s*"exercises",\s*ENRICHMENT_BATCHES\.exercises,\s*enrichedSlugs\.length/,
    );
  });
});
