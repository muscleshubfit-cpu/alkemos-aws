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

/** A raw-markdown ARTICLE (two "## " sections) of ≥ n words total. */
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
    const payload = recoverReviewPayload(reviewJson(rawArticle(1100)), BLOG_EXECUTION_WORD_FLOOR);
    expect(payload?.articleMd).toContain("## Section One");
    expect(payload?.keywordCoverage).toBe("good");
  });

  it("pass 2: a prose preamble with a STRAY BRACE before the JSON no longer shadows the payload — and the pre-M2-4 parser alone still fails this exact input (the defect this fixes)", () => {
    const raw = `Analysis {done}. Here is the final review:\n\n${reviewJson(rawArticle(1100))}`;
    // the pre-M2-4 truth: the shared tolerant parser ALONE returns null.
    expect(parseJSON(raw)).toBeNull();
    const payload = recoverReviewPayload(raw, BLOG_EXECUTION_WORD_FLOOR);
    expect(payload?.articleMd).toContain("## Section One");
    expect(payload?.keywordCoverage).toBe("good");
  });

  it("pass 2: a trailing note with a stray brace AFTER the JSON no longer breaks the slice", () => {
    const raw = `${reviewJson(rawArticle(1100))}\n\nNote {for the editor}: done.`;
    const payload = recoverReviewPayload(raw, BLOG_EXECUTION_WORD_FLOOR);
    expect(payload?.articleMd).toContain("## Section Two");
  });

  it("pass 2: with a junk object first and the payload LAST, the payload wins (LAST-first law)", () => {
    const raw = `{"status": "thinking"} middle notes ${reviewJson(rawArticle(1100))}`;
    const payload = recoverReviewPayload(raw, BLOG_EXECUTION_WORD_FLOOR);
    expect(payload?.articleMd).toContain("## Section One");
    expect(payload?.changesSummary).toContain("proofread");
  });

  it("pass 3: a fenced RAW-MARKDOWN response (the «ignored the JSON-only instruction» draw) is wrapped verbatim — fence stripped, article byte-intact", () => {
    const article = rawArticle(1100);
    const raw = "```markdown\n" + article + "\n```";
    const payload = recoverReviewPayload(raw, BLOG_EXECUTION_WORD_FLOOR);
    expect(payload?.articleMd).toBe(article);
    // honest metadata: the wrap invents nothing.
    expect(payload?.keywordCoverage).toBeUndefined();
    expect(payload?.internalLinks).toBeUndefined();
  });

  it("pass 3 guard: raw markdown BELOW the execution floor is NOT wrapped (the wrap reuses the shared floor — no new threshold)", () => {
    expect(recoverReviewPayload(rawArticle(400), BLOG_EXECUTION_WORD_FLOOR)).toBeNull();
  });

  it("pass 3 guard: short junk / a refusal is NOT wrapped", () => {
    expect(recoverReviewPayload("I cannot help with that.", BLOG_EXECUTION_WORD_FLOOR)).toBeNull();
    expect(recoverReviewPayload("not json at all", BLOG_EXECUTION_WORD_FLOOR)).toBeNull();
    expect(recoverReviewPayload("", BLOG_EXECUTION_WORD_FLOOR)).toBeNull();
  });

  it("an answered-but-empty contract (valid JSON, empty articleMd) stays the honest failure class", () => {
    expect(recoverReviewPayload(reviewJson(" "), BLOG_EXECUTION_WORD_FLOOR)).toBeNull();
  });

  it("pass 3 guard: a response that LOOKS like attempted JSON is never wrapped — it falls through to the re-call instead", () => {
    // the contract key present anywhere kills the wrap…
    expect(recoverReviewPayload(`{"articleMd": ""} junk {`, BLOG_EXECUTION_WORD_FLOOR)).toBeNull();
    // …and so does any balanced object that parses as a real JSON object
    // (a wrong-key contract attempt with a full raw article inside).
    const wrongKey = `{"article": ${JSON.stringify(rawArticle(1100))}}`;
    expect(recoverReviewPayload(wrongKey, BLOG_EXECUTION_WORD_FLOOR)).toBeNull();
  });

  it("the shared parser's truncation salvage still rides through the recovery entry (161.5 behavior unchanged)", () => {
    const article = rawArticle(1100);
    // the true max_tokens class: the response tail is CUT mid-string —
    // the tolerant repair closes the dangling string + object.
    const raw = reviewJson(article).slice(0, -40);
    const payload = recoverReviewPayload(raw, BLOG_EXECUTION_WORD_FLOOR);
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

  it("a raw-markdown draw (≥ floor, real section structure) is wrapped and SUCCEEDS at the FIRST call — coverage honestly \"partial\"", async () => {
    state.firstText = rawArticle(1100);
    const out = await reviewAndEnhance("en", filler(1201), OUTLINE, []);
    expect(captured).toHaveLength(1);
    expect(out.source).toBe("firstprov:first-model");
    expect(out.markdown).toContain("## Section Two");
    expect(out.report.keywordCoverage).toBe("partial");
    expect(out.report.changesSummary).toEqual([]);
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
    expect(captured[1]).toContain("FINAL QUALITY REVIEW");
    expect(captured[1]).toContain("LENGTH CONTRACT: the draft below is ~1201 words.");
  });

  it("a raw-markdown draw BELOW the floor is refused by the wrap and rescued by the re-call (guard + fallback interplay)", async () => {
    state.firstText = rawArticle(400);
    state.retryText = reviewJson(rawArticle(1100));
    const out = await reviewAndEnhance("en", filler(1201), OUTLINE, []);
    expect(captured).toHaveLength(2);
    expect(out.source).toBe("retryprov:retry-model");
    expect(out.markdown).toContain("## Section Two");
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

  it("both review-contract parse sites ride the SAME recovery ladder with the shared floor (one law, no fork)", () => {
    expect(PIPE.match(/recoverReviewPayload\(text, BLOG_EXECUTION_WORD_FLOOR\)/g)).toHaveLength(1);
    expect(PIPE.match(/recoverReviewPayload\(retry\.text, BLOG_EXECUTION_WORD_FLOOR\)/g)).toHaveLength(1);
    expect(PIPE.match(/recoverReviewPayload\(second\.text, BLOG_EXECUTION_WORD_FLOOR\)/g)).toHaveLength(1);
    // the recovery lives ONCE in blog-pipeline, NOT in the shared leaf.
    expect(read("src/lib/parse-json.ts")).not.toContain("recoverReviewPayload");
    expect(read("src/lib/parse-json.ts")).toContain("export function parseJSON");
  });

  it("the retry is bounded to exactly ONE JSON-contract re-call and composes the directive on the SAME prompt", () => {
    expect(PIPE).toContain("await reviewChainCall(REVIEW_JSON_REPAIR_DIRECTIVE)");
    expect(PIPE).toContain("ONE\n    // JSON-contract re-call");
    expect(PIPE).toContain("export const REVIEW_JSON_REPAIR_DIRECTIVE =");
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

  it("THE LADDER IS UNTOUCHED (the role-replacement alternative was NOT taken): blog:review keeps its policy and its rotated-leads + gemini-tail ladder", () => {
    const REG = read("src/lib/ai-registry.ts");
    const block = REG.slice(REG.indexOf('"blog:review"'), REG.indexOf('"blog:latin-tokens-ar"'));
    expect(block).toContain("ladder: [...ROTATED_LEADS, GEMINI_TAIL]");
    expect(block).toContain("maxModels: 4");
    expect(block).toContain("timeoutMs: 150_000");
    expect(block).toContain("temperature: 0.4");
    expect(block).toContain("maxTokens: 6400");
  });
});
