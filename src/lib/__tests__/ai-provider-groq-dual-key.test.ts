import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  callFreeAIFallbackChain,
  getGroqKey,
  getGroqKeys,
  __resetChainRotationForTests,
} from "@/lib/ai-provider";
import { __resetCooldownForTests } from "@/lib/ai-provider-cooldown";

/**
 * GROQ DUAL-KEY POOL (owner order 2026-12-21 — «أضف دعمًا لمفتاحي Groq مع
 * الاحتفاظ بالمفتاحين منفصلين، واستخدم آلية واضحة للتبديل أو التوزيع
 * والرجوع عند فشل أحدهما»): the battery pins the three laws of the pool —
 *
 *   A. COLLECTION: getGroqKeys gathers GROQ_API_KEY + GROQ_API_KEY_2 +
 *      GROQ_API_KEY_3 in slot order, trims, drops empties and duplicates;
 *      getGroqKey (the single-call/getEnvConfig path) = pool slot #1.
 *   B. DISTRIBUTION: the chain walk round-robins across the pool (call 1
 *      leads key #1, call 2 leads key #2 — the orKeyCursor precedent) and
 *      every real request carries the rotated key's Authorization header.
 *   C. FAILOVER: an auth-class failure (401) on the leading key switches
 *      ACCOUNT inside the same walk (the sibling answers → chain success),
 *      and the cooldown mark is KEY-scoped (chain:groq:key#1) — a second
 *      walk must reach the sibling WITHOUT retrying the dead key at all.
 */

const ENV_KEYS = [
  "OPENROUTER_API",
  "OPENROUTER_API_KEY",
  "GROQ_API_KEY",
  "GROQ_API_KEY_2",
  "GROQ_API_KEY_3",
  "NVIDIA_API_KEY",
  "GEMINI_API_KEY",
  "CLOUDFLARE_AI_TOKEN",
  "CLOUDFLARE_ACCOUNT_ID",
  "AI_PROVIDER_COOLDOWN_MS",
  "AI_PROVIDER_COOLDOWN",
  "AI_COOLDOWN_STATE_FILE",
  "AI_CHAIN_TOTAL_BUDGET_MS",
] as const;

function cleanEnv() {
  for (const k of ENV_KEYS) delete process.env[k];
}

let stateFile = "";

beforeEach(() => {
  cleanEnv();
  stateFile = join(mkdtempSync(join(tmpdir(), "groq-dual-")), "cooldown.json");
  process.env.AI_COOLDOWN_STATE_FILE = stateFile;
  __resetCooldownForTests({ deleteFile: true });
  __resetChainRotationForTests();
});

afterEach(() => {
  cleanEnv();
  vi.unstubAllGlobals();
  try {
    rmSync(stateFile, { force: true });
  } catch {
    /* ignore */
  }
});

/* ── Fetch stub that records the Authorization header per groq call ── */

const GROQ_PONG = { choices: [{ message: { content: "PONG-from-groq" } }] };
const GROQ_401 = {
  error: { message: "401 Invalid API key provided" },
};

function stubFetchRecordingAuth(
  route: (url: string, auth: string) => { ok: boolean; status: number; payload: unknown },
) {
  const groqAuths: string[] = [];
  const fake = vi.fn(async (url: string, init?: RequestInit) => {
    const auth = String(
      (init?.headers as Record<string, string> | undefined)?.Authorization ?? "",
    );
    if (String(url).includes("api.groq.com")) groqAuths.push(auth);
    const r = route(String(url), auth);
    return {
      ok: r.ok,
      status: r.status,
      json: async () => r.payload,
      text: async () => JSON.stringify(r.payload),
      headers: new Headers(),
    } as unknown as Response;
  });
  vi.stubGlobal("fetch", fake);
  return { fake, groqAuths };
}

describe("GROQ-DUAL-KEY-POOL — A. collection (getGroqKeys / getGroqKey)", () => {
  it("gathers the three slots in order, trims, drops empties and duplicates", () => {
    process.env.GROQ_API_KEY = "gsk-key-1";
    process.env.GROQ_API_KEY_2 = "gsk-key-2";
    expect(getGroqKeys()).toEqual(["gsk-key-1", "gsk-key-2"]);
    process.env.GROQ_API_KEY_3 = "gsk-key-3";
    expect(getGroqKeys()).toEqual(["gsk-key-1", "gsk-key-2", "gsk-key-3"]);
    // duplicate value in a second slot collapses (the pool never calls it twice)
    process.env.GROQ_API_KEY_2 = "gsk-key-1";
    expect(getGroqKeys()).toEqual(["gsk-key-1", "gsk-key-3"]);
    delete process.env.GROQ_API_KEY_3;
    process.env.GROQ_API_KEY_2 = "  ";
    expect(getGroqKeys()).toEqual(["gsk-key-1"]);
  });

  it("getGroqKey (single-call path) = pool slot #1 — falls to the first configured slot when the primary is absent", () => {
    process.env.GROQ_API_KEY = "gsk-primary";
    expect(getGroqKey()).toBe("gsk-primary");
    delete process.env.GROQ_API_KEY;
    process.env.GROQ_API_KEY_2 = "gsk-second";
    // the single-call path rides the pool's FIRST configured key — a
    // missing primary never blanks the app when a sibling slot is set.
    expect(getGroqKey()).toBe("gsk-second");
    expect(getGroqKeys()).toEqual(["gsk-second"]);
  });
});

