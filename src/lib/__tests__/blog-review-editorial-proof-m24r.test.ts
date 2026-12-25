import { describe, it, expect, vi, beforeEach } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * SITE-REVIEW M2-4-REVIEW canary — the remaining technical-review
 * feedback on M2-4 (owner order 2026-12-18 «معالجة الملاحظات التقنية
 * المتبقية من مراجعة M2-4»), the EDITORIAL-PROOF half.
 *
 * THE REVIEW FINDING this file closes: M2-4's raw-markdown wrap
 * accepted a draw on SHAPE alone (≥2 "## " headings + ≥ the shared
 * 1000-word floor over the whole text). That proves NOTHING about the
 * editorial review requirements actually being executed: a 1000-word
 * blob with no FAQ section, zero authority links, FAQ words padding
 * the body floor, or a dropped outline section was silently accepted
 * as a "completed review" — carrying NO review metadata — and only
 * died later at P5, after the images + P5 + repair cost was burned.
 * The exact pre-hardening acceptance is pinned as a REFUSAL in the
 * M2-4 canary ("pass 3 HARDENING").
 *
 * THE LAW THIS FILE PINS:
 *   1. rawMarkdownEditorialViolations — the wrap's DETERMINISTIC
 *      EDITORIAL PROOF, reusing the P5 battery's OWN gate functions
 *      (runP5QualityGates G2-G6 + ART-15, the ART-4 FAQ-split prose
 *      floor, filterFaqsByRelevance + the AR FAQ Latin gate, the AR
 *      Latin/dialect publish gates): every violation class refuses the
 *      wrap; a gate-clean article (EN and AR) passes with ZERO
 *      violations and is the only raw shape that may be wrapped.
 *   2. The proof measures the SAME surfaces P5 measures — the FAQ
 *      relevance hint is built EXACTLY like p5-publish's
 *      (`${outline.title} ${focus_keyword}`), and the P4 route passes
 *      the queue row's focus keyword through (parity pins).
 *   3. The wrap path via reviewAndEnhance: an unproven draw is refused
 *      → the ONE re-call's directive NAMES the measured violations →
 *      a second unproven draw is refused again → the honest legacy
 *      error (the chain never accepts an unproven article), while a
 *      GATE-CLEAN AR draw is wrapped at the first call.
 *   4. No gate, floor, or threshold is touched anywhere: the proof
 *      REUSES P5's own functions with P5's own values (source pins).
 *
 * The real-engine provider-switch / cooldown / retry proofs live in
 * the companion canary blog-review-provider-switch-m24r.test.ts.
 */

// ── the AI chain boundary (the m24 pattern: REAL tolerant parseJSON
// kept via importOriginal; draws scripted through __state). ─────────
vi.mock("@/lib/ai-provider", async (importOriginal) => {
  const orig = await importOriginal<typeof import("@/lib/ai-provider")>();
  const captured: string[] = [];
  const state = { firstText: "", retryText: "" };
  return {
    ...orig,
    __captured: captured,
    __state: state,
    callFreeAIFallbackChain: vi.fn(async (prompt: string) => {
      captured.push(prompt);
      if (prompt.includes("JSON CONTRACT REPAIR")) {
        return { text: state.retryText, model: "retry-model", provider: "retryprov" };
      }
      return { text: state.firstText, model: "first-model", provider: "firstprov" };
    }),
  };
});

vi.mock("@/lib/ai-provider-cooldown", () => ({
  markCooldown: vi.fn(),
}));

import {
  BLOG_EXECUTION_WORD_FLOOR,
  REVIEW_JSON_REPAIR_DIRECTIVE,
  rawMarkdownEditorialViolations,
  recoverReviewPayload,
  reviewAndEnhance,
  type OutlinePlan,
  type ReviewEditorialContext,
} from "@/lib/blog-pipeline";
import { markCooldown } from "@/lib/ai-provider-cooldown";
import * as aiProvider from "@/lib/ai-provider";

const state = (aiProvider as unknown as { __state: { firstText: string; retryText: string } }).__state;
const captured = (aiProvider as unknown as { __captured: string[] }).__captured;

const read = (rel: string): string => readFileSync(join(process.cwd(), rel), "utf8");

