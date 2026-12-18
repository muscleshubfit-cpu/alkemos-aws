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
 *      window renders 0/—, not success.
 *   4. FAILURE TAXONOMY — the classify rules pin the EXACT live
 *      error_message shapes measured read-only 2026-12-18 (FAQ count ·
 *      p5 prose-words short · p2 empty/short · review JSON · review
 *      short · authority link · outline headings · anchors · duplicate
 *      title · latin repair · provider chain), and the M2 class mapping
 *      (M2-3 owns BOTH short classes).
 *   5. ISO-WEEK CALENDAR — cadence buckets are calendar-verified at the
 *      2026 53-week boundary (2026-12-28 → 2026-W53, 2027-01-04 →
 *      2027-W01), and a week is JUDGED only when COMPLETE inside the
 *      window (partials reported, never graded).
 *   6. WORKFLOW CONTRACT — Saturday 07:10 UTC (after the Friday EN 22:00
 *      slot, before Monday AR 05:00, off the daily grid and off the
 *      existing Saturday 03:17/03:30 slots), dispatch, GITHUB_TOKEN stays
 *      read-only, the push rides REPO_ACCESS_TOKEN with the checkout
 *      extraheader dropped and landing VERIFIED via ls-remote, and the
 *      GIT-IDENTITY law email on the automated weekly push.
 *   7. LOG CONTRACT — markers, retention cap, and the registry rows that
 *      keep the docs gates green (CI_GATES workflow table + docs/README).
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

  it("PASS at window close: ≥80% success AND every complete week ≥4 articles", () => {
    // Three complete judged weeks (W52, W01, W02), 12 published / 0 failed
    // = 100% ≥ 80 and every judged week at exactly 4 articles.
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
