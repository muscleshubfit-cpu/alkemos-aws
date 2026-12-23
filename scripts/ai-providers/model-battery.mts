/**
 * scripts/ai-providers/model-battery.mts — LIVE provider/model discovery +
 * per-task test battery (AI-PROVIDERS-REPAIR 2026-12-20, owner order).
 *
 * OWNER RULE (this frame): «اكتشاف النماذج المتاحة حاليًا عبر واجهات
 * المزودين الرسمية وكتالوجاتها الحية، وليس اعتمادًا على قوائم قديمة …
 * اختبر المرشحين فعليًا باستخدام الاعتمادات الموجودة». The 161.2 law
 * (catalog ids retire silently — verify by LIVE CALL, never by name) is the
 * governing precedent: the 2026-12-20 live failures show BOTH 550B nemotron
 * twins dead (OpenRouter 400 «Provider returned error» + NIM 400 «Function
 * id …») while BOTH catalogs still list them.
 *
 * WHAT THIS PROBE MEASURES (per candidate model):
 *   A. CATALOG — live listing presence on the provider's official catalog
 *      endpoint (OpenRouter /models · Groq /models · NIM /models ·
 *      Gemini ListModels) with context/output limits where published.
 *   B. T1 small-JSON — strict-JSON contract (the P1/pairing/pick-topic
 *      class): json parse verdict, finish_reason, latency, usage.
 *   C. T2 Arabic MSA — short Arabic paragraph (the AR quality class):
 *      Arabic-ratio of the output, Latin contamination count, length.
 *   D. T3 P2-class long output — realistic content-generation load
 *      (~3.5k-token prompt, 6400 max_tokens): completion verdict
 *      (finish_reason=stop + ≥900 words), latency, tokens.
 *   E. T4 P4-class heavy review — THE PRODUCTION CALL ITSELF (R2, gap-1
 *      fix 2026-12-21): the REAL review prompt composed by the SAME
 *      shared builder production uses (src/lib/blog-p4-review-
 *      contract.ts — buildP4ReviewPrompt + buildP4BatteryDraft), at the
 *      REAL output window (6400 max_tokens) and the REAL request size
 *      (est ≈ 10.4-11.1k tokens: prompt/4 + 6400 + 800 — the registry
 *      blog:review measurement; the harness SELF-CHECKS the window).
 *      Pass = completed review (finish=stop + strict-JSON {articleMd,…}
 *      parse) AND content/structure preservation (length contract, H2
 *      sequence, FAQ 4-7) — a model is NEVER a measured P4 candidate
 *      before it passes THIS shape (owner law 2026-12-21: «لا تعلن نجاح
 *      P4 قبل إثباته بحمولة إنتاجية مماثلة»). Only for T3 survivors.
 *
 * CANDIDATE DISCOVERY (R2, gap-4 fix — live catalogs, bounded): the
 *   candidate set is picked FROM THE LIVE CATALOG, never from a static
 *   list — but a model is NEVER tested just because it is listed.
 *   Practical bounds (deterministic, documented at the pickers):
 *   MEASURED-DEAD ids stay out (hard 400/404/410 + quality-fail — the
 *   161.2 evidence ledger); TRANSIENT classes (quota/429/timeout) get
 *   ONE re-probe per run; NEW ids must pass class filters (instruct
 *   families, context ≥ 32k on OpenRouter) and per-provider caps.
 *
 * HONESTY LAWS (aws-ai-test / cf-role-probe precedent):
 *   - Prints provider/model names, statuses, latencies, token counts and
 *     SHORT snippets ONLY — never a secret, never full content.
 *   - A quota/429/5xx answer is recorded as quota-limited/unavailable —
 *     NEVER as success; a model that was not fully tested is marked
 *     «not-tested», never «passed».
 *   - Exit law: 0 when the battery RAN and produced its results file
 *     (even if some models failed — that IS the measurement); 1 only on
 *     harness-level failure (no results produced).
 *
 * Usage: npx tsx scripts/ai-providers/model-battery.mts
 * Env: OPENROUTER_API (or OPENROUTER_API_KEY) · GROQ_API_KEY
 *      (+ optional pool slots GROQ_API_KEY_2/_3 — the battery measures the
 *      primary; Groq quota buckets are per-ORG×model so a same-org sibling
 *      measures identically) · NVIDIA_API_KEY · GEMINI_API_KEY — all
 *      optional (absent provider = honest «not configured», never an error).
 *      COMPLETE-EXAM extension (AI-PROVIDERS-COMPLETE-EXAM 2026-12-21,
 *      owner order «استكمل الفحص الشامل لجميع مزودي ونماذج الذكاء
 *      الاصطناعي الموجودة بالفعل في المشروع … وليس فقط النماذج الموجودة
 *      في سلسلة التشغيل الحالية»): + CLOUDFLARE_AI_TOKEN +
 *      CLOUDFLARE_ACCOUNT_ID (the two CF agile-role models — the FIRST
 *      time CF is measured on the T4 production shape; a
 *      /accounts/{id}/ai/run/{model} call, the PRODUCTION adapter path,
 *      parsing choices[0].finish_reason which the live shape now carries)
 *      and + MISTRAL_API_KEY (mistral-small-latest — the phase-3
 *      referenced id that was never quality-measured: the 2026-10-30
 *      battery hit the account-level 429 «x-ratelimit-limit-req-minute:
 *      0» wall on every call). Both optional like the rest.
 *      MODEL_BATTERY_FAILOVER=1 additionally runs the live P4
 *      independent-failover probe (see the failover section below).
 * Output: model-battery-results.json (working dir) + a markdown table on
 * stdout (and $GITHUB_STEP_SUMMARY when present).
 */

/* ── tiny helpers ──────────────────────────────────────────────────── */

/* ── imports: the PRODUCTION P4 contract (R2 gap-1 fix — one law, no
 * fork: the battery measures the exact surface blog-pipeline sends) ── */
import {
  buildP4ReviewPrompt,
  buildP4BatteryDraft,
  P4_BATTERY_DRAFT_CANDIDATES,
  P4_BATTERY_DRAFT_SECTIONS,
  P4_BATTERY_DRAFT_TITLE,
  P4_BATTERY_SHAPE,
  p4BatteryShapeOk,
  p4ChainEstimateTokens,
  evaluateP4ReviewBatteryOutput,
} from "../../src/lib/blog-p4-review-contract";

const OUT_PATH = process.env.MODEL_BATTERY_OUT || "model-battery-results.json";

type TestVerdict = "pass" | "fail" | "quota" | "error" | "not-tested";

/* COMPLETE-EXAM: Cloudflare Workers AI measured neuron spend guard. The
 * shared free tier carries 10,000 neurons/day for the WHOLE account — the
 * production agile roles bill the same bucket. The battery stops making
 * new CF calls once its own measured spend crosses this cap and records
 * the remaining CF tests as «not-tested» with the reason (never a silent
 * skip, never a success/failure claim). Default 8,000 — the §8-ج BARRIER
 * (95% = 9,500) leaves headroom for the production roles below this cap. */
const CF_NEURON_CAP = Number(process.env.MODEL_BATTERY_CF_NEURON_CAP || 8000);
let cfNeuronsSpent = 0;
function cfBudgetTripped(): boolean {
  return cfNeuronsSpent >= CF_NEURON_CAP;
}

type ProbeResult = {
  provider: string;
  model: string;
  catalog: {
    listed: boolean;
    context?: number | null;
    maxOutput?: number | null;
  };
  t1_json?: {
    verdict: TestVerdict;
    http?: number;
    latencyMs?: number;
    finishReason?: string | null;
    jsonParsed: boolean;
    sumCorrect: boolean;
    completionTokens?: number | null;
    promptTokens?: number | null;
    neurons?: number | null;
    error?: string;
  };
  t2_arabic?: {
    verdict: TestVerdict;
    http?: number;
    latencyMs?: number;
    finishReason?: string | null;
    words?: number;
    arabicRatio?: number;
    latinTokens?: number;
    neurons?: number | null;
    error?: string;
  };
  t3_p2?: {
    verdict: TestVerdict;
    http?: number;
    latencyMs?: number;
    finishReason?: string | null;
    wordsOut?: number;
    completionTokens?: number | null;
    neurons?: number | null;
    error?: string;
  };
  t4_p4?: {
    verdict: TestVerdict;
    http?: number;
    latencyMs?: number;
    finishReason?: string | null;
    wordsOut?: number;
    draftWords?: number;
    headingsKept?: number;
    headingsTotal?: number;
    faqQuestions?: number | null;
    externalLinks?: number | null;
    estTokens?: number;
    completionTokens?: number | null;
    neurons?: number | null;
    failReasons?: string[];
    error?: string;
  };
};

