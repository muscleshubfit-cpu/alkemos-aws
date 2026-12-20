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
 * AI-PROVIDERS-REPAIR-R2 (owner order 2026-12-21, independent-review
 * gap 3 «أصلح التناقض بين ترتيب blog:review وحارس Groq القديم. لا
 * تسجل Groq بديلًا لـP4 طالما أن الحارس يستبعده … أثبت وجود انتقال
 * ناجح إلى مزود مستقل عند تعطل الأساسي، لا مجرد نموذج آخر من
 * المزود نفسه»): the file is REWORKED for the honest measured chain
 * state — the strongest chain holds NO openrouter entry (no measured
 * T3+T4 pass) and the P4 review payload (~10.4-11.1k est) makes the
 * engine's R3 Groq TPM guard drop EVERY groq entry before the network,
 * so the measured P4 set is GEMINI-ONLY today. These canaries now pin
 * exactly that reality:
 *
 *   1. THE GUARD (gap 3 core): a P4-shaped reviewAndEnhance call with
 *      groq KEYED and HEALTHY still NEVER touches groq — the R3 TPM
 *      guard drops it by arithmetic (est ≈ 10.2k > 7200 window; clamp
 *      window < 3800 floor). A groq answer would be a contradiction
 *      of the documented ladder.
 *   2. HONEST P4 DEGRADATION: a junk 200 from the P4 lead (gemini) →
 *      the REAL quality mark lands on chain:gemini → the ONE re-call's
 *      fresh walk SKIPS gemini with ZERO network calls → with no
 *      independent P4 provider measured today the honest throw fires
 *      naming the ORIGINAL draw. The cross-provider transition is
 *      pinned at the engine level (test 4) and by the P2-class
 *      failover canary in ai-provider-p4-guard-failover.test.ts — it
 *      is never CLAIMED for P4 before a battery T4 pass re-admits an
 *      independent provider.
 *   3. RETRY BOUNDED (registry OFF): junk + junk with the cooldown
 *      registry disabled → exactly ONE re-call (two network calls
 *      total), the honest legacy error names the ORIGINAL draw —
 *      never a loop.
 *   4. ENGINE-LEVEL CROSS-PROVIDER SKIP: the quality-class cooldown
 *      (not just the INF-1 quota class) freezes the provider scope —
 *      a direct strongest-chain call on a groq-eligible payload never
 *      touches the cooled gemini; the INDEPENDENT provider (groq)
 *      takes the slot.
 *
 * ENV DANCE (INF-1 precedent): groq + gemini keys (openrouter keyless
 * — the heavy chain carries no OR entry since R2); cooldown registry
 * OPT-IN via AI_PROVIDER_COOLDOWN_MS=1800000 (the blog workflows'
 * value), chain budget 60s, and the state file deleted per test.
 */

process.env.AI_CHAIN_TOTAL_BUDGET_MS = "60000";
process.env.GROQ_API_KEY = "gsk-m24r-canary";
process.env.GEMINI_API_KEY = "gem-m24r-canary";
delete process.env.OPENROUTER_API;
delete process.env.OPENROUTER_API_KEY;
delete process.env.NVIDIA_API_KEY;
delete process.env.CLOUDFLARE_AI_TOKEN;
delete process.env.CLOUDFLARE_ACCOUNT_ID;
delete process.env.AI_COOLDOWN_STATE_FILE;
delete process.env.AI_ROUTER_MODE;
// INF-1 env — the exact value the process-ai-jobs worker and the blog
// workflows run with (AI_PROVIDER_COOLDOWN_MS=1800000).
process.env.AI_PROVIDER_COOLDOWN_MS = "1800000";

const { reviewAndEnhance, BLOG_EXECUTION_WORD_FLOOR } = await import("@/lib/blog-pipeline");
const { callFreeAIFallbackChain, __resetChainRotationForTests, INTERLEAVED_STRONGEST_CHAIN } = await import("@/lib/ai-provider");
const {
  __resetCooldownForTests,
  cooldownState,
  markCooldown,
} = await import("@/lib/ai-provider-cooldown");
const { readFileSync } = await import("node:fs");
const { join } = await import("node:path");

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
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

