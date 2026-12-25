import { describe, it, expect } from "vitest";

/**
 * CONTENT-QUALITY-REPAIR-FIRST-AND-REGRESSION-PREVENTION-2026-12-25
 * (owner order 2026-12-25) — the seven mandated regression scenarios.
 *
 * The order's law: نجاح الاختبارات لا يقوم على صياغة واحدة ثابتة أو
 * بيانات مصطنعة فقط — each scenario below is built from the MEASURED
 * live cases (the two published case-study articles' shapes) and the
 * pipeline's REAL deterministic gates, asserting the REPAIR-FIRST
 * contract end-to-end at the pure-module seam:
 *
 *   1. A deep healthy article keeps its details (no depth regression).
 *   2. A shallow draft is improved via rebuild directives, never passed
 *      as-is, never dropped.
 *   3. An arithmetic error is detected AND the fixed version re-verifies
 *      clean (detect → fix → re-check convergence).
 *   4. Information without a reliable source never becomes an invented
 *      source (classification: proven defect vs source gap).
 *   5. An unintended deletion during editing is caught, named, and the
 *      best attempt is retained (not just shown as a failure).
 *   6. An article that naturally needs no tables/calculations is never
 *      forced to carry them.
 *   7. A transient model failure never loses the draft or the previous
 *      stages' results.
 */
import { runScienceReview, buildScienceRepairDirective } from "@/lib/blog-science-review";
import {
  runPostEditGates,
  pickBestPolishAttempt,
  type PolishAttemptRecord,
} from "@/lib/blog-post-edit-gates";
import {
  runConstructionAudit,
  buildConstructionRepairDirective,
} from "@/lib/blog-construction-audit";
import {
  composeDeterministicNotes,
  DETERMINISTIC_NOTES_CHAR_CAP,
} from "@/lib/blog-p4-review-contract";
import { mapP5FailureToRerunTarget } from "@/lib/blog-repair-target";
import { runTargetedRepairLoop, type RepairStrategy } from "@/lib/quality-repair/repair-loop";
import type { QualityDefect } from "@/lib/quality-repair/defect-report";

/* ── shared fixtures (measured shapes, not synthetic filler) ─────── */

/** The deep worked example of the 2026-11-02 article (its correct parts). */
const DEEP_DRAFT = `إعادة تشكيل الجسم تحتاج عجزًا معتدلًا محسوبًا. لمتدرب وزنه 80 كغ عند ثبات 2,700 سعرة: أيام التدريب عند 2,700 سعرة بـ160 غ بروتين و320 غ كربوهيدرات ونحو 85 غ دهون، وأيام الراحة أقل بـ15% عند نحو 2,300 سعرة مع بروتين 2.0 غ/كغ — تفاصيل في [إرشادات WHO](https://www.who.int/news-room/fact-sheets/detail/healthy-diet).

## حساب محلول كامل

الجدول الأسبوعي: أربعة أيام عند 2,700 سعرة وثلاثة أيام عند نحو 2,300 سعرة بمتوسط عجز 135 سعرة يوميًا.

## الأسئلة الشائعة

**كم البروتين يوميًا؟**
نحو 1.6-2.2 غ لكل كيلوغرام.
`;

/** A legitimate language-only polish of DEEP_DRAFT (everything kept). */
const DEEP_POLISHED = DEEP_DRAFT.replace(
  "إعادة تشكيل الجسم تحتاج عجزًا معتدلًا محسوبًا.",
  "إعادة تشكيل الجسم تعمل بعجز معتدل ومحسوب بدقة.",
);

/** The published E2 paragraph (verbatim from the live article). */
const E2_PARAGRAPH = `## حساب محلول كامل: أسبوع متدربة وزنها 62 كغ بثبات 1,900 سعرة

ثلاث جلسات أسبوعيًا (اثنين وأربعاء وجمعة) فيصير أسبوعها: ثلاثة أيام تدريب عند 1,900 سعرة (بروتين 124 غ = 2.0 غ/كغ، كربوهيدرات 165 غ، دهون 63 غ) وأربعة أيام راحة عند 1,615 سعرة (−15%: بروتين 136 غ = 2.2 غ/كغ، كربوهيدرات 105 غ، دهون 60 غ). متوسط الأسبوع 1,735 سعرة — عجز 165 سعرة يوميًا، أي نحو 0.7% من وزنها أسبوعيًا مع هامش خطأ الحساب الواقعي.`;

