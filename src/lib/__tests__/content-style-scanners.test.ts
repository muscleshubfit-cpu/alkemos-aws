import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import {
  scanDocNarration,
  scanDramaticFragment,
  scanAiTellWords,
  scanApprovedFamilies,
  scanOperationalFamilies,
  scanOperationalContentStyle,
  scanContentStyle,
  measureArticleStructure,
  measureOutputIntegrity,
  APPROVED_STYLE_FAMILIES,
  EXCLUDED_STYLE_FAMILIES,
  OPERATIONAL_SILENT_SUBDETECTORS,
  SENT_LONG_WORDS,
  type StyleFamilyId,
} from "../content-style-scanners";

/**
 * CONTENT-QUALITY-SKILLS D-1 (owner order 2026-12-20, Africa/Cairo) — the
 * unit battery for the standalone read-only style scanner module.
 *
 * Acceptance (plan §8 P2): zero unit-test failures, zero false alerts on
 * the manual sample. The manual sample IS the P1 judged corpus — every
 * case below is a VERBATIM quote from the plan's case ledgers
 * (§13.10.3-أ round 1 / §13.10.3-ب corrected sample), so the P1 evidence
 * is re-measured on every `vitest run` WITHOUT re-executing P1 (no
 * network, no pages, zero tokens).
 *
 *   A. P1 corpus — positives: every approved-family true positive fires.
 *   B. P1 corpus — negatives: the approved families' judged-false cases
 *      do NOT fire (the «meaningful» narrowing must skip them).
 *   C. Excluded families never fire: the unproven families' texts (their
 *      true AND false cases) produce ZERO findings — exclusion is by
 *      family, pinned in code.
 *   D. Precision measurement on the corpus: 12/12 approved true positives
 *      caught, 0 false fires ⇒ precision 100% on the embedded corpus —
 *      a MEASUREMENT of this corpus, not a general claim (no Recall is
 *      claimed or implied; no independent labeled reference set exists).
 *   E. Structural counters: article length / sentences (unified >30 rule)
 *      / paragraphs / repetition / headings / links.
 *   F. Output integrity counters.
 *   G. The D-1 contract: leaf module (no imports), read-only (input never
 *      mutated, no write surface in the API), no gate (no pass/fail field).
 */

// ── A/B/D. the P1 corpus (verbatim quotes from plan §13.10.3) ───────────────

interface CorpusCase {
  /** plan §13.10.3-أ (round 1) or §13.10.3-ب (corrected sample). */
  ledger: "p1-r0" | "p1-r1";
  caseNo: number;
  language: "ar" | "en";
  family: StyleFamilyId;
  /** Verbatim matched text / quoted usage from the plan row. */
  text: string;
  /** The plan's manual verdict for this fired case. */
  verdict: "tp" | "fp";
}

const P1_APPROVED_CORPUS: readonly CorpusCase[] = [
  // round-1 ledger (§13.10.3-أ) — doc-narration 4/4, dramatic 1/1, quietly 2/2
  { ledger: "p1-r0", caseNo: 3, language: "ar", family: "doc-narration", text: "في هذا الدليل ستتعلم كيف تختار أقوى حركات HIIT في البيت", verdict: "tp" },
  { ledger: "p1-r0", caseNo: 5, language: "ar", family: "doc-narration", text: "في هذا الدليل ستجد جدولًا يساعدك على بدء كل جلسة", verdict: "tp" },
  { ledger: "p1-r0", caseNo: 30, language: "en", family: "doc-narration", text: "In this guide you'll learn how to structure each session", verdict: "tp" },
  { ledger: "p1-r0", caseNo: 34, language: "en", family: "doc-narration", text: "In this guide you will learn why the most common myths sabotage progress", verdict: "tp" },
  { ledger: "p1-r0", caseNo: 2, language: "ar", family: "dramatic-fragment", text: "الحقيقة؟ معظمنا لا يحتاج إلى معدات غالية ولا إلى اشتراك في صالة", verdict: "tp" },
  { ledger: "p1-r0", caseNo: 29, language: "en", family: "ai-tell-words", text: "accumulated fatigue quietly erodes the recovery you are actually protecting", verdict: "tp" },
  { ledger: "p1-r0", caseNo: 31, language: "en", family: "ai-tell-words", text: "the five mistakes that quietly sabotage your daily habit", verdict: "tp" },
  // corrected-sample ledger (§13.10.3-ب) — doc-narration 3/3, meaningful 2/2
  { ledger: "p1-r1", caseNo: 6, language: "ar", family: "doc-narration", text: "في هذا الدليل ستتعلم كيف تختار الأنواع المتاحة وتضبط الجرعة والتوقيت", verdict: "tp" },
  { ledger: "p1-r1", caseNo: 9, language: "ar", family: "doc-narration", text: "هذا الدليل يشرح تقنيات الكثافة وتنويع التمارين", verdict: "tp" },
  { ledger: "p1-r1", caseNo: 15, language: "en", family: "doc-narration", text: "This guide covers why the strength-versus-hypertrophy question matters", verdict: "tp" },
  { ledger: "p1-r1", caseNo: 13, language: "en", family: "ai-tell-words", text: "which makes it a meaningful bundle of amino acids", verdict: "tp" },
  { ledger: "p1-r1", caseNo: 14, language: "en", family: "ai-tell-words", text: "device algorithms systematically overestimate by meaningful margins", verdict: "tp" },
  // round-1 ledger — the two «meaningful» fires the review judged FALSE:
  // the vague-quantitative narrowing must NOT flag them.
  { ledger: "p1-r0", caseNo: 28, language: "en", family: "ai-tell-words", text: "treating cardio as meaningful interference with the heavy sessions", verdict: "fp" },
  { ledger: "p1-r0", caseNo: 33, language: "en", family: "ai-tell-words", text: "track a meaningful multi-day drift before you decide", verdict: "fp" },
];

