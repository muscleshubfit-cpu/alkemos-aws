/**
 * src/lib/__tests__/style-audit-guards.test.ts
 *
 * CONTENT-QUALITY-SKILLS R2 (owner order 2026-12-20 «جولة الإكمال والتصحيح
 * النهائي»): DELIBERATE NEGATIVE tests — every content-constant guard must
 * CATCH its own violating change (not merely pass on well-behaved input),
 * and the CLI harness must exit NON-ZERO on any actual violation.
 *
 * The guards under test (src/lib/style-audit-guards.ts):
 *   link-multiset · number-multiset · heading-sequence (level+text+order —
 *   the R2 fix for the counts-only blind spot) · integrity-degradation
 *   (the R2 fix: Markdown/HTML output-integrity counters may not worsen) ·
 *   json-key-multiset · html-tag-multiset (the 2026-12-23 completion round)
 *   · table-structure · list-structure (the MD-STRUCTURE round 2026-12-23 —
 *   the independent-review gap: TEXT-ONLY table rows and list items that
 *   carry no digits, no HTML tags, and no JSON keys had NO deterministic
 *   protection; every structural break below is proven caught by the NEW
 *   guard ALONE, and every text edit inside cells/items is proven ALLOWED).
 *
 * The E2E block spawns the real CLI (scripts/blog-runner/style-audit.mts)
 * through tsx exactly like the gov-closure test spawns its python script —
 * proving the honest-exit law end-to-end: clean → 0, ANY guard tripped → 1.
 */

import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import {
  measureOutputIntegrity,
  scanOperationalContentStyle,
} from "../content-style-scanners";
import {
  evaluateContentGuards,
  headingCounts,
  headingSequence,
  integrityDegradation,
  listItems,
  tableBlocks,
  type ContentGuardId,
  type ContentGuardsResult,
} from "../style-audit-guards";

// ── helpers ─────────────────────────────────────────────────────────────────

/** Evaluate all guards over a before/after pair (integrity auto-measured). */
function guardsFor(before: string, after: string): ContentGuardsResult {
  return evaluateContentGuards(
    before,
    after,
    measureOutputIntegrity(before),
    measureOutputIntegrity(after),
  );
}

/** The set of guard ids tripped by a pair (for specificity assertions). */
function trippedGuards(r: ContentGuardsResult): ContentGuardId[] {
  return r.violations.map((v) => v.guard);
}

const EN_ARTICLE = `## What the Evidence Shows

In this guide you'll learn how to time your creatine dose. The [NIH fact sheet](https://ods.od.nih.gov/factsheets/) recommends 3–5 g per day.

## Rest Days

Take it with breakfast — consistency beats timing.
`;

const AR_ARTICLE = `## كيف تحدد احتياجك

في هذا الدليل ستتعلم كيف تحدد احتياجك من البروتين بمعدل 1.6 غرام لكل كيلوغرام.

## أيام الراحة

حافظ على الجرعة اليومية كما هي.
`;

/** An EN doc whose table rows are TEXT-ONLY — no digits, no HTML tags, no
 *  JSON keys, no links: the exact surface where NO previous guard could
 *  catch a structural break (the independent-review gap this round closes). */
const EN_TABLE_DOC = `## Training Split

The weekly split balances pushing and pulling.

| Day | Focus |
|---|---|
| Squat day | Quads and glutes |
| Bench day | Chest and triceps |
| Row day | Back and biceps |

Keep the rest days easy.`;

/** The same gap, Arabic surface: text-only pipe-table rows. */
const AR_TABLE_DOC = `## تقسيم التمرين

| اليوم | التركيز |
|---|---|
| يوم القرفصاء | الفخذ الأمامي والمؤخرة |
| يوم البنش | الصدر والترايسبس |
| يوم السحب | الظهر والبايسبس |

حافظ على أيام الراحة.`;

/** Text-only list items with nesting (no digits, no tags, no JSON keys). */
const EN_LIST_DOC = `## Session Checklist

- Warmup
  - Easy cycling for a while
  - Shoulder circles
- Main lift
- Cooldown
`;

/** The same gap, Arabic surface: text-only list items. */
const AR_LIST_DOC = `## قائمة التسوق

- صدور الدجاج
- الأرز الأبيض
- زيت الزيتون

اطبخ ببساطة:

- اشوِ الدجاج
- اسلق الأرز
`;

/** A mixed doc (pipe table + list) for the realistic point-edit proof. */
const MIXED_DOC = `## Day One

| Lift | Cue |
|---|---|
| Squat | Brace hard |
| Press | Squeeze glutes |

Notes:

- Keep the bar path close
- Breathe at the top
`;

// ── link-multiset guard — deliberate negatives ──────────────────────────────