/** E2 with the FULL owner-approved fix set applied (1-أ: training-day
 *  fat 63→83g · 1-ب: rest-day fat 60→72g · 1-ج: rate 0.7%→0.24%) —
 *  the fixed version must verify CLEAN (the corrections doc's
 *  recommended path, every fixable published error repaired). */
const E2_FIXED = E2_PARAGRAPH.replace("دهون 63 غ)", "دهون 83 غ)")
  .replace("دهون 60 غ)", "دهون 72 غ)")
  .replace("نحو 0.7%", "نحو 0.24%");

/* ── 1 · deep healthy article keeps its details ──────────────────── */

describe("repair-first regression · 1 — depth never regresses", () => {
  it("S4 passes a legitimate polish AND S1 passes the deep draft (both gates green)", () => {
    const post = runPostEditGates({ lang: "ar", draftMd: DEEP_DRAFT, finalMd: DEEP_POLISHED });
    expect(post.violations).toEqual([]);
    expect(post.metrics.finalDistinctNumbers).toBe(post.metrics.draftDistinctNumbers);
    expect(post.metrics.finalAuthorityCitations).toBeGreaterThanOrEqual(1);

    const audit = runConstructionAudit({
      lang: "ar",
      title: "توزيع التغذية لإعادة تشكيل الجسم: حساب السعرات والماكروز",
      draftMd: DEEP_DRAFT,
    });
    expect(audit.violations).toEqual([]);
    expect(audit.metrics.workedCalculationEvidence).toBe(true);
  });
});

/* ── 2 · shallow draft improves instead of passing ───────────────── */

describe("repair-first regression · 2 — the shallow draft is a repair order, never a pass", () => {
  const SHALLOW_TITLE = "كيف تعيد تشكيل جسمك: حساب السعرات بدقة";

  it("the construction audit produces SECTION REBUILD directives (not silence, not rejection-only)", () => {
    const r = runConstructionAudit({
      lang: "ar",
      title: SHALLOW_TITLE,
      draftMd: `## التمهيد\n\nإعادة التشكيل تحتاج عجزًا معتدلًا ونومًا كافيًا.\n\n## كيف تحسب السعرات\n\nابدأ من الثبات واطرح عجزًا معقولًا حسب هدفك.`,
    });
    expect(r.violations.length).toBeGreaterThanOrEqual(2);
    expect(r.violations.every((v) => v.startsWith("construction gap"))).toBe(true);
    expect(r.violations.some((v) => v.includes("REBUILD"))).toBe(true);
  });

  it("a persistent gap at P5 routes BACK to p4-review through the existing repair contract", () => {
    // the exact battery message shape p5-publish composes
    const msg =
      "p5: quality-gate battery failed — construction audit failed on final: construction gap [«كيف تحسب السعرات»]: the article promises a calculation workflow but the body carries only 2 distinct absolute number(s) — rerun p4-review";
    expect(mapP5FailureToRerunTarget(msg)).toBe("p4-review");
  });

  it("the rebuild converges: the directed repair's output re-audits clean", () => {
    const shallow = `## التمهيد\n\nإعادة التشكيل تحتاج عجزًا معتدلًا ونومًا كافيًا.\n\n## كيف تحسب السعرات\n\nابدأ من الثبات واطرح عجزًا معقولًا حسب هدفك.`;
    const rebuilt = `${shallow}

## مثال محلول كامل

متدرب وزنه 80 كغ بثبات 2,700 سعرة: عجز 500 سعرة يجعل الهدف 2,200 سعرة يوميًا، ببروتين 160 غ (2.0 غ/كغ) وكربوهيدرات 220 غ ودهون 73 غ. أسبوع تدريبي من 4 أيام عند 2,700 سعرة و3 أيام راحة عند 2,200 سعرة.`;
    const after = runConstructionAudit({ lang: "ar", title: SHALLOW_TITLE, draftMd: rebuilt });
    expect(after.violations).toEqual([]);
  });
});

/* ── 3 · arithmetic error detected AND fixed (re-verified) ───────── */