const filler = (n: number) => Array.from({ length: n }, (_, i) => `t${i}`).join(" ");

// ── EN fixtures ────────────────────────────────────────────────────

const EN_OUTLINE: OutlinePlan = {
  title: "How to Recover After a Marathon",
  subtitle: "a complete recovery guide",
  metaDescription: "Recovery steps for the two weeks after a marathon.",
  slugBase: "marathon-recovery",
  sections: ["Why recovery matters", "The first 48 hours", "Week one", "Week two", "Returning to training"],
  lsiKeywords: ["marathon recovery"],
  imagePlan: [],
};

const EN_EDITORIAL: ReviewEditorialContext = {
  lang: "en",
  relevanceHint: EN_OUTLINE.title,
  outlineHeadings: EN_OUTLINE.sections,
};

/** A GATE-CLEAN EN raw article (see the m24 canary for the rationale):
 * five outline H2 sections, ~1050 BODY-PROSE words (FAQ excluded), one
 * WHO authority link on a grammatical anchor, four on-topic FAQs. */
const enGateClean = (opts?: {
  dropAuthorityLink?: boolean;
  dropFaqSection?: boolean;
  offTopicFaqs?: boolean;
  thinBodyWithFatFaq?: boolean;
  onlyThreeSections?: boolean;
  renameOneHeading?: boolean;
  keywordListAnchor?: boolean;
  quotedSearchPhrase?: boolean;
}): string => {
  const para = (n: number, seed: number) =>
    Array.from({ length: n }, (_, i) => `recovery word ${seed + i} marathon rebuild patience`).join(" ");
  const titles = opts?.onlyThreeSections
    ? EN_OUTLINE.sections.slice(0, 3)
    : EN_OUTLINE.sections;
  const sections = titles
    .map((title, idx) => `## ${opts?.renameOneHeading && idx === 0 ? "Why rest and repair matter" : title}\n\n${para(opts?.thinBodyWithFatFaq ? 20 : 36, idx * 100)}\n\n${para(opts?.thinBodyWithFatFaq ? 8 : 36, idx * 100 + 36)}`)
    .join("\n\n");
  let body = sections;
  if (!opts?.dropAuthorityLink) {
    body = body.replace(
      "recovery word 1 marathon",
      "proper [healthy diet guidance](https://www.who.int/news-room/fact-sheets/detail/healthy-diet) supports recovery word 1 marathon",
    );
  }
  if (opts?.keywordListAnchor) {
    body += `\n\nSee also [marathon recovery training nutrition guide](/blog/marathon-guide).`;
  }
  if (opts?.quotedSearchPhrase) {
    body += `\n\nRunners often search "how to recover after a marathon fast" before race day.`;
  }
  if (opts?.dropFaqSection) return body;
  const faq = (q: string) => `**${q}**\n\n${opts?.offTopicFaqs
    ? "Gardening tomatoes basil harvest sunlight soil water compost patio balcony summer."
    : `Marathon runners recover better when they sleep well and refuel; patience helps every marathon recovery.`}`;
  const questions = opts?.offTopicFaqs
    ? [
        "Which tomatoes grow best on a balcony?",
        "How often should houseplants be watered?",
        "What soil suits basil in summer?",
        "When is the best harvest month for herbs?",
      ]
    : [
        "How long does marathon recovery take?",
        "What should runners eat to recover after a marathon?",
        "Is light exercise safe during marathon recovery?",
        "When can speed work return after marathon recovery?",
      ];
  const faqSection = `## Frequently Asked Questions\n\n${questions.map(faq).join("\n\n")}`;
  if (opts?.thinBodyWithFatFaq) {
    // a FAT FAQ block whose words push the WHOLE text past the 1000
    // floor while the BODY prose stays well under it (the ART-4 hole).
    // The fat answers stay on-topic (marathon + recover) so ONLY the
    // prose-floor violation fires — the fixture isolates ART-4.
    const fatAnswer = Array.from({ length: 90 }, (_, i) => `marathon runners recover detail ${i}`).join(" ");
    const fat = `## Frequently Asked Questions\n\n**How long does marathon recovery take?**\n\n${fatAnswer}\n\n**What should runners eat to recover after a marathon?**\n\n${fatAnswer}\n\n**Is light exercise safe during marathon recovery?**\n\n${fatAnswer}\n\n**When can speed work return after marathon recovery?**\n\n${fatAnswer}`;
    return `${body}\n\n${fat}`;
  }
  return `${body}\n\n${faqSection}`;
};

