import { describe, it, expect, vi, beforeEach } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * SITE-REVIEW M2-4 canary (owner order 2026-12-18 «نفّذ البند التالي غير
 * المنفّذ» — implementation plan
 * docs/archive/SITE-REVIEW-IMPLEMENTATION-PLAN-2026-12-15.md, defect
 * E-02's «invalid review JSON from gemini:gemini-3.5-flash» class).
 *
 * THE MEASURED DEFECT (independent review 2026-12-15, E-02): among the
 * dominant failure texts of the review window's 32/40 failed queue rows
 * sat «invalid review JSON from gemini:gemini-3.5-flash» — a provider
 * that ANSWERED (HTTP 200, non-empty) with a payload the tolerant
 * parser could not turn into the review contract killed the WHOLE P4
 * attempt at the FIRST draw, burning the full generation cost
 * (P0→P3 + the review itself) on rows one prose preamble / one stray
 * brace / one missing JSON wrapper away from a complete article.
 *
 * WHAT M2-4 SHIPPED (and this file pins) — the plan's sanctioned
 * «retry+normalize حتمي» path (NOT the role-replacement alternative):
 *   1. NORMALIZE (deterministic, pure, zero AI): recoverReviewPayload
 *      runs BEFORE any retry/throw — pass 1 the shared tolerant
 *      parseJSON (unchanged), pass 2 every top-level balanced {…}
 *      object LAST-first (a stray-brace preamble/note must not shadow
 *      a complete payload), pass 3 the guarded RAW-MARKDOWN wrap (the
 *      «ignored the JSON-only instruction» draw, wrapped verbatim —
 *      guarded: ≥2 "## " headings, ≥ the shared execution floor, no
 *      "articleMd" key, no balanced object that parses as real JSON).
 *   2. RETRY (deterministic, ONE shot): a JSON-contract re-call on the
 *      SAME prompt with REVIEW_JSON_REPAIR_DIRECTIVE — after the
 *      P4-QUALITY-COOLDOWN mark (the fresh walk skips the degraded
 *      provider in the blog workflows), bounded to exactly ONE, and
 *      the legacy error stays byte-identical naming the ORIGINAL draw
 *      when everything fails (R4 class separation preserved).
 *
 * SITE-REVIEW M2-4-REVIEW HARDENING (owner order 2026-12-18 «معالجة
 * الملاحظات التقنية المتبقية من مراجعة M2-4»): the raw-markdown wrap
 * now additionally requires the DETERMINISTIC EDITORIAL PROOF — the
 * markdown must, on its own, satisfy every deterministically-verifiable
 * editorial requirement the P5 battery measures (rawMarkdownEditorial-
 * violations reusing P5's own gate functions) before a draw carrying NO
 * review metadata may be accepted. The wrap-positive tests below use a
 * GATE-CLEAN fixture for that reason; the full violation matrix + the
 * real-engine provider-switch/cooldown/retry proofs live in the
 * companion canaries blog-review-editorial-proof-m24r.test.ts and
 * blog-review-provider-switch-m24r.test.ts.
 *
 * THE GATES-UNTOUCHED LAW (the plan's «دون إضعاف بوابة المراجعة» +
 * the phase law «لا يُمس أي بوابة جودة أو أرضية أو عتبة»): the wrap
 * invents nothing and bypasses nothing — the recovered markdown rides
 * the SAME P4 word floor and the SAME P5 battery (links/FAQ/MSA/
 * headings are measured from the markdown itself); BLOG_EXECUTION_
 * WORD_FLOOR stays 1000, P5_WORD_FLOOR stays 1000, and the registry's
 * blog:review ladder/policy is untouched (no role replacement).
 */

// ── the AI chain boundary (the r4/m23 mocking pattern, upgraded: the
// REAL tolerant parseJSON is kept via importOriginal — the recovery
// ladder must be exercised against the production parser, and the
// draws are scripted per test through __state). ────────────────────
vi.mock("@/lib/ai-provider", async (importOriginal) => {
  const orig = await importOriginal<typeof import("@/lib/ai-provider")>();
  const captured: string[] = [];
  const state = {
    firstText: "",
    retryText: "",
    retryThrows: false,
  };
  return {
    ...orig,
    __captured: captured,
    __state: state,
    callFreeAIFallbackChain: vi.fn(async (prompt: string) => {
      captured.push(prompt);
      if (prompt.includes("JSON CONTRACT REPAIR")) {
        if (state.retryThrows) {
          throw new Error("[ai-fallback-chain] All AI providers failed.");
        }
        return { text: state.retryText, model: "retry-model", provider: "retryprov" };
      }
      return { text: state.firstText, model: "first-model", provider: "firstprov" };
    }),
  };
});

// The cooldown registry is mocked so the canary can assert the quality
// marks WITHOUT the opt-in env (the P4-QUALITY-COOLDOWN precedent).
vi.mock("@/lib/ai-provider-cooldown", () => ({
  markCooldown: vi.fn(),
}));

import {
  BLOG_EXECUTION_WORD_FLOOR,
  REVIEW_JSON_REPAIR_DIRECTIVE,
  recoverReviewPayload,
  reviewAndEnhance,
  countWords,
  type OutlinePlan,
  type ReviewEditorialContext,
} from "@/lib/blog-pipeline";
import { parseJSON } from "@/lib/ai-provider";
import { markCooldown } from "@/lib/ai-provider-cooldown";
import * as aiProvider from "@/lib/ai-provider";

const state = (aiProvider as unknown as {
  __state: { firstText: string; retryText: string; retryThrows: boolean };
}).__state;
const captured = (aiProvider as unknown as { __captured: string[] }).__captured;

const read = (rel: string): string => readFileSync(join(process.cwd(), rel), "utf8");

/** A markdown-free filler of EXACTLY n words (countWords basis). */
const filler = (n: number) => Array.from({ length: n }, (_, i) => `t${i}`).join(" ");

/** A raw-markdown ARTICLE (two "## " sections) of ≥ n words total —
 * structurally a raw draw but editorially INCOMPLETE (no FAQ section,
 * no authority link, outline headings missing): since M2-4-REVIEW this
 * shape must be REFUSED by the wrap (no proof of the editorial
 * requirements) — the gate-clean twin below is what gets wrapped. */
const rawArticle = (n: number): string => {
  const body = Array.from({ length: Math.max(0, n - 8) }, (_, i) => `w${i}`).join(" ");
  return `## Section One\n\n${body.slice(0, Math.ceil(body.length / 2))}\n\n## Section Two\n\n${body.slice(Math.ceil(body.length / 2))}`;
};

/** The review-contract JSON for an article string. */
const reviewJson = (articleMd: string, extra: Record<string, unknown> = {}) =>
  JSON.stringify({
    articleMd,
    changesSummary: ["proofread"],
    keywordCoverage: "good",
    factCheckNotes: "ok",
    internalLinks: [{ slug: "a", anchorText: "guide" }],
    externalLinks: [{ url: "https://www.who.int/x", anchorText: "WHO guidance" }],
    ...extra,
  });

const OUTLINE: OutlinePlan = {
  title: "How to Recover After a Marathon",
  subtitle: "a complete recovery guide",
  metaDescription: "Recovery steps for the two weeks after a marathon.",
  slugBase: "marathon-recovery",
  sections: ["Why recovery matters", "The first 48 hours", "Week one", "Week two", "Returning to training"],
  lsiKeywords: ["marathon recovery"],
  imagePlan: [],
};

/** The editorial context the parse sites hand the ladder (M2-4-REVIEW:
 * REQUIRED — matches reviewAndEnhance's own construction for this
 * outline without a focus keyword). */
const EDITORIAL: ReviewEditorialContext = {
  lang: "en",
  relevanceHint: OUTLINE.title,
  outlineHeadings: OUTLINE.sections,
};

/** A GATE-CLEAN raw article: ≥1000 BODY-PROSE words (FAQ excluded),
 * the outline's own five H2 sections, one WHO authority link with a
 * grammatical anchor, and a 4-question on-topic FAQ section — every
 * deterministically-verifiable editorial requirement the P5 battery
 * measures, satisfied by the markdown itself. This is the ONLY raw
 * shape the M2-4-REVIEW wrap may accept. */
const gateCleanArticle = (): string => {
  const para = (n: number, seed: number) =>
    Array.from(
      { length: n },
      (_, i) => `recovery word ${seed + i} marathon rebuild patience`,
    ).join(" ");
  // 5 outline sections × ~210 prose words ≈ 1050 body-prose words.
  const section = (title: string, seed: number) =>
    `## ${title}\n\n${para(36, seed)}\n\n${para(36, seed + 36)}`;
  const body = [
    section("Why recovery matters", 1),
    section("The first 48 hours", 100),
    section("Week one", 200),
    section("Week two", 300),
    section("Returning to training", 400),
  ].join("\n\n");
  // One authority link on a grammatical anchor (G4; the domain is on
  // the EDITORIAL_AUTHORITY_DOMAINS whitelist).
  const withAuthority = body.replace(
    "recovery word 1 marathon",
    "proper [healthy diet guidance](https://www.who.int/news-room/fact-sheets/detail/healthy-diet) supports recovery word 1 marathon",
  );
  // 4 on-topic FAQs (each Q+A shares ≥2 meaningful words with the
  // title — "marathon" + "recover/recovery").
  const faq = `## Frequently Asked Questions

**How long does marathon recovery take?**

Most runners need two to three weeks to fully recover after a marathon race.

**What should runners eat to recover after a marathon?**

A mix of carbohydrates and protein within the first hour helps muscles recover after the marathon.

**Is light exercise safe during marathon recovery?**

Yes, easy walking and gentle movement help blood flow while you recover from the marathon effort.

**When can speed work return after marathon recovery?**

Wait until week two or three, once daily soreness has faded, before faster running resumes.`;
  return `${withAuthority}\n\n${faq}`;
};

beforeEach(() => {
  state.firstText = "";
  state.retryText = "";
  state.retryThrows = false;
  captured.length = 0;
  vi.clearAllMocks();
});

// ─────────────────────────────────────────────────────────────────
// 1 · recoverReviewPayload — the pure deterministic normalize ladder
// ─────────────────────────────────────────────────────────────────

describe("M2-4 · recoverReviewPayload (pure normalize)", () => {
  it("pass 1: a valid contract JSON returns as-is (the happy path is untouched)", () => {
    const payload = recoverReviewPayload(reviewJson(rawArticle(1100)), BLOG_EXECUTION_WORD_FLOOR, EDITORIAL);
    expect(payload?.articleMd).toContain("## Section One");
    expect(payload?.keywordCoverage).toBe("good");
    expect(payload?.recoveredVia).toBeUndefined();
  });

  it("pass 2: a prose preamble with a STRAY BRACE before the JSON no longer shadows the payload — and the pre-M2-4 parser alone still fails this exact input (the defect this fixes)", () => {
    const raw = `Analysis {done}. Here is the final review:\n\n${reviewJson(rawArticle(1100))}`;
    // the pre-M2-4 truth: the shared tolerant parser ALONE returns null.
    expect(parseJSON(raw)).toBeNull();
    const payload = recoverReviewPayload(raw, BLOG_EXECUTION_WORD_FLOOR, EDITORIAL);
    expect(payload?.articleMd).toContain("## Section One");
    expect(payload?.keywordCoverage).toBe("good");
  });

  it("pass 2: a trailing note with a stray brace AFTER the JSON no longer breaks the slice", () => {
    const raw = `${reviewJson(rawArticle(1100))}\n\nNote {for the editor}: done.`;
    const payload = recoverReviewPayload(raw, BLOG_EXECUTION_WORD_FLOOR, EDITORIAL);
    expect(payload?.articleMd).toContain("## Section Two");
  });

  it("pass 2: with a junk object first and the payload LAST, the payload wins (LAST-first law)", () => {
    const raw = `{"status": "thinking"} middle notes ${reviewJson(rawArticle(1100))}`;
    const payload = recoverReviewPayload(raw, BLOG_EXECUTION_WORD_FLOOR, EDITORIAL);
    expect(payload?.articleMd).toContain("## Section One");
    expect(payload?.changesSummary).toContain("proofread");
  });

  it("pass 3: a fenced GATE-CLEAN raw article is wrapped verbatim — fence stripped, byte-intact, provenance honestly marked", () => {
    const article = gateCleanArticle();
    const raw = "```markdown\n" + article + "\n```";
    const payload = recoverReviewPayload(raw, BLOG_EXECUTION_WORD_FLOOR, EDITORIAL);
    expect(payload?.articleMd).toBe(article);
    // honest metadata + provenance: the wrap invents nothing.
    expect(payload?.keywordCoverage).toBeUndefined();
    expect(payload?.internalLinks).toBeUndefined();
    expect(payload?.recoveredVia).toBe("raw-markdown-wrap");
  });

  it("pass 3 HARDENING (M2-4-REVIEW): a structurally-raw draw WITHOUT editorial proof is NOT wrapped — the pre-hardening acceptance of this exact shape was the review's finding", () => {
    // 1100 words, 2 headings, floor cleared — but no FAQ section, no
    // authority link, outline headings missing: no proof the editorial
    // review requirements were executed, so the wrap must refuse.
    expect(recoverReviewPayload(rawArticle(1100), BLOG_EXECUTION_WORD_FLOOR, EDITORIAL)).toBeNull();
  });

  it("pass 3 guard: raw markdown BELOW the execution floor is NOT wrapped (the wrap reuses the shared floor — no new threshold)", () => {
    expect(recoverReviewPayload(rawArticle(400), BLOG_EXECUTION_WORD_FLOOR, EDITORIAL)).toBeNull();
  });

  it("pass 3 guard: short junk / a refusal is NOT wrapped", () => {
    expect(recoverReviewPayload("I cannot help with that.", BLOG_EXECUTION_WORD_FLOOR, EDITORIAL)).toBeNull();
    expect(recoverReviewPayload("not json at all", BLOG_EXECUTION_WORD_FLOOR, EDITORIAL)).toBeNull();
    expect(recoverReviewPayload("", BLOG_EXECUTION_WORD_FLOOR, EDITORIAL)).toBeNull();
  });

  it("an answered-but-empty contract (valid JSON, empty articleMd) stays the honest failure class", () => {
    expect(recoverReviewPayload(reviewJson(" "), BLOG_EXECUTION_WORD_FLOOR, EDITORIAL)).toBeNull();
  });

  it("pass 3 guard: a response that LOOKS like attempted JSON is never wrapped — it falls through to the re-call instead", () => {
    // the contract key present anywhere kills the wrap…
    expect(recoverReviewPayload(`{"articleMd": ""} junk {`, BLOG_EXECUTION_WORD_FLOOR, EDITORIAL)).toBeNull();
    // …and so does any balanced object that parses as a real JSON object
    // (a wrong-key contract attempt with a full raw article inside).
    const wrongKey = `{"article": ${JSON.stringify(rawArticle(1100))}}`;
    expect(recoverReviewPayload(wrongKey, BLOG_EXECUTION_WORD_FLOOR, EDITORIAL)).toBeNull();
  });

  it("the shared parser's truncation salvage still rides through the recovery entry (161.5 behavior unchanged)", () => {
    const article = rawArticle(1100);
    // the true max_tokens class: the response tail is CUT mid-string —
    // the tolerant repair closes the dangling string + object.
    const raw = reviewJson(article).slice(0, -40);
    const payload = recoverReviewPayload(raw, BLOG_EXECUTION_WORD_FLOOR, EDITORIAL);
    expect(payload?.articleMd).toContain("## Section One");
  });
});

// ─────────────────────────────────────────────────────────────────
// 2 · reviewAndEnhance — the deterministic retry + normalize wiring
// ─────────────────────────────────────────────────────────────────

describe("M2-4 · reviewAndEnhance (normalize-first, ONE directed re-call)", () => {
  it("a prose-wrapped JSON draw SUCCEEDS at the FIRST call — no re-call burned (normalize, not retry, is the first resort)", async () => {
    state.firstText = `Preamble {note}.\n\n${reviewJson(rawArticle(1100))}`;
    const out = await reviewAndEnhance("en", filler(1201), OUTLINE, []);
    expect(captured).toHaveLength(1);
    expect(out.source).toBe("firstprov:first-model");
    expect(out.markdown).toContain("## Section One");
  });

  it("a GATE-CLEAN raw-markdown draw is wrapped and SUCCEEDS at the FIRST call — coverage honestly \"partial\", empty review metadata", async () => {
    state.firstText = gateCleanArticle();
    const out = await reviewAndEnhance("en", filler(1201), OUTLINE, []);
    expect(captured).toHaveLength(1);
    expect(out.source).toBe("firstprov:first-model");
    expect(out.markdown).toContain("## Returning to training");
    expect(out.markdown).toContain("## Frequently Asked Questions");
    expect(out.report.keywordCoverage).toBe("partial");
    expect(out.report.changesSummary).toEqual([]);
  });

  it("an editorially-UNPROVEN raw draw is refused and rescued by the ONE re-call — whose directive NAMES the measured violations (M2-4-REVIEW)", async () => {
    state.firstText = rawArticle(1100);
    state.retryText = reviewJson(rawArticle(1100));
    const out = await reviewAndEnhance("en", filler(1201), OUTLINE, []);
    expect(captured).toHaveLength(2);
    expect(out.source).toBe("retryprov:retry-model");
    // the re-call directive = the JSON contract repair + the measured
    // editorial violations (the repairDirectiveBlock precedent).
    expect(captured[1].startsWith(REVIEW_JSON_REPAIR_DIRECTIVE)).toBe(true);
    expect(captured[1]).toContain("EDITORIAL PROOF FAILED");
    expect(captured[1]).toContain("no external authority link");
  });

  it("a junk draw → the ONE JSON-contract re-call (same prompt body, directive prepended) → a healthy retry draw SUCCEEDS with the retry's source", async () => {
    state.firstText = "we need to replace these words";
    state.retryText = reviewJson(rawArticle(1100));
    const out = await reviewAndEnhance("en", filler(1201), OUTLINE, []);
    expect(captured).toHaveLength(2);
    expect(out.source).toBe("retryprov:retry-model");
    expect(out.markdown).toContain("## Section One");
    // the re-call rides the SAME prompt with the directive prepended.
    expect(captured[1].startsWith(REVIEW_JSON_REPAIR_DIRECTIVE)).toBe(true);
    // CONTENT-QUALITY-PIPELINE-REDESIGN (2026-12-25): the review prompt's
    // opener changed to the FINAL POLISH PASS — the same-prompt-body
    // assertion rides the new opener.
    expect(captured[1]).toContain("FINAL POLISH PASS");
    expect(captured[1]).toContain("SUBSTANCE CONTRACT: the draft below is ~1201 words");
  });

  it("a raw-markdown draw BELOW the floor is refused by the wrap and rescued by the re-call (guard + fallback interplay)", async () => {
    state.firstText = rawArticle(400);
    state.retryText = reviewJson(rawArticle(1100));
    const out = await reviewAndEnhance("en", filler(1201), OUTLINE, []);
    expect(captured).toHaveLength(2);
    expect(out.source).toBe("retryprov:retry-model");
    expect(out.markdown).toContain("## Section Two");
    // below-floor is a STRUCTURAL refusal — the directive carries no
    // editorial-violation block (nothing editorial to name yet).
    expect(captured[1].startsWith(REVIEW_JSON_REPAIR_DIRECTIVE)).toBe(true);
    expect(captured[1]).not.toContain("EDITORIAL PROOF FAILED");
  });

  it("junk draw + junk retry → the LEGACY message naming the ORIGINAL provider, and BOTH providers' chain scopes are quality-marked", async () => {
    state.firstText = "junk one";
    state.retryText = "junk two";
    await expect(reviewAndEnhance("en", filler(1201), OUTLINE, [])).rejects.toThrow(
      "P4 en: invalid review JSON from firstprov:first-model",
    );
    expect(markCooldown).toHaveBeenCalledWith(
      "chain:firstprov",
      "quality: unparseable review JSON from firstprov/first-model (P4 review contract)",
    );
    expect(markCooldown).toHaveBeenCalledWith(
      "chain:retryprov",
      "quality: unparseable review JSON from retryprov/retry-model (P4 review contract)",
    );
  });

  it("a re-call infra failure (all providers exhausted) never masks the root class — the legacy message still names the ORIGINAL draw", async () => {
    state.firstText = "junk one";
    state.retryThrows = true;
    await expect(reviewAndEnhance("en", filler(1201), OUTLINE, [])).rejects.toThrow(
      "P4 en: invalid review JSON from firstprov:first-model",
    );
  });

  it("CLASS SEPARATION (R4 pin, extended): a parseable-but-SHORT draw takes the LENGTH-REPAIR path, never the JSON re-call — the two one-shot classes never interfere", async () => {
    state.firstText = reviewJson(filler(752)); // parseable, 752w < floor
    await expect(reviewAndEnhance("en", filler(1201), OUTLINE, [])).rejects.toThrow(
      /P4 en: review output too short from firstprov:first-model \(752 words\) AND the length-repair re-call/,
    );
    expect(captured).toHaveLength(2);
    expect(captured[1]).toContain("LENGTH REPAIR — MANDATORY");
    expect(captured[1]).not.toContain("JSON CONTRACT REPAIR");
  });

  it("the healthy path marks NO cooldown (P4-QUALITY-COOLDOWN law preserved)", async () => {
    state.firstText = reviewJson(rawArticle(1100));
    await reviewAndEnhance("en", filler(1201), OUTLINE, []);
    expect(markCooldown).not.toHaveBeenCalled();
  });
});

// ─────────────────────────────────────────────────────────────────
// 3 · source pins — the no-fork law + the gates-untouched law
// ─────────────────────────────────────────────────────────────────

describe("M2-4 · source pins (no fork · ONE re-call · gates untouched)", () => {
  const PIPE = read("src/lib/blog-pipeline.ts");

  it("both review-contract parse sites ride the SAME recovery ladder with the shared floor AND the shared editorial context (one law, no fork)", () => {
    expect(PIPE.match(/recoverReviewPayload\(text, BLOG_EXECUTION_WORD_FLOOR, editorial\)/g)).toHaveLength(1);
    expect(PIPE.match(/recoverReviewPayload\(retry\.text, BLOG_EXECUTION_WORD_FLOOR, editorial\)/g)).toHaveLength(1);
    expect(PIPE.match(/recoverReviewPayload\(second\.text, BLOG_EXECUTION_WORD_FLOOR, editorial\)/g)).toHaveLength(1);
    // the recovery + its editorial proof live ONCE in blog-pipeline,
    // NOT in the shared leaf, and the proof reuses P5's own battery.
    expect(read("src/lib/parse-json.ts")).not.toContain("recoverReviewPayload");
    expect(read("src/lib/parse-json.ts")).toContain("export function parseJSON");
    expect(PIPE).toContain('import { runP5QualityGates } from "./blog-quality-gates"');
    expect(PIPE).not.toContain("function runP5QualityGates(");
  });

  it("the retry is bounded to exactly ONE JSON-contract re-call composed on the SAME prompt (the directive may only be EXTENDED, never replaced)", () => {
    expect(PIPE).toContain("let repairDirective = REVIEW_JSON_REPAIR_DIRECTIVE");
    expect(PIPE).toContain("await reviewChainCall(repairDirective)");
    expect(PIPE).toContain("export const REVIEW_JSON_REPAIR_DIRECTIVE =");
    // the only other re-call is the length-repair class (R4 separation).
    expect(PIPE).toContain("ONE\n    // JSON-contract re-call");
  });

  it("the legacy error message stays byte-identical (the R4 class-separation pin) and names the ORIGINAL draw", () => {
    expect(PIPE).toContain(
      "throw new Error(`P4 ${lang}: invalid review JSON from ${provider}:${model}`)",
    );
  });

  it("the second contract-violating draw marks ITS provider too (the honest quality class)", () => {
    expect(PIPE).toContain(
      "`quality: unparseable review JSON from ${retryProvider}/${retryModel} (P4 review contract)`",
    );
  });

  it("GATES UNTOUCHED: both floors stay at the owner-ordered 1000 (no threshold moved by this frame)", () => {
    expect(PIPE).toContain("export const BLOG_EXECUTION_WORD_FLOOR = 1000");
    expect(read("src/app/api/cron/blog/p5-publish/route.ts")).toContain("const P5_WORD_FLOOR = 1000");
  });

  it("THE LADDER IS GUARD-CONSISTENT (AI-PROVIDERS-REPAIR-R2 2026-12-21): blog:review keeps its policy and lists ONLY the entries the engine can actually serve for a P4 payload — no groq entry while the R3 TPM guard excludes it", () => {
    const REG = read("src/lib/ai-registry.ts");
    const block = REG.slice(REG.indexOf('"blog:review"'), REG.indexOf('"blog:latin-tokens-ar"'));
    // R2 (gap 3): the explicit guard-consistent ladder replaced the
    // shared [...ROTATED_LEADS, GEMINI_TAIL] spread — the spread
    // documented groq entries the engine DROPS for this payload (a
    // contradiction, not documentation). The policy values are
    // untouched.
    expect(block).toContain('model: "gemini-flash-lite-latest"');
    expect(block).toContain('model: "gemini-3.1-flash-lite"');
    expect(block).not.toContain("provider: \"groq\"");
    // the shared spread is not USED by the ladder (the comment block
    // above it explains why — the pin targets the array, not the prose).
    expect(block).not.toContain("ladder: [...ROTATED_LEADS");
    expect(block).toContain("maxModels: 4");
    expect(block).toContain("timeoutMs: 150_000");
    expect(block).toContain("temperature: 0.4");
    expect(block).toContain("maxTokens: 6400");
  });
});