const results: ProbeResult[] = [];

function ensure(provider: string, model: string): ProbeResult {
  let r = results.find((x) => x.provider === provider && x.model === model);
  if (!r) {
    r = { provider, model, catalog: { listed: false } };
    results.push(r);
  }
  return r;
}

const sleep = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

function clip(s: unknown, n = 140): string {
  const t = typeof s === "string" ? s : JSON.stringify(s);
  return t.replace(/\s+/g, " ").slice(0, n);
}

/** Quota/exhaustion detection (mirrors the engine's looksLikeQuota). */
function looksLikeQuota(msg: string): boolean {
  return /\b(401|402|403|429)\b|quota|rate.?limit|credit|insufficient|exceeded/i.test(msg);
}

function verdictFromError(msg: string): TestVerdict {
  // The CF §8-ج shared-allocation guard is a BATTERY-side stop, never a
  // model verdict — the honest label for a test the guard prevented.
  if (/budget guard/.test(msg)) return "not-tested";
  if (looksLikeQuota(msg)) return "quota";
  return "error";
}

/* ── provider catalogs (LIVE) ─────────────────────────────────────── */

type CatalogEntry = { id: string; context?: number | null; maxOutput?: number | null };

async function fetchOpenRouterCatalog(): Promise<CatalogEntry[]> {
  try {
    const res = await fetch("https://openrouter.ai/api/v1/models", {
      signal: AbortSignal.timeout(30_000),
    });
    if (!res.ok) {
      console.log(`[catalog] OpenRouter HTTP ${res.status}`);
      return [];
    }
    const data = (await res.json()) as {
      data?: Array<{
        id: string;
        context_length?: number | null;
        top_provider?: { max_completion_tokens?: number | null } | null;
        pricing?: { prompt?: string; completion?: string } | null;
      }>;
    };
    return (data.data || []).map((m) => ({
      id: m.id,
      context: m.context_length ?? null,
      maxOutput: m.top_provider?.max_completion_tokens ?? null,
    }));
  } catch (e) {
    console.log(`[catalog] OpenRouter failed: ${clip(e)}`);
    return [];
  }
}

async function fetchOpenAICompatibleCatalog(
  provider: string,
  baseUrl: string,
  apiKey: string,
): Promise<CatalogEntry[]> {
  if (!apiKey) return [];
  try {
    const res = await fetch(`${baseUrl}/models`, {
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(30_000),
    });
    if (!res.ok) {
      console.log(`[catalog] ${provider} HTTP ${res.status}`);
      return [];
    }
    const data = (await res.json()) as {
      data?: Array<{ id: string; context_window?: number | null; max_completion_tokens?: number | null }>;
    };
    return (data.data || []).map((m) => ({
      id: m.id,
      context: m.context_window ?? null,
      maxOutput: m.max_completion_tokens ?? null,
    }));
  } catch (e) {
    console.log(`[catalog] ${provider} failed: ${clip(e)}`);
    return [];
  }
}

async function fetchGeminiCatalog(apiKey: string): Promise<CatalogEntry[]> {
  if (!apiKey) return [];
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?pageSize=200&key=${apiKey}`,
      { signal: AbortSignal.timeout(30_000) },
    );
    if (!res.ok) {
      console.log(`[catalog] Gemini HTTP ${res.status}`);
      return [];
    }
    const data = (await res.json()) as {
      models?: Array<{
        name: string;
        supportedGenerationMethods?: string[];
        inputTokenLimit?: number;
        outputTokenLimit?: number;
      }>;
    };
    return (data.models || [])
      .filter((m) => (m.supportedGenerationMethods || []).includes("generateContent"))
      .map((m) => ({
        id: m.name.replace(/^models\//, ""),
        context: m.inputTokenLimit ?? null,
        maxOutput: m.outputTokenLimit ?? null,
      }));
  } catch (e) {
    console.log(`[catalog] Gemini failed: ${clip(e)}`);
    return [];
  }
}

/* COMPLETE-EXAM: Cloudflare Workers AI — catalog + call, mirroring the
 * PRODUCTION adapter path exactly (callCloudflareGenerate in
 * ai-provider.ts: POST /accounts/{id}/ai/run/{model} with
 * {messages, max_tokens, temperature} + json response_format when
 * asked). The live shape (measured 2026-12-21) carries BOTH the classic
 * result.response string AND an OpenAI-shaped result.choices[0] with
 * message.content + finish_reason — the probe parses the choices first
 * (the honest finish verdict) and falls back to the tolerant string
 * shapes exactly like the production adapter. usage.neurons is metered
 * per call into the shared battery budget (the §8-ج law). */
async function fetchCloudflareCatalog(
  token: string,
  accountId: string,
): Promise<CatalogEntry[]> {
  if (!token || !accountId) return [];
  try {
    const res = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/ai/models/search?per_page=100`,
      { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(30_000) },
    );
    if (!res.ok) {
      console.log(`[catalog] cloudflare HTTP ${res.status}`);
      return [];
    }
    const json = (await res.json()) as {
      result?: unknown;
    };
    const resultField = json.result;
    const models = Array.isArray(resultField)
      ? (resultField as Array<Record<string, unknown>>)
      : (((resultField as { models?: Array<Record<string, unknown>> } | null)?.models) ?? []);
    return (
      models as Array<{ name?: string; id?: string; properties?: Array<{ property_id?: string; value?: unknown }> }>
    )
      .map((m) => {
        const ctxProp = (m.properties || []).find((p) => p.property_id === "context_window");
        return {
          id: m.name || m.id || "",
          context: ctxProp && ctxProp.value ? Number(ctxProp.value) : null,
          maxOutput: null, // CF publishes no per-model output cap — measured by the call
        };
      })
      .filter((m) => m.id);
  } catch (e) {
    console.log(`[catalog] cloudflare failed: ${clip(e)}`);
    return [];
  }
}

async function callCloudflare(
  token: string,
  accountId: string,
  model: string,
  system: string,
  user: string,
  maxTokens: number,
  jsonMode: boolean,
  timeoutMs: number,
  temperature = 0.5,
): Promise<CallOutcome> {
  const t0 = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const messages: Array<{ role: string; content: string }> = [];
  if (system) messages.push({ role: "system", content: system });
  messages.push({ role: "user", content: user });
  try {
    const res = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/ai/run/${model}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          messages,
          max_tokens: maxTokens,
          temperature,
          ...(jsonMode ? { response_format: { type: "json_object" } } : {}),
        }),
        signal: controller.signal,
      },
    );
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      return {
        ok: false,
        http: res.status,
        latencyMs: Date.now() - t0,
        error: `HTTP ${res.status}: ${clip(text, 160)}`,
      };
    }
    const data = (await res.json()) as {
      result?: {
        response?: unknown;
        usage?: { prompt_tokens?: number; completion_tokens?: number; neurons?: number } | null;
        choices?: Array<{ finish_reason?: string | null; message?: { content?: unknown } | null } | null> | null;
      } | null;
    };
    const r = data.result || {};
    const neurons = typeof r.usage?.neurons === "number" ? r.usage.neurons : null;
    if (neurons !== null) cfNeuronsSpent += neurons;
    // Production-mirror tolerant parsing (the adapter's shapes): choices
    // first (finish_reason rides it live), then response-as-string, then
    // response-as-object re-serialized (json mode).
    const choice0 = r.choices?.[0];
    let text: string = "";
    let finishReason: string | null = null;
    if (typeof choice0?.message?.content === "string") text = choice0.message.content;
    if (!text && typeof r.response === "string") text = r.response;
    if (!text && r.response && typeof r.response === "object") text = JSON.stringify(r.response);
    if (typeof choice0?.finish_reason === "string") finishReason = choice0.finish_reason;
    return {
      ok: true,
      http: 200,
      latencyMs: Date.now() - t0,
      finishReason,
      text,
      promptTokens: r.usage?.prompt_tokens ?? null,
      completionTokens: r.usage?.completion_tokens ?? null,
      neurons,
    };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return {
      ok: false,
      latencyMs: Date.now() - t0,
      error: /abort/i.test(msg) ? `timeout after ${timeoutMs}ms` : clip(msg, 160),
    };
  } finally {
    clearTimeout(timer);
  }
}

