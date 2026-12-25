import { describe, it, expect } from "vitest";

/**
 * AI-PROVIDERS-REPAIR-R2 canary (owner order 2026-12-21, independent-
 * review gap 1): the LIVE battery's T4 measures THE PRODUCTION P4
 * surface — pinned here so the harness can never silently drift back to
 * a miniature lookalike:
 *
 *   - the fixture draft is production-SHAPED (P2 structure: answer-first
 *     intro, H2 sections, authority links, FAQ, conclusion) and the
 *     composed request lands INSIDE the registry's measured blog:review
 *     est window (10400-11100 tokens = prompt/4 + 6400 max_tokens + 800
 *     reserve — the exact arithmetic of the engine's Groq TPM guard);
 *   - the prompt IS the production contract (composed by the SAME
 *     builder blog-pipeline composes — the D-2 canary pins byte-identity
 *     of the builder itself): the LENGTH CONTRACT, the 10-instruction
 *     editorial law, the strict-JSON {articleMd,…} schema;
 *   - the evaluator is HONEST: a compliant review passes; a truncated
 *     draw (finish≠stop), a broken-JSON body, a shrunken article (below
 *     the draft's words), a renamed H2, and a missing/undersized FAQ
 *     each FAIL with a named reason — a model is never credited a P4
 *     pass on any of those classes (owner law: «لا تعلن نجاح P4 قبل
 *     إثباته بحمولة إنتاجية مماثلة»).
 */

import {
  buildP4ReviewPrompt,
  buildP4BatteryDraft,
  P4_BATTERY_DRAFT_CANDIDATES,
  P4_BATTERY_DRAFT_SECTIONS,
  P4_BATTERY_DRAFT_TITLE,
  P4_BATTERY_SHAPE,
  p4BatteryShapeOk,
  p4ChainEstimateTokens,
  evaluateP4ReviewBatteryOutput,
  countFaqQuestions,
  countWords,
  draftH2Headings,
} from "../blog-p4-review-contract";

const DRAFT = buildP4BatteryDraft();
const PROMPT = buildP4ReviewPrompt({
  lang: "en",
  draftMd: DRAFT,
  title: P4_BATTERY_DRAFT_TITLE,
  sections: [...P4_BATTERY_DRAFT_SECTIONS],
  internalCandidates: [...P4_BATTERY_DRAFT_CANDIDATES],
});

/** A compliant review answer: the draft's structure preserved, the
 *  length contract honored (the depth paragraph deepens without touching
 *  structure or facts), the strict-JSON wrapper. */
const compliantArticle = `${DRAFT}

An extra depth paragraph to honor the length contract the honest way: lifters who pair the standard dose with a logged program see the clearest signal within the first training block, and the FAQ below answers the dosing questions coaches hear most often in the gym about daily creatine intake.`;
const compliantJson = JSON.stringify({
  articleMd: compliantArticle,
  changesSummary: ["proofread"],
  keywordCoverage: "good",
  factCheckNotes: "kept the evidenced ranges",
  internalLinks: [{ slug: "protein-intake-guide", anchorText: "daily protein guide" }],
  externalLinks: [
    { url: "https://www.ncbi.nlm.nih.gov/pmc/articles/PMC5753984/", anchorText: "International Society of Sports Nutrition" },
  ],
});

describe("AI-PROVIDERS-REPAIR-R2 — the production-shaped T4 battery payload", () => {
  it("the composed request lands INSIDE the registry's measured blog:review est window (10.4k-11.3k post-redesign) at the production output limit", () => {
    expect(P4_BATTERY_SHAPE.maxTokens).toBe(6_400); // the registry policy
    const est = p4ChainEstimateTokens(PROMPT.length, P4_BATTERY_SHAPE.maxTokens);
    expect(est).toBeGreaterThanOrEqual(P4_BATTERY_SHAPE.estMinTokens);
    expect(est).toBeLessThanOrEqual(P4_BATTERY_SHAPE.estMaxTokens);
    expect(p4BatteryShapeOk(PROMPT)).toBe(true);
    // the guard arithmetic mirror: chars/4 + max_tokens + 800.
    expect(p4ChainEstimateTokens(28_800, 6_400)).toBe(14_400); // 7200 + 6400 + 800
  });

  it("the draft is production-SHAPED (P2 structure): ~1.1k words, H2 sections, a 4-7 question FAQ, authority links, real numbers", () => {
    const words = countWords(DRAFT);
    expect(words).toBeGreaterThanOrEqual(1_000);
    expect(words).toBeLessThanOrEqual(1_200);
    const headings = draftH2Headings(DRAFT);
    expect(headings.length).toBeGreaterThanOrEqual(7); // sections + FAQ + conclusion
    expect(headings).toContain("FAQ");
    const faq = countFaqQuestions(DRAFT);
    expect(faq).not.toBeNull();
    expect(faq!).toBeGreaterThanOrEqual(4);
    expect(faq!).toBeLessThanOrEqual(7);
    // authority + internal links ride the draft (P2 output shape).
    expect(DRAFT).toMatch(/\]\(https:\/\/www\.ncbi\.nlm\.nih\.gov\//);
    expect(DRAFT).toMatch(/\]\(\/blog\/[a-z0-9-]+\)/);
  });

  it("the prompt IS the production contract (composed by the SAME builder blog-pipeline composes)", () => {
    // CONTENT-QUALITY-PIPELINE-REDESIGN (2026-12-25): the review is the
    // FINAL POLISH PASS — the polish-only scope's own phrasing is pinned
    // (the old FINAL QUALITY REVIEW / LENGTH CONTRACT wording is GONE by
    // redesign; the substance protections moved to the SUBSTANCE
    // CONTRACT + the deterministic S4 gates).
    expect(PROMPT).toContain("You are a senior editor doing the FINAL POLISH PASS");
    expect(PROMPT).toContain("SUBSTANCE CONTRACT: the draft below is ~");
    expect(PROMPT).toContain("every fact, number, worked example, calculation, table and citation in it SURVIVES this pass");
    expect(PROMPT).toContain("NEVER manufacture length with filler");
    expect(PROMPT).toContain("POLISH-ONLY CONTRACT");
    expect(PROMPT).toContain("Return STRICT JSON only");
    expect(PROMPT).toContain('"articleMd": "full final article markdown"');
    expect(PROMPT).toContain("EXISTING SITE POSTS you may internally link to");
    expect(PROMPT).toContain(P4_BATTERY_DRAFT_CANDIDATES[0].slug);
    // the production 6400-token window is stated nowhere as a smaller
    // number — the harness asks at the REAL output limit.
    expect(P4_BATTERY_SHAPE.maxTokens).toBe(6_400);
  });
});

