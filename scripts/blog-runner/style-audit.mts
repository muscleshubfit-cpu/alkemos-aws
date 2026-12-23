#!/usr/bin/env node
/**
 * scripts/blog-runner/style-audit.mts
 *
 * CONTENT-QUALITY-SKILLS INTEGRATION (owner order 2026-12-20 — «إتمام دمج
 * مهارات جودة المحتوى… ثم إثبات فعاليتها باختبارات عملية»). The OFFLINE,
 * READ-ONLY measurement instrument of the skills-usage protocol
 * (`.agents/README.md`): it runs the D-1 scanner unit's OPERATIONAL surface
 * (scanOperationalContentStyle — the vague-quantitative «meaningful»
 * sub-detector is excluded from actual operation per the same owner order)
 * over LOCAL text/markdown files.
 *
 * R2 FIX ROUND (owner order 2026-12-20 — «جولة الإكمال والتصحيح النهائي»):
 * the compare-mode guards moved to the shared leaf module
 * `src/lib/style-audit-guards.ts` and were strengthened there:
 *   * heading guard compares the ordered (level, text) heading SEQUENCE —
 *     text changes, level changes and reordering now trip it (the old
 *     per-level COUNTS check alone let renamed/reordered headings pass);
 *   * a Markdown/HTML INTEGRITY-DEGRADATION guard was added: worsening any
 *     output-integrity counter (unbalanced bold/code, HTML tag imbalance,
 *     unclosed link syntax, empty headings, template placeholders) is a
 *     violation — fixing pre-existing defects is allowed (improvement is
 *     never a violation);
 *   * the link and number multiset guards are KEPT with unchanged semantics;
 *   * ANY actual guard violation now makes the process exit NON-ZERO.
 *     Deliberate negative tests (unit + CLI end-to-end) prove each guard
 *     catches its violating change: src/lib/__tests__/style-audit-guards.test.ts
 *
 * MD-STRUCTURE ROUND (owner order 2026-12-23 — the independent-review gap:
 * «أضف حماية حتمية لبنية الجداول والقوائم»): two more compare-mode guards
 * moved into the SAME shared leaf module — `table-structure` (Markdown
 * pipe-table blocks · rows · per-row cell counts · row order) and
 * `list-structure` (item count · (nesting level, ordered/bullet) skeleton ·
 * item order). Text INSIDE cells and items stays freely editable — the
 * order checks match lines edit-tolerantly (containment of word tokens,
 * with a confidence floor and margin so an in-place edit never alarms); a
 * TEXT-ONLY row/item that carries no numbers, tags, or JSON keys is now
 * protected too, which no previous guard covered.
 *
 * WHAT IT IS
 *   * Offline: file input only — no network, no DB, no Supabase, no env
 *     vars, zero tokens. It never reads or writes production; test copies
 *     live outside the repo tree by discipline.
 *   * Deterministic: pure functions from src/lib/content-style-scanners.ts
 *     and src/lib/style-audit-guards.ts (single source — no fork; both stay
 *     leaf modules inside src/).
 *   * The P1 production measurement instrument stays as-is
 *     (scripts/blog-runner/style-baseline-audit.py — §13 evidence base).
 *
 * WHAT IT REPORTS (measurements — the modules themselves never judge)
 *   scan mode   — per file: operational family findings (count + density
 *                per 1000 words + the matched surface form), structural
 *                counters, output-integrity counters.
 *   compare mode — before/after deltas of the same measurements PLUS the
 *                content-constant guards the plan's success criteria
 *                demand (§9.2/§9.3): markdown-link multiset, numeric-token
 *                multiset, heading (level, text, order) sequence, output-
 *                integrity no-degradation, word delta. The guards print
 *                measured `identical`/`degraded` booleans and the process
 *                exits NON-ZERO when ANY guard trips — this is a TEST
 *                harness assertion (plan §9), NOT a publish gate: nothing
 *                here is wired to any publish path.
 *
 * Usage (bun or tsx):
 *   bun scripts/blog-runner/style-audit.mts --lang ar --file a.md [--file b.md]
 *   bun scripts/blog-runner/style-audit.mts --lang en --before before.md --after after.md
 * JSON → stdout · human summary → stderr.
 */

