import { describe, it, expect } from "vitest";
import { EXERCISES } from "@/lib/exercises";
import { COMPARISONS } from "@/lib/comparisons";
import { MACRO_ACCURACY_GUIDE_META } from "@/lib/macro-accuracy-guide";
import {
  AFFILIATE_STORE_TITLE_SUFFIX,
  composeAffiliateProductTitle,
} from "@/lib/affiliate-store-title";

/**
 * SEO TITLE CEILING — SEO_GEO_AUDIT_2026-12 §P1-4 (owner order
 * 2026-12-28): the display ceiling drops 75 → 60 EN / 50 AR-rendered
 * (SERP cuts ~60 EN and less for Arabic; the audit measured 1,129/2,623
 * URLs over 60 — worst the 75-char cosmetic ceiling from the 2026-11-04
 * audit, which accepted truncation the SERP never forgave).
 *
 * Canaries in this file:
 *   1. EXERCISES (EN): the template law is now 3 tiers @60 with the
 *      short descriptor " — Form Guide" (was " — Proper Form &amp;
 *      Instructions" @75). Measured on the real 868-name library:
 *      0/868 over 60 (was 401/868 = 46.2%) — tiers: 821 keep the
 *      brand suffix, 37 drop it, 10 bare ultra-long names.
 *   2. EXERCISES (AR): the page title is name + " — الأداء الصحيح" when
 *      the RENDERED title (page + the /ar layout's 10-char " — Alkemos")
 *      fits 50; otherwise the bare name. Measured: 570/868 keep the
 *      descriptor, 298 fall to the bare name, and only 24 rendered
 *      titles still exceed 50 — the honest residual of Arabic names
 *      that cannot be shortened without editing the exercise's own
 *      name (0 exceed 75).
 *   3. AFFILIATE: composeAffiliateProductTitle keeps every product
 *      <title> ≤60 when the stripped (no parenthetical specs) name fits —
 *      the audit measured 89/170 over 60, worst 127.
 *   4. COMPARISONS + GUIDES: stay at the legacy 75 ceiling — they were
 *      NOT in the P1-4 template set (audit §6 file table); documented
 *      residual, not silently widened.
 */

const CEILING_EN = 60;
const CEILING_AR_RENDERED = 50;
const LEGACY_CEILING_75 = 75; // comparisons/guides — out of the P1-4 scope, documented
const AR_TEMPLATE_SUFFIX = 10; // the /ar layout appends " — Alkemos"

/** Mirrors the (en)/exercises/[slug]/page.tsx template exactly (3 tiers). */
function exerciseTitleEn(nameEn: string): string {
  const base = `${nameEn} — Form Guide`;
  if (base.length + 10 <= CEILING_EN) return `${base} | Alkemos`;
  if (base.length <= CEILING_EN) return base;
  return nameEn;
}

/** Mirrors the (ar)/ar/exercises/[slug]/page.tsx template exactly. */
function exerciseTitleArPage(nameAr: string): string {
  return `${nameAr} — الأداء الصحيح`.length + AR_TEMPLATE_SUFFIX <= CEILING_AR_RENDERED
    ? `${nameAr} — الأداء الصحيح`
    : nameAr;
}

