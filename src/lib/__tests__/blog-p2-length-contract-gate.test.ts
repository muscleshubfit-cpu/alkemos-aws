import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import type { OutlinePlan } from "@/lib/blog-pipeline";

/**
 * ADSENSE-READINESS-AUDIT-CLOSURE (2026-12-24, owner order «افحص تعثر
 * النشر العربي المجدول… نفّذ الإصلاحات التشغيلية أو البرمجية التي
 * تسمح بها الحوكمة») — the CALLER-CONTRACT GATE canaries.
 *
 * Live evidence this frame is built on (AR stall, run 51581749532,
 * scheduled 2026-12-24T12:08Z — the Thursday AR slot after a 7h GitHub
 * cron drift):
 *   • The R3 Groq TPM guard dropped BOTH groq entries from the heavy
 *     blog:content walk by arithmetic (payload ~10.5k est > the 7.2k
 *     window; the clamp floor 3800 leaves 3053t — under it), so the
 *     walk was gemini-only in practice.
 *   • gemini-3.1-flash-lite answered 935/964/866 prose words across the
 *     ×3 fresh-process step retries — ALL under the 1000-word execution
 *     floor — and every draft counted as chain SUCCESS because the floor
 *     check ran OUTSIDE the chain; the second tail was never reached and
 *     the run failed deterministically. Last AR article published
 *     2026-12-17 (sitemap-blog.xml measured) — the stall this closes.
 *
 * The gate: the JSON-CONTRACT GATE's (§8 law 2) semantics for caller-owned
 * content contracts — a winning text that violates the caller's declared
 * contract is an HONEST FAILURE of that entry; the walk fails over to the
 * next entry in-call. NO gate is weakened, NO floor is lowered (the same
 * BLOG_EXECUTION_WORD_FLOOR 1000 constant, single source), NO model is
 * switched (the existing chain order and entries are untouched — the walk
 * just reaches its next EXISTING entry instead of dying at the step
 * retry).
 *
 * Two canary layers, the same mocking patterns as the precedent files
 * (ai-provider-repair-routing.test.ts + blog-r4-execution-floors.test.ts):
 *   1. ENGINE — the gate inside callFreeAIFallbackChain (failover / honest
 *      all-fail / absent-validate backward compat).
 *   2. WIRING — generateFullArticle passes articleContractViolation to
 *      dispatchAI, and the validator enforces the shared floor constant.
 */

process.env.AI_CHAIN_TOTAL_BUDGET_MS = "60000";
process.env.GROQ_API_KEY = "gsk_length_canary";
process.env.GEMINI_API_KEY = "gem_length_canary";
delete process.env.OPENROUTER_API;
delete process.env.OPENROUTER_API_KEY;
delete process.env.NVIDIA_API_KEY;
delete process.env.CLOUDFLARE_AI_TOKEN;
delete process.env.CLOUDFLARE_ACCOUNT_ID;
delete process.env.AI_COOLDOWN_STATE_FILE;
delete process.env.AI_PROVIDER_COOLDOWN_MS;

// The P2 wiring layer: dispatchAI is mocked exactly like the r4 floor
// canaries mock the chain boundary — the captured overrides argument is
// the assertion target (the validate hook must ride EVERY content call).
vi.mock("@/lib/ai-router", () => {
  const state = { articleMd: "" };
  return {
    __state: state,
    dispatchAI: vi.fn(async (_id: string, _prompt: string, overrides?: unknown) => ({
      text: JSON.stringify({ articleMd: (state as { articleMd: string }).articleMd }),
      model: "length-test-model",
      provider: "lengthtest",
      overrides,
    })),
  };
});

const { callFreeAIFallbackChain } = await import("@/lib/ai-provider");
const {
  BLOG_EXECUTION_WORD_FLOOR,
  generateFullArticle,
  articleContractViolation,
} = await import("@/lib/blog-pipeline");
const { fallbackResearch } = await import("@/lib/blog-research");
const {
  __resetCooldownForTests,
} = await import("@/lib/ai-provider-cooldown");
const { dispatchAI } = await import("@/lib/ai-router");
const routerState = (await import("@/lib/ai-router")) as unknown as {
  __state: { articleMd: string };
};

const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const GEMINI_URL_RE = /generativelanguage\.googleapis\.com\/v1beta\/models\/([^:]+):generateContent/;

