import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";

/**
 * INF-1 canary (AI-OPERATIONAL-TEST-PLAN §2-أ, T5/S5-2) — the provider
 * EXHAUSTION circuit breaker AT THE CHAIN-WALK LEVEL. The registry unit
 * laws and the INF-3 scope matrix are covered by ai-provider-cooldown
 * and ai-provider-p1-cooldown-scope; this file pins the OPERATIONAL
 * atoms the live worker proved on 2026-11-16/17 (runs 43944757410 ·
 * 43943421512 · 43926112257 · 44078904052) — UPDATED by
 * AI-PROVIDERS-REPAIR (2026-12-20) to the live-measured Groq scope law:
 *
 *   1. A Groq TPD/daily 429 names ONE model («Rate limit reached for
 *      model `X` in organization …») — Groq's TPM/TPD buckets are PER
 *      MODEL per org. It cools ONLY that model (chain:groq:X) — the
 *      provider's OTHER models keep serving. The 2026-12-20 production
 *      evidence: gpt-oss-120b's daily 429 froze gpt-oss-20b and
 *      qwen3.8-27b for 30 minutes while both carried healthy buckets —
 *      the strongest chain starved with "All AI providers failed"
 *      (queue rows 2026-12-19→20). Within the window the cooled model
 *      is skipped WITHOUT a network call and WITHOUT consuming
 *      maxModels attempt budget.
 *   2. A per-minute TPM 429 (seconds-scale hint, the run-44078904052
 *      signature) is TRANSIENT — nothing is frozen, the provider's next
 *      entries still get real calls in the same walk.
 *   3. When everything else fails too, the aggregate error reports the
 *      cooldown honestly ("quota-cooldown until … — entries skipped, no
 *      call made") — never pretends the skipped scope answered.
 *
 * NOTE on the env dance: AI_CHAIN_TOTAL_BUDGET_MS is a module-load
 * constant (set BEFORE the dynamic import); the cooldown registry reads
 * its env at call time. The FAST chain is used on purpose — it never
 * rotates the lead (groq-first by design), so the walk order is
 * deterministic test-to-test regardless of the module's chainCallSeq.
 * AI-PROVIDERS-REPAIR: the healthy "next provider" of the fast chain is
 * now the GEMINI tail (measured 2026-12-20: no NIM model completes
 * within production budgets — the old nvidia/lightning slot burned
 * even T1's 400t budget on reasoning), so the canary mocks Gemini's
 * NATIVE generativelanguage shape.
 */

process.env.AI_CHAIN_TOTAL_BUDGET_MS = "60000";
process.env.GROQ_API_KEY = "gsk_inf1_canary";
process.env.GEMINI_API_KEY = "gem_inf1_canary";
delete process.env.OPENROUTER_API;
delete process.env.OPENROUTER_API_KEY;
delete process.env.NVIDIA_API_KEY;
delete process.env.CLOUDFLARE_AI_TOKEN;
delete process.env.CLOUDFLARE_ACCOUNT_ID;
delete process.env.AI_COOLDOWN_STATE_FILE;
// INF-1 env — the exact value the process-ai-jobs worker runs with
// (workflow env AI_PROVIDER_COOLDOWN_MS=1800000, printed by live runs).
process.env.AI_PROVIDER_COOLDOWN_MS = "1800000";

const { callFreeAIFallbackChain } = await import("@/lib/ai-provider");
const {
  __resetCooldownForTests,
  cooldownState,
} = await import("@/lib/ai-provider-cooldown");

/** A measured live Groq daily-exhaustion body TEMPLATED by model id —
 *  each entry's 429 names ITSELF (the per-model bucket reality). */
function tpd429Body(model: string): string {
  return JSON.stringify({
    error: {
      message: `Rate limit reached for model \`${model}\` in organization \`org_inf1_canary\` service tier \`on_demand\` on tokens per day (TPD): Limit 200000, Used 197239, Requested 4576. Please try again in 13m4.079999999s. Need more tokens? Upgrade to Dev Tier today at https://console.groq.com/settings/billing`,
      type: "tokens",
      code: "rate_limit_exceeded",
    },
  });
}

/** The MEASURED live per-minute body (run 44078904052, 12:00:35Z —
 *  seconds-scale hint ⇒ transient class, must NEVER freeze). */
const TPM_429_BODY = JSON.stringify({
  error: {
    message:
      "Rate limit reached for model `openai/gpt-oss-120b` in organization `org_inf1_canary` service tier `on_demand` on tokens per minute (TPM): Limit 8000, Used 4785, Requested 3396. Please try again in 1.3575s. Need more tokens? Upgrade to Dev Tier today at https://console.groq.com/settings/billing",
    type: "tokens",
    code: "rate_limit_exceeded",
  },
});

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const GEMINI_URL_RE = /generativelanguage\.googleapis\.com\/v1beta\/models\/([^:]+):generateContent/;

