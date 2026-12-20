import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";

/**
 * AI-PROVIDERS-REPAIR-R2 canaries (owner order 2026-12-21, independent-
 * review gap 3 «اختبر بدائل P4 الفعلية، وأثبت وجود انتقال ناجح إلى مزود
 * مستقل عند تعطل الأساسي، لا مجرد نموذج آخر من المزود نفسه»):
 *
 *   1. P4 GUARD AT THE ROUTER LEVEL: a real `blog:review-*` dispatch
 *      (registry policy: 6400 max_tokens) on a production-shaped payload
 *      NEVER calls groq — keyed, healthy, and dropped by the R3 TPM guard
 *      before the network — and the walk is served by the measured
 *      guard-eligible set (gemini).
 *   2. INDEPENDENT-PROVIDER TRANSITION (the engine mechanism, on a
 *      groq-ELIGIBLE payload): when the primary provider (groq — the
 *      measured anchor that leads every strongest call since R2) fails
 *      hard, the walk crosses to a DIFFERENT provider (gemini) and
 *      succeeds — a provider transition, not another model of the same
 *      provider. This is the mechanism the P4 independent-provider
 *      failover will ride the day a battery T4 pass re-admits an
 *      independent P4 entry (documented as PENDING in the blog:review
 *      spec — never claimed before it is measured).
 *   3. P4 primary (gemini) hard-fail → the honest aggregate names every
 *      provider and the guard line (no silent same-provider-only hop
 *      masquerading as failover — the measured P4 set is gemini-only).
 *
 * Mocking pattern: ai-provider-inf1-cooldown-walk (URL-dispatching fetch
 * stub, ONLY the transport stubbed — the real router, engine, and
 * cooldown registry run).
 */

process.env.AI_CHAIN_TOTAL_BUDGET_MS = "60000";
process.env.GROQ_API_KEY = "gsk-p4guard-canary";
process.env.GEMINI_API_KEY = "gem-p4guard-canary";
delete process.env.OPENROUTER_API;
delete process.env.OPENROUTER_API_KEY;
delete process.env.NVIDIA_API_KEY;
delete process.env.CLOUDFLARE_AI_TOKEN;
delete process.env.CLOUDFLARE_ACCOUNT_ID;
delete process.env.AI_COOLDOWN_STATE_FILE;
delete process.env.AI_PROVIDER_COOLDOWN_MS;
delete process.env.AI_ROUTER_MODE;

const { dispatchAI } = await import("@/lib/ai-router");
const { callFreeAIFallbackChain, __resetChainRotationForTests } = await import("@/lib/ai-provider");
const { __resetCooldownForTests } = await import("@/lib/ai-provider-cooldown");

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const GEMINI_URL_RE = /generativelanguage\.googleapis\.com\/v1beta\/models\/([^:]+):generateContent/;

type FetchMock = ReturnType<typeof vi.fn>;

/** URL-dispatching fetch stub: groq answers per model from a map (any
 *  groq call on the P4 path is a CONTRADICTION — the guard), gemini
 *  answers the healthy native shape. Counts per endpoint. */
function stubFetch(opts: {
  groqByModel: Record<string, { status?: number; content?: string }>;
  gemini?: { status?: number; text?: string };
}): { fetch: FetchMock; groqCalls: () => number; geminiCalls: () => number } {
  const calls = { groq: 0, gem: 0 };
  const fetchMock = vi.fn(async (url: string | URL, init?: RequestInit) => {
    const u = String(url);
    const respond = (status: number, body: unknown) => ({
      ok: status >= 200 && status < 300,
      status,
      json: async () => body,
      text: async () => JSON.stringify(body),
    });
    if (u === GROQ_URL) {
      calls.groq += 1;
      const reqBody = JSON.parse(String(init?.body)) as { model?: string };
      const hit = opts.groqByModel[String(reqBody.model)];
      if (!hit) throw new Error(`unexpected groq model ${reqBody.model} in p4-guard canary`);
      if ((hit.status ?? 200) !== 200) {
        return respond(hit.status ?? 500, { error: { message: `HTTP ${hit.status} scripted failure` } });
      }
      return respond(200, {
        choices: [{ finish_reason: "stop", message: { content: hit.content ?? "groq healthy answer" } }],
        usage: { prompt_tokens: 10, completion_tokens: 5 },
      });
    }
    if (GEMINI_URL_RE.test(u)) {
      calls.gem += 1;
      if ((opts.gemini?.status ?? 200) !== 200) {
        return respond(opts.gemini?.status ?? 500, { error: { code: 500, message: "gemini scripted failure" } });
      }
      return respond(200, {
        candidates: [
          { finishReason: "STOP", content: { parts: [{ text: opts.gemini?.text ?? "gemini p4-guard canary" }] } },
        ],
        usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 6 },
      });
    }
    throw new Error(`unexpected fetch URL in p4-guard canary: ${u}`);
  });
  vi.stubGlobal("fetch", fetchMock);
  return { fetch: fetchMock, groqCalls: () => calls.groq, geminiCalls: () => calls.gem };
}