const FAST = { chain: "fast" as const, tag: "test:length-gate" };

const okContent = (content: string) => ({
  choices: [{ finish_reason: "stop", message: { content } }],
  usage: { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15 },
});

/** A markdown-free filler of EXACTLY n words (countProseWords basis —
 * the r4 canary precedent's filler). */
const filler = (n: number) => Array.from({ length: n }, (_, i) => `t${i}`).join(" ");

/** The P2-shaped model answer: STRICT-JSON { articleMd } like the real
 * prompt contract returns. */
const articleAnswer = (n: number) =>
  okContent(JSON.stringify({ articleMd: filler(n) }));

// ─────────────────────────────────────────────────────────────────
// 1. ENGINE — the caller-contract gate inside the chain walk
// ─────────────────────────────────────────────────────────────────

describe("ADSENSE-READINESS-AUDIT-CLOSURE · caller-contract gate at the chain walk", () => {
  const ENV = { ...process.env };

  beforeEach(() => {
    __resetCooldownForTests({ deleteFile: true });
  });
  afterEach(() => {
    process.env = { ...ENV };
    vi.unstubAllGlobals();
    __resetCooldownForTests({ deleteFile: true });
  });

  it("a sub-floor draft FAILS its entry (the run-51581749532 class) and the walk fails over to the next model", async () => {
    const { bodies } = stubFetch({
      groqByModel: {
        // Entry #1 answers the exact live class — 935 prose words under
        // the 1000-word execution floor: must NOT count as chain success.
        "openai/gpt-oss-20b": { body: articleAnswer(935) },
        // Entry #2 answers an adequate draft → the walk wins HERE.
        "openai/gpt-oss-120b": { body: articleAnswer(1250) },
      },
    });

    const out = await callFreeAIFallbackChain("length gate failover", {
      ...FAST,
      maxModels: 3,
      timeoutMs: 5_000,
      validate: articleContractViolation,
    });
    expect(out.provider).toBe("groq");
    expect(out.model).toBe("openai/gpt-oss-120b");
    // Both entries were really attempted (the gate fired on the first).
    expect(bodies().map((b) => b.model)).toEqual([
      "openai/gpt-oss-20b",
      "openai/gpt-oss-120b",
    ]);
  });

  it("when EVERY entry violates the caller contract, the chain fails HONESTLY with the gate line", async () => {
    stubFetch({
      groqByModel: {
        "openai/gpt-oss-20b": { body: articleAnswer(935) },
        "openai/gpt-oss-120b": { body: articleAnswer(964) },
        "qwen/qwen3.8-27b": { body: articleAnswer(866) },
      },
      // The gemini tail answers the same live class — the exact
      // 2026-12-24 three-attempt measurements, all sub-floor.
      gemini: { text: JSON.stringify({ articleMd: filler(866) }) },
    });
    await expect(
      callFreeAIFallbackChain("length gate all violated", {
        ...FAST,
        maxModels: 4,
        timeoutMs: 5_000,
        validate: articleContractViolation,
      }),
    ).rejects.toThrow(/caller contract violated[\s\S]*1000-word execution floor/);
  });

  it("an UNPARSEABLE body violates the contract through the same gate (the empty/unparseable draft class)", async () => {
    stubFetch({
      groqByModel: {
        "openai/gpt-oss-20b": { body: okContent("not json at all, just prose") },
        "openai/gpt-oss-120b": { body: articleAnswer(1100) },
      },
    });
    const out = await callFreeAIFallbackChain("length gate unparseable", {
      ...FAST,
      maxModels: 3,
      timeoutMs: 5_000,
      validate: articleContractViolation,
    });
    expect(out.model).toBe("openai/gpt-oss-120b");
  });

  it("WITHOUT validate the sub-floor draft stays a plain success (pre-gate behavior verbatim — backward compat)", async () => {
    stubFetch({
      groqByModel: {
        "openai/gpt-oss-20b": { body: articleAnswer(935) },
      },
    });
    const out = await callFreeAIFallbackChain("length gate absent", {
      ...FAST,
      maxModels: 2,
      timeoutMs: 5_000,
    });
    // The gate NEVER fires when no contract is declared — byte-identical
    // pre-2026-12-24 semantics (no option, no validation, no budget).
    expect(out.model).toBe("openai/gpt-oss-20b");
    expect(out.text).toContain("articleMd");
  });
});

