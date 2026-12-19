import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

/**
 * SITE-REVIEW M2-5 canaries (owner order 2026-12-18 «نفّذ البند التالي
 * غير المنفّذ» from docs/archive/SITE-REVIEW-IMPLEMENTATION-PLAN-2026-12-15.md):
 * «قياس العائد بعد الإصلاحات: قراءة /api/ai/queue-health أسبوعيًا (المقيس
 * بعد M1-1 يصبح موثوقًا) مع الالتزام بقانون الوتيرة الأسبوعية (4 مقالات)»
 * — criterion «خلال 4 أسابيع: ≥80% نجاح نشر للصفوف الجديدة (عكس الـ20%
 * المقيس) والتزام 4 مقالات/أسبوع فعلًا».
 *
 * The «تشغيل» is the scheduled workflow + the read-only script; the «سجل»
 * is docs/ai/blog-queue-weekly-roi.md. These pins prevent the whole
 * regression class (the gsc-ar-weekly-monitor-p1i discipline):
 *
 *   1. LAWS — the fixes wall (2026-12-18T00:00:00Z — the day M2-2/M2-3/
 *      M2-4 all went live, last pre-fix row 2026-12-17T23:47:10Z), the
 *      4-week window → 2027-01-15, the ≥80% target (vs the MEASURED 20%
 *      baseline 32/40 — never re-invented here from prose), 4 articles/
 *      week = 2 per language (the 2026-11-13 weekly cadence law), and the
 *      8-reading retention.
 *   2. READ-ONLY BY CONSTRUCTION — plain PostgREST GETs, zero write verbs,
 *      the key never printed; the script's env contract reuses the
 *      db-blog-state-inspect secrets (zero new secrets).
 *   3. HONEST VERDICT (§12.2) — the criterion NEVER renders PASS before
 *      the window closes, even at 100% measured success; a zero-row
 *      window renders 0/—, not success; and at window close a PASS
 *      additionally requires ≥1 complete week judged inside the window
 *      (zero judged weeks ⇒ FAIL, never PASS — the M2-5-REVIEW gap 2
 *      vacuous-truth guard) — and EVERY complete ISO week inside the
 *      window appears in the evaluation even with ZERO publications
 *      (materialized 0/0, judged failed — the M2-5-REVIEW2 gap 3: a
 *      publication-less week is a failed week, never an absent week).
 *   4. FAILURE TAXONOMY — the classify rules pin the EXACT live
 *      error_message shapes measured read-only 2026-12-18 (FAQ count ·
 *      p5 prose-words short · p2 empty/short · review JSON · review
 *      short · authority link · outline headings · anchors · duplicate
 *      title · latin repair · provider chain), and the M2 class mapping
 *      (M2-3 owns BOTH short classes).
 *   5. ISO-WEEK CALENDAR — cadence buckets are calendar-verified at the
 *      2026 53-week boundary (2026-12-28 → 2026-W53, 2027-01-04 →
 *      2027-W01), a week is JUDGED only when COMPLETE inside the
 *      window (partials reported, never graded), a judged week is
 *      MET only when EACH language reaches its 2 — the 4 total alone
 *      never satisfies the cadence law (the M2-5-REVIEW gap 1 fix:
 *      2 Arabic AND 2 English per complete week, not any 4) — and a
 *      complete week with ZERO publications is materialized into the
 *      evaluation (0/0, judged failed — never vanished: the
 *      M2-5-REVIEW2 gap 3 fix).
 *   6. WORKFLOW CONTRACT — Saturday 07:10 UTC (after the Friday EN 22:00
 *      slot, before Monday AR 05:00, off the daily grid and off the
 *      existing Saturday 03:17/03:30 slots), dispatch, GITHUB_TOKEN stays
 *      read-only, the push rides REPO_ACCESS_TOKEN with the checkout
 *      extraheader dropped and landing VERIFIED via ls-remote, and the
 *      GIT-IDENTITY law email on the automated weekly push.
 *   7. LOG CONTRACT — markers, retention cap, and the registry rows that
 *      keep the docs gates green (CI_GATES workflow table + docs/README).
 *   8. JUDGMENT TIMING (M2-5-REVIEW3 2026-12-18 — the leftover note on
 *      the 42e0efb1 independent review) — a week is graded ONLY at/after
 *      its four publication slots have all completed by reading time: the
 *      week's last fire is EN Friday 22:00 UTC (WEEK_LAST_SLOT_OFFSET_MS)
 *      plus the 90-minute slot grace (SLOT_COMPLETION_GRACE_MS — the
 *      Phase-171 law: the latest grace end is EN Fri 23:30 UTC), so a
 *      MANUAL mid-week workflow_dispatch reports the running week as
 *      in-progress context (فتحات جارية) and never renders an early
 *      failure verdict from an incomplete reading — while the scheduled
 *      Saturday 07:10 UTC reading still grades (closes) its week by
 *      design, and every previous REVIEW/REVIEW2 guard stays intact.
 *   9. FILE ASSEMBLY (M2-5-REPORT-MARKER 2026-12-19 — the technical note
 *      on the 765f49d independent review) — the AUTO-WEEKLY-END marker
 *      ALWAYS sits alone on its own line, never glued onto the "---"
 *      horizontal rule: buildReportFile normalizes the body's trailing
 *      newlines before emitting "\n" + MARKER_END, so creation and every
 *      repeated update (insertReadingIntoReport re-parses and strips the
 *      inner trailing newlines, then rebuilds) produce the same clean
 *      layout — markers exactly once each, no reading lost or duplicated,
 *      and the re-assemble-from-parsed-sections cycle is a byte-identical
 *      fixpoint (the 765f49d observed defect: "---<!-- AUTO-WEEKLY-END -->").
 *
 * The behavioral pins IMPORT THE ACTUAL SHIPPED LAW from the .mjs (the
 * pure exported functions — entry-guarded, so importing them triggers no
 * network/write path): the pins verify real behavior, not script-text
 * presence.
 */

const read = (p: string) => readFileSync(resolve(process.cwd(), p), "utf8");

const WORKFLOW_PATH = ".github/workflows/blog-queue-weekly-roi.yml";
const SCRIPT_PATH = "scripts/blog-queue-weekly-roi.mjs";
const REPORT_PATH = "docs/ai/blog-queue-weekly-roi.md";
const CI_GATES_PATH = "docs/CI_GATES.md";
const DOCS_README_PATH = "docs/README.md";

const workflow = read(WORKFLOW_PATH);
const script = read(SCRIPT_PATH);
const report = read(REPORT_PATH);