describe("guard: link-multiset (kept, unchanged semantics)", () => {
  it("CATCHES an added markdown link", () => {
    const after = EN_ARTICLE.replace(
      "consistency beats timing.",
      "see the [water tracker](/tools/water-tracker) — consistency beats timing.",
    );
    const r = guardsFor(EN_ARTICLE, after);
    expect(r.measurements.linkMultisetIdentical).toBe(false);
    expect(trippedGuards(r)).toEqual(["link-multiset"]);
    expect(r.pass).toBe(false);
  });

  it("CATCHES a removed markdown link", () => {
    const after = EN_ARTICLE.replace("[NIH fact sheet](https://ods.od.nih.gov/factsheets/)", "the NIH fact sheet");
    const r = guardsFor(EN_ARTICLE, after);
    expect(trippedGuards(r)).toEqual(["link-multiset"]);
  });

  it("CATCHES a retargeted link (same label, new URL)", () => {
    const after = EN_ARTICLE.replace(
      "https://ods.od.nih.gov/factsheets/",
      "https://example.org/creatinine",
    );
    const r = guardsFor(EN_ARTICLE, after);
    expect(trippedGuards(r)).toEqual(["link-multiset"]);
  });

  it("CATCHES an added bare URL", () => {
    const after = EN_ARTICLE.replace(
      "consistency beats timing.",
      "consistency beats timing. More: https://example.com/a",
    );
    const r = guardsFor(EN_ARTICLE, after);
    expect(trippedGuards(r)).toEqual(["link-multiset"]);
  });

  it("stays green when prose changes around unchanged links", () => {
    const after = EN_ARTICLE.replace(
      "Take it with breakfast — consistency beats timing.",
      "Take it with breakfast: consistency beats timing.",
    );
    const r = guardsFor(EN_ARTICLE, after);
    expect(r.measurements.linkMultisetIdentical).toBe(true);
    expect(r.violations).toHaveLength(0);
  });
});

// ── number-multiset guard — deliberate negatives ────────────────────────────

describe("guard: number-multiset (kept, unchanged semantics)", () => {
  it("CATCHES an altered Western number", () => {
    const after = EN_ARTICLE.replace("3–5 g", "3–6 g");
    const r = guardsFor(EN_ARTICLE, after);
    expect(r.measurements.numberMultisetIdentical).toBe(false);
    expect(trippedGuards(r)).toEqual(["number-multiset"]);
    expect(r.pass).toBe(false);
  });

  it("CATCHES an added number", () => {
    const after = EN_ARTICLE.replace(
      "consistency beats timing.",
      "consistency beats timing for 6 weeks.",
    );
    const r = guardsFor(EN_ARTICLE, after);
    expect(trippedGuards(r)).toEqual(["number-multiset"]);
  });

  it("CATCHES a removed number", () => {
    const after = EN_ARTICLE.replace("3–5 g per day", "a daily dose");
    const r = guardsFor(EN_ARTICLE, after);
    expect(trippedGuards(r)).toEqual(["number-multiset"]);
  });

  it("CATCHES an altered Arabic-Indic number", () => {
    const before = "الجرعة ٥ غرامات يوميًا.";
    const after = "الجرعة ٧ غرامات يوميًا.";
    const r = guardsFor(before, after);
    expect(trippedGuards(r)).toEqual(["number-multiset"]);
  });

  it("stays green when number-bearing sentences are reworded verbatim in numbers", () => {
    const after = EN_ARTICLE.replace(
      "recommends 3–5 g per day.",
      "recommends 3–5 g each day.",
    );
    const r = guardsFor(EN_ARTICLE, after);
    expect(r.measurements.numberMultisetIdentical).toBe(true);
    expect(r.violations).toHaveLength(0);
  });
});

// ── heading-sequence guard — the R2 fix (level+text+order, NOT counts) ──────

describe("guard: heading-sequence (R2 — text/level/order, not counts only)", () => {
  it("CATCHES a renamed heading while per-level counts stay IDENTICAL (the counts-only blind spot)", () => {
    const after = EN_ARTICLE.replace("## Rest Days", "## Recovery Days");
    const r = guardsFor(EN_ARTICLE, after);
    // The OLD guard compared counts only — identical here — yet the new
    // guard must trip: heading text is content and may not change.
    expect(r.measurements.headingCountsIdentical).toBe(true);
    expect(r.measurements.headingSequenceIdentical).toBe(false);
    expect(r.measurements.headingFirstDiff).toContain("Rest Days");
    expect(trippedGuards(r)).toEqual(["heading-sequence"]);
    expect(r.pass).toBe(false);
  });

  it("CATCHES a swapped ##/### ladder with IDENTICAL per-level counts", () => {
    const before = "## Alpha\n\nfirst.\n\n### Beta\n\nsecond.\n";
    const after = "### Alpha\n\nfirst.\n\n## Beta\n\nsecond.\n";
    const r = guardsFor(before, after);
    expect(r.measurements.headingCountsIdentical).toBe(true);
    expect(r.measurements.headingSequenceIdentical).toBe(false);
    expect(trippedGuards(r)).toEqual(["heading-sequence"]);
  });

  it("CATCHES reordered same-level headings (counts identical)", () => {
    const before = "## First\n\ntext one.\n\n## Second\n\ntext two.\n";
    const after = "## Second\n\ntext one.\n\n## First\n\ntext two.\n";
    const r = guardsFor(before, after);
    expect(r.measurements.headingCountsIdentical).toBe(true);
    expect(r.measurements.headingSequenceIdentical).toBe(false);
    expect(trippedGuards(r)).toEqual(["heading-sequence"]);
  });

  it("CATCHES a level change on an unchanged text", () => {
    const after = EN_ARTICLE.replace("## Rest Days", "### Rest Days");
    const r = guardsFor(EN_ARTICLE, after);
    expect(r.measurements.headingSequenceIdentical).toBe(false);
    expect(r.measurements.headingFirstDiff).toContain("level h2→h3");
    expect(trippedGuards(r)).toEqual(["heading-sequence"]);
  });

  it("CATCHES a removed heading (count + sequence)", () => {
    const after = EN_ARTICLE.replace("## Rest Days\n\n", "");
    const r = guardsFor(EN_ARTICLE, after);
    expect(r.measurements.headingSequenceIdentical).toBe(false);
    expect(trippedGuards(r)).toEqual(["heading-sequence"]);
  });

  it("CATCHES an added heading", () => {
    const after = `${EN_ARTICLE}## Extra Section\n\nmore prose.\n`;
    const r = guardsFor(EN_ARTICLE, after);
    expect(trippedGuards(r)).toEqual(["heading-sequence"]);
  });

  it("treats whitespace-only heading differences as identical (normalization)", () => {
    const before = "## Rest   Days\n\nprose.\n";
    const after = "##  Rest Days \n\nprose.\n";
    const r = guardsFor(before, after);
    expect(r.measurements.headingSequenceIdentical).toBe(true);
    expect(r.violations).toHaveLength(0);
  });

  it("helper round-trip: headingSequence/headingCounts agree with each other", () => {
    const seq = headingSequence(EN_ARTICLE);
    expect(seq).toEqual([
      { level: 2, text: "What the Evidence Shows" },
      { level: 2, text: "Rest Days" },
    ]);
    expect(headingCounts(EN_ARTICLE)).toEqual({ h2: 2 });
  });
});

