import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";

/**
 * CONTENT-STRATEGY-BARCODE-TRUTH (2026-12-09, LOGIN-FLOW-REPAIR-2 closure
 * residual — owner order: «عبارة "Free basics not paywalled, Arabic, AI
 * plans, no barcode (be honest)" في docs/content-strategy.md مضللة لأنها
 * توحي بأن Alkemos لا يدعم مسح الباركود… صححها لتوضح بدقة أن مسح الباركود
 * متاح، مع التمييز بين عدم احتواء المكتبة المنسّقة على باركودات وبين دعم
 * المسح عبر مصادر الكتالوج والإدخال اليدوي… لا تغيّر الحقائق التقنية
 * الصحيحة أو السجلات التاريخية»).
 *
 * THE LAW: barcode scanning IS a shipped platform feature (F2-ب — the
 * diary EAN/UPC scanner at /diary?tool=barcode riding the four-rung ladder:
 * member food_custom row → library-merge aliases → open catalog + live
 * product data → manual/custom entry on a miss; feature-side canaries:
 * barcode-scan.test.ts · food-search-unification.test.ts). The honest
 * distinction runs the OTHER way: the CURATED LIBRARY itself carries no
 * barcodes (measured, opencalory review §2.5) — scans resolve through
 * open-catalog sources and manual entry. The drifted phrase "no barcode
 * (be honest)" inverted that truth into a platform-level denial.
 *
 * SCOPE: the ACTIVE docs only (the same registry-LIVE set as
 * docs-count-unification). Dated audit folders, docs/archive/, and the
 * worklog are historical records by design and stay untouched — a "no
 * barcode" scoped to the library inside them is a correct technical fact.
 */
const ACTIVE_DOCS: string[] = [
  "docs/content-strategy.md",
  "docs/SEO-GEO-MASTER-PLAN.md",
  "docs/investor/INVESTOR-TECHNICAL-MASTER.md",
];

/** A "no barcode" literal is LEGAL only when the surrounding context scopes
 *  it to the library layer (the curated/private library's own contents),
 *  never to the platform's scanning capability. */
const CONTEXT = 150;
const LIBRARY_SCOPE_MARKERS = [
  "curated library",
  "private library",
  "library carries",
  "المكتبة المنسّقة",
  "المكتبة الخاصة",
];

/** Platform-level denial literals (EN + AR) — the conflation class this
 *  round closed. Each occurrence in an ACTIVE doc must be library-scoped. */
const DENIAL_LITERALS = [
  "no barcode",
  "no barcode scanning",
  "no scanner",
  "barcode not available",
  "barcode not supported",
  "بدون باركود",
  "بلا باركود",
  "لا يدعم الباركود",
  "لا يوجد باركود",
  "باركود غير متوفر",
];

function unscopedDenials(src: string): string[] {
  const offenders: string[] = [];
  for (const literal of DENIAL_LITERALS) {
    let idx = src.toLowerCase().indexOf(literal);
    // "no barcode" also catches "no barcodes"; the Arabic literals are
    // matched as-is (they already cover plural usage).
    while (idx !== -1) {
      const context = src.slice(Math.max(0, idx - CONTEXT), idx + CONTEXT);
      const scoped = LIBRARY_SCOPE_MARKERS.some((m) =>
        context.toLowerCase().includes(m),
      );
      if (!scoped) {
        offenders.push(
          `«${literal}» …${context.replace(/\n/g, " ").trim()}…`,
        );
      }
      idx = src.toLowerCase().indexOf(literal, idx + 1);
    }
  }
  return offenders;
}

describe("content-strategy-barcode-truth (2026-12-09 — barcode scanning is available; only the curated library is barcode-free)", () => {
  it("the drifted MFP-alternatives angle never returns verbatim (the drift this round closed)", () => {
    for (const rel of ACTIVE_DOCS) {
      const src = readFileSync(rel, "utf8");
      expect(src, `${rel} regressed to the misleading angle`).not.toContain(
        "no barcode (be honest)",
      );
    }
  });

  it("content-strategy.md — the MFP-alternatives row states scanning availability AND the library distinction", () => {
    const src = readFileSync("docs/content-strategy.md", "utf8");
    const row = src
      .split("\n")
      .find((ln) => ln.includes("MyFitnessPal alternatives") && ln.includes("en-mfp-alt-serp"));
    expect(row, "the en-mfp-alt-serp SERP row disappeared").toBeTruthy();
    // scanning IS available (never denied at platform level)…
    expect(row).toMatch(/barcode scanning IS available/i);
    // …via catalog sources + manual entry…
    expect(row).toMatch(/open-catalog sources/);
    expect(row).toMatch(/manual\/custom entry on a miss/);
    // …while the curated library itself carries no barcodes (the split).
    expect(row).toMatch(/curated library itself carries no barcodes/);
  });

  it.each(ACTIVE_DOCS)(
    "%s — every 'no barcode' literal is library-scoped, never a platform denial",
    (rel) => {
      const src = readFileSync(rel, "utf8");
      const offenders = unscopedDenials(src);
      expect(
        offenders,
        `unscoped platform-level barcode denial(s) in ${rel}: ${offenders.join(" | ")}`,
      ).toEqual([]);
    },
  );

  it("content-strategy.md still carries the shipped feature wording it now leans on (availability asserted once)", () => {
    const src = readFileSync("docs/content-strategy.md", "utf8");
    expect(src).toMatch(/barcode scanning IS available/i);
  });
});
