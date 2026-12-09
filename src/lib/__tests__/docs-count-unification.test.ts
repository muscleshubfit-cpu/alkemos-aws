import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";

/**
 * DOCS-COUNT-UNIFICATION (2026-12-09, owner task: «راجع docs/content-
 * strategy.md والمستندات النشطة التي تعرض 8,830 باعتباره العدد الحالي —
 * وحّد الأرقام وفق المصادر الفعلية مع توضيح الفرق بين المكتبة المنسقة
 * والكتالوج المفتوح دون تغيير السجلات التاريخية»).
 *
 * THE LAW: the ACTIVE docs (registry-LIVE content-strategy + SEO-GEO
 * master plan + the future-phase investor master) present the CURRENT
 * counts only — curated library 8,162 (FOODS_COUNT) and open catalog
 * 147,971 records (CATALOG_TOTAL_ROWS, a separate layer). The retired
 * 8,830 pre-deletion total may appear ONLY inside explicitly-marked
 * historical context («تاريخي» / pre-deletion). Dated audit folders
 * (docs/archive, the dated seo audit folders, worklog history) are historical
 * records by design and stay untouched — this canary guards the ACTIVE
 * docs only.
 */
const ACTIVE_DOCS: Array<[string, string]> = [
  ["docs/content-strategy.md", "8,162"],
  ["docs/SEO-GEO-MASTER-PLAN.md", "8,162"],
  ["docs/investor/INVESTOR-TECHNICAL-MASTER.md", "8,162"],
];

const HISTORICAL_MARKERS = ["تاريخي", "pre-deletion", "historical"];

describe("docs-count-unification (2026-12-09 — active docs carry the CURRENT food counts)", () => {
  it.each(ACTIVE_DOCS)("%s carries the curated-library count and the open-catalog layer", (rel, count) => {
    const src = readFileSync(rel, "utf8");
    expect(src).toContain(count);
    expect(src).toContain("147,971");
  });

  it.each(ACTIVE_DOCS)("%s never presents the retired 8,830 as a CURRENT count", (rel) => {
    const src = readFileSync(rel, "utf8");
    const offenders: string[] = [];
    let idx = src.indexOf("8,830");
    while (idx !== -1) {
      const context = src.slice(Math.max(0, idx - 120), idx + 120);
      const marked = HISTORICAL_MARKERS.some((m) => context.includes(m));
      if (!marked) {
        offenders.push(`…${context.replace(/\n/g, " ").trim()}…`);
      }
      idx = src.indexOf("8,830", idx + 1);
    }
    expect(offenders, `unmarked current-count 8,830 in ${rel}: ${offenders.join(" | ")}`).toEqual([]);
  });

  it("the bare-number forms stay retired too (8830 / 8,750 / 8750 as current claims)", () => {
    for (const [rel] of ACTIVE_DOCS) {
      const src = readFileSync(rel, "utf8");
      expect(src).not.toMatch(/(?<![\d.])8830(?![\d])/);
      expect(src).not.toMatch(/(?<![\d.])8750(?![\d])/);
    }
  });
});