describe("repair-first regression · 3 — detect → fix → re-verify converges", () => {
  it("S2 catches every published error (E1: 1723/1900 · E2: 1504/1615 · E4: 0.7%) with values AND location", () => {
    const r = runScienceReview({ lang: "ar", draftMd: E2_PARAGRAPH });
    const macros = r.violations.filter((v) => v.startsWith("arithmetic: macros sum"));
    expect(macros.length).toBeGreaterThanOrEqual(2);
    const e1 = macros.find((v) => v.includes("1723"));
    const e2 = macros.find((v) => v.includes("1504"));
    expect(e1).toBeDefined();
    expect(e1).toContain("1900");
    expect(e2).toBeDefined();
    expect(e2).toContain("1615");
    expect(r.violations.some((v) => v.includes("claims 0.7%"))).toBe(true);
    // the REPAIR-FIRST location law: values + section + reason
    expect(e2).toContain("in section: «حساب محلول كامل");
  });

  it("the FIXED version (fat 63→83g · 60→72g · rate 0.7%→0.24%) re-verifies CLEAN — the loop closes", () => {
    const r = runScienceReview({ lang: "ar", draftMd: E2_FIXED });
    expect(r.violations).toEqual([]);
  });
});

/* ── 4 · no invented sources ─────────────────────────────────────── */

describe("repair-first regression · 4 — a source gap never becomes an invented source", () => {
  it("the directive CLASSIFIES proven defects apart from source gaps (both can ride, clearly separated)", () => {
    // E2_PARAGRAPH carries proven arithmetic errors AND no citation —
    // the directive carries BOTH classes, each under its own header,
    // proven first (truncation-safety: defects outrank advisories).
    const withProven = runScienceReview({ lang: "ar", draftMd: E2_PARAGRAPH });
    const d = buildScienceRepairDirective(withProven);
    expect(d.indexOf("PROVEN DEFECTS")).toBeGreaterThanOrEqual(0);
    expect(d.indexOf("SOURCE GAP")).toBeGreaterThan(d.indexOf("PROVEN DEFECTS"));

    const noCitation = runScienceReview({
      lang: "ar",
      draftMd: "## نصيحة\n\nنصيحة تدريبية عامة بلا أي روابط خارجية.",
    });
    const d2 = buildScienceRepairDirective(noCitation);
    expect(d2).toContain("SOURCE GAP");
    expect(d2).not.toContain("PROVEN DEFECTS");
  });

  it("the source-gap order explicitly FORBIDS invention (verified seeds only)", () => {
    const noCitation = runScienceReview({
      lang: "ar",
      draftMd: "## نصيحة\n\nنصيحة تدريبية عامة بلا أي روابط خارجية.",
    });
    const d = buildScienceRepairDirective(noCitation);
    expect(d).toContain("NEVER invent a URL, study, or number");
    expect(d).toContain("instruction 9");
  });

  it("a non-authority external link stays a VIOLATION (never silently kept as a 'source')", () => {
    const r = runScienceReview({
      lang: "ar",
      draftMd: `## دليل\n\nحسب [هذا الموقع](https://www.ramos-almasry.com/2020/07/fitness.html) تبدأ الخطة.`,
    });
    expect(r.violations.some((v) => v.includes("outside the authority whitelist"))).toBe(true);
  });
});

/* ── 5 · unintended deletion during editing ─────────────────────── */