// ── AR fixtures (MSA-clean, Latin-free by construction) ────────────

const AR_OUTLINE: OutlinePlan = {
  title: "التغذية قبل التمرين",
  subtitle: "دليل عملي شامل",
  metaDescription: "كيف تنظم وجباتك قبل التمرين لأفضل أداء.",
  slugBase: "nutrition-before-training",
  sections: [
    "أهمية التغذية قبل التمرين",
    "الوجبة المثالية قبل التمرين",
    "التوقيت الصحيح للتغذية",
    "أخطاء شائعة في التغذية",
    "خطة عملية للأسبوع",
  ],
  lsiKeywords: ["التغذية قبل التمرين"],
  imagePlan: [],
};

const AR_EDITORIAL: ReviewEditorialContext = {
  lang: "ar",
  relevanceHint: AR_OUTLINE.title,
  outlineHeadings: AR_OUTLINE.sections,
};

/** ~n Arabic prose words of clean MSA (no dialect markers, no Latin). */
const arProse = (n: number) =>
  Array.from({ length: Math.ceil(n / 12) }, (_, i) =>
    `يحتاج العدّاء رقم ${i + 1} إلى وجبة غنية بالكربوهيدرات قبل التمرين لتحسين الأداء والتعافي بعد المجهود.`,
  ).join(" ");

/** A GATE-CLEAN AR raw article: five outline H2 sections, ≥1000 body
 * prose words, one WHO authority link on an Arabic anchor, four
 * on-topic MSA FAQs. */
const arGateClean = (opts?: { latinToken?: boolean; dialectWord?: boolean }): string => {
  const section = (title: string) => `## ${title}\n\n${arProse(220)}`;
  const sections = AR_OUTLINE.sections.map(section).join("\n\n");
  let body = sections.replace(
    "يحتاج العدّاء رقم 1",
    "تحتاج [إرشادات التغذية الصحية](https://www.who.int/news-room/fact-sheets/detail/healthy-diet) إلى اهتمام العدّاء رقم 1",
  );
  if (opts?.latinToken) {
    body = body.replace(
      "وجبة غنية بالكربوهيدرات",
      "وجبة غنية بالكربوهيدرات وبروتين protein إضافي",
    );
  }
  if (opts?.dialectWord) {
    body = body.replace(
      "لتحسين الأداء والتعافي",
      "لأن الجسم يحتاج كتير من السوائل ولتحسين الأداء والتعافي",
    );
  }
  const faqs = [
    "ما أهمية التغذية قبل التمرين؟",
    "متى يجب تناول وجبة التغذية قبل التمرين؟",
    "هل التغذية قبل التمرين تختلف حسب نوع التدريب؟",
    "ما أفضل مصادر التغذية قبل التمرين للمبتدئين؟",
  ]
    .map((q) => `**${q}**\n\n${`تساعد التغذية قبل التمرين على تحسين الأداء وتقليل الإجهاد أثناء التمرين.`}`)
    .join("\n\n");
  return `${body}\n\n## الأسئلة الشائعة\n\n${faqs}`;
};

beforeEach(() => {
  state.firstText = "";
  state.retryText = "";
  captured.length = 0;
  vi.clearAllMocks();
});

// ─────────────────────────────────────────────────────────────────
// 1 · the editorial proof battery — every violation class refuses
// ─────────────────────────────────────────────────────────────────