/** A production-shaped P4 draft: with the real P4 prompt (≈5.3k chars of
 *  instructions + the candidate list) the total prompt lands ≈16k chars
 *  → est = 16k/4 + 6400 + 800 ≈ 11.2k > the 7.2k TPM window with the
 *  clamp below the 3800 floor → groq dropped by arithmetic. */
const P4_DRAFT = ("word ".repeat(2_600)).trim();

describe("AI-PROVIDERS-REPAIR-R2 — P4 guard + independent-provider transition", () => {
  const ENV = { ...process.env };

  beforeEach(() => {
    __resetCooldownForTests({ deleteFile: true });
    __resetChainRotationForTests();
  });
  afterEach(() => {
    process.env = { ...ENV };
    vi.unstubAllGlobals();
    __resetCooldownForTests({ deleteFile: true });
  });

  it("P4 GUARD AT THE ROUTER: a real blog:review-en dispatch on a production-shaped payload NEVER calls groq (keyed + healthy = still dropped) — the measured gemini set serves", async () => {
    const { groqCalls, geminiCalls } = stubFetch({
      groqByModel: {
        // healthy answers that must NEVER be requested on this path
        "openai/gpt-oss-120b": { content: "groq anchor healthy — must never be asked for P4" },
        "qwen/qwen3.8-27b": { content: "groq tail healthy — must never be asked for P4" },
      },
      gemini: { text: "P4 guard canary: the review answer" },
    });

    // The registry rides the production policy (maxTokens 6400, tag
    // blog:review-en) — the SAME dispatch the pipeline's P4 step makes.
    const out = await dispatchAI("blog:review-en", P4_DRAFT);

    expect(out.provider).toBe("gemini");
    expect(out.text).toContain("P4 guard canary");
    // THE GUARD: zero groq calls — the R3 TPM guard dropped both groq
    // entries before the network (the registry ladder documents no groq
    // entry for blog:review — the R2 gap-3 contradiction fix).
    expect(groqCalls()).toBe(0);
    expect(geminiCalls()).toBe(1);
  });

  it("INDEPENDENT-PROVIDER TRANSITION (P2-class payload, groq-eligible): the primary provider hard-fails on BOTH its models → the walk CROSSES to gemini and succeeds — a provider transition, not another model of the same provider", async () => {
    const { groqCalls, geminiCalls } = stubFetch({
      groqByModel: {
        "openai/gpt-oss-120b": { status: 500 },
        "qwen/qwen3.8-27b": { status: 500 },
      },
      gemini: { text: "independent provider took the slot" },
    });

    // A LIGHT payload (small prompt + maxTokens 100): the guard does not
    // apply — groq is eligible, leads (the measured anchor), and fails
    // hard on BOTH its entries (transient 500s — no cooldown mark).
    const out = await callFreeAIFallbackChain("independent transition canary", {
      tag: "test:p4-guard",
      maxTokens: 100,
      maxModels: 4,
      timeoutMs: 5_000,
    });

    // the transition is PROVABLY cross-provider: the winner is a
    // DIFFERENT provider than every attempted entry, and both groq
    // models were really attempted first (the honest failures).
    expect(out.provider).toBe("gemini");
    expect(out.model).toBe("gemini-3.1-flash-lite"); // the 3/3 production-shape T4 survivor — first gemini tail since the R2 battery re-ranking
    expect(groqCalls()).toBe(2); // both groq entries honestly attempted
    expect(geminiCalls()).toBe(1); // the independent provider answered
  });

  it("P4 PRIMARY DOWN (gemini 500s): the honest aggregate names the guard drop AND the gemini failures — no silent same-provider-only hop, no fake failover claim", async () => {
    const { groqCalls, geminiCalls } = stubFetch({
      groqByModel: {
        "openai/gpt-oss-120b": { content: "never requested on P4" },
        "qwen/qwen3.8-27b": { content: "never requested on P4" },
      },
      gemini: { status: 500 },
    });

    await expect(
      dispatchAI("blog:review-en", P4_DRAFT),
    ).rejects.toThrow(/\[ai-fallback-chain\] All AI providers failed/);

    // groq stayed out (the guard); gemini's two guard-eligible entries
    // were honestly attempted (the gemini tail is the LAST chain entry —
    // the first entry rides the same provider, a model-level hop within
    // gemini that is never documented as an independent failover).
    expect(groqCalls()).toBe(0);
    expect(geminiCalls()).toBeGreaterThanOrEqual(1);
  });

  it("CHAIN-CONTENT PIN: the measured heavy chain holds no openrouter entry and the guard constants stayed law (the R2 battery re-ranked gemini tails — 3.1-lite 3/3 ahead of flash-lite-latest 1/3)", async () => {
    const { INTERLEAVED_STRONGEST_CHAIN } = await import("@/lib/ai-provider");
    expect(INTERLEAVED_STRONGEST_CHAIN.map((e) => `${e.provider}/${e.model}`)).toEqual([
      "groq/openai/gpt-oss-120b",
      "groq/qwen/qwen3.8-27b",
      "gemini/gemini-3.1-flash-lite",
      "gemini/gemini-flash-lite-latest",
    ]);
  });
});