/** URL-dispatching fetch stub (INF-1 pattern): groq answers the given
 *  body per model (it must NEVER be asked on the P4 path — the guard),
 *  gemini answers `gemBody` (prompts carrying the JSON CONTRACT REPAIR
 *  directive get `gemRepairBody` when provided). Per-URL call counters
 *  are readable via the returned getters. */
function stubEngineFetch(opts: {
  groqBody?: (model: string) => { status?: number; content?: string };
  gemBody: string;
  gemRepairBody?: string;
}): {
  fetch: FetchMock;
  groqCalls: () => number;
  gemCalls: () => number;
} {
  const calls = { groq: 0, gem: 0 };
  const fetchMock = vi.fn(async (url: string | URL, init?: RequestInit) => {
    const u = String(url);
    const prompt = String(init?.body ?? "");
    const isRepair = prompt.includes("JSON CONTRACT REPAIR");
    if (u === GROQ_URL) {
      calls.groq += 1;
      const reqBody = JSON.parse(String(init?.body)) as { model?: string };
      const hit = opts.groqBody?.(String(reqBody.model ?? ""));
      return {
        ok: true,
        status: 200,
        json: async () => ({
          choices: [{ finish_reason: "stop", message: { content: hit?.content ?? "groq healthy answer" } }],
          usage: { prompt_tokens: 10, completion_tokens: 8, total_tokens: 18 },
        }),
        text: async () => "",
      };
    }
    if (GEMINI_URL_RE.test(u)) {
      calls.gem += 1;
      const text = isRepair && opts.gemRepairBody !== undefined ? opts.gemRepairBody : opts.gemBody;
      return {
        ok: true,
        status: 200,
        json: async () => ({
          candidates: [
            { finishReason: "STOP", content: { parts: [{ text }] } },
          ],
          usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 8, totalTokenCount: 18 },
        }),
        text: async () => "",
      };
    }
    throw new Error(`unexpected fetch URL in M2-4-REVIEW engine canary: ${u}`);
  });
  vi.stubGlobal("fetch", fetchMock);
  return { fetch: fetchMock, groqCalls: () => calls.groq, gemCalls: () => calls.gem };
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