/* COMPLETE-EXAM: Mistral — the OpenAI-compatible shape the phase-3 probe
 * already exercised (api.mistral.ai/v1, mistral-small-latest). */
async function fetchMistralCatalog(apiKey: string): Promise<CatalogEntry[]> {
  if (!apiKey) return [];
  try {
    const res = await fetch("https://api.mistral.ai/v1/models", {
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(30_000),
    });
    if (!res.ok) {
      console.log(`[catalog] mistral HTTP ${res.status}`);
      return [];
    }
    const data = (await res.json()) as {
      data?: Array<{ id: string; max_context_length?: number; max_tokens?: number }>;
    };
    return (data.data || []).map((m) => ({
      id: m.id,
      context: m.max_context_length ?? null,
      maxOutput: m.max_tokens ?? null,
    }));
  } catch (e) {
    console.log(`[catalog] mistral failed: ${clip(e)}`);
    return [];
  }
}

/* ── generation calls (one per provider shape) ─────────────────────── */

type CallOutcome = {
  ok: boolean;
  http?: number;
  latencyMs: number;
  finishReason?: string | null;
  text?: string;
  promptTokens?: number | null;
  completionTokens?: number | null;
  neurons?: number | null;
  error?: string;
};

async function callOpenAICompatible(
  provider: string,
  baseUrl: string,
  apiKey: string,
  model: string,
  body: Record<string, unknown>,
  timeoutMs: number,
): Promise<CallOutcome> {
  const t0 = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
        ...(provider === "openrouter"
          ? { "HTTP-Referer": "https://alkemos.com", "X-Title": "Alkemos Model Battery" }
          : {}),
      },
      body: JSON.stringify({ model, ...body }),
      signal: controller.signal,
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      return {
        ok: false,
        http: res.status,
        latencyMs: Date.now() - t0,
        error: `HTTP ${res.status}: ${clip(text, 160)}`,
      };
    }
    const data = (await res.json()) as {
      choices?: Array<{
        finish_reason?: string | null;
        message?: {
          content?: string | null;
          reasoning?: string | null;
          reasoning_details?: Array<{ text?: unknown } | null> | null;
        };
      }>;
      usage?: { prompt_tokens?: number; completion_tokens?: number } | null;
    };
    const choice = data.choices?.[0];
    // ROUND 2: mirror the production callAI content resolution — prefer
    // `content`, fall back to `reasoning_details`/`reasoning` for reasoning
    // models (gpt-oss etc.) that hide output there. Round 1 measured these
    // models as "empty" while production would have served the reasoning
    // channel — a harness gap, not a model verdict.
    let text: string = choice?.message?.content ?? "";
    if (!text || text.trim().length === 0) {
      if (Array.isArray(choice?.message?.reasoning_details)) {
        text = (choice.message.reasoning_details || [])
          .map((r) => (typeof r?.text === "string" ? r.text : ""))
          .filter(Boolean)
          .join("\n");
      }
    }
    if ((!text || text.trim().length === 0) && typeof choice?.message?.reasoning === "string") {
      text = choice.message.reasoning;
    }
    return {
      ok: true,
      http: 200,
      latencyMs: Date.now() - t0,
      finishReason: choice?.finish_reason ?? null,
      text,
      promptTokens: data.usage?.prompt_tokens ?? null,
      completionTokens: data.usage?.completion_tokens ?? null,
    };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return {
      ok: false,
      latencyMs: Date.now() - t0,
      error: /abort/i.test(msg) ? `timeout after ${timeoutMs}ms` : clip(msg, 160),
    };
  } finally {
    clearTimeout(timer);
  }
}

async function callGemini(
  apiKey: string,
  model: string,
  systemInstruction: string,
  userText: string,
  maxTokens: number,
  timeoutMs: number,
  temperature = 0.5,
): Promise<CallOutcome> {
  const t0 = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          // Production mirror: an empty system string sends NO
          // systemInstruction (the chain's single-user-message shape).
          ...(systemInstruction ? { systemInstruction: { parts: [{ text: systemInstruction }] } } : {}),
          contents: [{ role: "user", parts: [{ text: userText }] }],
          generationConfig: { maxOutputTokens: maxTokens, temperature },
        }),
        signal: controller.signal,
      },
    );
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      return {
        ok: false,
        http: res.status,
        latencyMs: Date.now() - t0,
        error: `HTTP ${res.status}: ${clip(text, 160)}`,
      };
    }
    const data = (await res.json()) as {
      candidates?: Array<{ finishReason?: string; content?: { parts?: Array<{ text?: string }> } }>;
      usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number };
    };
    const cand = data.candidates?.[0];
    const text = (cand?.content?.parts || []).map((p) => p.text || "").join("");
    return {
      ok: true,
      http: 200,
      latencyMs: Date.now() - t0,
      finishReason: cand?.finishReason ?? null,
      text,
      promptTokens: data.usageMetadata?.promptTokenCount ?? null,
      completionTokens: data.usageMetadata?.candidatesTokenCount ?? null,
    };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return {
      ok: false,
      latencyMs: Date.now() - t0,
      error: /abort/i.test(msg) ? `timeout after ${timeoutMs}ms` : clip(msg, 160),
    };
  } finally {
    clearTimeout(timer);
  }
}

/* ── the tests ─────────────────────────────────────────────────────── */

function tryParseJsonLoose(text: string): unknown | null {
  // Mirrors the repo's tolerant parseJSON classes: raw JSON, fenced, or
  // first {...} block. Battery-level only (the engine's own callers keep
  // their per-site validators).
  const t = text.trim();
  try {
    return JSON.parse(t);
  } catch {
    /* fallthrough */
  }
  const fenced = /```(?:json)?\s*([\s\S]*?)```/.exec(t);
  if (fenced) {
    try {
      return JSON.parse(fenced[1].trim());
    } catch {
      /* fallthrough */
    }
  }
  const first = t.indexOf("{");
  const last = t.lastIndexOf("}");
  if (first >= 0 && last > first) {
    try {
      return JSON.parse(t.slice(first, last + 1));
    } catch {
      /* fallthrough */
    }
  }
  return null;
}

const T1_SYSTEM = `You are a precise assistant. Reply with ONE valid JSON object and NOTHING else — no prose, no markdown fences. Schema: {"answer": string, "sum": number}`;
const T1_PROMPT = `Compute 17 * 23. Set "answer" to the result in English words and "sum" to the numeric result. Return only the JSON object.`;

async function testT1(provider: string, model: string, call: () => Promise<CallOutcome>): Promise<void> {
  const r = ensure(provider, model);
  const out = await call();
  if (!out.ok) {
    r.t1_json = {
      verdict: verdictFromError(out.error || "fail"),
      http: out.http,
      latencyMs: out.latencyMs,
      jsonParsed: false,
      sumCorrect: false,
      error: out.error,
    };
    return;
  }
  const parsed = tryParseJsonLoose(out.text || "");
  const obj = parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : null;
  const sumOk = obj ? Number(obj.sum) === 391 : false;
  const finishOk = (out.finishReason || "").toLowerCase() === "stop";
  const verdict: TestVerdict = obj && sumOk && finishOk ? "pass" : "fail";
  r.t1_json = {
    verdict,
    http: 200,
    latencyMs: out.latencyMs,
    finishReason: out.finishReason,
    jsonParsed: !!obj,
    sumCorrect: sumOk,
    completionTokens: out.completionTokens,
    promptTokens: out.promptTokens,
    neurons: out.neurons ?? null,
  };
}

const T2_PROMPT = `اكتب فقرة واحدة موجزة بالعربية الفصحى (٨٠-١٢٠ كلمة) تشرح فيها أهمية الإحماء قبل التمرين الثقيل، دون أي كلمات إنجليزية.`;