describe("P1 corpus — approved families (plan §13.10.3, embedded verbatim)", () => {
  it("fires every judged-true case of the approved families (12/12)", () => {
    const positives = P1_APPROVED_CORPUS.filter((c) => c.verdict === "tp");
    expect(positives.length).toBe(12);
    for (const c of positives) {
      const fired = scanApprovedFamilies(c.text, c.language);
      const familyFired = fired.filter((f) => f.family === c.family);
      expect(
        familyFired.length,
        `${c.ledger} #${c.caseNo} (${c.family}) must fire on: ${c.text}`,
      ).toBeGreaterThan(0);
      // cross-contamination: only the case's own family may fire
      const others = fired.filter((f) => f.family !== c.family);
      expect(others, `${c.ledger} #${c.caseNo} fired foreign families`).toHaveLength(0);
    }
  });

  it("does not fire the two judged-false «meaningful» cases (narrowed rule)", () => {
    const negatives = P1_APPROVED_CORPUS.filter((c) => c.verdict === "fp");
    expect(negatives.length).toBe(2);
    for (const c of negatives) {
      const fired = scanApprovedFamilies(c.text, c.language);
      expect(
        fired,
        `judged-false case ${c.ledger} #${c.caseNo} must not fire: ${c.text}`,
      ).toHaveLength(0);
    }
  });

  it("measures precision 100% on the embedded corpus (12 TP / 0 FP)", () => {
    let tp = 0;
    let fp = 0;
    for (const c of P1_APPROVED_CORPUS) {
      const fired = scanApprovedFamilies(c.text, c.language);
      if (fired.length > 0 && c.verdict === "tp") tp += 1;
      if (fired.length > 0 && c.verdict === "fp") fp += 1;
    }
    // The measured result — logged so `vitest run` prints the evidence.
    console.log(
      `[D-1 corpus measurement] fired=${tp + fp} truePositives=${tp} falsePositives=${fp} precision=${tp}/${tp + fp}`,
    );
    expect(tp).toBe(12);
    expect(fp).toBe(0);
  });

  it("carries the P1 evidence numbers in APPROVED_STYLE_FAMILIES", () => {
    expect(APPROVED_STYLE_FAMILIES.map((f) => f.id)).toEqual([
      "doc-narration",
      "dramatic-fragment",
      "ai-tell-words",
    ]);
    // doc-narration 7/7 · dramatic 1/1 · ai-tell-words 4/4 — all measured.
    const fired = APPROVED_STYLE_FAMILIES.reduce((a, f) => a + f.p1Fired, 0);
    const truePos = APPROVED_STYLE_FAMILIES.reduce((a, f) => a + f.p1TruePositives, 0);
    expect(fired).toBe(12);
    expect(truePos).toBe(12);
    expect(APPROVED_STYLE_FAMILIES.every((f) => f.p1PrecisionPct === 100)).toBe(true);
    // every family documents its accuracy boundary
    expect(APPROVED_STYLE_FAMILIES.every((f) => f.boundary.length > 20)).toBe(true);
  });
});

