import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";

/**
 * AI-PROVIDERS-REPAIR canaries (owner order 2026-12-20) — the three new
 * chain-walk laws, each pinned at the walk level with the exact mocking
 * pattern of ai-provider-inf1-cooldown-walk:
 *
 *   1. JSON-CONTRACT GATE («لا تُعتبر استجابة ناقصة أو JSON تالف نجاحًا»):
 *      a jsonMode call whose winning entry answers non-JSON text is an
 *      HONEST FAILURE of that entry — the walk fails over to the next
 *      model; a fenced-but-valid JSON body PASSES (the tolerant 161.5
 *      parseJSON is the gate, not a naive JSON.parse); when every entry
 *      answers broken JSON the chain fails honestly with the gate line.
 *   2. MODEL CAPABILITY LIMITS («تُراعى حدود التوكنز الفعلية قبل إرسال
 *      الطلب»): an entry whose prompt already exceeds the model's measured
 *      context is DROPPED before any network call; a caller maxTokens
 *      above the model's output ceiling is CLAMPED to the ceiling.
 *   3. RECOVERY («التعافي بعد عودة الخدمة»): a cooled model is skipped
 *      while its window lives, and once the window EXPIRES the entry is
 *      walked again (a cooldown is a pause, never an eviction).
 *
 * The FAST chain is used on purpose (no lead rotation — deterministic
 * walk order test-to-test).
 */

process.env.AI_CHAIN_TOTAL_BUDGET_MS = "60000";
process.env.GROQ_API_KEY = "gsk_repair_canary";
process.env.GEMINI_API_KEY = "gem_repair_canary";
delete process.env.OPENROUTER_API;
delete process.env.OPENROUTER_API_KEY;
delete process.env.NVIDIA_API_KEY;
delete process.env.CLOUDFLARE_AI_TOKEN;
delete process.env.CLOUDFLARE_ACCOUNT_ID;
delete process.env.AI_COOLDOWN_STATE_FILE;
delete process.env.AI_PROVIDER_COOLDOWN_MS;

const { callFreeAIFallbackChain } = await import("@/lib/ai-provider");
const {
  __resetCooldownForTests,
} = await import("@/lib/ai-provider-cooldown");

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const GEMINI_URL_RE = /generativelanguage\.googleapis\.com\/v1beta\/models\/([^:]+):generateContent/;

type FetchMock = ReturnType<typeof vi.fn>;

/** Build a fetch mock that answers groq per REQUESTED MODEL from a map
 *  (fallback: plain 200 with the given content) and gemini (the healthy
 *  tail — NATIVE shape) from an optional responder. Records every request
 *  body for assertions. */
function stubRepairFetch(opts: {
  groqByModel: Record<string, { status?: number; body: unknown }>;
  gemini?: { status?: number; body?: unknown; text?: string };
}): { fetch: FetchMock; bodies: () => Array<Record<string, unknown>> } {
  const allBodies: Array<Record<string, unknown>> = [];
  const fetchMock = vi.fn(async (url: string | URL, init?: RequestInit) => {
    const u = String(url);
    const reqBody = JSON.parse(String(init?.body)) as Record<string, unknown>;
    allBodies.push(reqBody);
    const respond = (status: number, body: unknown) => ({
      ok: status >= 200 && status < 300,
      status,
      json: async () => body,
      text: async () => JSON.stringify(body),
    });
    if (u === GROQ_URL) {
      const hit = opts.groqByModel[String(reqBody.model)];
      if (!hit) throw new Error(`unexpected groq model in repair canary: ${reqBody.model}`);
      return respond(hit.status ?? 200, hit.body);
    }
    if (GEMINI_URL_RE.test(u)) {
      if ((opts.gemini?.status ?? 200) !== 200) {
        const errBody = opts.gemini?.body ?? { error: { code: 500, message: "gemini repair failure" } };
        return respond(opts.gemini?.status ?? 500, errBody);
      }
      return respond(200, {
        candidates: [
          {
            finishReason: "STOP",
            content: { parts: [{ text: opts.gemini?.text ?? "gemini repair canary" }] },
          },
        ],
        usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 6, totalTokenCount: 16 },
      });
    }
    throw new Error(`unexpected fetch URL in repair canary: ${u}`);
  });
  vi.stubGlobal("fetch", fetchMock);
  return { fetch: fetchMock, bodies: () => [...allBodies] };
}

const okContent = (content: string) => ({
  choices: [{ finish_reason: "stop", message: { content } }],
  usage: { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15 },
});

const FAST = { chain: "fast" as const, tag: "test:repair" };