import { readFileSync } from "node:fs";
import {
  scanOperationalContentStyle,
  type ContentLanguage,
  type ContentStyleScanReport,
} from "../../src/lib/content-style-scanners";
import {
  evaluateContentGuards,
  type ContentGuardViolation,
} from "../../src/lib/style-audit-guards";

// ── CLI ────────────────────────────────────────────────────────────────────

interface Args {
  lang: ContentLanguage;
  files: string[];
  before?: string;
  after?: string;
}

function parseArgs(argv: string[]): Args {
  const lang: ContentLanguage[] = [];
  const files: string[] = [];
  let before: string | undefined;
  let after: string | undefined;
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === "--lang") lang.push(parseLang(argv[++i]));
    else if (a === "--file") files.push(String(argv[++i]));
    else if (a === "--before") before = String(argv[++i]);
    else if (a === "--after") after = String(argv[++i]);
    else throw new Error(`unknown argument: ${a}`);
  }
  if (lang.length !== 1) throw new Error("--lang ar|en is required exactly once");
  if (files.length === 0 && !(before && after))
    throw new Error("need --file <path> (repeatable) or --before + --after");
  if (files.length > 0 && (before || after))
    throw new Error("--file and --before/--after are mutually exclusive");
  return { lang: lang[0], files, before, after };
}

function parseLang(v: string | undefined): ContentLanguage {
  if (v === "ar" || v === "en") return v;
  throw new Error(`--lang must be ar|en (got ${v})`);
}

// ── report shapes ──────────────────────────────────────────────────────────

interface ScanFileReport {
  file: string;
  language: ContentLanguage;
  familyCounts: ContentStyleScanReport["familyCounts"];
  /** findings density per 1000 words, per family. */
  familyDensityPer1000: Record<string, number>;
  findings: Array<{
    family: string;
    match: string;
    context: string;
  }>;
  structure: ContentStyleScanReport["structure"];
  integrity: { totalIssueCount: number; unbalancedBold: boolean; unbalancedHtmlTagTotal: number; unclosedLinkSyntax: number; emptyHeadings: number; placeholdersTotal: number };
}

function scanText(
  path: string,
  report: ContentStyleScanReport,
): ScanFileReport {
  const words = report.structure.words || 1;
  const familyDensityPer1000: Record<string, number> = {};
  for (const [family, count] of Object.entries(report.familyCounts)) {
    familyDensityPer1000[family] = round3((count * 1000) / words);
  }
  return {
    file: path,
    language: report.language,
    familyCounts: report.familyCounts,
    familyDensityPer1000,
    findings: report.findings.map((f) => ({
      family: f.family,
      match: f.match,
      context: f.context,
    })),
    structure: report.structure,
    integrity: {
      totalIssueCount: report.integrity.totalIssueCount,
      unbalancedBold: report.integrity.unbalancedBold,
      unbalancedHtmlTagTotal: report.integrity.unbalancedHtmlTagTotal,
      unclosedLinkSyntax: report.integrity.unclosedLinkSyntax,
      emptyHeadings: report.integrity.emptyHeadings,
      placeholdersTotal: report.integrity.placeholders.total,
    },
  };
}

function round3(n: number): number {
  return Math.round(n * 1000) / 1000;
}

function scanFile(path: string, lang: ContentLanguage): ScanFileReport {
  const text = readFileSync(path, "utf-8");
  return scanText(path, scanOperationalContentStyle(text, lang));
}