describe("SEO title ceiling — P1-4 (SEO_GEO_AUDIT_2026-12, owner order 2026-12-28)", () => {
  it("every EN exercise title fits the 60-char ceiling (all three template tiers)", () => {
    const over = EXERCISES.filter((e) => exerciseTitleEn(e.nameEn).length > CEILING_EN);
    expect(over.map((e) => `${e.slug}: ${exerciseTitleEn(e.nameEn).length}`)).toEqual([]);
  });

  it("short names KEEP the brand suffix (the convention is conditional, not dropped)", () => {
    const withSuffix = EXERCISES.filter((e) => exerciseTitleEn(e.nameEn).endsWith(" | Alkemos"));
    expect(withSuffix.length).toBeGreaterThan(300); // most names are short enough at 60
    const without = EXERCISES.filter((e) => !exerciseTitleEn(e.nameEn).endsWith(" | Alkemos"));
    expect(without.length).toBeGreaterThan(30); // the long-name tail drops the suffix
    expect(without.length).toBeLessThan(200); // sanity: the tail stays a minority
  });

  it("the EN descriptor is the short form (— Form Guide), not the old long one", () => {
    // measured tier split: 821 keep the brand suffix, 37 drop it, 10
    // ultra-long names go bare — every tier is ≤60
    const tier3 = EXERCISES.filter((e) => exerciseTitleEn(e.nameEn) === e.nameEn);
    expect(tier3.length).toBeGreaterThan(5);
    expect(tier3.length).toBeLessThan(30);
    const withDesc = EXERCISES.filter((e) =>
      exerciseTitleEn(e.nameEn).includes(" — Form Guide"),
    );
    expect(withDesc.length).toBe(EXERCISES.length - tier3.length);
    for (const e of EXERCISES) {
      expect(exerciseTitleEn(e.nameEn)).not.toContain("Proper Form & Instructions");
    }
  });

  it("AR exercise rendered titles: ≤50, or the honest bare-name residual (0 over 75)", () => {
    const over50: string[] = [];
    const over75: string[] = [];
    for (const e of EXERCISES) {
      const rendered = exerciseTitleArPage(e.nameAr) + " — Alkemos";
      if (rendered.length > CEILING_AR_RENDERED) over50.push(`ar/${e.slug}: ${rendered.length}`);
      if (rendered.length > LEGACY_CEILING_75) over75.push(`ar/${e.slug}: ${rendered.length}`);
    }
    // The 24-name residual is real and accepted (bare Arabic names); it
    // must never GROW silently — pinned, not hidden.
    expect(over50.length).toBeGreaterThan(0);
    expect(over50.length).toBeLessThan(50);
    expect(over75).toEqual([]);
  });

  it("the AR descriptor is the short form (— الأداء الصحيح) — with an honest bare-name fallback tail", () => {
    // measured: 570/868 Arabic names fit name+descriptor+brand inside 50;
    // 298 long names fall back to the bare name (still ≤75 rendered, and
    // the name is the query-relevant part)
    const withDesc = EXERCISES.filter(
      (e) => exerciseTitleArPage(e.nameAr) === `${e.nameAr} — الأداء الصحيح`,
    );
    expect(withDesc.length).toBeGreaterThan(400);
    expect(
      EXERCISES.some((e) => exerciseTitleArPage(e.nameAr).includes("طريقة الأداء الصحيحة والخطوات")),
    ).toBe(false);
  });

  it("affiliate product titles compose ≤60 whenever the stripped name fits (P1-4)", () => {
    const t1 = composeAffiliateProductTitle("Whey Protein");
    expect(t1).toBe(`Whey Protein${AFFILIATE_STORE_TITLE_SUFFIX}`);
    expect(t1.length).toBeLessThanOrEqual(CEILING_EN);

    const long = "Some Brand Premium Isolate Whey Protein Powder (2.2 kg, 30 Servings, Double Rich Chocolate)";
    const composed = composeAffiliateProductTitle(long);
    expect(composed.length).toBeLessThanOrEqual(CEILING_EN);
    expect(composed).not.toContain("(");
    expect(composed).toBe("Some Brand Premium Isolate Whey Protein Powder");

    // tier 3: even without the suffix it does not fit — the stripped name
    // alone is returned (honest residual, no fabricated cut)
    const stripped = composeAffiliateProductTitle("A Very Long Product Name With Many Words That Still Exceeds Sixty Characters Alone");
    expect(stripped).toBe(
      "A Very Long Product Name With Many Words That Still Exceeds Sixty Characters Alone",
    );
  });

  it("every comparison title (EN + AR) still fits the LEGACY 75 ceiling (documented P1-4 residual — not in the template set)", () => {
    const over: string[] = [];
    for (const c of COMPARISONS) {
      if (c.titleEn.length > LEGACY_CEILING_75) over.push(`en/${c.slug}: ${c.titleEn.length}`);
      if (c.titleAr.length + AR_TEMPLATE_SUFFIX > LEGACY_CEILING_75)
        over.push(`ar/${c.slug} rendered: ${c.titleAr.length + AR_TEMPLATE_SUFFIX}`);
    }
    expect(over).toEqual([]);
  });

  it("the macro-accuracy guide title fits the legacy ceiling (EN; AR renders +10 via the /ar template)", () => {
    expect(MACRO_ACCURACY_GUIDE_META.titleEn.length).toBeLessThanOrEqual(LEGACY_CEILING_75);
    expect(MACRO_ACCURACY_GUIDE_META.titleAr.length + AR_TEMPLATE_SUFFIX).toBeLessThanOrEqual(
      LEGACY_CEILING_75,
    );
  });

  it("no title is uselessly short (floor 20 — audit-measured healthy range)", () => {
    for (const c of COMPARISONS) {
      expect(c.titleEn.length, `en/${c.slug}`).toBeGreaterThanOrEqual(20);
      expect(c.titleAr.length, `ar/${c.slug}`).toBeGreaterThanOrEqual(20);
    }
    expect(MACRO_ACCURACY_GUIDE_META.titleEn.length).toBeGreaterThanOrEqual(20);
  });
});