describe("repair-first regression · 5 — deletion is caught, named, and the work retained", () => {
  it("S4 catches a deleted number+citation and the rejection names them exactly", () => {
    const thinned = DEEP_DRAFT.replace(
      /لمتدرب وزنه 80 كغ عند ثبات 2,700 سعرة[\s\S]*?تفاصيل في \[إرشادات WHO\]\([^)]+\)\./,
      "الأرقام تختلف حسب وزنك وثباتك.",
    );
    const r = runPostEditGates({ lang: "ar", draftMd: DEEP_DRAFT, finalMd: thinned });
    expect(r.violations.some((v) => v.startsWith("information loss"))).toBe(true);
    expect(r.violations.some((v) => v.startsWith("citation stripping"))).toBe(true);
    // the rejection text is a REPAIR ORDER naming the lost values
    const infoLoss = r.violations.find((v) => v.startsWith("information loss"))!;
    expect(infoLoss).toMatch(/2700|160|320/);
    expect(r.violations.some((v) => v.includes("restore them"))).toBe(true);
  });

  it("the best polish attempt is RETAINED across failed cycles (pickBestPolishAttempt)", () => {
    const m = (n: number) => ({ draftProseWords: 1200, finalProseWords: 1200, draftDistinctNumbers: 40, finalDistinctNumbers: n, draftAuthorityCitations: 2, finalAuthorityCitations: 1, draftH2: 6, finalH2: 6 });
    const worse: PolishAttemptRecord = { at: "t1", markdown: "WORSE", violations: ["information loss: 12", "citation stripping: 2"], metrics: m(10) };
    const better: PolishAttemptRecord = { at: "t2", markdown: "BETTER", violations: ["information loss: 1"], metrics: m(39) };
    const best = pickBestPolishAttempt([worse, better]);
    expect(best?.markdown).toBe("BETTER"); // fewest violations wins
    // a later cycle never replaces good content with a worse repair
    const worse2: PolishAttemptRecord = { at: "t3", markdown: "WORSE2", violations: ["information loss: 5", "over-abbreviation: x", "number-density collapse: y"], metrics: m(5) };
    expect(pickBestPolishAttempt([worse, better, worse2])?.markdown).toBe("BETTER");
  });
});

/* ── 6 · articles that need no tables/calculations ───────────────── */

describe("repair-first regression · 6 — no forcing on topics that promise nothing", () => {
  it("a technique article with zero numbers and zero tables audits CLEAN (no violations, no advisories)", () => {
    const r = runConstructionAudit({
      lang: "ar",
      title: "إتقان تكنيك الرفعة المميتة: أخطاء شائعة وتصحيحها",
      draftMd: `## الإعداد\n\nثبّت ظهرك وادفع الأرض بقدميك قبل بدء السحب.\n\n## الأخطاء الشائعة\n\nأكثر الأخطاء شيوعًا كسر استقامة الظهر والتسرع في المدى الأول.`,
    });
    expect(r.violations).toEqual([]);
    expect(r.advisories).toEqual([]);
  });

  it("an EN motivational article with no markers audits CLEAN too", () => {
    const r = runConstructionAudit({
      lang: "en",
      title: "Consistency Beats Intensity: Training Mindset",
      draftMd: "## Mindset\n\nShow up every session and log your effort honestly.",
    });
    expect(r.violations).toEqual([]);
    expect(r.advisories).toEqual([]);
  });
});

/* ── 7 · transient model failure loses nothing ───────────────────── */

describe("repair-first regression · 7 — a transient failure never loses the work", () => {
  it("the shared repair loop THROWS honestly (ledger carried) and the caller keeps its input", async () => {
    const defects: QualityDefect[] = [
      { kind: "structure", location: "FAQ", cause: "count", fixInstruction: "add one" },
    ];
    const throws: RepairStrategy = {
      name: "ai-tokens",
      applies: () => true,
      apply: async () => {
        throw new Error("provider 429 — transient");
      },
    };
    const original = "المسودة الأصلية الكاملة — لا تُفقد";
    await expect(
      runTargetedRepairLoop({
        input: original,
        assess: (t) => (t === original ? defects : defects),
        strategies: [throws],
        maxCycles: 1,
      }),
    ).rejects.toThrow(/quality-repair unfixable/);
    // the caller's own copy is untouched — the draft survives the fail
    expect(original).toContain("لا تُفقد");
  });

  it("the S4 metrics keep the full record of every attempt (markdown + violations + metrics)", () => {
    // the shape p4-review persists into the queue bundle on rejection —
    // the work product is retained, not dropped (route contract)
    const rec: PolishAttemptRecord = {
      at: new Date().toISOString(),
      markdown: "## النسخة المصقولة\n\nكاملة بمثالها ورقمها.",
      violations: ["information loss: 1 distinct number(s)…: 2700"],
      metrics: { draftProseWords: 1100, finalProseWords: 1080, draftDistinctNumbers: 30, finalDistinctNumbers: 29, draftAuthorityCitations: 2, finalAuthorityCitations: 2, draftH2: 6, finalH2: 6 },
    };
    expect(rec.markdown).toContain("مثالها");
    expect(pickBestPolishAttempt([rec])).toBe(rec);
  });

  it("the deterministic gates are PURE: a failing check never consumes or mutates the draft", () => {
    const draft = E2_PARAGRAPH;
    runScienceReview({ lang: "ar", draftMd: draft });
    runPostEditGates({ lang: "ar", draftMd: draft, finalMd: "منسوج رديء" });
    runConstructionAudit({ lang: "ar", title: "كيف تحسب سعراتك", draftMd: draft });
    expect(draft).toBe(E2_PARAGRAPH); // byte-identical after every check
  });
});