// ── A2. operational surface (owner order 2026-12-20, integration task:
// «meaningful» excluded from actual operation; evidence preserved) ────────

describe("operational surface — «meaningful» silent in actual operation", () => {
  const meaningfulTps = P1_APPROVED_CORPUS.filter(
    (c) =>
      c.verdict === "tp" &&
      c.family === "ai-tell-words" &&
      /meaningful/.test(c.text),
  );
  const quietlyTps = P1_APPROVED_CORPUS.filter(
    (c) =>
      c.verdict === "tp" &&
      c.family === "ai-tell-words" &&
      /quietly/.test(c.text),
  );

  it("pins OPERATIONAL_SILENT_SUBDETECTORS to exactly the vague-quantitative «meaningful»", () => {
    expect(OPERATIONAL_SILENT_SUBDETECTORS).toEqual(["meaningful-quantitative"]);
  });

  it("preserves the historical evidence: the D-1 surface still fires the 2 «meaningful» true positives", () => {
    expect(meaningfulTps.length).toBe(2);
    for (const c of meaningfulTps) {
      expect(
        scanAiTellWords(c.text).length,
        `evidence surface must keep firing: ${c.text}`,
      ).toBeGreaterThan(0);
      expect(
        scanContentStyle(c.text, "en").familyCounts["ai-tell-words"],
      ).toBeGreaterThan(0);
    }
  });

  it("excludes «meaningful» from actual operation (zero ai-tell findings on the same quotes)", () => {
    for (const c of meaningfulTps) {
      const report = scanOperationalContentStyle(c.text, "en");
      expect(
        report.familyCounts["ai-tell-words"],
        `operational surface must stay silent on: ${c.text}`,
      ).toBe(0);
      expect(scanOperationalFamilies(c.text, "en")).toEqual(
        report.findings,
      );
    }
  });

  it("keeps «quietly» operational (fires through the operational surface)", () => {
    expect(quietlyTps.length).toBe(2);
    for (const c of quietlyTps) {
      expect(
        scanOperationalContentStyle(c.text, "en").familyCounts["ai-tell-words"],
        `quietly must stay operational: ${c.text}`,
      ).toBeGreaterThan(0);
    }
  });

  it("keeps doc-narration + dramatic-fragment fully operational in both languages", () => {
    for (const c of P1_APPROVED_CORPUS.filter(
      (c) => c.verdict === "tp" && c.family !== "ai-tell-words",
    )) {
      const fired = scanOperationalFamilies(c.text, c.language);
      expect(
        fired.filter((f) => f.family === c.family).length,
        `${c.family} must stay operational on: ${c.text}`,
      ).toBeGreaterThan(0);
    }
  });

  it("carries the same read-only contract as the evidence surface (no verdict, no mutation)", () => {
    const hostile =
      "In this guide you will learn كيف تختار **bold [[unclosed(https://x.y \n TODO placeholder";
    const snapshot = hostile;
    const report = scanOperationalContentStyle(hostile, "en");
    expect(JSON.stringify(report)).not.toMatch(/"(pass|fail|verdict|gate)"\s*:/i);
    expect(hostile).toBe(snapshot); // input never mutated
    expect(report.structure.words).toBeGreaterThan(0);
    expect(report.integrity.placeholders.total).toBeGreaterThan(0);
    // same report shape as the evidence surface
    const evidence = scanContentStyle(hostile, "en");
    expect(Object.keys(evidence).sort()).toEqual(Object.keys(report).sort());
  });
});

// ── C. excluded families never fire (regression corpus) ────────────────────

/** Verbatim quotes of EXCLUDED-family firings from the P1 ledgers — both
 * their judged-FALSE cases (the false-positive class) and their judged-TRUE
 * cases (excluded by family, not by case). The module must stay silent on
 * every one of them. */