// ── integrity-degradation guard — the R2 fix (Markdown/HTML regression) ──────

describe("guard: integrity-degradation (R2 — Markdown/HTML must not get worse)", () => {
  it("CATCHES an introduced unbalanced bold span", () => {
    const after = EN_ARTICLE.replace(
      "consistency beats timing.",
      "consistency **beats timing.",
    );
    const r = guardsFor(EN_ARTICLE, after);
    expect(r.measurements.integrityDegraded).toBe(true);
    expect(r.measurements.integrityDegradedFields.join("; ")).toContain(
      "unbalancedBold: false→true",
    );
    expect(trippedGuards(r)).toEqual(["integrity-degradation"]);
    expect(r.pass).toBe(false);
  });

  it("CATCHES an introduced unbalanced inline-code span", () => {
    const after = EN_ARTICLE.replace(
      "consistency beats timing.",
      "consistency `beats timing.",
    );
    const r = guardsFor(EN_ARTICLE, after);
    expect(trippedGuards(r)).toEqual(["integrity-degradation"]);
  });

  it("CATCHES an introduced unclosed markdown-link syntax", () => {
    const after = `${EN_ARTICLE}[orphan label](
`;
    const r = guardsFor(EN_ARTICLE, after);
    expect(r.measurements.integrityDegradedFields.join("; ")).toContain(
      "unclosedLinkSyntax: 0→1",
    );
    expect(trippedGuards(r)).toEqual(["integrity-degradation"]);
  });

  it("CATCHES an introduced HTML tag imbalance", () => {
    const after = EN_ARTICLE.replace(
      "consistency beats timing.",
      "consistency <strong>beats timing.",
    );
    const r = guardsFor(EN_ARTICLE, after);
    expect(r.measurements.integrityDegradedFields.join("; ")).toContain(
      "unbalancedHtmlTagTotal: 0→1",
    );
    // 2026-12-23: adding a tag ALSO trips the html-tag-multiset guard —
    // two honest guards firing together, exactly like the empty-heading
    // precedent below (breach isolation holds for PROSE-only changes;
    // a tag change is legitimately both a membership change and an
    // integrity regression).
    expect(trippedGuards(r).sort()).toEqual([
      "html-tag-multiset",
      "integrity-degradation",
    ]);
  });

  it("CATCHES an introduced empty heading (integrity + sequence, both honest)", () => {
    const after = `${EN_ARTICLE}## \n`;
    const r = guardsFor(EN_ARTICLE, after);
    expect(r.measurements.integrityDegraded).toBe(true);
    // An empty heading line is ALSO a heading-sequence addition — both
    // guards firing is the correct behavior, not a false positive.
    expect(trippedGuards(r).sort()).toEqual([
      "heading-sequence",
      "integrity-degradation",
    ]);
  });

  it("CATCHES an introduced template placeholder (TODO)", () => {
    const after = EN_ARTICLE.replace(
      "consistency beats timing.",
      "consistency beats timing. TODO",
    );
    const r = guardsFor(EN_ARTICLE, after);
    expect(r.measurements.integrityDegradedFields.join("; ")).toContain(
      "placeholdersTotal: 0→1",
    );
    expect(trippedGuards(r)).toEqual(["integrity-degradation"]);
  });

  it("ALLOWS integrity improvement (fixing a pre-existing unbalanced bold is never a violation)", () => {
    const before = EN_ARTICLE.replace(
      "consistency beats timing.",
      "consistency **beats timing.",
    );
    const after = EN_ARTICLE.replace(
      "consistency beats timing.",
      "consistency **beats** timing.",
    );
    const r = guardsFor(before, after);
    expect(r.measurements.integrityDegraded).toBe(false);
    expect(r.violations).toHaveLength(0);
    expect(r.pass).toBe(true);
  });

  it("ALLOWS an unchanged pre-existing defect (regression detection, not censorship)", () => {
    const defect = `${EN_ARTICLE}[orphan label](
`;
    const r = guardsFor(defect, defect);
    expect(r.measurements.integrityDegraded).toBe(false);
    expect(r.violations).toHaveLength(0);
  });

  it("integrityDegradation reports per-field worsenings", () => {
    const b = measureOutputIntegrity("clean text.");
    const a = measureOutputIntegrity("clean text. **oops `and <b>");
    const d = integrityDegradation(b, a);
    expect(d.degraded).toBe(true);
    expect(d.fields.length).toBeGreaterThanOrEqual(3);
  });
});