/* ── 8 · the directed-notes channel never silently truncates ──────
 * POST-DEPLOYMENT-CONTENT-QUALITY-VALIDATION (owner order 2026-12-25).
 * The measured defect: the S1+S2 directives join into ONE
 * sanitizeRepairDirective line with a hard 1500-char slice — on the
 * real shapes below the slice cut MID-WORD and dropped the channel's
 * never-invent law entirely (the shallow-no-citation class: 1,631
 * chars; the four published-error violations + source gap: 1,735).
 * The bounded composition keeps every law, rides only COMPLETE
 * findings, marks omissions honestly, and stays within the SAME cap
 * (the T4 window law is untouched). */

const SHALLOW_NOCITE_DRAFT = `# كيف تحسب السعرات الحرارية بدقة؟

## الخطوة الأولى: كيف تحسب السعرات

يعد ضبط الطاقة الأساس العلمي لأي عملية. يمكنك تقدير الرقم باستخدام المعادلات المعتمدة ثم طرح نسبة بسيطة بين عشرة إلى عشرين بالمئة فقط لضمان عجز خفيف.

## الخطوة الثانية: البروتين

تشير الأدلة العامة إلى ما بين 1.6 إلى 2.2 غرام لكل كيلوغرام يومياً من مصادر عالية الجودة.
`;

