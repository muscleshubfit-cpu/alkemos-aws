import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

/**
 * SITE-REVIEW M2-5 canaries (owner order 2026-12-18), RE-ANCHORED to the
 * BIWEEKLY CADENCE (owner order 2026-12-29 «مقال عربي واحد كل 14 يومًا ·
 * مقال إنجليزي واحد كل 14 يومًا بفاصل 12 ساعة · جميع المواعيد بتوقيت
 * Africa/Cairo»): the weekly 2+2/week cadence judgment (and its four
 * review-gap canaries) retired WITH the weekly cadence law it pinned —
 * git history preserves that whole era verbatim. The criterion verdict
 * now judges the SUCCESS RATE alone; the cadence health is reported by
 * the per-language BIWEEKLY TRACKER (the same Cairo-day anchor law the
 * p0/p5 publish guards enforce).
 *
 * These pins prevent the whole regression class (the
 * gsc-ar-weekly-monitor-p1i discipline):
 *
 *   1. LAWS — the fixes wall (2026-12-18T00:00:00Z), the 4-week window →
 *      2027-01-15, the ≥80% target (vs the MEASURED 20% baseline 32/40),
 *      the biweekly constants (14 Cairo days + the 2-day overdue grace),
 *      and the 8-reading retention.
 *   2. READ-ONLY BY CONSTRUCTION — plain PostgREST GETs, zero write verbs,
 *      the key never printed; the script's env contract reuses the
 *      db-blog-state-inspect secrets (zero new secrets).
 *   3. HONEST VERDICT (§12.2) — the criterion NEVER renders PASS before
 *      the window closes, even at 100% measured success; a zero-row
 *      window renders 0/—, not success.
 *   4. FAILURE TAXONOMY — the classify rules pin the EXACT live
 *      error_message shapes measured read-only 2026-12-18.
 *   5. BIWEEKLY TRACKER — per language: the Cairo-day distance from the
 *      latest published row's created_at; DUE at ≥14; OVERDUE past
 *      14+2 (the heartbeat/backstop may legally land a day or two
 *      after the due day); the tracker never gates the criterion
 *      verdict (it reports health).
 */
const WORKFLOW_PATH = ".github/workflows/blog-queue-weekly-roi.yml";
const SCRIPT_PATH = "scripts/blog-queue-weekly-roi.mjs";
const REPORT_PATH = "docs/ai/blog-queue-weekly-roi.md";
const CI_GATES_PATH = "docs/CI_GATES.md";
const DOCS_README_PATH = "docs/README.md";
const read = (p: string) => readFileSync(resolve(process.cwd(), p), "utf-8");

const workflow = read(WORKFLOW_PATH);
const script = read(SCRIPT_PATH);
const report = read(REPORT_PATH);

// The ACTUAL shipped law, imported — not a textual copy (the §8-2
// no-second-copy law: a pin that drifted from the source would fail here).
import {
  FIXES_WALL_ISO,
  CRITERION_WINDOW_WEEKS,
  TARGET_SUCCESS_PCT,
  BASELINE_WINDOW_ROWS,
  RETENTION_SECTIONS,
  MARKER_START,
  MARKER_END,
  BLOG_CADENCE_DAYS,
  CADENCE_OVERDUE_GRACE_DAYS,
  BIWEEKLY_POLICY_WALL_ISO,
  cairoDayNumber,
  cairoDaysBetween,
  classifyFailureCategory,
  M2_CLASS_TO_CATEGORIES,
  isoWeekKey,
  computeReading,
  renderReadingSection,
  buildReportFile,
  insertReadingIntoReport,
} from "../../../scripts/blog-queue-weekly-roi.mjs";

/** A queue row fixture shaped like the live schema. */
function row(args: {
  created: string;
  status: string;
  lang?: string;
  err?: string | null;
}) {
  return {
    created_at: args.created,
    status: args.status,
    language: args.lang ?? null,
    error_message: args.err ?? null,
  };
}

/** The measured live error_message shapes (2026-12-18 read-only census —
 * digits/providers masked where they vary). */