function analyzeArabic(text: string): { words: number; arabicRatio: number; latinTokens: number } {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const arabicWords = words.filter((w) => /[\u0600-\u06FF]/.test(w));
  const latinTokens = words.filter((w) => /^[A-Za-z][A-Za-z0-9'-]*$/.test(w));
  return {
    words: words.length,
    arabicRatio: words.length ? arabicWords.length / words.length : 0,
    latinTokens: latinTokens.length,
  };
}

async function testT2(provider: string, model: string, call: () => Promise<CallOutcome>): Promise<void> {
  const r = ensure(provider, model);
  const out = await call();
  if (!out.ok) {
    r.t2_arabic = {
      verdict: verdictFromError(out.error || "fail"),
      http: out.http,
      latencyMs: out.latencyMs,
      error: out.error,
    };
    return;
  }
  const a = analyzeArabic(out.text || "");
  // Honest-completion mirror (the 443 law): empty content + finish=length
  // burned the budget on reasoning — a fail, never a pass. A completed
  // answer needs finish=stop with real words. ROUND 3: finishReason is
  // compared CASE-INSENSITIVELY (Gemini natively answers "STOP"/"MAX_TOKENS"
  // — the round-2 verdicts wrongly failed clean Gemini answers on the
  // letter case alone).
  const finishOk = (out.finishReason || "").toLowerCase() === "stop";
  const verdict: TestVerdict =
    a.words >= 50 && a.arabicRatio >= 0.85 && a.latinTokens <= 2 && finishOk
      ? "pass"
      : "fail";
  r.t2_arabic = {
    verdict,
    http: 200,
    latencyMs: out.latencyMs,
    finishReason: out.finishReason,
    words: a.words,
    arabicRatio: Math.round(a.arabicRatio * 1000) / 1000,
    latinTokens: a.latinTokens,
    neurons: out.neurons ?? null,
  };
}

/* T3 — P2-class long output. A REAL production-shaped content prompt:
 * editorial constitution head + outline + research snippets. */
function buildT3Prompt(): string {
  const outline = [
    "1. Why Protein Timing Matters (المهمية)",
    "2. How Much Protein Per Meal",
    "3. Best Protein Sources for Muscle Growth",
    "4. Pre vs Post Workout Nutrition",
    "5. Practical Daily Meal Plan Example",
    "6. Common Mistakes to Avoid",
    "7. FAQ",
  ].join("\n");
  const research = [
    "- ACSM recommends 1.2-2.0 g protein per kg body weight for athletes.",
    "- ISSN position stand: 20-40 g high-quality protein per meal maximizes MPS.",
    "- Total daily protein matters more than exact timing (meta-analyses).",
    "- Leucine threshold ~2.5 g per meal for MPS activation.",
  ].join("\n");
  return `You are a senior fitness editor for Alkemos. Write an in-depth English article section following these laws:
- ANSWER-FIRST: open with the direct answer in 1-2 sentences.
- Write 1100-1300 words of body prose. 5-7 H2 sections (## headings).
- At least one markdown link to an authority domain (who.int, nih.gov, acsm.org, issn.org).
- End with a "## FAQ" section containing exactly 4 questions with 2-3 sentence answers.
- No document-narration openings ("In this guide you will learn"), no filler.

OUTLINE:
${outline}

RESEARCH EVIDENCE (cite only these, as markdown links):
${research}

TOPIC: protein intake for muscle growth: how much per meal and per day.`;
}

function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

async function testT3(provider: string, model: string, call: (maxTokens: number) => Promise<CallOutcome>): Promise<void> {
  const r = ensure(provider, model);
  const out = await call(6400);
  if (!out.ok) {
    r.t3_p2 = {
      verdict: verdictFromError(out.error || "fail"),
      http: out.http,
      latencyMs: out.latencyMs,
      error: out.error,
    };
    return;
  }
  const words = wordCount(out.text || "");
  // P2 execution floor is 1000 words at the step; completion requires
  // finish_reason=stop (a length-burn is a truncated draft, not success).
  const finishOk = (out.finishReason || "").toLowerCase() === "stop";
  const verdict: TestVerdict = finishOk && words >= 900 ? "pass" : "fail";
  r.t3_p2 = {
    verdict,
    http: 200,
    latencyMs: out.latencyMs,
    finishReason: out.finishReason,
    wordsOut: words,
    completionTokens: out.completionTokens,
    neurons: out.neurons ?? null,
  };
}

/* T4 — P4-class heavy review = THE PRODUCTION CALL (R2, gap-1 fix
 * 2026-12-21): the REAL review prompt via the SHARED production builder
 * (src/lib/blog-p4-review-contract.ts), the REAL draft fixture
 * (production P2 shape: ~1.1k words, H2 sections, FAQ, links, numbers),
 * the REAL output window (6400 max_tokens) and the REAL request size —
 * the harness SELF-CHECKS the est window (10.4-11.1k tokens) so the
 * tested surface can never silently drift from what production sends.
 * Pass = completed review (finish=stop + strict-JSON {articleMd}) AND
 * content/structure preservation (length contract ≥ draft words, H2
 * sequence, FAQ 4-7) — evaluated by the shared evaluator, no local
 * re-implementation (one law, no fork). */
const T4_DRAFT = buildP4BatteryDraft();
const T4_PROMPT = buildP4ReviewPrompt({
  lang: "en",
  draftMd: T4_DRAFT,
  title: P4_BATTERY_DRAFT_TITLE,
  sections: [...P4_BATTERY_DRAFT_SECTIONS],
  internalCandidates: [...P4_BATTERY_DRAFT_CANDIDATES],
  focusKeyword: "how much creatine per day",
});
// The harness self-check: this T4 payload IS the production shape
// (est = prompt/4 + 6400 + 800 ∈ [10.4k, 11.1k]) — a drift fails the
// run BEFORE any model is credited a P4 verdict on a wrong surface.
const T4_EST_TOKENS = p4ChainEstimateTokens(T4_PROMPT.length, P4_BATTERY_SHAPE.maxTokens);
if (!p4BatteryShapeOk(T4_PROMPT)) {
  console.error(
    `[T4 harness] FATAL SHAPE DRIFT: the production-shaped payload est = ${T4_EST_TOKENS}t is OUTSIDE the measured blog:review window [${P4_BATTERY_SHAPE.estMinTokens}, ${P4_BATTERY_SHAPE.estMaxTokens}] — fix the fixture before measuring any model`,
  );
  process.exit(1);
}

async function testT4(provider: string, model: string, call: (maxTokens: number) => Promise<CallOutcome>): Promise<void> {
  const r = ensure(provider, model);
  const out = await call(P4_BATTERY_SHAPE.maxTokens);
  if (!out.ok) {
    r.t4_p4 = {
      verdict: verdictFromError(out.error || "fail"),
      http: out.http,
      latencyMs: out.latencyMs,
      estTokens: T4_EST_TOKENS,
      error: out.error,
    };
    return;
  }
  const ev = evaluateP4ReviewBatteryOutput(out.text || "", out.finishReason, T4_DRAFT);
  r.t4_p4 = {
    verdict: ev.verdict,
    http: 200,
    latencyMs: out.latencyMs,
    finishReason: out.finishReason,
    wordsOut: ev.articleWords ?? undefined,
    draftWords: ev.draftWords,
    headingsKept: ev.headingsKept,
    headingsTotal: ev.headingsTotal,
    faqQuestions: ev.faqQuestions,
    externalLinks: ev.externalLinks,
    estTokens: T4_EST_TOKENS,
    completionTokens: out.completionTokens,
    neurons: out.neurons ?? null,
    failReasons: ev.failReasons,
  };
}

/* ── runner ───────────────────────────────────────────────────────── */

const orKey = (process.env.OPENROUTER_API || process.env.OPENROUTER_API_KEY || "").trim();
const groqKey = (process.env.GROQ_API_KEY || "").trim();
const nvidiaKey = (process.env.NVIDIA_API_KEY || "").trim();
const geminiKey = (process.env.GEMINI_API_KEY || "").trim();
/* COMPLETE-EXAM: the two providers the exam adds — Cloudflare Workers AI
 * (the two agile-role models defined in ai-provider.ts, measured on the
 * T4 production shape for the first time) and Mistral (the phase-3
 * referenced id). */
const cfKey = (process.env.CLOUDFLARE_AI_TOKEN || "").trim();
const cfAccount = (process.env.CLOUDFLARE_ACCOUNT_ID || "").trim();
const mistralKey = (process.env.MISTRAL_API_KEY || "").trim();

const OR_BASE = "https://openrouter.ai/api/v1";
const GROQ_BASE = "https://api.groq.com/openai/v1";
const NV_BASE = "https://integrate.api.nvidia.com/v1";
const MISTRAL_BASE = "https://api.mistral.ai/v1";

console.log("=== AI MODEL BATTERY (live discovery + per-task tests) ===");
console.log(
  `keys: openrouter=${orKey ? "yes" : "NO"} groq=${groqKey ? "yes" : "NO"} nvidia=${nvidiaKey ? "yes" : "NO"} gemini=${geminiKey ? "yes" : "NO"} cloudflare=${cfKey && cfAccount ? "yes" : "NO"} mistral=${mistralKey ? "yes" : "NO"}`,
);

/* Phase A — catalogs */
console.log("\n=== [A] LIVE CATALOGS ===");
const [orCat, groqCat, nvCat, gemCat, cfCat, mistralCat] = await Promise.all([
  fetchOpenRouterCatalog(),
  fetchOpenAICompatibleCatalog("groq", GROQ_BASE, groqKey),
  fetchOpenAICompatibleCatalog("nvidia", NV_BASE, nvidiaKey),
  fetchGeminiCatalog(geminiKey),
  fetchCloudflareCatalog(cfKey, cfAccount),
  fetchMistralCatalog(mistralKey),
]);
console.log(`catalogs: openrouter=${orCat.length} groq=${groqCat.length} nvidia=${nvCat.length} gemini=${gemCat.length} cloudflare=${cfCat.length} mistral=${mistralCat.length}`);

const orFree = orCat.filter((m) => m.id.endsWith(":free"));
console.log(`openrouter :free ids = ${orFree.length}`);
for (const m of orFree) {
  const r = ensure("openrouter", m.id);
  r.catalog = { listed: true, context: m.context, maxOutput: m.maxOutput };
}
for (const m of groqCat) {
  ensure("groq", m.id).catalog = { listed: true, context: m.context, maxOutput: m.maxOutput };
}
for (const m of nvCat) {
  ensure("nvidia", m.id).catalog = { listed: true, context: m.context, maxOutput: m.maxOutput };
}
for (const m of gemCat) {
  ensure("gemini", m.id).catalog = { listed: true, context: m.context, maxOutput: m.maxOutput };
}
for (const m of cfCat) {
  ensure("cloudflare", m.id).catalog = { listed: true, context: m.context, maxOutput: m.maxOutput };
}
for (const m of mistralCat) {
  ensure("mistral", m.id).catalog = { listed: true, context: m.context, maxOutput: m.maxOutput };
}

/* Candidate sets — R2 (gap-4 fix, owner order 2026-12-21 «وسّع اكتشاف
 * المرشحين بحيث يستفيد من النماذج الجديدة الظاهرة في الكتالوجات
 * الحية، بدل الاقتصار على القوائم الثابتة … ضع حدودًا عملية
 * للاختبار، ولا تختبر نموذجًا لمجرد ظهوره في الكتالوج»).
 *
 * THE LAW: candidates are picked FROM THE LIVE CATALOG, never from a
 * static list — but every pick must EARN its slot:
 *   1. MEASURED-DEAD stays out (the 161.2 evidence ledger below — hard
 *      400/404/410 + quality-fail verdicts; re-entry only by a battery
 *      pass, never by catalog presence).
 *   2. TRANSIENT classes (quota/429/timeout) get ONE re-probe per run
 *      (their daily windows reset; the re-probe set is small on
 *      purpose — free-tier request budgets are finite).
 *   3. NEW catalog ids must pass the class filters (instruct families,
 *      context ≥ 32k on OpenRouter — a P4-shaped call needs the room)
 *      and are CAPPED per provider so the run stays bounded.
 *   4. CHAIN ENTRIES are always re-verified (verify-alive law — the
 *      measured ladder is re-proven every run, not assumed). */

// OpenRouter — the 161.2 evidence ledger (measured 2026-12-20, runs
// #50646035681→#50650563761 + the 2026-11-13/10-21 production classes):
const OR_MEASURED_DEAD = [
  "nvidia/nemotron-3-ultra-550b-a55b:free", // 400 «Provider returned error» live, every round + 2026-12-19→20 production failures (both catalogs still list it)
  "nvidia/nemotron-3-super-120b-a12b:free", // 404 «Not found for account» ×2 (2026-10-21, run 39632881785 — INF-5)
  "google/gemma-4-31b-it:free", // 1/263 live (0.4%) — PHASE-177 dead pool
  "google/gemma-4-26b-a4b-it:free", // 0/146 live (0.0%) — same pool
  "nvidia/nemotron-3.5-lightning:free", // 400 «DEGRADED function cannot be invoked» (PHASE-177)
  "z-ai/glm-5.3:free", // T1 pass but T2 QUALITY-FAIL (round 3: broken Arabic) — a measured verdict, not a transient one
];
// OpenRouter — the transient re-probe set (one fresh chance per run):
const OR_REPROBE = [
  "nvidia/nemotron-3.5-super-vl:free", // T1+T2 pass; T3 quota (the 50-req/day free cap) — its HEAVY class is unmeasured; the re-probe earns it a measured verdict (and P4 re-entry) on a fresh window
  "recursive/flint-v1.1:free", // T1 pass, T2 quota (round 3)
  "openrouter/free", // T1 quota (round 3) — the shared auto-router
];
const OR_NEW_CAP = 5; // new :free ids per run (the free tier bills ~50 req/day per key)
const OR_INSTRUCT_RE =
  /llama|qwen|deepseek|glm|kimi|moonshot|mistral|mixtral|nemotron|gemma|phi|granite|olmo|falcon|command|yi\b|gpt|grok|openai/i;
const OR_EXCLUDE_RE =
  /embed|rerank|guard|whisper|tts|speech|audio|image|vid|flux|dall|imagen|sora|stable|diffus|sdxl|clip|caption|ocr|translate|molmo|janus/i;

function pickOpenRouterCandidates(): string[] {
  const newIds = orFree
    .filter((m) => !OR_MEASURED_DEAD.includes(m.id) && !OR_REPROBE.includes(m.id))
    .filter((m) => OR_INSTRUCT_RE.test(m.id) && !OR_EXCLUDE_RE.test(m.id))
    // a P4-shaped call (est ~10.4-11.1k) needs real context room:
    .filter((m) => (m.context ?? 0) >= 32_000)
    // deterministic preference: the known-good instruct families first
    // (battery-proven classes: qwen/glm/gpt-oss/nemotron), then context
    // descending — a big-context unknown beats a small-context unknown.
    .sort((a, b) => {
      const fam = (id: string) => (/(qwen|glm|gpt|oss|nemotron|deepseek|kimi)/i.test(id) ? 0 : 1);
      const byFam = fam(a.id) - fam(b.id);
      return byFam !== 0 ? byFam : (b.context ?? 0) - (a.context ?? 0);
    })
    .slice(0, OR_NEW_CAP)
    .map((m) => m.id);
  const merged = [...OR_REPROBE, ...newIds];
  const out = [...new Set(merged)].slice(0, OR_REPROBE.length + OR_NEW_CAP);
  console.log(
    `[discover] openrouter: catalog ${orFree.length} :free ids → re-probe ${OR_REPROBE.length} + new ${newIds.length} (filters: instruct-class, ctx≥32k, dead-ledger) = ${out.length} candidates`,
  );
  return out;
}
const OR_CANDIDATES = pickOpenRouterCandidates();

// Groq: the live catalog holds exactly THREE instruct-class text models
// (round-1 measured) — all three are current chain ids; the catalog
// shrank (llama-3.3-70b etc. are gone). The picker stays dynamic so a
// NEW Groq instruct model is discovered the day it appears.
// T3/P2 TRUTH (resolved 2026-12-23 — the last stale old-shape claim):
// gpt-oss-120b passes T1+T2+T3 (T3 = the P2-class heavy-writing test —
// rounds 1+3: 3.6s/1005w · R2 re-run #50677343288/#50677356668/#50679589098:
// 4.6s/1571w) and that IS its anchor claim (P2 heavy writing); the
// production-shaped T4 is a MEASURED 0/3 deterministic shrink (1088/1088/
// 940w < the 1111w draft + H2 loss 6/7·5/7·6/7 — re-verified 0/3 by the
// complete-exam runs #50796929163/#50802005645/#50805374891). The pre-R2
// mini-T4 "all-four pass" is RETIRED (AGENTS §8 law 6) and NO P4
// capability is claimed for groq — the R3 TPM guard excludes it from P4.
const GROQ_PREFERRED = [
  "openai/gpt-oss-120b", // T1+T2+T3 pass — the P2 heavy-writing anchor (chain entry, verify-alive)
  "openai/gpt-oss-20b", // fast-chain lead (chain entry, verify-alive)
  // qwen tail: T1+T2+T3 pass; the T4 verdict is a measured 0/1 fail
  // (1109<1111 length shrink) + 2× the request-too-large 429 TPM wall
  // (complete-exam) — never "all measured classes pass".
  "qwen/qwen3.8-27b", // T1+T2+T3 pass — chain tail (chain entry, verify-alive)
];
function pickGroqCandidates(): string[] {
  const instruct = groqCat
    .map((m) => m.id)
    .filter((id) => /llama|qwen|gpt-oss|gemma|kimi|moonshot|glm|deepseek|mistral|nemotron/i.test(id))
    .filter((id) => !/guard|vision-preview-tmp|whisper|tts|embed|prompt-guard|safeguard/i.test(id));
  const big = instruct.filter((id) =>
    /70b|120b|32b|235b|31b|24b|90b|450b|a3b|a4b/i.test(id),
  );
  const merged = [...GROQ_PREFERRED, ...big, ...instruct];
  return [...new Set(merged)].slice(0, 9);
}

// NVIDIA NIM — the measured ledger (rounds 1-3): these ids carry MEASURED
// verdicts and stay out until the catalog changes or a future owner run
// re-probes deliberately (a re-probe costs 45-90s×4 calls on this key):
const NV_MEASURED_OUT: Record<string, string> = {
  "nvidia/nemotron-3.5-lightning-30b-a3b": "burned even T1's 400t budget on reasoning ×2 (finish=length)",
  "nvidia/nemotron-3.5-super-vl-120b-a12b": "T2 fail (round 3 — broken Arabic output)",
  "qwen/qwen4-35b-a3b": "all-4 pass BUT 76s/225s/125s — over every production timeout (P1 110s · P2/P4 150s)",
  // the four big third-party models (kimi/glm-5.3-flash/minimax/bolt):
  // 90s timeouts in rounds 1+2 — honestly unavailable on this key.
};
const NV_NEW_CAP = 4;
function pickNvidiaCandidates(): string[] {
  const ids = nvCat
    .map((m) => m.id)
    .filter((id) => !NV_MEASURED_OUT[id])
    .filter((id) => /qwen|nemotron|llama|mistral|deepseek|kimi|glm|gemma|phi/i.test(id))
    .filter((id) => !/embed|rerank|guard|sdxl|stable|flux|clip|ocr|caption|neva|palme|deplot|nv-embed/i.test(id));
  const out = [...new Set(ids)].slice(0, NV_NEW_CAP);
  console.log(
    `[discover] nvidia: catalog ${nvCat.length} ids → measured-out ${Object.keys(NV_MEASURED_OUT).length} · class-filtered ${ids.length} → ${out.length} candidates`,
  );
  return out;
}
const NV_CANDIDATES = pickNvidiaCandidates();

// Gemini — the chain lite trio is re-verified every run (verify-alive),
// the degraded flash families get bounded re-probes, and NEW flash/lite
// ids join with a cap. A model is never tested just for being listed.
const GEMINI_CHAIN = [
  "gemini-flash-lite-latest", // strongest-chain tail (verify-alive)
  "gemini-3.1-flash-lite", // strongest/fast-chain tail (verify-alive)
  "gemini-3.5-flash-lite", // vision-chain tail (verify-alive)
];
const GEMINI_REPROBE = [
  "gemini-3.5-flash", // T2 429 daily-quota (round 3) — transient class
  "gemini-flash-latest", // T1 45s timeout (round 3) — transient class
];
const GEMINI_NEW_CAP = 3;
function pickGeminiCandidates(): string[] {
  const listed = new Set(gemCat.map((m) => m.id));
  const isNew = (id: string) => !GEMINI_CHAIN.includes(id) && !GEMINI_REPROBE.includes(id);
  const newIds = gemCat
    .map((m) => m.id)
    .filter((id) => isNew(id) && /flash/.test(id) && !/thinking|image|preview|exp|-8b$|aqa|learnlm|robotics|computer-use|live/i.test(id))
    .slice(0, GEMINI_NEW_CAP);
  const out = [...new Set([...GEMINI_CHAIN, ...GEMINI_REPROBE, ...newIds])]
    .filter((id) => listed.has(id) || GEMINI_CHAIN.includes(id))
    .slice(0, GEMINI_CHAIN.length + GEMINI_REPROBE.length + GEMINI_NEW_CAP);
  console.log(
    `[discover] gemini: catalog ${gemCat.length} models → chain ${GEMINI_CHAIN.length} + re-probe ${GEMINI_REPROBE.length} + new ${out.length - GEMINI_CHAIN.length - GEMINI_REPROBE.length} = ${out.length} candidates`,
  );
  return out;
}

/* COMPLETE-EXAM — Cloudflare Workers AI candidates: ONLY the two
 * project-defined agile-role models (CF_PAIRING_MODEL + CF_SCOUT_MODEL in
 * src/lib/ai-provider.ts — the single source; the ids are pinned here as
 * battery candidates with this citation, the battery's GEMINI_CHAIN/
 * GROQ_PREFERRED precedent). No other CF catalog model is tested — the
 * «لا يُختبر نموذج لمجرد ظهوره في الكتالوج» law; the paid-only CF models
 * are NEVER called (the phase-3 avoidance law). The neuron budget guard
 * caps the shared free-tier spend. */
const CF_CANDIDATES = [
  "@cf/meta/llama-3.3-70b-instruct-fp8-fast", // CF_PAIRING_MODEL (blog:pairing lead)
  "@cf/meta/llama-4-scout-17b-16e-instruct", // CF_SCOUT_MODEL (blog:latin-tokens-ar lead)
];
// Mistral — the phase-3 referenced id only (the project's tests/configs
// name mistral-small-latest; the account-level 429 «req-minute: 0» wall
// blocked every call on 2026-10-30 — a fresh window gets one honest
// re-probe per run, never a verdict without measurement).
const MISTRAL_CANDIDATES = ["mistral-small-latest"];

/* A generic per-provider candidate runner: T1 + T2 for every candidate
 * (sequential per provider — quota-friendly), shortlists for T3, then T4. */

async function runProvider(
  provider: string,
  candidates: string[],
  invoke: (
    model: string,
    system: string,
    user: string,
    maxTokens: number,
    jsonMode: boolean,
    timeoutMs: number,
    temperature?: number,
  ) => Promise<CallOutcome>,
): Promise<void> {
  console.log(`\n=== [B] ${provider}: T1+T2 × ${candidates.length} candidates ===`);
  // Round 2: NIM big models measured 45s cold in round 1 — a longer
  // honest window before declaring unavailability (the timeout class is
  // otherwise a harness verdict, not a model verdict).
  const t1t2TimeoutMs = provider === "nvidia" ? 90_000 : 45_000;
  for (const model of candidates) {
    const r = ensure(provider, model);
    const listed = r.catalog.listed;
    if (!listed) {
      console.log(`  ${model}: NOT LISTED in today's catalog → recorded, still live-probing (catalog may lag)`);
    }
    // One honest retry on a TRANSIENT outcome (timeout/5xx) — never on
    // quota/4xx (those are provider truths, not harness noise).
    const invokeRetry = async (
      system: string,
      user: string,
      maxTokens: number,
      jsonMode: boolean,
      temperature?: number,
    ): Promise<CallOutcome> => {
      let out = await invoke(model, system, user, maxTokens, jsonMode, t1t2TimeoutMs, temperature);
      const transient = !out.ok && (out.error?.includes("timeout") || /\b(5\d\d)\b/.test(out.error || "") || (out.http ?? 0) >= 500);
      if (transient) {
        await sleep(2_000);
        const retry = await invoke(model, system, user, maxTokens, jsonMode, t1t2TimeoutMs, temperature);
        if (retry.ok) return retry;
        out = retry;
      }
      return out;
    };
    await testT1(provider, model, () => invokeRetry(T1_SYSTEM, T1_PROMPT, 400, provider !== "groq"));
    const t1 = r.t1_json;
    console.log(
      `  T1 ${model}: ${t1?.verdict} http=${t1?.http ?? "-"} lat=${t1?.latencyMs ?? "-"}ms finish=${t1?.finishReason ?? "-"} json=${t1?.jsonParsed ? "ok" : "BAD"} sum=${t1?.sumCorrect ? "ok" : "BAD"}${t1?.error ? " err=" + clip(t1.error, 90) : ""}`,
    );
    if (t1 && (t1.verdict === "quota" || t1.verdict === "error")) continue; // quota-limited/unavailable model: no more calls
    await testT2(provider, model, () =>
      invokeRetry("You are a professional Arabic fitness writer.", T2_PROMPT, 1200, false),
    );
    const t2 = r.t2_arabic;
    console.log(
      `  T2 ${model}: ${t2?.verdict} lat=${t2?.latencyMs ?? "-"}ms finish=${t2?.finishReason ?? "-"} words=${t2?.words ?? "-"} ar=${t2?.arabicRatio ?? "-"} latin=${t2?.latinTokens ?? "-"}${t2?.error ? " err=" + clip(t2.error, 90) : ""}`,
    );
    // STABILITY PROBE (round 3): the Groq trio runs T2 a SECOND time —
    // an intermittent reasoning-burn (gpt-oss round-1 pass vs round-2
    // burn) is a ranking axis the single-shot verdict would hide.
    if (provider === "groq" && t2) {
      await sleep(800);
      await testT2(provider, model, () =>
        invokeRetry("You are a professional Arabic fitness writer.", T2_PROMPT, 1200, false),
      );
      console.log(`  T2b ${model}: ${r.t2_arabic?.verdict} finish=${r.t2_arabic?.finishReason ?? "-"} words=${r.t2_arabic?.words ?? "-"}`);
    }
    await sleep(600); // be gentle with free TPM windows
  }
}

function orInvoke(model: string, system: string, user: string, maxTokens: number, jsonMode: boolean, timeoutMs: number, temperature = 0.5) {
  // Production mirror: an empty system string sends NO system message —
  // the chain dispatch rides one user message (the P4 review prompt
  // carries its own role line).
  const messages = system
    ? [{ role: "system", content: system }, { role: "user", content: user }]
    : [{ role: "user", content: user }];
  return callOpenAICompatible(
    "openrouter",
    OR_BASE,
    orKey,
    model,
    {
      messages,
      temperature,
      max_tokens: maxTokens,
      ...(jsonMode ? { response_format: { type: "json_object" } } : {}),
    },
    timeoutMs,
  );
}

function groqInvoke(model: string, system: string, user: string, maxTokens: number, _jsonMode: boolean, timeoutMs: number, temperature = 0.5) {
  // Groq: json_object is server-validated (the Phase-177 400 law) — prompt-only.
  const messages = system
    ? [{ role: "system", content: system }, { role: "user", content: user }]
    : [{ role: "user", content: user }];
  return callOpenAICompatible(
    "groq",
    GROQ_BASE,
    groqKey,
    model,
    {
      messages,
      temperature,
      max_tokens: maxTokens,
    },
    timeoutMs,
  );
}

function nvInvoke(model: string, system: string, user: string, maxTokens: number, jsonMode: boolean, timeoutMs: number, temperature = 0.5) {
  const messages = system
    ? [{ role: "system", content: system }, { role: "user", content: user }]
    : [{ role: "user", content: user }];
  return callOpenAICompatible(
    "nvidia",
    NV_BASE,
    nvidiaKey,
    model,
    {
      messages,
      temperature,
      max_tokens: maxTokens,
      ...(jsonMode ? { response_format: { type: "json_object" } } : {}),
    },
    timeoutMs,
  );
}

function geminiInvoke(model: string, system: string, user: string, maxTokens: number, _jsonMode: boolean, timeoutMs: number, temperature = 0.5) {
  return callGemini(geminiKey, model, system, user, maxTokens, timeoutMs, temperature);
}

function cfInvoke(model: string, system: string, user: string, maxTokens: number, jsonMode: boolean, timeoutMs: number, temperature = 0.5) {
  // Production mirror: the CF adapter sends the system message when
  // present (callCloudflareGenerate builds messages the same way) and
  // bills the shared neuron bucket — the guard trips BEFORE the call.
  if (cfBudgetTripped()) {
    return Promise.resolve({
      ok: false as const,
      latencyMs: 0,
      error: `cf neuron budget guard: measured spend ${Math.round(cfNeuronsSpent)} ≥ cap ${CF_NEURON_CAP} — remaining CF tests recorded not-tested (the shared free tier carries the production roles)`,
    });
  }
  return callCloudflare(cfKey, cfAccount, model, system, user, maxTokens, jsonMode, timeoutMs, temperature);
}

function mistralInvoke(model: string, system: string, user: string, maxTokens: number, jsonMode: boolean, timeoutMs: number, temperature = 0.5) {
  const messages = system
    ? [{ role: "system", content: system }, { role: "user", content: user }]
    : [{ role: "user", content: user }];
  return callOpenAICompatible("mistral", MISTRAL_BASE, mistralKey, model, {
    messages,
    temperature,
    max_tokens: maxTokens,
    ...(jsonMode ? { response_format: { type: "json_object" } } : {}),
  }, timeoutMs);
}

if (orKey) await runProvider("openrouter", OR_CANDIDATES, orInvoke);
else console.log("\n[openrouter] not configured — skipped honestly");

if (groqKey) await runProvider("groq", pickGroqCandidates(), groqInvoke);
else console.log("\n[groq] not configured — skipped honestly");

if (nvidiaKey) await runProvider("nvidia", NV_CANDIDATES, nvInvoke);
else console.log("\n[nvidia] not configured — skipped honestly");

if (geminiKey) await runProvider("gemini", pickGeminiCandidates(), geminiInvoke);
else console.log("\n[gemini] not configured — skipped honestly");

/* COMPLETE-EXAM: the CF neuron guard verdicts — a tripped guard records
 * the remaining candidates honestly as not-tested (never pass/fail). */
if (cfKey && cfAccount) {
  for (const model of CF_CANDIDATES) {
    if (cfBudgetTripped()) {
      const r = ensure("cloudflare", model);
      if (!r.t1_json) {
        r.t1_json = {
          verdict: "not-tested",
          jsonParsed: false,
          sumCorrect: false,
          error: `cf neuron budget guard: measured spend ${Math.round(cfNeuronsSpent)} ≥ cap ${CF_NEURON_CAP} (the §8-ج shared-allocation law — never drained to zero for a measurement)`,
        };
      }
      console.log(`  ${model}: cf neuron budget guard tripped (spent ${Math.round(cfNeuronsSpent)}) → not-tested`);
      continue;
    }
    await runProvider("cloudflare", [model], cfInvoke);
  }
} else console.log("\n[cloudflare] not configured — skipped honestly");

if (mistralKey) await runProvider("mistral", MISTRAL_CANDIDATES, mistralInvoke);
else console.log("\n[mistral] not configured — skipped honestly");

console.log(`[cf-neurons] battery spend so far: ${Math.round(cfNeuronsSpent)} / cap ${CF_NEURON_CAP} (shared 10k/day free allocation — §8-ج)`);

/* Phase C — T3 shortlist (passed T1 + T2). */
console.log("\n=== [C] T3 P2-class shortlist ===");
const t3Shortlist = results.filter(
  (r) => r.t1_json?.verdict === "pass" && r.t2_arabic?.verdict === "pass",
);
console.log(`shortlist (${t3Shortlist.length}): ${t3Shortlist.map((r) => r.provider + "/" + r.model).join(", ")}`);

const t3Prompt = buildT3Prompt();
for (const r of t3Shortlist) {
  const invoke =
    r.provider === "openrouter"
      ? orInvoke
      : r.provider === "groq"
        ? groqInvoke
        : r.provider === "nvidia"
          ? nvInvoke
          : r.provider === "cloudflare"
            ? cfInvoke
            : r.provider === "mistral"
              ? mistralInvoke
              : geminiInvoke;
  await testT3(r.provider, r.model, (maxTokens) =>
    // Production mirror: blog:content rides temperature 0.7 (registry).
    invoke(r.model, "You are a senior fitness editor for Alkemos.", t3Prompt, maxTokens, false, 240_000, 0.7),
  );
  const t3 = r.t3_p2;
  console.log(
    `  T3 ${r.provider}/${r.model}: ${t3?.verdict} lat=${t3?.latencyMs ?? "-"}ms finish=${t3?.finishReason ?? "-"} words=${t3?.wordsOut ?? "-"}${t3?.error ? " err=" + clip(t3.error, 90) : ""}`,
  );
  await sleep(600);
}

/* Phase D — T4 P4-class shortlist (passed T3) — the PRODUCTION call. */
console.log("\n=== [D] T4 P4-class heavy review shortlist (production shape) ===");
console.log(
  `payload: shared production builder · draft ${T4_PROMPT.length > 0 ? "~" + (T4_DRAFT.split(/\s+/).length - 1) + "w" : "?"} · max_tokens ${P4_BATTERY_SHAPE.maxTokens} · est ${T4_EST_TOKENS}t (window ${P4_BATTERY_SHAPE.estMinTokens}-${P4_BATTERY_SHAPE.estMaxTokens})`,
);
const t4Shortlist = results.filter((r) => r.t3_p2?.verdict === "pass").slice(0, 6);
console.log(`shortlist (${t4Shortlist.length}): ${t4Shortlist.map((r) => r.provider + "/" + r.model).join(", ")}`);

for (const r of t4Shortlist) {
  const invoke =
    r.provider === "openrouter"
      ? orInvoke
      : r.provider === "groq"
        ? groqInvoke
        : r.provider === "nvidia"
          ? nvInvoke
          : r.provider === "cloudflare"
            ? cfInvoke
            : r.provider === "mistral"
              ? mistralInvoke
              : geminiInvoke;
  // The system prompt mirrors production: the P4 dispatch rides the
  // chain with NO extra system layer (the review prompt carries its own
  // role line) — an empty system keeps provider-native defaults.
  await testT4(r.provider, r.model, (maxTokens) =>
    // Production mirror: blog:review rides temperature 0.4 (registry),
    // no system layer (the review prompt carries its own role line).
    invoke(r.model, "", T4_PROMPT, maxTokens, false, 300_000, 0.4),
  );
  const t4 = r.t4_p4;
  console.log(
    `  T4 ${r.provider}/${r.model}: ${t4?.verdict} lat=${t4?.latencyMs ?? "-"}ms finish=${t4?.finishReason ?? "-"} words=${t4?.wordsOut ?? "-"}/${t4?.draftWords ?? "-"} headings=${t4?.headingsKept}/${t4?.headingsTotal} faq=${t4?.faqQuestions ?? "-"}${t4?.failReasons?.length ? " fails=" + clip(t4.failReasons.join(" ; "), 120) : ""}${t4?.error ? " err=" + clip(t4.error, 90) : ""}`,
  );
  await sleep(600);
}

/* ── Phase E — LIVE P4 INDEPENDENT-FAILOVER PROBE (COMPLETE-EXAM,
 * opt-in via MODEL_BATTERY_FAILOVER=1) — the practical answer to the
 * standing question: «اختبر التحويل التلقائي (failover) عمليًا من
 * Gemini إلى بديل مستقل ناجح». Runs ONLY when explicitly enabled (the
 * normal battery run is byte-identical in behavior).
 *
 * WHAT IT DOES: one REAL engine walk of the production blog:review call
 * (callFreeAIFallbackChain, tag "blog:review-en", the registry policy —
 * temperature 0.4 · maxTokens 6400 · timeout 150s · maxModels 4 · NO
 * jsonMode · NO system layer) with the gemini lead poisoned via the
 * engine's OWN ops knob (GEMINI_MODEL=gemini-2.5-flash — the measured
 * 404-retired id: both gemini chain entries answer 404 → the walk must
 * cross providers to answer). The verdict layers:
 *   1. TRANSITION: which provider actually answered (provider != gemini
 *      = a live cross-provider failover, the thing the unit test
 *      ai-provider-p4-guard-failover proves with mocks — this measures
 *      it on real credentials).
 *   2. QUALITY: the returned article is evaluated by the SAME shared
 *      P4 evaluator (strict JSON + length + H2 sequence + FAQ 4-7).
 *      finish=stop is NOT re-derivable from the chain result (the
 *      engine returns text only) — the completion criterion rides the
 *      winning model's OWN direct T4 measurements in this same run
 *      (the 443 honest-completion law inside the engine already fails
 *      empty+length answers over before a text is ever returned).
 *   3. NO-ENTRY CASE: when the heavy chain carries NO independent
 *      entry, the poisoned walk must fail HONESTLY (all entries failed)
 *      — that IS the measured pending-state proof, printed as such. */
if (process.env.MODEL_BATTERY_FAILOVER === "1") {
  console.log("\n=== [E] LIVE P4 independent-failover probe (GEMINI_MODEL poisoned → gemini-2.5-flash, the retired 404 id) ===");
  const { callFreeAIFallbackChain } = await import("../../src/lib/ai-provider");
  process.env.GEMINI_MODEL = "gemini-2.5-flash"; // the engine's own runtime override knob (ai-provider.ts:3894)
  const t0 = Date.now();
  try {
    const out = await callFreeAIFallbackChain(T4_PROMPT, {
      tag: "blog:review-en",
      maxTokens: P4_BATTERY_SHAPE.maxTokens,
      temperature: 0.4,
      timeoutMs: 150_000,
      maxModels: 4,
    });
    const latencyMs = Date.now() - t0;
    const ev = evaluateP4ReviewBatteryOutput(out.text || "", "stop", T4_DRAFT);
    const independent = out.provider !== "gemini";
    console.log(
      `[failover] ANSWERED by ${out.provider}/${out.model} (tier ${out.qualityTier}) in ${latencyMs}ms — ${independent ? "INDEPENDENT-PROVIDER TRANSITION measured live" : "answered by gemini (the poison did not bite — investigate)"} `,
    );
    console.log(
      `[failover] quality: verdict=${ev.verdict} words=${ev.articleWords ?? "-"}/${ev.draftWords} headings=${ev.headingsKept}/${ev.headingsTotal} faq=${ev.faqQuestions ?? "-"} fails=${ev.failReasons.join(" ; ") || "none"}`,
    );
    const fsFailover = await import("node:fs");
    fsFailover.writeFileSync(
      "model-battery-failover.json",
      JSON.stringify(
        {
          ranAt: new Date().toISOString(),
          answeredBy: { provider: out.provider, model: out.model, qualityTier: out.qualityTier },
          independentProvider: independent,
          latencyMs,
          quality: ev,
        },
        null,
        2,
      ),
      "utf8",
    );
  } catch (e) {
    // The honest no-answer case: every entry failed (the poisoned gemini
    // duo + no independent entry behind them) — the measured PENDING
    // state, printed as the finding it is (never a crash).
    console.log(
      `[failover] NO ANSWER (${Date.now() - t0}ms): the walk failed honestly — ${clip(e, 400)}`,
    );
    console.log(
      "[failover] this is the measured pending-state: the heavy chain carries no independent P4 entry behind the gemini lead today (the registry documents it — a battery T4 pass re-admits one by evidence)",
    );
  } finally {
    delete process.env.GEMINI_MODEL; // never leak the poison into anything after this section
  }
}

/* ── output ────────────────────────────────────────────────────────── */

const summary: string[] = [];
summary.push("## AI Model Battery — live results");
summary.push("");
summary.push("| provider/model | catalog | T1 JSON | T2 AR | T3 P2 | T4 P4 | notes |");
summary.push("|---|---|---|---|---|---|---|");
for (const r of results) {
  const id = `${r.provider}/${r.model}`;
  if (
    !OR_CANDIDATES.includes(r.model) &&
    !GROQ_PREFERRED.includes(r.model) &&
    !NV_CANDIDATES.includes(r.model) &&
    !CF_CANDIDATES.includes(r.model) &&
    !MISTRAL_CANDIDATES.includes(r.model) &&
    r.provider === "gemini" &&
    !r.t1_json
  )
    continue;
  if (!r.t1_json && !r.catalog.listed) continue; // catalog-only entries summarized below
  const notes: string[] = [];
  if (r.t1_json?.error) notes.push(clip(r.t1_json.error, 60));
  if (r.t3_p2?.error) notes.push(clip(r.t3_p2.error, 60));
  if (r.t4_p4?.failReasons?.length) notes.push(clip(r.t4_p4.failReasons.join(" ; "), 80));
  const n = r.t4_p4?.neurons ?? r.t3_p2?.neurons ?? r.t1_json?.neurons ?? null;
  if (n !== null) notes.push(`neurons ${Math.round(n)}/call (battery total ${Math.round(cfNeuronsSpent)})`);
  summary.push(
    `| ${id} | ${r.catalog.listed ? `ctx ${r.catalog.context ?? "?"}` : "NOT LISTED"} | ${r.t1_json?.verdict ?? "-"} | ${r.t2_arabic?.verdict ?? "-"} | ${r.t3_p2?.verdict ?? "-"} | ${r.t4_p4?.verdict ?? "-"} | ${notes.join(" · ") || "-"} |`,
  );
}

const text = summary.join("\n");
console.log("\n" + text);
if (process.env.GITHUB_STEP_SUMMARY) {
  const fs = await import("node:fs");
  fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, text + "\n", "utf8");
}

const fs = await import("node:fs");
fs.writeFileSync(OUT_PATH, JSON.stringify({ ranAt: new Date().toISOString(), results }, null, 2), "utf8");
console.log(`\nresults written to ${OUT_PATH} (${results.length} model rows)`);
process.exit(0);