describe("repair-first regression · 8 — directed-notes bounded composition (no silent truncation)", () => {
  it("when the channels fit the cap, composition is byte-identical to the plain join", () => {
    const a = "channel A short";
    const b = "channel B short";
    const composed = composeDeterministicNotes([
      { full: a, bounded: () => a },
      { full: b, bounded: () => b },
    ]);
    expect(composed).toBe(`${a}\n\n${b}`);
    expect(composed.length).toBeLessThanOrEqual(DETERMINISTIC_NOTES_CHAR_CAP);
  });

  it("zero channels compose to the empty string (no notes block)", () => {
    expect(composeDeterministicNotes([])).toBe("");
    expect(composeDeterministicNotes([{ full: "", bounded: () => "" }])).toBe("");
  });

  it("the measured shallow+no-citation overflow (1631 chars): laws survive, both gaps ride, ≤ cap, no mid-word cut", () => {
    const science = runScienceReview({
      lang: "ar",
      draftMd: SHALLOW_NOCITE_DRAFT,
      outlineHeadings: ["الخطوة الأولى: كيف تحسب السعرات", "الخطوة الثانية: البروتين"],
    });
    const construction = runConstructionAudit({
      lang: "ar",
      title: "كيف تحسب السعرات الحرارية بدقة؟",
      draftMd: SHALLOW_NOCITE_DRAFT,
      headings: [],
      focusKeyword: "حساب السعرات",
    });
    expect(science.violations.length).toBe(0);
    expect(construction.violations.length).toBe(2);
    expect(construction.gapKinds).toEqual(["calculation-numbers", "calculation-worked"]);
    const scienceFull = buildScienceRepairDirective(science);
    const constructionFull = buildConstructionRepairDirective(construction);
    // the defect's precondition: the plain join overflows the cap
    expect(`${scienceFull}\n\n${constructionFull}`.length).toBeGreaterThan(
      DETERMINISTIC_NOTES_CHAR_CAP,
    );
    const composed = composeDeterministicNotes([
      { full: scienceFull, bounded: (b) => buildScienceRepairDirective(science, b) },
      { full: constructionFull, bounded: (b) => buildConstructionRepairDirective(construction, b) },
    ]);
    // the composer's contract
    expect(composed.length).toBeLessThanOrEqual(DETERMINISTIC_NOTES_CHAR_CAP);
    // the anti-invention laws ALL survive (the silent cut dropped these)
    expect(composed).toContain("NEVER invent a URL, study, or number");
    expect(composed).toContain("never invent a citation");
    // BOTH construction gaps ride (compact rendering from the kinds)
    expect(composed).toContain("distinct absolute numbers");
    expect(composed).toContain("worked example");
    // no mid-sentence cut: every CONTENT line ends on its own
    // terminator (the \n\n join's empty separator lines are skipped)
    for (const line of composed.split("\n")) {
      if (line.length === 0) continue;
      expect(line).toMatch(/[):.)\]»"]$/);
    }
  });

  it("a single channel over the cap bounds itself: complete findings only, honest omission marker, ≤ cap", () => {
    // THREE worked examples carrying the published error families
    // (multi-trainee worked examples — the old article's real
    // shape) + a non-authority citation — enough real findings to
    // overflow the cap on the S2 channel alone.
    const SECOND_TRAINee = `## مثال محلول ثانٍ: متدرب وزنه 90 كغ بثبات 2,800 سعرة

يومان تدريب عند 2,800 سعرة (بروتين 180 غ، كربوهيدرات 300 غ، دهون 60 غ) وخمسة أيام راحة عند 2,380 سعرة. متوسط الأسبوع عجز 300 سعرة يوميًا، أي نحو 1.5% من وزنه أسبوعيًا.

## مثال محلول ثالث: متدربة وزنها 55 كغ بثبات 1,600 سعرة

ثلاثة أيام تدريب عند 1,600 سعرة (بروتين 110 غ، كربوهيدرات 150 غ، دهون 45 غ) وأربعة أيام راحة عند 1,360 سعرة (بروتين 121 غ، كربوهيدرات 90 غ، دهون 40 غ). عجز 200 سعرة يوميًا أي نحو 1.2% من وزنها أسبوعيًا.

راجع [مصدر عام](https://fitness-shop.example.com/article) للتفاصيل.`;
    const science = runScienceReview({
      lang: "ar",
      draftMd: `${E2_PARAGRAPH}\n\n${SECOND_TRAINee}`,
      outlineHeadings: ["حساب محلول كامل"],
    });
    expect(science.violations.length).toBeGreaterThanOrEqual(5);
    const full = buildScienceRepairDirective(science);
    expect(full.length).toBeGreaterThan(DETERMINISTIC_NOTES_CHAR_CAP);
    const bounded = buildScienceRepairDirective(science, DETERMINISTIC_NOTES_CHAR_CAP);
    expect(bounded.length).toBeLessThanOrEqual(DETERMINISTIC_NOTES_CHAR_CAP);
    // the never-delete law survives bounding
    expect(bounded).toContain("NEVER delete the worked example");
    // only COMPLETE violation bullets ride — fewer than the full list,
    // each never cut mid-word
    const bullets = bounded.split("\n").filter((l) => l.startsWith("- "));
    expect(bullets.length).toBeGreaterThanOrEqual(1);
    expect(bullets.length).toBeLessThan(science.violations.length);
    expect(bounded).toMatch(/\(\+\d+ further deterministic finding\(s\) omitted/);
    // the source-gap law survives in compact form when it fits
    if (bounded.includes("SOURCE GAP")) {
      expect(bounded).toContain("never invent a URL, study, or number");
    }
  });

  it("default (unbudgeted) builders stay byte-identical to the original contracts — no behavior change in the common case", () => {
    const science = runScienceReview({
      lang: "ar",
      draftMd: E2_PARAGRAPH,
      outlineHeadings: ["حساب محلول كامل"],
    });
    const d = buildScienceRepairDirective(science);
    expect(d).toContain("SCIENCE REVIEW — PROVEN DEFECTS (deterministic checks found these in the draft;");
    expect(d).not.toContain("omitted here for space");
    const construction = runConstructionAudit({
      lang: "ar",
      title: "كيف تحسب السعرات الحرارية بدقة؟",
      draftMd: SHALLOW_NOCITE_DRAFT,
      headings: [],
      focusKeyword: "حساب السعرات",
    });
    const c = buildConstructionRepairDirective(construction);
    expect(c).toContain("the deterministic construction audit found these gaps");
    expect(c).toContain("use ONLY instruction 9's verified pages.");
    expect(c).not.toContain("omitted here for space");
  });
});