// ── combined evaluation + honest pass/fail ─────────────────────────────────

describe("evaluateContentGuards — combined behavior", () => {
  it("ALL FOUR guards trip together when everything is violated at once", () => {
    const before = "## Title\n\nSee [a](https://x.test/a) — take 5 g.\n";
    const after = "## Title 2\n\nSee [a](https://x.test/b) — take 6 g. **oops\n";
    const r = guardsFor(before, after);
    expect(trippedGuards(r).sort()).toEqual([
      "heading-sequence",
      "integrity-degradation",
      "link-multiset",
      "number-multiset",
    ]);
    expect(r.pass).toBe(false);
  });

  it("a REAL point-edit (doc-narration removed, EN) passes every guard", () => {
    const before = EN_ARTICLE;
    const after = EN_ARTICLE.replace(
      "In this guide you'll learn how to time your creatine dose.",
      "Timing your creatine dose comes down to consistency.",
    );
    const r = guardsFor(before, after);
    expect(r.violations).toHaveLength(0);
    expect(r.pass).toBe(true);
    // And the point-edit actually removed the operational doc-narration hit.
    expect(
      scanOperationalContentStyle(before, "en").familyCounts["doc-narration"],
    ).toBe(1);
    expect(
      scanOperationalContentStyle(after, "en").familyCounts["doc-narration"],
    ).toBe(0);
  });

  it("a REAL point-edit (doc-narration removed, AR) passes every guard", () => {
    const after = AR_ARTICLE.replace(
      "في هذا الدليل ستتعلم كيف تحدد احتياجك من البروتين بمعدل 1.6 غرام لكل كيلوغرام.",
      "حدد احتياجك من البروتين بمعدل 1.6 غرام لكل كيلوغرام.",
    );
    const r = guardsFor(AR_ARTICLE, after);
    expect(r.violations).toHaveLength(0);
    expect(
      scanOperationalContentStyle(AR_ARTICLE, "ar").familyCounts["doc-narration"],
    ).toBe(1);
    expect(
      scanOperationalContentStyle(after, "ar").familyCounts["doc-narration"],
    ).toBe(0);
  });

  it("identical before/after passes with zero violations", () => {
    const r = guardsFor(EN_ARTICLE, EN_ARTICLE);
    expect(r.pass).toBe(true);
    expect(r.violations).toHaveLength(0);
  });
});

// ── json-key-multiset guard — structured content is a contract ─────────────

/** A recipes-pipeline-shaped JSON payload (faq_json/substitutions style)
 *  — narrative VALUES are editable prose, KEYS are the untouchable
 *  skeleton the 2026-12-23 completion round guards. */
const RECIPE_JSON = `{
  "faq": [
    {"question": "هل يمكن التحضير مسبقًا؟", "answer": "نعم — يحفظ 3 أيام مبرداً."},
    {"question": "Can I swap the protein?", "answer": "Yes — chicken works at 200 g."}
  ],
  "substitutions": [
    {"from": "quinoa", "to": "bulgur", "note": "same 45 g serving"}
  ]
}`;

describe("guard: json-key-multiset (2026-12-23 — JSON keys may not change)", () => {
  it("CATCHES a renamed JSON key (the classic skeleton break)", () => {
    const after = RECIPE_JSON.replace('"question":', '"prompt":');
    const r = guardsFor(RECIPE_JSON, after);
    expect(r.measurements.jsonKeysIdentical).toBe(false);
    expect(trippedGuards(r)).toEqual(["json-key-multiset"]);
    expect(r.pass).toBe(false);
  });

  it("CATCHES an added JSON key", () => {
    const after = RECIPE_JSON.replace(
      '{"from": "quinoa", "to": "bulgur", "note": "same 45 g serving"}',
      '{"from": "quinoa", "to": "bulgur", "note": "same 45 g serving", "optional": true}',
    );
    const r = guardsFor(RECIPE_JSON, after);
    expect(trippedGuards(r)).toEqual(["json-key-multiset"]);
  });

  it("CATCHES a removed JSON key", () => {
    const after = RECIPE_JSON.replace(', "to": "bulgur"', "");
    const r = guardsFor(RECIPE_JSON, after);
    expect(trippedGuards(r)).toEqual(["json-key-multiset"]);
  });

  it("stays green when VALUES are point-edited and every key survives", () => {
    const after = RECIPE_JSON.replace(
      '"Yes — chicken works at 200 g."',
      '"Yes — chicken works at the same 200 g."',
    );
    const r = guardsFor(RECIPE_JSON, after);
    expect(r.measurements.jsonKeysIdentical).toBe(true);
    expect(r.measurements.jsonKeyCountBefore).toBe(9);
    expect(r.measurements.jsonKeyCountAfter).toBe(9);
    expect(r.violations).toHaveLength(0);
  });

  it("counts keys in JSON embedded inside markdown, consistently", () => {
    const md = `## Recipe\n\n\`\`\`json\n${RECIPE_JSON}\n\`\`\`\nDone.`;
    const after = md.replace("## Recipe", "## الوصفة");
    const r = guardsFor(md, after);
    // A heading change trips the heading guard — but the embedded JSON
    // keys survive untouched: the json guard stays green (isolation).
    expect(r.measurements.jsonKeysIdentical).toBe(true);
    expect(trippedGuards(r)).toEqual(["heading-sequence"]);
  });
});

