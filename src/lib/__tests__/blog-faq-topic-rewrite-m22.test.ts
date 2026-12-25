import { describe, it, expect, vi, beforeEach } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * SITE-REVIEW M2-2 canary (owner order 2026-12-18 «نفّذ البند التالي غير
 * المنفّذ» — implementation plan
 * docs/archive/SITE-REVIEW-IMPLEMENTATION-PLAN-2026-12-15.md, defect E-02's
 * DOMINANT failure class).
 *
 * THE MEASURED DEFECT (independent review 2026-12-15, E-02): last 40
 * blog_generation_queue rows — 32 failed / 8 published; the dominant
 * error_message class was P5 G3 «FAQ count outside 4-7» because models
 * copied the niche-generic researched questions into the FAQ section,
 * and P5's DETERMINISTIC filterFaqsByRelevance (≥2 shared meaningful
 * words with title+focus keyword) dropped them at publish — the count
 * fell under 4 and the whole generated chain died at its most
 * expensive point. The same rewrite guidance existed ONLY as a
 * post-hoc repairDiagnostics note (B1/RC3, buildRepairDiagnostics).
 *
 * WHAT M2-2 SHIPPED (and this file pins):
 *   1. The guidance «أعد كتابة أسئلة FAQ الأربعة–السبعة على موضوع المقال
 *      نفسه» is now an EXPLICIT GENERATION law: the EDITORIAL_FAQ_CONTRACT
 *      block (single source) carries it, P2 composes that block
 *      BYTE-EXACT, and P4's instruction 6 carries the same mandate.
 *   2. The DETERMINISTIC RELEVANCE FILTER IS UNCHANGED (the plan's law:
 *      «مع الحفاظ على مرشّح الملاءمة الحتمي كما هو») — behaviorally pinned
 *      here so nobody "fixes" the count failures by weakening the filter
 *      or the G3 gate.
 *
 * NO-FORK LAW (AGENTS §12.5, the blog-editorial-law precedent): the
 * mandate text lives ONCE in blog-editorial-law.ts; every prompt that
 * carries it either composes the block byte-exact (P2) or is pinned to
 * its composed fragment (P4 instruction 6) — a forked copy anywhere
 * fails here.
 */