type FetchMock = ReturnType<typeof vi.fn>;

/** Build a URL+model-dispatching fetch: every groq model answers with its
 *  own TPD 429 (per-model buckets), and GEMINI (the fast chain's healthy
 *  tail) answers 200 with the NATIVE shape. Call counts per provider are
 *  readable via the returned counters; the set of REQUESTED groq models
 *  is recorded in order. */
function stubChainFetch(opts: {
  groqStatus?: number;
  groqModelBody?: (model: string) => string;
  geminiStatus?: number;
  geminiBody?: unknown;
}): {
  fetch: FetchMock;
  groqCalls: () => number;
  groqModelsAsked: () => string[];
  geminiCalls: () => number;
} {
  const calls = { groq: 0, gemini: 0 };
  const groqModels: string[] = [];
  const fetchMock = vi.fn(async (url: string | URL, init?: RequestInit) => {
    const u = String(url);
    const okJson = (body: unknown) => ({
      ok: true,
      status: 200,
      json: async () => body,
      text: async () => JSON.stringify(body),
    });
    if (u === GROQ_URL) {
      calls.groq += 1;
      const model = (JSON.parse(String(init?.body)) as { model?: string }).model || "?";
      groqModels.push(model);
      const body = (opts.groqModelBody ?? tpd429Body)(model);
      return {
        ok: (opts.groqStatus ?? 429) >= 200 && (opts.groqStatus ?? 429) < 300,
        status: opts.groqStatus ?? 429,
        json: async () => JSON.parse(body),
        text: async () => body,
      };
    }
    if (GEMINI_URL_RE.test(u)) {
      calls.gemini += 1;
      if ((opts.geminiStatus ?? 200) !== 200) {
        const errBody = JSON.stringify(opts.geminiBody ?? { error: { message: "gemini canary failure" } });
        return {
          ok: false,
          status: opts.geminiStatus ?? 200,
          json: async () => JSON.parse(errBody),
          text: async () => errBody,
        };
      }
      return okJson({
        candidates: [
          {
            finishReason: "STOP",
            content: { parts: [{ text: "INF-1 canary: served by the next healthy provider" }] },
          },
        ],
        usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 8, totalTokenCount: 18 },
      });
    }
    throw new Error(`unexpected fetch URL in INF-1 canary: ${u}`);
  });
  vi.stubGlobal("fetch", fetchMock);
  return {
    fetch: fetchMock,
    groqCalls: () => calls.groq,
    groqModelsAsked: () => [...groqModels],
    geminiCalls: () => calls.gemini,
  };
}

const FAST = { chain: "fast" as const, tag: "test:inf1" };