interface GuardReport {
  measured: "guards";
  note: string;
  linkMultisetIdentical: boolean;
  numberMultisetIdentical: boolean;
  /** R2: ordered (level, text) heading-sequence identity — not counts only. */
  headingSequenceIdentical: boolean;
  /** The old per-level counts check, reported for transparency only. */
  headingCountsIdentical: boolean;
  headingsCountBefore: number;
  headingsCountAfter: number;
  headingFirstDiff: string | null;
  /** R2: true when any output-integrity counter got WORSE after editing. */
  integrityDegraded: boolean;
  integrityDegradedFields: string[];
  /** 2026-12-23 structured-content guards (Alkemos local layer): JSON
   *  object keys and HTML/JSX tag tokens may not change at all. */
  jsonKeysIdentical: boolean;
  jsonKeyCountBefore: number;
  jsonKeyCountAfter: number;
  htmlTagsIdentical: boolean;
  htmlTagCountBefore: number;
  htmlTagCountAfter: number;
  /** MD-STRUCTURE round 2026-12-23: Markdown pipe-table structure and
   *  list structure (counts · skeleton · order) may not change; the text
   *  inside cells/items remains editable. */
  tableStructureIdentical: boolean;
  tableBlockCountBefore: number;
  tableBlockCountAfter: number;
  tableRowCountBefore: number;
  tableRowCountAfter: number;
  listStructureIdentical: boolean;
  listItemCountBefore: number;
  listItemCountAfter: number;
  violations: ContentGuardViolation[];
  totalFindingsBefore: number;
  totalFindingsAfter: number;
  findingDelta: number;
  wordCountBefore: number;
  wordCountAfter: number;
  wordDeltaPct: number;
  integrityIssuesBefore: number;
  integrityIssuesAfter: number;
}

interface CompareReport {
  mode: "compare";
  language: ContentLanguage;
  before: ScanFileReport;
  after: ScanFileReport;
  guards: GuardReport;
}

function compareFiles(
  beforePath: string,
  afterPath: string,
  lang: ContentLanguage,
): CompareReport {
  const beforeText = readFileSync(beforePath, "utf-8");
  const afterText = readFileSync(afterPath, "utf-8");
  const beforeScan = scanOperationalContentStyle(beforeText, lang);
  const afterScan = scanOperationalContentStyle(afterText, lang);
  const before = scanText(beforePath, beforeScan);
  const after = scanText(afterPath, afterScan);

  // Single source: the guards live in src/lib/style-audit-guards.ts and are
  // unit-tested there (deliberate negative tests per guard — R2).
  const result = evaluateContentGuards(
    beforeText,
    afterText,
    beforeScan.integrity,
    afterScan.integrity,
  );

  const totalBefore = Object.values(before.familyCounts).reduce((a, b) => a + b, 0);
  const totalAfter = Object.values(after.familyCounts).reduce((a, b) => a + b, 0);
  const wordDeltaPct =
    before.structure.words > 0
      ? round3(((after.structure.words - before.structure.words) * 100) / before.structure.words)
      : 0;

  const g = result.measurements;
  return {
    mode: "compare",
    language: lang,
    before,
    after,
    guards: {
      measured: "guards",
      note: "plan §9.2/§9.3 content-constant guards (links · numbers · heading level/text/order sequence · no integrity degradation · JSON keys · HTML/JSX tags · MD table structure · MD list structure) — a TEST harness assertion, never a publish gate",
      linkMultisetIdentical: g.linkMultisetIdentical,
      numberMultisetIdentical: g.numberMultisetIdentical,
      headingSequenceIdentical: g.headingSequenceIdentical,
      headingCountsIdentical: g.headingCountsIdentical,
      headingsCountBefore: g.headingsCountBefore,
      headingsCountAfter: g.headingsCountAfter,
      headingFirstDiff: g.headingFirstDiff,
      integrityDegraded: g.integrityDegraded,
      integrityDegradedFields: g.integrityDegradedFields,
      jsonKeysIdentical: g.jsonKeysIdentical,
      jsonKeyCountBefore: g.jsonKeyCountBefore,
      jsonKeyCountAfter: g.jsonKeyCountAfter,
      htmlTagsIdentical: g.htmlTagsIdentical,
      htmlTagCountBefore: g.htmlTagCountBefore,
      htmlTagCountAfter: g.htmlTagCountAfter,
      tableStructureIdentical: g.tableStructureIdentical,
      tableBlockCountBefore: g.tableBlockCountBefore,
      tableBlockCountAfter: g.tableBlockCountAfter,
      tableRowCountBefore: g.tableRowCountBefore,
      tableRowCountAfter: g.tableRowCountAfter,
      listStructureIdentical: g.listStructureIdentical,
      listItemCountBefore: g.listItemCountBefore,
      listItemCountAfter: g.listItemCountAfter,
      violations: result.violations,
      totalFindingsBefore: totalBefore,
      totalFindingsAfter: totalAfter,
      findingDelta: totalAfter - totalBefore,
      wordCountBefore: before.structure.words,
      wordCountAfter: after.structure.words,
      wordDeltaPct,
      integrityIssuesBefore: before.integrity.totalIssueCount,
      integrityIssuesAfter: after.integrity.totalIssueCount,
    },
  };
}

