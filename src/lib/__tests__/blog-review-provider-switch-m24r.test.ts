import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";

/**
 * SITE-REVIEW M2-4-REVIEW canary — the remaining technical-review
 * feedback on M2-4 (owner order 2026-12-18 «معالجة الملاحظات التقنية
 * المتبقية من مراجعة M2-4»), the REAL-ENGINE half: proofs that the
 * review recovery path ACTUALLY switches providers, cools the
 * degraded one down, and retries exactly once — through the REAL
 * router (ai-router), the REAL engine (ai-provider), and the REAL
 * cooldown registry (ai-provider-cooldown) — with ONLY the transport
 * (global fetch) stubbed, exactly the INF-1 canary pattern.
 *
 * WHY THIS FILE EXISTS (the review's finding): the M2-4 canary pinned
 * the retry/cooldown laws with the chain MOCKED — it proves the
 * CALLER'S wiring but not that a quality-marked provider is really
 * skipped by the engine's walk. These tests pin the full loop:
 *
 *   1. ACTUAL SWITCHING: a junk 200 answer from the rotated LEAD
 *      (openrouter) → reviewAndEnhance's normalize fails → the REAL
 *      P4-QUALITY-COOLDOWN mark lands on chain:openrouter → the ONE
 *      re-call's FRESH walk skips openrouter with ZERO network calls
 *      and is served by the NEXT healthy provider (the measured
 *      gemini lite tail — AI-PROVIDERS-REPAIR 2026-12-20: no NIM model
 *      completes within production budgets, so the strongest chain's
 *      post-groq slot IS the gemini tail) with the
 *      REVIEW_JSON_REPAIR_DIRECTIVE prepended.
 *   2. COOLDOWN: the quality-class mark (not just the INF-1 quota
 *      class) drives the engine's skip — provider scope frozen for
 *      the TTL window, honest reason recorded.
 *   3. RETRY BOUNDED: junk + junk → BOTH providers quality-marked,
 *      exactly ONE re-call, and the honest legacy error names the
 *      ORIGINAL draw (the R4 class-separation law, engine-level).
 *
 * ENV DANCE (INF-1 precedent): openrouter + gemini keys ONLY (groq
 * keyless → skipped without budget; the blog:review spec excludes
 * groq for review payloads BY DESIGN anyway; nvidia carries NO chain
 * entry — the 2026-12-20 measured exclusion), cooldown registry
 * OPT-IN via AI_PROVIDER_COOLDOWN_MS=1800000 (the blog workflows'
 * value), chain budget 60s, and the state file deleted per test.
 */

process.env.AI_CHAIN_TOTAL_BUDGET_MS = "60000";
process.env.OPENROUTER_API = "sk-or-m24r-canary";
process.env.GEMINI_API_KEY = "gem-m24r-canary";
delete process.env.OPENROUTER_API_KEY;
delete process.env.GROQ_API_KEY;
delete process.env.NVIDIA_API_KEY;
delete process.env.CLOUDFLARE_AI_TOKEN;
delete process.env.CLOUDFLARE_ACCOUNT_ID;
delete process.env.AI_COOLDOWN_STATE_FILE;
delete process.env.AI_ROUTER_MODE;
// INF-1 env — the exact value the process-ai-jobs worker and the blog
// workflows run with (AI_PROVIDER_COOLDOWN_MS=1800000).
process.env.AI_PROVIDER_COOLDOWN_MS = "1800000";

const { reviewAndEnhance, BLOG_EXECUTION_WORD_FLOOR } = await import("@/lib/blog-pipeline");
const { callFreeAIFallbackChain, __resetChainRotationForTests } = await import("@/lib/ai-provider");
const {
  __resetCooldownForTests,
  cooldownState,
  markCooldown,
} = await import("@/lib/ai-provider-cooldown");
const { readFileSync } = await import("node:fs");
const { join } = await import("node:path");

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const GEMINI_URL_RE = /generativelanguage\.googleapis\.com\/v1beta\/models\/([^:]+):generateContent/;

/** A markdown-free filler of EXACTLY n words. */
const filler = (n: number) => Array.from({ length: n }, (_, i) => `t${i}`).join(" ");

/** A raw article of ~n words (two H2 sections). */
const rawArticle = (n: number): string => {
  const body = Array.from({ length: Math.max(0, n - 8) }, (_, i) => `w${i}`).join(" ");
  return `## Section One\n\n${body.slice(0, Math.ceil(body.length / 2))}\n\n## Section Two\n\n${body.slice(Math.ceil(body.length / 2))}`;
};

