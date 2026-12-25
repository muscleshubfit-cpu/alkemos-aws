import { describe, it, expect } from "vitest";

/**
 * CONTENT-QUALITY-PIPELINE-REDESIGN (owner order 2026-12-25) — the S4
 * deterministic post-edit gates' unit battery. Every fixture is a
 * MEASURED loss class from the task's audit (the 2026-12-24 published
 * pair passed G1-G6 while carrying zero citations/numbers/tables —
 * and the historical P4 shrinkage class 1217→671/752 words).
 */
import {
  runPostEditGates,
  distinctProseNumbers,
  stripFaqSectionBody,
  stripLinkUrls,
  findRepeatedShingles,
  compareLanguageParity,
  POLISH_NET_WORD_FLOOR_RATIO,
} from "@/lib/blog-post-edit-gates";

const DRAFT = `إعادة تشكيل الجسم تحتاج عجزًا معتدلًا. لمتدرب وزنه 80 كغ عند ثبات 2,700 سعرة: أيام التدريب عند 2,700 سعرة بـ160 غ بروتين و320 غ كربوهيدرات ونحو 85 غ دهون، وأيام الراحة أقل بـ15% عند نحو 2,300 سعرة، والبروتين 2.0 غ/كغ يوميًا — تفاصيل في [إرشادات WHO](https://www.who.int/news-room/fact-sheets/detail/healthy-diet).

## الخطوة الأولى: كيف تحسب السعرات

ابدأ من معادلة ميفلين-سانت جيور، وطبّق معامل نشاط يطابق أسبوعك. زن نفسك يوميًا وتصرف بناء على متوسط السبعة أيام فقط.

## الخطوة الثانية: البروتين والتمارين

وزّع 124 غ بروتين على أربع وجبات، والتزم بالتحميل التدريجي ثلاث جلسات أسبوعيًا.

## الأسئلة الشائعة

**كم بروتينًا أحتاج؟**
نحو 1.6-2.2 غ لكل كيلوغرام يوميًا.
`;

/** A legitimate POLISH of DRAFT: language-only edits, everything kept. */
const POLISHED = DRAFT.replace(
  "إعادة تشكيل الجسم تحتاج عجزًا معتدلًا.",
  "إعادة تشكيل الجسم تعمل بعجز معتدل ومضبوط.",
).replace("ابدأ من معادلة ميفلين-سانت جيور، وطبّق", "قدّر ثباتك بمعادلة ميفلين-سانت جيور ثم طبّق");

describe("S4 — the pure helpers", () => {
  it("stripLinkUrls keeps anchors and drops URL digits", () => {
    const out = stripLinkUrls("راجع [إرشادات WHO](https://www.who.int/x/12345) الآن");
    expect(out).toContain("[إرشادات WHO]()");
    expect(out).not.toContain("12345");
  });

  it("stripFaqSectionBody cuts at the FAQ heading (AR + EN)", () => {
    const ar = stripFaqSectionBody("## المتن\n\nنص.\n\n## الأسئلة الشائعة\n\n**س؟**");
    expect(ar).not.toContain("الأسئلة");
    const en = stripFaqSectionBody("## Body\n\ntext.\n\n## FAQ\n\n**Q?**");
    expect(en).not.toContain("**Q?**");
  });

  it("distinctProseNumbers collects draft numbers, FAQ excluded", () => {
    const nums = distinctProseNumbers(DRAFT);
    expect(nums.has("2700")).toBe(true);
    expect(nums.has("160")).toBe(true);
    expect(nums.has("124")).toBe(true);
    expect(nums.has("1.6")).toBe(false); // FAQ-only number stays out
  });
});