describe("M2-4-REVIEW · rawMarkdownEditorialViolations (the deterministic proof)", () => {
  it("a GATE-CLEAN EN article proves EVERY requirement — zero violations (the only wrappable shape)", () => {
    const md = enGateClean();
    expect(countProseBody(md)).toBeGreaterThanOrEqual(BLOG_EXECUTION_WORD_FLOOR);
    expect(rawMarkdownEditorialViolations({ ...EN_EDITORIAL, md })).toEqual([]);
  });

  it("a GATE-CLEAN AR article (MSA, Latin-free, on-topic FAQs) proves every requirement — zero violations", () => {
    const md = arGateClean();
    expect(rawMarkdownEditorialViolations({ ...AR_EDITORIAL, md })).toEqual([]);
  });

  it("G3: no FAQ section at all is a violation (the wrap cannot invent the section)", () => {
    const v = rawMarkdownEditorialViolations({ ...EN_EDITORIAL, md: enGateClean({ dropFaqSection: true }) });
    expect(v.some((x) => x.includes("FAQ count 0 outside the 4-7 range"))).toBe(true);
  });

  it("G3: off-topic FAQs are all relevance-dropped → the count fails exactly like at P5 (the P2/M2-2 law measured at the wrap now)", () => {
    const v = rawMarkdownEditorialViolations({ ...EN_EDITORIAL, md: enGateClean({ offTopicFaqs: true }) });
    expect(v.some((x) => x.includes("FAQ count 0 outside the 4-7 range"))).toBe(true);
  });

  it("G4: zero external authority links is a violation (the YMYL E-E-A-T floor)", () => {
    const v = rawMarkdownEditorialViolations({ ...EN_EDITORIAL, md: enGateClean({ dropAuthorityLink: true }) });
    expect(v.some((x) => x.includes("no external authority link"))).toBe(true);
  });

  it("G2: fewer than five H2 body sections is a violation", () => {
    const v = rawMarkdownEditorialViolations({
      ...EN_EDITORIAL,
      outlineHeadings: EN_OUTLINE.sections.slice(0, 3),
      md: enGateClean({ onlyThreeSections: true }),
    });
    expect(v.some((x) => x.includes("H2 sections (< 5 floor)"))).toBe(true);
  });

  it("ART-4: a thin body padded past the WHOLE-text floor by a fat FAQ block is a violation — the proof measures BODY PROSE (FAQ excluded), exactly like P5", () => {
    const md = enGateClean({ thinBodyWithFatFaq: true });
    // the pre-hardening structural guard PASSED this exact text…
    expect(md.split(/\s+/).filter(Boolean).length).toBeGreaterThanOrEqual(BLOG_EXECUTION_WORD_FLOOR);
    // …but the proof measures the FAQ-stripped body prose and refuses.
    const v = rawMarkdownEditorialViolations({ ...EN_EDITORIAL, md });
    expect(v.some((x) => x.includes("body prose") && x.includes("under the 1000-word floor"))).toBe(true);
  });

  it("ART-15: a renamed outline section is a violation (the outline commitment)", () => {
    const v = rawMarkdownEditorialViolations({ ...EN_EDITORIAL, md: enGateClean({ renameOneHeading: true }) });
    expect(v.some((x) => x.includes("outline section heading(s) missing"))).toBe(true);
  });

  it("G5: a raw keyword-list anchor is a violation (the anchor grammar law)", () => {
    const v = rawMarkdownEditorialViolations({ ...EN_EDITORIAL, md: enGateClean({ keywordListAnchor: true }) });
    expect(v.some((x) => x.includes("ungrammatical keyword-list anchor"))).toBe(true);
  });

  it("G6: a quoted long-tail search phrase pasted into prose is a violation", () => {
    const v = rawMarkdownEditorialViolations({ ...EN_EDITORIAL, md: enGateClean({ quotedSearchPhrase: true }) });
    expect(v.some((x) => x.includes("quoted search phrase"))).toBe(true);
  });

  it("AR Latin gate: a bare Latin token in the AR body is a violation (URLs stripped, anchor text scanned — only PROSE tokens count)", () => {
    const v = rawMarkdownEditorialViolations({ ...AR_EDITORIAL, md: arGateClean({ latinToken: true }) });
    expect(v.some((x) => x.includes("latin contamination in body"))).toBe(true);
  });

  it("AR dialect gate: a strong dialect marker in the AR body is a violation (the MSA publish law)", () => {
    const v = rawMarkdownEditorialViolations({ ...AR_EDITORIAL, md: arGateClean({ dialectWord: true }) });
    expect(v.some((x) => x.includes("dialect contamination in body"))).toBe(true);
  });

  it("the proof refuses EVERY failing shape at the WRAP level too (recoverReviewPayload returns null — the review's finding closed at the exact entry point)", () => {
    const failing: Array<[string, string]> = [
      ["no FAQ", enGateClean({ dropFaqSection: true })],
      ["off-topic FAQs", enGateClean({ offTopicFaqs: true })],
      ["zero authority", enGateClean({ dropAuthorityLink: true })],
      ["keyword-list anchor", enGateClean({ keywordListAnchor: true })],
      ["quoted search phrase", enGateClean({ quotedSearchPhrase: true })],
      ["AR Latin token", arGateClean({ latinToken: true })],
      ["AR dialect word", arGateClean({ dialectWord: true })],
    ];
    for (const [name, md] of failing) {
      expect(recoverReviewPayload(md, BLOG_EXECUTION_WORD_FLOOR, name === "AR Latin token" || name === "AR dialect word" ? AR_EDITORIAL : EN_EDITORIAL), `case: ${name}`).toBeNull();
    }
  });
});