describe("GROQ-DUAL-KEY-POOL — B. round-robin distribution across calls", () => {
  it("call 1 leads key #1, call 2 leads key #2 (the orKeyCursor law, mirrored)", async () => {
    process.env.GROQ_API_KEY = "gsk-AAA";
    process.env.GROQ_API_KEY_2 = "gsk-BBB";
    const { groqAuths } = stubFetchRecordingAuth((url) =>
      url.includes("api.groq.com")
        ? { ok: true, status: 200, payload: GROQ_PONG }
        : { ok: false, status: 500, payload: { error: { message: "no" } } },
    );
    const out1 = await callFreeAIFallbackChain("ping", { tag: "test:chain", maxModels: 2 });
    expect(out1.provider).toBe("groq");
    expect(groqAuths[0]).toBe("Bearer gsk-AAA");
    const out2 = await callFreeAIFallbackChain("ping", { tag: "test:chain", maxModels: 2 });
    expect(out2.provider).toBe("groq");
    expect(groqAuths[1]).toBe("Bearer gsk-BBB");
  });

  it("single-key configuration keeps the pre-pool behavior byte-identical (same key every call)", async () => {
    process.env.GROQ_API_KEY = "gsk-solo";
    const { groqAuths } = stubFetchRecordingAuth((url) =>
      url.includes("api.groq.com")
        ? { ok: true, status: 200, payload: GROQ_PONG }
        : { ok: false, status: 500, payload: { error: { message: "no" } } },
    );
    await callFreeAIFallbackChain("ping", { tag: "test:chain", maxModels: 2 });
    await callFreeAIFallbackChain("ping", { tag: "test:chain", maxModels: 2 });
    expect(groqAuths).toEqual(["Bearer gsk-solo", "Bearer gsk-solo"]);
  });
});

describe("GROQ-DUAL-KEY-POOL — C. failover (auth-class 401 → sibling answers)", () => {
  it("key #1 401s → the walk switches key/account and key #2 answers the SAME walk", async () => {
    process.env.GROQ_API_KEY = "gsk-DEAD";
    process.env.GROQ_API_KEY_2 = "gsk-ALIVE";
    const { groqAuths } = stubFetchRecordingAuth((url, auth) => {
      if (!url.includes("api.groq.com"))
        return { ok: false, status: 500, payload: { error: { message: "no" } } };
      return auth === "Bearer gsk-DEAD"
        ? { ok: false, status: 401, payload: GROQ_401 }
        : { ok: true, status: 200, payload: GROQ_PONG };
    });
    const out = await callFreeAIFallbackChain("ping", { tag: "test:chain", maxModels: 2 });
    expect(out.provider).toBe("groq");
    expect(out.text).toBe("PONG-from-groq");
    // the dead key was tried first, the sibling answered right after —
    // one walk, two keys, no provider-wide eviction.
    expect(groqAuths).toEqual(["Bearer gsk-DEAD", "Bearer gsk-ALIVE"]);
  });

  it("KEY-scoped cooldown: after key #1's 401 the mark is chain:groq:key#1 — the next walk skips the dead key entirely", async () => {
    process.env.GROQ_API_KEY = "gsk-DEAD";
    process.env.GROQ_API_KEY_2 = "gsk-ALIVE";
    process.env.AI_PROVIDER_COOLDOWN_MS = "1800000";
    let deadKeyCalls = 0;
    const { groqAuths } = stubFetchRecordingAuth((url, auth) => {
      if (!url.includes("api.groq.com"))
        return { ok: false, status: 500, payload: { error: { message: "no" } } };
      if (auth === "Bearer gsk-DEAD") {
        deadKeyCalls++;
        return { ok: false, status: 401, payload: GROQ_401 };
      }
      return { ok: true, status: 200, payload: GROQ_PONG };
    });
    const out1 = await callFreeAIFallbackChain("ping", { tag: "test:chain", maxModels: 2 });
    expect(out1.text).toBe("PONG-from-groq");
    const out2 = await callFreeAIFallbackChain("ping", { tag: "test:chain", maxModels: 2 });
    expect(out2.text).toBe("PONG-from-groq");
    // walk 1: DEAD then ALIVE · walk 2: DEAD is in key-scoped auth-cooldown
    // → filtered BEFORE the send — only ALIVE is attempted.
    expect(deadKeyCalls).toBe(1);
    expect(groqAuths).toEqual(["Bearer gsk-DEAD", "Bearer gsk-ALIVE", "Bearer gsk-ALIVE"]);
  });

  it("quota-class 429 keeps the ORG-scoped provider law (a same-org sibling shares the bucket — no key switch trick)", async () => {
    process.env.GROQ_API_KEY = "gsk-AAA";
    process.env.GROQ_API_KEY_2 = "gsk-BBB";
    process.env.GEMINI_API_KEY = "gem-tail";
    stubFetchRecordingAuth((url) => {
      if (url.includes("api.groq.com"))
        return {
          ok: false,
          status: 429,
          payload: { error: { message: "429 Rate limit reached for model `openai/gpt-oss-120b` in organization" } },
        };
      if (url.includes("generativelanguage.googleapis.com"))
        return {
          ok: true,
          status: 200,
          payload: { candidates: [{ content: { parts: [{ text: "PONG-from-gemini" }] } }] },
        };
      return { ok: false, status: 500, payload: { error: { message: "no" } } };
    });
    const out = await callFreeAIFallbackChain("ping", { tag: "test:chain", maxModels: 5 });
    // groq dropped (quota-class, model-scoped mark as before) → the gemini
    // tail answers. The pool law never converts an org-wide quota into a
    // per-key retry that would 429 identically on the same-org sibling.
    expect(out.provider).toBe("gemini");
    expect(out.text).toBe("PONG-from-gemini");
  });
});