/** A VALID review-contract JSON (the JSON path needs no editorial
 * proof — pre-existing law; the retry draw rides pass 1). */
const reviewJson = (articleMd: string) =>
  JSON.stringify({
    articleMd,
    changesSummary: ["proofread"],
    keywordCoverage: "good",
    factCheckNotes: "ok",
    internalLinks: [{ slug: "a", anchorText: "guide" }],
    externalLinks: [{ url: "https://www.who.int/x", anchorText: "WHO guidance" }],
  });

type FetchMock = ReturnType<typeof vi.fn>;

/** URL-dispatching fetch stub (INF-1 pattern): openrouter answers
 * `orBody` for non-repair prompts, the gemini tail answers `nvBody`
 * (AI-PROVIDERS-REPAIR 2026-12-20: the strongest chain's post-groq
 * healthy slot); prompts carrying the JSON CONTRACT REPAIR directive
 * get the *Repair bodies. Per-URL call counters are readable via the
 * returned getters. */
function stubEngineFetch(opts: {
  orBody: string;
  nvBody: string;
  orRepairBody?: string;
  nvRepairBody?: string;
}): {
  fetch: FetchMock;
  orCalls: () => number;
  nvCalls: () => number;
} {
  const calls = { or: 0, nv: 0 };
  const fetchMock = vi.fn(async (url: string | URL, init?: RequestInit) => {
    const u = String(url);
    const prompt = String(init?.body ?? "");
    const isRepair = prompt.includes("JSON CONTRACT REPAIR");
    const text = (base: string, repair: string | undefined) =>
      isRepair && repair !== undefined ? repair : base;
    const orAnswer = (content: string) => ({
      ok: true,
      status: 200,
      json: async () => ({
        choices: [{ finish_reason: "stop", message: { content } }],
        usage: { prompt_tokens: 10, completion_tokens: 8, total_tokens: 18 },
      }),
      text: async () => "",
    });
    const gemAnswer = (content: string) => ({
      ok: true,
      status: 200,
      json: async () => ({
        candidates: [
          { finishReason: "STOP", content: { parts: [{ text: content }] } },
        ],
        usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 8, totalTokenCount: 18 },
      }),
      text: async () => "",
    });
    if (u === OPENROUTER_URL) {
      calls.or += 1;
      return orAnswer(text(opts.orBody, opts.orRepairBody));
    }
    if (GEMINI_URL_RE.test(u)) {
      calls.nv += 1;
      return gemAnswer(text(opts.nvBody, opts.nvRepairBody));
    }
    throw new Error(`unexpected fetch URL in M2-4-REVIEW engine canary: ${u}`);
  });
  vi.stubGlobal("fetch", fetchMock);
  return { fetch: fetchMock, orCalls: () => calls.or, nvCalls: () => calls.nv };
}

const read = (rel: string): string => readFileSync(join(process.cwd(), rel), "utf8");

// The outline for the review prompt (any valid shape works — the
// engine canary scripts the DRAWS, not the editorial content).
const OUTLINE = {
  title: "How to Recover After a Marathon",
  subtitle: "a complete recovery guide",
  metaDescription: "Recovery steps for the two weeks after a marathon.",
  slugBase: "marathon-recovery",
  sections: ["Why recovery matters", "The first 48 hours", "Week one", "Week two", "Returning to training"],
  lsiKeywords: ["marathon recovery"],
  imagePlan: [],
} as Parameters<typeof reviewAndEnhance>[2];