// ── main ───────────────────────────────────────────────────────────────────

function main(): number {
  const args = parseArgs(process.argv.slice(2));
  if (args.before && args.after) {
    const report = compareFiles(args.before, args.after, args.lang);
    process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
    const g = report.guards;
    process.stderr.write(
      `[style-audit compare ${args.lang}] findings ${g.totalFindingsBefore}→${g.totalFindingsAfter} ` +
        `words ${g.wordCountBefore}→${g.wordCountAfter} (${g.wordDeltaPct}%) ` +
        `links=${g.linkMultisetIdentical ? "identical" : "CHANGED"} ` +
        `numbers=${g.numberMultisetIdentical ? "identical" : "CHANGED"} ` +
        `headings(seq)=${g.headingSequenceIdentical ? "identical" : `CHANGED${g.headingFirstDiff ? ` (${g.headingFirstDiff})` : ""}`} ` +
        `jsonKeys=${g.jsonKeysIdentical ? `identical(${g.jsonKeyCountAfter})` : "CHANGED"} ` +
        `htmlTags=${g.htmlTagsIdentical ? `identical(${g.htmlTagCountAfter})` : "CHANGED"} ` +
        `tables=${g.tableStructureIdentical ? `identical(${g.tableBlockCountAfter} blocks/${g.tableRowCountAfter} rows)` : "CHANGED"} ` +
        `lists=${g.listStructureIdentical ? `identical(${g.listItemCountAfter} items)` : "CHANGED"} ` +
        `integrity ${g.integrityIssuesBefore}→${g.integrityIssuesAfter}${g.integrityDegraded ? " DEGRADED" : ""}\n`,
    );
    // Honest exits (the check-ui-wiring runner law): ANY actual guard
    // violation exits NON-ZERO (1) — link, number, heading-sequence
    // (level/text/order), integrity degradation, JSON keys, HTML/JSX
    // tags, markdown table structure, or markdown list structure. A
    // clean run exits 0 — never a silent success, never a silent
    // failure.
    return g.violations.length === 0 ? 0 : 1;
  }
  const reports = args.files.map((f) => scanFile(f, args.lang));
  process.stdout.write(`${JSON.stringify({ mode: "scan", reports }, null, 2)}\n`);
  for (const r of reports) {
    const total = Object.values(r.familyCounts).reduce((a, b) => a + b, 0);
    process.stderr.write(
      `[style-audit ${r.file}] findings=${total} families=${JSON.stringify(
        r.familyCounts,
      )} words=${r.structure.words} integrity=${r.integrity.totalIssueCount}\n`,
    );
  }
  return 0;
}

const code = main();
if (code !== 0) process.exit(1);
process.exit(0);