// The ACTUAL shipped law, imported — not a textual copy (the §8-2
// no-second-copy law: a pin that drifted from the source would fail here).
import {
  FIXES_WALL_ISO,
  CRITERION_WINDOW_WEEKS,
  TARGET_SUCCESS_PCT,
  TARGET_ARTICLES_PER_WEEK,
  TARGET_PER_LANG_PER_WEEK,
  BASELINE_WINDOW_ROWS,
  RETENTION_SECTIONS,
  MARKER_START,
  MARKER_END,
  WEEK_LAST_SLOT_OFFSET_MS,
  SLOT_COMPLETION_GRACE_MS,
  classifyFailureCategory,
  M2_CLASS_TO_CATEGORIES,
  isoWeekKey,
  isoWeekMondayMs,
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
    // The wall's calendar honesty: it IS a Friday, and the first post-fix
    // slot is that day's EN 22:00 UTC fire.
    const wall = new Date(FIXES_WALL_ISO);
    expect(wall.getUTCDay()).toBe(5); // Friday
  });

  it("the criterion is 4 weeks → window end 2027-01-15, target ≥80% success vs the MEASURED 20% baseline", () => {
    expect(CRITERION_WINDOW_WEEKS).toBe(4);
    expect(TARGET_SUCCESS_PCT).toBe(80);
    const end = new Date(
      Date.parse(FIXES_WALL_ISO) + CRITERION_WINDOW_WEEKS * 7 * 86400000,
    );
    expect(end.toISOString().slice(0, 10)).toBe("2027-01-15");
  });

  it("the cadence law: 4 articles/week total = 2 per language (weekly cadence 2026-11-13)", () => {
    expect(TARGET_ARTICLES_PER_WEEK).toBe(4);
    expect(TARGET_PER_LANG_PER_WEEK).toBe(2);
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
    expect(classifyFailureCategory(LIVE_ERR.reviewShort)).toBe("review-too-short");
    expect(classifyFailureCategory(LIVE_ERR.authority)).toBe("authority-link");
    expect(classifyFailureCategory(LIVE_ERR.outline)).toBe("outline-headings");
    expect(classifyFailureCategory(LIVE_ERR.anchor)).toBe("anchors");
    expect(classifyFailureCategory(LIVE_ERR.dupe)).toBe("duplicate-title");
    expect(classifyFailureCategory(LIVE_ERR.latin)).toBe("latin-repair");
    expect(classifyFailureCategory(LIVE_ERR.chain)).toBe("provider-chain");
  });

  it("unknown shapes land in 'other' — never silently dropped", () => {
    expect(classifyFailureCategory(LIVE_ERR.unknown)).toBe("other");
    expect(classifyFailureCategory(null)).toBe("other");
    expect(classifyFailureCategory("")).toBe("other");
  });

  it("the M2 class mapping: M2-3 owns BOTH short classes; M2-2 FAQ; M2-4 JSON", () => {
    expect(M2_CLASS_TO_CATEGORIES["M2-2 (FAQ count)"]).toEqual(["faq-count"]);
    expect(M2_CLASS_TO_CATEGORIES["M2-3 (too short)"]).toEqual([
      "p5-too-short",
      "p2-empty-short",
    ]);
    expect(M2_CLASS_TO_CATEGORIES["M2-4 (review JSON)"]).toEqual(["review-json"]);
  });
});

describe("M2-5 ISO-week calendar — cadence bucketing", () => {
  it("calendar-verified at the 2026 53-week boundary", () => {
    // 2026-12-28 is a Monday; ISO year 2026 has 53 weeks (verified
    // against the real calendar, not the prose).
    expect(new Date(Date.UTC(2026, 11, 28)).getUTCDay()).toBe(1);
    expect(isoWeekKey("2026-12-28T12:00:00Z")).toBe("2026-W53");
    // 2027-01-01 (Friday) still belongs to 2026-W53.
    expect(isoWeekKey("2027-01-01T12:00:00Z")).toBe("2026-W53");
    // 2027-01-04 (Monday) opens 2027-W01.
    expect(new Date(Date.UTC(2027, 0, 4)).getUTCDay()).toBe(1);
    expect(isoWeekKey("2027-01-04T12:00:00Z")).toBe("2027-W01");
  });

  it("the fixes wall 2026-12-18 falls in 2026-W51; the window end 2027-01-15 in 2027-W02", () => {
    expect(isoWeekKey(FIXES_WALL_ISO)).toBe("2026-W51");
    expect(isoWeekKey("2027-01-15T00:00:00Z")).toBe("2027-W02");
  });

  it("isoWeekMondayMs round-trips the week key (the date falls INSIDE its own Monday..Sunday)", () => {
    for (const d of ["2026-12-18T00:00:00Z", "2026-12-28T00:00:00Z", "2027-01-04T00:00:00Z"]) {
      const key = isoWeekKey(d);
      const monday = isoWeekMondayMs(key);
      expect(monday).not.toBeNull();
      expect(new Date(monday!).getUTCDay()).toBe(1); // a Monday
      expect(isoWeekKey(new Date(monday!).toISOString())).toBe(key);
      const t = Date.parse(d);
      expect(t).toBeGreaterThanOrEqual(monday!);
      expect(t).toBeLessThan(monday! + 7 * 86400000);
    }
  });
});

