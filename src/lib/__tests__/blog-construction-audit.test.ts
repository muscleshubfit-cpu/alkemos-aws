import { describe, it, expect } from "vitest";

/**
 * CONTENT-QUALITY-REPAIR-FIRST (owner order 2026-12-25) — the S1
 * deterministic construction audit's unit battery.
 *
 * THE FIXTURES ARE THE MEASURED CASES:
 *   - the 2026-12-24 published article's shape (heading «كيف تحسب
 *     السعرات» / 2 distinct numbers / zero calculations) is the
 *     shallow-draft signature that passed every structural gate — the
 *     audit's primary target;
 *   - the 2026-11-02 deep article's shape (macros + worked examples +
 *     14+ numbers) is the must-PASS baseline — the owner's explicit
 *     constraint: the prior system's depth must NEVER regress;
 *   - a generic advice article with no calculation promise is the
 *     never-fire baseline — «لا تفرض جدولًا أو حسابًا على كل موضوع».
 */
import {
  runConstructionAudit,
  CALC_PROMISE_NUMBER_FLOOR,
} from "@/lib/blog-construction-audit";

/** The measured SHALLOW shape (article 2, 2026-12-24): a heading that
 *  promises calculation, percentages-only prose, two numbers total. */
const SHALLOW_DRAFT = `إعادة تشكيل الجسم عملية تحتاج صبرًا وتخطيطًا ذكيًا. ستحتاج إلى عجز سعري معتدل مع بروتين كافٍ.

## الخطوة الأولى: كيف تحسب السعرات

ابدأ من سعرات الثبات ثم اطرح عجزًا معتدلًا بنسبة تتراوح بين عشرة وخمسة عشر بالمئة. الأدلة العامة تشير إلى أهمية هذا النطاق.

## الخطوة الثانية: البروتين

استهدف نطاقًا واسعًا من البروتين يوميًا موزعًا على وجباتك، ويدعم الترميم العضلي مع التدريب المقاوم.

## الأسئلة الشائعة

**هل أحتاج بروتينًا إضافيًا؟**
ربما حسب نظامك الغذائي.
`;

/** The measured DEEP shape (article 1's worked example, abridged):
 *  macros + weights + rates + a table — everything the mandate builds. */
const DEEP_DRAFT = `دليل عملي لإعادة تشكيل الجسم بأرقام قابلة للتطبيق.

## حساب محلول كامل

متدربة وزنها 62 كغ بثبات 1,900 سعرة: يوم تدريب (بروتين 124 غ = 2.0 غ/كغ، كربوهيدرات 165 غ، دهون 63 غ) ويوم راحة عند 1,615 سعرة (بروتين 136 غ، كربوهيدرات 105 غ، دهون 60 غ). عجز 165 سعرة يوميًا.

## جدول الأسبوع

| اليوم | السعرات | البروتين |
|---|---|---|
| الاثنين | 2,700 | 160 غ |
| الأربعاء | 2,300 | 176 غ |

## ميفلين-سانت جيور

الرجل 80 كغ يحتاج بروتين 2.0 غ/كغ أي 160 غ يوميًا.
`;

/** A generic advice article with NO calculation promise — never asked. */
const GENERIC_ADVICE_DRAFT = `أفضل تمارين الصدر للتضخيم تحتاج إتقان الأداء أولًا.

## الضغط بالبار

حافظ على تدرج الأحمال أسبوعيًا وأتقن المدى الكامل للحركة.

## تفتيح الكابل

ركّز على الانقباض في نهاية الحركة وقلل الوزن إن انفتح المرفقان.
`;

