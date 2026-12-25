import { describe, it, expect } from "vitest";

/**
 * CONTENT-QUALITY-PIPELINE-REDESIGN (owner order 2026-12-25) — the S2
 * deterministic science review's unit battery.
 *
 * THE FIXTURES ARE THE MEASURED DEFECTS: the four REAL arithmetic
 * errors of the published 2026-11-02 AR nutrition-periodization
 * article (the task's case study — measured 2026-12-25):
 *   E1  woman's training-day macros sum to 1,723 kcal vs stated 1,900
 *   E2  woman's rest-day macros sum to 1,504 kcal vs stated 1,615
 *   E3  man's weekly deficit stated ~250 kcal/day (plan computes ~135)
 *   E4  woman's loss rate stated 0.7% BW/week (deficit computes ~0.24%)
 * Every one of them shipped through G1-G6 untouched. E1/E2/E4 are
 * pinned below as MUST-FLAG fixtures (E3's operands are
 * word-referenced in a table — the documented honest limit).
 * The CORRECT arithmetic of the same article (the man's Monday
 * example, the per-meal sums, the −15% computations) are pinned as
 * MUST-PASS fixtures — false positives are the enemy.
 */
import {
  runScienceReview,
  parseNum,
  isAuthorityUrl,
} from "@/lib/blog-science-review";

/** E1 + E2 verbatim (the published paragraph, punctuation preserved). */
const WOMAN_WEEK_PARAGRAPH = `ثلاث جلسات أسبوعيًا (اثنين وأربعاء وجمعة) فيصير أسبوعها: ثلاثة أيام تدريب عند 1,900 سعرة (بروتين 124 غ = 2.0 غ/كغ، كربوهيدرات 165 غ، دهون 63 غ) وأربعة أيام راحة عند 1,615 سعرة (−15%: بروتين 136 غ = 2.2 غ/كغ، كربوهيدرات 105 غ، دهون 60 غ). متوسط الأسبوع 1,735 سعرة — عجز 165 سعرة يوميًا، أي نحو 0.7% من وزنها أسبوعيًا مع هامش خطأ الحساب الواقعي.`;

const WOMAN_SECTION = `## حساب محلول كامل: أسبوع متدربة وزنها 62 كغ بثبات 1,900 سعرة

${WOMAN_WEEK_PARAGRAPH}`;

/** The man's CORRECT worked example (same article) — must PASS. */
const MAN_MONDAY_PARAGRAPH = `مثال محلول لمتدرب الـ80 كغ بثبات 2,700 سعرة: الاثنين عند 2,700 سعرة بـ160 غ بروتين و320 غ كربوهيدرات ونحو 85 غ دهون؛ والأربعاء تهبط إلى نحو 2,300 سعرة مع صعود البروتين إلى 176 غ وهبوط الكربوهيدرات إلى 160 غ. متوسط الأسبوع عجز قربه 250 سعرة يوميًا — إيقاع إعادة التشكيل.`;

/** The per-meal CORRECT sums (same article) — must PASS. */
const MEALS_PARAGRAPH = `وجبات يوم التدريب الأربعة: فطور بيضتان وشوفان (25 غ بروتين) + غداء صدر دجاج وأرز (30 غ) + جرعة بروتين بعد التمرين مع موزة (27 غ) + عشاء سمك وخضار وبطاطس (42 غ) = 124 غ بالضبط. الاكتفاء بثلاث وجبات يعني جرعة 41 غ في إحداها.`;

/** Correct −15% computation (same article) — must PASS. */
const PERCENT_OK_PARAGRAPH = `من الثبات اضبط أسبوع إعادة التشكيل: أيام التدريب عند الثبات 2,700 سعرة، وأيام الراحة أقل بـ15% عند 2,300 سعرة تقريبًا.`;

describe("S2 — parseNum (both digit systems, both separators)", () => {
  it("parses western digits with thousands separators and decimals", () => {
    expect(parseNum("2700")).toBe(2700);
    expect(parseNum("2,700")).toBe(2700);
    expect(parseNum("2.2")).toBe(2.2);
    expect(parseNum("−15")).toBe(-15);
  });

  it("normalizes Arabic-Indic digits", () => {
    expect(parseNum("١٦٥")).toBe(165);
    expect(parseNum("٢.٢")).toBe(2.2);
    expect(parseNum("١,٦١٥")).toBe(1615);
  });
});

