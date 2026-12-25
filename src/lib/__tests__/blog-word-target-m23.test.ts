import { describe, it, expect, vi, beforeEach } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * SITE-REVIEW M2-3 canary (owner order 2026-12-18 «نفّذ البند التالي غير
 * المنفّذ» — implementation plan
 * docs/archive/SITE-REVIEW-IMPLEMENTATION-PLAN-2026-12-15.md, defect
 * E-02's «article too short» class).
 *
 * THE MEASURED DEFECT (independent review 2026-12-15, E-02): P5 publish
 * rejected drafts at 736-939 prose words (FAQ excluded) below the 1000
 * floor — the P5 «article too short … rerun p2-content» class. Root
 * cause: the P2 length instruction was the BARE BAND «1500-2500 words
 * TOTAL», but (a) models systematically undershoot their length
 * instruction (measured delivery ~50-65% of the ask) and (b) the band
 * counts the FAQ section while P5's floor measures BODY PROSE with the
 * FAQ section EXCLUDED (the ART-4 split) — so a draft carrying a
 * 150-300-word FAQ inside could clear P2's FAQ-inclusive floor and
 * still die at P5's body-only floor at the most expensive point.
 *
 * WHAT M2-3 SHIPPED (and this file pins):
 *   1. The GENERATION TARGET is raised above the floor with a safety
 *      margin: EDITORIAL_WORD_TARGET (single source, blog-editorial-law)
 *      names the measured surface (body prose, FAQ excluded), the
 *      UNCHANGED hard floor (1000), and the 1200+ body-prose target
 *      (floor + 200 — the SAME margin the P4 length-repair re-call
 *      already targets). P2's requirement 1 and P4's TARGET LENGTH line
 *      compose the block.
 *   2. THE FLOORS ARE UNTOUCHED (the plan's law: «الحفاظ على أرضية
 *      النشر 1000 كما هي» / «إصلاح المولّد لا إضعاف البوابة») —
 *      BLOG_EXECUTION_WORD_FLOOR stays 1000, P5_WORD_FLOOR stays 1000,
 *      P5 still measures the FAQ-stripped body, and the P2 floor still
 *      rejects short drafts at its own step. Behaviorally and
 *      source-pinned here so nobody "fixes" short-article failures by
 *      weakening a floor or re-widening the prompt's measurement.
 *
 * NO-FORK LAW (AGENTS §12.5, the editorial-law precedent): the target
 * text lives ONCE in blog-editorial-law.ts; every prompt that carries
 * it composes the block byte-exact (P2 requirement 1, P4's TARGET
 * LENGTH line) — a forked copy anywhere fails here.
 */

// ── the AI chain boundary (the editorial-law/b1 mocking pattern): the
// payload the "model" returns is ≥ the execution floor so each builder
// completes in ONE call; the PROMPT is what these tests assert.
vi.mock("@/lib/ai-provider", () => {
  const captured: string[] = [];
  const state = { articleMd: "" };
  const article =
    "## Section One\n" + "Solid training advice with progressive overload. ".repeat(60) +
    "\n\n## Section Two\n" + "Protein intake across the day supports recovery. ".repeat(60);
  return {
    __captured: captured,
    __state: state,
    callFreeAIFallbackChain: vi.fn(async (prompt: string) => {
      captured.push(prompt);
      const isReview = prompt.includes("FINAL QUALITY REVIEW");
      const articleMd = isReview
        ? state.articleMd || article
        : article;
      return {
        text: JSON.stringify({
          articleMd,
          changesSummary: ["proofread"],
          keywordCoverage: "good",
          factCheckNotes: "ok",
          internalLinks: [{ slug: "a", anchorText: "guide" }],
          externalLinks: [{ url: "https://www.who.int/x", anchorText: "WHO guidance" }],
        }),
        model: "m23-test-model",
        provider: "m23test",
      };
    }),
    parseJSON: vi.fn(<T,>(text: string): T | null => {
      try {
        return JSON.parse(text) as T;
      } catch {
        return null;
      }
    }),
  };
});

import {
  EDITORIAL_WORD_TARGET,
  EDITORIAL_DEPTH_OVER_LENGTH,
} from "@/lib/blog-editorial-law";
import {
  generateFullArticle,
  reviewAndEnhance,
  BLOG_EXECUTION_WORD_FLOOR,
  type OutlinePlan,
} from "@/lib/blog-pipeline";
import { fallbackResearch } from "@/lib/blog-research";
import * as aiProvider from "@/lib/ai-provider";

const captured = (aiProvider as unknown as { __captured: string[] }).__captured;
const state = (aiProvider as unknown as { __state: { articleMd: string } }).__state;

const libDir = join(process.cwd(), "src", "lib");
const lawSrc = readFileSync(join(libDir, "blog-editorial-law.ts"), "utf-8");
const pipelineSrc = readFileSync(join(libDir, "blog-pipeline.ts"), "utf-8");
const p5Src = readFileSync(
  join(process.cwd(), "src", "app", "api", "cron", "blog", "p5-publish", "route.ts"),
  "utf-8",
);

const OUTLINE: OutlinePlan = {
  title: "How to Build Muscle at Home",
  subtitle: "complete guide",
  metaDescription: "desc",
  slugBase: "slug",
  sections: ["s1", "s2", "s3", "s4", "s5"],
  lsiKeywords: ["build muscle at home"],
  imagePlan: [{ subject: "dumbbells", type: "photo" }],
};

/** A markdown-free filler of EXACTLY n words (countWords basis). */
const filler = (n: number) => Array.from({ length: n }, (_, i) => `t${i}`).join(" ");

beforeEach(() => {
  captured.length = 0;
  state.articleMd = "";
});

describe("M2-3 — the WORD TARGET law text (single source)", () => {
  it("carries the raised generation target (1200+ body-prose words) in BOTH languages", () => {
    expect(EDITORIAL_WORD_TARGET.en).toContain("1200+ body-prose words");
    expect(EDITORIAL_WORD_TARGET.ar).toContain("١٢٠٠+ كلمة نثر للمتن");
  });

  it("names the measured surface — BODY PROSE with the FAQ section EXCLUDED (the P5 surface)", () => {
    expect(EDITORIAL_WORD_TARGET.en).toContain("1000 words of BODY PROSE");
    expect(EDITORIAL_WORD_TARGET.en).toContain("the FAQ section EXCLUDED");
    expect(EDITORIAL_WORD_TARGET.ar).toContain("١٠٠٠ كلمة من نثر متن المقال");
    expect(EDITORIAL_WORD_TARGET.ar).toContain("مع استثناء قسم الأسئلة الشائعة");
  });

  it("names the target as the writer's MINIMUM deliverable and says why (undershoot + review trim)", () => {
    expect(EDITORIAL_WORD_TARGET.en).toContain("MINIMUM deliverable");
    expect(EDITORIAL_WORD_TARGET.en).toContain("models routinely deliver less than asked");
    expect(EDITORIAL_WORD_TARGET.ar).toContain("حدك الأدنى المسلَّم");
    expect(EDITORIAL_WORD_TARGET.ar).toContain("تسلّم عادة أقل مما يُطلب منها");
  });

  it("keeps the writing band + the anti-padding law (QUALITY-FIRST: not filler, just margin)", () => {
    expect(EDITORIAL_WORD_TARGET.en).toContain("Write 1500-2500 words TOTAL");
    expect(EDITORIAL_WORD_TARGET.en).toContain("do NOT pad past usefulness");
    expect(EDITORIAL_WORD_TARGET.ar).toContain("اكتب ١٥٠٠-٢٥٠٠ كلمة إجمالًا");
    expect(EDITORIAL_WORD_TARGET.ar).toContain("ولا تحشو فوق الجدوى");
    // the DEPTH OVER LENGTH anti-filler law itself is untouched
    expect(EDITORIAL_DEPTH_OVER_LENGTH.en).toContain("DEPTH OVER LENGTH");
  });

  it("the law's floor number is pinned to the live constant (floor/law can never drift apart)", () => {
    expect(EDITORIAL_WORD_TARGET.en).toContain(
      `The publish floor is ${BLOG_EXECUTION_WORD_FLOOR} words of BODY PROSE`,
    );
    expect(EDITORIAL_WORD_TARGET.ar).toContain(
      `أرضية النشر ١٠٠٠ كلمة`,
    );
  });
});

describe("M2-3 — P2 composes the law (generation instruction, not repair-only)", () => {
  it("the P2 prompt embeds EDITORIAL_WORD_TARGET BYTE-EXACT (en + ar)", async () => {
    await generateFullArticle("en", OUTLINE, fallbackResearch("en", [])).catch(() => {});
    await generateFullArticle("ar", OUTLINE, fallbackResearch("ar", [])).catch(() => {});
    const p2 = captured.filter((p) => p.includes("Write the FULL article"));
    expect(p2.length).toBeGreaterThanOrEqual(2);
    const p2Joined = p2.join("\n<<<SEP>>>\n");
    expect(p2Joined).toContain(EDITORIAL_WORD_TARGET.en);
    expect(p2Joined).toContain(EDITORIAL_WORD_TARGET.ar);
  });

  it("the law rides the NORMAL requirement-1 slot — every run, not a repair note", async () => {
    await generateFullArticle("en", OUTLINE, fallbackResearch("en", [])).catch(() => {});
    const p2 = captured.find((p) => p.includes("Write the FULL article"));
    expect(p2).toBeDefined();
    expect(p2).toContain(`1. Length: ${EDITORIAL_WORD_TARGET.en}`);
  });

  it("the pre-M2-3 BARE-BAND requirement line is GONE (the class that produced 736-939-word bodies)", async () => {
    await generateFullArticle("en", OUTLINE, fallbackResearch("en", [])).catch(() => {});
    await generateFullArticle("ar", OUTLINE, fallbackResearch("ar", [])).catch(() => {});
    const p2Joined = captured.filter((p) => p.includes("Write the FULL article")).join("\n<<<SEP>>>\n");
    // the exact pre-M2-3 bytes: the bare band with no floor, no target,
    // no measured surface — must never come back as the requirement.
    expect(p2Joined).not.toContain("1. Length: 1500-2500 words TOTAL (do NOT stop before 1500; do NOT pad past usefulness).");
    expect(pipelineSrc).not.toContain("1. Length: 1500-2500 words TOTAL");
  });
});

describe("M2-3 — P4's TARGET LENGTH line carries the same law (no fork)", () => {
  it("the review prompt composes EDITORIAL_WORD_TARGET (en + ar) with the redesign's maintain-depth phrasing", async () => {
    const draft = "## One\n" + filler(1250);
    await reviewAndEnhance("en", draft, OUTLINE, []).catch(() => {});
    await reviewAndEnhance("ar", draft, OUTLINE, []).catch(() => {});
    const p4 = captured.filter((p) => p.includes("FINAL POLISH PASS"));
    expect(p4.length).toBeGreaterThanOrEqual(2);
    for (const p of p4) {
      expect(p).toContain("TARGET LENGTH: ");
      // CONTENT-QUALITY-PIPELINE-REDESIGN (2026-12-25): the expand duty
      // is GONE (construction moved to P2/S1) — the polish framing took
      // its place, with the anti-pad law intact.
      expect(p).toContain(
        "the draft below already carries its depth; maintain it through polishing (never pad with filler, never thin it out).",
      );
      expect(p).not.toContain("expand thin sections");
    }
    const p4Joined = p4.join("\n<<<SEP>>>\n");
    expect(p4Joined).toContain(EDITORIAL_WORD_TARGET.en);
    expect(p4Joined).toContain(EDITORIAL_WORD_TARGET.ar);
  });

  it("the pre-M2-3 bare-band TARGET LENGTH line is GONE from the source", () => {
    // the exact pre-M2-3 bytes — the band-only line the review model saw
    expect(pipelineSrc).not.toContain(
      "TARGET LENGTH: 1500-2500 words (expand thin sections",
    );
  });

  it("the SUBSTANCE CONTRACT (the redesign's replacement of the LENGTH CONTRACT) states the measured count and the survival obligation", async () => {
    const draft = filler(1250); // countWords basis: exactly 1250
    await reviewAndEnhance("en", draft, OUTLINE, []).catch(() => {});
    const p4 = captured.find((p) => p.includes("FINAL POLISH PASS"));
    // CONTENT-QUALITY-PIPELINE-REDESIGN (2026-12-25): the LENGTH CONTRACT
    // became the SUBSTANCE CONTRACT — the measured count is still stated,
    // the never-shorter intent is now carried by the survival obligation
    // + the deterministic S4 over-abbreviation gate (85% net floor).
    expect(p4).toContain("SUBSTANCE CONTRACT: the draft below is ~1250 words");
    expect(p4).toContain("SURVIVES this pass");
    expect(p4).toContain("NEVER manufacture length with filler");
    expect(p4).not.toContain("NEVER shorter than the draft");
  });
});

describe("M2-3 — the floors and gates are UNTOUCHED (the plan's law)", () => {
  // «والحفاظ على أرضية النشر 1000 كما هي» + «إصلاح المولّد لا إضعاف
  // البوابة» — the fix may never weaken a floor, a gate, or a
  // measurement; these pins make any such drift fail loudly.
  it("the execution floor stays 1000 (P2/P4's shared constant)", () => {
    expect(BLOG_EXECUTION_WORD_FLOOR).toBe(1000);
  });

  it("the P5 publish floor stays 1000 and still measures the FAQ-stripped body", () => {
    expect(p5Src).toMatch(/const P5_WORD_FLOOR = 1000;/);
    expect(p5Src).toContain("countProseWords(earlyFaqStrippedMd)");
    expect(p5Src).toContain("article too short");
    expect(p5Src).toContain("rerun p2-content");
  });

  it("P2's own floor check still rejects short drafts at ITS OWN step (the cheap retry point)", async () => {
    state.articleMd = filler(950); // < 1000 → the P2 floor must throw
    await expect(
      generateFullArticle("en", OUTLINE, fallbackResearch("en", [])),
    ).rejects.toThrow(/empty\/too-short article .* < 1000-word execution floor/);
  });

  it("P4's length-repair re-call still targets floor + 200 — the same margin the law now states", () => {
    // the M2-3 target (1200 = 1000 + 200) is the SAME margin the P4
    // length-repair re-call has always demanded — one margin, no drift.
    expect(pipelineSrc).toContain(
      "const target = Math.max(BLOG_EXECUTION_WORD_FLOOR + 200, draftWords);",
    );
    expect(EDITORIAL_WORD_TARGET.en).toContain("1200+ body-prose words");
    expect(BLOG_EXECUTION_WORD_FLOOR + 200).toBe(1200);
  });

  it("the law block lives ONCE per surface — composed from the shared constant, never re-stated inline", () => {
    // the composed interpolation must be the ONLY occurrence pattern:
    // a literal restatement of the law text (a fork) would show up as
    // the raw sentence without the template braces.
    // AI-PROVIDERS-REPAIR-R2 (2026-12-21): the P4 review prompt moved
    // VERBATIM into the shared contract builder — P2 keeps its own
    // composition in the pipeline; the law text itself lives ONCE in
    // blog-editorial-law.ts.
    const contractSrc = readFileSync(join(libDir, "blog-p4-review-contract.ts"), "utf-8");
    expect(pipelineSrc).toContain("${EDITORIAL_WORD_TARGET[lang]}"); // P2's composition
    expect(pipelineSrc.match(/\$\{EDITORIAL_WORD_TARGET\[lang\]\}/g)).toHaveLength(1);
    expect(contractSrc).toContain("${EDITORIAL_WORD_TARGET[lang]}"); // P4's composition
    expect(contractSrc.match(/\$\{EDITORIAL_WORD_TARGET\[lang\]\}/g)).toHaveLength(1);
    expect(lawSrc).toContain("export const EDITORIAL_WORD_TARGET");
  });
});