describe("INF-1 — provider-exhaustion cooldown at the chain walk (S5-2 live-measured laws + the 2026-12-20 Groq scope fix)", () => {
  const ENV = { ...process.env };

  beforeEach(() => {
    process.env.AI_PROVIDER_COOLDOWN_MS = "1800000";
    delete process.env.AI_PROVIDER_COOLDOWN;
    delete process.env.AI_COOLDOWN_STATE_FILE;
    __resetCooldownForTests({ deleteFile: true });
  });

  afterEach(() => {
    process.env = { ...ENV };
    vi.unstubAllGlobals();
    __resetCooldownForTests({ deleteFile: true });
  });

  it("a Groq TPD 429 cools ONLY the named model — sibling groq models keep serving and the next provider takes over", async () => {
    // ── Call A: the three groq entries hit their OWN daily 429 (per-model
    //    buckets), the gemini tail answers. ──
    const { groqCalls, groqModelsAsked, geminiCalls } = stubChainFetch({});

    const a = await callFreeAIFallbackChain("INF-1 call A", {
      ...FAST,
      maxModels: 4,
      timeoutMs: 5_000,
    });
    expect(a.provider).toBe("gemini");
    expect(a.text).toContain("INF-1 canary");
    expect(groqCalls()).toBe(3); // every groq entry genuinely asked once
    // The NEW scope law: MODEL-scoped cooldowns, NOT the provider freeze.
    expect(cooldownState("chain:groq:openai/gpt-oss-20b")).not.toBeNull();
    expect(cooldownState("chain:groq:openai/gpt-oss-120b")).not.toBeNull();
    expect(cooldownState("chain:groq")).toBeNull(); // ← the 2026-12-20 fix
    const cd = cooldownState("chain:groq:openai/gpt-oss-20b");
    expect(cd!.until).toBeGreaterThan(Date.now() + 29 * 60_000);
    expect(cd!.reason).toMatch(/^quota: groq\//);

    // ── Call B (same process, window still live): EVERY cooled groq model
    //    is skipped with ZERO network calls — the healthy tail serves. ──
    const b = await callFreeAIFallbackChain("INF-1 call B", {
      ...FAST,
      maxModels: 4,
      timeoutMs: 5_000,
    });
    expect(b.provider).toBe("gemini");
    expect(groqCalls()).toBe(3); // ← the law: no re-walk within 30 min
    expect(groqModelsAsked()).toEqual([
      "openai/gpt-oss-20b",
      "openai/gpt-oss-120b",
      "qwen/qwen3.8-27b",
    ]);
    expect(geminiCalls()).toBe(2); // the healthy tail took both slots
  });

  it("a cooldown skip consumes NO attempt budget — a cooled model ahead never blocks the healthy provider", async () => {
    // Fast chain order: groq-20b, groq-120b, groq-qwen, gemini-lite.
    // Warm-up call (maxModels=4): every groq entry burns its real 429 and
    // the walk cools each model scope; gemini answers.
    const { groqCalls, geminiCalls } = stubChainFetch({});
    const warm = await callFreeAIFallbackChain("INF-1 budget warm-up", {
      ...FAST,
      maxModels: 4,
      timeoutMs: 5_000,
    });
    expect(warm.provider).toBe("gemini");
    expect(groqCalls()).toBe(3);

    // The law under the per-model scope: with maxModels=2 EVERY cooled
    // groq model is skipped for FREE (zero network calls, zero budget)
    // and budget 1 lands directly on the gemini tail — if a skip ever
    // consumed budget, gemini would be unreachable and this call would
    // fail (the pre-0f446fb8 walk re-asked dead providers until jobs hit
    // the 3-attempt ceiling).
    const r = await callFreeAIFallbackChain("INF-1 budget law", {
      ...FAST,
      maxModels: 2,
      timeoutMs: 5_000,
    });
    expect(r.provider).toBe("gemini");
    expect(groqCalls()).toBe(3); // ← no re-walk: still only the warm-up trio
    expect(geminiCalls()).toBe(2);
  });

  it("a per-minute TPM 429 is TRANSIENT — nothing is frozen and the provider's next entry still gets a real call", async () => {
    const { groqCalls, geminiCalls } = stubChainFetch({
      groqStatus: 429,
      groqModelBody: () => TPM_429_BODY,
    });

    const a = await callFreeAIFallbackChain("INF-1 per-minute call A", {
      ...FAST,
      maxModels: 4,
      timeoutMs: 5_000,
    });
    expect(a.provider).toBe("gemini");
    // EVERY groq entry was genuinely walked — a 1.36-second TPM hiccup
    // must not evict the provider for 30 minutes (the live run-44078904052
    // law: groq kept serving the very next call).
    expect(groqCalls()).toBe(3);
    expect(cooldownState("chain:groq")).toBeNull();
    expect(cooldownState("chain:groq:openai/gpt-oss-20b")).toBeNull();

    // And the next call still reaches groq (no stale freeze).
    const b = await callFreeAIFallbackChain("INF-1 per-minute call B", {
      ...FAST,
      maxModels: 4,
      timeoutMs: 5_000,
    });
    expect(b.provider).toBe("gemini");
    expect(groqCalls()).toBe(6);
    expect(geminiCalls()).toBe(2);
  });

  it("when every live provider fails anyway, the aggregate error reports the cooldown HONESTLY (the run-43926112257 signature)", async () => {
    stubChainFetch({
      geminiStatus: 500,
      geminiBody: { error: { code: 500, message: "internal canary failure" } },
    });

    const call = () =>
      callFreeAIFallbackChain("INF-1 honest failure", {
        ...FAST,
        maxModels: 4,
        timeoutMs: 5_000,
      });

    // First call: the real 429s land (per-model), gemini fails live →
    // total failure with the honest cooldown preamble.
    await expect(call()).rejects.toThrow(/All AI providers failed/);
    // Second call in the same window: every cooled groq model is skipped
    // (no call made) and the failure repeats honestly.
    let secondMsg = "";
    try {
      await call();
    } catch (e) {
      secondMsg = e instanceof Error ? e.message : String(e);
    }
    // The honest preamble: the skipped scope is NAMED (model-scoped for
    // the per-model buckets), never pretended to have answered.
    expect(secondMsg).toMatch(
      /groq\/openai\/gpt-oss-\d+b: quota-cooldown until .+ — entries skipped, no call made/,
    );
  });
});