describe("S2 — macro-sum family (the E1/E2 class)", () => {
  it("flags E1: training-day macros sum to 1,723 vs stated 1,900 (published error)", () => {
    const r = runScienceReview({ lang: "ar", draftMd: WOMAN_SECTION });
    const macro = r.violations.find((v) => v.startsWith("arithmetic: macros sum"));
    expect(macro).toBeDefined();
    expect(macro).toContain("1900");
  });

  it("flags E2: rest-day macros sum to 1,504 vs stated 1,615 (published error)", () => {
    const r = runScienceReview({ lang: "ar", draftMd: WOMAN_SECTION });
    const macros = r.violations.filter((v) => v.startsWith("arithmetic: macros sum"));
    expect(macros.length).toBeGreaterThanOrEqual(2);
    expect(macros[1]).toContain("1615");
  });

  it("passes the man's CORRECT Monday macros (160P+320C+85F ≈ 2,700)", () => {
    const r = runScienceReview({ lang: "ar", draftMd: `## مثال\n\n${MAN_MONDAY_PARAGRAPH}` });
    expect(r.violations.filter((v) => v.startsWith("arithmetic: macros sum"))).toEqual([]);
  });

  it("flags an EN macro mismatch (160g/320g/85g stated as 1,400 calories)", () => {
    const md = `## Day Plan\n\nMonday runs at 1,400 calories with 160g protein, 320g carbs and 85g fat.`;
    const r = runScienceReview({ lang: "en", draftMd: md });
    expect(r.violations.some((v) => v.startsWith("arithmetic: macros sum"))).toBe(true);
  });
});

describe("S2 — explicit-sum family (the per-meal class)", () => {
  it("passes the correct meal chain 25+30+27+42 = 124", () => {
    const r = runScienceReview({ lang: "ar", draftMd: `## وجبات\n\n${MEALS_PARAGRAPH}` });
    expect(r.violations.filter((v) => v.startsWith("arithmetic: explicit sum"))).toEqual([]);
  });

  it("flags a broken explicit sum (…= 130 غ بالضبط)", () => {
    const broken = MEALS_PARAGRAPH.replace("124 غ بالضبط", "130 غ بالضبط");
    const r = runScienceReview({ lang: "ar", draftMd: `## وجبات\n\n${broken}` });
    expect(r.violations.some((v) => v.startsWith("arithmetic: explicit sum"))).toBe(true);
  });
});

describe("S2 — g/kg × weight family", () => {
  it("passes the correct 2.0 g/kg × 62 kg = 124 g pair", () => {
    const r = runScienceReview({ lang: "ar", draftMd: WOMAN_SECTION });
    expect(r.violations.filter((v) => v.startsWith("arithmetic: 2") && v.includes("g/kg ×"))).toEqual([]);
  });

  it("flags a 3×+ mismatch (16 g/kg protein claim on 80 kg vs 124 g stated)", () => {
    const md = `## بروتين\n\nمتدرب وزنه 80 كغ يستهدف بروتين 16 غ/كغ يوميًا — البروتين 124 غ في اليوم.`;
    const r = runScienceReview({ lang: "ar", draftMd: md });
    // either the g/kg family or unit sanity catches the 10× slip
    expect(r.violations.length).toBeGreaterThan(0);
  });
});

describe("S2 — percent-of-base family", () => {
  it("passes the correct −15% computation (2,700 → ~2,300)", () => {
    const r = runScienceReview({ lang: "ar", draftMd: `## ضبط\n\n${PERCENT_OK_PARAGRAPH}` });
    expect(r.violations.filter((v) => v.startsWith("arithmetic: −"))).toEqual([]);
  });

  it("flags a wrong −15% result (2,700 base stated as 1,900 after −15%)", () => {
    const md = `## ضبط\n\nأيام التدريب عند 2,700 سعرة وأيام الراحة أقل بـ15% عند 1,900 سعرة.`;
    const r = runScienceReview({ lang: "ar", draftMd: md });
    expect(r.violations.some((v) => v.includes("computes to"))).toBe(true);
  });
});