const LIVE_ERR = {
  faq: "p5: p5: quality-gate battery failed — FAQ count 5 outside the 4-7 range — rerun",
  shortP5: "p5: p5: article too short (798 prose words, FAQ excluded, < 1000-word floor)",
  shortP2: "p2: P2 ar: empty/too-short article from openrouter:nvidia/nemotron-3-ultra-9b (812 words < 900-word floor)",
  json: "p4: P4 ar: invalid review JSON from gemini:gemini-3.5-flash",
  authority: "p5: p5: quality-gate battery failed — no external authority link (who.int/ncbi.nlm…)",
  outline: "p5: p5: quality-gate battery failed — 6 outline section heading(s) missing from the draft",
  anchor: "p5: p5: quality-gate battery failed — 2 ungrammatical keyword-list anchor(s)",
  dupe: "p2: P2 en: generated outline title duplicates a recent published article from openrouter",
  latin: "p4: latin-repair failed validation: weak markers did not improve (2 → 4)",
  reviewShort: "p4: P4 ar: review output too short from nvidia:nvidia/nemotron-3-super-9b",
  chain: "p4: [ai-fallback-chain] All AI providers failed. (system: blog:review-ar)",
  unknown: "p3: something never seen before",
};

describe("M2-5 laws — the pinned constants (imported from the shipped script)", () => {
  it("the fixes wall is 2026-12-18T00:00:00Z (the day M2-2/3/4 went live)", () => {
    expect(FIXES_WALL_ISO).toBe("2026-12-18T00:00:00Z");
  });

  it("the criterion is 4 weeks → window end 2027-01-15, target ≥80% success vs the MEASURED 20% baseline", () => {
    expect(CRITERION_WINDOW_WEEKS).toBe(4);
    expect(Date.parse(FIXES_WALL_ISO) + CRITERION_WINDOW_WEEKS * 7 * 86400000)
      .toBe(Date.parse("2027-01-15T00:00:00Z"));
    expect(TARGET_SUCCESS_PCT).toBe(80);
  });

  it("the BIWEEKLY CADENCE law (owner order 2026-12-29): 14 Cairo days per language + the 2-day overdue grace", () => {
    expect(BLOG_CADENCE_DAYS).toBe(14);
    expect(CADENCE_OVERDUE_GRACE_DAYS).toBe(2);
    expect(BIWEEKLY_POLICY_WALL_ISO).toBe("2026-12-29T00:00:00Z");
  });

  it("baseline window = the review's own 40-row shape; retention = 8 readings", () => {
    expect(BASELINE_WINDOW_ROWS).toBe(40);
    expect(RETENTION_SECTIONS).toBe(8);
  });
});

describe("M2-5 failure taxonomy — the live error_message shapes", () => {
  it("classifies every measured live shape", () => {
    expect(classifyFailureCategory(LIVE_ERR.faq)).toBe("faq-count");
    expect(classifyFailureCategory(LIVE_ERR.shortP5)).toBe("p5-too-short");
    expect(classifyFailureCategory(LIVE_ERR.shortP2)).toBe("p2-empty-short");
    expect(classifyFailureCategory(LIVE_ERR.json)).toBe("review-json");
    expect(classifyFailureCategory(LIVE_ERR.authority)).toBe("authority-link");
    expect(classifyFailureCategory(LIVE_ERR.outline)).toBe("outline-headings");
    expect(classifyFailureCategory(LIVE_ERR.anchor)).toBe("anchors");
    expect(classifyFailureCategory(LIVE_ERR.dupe)).toBe("duplicate-title");
    expect(classifyFailureCategory(LIVE_ERR.latin)).toBe("latin-repair");
    expect(classifyFailureCategory(LIVE_ERR.reviewShort)).toBe("review-too-short");
    expect(classifyFailureCategory(LIVE_ERR.chain)).toBe("provider-chain");
  });

  it("unknown shapes land in 'other' — never silently dropped", () => {
    expect(classifyFailureCategory(LIVE_ERR.unknown)).toBe("other");
    expect(classifyFailureCategory(null)).toBe("other");
  });

  it("the M2 class mapping: M2-3 owns BOTH short classes; M2-2 FAQ; M2-4 JSON", () => {
    expect(M2_CLASS_TO_CATEGORIES["M2-3 (too short)"]).toEqual(["p5-too-short", "p2-empty-short"]);
    expect(M2_CLASS_TO_CATEGORIES["M2-2 (FAQ count)"]).toEqual(["faq-count"]);
    expect(M2_CLASS_TO_CATEGORIES["M2-4 (review JSON)"]).toEqual(["review-json"]);
  });
});