describe("S1 audit — the calculation promise (the 2026-12-24 shallow class)", () => {
  it("flags the shallow draft: too few numbers AND no worked calculation", () => {
    const r = runConstructionAudit({
      lang: "ar",
      title: "كيف تعيد تشكيل جسمك: دليل فقدان الدهون وبناء العضلات",
      draftMd: SHALLOW_DRAFT,
    });
    expect(r.metrics.calculationPromise).toBe(true);
    expect(r.metrics.distinctNumbers).toBeLessThan(CALC_PROMISE_NUMBER_FLOOR);
    expect(r.metrics.workedCalculationEvidence).toBe(false);
    expect(r.violations.length).toBeGreaterThanOrEqual(2);
    expect(r.violations.some((v) => v.startsWith("construction gap"))).toBe(true);
    // each directive is a SECTION REBUILD order — never a bare rejection
    expect(r.violations.some((v) => v.includes("REBUILD"))).toBe(true);
  });

  it("the title alone can carry the promise (EN)", () => {
    const r = runConstructionAudit({
      lang: "en",
      title: "How to Calculate Your Calories for Fat Loss",
      draftMd: "## Basics\n\nEat in a moderate deficit and lift consistently.",
    });
    expect(r.metrics.calculationPromise).toBe(true);
    expect(r.violations.length).toBeGreaterThanOrEqual(2);
  });

  it("a deep draft with macros, table and worked examples PASSES clean", () => {
    const r = runConstructionAudit({
      lang: "ar",
      title: "توزيع التغذية لإعادة تشكيل الجسم",
      draftMd: DEEP_DRAFT,
    });
    expect(r.metrics.calculationPromise).toBe(true);
    expect(r.metrics.distinctNumbers).toBeGreaterThanOrEqual(CALC_PROMISE_NUMBER_FLOOR);
    expect(r.metrics.workedCalculationEvidence).toBe(true);
    expect(r.violations).toEqual([]);
    expect(r.advisories).toEqual([]);
  });

  it("a repaired shallow draft (worked example added) converges to clean", () => {
    // the SECTION REBUILD directive was executed: a complete worked
    // example with real numbers joined the draft
    const repaired = SHALLOW_DRAFT.replace(
      "## الخطوة الثانية: البروتين",
      `## مثال محلول كامل

متدرب وزنه 80 كغ بثبات 2,700 سعرة: عجز 20% يعني 2,160 سعرة يوميًا، ببروتين 160 غ وكربوهيدرات 220 غ ودهون 60 غ. أيام التدريب عند 2,700 سعرة وأيام الراحة عند 2,160 سعرة — جدول أسبوعي كامل أدناه.

## الخطوة الثانية: البروتين`,
    );
    const r = runConstructionAudit({
      lang: "ar",
      title: "كيف تعيد تشكيل جسمك: دليل فقدان الدهون وبناء العضلات",
      draftMd: repaired,
    });
    expect(r.metrics.distinctNumbers).toBeGreaterThanOrEqual(CALC_PROMISE_NUMBER_FLOOR);
    expect(r.metrics.workedCalculationEvidence).toBe(true);
    expect(r.violations).toEqual([]);
  });
});

describe("S1 audit — the topic-conditional law (never force on every topic)", () => {
  it("a generic advice article with no numbers and no promise never fires", () => {
    const r = runConstructionAudit({
      lang: "ar",
      title: "أفضل تمارين الصدر للتضخيم",
      draftMd: GENERIC_ADVICE_DRAFT,
    });
    expect(r.metrics.calculationPromise).toBe(false);
    expect(r.metrics.planPromise).toBe(false);
    expect(r.violations).toEqual([]);
    expect(r.advisories).toEqual([]);
  });

  it("a plan-promising article WITHOUT structure gets an ADVISORY only (the D-1 law)", () => {
    const r = runConstructionAudit({
      lang: "ar",
      title: "خطة أسبوعية لتحسين النوم",
      draftMd: "## التمهيد\n\nنصائح عامة للنوم الأفضل.",
    });
    expect(r.metrics.planPromise).toBe(true);
    expect(r.violations).toEqual([]);
    expect(r.advisories.length).toBe(1);
    expect(r.advisories[0]).toContain("plan structure advisory");
  });

  it("a plan-promising article WITH a table or step list is clean", () => {
    const withTable = GENERIC_ADVICE_DRAFT.replace(
      "## تفتيح الكابل",
      `## الخطة الأسبوعية

| اليوم | التمرين |
|---|---|
| الأحد | ضغط |
| الاثنين | سحب |`,
    );
    const r = runConstructionAudit({
      lang: "ar",
      title: "خطة تمارين أسبوعية",
      draftMd: withTable,
    });
    expect(r.advisories).toEqual([]);
    expect(r.violations).toEqual([]);
  });

  it("a sleep-hours article below the number floor: violation, but with markers via heading only", () => {
    // «كم ساعة أنام» carries كم → calculation promise; a numbers-only-
    // in-FAQ body still fails the floor (FAQ is excluded, the S4 law)
    const md = `## المقدمة\n\nالنوم أساس الاستشفاء.\n\n## كم ساعة أنام؟\n\nالأدلة العامة تدعم سبع إلى تسع ساعات.\n\n## الأسئلة الشائعة\n\n**س؟** جواب عام.`;
    const r = runConstructionAudit({ lang: "ar", title: "النوم والاستشفاء", draftMd: md });
    expect(r.metrics.calculationPromise).toBe(true);
    expect(r.violations.length).toBeGreaterThanOrEqual(1);
  });
});