const P1_EXCLUDED_TEXTS: ReadonlyArray<{
  text: string;
  language: "ar" | "en";
  excludedFamily: string;
}> = [
  // hedge (0%) — real scientific hedging
  { text: "لماذا الحمام البارد قد يكون سر استشفاءك القادم", language: "ar", excludedFamily: "hedge" },
  { text: "بل قد تكون الفائدة النسبية أكبر عند كبار السن", language: "ar", excludedFamily: "hedge" },
  { text: "ما يثير معدة زميلك قد يكون وجبتك المثالية", language: "ar", excludedFamily: "hedge" },
  // transition (0%) — substring-accident class + real contrast
  { text: "هذا الترتيب بالذات هو ما يهم الرياضي", language: "ar", excludedFamily: "transition" },
  { text: "الفيتامينات الذائبة في الماء تُفرز بسرعة", language: "ar", excludedFamily: "transition" },
  { text: "تنظيم الذاكرة الإجرائية يحدث في النوم العميق", language: "ar", excludedFamily: "transition" },
  { text: "مع ذلك الحذر واجب لمن يعاني مشكلات كلوية", language: "ar", excludedFamily: "transition" },
  // canned-close (0%) — ordinary word / subheading uses
  { text: "لكن الخلاصة التي تفاجئ كثيرين: الفروق أصغر من فارق تسويقهما", language: "ar", excludedFamily: "canned-close" },
  { text: "الخلاصة العملية: الفارق التقني بين العزل والمركز", language: "ar", excludedFamily: "canned-close" },
  // not-x-but-y (20-50%) — real scientific contrast AND real opposing positions
  { text: "الإطالة الديناميكية لا تعيق الأداء بل قد تحسّنه", language: "ar", excludedFamily: "not-x-but-y" },
  { text: "لا يوجد «تركيبة أنثوية» أفضل من هذه في الأدلة، لا يصنعه المنتج بل الاستخدام", language: "ar", excludedFamily: "not-x-but-y" },
  { text: "ليست مكملًا بل أداة فعالة عند نقص النوم", language: "ar", excludedFamily: "not-x-but-y" },
  { text: "Recomposition is not a myth, but it runs on a narrow margin", language: "en", excludedFamily: "not-x-but-y" },
  { text: "Not a replacement, but a slow source feeding overnight building", language: "en", excludedFamily: "not-x-but-y" },
  // excluded TRUE positives of excluded families — family-level exclusion
  { text: "ما تقدمه الصدور ليس سحرًا بل اقتصاد عملي في البروتين", language: "ar", excludedFamily: "not-x-but-y" },
  { text: "النوم ليس توقفًا عن العمل بل نافذة بناء هرموني", language: "ar", excludedFamily: "not-x-but-y" },
  { text: "ليس قرارًا عشوائيًا؛ بل عملية خطوة بخطوة", language: "ar", excludedFamily: "not-x-but-y" },
  // ai-words broad (0%) — ordinary adjectives
  { text: "keep the overall weekly energy steady", language: "en", excludedFamily: "ai-words-broad" },
  { text: "keep the overall deficit modest", language: "en", excludedFamily: "ai-words-broad" },
  // less…more — a real price/accuracy trade-off
  { text: "cheaper models cost less and drift more between readings", language: "en", excludedFamily: "not-x-but-y" },
];

describe("P1 corpus — excluded stylistic families stay silent", () => {
  it("EXCLUDED_STYLE_FAMILIES pins the unproven families with their P1 precision", () => {
    const ids = EXCLUDED_STYLE_FAMILIES.map((f) => f.id);
    expect(ids).toContain("hedge");
    expect(ids).toContain("transition");
    expect(ids).toContain("canned-close");
    expect(ids).toContain("not-x-but-y");
    expect(ids).toContain("ai-words-broad");
    for (const f of EXCLUDED_STYLE_FAMILIES) {
      expect(f.p1PrecisionPct).toBeLessThan(100);
      expect(f.reason.length).toBeGreaterThan(20);
    }
  });

  it("produces ZERO findings on every excluded-family text (false AND true cases)", () => {
    for (const t of P1_EXCLUDED_TEXTS) {
      const report = scanContentStyle(t.text, t.language);
      expect(
        report.findings,
        `excluded ${t.excludedFamily} text must produce no findings: ${t.text}`,
      ).toHaveLength(0);
    }
  });
});

// ── family-level spot behavior (boundaries, P1-R1 word-boundary lesson) ─────