describe("BIWEEKLY CADENCE tracker — the Cairo-day anchor laws (owner order 2026-12-29)", () => {
  it("Cairo day math: midnight at 22:00 UTC winter / 21:00 UTC summer (DST via Intl)", () => {
    expect(cairoDaysBetween("2026-01-04T21:59:00Z", "2026-01-04T22:01:00Z")).toBe(1);
    expect(cairoDaysBetween("2026-07-04T20:59:00Z", "2026-07-04T21:01:00Z")).toBe(1);
    expect(cairoDaysBetween("2026-01-04T10:00:00Z", "2026-01-04T21:00:00Z")).toBe(0);
  });

  it("the tracker reads the LATEST published row per language (created_at anchor, the p0/p5 guard law)", () => {
    const rows = [
      row({ created: "2026-12-14T05:30:00Z", status: "published", lang: "ar" }),
      row({ created: "2026-12-28T05:30:00Z", status: "published", lang: "ar" }),
      row({ created: "2026-12-26T10:00:00Z", status: "published", lang: "en" }),
    ];
    const r = computeReading({ rows, baselineRows: [], aiJobs: [], nowIso: "2026-12-28T20:00:00Z" });
    expect(r.cadenceTracker.ar.lastPublishedAt).toBe("2026-12-28T05:30:00.000Z");
    expect(r.cadenceTracker.en.lastPublishedAt).toBe("2026-12-26T10:00:00.000Z");
    expect(r.cadenceTracker.ar.daysSinceLastPublish).toBe(0);
    expect(r.cadenceTracker.en.daysSinceLastPublish).toBe(2);
  });

  it("a language at 14 Cairo days is DUE but not overdue; past 16 it is OVERDUE (the heartbeat/backstop grace)", () => {
    const mk = (daysAgo: number) =>
      computeReading({
        rows: [
          row({ created: new Date(Date.parse("2027-02-01T12:00:00Z") - daysAgo * 86400000).toISOString(), status: "published", lang: "ar" }),
          row({ created: new Date(Date.parse("2027-02-01T12:00:00Z") - daysAgo * 86400000).toISOString(), status: "published", lang: "en" }),
        ],
        baselineRows: [],
        aiJobs: [],
        nowIso: "2027-02-01T12:00:00Z",
      });
    expect(mk(10).cadenceTracker.ar.due).toBe(false);
    expect(mk(10).cadenceTracker.ar.overdue).toBe(false);
    expect(mk(10).cadenceVerdict).toBe("ON-TRACK");
    expect(mk(14).cadenceTracker.ar.due).toBe(true);
    expect(mk(14).cadenceTracker.ar.overdue).toBe(false);
    expect(mk(17).cadenceTracker.ar.overdue).toBe(true);
    expect(mk(17).cadenceVerdict).toBe("OVERDUE(en+ar)");
  });

  it("a language with ZERO published rows: null anchor — due (bootstrap), never overdue-by-default", () => {
    const r = computeReading({ rows: [], baselineRows: [], aiJobs: [], nowIso: "2026-12-28T20:00:00Z" });
    expect(r.cadenceTracker.ar.lastPublishedAt).toBeNull();
    expect(r.cadenceTracker.ar.daysSinceLastPublish).toBeNull();
    expect(r.cadenceTracker.ar.due).toBe(true);
    expect(r.cadenceTracker.ar.overdue).toBe(false);
    expect(r.cadenceVerdict).toBe("ON-TRACK");
  });

  it("the tracker NEVER gates the criterion verdict — an overdue language reports OVERDUE but the M2-5 verdict stays success-only", () => {
    const rows = [
      // 100% success but both languages overdue.
      row({ created: "2026-12-20T05:30:00Z", status: "published", lang: "ar" }),
      row({ created: "2026-12-20T22:00:00Z", status: "published", lang: "en" }),
    ];
    const r = computeReading({ rows, baselineRows: [], aiJobs: [], nowIso: "2027-01-15T00:00:01Z" });
    expect(r.cadenceVerdict).toBe("OVERDUE(en+ar)");
    expect(r.postFix.successPct).toBe(100);
    expect(r.verdict).toBe("PASS"); // the cadence clause is superseded — success-only
  });

  it("the weekly table survives as CONTEXT ONLY — judged:false, met:null, no 2+2 verdicts", () => {
    const rows = [
      row({ created: "2026-12-22T22:00:00Z", status: "published", lang: "en" }),
      row({ created: "2026-12-21T05:00:00Z", status: "published", lang: "ar" }),
    ];
    const r = computeReading({ rows, baselineRows: [], aiJobs: [], nowIso: "2026-12-28T12:00:00Z" });
    for (const w of r.cadence) {
      expect(w.judged).toBe(false);
      expect(w.met).toBeNull();
    }
    expect(r.cadence.length).toBeGreaterThan(0);
  });

  it("ISO week bucketing still calendar-holds (context rows land in their own week)", () => {
    expect(isoWeekKey("2026-12-28T12:00:00Z")).toBe("2026-W53");
    expect(isoWeekKey("2027-01-04T12:00:00Z")).toBe("2027-W01");
  });
});