describe("M2-4-REVIEW · the real engine — guard, honest P4 degradation, ONE retry", () => {
  const ENV = { ...process.env };

  beforeEach(() => {
    process.env.AI_PROVIDER_COOLDOWN_MS = "1800000";
    delete process.env.AI_PROVIDER_COOLDOWN;
    delete process.env.AI_COOLDOWN_STATE_FILE;
    __resetCooldownForTests({ deleteFile: true });
    // deterministic rotation: with no openrouter/nvidia entries in the
    // heavy chain every strongest call starts at the groq anchor —
    // which the P4 guard then drops (the assertion of this file).
    __resetChainRotationForTests();
  });

  afterEach(() => {
    process.env = { ...ENV };
    vi.unstubAllGlobals();
    __resetCooldownForTests({ deleteFile: true });
  });

  it("THE GUARD (R2 gap 3): a P4-shaped review call NEVER touches groq — keyed, healthy, and dropped anyway by the R3 TPM guard; gemini serves the contract", async () => {
    const { groqCalls, gemCalls } = stubEngineFetch({
      gemBody: reviewJson(rawArticle(1100)),
    });

    const out = await reviewAndEnhance("en", filler(1201), OUTLINE, []);

    // served by the measured P4 provider — gemini (the guard-eligible set).
    expect(out.source.startsWith("gemini:")).toBe(true);
    expect(out.markdown).toContain("## Section One");
    // THE GUARD PROOF: groq was keyed and healthy the whole time, and the
    // P4 payload (~12k prompt chars + 6400 + 800 ≈ 10.2k est > the 7.2k
    // TPM window with a clamp below the 3800 floor) dropped every groq
    // entry BEFORE the network — zero groq calls, ever.
    expect(groqCalls()).toBe(0);
    expect(gemCalls()).toBe(1);
  });

  it("HONEST P4 DEGRADATION: a junk 200 from the P4 lead (gemini) → the REAL quality mark lands → the ONE re-call's fresh walk SKIPS gemini with ZERO network calls → the honest throw names the original draw (no independent P4 provider is measured today — never claimed)", async () => {
    const { groqCalls, gemCalls } = stubEngineFetch({
      gemBody: "we need to replace these words", // the measured junk class
    });

    await expect(reviewAndEnhance("en", filler(1201), OUTLINE, [])).rejects.toThrow(
      "P4 en: invalid review JSON from gemini:",
    );

    // the guard kept groq out of BOTH draws (junk draw + re-call).
    expect(groqCalls()).toBe(0);
    // exactly ONE honest junk draw — the re-call's fresh walk skipped the
    // cooling gemini entries without a single network call, and with no
    // other guard-eligible provider the chain failed honestly.
    expect(gemCalls()).toBe(1);
    // the cooldown mark is REAL and honest (quality class, 30-min TTL).
    const cd = cooldownState("chain:gemini");
    expect(cd).not.toBeNull();
    expect(cd!.until).toBeGreaterThan(Date.now() + 29 * 60_000);
    expect(cd!.reason).toMatch(/^quality: unparseable review JSON from gemini\//);
    expect(cd!.reason).toContain("(P4 review contract)");
  });

  it("the re-call is BOUNDED to ONE and the legacy error names the ORIGINAL draw: registry OFF → junk + junk = exactly two network calls total, never a loop", async () => {
    // The cooldown registry is the blog workflows' OPT-IN — with it off,
    // the re-call gives the SAME provider a directed second draw.
    delete process.env.AI_PROVIDER_COOLDOWN_MS;
    delete process.env.AI_PROVIDER_COOLDOWN;
    const { groqCalls, gemCalls } = stubEngineFetch({
      gemBody: "junk one",
      gemRepairBody: "second junk answer", // the re-call ALSO answers junk
    });

    await expect(reviewAndEnhance("en", filler(1201), OUTLINE, [])).rejects.toThrow(
      "P4 en: invalid review JSON from gemini:",
    );

    // exactly ONE original draw + ONE re-call — never a loop.
    expect(groqCalls()).toBe(0);
    expect(gemCalls()).toBe(2);
    // the registry is OFF in this scenario — no cooldown marks land
    // (the opt-in law); the honest error names the ORIGINAL draw.
    expect(cooldownState("chain:gemini")).toBeNull();
  });

  it("ENGINE-LEVEL CROSS-PROVIDER SKIP: the quality-class cooldown (not just the INF-1 quota class) freezes the provider scope — a direct strongest-chain call on a groq-ELIGIBLE payload never touches the cooled gemini, and the INDEPENDENT provider takes the slot", async () => {
    markCooldown(
      "chain:gemini",
      "quality: unparseable review JSON from gemini/gemini-flash-lite-latest (P4 review contract)",
    );
    const { groqCalls, gemCalls } = stubEngineFetch({
      gemBody: "should never be requested",
    });

    // A LIGHT payload (no P4 guard): the walk may use groq — and MUST:
    // gemini is provider-scope cooled, so the independent provider serves.
    const r = await callFreeAIFallbackChain("M2-4-REVIEW engine-level skip", {
      tag: "test:m24r",
      maxModels: 4,
      timeoutMs: 5_000,
    });
    expect(r.provider).toBe("groq");
    expect(r.model).toBe("openai/gpt-oss-120b");
    expect(gemCalls()).toBe(0); // the cooled provider: ZERO network calls
    expect(groqCalls()).toBe(1); // the independent provider took the slot
  });

  it("SOURCE PIN: the quality mark, the provider scope, the ONE re-call, and the SHARED production prompt are the M2-4/R2 laws, unchanged by the rework (the caller marks, the engine skips, the battery measures the same surface)", () => {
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
    // R2 (gap 1): the P4 prompt is composed by the SHARED contract
    // builder (the battery's T4 measures the SAME surface) and the
    // heavy chain carries no openrouter entry (gap 2).
    expect(PIPE).toContain('from "./blog-p4-review-contract"');
    expect(PIPE).toContain("buildP4ReviewPrompt({");
    // R2 (gap 2): the heavy chain carries NO openrouter entry — not in
    // the real chain constant (comments may discuss the law).
    expect(INTERLEAVED_STRONGEST_CHAIN.some((e) => e.provider === "openrouter")).toBe(false);
    expect(
      INTERLEAVED_STRONGEST_CHAIN.some((e) => e.model === "nvidia/nemotron-3.5-super-vl:free"),
    ).toBe(false);
    // the guard itself (gap 3): the R3 clamp law with its floor.
    expect(ENGINE).toContain("GROQ_CLAMP_FLOOR");
  });
});