// ── html-tag-multiset guard — markup is not prose ──────────────────────────

describe("guard: html-tag-multiset (2026-12-23 — HTML/JSX tags may not change)", () => {
  const TAGGED = `<table>
  <tr><td>200 g</td><td>Chicken breast</td></tr>
</table>
<p class="note">Serve with rice.</p>`;

  it("CATCHES an added tag", () => {
    const after = TAGGED.replace(
      "Serve with rice.",
      "<em>Serve</em> with rice.",
    );
    const r = guardsFor(TAGGED, after);
    expect(r.measurements.htmlTagsIdentical).toBe(false);
    expect(trippedGuards(r)).toEqual(["html-tag-multiset"]);
    expect(r.pass).toBe(false);
  });

  it("CATCHES a removed closing tag (membership, beyond balance)", () => {
    const after = TAGGED.replace("</p>", "");
    const r = guardsFor(TAGGED, after);
    expect(trippedGuards(r).sort()).toEqual([
      "html-tag-multiset",
      "integrity-degradation",
    ]);
  });

  it("CATCHES a renamed tag", () => {
    const after = TAGGED.replace("<td>", "<th>");
    const r = guardsFor(TAGGED, after);
    expect(trippedGuards(r).sort()).toEqual([
      "html-tag-multiset",
      "integrity-degradation",
    ]);
  });

  it("CATCHES a JSX case flip (<Table> is not <table>)", () => {
    const jsx = "<MacroTable rows={plan.rows} />";
    const after = "<macroTable rows={plan.rows} />";
    const r = guardsFor(jsx, after);
    expect(r.measurements.htmlTagsIdentical).toBe(false);
    expect(trippedGuards(r)).toEqual(["html-tag-multiset"]);
  });

  it("stays green when prose inside tags is point-edited", () => {
    const after = TAGGED.replace(
      "Serve with rice.",
      "Serve it with rice.",
    );
    const r = guardsFor(TAGGED, after);
    expect(r.measurements.htmlTagsIdentical).toBe(true);
    expect(r.measurements.htmlTagCountBefore).toBe(10);
    expect(r.measurements.htmlTagCountAfter).toBe(10);
    expect(r.violations).toHaveLength(0);
  });

  it("does not mistake comparison operators for tags", () => {
    const text = "keep calories < 500 and protein > 140 g daily";
    const after = "keep calories < 500 and protein > 140 g every day";
    const r = guardsFor(text, after);
    expect(r.measurements.htmlTagsIdentical).toBe(true);
    expect(r.violations).toHaveLength(0);
  });
});

// ── table-structure guard — the MD-STRUCTURE round (text-only rows) ─────────