describe("M2-5 computeReading — the honest instrument (pure, real law)", () => {
  it("the FIRST LIVE READING shape (2026-12-18): baseline 32/40 = 20%, zero post-fix rows, PENDING", () => {
    const rows: Array<ReturnType<typeof row>> = [
      // Pre-fix context rows (before the wall) — excluded from the
      // post-fix population, appear in cadence context.
      row({ created: "2026-12-16T09:52:38.106+00:00", status: "published", lang: "ar" }),
      row({ created: "2026-12-17T23:47:10.635+00:00", status: "failed", lang: "en", err: LIVE_ERR.outline }),
      row({ created: "2026-12-17T23:47:10.162+00:00", status: "failed", lang: "ar", err: LIVE_ERR.shortP5 }),
    ];
    const baselineRows = Array.from({ length: 40 }, (_, i) =>
      row({ created: `2026-12-0${(i % 9) + 1}T00:00:00Z`, status: i < 32 ? "failed" : "published" }),
    );
    const r = computeReading({
      rows,
      baselineRows,
      aiJobs: [{ status: "done" }, { status: "done" }],
      nowIso: "2026-12-18T14:44:06.659Z",
    });
    // The frozen baseline, re-measured: 32/40 = 20% (the review's number).
    expect(r.baseline).toEqual({ rows: 40, failed: 32, published: 8, successPct: 20 });
    // Zero post-fix rows is reported as ZERO — never as success.
    expect(r.postFix.rows).toBe(0);
    expect(r.postFix.terminal).toBe(0);
    expect(r.postFix.successPct).toBeNull();
    expect(r.verdict).toBe("PENDING");
    expect(r.weeksElapsed).toBe(0);
    // The two pre-fix rows do NOT leak into the criterion population.
    expect(r.categories).toEqual({});
    // Cadence context weeks are partial (pre-wall) → never judged.
    expect(r.cadence.every((w) => w.met === null)).toBe(true);
    expect(r.cadenceVerdict).toBe("PENDING");
    // ai_jobs census mirrors the queue-health panel shape.
    expect(r.aiJobsCounts).toEqual({ done: 2 });
  });

  it("skipped_* rows never enter the terminal denominator; pre-wall rows never enter the population", () => {
    const rows = [
      row({ created: "2026-12-19T22:10:00Z", status: "published", lang: "en" }),
      row({ created: "2026-12-20T05:10:00Z", status: "skipped_weekly_quota", lang: "ar", err: "p5: weekly-quota-ar — 2 already published" }),
      row({ created: "2026-12-21T05:10:00Z", status: "failed", lang: "ar", err: LIVE_ERR.faq }),
      row({ created: "2026-12-17T23:47:10Z", status: "failed", lang: "ar", err: LIVE_ERR.shortP5 }), // pre-wall
    ];
    const r = computeReading({
      rows,
      baselineRows: [],
      aiJobs: [],
      nowIso: "2026-12-21T12:00:00Z",
    });
    expect(r.postFix.rows).toBe(3);
    expect(r.postFix.published).toBe(1);
    expect(r.postFix.failed).toBe(1);
    expect(r.postFix.skipped).toBe(1);
    expect(r.postFix.terminal).toBe(2);
    expect(r.postFix.successPct).toBe(50);
    // The pre-wall failed row's category must NOT be counted.
    expect(r.categories).toEqual({ "faq-count": 1 });
  });

  it("HONESTY: even 100% success stays PENDING before the window closes", () => {
    const rows = [
      row({ created: "2026-12-19T22:10:00Z", status: "published", lang: "en" }),
      row({ created: "2026-12-21T05:10:00Z", status: "published", lang: "ar" }),
      row({ created: "2026-12-22T22:10:00Z", status: "published", lang: "en" }),
      row({ created: "2026-12-24T05:10:00Z", status: "published", lang: "ar" }),
      row({ created: "2026-12-26T22:10:00Z", status: "published", lang: "en" }),
    ];
    const r = computeReading({
      rows,
      baselineRows: [],
      aiJobs: [],
      nowIso: "2026-12-28T12:00:00Z", // inside the window (week 1)
    });
    expect(r.postFix.successPct).toBe(100);
    expect(r.verdict).toBe("PENDING"); // NEVER PASS before 2027-01-15
    expect(r.weeksElapsed).toBe(1);
    // W52 (2026-12-21..27) is the first COMPLETE judged week: 4 published → met.
    const w52 = r.cadence.find((w) => w.week === "2026-W52");
    expect(w52?.complete).toBe(true);
    expect(w52?.met).toBe(true);
    // W51 is partial (its Monday precedes the wall) → reported, never judged.
    const w51 = r.cadence.find((w) => w.week === "2026-W51");
    expect(w51?.complete).toBe(false);
    expect(w51?.met).toBeNull();
  });

  it("PASS at window close: ≥80% success AND every complete week 2 Arabic + 2 English (the per-language cadence law)", () => {
    // Three complete judged weeks (W52, W01, W02), 12 published / 0 failed
    // = 100% ≥ 80 and every judged week reaches 2 AR + 2 EN (its 4).
    const mk = (day: string, lang: string) =>
      row({ created: day, status: "published", lang });
    const rows = [
      // W52 (Dec 21-27) complete: 4 published.
      mk("2026-12-21T05:00:00Z", "ar"), mk("2026-12-22T22:00:00Z", "en"),
      mk("2026-12-24T05:00:00Z", "ar"), mk("2026-12-26T22:00:00Z", "en"),
      // 2027-W01 (Dec 28-Jan 3) complete: 4 published.
      mk("2026-12-28T05:00:00Z", "ar"), mk("2026-12-29T22:00:00Z", "en"),
      mk("2027-01-01T05:00:00Z", "ar"), mk("2027-01-02T22:00:00Z", "en"),
      // 2027-W02 (Jan 4-10) complete: 4 published.
      mk("2027-01-04T05:00:00Z", "ar"), mk("2027-01-06T22:00:00Z", "en"),
      mk("2027-01-07T05:00:00Z", "ar"), mk("2027-01-09T22:00:00Z", "en"),
    ];
    const r = computeReading({
      rows,
      baselineRows: [],
      aiJobs: [],
      nowIso: "2027-01-16T00:00:00Z", // window closed
    });
    expect(r.verdict).toBe("PASS");
    expect(r.weeksElapsed).toBe(4);
    expect(r.judgedWeeks).toBe(3); // W52, W01, W02 — the partials never judged
    expect(r.cadenceVerdict).toBe("MET");
    // The PASS path is per-language: every judged week is exactly 2 AR + 2 EN.
    expect(r.cadence.filter((w) => w.complete).every((w) => w.en === 2 && w.ar === 2)).toBe(true);
  });

  it("FAIL paths: success <80% OR any complete week <4 articles", () => {
    const mk = (day: string, lang: string) =>
      row({ created: day, status: "published", lang });
    const four = (weekMonday: string) => {
      const base = Date.parse(weekMonday);
      return [
        mk(new Date(base + 1 * 86400000).toISOString(), "ar"),
        mk(new Date(base + 2 * 86400000).toISOString(), "en"),
        mk(new Date(base + 3 * 86400000).toISOString(), "ar"),
        mk(new Date(base + 4 * 86400000).toISOString(), "en"),
      ];
    };
    // (a) cadence met (3 complete weeks × 4) but 4 failed rows drag the
    // success rate to 12/16 = 75% < 80% → FAIL on the success axis.
    const good = [
      ...four("2026-12-21T00:00:00Z"),
      ...four("2026-12-28T00:00:00Z"),
      ...four("2027-01-04T00:00:00Z"),
    ];
    const bad = [
      row({ created: "2026-12-23T00:00:00Z", status: "failed", lang: "ar", err: LIVE_ERR.faq }),
      row({ created: "2026-12-30T00:00:00Z", status: "failed", lang: "en", err: LIVE_ERR.json }),
      row({ created: "2027-01-05T00:00:00Z", status: "failed", lang: "ar", err: LIVE_ERR.shortP5 }),
      row({ created: "2027-01-08T00:00:00Z", status: "failed", lang: "en", err: LIVE_ERR.shortP2 }),
    ];
    const rFail = computeReading({
      rows: [...good, ...bad],
      baselineRows: [],
      aiJobs: [],
      nowIso: "2027-01-16T00:00:00Z",
    });
    expect(rFail.postFix.successPct).toBe(75);
    expect(rFail.cadenceVerdict).toBe("MET");
    expect(rFail.verdict).toBe("FAIL");
    // (b) success 100% but a complete week published only 2 → cadence FAIL.
    const thin = [
      ...four("2026-12-21T00:00:00Z"),
      // W01: only TWO published — a complete week, 2 < 4 → not met.
      mk("2026-12-29T22:00:00Z", "en"),
      mk("2026-12-30T22:00:00Z", "en"),
      ...four("2027-01-04T00:00:00Z"),
    ];
    const rCadence = computeReading({
      rows: thin,
      baselineRows: [],
      aiJobs: [],
      nowIso: "2027-01-16T00:00:00Z",
    });
    expect(rCadence.postFix.successPct).toBe(100);
    expect(rCadence.cadenceVerdict).toBe("NOT-MET");
    expect(rCadence.verdict).toBe("FAIL");
  });

  it("the M2 sub-class census feeds the three 14-day sub-criteria", () => {
    const rows = [
      row({ created: "2026-12-19T22:00:00Z", status: "failed", lang: "en", err: LIVE_ERR.faq }),
      row({ created: "2026-12-20T22:00:00Z", status: "failed", lang: "ar", err: LIVE_ERR.shortP5 }),
      row({ created: "2026-12-21T05:00:00Z", status: "failed", lang: "ar", err: LIVE_ERR.shortP2 }),
      row({ created: "2026-12-22T22:00:00Z", status: "failed", lang: "en", err: LIVE_ERR.json }),
      row({ created: "2026-12-23T05:00:00Z", status: "failed", lang: "ar", err: LIVE_ERR.authority }),
    ];
    const r = computeReading({
      rows,
      baselineRows: [],
      aiJobs: [],
      nowIso: "2026-12-24T12:00:00Z",
    });
    expect(r.m2Classes).toEqual({
      "M2-2 (FAQ count)": 1,
      "M2-3 (too short)": 2,
      "M2-4 (review JSON)": 1,
    });
    expect(r.categories["authority-link"]).toBe(1);
  });
});