describe("AI-PROVIDERS-REPAIR — JSON-contract gate at the chain walk", () => {
  const ENV = { ...process.env };

  beforeEach(() => {
    __resetCooldownForTests({ deleteFile: true });
  });
  afterEach(() => {
    process.env = { ...ENV };
    vi.unstubAllGlobals();
    __resetCooldownForTests({ deleteFile: true });
  });

  it("a broken-JSON jsonMode answer FAILS the entry and the walk fails over to the next model", async () => {
    const { bodies } = stubRepairFetch({
      groqByModel: {
        // Fast chain entry #1 answers prose — the caller's parser would
        // reject it; the chain must NOT count it a success.
        "openai/gpt-oss-20b": { body: okContent("Sure! The answer is PONG, not JSON at all.") },
        // Entry #2 answers a valid JSON object → the walk wins HERE.
        "openai/gpt-oss-120b": { body: okContent('{"answer":"three hundred ninety-one","sum":391}') },
      },
    });

    const out = await callFreeAIFallbackChain("repair json gate", {
      ...FAST,
      jsonMode: true,
      maxModels: 3,
      timeoutMs: 5_000,
    });
    expect(out.provider).toBe("groq");
    expect(out.model).toBe("openai/gpt-oss-120b");
    expect(out.text).toContain("391");
    // Both entries were really attempted (the gate fired on the first).
    expect(bodies().map((b) => b.model)).toEqual([
      "openai/gpt-oss-20b",
      "openai/gpt-oss-120b",
    ]);
  });

  it("a FENCED-but-valid JSON body PASSES the gate (the tolerant parseJSON is the judge, not naive JSON.parse)", async () => {
    stubRepairFetch({
      groqByModel: {
        "openai/gpt-oss-20b": {
          body: okContent("```json\n{\"answer\":\"three hundred ninety-one\",\"sum\":391}\n```"),
        },
      },
    });
    const out = await callFreeAIFallbackChain("repair json fenced", {
      ...FAST,
      jsonMode: true,
      maxModels: 2,
      timeoutMs: 5_000,
    });
    expect(out.provider).toBe("groq");
    expect(out.model).toBe("openai/gpt-oss-20b");
  });

  it("when EVERY entry answers broken JSON, the chain fails HONESTLY with the gate line", async () => {
    stubRepairFetch({
      groqByModel: {
        "openai/gpt-oss-20b": { body: okContent("PONG prose") },
        "openai/gpt-oss-120b": { body: okContent("more prose, still no JSON") },
        "qwen/qwen3.8-27b": { body: okContent("qwen also answered prose") },
      },
      gemini: { text: "gemini also answered prose — not JSON" },
    });
    await expect(
      callFreeAIFallbackChain("repair json all broken", {
        ...FAST,
        jsonMode: true,
        maxModels: 4,
        timeoutMs: 5_000,
      }),
    ).rejects.toThrow(/jsonMode contract violated/);
  });

  it("the gate NEVER fires for non-jsonMode calls (free-text answers stay valid successes)", async () => {
    stubRepairFetch({
      groqByModel: {
        "openai/gpt-oss-20b": { body: okContent("plain PONG reply") },
      },
    });
    const out = await callFreeAIFallbackChain("repair no-json mode", {
      ...FAST,
      maxModels: 2,
      timeoutMs: 5_000,
    });
    expect(out.text).toBe("plain PONG reply");
  });
});