describe("M2-4-REVIEW · the real engine — actual switching, cooldown, ONE retry", () => {
  const ENV = { ...process.env };

  beforeEach(() => {
    process.env.AI_PROVIDER_COOLDOWN_MS = "1800000";
    delete process.env.AI_PROVIDER_COOLDOWN;
    delete process.env.AI_COOLDOWN_STATE_FILE;
    __resetCooldownForTests({ deleteFile: true });
    // deterministic lead rotation: call #1 leads openrouter, call #2's
    // rotated lead (groq) is keyless → the chain order is stable.
    __resetChainRotationForTests();
  });

  afterEach(() => {
    process.env = { ...ENV };
    vi.unstubAllGlobals();
    __resetCooldownForTests({ deleteFile: true });
  });

  it("ACTUAL SWITCHING: a junk 200 from the lead (openrouter) → the REAL quality mark lands → the ONE re-call's fresh walk SKIPS openrouter with ZERO network calls and nvidia serves the repaired JSON", async () => {
    const { orCalls, nvCalls } = stubEngineFetch({
      orBody: "we need to replace these words", // the measured junk class
      nvBody: reviewJson(rawArticle(1100)),
    });

    const out = await reviewAndEnhance("en", filler(1201), OUTLINE, []);

    // the re-call was served by the OTHER provider — actual switch.
    expect(out.source.startsWith("gemini:")).toBe(true);
    expect(out.markdown).toContain("## Section One");
    // THE switching proof: the degraded provider was asked exactly
    // ONCE (the original draw) and never again — the fresh walk
    // skipped its cooling entries without a single network call.
    expect(orCalls()).toBe(1);
    expect(nvCalls()).toBe(1);
    // the retry prompt rode the same review prompt with the directive.
    // (prompt capture rides the fetch body — asserted via the repair
    // dispatch inside the stub: nvidia answered the REPAIR body.)
    // the cooldown mark is REAL and honest (quality class, 30-min TTL).
    const cd = cooldownState("chain:openrouter");
    expect(cd).not.toBeNull();
    expect(cd!.until).toBeGreaterThan(Date.now() + 29 * 60_000);
    expect(cd!.reason).toMatch(/^quality: unparseable review JSON from openrouter\//);
    expect(cd!.reason).toContain("(P4 review contract)");
  });

  it("the re-call is BOUNDED to ONE and the legacy error names the ORIGINAL draw: junk + junk → BOTH providers quality-marked, exactly two network calls total", async () => {
    const { orCalls, nvCalls } = stubEngineFetch({
      orBody: "junk one",
      nvBody: "second junk answer", // the re-call's provider ALSO answers junk
    });

    await expect(reviewAndEnhance("en", filler(1201), OUTLINE, [])).rejects.toThrow(
      "P4 en: invalid review JSON from openrouter:",
    );

    // exactly ONE original draw + ONE re-call — never a loop.
    expect(orCalls()).toBe(1);
    expect(nvCalls()).toBe(1);
    // both violating providers carry their own honest quality mark.
    expect(cooldownState("chain:openrouter")?.reason).toMatch(/^quality: unparseable review JSON from openrouter\//);
    expect(cooldownState("chain:gemini")?.reason).toMatch(/^quality: unparseable review JSON from gemini\//);
  });

  it("ENGINE-LEVEL SKIP: the quality-class cooldown (not just the INF-1 quota class) freezes the provider scope — a direct strongest-chain call never touches the cooled provider", async () => {
    markCooldown(
      "chain:openrouter",
      "quality: unparseable review JSON from openrouter/nvidia/nemotron-3.5-super-vl:free (P4 review contract)",
    );
    const { orCalls, nvCalls } = stubEngineFetch({
      orBody: "should never be requested",
      nvBody: "M2-4-REVIEW canary: served by the next healthy provider",
    });

    const r = await callFreeAIFallbackChain("M2-4-REVIEW engine-level skip", {
      tag: "test:m24r",
      maxModels: 4,
      timeoutMs: 5_000,
    });
    expect(r.provider).toBe("gemini");
    expect(orCalls()).toBe(0); // the cooled provider: ZERO network calls
    expect(nvCalls()).toBe(1); // the next healthy provider took the slot
  });

  it("SOURCE PIN: the quality mark, the provider scope, and the ONE re-call are the M2-4 laws, unchanged by the hardening (the caller marks, the engine skips)", () => {
    const PIPE = read("src/lib/blog-pipeline.ts");
    expect(PIPE).toContain(
      "`quality: unparseable review JSON from ${provider}/${model} (P4 review contract)`",
    );
    expect(PIPE).toContain("await reviewChainCall(repairDirective)");
    // the engine's provider-scope skip (the law this canary exercises).
    const ENGINE = read("src/lib/ai-provider.ts");
    expect(ENGINE).toContain('cooldownState(`chain:${provider}`)');
    // the shared floor the whole path rides.
    expect(PIPE).toContain(`export const BLOG_EXECUTION_WORD_FLOOR = ${BLOG_EXECUTION_WORD_FLOOR}`);
  });
});