describe("M2-5-REVIEW regression — the two independent-review gaps (owner order 2026-12-18)", () => {
  // GAP 1 — «فرض 2 عربية + 2 إنجليزية أسبوعيًا، وليس الاكتفاء بإجمالي 4»:
  // a complete week whose 4 articles are all ONE language (or 3+1) is a
  // broken week under the 2026-11-13 cadence law, and it must NEVER pass.
  const mk = (day: string, lang: string) => row({ created: day, status: "published", lang });

  it("GAP 1 REJECTED: a complete week of 4 EN + 0 AR is NOT met — the 4 total alone never satisfies the cadence law", () => {
    const rows = [
      // W52 (Dec 21-27): four published — ALL English, zero Arabic.
      mk("2026-12-22T22:00:00Z", "en"), mk("2026-12-23T22:00:00Z", "en"),
      mk("2026-12-25T22:00:00Z", "en"), mk("2026-12-26T22:00:00Z", "en"),
      // W53 + W01: healthy 2/2 weeks.
      mk("2026-12-28T05:00:00Z", "ar"), mk("2026-12-29T22:00:00Z", "en"),
      mk("2026-12-31T05:00:00Z", "ar"), mk("2027-01-01T22:00:00Z", "en"),
      mk("2027-01-04T05:00:00Z", "ar"), mk("2027-01-06T22:00:00Z", "en"),
      mk("2027-01-07T05:00:00Z", "ar"), mk("2027-01-08T22:00:00Z", "en"),
    ];
    const r = computeReading({ rows, baselineRows: [], aiJobs: [], nowIso: "2027-01-16T00:00:00Z" });
    const w52 = r.cadence.find((w) => w.week === "2026-W52");
    expect(w52?.complete).toBe(true);
    expect(w52?.total).toBe(4); // total alone would have satisfied the OLD law
    expect(w52?.en).toBe(4);
    expect(w52?.ar).toBe(0);
    expect(w52?.met).toBe(false); // THE GAP-1 REGRESSION PIN
    // 100% publish success still FAILS the criterion: cadence NOT-MET.
    expect(r.postFix.successPct).toBe(100);
    expect(r.cadenceVerdict).toBe("NOT-MET");
    expect(r.verdict).toBe("FAIL");
    expect(r.verdict).not.toBe("PASS");
  });

  it("GAP 1 REJECTED (symmetric + partial skew): 4 AR + 0 EN not met; 3 EN + 1 AR not met (total 4 is not the law)", () => {
    const weekOf = (days: Array<[number, string]>) =>
      days.map(([d, lang]) => mk(`2026-12-2${d}T12:00:00Z`, lang)); // W52 = Dec 21-27
    // 4 AR + 0 EN: the mirror of the EN-only broken week.
    const rAr = computeReading({
      rows: weekOf([[1, "ar"], [2, "ar"], [3, "ar"], [4, "ar"]]),
      baselineRows: [], aiJobs: [], nowIso: "2027-01-16T00:00:00Z",
    });
    const wAr = rAr.cadence.find((w) => w.week === "2026-W52");
    expect(wAr?.total).toBe(4);
    expect(wAr?.met).toBe(false);
    expect(rAr.cadenceVerdict).toBe("NOT-MET");
    expect(rAr.verdict).toBe("FAIL");
    // 3 EN + 1 AR: still a broken week — the AR side reached only 1.
    const rMix = computeReading({
      rows: weekOf([[1, "en"], [2, "en"], [3, "ar"], [4, "en"]]),
      baselineRows: [], aiJobs: [], nowIso: "2027-01-16T00:00:00Z",
    });
    const wMix = rMix.cadence.find((w) => w.week === "2026-W52");
    expect(wMix?.total).toBe(4);
    expect(wMix?.en).toBe(3);
    expect(wMix?.ar).toBe(1);
    expect(wMix?.met).toBe(false);
    expect(rMix.verdict).toBe("FAIL");
  });

  it("GAP 1 VALID weeks: exactly 2+2 met; 3+2 met; 1+3 NOT met — the per-language boundary itself", () => {
    const weekOf = (days: Array<[number, string]>) =>
      days.map(([d, lang]) => mk(`2026-12-2${d}T12:00:00Z`, lang)); // W52 = Dec 21-27
    const t = (days: Array<[number, string]>) =>
      computeReading({
        rows: weekOf(days),
        baselineRows: [], aiJobs: [],
        nowIso: "2027-01-16T00:00:00Z",
      }).cadence.find((w) => w.week === "2026-W52");
    // Exactly the law: 2 Arabic + 2 English.
    expect(t([[1, "ar"], [2, "en"], [3, "ar"], [4, "en"]])?.met).toBe(true);
    // Above the law on both sides: 3 AR + 2 EN.
    expect(t([[1, "ar"], [2, "en"], [3, "ar"], [4, "ar"], [5, "en"]])?.met).toBe(true);
    // 2 AR + 3 EN — the EN side over-delivers, both sides ≥ 2.
    expect(t([[1, "ar"], [2, "en"], [3, "ar"], [4, "en"], [5, "en"]])?.met).toBe(true);
    // 1 AR + 3 EN: the AR side is short → broken week.
    expect(t([[1, "ar"], [2, "en"], [3, "en"], [4, "en"]])?.met).toBe(false);
  });

  // GAP 2 — «منع إصدار PASS إذا لم توجد أسابيع مكتملة خضعت للتقييم»:
  // [].every(...) is vacuously true; the OLD code let a window close with
  // ZERO judged complete weeks + ≥80% success render PASS. It must not.
  it("GAP 2 REJECTED (superseded by gap 3 — strengthened): window closed, 100% success, ZERO publications inside complete weeks → the vanished weeks now materialize as 0/0 judged failures → NOT-MET, FAIL (never PASS)", () => {
    const rows = [
      // All published rows land in PARTIAL weeks only: W51 (its Monday
      // precedes the fixes wall) and 2027-W02 (its Sunday exceeds the
      // 2027-01-15 window end). Every row is post-fix (≥ the wall), so the
      // success rate is real — but no complete week ever saw a row.
      // The OLD code let those complete weeks VANISH (judgedWeeks=0, the
      // vacuous-truth escape); gap 3 materializes each of them as a
      // 0/0 judged FAILURE, so the escape is structurally impossible.
      mk("2026-12-18T22:10:00Z", "en"), // W51 partial (post-wall Friday slot)
      mk("2027-01-11T22:10:00Z", "en"), // W02 partial
      mk("2027-01-12T22:10:00Z", "ar"),
      mk("2027-01-13T22:10:00Z", "en"),
      mk("2027-01-14T22:10:00Z", "ar"),
    ];
    const r = computeReading({ rows, baselineRows: [], aiJobs: [], nowIso: "2027-01-16T00:00:00Z" });
    expect(r.weeksElapsed).toBe(4); // the window HAS closed
    expect(r.postFix.successPct).toBe(100); // the success axis alone looks perfect
    // THE GAP-3 STRENGTHENING: the three complete weeks inside the window
    // (2026-W52 · 2026-W53 · 2027-W01 — the 2026 53-week boundary) are ALL
    // present at 0/0, judged FAILED — none vanished, none was skipped.
    expect(r.judgedWeeks).toBe(3);
    for (const wk of ["2026-W52", "2026-W53", "2027-W01"]) {
      const w = r.cadence.find((x) => x.week === wk);
      expect(w).toBeDefined();
      expect(w?.complete).toBe(true);
      expect(w?.en).toBe(0);
      expect(w?.ar).toBe(0);
      expect(w?.total).toBe(0);
      expect(w?.met).toBe(false); // zero publications = a FAILED week
    }
    expect(r.cadenceVerdict).toBe("NOT-MET"); // never NO-COMPLETE-WEEKS again — the weeks cannot vanish
    expect(r.verdict).toBe("FAIL"); // THE GAP-2/GAP-3 REGRESSION PIN — still NEVER PASS
    expect(r.verdict).not.toBe("PASS");
  });

  it("GAP 2 guard is live even at 100%: the vacuous-truth [].every(...) path can never produce PASS — checked at every in-window poll too", () => {
    // Mid-window (week 1): zero judged weeks so far stays PENDING (never
    // PASS — §12.2 — and never a cadence claim).
    const rows = [mk("2026-12-18T22:10:00Z", "en")];
    const r = computeReading({ rows, baselineRows: [], aiJobs: [], nowIso: "2026-12-20T12:00:00Z" });
    expect(r.judgedWeeks).toBe(0);
    expect(r.verdict).toBe("PENDING");
    expect(r.cadenceVerdict).toBe("PENDING");
  });

  it("GAP 2 VALID: with judged complete weeks all 2/2, window close still PASSes — the guard blocks ONLY the zero-judged path", () => {
    const rows = [
      mk("2026-12-21T05:00:00Z", "ar"), mk("2026-12-22T22:00:00Z", "en"),
      mk("2026-12-24T05:00:00Z", "ar"), mk("2026-12-26T22:00:00Z", "en"),
      mk("2026-12-28T05:00:00Z", "ar"), mk("2026-12-29T22:00:00Z", "en"),
      mk("2026-12-31T05:00:00Z", "ar"), mk("2027-01-01T22:00:00Z", "en"),
      mk("2027-01-04T05:00:00Z", "ar"), mk("2027-01-06T22:00:00Z", "en"),
      mk("2027-01-07T05:00:00Z", "ar"), mk("2027-01-08T22:00:00Z", "en"),
    ];
    const r = computeReading({ rows, baselineRows: [], aiJobs: [], nowIso: "2027-01-16T00:00:00Z" });
    expect(r.judgedWeeks).toBe(3);
    expect(r.cadenceVerdict).toBe("MET");
    expect(r.verdict).toBe("PASS");
  });
});