describe("S4 — the information-preservation gates", () => {
  it("a legitimate language-only polish PASSES clean", () => {
    const r = runPostEditGates({ lang: "ar", draftMd: DRAFT, finalMd: POLISHED });
    expect(r.violations).toEqual([]);
    expect(r.metrics.finalDistinctNumbers).toBe(r.metrics.draftDistinctNumbers);
    expect(r.metrics.finalAuthorityCitations).toBe(1);
  });

  it("a number-stripping rewrite is REJECTED (information loss)", () => {
    // the worked example is summarized away — the 2026-12-24 signature
    const thinned = DRAFT.replace(
      /لمتدرب وزنه 80 كغ عند ثبات 2,700 سعرة[\s\S]*?تفاصيل في \[إرشادات WHO\]\([^)]+\)\./,
      "الأرقام التفصيلية تختلف حسب وزنك وثباتك.",
    );
    const r = runPostEditGates({ lang: "ar", draftMd: DRAFT, finalMd: thinned });
    expect(r.violations.some((v) => v.startsWith("information loss"))).toBe(true);
    expect(r.violations.some((v) => v.startsWith("citation stripping"))).toBe(true);
  });

  it("citation stripping is REJECTED even when words are kept", () => {
    const noCite = DRAFT.replace(
      "[إرشادات WHO](https://www.who.int/news-room/fact-sheets/detail/healthy-diet)",
      "إرشادات منظمة الصحة العالمية",
    );
    const r = runPostEditGates({ lang: "ar", draftMd: DRAFT, finalMd: noCite });
    expect(r.violations.some((v) => v.startsWith("citation stripping"))).toBe(true);
  });

  it("a dropped H2 section is REJECTED (structure loss)", () => {
    const dropped = DRAFT.replace(
      "## الخطوة الثانية: البروتين والتمارين\n\nوزّع 124 غ بروتين على أربع وجبات، والتزم بالتحميل التدريجي ثلاث جلسات أسبوعيًا.",
      "",
    );
    const r = runPostEditGates({ lang: "ar", draftMd: DRAFT, finalMd: dropped });
    expect(r.violations.some((v) => v.startsWith("structure loss"))).toBe(true);
  });

  it("over-abbreviation is REJECTED below the 85% net floor (the 1217→671 class)", () => {
    const section = "نصيحة عملية مفيدة قابلة للتطبيق فورًا. ".repeat(60);
    const draft = `## القسم\n\n${section}`;
    const condensed = `## القسم\n\n${section.slice(0, Math.floor(section.length * 0.4))}`;
    const r = runPostEditGates({ lang: "ar", draftMd: draft, finalMd: condensed });
    expect(r.violations.some((v) => v.startsWith("over-abbreviation"))).toBe(true);
    expect(POLISH_NET_WORD_FLOOR_RATIO).toBe(0.85);
  });

  it("number-density collapse is REJECTED even at a healthy word count", () => {
    const dense = `## أرقام\n\n` + Array.from({ length: 12 }, (_, i) => `الهدف ${1000 + i * 137} سعرة والبروتين ${150 + i} غ.`).join("\n\n");
    const vague = dense.replace(/الهدف [\d,]+ سعرة والبروتين \d+ غ\./g, "الأرقام تختلف حسب حالتك.");
    const r = runPostEditGates({ lang: "ar", draftMd: dense, finalMd: vague });
    expect(r.violations.some((v) => v.startsWith("number-density collapse"))).toBe(true);
  });

  it("an outline heading missing from the final is REJECTED (ART-15 reuse)", () => {
    const r = runPostEditGates({
      lang: "ar",
      draftMd: DRAFT,
      finalMd: POLISHED,
      outlineHeadings: ["الخطوة الأولى: كيف تحسب السعرات", "الخطوة الثالثة: غير موجودة"],
    });
    expect(r.violations.some((v) => v.includes("outline section heading"))).toBe(true);
  });
});

describe("S4 — the repetition gate", () => {
  it("findRepeatedShingles catches an 8-gram repeated 4+ times", () => {
    const padded = ("اشرب الماء قبل التمرين وبعده بكثافة " + "x ".repeat(2)).repeat(5);
    expect(findRepeatedShingles(padded).length).toBeGreaterThan(0);
  });

  it("normal prose never trips the repetition ceiling", () => {
    expect(findRepeatedShingles(DRAFT)).toEqual([]);
  });
});

describe("S4 — the AR/EN pair parity measurement", () => {
  it("is skipped fail-open when the twin has no final yet", () => {
    const r = compareLanguageParity({ authorityCitations: 1, h2: 6, proseWords: 1200 }, null);
    expect(r.skipped).toBe(true);
    expect(r.violations).toEqual([]);
  });

  it("advises on measured metrics without blocking mild differences", () => {
    const r = compareLanguageParity(
      { authorityCitations: 2, h2: 6, proseWords: 1200 },
      { authorityCitations: 3, h2: 7, proseWords: 1400 },
    );
    expect(r.advisory).toContain("citations 2 vs twin 3");
    expect(r.violations).toEqual([]);
  });

  it("BLOCKS the gross citation asymmetry (0 vs ≥3)", () => {
    const r = compareLanguageParity(
      { authorityCitations: 0, h2: 6, proseWords: 1200 },
      { authorityCitations: 4, h2: 6, proseWords: 1300 },
    );
    expect(r.violations.some((v) => v.includes("0 authority citations"))).toBe(true);
  });

  it("BLOCKS the gross prose asymmetry (<40%)", () => {
    const r = compareLanguageParity(
      { authorityCitations: 2, h2: 6, proseWords: 500 },
      { authorityCitations: 2, h2: 6, proseWords: 1400 },
    );
    expect(r.violations.some((v) => v.includes("under 40%"))).toBe(true);
  });
});