/** Count BODY prose words the way the proof does (FAQ split out). */
function countProseBody(md: string): number {
  // splitFaqSection is not exported; the proof's own verdict is the
  // authority — this helper only sanity-checks the fixture size by
  // counting the pre-FAQ block.
  const idx = md.indexOf("## Frequently Asked Questions");
  const body = idx >= 0 ? md.slice(0, idx) : md;
  return body.split(/\s+/).filter(Boolean).length;
}

// ─────────────────────────────────────────────────────────────────
// 2 · the wrap path via reviewAndEnhance — refuse → direct → accept
// ─────────────────────────────────────────────────────────────────

describe("M2-4-REVIEW · reviewAndEnhance (unproven draws never pass as reviews)", () => {
  it("a GATE-CLEAN AR raw draw is wrapped and accepted at the FIRST call (the salvage survives the hardening for honest articles)", async () => {
    state.firstText = arGateClean();
    const out = await reviewAndEnhance("ar", filler(1201), AR_OUTLINE, []);
    expect(captured).toHaveLength(1);
    expect(out.source).toBe("firstprov:first-model");
    expect(out.markdown).toContain("## خطة عملية للأسبوع");
    expect(out.markdown).toContain("## الأسئلة الشائعة");
    expect(out.report.changesSummary).toEqual([]);
    expect(out.report.keywordCoverage).toBe("partial");
    expect(markCooldown).not.toHaveBeenCalled();
  });

  it("unproven → re-call → STILL unproven → the honest legacy error: the chain NEVER accepts an unproven article (both providers quality-marked)", async () => {
    state.firstText = enGateClean({ dropAuthorityLink: true });
    state.retryText = enGateClean({ dropFaqSection: true });
    await expect(reviewAndEnhance("en", filler(1201), EN_OUTLINE, [])).rejects.toThrow(
      "P4 en: invalid review JSON from firstprov:first-model",
    );
    expect(captured).toHaveLength(2);
    // the re-call directive names the FIRST draw's measured violations.
    expect(captured[1].startsWith(REVIEW_JSON_REPAIR_DIRECTIVE)).toBe(true);
    expect(captured[1]).toContain("EDITORIAL PROOF FAILED");
    expect(captured[1]).toContain("no external authority link");
    expect(markCooldown).toHaveBeenCalledWith(
      "chain:firstprov",
      "quality: unparseable review JSON from firstprov/first-model (P4 review contract)",
    );
    expect(markCooldown).toHaveBeenCalledWith(
      "chain:retryprov",
      "quality: unparseable review JSON from retryprov/retry-model (P4 review contract)",
    );
  });

  it("the focus keyword WIDENS the relevance hint exactly like P5's — FAQs sharing the FOCUS (not the title) pass the proof only when the route passes the keyword", async () => {
    // title "How to Recover After a Marathon" → hint words {recover,
    // marathon}; the focus keyword "race nutrition" adds {race, nutrition}.
    // FAQ Q+A shares marathon+nutrition with the focus-augmented hint,
    // but only "marathon" with the bare title (1 < 2 → dropped).
    const para = (n: number, seed: number) =>
      Array.from({ length: n }, (_, i) => `recovery word ${seed + i} marathon rebuild patience`).join(" ");
    const sections = EN_OUTLINE.sections
      .map((title, idx) => `## ${title}\n\n${para(36, idx * 100)}\n\n${para(36, idx * 100 + 36)}`)
      .join("\n\n");
    const withAuthority = sections.replace(
      "recovery word 1 marathon",
      "proper [healthy diet guidance](https://www.who.int/news-room/fact-sheets/detail/healthy-diet) supports recovery word 1 marathon",
    );
    const faq = `## Frequently Asked Questions

**What race nutrition plan helps a marathon week?**

Carbohydrate loading and race nutrition timing are studied widely for marathon events.

**Which nutrition mistakes hurt race day performance?**

Poor race nutrition and skipped breakfast often hurt marathon pacing early.

**Is race nutrition different for trail marathon events?**

Trail race nutrition needs extra electrolytes during the marathon effort.

**How does nutrition timing affect the marathon taper?**

Careful race nutrition keeps glycogen full through the marathon taper.`;
    const md = `${withAuthority}\n\n${faq}`;
    // without the focus keyword: every FAQ is relevance-dropped → G3
    // violation → the wrap refuses (falls to the re-call).
    state.firstText = md;
    state.retryText = "";
    await expect(reviewAndEnhance("en", filler(1201), EN_OUTLINE, [])).rejects.toThrow(
      "P4 en: invalid review JSON from firstprov:first-model",
    );
    // with the queue row's focus keyword (the P4 route's new pass):
    // the hint matches P5's, the FAQs survive, the proof passes, the
    // wrap accepts at the FIRST call.
    state.firstText = md;
    state.retryText = "";
    captured.length = 0;
    vi.clearAllMocks();
    const out = await reviewAndEnhance("en", filler(1201), EN_OUTLINE, [], undefined, "race nutrition");
    expect(captured).toHaveLength(1);
    expect(out.markdown).toContain("## Frequently Asked Questions");
    expect(markCooldown).not.toHaveBeenCalled();
  });
});