describe("family detectors — boundary behavior", () => {
  it("doc-narration: fires the full approved phrase sets in both languages", () => {
    const arHits = scanDocNarration(
      "في هذا المقال ستجد خطة واضحة. هذا المقال يتناول الموضوع من زاوية عملية.",
      "ar",
    );
    expect(arHits).toHaveLength(2);
    const enHits = scanDocNarration(
      "In this article we break the plan down. This article covers recovery.",
      "en",
    );
    expect(enHits).toHaveLength(2);
  });

  it("doc-narration: silent on paraphrased narration and ordinary prose", () => {
    // the documented structural limit: a form-only regex cannot see a
    // paraphrase — the boundary is documented, not "solved".
    expect(scanDocNarration("ستتعلم في هذا الدليل الأساسيات", "ar")).toHaveLength(0);
    expect(scanDocNarration("The guide below explains everything", "en")).toHaveLength(0);
  });

  it("dramatic-fragment: fires only the closed question-word set + ؟", () => {
    expect(scanDramaticFragment("الحقيقة؟ معظمنا لا يحتاج إلى خطة")).toHaveLength(1);
    expect(scanDramaticFragment("المفارقة؟ الجسم يبني نفسه في النوم")).toHaveLength(1);
    // no question mark → no fragment
    expect(scanDramaticFragment("الحقيقة واضحة: الاستمرارية تفوز")).toHaveLength(0);
    // an ordinary sentence containing the word, no truncation
    expect(scanDramaticFragment("تعرف الآن الحقيقة كاملة عن الكرياتين.")).toHaveLength(0);
    // glued to a conjunction letter (the «لذا»/«الذاكرة» boundary class) —
    // Python \b and this module agree: no word boundary, no fire.
    expect(scanDramaticFragment("والحقيقة؟ مع هذا السؤال")).toHaveLength(0);
  });

  it("ai-tell-words: quietly is a bounded word; meaningful only with a quantity noun", () => {
    expect(scanAiTellWords("fatigue quietly erodes gains")).toHaveLength(1);
    expect(scanAiTellWords("a meaningful bundle of evidence")).toHaveLength(1);
    expect(scanAiTellWords("improved by meaningful margins across weeks")).toHaveLength(1);
    // non-quantitative uses (the P1 judged-false shapes) stay silent
    expect(scanAiTellWords("meaningful interference with lifting")).toHaveLength(0);
    expect(scanAiTellWords("a meaningful multi-day drift")).toHaveLength(0);
    // the excluded broad tell-words are NOT in this module
    expect(scanAiTellWords("the overall deficit stays modest")).toHaveLength(0);
    expect(scanAiTellWords("a crucial delve into the landscape")).toHaveLength(0);
  });
});

// ── E. structural counters ─────────────────────────────────────────────────