describe("M2-5 computeReading — the honest instrument (pure, real law)", () => {
  it("the FIRST LIVE READING shape (2026-12-18): baseline 32/40 = 20%, zero post-fix rows, PENDING", () => {
    const baselineRows = Array.from({ length: 40 }, (_, i) =>
      row({ created: "2026-12-01T00:00:00Z", status: i < 32 ? "failed" : "published" }),
    );
    const r = computeReading({ rows: [], baselineRows, aiJobs: [], nowIso: "2026-12-18T14:44:06.659Z" });
    expect(r.baseline.rows).toBe(40);
    expect(r.baseline.failed).toBe(32);
    expect(r.baseline.successPct).toBe(20);
    expect(r.postFix.rows).toBe(0);
    expect(r.postFix.successPct).toBeNull();
    expect(r.verdict).toBe("PENDING");
    expect(r.weeksElapsed).toBe(0);
  });

  it("skipped_* rows never enter the terminal denominator; pre-wall rows never enter the population", () => {
    const rows = [
      row({ created: "2026-12-01T00:00:00Z", status: "published", lang: "ar" }), // pre-wall
      row({ created: "2026-12-19T00:00:00Z", status: "skipped_daily_quota" }),
      row({ created: "2026-12-19T00:00:00Z", status: "published", lang: "en" }),
      row({ created: "2026-12-20T00:00:00Z", status: "failed", lang: "en", err: LIVE_ERR.faq }),
    ];
    const r = computeReading({ rows, baselineRows: [], aiJobs: [], nowIso: "2026-12-23T12:00:00Z" });
    expect(r.postFix.rows).toBe(3); // skipped + published + failed
    expect(r.postFix.terminal).toBe(2); // published + failed only
    expect(r.postFix.successPct).toBe(50);
    expect(r.categories["faq-count"]).toBe(1);
  });

  it("HONESTY: even 100% success stays PENDING before the window closes", () => {
    const rows = Array.from({ length: 6 }, (_, i) =>
      row({ created: `2026-12-2${i + 1}T12:00:00Z`, status: "published", lang: i % 2 ? "en" : "ar" }),
    );
    const r = computeReading({ rows, baselineRows: [], aiJobs: [], nowIso: "2026-12-30T12:00:00Z" });
    expect(r.postFix.successPct).toBe(100);
    expect(r.verdict).toBe("PENDING");
  });

  it("PASS at window close: ≥80% success alone (the cadence clause superseded by the owner's 2026-12-29 policy)", () => {
    const rows = Array.from({ length: 6 }, (_, i) =>
      row({ created: `2026-12-2${i + 1}T12:00:00Z`, status: "published", lang: i % 2 ? "en" : "ar" }),
    );
    const r = computeReading({ rows, baselineRows: [], aiJobs: [], nowIso: "2027-01-15T00:00:01Z" });
    expect(r.verdict).toBe("PASS");
  });

  it("FAIL path: success <80% at window close", () => {
    const rows = [
      row({ created: "2026-12-19T12:00:00Z", status: "published", lang: "ar" }),
      ...Array.from({ length: 4 }, (_, i) =>
        row({ created: `2026-12-2${i}T12:00:00Z`, status: "failed", lang: "en", err: LIVE_ERR.chain }),
      ),
    ];
    const r = computeReading({ rows, baselineRows: [], aiJobs: [], nowIso: "2027-01-15T00:00:01Z" });
    expect(r.postFix.successPct).toBe(20);
    expect(r.verdict).toBe("FAIL");
  });

  it("the M2 sub-class census feeds the three 14-day sub-criteria", () => {
    const rows = [
      row({ created: "2026-12-19T12:00:00Z", status: "failed", lang: "en", err: LIVE_ERR.faq }),
      row({ created: "2026-12-20T12:00:00Z", status: "failed", lang: "en", err: LIVE_ERR.shortP5 }),
      row({ created: "2026-12-21T12:00:00Z", status: "failed", lang: "en", err: LIVE_ERR.shortP2 }),
      row({ created: "2026-12-22T12:00:00Z", status: "failed", lang: "en", err: LIVE_ERR.json }),
    ];
    const r = computeReading({ rows, baselineRows: [], aiJobs: [], nowIso: "2026-12-28T12:00:00Z" });
    expect(r.m2Classes["M2-2 (FAQ count)"]).toBe(1);
    expect(r.m2Classes["M2-3 (too short)"]).toBe(2);
    expect(r.m2Classes["M2-4 (review JSON)"]).toBe(1);
  });
});