// ─────────────────────────────────────────────────────────────────
// 3 · source pins — P5 parity + gates untouched (no fork, no new law)
// ─────────────────────────────────────────────────────────────────

describe("M2-4-REVIEW · source pins (P5 parity · proof reuses P5's own battery)", () => {
  const PIPE = read("src/lib/blog-pipeline.ts");
  const P5 = read("src/app/api/cron/blog/p5-publish/route.ts");
  const P4ROUTE = read("src/app/api/cron/blog/p4-review/route.ts");

  it("the proof's relevance hint is built EXACTLY like p5-publish's (line-for-line parity: outline title + the row's focus keyword)", () => {
    expect(P5).toContain('const relevanceHint = `${outline.title} ${qi.focus_keyword ?? ""}`');
    expect(PIPE).toContain('relevanceHint: `${outline.title} ${focusKeyword ?? ""}`');
  });

  it("the P4 route passes the queue row's focus keyword through (the hint cannot drift from P5's)", () => {
    // CONTENT-QUALITY-REPAIR-FIRST (2026-12-25): the call now carries
    // TWO channels — the B1 repair note (exactly the P5 note, verbatim,
    // absent on normal runs) and the deterministic S1/S2 findings on
    // their own honest channel — the focus keyword still rides as the
    // 6th arg, exactly one call site.
    expect(P4ROUTE).toContain(
      "repairDiagnostics?.trim() || undefined,\n      qi.focus_keyword,\n      // REPAIR-FIRST channel: the S1/S2 deterministic findings.\n      deterministicNotes,",
    );
  });

  it("the proof rides P5's OWN battery function — no fork, no re-implemented gate, no new threshold constant", () => {
    expect(PIPE).toContain("...runP5QualityGates({");
    // the proof's floor value is the shared 1000 (never a new number).
    expect(PIPE).toContain("export const BLOG_EXECUTION_WORD_FLOOR = 1000");
    expect(P5).toContain("const P5_WORD_FLOOR = 1000");
    // P5's own battery is untouched by this frame (the measure site).
    expect(P5).toContain("const gateViolations = runP5QualityGates({");
  });

  it("the editorial proof is REQUIRED at the wrap (a future parse site cannot wrap without it by construction)", () => {
    expect(PIPE).toContain("editorial: ReviewEditorialContext,");
    expect(PIPE).toContain("violations.length === 0");
    // the proof runs INSIDE pass 3, after the structural shape guards.
    expect(PIPE).toContain("if (isRawArticleDraw(text, floorWords)) {");
  });
});