describe("guard: table-structure (2026-12-23 — text-only pipe rows)", () => {
  it("CATCHES a deleted TEXT-ONLY table row (no digits/tags/JSON — no other guard can)", () => {
    const after = EN_TABLE_DOC.replace("| Row day | Back and biceps |\n", "");
    const r = guardsFor(EN_TABLE_DOC, after);
    expect(r.measurements.tableStructureIdentical).toBe(false);
    expect(r.measurements.tableRowCountBefore).toBe(5);
    expect(r.measurements.tableRowCountAfter).toBe(4);
    expect(trippedGuards(r)).toEqual(["table-structure"]);
    expect(r.pass).toBe(false);
  });

  it("CATCHES an added TEXT-ONLY table row", () => {
    const after = EN_TABLE_DOC.replace(
      "| Row day | Back and biceps |",
      "| Row day | Back and biceps |\n| Lunge day | Legs all round |",
    );
    const r = guardsFor(EN_TABLE_DOC, after);
    expect(r.measurements.tableRowCountAfter).toBe(6);
    expect(trippedGuards(r)).toEqual(["table-structure"]);
  });

  it("CATCHES reordered TEXT-ONLY rows (row count and cell counts identical)", () => {
    const after = EN_TABLE_DOC.replace(
      "| Bench day | Chest and triceps |\n| Row day | Back and biceps |",
      "| Row day | Back and biceps |\n| Bench day | Chest and triceps |",
    );
    const r = guardsFor(EN_TABLE_DOC, after);
    expect(r.measurements.tableStructureIdentical).toBe(false);
    expect(trippedGuards(r)).toEqual(["table-structure"]);
  });

  it("CATCHES a deleted TEXT-ONLY row in an Arabic table", () => {
    const after = AR_TABLE_DOC.replace("| يوم السحب | الظهر والبايسبس |\n", "");
    const r = guardsFor(AR_TABLE_DOC, after);
    expect(r.measurements.tableRowCountBefore).toBe(5);
    expect(r.measurements.tableRowCountAfter).toBe(4);
    expect(trippedGuards(r)).toEqual(["table-structure"]);
  });

  it("CATCHES reordered TEXT-ONLY rows in an Arabic table", () => {
    const after = AR_TABLE_DOC.replace(
      "| يوم القرفصاء | الفخذ الأمامي والمؤخرة |\n| يوم البنش | الصدر والترايسبس |",
      "| يوم البنش | الصدر والترايسبس |\n| يوم القرفصاء | الفخذ الأمامي والمؤخرة |",
    );
    const r = guardsFor(AR_TABLE_DOC, after);
    expect(trippedGuards(r)).toEqual(["table-structure"]);
  });

  it("CATCHES a whole table block removed (block count)", () => {
    const after = EN_TABLE_DOC.replace(
      "| Day | Focus |\n|---|---|\n| Squat day | Quads and glutes |\n| Bench day | Chest and triceps |\n| Row day | Back and biceps |\n\n",
      "",
    );
    const r = guardsFor(EN_TABLE_DOC, after);
    expect(r.measurements.tableBlockCountBefore).toBe(1);
    expect(r.measurements.tableBlockCountAfter).toBe(0);
    expect(trippedGuards(r)).toEqual(["table-structure"]);
  });

  it("CATCHES a column-structure change (a cell added to one row)", () => {
    const after = EN_TABLE_DOC.replace(
      "| Bench day | Chest and triceps |",
      "| Bench day | Chest and triceps | Extra note |",
    );
    const r = guardsFor(EN_TABLE_DOC, after);
    expect(trippedGuards(r)).toEqual(["table-structure"]);
  });

  it("ALLOWS point-editing the TEXT inside a cell (structure preserved)", () => {
    const after = EN_TABLE_DOC.replace(
      "| Bench day | Chest and triceps |",
      "| Bench day | Chest plus triceps work |",
    );
    const r = guardsFor(EN_TABLE_DOC, after);
    expect(r.measurements.tableStructureIdentical).toBe(true);
    expect(r.violations).toHaveLength(0);
    expect(r.pass).toBe(true);
  });

  it("ALLOWS point-editing the TEXT inside an Arabic cell", () => {
    const after = AR_TABLE_DOC.replace(
      "| يوم القرفصاء | الفخذ الأمامي والمؤخرة |",
      "| يوم القرفصاء | الفخذ الأمامي والعضلات الخلفية |",
    );
    const r = guardsFor(AR_TABLE_DOC, after);
    expect(r.measurements.tableStructureIdentical).toBe(true);
    expect(r.violations).toHaveLength(0);
  });

  it("ALLOWS cosmetic separator spacing (|---|---| vs | --- | --- |)", () => {
    const after = EN_TABLE_DOC.replace("|---|---|", "| --- | --- |");
    const r = guardsFor(EN_TABLE_DOC, after);
    expect(r.measurements.tableStructureIdentical).toBe(true);
    expect(r.violations).toHaveLength(0);
  });

  it("stays green when only prose around the table is edited (isolation)", () => {
    const after = EN_TABLE_DOC.replace(
      "The weekly split balances pushing and pulling.",
      "The weekly split balances pushing with pulling.",
    );
    const r = guardsFor(EN_TABLE_DOC, after);
    expect(r.measurements.tableStructureIdentical).toBe(true);
    expect(r.violations).toHaveLength(0);
  });

  it("helper round-trip: tableBlocks parses blocks, rows, and cell counts", () => {
    const blocks = tableBlocks(EN_TABLE_DOC);
    expect(blocks).toHaveLength(1);
    expect(blocks[0].rows).toHaveLength(5);
    expect(blocks[0].cellCounts).toEqual([2, 2, 2, 2, 2]);
    expect(tableBlocks("no tables here")).toHaveLength(0);
  });
});

// ── list-structure guard — the MD-STRUCTURE round (text-only items) ────────