describe("structural counters (article length · paragraphs · repetition · headings · links)", () => {
  const AR_FIXTURE = [
    "# عنوان رئيسي تجريبي للمقال",
    "",
    "مقدمة قصيرة من جملتين واضحتين. جملة ثانية تنهي الفقرة بسلام.",
    "",
    "## القسم الأول عن الكرياتين",
    "",
    "هذه فقرة طويلة نسبيًا تحتوي على أكثر من ثماني كلمات مقصودة لعدّ الفقرات. وتضم أيضًا **تأكيدًا غامقًا** ورابطًا داخليًا [إلى دليل الكرياتين](/ar/creatine-guide) ورابطًا خارجيًا [إلى مرجع طبي](https://pubmed.ncbi.nlm.nih.gov/12345/).",
    "",
    "## القسم الثاني عن التكرار",
    "",
    "الجملة الأولى هنا تتحدث عن التكرار داخل المقال. الجملة الأولى هنا تتحدث عن التكرار داخل المقال.",
    "",
    "صورة توضيحية: ![عنوان الصورة](https://alkemos.com/images/demo.webp)",
    "",
    "- عنصر أول في القائمة",
    "- عنصر ثانٍ في القائمة",
    "",
    "## رابط مكسور",
    "",
    "جملة تحتوي رابطًا غير مغلق [نص الرابط](https://example.com/broken",
  ].join("\n");

  it("counts words, sentences and paragraphs on the prose region only", () => {
    const m = measureArticleStructure(AR_FIXTURE, "ar");
    // ≥8-word prose blocks: intro + the long link paragraph + the
    // broken-link paragraph (after the label swap) — see P1 §8-word rule.
    expect(m.paragraphs).toBeGreaterThan(2);
    expect(m.paragraphWordsMax).toBeGreaterThanOrEqual(8);
    expect(m.words).toBeGreaterThan(30);
    expect(m.sentences).toBeGreaterThan(3);
    // headings counted separately from prose
    expect(m.headings.total).toBe(4);
    expect(m.headings.byLevel.h1).toBe(1);
    expect(m.headings.byLevel.h2).toBe(3);
    expect(m.listItems).toBe(2);
  });

  it("counts links: internal vs external vs images vs defects", () => {
    const { links } = measureArticleStructure(AR_FIXTURE, "ar");
    expect(links.internal).toBe(1);
    expect(links.external).toBe(1);
    expect(links.images).toBe(1);
    expect(links.total).toBe(2);
    expect(links.unclosedSyntax).toBe(1);
  });

  it("measures within-text repetition (repeated 5-gram + openings)", () => {
    const { repetition } = measureArticleStructure(AR_FIXTURE, "ar");
    expect(repetition.repeated5GramShare).toBeGreaterThan(0);
    expect(repetition.topSentenceOpeningShare).toBeGreaterThan(0);
    expect(repetition.distinctSentenceOpenings).toBeGreaterThan(0);
    expect(repetition.top10ContentWordShare).toBeGreaterThan(0);
    expect(repetition.top10ContentWordShare).toBeLessThanOrEqual(1);
  });

  it("applies the unified >30-word sentence rule to BOTH languages (§13.10.1)", () => {
    const ar31 = Array.from({ length: 31 }, () => "كلمة").join(" ") + ".";
    const ar30 = Array.from({ length: 30 }, () => "كلمة").join(" ") + ".";
    const en31 = Array.from({ length: 31 }, () => "word").join(" ") + ".";
    expect(SENT_LONG_WORDS).toBe(30);
    for (const [text, lang] of [
      [ar31, "ar"],
      [en31, "en"],
    ] as const) {
      const m = measureArticleStructure(text, lang);
      expect(m.longSentenceCount).toBe(1);
      expect(m.longSentenceSharePct).toBe(100);
    }
    // a 30-word sentence is NOT long (the rule is strictly >30)
    const m30 = measureArticleStructure(ar30, "ar");
    expect(m30.longSentenceCount).toBe(0);
    // fragments under 3 words are not sentences at all
    const mFrag = measureArticleStructure("نعم. تمامًا. حسنًا.", "ar");
    expect(mFrag.sentences).toBe(0);
  });

  it("splits sentences on Arabic and Latin end punctuation alike", () => {
    // «جرّبت» carries a diacritic that splits tokens exactly like the P1
    // instrument's token class — ported behavior, asserted so a future
    // "fix" cannot drift the counters silently.
    const ar = measureArticleStructure(
      "هل جرّبت الكرياتين؟ نعم! الجرعة اليومية ثلاثة غرامات. تحقق: خمس غرامات تكفي. تمامًا",
      "ar",
    );
    // sentences: [هل جرّبت الكرياتين] · [الجرعة اليومية ثلاثة غرامات] ·
    // [تحقق: خمس غرامات تكفي] — «نعم» و«تمامًا» fragments (<3 words)
    expect(ar.sentences).toBe(3);
    const en = measureArticleStructure(
      "Did you try it? Yes! The daily dose is three grams.",
      "en",
    );
    expect(en.sentences).toBe(2);
  });

  it("counts em dashes and bold spans (P1 structural counters)", () => {
    const m = measureArticleStructure(
      "جملة مع شرطة — طويلة هنا. وجملة بها **غامق** و**غامق آخر**.",
      "ar",
    );
    expect(m.emDashes).toBe(1);
    expect(m.boldSpans).toBe(2);
  });
});

// ── F. output-integrity counters ───────────────────────────────────────────