describe("M2-5-REVIEW2 regression — the third independent-review gap (owner order 2026-12-18 «استكمل إصلاح مراجعة M2-5»)", () => {
  // GAP 3 — «اجعل جميع أسابيع ISO الكاملة الواقعة داخل نافذة القياس تظهر
  // في التقييم، حتى لو كان عدد منشوراتها صفرًا، ويُحكم عليها بالفشل»:
  // computeReading built its weeks from PUBLISHED rows ONLY, so a whole
  // publication-less complete week could VANISH from the evaluation while
  // other weeks met the law — and the criterion rendered a wrong PASS at
  // close. Every complete ISO week inside the window must appear, even at
  // zero publications, judged FAILED.
  const mk = (day: string, lang: string) => row({ created: day, status: "published", lang });

  it("GAP 3 REJECTED: a complete week with ZERO publications blocks PASS even when every other complete week meets 2+2 — the dead week appears at 0/0 and is judged FAILED", () => {
    // W52 (Dec 21-27): ZERO rows of any kind — a dead publication-less
    // week. W53 and 2027-W01: healthy 2 AR + 2 EN each. 100% success.
    const rows = [
      // W53 (Dec 28-Jan 3) complete: 2+2 published.
      mk("2026-12-28T05:00:00Z", "ar"), mk("2026-12-29T22:00:00Z", "en"),
      mk("2026-12-31T05:00:00Z", "ar"), mk("2027-01-01T22:00:00Z", "en"),
      // 2027-W01 (Jan 4-10) complete: 2+2 published.
      mk("2027-01-04T05:00:00Z", "ar"), mk("2027-01-06T22:00:00Z", "en"),
      mk("2027-01-07T05:00:00Z", "ar"), mk("2027-01-09T22:00:00Z", "en"),
    ];
    const r = computeReading({ rows, baselineRows: [], aiJobs: [], nowIso: "2027-01-16T00:00:00Z" });
    expect(r.postFix.successPct).toBe(100); // the success axis is perfect
    expect(r.verdict).not.toBe("PASS"); // yet the criterion must NOT pass
    // THE GAP-3 REGRESSION PIN: the dead week is PRESENT and judged FAILED —
    // it no longer vanishes from the evaluation.
    const w52 = r.cadence.find((w) => w.week === "2026-W52");
    expect(w52).toBeDefined();
    expect(w52?.complete).toBe(true);
    expect(w52?.en).toBe(0);
    expect(w52?.ar).toBe(0);
    expect(w52?.total).toBe(0);
    expect(w52?.met).toBe(false); // zero publications = a FAILED week
    expect(r.judgedWeeks).toBe(3); // W52 judged alongside the healthy weeks
    expect(r.cadenceVerdict).toBe("NOT-MET");
    expect(r.verdict).toBe("FAIL");
  });

  it("GAP 3 REJECTED (partials never materialized): even at close, only COMPLETE weeks are materialized — the partial head (W51) and tail (2027-W02) stay reported-only context", () => {
    // Rows only in partial weeks + zero rows in every complete week.
    const rows = [
      mk("2026-12-18T22:10:00Z", "en"), // W51 partial (post-wall Friday slot)
      mk("2027-01-11T22:10:00Z", "en"), mk("2027-01-13T22:10:00Z", "ar"), // 2027-W02 partial
    ];
    const r = computeReading({ rows, baselineRows: [], aiJobs: [], nowIso: "2027-01-16T00:00:00Z" });
    // The two partial weeks appear ONLY because they carry rows.
    expect(r.cadence.find((w) => w.week === "2026-W51")?.complete).toBe(false);
    expect(r.cadence.find((w) => w.week === "2027-W02")?.complete).toBe(false);
    expect(r.cadence.find((w) => w.week === "2026-W51")?.met).toBeNull();
    expect(r.cadence.find((w) => w.week === "2027-W02")?.met).toBeNull();
    // Exactly the three complete weeks are judged (never the partials).
    expect(r.judgedWeeks).toBe(3);
    expect(r.cadence.length).toBe(5); // 3 materialized complete + 2 partial-with-rows
    expect(r.verdict).toBe("FAIL");
  });

  it("GAP 3 mid-window: the Saturday reading grades the publication-less week — materialized 0/0 judged ✗ — while the criterion verdict stays honestly PENDING (§12.2)", () => {
    // now = the FIRST scheduled Saturday reading 2026-12-26T07:10Z: W52's
    // four slots have all fired (the last is EN Fri 22:00Z) and it has
    // ZERO published rows. The reading must judge it, not lose it.
    const rows = [mk("2026-12-18T22:10:00Z", "en")]; // W51 partial context only
    const r = computeReading({ rows, baselineRows: [], aiJobs: [], nowIso: "2026-12-26T07:10:00Z" });
    const w52 = r.cadence.find((w) => w.week === "2026-W52");
    expect(w52).toBeDefined(); // present at the reading that grades it
    expect(w52?.complete).toBe(true);
    expect(w52?.total).toBe(0);
    expect(w52?.met).toBe(false);
    expect(r.judgedWeeks).toBe(1);
    expect(r.cadenceVerdict).toBe("PENDING"); // mid-window: never a cadence claim at close semantics
    expect(r.verdict).toBe("PENDING"); // §12.2 — never claimed early
  });

  it("GAP 3 boundary honesty (strengthened by gap 4): a week that has not BEGUN is never pre-judged — absent before its Monday, materialized from its Monday, and its judgment itself waits for the slot cycle", () => {
    // Before the first in-window Monday (2026-12-21): nothing materialized.
    const before = computeReading({ rows: [], baselineRows: [], aiJobs: [], nowIso: "2026-12-20T12:00:00Z" });
    expect(before.cadence.length).toBe(0);
    expect(before.judgedWeeks).toBe(0);
    expect(before.verdict).toBe("PENDING");
    // From its Monday 00:00Z the week EXISTS (0/0, present) even with zero
    // rows — but (the M2-5-REVIEW3 strengthening of this pin) it is NOT
    // graded yet: its Thursday/Friday slots have not fired, so met stays
    // null and the judgment waits for the cycle close (pinned in the
    // REVIEW3 block below — the same supersede precedent gap 3 itself
    // applied to the old gap-2 pin).
    const begun = computeReading({ rows: [], baselineRows: [], aiJobs: [], nowIso: "2026-12-21T12:00:00Z" });
    const w52 = begun.cadence.find((w) => w.week === "2026-W52");
    expect(w52).toBeDefined();
    expect(w52?.complete).toBe(true);
    expect(w52?.total).toBe(0);
    expect(w52?.met).toBeNull(); // judged:false mid-cycle — never a false early ✗
    expect(begun.judgedWeeks).toBe(0);
    // W53/W01 (not yet begun) are NOT pre-judged.
    expect(begun.cadence.find((w) => w.week === "2026-W53")).toBeUndefined();
    expect(begun.cadence.find((w) => w.week === "2027-W01")).toBeUndefined();
  });

  it("GAP 3 VALID: the legitimate PASS path is untouched — with every complete week met 2+2 the materialization adds nothing (no phantom 0/0) and the criterion PASSes", () => {
    const rows = [
      mk("2026-12-21T05:00:00Z", "ar"), mk("2026-12-22T22:00:00Z", "en"),
      mk("2026-12-24T05:00:00Z", "ar"), mk("2026-12-26T22:00:00Z", "en"),
      mk("2026-12-28T05:00:00Z", "ar"), mk("2026-12-29T22:00:00Z", "en"),
      mk("2026-12-31T05:00:00Z", "ar"), mk("2027-01-01T22:00:00Z", "en"),
      mk("2027-01-04T05:00:00Z", "ar"), mk("2027-01-06T22:00:00Z", "en"),
      mk("2027-01-07T05:00:00Z", "ar"), mk("2027-01-09T22:00:00Z", "en"),
    ];
    const r = computeReading({ rows, baselineRows: [], aiJobs: [], nowIso: "2027-01-16T00:00:00Z" });
    // Every complete week carries its own rows — materialization was a no-op.
    expect(r.cadence.filter((w) => w.complete).every((w) => w.total > 0)).toBe(true);
    expect(r.judgedWeeks).toBe(3);
    expect(r.cadenceVerdict).toBe("MET");
    expect(r.verdict).toBe("PASS");
  });
});