describe("AI-PROVIDERS-REPAIR-R2 — the honest T4 evaluator verdicts", () => {
  it("a compliant review PASSES: completed (finish=stop), strict-JSON parsed, length contract, structure, FAQ", () => {
    const v = evaluateP4ReviewBatteryOutput(compliantJson, "STOP", DRAFT);
    expect(v.verdict).toBe("pass");
    expect(v.failReasons).toEqual([]);
    expect(v.finishStop).toBe(true);
    expect(v.jsonParsed).toBe(true);
    expect(v.lengthContractMet).toBe(true);
    expect(v.headingsKept).toBe(v.headingsTotal);
    expect(v.faqQuestions).toBeGreaterThanOrEqual(4);
  });

  it("a fenced-but-valid JSON body still parses (the tolerant rung) — case-insensitive STOP passes (Gemini native)", () => {
    const fenced = "```json\n" + compliantJson + "\n```";
    const v = evaluateP4ReviewBatteryOutput(fenced, "stop", DRAFT);
    expect(v.verdict).toBe("pass");
  });

  it("a TRUNCATED draw (finish=length) FAILS — a length-burn is not a completed review", () => {
    const v = evaluateP4ReviewBatteryOutput(compliantJson, "length", DRAFT);
    expect(v.verdict).toBe("fail");
    expect(v.failReasons.join(" ")).toMatch(/finish=length/);
  });

  it("a broken-JSON / plain-markdown body FAILS the strict contract — no articleMd, no pass", () => {
    const prose = evaluateP4ReviewBatteryOutput(compliantArticle, "stop", DRAFT);
    expect(prose.verdict).toBe("fail");
    expect(prose.failReasons.join(" ")).toMatch(/strict-JSON contract violated/);
    const junk = evaluateP4ReviewBatteryOutput("PONG prose answer", "stop", DRAFT);
    expect(junk.verdict).toBe("fail");
    expect(junk.failReasons.join(" ")).toMatch(/strict-JSON contract violated/);
  });

  it("a SHRUNKEN article FAILS the length contract (the prompt's own NEVER-shorter law)", () => {
    const shrunken = JSON.stringify({ articleMd: "## Section\n\na much shorter article" });
    const v = evaluateP4ReviewBatteryOutput(shrunken, "stop", DRAFT);
    expect(v.verdict).toBe("fail");
    expect(v.failReasons.join(" ")).toMatch(/length contract violated/);
  });

  it("a RENAMED H2 FAILS structure preservation (instruction 10: keep all ## section structure)", () => {
    const renamed = DRAFT.replace(
      "## The Standard Dose: What the Research Supports",
      "## The Standard Dose: What Science Says",
    );
    const v = evaluateP4ReviewBatteryOutput(
      JSON.stringify({ articleMd: renamed + "\n\n" + "depth ".repeat(30) }),
      "stop",
      DRAFT,
    );
    expect(v.verdict).toBe("fail");
    expect(v.failReasons.join(" ")).toMatch(/structure violated/);
  });

  it("a MISSING / undersized FAQ FAILS the FAQ contract (4-7 questions)", () => {
    const noFaq = DRAFT.split("## FAQ")[0] + "## FAQ\n\n**One question only?**\nYes.";
    const v = evaluateP4ReviewBatteryOutput(
      JSON.stringify({ articleMd: noFaq + "\n\n" + "depth ".repeat(40) }),
      "stop",
      DRAFT,
    );
    expect(v.verdict).toBe("fail");
    expect(v.failReasons.join(" ")).toMatch(/FAQ contract violated/);
  });

  it("an EMPTY answer FAILS honestly (never a pass on nothing)", () => {
    const v = evaluateP4ReviewBatteryOutput("", "stop", DRAFT);
    expect(v.verdict).toBe("fail");
    expect(v.failReasons.length).toBeGreaterThan(0);
  });
});
