import { describe, it, expect, vi, beforeEach } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * CONTENT-QUALITY-SKILLS D-2 canary (owner order 2026-12-20 «نفّذ القرار
 * D-2 من خطة دمج مهارات جودة المحتوى … إضافة كتلة تحرير مختصرة (نحو
 * 250–400 توكن) إلى تعليمات مرحلة مراجعة المقالات P4 (reviewAndEnhance)
 * فقط» — plan §10 D-2 · results §19).
 *
 * WHAT D-2 SHIPPED (and this file pins):
 *   1. EDITORIAL_POINT_EDITING (single source, blog-editorial-law.ts):
 *      the high-value editing rules distilled from the four live skills,
 *      scoped to the three P1/P2-measured high-precision operational
 *      families (doc-narration AR/EN · dramatic fragment AR · «quietly»
 *      EN) + the boilerplate-opening/filler class — bilingual, budget
 *      ~250-400 tokens per language (chars/4 — the ai-usage-meter
 *      tokens_est fallback basis).
 *   2. blog-pipeline.ts composes the block into the P4 review prompt
 *      ONLY (between instruction 1 and instruction 2). NO new model
 *      call, NO new phase, NO other prompt grows, NO gate.
 *   3. THE BYTE-FOR-BYTE CANARY (the D-2 order's explicit demand):
 *      the committed fixtures fixtures/p4-review-prompt-pre-d2.{en,ar}.txt
 *      are the PRE-D-2 P4 prompts captured with FIXED deterministic
 *      inputs (same outline/draft/candidates as below) BEFORE the
 *      change landed.
 *      CONTENT-QUALITY-PIPELINE-REDESIGN (owner order 2026-12-25): the
 *      P4 prompt was DELIBERATELY redesigned (polish-only scope, the
 *      SUBSTANCE CONTRACT replacing the LENGTH CONTRACT, the FACT
 *      GUARD reworded from a deletion license to a guard) — the
 *      pre-D-2 fixtures remain committed as historical evidence, and
 *      the byte pin now rides NEW fixtures captured from the
 *      redesigned builder with the SAME fixed inputs:
 *      fixtures/p4-review-prompt-redesign-2026-12-25.{en,ar}.txt.
 *   4. PROTECTED OUTPUTS: the point edits the block mandates are proven
 *      guard-clean — a real doc-narration point edit (the §16.3 edit
 *      class) passes all four content-constant guards (links · numbers
 *      · heading sequence · no integrity degradation).
 *
 * BOUNDARIES THE ORDER DRAWS (each pinned below):
 *   - P4 ONLY: never P1/P2, never the coach-path fallback generator,
 *     never the recipes pipeline (behavioral + source pins).
 *   - NO GATE: the block is advisory editing craft; the style scanners
 *     stay read-only measurement — no publish path imports them.
 *   - NO NEW CALL: dispatchAI call sites in blog-pipeline.ts stay at
 *     the pre-D-2 count (7).
 */

// ── the AI chain boundary (the editorial-law/m23 mocking pattern): a
// valid ≥floor review payload so each builder completes in ONE call;
// the PROMPT is what these tests assert.
vi.mock("@/lib/ai-provider", () => {
  const captured: string[] = [];
  const article =
    "## Section One\n" + "Solid training advice with progressive overload. ".repeat(90) +
    "\n\n## Section Two\n" + "Protein intake across the day supports recovery. ".repeat(90);
  return {
    __captured: captured,
    callFreeAIFallbackChain: vi.fn(async (prompt: string) => {
      captured.push(prompt);
      return {
        text: JSON.stringify({
          articleMd: article,
          article,
          index: 1,
          title: "How to Build Muscle at Home",
          subtitle: "a complete beginner guide",
          metaDescription: "A complete guide to building muscle at home with no equipment.",
          slugBase: "build-muscle-home-guide",
          sections: ["H2 one", "H2 two", "H2 three", "H2 four", "H2 five"],
          lsiKeywords: ["build muscle at home", "home workout no equipment"],
          imagePlan: [{ subject: "dumbbells on a rack", type: "photo" }],
          changesSummary: ["proofread"],
          keywordCoverage: "good",
          factCheckNotes: "ok",
          internalLinks: [{ slug: "a", anchorText: "guide" }],
          externalLinks: [{ url: "https://www.who.int/x", anchorText: "WHO guidance" }],
        }),
        model: "d2-test-model",
        provider: "d2test",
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

import { EDITORIAL_POINT_EDITING, EDITORIAL_POLISH_ONLY, EDITORIAL_CONSTRUCTION_MANDATE } from "@/lib/blog-editorial-law";
import {
  buildOutline,
  generateFullArticle,
  reviewAndEnhance,
  type OutlinePlan,
} from "@/lib/blog-pipeline";
import { PROCESSORS } from "@/lib/ai-job-processors";
import { fallbackResearch } from "@/lib/blog-research";
import * as aiProvider from "@/lib/ai-provider";
import { evaluateContentGuards } from "@/lib/style-audit-guards";
import { measureOutputIntegrity, type OutputIntegrityMetrics } from "@/lib/content-style-scanners";

const captured = (aiProvider as unknown as { __captured: string[] }).__captured;

// ── source pins (the m23 source-pinning pattern) ──
const libDir = join(process.cwd(), "src", "lib");
const readSrc = (p: string) => readFileSync(join(libDir, p), "utf-8");
const pipelineSrc = readSrc("blog-pipeline.ts");
const processorsSrc = readSrc("ai-job-processors.ts");
const recipesSrc = readSrc("recipes-pipeline.ts");
const gatesSrc = readSrc("blog-quality-gates.ts");
const p5Src = readFileSync(
  join(process.cwd(), "src", "app", "api", "cron", "blog", "p5-publish", "route.ts"),
  "utf-8",
);

// ── the FIXED deterministic inputs (identical to the fixture capture) ──
const OUTLINE: OutlinePlan = {
  title: "How to Build Muscle at Home",
  subtitle: "complete guide",
  metaDescription: "desc",
  slugBase: "slug",
  sections: ["s1", "s2", "s3", "s4", "s5"],
  lsiKeywords: ["build muscle at home"],
  imagePlan: [{ subject: "dumbbells", type: "photo" }],
};
const DRAFT_EN =
  "## One\n" + "Solid training advice with progressive overload. ".repeat(40) +
  "\n\n## Two\n" + "Protein intake across the day supports recovery. ".repeat(40);
const DRAFT_AR =
  "## القسم الأول\n" + "نصيحة تدريبية عملية مع تدرج أحمال مناسب. ".repeat(40) +
  "\n\n## القسم الثاني\n" + "بروتين كافٍ موزع على اليوم يدعم الاستشفاء. ".repeat(40);

/** The pre-D-2 P4 prompt fixtures (historical evidence — the state
 * D-2 inserted the point-editing block into; kept byte-exact). */
const fixture = (lang: "en" | "ar") =>
  readFileSync(join(libDir, "__tests__", "fixtures", `p4-review-prompt-pre-d2.${lang}.txt`), "utf-8");

/** CONTENT-QUALITY-PIPELINE-REDESIGN (2026-12-25): the REDESIGNED
 * prompt's fixtures — captured from buildP4ReviewPrompt with the SAME
 * fixed inputs (the byte-for-byte stability pin of the redesign). */
const redesignedFixture = (lang: "en" | "ar") =>
  readFileSync(
    join(libDir, "__tests__", "fixtures", `p4-review-prompt-redesign-2026-12-25.${lang}.txt`),
    "utf-8",
  );

/** chars/4 — the repo's documented tokens_est fallback basis
 * (ai-usage-meter.ts: "Token estimate (chars/4 in + chars/4 out)"),
 * used here for the D-2 block's 250-400-token budget law. */
const tokensEst = (text: string) => Math.ceil(text.length / 4);

const occurrences = (haystack: string, needle: string) =>
  haystack.split(needle).length - 1;

beforeEach(() => {
  captured.length = 0;
});

describe("D-2 — the POINT-EDITING law block (single source, budget)", () => {
  it("is bilingual, non-empty, and the AR block is Arabic", () => {
    expect(EDITORIAL_POINT_EDITING.en.length).toBeGreaterThan(200);
    expect(EDITORIAL_POINT_EDITING.ar.length).toBeGreaterThan(200);
    expect(EDITORIAL_POINT_EDITING.ar).toMatch(/[\u0600-\u06FF]/);
  });

  it("carries the point-editing mandate (never rewrite sound prose)", () => {
    expect(EDITORIAL_POINT_EDITING.en).toContain("surgical POINT EDITS only");
    expect(EDITORIAL_POINT_EDITING.en).toContain("never rewrite a sound sentence for taste");
    expect(EDITORIAL_POINT_EDITING.ar).toContain("تعديلات موضعية جراحية فقط");
    expect(EDITORIAL_POINT_EDITING.ar).toContain("لا تُعاد كتابة جملة سليمة");
  });

  it("targets the three measured high-precision families, per language", () => {
    // doc-narration (AR/EN — the P1/§16/§18 measured family)
    expect(EDITORIAL_POINT_EDITING.en).toContain("Document-narration openings");
    expect(EDITORIAL_POINT_EDITING.en).toContain('"This guide covers…"');
    expect(EDITORIAL_POINT_EDITING.ar).toContain("افتتاحية إعلان المستند");
    expect(EDITORIAL_POINT_EDITING.ar).toContain("«في هذا الدليل ستتعلم");
    // self-answered/dramatic question (AR family + copy-editing AI-tell)
    expect(EDITORIAL_POINT_EDITING.en).toContain('delete the question ("The truth?"');
    expect(EDITORIAL_POINT_EDITING.ar).toContain("«الحقيقة؟»");
    // AI tell-word «quietly» (EN-only family — §13/§16/§18)
    expect(EDITORIAL_POINT_EDITING.en).toContain('AI tell-word "quietly"');
    expect(EDITORIAL_POINT_EDITING.en).toContain('"quietly sabotages" → "sabotages"');
    expect(EDITORIAL_POINT_EDITING.ar).not.toContain("quietly");
  });

  it("protects facts/numbers/links/quotes/exercise cues and structure", () => {
    expect(EDITORIAL_POINT_EDITING.en).toContain(
      "PROTECTED — never change: facts, numbers, doses, calories, percentages, dates, links, direct quotes, exercise instructions (sets/reps/rest), the writer's voice, and the exact Markdown/HTML structure",
    );
    expect(EDITORIAL_POINT_EDITING.ar).toContain(
      "الحقائق والأرقام والجرعات والسعرات والنسب والتواريخ والروابط والاقتباسات الحرفية وتعليمات التمارين",
    );
    // never invent: no added info/sources/citations
    expect(EDITORIAL_POINT_EDITING.en).toContain(
      "Never add information, sources, or citations that are not already in the draft.",
    );
    expect(EDITORIAL_POINT_EDITING.ar).toContain(
      "لا تُضاف معلومات أو مصادر أو استشهادات غير موجودة في المسودة",
    );
  });

  it("is ADVISORY craft, never a rejection gate (the D-2 order's rule 6)", () => {
    expect(EDITORIAL_POINT_EDITING.en).toContain("NOT a rejection gate");
    expect(EDITORIAL_POINT_EDITING.ar).toContain("ليست بوابة رفض");
    expect(EDITORIAL_POINT_EDITING.en).toContain("advisory editing craft");
    expect(EDITORIAL_POINT_EDITING.ar).toContain("إرشاد تحريري");
  });

  it("stays inside the 250-400-token budget per language (chars/4 tokens_est basis)", () => {
    for (const lang of ["en", "ar"] as const) {
      const est = tokensEst(EDITORIAL_POINT_EDITING[lang]);
      expect(est).toBeGreaterThanOrEqual(250);
      expect(est).toBeLessThanOrEqual(400);
    }
  });
});

describe("D-2 + PIPELINE-REDESIGN — P4 composes the blocks; nobody else does", () => {
  it("the P4 review prompt carries the POINT-EDITING block BYTE-EXACT, exactly once (en + ar)", async () => {
    await reviewAndEnhance("en", DRAFT_EN, OUTLINE, []).catch(() => {});
    await reviewAndEnhance("ar", DRAFT_AR, OUTLINE, []).catch(() => {});
    const p4s = captured.filter((p) => p.includes("FINAL POLISH PASS"));
    expect(p4s.length).toBe(2);
    const en = p4s.find((p) => p.includes("Write in ENGLISH"))!;
    const ar = p4s.find((p) => p.includes("اكتب باللغة العربية"))!;
    expect(occurrences(en, EDITORIAL_POINT_EDITING.en)).toBe(1);
    expect(occurrences(ar, EDITORIAL_POINT_EDITING.ar)).toBe(1);
  });

  it("the POLISH-ONLY law rides the P4 prompt exactly once, right after the point-editing block (en + ar)", async () => {
    await reviewAndEnhance("en", DRAFT_EN, OUTLINE, []).catch(() => {});
    await reviewAndEnhance("ar", DRAFT_AR, OUTLINE, []).catch(() => {});
    const en = captured.find((p) => p.includes("FINAL POLISH PASS") && p.includes("Write in ENGLISH"))!;
    const ar = captured.find((p) => p.includes("FINAL POLISH PASS") && p.includes("اكتب باللغة العربية"))!;
    for (const p of [en, ar]) {
      const lang = p === en ? "en" : "ar";
      expect(occurrences(p, EDITORIAL_POLISH_ONLY[lang as "en" | "ar"])).toBe(1);
      const pe = p.indexOf(EDITORIAL_POINT_EDITING[lang as "en" | "ar"]);
      const po = p.indexOf(EDITORIAL_POLISH_ONLY[lang as "en" | "ar"]);
      expect(po).toBeGreaterThan(pe); // polish-only follows point-editing
    }
  });

  it("the block rides between instruction 1 and instruction 2 of the DO-ALL list", async () => {
    await reviewAndEnhance("en", DRAFT_EN, OUTLINE, []).catch(() => {});
    const p4 = captured.find((p) => p.includes("FINAL POLISH PASS"))!;
    const i1 = p4.indexOf("1. Proofread:");
    const block = p4.indexOf(EDITORIAL_POINT_EDITING.en);
    const i2 = p4.indexOf("2. ANSWER-FIRST CHECK");
    expect(i1).toBeGreaterThan(-1);
    expect(block).toBeGreaterThan(i1);
    expect(i2).toBeGreaterThan(block);
    // the ten instructions stay numbered 1..10 (no renumbering)
    for (let n = 1; n <= 10; n++) {
      expect(occurrences(p4, `\n${n}. `)).toBeGreaterThanOrEqual(1);
    }
    expect(p4).toContain("DO ALL OF THE FOLLOWING:");
  });

  it("P1 (outline) NEVER carries the blocks (en + ar)", async () => {
    await buildOutline("en", "how to build muscle at home", fallbackResearch("en", [])).catch(() => {});
    await buildOutline("ar", "كيف تبني العضلات في المنزل", fallbackResearch("ar", [])).catch(() => {});
    const joined = captured.join("\n<<<SEP>>>\n");
    expect(joined).not.toContain(EDITORIAL_POINT_EDITING.en);
    expect(joined).not.toContain(EDITORIAL_POINT_EDITING.ar);
    expect(joined).not.toContain(EDITORIAL_POLISH_ONLY.en);
    expect(joined).not.toContain(EDITORIAL_POLISH_ONLY.ar);
  });

  it("P2 (content) NEVER carries the review laws — but DOES carry the CONSTRUCTION MANDATE (en + ar)", async () => {
    await generateFullArticle("en", OUTLINE, fallbackResearch("en", [])).catch(() => {});
    await generateFullArticle("ar", OUTLINE, fallbackResearch("ar", [])).catch(() => {});
    const p2 = captured.filter((p) => p.includes("Write the FULL article"));
    expect(p2.length).toBeGreaterThanOrEqual(2);
    const joined = p2.join("\n<<<SEP>>>\n");
    expect(joined).not.toContain(EDITORIAL_POINT_EDITING.en);
    expect(joined).not.toContain(EDITORIAL_POINT_EDITING.ar);
    expect(joined).not.toContain(EDITORIAL_POLISH_ONLY.en);
    expect(joined).not.toContain(EDITORIAL_POLISH_ONLY.ar);
    // S1 (the redesign's core move): construction lives at P2.
    expect(joined).toContain(EDITORIAL_CONSTRUCTION_MANDATE.en);
    expect(joined).toContain(EDITORIAL_CONSTRUCTION_MANDATE.ar);
  });

  it("the coach-path fallback generator carries the CONSTRUCTION MANDATE, never the review laws (en + ar)", async () => {
    await PROCESSORS.article_generate({ topic: "how to build muscle at home", language: "en" }).catch(() => {});
    await PROCESSORS.article_generate({ topic: "كيف تبني العضلات في المنزل", language: "ar" }).catch(() => {});
    const joined = captured.join("\n<<<SEP>>>\n");
    expect(joined).not.toContain(EDITORIAL_POINT_EDITING.en);
    expect(joined).not.toContain(EDITORIAL_POINT_EDITING.ar);
    expect(joined).not.toContain(EDITORIAL_POLISH_ONLY.en);
    expect(joined).not.toContain(EDITORIAL_POLISH_ONLY.ar);
    expect(joined).toContain(EDITORIAL_CONSTRUCTION_MANDATE.en);
    expect(joined).toContain(EDITORIAL_CONSTRUCTION_MANDATE.ar);
  });

  it("source pins: only the shared P4 contract builder composes the review laws; recipes/P5/gates never see them", () => {
    // AI-PROVIDERS-REPAIR-R2 (2026-12-21): the P4 prompt (including the
    // D-2 interpolation) moved VERBATIM from blog-pipeline's inline
    // template into the SHARED contract builder — the pipeline now
    // delegates (one law, no fork) so the live battery measures the
    // same surface. The no-fork proof follows the move: the composed
    // interpolation exists exactly ONCE in the builder, the pipeline
    // carries the delegation exactly ONCE.
    // PIPELINE-REDESIGN (2026-12-25): the builder now composes BOTH
    // review laws (POINT_EDITING + POLISH_ONLY) — each exactly once.
    const contractSrc = readSrc("blog-p4-review-contract.ts");
    expect(contractSrc).toContain("${EDITORIAL_POINT_EDITING[lang]}");
    expect(occurrences(contractSrc, "${EDITORIAL_POINT_EDITING[lang]}")).toBe(1);
    expect(contractSrc).toContain("${EDITORIAL_POLISH_ONLY[lang]}");
    expect(occurrences(contractSrc, "${EDITORIAL_POLISH_ONLY[lang]}")).toBe(1);
    expect(pipelineSrc).toContain("buildP4ReviewPrompt({");
    expect(pipelineSrc).not.toContain("${EDITORIAL_POINT_EDITING[lang]}");
    expect(pipelineSrc).not.toContain("FINAL POLISH PASS");
    // the other generation surfaces never import/reference the review laws
    expect(processorsSrc).not.toContain("EDITORIAL_POINT_EDITING");
    expect(recipesSrc).not.toContain("EDITORIAL_POINT_EDITING");
    expect(gatesSrc).not.toContain("EDITORIAL_POINT_EDITING");
    expect(p5Src).not.toContain("EDITORIAL_POINT_EDITING");
    expect(processorsSrc).not.toContain("EDITORIAL_POLISH_ONLY");
    expect(recipesSrc).not.toContain("EDITORIAL_POLISH_ONLY");
    expect(gatesSrc).not.toContain("EDITORIAL_POLISH_ONLY");
    expect(p5Src).not.toContain("EDITORIAL_POLISH_ONLY");
    // and the builder itself never leaks into the other surfaces
    expect(processorsSrc).not.toContain("blog-p4-review-contract");
    expect(recipesSrc).not.toContain("blog-p4-review-contract");
    expect(gatesSrc).not.toContain("blog-p4-review-contract");
    // the law blocks live ONCE each
    const lawSrc = readSrc("blog-editorial-law.ts");
    expect(lawSrc).toContain("export const EDITORIAL_POINT_EDITING");
    expect(lawSrc).toContain("export const EDITORIAL_POLISH_ONLY");
    expect(lawSrc).toContain("export const EDITORIAL_CONSTRUCTION_MANDATE");
  });

  it("NO new model call / phase: dispatchAI call sites in blog-pipeline stay at the pre-D-2 count (7)", () => {
    expect(occurrences(pipelineSrc, "dispatchAI(")).toBe(7);
    // and the block itself adds no registry role / policy surface
    expect(readSrc("ai-registry.ts")).not.toContain("POINT_EDITING");
  });

  it("the style detectors stay READ-ONLY: no pipeline/publish path imports them", () => {
    expect(pipelineSrc).not.toContain("content-style-scanners");
    expect(pipelineSrc).not.toContain("style-audit-guards");
    expect(gatesSrc).not.toContain("content-style-scanners");
    expect(p5Src).not.toContain("content-style-scanners");
  });
});

describe("D-2 + PIPELINE-REDESIGN — the BYTE-FOR-BYTE canaries", () => {
  it("the REDESIGNED P4 prompt === the redesign fixture, byte-for-byte (en)", async () => {
    await reviewAndEnhance("en", DRAFT_EN, OUTLINE, []).catch(() => {});
    const p4 = captured.find((p) => p.includes("FINAL POLISH PASS"))!;
    expect(p4).toBe(redesignedFixture("en"));
  });

  it("the REDESIGNED P4 prompt === the redesign fixture, byte-for-byte (ar)", async () => {
    await reviewAndEnhance("ar", DRAFT_AR, OUTLINE, []).catch(() => {});
    const p4 = captured.filter((p) => p.includes("FINAL POLISH PASS"))
      .find((p) => p.includes("اكتب باللغة العربية"))!;
    expect(p4).toBe(redesignedFixture("ar"));
  });

  it("the redesign fixtures are the honest redesigned shape: both laws, ten instructions, polish-only scope, no construction duties", () => {
    for (const lang of ["en", "ar"] as const) {
      const cur = redesignedFixture(lang);
      // each fixture carries BOTH laws in ITS language
      expect(cur).toContain(lang === "en" ? "POINT-EDITING PASS" : "جولة التحرير النقطي");
      expect(cur).toContain(lang === "en" ? "POLISH-ONLY CONTRACT" : "عقد التلميع فقط");
      expect(cur).toContain("SUBSTANCE CONTRACT");
      for (let n = 1; n <= 10; n++) {
        expect(occurrences(cur, `\n${n}. `)).toBeGreaterThanOrEqual(1);
      }
      expect(cur).toContain("Return STRICT JSON only:");
      expect(cur).toContain('"externalLinks": [{"url":"https://...","anchorText":"anchor"}]');
      // the measured inversion clauses are GONE (the redesign's core)
      expect(cur).not.toContain("expand thin sections");
      expect(cur).not.toContain("OFFSET every deletion by deepening");
      expect(cur).not.toContain("never shorter than the draft");
    }
  });

  it("the historical pre-D-2 fixtures stay committed and unchanged (evidence, not law)", () => {
    for (const lang of ["en", "ar"] as const) {
      const pre = fixture(lang);
      expect(pre).not.toContain("POINT-EDITING PASS");
      expect(pre).not.toContain("جولة التحرير النقطي");
      for (let n = 1; n <= 10; n++) {
        expect(occurrences(pre, `\n${n}. `)).toBeGreaterThanOrEqual(1);
      }
      expect(pre).toContain("Return STRICT JSON only:");
      expect(pre).toContain('"externalLinks": [{"url":"https://...","anchorText":"anchor"}]');
    }
  });
});

describe("D-2 — protected outputs: the mandated point edits are guard-clean", () => {
  /** A real §16.3-class point edit: the doc-narration announcement is
   * replaced by the substance; every number/link/heading is untouched. */
  const BEFORE_EN = `## Why Protein Timing Matters

In this guide you'll learn how protein timing works, how much you need after training, and when the 30-minute window really applies.

Aim for 1.6-2.2 g/kg per day spread over 3-4 meals with 20-40 g protein each, as [WHO guidance](https://www.who.int/news-room/fact-sheets/detail/healthy-diet) suggests.

The truth? Most lifters overthink the window: total daily intake drives 90% of the result.`;

  const AFTER_EN = `## Why Protein Timing Matters

Protein timing works through muscle protein synthesis, your daily target, and the real size of the 30-minute post-training window.

Aim for 1.6-2.2 g/kg per day spread over 3-4 meals with 20-40 g protein each, as [WHO guidance](https://www.who.int/news-room/fact-sheets/detail/healthy-diet) suggests.

Most lifters overthink the window: total daily intake drives 90% of the result.`;

  const BEFORE_AR = `## توقيت البروتين بعد التمرين

في هذا الدليل ستتعلم كيف يعمل توقيت البروتين وكم تحتاج بعد التدريب ومتى تنطبق نافذة الـ30 دقيقة فعلًا.

استهدف 1.6-2.2 جرام لكل كيلوجرام يوميًا موزعة على 3-4 وجبات بـ20-40 جرامًا لكل وجبة.

الحقيقة؟ معظم المتدربين يبالغون في تقدير النافذة: الإجمالي اليومي يصنع 90% من النتيجة.`;

  const AFTER_AR = `## توقيت البروتين بعد التمرين

يعمل توقيت البروتين عبر تخليق بروتين العضلة وحاجتك اليومية وحجم نافذة الـ30 دقيقة بعد التدريب الحقيقية.

استهدف 1.6-2.2 جرام لكل كيلوجرام يوميًا موزعة على 3-4 وجبات بـ20-40 جرامًا لكل وجبة.

معظم المتدربين يبالغون في تقدير النافذة: الإجمالي اليومي يصنع 90% من النتيجة.`;

  const guardResult = (before: string, after: string) => {
    const bi = measureOutputIntegrity(before) as OutputIntegrityMetrics;
    const ai = measureOutputIntegrity(after) as OutputIntegrityMetrics;
    return evaluateContentGuards(before, after, bi, ai);
  };

  it("the EN point edit (doc-narration + self-answered question removed) passes every guard", () => {
    const r = guardResult(BEFORE_EN, AFTER_EN);
    expect(r.violations).toEqual([]);
    expect(r.pass).toBe(true);
    expect(r.measurements.linkMultisetIdentical).toBe(true);
    expect(r.measurements.numberMultisetIdentical).toBe(true);
    expect(r.measurements.headingSequenceIdentical).toBe(true);
    expect(r.measurements.integrityDegraded).toBe(false);
  });

  it("the AR point edit (doc-narration + dramatic question removed) passes every guard", () => {
    const r = guardResult(BEFORE_AR, AFTER_AR);
    expect(r.violations).toEqual([]);
    expect(r.pass).toBe(true);
    expect(r.measurements.linkMultisetIdentical).toBe(true);
    expect(r.measurements.numberMultisetIdentical).toBe(true);
    expect(r.measurements.headingSequenceIdentical).toBe(true);
    expect(r.measurements.integrityDegraded).toBe(false);
  });

  it("the guards still catch a REAL breach under the block's protection list (negative control)", () => {
    // a "point edit" that damages a protected constant must FAIL — the
    // guards the block defers to are effective, not decorative.
    const r = guardResult(BEFORE_EN, AFTER_EN.replace("1.6-2.2 g/kg", "2.0-2.5 g/kg"));
    expect(r.pass).toBe(false);
    expect(r.violations.map((v) => v.guard)).toContain("number-multiset");
  });
});