// ─────────────────────────────────────────────────────────────────
// 2. WIRING — the P2 dispatch carries the contract + the shared floor
// ─────────────────────────────────────────────────────────────────

describe("ADSENSE-READINESS-AUDIT-CLOSURE · P2 wiring (generateFullArticle)", () => {
  const OUTLINE: OutlinePlan = {
    title: "كيف تحمي كتفك أثناء التمرين؟",
    subtitle: "دليل عملي",
    metaDescription: "دليل عملي لحماية الكتف.",
    slugBase: "shoulder-protection",
    sections: ["أسباب الألم", "التمارين الصحيحة", "الأخطاء الشائعة", "خطة أسبوعية", "متى تراجع الطبيب"],
    lsiKeywords: ["صحة الكتف"],
    imagePlan: [],
  };

  const RESEARCH = fallbackResearch("ar", []);

  beforeEach(() => {
    routerState.__state.articleMd = "";
    vi.mocked(dispatchAI).mockClear();
  });

  it("the dispatch call carries the validate hook (articleContractViolation) on EVERY content call", async () => {
    routerState.__state.articleMd = filler(1200);
    await generateFullArticle("ar", OUTLINE, RESEARCH);
    expect(dispatchAI).toHaveBeenCalledTimes(1);
    const overrides = vi.mocked(dispatchAI).mock.calls[0]?.[2] as
      | { validate?: (text: string) => string | null }
      | undefined;
    expect(overrides?.validate).toBe(articleContractViolation);
  });

  it("the validator enforces the SHARED floor constant — sub-floor violation, adequate pass, empty fail", () => {
    expect(BLOG_EXECUTION_WORD_FLOOR).toBe(1000);
    // The live 2026-12-24 measurements — every one a violation.
    for (const words of [866, 935, 964, 999]) {
      expect(articleContractViolation(JSON.stringify({ articleMd: filler(words) }))).toBe(
        `${words} words < 1000-word execution floor`,
      );
    }
    // Adequate drafts pass the gate (null — no violation).
    expect(articleContractViolation(JSON.stringify({ articleMd: filler(1000) }))).toBeNull();
    expect(articleContractViolation(JSON.stringify({ articleMd: filler(1500) }))).toBeNull();
    // The empty/unparseable classes violate through the same message.
    expect(articleContractViolation("")).toMatch(/0 words < 1000-word execution floor/);
    expect(articleContractViolation("no json here")).toMatch(/0 words < 1000-word execution floor/);
  });

  it("the step's post-return floor net is UNTOUCHED (defense in depth — the r4 class still throws at P2)", async () => {
    routerState.__state.articleMd = filler(911);
    await expect(
      generateFullArticle("ar", OUTLINE, RESEARCH),
    ).rejects.toThrow(
      "P2 ar: empty/too-short article from lengthtest:length-test-model (911 words < 1000-word execution floor)",
    );
  });
});

/** Build a fetch mock that answers groq per REQUESTED MODEL from a map
 * (fallback: plain 200 with the given content) and gemini (the healthy
 * tail — NATIVE shape). Records every request body for assertions.
 * (The stubRepairFetch pattern of ai-provider-repair-routing.test.ts.) */
function stubFetch(opts: {
  groqByModel: Record<string, { status?: number; body?: unknown; content?: string }>;
  gemini?: { status?: number; body?: unknown; text?: string };
}): { bodies: () => Array<Record<string, unknown>> } {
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
      if (!hit) throw new Error(`unexpected groq model in length canary: ${reqBody.model}`);
      return respond(hit.status ?? 200, hit.body);
    }
    if (GEMINI_URL_RE.test(u)) {
      if ((opts.gemini?.status ?? 200) !== 200) {
        const errBody = opts.gemini?.body ?? { error: { code: 500, message: "gemini failure" } };
        return respond(opts.gemini?.status ?? 500, errBody);
      }
      return respond(200, {
        candidates: [
          {
            finishReason: "STOP",
            content: { parts: [{ text: opts.gemini?.text ?? "gemini length canary" }] },
          },
        ],
        usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 6, totalTokenCount: 16 },
      });
    }
    throw new Error(`unexpected fetch URL in length canary: ${u}`);
  });
  vi.stubGlobal("fetch", fetchMock);
  return { bodies: () => [...allBodies] };
}