describe("guard: list-structure (2026-12-23 — text-only items)", () => {
  it("CATCHES a deleted TEXT-ONLY list item (no digits/tags/JSON)", () => {
    const after = EN_LIST_DOC.replace("- Main lift\n", "");
    const r = guardsFor(EN_LIST_DOC, after);
    expect(r.measurements.listStructureIdentical).toBe(false);
    expect(r.measurements.listItemCountBefore).toBe(5);
    expect(r.measurements.listItemCountAfter).toBe(4);
    expect(trippedGuards(r)).toEqual(["list-structure"]);
    expect(r.pass).toBe(false);
  });

  it("CATCHES an added TEXT-ONLY list item", () => {
    const after = EN_LIST_DOC.replace("- Cooldown", "- Cooldown\n- Stretch");
    const r = guardsFor(EN_LIST_DOC, after);
    expect(r.measurements.listItemCountAfter).toBe(6);
    expect(trippedGuards(r)).toEqual(["list-structure"]);
  });

  it("CATCHES reordered top-level items (skeleton identical)", () => {
    const after = EN_LIST_DOC.replace(
      "- Main lift\n- Cooldown",
      "- Cooldown\n- Main lift",
    );
    const r = guardsFor(EN_LIST_DOC, after);
    expect(r.measurements.listStructureIdentical).toBe(false);
    expect(trippedGuards(r)).toEqual(["list-structure"]);
  });

  it("CATCHES reordered NESTED items (levels stay identical)", () => {
    const after = EN_LIST_DOC.replace(
      "  - Easy cycling for a while\n  - Shoulder circles",
      "  - Shoulder circles\n  - Easy cycling for a while",
    );
    const r = guardsFor(EN_LIST_DOC, after);
    expect(trippedGuards(r)).toEqual(["list-structure"]);
  });

  it("CATCHES a nesting-level change (dedent: nested item becomes top-level)", () => {
    const after = EN_LIST_DOC.replace(
      "  - Shoulder circles",
      "- Shoulder circles",
    );
    const r = guardsFor(EN_LIST_DOC, after);
    expect(r.measurements.listStructureIdentical).toBe(false);
    expect(trippedGuards(r)).toEqual(["list-structure"]);
  });

  it("CATCHES a nesting-level change (top-level item indented deeper)", () => {
    const after = EN_LIST_DOC.replace("- Main lift", "  - Main lift");
    const r = guardsFor(EN_LIST_DOC, after);
    expect(trippedGuards(r)).toEqual(["list-structure"]);
  });

  it("CATCHES a deleted TEXT-ONLY item in an Arabic list", () => {
    const after = AR_LIST_DOC.replace("- زيت الزيتون\n", "");
    const r = guardsFor(AR_LIST_DOC, after);
    expect(r.measurements.listItemCountBefore).toBe(5);
    expect(r.measurements.listItemCountAfter).toBe(4);
    expect(trippedGuards(r)).toEqual(["list-structure"]);
  });

  it("ALLOWS point-editing the TEXT of an item (structure preserved)", () => {
    const after = EN_LIST_DOC.replace(
      "- Main lift",
      "- The main lift of the day",
    );
    const r = guardsFor(EN_LIST_DOC, after);
    expect(r.measurements.listStructureIdentical).toBe(true);
    expect(r.violations).toHaveLength(0);
    expect(r.pass).toBe(true);
  });

  it("ALLOWS a cosmetic marker swap (- to * — identical rendering)", () => {
    const after = EN_LIST_DOC.replace("- Main lift", "* Main lift");
    const r = guardsFor(EN_LIST_DOC, after);
    expect(r.measurements.listStructureIdentical).toBe(true);
    expect(r.violations).toHaveLength(0);
  });

  it("CATCHES a bullet→ordered marker change (list + number guards, both honest)", () => {
    const after = EN_LIST_DOC.replace("- Main lift", "1. Main lift");
    const r = guardsFor(EN_LIST_DOC, after);
    // The marker digit ALSO trips the number guard — two honest guards
    // firing together, exactly like the tag/integrity precedent above.
    expect(trippedGuards(r).sort()).toEqual([
      "list-structure",
      "number-multiset",
    ]);
  });

  it("stays green when only prose around lists is edited (isolation)", () => {
    const after = AR_LIST_DOC.replace("اطبخ ببساطة:", "الطبخ يكون ببساطة:");
    const r = guardsFor(AR_LIST_DOC, after);
    expect(r.measurements.listStructureIdentical).toBe(true);
    expect(r.violations).toHaveLength(0);
  });

  it("helper round-trip: listItems parses level, marker kind, and text", () => {
    expect(listItems(EN_LIST_DOC)).toEqual([
      { level: 0, ordered: false, text: "Warmup" },
      { level: 2, ordered: false, text: "Easy cycling for a while" },
      { level: 2, ordered: false, text: "Shoulder circles" },
      { level: 0, ordered: false, text: "Main lift" },
      { level: 0, ordered: false, text: "Cooldown" },
    ]);
    expect(listItems("1. First\n2. Second").map((i) => i.ordered)).toEqual([
      true,
      true,
    ]);
  });
});

// ── mixed-doc point edit — the MD-STRUCTURE positive integration ───────────

describe("evaluateContentGuards — mixed-doc point edit (MD-STRUCTURE)", () => {
  it("a REAL point-edit over a table cell AND a list item passes every guard", () => {
    const after = MIXED_DOC.replace(
      "| Press | Squeeze glutes |",
      "| Press | Squeeze the glutes |",
    ).replace("- Breathe at the top", "- Breathe in at the top");
    const r = guardsFor(MIXED_DOC, after);
    expect(r.violations).toHaveLength(0);
    expect(r.pass).toBe(true);
    expect(r.measurements.tableStructureIdentical).toBe(true);
    expect(r.measurements.listStructureIdentical).toBe(true);
    expect(r.measurements.tableRowCountAfter).toBe(4);
    expect(r.measurements.listItemCountAfter).toBe(2);
  });
});

// ── CLI end-to-end honest-exit law (the harness the protocol actually runs) ─