describe("AI-PROVIDERS-REPAIR — measured model capability limits before the send", () => {
  const ENV = { ...process.env };

  beforeEach(() => {
    __resetCooldownForTests({ deleteFile: true });
  });
  afterEach(() => {
    process.env = { ...ENV };
    vi.unstubAllGlobals();
    __resetCooldownForTests({ deleteFile: true });
  });

  it("an entry whose prompt exceeds the model's measured context is DROPPED with zero network calls", async () => {
    // Groq's live catalog context is 131,072 tokens (battery 2026-12-20) —
    // a prompt past it leaves no output room: the entry is dropped before
    // the send, the honest error names the model-limits drop, and NO
    // fetch happens (both groq entries share the same window). GEMINI is
    // removed from this walk so the drop is the ONLY outcome — the
    // gemini tail (1M context) would otherwise legitimately serve.
    delete process.env.GEMINI_API_KEY;
    const { fetch } = stubRepairFetch({ groqByModel: {} });
    await expect(
      callFreeAIFallbackChain("x".repeat(132_000 * 4), {
        ...FAST,
        maxModels: 3,
        timeoutMs: 5_000,
      }),
    ).rejects.toThrow(/leaves no output room/);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("a caller maxTokens above the model's measured output ceiling is CLAMPED to the ceiling", async () => {
    // gemini-3.1-flash-lite (the fast chain's tail — AI-PROVIDERS-REPAIR
    // 2026-12-20) has a measured 65,536-token output ceiling — a caller
    // asking 70,000 gets 65,536 on the wire, never a provider 400. The
    // groq entries answer transient 500s so the walk reaches the gemini
    // entry deterministically.
    const TRANSIENT_500 = { status: 500, body: { error: { message: "upstream exploded (scripted)" } } };
    const { bodies } = stubRepairFetch({
      groqByModel: {
        "openai/gpt-oss-20b": TRANSIENT_500,
        "openai/gpt-oss-120b": TRANSIENT_500,
        "qwen/qwen3.8-27b": TRANSIENT_500,
      },
      gemini: { text: "repair clamp ok" },
    });
    await callFreeAIFallbackChain("repair clamp", {
      ...FAST,
      maxTokens: 70_000,
      maxModels: 4,
      timeoutMs: 5_000,
    });
    // The gemini native body nests the output ceiling inside
    // generationConfig (geminiBuildBody's shape).
    const geminiBody = bodies().find(
      (b) => typeof (b.generationConfig as Record<string, unknown> | undefined)?.maxOutputTokens === "number",
    );
    expect(geminiBody).toBeDefined();
    expect((geminiBody!.generationConfig as Record<string, unknown>).maxOutputTokens).toBe(65_536);
  });
});

describe("AI-PROVIDERS-REPAIR — recovery after the cooldown window expires", () => {
  const ENV = { ...process.env };

  beforeEach(() => {
    process.env.AI_PROVIDER_COOLDOWN_MS = "150"; // short window for the test clock
    delete process.env.AI_PROVIDER_COOLDOWN;
    delete process.env.AI_COOLDOWN_STATE_FILE;
    __resetCooldownForTests({ deleteFile: true });
  });
  afterEach(() => {
    process.env = { ...ENV };
    vi.unstubAllGlobals();
    __resetCooldownForTests({ deleteFile: true });
  });

  it("a cooled model is skipped while the window lives and WALKED AGAIN after it expires", async () => {
    let groq20bAnswers429 = true;
    const fetchMock = vi.fn(async (url: string | URL, init?: RequestInit) => {
      const u = String(url);
      const respond = (status: number, body: unknown) => ({
        ok: status >= 200 && status < 300,
        status,
        json: async () => body,
        text: async () => JSON.stringify(body),
      });
      if (u === GROQ_URL && init?.body) {
        const reqBody = JSON.parse(String(init.body)) as { model?: string };
        if (reqBody.model === "openai/gpt-oss-20b") {
          if (groq20bAnswers429) {
            return respond(429, {
              error: {
                message:
                  "Rate limit reached for model `openai/gpt-oss-20b` in organization `org_repair` on tokens per day (TPD): Limit 200000, Used 197239, Requested 4576. Please try again in 13m4s.",
              },
            });
          }
          return respond(200, okContent("recovered: gpt-oss-20b serving again"));
        }
        // The sibling groq models answer fine — the walk crosses them or
        // the healthy gemini tail; the 20b counters below are the law.
        return respond(200, okContent("groq sibling bridge"));
      }
      if (GEMINI_URL_RE.test(u)) {
        return respond(200, {
          candidates: [
            {
              finishReason: "STOP",
              content: { parts: [{ text: "gemini bridge" }] },
            },
          ],
          usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 6, totalTokenCount: 16 },
        });
      }
      throw new Error(`unexpected URL in recovery canary: ${u}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    // Call A: gpt-oss-20b answers its NAMED-model daily 429 → its model
    // scope cools (the 2026-12-20 scope law).
    const a = await callFreeAIFallbackChain("recovery call A", {
      ...FAST,
      maxModels: 3,
      timeoutMs: 5_000,
    });
    expect(a.model).not.toBe("openai/gpt-oss-20b"); // the 429 failed over (a sibling/gemini answered)

    // Call B (window live): gpt-oss-20b is skipped with no network call —
    // count the 20b fetch attempts so far.
    const b = await callFreeAIFallbackChain("recovery call B", {
      ...FAST,
      maxModels: 3,
      timeoutMs: 5_000,
    });
    expect(b.model).not.toBe("openai/gpt-oss-20b"); // still bridged (the skip is free)
    const asked20b = () =>
      fetchMock.mock.calls.filter((args) => {
        const body = JSON.parse(String((args[1] as RequestInit | undefined)?.body)) as { model?: string };
        return body.model === "openai/gpt-oss-20b";
      }).length;
    const asked20bAfterB = asked20b();
    expect(asked20bAfterB).toBe(1); // only call A's honest 429

    // Window expires → the entry is WALKED AGAIN and now serves.
    groq20bAnswers429 = false;
    await new Promise((r) => setTimeout(r, 220));
    const c = await callFreeAIFallbackChain("recovery call C", {
      ...FAST,
      maxModels: 3,
      timeoutMs: 5_000,
    });
    expect(c.provider).toBe("groq");
    expect(c.model).toBe("openai/gpt-oss-20b");
    expect(c.text).toContain("recovered");
    expect(asked20b()).toBe(asked20bAfterB + 1); // retried exactly once more
  });
});