describe("M2-5-REVIEW3 regression — the mid-week manual dispatch never grades the running week (owner order 2026-12-18: the leftover note on the 42e0efb1 independent review)", () => {
  // GAP 4 — «عالج مشكلة التشغيل اليدوي لـ workflow_dispatch أثناء الأسبوع
  // قبل اكتمال فتحات النشر الأربع، بحيث لا يصدر حكم فشل مبكر بسبب
  // قراءات غير مكتملة»: the 42e0efb1 law judged a complete-in-window week
  // from window inclusion ALONE, so a Wednesday dispatch (2 of 4 slots
  // landed) graded the running week ✗ on its incomplete counts. A week is
  // now graded only at/after its four-slot cycle closes: the last fire is
  // EN Friday 22:00Z + the 90-min slot grace = Friday 23:30Z (the
  // Phase-171 grace) — the scheduled Saturday 07:10Z reading sits past
  // that close by design, so the weekly closure is untouched.
  const mk = (day: string, lang: string) => row({ created: day, status: "published", lang });

  it("the pinned judgment-timing laws: the week's last slot is EN Friday 22:00 UTC + the 90-min grace — the cycle closes Friday 23:30 UTC (calendar-verified on W52)", () => {
    expect(WEEK_LAST_SLOT_OFFSET_MS).toBe(4 * 86400000 + 22 * 3600000); // Monday → Friday 22:00Z
    expect(SLOT_COMPLETION_GRACE_MS).toBe(90 * 60 * 1000);
    const monday = Date.parse("2026-12-21T00:00:00Z"); // W52's Monday
    const lastSlot = new Date(monday + WEEK_LAST_SLOT_OFFSET_MS);
    expect(lastSlot.getUTCDay()).toBe(5); // Friday
    expect(lastSlot.toISOString()).toBe("2026-12-25T22:00:00.000Z");
    // Phase-171's own latest grace end: EN Fri 23:30 UTC.
    const cycleClose = new Date(monday + WEEK_LAST_SLOT_OFFSET_MS + SLOT_COMPLETION_GRACE_MS);
    expect(cycleClose.toISOString()).toBe("2026-12-25T23:30:00.000Z");
  });

  it("GAP 4 REJECTED: a Wednesday manual dispatch (2 of 4 slots landed) never grades the running week — no early failure verdict from an incomplete reading", () => {
    const rows = [
      mk("2026-12-21T05:10:00Z", "ar"), // AR Monday slot landed
      mk("2026-12-22T23:10:00Z", "en"), // EN Tuesday slot landed
      // The Thursday AR + Friday EN slots have NOT fired yet.
    ];
    const r = computeReading({ rows, baselineRows: [], aiJobs: [], nowIso: "2026-12-23T12:00:00Z" });
    const w52 = r.cadence.find((w) => w.week === "2026-W52");
    expect(w52).toBeDefined(); // the running week is REPORTED
    expect(w52?.complete).toBe(true); // window inclusion unchanged
    expect(w52?.slotsClosed).toBe(false);
    expect(w52?.judged).toBe(false);
    expect(w52?.en).toBe(1);
    expect(w52?.ar).toBe(1);
    expect(w52?.met).toBeNull(); // THE GAP-4 PIN: never graded mid-cycle
    expect(r.judgedWeeks).toBe(0); // never counted among the judged weeks
    expect(r.cadenceVerdict).toBe("PENDING");
    expect(r.verdict).toBe("PENDING"); // the criterion stays PENDING (§12.2)
    // The rendered row names the deferred judgment — never a silent ✗.
    const md = renderReadingSection(r);
    const line = md.split("\n").find((l) => l.startsWith("| 2026-W52"));
    expect(line).toContain("— (فتحات الأسبوع جارية)");
    expect(line).not.toContain("✗");
  });

  it("the boundary is the cycle close itself: Friday 23:29:59Z is not graded; at/after Friday 23:30:00Z the week IS graded", () => {
    const rows = [mk("2026-12-21T05:10:00Z", "ar"), mk("2026-12-22T23:10:00Z", "en")];
    const before = computeReading({ rows, baselineRows: [], aiJobs: [], nowIso: "2026-12-25T23:29:59Z" });
    expect(before.cadence.find((w) => w.week === "2026-W52")?.met).toBeNull();
    expect(before.judgedWeeks).toBe(0);
    const after = computeReading({ rows, baselineRows: [], aiJobs: [], nowIso: "2026-12-25T23:30:00Z" });
    const wAfter = after.cadence.find((w) => w.week === "2026-W52");
    expect(wAfter?.slotsClosed).toBe(true);
    expect(wAfter?.judged).toBe(true);
    expect(wAfter?.met).toBe(false); // 1+1 < 2+2 — graded NOW that the cycle closed
    expect(after.judgedWeeks).toBe(1);
  });

  it("the weekly closure is PRESERVED: the scheduled Saturday 07:10 UTC reading still grades the week it closes (healthy 2+2 met; the dead 0/0 week still judged failed — REVIEW2 intact)", () => {
    const healthy = [
      mk("2026-12-21T05:00:00Z", "ar"), mk("2026-12-22T22:00:00Z", "en"),
      mk("2026-12-24T05:00:00Z", "ar"), mk("2026-12-25T22:00:00Z", "en"),
    ];
    const r = computeReading({ rows: healthy, baselineRows: [], aiJobs: [], nowIso: "2026-12-26T07:10:00Z" });
    const w52 = r.cadence.find((w) => w.week === "2026-W52");
    expect(w52?.slotsClosed).toBe(true);
    expect(w52?.judged).toBe(true);
    expect(w52?.met).toBe(true);
    expect(r.judgedWeeks).toBe(1);
    // The publication-less week is STILL judged failed at the Saturday close.
    const rDead = computeReading({ rows: [], baselineRows: [], aiJobs: [], nowIso: "2026-12-26T07:10:00Z" });
    const wDead = rDead.cadence.find((w) => w.week === "2026-W52");
    expect(wDead?.judged).toBe(true);
    expect(wDead?.met).toBe(false);
    expect(rDead.judgedWeeks).toBe(1);
  });

  it("judgment is cycle-based, not Saturday-only: a Monday 04:00Z manual run (before the new week's first slot) grades the closed week — and never the just-begun week", () => {
    const rows = [
      mk("2026-12-21T05:00:00Z", "ar"), mk("2026-12-22T22:00:00Z", "en"),
      mk("2026-12-24T05:00:00Z", "ar"), mk("2026-12-25T22:00:00Z", "en"),
    ];
    const r = computeReading({ rows, baselineRows: [], aiJobs: [], nowIso: "2026-12-28T04:00:00Z" });
    expect(r.cadence.find((w) => w.week === "2026-W52")?.met).toBe(true); // the closed week is graded
    const w53 = r.cadence.find((w) => w.week === "2026-W53");
    expect(w53).toBeDefined(); // the new week is materialized (begun)…
    expect(w53?.judged).toBe(false); // …but NEVER graded — its cycle just opened
    expect(w53?.met).toBeNull();
    expect(r.judgedWeeks).toBe(1);
  });

  it("the rendered judgment-timing law is pinned verbatim (M2-5-REVIEW3)", () => {
    const rows = [mk("2026-12-21T05:10:00Z", "ar"), mk("2026-12-22T23:10:00Z", "en")];
    const r = computeReading({ rows, baselineRows: [], aiJobs: [], nowIso: "2026-12-23T12:00:00Z" });
    const md = renderReadingSection(r);
    expect(md).toContain("ولا يُحكم على أسبوع قبل اكتمال فتحات نشره الأربع (آخرها EN الجمعة 22:00Z + مهلة 90 دقيقة)");
    expect(md).toContain("ولا يصدر حكم فشل مبكرًا عن قراءة غير مكتملة");
    expect(md).toContain("والقراءة السبتية 07:10Z تغلق الأسبوع بتصميمها");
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

  it("renders the hardened cadence law verbatim (M2-5-REVIEW + M2-5-REVIEW2): 2+2 per language per complete week, never the total alone · never PASS without judged weeks · every complete week appears even at zero publications", () => {
    // A reading WITH cadence rows (the hardened cadence verdict line renders).
    const rows = [
      row({ created: "2026-12-22T22:00:00Z", status: "published", lang: "en" }),
      row({ created: "2026-12-26T22:00:00Z", status: "published", lang: "en" }),
      row({ created: "2026-12-24T05:00:00Z", status: "published", lang: "ar" }),
      row({ created: "2026-12-21T05:00:00Z", status: "published", lang: "ar" }),
    ];
    const r = computeReading({ rows, baselineRows: [], aiJobs: [], nowIso: "2026-12-28T12:00:00Z" });
    const md = renderReadingSection(r);
    // The per-language law sentence (M2-5-REVIEW gap 1) — pinned verbatim.
    expect(md).toContain("الأسبوع موفى فقط إذا بلغت كل لغة 2 عربية + 2 إنجليزية (لا الإجمالي وحده)");
    // The no-PASS-without-judged-weeks law (M2-5-REVIEW gap 2) — pinned verbatim.
    expect(md).toContain("ولا يصدر PASS أبدًا دون أسابيع كاملة خضعت للتقييم داخل النافذة");
    // The zero-publication-week law (M2-5-REVIEW2 gap 3) — pinned verbatim.
    expect(md).toContain("وكل أسبوع ISO كامل داخل النافذة يظهر في التقييم ولو بصفر منشورات (أسبوع بلا منشورات أسبوع فاشل — لا يختفي من التقييم)");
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
    // The provenance header survives the insertion.
    expect(updated).toContain("# header");
  });
});

describe("M2-5-REPORT-MARKER regression — the 765f49d review note (owner order 2026-12-19): the AUTO-WEEKLY-END marker never sticks to the horizontal rule", () => {
  /** A real rendered section from the shipped law (computeReading →
   * renderReadingSection — never a hand-written string). */
  const sectionAt = (nowIso: string) => {
    const r = computeReading({
      rows: [],
      baselineRows: Array.from({ length: 40 }, (_, i) =>
        row({ created: "2026-12-01T00:00:00Z", status: i < 32 ? "failed" : "published" }),
      ),
      aiJobs: [{ status: "done" }],
      nowIso,
    });
    return renderReadingSection(r);
  };
  const HEADER = "# header\n";
  const occurrences = (s: string, needle: string) => s.split(needle).length - 1;

  it("CREATION: the first reading builds a report whose END marker sits alone on its own line — markers exactly once each, file ends MARKER_END + newline", () => {
    const file = buildReportFile({ headerMarkdown: HEADER, sections: [sectionAt("2026-12-18T14:44:06.659Z")] });
    expect(occurrences(file, MARKER_START)).toBe(1);
    expect(occurrences(file, MARKER_END)).toBe(1);
    // The marker owns its line — never glued to the "---" rule above it.
    expect(file).toContain("---\n" + MARKER_END + "\n");
    expect(file).not.toContain("---" + MARKER_END);
    expect(file.endsWith(MARKER_END + "\n")).toBe(true);
  });

  it("REJECTED (the observed 765f49d defect): the exact production update path — creation then the second weekly reading through insertReadingIntoReport — never re-emits the END marker stuck to the hr", () => {
    // Exactly the two archived generations: the 2026-12-18 first reading,
    // then the 2026-12-19 second weekly reading (the path that produced 765f49d).
    const created = buildReportFile({ headerMarkdown: HEADER, sections: [sectionAt("2026-12-18T14:44:06.659Z")] });
    const updated = insertReadingIntoReport({
      existingFileContent: created,
      headerMarkdown: HEADER,
      section: sectionAt("2026-12-19T13:12:27.662Z"),
    });
    expect(updated).not.toContain("---" + MARKER_END); // the glued defect
    expect(updated).toContain("---\n" + MARKER_END + "\n");
    expect(occurrences(updated, MARKER_START)).toBe(1);
    expect(occurrences(updated, MARKER_END)).toBe(1);
    // Formatting between the two sections stays the blank-line layout.
    expect(updated).toContain("---\n\n### القراءة — 2026-12-18T14:44:06.659Z");
  });

  it("REPEATED UPDATES: three weekly rounds through the real insert path — no marker duplication, no reading lost or duplicated, newest first, layout intact after EVERY round", () => {
    let file = ""; // main()'s no-file catch path for the first round
    const stamps = ["2026-12-19T07:10:00.000Z", "2026-12-26T07:10:00.000Z", "2027-01-02T07:10:00.000Z"];
    for (const [round, stamp] of stamps.entries()) {
      file = insertReadingIntoReport({
        existingFileContent: file,
        headerMarkdown: HEADER,
        section: sectionAt(stamp),
      });
      // Markers never duplicated by repeated updates.
      expect(occurrences(file, MARKER_START)).toBe(1);
      expect(occurrences(file, MARKER_END)).toBe(1);
      // The END marker owns its line after every single round.
      expect(file).not.toContain("---" + MARKER_END);
      expect(file).toContain("---\n" + MARKER_END + "\n");
      // Readings archived exactly once each — none lost, none duplicated.
      expect(occurrences(file, "### القراءة —")).toBe(round + 1);
      // Sections keep the hr + blank-line separation (formatting intact).
      if (round > 0) {
        expect(file).toMatch(/---\n\n### القراءة —/);
      }
    }
    // Newest first, older readings preserved.
    const idx = stamps.map((s) => file.indexOf(s));
    expect(idx.every((i) => i > -1)).toBe(true);
    expect(idx[0]).toBeGreaterThan(idx[1]);
    expect(idx[1]).toBeGreaterThan(idx[2]);
  });

  it("IDEMPOTENT ASSEMBLY: re-building from the file's own parsed sections is byte-identical — the update path is a stable fixpoint (no formatting drift between weeks)", () => {
    const created = buildReportFile({ headerMarkdown: HEADER, sections: [sectionAt("2026-12-18T14:44:06.659Z")] });
    const once = insertReadingIntoReport({
      existingFileContent: created,
      headerMarkdown: HEADER,
      section: sectionAt("2026-12-19T13:12:27.662Z"),
    });
    // Re-parse the inner sections exactly the way the script does, then rebuild.
    const inner = once.slice(once.indexOf(MARKER_START) + MARKER_START.length, once.indexOf(MARKER_END));
    const sections = inner
      .replace(/^\n+/, "")
      .replace(/\n+$/, "")
      .split(/\n(?=### القراءة —)/)
      .filter((s) => s.trim());
    const rebuilt = buildReportFile({ headerMarkdown: HEADER, sections });
    expect(rebuilt).toBe(once);
  });

  it("the LIVE archived report: its END marker sits alone on its own line — the committed artifact itself is clean (the 765f49d glue healed)", () => {
    expect(report).not.toContain("---" + MARKER_END); // the exact glued defect
    expect(report).toContain("---\n" + MARKER_END + "\n");
    expect(report.endsWith(MARKER_END + "\n")).toBe(true);
  });
});

describe("M2-5 script contract — read-only, honest red, entry-guarded", () => {
  it("ZERO write verbs — PostgREST GETs only, the key never printed", () => {
    // The only fetch is the rest() helper's plain GET; no write verb may
    // exist anywhere in the script.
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
    // The module was imported at the top of THIS test file; reaching this
    // assertion alive (with no network/write side effect) is the proof.
    expect(script).toMatch(/realpathSync\(process\.argv\[1\]\)/);
  });
});

describe("M2-5 workflow contract — schedule, posture, commit discipline", () => {
  it("runs Saturdays 07:10 UTC (after the Friday EN slot, off the grid) + dispatch", () => {
    expect(workflow).toMatch(/cron:\s*"10 7 \* \* 6"/);
    expect(workflow).toContain("workflow_dispatch:");
  });

  it("GITHUB_TOKEN stays read-only — the push rides the owner PAT", () => {
    expect(workflow).toContain("contents: read");
    expect(workflow).not.toContain("contents: write");
    expect(workflow).toContain("REPO_ACCESS_TOKEN: ${{ secrets.REPO_ACCESS_TOKEN }}");
    // 343-FIXUP-3: the checkout extraheader must be dropped before the push.
    expect(workflow).toContain("http.https://github.com/.extraheader");
    // landing on main is VERIFIED, not assumed.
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
  it("the report file exists with the pinned provenance header and markers", () => {
    expect(report).toContain("# قراءة عائد طابور المدونة الأسبوعية — SITE-REVIEW M2-5");
    expect(report).toContain(MARKER_START);
    expect(report).toContain(MARKER_END);
    expect(report).toContain("2026-12-18T00:00:00Z");
    expect(report).toContain("20%");
    // The first live reading is archived (its honest zero-row state).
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