describe("CLI scripts/blog-runner/style-audit.mts — honest exit codes (E2E)", () => {
  const repoRoot = process.cwd();
  const tsxCli = path.join(repoRoot, "node_modules", "tsx", "dist", "cli.mjs");
  const styleAudit = path.join(
    repoRoot,
    "scripts",
    "blog-runner",
    "style-audit.mts",
  );
  const dir = mkdtempSync(path.join(tmpdir(), "style-audit-guards-e2e-"));
  const p = (name: string) => path.join(dir, name);

  afterAll(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  interface RunResult {
    status: number | null;
    stdout: string;
    stderr: string;
  }

  /** The compare JSON's guards block (loose shape — the assertions below
   * pin the fields they care about, keyed by name). */
  interface CliGuards {
    violations: Array<{ guard: string }>;
    [field: string]: unknown;
  }

  function runCli(before: string, after: string): RunResult {
    const b = p("before.md");
    const a = p("after.md");
    writeFileSync(b, before);
    writeFileSync(a, after);
    const res = spawnSync(
      process.execPath,
      [tsxCli, styleAudit, "--lang", "en", "--before", b, "--after", a],
      { cwd: repoRoot, encoding: "utf-8", timeout: 120_000 },
    );
    return { status: res.status, stdout: res.stdout, stderr: res.stderr };
  }

  function guardsJson(res: RunResult): CliGuards {
    const parsed = JSON.parse(res.stdout) as { guards: CliGuards };
    return parsed.guards;
  }

  it(
    "exits 0 for a clean point-edit (no violations)",
    () => {
      const res = runCli(
        EN_ARTICLE,
        EN_ARTICLE.replace(
          "In this guide you'll learn how to time your creatine dose.",
          "Timing your creatine dose comes down to consistency.",
        ),
      );
      expect(res.status).toBe(0);
      expect(guardsJson(res).violations).toHaveLength(0);
    },
    120_000,
  );

  it(
    "exits 1 when a LINK guard violation actually happens",
    () => {
      const res = runCli(
        EN_ARTICLE,
        EN_ARTICLE.replace(
          "https://ods.od.nih.gov/factsheets/",
          "https://example.org/other",
        ),
      );
      expect(res.status).toBe(1);
      expect(res.stderr).toContain("links=CHANGED");
      expect(guardsJson(res).violations.map((v) => v.guard)).toEqual([
        "link-multiset",
      ]);
    },
    120_000,
  );

  it(
    "exits 1 when a NUMBER guard violation actually happens",
    () => {
      const res = runCli(
        EN_ARTICLE,
        EN_ARTICLE.replace("3–5 g", "3–6 g"),
      );
      expect(res.status).toBe(1);
      expect(res.stderr).toContain("numbers=CHANGED");
      expect(guardsJson(res).violations.map((v) => v.guard)).toEqual([
        "number-multiset",
      ]);
    },
    120_000,
  );

  it(
    "exits 1 when a HEADING is renamed while per-level counts stay identical (the fixed blind spot)",
    () => {
      const res = runCli(
        EN_ARTICLE,
        EN_ARTICLE.replace("## Rest Days", "## Recovery Days"),
      );
      expect(res.status).toBe(1);
      expect(res.stderr).toContain("headings(seq)=CHANGED");
      const g = guardsJson(res);
      // Proof the old counts-only check alone would have let this pass.
      expect(g.headingCountsIdentical).toBe(true);
      expect(g.violations.map((v) => v.guard)).toEqual(["heading-sequence"]);
    },
    120_000,
  );

  it(
    "exits 1 when output INTEGRITY actually degrades (introduced unbalanced bold)",
    () => {
      const res = runCli(
        EN_ARTICLE,
        EN_ARTICLE.replace(
          "consistency beats timing.",
          "consistency **beats timing.",
        ),
      );
      expect(res.status).toBe(1);
      expect(res.stderr).toContain("DEGRADED");
      expect(guardsJson(res).violations.map((v) => v.guard)).toEqual([
        "integrity-degradation",
      ]);
    },
    120_000,
  );

  it(
    "exits 1 when a structured-content JSON KEY is renamed (the recipes/plan paths)",
    () => {
      const before = `## Recipe notes\n\n${RECIPE_JSON}\n`;
      const after = before.replace('"question":', '"prompt":');
      const res = runCli(before, after);
      expect(res.status).toBe(1);
      expect(res.stderr).toContain("jsonKeys=CHANGED");
      expect(guardsJson(res).violations.map((v) => v.guard)).toEqual([
        "json-key-multiset",
      ]);
    },
    120_000,
  );

  it(
    "exits 1 when a TEXT-ONLY table row is deleted (the MD gap — no digits/tags/JSON keys anywhere)",
    () => {
      const res = runCli(
        EN_TABLE_DOC,
        EN_TABLE_DOC.replace("| Row day | Back and biceps |\n", ""),
      );
      expect(res.status).toBe(1);
      expect(res.stderr).toContain("tables=CHANGED");
      expect(guardsJson(res).violations.map((v) => v.guard)).toEqual([
        "table-structure",
      ]);
    },
    120_000,
  );

  it(
    "exits 1 when list items are REORDERED with no digits, tags, or JSON keys",
    () => {
      const res = runCli(
        EN_LIST_DOC,
        EN_LIST_DOC.replace(
          "- Main lift\n- Cooldown",
          "- Cooldown\n- Main lift",
        ),
      );
      expect(res.status).toBe(1);
      expect(res.stderr).toContain("lists=CHANGED");
      expect(guardsJson(res).violations.map((v) => v.guard)).toEqual([
        "list-structure",
      ]);
    },
    120_000,
  );

  it(
    "exits 0 for a clean point-edit inside a table cell and a list item (MD structure preserved)",
    () => {
      const res = runCli(
        MIXED_DOC,
        MIXED_DOC.replace(
          "| Press | Squeeze glutes |",
          "| Press | Squeeze the glutes |",
        ).replace("- Breathe at the top", "- Breathe in at the top"),
      );
      expect(res.status).toBe(0);
      expect(res.stderr).toContain("tables=identical");
      expect(res.stderr).toContain("lists=identical");
      expect(guardsJson(res).violations).toHaveLength(0);
    },
    120_000,
  );
});