// ── the AI chain boundary (the editorial-law/b1 mocking pattern): the
// payload the "model" returns is ≥ the execution floor so each builder
// completes in ONE call; the PROMPT is what these tests assert.
vi.mock("@/lib/ai-provider", () => {
  const captured: string[] = [];
  const reviewArticle =
    "## Section One\n" + Array.from({ length: 600 }, (_, i) => `solid${i}`).join(" ") +
    "\n\n## Section Two\n" + Array.from({ length: 600 }, (_, i) => `protein${i}`).join(" ");
  const contentArticle =
    "## Section One\n" + "Solid training advice with progressive overload. ".repeat(60) +
    "\n\n## Section Two\n" + "Protein intake across the day supports recovery. ".repeat(60);
  return {
    __captured: captured,
    callFreeAIFallbackChain: vi.fn(async (prompt: string) => {
      captured.push(prompt);
      const isReview = prompt.includes("FINAL QUALITY REVIEW");
      return {
        text: JSON.stringify({
          articleMd: isReview ? reviewArticle : contentArticle,
          changesSummary: ["proofread"],
          keywordCoverage: "good",
          factCheckNotes: "ok",
          internalLinks: [{ slug: "a", anchorText: "guide" }],
          externalLinks: [{ url: "https://www.who.int/x", anchorText: "WHO guidance" }],
        }),
        model: "m22-test-model",
        provider: "m22test",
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
  EDITORIAL_FAQ_CONTRACT,
  EDITORIAL_FAQ_COUNT_RANGE,
} from "@/lib/blog-editorial-law";
import {
  generateFullArticle,
  reviewAndEnhance,
  filterFaqsByRelevance,
  type OutlinePlan,
} from "@/lib/blog-pipeline";
import { fallbackResearch } from "@/lib/blog-research";
import * as aiProvider from "@/lib/ai-provider";

const captured = (aiProvider as unknown as { __captured: string[] }).__captured;

const libDir = join(process.cwd(), "src", "lib");
const lawSrc = readFileSync(join(libDir, "blog-editorial-law.ts"), "utf-8");
const pipelineSrc = readFileSync(join(libDir, "blog-pipeline.ts"), "utf-8");
const gatesSrc = readFileSync(join(libDir, "blog-quality-gates.ts"), "utf-8");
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

beforeEach(() => {
  captured.length = 0;
});

describe("M2-2 — the REWRITE-ON-TOPIC law text (single source)", () => {
  it("the contract carries the explicit rewrite mandate in BOTH languages", () => {
    expect(EDITORIAL_FAQ_CONTRACT.en).toContain(
      "REWRITE each question to be about THIS article's own topic",
    );
    expect(EDITORIAL_FAQ_CONTRACT.ar).toContain(
      "أعد كتابة كل سؤال ليكون عن موضوع هذا المقال نفسه",
    );
  });

  it("the mandate names the deterministic filter mechanics (≥2 meaningful words)", () => {
    expect(EDITORIAL_FAQ_CONTRACT.en).toContain(
      "does not share at least 2 meaningful words with the article's title/focus keyword",
    );
    expect(EDITORIAL_FAQ_CONTRACT.ar).toContain(
      "لا يشترك بكلمتين ذواتَي معنى على الأقل مع عنوان المقال/كلمته المفتاحية",
    );
  });

  it("the mandate bans copying the researched questions verbatim into the FAQ section", () => {
    expect(EDITORIAL_FAQ_CONTRACT.en).toContain(
      "Never copy the researched questions list into the FAQ section verbatim",
    );
    expect(EDITORIAL_FAQ_CONTRACT.ar).toContain(
      "ممنوع نسخ قائمة الأسئلة البحثية داخل قسم الأسئلة الشائعة كما هي",
    );
  });

  it("the pre-M2-2 contract (intent-only, no rewrite mandate) is GONE", () => {
    // The exact pre-M2-2 EN bytes — the contract that produced the
    // 32/40 measured failure class must never come back.
    const preM22 =
      "questions a real searcher of THIS topic would ask, not generic fitness questions. Do NOT pad";
    expect(EDITORIAL_FAQ_CONTRACT.en).not.toContain(preM22);
    expect(lawSrc).not.toContain(preM22);
  });

  it("the 4-7 count + EXACT format clauses survive the amendment", () => {
    expect(EDITORIAL_FAQ_CONTRACT.en).toContain("4-7 questions");
    expect(EDITORIAL_FAQ_CONTRACT.en).toContain(
      'the heading "## Frequently Asked Questions"',
    );
    expect(EDITORIAL_FAQ_CONTRACT.ar).toContain("٤-٧ أسئلة");
    expect(EDITORIAL_FAQ_CONTRACT.ar).toContain("«## الأسئلة الشائعة»");
  });
});

describe("M2-2 — P2 composes the amended contract (generation instruction, not repair-only)", () => {
  it("the P2 prompt embeds the amended FAQ contract BYTE-EXACT (en + ar)", async () => {
    const researchEn = fallbackResearch("en", []);
    const researchAr = fallbackResearch("ar", []);
    await generateFullArticle("en", OUTLINE, researchEn).catch(() => {});
    await generateFullArticle("ar", OUTLINE, researchAr).catch(() => {});
    const p2 = captured.filter((p) => p.includes("Write the FULL article")).join("\n<<<SEP>>>\n");
    expect(p2).toContain(EDITORIAL_FAQ_CONTRACT.en);
    expect(p2).toContain(EDITORIAL_FAQ_CONTRACT.ar);
  });

  it("P2 requirement 4 points the researched list at the BODY, never the FAQ section", async () => {
    const research = fallbackResearch("en", []);
    await generateFullArticle("en", OUTLINE, research).catch(() => {});
    const p2 = captured.find((p) => p.includes("Write the FULL article"));
    expect(p2).toBeDefined();
    // CONTENT-QUALITY-PIPELINE-REDESIGN (2026-12-25): the requirement-4
    // line is now composed from the must-answer/researched-questions
    // header — the same mandate, new shape (the S1 construction law).
    expect(p2).toContain("never copy this list into the FAQ section as-is");
    expect(p2).toContain(
      "the FAQ questions are REWRITTEN on THIS article's own topic",
    );
  });
});

describe("M2-2 — P4 instruction 6 carries the same mandate (no fork)", () => {
  it("the review prompt orders the rewrite + names the filter mechanics (en + ar)", async () => {
    const draft =
      "## One\n" + Array.from({ length: 1200 }, (_, i) => `t${i}`).join(" ");
    await reviewAndEnhance("en", draft, OUTLINE, []).catch(() => {});
    await reviewAndEnhance("ar", draft, OUTLINE, []).catch(() => {});
    const p4 = captured.filter((p) => p.includes("FINAL POLISH PASS"));
    expect(p4.length).toBeGreaterThanOrEqual(2);
    for (const p of p4) {
      expect(p).toContain("4-7 questions serving THIS article's search intent");
      expect(p).toContain(
        "REWRITE any generic or loosely-worded question to sit on THIS article's own topic",
      );
      expect(p).toContain(
        "share at least 2 meaningful words with the article's title/focus keyword",
      );
    }
  });

  it("the pre-M2-2 instruction 6 (intent + DELETE only, no rewrite) is GONE", () => {
    const preM22 = "questions serving THIS article's search intent; DELETE any off-topic";
    expect(pipelineSrc).not.toContain(preM22);
  });

  it("the mandate rides the NORMAL prompt too — not only the repair directive", async () => {
    // M2-2's core: the guidance is a GENERATION instruction present on
    // every run — not a post-hoc repairDiagnostics-only note (B1).
    const draft =
      "## One\n" + Array.from({ length: 1200 }, (_, i) => `t${i}`).join(" ");
    captured.length = 0;
    await reviewAndEnhance("en", draft, OUTLINE, []).catch(() => {});
    const plain = captured[captured.length - 1];
    expect(plain).not.toContain("REPAIR RETRY");
    expect(plain).toContain(
      "REWRITE any generic or loosely-worded question to sit on THIS article's own topic",
    );
  });
});

describe("M2-2 — the deterministic relevance filter is UNCHANGED (the plan's law)", () => {
  // «مع الحفاظ على مرشّح الملاءمة الحتمي كما هو» — the fix aligns
  // GENERATION with the filter; it must never weaken the filter or the
  // G3 gate that enforces the count after the filter drops questions.
  it("keeps a question sharing ≥2 meaningful words with the title/focus hint", () => {
    const kept = filterFaqsByRelevance(
      [
        {
          question: "How long does it take to build muscle at home?",
          answer: "Building muscle at home typically takes consistent progressive training.",
        },
      ],
      "How to Build Muscle at Home build muscle at home",
    );
    expect(kept).toHaveLength(1);
  });

  it("drops the generic off-topic question the models used to copy (the E-02 class)", () => {
    const kept = filterFaqsByRelevance(
      [
        {
          question: "What is creatine loading?",
          answer: "Creatine loading involves a high-dose saturation phase.",
        },
        {
          question: "How much protein after a home muscle workout?",
          answer: "A protein serving after a home muscle workout supports repair.",
        },
      ],
      "How to Build Muscle at Home build muscle at home",
    );
    expect(kept.map((f) => f.question)).toEqual([
      "How much protein after a home muscle workout?",
    ]);
  });

  it("a hint with <2 meaningful words keeps everything (the legacy pass-through)", () => {
    const faqs = [
      { question: "Any question?", answer: "Any answer." },
      { question: "Another?", answer: "Also anything." },
    ];
    expect(filterFaqsByRelevance(faqs, "؟").length).toBe(2);
  });

  it("P5 still applies the filter at the lift + G3 still enforces the owner range", () => {
    expect(p5Src).toContain("filterFaqsByRelevance(parsedFaqs, relevanceHint)");
    expect(gatesSrc).toContain(
      "outside the ${EDITORIAL_FAQ_COUNT_RANGE.min}-${EDITORIAL_FAQ_COUNT_RANGE.max} range",
    );
    expect(EDITORIAL_FAQ_COUNT_RANGE).toEqual({ min: 4, max: 7 });
  });
});