describe("M2-5 render + retention contract", () => {
  it("renders the honest first-reading shape (baseline 20%, zero rows, PENDING)", () => {
    const r = computeReading({
      rows: [],
      baselineRows: Array.from({ length: 40 }, (_, i) => row({ created: "2026-12-01T00:00:00Z", status: i < 32 ? "failed" : "published" })),
      aiJobs: [{ status: "done" }, { status: "failed" }],
      nowIso: "2026-12-18T14:44:06.659Z",
    });
    const md = renderReadingSection(r);
    expect(md).toContain("الأسبوع 0/4");
    expect(md).toContain("**PENDING**");
    expect(md).toContain("32 فاشلًا / 8 منشورة = **20%**");
    expect(md).toContain("— (لا صفوف نهائية بعد)");
    expect(md).toContain("ai_jobs");
    expect(md).toContain("done 1 · failed 1");
  });

  it("renders the BIWEEKLY tracker table + verdict (the 2026-12-29 policy law)", () => {
    const rows = [
      row({ created: "2026-12-28T05:30:00Z", status: "published", lang: "ar" }),
      row({ created: "2026-12-26T22:00:00Z", status: "published", lang: "en" }),
    ];
    const r = computeReading({ rows, baselineRows: [], aiJobs: [], nowIso: "2026-12-28T12:00:00Z" });
    const md = renderReadingSection(r);
    expect(md).toContain("إيقاع النشر (قانون 2026-12-29)");
    expect(md).toContain("مقال عربي واحد كل 14 يومًا قاهريًا");
    expect(md).toContain("**ON-TRACK**");
    expect(md).toContain("العربية");
    expect(md).toContain("الإنجليزية");
    expect(md).toContain("أيام قاهرة منذ النشر");
    // The weekly table is labeled CONTEXT ONLY.
    expect(md).toContain("سياق تاريخي فقط");
  });

  it("retention caps at 8 sections — the 9th oldest is dropped", () => {
    const sections = Array.from({ length: 10 }, (_, i) => `### القراءة — 2026-12-${String(i + 1).padStart(2, "0")}T00:00:00Z\n\nقراءة رقم ${i}\n\n---\n`);
    const out = buildReportFile({ headerMarkdown: "# header", sections });
    expect(out.match(/### القراءة —/g)?.length).toBe(8);
    expect(out).toContain("قراءة رقم 0");
    expect(out).toContain("قراءة رقم 7");
    expect(out).not.toContain("قراءة رقم 8");
    expect(out).toContain(MARKER_START);
    expect(out.endsWith(MARKER_END + "\n")).toBe(true);
  });

  it("insertReadingIntoReport keeps newest on top and preserves prior readings", () => {
    const existing = buildReportFile({
      headerMarkdown: "# header",
      sections: ["### القراءة — 2026-12-25T07:10:00Z\n\nالأسبوع 1\n\n---\n"],
    });
    const updated = insertReadingIntoReport({
      existingFileContent: existing,
      headerMarkdown: "# header",
      section: "### القراءة — 2027-01-01T07:10:00Z\n\nالأسبوع 2\n\n---\n",
    });
    const idxNew = updated.indexOf("2027-01-01T07:10:00Z");
    const idxOld = updated.indexOf("2026-12-25T07:10:00Z");
    expect(idxNew).toBeGreaterThan(-1);
    expect(idxOld).toBeGreaterThan(idxNew); // newest first
    expect(updated).toContain("# header");
  });
});

describe("M2-5 script contract — read-only, honest red, entry-guarded", () => {
  it("ZERO write verbs — PostgREST GETs only, the key never printed", () => {
    expect(script).toMatch(/fetch\(`/);
    expect(script).not.toMatch(/\.post\(/i);
    expect(script).not.toMatch(/\.patch\(/i);
    expect(script).not.toMatch(/\.delete\(/i);
    expect(script).not.toMatch(/\.rpc\(/i);
    expect(script).toContain("AbortSignal.timeout("); // no silent hang (343-FIXUP-2)
  });

  it("consumes the db-blog-state-inspect secrets — zero new secrets", () => {
    expect(script).toContain("NEXT_PUBLIC_SUPABASE_URL");
    expect(script).toContain("SUPABASE_SERVICE_ROLE_KEY");
    expect(workflow).toContain("NEXT_PUBLIC_SUPABASE_URL: ${{ secrets.NEXT_PUBLIC_SUPABASE_URL }}");
    expect(workflow).toContain("SUPABASE_SERVICE_ROLE_KEY: ${{ secrets.SUPABASE_SERVICE_ROLE_KEY }}");
  });

  it("fails honestly (exit 1) when the secrets are missing — no partial writes", () => {
    expect(script).toMatch(/process\.exit\(1\)/);
    expect(script).toMatch(/honest red/i);
  });

  it("the main() is entry-guarded — importing the law triggers no IO", () => {
    expect(script).toMatch(/realpathSync\(process\.argv\[1\]\)/);
  });
});

describe("M2-5 workflow contract — schedule, posture, commit discipline", () => {
  it("runs Saturdays 07:10 UTC (off the grid) + dispatch", () => {
    expect(workflow).toMatch(/cron:\s*"10 7 \* \* 6"/);
    expect(workflow).toContain("workflow_dispatch:");
  });

  it("GITHUB_TOKEN stays read-only — the push rides the owner PAT", () => {
    expect(workflow).toContain("contents: read");
    expect(workflow).not.toContain("contents: write");
    expect(workflow).toContain("REPO_ACCESS_TOKEN: ${{ secrets.REPO_ACCESS_TOKEN }}");
    expect(workflow).toContain("http.https://github.com/.extraheader");
    expect(workflow).toContain("ls-remote");
  });

  it("commits with the GIT-IDENTITY law email (automated weekly push)", () => {
    expect(workflow).toContain('git config user.email "muscleshubfit@gmail.com"');
    expect(workflow).toContain('git config user.name "alkemos-queue-roi"');
    expect(workflow).not.toContain("[vercel skip]");
  });

  it("the reading body is ALWAYS in the run summary (even when the land is manual)", () => {
    expect(workflow).toMatch(/Publish reading to run summary \(always\)/);
    expect(workflow).toMatch(/if:\s*always\(\)/);
    expect(workflow).toContain("$GITHUB_STEP_SUMMARY");
  });

  it("a missing REPO_ACCESS_TOKEN stays honest — green run, manual-land notice", () => {
    expect(workflow).toContain("the reading lives in this run's summary only; land it manually");
    expect(workflow).toMatch(/continue-on-error:\s*true/);
  });
});

describe("M2-5 log contract — the archived report + registry rows", () => {
  it("the report header carries the SUPERSEDED criterion block (owner order 2026-12-29)", () => {
    expect(script).toContain("تقاعد بأمر المالك");
    expect(script).toContain("سياسة النشر الجديدة: مقال واحد لكل لغة كل ${BLOG_CADENCE_DAYS} يومًا قاهريًا");
  });

  it("the report file exists with the pinned provenance header and markers", () => {
    expect(report).toContain("# قراءة عائد طابور المدونة الأسبوعية — SITE-REVIEW M2-5");
    expect(report).toContain(MARKER_START);
    expect(report).toContain(MARKER_END);
    expect(report).toContain("2026-12-18T00:00:00Z");
    expect(report).toContain("20%");
    expect(report).toContain("الأسبوع 0/4");
    expect(report).toContain("**PENDING**");
  });

  it("the CI_GATES workflow registry row exists (docs_audit coverage law)", () => {
    const ciGates = read(CI_GATES_PATH);
    expect(ciGates).toContain("blog-queue-weekly-roi.yml");
    expect(ciGates).toContain("scripts/blog-queue-weekly-roi.mjs");
  });

  it("the docs/README map row covers the new automated report", () => {
    const docsReadme = read(DOCS_README_PATH);
    expect(docsReadme).toContain("blog-queue-weekly-roi.md");
    expect(docsReadme).toMatch(/`docs\/ai\/`/);
  });
});