describe("output-integrity counters", () => {
  it("counts unbalanced markup and stray HTML tags", () => {
    const m = measureOutputIntegrity("نص **غامق غير مغلق وصيغة ` غير مغلقة");
    expect(m.unbalancedBold).toBe(true);
    expect(m.unbalancedInlineCode).toBe(true);
    const mTags = measureOutputIntegrity("نص <strong>غامق بلا إغلاق</p>");
    expect(mTags.unbalancedHtmlTagTotal).toBeGreaterThan(0);
  });

  it("counts placeholder residue from generated-output leakage", () => {
    const m = measureOutputIntegrity(
      "المهم TODO لاحقًا XXX وundefined وNaN و【قالب】 وlorem ipsum نص",
    );
    expect(m.placeholders.todo).toBe(1);
    expect(m.placeholders.xxx).toBe(1);
    expect(m.placeholders.undefined).toBe(1);
    expect(m.placeholders.nan).toBe(1);
    expect(m.placeholders.cjkPlaceholderBracket).toBe(1);
    expect(m.placeholders.loremIpsum).toBe(1);
    expect(m.placeholders.total).toBe(6);
    expect(m.totalIssueCount).toBeGreaterThanOrEqual(6);
  });

  it("counts empty headings and unclosed link syntax as issues, not verdicts", () => {
    const m = measureOutputIntegrity("##\nرابط [مكسور](https://example.com");
    expect(m.emptyHeadings).toBe(1);
    expect(m.unclosedLinkSyntax).toBe(1);
  });

  it("reports zero issues on clean markdown", () => {
    const clean = [
      "# عنوان",
      "",
      "فقرة نظيفة بلا عيوب. جملة ثانية سليمة.",
      "",
      "## قسم",
      "",
      "رابط سليم [يعمل](https://alkemos.com) وصورة سلمة ![صورة](/img.png) و**غامق مغلق**.",
    ].join("\n");
    const m = measureOutputIntegrity(clean);
    expect(m.totalIssueCount).toBe(0);
    expect(m.unbalancedBold).toBe(false);
    expect(m.unbalancedHtmlTagTotal).toBe(0);
  });
});

// ── G. the D-1 contract (standalone · read-only · no gate) ──────────────────

describe("D-1 contract: standalone read-only unit, no gate", () => {
  // vitest runs from the repo root (config root); resolving from cwd keeps
  // this independent of jsdom's import.meta scheme rewriting.
  const MODULE_PATH = resolve(process.cwd(), "src/lib/content-style-scanners.ts");

  it("is a leaf module — zero imports (no DB, no network, no generation coupling)", () => {
    const source = readFileSync(MODULE_PATH, "utf-8");
    const importLines = source
      .split(/\r?\n/)
      .filter((l) => /^\s*(import\s|require\(|from\s)/.test(l));
    expect(
      importLines,
      `leaf-module law violated: ${importLines.join(" | ")}`,
    ).toHaveLength(0);
    expect(source).not.toContain("supabase");
    expect(source.toLowerCase()).not.toContain("fetch(");
    expect(source).not.toContain("process.env");
  });

  it("exposes no gate and no write surface: the report carries counts, never a verdict", () => {
    const report = scanContentStyle("في هذا الدليل ستتعلم كل شيء.", "ar");
    expect(report).toHaveProperty("findings");
    expect(report).toHaveProperty("structure");
    expect(report).toHaveProperty("integrity");
    // no pass/fail/verdict/gate field anywhere in the report
    const keys = Object.keys(report);
    expect(keys.some((k) => /pass|fail|verdict|gate|block/i.test(k))).toBe(false);
    expect(JSON.stringify(report)).not.toMatch(/"(pass|fail|verdict|blocked)"/i);
  });

  it("never mutates its input and returns fresh objects", () => {
    const text = "الحقيقة؟ نص تجريبي. In this guide you learn. **غامق**";
    const a = scanContentStyle(text, "ar");
    const b = scanContentStyle(text, "ar");
    expect(text).toBe("الحقيقة؟ نص تجريبي. In this guide you learn. **غامق**");
    expect(a).not.toBe(b);
    // ar scan: the EN narration sentence is out of the AR family scope;
    // the dramatic fragment fires.
    expect(a.familyCounts["doc-narration"]).toBe(0);
    expect(a.familyCounts["dramatic-fragment"]).toBe(1);
    expect(b.familyCounts["dramatic-fragment"]).toBe(1);
  });

  it("handles empty and hostile input without throwing", () => {
    expect(() => scanContentStyle("", "ar")).not.toThrow();
    expect(() => scanContentStyle("", "en")).not.toThrow();
    expect(() => measureArticleStructure("", "ar")).not.toThrow();
    expect(() => measureOutputIntegrity("")).not.toThrow();
    expect(scanApprovedFamilies("", "ar")).toHaveLength(0);
    // a huge single line — the counters are linear, just no throw
    expect(() => scanContentStyle("الحقيقة؟ " + "كلمة ".repeat(2000), "ar")).not.toThrow();
  });
});