describe("S2 — deficit→rate family (the E4 class)", () => {
  it("flags E4: 165 kcal/day deficit claimed as 0.7%/week at 62 kg (computes ~0.24%)", () => {
    const r = runScienceReview({ lang: "ar", draftMd: WOMAN_SECTION });
    const rate = r.violations.find((v) => v.includes("% of body weight per week"));
    expect(rate).toBeDefined();
    expect(rate).toContain("0.7");
  });

  it("passes a correct rate claim (165 kcal/day ≈ 0.24%/week at 62 kg)", () => {
    const ok = WOMAN_WEEK_PARAGRAPH.replace("نحو 0.7%", "نحو 0.24%");
    const r = runScienceReview({ lang: "ar", draftMd: `## حساب محلول كامل: أسبوع متدربة وزنها 62 كغ بثبات 1,900 سعرة\n\n${ok}` });
    expect(r.violations.filter((v) => v.includes("% of body weight per week"))).toEqual([]);
  });
});

describe("S2 — unit sanity family", () => {
  it("flags a 16 g/kg protein claim (10× the ceiling)", () => {
    const md = `## بروتين\n\nاستهدف بروتين 16 غ/كغ يوميًا للحفاظ على العضلات.`;
    const r = runScienceReview({ lang: "ar", draftMd: md });
    expect(r.violations.some((v) => v.startsWith("unit sanity: protein g/kg/day"))).toBe(true);
  });

  it("passes the settled ranges (2.2 g/kg, 15% deficit, 7-9 sleep hours)", () => {
    const md = `## خطة\n\nاستهدف بروتين 2.2 غ/كغ يوميًا مع عجز 15% من الثبات، ونوم 7 إلى 9 ساعات من النوم كل ليلة.`;
    const r = runScienceReview({ lang: "ar", draftMd: md });
    expect(r.violations.filter((v) => v.startsWith("unit sanity"))).toEqual([]);
  });
});

describe("S2 — citation family", () => {
  it("violates on a non-authority external link", () => {
    const md = `## دليل\n\nحسب [هذا الموقع](https://www.ramos-almasry.com/2020/07/fitness.html) تبدأ الخطة.`;
    const r = runScienceReview({ lang: "ar", draftMd: md });
    expect(r.violations.some((v) => v.includes("outside the authority whitelist"))).toBe(true);
  });

  it("advises (never blocks) on a zero-citation draft", () => {
    const md = `## دليل\n\nنصيحة تدريبية عامة بلا أي روابط خارجية على الإطلاق.`;
    const r = runScienceReview({ lang: "ar", draftMd: md });
    expect(r.violations).toEqual([]);
    expect(r.advisories.some((a) => a.includes("no authority citation"))).toBe(true);
  });

  it("counts authority citations and accepts the verified seeds", () => {
    const md = `## دليل\n\nتنصح [منظمة الصحة العالمية](https://www.who.int/news-room/fact-sheets/detail/healthy-diet) بنظام متوازن.`;
    const r = runScienceReview({ lang: "ar", draftMd: md });
    expect(r.authorityCitations).toBe(1);
    expect(r.violations).toEqual([]);
    expect(isAuthorityUrl("https://www.ncbi.nlm.nih.gov/books/NBK537084/")).toBe(true);
    expect(isAuthorityUrl("https://www.youtube.com/watch?v=x")).toBe(false);
  });
});

describe("S2 — outline coverage (ART-15 reuse)", () => {
  it("flags a missing outline section heading", () => {
    const draft = `## القسم الأول\n\nنص.\n\n## القسم الثاني\n\nنص.`;
    const r = runScienceReview({
      lang: "ar",
      draftMd: draft,
      outlineHeadings: ["القسم الأول", "القسم الثاني", "القسم الثالث"],
    });
    expect(r.violations.some((v) => v.includes("outline section heading"))).toBe(true);
  });
});
