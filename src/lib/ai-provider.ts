/**
 * Universal AI Provider — OpenAI-compatible client.
 *
 * OWNER DIRECTIVE (2026-08-27, extended 2026-09-09): the platform uses
 * EXACTLY THREE AI providers:
 *   1. openrouter (default) → https://openrouter.ai/api/v1       (env: OPENROUTER_API)
 *   2. groq                 → https://api.groq.com/openai/v1     (env: GROQ_API_KEY)
 *   3. nvidia (NIM)         → https://integrate.api.nvidia.com/v1 (env: NVIDIA_API_KEY)
 *
 * OWNER DIRECTIVE (2026-10-06, «أضف Gemini كمزود AI جديد مع المزودين
 * الحاليين، واجعله الاختيار الأول في المدونة بكل خطوات توليدها وتوليد خطط
 * الذكاء الاصطناعي ومحادثات EVO»): a FOURTH provider joins — gemini
 * (Google AI Studio auth key, FREE tier, env: GEMINI_API_KEY) on the
 * NATIVE generativelanguage REST API (NOT OpenAI-compatible): the
 * translation adapters are the only native-shape code in the platform and
 * live below (callAI / callAIStream branch on provider === "gemini").
 * Model override: GEMINI_MODEL. Usage of the free tier is tracked per-tag
 * to Upstash (src/lib/ai-usage-gemini.ts) feeding
 * docs/ai/gemini-weekly-usage-report.md (weekly workflow
 * gemini-weekly-usage-report.yml).
 *
 * GEMINI-FIRST LAW (343) — CANCELLED (owner order 2026-10-31, Phase 5-A
 * «إلغاء قانون Gemini-First نهائيًا، بما يشمل السلاسل الثقيلة، وإزالة أي
 * أولوية إجبارية لـ Gemini دون المساس بضوابط جودة المخرجات»): gemini
 * entries NO LONGER lead either chain — the 3-way lead rotation
 * (openrouter → groq → nvidia) runs on EVERY strongest-chain call again,
 * and gemini rides both ladders as an ordinary TAIL entry (positioned on
 * measured AVAILABILITY — 66/271 weekly success = 24.4%, the worst of the
 * four providers — while its OUTPUT quality stays a valid last-resort
 * lottery ticket under the QUALITY-FIRST law). The native adapter, the
 * GEMINI_MODEL knob, the usage tracker and the dormant grounded arm all
 * STAY; only the forced priority is gone. In the grounded-search walk the
 * gemini googleSearch arm is the DORMANT LAST arm (0/114 measured — see
 * callGroundedSearch).
 *
 * PHASE 344 (owner order 2026-10-06 «بحث خارجي حقيقي [Google Search
 * grounding] يدخل نتائج البحث الفعلية في توليد المقال» + «تبديل إصدار
 * نموذج Gemini»): (a) the native arm gains GOOGLE SEARCH GROUNDING —
 * tools:[{googleSearch:{}}] rides generateContent and the response's
 * groundingMetadata (webSearchQueries + groundingChunks web uri/title)
 * is extracted as REAL search evidence; the P0 research step calls the
 * new callGeminiGroundedSearch() directly (no chain substitute — only
 * gemini can ground, and an ungrounded answer fails honestly). (b) the
 * default model switches gemini-3.8-flash → gemini-3.5-flash (measured
 * free-tier 503 «The model is overloaded» on 3.8-flash; 3.5-flash is the
 * same-tier prior stable version on the free plan) — GEMINI_MODEL still
 * overrides at runtime and the ladder/fallback after gemini is untouched.
 *
 * The 2026-08-27 removal banned CONSUMER-side provider fetches and the
 * Gemini SDK; it is superseded for THIS file only by the explicit owner
 * order above. The law that consumers never fetch provider URLs themselves
 * is unchanged (§8). The dead OpenRouter `google/gemma-*` ids (Phase 177
 * purge) stay dead — this arm is the native API, not an OpenRouter slug.
 *
 * All providers expose the OpenAI Chat Completions API shape:
 * POST {base_url}/chat/completions
 * body: { model, messages, temperature, max_tokens, response_format }
 *
 * Resolution order (highest priority first):
 * 1. Runtime override (sent inline by the API caller via mergeOverride())
 * 2. Process.env (OPENROUTER_API || OPENROUTER_API_KEY / GROQ_API_KEY /
 *    NVIDIA_API_KEY)
 *
 * Vercel Hobby budget guarantee: callFreeAIFallbackChain() clamps its own
 * per-model timeout so that maxModels × timeoutMs never exceeds ~52s,
 * keeping every single serverless request safely under the 60s cap.
 *
 * This file MUST be server-only — it never exposes API keys to the client.
 */

export type AIProvider = "openrouter" | "groq" | "nvidia" | "gemini" | "cloudflare";

// FRAME 443 (search unification — owner order «استكمال توحيد منظومة الذكاء
// الاصطناعي» item 1): the grounded arm ladder is OWNED by the central
// registry. This is a VALUE import of the pure-data registry (ai-registry
// holds only a TYPE-only import back here — zero runtime cycle) so the
// engine's groundedArmOrder() READS the §6-أ language split from its single
// source instead of keeping an independent second copy. The engine still
// owns ALL execution (the walk, cooldowns, retries, fallback); this import
// is data, never routing logic.
import { AI_FUNCTION_REGISTRY } from "./ai-registry";
// AI-PROVIDERS-REPAIR (2026-12-20): the chain-level JSON-contract gate
// reuses the platform's ONE tolerant LLM-JSON parser (the 161.5-hardened
// parseJSON — fenced/prose/truncation-tolerant) so a jsonMode call never
// counts a broken-JSON response as a chain success.
import { parseJSON } from "./parse-json";
import { trackGeminiUsage } from "./ai-usage-gemini";
import {
  cfNeuronBarrierTripped,
  trackCfUsage,
} from "./ai-cf-usage";
import {
  activeCooldowns,
  classifyForCooldown,
  cooldownState,
  markCooldown,
} from "./ai-provider-cooldown";
// R2 (AI-Router unification, owner clause 3): the centralized
// (provider×model×function) attempt meter — wired INSIDE the walk and the
// arms (never at call sites). Fire-and-forget by law: a metering outage
// must NEVER delay or disable generation (a 3s Upstash bound awaited per
// failed attempt would otherwise stack inside tight Vercel budgets).
// P2-3 (audit AI-GENERATION-PIPELINES 2026-11-15, INF-19): the same
// import now carries the REAL-usage types — the converters read the
// provider-reported `usage` block and feed it to the meter (replacing
// the chars/4 estimate whenever the provider actually reported).
import {
  trackAIMeterAttempt,
  trackTavilyCredits,
  trackExaCostCents,
  tavilySearchCredits,
  tavilyExtractCredits,
  EXA_SEARCH_CENTS,
  EXA_CONTENTS_CENTS,
  type AIUsageSnapshot,
} from "./ai-usage-meter";

/** Fire-and-forget meter tap — never throws, never awaits at the call
 *  site (the module itself swallows everything; this is belt+suspenders).
 *  INF-19: `usage` = the REAL provider-reported token counts for the
 *  attempt; when present it is recorded as tokens_prompt/completion/
 *  total + the per-model cost, and the chars/4 `tokensEst` estimate is
 *  passed only as the FALLBACK for attempts whose provider did not
 *  report usage. */
function meterTap(
  fn: string | undefined,
  provider: string,
  model: string,
  outcome: "ok" | "empty" | "fail" | "quota",
  latencyMs: number,
  tokensEst?: number,
  usage?: AIUsageSnapshot,
): void {
  void trackAIMeterAttempt({
    fn: fn || "direct",
    provider,
    model,
    outcome,
    latencyMs,
    ...(tokensEst !== undefined ? { tokensEst } : {}),
    ...(usage !== undefined ? { usage } : {}),
  }).catch(() => {});
}

/** INF-19 — the REAL-usage tap emitter shared by every converter: calls
 *  the caller's onUsage callback with the normalized snapshot. Swallowed
 *  by construction (the metering laws: a usage tap can never break the
 *  call it observes) and fires only when at least one real count was
 *  reported — an absent usage block stays absent (no phantom zeros).
 *  total falls back to prompt+completion when the provider omitted it
 *  (OpenRouter always sends total_tokens; Groq/NIM send all three). */
function emitUsageTap(
  options: CallAIOptions,
  raw: { promptTokens?: unknown; completionTokens?: unknown; totalTokens?: unknown } | null | undefined,
): void {
  try {
    if (!options.onUsage || !raw) return;
    const n = (v: unknown): number => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : NaN);
    const promptTokens = n(raw.promptTokens);
    const completionTokens = n(raw.completionTokens);
    const totalTokens = n(raw.totalTokens);
    if (Number.isNaN(promptTokens) && Number.isNaN(completionTokens) && Number.isNaN(totalTokens)) {
      return; // nothing real was reported — keep the estimate fallback
    }
    const p = Number.isNaN(promptTokens) ? 0 : promptTokens;
    const c = Number.isNaN(completionTokens) ? 0 : completionTokens;
    options.onUsage({
      promptTokens: p,
      completionTokens: c,
      totalTokens: Number.isNaN(totalTokens) ? p + c : totalTokens,
    });
  } catch {
    /* THE LAW: never propagate — metering must not break generation */
  }
}

/** Quota-class detection for the meter (mirrors the chain's own
 *  looksLikeQuota classification — 401/402/429/403/quota/rate/credit). */
function meterQuotaClass(msg: string): boolean {
  return /\b(401|402|429|403)\b|quota|rate.?limit|credit|insufficient/i.test(msg);
}

/**
 * Canonical env-var reader for the allowed providers.
 * OPENROUTER_API_KEY is accepted as a documented alias of OPENROUTER_API
 * (older docs used it) so both spellings always work.
 */
export function getOpenRouterKey(): string {
  return process.env.OPENROUTER_API || process.env.OPENROUTER_API_KEY || "";
}

/**
 * DUAL-KEY POOL (2026-08-27 owner addition): owner supplied TWO OpenRouter
 * accounts after hitting the free tier's ~50 requests/day ceiling.
 * OPENROUTER_API = account #2, OPENROUTER_API_KEY = account #1.
 * The fallback chain rotates across every configured key so the daily
 * budget effectively doubles before any single account is exhausted,
 * and a key that returns auth/quota errors is bypassed automatically.
 */
export function getOpenRouterKeys(): string[] {
  const raw = [process.env.OPENROUTER_API, process.env.OPENROUTER_API_KEY];
  const keys = raw.filter((k): k is string => typeof k === "string" && k.trim().length > 0);
  return [...new Set(keys)];
}

export function getGroqKey(): string {
  return getGroqKeys()[0] ?? "";
}

/**
 * GROQ DUAL-KEY POOL (owner order 2026-12-21 — «أضف دعمًا لمفتاحي Groq مع
 * الاحتفاظ بالمفتاحين منفصلين»): the owner supplied a SECOND Groq API key
 * alongside the long-lived primary. GROQ_API_KEY = key #1 (primary, the
 * pre-existing production secret — never rewritten by this change),
 * GROQ_API_KEY_2 = key #2, GROQ_API_KEY_3 = optional third slot (unused
 * today, supported so a future key never needs an engine change).
 *
 * The chain walk rides the SAME dual-key pool law as OpenRouter's
 * (getOpenRouterKeys, 2026-08-27): round-robin distribution across calls
 * (the free-tier TPM/TPD windows are shared instead of burned on one key),
 * and an in-walk account switch on auth/quota-class failures. An AUTH-class
 * failure (401/403/invalid key) names ONE key, not the account family —
 * with >1 key configured it cools only the offending key (the
 * `chain:groq:key#N` scope), never the sibling. Groq quota buckets are
 * per-ORG×model, so 429/402 keeps the pre-existing provider/model scope
 * law unchanged (a sibling key from the SAME org shares the bucket — the
 * pool adds resilience and switching, it cannot out-run an org-wide
 * ceiling; two keys from two SEPARATE orgs do stack).
 *
 * QUARANTINE KNOB (2026-12-22 — the owner's parking decision for the
 * invalid key #2): `GROQ_DISABLED_KEY_SLOTS` lists slot NUMBERS
 * (comma-separated — "2" parks GROQ_API_KEY_2, "2,3" also parks _3) that
 * are EXCLUDED from the pool entirely. A parked slot's key is never sent
 * to Groq by ANY path (chain walk, grounded-search arm, single-call
 * getEnvConfig path) while its secret stays untouched wherever it lives
 * (GitHub secrets + shared/.env) — awaiting the owner's decision on its
 * fate. Unset/empty (the default) = every slot active. Not a secret — an
 * ops knob (the CF_ARM_ENABLED pattern). Remove the slot number from the
 * knob in the same change that replaces the secret with a valid key.
 */
export function getGroqDisabledKeySlots(): Set<number> {
  const out = new Set<number>();
  for (const part of (process.env.GROQ_DISABLED_KEY_SLOTS || "").split(/[,\s]+/)) {
    const n = Number.parseInt(part, 10);
    if (Number.isInteger(n) && n >= 1 && n <= 3) out.add(n);
  }
  return out;
}

export function getGroqKeys(): string[] {
  const disabled = getGroqDisabledKeySlots();
  const raw = [
    process.env.GROQ_API_KEY,
    process.env.GROQ_API_KEY_2,
    process.env.GROQ_API_KEY_3,
  ];
  const keys = raw
    .filter((_, i) => !disabled.has(i + 1))
    .filter((k): k is string => typeof k === "string" && k.trim().length > 0);
  return [...new Set(keys)];
}

/**
 * NVIDIA NIM (2026-09-09 owner addition — third provider in the key bundle):
 * OpenAI-compatible endpoint at integrate.api.nvidia.com. Keys start with
 * `nvapi-`. Handled by the SAME fallback chain as the other two providers.
 */
export function getNvidiaKey(): string {
  return process.env.NVIDIA_API_KEY || "";
}

/**
 * GEMINI (2026-10-06 owner addition — fourth provider, FREE tier):
 * Google AI Studio auth key bound to the owner's Cloud project. Uses the
 * NATIVE generativelanguage REST API (x-goog-api-key header) — NOT the
 * OpenAI-compatible shape — so callAI/callAIStream translate for it.
 * Ops knob: GEMINI_MODEL swaps the model without a deploy.
 */
export function getGeminiKey(): string {
  return process.env.GEMINI_API_KEY || "";
}

/* ── CLOUDFLARE WORKERS AI (Phase 5-C / stage ج — FIFTH provider,
 * owner order 2026-10-31 «نفّذ جميع المراحل المتبقية» approving §12-3
 * of the Phase-4 unified-architecture report) ────────────────────────────
 *
 * FREE tier: 10,000 neurons/day, no card (Phase-3 measured). The two
 * repo secrets exist since the Phase-3 live battery (created by the
 * owner with Workers AI:Read; the two legacy zone-scoped cfut_ tokens
 * carry NO Workers-AI permission and are NOT used — Phase-2 §8-ج note).
 *
 * SCOPE LAW (§6-ب/§6-ج): CF serves ONLY the first-wave AGILE ROLES —
 * blog:pairing (llama-3.3-70b-instruct-fp8-fast — measured 7/7, valid
 * JSON in BOTH modes, precise MSA numbers) and blog:latin-tokens-ar
 * (llama-4-scout-17b-16e-instruct — measured literal-exact ×3, Jaccard
 * 1.0). It is NEVER added to the heavy generation chains, NEVER to the
 * fast/streaming chain (no streaming in JSON mode — EVO is excluded
 * STRUCTURALLY), and llama-3.1-8b-fp8 is EXCLUDED from every JSON role
 * (its json_object output failed parsing and json_schema was refused
 * by the API verbatim — Phase-3 live evidence).
 *
 * NEURON BUDGET (§8-ج): first wave ≈ 450 neurons/day (4.5%) — metered
 * per call via result.usage.neurons in ai-cf-usage.ts; WARNING at ≥80%
 * (queue-health strip), BARRIER at ≥95% skips every new CF call
 * honestly and the role falls to the next provider.
 *
 * Ops knobs: CF_ARM_ENABLED=0 disables the whole arm without a deploy
 * (zero-effect rollback — the GROQ_MAX_TOKENS_CLAMP pattern); the roles
 * also degrade honestly when the secrets are absent. */
export function getCloudflareAiToken(): string {
  return (process.env.CLOUDFLARE_AI_TOKEN || "").trim();
}

export function getCloudflareAccountId(): string {
  return (process.env.CLOUDFLARE_ACCOUNT_ID || "").trim();
}

/** CF role models (§6-ب first wave — measured picks, nothing else). */
export const CF_PAIRING_MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
export const CF_SCOUT_MODEL = "@cf/meta/llama-4-scout-17b-16e-instruct";

/** llama-3.1-8b* is EXCLUDED from every JSON role (Phase-3 live proof:
 * json_object unparseable + json_schema refused by the API). This guard
 * keeps future model overrides honest — any 8b id is rejected. */
export function isCfJsonRoleModelAllowed(model: string): boolean {
  return !/llama-3\.1-8b/i.test(model);
}

/** The kill switch: CF_ARM_ENABLED=0 → the arm is fully disabled
 *  (no deploy, zero effect — the roles fall to the ordinary chain). */
export function cfArmEnabled(): boolean {
  if (process.env.CF_ARM_ENABLED === "0") return false;
  return true;
}

/** CF config completeness (token + account id). */
export function isCloudflareConfigured(): boolean {
  return !!(getCloudflareAiToken() && getCloudflareAccountId());
}

/** The first-wave agile-role map: chain tag → CF model. §6-ب verbatim:
 *  blog:pairing         → CF 70b-fp8-fast leads (fallback = chain)
 *  blog:latin-tokens-ar → CF scout leads (dictionary already ran first)
 * Any other tag → null (CF is NOT a general-purpose provider). */
const CF_AGILE_ROLE_MODELS: Record<string, string> = {
  "blog:pairing": CF_PAIRING_MODEL,
  "blog:latin-tokens-ar": CF_SCOUT_MODEL,
};

export function cfRoleForTag(tag?: string): string | null {
  if (!tag) return null;
  const model = CF_AGILE_ROLE_MODELS[tag];
  if (!model) return null;
  return isCfJsonRoleModelAllowed(model) ? model : null;
}

export const AI_PROVIDERS: Record<
  AIProvider,
  {
    label: string;
    baseUrl: string;
    defaultModel: string;
    envKey: string;
    docsUrl: string;
    keyPrefix: string;
  }
> = {
  openrouter: {
    label: "OpenRouter",
    baseUrl: "https://openrouter.ai/api/v1",
    defaultModel: "nvidia/nemotron-3.5-lightning:free",
    envKey: "OPENROUTER_API",
    docsUrl: "https://openrouter.ai/keys",
    keyPrefix: "sk-or-",
  },
  groq: {
    label: "Groq (ultra-fast)",
    baseUrl: "https://api.groq.com/openai/v1",
    defaultModel: "openai/gpt-oss-120b",
    envKey: "GROQ_API_KEY",
    docsUrl: "https://console.groq.com/keys",
    keyPrefix: "gsk_",
  },
  nvidia: {
    label: "NVIDIA NIM",
    baseUrl: "https://integrate.api.nvidia.com/v1",
    defaultModel: "nvidia/nemotron-3-super-120b-a12b",
    envKey: "NVIDIA_API_KEY",
    docsUrl: "https://build.nvidia.com",
    keyPrefix: "nvapi-",
  },
  gemini: {
    label: "Google Gemini",
    baseUrl: "https://generativelanguage.googleapis.com/v1beta",
    // PHASE 344 (owner order «تبديل إصدار نموذج Gemini»): default switched
    // 3.8-flash → 3.5-flash — the 2026-10-06 production review measured
    // transient free-tier 503 «The model is overloaded. Please try again
    // later.» on 3.8-flash while the key itself was healthy (live EVO 4/5
    // + GHA 200); 3.5-flash is the same-tier prior stable version on the
    // free plan. GEMINI_MODEL still swaps it without a deploy.
    defaultModel: "gemini-3.5-flash",
    envKey: "GEMINI_API_KEY",
    docsUrl: "https://aistudio.google.com/app/apikey",
    keyPrefix: "AIza",
  },
  cloudflare: {
    label: "Cloudflare Workers AI (agile roles only)",
    // The account-scoped run path is composed in the native adapter
    // (callCloudflareGenerate): /accounts/{id}/ai/run/{model}.
    baseUrl: "https://api.cloudflare.com/client/v4",
    defaultModel: CF_PAIRING_MODEL,
    envKey: "CLOUDFLARE_AI_TOKEN",
    docsUrl: "https://developers.cloudflare.com/workers-ai/",
    keyPrefix: "",
  },
};

export type AIConfig = {
  provider: AIProvider;
  apiKey: string;
  model: string;
  baseUrl: string;
};

export type AIConfigStatus = {
  provider: AIProvider;
  model: string;
  baseUrl: string;
  isConfigured: boolean;
  source: "env" | "override" | "none";
  maskedKey: string | null;
};

/**
 * Resolve the active AI config from env vars (default source).
 * Override configs (from cookies/inline) are merged by callers via
 * `mergeOverride` below.
 *
 * Only the four allowed providers (openrouter | groq | nvidia | gemini)
 * are returned. AI_PROVIDER values outside that set are ignored (default
 * wins). If the requested provider has no key, fall through to the first
 * configured one in priority order openrouter → groq → nvidia → gemini
 * (gemini sits LAST here by design — the single-call default stays
 * openrouter. The GEMINI-FIRST law (2026-10-06) was CANCELLED 2026-10-31
 * by the Phase 5-A owner order «إلغاء قانون Gemini-First نهائيًا، بما يشمل
 * السلاسل الثقيلة»: gemini is never a lead anywhere — it rides the chain
 * TAILS and this list's last slot on measured availability, not priority).
 */
const PROVIDER_PRIORITY: AIProvider[] = ["openrouter", "groq", "nvidia", "gemini"];

export function getEnvConfig(): AIConfig | null {
  const requested = (process.env.AI_PROVIDER as AIProvider) || "openrouter";
  // Phase 5-C: cloudflare is honored when EXPLICITLY requested (a role-scoped
  // single-call override) but is NEVER a general fallback — the priority
  // list below stays CF-free (CF serves the agile roles through the chain's
  // role-entry insertion only).
  const provider: AIProvider =
    PROVIDER_PRIORITY.includes(requested) || requested === "cloudflare"
      ? requested
      : "openrouter";

  const openrouterKey = getOpenRouterKey();
  const groqKey = getGroqKey();
  const nvidiaKey = getNvidiaKey();
  const geminiKey = getGeminiKey();
  const cfKey = getCloudflareAiToken();
  const keyFor = (p: AIProvider) =>
    p === "openrouter"
      ? openrouterKey
      : p === "groq"
        ? groqKey
        : p === "nvidia"
          ? nvidiaKey
          : p === "gemini"
            ? geminiKey
            : cfKey;

  // Resolve the key for the chosen provider; if it's missing fall through
  // to the first configured provider by priority (CF never enters this
  // fallback — a missing CF key degrades to the ordinary chain world).
  let apiKey = keyFor(provider);
  let resolvedProvider = provider;
  if (!apiKey) {
    const fallback = PROVIDER_PRIORITY.find((p) => keyFor(p));
    if (fallback) {
      resolvedProvider = fallback;
      apiKey = keyFor(fallback);
    }
  }

  if (!apiKey) return null;

  const meta2 = AI_PROVIDERS[resolvedProvider];
  return {
    provider: resolvedProvider,
    apiKey,
    model: process.env.AI_MODEL || meta2.defaultModel,
    baseUrl: process.env.AI_BASE_URL || meta2.baseUrl,
  };
}

/**
 * Merge an optional override (from the AI Settings page) on top of the env
 * config. The override always wins when present.
 */
export function mergeOverride(
  override?: Partial<AIConfig> | null,
): AIConfig | null {
  const env = getEnvConfig();
  if (!override && !env) return null;
  if (!override) return env;

  const provider =
    (override.provider as AIProvider) || env?.provider || "openrouter";
  const meta = AI_PROVIDERS[provider] || AI_PROVIDERS.openrouter;

  return {
    provider,
    apiKey: override.apiKey || env?.apiKey || "",
    model: override.model || env?.model || meta.defaultModel,
    baseUrl: override.baseUrl || env?.baseUrl || meta.baseUrl,
  };
}

/**
 * Mask a key for display: show prefix + last 4 chars.
 */
export function maskKey(key: string): string | null {
  if (!key) return null;
  if (key.length <= 8) return "****";
  return `${key.slice(0, 4)}…${key.slice(-4)}`;
}

/**
 * Get the current status (for the AI Settings page) — never returns the raw key.
 */
export function getStatus(override?: Partial<AIConfig> | null): AIConfigStatus {
  const cfg = mergeOverride(override);
  if (!cfg || !cfg.apiKey) {
    const provider = (process.env.AI_PROVIDER as AIProvider) || "openrouter";
    const meta = AI_PROVIDERS[provider] || AI_PROVIDERS.openrouter;
    return {
      provider,
      model: meta.defaultModel,
      baseUrl: meta.baseUrl,
      isConfigured: false,
      source: "none",
      maskedKey: null,
    };
  }
  return {
    provider: cfg.provider,
    model: cfg.model,
    baseUrl: cfg.baseUrl,
    isConfigured: true,
    source: override?.apiKey ? "override" : "env",
    maskedKey: maskKey(cfg.apiKey),
  };
}

/** One inline image for VISION calls (F2-ج meal scan — owner order
 *  2026-11-30 «نفّذ دعم الصور في المحول المناسب مع الحفاظ على توافق بقية
 *  مزودي الذكاء الاصطناعي»). Raw base64 payload, NO data: URL prefix —
 *  the native gemini arm maps it to `inlineData` parts and the
 *  OpenAI-compatible arm maps it to `image_url` content parts. Text-only
 *  callers (every existing consumer) never set it and their request
 *  bodies are byte-identical to before. */
export type AIImageInput = { mimeType: string; data: string };

export type CallAIOptions = {
  systemPrompt?: string;
  temperature?: number;
  maxTokens?: number;
  jsonMode?: boolean;
  timeoutMs?: number;
  /** F2-ج VISION: inline images riding the call. Only meaningful on the
   *  vision chain (see INTERLEAVED_VISION_CHAIN) — the chain walk THROWS
   * on images without chain:"vision" (a vision payload on a text-only
   * ladder would let a non-vision model hallucinate over an image it
   *  never saw — a mislabeled-transport class the honest-completion law
   *  forbids). The single-config callAI accepts it for any provider
   *  (exact-call semantics, the caller owns the choice). */
  images?: AIImageInput[];
  /** UNIVERSAL SWITCHER COVERAGE (observational only): labels the calling
   *  subsystem so gemini attempts land in per-feature usage counters
   *  ([gemini-usage] logs + Upstash → weekly report). NEVER changes model
   *  ordering or fallback policy. */
  tag?: string;
  /** INF-19 (audit AI-GENERATION-PIPELINES 2026-11-15, P2-3): REAL-usage
   *  observation tap — the OpenAI-compatible and native converters call
   *  it with the usage block the PROVIDER reported on the response
   *  (`data.usage` / Gemini `usageMetadata`). Purely observational (the
   *  meter laws): it never alters the call, and its failure is swallowed
   *  by the emitter. The chain wires it per attempt to feed the central
   *  meter; direct callers may wire it for their own accounting. */
  onUsage?: (usage: AIUsageSnapshot) => void;
  /** GOOGLE SEARCH GROUNDING (Phase 344, owner order «بحث خارجي حقيقي"):
   *  honored ONLY by the gemini native arm — the request then carries
   *  tools:[{googleSearch:{}}] so the answer is grounded in LIVE Google
   *  Search results (groundingMetadata in the response). Other providers
   *  ignore the flag (they have no search capability). When set, the gemini
   *  arm also SUPPRESSES responseMimeType: the REST API rejects JSON-mode
   *  combined with tool use, so STRICT-JSON prompt instructions + the
   *  161.5-hardened parseJSON carry the contract (the same pattern as the
   *  Groq Phase 177 json guard). Grounding evidence is consumed via
   *  callGeminiGroundedSearch() below. */
  googleSearch?: boolean;
};

/* ───────────────────────────────────────────────────────────────────────
 * GEMINI NATIVE ADAPTER (Phase 343, 2026-10-06 — owner order, free tier)
 * generativelanguage REST is NOT OpenAI-compatible. The translators below
 * are the ONLY native-shape code in the platform; every consumer keeps
 * using callAI / callAIStream unchanged. Both adapters track every attempt
 * (per-tag) via ai-usage-gemini.ts — awaited but fail-soft, bounded 3s.
 * ─────────────────────────────────────────────────────────────────────── */

type GeminiPart = { text?: string; thought?: boolean };

type GeminiGenerateResponse = {
  candidates?: Array<{
    content?: { parts?: GeminiPart[] } | null;
    finishReason?: string;
    /** PHASE 344: present when the request carried tools:[{googleSearch:{}}]
     *  — the REAL search evidence the answer was grounded on. */
    groundingMetadata?: GeminiGroundingMetadataRaw | null;
  }> | null;
  promptFeedback?: { blockReason?: string } | null;
  usageMetadata?: {
    promptTokenCount?: number;
    candidatesTokenCount?: number;
    totalTokenCount?: number;
  } | null;
};

/** Raw REST shape of candidates[0].groundingMetadata (Phase 344). */
type GeminiGroundingMetadataRaw = {
  webSearchQueries?: string[] | null;
  groundingChunks?: Array<{ web?: { uri?: string; title?: string } | null } | null> | null;
};

/** PHASE 344 — normalized REAL search evidence extracted from a grounded
 *  response: the queries the model actually ran + the live result pages. */
export type GeminiGroundingSource = { title: string; url: string };
export type GeminiGrounding = {
  searchQueries: string[];
  sources: GeminiGroundingSource[];
};

function emptyGeminiGrounding(): GeminiGrounding {
  return { searchQueries: [], sources: [] };
}

/** Normalize groundingMetadata → searchQueries (≤10) + sources (≤12,
 *  deduped by URL). Missing/malformed metadata → empty evidence. */
function geminiGroundingFromMetadata(
  meta: GeminiGroundingMetadataRaw | null | undefined,
): GeminiGrounding {
  if (!meta) return emptyGeminiGrounding();
  const searchQueries = Array.isArray(meta.webSearchQueries)
    ? meta.webSearchQueries.map((q) => String(q ?? "").trim()).filter(Boolean).slice(0, 10)
    : [];
  const sources: GeminiGroundingSource[] = [];
  const seen = new Set<string>();
  if (Array.isArray(meta.groundingChunks)) {
    for (const chunk of meta.groundingChunks) {
      const web = chunk?.web;
      const url = typeof web?.uri === "string" ? web.uri.trim() : "";
      if (!url || seen.has(url)) continue;
      seen.add(url);
      sources.push({ title: typeof web?.title === "string" ? web.title.trim() : "", url });
      if (sources.length >= 12) break;
    }
  }
  return { searchQueries, sources };
}

/** Concatenate non-thought text parts (thought summaries are model CoT —
 *  never user-facing; mirrors callAI's reasoning-delta buffering law). */
function geminiTextFromParts(parts: GeminiPart[] | undefined | null): string {
  if (!Array.isArray(parts)) return "";
  return parts
    .filter(
      (p) =>
        typeof p?.text === "string" && p.text.length > 0 && p.thought !== true,
    )
    .map((p) => p.text as string)
    .join("");
}

function geminiBuildBody(
  prompt: string,
  options: CallAIOptions,
): Record<string, unknown> {
  const generationConfig: Record<string, unknown> = {
    temperature: options.temperature ?? 0.7,
    maxOutputTokens: options.maxTokens ?? 4096,
  };
  // PHASE 344: JSON-mode mime is suppressed when googleSearch is set — the
  // REST API rejects responseMimeType combined with tool use, so STRICT-JSON
  // prompt instructions + the hardened parseJSON carry the contract (the
  // Groq Phase 177 json guard pattern).
  if (options.jsonMode && !options.googleSearch) {
    // Native mime-type JSON mode — Gemini does NOT server-validate output
    // (unlike Groq's json_object 400s, Phase 177); parseJSON still guards.
    generationConfig.responseMimeType = "application/json";
  }
  // F2-ج VISION (2026-11-30): images ride the user turn as `inlineData`
  // parts AFTER the text part — the generativelanguage REST contract the
  // MEAL-SCAN-COST-STUDY (§3) identified as the ONLY zero-cost vision
  // transport in the current key bundle. Text-only calls (no images)
  // build the exact same body as before — byte-identical, canary-pinned.
  const textParts: Array<Record<string, unknown>> = [{ text: prompt }];
  const imageParts = (options.images ?? []).map((img) => ({
    inlineData: { mimeType: img.mimeType, data: img.data },
  }));
  return {
    ...(options.systemPrompt
      ? { systemInstruction: { parts: [{ text: options.systemPrompt }] } }
      : {}),
    contents: [
      {
        role: "user",
        parts: imageParts.length > 0 ? [...textParts, ...imageParts] : textParts,
      },
    ],
    generationConfig,
    ...(options.googleSearch ? { tools: [{ googleSearch: {} }] } : {}),
  };
}

function geminiHeaders(apiKey: string): Record<string, string> {
  return {
    "Content-Type": "application/json",
    "x-goog-api-key": apiKey,
  };
}

function isAbortError(e: unknown): boolean {
  return (
    e instanceof Error &&
    (e.name === "AbortError" || /aborted/i.test(e.message))
  );
}

/* ── CLOUDFLARE NATIVE ADAPTER (Phase 5-C / stage ج) ───────────────────────
 *
 * POST {baseUrl}/accounts/{accountId}/ai/run/{model} — the Workers AI
 * REST shape measured call-by-call in the Phase-3 live battery
 * (scripts/ai-providers/phase3_cloudflare.py, runs 41075269014 +
 * 41076359852): request {messages, max_tokens, response_format?}, answer
 * {success, result: {response, usage: {neurons, …}}, errors}. NOT
 * OpenAI-compatible — hence a native branch exactly like Gemini's.
 *
 * Laws riding this adapter:
 *   • Per-call timeout: hard 30s cap (measured max 15.8s + margin — §6-ج)
 *     AND never above the caller's own timeoutMs.
 *   • json_object mode is sent (both first-wave models measured valid in
 *     BOTH JSON modes); llama-3.1-8b* never reaches here (role guard).
 *   • Neuron accounting: result.usage.neurons (header cf-ai-neurons as
 *     fallback) → trackCfUsage — fail-soft by construction.
 *   • Errors surface as `AI API error {status} from cloudflare: …` so the
 *     chain's existing exhaustion classifier (429/402/401/403/404 →
 *     cooldown) applies unchanged. */
async function callCloudflareGenerate(
  cfg: AIConfig,
  prompt: string,
  options: CallAIOptions,
): Promise<{ text: string; neurons: number }> {
  const accountId = getCloudflareAccountId();
  if (!accountId || !cfg.apiKey) {
    throw new Error(
      "Cloudflare Workers AI not configured. Set CLOUDFLARE_AI_TOKEN and CLOUDFLARE_ACCOUNT_ID.",
    );
  }

  const messages: Array<{ role: string; content: string }> = [];
  if (options.systemPrompt) {
    messages.push({ role: "system", content: options.systemPrompt });
  }
  messages.push({ role: "user", content: prompt });

  const body: Record<string, unknown> = {
    messages,
    max_tokens: options.maxTokens ?? 4096,
    temperature: options.temperature ?? 0.7,
  };
  if (options.jsonMode) {
    body.response_format = { type: "json_object" };
  }

  const started = Date.now();
  // §6-ج: 30s hard cap per CF role call (measured max 15.8s + margin),
  // never above the caller's own intent.
  const timeoutMs = Math.min(options.timeoutMs ?? 30_000, 30_000);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(
      `${cfg.baseUrl}/accounts/${encodeURIComponent(accountId)}/ai/run/${cfg.model}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${cfg.apiKey}`,
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      },
    );

    const latencyMs = Date.now() - started;

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      // Fail-soft accounting: a failed call consumed nothing measurable —
      // still logged with ok=0 for the audit trail.
      void trackCfUsage({
        model: cfg.model,
        neurons: 0,
        ok: false,
        status: res.status,
        latencyMs,
        tag: options.tag,
      });
      throw new Error(
        `AI API error ${res.status} from cloudflare: ${text.slice(0, 500)}`,
      );
    }

    const data = (await res.json()) as {
      success?: boolean;
      result?: unknown;
      errors?: Array<unknown> | null;
    } | null;

    // TOLERANT RESULT SHAPES (the live role probe run 41145194167 measured
    // a 200 whose result carried NO string response — the Phase-3 Python
    // battery already parsed BOTH shapes, mirror it exactly):
    //   • result = {"response": "...", "usage": {...}} — the documented
    //     chat shape (most @cf models).
    //   • result = "..." — the plain-string shape (some models).
    //   • result.response = {...} — a parsed JSON OBJECT under JSON mode:
    //     re-serialized verbatim (the pairing/latin validators then judge
    //     it — nothing is fabricated).
    //   • result = {usage: {...}} with the TEXT elsewhere/absent → the
    //     honest empty-response error now carries the RAW BODY (secret-
    //     free, truncated) so the next probe measures the true shape.
    const resultField: unknown = data?.result;
    let rawText: string | null = null;
    let usageBlock: { neurons?: number | string | null } | null | undefined;
    if (typeof resultField === "string") {
      rawText = resultField;
    } else if (resultField && typeof resultField === "object") {
      const r = resultField as {
        response?: unknown;
        usage?: { neurons?: number | string | null } | null;
        choices?: Array<{ message?: { content?: unknown } | null } | null> | null;
      };
      usageBlock = r.usage;
      if (typeof r.response === "string") {
        rawText = r.response;
      } else if (r.response && typeof r.response === "object") {
        rawText = JSON.stringify(r.response);
      } else {
        // The chat-completions migration (measured live by the shape
        // diagnostic, probe run 41145616267): CF routes -fp8-fast to
        // backend variants that answer in the OpenAI shape —
        // result.choices[0].message.content. The legacy `response`
        // field coexists today; this branch keeps the arm alive if CF
        // ever drops it (the content is passed verbatim to the strict
        // validators — nothing fabricated).
        const c0 = Array.isArray(r.choices) ? r.choices[0] : null;
        const content = c0?.message?.content;
        if (typeof content === "string") rawText = content;
        else if (content && typeof content === "object") rawText = JSON.stringify(content);
      }
    }
    if (typeof rawText !== "string" || rawText.trim().length === 0) {
      const apiErrors = data?.errors ? ` errors=${JSON.stringify(data.errors).slice(0, 200)}` : "";
      const rawBody = JSON.stringify(data ?? {}).slice(0, 300);
      throw new Error(
        `AI provider cloudflare returned an empty response${apiErrors} raw_body=${rawBody}`,
      );
    }

    // Neurons: usage block is the authoritative meter (matched the
    // cf-ai-neurons header on every Phase-3 call); header is the fallback.
    const headerNeurons = Number(res.headers.get("cf-ai-neurons") ?? "");
    const usageNeurons = Number(usageBlock?.neurons ?? "");
    const neurons = Number.isFinite(usageNeurons) && usageNeurons > 0
      ? usageNeurons
      : Number.isFinite(headerNeurons) && headerNeurons > 0
        ? headerNeurons
        : 0;
    void trackCfUsage({
      model: cfg.model,
      neurons,
      ok: true,
      status: res.status,
      latencyMs,
      tag: options.tag,
    });

    return { text: rawText.trim(), neurons };
  } finally {
    clearTimeout(timer);
  }
}

/** Non-streaming: POST /models/{model}:generateContent → joined text +
 *  (Phase 344) normalized grounding evidence when the request was grounded.
 *  INF-19 (P2-3): the response's usageMetadata now ALSO rides the return
 *  (`usage`) — the native-shape token counts the meter needs — and the
 *  observation tap fires when the caller asked for one. */
async function callGeminiGenerate(
  cfg: AIConfig,
  prompt: string,
  options: CallAIOptions,
): Promise<{ text: string; grounding: GeminiGrounding; usage?: AIUsageSnapshot }> {
  const started = Date.now();
  const controller = new AbortController();
  const timeoutMs = options.timeoutMs ?? 60_000;
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let tracked = false;
  try {
    const res = await fetch(`${cfg.baseUrl}/models/${cfg.model}:generateContent`, {
      method: "POST",
      headers: geminiHeaders(cfg.apiKey),
      body: JSON.stringify(geminiBuildBody(prompt, options)),
      signal: controller.signal,
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      await trackGeminiUsage({
        tag: options.tag,
        model: cfg.model,
        ok: false,
        status: res.status,
        latencyMs: Date.now() - started,
      }).catch(() => {});
      tracked = true;
      throw new Error(
        `AI API error ${res.status} from ${cfg.provider}: ${text.slice(0, 500)}`,
      );
    }

    const data = (await res.json()) as GeminiGenerateResponse;
    const blockReason = data.promptFeedback?.blockReason;
    const finishReason = data.candidates?.[0]?.finishReason;
    const text = geminiTextFromParts(data.candidates?.[0]?.content?.parts);
    const grounding = geminiGroundingFromMetadata(
      data.candidates?.[0]?.groundingMetadata,
    );
    // PHASE 344 — HONEST GROUNDING GATE: a googleSearch request whose answer
    // carries NO grounding evidence was not built on live search; it must
    // fail (counted isEmpty) instead of passing model memory off as research.
    const ungrounded =
      options.googleSearch === true &&
      grounding.searchQueries.length === 0 &&
      grounding.sources.length === 0;
    if (!text || ungrounded) {
      await trackGeminiUsage({
        tag: options.tag,
        model: cfg.model,
        ok: false,
        isEmpty: true,
        status: res.status,
        latencyMs: Date.now() - started,
      }).catch(() => {});
      tracked = true;
      throw new Error(
        ungrounded
          ? `AI provider ${cfg.provider} returned no Google-Search grounding evidence (empty webSearchQueries + groundingChunks) — the answer was not built on live search`
          : `AI provider ${cfg.provider} returned an empty response` +
              (blockReason ? ` (blockReason: ${blockReason})` : "") +
              (finishReason && finishReason !== "STOP"
                ? ` (finishReason: ${finishReason})`
                : ""),
      );
    }

    await trackGeminiUsage({
      tag: options.tag,
      model: cfg.model,
      ok: true,
      latencyMs: Date.now() - started,
      promptTokens: data.usageMetadata?.promptTokenCount,
      completionTokens: data.usageMetadata?.candidatesTokenCount,
    }).catch(() => {});
    tracked = true;
    // INF-19: the REAL native usage block — normalized once, returned to
    // the caller (the grounded arm feeds the central meter with it) and
    // pushed through the observation tap when present.
    const usageMeta = data.usageMetadata;
    const gemUsage: AIUsageSnapshot | undefined = usageMeta
      ? {
          promptTokens: Number(usageMeta.promptTokenCount) || 0,
          completionTokens: Number(usageMeta.candidatesTokenCount) || 0,
          totalTokens:
            Number(usageMeta.totalTokenCount) ||
            (Number(usageMeta.promptTokenCount) || 0) + (Number(usageMeta.candidatesTokenCount) || 0),
        }
      : undefined;
    if (gemUsage) emitUsageTap(options, gemUsage);
    return { text: text.trim(), grounding, ...(gemUsage ? { usage: gemUsage } : {}) };
  } catch (e) {
    if (!tracked) {
      const abort = isAbortError(e);
      await trackGeminiUsage({
        tag: options.tag,
        model: cfg.model,
        ok: false,
        status: 0,
        errorKind: abort ? "timeout" : "network",
        latencyMs: Date.now() - started,
      }).catch(() => {});
      if (abort) {
        throw new Error(
          `AI API timeout after ${timeoutMs}ms from ${cfg.provider}`,
        );
      }
    }
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

/** Streaming: POST /models/{model}:streamGenerateContent?alt=sse — each SSE
 *  data chunk carries candidates[0].content.parts[].text deltas. Returns
 *  the FULL text. Failure semantics match callAIStream's chain contract. */
async function callGeminiStream(
  cfg: AIConfig,
  prompt: string,
  options: CallAIOptions,
  onDelta?: (chunk: string) => void,
): Promise<string> {
  const started = Date.now();
  const controller = new AbortController();
  const timeoutMs = options.timeoutMs ?? 60_000;
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let tracked = false;
  try {
    const res = await fetch(
      `${cfg.baseUrl}/models/${cfg.model}:streamGenerateContent?alt=sse`,
      {
        method: "POST",
        headers: geminiHeaders(cfg.apiKey),
        body: JSON.stringify(geminiBuildBody(prompt, options)),
        signal: controller.signal,
      },
    );

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      await trackGeminiUsage({
        tag: options.tag,
        model: cfg.model,
        ok: false,
        status: res.status,
        latencyMs: Date.now() - started,
      }).catch(() => {});
      tracked = true;
      throw new Error(
        `AI API error ${res.status} from ${cfg.provider}: ${text.slice(0, 500)}`,
      );
    }
    if (!res.body) {
      await trackGeminiUsage({
        tag: options.tag,
        model: cfg.model,
        ok: false,
        isEmpty: true,
        status: res.status,
        latencyMs: Date.now() - started,
      }).catch(() => {});
      tracked = true;
      throw new Error(`AI provider ${cfg.provider} returned no stream body`);
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let full = "";
    let usage: GeminiGenerateResponse["usageMetadata"] | null = null;

    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      let nlIdx: number;
      while ((nlIdx = buffer.indexOf("\n")) !== -1) {
        const line = buffer.slice(0, nlIdx).trim();
        buffer = buffer.slice(nlIdx + 1);
        if (!line || line.startsWith(":")) continue; // SSE comment / keep-alive
        if (!line.startsWith("data:")) continue;
        const payload = line.slice(5).trim();
        if (payload === "[DONE]") continue;
        try {
          const evt = JSON.parse(payload) as GeminiGenerateResponse;
          if (evt.usageMetadata) usage = evt.usageMetadata;
          const piece = geminiTextFromParts(
            evt.candidates?.[0]?.content?.parts,
          );
          if (piece) {
            full += piece;
            onDelta?.(piece);
          }
        } catch {
          // malformed SSE line — skip
        }
      }
    }

    const text = full.trim();
    if (!text) {
      await trackGeminiUsage({
        tag: options.tag,
        model: cfg.model,
        ok: false,
        isEmpty: true,
        status: res.status,
        latencyMs: Date.now() - started,
      }).catch(() => {});
      tracked = true;
      throw new Error(`AI provider ${cfg.provider} returned an empty stream`);
    }

    await trackGeminiUsage({
      tag: options.tag,
      model: cfg.model,
      ok: true,
      streamed: true,
      latencyMs: Date.now() - started,
      promptTokens: usage?.promptTokenCount,
      completionTokens: usage?.candidatesTokenCount,
    }).catch(() => {});
    tracked = true;
    // INF-19: the REAL native usage block of the streamed attempt → the
    // observation tap (normalized; absent when the stream carried none).
    if (usage) {
      emitUsageTap(options, {
        promptTokens: usage.promptTokenCount,
        completionTokens: usage.candidatesTokenCount,
        totalTokens: usage.totalTokenCount,
      });
    }
    return text;
  } catch (e) {
    if (!tracked) {
      const abort = isAbortError(e);
      await trackGeminiUsage({
        tag: options.tag,
        model: cfg.model,
        ok: false,
        status: 0,
        errorKind: abort ? "timeout" : "network",
        latencyMs: Date.now() - started,
      }).catch(() => {});
      if (abort) {
        throw new Error(
          `AI API timeout after ${timeoutMs}ms from ${cfg.provider}`,
        );
      }
    }
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

/* ───────────────────────────────────────────────────────────────────────
 * GOOGLE SEARCH GROUNDED CALL (Phase 344, owner order 2026-10-06 «بحث
 * خارجي حقيقي [Google Search grounding]... مع إزالة الاعتماد على محاكاة
 * البحث أو الـ curated fallback كبديل للبحث الحقيقي»)
 * One DIRECT native gemini generateContent with tools:[{googleSearch:{}}].
 * Deliberately NOT routed through callFreeAIFallbackChain: only the gemini
 * arm can ground, and a non-grounded model's output must never masquerade
 * as search results — a failure here is HONEST (thrown; the ungrounded
 * gate above also rejects 200-without-evidence answers), and the caller's
 * step-level retry (the runner's ×3 law) rides out transient 5xx/overload.
 * BLOG-RECOVERY 2026-10-16 (RC2): the call now walks a MODEL LADDER —
 * GEMINI_MODEL override (if set) → registry default → alternate
 * grounded-capable flash models (each bills its OWN free-tier quota
 * bucket, so one drained bucket no longer kills the whole research
 * step; see GEMINI_GROUNDED_MODEL_LADDER below for the live evidence).
 * Every attempt is still a REAL grounded call; all models exhausted →
 * one honest aggregate error. Model: GEMINI_MODEL override leads, then
 * the registry default (3.5-flash since 344). Every attempt is tracked
 * per-tag exactly like the other arms.
 * ─────────────────────────────────────────────────────────────────────── */

export type GeminiGroundedSearchResult = {
  text: string;
  provider: "gemini";
  model: string;
  grounding: GeminiGrounding;
};

/** BLOG-RECOVERY 2026-10-16 (RC2) — grounded-search MODEL LADDER.
 * Live evidence (GHA logs 2026-10-06 → 10-15 + docs/ai/gemini-weekly-
 * usage-report.md week of 2026-10-05): the ONLY runtime path that never
 * succeeded was the grounded call — `blog_research` 108 attempts, 0 OK,
 * 106 quota(429) — while NON-grounded Gemini calls on the SAME key kept
 * succeeding (evo-chat 9 OK, plans OK, aws-ai-test real plan OK). Gemini
 * bills quota per MODEL FAMILY, so the ladder walks the override/default
 * first, then alternate grounded-capable models across FAMILIES (flash →
 * pro → flash-lite); EVERY attempt is a REAL grounded googleSearch call
 * (the honest ungrounded-200 gate runs per attempt), so no fake/curated
 * substitute can ever masquerade as research. All models exhausted →
 * one honest aggregate error (the caller's ×3 retry rides transient 5xx).
 * Live-probed 2026-10-16 (run 38833407195): gemini-2.5-flash answers 404
 * «no longer available to new users» — retired from the ladder; gemini-3.8-pro
 * retired 2026-10-20 the same way (404 on the live key — see the ladder).
 * Ops knob: GEMINI_GROUNDED_MODELS (comma-separated) replaces the
 * built-in tail without a deploy. */
export const GEMINI_GROUNDED_MODEL_LADDER: readonly string[] = [
  // (the registry default — gemini-3.5-flash — always leads the ladder;
  //  it is prepended by callGeminiGroundedSearch below, not listed here)
  "gemini-3.8-flash", // current-gen flash (its 404 advisory names it) — own bucket
  // "gemini-3.8-pro" REMOVED 2026-10-20 (BLOG-RECOVERY): 404 «models/
  // gemini-3.8-pro is not found for API version v1beta» on the live key —
  // measured 2026-10-16 (run 38834723820) and again on every daily since
  // (39403516194 …). A dead id burns one grounded attempt per walk and
  // pollutes the cooldown registry with a gone-class entry. Ops knob:
  // GEMINI_GROUNDED_MODELS re-adds it without a deploy if a future key/
  // project ever carries it.
  "gemini-3.5-flash-lite", // lite family — separate quota bucket, historically most available
];

function groundedModelCandidates(): string[] {
  const override = (process.env.GEMINI_MODEL || "").trim();
  const envLadder = (process.env.GEMINI_GROUNDED_MODELS || "")
    .split(",")
    .map((m) => m.trim())
    .filter(Boolean);
  const tail = envLadder.length > 0 ? envLadder : GEMINI_GROUNDED_MODEL_LADDER;
  return [
    ...new Set(
      [override, AI_PROVIDERS.gemini.defaultModel, ...tail].filter(
        (m): m is string => !!m,
      ),
    ),
  ];
}

/** GEMINI_API_KEY2 — RETIRED (owner order 2026-10-31, AI-Router
 * unification directive §6: «إلغاء بند GEMINI_API_KEY2 نهائيًا… لا نحتاج
 * مفتاح Gemini ثانيًا، ولا يجوز أن يعتمد أي مسار على وجوده. يبقى Gemini
 * مزودًا اختياريًا دون أولوية إجبارية»): the BLOG-RECOVERY 2026-10-16 RC2
 * dual-key relief design (a second free-tier key from a NEW Google project
 * carrying an independent grounded bucket) is retired VERBATIM — no code
 * path reads GEMINI_API_KEY2 anymore and no path may depend on it. The
 * dormant grounded arm (last arm of the §6-أ ladder) serves from the
 * SINGLE primary GEMINI_API_KEY only; with the key absent the arm is
 * skipped honestly (the standing behavior — gemini stays an OPTIONAL
 * tail provider, never a forced priority). */
export function getGeminiGroundedKeys(): string[] {
  const key = (process.env.GEMINI_API_KEY || "").trim();
  return key ? [key] : [];
}

export async function callGeminiGroundedSearch(
  prompt: string,
  options: CallAIOptions = {},
): Promise<GeminiGroundedSearchResult> {
  const keys = getGeminiGroundedKeys();
  if (keys.length === 0) {
    throw new Error(
      "callGeminiGroundedSearch: GEMINI_API_KEY is not configured — real Google-Search grounding is unavailable, and no simulated/curated substitute is allowed (owner order 2026-10-06).",
    );
  }
  const candidates = groundedModelCandidates();
  const failures: string[] = [];
  for (let keyIdx = 0; keyIdx < keys.length; keyIdx++) {
    for (const model of candidates) {
      const cfg: AIConfig = {
        provider: "gemini",
        apiKey: keys[keyIdx],
        model,
        baseUrl: AI_PROVIDERS.gemini.baseUrl,
      };
      // BLOG-PROVIDER-FAILOVER (owner order 2026-10-16 «تجنب تكرار
      // المحاولات الفاشلة»): a key×model pair that already answered with an
      // exhaustion-class error in this window is SKIPPED without a network
      // call — the futile 429 re-walk (8 attempts × 3 step-retries, measured
      // on the 2026-10-16 recovery runs) collapses to an instant honest
      // skip. Registry is OPT-IN via AI_PROVIDER_COOLDOWN_MS (canary law —
      // absent env = byte-identical ladder walk).
      const cdScope = `grounded:gemini:key#${keyIdx + 1}:${model}`;
      const cd = cooldownState(cdScope);
      if (cd) {
        failures.push(
          `[key#${keyIdx + 1} ${model}] quota-cooldown until ${new Date(cd.until).toISOString()} (${cd.reason}) — skipped, no call made`,
        );
        console.warn(
          `[gemini-grounded] key#${keyIdx + 1} ${model} in quota-cooldown → skipped (${cd.reason.slice(0, 120)})`,
        );
        continue;
      }
      // R2 meter: t0 per key×model grounded attempt.
      const armT0 = Date.now();
      try {
        const { text, grounding, usage } = await callGeminiGenerate(cfg, prompt, {
          ...options,
          googleSearch: true,
        });
        if (failures.length > 0) {
          console.warn(
            `[gemini-grounded] key#${keyIdx + 1} ${model} succeeded after ${failures.length} earlier key/model failure(s)`,
          );
        }
        // R2 meter: the dormant arm's successful googleSearch-grounded
        // call (the standing per-tag gemini counters stay untouched —
        // different key family, different report). INF-19: the REAL
        // usageMetadata rides the attempt — the meter records the native
        // token counts (and the family's known free-tier cost) instead of
        // the chars/4 estimate whenever the API reported them.
        meterTap(
          options.tag,
          "gemini",
          `${model}+googleSearch`,
          "ok",
          Date.now() - armT0,
          usage ? undefined : Math.ceil(prompt.length / 4) + Math.ceil(text.length / 4),
          usage,
        );
        return { text, provider: "gemini", model, grounding };
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        // R2 meter: the failed grounded attempt (quota-class vs fail).
        meterTap(
          options.tag,
          "gemini",
          `${model}+googleSearch`,
          meterQuotaClass(msg) ? "quota" : "fail",
          Date.now() - armT0,
        );
        failures.push(`[key#${keyIdx + 1} ${model}] ${msg.slice(0, 240)}`);
        // Exhaustion-class failure (429 quota / 402 payment / 401-403 auth /
        // 404 model-gone) → cool this key×model for the window; transient
        // (5xx/timeout/empty) stays retryable as before.
        const cls = classifyForCooldown(msg);
        if (cls) {
          markCooldown(cdScope, `${cls}: ${msg.slice(0, 120)}`);
        }
        const nextModel =
          candidates.indexOf(model) < candidates.length - 1
            ? candidates[candidates.indexOf(model) + 1]
            : keys.length - 1 > keyIdx
              ? `${candidates[0]} (next key)`
              : null;
        console.warn(
          `[gemini-grounded] key#${keyIdx + 1} ${model} failed${nextModel ? ` → trying ${nextModel}` : " (last ladder entry)"}: ${msg.slice(0, 180)}`,
        );
      }
    }
  }
  throw new Error(
    `callGeminiGroundedSearch: ALL grounded models failed across every configured key (${keys.length} key(s) × ${candidates.join(", ")}) — no simulated/curated substitute is allowed (owner order 2026-10-06). Per-attempt errors: ${failures.join(" | ")}`,
  );
}

/* ───────────────────────────────────────────────────────────────────────
 * CROSS-PROVIDER GROUNDED SEARCH (BLOG-PROVIDER-FAILOVER 2026-10-16,
 * owner order «افحص وأصلح آلية التبديل التلقائي بين مزوّدي الذكاء
 * الاصطناعي الحاليين (Gemini / OpenRouter / Groq / NVIDIA) في منظومة
 * المدونة … افحص دعم البحث المُسنَد لدى كل مزوّد، ولا تستبدله بتوليد
 * عادي أو نتائج وهمية»).
 *
 * Grounded-search capability, measured per provider:
 *   • Gemini     — NATIVE Google-Search grounding (tools:[{googleSearch:{}}])
 *                  → callGeminiGroundedSearch above (arm 1).
 *   • OpenRouter — REAL web search via the documented `web` plugin
 *                  (plugins:[{id:"web"}]) riding chat/completions; the
 *                  response carries URL `annotations` as the live-search
 *                  evidence → callOpenRouterGroundedSearch (arm 2). The
 *                  plugin bills per-search credits on the EXISTING key —
 *                  a 402 "insufficient credits" fails HONESTLY and falls
 *                  through (never a plain-generation substitute).
 *   • Groq       — REAL live web search via the `browser_search`
 *                  built-in tool on the GPT-OSS reasoning models
 *                  (GROQ-2 2026-10-17: Groq DECOMMISSIONED the compound
 *                  system — groq/compound + compound-mini — on
 *                  2026-09-21, so the old `compound-beta` entry 404s
 *                  permanently; live account model list run 38844967928
 *                  holds ZERO compound ids); the documented successor
 *                  is the browser_search tool, whose agentic live-web
 *                  walk returns citation URLs →
 *                  callGroqGroundedSearch (arm 3). The extractor accepts
 *                  citations at every documented location (message.citations,
 *                  message.annotations, root citations, x_groq.citations).
 *   • NVIDIA NIM — NO native web-search tool in its OpenAI-compatible
 *                  chat API → EXCLUDED FROM THE GROUNDED PATH BY DESIGN.
 *                  NVIDIA stays a full generation-chain provider; putting
 *                  an ungrounded NIM answer into the research step would
 *                  be exactly the «توليد عادي» the owner forbade.
 *
 * EVERY arm enforces the same HONEST EVIDENCE GATE as the gemini arm: a
 * 200 answer with NO live-search evidence (annotation/citation URLs)
 * FAILS — model memory can never masquerade as research. All arms
 * exhausted → ONE honest aggregate error. No simulated/curated
 * substitute exists anywhere in this path (owner order 2026-10-06).
 * ─────────────────────────────────────────────────────────────────────── */

/** Cross-provider grounded-search result — same contract the gemini arm
 *  returns; `provider`/`model` name the arm that actually answered.
 *  PHASE 5-A (owner order 2026-10-31): `provider` widens to include
 *  "tavily" — the search-API arm answers under its own id while `model`
 *  names the SYNTHESIS model that produced the text (Tavily itself is a
 *  search/extraction API, never a generator — the Phase-4 §5 provider
 *  law). PHASE 5-B (owner order 2026-10-31 «دمج وتفعيل Exa»): `provider`
 *  widens again to "exa", and the §6-أ optional full-text deepening adds
 *  two OPTIONAL fields — `researchDepth` ("full-text" when the bundle
 *  carries extracted page text, "snippets" otherwise) and `fullText`
 *  (the top ≤3 deepened pages). The core contract (text + live-URL
 *  sources + provider/model traceability) is UNCHANGED — the extras are
 *  absent for every legacy arm answer and every snippets-only walk. */
export type GroundedSearchArmProvider = AIProvider | "tavily" | "exa";

/** One deepened page — the §6-أ optional extraction (Exa /contents primary,
 *  Tavily Extract alternative): the page's live URL + its extracted full
 *  text (capped). Rides the research bundle so P1/P2 prompts can ground
 *  on REAL page text, never model memory. */
export type GroundedFullTextPage = {
  title: string;
  url: string;
  text: string;
};

export type GroundedSearchResult = {
  text: string;
  provider: GroundedSearchArmProvider;
  model: string;
  grounding: GeminiGrounding;
  /** §6-أ stamp — "full-text" iff fullText below is non-empty. */
  researchDepth?: "full-text" | "snippets";
  /** §6-أ optional deepening — top ≤3 pages with extracted full text. */
  fullText?: GroundedFullTextPage[];
};

/** Options for the cross-provider grounded search (PHASE 5-A, owner order
 *  2026-10-31 «نفّذ المرحلة (أ)…ذراع البحث Tavily وفق §10»): search-only
 *  arms (Tavily) need the caller's CONCISE search query — the research
 *  prompt itself is a generation brief, not a search string («تمرير
 *  الاستعلام المناسب» §10-أ); `lang` feeds the §6-أ language-split arm
 *  ladder. PHASE 5-B (Exa arm): `searchQueryEn` carries the ENGLISH-
 *  equivalent query for ARABIC runs — the §6-أ law («Exa بالاستعلام
 *  الإنجليزي المكافئ»): Exa's semantic map measured 2/40 Arabic results
 *  (Phase 3), so the AR walk's Exa arm searches in English while the
 *  synthesis stays Arabic. */
export type GroundedSearchOptions = CallAIOptions & {
  /** Concise, language-appropriate REAL search query for search-API arms. */
  searchQuery?: string;
  /** English-equivalent query for the Exa arm on Arabic runs (§6-أ). */
  searchQueryEn?: string;
  /** Language of the research (§6-أ ladder split). */
  lang?: "ar" | "en";
  /** FRAME 443 (search unification — owner order «استكمال توحيد منظومة
   *  الذكاء الاصطناعي» item 1): the arm ladder POLICY, resolved by the
   *  ROUTER (dispatchGrounded — from the calling spec's grounding, or the
   *  frozen pre-unification ladder in legacy mode) and handed to the
   *  engine. Execution, cooldowns, retries and fallback stay INSIDE the
   *  engine; the deploy-free handles (GROUNDED_ARM_ORDER override ·
   *  GEMINI_GROUNDED_ENABLED kill-switch) still win in groundedArmOrder.
   *  Direct engine callers omit it and ride the registry default. */
  armOrder?: readonly string[];
};

/** OpenRouter web-search plugin body — a REAL search ride-along: the
 *  model's answer is grounded on live web results and the response
 *  carries URL annotations as evidence. */
const OPENROUTER_WEB_PLUGIN = { id: "web", max_results: 5 } as const;

/** Default model for the OpenRouter grounded arm (an existing live-verified
 *  free-chain id — balanced quality/latency for search-grounded JSON).
 *  Ops knob: OPENROUTER_GROUNDED_MODEL swaps it without a deploy.
 *  INF-5 (audit AI-GENERATION-PIPELINES 2026-11-15, P0-5): the previous
 *  pinned default `nvidia/nemotron-3-super-120b-a12b:free` is PURGED — the
 *  id is ABSENT from the live catalog (404 before the credit point,
 *  measured twice 2026-10-21 — see the REMOVED-FROM-LADDER note above) —
 *  and replaced with the strongest chain's live lead. */
export const OPENROUTER_GROUNDED_DEFAULT_MODEL =
  "nvidia/nemotron-3-ultra-550b-a55b:free";

export function getOpenRouterGroundedModel(): string {
  return (
    (process.env.OPENROUTER_GROUNDED_MODEL || "").trim() ||
    OPENROUTER_GROUNDED_DEFAULT_MODEL
  );
}

/** Default model for the Groq grounded arm. GROQ-2 (2026-10-17): Groq
 *  decommissioned the compound system (groq/compound + compound-mini) on
 *  2026-09-21 — every `compound-beta` call now 404s (live-measured runs
 *  38844967928 + 39019592155; the account's live model list holds zero
 *  compound ids). The platform-documented successor for REAL live web
 *  search is the `browser_search` built-in tool, supported by the GPT-OSS
 *  reasoning models — both ladder ids below are live-verified platform
 *  generation-chain entries (gpt-oss-120b 85.3% live survival, 20b 82.6%).
 *  Ops knob: GROQ_GROUNDED_MODEL swaps the leader without a deploy. */
export const GROQ_GROUNDED_DEFAULT_MODEL = "openai/gpt-oss-120b";

/** Fallback tail for the Groq grounded ladder — each entry is a REAL
 *  browser_search call on a distinct live-verified model (separate TPM
 *  headroom). Ops knob: GROQ_GROUNDED_MODELS (comma-separated) replaces
 *  the whole tail without a deploy. */
export const GROQ_GROUNDED_MODEL_LADDER: readonly string[] = [
  "openai/gpt-oss-20b", // smaller sibling — 82.6% live, separate TPM bucket
  // BLOG-RECOVERY-2 round-4 (2026-10-20, live run 39495419206): the
  // round-3 candidate openai/gpt-oss-safeguard-20b was REMOVED — it
  // supports browser_search on SMALL asks (the probe's one-sentence
  // question walked fine) but the REAL P0 research prompt (~4.5k tokens
  // + max_tokens 5000 + the walk's growing browser context) exceeds its
  // context window: 413 «Request too large for model …safeguard-20b»
  // on the very first request, every time — structurally unfit for
  // this path. It stays available for smaller jobs via the
  // GROQ_GROUNDED_MODELS ops knob. (qwen3.8-27b and allam-2-7b were
  // live-measured OUT in round 2: 400 «tools[0].type must be one of
  // [function, mcp]» — no browser_search support at all.)
];

export function getGroqGroundedModel(): string {
  return (
    (process.env.GROQ_GROUNDED_MODEL || "").trim() ||
    GROQ_GROUNDED_DEFAULT_MODEL
  );
}

/** Full Groq grounded ladder: GROQ_GROUNDED_MODEL override leads, then the
 *  built-in tail (or the GROQ_GROUNDED_MODELS env tail). Mirrors the gemini
 *  grounded-ladder law (GROQ-2): one drained/dead id falls through to the
 *  next REAL browser_search call; all exhausted → one honest error. */
function groqGroundedModelCandidates(): string[] {
  const override = (process.env.GROQ_GROUNDED_MODEL || "").trim();
  const envLadder = (process.env.GROQ_GROUNDED_MODELS || "")
    .split(",")
    .map((m) => m.trim())
    .filter(Boolean);
  const tail = envLadder.length > 0 ? envLadder : GROQ_GROUNDED_MODEL_LADDER;
  return [...new Set([override || GROQ_GROUNDED_DEFAULT_MODEL, ...tail])];
}

/** Extract {title,url} sources from an OpenRouter `annotations` array.
 *  LIVE-MEASURED shape (run 38844582803): the plugin answers OpenAI-style
 *  citations — `{type:"url_citation", url_citation:{url,title}}` — and the
 *  documented flat shape `{type:"url", url, title}` may also appear. Both
 *  are read; entries without a usable URL (whatever their type) are
 *  dropped. Deduped by URL, capped at 12. */
function urlSourcesFromAnnotations(annotations: unknown): GeminiGroundingSource[] {
  if (!Array.isArray(annotations)) return [];
  const out: GeminiGroundingSource[] = [];
  const seen = new Set<string>();
  for (const a of annotations) {
    const r = (typeof a === "object" && a !== null ? a : {}) as {
      url?: unknown;
      title?: unknown;
      url_citation?: { url?: unknown; title?: unknown } | null;
      citation?: { url?: unknown; title?: unknown } | null;
    };
    const nested = r.url_citation ?? r.citation ?? null;
    const url =
      typeof r.url === "string"
        ? r.url.trim()
        : typeof nested?.url === "string"
          ? nested.url.trim()
          : "";
    if (!url || seen.has(url)) continue;
    seen.add(url);
    out.push({
      title:
        typeof r.title === "string"
          ? r.title.trim()
          : typeof nested?.title === "string"
            ? nested.title.trim()
            : "",
      url,
    });
    if (out.length >= 12) break;
  }
  return out;
}

/** Extract {title,url} sources from a Groq citations array — entries may
 *  be plain URL strings or {url,title} objects. Deduped, capped at 12. */
function urlSourcesFromCitations(citations: unknown): GeminiGroundingSource[] {
  if (!Array.isArray(citations)) return [];
  const out: GeminiGroundingSource[] = [];
  const seen = new Set<string>();
  for (const c of citations) {
    let url = "";
    let title = "";
    if (typeof c === "string") {
      url = c.trim();
    } else if (typeof c === "object" && c !== null) {
      const r = c as { url?: unknown; link?: unknown; title?: unknown };
      url = typeof r.url === "string" ? r.url.trim() : typeof r.link === "string" ? r.link.trim() : "";
      title = typeof r.title === "string" ? r.title.trim() : "";
    }
    if (!url || seen.has(url)) continue;
    seen.add(url);
    out.push({ title, url });
    if (out.length >= 12) break;
  }
  return out;
}

/** Merge + dedupe source lists from several response locations. */
function mergeDedupedSources(...lists: GeminiGroundingSource[][]): GeminiGroundingSource[] {
  const out: GeminiGroundingSource[] = [];
  const seen = new Set<string>();
  for (const list of lists) {
    for (const s of list) {
      if (!s.url || seen.has(s.url)) continue;
      seen.add(s.url);
      out.push(s);
      if (out.length >= 12) return out;
    }
  }
  return out;
}

/* ───────────────────────────────────────────────────────────────────────
 * ARM 1 — TAVILY SEARCH API (PHASE 5-A, owner order 2026-10-31 «ابدأ
 * المرحلة الخامسة — تنفيذ ذراع البحث Tavily» — executing the Phase-4
 * §6-أ/§12-1 approved design, the §10-أ frame). Tavily is a SEARCH /
 * EXTRACTION provider, never a generator (the Phase-4 §5 provider law —
 * Tavily and Exa are search arms only): the arm therefore composes TWO
 * honest stages —
 *   (1) a REAL basic search (1 credit on the Researcher plan's 1000/month
 *       cap; Phase-3 measured 8/8 ok, 10/11 directly-relevant Arabic
 *       results, avg 1807ms) whose live result URLs ARE the evidence;
 *   (2) a research-JSON synthesis call on the ORDINARY generation chain
 *       (callFreeAIFallbackChain — the post-Gemini-first rotation ladder)
 *       grounded on the REAL snippets + raw_content passed in the prompt.
 * The SEARCH itself is independent of LLM quotas (Tavily credits) — P0 no
 * longer depends on search-capable chat models alone (the P0-1/P0-2 root
 * cause: gemini grounding unavailable on the free tier, OR web arm dead
 * 404 + paid 402, leaving Groq browser_search the only live arm).
 * EVIDENCE GATE (law 344, identical to every arm): a 200 answer with ZERO
 * usable result URLs is NOT research — honest failure, the walk moves to
 * the next arm. Cooldown law: 429/402/401/403/404-class failures cool the
 * `grounded:tavily` scope for the window like every arm.
 * ROLLBACK (§10-أ): remove the arm from the ladder (one line in
 * groundedArmOrder) or stop passing TAVILY_API_KEY to the workflows —
 * the key-absent arm fails honestly and the walk degrades to groq as
 * before. NO paid service is ever called (basic search only — the
 * free-tier law).
 * ─────────────────────────────────────────────────────────────────────── */

const TAVILY_SEARCH_URL = "https://api.tavily.com/search";
const TAVILY_EXTRACT_URL = "https://api.tavily.com/extract";
/** Tavily's documented query cap — the fallback clip for arm callers that
 *  pass no dedicated searchQuery. */
const TAVILY_QUERY_MAX_CHARS = 400;
/** Per-result raw_content excerpt cap in the synthesis prompt — bounds the
 *  synthesis payload while keeping real evidence depth (Phase-3 measured
 *  raw_content up to 22,155 chars per result — must be clipped). */
const TAVILY_RAW_EXCERPT_CHARS = 1_200;

/** §6-أ (Phase 5-B): how many top pages the optional full-text deepening
 *  carries into the research bundle (Exa /contents measured shape: top 3
 *  per query — 24/24 pages extracted in Phase 3). */
const GROUNDED_FULLTEXT_PAGES = 3;
/** §6-أ (Phase 5-B): per-page full-text cap riding the bundle (the design
 *  text: "maxCharacters ~5000" — the Phase-3 /contents shape). Ops knob
 *  EXA_CONTENTS_MAX_CHARS / TAVILY full-text clamp below share this cap. */
const GROUNDED_FULLTEXT_PAGE_CHARS = 5_000;

function getGroundedFullTextMaxChars(): number {
  const raw = Number(process.env.EXA_CONTENTS_MAX_CHARS);
  return Number.isFinite(raw) && raw >= 500 && raw <= 20_000
    ? Math.floor(raw)
    : GROUNDED_FULLTEXT_PAGE_CHARS;
}

/** TAVILY (Phase 5-A — search-arm key, the Phase-3 owner-created secret):
 * Researcher plan, free, no card. Consumed by callTavilySearch ONLY — it
 * is never a generation provider and never enters the chains. */
export function getTavilyKey(): string {
  return process.env.TAVILY_API_KEY || "";
}

/** Search-depth ops knob — "basic" = 1 credit (default, the measured
 *  Phase-3 shape); "advanced" = 2 credits (owner opt-in, no deploy). */
export function getTavilySearchDepth(): "basic" | "advanced" {
  return process.env.TAVILY_SEARCH_DEPTH === "advanced" ? "advanced" : "basic";
}

/** Max-results ops knob (default 10 — the Phase-3 battery shape). */
export function getTavilyMaxResults(): number {
  const raw = Number(process.env.TAVILY_MAX_RESULTS);
  return Number.isFinite(raw) && raw >= 1 && raw <= 20 ? Math.floor(raw) : 10;
}

/** Optional authority-domain restriction (comma-separated). Phase-3
 *  measured include_domains honored 100% (all results from the 14
 *  authority domains). EMPTY by default: the discovery research query
 *  wants trending topics/questions across the real web — the
 *  authority-domain law lives at the P4/P5 citation gates where it
 *  belongs (the honest-citation law is unchanged). */
export function getTavilyIncludeDomains(): string[] {
  return (process.env.TAVILY_INCLUDE_DOMAINS || "")
    .split(",")
    .map((d) => d.trim().toLowerCase())
    .filter(Boolean);
}

export async function callTavilySearch(
  prompt: string,
  options: GroundedSearchOptions = {},
): Promise<GroundedSearchResult> {
  const key = getTavilyKey();
  if (!key) {
    throw new Error(
      "callTavilySearch: TAVILY_API_KEY is not configured — the Tavily search arm is unavailable, and no simulated/curated substitute is allowed (owner order 2026-10-06).",
    );
  }
  const LP = "[tavily-grounded]" + (options.tag ? ` [${options.tag}]` : "");
  const cdScope = "grounded:tavily";
  const cd = cooldownState(cdScope);
  if (cd) {
    throw new Error(
      `callTavilySearch: quota-cooldown until ${new Date(cd.until).toISOString()} — skipped, no call made (${cd.reason.slice(0, 120)})`,
    );
  }
  const query =
    (options.searchQuery || "").trim() ||
    prompt.replace(/\s+/g, " ").trim().slice(0, TAVILY_QUERY_MAX_CHARS);
  if (query.length === 0) {
    throw new Error(
      "callTavilySearch: empty search query (searchQuery option or prompt) — honest failure, no call made",
    );
  }
  if (!options.searchQuery) {
    console.warn(
      `${LP} no searchQuery option — falling back to the first ${TAVILY_QUERY_MAX_CHARS} chars of the prompt (Tavily's documented query cap); pass a concise language-appropriate query for best quality`,
    );
  }

  const includeDomains = getTavilyIncludeDomains();
  const timeoutMs = options.timeoutMs ?? 60_000;
  const t0 = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let body: Record<string, unknown>;
  try {
    const res = await fetch(TAVILY_SEARCH_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        query,
        search_depth: getTavilySearchDepth(),
        max_results: getTavilyMaxResults(),
        include_answer: false,
        include_raw_content: true,
        ...(includeDomains.length > 0 ? { include_domains: includeDomains } : {}),
      }),
      signal: controller.signal,
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      const msg = `Tavily /search HTTP ${res.status}: ${text.slice(0, 300)}`;
      const cls = classifyForCooldown(msg);
      if (cls) markCooldown(cdScope, `${cls}: ${msg.slice(0, 120)}`);
      // R2 meter: the search-arm failure (quota-class vs ordinary fail).
      meterTap(options.tag, "tavily", "search-api", meterQuotaClass(msg) ? "quota" : "fail", Date.now() - t0);
      throw new Error(`callTavilySearch: ${msg}`);
    }
    body = (await res.json()) as Record<string, unknown>;
    // R2 quota meter (owner clause 3, gap D-3): the /search call consumed
    // its credits (basic=1 · advanced=2 — official table) the moment it
    // answered 200; the evidence gate below cannot un-consume them.
    void trackTavilyCredits(tavilySearchCredits(getTavilySearchDepth()), options.tag);
    meterTap(options.tag, "tavily", "search-api", "ok", Date.now() - t0);
  } finally {
    clearTimeout(timer);
  }

  // EVIDENCE EXTRACTION — the live result URLs ARE this arm's evidence
  // (the Phase-3 measured response shape: results[] {title,url,content,
  // raw_content,score}).
  const results = Array.isArray(body.results)
    ? (body.results as Array<Record<string, unknown>>)
    : [];
  const sources = mergeDedupedSources(
    results.map((r) => ({
      title: typeof r.title === "string" ? r.title.trim() : "",
      url: typeof r.url === "string" ? r.url.trim() : "",
    })),
  );
  // THE LIVE-EVIDENCE GATE (law 344): a 200 answer with zero usable URLs
  // is NOT research — honest failure; the walk moves to the next arm.
  if (sources.length === 0) {
    throw new Error(
      `callTavilySearch: Tavily answered 200 with ZERO usable result URLs (results=${results.length}) — fails the live-evidence gate (law 344); no substitute allowed`,
    );
  }

  // SYNTHESIS — the research JSON is generated on the ORDINARY chain,
  // grounded on the REAL search results below (never model memory alone:
  // every URL the model may cite is in the prompt, and the arm's own
  // grounding.sources come from the Tavily response, not the model).
  const resultsBlock = results
    .map((r, i) => {
      const title = typeof r.title === "string" ? r.title.trim() : "";
      const url = typeof r.url === "string" ? r.url.trim() : "";
      const content = typeof r.content === "string" ? r.content.trim() : "";
      const raw = typeof r.raw_content === "string" ? r.raw_content.trim() : "";
      const excerpt = raw
        ? `\n   excerpt: ${raw.slice(0, TAVILY_RAW_EXCERPT_CHARS)}`
        : "";
      return `${i + 1}. ${title}\n   url: ${url}\n   snippet: ${content.slice(0, 600)}${excerpt}`;
    })
    .join("\n");
  const synthesisPrompt = `REAL LIVE WEB SEARCH RESULTS (fetched just now via the Tavily search API — query: "${query}") — these are your EVIDENCE BASE; model memory alone is NOT acceptable as the evidence base:
${resultsBlock}

NOTE: you have NO live-search tool in this call — the search results above ARE the live-search evidence (do not claim to use a search tool; ground every keyword/FAQ/topic judgment on the results above).

${prompt}`;
  const synthesisTag = `${options.tag || "grounded"}:tavily-synth`;
  const synth = await callFreeAIFallbackChain(synthesisPrompt, {
    tag: synthesisTag,
    systemPrompt:
      options.systemPrompt ??
      "You are a strict JSON API endpoint. The user message describes the research task; your ENTIRE response MUST be a single valid JSON object matching the requested schema — no prose, no markdown, no commentary, no code fences. The JSON object starts with { and ends with }.",
    temperature: options.temperature ?? 0.7,
    maxTokens: options.maxTokens ?? 2_500,
    // The search already spent part of the caller's window; the synthesis
    // chain gets the remainder (its own ≤52s/GHA-600s budget law still
    // clamps per-model timeouts internally).
    timeoutMs: Math.max(timeoutMs - 5_000, 20_000),
  });
  console.log(
    `${LP} search ok (depth=${getTavilySearchDepth()}, results=${results.length}, sources=${sources.length}) → synthesis by ${synth.provider}/${synth.model}`,
  );
  // PHASE 5-B (§6-أ optional deepening, ZERO extra network calls): the
  // search response ALREADY carries each page's raw_content (the body
  // asked include_raw_content:true since Phase 5-A — measured up to 22,155
  // chars/page). The top ≤3 pages with raw text become the bundle's
  // fullText and stamp researchDepth — "snippets" when no page carried
  // raw text (honest stamp, never an article failure).
  const fullText = results
    .filter((r) => typeof r.raw_content === "string" && r.raw_content.trim().length > 0)
    .slice(0, GROUNDED_FULLTEXT_PAGES)
    .map((r) => ({
      title: typeof r.title === "string" ? r.title.trim() : "",
      url: typeof r.url === "string" ? r.url.trim() : "",
      text: String(r.raw_content).trim().slice(0, getGroundedFullTextMaxChars()),
    }))
    .filter((p) => p.url.length > 0 && p.text.length > 0);
  return {
    text: synth.text,
    provider: "tavily",
    model: synth.model,
    grounding: { searchQueries: [query], sources },
    researchDepth: fullText.length > 0 ? "full-text" : "snippets",
    ...(fullText.length > 0 ? { fullText } : {}),
  };
}

/* ───────────────────────────────────────────────────────────────────────
 * ARM — EXA SEARCH API (PHASE 5-B, owner order 2026-10-31 «ابدأ المرحلة
 * 5-ب: دمج وتفعيل Exa في منظومة البحث» — executing the Phase-4 §6-أ/§12-1
 * approved language-split ladder's FINAL state: EN leads with Exa, AR
 * reaches Exa third with the ENGLISH-equivalent query). Exa is a SEARCH /
 * EXTRACTION provider, never a generator (the Phase-4 §5 provider law) —
 * the arm composes the same TWO honest stages as the Tavily arm, plus the
 * §6-أ/§12-2 optional full-text deepening:
 *   (1) a REAL semantic search (POST api.exa.ai/search {query, numResults,
 *       type:"auto"} — the Phase-3 LIVE-MEASURED shape: 8/8 ok, 80/80
 *       results, 46% from the 14 authority domains, μ=529ms, ≈$0.056 per
 *       full battery round of the FREE $10/month credit — no card, the
 *       free-plan law);
 *   (2) §6-أ OPTIONAL DEEPENING (never fails the article): Exa
 *       /contents {ids: top-3 urls, text:{maxCharacters:5000}} — the
 *       winning Phase-3 shape (24/24 pages, 115,318 chars) — with Tavily
 *       /extract as the documented ALTERNATIVE extractor (1 credit per 5
 *       URLs on the same free plan) when /contents fails. Failure of BOTH
 *       = a snippets-only bundle stamped researchDepth:"snippets" (honest,
 *       soft — the design law «فشل التعميق = حزمة عادية بلا نص كامل»);
 *   (3) a research-JSON synthesis call on the ORDINARY generation chain
 *       (callFreeAIFallbackChain — the rotation ladder) grounded on the
 *       REAL snippets + the extracted full text in the prompt.
 * THE AR→EN QUERY LAW (§6-أ «Exa بالاستعلام الإنجليزي المكافئ»): Exa's
 * semantic map measured 2/40 Arabic results (Phase 3 — it maps Arabic
 * queries onto the English science literature), so on ARABIC runs the arm
 * searches with options.searchQueryEn (the English-equivalent query the
 * P0 caller generates) while the synthesis stays Arabic. English runs use
 * options.searchQuery directly.
 * EVIDENCE GATE (law 344, identical to every arm): a 200 answer with ZERO
 * usable result URLs is NOT research — honest failure, the walk moves to
 * the next arm. Cooldown law: 429/402/401/403/404-class failures cool the
 * `grounded:exa` scope for the window like every arm (an exhausted free
 * $10/month credit is a quota-class failure — the walk falls to Tavily).
 * ROLLBACK (§10-ب): remove "exa" from groundedArmOrder (one line) or stop
 * passing EXA_API_KEY to the workflows — the key-absent arm fails honestly
 * and the walk degrades to tavily/groq exactly as before the arm existed.
 * NO paid service is ever called (the free $10/month recurring credit on
 * the no-card plan; expected load ~$2–5/month per the Phase-4 §5-ج
 * estimate — the owner's no-paid-service law).
 * ─────────────────────────────────────────────────────────────────────── */

const EXA_SEARCH_URL = "https://api.exa.ai/search";
const EXA_CONTENTS_URL = "https://api.exa.ai/contents";
/** Exa query clip for callers that pass no query at all (mirrors the
 *  Tavily cap — a search query is a short string, not a research brief). */
const EXA_QUERY_MAX_CHARS = 400;

/** EXA (Phase 5-B — search-arm key, the Phase-3 owner-created secret): free
 *  plan, $10/month recurring usage credit + $10 onboarding, no card, 10
 *  QPS. Consumed by callExaSearch ONLY — never a generation provider,
 *  never in the chains. */
export function getExaKey(): string {
  return process.env.EXA_API_KEY || "";
}

/** numResults ops knob (default 10 — the Phase-3 battery shape that
 *  measured 80/80 results). */
export function getExaNumResults(): number {
  const raw = Number(process.env.EXA_NUM_RESULTS);
  return Number.isFinite(raw) && raw >= 1 && raw <= 20 ? Math.floor(raw) : 10;
}

/** Per-page /contents cap (maxCharacters) — shared with the Tavily arm's
 *  raw_content full-text clamp via getGroundedFullTextMaxChars (§6-أ
 *  "maxCharacters ~5000"). */
export function getExaContentsMaxChars(): number {
  return getGroundedFullTextMaxChars();
}

/** Optional authority-domain restriction (comma-separated) — Exa officially
 *  supports includeDomains (up to 1200 entries [رسمي]); the Phase-3
 *  complementary live measurement rides the probe. EMPTY by default: the
 *  discovery research query stays unrestricted exactly like the Tavily
 *  arm's knob — the authority-domain law lives at the P4/P5 citation
 *  gates where it belongs. */
export function getExaIncludeDomains(): string[] {
  return (process.env.EXA_INCLUDE_DOMAINS || "")
    .split(",")
    .map((d) => d.trim().toLowerCase())
    .filter(Boolean);
}

/** §6-أ optional deepening — ONE Exa /contents call for the top URLs (the
 *  Phase-3 winning shape {"ids": urls, "text": {"maxCharacters": N}}),
 *  with Tavily /extract as the documented ALTERNATIVE extractor. Every
 *  failure is SOFT: returns [] (a snippets-only bundle — never an article
 *  failure). Never throws. */
async function deepenFullText(
  urls: string[],
  titlesByUrl: Map<string, string>,
  timeoutMs: number,
  tag: string,
): Promise<GroundedFullTextPage[]> {
  if (urls.length === 0) return [];
  const maxChars = getExaContentsMaxChars();
  const capped = urls.slice(0, GROUNDED_FULLTEXT_PAGES);
  const LP = `[exa-grounded:${tag}]`;
  const t0 = Date.now();

  // (a) primary extractor — Exa /contents
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(EXA_CONTENTS_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-api-key": getExaKey() },
        body: JSON.stringify({ ids: capped, text: { maxCharacters: maxChars } }),
        signal: controller.signal,
      });
      if (!res.ok) {
        const text = await res.text().catch(() => "");
        console.warn(
          `${LP} /contents HTTP ${res.status} — soft failure, trying the Tavily Extract alternative (§6-أ): ${text.slice(0, 160)}`,
        );
      } else {
        const body = (await res.json()) as { results?: Array<Record<string, unknown>> };
        const pages = (body.results ?? [])
          .map((r) => ({
            title: typeof r.title === "string" ? r.title.trim() : "",
            url: typeof r.url === "string" ? r.url.trim() : "",
            text: typeof r.text === "string" ? r.text.trim() : "",
          }))
          .filter((p) => p.url.length > 0 && p.text.length > 0)
          .map((p) => ({
            title: p.title || titlesByUrl.get(p.url) || "",
            url: p.url,
            text: p.text.slice(0, maxChars),
          }));
        if (pages.length > 0) {
          console.log(`${LP} full-text deepening ok via exa /contents (${pages.length}/${capped.length} pages)`);
          // R2 quota meter: the /contents request costs $1/1k = 0.1¢.
          void trackExaCostCents(EXA_CONTENTS_CENTS, tag);
          meterTap(tag, "exa", "contents-api", "ok", Date.now() - t0);
          return pages.slice(0, GROUNDED_FULLTEXT_PAGES);
        }
        console.warn(`${LP} /contents 200 with zero usable pages — soft failure, trying the Tavily Extract alternative (§6-أ)`);
      }
    } finally {
      clearTimeout(timer);
    }
  } catch (e) {
    console.warn(
      `${LP} /contents transport error — soft failure, trying the Tavily Extract alternative (§6-أ): ${e instanceof Error ? e.message.slice(0, 160) : String(e)}`,
    );
  }

  // (b) the documented ALTERNATIVE extractor — Tavily /extract (1 credit
  //     per 5 URLs on the same free Researcher plan; only when the key is
  //     present and the tavily arm isn't cooled — a cooled tavily is a
  //     drained quota we must not poke for an OPTIONAL step).
  const tavilyKey = getTavilyKey();
  if (!tavilyKey || cooldownState("grounded:tavily")) {
    console.warn(`${LP} Tavily Extract alternative unavailable (${!tavilyKey ? "no key" : "tavily arm cooled"}) — snippets-only bundle (researchDepth:"snippets")`);
    return [];
  }
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(TAVILY_EXTRACT_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${tavilyKey}` },
        body: JSON.stringify({ urls: capped }),
        signal: controller.signal,
      });
      if (!res.ok) {
        const text = await res.text().catch(() => "");
        console.warn(`${LP} Tavily Extract HTTP ${res.status} — soft failure: ${text.slice(0, 160)}`);
        return [];
      }
      const body = (await res.json()) as { results?: Array<Record<string, unknown>> };
      const pages = (body.results ?? [])
        .map((r) => ({
          title: titlesByUrl.get(String(r.url ?? "")) ?? "",
          url: typeof r.url === "string" ? r.url.trim() : "",
          text: typeof r.raw_content === "string" ? r.raw_content.trim() : "",
        }))
        .filter((p) => p.url.length > 0 && p.text.length > 0)
        .map((p) => ({ ...p, text: p.text.slice(0, maxChars) }));
      if (pages.length > 0) {
        console.log(`${LP} full-text deepening ok via the Tavily Extract alternative (${pages.length}/${capped.length} pages)`);
        // R2 quota meter: Tavily /extract costs 1 credit per 5 URLs
        // (official table) — counted on the successful extraction only.
        void trackTavilyCredits(tavilyExtractCredits(capped.length), tag);
        meterTap(tag, "tavily", "extract-api", "ok", Date.now() - t0);
        return pages.slice(0, GROUNDED_FULLTEXT_PAGES);
      }
      console.warn(`${LP} Tavily Extract 200 with zero usable pages — snippets-only bundle (researchDepth:"snippets")`);
      return [];
    } finally {
      clearTimeout(timer);
    }
  } catch (e) {
    console.warn(
      `${LP} Tavily Extract transport error — soft failure: ${e instanceof Error ? e.message.slice(0, 160) : String(e)}`,
    );
    return [];
  }
}

export async function callExaSearch(
  prompt: string,
  options: GroundedSearchOptions = {},
): Promise<GroundedSearchResult> {
  const key = getExaKey();
  if (!key) {
    throw new Error(
      "callExaSearch: EXA_API_KEY is not configured — the Exa search arm is unavailable, and no simulated/curated substitute is allowed (owner order 2026-10-06).",
    );
  }
  const LP = "[exa-grounded]" + (options.tag ? ` [${options.tag}]` : "");
  const cdScope = "grounded:exa";
  const cd = cooldownState(cdScope);
  if (cd) {
    throw new Error(
      `callExaSearch: quota-cooldown until ${new Date(cd.until).toISOString()} — skipped, no call made (${cd.reason.slice(0, 120)})`,
    );
  }
  // THE AR→EN QUERY LAW (§6-أ): English runs use searchQuery; Arabic runs
  // use the English-equivalent query (Exa measured 2/40 Arabic results —
  // its semantic map answers Arabic intents with the ENGLISH science
  // literature); the no-query fallback clips the prompt like Tavily.
  const query =
    (options.lang === "ar"
      ? ((options.searchQueryEn || options.searchQuery || "").trim() ||
        prompt.replace(/\s+/g, " ").trim().slice(0, EXA_QUERY_MAX_CHARS))
      : ((options.searchQuery || "").trim() ||
        prompt.replace(/\s+/g, " ").trim().slice(0, EXA_QUERY_MAX_CHARS)));
  if (query.length === 0) {
    throw new Error(
      "callExaSearch: empty search query (searchQuery/searchQueryEn option or prompt) — honest failure, no call made",
    );
  }
  if (options.lang === "ar" && !options.searchQueryEn && !options.searchQuery) {
    console.warn(
      `${LP} Arabic run with NO searchQueryEn — falling back to the prompt clip (Exa's semantic map is English-first; pass the English-equivalent query for best quality)`,
    );
  }

  const includeDomains = getExaIncludeDomains();
  const timeoutMs = options.timeoutMs ?? 60_000;
  const t0 = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let body: Record<string, unknown>;
  try {
    const res = await fetch(EXA_SEARCH_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": key },
      body: JSON.stringify({
        query,
        numResults: getExaNumResults(),
        type: "auto",
        ...(includeDomains.length > 0 ? { includeDomains } : {}),
      }),
      signal: controller.signal,
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      const msg = `Exa /search HTTP ${res.status}: ${text.slice(0, 300)}`;
      const cls = classifyForCooldown(msg);
      if (cls) markCooldown(cdScope, `${cls}: ${msg.slice(0, 120)}`);
      // R2 meter: the search-arm failure (quota-class vs ordinary fail).
      meterTap(options.tag, "exa", "search-api", meterQuotaClass(msg) ? "quota" : "fail", Date.now() - t0);
      throw new Error(`callExaSearch: ${msg}`);
    }
    body = (await res.json()) as Record<string, unknown>;
    // R2 quota meter (owner clause 3, gap D-3): the /search request costs
    // $4/1k = 0.4¢ against the free $10/month credit (Phase-3 measured
    // ≈$0.004/search) — counted the moment it answered 200.
    void trackExaCostCents(EXA_SEARCH_CENTS, options.tag);
    meterTap(options.tag, "exa", "search-api", "ok", Date.now() - t0);
  } finally {
    clearTimeout(timer);
  }

  // EVIDENCE EXTRACTION — the live result URLs ARE this arm's evidence
  // (the Phase-3 measured response shape: results[] {url,title,text,
  // publishedDate,author}).
  const results = Array.isArray(body.results)
    ? (body.results as Array<Record<string, unknown>>)
    : [];
  const sources = mergeDedupedSources(
    results.map((r) => ({
      title: typeof r.title === "string" ? r.title.trim() : "",
      url: typeof r.url === "string" ? r.url.trim() : "",
    })),
  );
  // THE LIVE-EVIDENCE GATE (law 344): a 200 answer with zero usable URLs
  // is NOT research — honest failure; the walk moves to the next arm.
  if (sources.length === 0) {
    throw new Error(
      `callExaSearch: Exa answered 200 with ZERO usable result URLs (results=${results.length}) — fails the live-evidence gate (law 344); no substitute allowed`,
    );
  }

  // §6-أ OPTIONAL DEEPENING — full text for the top ≤3 result pages (Exa
  // /contents primary, Tavily Extract alternative; soft on every failure).
  const titlesByUrl = new Map(
    results
      .filter((r) => typeof r.url === "string" && typeof r.title === "string")
      .map((r) => [String(r.url).trim(), String(r.title).trim()]),
  );
  const fullText = await deepenFullText(
    sources.map((s) => s.url),
    titlesByUrl,
    Math.min(timeoutMs, 60_000),
    options.tag || "grounded",
  );

  // SYNTHESIS — the research JSON is generated on the ORDINARY chain,
  // grounded on the REAL search results + the extracted full text below
  // (never model memory alone: every URL the model may cite is in the
  // prompt, and the arm's own grounding.sources come from the Exa
  // response, not the model).
  const fullTextByUrl = new Map(fullText.map((p) => [p.url, p.text]));
  const resultsBlock = results
    .map((r, i) => {
      const title = typeof r.title === "string" ? r.title.trim() : "";
      const url = typeof r.url === "string" ? r.url.trim() : "";
      const snippet = typeof r.text === "string" ? r.text.trim() : "";
      const published = typeof r.publishedDate === "string" ? r.publishedDate.trim() : "";
      const deep = fullTextByUrl.get(url);
      const deepBlock = deep
        ? `\n   full_text (extracted live via Exa /contents): ${deep.slice(0, TAVILY_RAW_EXCERPT_CHARS)}`
        : "";
      return `${i + 1}. ${title}${published ? ` (${published})` : ""}\n   url: ${url}\n   snippet: ${snippet.slice(0, 600)}${deepBlock}`;
    })
    .join("\n");
  const synthesisPrompt = `REAL LIVE WEB SEARCH RESULTS (fetched just now via the Exa semantic search API — query: "${query}") — these are your EVIDENCE BASE; model memory alone is NOT acceptable as the evidence base:
${resultsBlock}

NOTE: you have NO live-search tool in this call — the search results above ARE the live-search evidence (do not claim to use a search tool; ground every keyword/FAQ/topic judgment on the results above).

${prompt}`;
  const synthesisTag = `${options.tag || "grounded"}:exa-synth`;
  const synth = await callFreeAIFallbackChain(synthesisPrompt, {
    tag: synthesisTag,
    systemPrompt:
      options.systemPrompt ??
      "You are a strict JSON API endpoint. The user message describes the research task; your ENTIRE response MUST be a single valid JSON object matching the requested schema — no prose, no markdown, no commentary, no code fences. The JSON object starts with { and ends with }.",
    temperature: options.temperature ?? 0.7,
    maxTokens: options.maxTokens ?? 2_500,
    // The search (+ optional extraction) already spent part of the caller's
    // window; the synthesis chain gets the remainder (its own ≤52s/GHA-600s
    // budget law still clamps per-model timeouts internally).
    timeoutMs: Math.max(timeoutMs - (fullText.length > 0 ? 10_000 : 5_000), 20_000),
  });
  console.log(
    `${LP} search ok (numResults=${getExaNumResults()}, results=${results.length}, sources=${sources.length}, fullText=${fullText.length}/${GROUNDED_FULLTEXT_PAGES}) → synthesis by ${synth.provider}/${synth.model}`,
  );
  return {
    text: synth.text,
    provider: "exa",
    model: synth.model,
    grounding: { searchQueries: [query], sources },
    researchDepth: fullText.length > 0 ? "full-text" : "snippets",
    ...(fullText.length > 0 ? { fullText } : {}),
  };
}

/**
 * ARM — OpenRouter REAL web search (the documented `web` plugin) on the
 * EXISTING key pool. Every attempt is a REAL search-augmented call; the
 * honest evidence gate rejects 200-without-annotations answers. Exhaustion
 * errors (429/402/401/403) cool the key for the window when the registry
 * is enabled; all keys failed → one honest aggregate error.
 *
 * REMOVED FROM THE EFFECTIVE LADDER (PHASE 5-A, owner order 2026-10-31 —
 * the Phase-4 §6-أ/§12-1 approved design): TWO live proofs measured the
 * arm dead on the free path — (1) its default model
 * nvidia/nemotron-3-super-120b-a12b:free is ABSENT from the live catalog
 * (404 BEFORE the credit point — P0-2) and (2) the web plugin bills
 * per-search credits the never-purchased accounts answer 402 for. The
 * function STAYS for direct diagnostics (the live probe measures it
 * separately) but the callGroundedSearch walk NEVER reaches it. Full
 * deletion is a separate cleanup frame (Phase-4 §12-10).
 */
export async function callOpenRouterGroundedSearch(
  prompt: string,
  options: CallAIOptions = {},
): Promise<GroundedSearchResult> {
  const keys = getOpenRouterKeys();
  if (keys.length === 0) {
    throw new Error(
      "callOpenRouterGroundedSearch: no OpenRouter key configured (OPENROUTER_API / OPENROUTER_API_KEY) — the real web-search arm is unavailable, and no simulated/curated substitute is allowed (owner order 2026-10-06).",
    );
  }
  const model = getOpenRouterGroundedModel();
  const LP = "[or-grounded]" + (options.tag ? ` [${options.tag}]` : "");
  const failures: string[] = [];
  for (let keyIdx = 0; keyIdx < keys.length; keyIdx++) {
    const cdScope = `grounded:openrouter:key#${keyIdx + 1}`;
    const cd = cooldownState(cdScope);
    if (cd) {
      failures.push(
        `[key#${keyIdx + 1}] quota-cooldown until ${new Date(cd.until).toISOString()} (${cd.reason}) — skipped, no call made`,
      );
      console.warn(`${LP} key#${keyIdx + 1} in quota-cooldown → skipped`);
      continue;
    }
    const controller = new AbortController();
    const timeoutMs = options.timeoutMs ?? 60_000;
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      // LIVE-PROBED 2026-10-16 (runs 38843366143 → 38849540488): the free
      // nemotron burns its reasoning CoT FIRST and only then writes content
      // — with the caller's small cap (400) the tokens are exhausted before
      // any content/annotations materialize (200-with-empty both keys,
      // 18.7s), while the uncapped diagnostic call completed with
      // content=366 chars + 5 URL annotations + cost=$0.007. Per-entry
      // max_tokens FLOOR (the R3 per-entry clamp precedent — measured
      // upstream behavior, documented). 2026-10-16 pipeline round-3
      // (38849540488) RAISED the floor 6000 → 10000: the EN research JSON
      // parses at 6000 but the ARABIC research (longer reasoning CoT)
      // truncates mid-JSON — the measured signature: keywords:10 yet
      // topics:0 (parseJSON's truncation repair closes the lost arrays)
      // twice, and a fully-empty parse once. The :free model's extra
      // output tokens cost nothing — only the SEARCH is billed.
      const effectiveMaxTokens = Math.max(options.maxTokens ?? 2_500, 10_000);
      const body: Record<string, unknown> = {
        model,
        messages: [
          ...(options.systemPrompt
            ? [{ role: "system", content: options.systemPrompt }]
            : []),
          { role: "user", content: prompt },
        ],
        temperature: options.temperature ?? 0.7,
        max_tokens: effectiveMaxTokens,
        // THE REAL SEARCH RIDE-ALONG — no plain-generation path exists here.
        plugins: [OPENROUTER_WEB_PLUGIN],
        // jsonMode intentionally NOT set: the gemini-arm pattern (STRICT-JSON
        // prompt instructions + the 161.5-hardened parseJSON) — reasoning
        // models + tool use reject strict response_format upstream.
      };
      const res = await fetch(`${AI_PROVIDERS.openrouter.baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${keys[keyIdx]}`,
          "HTTP-Referer": "https://alkemos.com",
          "X-Title": "Alkemos Blog Research",
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
      if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new Error(
          `AI API error ${res.status} from openrouter (${model}+web): ${text.slice(0, 500)}`,
        );
      }
      const data = (await res.json()) as {
        choices?: Array<{
          message?: {
            content?: string | null;
            reasoning?: string | null;
            reasoning_details?: Array<{ text?: unknown } | null> | null;
            annotations?: unknown;
          } | null;
        }> | null;
        annotations?: unknown;
      } | null;
      const msg = data?.choices?.[0]?.message;
      const finishReasonRaw = (data?.choices?.[0] as { finish_reason?: unknown } | undefined)?.finish_reason;
      const finishReason = typeof finishReasonRaw === "string" ? finishReasonRaw : "";
      // LIVE-PROBED 2026-10-16 (run 38843366143): the free nemotron
      // reasoning model answers the web-plugin call with EMPTY content and
      // the actual text in reasoning_details/reasoning (the same
      // callAI content→reasoning law — mirrored here so the arm reads
      // every documented location instead of failing "empty response").
      let content: string = typeof msg?.content === "string" ? msg.content : "";
      if (!content && Array.isArray(msg?.reasoning_details)) {
        content = msg.reasoning_details
          .map((r) => (typeof r?.text === "string" ? r.text : ""))
          .filter(Boolean)
          .join("\n");
      }
      if (!content && typeof msg?.reasoning === "string") {
        content = msg.reasoning;
      }
      const sources = mergeDedupedSources(
        urlSourcesFromAnnotations(msg?.annotations),
        urlSourcesFromAnnotations(data?.annotations),
      );
      // HONEST EVIDENCE GATE — no URL annotations = not built on live
      // search: fail this key, never pass plain generation as research.
      // (finish_reason rides the message for diagnosis — "length" = the
      // output hit max_tokens: the truncation signature, measured on the
      // Arabic research run 38849540488.)
      if (!content.trim() || sources.length === 0) {
        throw new Error(
          `AI provider openrouter (${model}+web) returned ${
            !content.trim()
              ? "an empty response"
              : "no web-search evidence (annotation URLs)"
          } — the answer was not built on live search${finishReason ? ` (finish_reason: ${finishReason})` : ""}`,
        );
      }
      if (failures.length > 0) {
        console.warn(
          `${LP} key#${keyIdx + 1} ${model}+web succeeded after ${failures.length} earlier key failure(s)`,
        );
      }
      return {
        text: content.trim(),
        provider: "openrouter",
        model,
        grounding: { searchQueries: [], sources },
      };
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      failures.push(`[key#${keyIdx + 1} ${model}+web] ${msg.slice(0, 240)}`);
      const cls = classifyForCooldown(msg);
      if (cls) markCooldown(cdScope, `${cls}: ${msg.slice(0, 120)}`);
      console.warn(`${LP} key#${keyIdx + 1} ${model}+web failed: ${msg.slice(0, 180)}`);
    } finally {
      clearTimeout(timer);
    }
  }
  throw new Error(
    `callOpenRouterGroundedSearch: every configured OpenRouter key failed the REAL web-plugin search (${keys.length} key(s), ${model}+web) — no simulated/curated substitute is allowed (owner order 2026-10-06). Per-key errors: ${failures.join(" | ")}`,
  );
}

/** Extract {title,url} sources from a Groq browser_search `executed_tools`
 *  array — LIVE-MEASURED 2026-10-17 (probe run 39061588932, GROQ-2 round 2):
 *  each tool execution carries `search_results.results` entries
 *  ({title,url,content,score}) — the tool's REAL live-web findings (the
 *  search itself + the browsed pages). These are the citation-grade
 *  evidence of the browser_search walk. Deduped by URL, capped at 12. */
function urlSourcesFromExecutedTools(executedTools: unknown): GeminiGroundingSource[] {
  if (!Array.isArray(executedTools)) return [];
  const out: GeminiGroundingSource[] = [];
  const seen = new Set<string>();
  for (const t of executedTools) {
    if (typeof t !== "object" || t === null) continue;
    const results = (t as { search_results?: { results?: unknown } | null })
      .search_results?.results;
    if (!Array.isArray(results)) continue;
    for (const r of results) {
      if (typeof r !== "object" || r === null) continue;
      const { url, title } = r as { url?: unknown; title?: unknown };
      const u = typeof url === "string" ? url.trim() : "";
      if (!u || seen.has(u)) continue;
      seen.add(u);
      out.push({
        title: typeof title === "string" ? title.trim() : "",
        url: u,
      });
      if (out.length >= 12) return out;
    }
  }
  return out;
}

/** Parse Groq's own "Please try again in X.XXXs" TPM hint (seconds → ms).
 *  Absent/unparsable → 15s (the safe mid-window default). */
function parseGroqTpmRetryHint(text: string): number {
  const m = /try again in ([0-9]+(?:\.[0-9]+)?)\s*s/i.exec(text);
  if (!m) return 15_000;
  const s = Number(m[1]);
  return Number.isFinite(s) && s > 0 ? s * 1_000 : 15_000;
}

/* GROQ 429 CLASSIFICATION (BLOG-RECOVERY 2026-10-20). Live evidence (runs
 * 39403516194 + the 14 daily failures before it): Groq answers per-minute
 * limits with the «Rate limit reached for model … in organization …» shell
 * whose body carries a seconds-scale «Please try again in Xs» hint — and NOT
 * every variant spells out «tokens per minute» (the RPM sibling does not).
 * The old TPM-only detector misclassified those as sustained exhaustion →
 * markCooldown poisoned grounded:groq:<model> for 30 minutes → the step's
 * ×3 retries collapsed to instant skips → the run died. The DAILY class is
 * different on its face: Limit/Used/Requested numbers or hours-scale hints
 * («Limit 200,000 · Used X · Requested Y · Please try again in Zh» — the
 * GROQ-2 diagnosis law). Classification law: a 429 is SUSTAINED only when
 * its body carries daily markers; otherwise it is per-minute transient —
 * patient wait + retry, never a registry cooldown. */
function groq429DailyClass(text: string): boolean {
  // Per-minute buckets also carry Limit/Used/Requested numbers («on tokens
  // per minute (TPM): Limit 8000, Used 7541, Requested 4146» — the measured
  // probe body, run 39061337401) — explicit per-minute wording vetoes the
  // daily class BEFORE the numbers are consulted.
  if (/tokens per minute|\bTPM\b|requests per minute|\bRPM\b/i.test(text))
    return false;
  return (
    /tokens? per day|\bTPD\b/i.test(text) ||
    /limit [0-9][0-9,.]*[^\n]{0,60}used/i.test(text) ||
    /try again in [0-9]+(?:\.[0-9]+)?\s*(?:h|hr|hour)/i.test(text)
  );
}

/** True iff this 429 body looks like a per-minute (TPM/RPM) bucket —
 * seconds-scale hint or per-minute words, and NO daily markers. */
function groq429PerMinuteClass(text: string): boolean {
  if (!text) return false;
  if (groq429DailyClass(text)) return false;
  return (
    /try again in [0-9]+(?:\.[0-9]+)?\s*s/i.test(text) ||
    /tokens per minute|\bTPM\b|requests per minute|\bRPM\b/i.test(text)
  );
}

/** GROQ DUAL-KEY POOL (2026-12-21): AUTH-class failures that name ONE KEY
 *  (not the org family) — an invalid/revoked key answers 401/403 while its
 *  sibling stays healthy. Consulted by the chain walk's cooldown scoping:
 *  with >1 Groq key the mark lands on chain:groq:key#N instead of the whole
 *  provider. Never matched against quota 429 wording (org-wide truth). */
const GROQ_AUTH_KEY_CLASS_RE =
  /\b(401|403)\b|invalid[ _-]?api[ _-]?key|unauthorized|forbidden|revoked|suspended/i;

const sleep = (ms: number): Promise<void> =>
  new Promise((res) => setTimeout(res, ms));

/**
 * ARM 3 — Groq REAL live web search via the `browser_search` built-in
 * tool (GROQ-2 2026-10-17): search happens INSIDE the model call — the
 * agentic tool navigates the live web (measured: browser.search via the
 * search backend + page reads) and the response carries the findings at
 * message.executed_tools[*].search_results.results (accepted at every
 * other documented location too). The honest evidence gate rejects
 * 200-without-evidence answers; exhaustion errors cool the model scope
 * for the window; all ladder models failed → one honest error.
 *
 * Live-measured failure modes with their in-arm recovery (run
 * 39061588932): (a) gpt-oss-20b + reasoning_format "hidden" answers HTTP
 * 400 «Parsing failed» while "parsed" works (and 120b works under
 * "hidden") — the arm flips the format ONCE on that exact error;
 * (b) Groq's 8k TPM token-bucket can reject the second parallel research
 * call (P0 runs AR+EN together; each browser_search walk is
 * token-heavy) — the arm waits Groq's own "try again in Xs" hint ONCE
 * and retries, and a pure TPM 429 NEVER marks the 30-min quota
 * registry (per-minute transient, not sustained exhaustion).
 */
export async function callGroqGroundedSearch(
  prompt: string,
  options: CallAIOptions = {},
): Promise<GroundedSearchResult> {
  // GROQ DUAL-KEY POOL (2026-12-22 fix — the independent review's finding):
  // the arm rides the SAME pool law as the chain walk instead of pinning
  // getGroqKey() (key #1 alone). Every configured key (GROQ_DISABLED_KEY_
  // SLOTS-quarantined slots excluded) is eligible: round-robin lead, an
  // in-walk key switch on AUTH-class failures (a dead/revoked key answers
  // 401/403 — its healthy sibling must answer the SAME model walk), and a
  // KEY-scoped auth cooldown (grounded:groq:key#N) so the dead key is
  // never retried on later walks while its sibling stays healthy.
  const keys = getGroqKeys();
  if (keys.length === 0) {
    throw new Error(
      "callGroqGroundedSearch: no Groq key configured (GROQ_API_KEY / GROQ_API_KEY_2 / GROQ_API_KEY_3 — all unset or parked via GROQ_DISABLED_KEY_SLOTS) — the real browser_search arm is unavailable, and no simulated/curated substitute is allowed (owner order 2026-10-06).",
    );
  }
  const models = groqGroundedModelCandidates();
  const LP = "[groq-grounded]" + (options.tag ? ` [${options.tag}]` : "");
  const failures: string[] = [];
  for (const model of models) {
    const cdScope = `grounded:groq:${model}`;
    const cd = cooldownState(cdScope);
    if (cd) {
      failures.push(
        `[${model}] quota-cooldown until ${new Date(cd.until).toISOString()} — skipped, no call made (${cd.reason.slice(0, 120)})`,
      );
      console.warn(`${LP} ${model} in quota-cooldown → skipped`);
      continue;
    }
    // KEY POOL (the chain walk's dual-key law, mirrored here): round-robin
    // lead across calls + keys under a KEY-scoped auth cooldown
    // (grounded:groq:key#N — a dead/revoked key, never the sibling) are
    // filtered out BEFORE the walk burns attempts on them.
    const lead = keys[groqKeyCursor++ % keys.length];
    const rotated = [lead, ...keys.filter((k) => k !== lead)];
    const candidateKeys = rotated.filter(
      (k) => !cooldownState(`grounded:groq:key#${keys.indexOf(k) + 1}`),
    );
    if (candidateKeys.length === 0) {
      failures.push(
        `[${model}] every configured Groq key is in auth-cooldown — skipped, no call made`,
      );
      console.warn(`${LP} ${model}: every configured key in auth-cooldown → skipped`);
      continue;
    }
    // Agentic browser walk (multi-hop navigate+read) needs the caller's
    // generous window (P0 passes 180s since 478a1afc); default stays 60s.
    const deadline = Date.now() + (options.timeoutMs ?? 60_000);
    // R2 meter: t0 per model walk (all its internal attempts and keys).
    const t0 = Date.now();
    for (let keyIdx = 0; keyIdx < candidateKeys.length; keyIdx++) {
      const key = candidateKeys[keyIdx];
      const keyNo = keys.indexOf(key) + 1;
      let lastErr = "";
      // 3 attempts per model max: primary → format-flip («Parsing failed»
      // 400) or TPM patient retry — never a hot loop.
      for (
        let attempt = 1, reasoningFormat: "hidden" | "parsed" = "hidden";
        attempt <= 3;
        attempt++
      ) {
        const remaining = deadline - Date.now();
        if (remaining < 5_000) {
          failures.push(
            `[${model}+browser_search] timeout budget exhausted before attempt #${attempt} (deadline ${options.timeoutMs ?? 60_000}ms)`,
          );
          break;
        }
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), remaining);
        try {
          // Groq free tier bills an 8k TPM token-bucket counting prompt AND
          // max_tokens (the R3 chain-clamp law, measured Phase 177): keep the
          // completion budget inside the window — floor 4096 (GPT-OSS burns
          // reasoning tokens before content — the OR-arm CoT law), cap 5000
          // (window − prompt reserve), caller values outside the band clamp
          // INTO it, never above.
          const effectiveMaxTokens = Math.min(
            Math.max(options.maxTokens ?? 2_500, 4_096),
            5_000,
          );
          const body: Record<string, unknown> = {
            model,
            messages: [
              ...(options.systemPrompt
                ? [{ role: "system", content: options.systemPrompt }]
                : []),
              { role: "user", content: prompt },
            ],
            temperature: options.temperature ?? 0.7,
            max_tokens: effectiveMaxTokens,
            // THE REAL SEARCH RIDE-ALONG (GROQ-2): Groq's built-in
            // browser_search tool — the documented successor of the
            // decommissioned compound system. No plain-generation path
            // exists here; the honest evidence gate below enforces it.
            tools: [{ type: "browser_search" }],
            // GPT-OSS reasoning models REQUIRE parsed|hidden reasoning_format
            // when tools are attached (Groq docs / promptfoo provider law).
            // LIVE-MEASURED split (run 39061588932): 120b answers under
            // "hidden"; 20b 400s «Parsing failed» under "hidden" and answers
            // under "parsed" — the flip is attempted below on that exact
            // error, so both ladder siblings stay one call away from their
            // working format.
            reasoning_format: reasoningFormat,
            // No jsonMode (the gemini-arm STRICT-JSON pattern) and no manual
            // function tools: browser_search performs its OWN live web walk.
          };
          const res = await fetch(`${AI_PROVIDERS.groq.baseUrl}/chat/completions`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${key}`,
            },
            body: JSON.stringify(body),
            signal: controller.signal,
          });
          if (!res.ok) {
            const text = await res.text().catch(() => "");
            // RECOVERY (a): the 20b's «Parsing failed» under "hidden" — flip
            // to "parsed" and retry the SAME model once.
            if (res.status === 400 && /parsing failed/i.test(text) && attempt < 3) {
              reasoningFormat = "parsed";
              console.warn(
                `${LP} ${model} 400 «Parsing failed» under reasoning_format hidden → flipping to parsed (the measured 20b/120b split) and retrying`,
              );
              continue;
            }
            // RECOVERY (a2) (BLOG-RECOVERY 2026-10-20): the agentic «Tool
            // call validation failed» 400 — measured on the EN twin (run
            // 39403516194, gpt-oss-20b: "attempted to call tool 'assistant…'").
            // The model occasionally opens its walk with a bogus tool call;
            // one brief pause + retry of the SAME model is the remedy. A
            // second occurrence falls through to the honest throw below.
            if (
              res.status === 400 &&
              /tool call validation failed/i.test(text) &&
              attempt < 3
            ) {
              console.warn(
                `${LP} ${model} 400 «Tool call validation failed» (agentic quirk) → pausing 3s and retrying the same model`,
              );
              await sleep(3_000);
              continue;
            }
            // RECOVERY (b) (BLOG-RECOVERY 2026-10-20 — the classification
            // law above): EVERY 429 whose body is NOT daily-marked is a
            // per-minute transient (TPM/RPM buckets, hint or hint-less) —
            // wait Groq's own hint (+3s safety, floor 3s, cap 70s) and
            // retry the SAME model. Daily-class 429s (Limit/Used numbers,
            // hours hints) stay exhaustion: thrown + cooled below, exactly
            // as before. The old TPM-only wording check killed 15 daily
            // runs on hint-less per-minute 429s misread as exhaustion.
            if (res.status === 429 && attempt < 3 && !groq429DailyClass(text)) {
              const waitMs = Math.min(
                Math.max(parseGroqTpmRetryHint(text) + 3_000, 3_000),
                70_000,
              );
              if (deadline - Date.now() > waitMs + 10_000) {
                console.warn(
                  `${LP} ${model} 429 (per-minute class${groq429PerMinuteClass(text) ? " — hinted" : " — unmarked"}) → waiting ${waitMs}ms (Groq's own hint) and retrying`,
                );
                await sleep(waitMs);
                continue;
              }
            }
            throw new Error(
              // GROQ-2 diagnosis law: 500 chars cut the TPD body before
              // «Limit 200,000 · Used X · Requested Y · Please try again in
              // Zh» — the numbers that settle the reset-time question.
              `AI API error ${res.status} from groq (${model}+browser_search): ${text.slice(0, 1200)}`,
            );
          }
          // The response is OpenAI-compatible PLUS the browser_search
          // findings (measured: message.executed_tools[*].search_results.
          // results — the PRIMARY location) and, on older shapes, citation
          // arrays — the extractor accepts every documented location so a
          // live shape change degrades to an honest gate failure, never a
          // fake pass.
          // INF-19 (P2-3): the OpenAI-compatible `usage` block rides the
          // same response (Groq reports prompt/completion/total tokens on
          // every chat/completions call) — captured for the central meter.
          const data = (await res.json()) as {
            choices?: Array<{
              message?: {
                content?: string | null;
                reasoning?: string | null;
                reasoning_details?: Array<{ text?: unknown } | null> | null;
                executed_tools?: unknown;
                citations?: unknown;
                annotations?: unknown;
              } | null;
            }> | null;
            citations?: unknown;
            annotations?: unknown;
            x_groq?: { citations?: unknown } | null;
            usage?: {
              prompt_tokens?: number | null;
              completion_tokens?: number | null;
              total_tokens?: number | null;
            } | null;
          } | null;
          const armUsage: AIUsageSnapshot | undefined = data?.usage
            ? {
                promptTokens: Number(data.usage.prompt_tokens) || 0,
                completionTokens: Number(data.usage.completion_tokens) || 0,
                totalTokens:
                  Number(data.usage.total_tokens) ||
                  (Number(data.usage.prompt_tokens) || 0) + (Number(data.usage.completion_tokens) || 0),
              }
            : undefined;
          const msg = data?.choices?.[0]?.message;
          // Content fallbacks (the OR-arm content→reasoning law, mirrored for
          // Groq — LIVE-MEASURED on the 20b+parsed flip path, blog run
          // 39062486597: reasoning models sometimes answer with an EMPTY
          // content channel and the actual text in reasoning_details /
          // reasoning — read every documented location instead of failing
          // "empty response".)
          let content: string =
            typeof msg?.content === "string" && msg.content.trim()
              ? msg.content
              : "";
          if (!content && Array.isArray(msg?.reasoning_details)) {
            content = msg.reasoning_details
              .map((r) => (typeof r?.text === "string" ? r.text : ""))
              .filter(Boolean)
              .join("\n");
          }
          if (!content && typeof msg?.reasoning === "string") {
            content = msg.reasoning;
          }
          const sources = mergeDedupedSources(
            urlSourcesFromExecutedTools(msg?.executed_tools),
            urlSourcesFromCitations(msg?.citations),
            urlSourcesFromAnnotations(msg?.annotations),
            urlSourcesFromCitations(data?.citations),
            urlSourcesFromAnnotations(data?.annotations),
            urlSourcesFromCitations(data?.x_groq?.citations),
          );
          // HONEST EVIDENCE GATE — no executed-tools/search/citation URLs =
          // not built on live search.
          if (!content.trim() || sources.length === 0) {
            // BLOG-RECOVERY 2026-10-20: a 200-empty (or evidence-less) walk
            // right after a sibling grounded call on the same free-tier
            // bucket is the measured starvation shape (39403516194 EN
            // twin: 120b answered 200-empty at 09:51:44, 5s after the AR
            // walk's success). ONE pause + re-walk of the SAME model before
            // the honest failure — every retry is still a REAL
            // browser_search call and the evidence gate runs per attempt.
            if (attempt < 3) {
              console.warn(
                `${LP} ${model} 200 ${!content.trim() ? "empty content" : "no search evidence"} → pausing 2s and re-walking (starvation class, attempt ${attempt}/3)`,
              );
              await sleep(2_000);
              continue;
            }
            throw new Error(
              `AI provider groq (${model}+browser_search) returned ${
                !content.trim()
                  ? "an empty response"
                  : "no web-search evidence (executed_tools/search_results/citation URLs)"
              } — the answer was not built on live search`,
            );
          }
          if (failures.length > 0) {
            console.warn(
              `${LP} ${model}+browser_search (reasoning_format ${reasoningFormat}) succeeded after ${failures.length} earlier model failure(s)`,
            );
          }
          // R2 meter: the agentic browser_search arm's successful walk.
          // INF-19: the REAL usage Groq reported for this walk rides the
          // attempt — recorded (with the free-tier cost) instead of the
          // chars/4 estimate whenever it was present.
          meterTap(
            options.tag,
            "groq",
            `${model}+browser_search`,
            "ok",
            Date.now() - t0,
            armUsage ? undefined : Math.ceil(prompt.length / 4) + Math.ceil(content.length / 4),
            armUsage,
          );
          return {
            text: content.trim(),
            provider: "groq",
            model,
            grounding: { searchQueries: [], sources },
          };
        } catch (e) {
          const msg = e instanceof Error ? e.message : String(e);
          lastErr = msg;
          // R2 meter: the arm's failed walk (quota-class vs ordinary fail).
          meterTap(
            options.tag,
            "groq",
            `${model}+browser_search`,
            meterQuotaClass(msg) ? "quota" : "fail",
            Date.now() - t0,
          );
          // A per-minute 429 (TPM/RPM bucket — seconds hint or per-minute
          // words, NO daily markers) is TRANSIENT, never a sustained
          // exhaustion — it must NOT poison the 30-min quota registry (the
          // measured "Please try again in 2.7s" class + the hint-less RPM
          // variant that killed 15 daily runs). Daily-class 429s and every
          // other exhaustion class still cool, exactly as before.
          const isPerMinute429 = /\b429\b/.test(msg) && !groq429DailyClass(msg);
          if (!isPerMinute429) {
            const cls = classifyForCooldown(msg);
            if (cls) {
              // KEY-scoped for AUTH-class failures (pool >1 key — a dead/
              // revoked key never freezes its healthy sibling; the chain
              // walk's dual-key law), model-scoped otherwise as before.
              const keyScopedAuth = keys.length > 1 && GROQ_AUTH_KEY_CLASS_RE.test(msg);
              markCooldown(
                keyScopedAuth ? `grounded:groq:key#${keyNo}` : cdScope,
                `${cls}: ${msg.slice(0, 120)}`,
              );
            }
          } else {
            console.warn(
              `${LP} ${model} per-minute 429 exhausted its retries — NOT cooling the 30-min registry (transient bucket)`,
            );
          }
          console.warn(`${LP} key#${keyNo} ${model}+browser_search failed: ${msg.slice(0, 180)}`);
          failures.push(`[key#${keyNo} ${model}+browser_search] ${msg.slice(0, 240)}`);
          break; // the recovery loops `continue` — a thrown error ends this key's attempts
        } finally {
          clearTimeout(timer);
        }
      }
      // KEY-SWITCH law (the chain walk's dual-key law, mirrored): an
      // AUTH-class failure (401/403/invalid key) names ONE key — switch to
      // the sibling for the SAME model walk. Quota/other classes stay
      // model-scoped: the ladder moves on to the next model.
      if (
        lastErr &&
        GROQ_AUTH_KEY_CLASS_RE.test(lastErr) &&
        keyIdx < candidateKeys.length - 1
      ) {
        console.log(
          `${LP} key#${keyNo} auth-class failure → switching Groq key for ${model}+browser_search`,
        );
        continue;
      }
      break;
    }
  }
  throw new Error(
    `callGroqGroundedSearch: every configured Groq grounded model failed the REAL browser_search call (${models.length} model(s) × ${keys.length} configured key(s): ${models.join(", ")}) — no simulated/curated substitute is allowed (owner order 2026-10-06). Per-model errors: ${failures.join(" | ")}`,
  );
}

/**
 * THE CROSS-PROVIDER GROUNDED SEARCH (owner order 2026-10-16; ladder
 * RE-ORDERED by PHASE 5-A owner order 2026-10-31, FINAL language-split
 * state completed by PHASE 5-B owner order 2026-10-31 «دمج وتفعيل Exa» —
 * executing the Phase-4 §6-أ/§12-1 approved design): real-search arms in
 * MEASURED, task-appropriate failover order split by language —
 *   • ENGLISH walk (exa → tavily → groq → gemini dormant):
 *     Exa leads on the measured EN evidence quality (80/80 results · 46%
 *     authority domains · μ=529ms — Phase 3), then Tavily, then groq
 *     browser_search, then the dormant gemini arm.
 *   • ARABIC walk (tavily → groq → exa → gemini dormant):
 *     Tavily leads on the measured AR relevance (10/11 Arabic results vs
 *     Exa's 2/40 — Phase 3), groq browser_search second, then Exa WITH
 *     THE ENGLISH-EQUIVALENT QUERY (§6-أ — its semantic map answers
 *     Arabic intents with the English science literature), gemini last.
 *   Every position is a MEASURED task-type/efficiency/availability call —
 *   NO provider holds a forced priority (the owner's no-forced-priority
 *   law); quota-class failures cool an arm and the walk moves on.
 *   The OpenRouter `web` plugin arm was REMOVED from the effective ladder
 *   (P0-2: default model dead 404 + plugin bills credits 402 — two live
 *   proofs); its code stays above for direct diagnostics only.
 *   (NVIDIA NIM: no grounded-search capability — honestly excluded; it
 *    never receives a call on this path.)
 * A quota-class failure moves the walk to the NEXT provider; every arm
 * enforces the honest evidence gate; total failure = ONE honest aggregate
 * error naming every arm's state. The AR/EN pairing, workflow, and all
 * gates live ABOVE this layer (blog-research) and are untouched.
 */
export type GroundedArmId = "exa" | "tavily" | "groq" | "gemini";

const GROUNDED_ARM_IDS: readonly GroundedArmId[] = ["exa", "tavily", "groq", "gemini"];

/** Coerce an arbitrary string list into a deduplicated, order-preserving
 *  list of known arm ids (defensive — registry data and env overrides are
 *  both validated here; unknown ids are dropped, never guessed). */
function coerceArmIds(list: readonly string[]): GroundedArmId[] {
  const out: GroundedArmId[] = [];
  for (const raw of list) {
    const a = String(raw).trim().toLowerCase();
    if ((GROUNDED_ARM_IDS as readonly string[]).includes(a) && !out.includes(a as GroundedArmId)) {
      out.push(a as GroundedArmId);
    }
  }
  return out;
}

/** The registry's grounded ladder for a language — the SINGLE central
 *  source (the blog:research spec's grounding.armsAr/armsEn). The engine
 *  keeps NO second copy of the language split: reading it here is what
 *  makes the registry decision ACTUAL (frame 443 — owner order
 *  «استكمال توحيد منظومة الذكاء الاصطناعي», item 1). */
function registryArmsForLang(lang: "ar" | "en"): GroundedArmId[] {
  const spec = AI_FUNCTION_REGISTRY["blog:research"];
  const arms = spec?.grounding
    ? lang === "ar"
      ? spec.grounding.armsAr
      : spec.grounding.armsEn
    : null;
  return arms ? coerceArmIds(arms) : [];
}

/** The effective arm ladder — OWNED by the central registry (the §6-أ
 *  language-split FINAL state lives in ai-registry.ts blog:research
 *  grounding: EN leads Exa — measured 80/80 results · 46% authority ·
 *  μ=529ms; AR leads Tavily — measured 10/11 Arabic results vs Exa's 2/40
 *  — and reaches Exa THIRD with the English-equivalent query), EXECUTED
 *  here. Resolution order (frame 443):
 *    1. GROUNDED_ARM_ORDER env override wins whole (the deploy-free
 *       diagnostics/rollback handle — UNCHANGED law).
 *    2. `armOrder` — the policy the ROUTER passed (dispatchGrounded
 *       resolves it from the calling spec, or the frozen pre-unification
 *       ladder in AI_ROUTER_MODE=legacy); the engine only executes it.
 *    3. The registry's own blog:research ladder (direct engine callers —
 *       probes/canaries; a lang-less caller gets the EN order, the
 *       research JSON contract is English-keyed by construction).
 *  Then GEMINI_GROUNDED_ENABLED=0 drops the dormant gemini arm from
 *  whatever base won (the §6-أ kill-switch — UNCHANGED law).
 *  THE NO-FORCED-PRIORITY LAW: every slot is a measured
 *  efficiency/availability/quota/task-type decision and every arm fails
 *  over honestly — no provider is pinned by decree (owner order
 *  2026-10-31 «لا أولوية إجبارية لمزود بعينه»). */
export function groundedArmOrder(
  lang?: "ar" | "en",
  armOrder?: readonly string[],
): GroundedArmId[] {
  const override = coerceArmIds((process.env.GROUNDED_ARM_ORDER || "").split(","));
  if (override.length > 0) return override;
  const base =
    armOrder !== undefined ? coerceArmIds(armOrder) : registryArmsForLang(lang ?? "en");
  if (base.length === 0) {
    throw new Error(
      "groundedArmOrder: no usable arm ladder — the registry carries no grounded arms for blog:research and no armOrder policy was passed (single-source law: the engine refuses to guess a second copy)",
    );
  }
  return process.env.GEMINI_GROUNDED_ENABLED === "0"
    ? base.filter((a) => a !== "gemini")
    : base;
}

export async function callGroundedSearch(
  prompt: string,
  options: GroundedSearchOptions = {},
): Promise<GroundedSearchResult> {
  const armFailures: string[] = [];
  // FRAME 443: the ladder resolves through groundedArmOrder with the
  // router-passed policy (options.armOrder) — env handles still win inside.
  const arms = groundedArmOrder(options.lang, options.armOrder);

  for (let i = 0; i < arms.length; i++) {
    const arm = arms[i];
    try {
      const r =
        arm === "exa"
          ? await callExaSearch(prompt, options)
          : arm === "tavily"
            ? await callTavilySearch(prompt, options)
            : arm === "groq"
              ? await callGroqGroundedSearch(prompt, options)
              : await callGeminiGroundedSearch(prompt, options);
      if (armFailures.length > 0) {
        console.warn(
          `[grounded-search] ${arm} answered after ${armFailures.length} earlier arm failure(s)`,
        );
      }
      return r;
    } catch (e) {
      const msg = (e instanceof Error ? e.message : String(e)).slice(0, 600);
      armFailures.push(`[${arm}] ${msg}`);
      const next = i < arms.length - 1 ? arms[i + 1] : null;
      console.warn(
        `[grounded-search] arm ${i + 1}/${arms.length} (${arm}) failed${next ? ` → moving to ${next}` : " (last arm)"}: ${msg.slice(0, 180)}`,
      );
    }
  }

  // NVIDIA NIM — excluded BY DESIGN (no native web-search tool in its
  // OpenAI-compatible chat API): an ungrounded NIM answer is exactly the
  // «توليد عادي» the owner forbade as a search substitute.

  const cds = activeCooldowns();
  const ladder =
    process.env.GROUNDED_ARM_ORDER
      ? `custom (GROUNDED_ARM_ORDER=${process.env.GROUNDED_ARM_ORDER})`
      : options.lang === "ar"
        ? "tavily(search API) → groq(browser_search) → exa(search API, EN-equivalent query)"
        : "exa(search API) → tavily(search API) → groq(browser_search)";
  throw new Error(
    `callGroundedSearch: every grounded-search arm failed — ladder ${ladder}${
      process.env.GEMINI_GROUNDED_ENABLED === "0"
        ? " [gemini dormant arm DISABLED via GEMINI_GROUNDED_ENABLED=0]"
        : " → gemini(googleSearch, dormant last arm)"
    }. The openrouter web arm was REMOVED from the effective ladder (dead default model 404 + paid plugin 402 — P0-2, two live proofs). NVIDIA NIM has no grounded-search capability (honestly excluded). No simulated/curated substitute is allowed (owner order 2026-10-06). Arm errors: ${armFailures.join(" || ")}${cds.length ? ` || ACTIVE COOLDOWNS: ${cds.map((c) => `${c.scope} until ${new Date(c.until).toISOString()}`).join("; ")}` : ""}`,
  );
}

/**
 * Core: call any OpenAI-compatible chat completion endpoint.
 * Returns the assistant message text.
 *
 * Provider-specific notes:
 * - Anthropic's OpenAI-compat shim doesn't support response_format — we
 * skip it and rely on prompt-based JSON instructions.
 * - Gemini's OpenAI-compat shim accepts response_format but sometimes
 * returns 400 — same approach (skip it, use prompt instructions).
 * - Some reasoning models (gpt-oss, gemini-2.5-flash-thinking) return
 * empty `content` and put the actual text in `reasoning_details` /
 * `reasoning`. We fall back to those if `content` is empty.
 */
export async function callAI(
  prompt: string,
  options: CallAIOptions = {},
  configOverride?: Partial<AIConfig> | null,
): Promise<string> {
  const cfg = mergeOverride(configOverride);
  if (!cfg || !cfg.apiKey) {
    throw new Error(
      "AI provider not configured. Set OPENROUTER_API / GROQ_API_KEY / NVIDIA_API_KEY / GEMINI_API_KEY in your environment variables.",
    );
  }

  // GEMINI NATIVE ARM (Phase 343): translate to generativelanguage REST —
  // every other provider keeps the OpenAI-compatible path untouched.
  // (Phase 344: the grounding evidence, when requested, is consumed via
  // callGeminiGroundedSearch below — callAI's text-only contract is intact.)
  if (cfg.provider === "gemini") {
    const { text } = await callGeminiGenerate(cfg, prompt, options);
    return text;
  }

  // CLOUDFLARE NATIVE ARM (Phase 5-C / stage ج): Workers AI REST is not
  // OpenAI-compatible — translate here exactly like the Gemini arm.
  if (cfg.provider === "cloudflare") {
    const { text } = await callCloudflareGenerate(cfg, prompt, options);
    return text;
  }

  // F2-ج VISION (2026-11-30): the OpenAI-compatible chat-completions
  // multimodal content shape — when images ride the call, the user turn
  // becomes a parts array (text + image_url data URLs). Text-only calls
  // keep the plain string content (byte-identical to before). Only
  // vision-capable models should ever receive this (the vision chain's
  // law — groq llama-4-scout / openrouter :free vision ids).
  const hasImages = Array.isArray(options.images) && options.images.length > 0;
  const messages: Array<{ role: string; content: unknown }> = [];
  if (options.systemPrompt) {
    messages.push({ role: "system", content: options.systemPrompt });
  }
  if (hasImages) {
    messages.push({
      role: "user",
      content: [
        { type: "text", text: prompt },
        ...options.images!.map((img) => ({
          type: "image_url",
          image_url: { url: `data:${img.mimeType};base64,${img.data}` },
        })),
      ],
    });
  } else {
    messages.push({ role: "user", content: prompt });
  }

  const body: Record<string, unknown> = {
    model: cfg.model,
    messages,
    temperature: options.temperature ?? 0.7,
    max_tokens: options.maxTokens ?? 4096,
  };

  // GROQ JSON-MODE 400 GUARD (PHASE 177, 2026-09-11 — 14-day audit: 35 live
  // failures `code:"json_validate_failed"`): Groq validates json_object
  // output SERVER-SIDE and hard-rejects with HTTP 400 when a reasoning model
  // wraps output in prose or burns CoT. OpenRouter + NVIDIA NIM accept the
  // flag without server-side validation, so only they keep strict mode;
  // Groq relies on prompt JSON instructions + the 161.5-hardened parseJSON
  // (fenced/prose/truncation-tolerant extractor). Same pattern P1 already
  // uses (jsonMode:false) for its truncation-side failures.
  if (options.jsonMode && cfg.provider !== "groq") {
    body.response_format = { type: "json_object" };
  }

  const controller = new AbortController();
  const timeoutMs = options.timeoutMs ?? 60_000;
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${cfg.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${cfg.apiKey}`,
        // OpenRouter recommends these optional headers for attribution.
        ...(cfg.provider === "openrouter"
          ? {
              "HTTP-Referer": "https://alkemos.com",
              "X-Title": "Alkemos Blog CMS",
            }
          : {}),
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(
        `AI API error ${res.status} from ${cfg.provider}: ${text.slice(0, 500)}`,
      );
    }

    // Typed view of the OpenAI-compatible chat-completions response (only
    // the fields we consume — reasoning-model extras included).
    // INF-19 (P2-3): `usage` is part of the view — every OpenAI-compatible
    // provider (OpenRouter · Groq · NVIDIA NIM) reports it on non-streaming
    // responses; the tap below feeds the central meter with the REAL
    // counts instead of the chars/4 estimate.
    const data = (await res.json()) as {
      choices?: Array<{
        finish_reason?: string | null;
        message?: {
          content?: string | null;
          reasoning?: string | null;
          reasoning_details?: Array<{ text?: unknown } | null> | null;
        } | null;
      }> | null;
      usage?: {
        prompt_tokens?: number | null;
        completion_tokens?: number | null;
        total_tokens?: number | null;
      } | null;
    } | null;
    const choice = data?.choices?.[0];
    const msg = choice?.message;
    const finishReason =
      typeof choice?.finish_reason === "string" && choice.finish_reason
        ? choice.finish_reason
        : null;
    // Prefer `content`; fall back to `reasoning` / `reasoning_details` for
    // reasoning models (gpt-oss, gemini-thinking) that hide output there.
    let content: string | undefined = msg?.content ?? undefined;
    const contentWasEmpty = !content || content.trim().length === 0;
    if (!content && Array.isArray(msg?.reasoning_details)) {
      content = msg.reasoning_details
        .map((r) => (typeof r?.text === "string" ? r.text : ""))
        .filter(Boolean)
        .join("\n");
    }
    if (!content && typeof msg?.reasoning === "string") {
      content = msg.reasoning;
    }
    if (!content) {
      throw new Error(`AI provider ${cfg.provider} returned an empty response`);
    }
    // HONEST-COMPLETION LAW (frame 443 — the plan-ai-probe root cause,
    // measured on runs 40105018071 → 41203608645, every probe red since
    // 2026-10-24): a CoT reasoning model (groq gpt-oss-120b/20b under the
    // R3 TPM clamp) can burn its WHOLE max_tokens budget on reasoning and
    // return content:"" — the fallback above then hands the chain the raw
    // chain-of-thought as if it were the answer, the chain logs
    // "succeeded" (non-empty text), the caller's quality gate correctly
    // rejects it («model returned no meals array»), and the walk NEVER
    // reaches the next ladder entry — a mislabeled transport success that
    // starved nvidia/gemini on every measured run. The honest contract:
    // when the ONLY payload is reasoning AND finish_reason=length, the
    // model never produced an answer — fail THIS entry so the chain fails
    // over (finish_reason=stop keeps the reasoning fallback untouched:
    // models that legitimately answer in the reasoning channel).
    if (contentWasEmpty && finishReason === "length") {
      throw new Error(
        `${cfg.provider}/${cfg.model} spent the completion budget on reasoning and hit max_tokens before any final answer (finish_reason=length, no content) — honest failure, the chain moves to the next entry`,
      );
    }
    // INF-19: the REAL usage block of this attempt → the observation tap
    // (swallowed; absent when the provider did not report one).
    emitUsageTap(options, {
      promptTokens: data?.usage?.prompt_tokens,
      completionTokens: data?.usage?.completion_tokens,
      totalTokens: data?.usage?.total_tokens,
    });
    return content.trim();
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Call AI with an EXPLICIT single-provider config — NO hidden cross-provider
 * fallback. (2026-08-27 hardening: the previous silent "try the other
 * provider" stage made the chain mislabel WHICH provider/model actually
 * answered and swallowed quota errors, so the chain's own model ladder AND
 * the new dual-key switch inside `callFreeAIFallbackChain` could never fire.
 * The chain + race now own ALL fallback policy; this helper is exact.)
 */
export async function callAIWithFallback(
  prompt: string,
  options: CallAIOptions = {},
  configOverride?: Partial<AIConfig> | null,
): Promise<{ text: string; provider: AIProvider; model: string }> {
  const cfg = mergeOverride(configOverride);
  if (!cfg || !cfg.apiKey) {
    throw new Error("callAIWithFallback: no provider config/apiKey given");
  }
  const text = await callAI(prompt, options, configOverride);
  return { text, provider: cfg.provider, model: cfg.model };
}

/**
 * Phase 89 — streaming variant of callAI for a single explicit provider
 * config. Opens the request with stream:true and forwards raw content
 * deltas to onDelta as they arrive (OpenAI-compatible SSE). Returns the
 * FULL accumulated text.
 *
 * Reasoning deltas (gpt-oss etc.) are buffered silently and used only if
 * NO content deltas ever arrive — mirroring callAI's content→reasoning
 * fallback — so users never see thinking garbage live.
 *
 * Failure semantics (the chain's streaming contract):
 * - request-level failures (HTTP error, timeout, network) throw BEFORE
 *   any delta → the chain silently falls back to the next model.
 * - mid-stream failures (after ≥1 delta was forwarded) throw with the
 *   stream already consumed — the chain aborts (see callFreeAIFallbackChain).
 */
export async function callAIStream(
  prompt: string,
  options: CallAIOptions = {},
  configOverride?: Partial<AIConfig> | null,
  onDelta?: (chunk: string) => void,
): Promise<string> {
  const cfg = mergeOverride(configOverride);
  if (!cfg || !cfg.apiKey) {
    throw new Error("callAIStream: no provider config/apiKey given");
  }

  // GEMINI NATIVE ARM (Phase 343): SSE streaming via streamGenerateContent.
  if (cfg.provider === "gemini") {
    return callGeminiStream(cfg, prompt, options, onDelta);
  }

  const messages: Array<{ role: string; content: string }> = [];
  if (options.systemPrompt) {
    messages.push({ role: "system", content: options.systemPrompt });
  }
  messages.push({ role: "user", content: prompt });

  const body: Record<string, unknown> = {
    model: cfg.model,
    messages,
    temperature: options.temperature ?? 0.7,
    max_tokens: options.maxTokens ?? 4096,
    stream: true,
    // INF-19 (P2-3): request the usage block in the stream. OpenAI's SSE
    // contract: with stream_options.include_usage the FINAL chunk carries
    // `usage` (and empty choices). OpenRouter and Groq document exactly
    // this flag; NVIDIA NIM (vLLM-based) also accepts OpenAI-standard
    // stream_options — but to keep the request surface strictly to
    // documented behavior the flag rides only for providers with an
    // officially documented `include_usage` (the SSE parser below reads
    // `usage` opportunistically from ANY provider's chunk regardless).
    ...(cfg.provider === "openrouter" || cfg.provider === "groq"
      ? { stream_options: { include_usage: true } }
      : {}),
  };

  const controller = new AbortController();
  const timeoutMs = options.timeoutMs ?? 60_000;
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${cfg.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${cfg.apiKey}`,
        ...(cfg.provider === "openrouter"
          ? {
              "HTTP-Referer": "https://alkemos.com",
              "X-Title": "Alkemos EVO Chat",
            }
          : {}),
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(
        `AI API error ${res.status} from ${cfg.provider}: ${text.slice(0, 500)}`,
      );
    }
    if (!res.body) {
      throw new Error(`AI provider ${cfg.provider} returned no stream body`);
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let full = "";
    let reasoning = "";
    let finishReason: string | null = null;
    // INF-19 (P2-3): the usage block rides the FINAL SSE chunk when the
    // request asked for it (stream_options.include_usage) — or whenever a
    // provider sends it anyway. Captured here, emitted through the tap at
    // the successful return below.
    let usageBlock: {
      prompt_tokens?: number | null;
      completion_tokens?: number | null;
      total_tokens?: number | null;
    } | null = null;

    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      let nlIdx: number;
      while ((nlIdx = buffer.indexOf("\n")) !== -1) {
        const line = buffer.slice(0, nlIdx).trim();
        buffer = buffer.slice(nlIdx + 1);
        if (!line || line.startsWith(":")) continue; // SSE comment / keep-alive
        if (!line.startsWith("data:")) continue;
        const payload = line.slice(5).trim();
        if (payload === "[DONE]") continue;
        try {
          const evt = JSON.parse(payload);
          const choice = evt?.choices?.[0];
          const delta = choice?.delta;
          if (typeof choice?.finish_reason === "string" && choice.finish_reason) {
            finishReason = choice.finish_reason;
          }
          if (evt?.usage && typeof evt.usage === "object") {
            usageBlock = evt.usage;
          }
          if (typeof delta?.content === "string" && delta.content.length > 0) {
            full += delta.content;
            onDelta?.(delta.content);
          } else if (typeof delta?.reasoning === "string") {
            // reasoning models — buffered silently, never streamed to users
            reasoning += delta.reasoning;
          }
        } catch {
          // malformed SSE line — skip
        }
      }
    }

    const text = (full || reasoning).trim();
    if (!text) {
      throw new Error(`AI provider ${cfg.provider} returned an empty stream`);
    }
    // HONEST-COMPLETION LAW (frame 443 — the streaming twin of the callAI
    // guard): the stream produced ONLY buffered reasoning and ended with
    // finish_reason=length → the model burned its completion budget on
    // CoT before any user-visible answer. Handing the raw CoT back (the
    // `full || reasoning` fallback above) would mislabel a truncated
    // non-answer as success — fail this entry honestly so the chain (or
    // the SSE route) treats it as the failure it is. finish_reason=stop
    // keeps the reasoning fallback for models that legitimately answer
    // in the reasoning channel.
    if (!full && finishReason === "length") {
      throw new Error(
        `${cfg.provider}/${cfg.model} stream spent the completion budget on reasoning and hit max_tokens before any final answer (finish_reason=length, content never started) — honest failure`,
      );
    }
    // INF-19: the REAL usage block of this streamed attempt → the
    // observation tap (swallowed; absent when none was reported).
    emitUsageTap(options, {
      promptTokens: usageBlock?.prompt_tokens,
      completionTokens: usageBlock?.completion_tokens,
      totalTokens: usageBlock?.total_tokens,
    });
    return text;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Test that the configured provider responds. Returns a short sample message
 * on success, or throws on failure.
 */
export async function testConnection(
  override?: Partial<AIConfig> | null,
): Promise<{ ok: true; sample: string; provider: AIProvider; model: string }> {
  const sample = await callAI(
    "Reply with the single word: PONG",
    { temperature: 0, maxTokens: 10, timeoutMs: 15_000 },
    override,
  );
  const cfg = mergeOverride(override)!;
  return { ok: true, sample, provider: cfg.provider, model: cfg.model };
}

// SEO-COLLAPSE-AUDIT-2026-10-18 (topology fix, zero behavior change):
// parseJSON + repairTruncatedJSON moved VERBATIM to the leaf module
// ./parse-json.ts — client-bundled libs (ai-meal-planner, ai-workout-planner)
// must not import THIS module (it statically pulls the server-only
// ai-provider-cooldown → node:fs into their chunks; Turbopack died on
// /(ar)/ar/ai-meal-planner/page). Re-export keeps every server importer
// stable.
export { parseJSON } from "./parse-json";

/* -------------------------------------------------------------------------- */
/* Free OpenRouter models — shared list                                        */
/* -------------------------------------------------------------------------- */

/**
 * Free OpenRouter models available to both execution paths.
 * Order: LARGEST/STRONGEST first.
 *
 * PHASE 177 (2026-09-11 audit): the two gemma ids (0.4% / 0% live success
 * — permanently 429'd upstream shared pool) and nemotron-3.5-lightning:free
 * (0% — «DEGRADED» 400s) were REMOVED so no future wiring can resurrect a
 * dead id from this list. Live-verified survivors only.
 *
 *   - nvidia/nemotron-3-ultra-550b-a55b : 550B total / 55B active, 1M ctx → STRONGEST (48% live)
 *   - nvidia/nemotron-3-super-120b-a12b : 120B / 12B active  → MIDDLE (48% live)
 */
// ─────────────────────────────────────────────────────────────────────────
// UNIFIED AI FALLBACK CHAIN — OpenRouter + Groq + NVIDIA interleaved by strength
//
// OWNER DIRECTIVE (2026-08-27; NVIDIA added 2026-09-09): the ONLY sequential
// execution path in the platform. Used by EVO chat, plan generation, article
// generation (EN+AR), topic picking, research, and admin AI tools.
//
// Strategy:
//   Walk INTERLEAVED_STRONGEST_CHAIN in order — strongest model from ANY
//   provider first. If a provider's key is missing its entries are skipped.
//
// Vercel Hobby budget guarantee (60s function cap):
//   maxModels defaults to 2 and each per-model timeout is hard-clamped so
//   that  maxModels × timeoutMs ≤ 52_000ms — the chain can NEVER exceed the
//   serverless wall clock, no matter what the caller passes.
//
// Returns { text, model, provider } on success. Throws on total failure.
// ─────────────────────────────────────────────────────────────────────────

export type FallbackChainOptions = CallAIOptions & {
  /** Max entries of the interleaved chain to try (default 2). */
  maxModels?: number;
  /** "strongest" (default) = quality-first interleave.
   *  "fast"      = speed-first order for interactive streaming chat.
   *  "vision"    = F2-ج (2026-11-30): the vision-capable ladder — the ONLY
   *               chain images may ride (gemini inlineData native + groq
   *               llama-4-scout + openrouter :free vision twins). Static
   *   order like "fast" (no 3-way rotation — the rotated leads are
   *   text-only models that would hallucinate over an image). */
  chain?: "strongest" | "fast" | "vision";
  /** UNIVERSAL SWITCHER COVERAGE (2026-08-27 owner directive "نظام التبديل
   *  يتعمل لكل منظومة"): every subsystem labels its own chain calls so any
   *  log line always proves WHICH system used WHICH provider/model/key —
   *  e.g. "evo-chat", "plan:workout", "blog:content-ar". Observational
   *  only — it NEVER changes model ordering or fallback policy.
   *  (Inherited from CallAIOptions since Phase 343 — the tag now also feeds
   *  per-feature Gemini usage counters.) */
  tag?: string;
  /** Phase 89 — TRUE TOKEN STREAMING: when provided, raw content deltas
   *  stream to this callback as they arrive from the provider.
   *  Fallback contract: attempts fail over silently ONLY while nothing
   *  has been streamed yet; once the first delta reaches the user, a
   *  mid-stream failure aborts the whole chain (the caller decides what
   *  the user sees — the route sends an SSE error event). */
  onDelta?: (chunk: string) => void;
  /** ADSENSE-READINESS-AUDIT-CLOSURE (2026-12-24, owner order «افحص تعثر
   *  النشر العربي المجدول … نفّذ الإصلاحات التي تسمح بها الحوكمة») —
   *  CALLER-CONTRACT GATE: the JSON-CONTRACT GATE's (§8 law 2) exact
   *  semantics extended to caller-owned CONTENT contracts. When set, the
   *  winning text is checked BEFORE success is counted: a violation
   *  (non-null return) is an HONEST FAILURE of that entry — the throw
   *  lands in the catch → metered "fail" → the walk fails over to the
   *  next entry. Born from the 2026-12-24 AR stall class (run 51581749532):
   *  a sub-floor ~900-word draft from the first gemini tail counted as
   *  chain SUCCESS because the floor check ran OUTSIDE the chain, so the
   *  ×3 fresh-process step retry re-rolled the same model byte-identically
   *  (935/964/866 words < the 1000-word execution floor) and the second
   *  tail was never reached. The validator receives the RAW response
   *  text; the caller owns the contract (parse + measure + threshold —
   *  single source, e.g. BLOG_EXECUTION_WORD_FLOOR). Absent = pre-gate
   *  behavior verbatim (no validation, no budget consumed). */
  validate?: (text: string) => string | null;
};

/** Total time budget reserved for the whole chain (Vercel Hobby-safe).
 *  Override ONLY in non-Vercel execution contexts (native GitHub Actions
 *  runner via scripts/blog-runner) by setting AI_CHAIN_TOTAL_BUDGET_MS
 *  (e.g. 180000) so full-length articles are generated without the 52s
 *  Hobby clamp. Default stays 52_000 — Vercel behavior unchanged. */
const CHAIN_TOTAL_BUDGET_MS =
  Number(process.env.AI_CHAIN_TOTAL_BUDGET_MS) || 52_000;
const DEFAULT_CHAIN_MODELS = 2;

/* ── R3 (Execution-Path Audit 2026-09-29) — Groq per-entry max_tokens clamp ──
 * Groq's free tier enforces an 8k TPM ceiling COUNTING prompt AND max_tokens.
 * Pre-R3 the guard dropped EVERY groq entry whenever the whole-request
 * estimate exceeded the window — evicting the platform's most reliable
 * provider (gpt-oss-120b, 85.3% live survival) from exactly the heaviest
 * calls (P2 content est ~8.7k · P4 review est ~10.4–11.1k · legacy
 * latin-repair ~9.5k). R3 makes the decision PER ENTRY: when the caller's
 * maxTokens does not fit, a groq entry is CLAMPED to the remaining window
 * (window − promptTokens − reserve) and STAYS in the chain as long as the
 * clamp keeps ≥ GROQ_CLAMP_FLOOR output tokens; below the floor the entry
 * is dropped exactly as before (P4-review-class payloads stay
 * openrouter/nvidia-only BY DESIGN — the floor is not met there).
 * ROLLBACK: GROQ_MAX_TOKENS_CLAMP=0 restores the pre-R3 global drop
 * verbatim (same log line, same filtering). */
const GROQ_TPM_WINDOW = 7_200; // conservative request ceiling under Groq's 8k TPM (guard heritage)
const GROQ_TPM_RESERVE = 800; // safety reserve — unchanged from the original guard formula
const GROQ_CLAMP_FLOOR = 3_800; // min output room a clamped groq entry must keep, else it is dropped

/* ── CHAIN MODEL CAPABILITY LIMITS (AI-PROVIDERS-REPAIR 2026-12-20,
 * owner order «تُراعى حدود التوكنز الفعلية قبل إرسال الطلب») ──────────────
 *
 * Static MEASURED limits for every model that rides the global chains —
 * read from the providers' LIVE catalogs on 2026-12-20 (battery run
 * #50646035681, scripts/ai-providers/model-battery.mts): the catalogs
 * publish context_length / max_completion_tokens and the engine now
 * honors them BEFORE the network call instead of discovering a 400/413
 * per attempt. Entries whose prompt+output estimate exceeds the model's
 * context are DROPPED honestly for the call; a caller maxTokens above
 * the model's output ceiling is CLAMPED to the ceiling. The Groq R3 TPM
 * clamp stays a SEPARATE mechanism (request-size vs free-tier per-minute
 * window) and composes with this one.
 *
 * Re-audit law (161.2): the table carries only chain entries; when the
 * chain changes, re-measure the battery and update this table in the
 * SAME commit. */
export type AIModelLimits = { context: number; maxOutput: number };

export const CHAIN_MODEL_LIMITS: Record<string, AIModelLimits> = {
  // Groq live catalog 2026-12-20 (three instruct-class models remain):
  "openai/gpt-oss-120b": { context: 131_072, maxOutput: 65_536 },
  "openai/gpt-oss-20b": { context: 131_072, maxOutput: 65_536 },
  "qwen/qwen3.8-27b": { context: 131_072, maxOutput: 16_384 },
  // NVIDIA NIM live catalog 2026-12-20:
  "nvidia/nemotron-3.5-super-vl-120b-a12b": { context: 1_000_000, maxOutput: 65_536 },
  "nvidia/nemotron-3.5-lightning-30b-a3b": { context: 1_000_000, maxOutput: 65_536 },
  "qwen/qwen4-35b-a3b": { context: 1_000_000, maxOutput: 65_536 },
  // OpenRouter :free twins live catalog 2026-12-20 (context 1M class):
  "z-ai/glm-5.3:free": { context: 1_048_576, maxOutput: 65_536 },
  "nvidia/nemotron-3.5-super-vl:free": { context: 1_000_000, maxOutput: 65_536 },
  // Gemini native ListModels 2026-12-20 (the lite families — the measured
  // stable survivors of the battery):
  "gemini-flash-latest": { context: 1_048_576, maxOutput: 65_536 },
  "gemini-flash-lite-latest": { context: 1_048_576, maxOutput: 65_536 },
  "gemini-3.1-flash-lite": { context: 1_048_576, maxOutput: 65_536 },
  "gemini-3.5-flash": { context: 1_048_576, maxOutput: 65_536 },
  "gemini-3.5-flash-lite": { context: 1_048_576, maxOutput: 65_536 },
  "gemini-3.8-flash": { context: 1_048_576, maxOutput: 65_536 },
};

/** Limits lookup for a chain entry (provider-agnostic by model id). */
export function chainModelLimits(provider: AIProvider, model: string): AIModelLimits | null {
  if (provider === "cloudflare") return null; // CF role models carry their own contract
  return CHAIN_MODEL_LIMITS[model] ?? null;
}

/** Clamp + drop decision for one entry against the caller's estimate.
 *  Returns the clamped maxTokens, or null when the entry must be DROPPED
 *  for this call (prompt alone already exceeds the model's context). */
export function clampEntryToModelLimits(
  limits: AIModelLimits,
  promptTokens: number,
  callerMaxTokens: number,
): number | null {
  if (promptTokens + 512 >= limits.context) return null; // no output room at all
  const byContext = Math.min(callerMaxTokens, limits.context - promptTokens - 512);
  return Math.max(256, Math.min(callerMaxTokens, limits.maxOutput, byContext));
}

/**
 * Interleaved strongest-free-models chain.
 *
 * PHASE 177 (2026-09-11, 14-day live audit of 470 GHA runs / 1655 chain
 * attempts — owner order «الجودة القصوى»): three entries were PURGED as
 * dead weight. Their measured per-attempt success over the window:
 *   - google/gemma-4-31b-it:free        1/263  (0.4%) — Google AI Studio
 *     upstream shared pool permanently 429-rate-limited
 *   - google/gemma-4-26b-a4b-it:free    0/146  (0.0%) — same dead pool
 *   - nvidia/nemotron-3.5-lightning:free 0/26  (0.0%) — OpenRouter's Nvidia
 *     backend rejects it with 400 «DEGRADED function cannot be invoked»
 *     plus per-attempt timeouts
 * They burned ~435 chain slots in 14 days BEFORE the ladder ever reached a
 * healthy provider. Purging them = every fallback step is now live-verified
 * reachable (Groq 84.6% · NVIDIA NIM 69.8% · OpenRouter strongest-entry
 * 48.1%). Catalog ids retire silently (lesson 161.2) — re-audit by LIVE
 * CALL data before ever re-adding one.
 *
 * Order (strongest → weakest, interleaved):
 *   1. OpenRouter: nvidia/nemotron-3-ultra-550b-a55b (550B — strongest overall; 48% live)
 *   2. Groq: openai/gpt-oss-120b (120B — best live success 85.3%)
 *   3. NVIDIA: nvidia/nemotron-3-super-120b-a12b (120B MoE/12B active — NIM flagship, strong Arabic — 77.8% live)
 *   4. Groq: openai/gpt-oss-20b (20B — fast, good quality — 82.6% live)
 *   5. NVIDIA: nvidia/nemotron-3-ultra-550b-a55b (550B/55B active — strongest NIM, latency-tolerant slot)
 *   6. Groq: qwen/qwen3.8-27b (27B — good Arabic; GROQ-2 2026-10-17: 3.6
 *      retired — the live account list (run 38844967928 DIAG) holds 3.8)
 *   7. OpenRouter: nvidia/nemotron-3-super-120b (120B — balanced; 47.9% live)
 *   [8. Groq compound-beta — PURGED GROQ-2 2026-10-17: Groq decommissioned
 *      the compound system 2026-09-21 (groq/compound + compound-mini); every
 *      call 404s and the account's live model list holds ZERO compound ids —
 *      the Phase-177 dead-weight purge law applies.]
 *
 * Groq free tier has an 8000 TPM limit; interleave spreads load across all
 * three providers instead of exhausting one before touching the next.
 * NVIDIA NIM entries (2026-09-09, LIVE-VERIFIED against integrate.api.nvidia.com
 * with the owner key — run 34350583104): nemotron-3 ids are the DIRECT NIM twins
 * of the OpenRouter :free ids above. LESSON (161.2): the original picks
 * (meta/llama-3.3-70b-instruct · nvidia/llama-3.3-nemotron-super-49b-v1 ·
 * meta/llama-3.1-8b-instruct) went END-OF-LIFE 2026-08-26 (HTTP 410 Gone) —
 * catalog ids can retire at any time; verify by LIVE CALL, never by name.
 */
/** INF-4 (audit AI-GENERATION-PIPELINES 2026-11-15, P2-2 — observable
 *  quality tier): every chain entry declares the QUALITY CLASS of the
 *  answers it can serve. "strong" = the measured big/verified performers
 *  (550B nemotron twins, gpt-oss 120B/20B — live-measured survivors).
 *  "tail" = the degradation tail the audit named (qwen-3.8-27b at 27B and
 *  gemini-3.5-flash at 24.4% weekly availability): after the strong head
 *  is exhausted, a 7,000-token Arabic JSON plan may be answered by one of
 *  these — a "correctly-shaped but thin" plan that passed every gate.
 *  The tier rides the chain RESULT (qualityTier) so callers can persist
 *  and surface it; it NEVER blocks the walk (tagging, not restriction —
 *  the P2-2 chosen remedy). Default for untagged entries (the CF agile
 *  role leads — measured-stable for their roles) is "strong". */
export type AIQualityTier = "strong" | "tail";

export type AIChainEntry = { provider: AIProvider; model: string; tier?: AIQualityTier };

export const INTERLEAVED_STRONGEST_CHAIN: AIChainEntry[] = [
  // GEMINI-FIRST LAW (343) — CANCELLED (owner order 2026-10-31, Phase 5-A
  // «إلغاء قانون Gemini-First نهائيًا، بما يشمل السلاسل الثقيلة»): the
  // gemini entry no longer leads — the pre-343 ladder below is restored as
  // the effective head, the 3-way lead rotation (openrouter → groq →
  // nvidia) runs on EVERY call again (see callFreeAIFallbackChain), and
  // gemini rides as the ordinary TAIL entry — a last-resort lottery ticket
  // positioned on measured AVAILABILITY (66/271 weekly success = 24.4%,
  // the worst of the four providers — gemini-weekly-usage-report.md week
  // 2026-10-18→24), NOT on output quality. With no GEMINI_API_KEY the
  // entry is skipped without consuming attempt budget (unchanged).
  // GEMINI_MODEL still overrides at runtime; the 344 model switch
  // (3.8-flash → 3.5-flash, measured 503-overload evidence) stays.
  // AI-PROVIDERS-REPAIR (2026-12-20, owner order «اكتشاف النماذج المتاحة
  // حاليًا … واختبر المرشحين فعليًا»): the WHOLE head is rebuilt from the
  // LIVE model battery (3 rounds, GHA runs #50646035681 → #50650563761 —
  // scripts/ai-providers/model-battery.mts; per-task T1 JSON / T2 Arabic /
  // T3 P2-class / T4 P4-class against the REAL credentials). The measured
  // state that forced the rebuild: BOTH 550B nemotron twins (the old #1
  // and #4) answer HTTP 400 «Function id … not found / Provider returned
  // error» live (measured in every round AND in the 2026-12-19→20
  // production failures) while BOTH catalogs still list them — the 161.2
  // live-call law applied to the whole head.
  //
  // AI-PROVIDERS-REPAIR-R2 3-round battery re-run (2026-12-20, runs
  // #50677343288/#50677356668/#50679589098 — the FIRST run of the
  // production-shaped T4): every survivor re-measured on the REAL P4
  // review payload (1111-word draft, est 11,080, 6400 output window).
  //
  // groq/gpt-oss-120b — T1 447ms · T2 1.7s · T3 P2-class 4.6s/1571w all
  // PASS (the anchor claim: the P2-class heavy writing call); the
  // production-shaped T4 FAILED 3/3 DETERMINISTICALLY (1088/1088/940
  // words < the 1111-word draft — a systematic shrink — plus H2 loss
  // 6/7, 5/7, 6/7). The pre-R2 "T4 3.6s pass" was an artifact of the
  // retired 700-word miniature (gap 1) and is RETIRED with it — NO P4
  // capability is claimed for groq (the R3 TPM guard drops every groq
  // entry from a P4-shaped walk by arithmetic regardless).
  // groq/qwen3.8-27b — T1+T2+T3 pass measured; T4 quota-blocked in the
  // re-run (429 on both attempts, 86ms/194ms — quota is NEVER success):
  // the T3-pass tail seat stands, heavy-class T4 evidence unmeasured.
  // gemini/gemini-3.1-flash-lite — THE production-shape survivor: T4
  // 3/3 PASS (6.7s/6.4s/5.6s — the ONLY model with a consistently
  // completed review that preserves length + H2 sequence + FAQ).
  // gemini/gemini-flash-lite-latest — T4 1/3 (R1 pass 5.1s · R2
  // unparseable review JSON · R3 length shrink 1076 < 1111).
  // gemini/gemini-3.5-flash-lite — T4 1/3 (two length shrinks 1091/
  // 1032 < 1111): stays off the heavy chain (kept for the vision
  // ladder, whose payload class it still measures).
  //
  // Honest exclusions (measured, 2026-12-20): nvidia/qwen4-35b-a3b
  // passed all four BUT at 76s/225s/125s latencies — over every
  // production timeout (P1 110s · P2/P4 150s): NO NIM model completes
  // within production budgets today (lightning-30b-a3b burned even T1's
  // 400t budget on reasoning twice; super-vl-120b-a12b burned T2) — the
  // 3-way lead rotation keeps NVIDIA configured (a healthy future NIM
  // model re-enters by battery evidence) but no entry carries it.
  // gemini-3.5-flash (429 daily-quota / 22-45s hangs) is replaced by the
  // measured lite families. groq gpt-oss-20b (T3 fail: 760 words,
  // finish=stop) leaves the HEAVY chain (it keeps the fast chain — T1/T2
  // measured).
  // AI-PROVIDERS-REPAIR-R2 (owner order 2026-12-21, independent-review
  // gap 2 «أخرج nvidia/nemotron-3.5-super-vl:free من السلسلة الثقيلة؛ لم
  // يجتز T3 ولم يُختبر في T4»): the OpenRouter super-vl lead is REMOVED
  // from the strongest chain — its measured battery state is T1+T2 pass
  // ONLY (T3 answered the free tier's 50-req/day cap 429, T4 was never
  // reached), so it carries NO heavy-class evidence and must not lead a
  // heavy chain. It rides the FAST chain's LAST tail instead (the light
  // path — its T1/T2 passes ARE the light-class measurements) as the
  // independent-provider last resort. It re-enters the strongest chain
  // ONLY on a measured T3+T4 battery pass (the 161.2 live-call law).
  // The OR free-tier daily cap also burns heavy calls honestly on the
  // fast path (a 429 fails over to the gemini tail) — the dual-key pool
  // carries the light-task budget.
  { provider: "groq", model: "openai/gpt-oss-120b" },
  // ^ the measured T1+T2+T3 anchor (P2-class heavy writing — the
  // production-shaped T4 is a measured 3/3 FAIL for it, see above);
  // per-model TPD 429s cool ONLY this model (the 2026-12-20 scope fix —
  // the sibling buckets stay live).
  // INF-4 tail entry #1 (27B — small-model degradation slot; measured
  // T1+T2+T3 pass; T4 quota-blocked this window — availability proven,
  // the quality tier stays a judgment).
  { provider: "groq", model: "qwen/qwen3.8-27b", tier: "tail" },
  // The gemini tails — the measured lite families, RE-RANKED by the
  // 3-round production-shaped T4 (each bills its OWN free-tier bucket;
  // a 503/429 on one falls through to the next). INF-4 tail entry #2 —
  // THE 3/3 production-shape survivor (the only consistent completed
  // review): rides FIRST among the gemini tails, ahead of its sibling
  // that answered 1/3 — the measured re-ranking law applied inside the
  // same provider (161.2, no catalog presence or historical latency
  // outranks a battery verdict).
  { provider: "gemini", model: "gemini-3.1-flash-lite", tier: "tail" },
  // INF-4 tail entry #3 — the cross-family last resort (T4 1/3 on the
  // production shape: R1 pass, R2 unparseable JSON, R3 length shrink —
  // demoted below its 3/3 sibling by the same measured law).
  { provider: "gemini", model: "gemini-flash-lite-latest", tier: "tail" },
];

/** Alternating-lead rotation counter (see callFreeAIFallbackChain below). */
let chainCallSeq = 0;
/** Round-robin cursor across configured OpenRouter accounts (dual-key pool). */
let orKeyCursor = 0;
/** Round-robin cursor across configured Groq keys (dual-key pool —
 *  the orKeyCursor precedent, GROQ-DUAL-KEY-POOL 2026-12-21). */
let groqKeyCursor = 0;

/** TEST-ONLY seam (the ai-provider-cooldown `__resetCooldownForTests`
 *  precedent, added PHASE 5-A): resets the 3-way lead-rotation counter so
 *  chain canaries are DETERMINISTIC under the restored rotation (the
 *  gemini-first law's rotation suspension — which made chain order static
 *  for key-configured tests — was cancelled 2026-10-31). Never called by
 *  production code. */
export function __resetChainRotationForTests(): void {
  chainCallSeq = 0;
  orKeyCursor = 0;
  groqKeyCursor = 0;
}

/**
 * OWNER DIRECTIVE #1 (2026-08-27): EVO chat needs “very fast free models
 * with accurate replies”. Speed-first ordering of VERIFIED model ids only
 * (same ids as the strong chain — no untested endpoints), starting from
 * the smallest/lowest-latency entries. Interactive streaming paths opt in
 * explicitly via options.chain="fast"; default behavior is unchanged.
 *
 * PHASE 177 (2026-09-11 audit): purged the two dead entries
 * (openrouter/nemotron-3.5-lightning:free 0/26 «DEGRADED» 400s ·
 * openrouter/google/gemma-4-26b-a4b-it:free 0/146 upstream 429s) and
 * promoted groq/gpt-oss-120b (85.3% live success — the platform's best)
 * ABOVE nvidia/lightning-30b-a3b (33.3% live): gpt-oss-120b rides Groq's
 * LPU so its TTFT (~1-2s) still honors the speed law while its accuracy
 * is strictly better. lightning-30b-a3b keeps a slot as the Groq-quota
 * relief valve. Small chat payloads fit Groq's 8k TPM easily, so two
 * consecutive Groq entries up front are safe (a 429 falls through fast).
 */
export const INTERLEAVED_FAST_CHAIN: AIChainEntry[] = [
  // GEMINI-FIRST LAW (343) — CANCELLED (owner order 2026-10-31, Phase 5-A):
  // the pre-343 speed ladder is restored as the head (groq-first speed
  // law intact — gpt-oss-20b leads) and gemini rides as the ordinary TAIL
  // entry (last-resort; the fast chain never rotates BY DESIGN). With no
  // GEMINI_API_KEY the entry is skipped without consuming attempt budget.
  // GEMINI_MODEL still overrides at runtime.
  //
  // AI-PROVIDERS-REPAIR (2026-12-20, live battery round 3 — GHA run
  // #50650563761): the OLD nvidia/lightning-30b-a3b tail burned even
  // T1's 400-token budget on reasoning TWICE (finish=length, rounds 1+3)
  // — a thinking model that cannot fit a chat answer in a small window;
  // it is REPLACED by groq/qwen3.8-27b (measured T1 94-383ms + clean
  // MSA T2 pass + stable across draws — the honest small-model slot).
  // The gemini tail is upgraded to gemini-3.1-flash-lite: measured T1
  // 381ms (the fastest gemini today) with a CLEAN four-test sweep — the
  // old gemini-3.5-flash tail 429'd its 20/day quota and hung 22-45s in
  // the same battery.
  { provider: "groq", model: "openai/gpt-oss-20b" }, // smallest — usually <1s TTFT (T1 439ms/T2 1.2s measured)
  { provider: "groq", model: "openai/gpt-oss-120b" }, // quality slot, still LPU-fast (85.3% live)
  // INF-4 tail entry (27B — the small-model degradation slot of the
  // speed ladder; measured T1 94ms + stable clean MSA; per-model TPD
  // bucket, so it relieves a gpt-oss TPD burn honestly).
  { provider: "groq", model: "qwen/qwen3.8-27b", tier: "tail" },
  // INF-5 (audit AI-GENERATION-PIPELINES 2026-11-15, P0-5): the OpenRouter
  // `nvidia/nemotron-3-super-120b-a12b:free` tail entry is PURGED — the id
  // answered 404 «Not found for account» measured twice 2026-10-21 (16:28 +
  // 16:32 UTC, run 39632881785 — the same evidence that removed it from the
  // strongest chain at BLOG-RECOVERY-3 round-3). A dead slot here burned a
  // timeout on every fast-chain walk before the gemini tail. The id stays
  // out until a live probe measures it answering again (the 161.2 law).
  // The gemini tail (post-5-A position — SSE streaming-capable last resort;
  // AI-PROVIDERS-REPAIR 2026-12-20: gemini-3.1-flash-lite replaces
  // gemini-3.5-flash — measured all-four-test pass with T1 381ms, while
  // 3.5-flash 429'd its 20/day quota and hung 22-45s in the same battery).
  // INF-4 tail entry (last-resort lottery — same class as the strong chain's).
  { provider: "gemini", model: "gemini-3.1-flash-lite", tier: "tail" },
  // AI-PROVIDERS-REPAIR-R2 (owner order 2026-12-21, independent-review
  // gap 2 — «يمكن الاحتفاظ به في مسار خفيف مستقل إذا ثبتت ملاءمته
  // لذلك»): nvidia/nemotron-3.5-super-vl:free rides the FAST chain's
  // absolute LAST tail — the separate LIGHT path its measurements earn
  // (battery round 3: T1 1.75s pass + T2 14.2s clean-MSA pass at light
  // budgets; heavy-class evidence ABSENT — T3 429'd the free-tier daily
  // cap, T4 untested — so it is excluded from the strongest/heavy chain
  // entirely). Value here: the chain's ONLY OpenRouter entry — an
  // independent-provider last resort behind the groq trio and the gemini
  // lite tail (the OR free tier's 50 req/day per key + the dual-key pool
  // carry light asks easily). Slow for a speed chain by measurement
  // (1.75s T1) — hence LAST, never a lead. Keyless → skipped without
  // budget; a 429 fails over honestly to nothing (it IS the last
  // entry). Re-ranking only by a future battery's measured evidence.
  { provider: "openrouter", model: "nvidia/nemotron-3.5-super-vl:free", tier: "tail" },
];

/* ─────────────────────────────────────────────────────────────────────────
 * F2-ج VISION CHAIN (2026-11-30 — owner order «نفّذ دعم الصور في المحول
 * المناسب مع الحفاظ على توافق بقية مزودي الذكاء الاصطناعي» adopting the
 * MEAL-SCAN-COST-STUDY §6 recommendation · **LIVE-RECALIBRATED by the F2-ج
 * measurement frame, run 2026-11-29T17:48Z**): the ONLY ladder an image
 * may ride. Every entry is a VISION-capable model on a FREE key in the
 * bundle — and the LIVE measurement proved the study's backup paths are
 * DEAD on the free tiers today:
 *   ✗ groq meta-llama/llama-4-scout-17b-16e-instruct — 404 model_not_found
 *     on the live account: DEPRECATED for free/developer tiers 2026-07-17
 *     (console.groq.com/docs/deprecations — replacements are TEXT-ONLY;
 *     the study's March-2026 documentation predated the retirement).
 *   ✗ openrouter meta-llama/llama-4-scout:free — 404 «unavailable for free»
 *     (the study's own conditioning: «بشرط وجود موديل رؤية :free حي وقتها»
 *     — it is not alive).
 *   ✓ gemini — the ONLY free vision transport left. The lead stays
 *     gemini-3.5-flash; the tail adds the OTHER free gemini families
 *     (3.8-flash + 3.5-flash-lite) because each family bills its OWN
 *     quota/demand bucket (the GEMINI_GROUNDED_MODELS precedent — a 503
 *     demand spike on one falls through to the next; the measurement
 *     frame's first run hit exactly that 503 on 3.5-flash).
 * The vision chain NEVER rotates (the 3-way rotated leads are text-only
 * models — sending an image to a non-vision model is the hallucination
 * class the guard below throws on), never carries CF entries (§8 agile
 * roles only), and rides gemini FIRST by the owner's F2-ج order — a
 * scoped exception to the cancelled gemini-first law, documented in the
 * registry spec (ai-registry.ts diary:meal-scan) with its evidence.
 * ───────────────────────────────────────────────────────────────────────── */
export const INTERLEAVED_VISION_CHAIN: AIChainEntry[] = [
  // AI-PROVIDERS-REPAIR (2026-12-20, live battery round 3 — GHA run
  // #50650563761): the vision ladder is re-ranked by MEASUREMENT — the
  // old gemini-3.5-flash lead measured 22s T1 + daily-quota 429 on T2
  // and gemini-3.8-flash hung 45s on T2, while the LITE families swept
  // all four tests (flash-lite-latest 2.4s/4.4s/7.3s/4.3s · 3.1-lite
  // 381ms/1.4s/6.3s/8.4s · 3.5-lite 3.3s/3.3s/7.5s/5.0s). Vision
  // capability is unchanged (the lite families accept inline images);
  // each family still bills its OWN free-tier bucket (a 503/429 on one
  // falls through to the next — the F2-ج family precedent).
  {
    provider: "gemini",
    model: "gemini-flash-lite-latest",
    tier: "strong",
  },
  {
    provider: "gemini",
    model: "gemini-3.1-flash-lite",
    tier: "strong",
  },
  {
    provider: "gemini",
    model: "gemini-3.5-flash-lite",
    tier: "tail",
  },
];

export async function callFreeAIFallbackChain(
  prompt: string,
  options: FallbackChainOptions = {},
  _maxOpenRouterModels?: number, // DEPRECATED third arg — superseded by options.maxModels; still honored if provided for backward compat
): Promise<{ text: string; model: string; provider: string; qualityTier: AIQualityTier }> {
  const errors: string[] = [];

  // Log prefix carrying the calling subsystem's tag (universal coverage).
  const LP =
    "[ai-fallback-chain]" + (options.tag ? ` [${options.tag}]` : "");

  const openrouterKeys = getOpenRouterKeys();
  // GROQ DUAL-KEY POOL (2026-12-21): the walk rotates across every
  // configured Groq key (the orKeys precedent); groqKeys.length replaces
  // the old single-key presence check everywhere below.
  const groqKeys = getGroqKeys();
  const nvidiaKey = getNvidiaKey();
  const geminiKey = getGeminiKey();
  const cfToken = getCloudflareAiToken();
  const cfAccount = getCloudflareAccountId();
  const cfConfigured = !!(cfToken && cfAccount);

  if (
    openrouterKeys.length === 0 &&
    groqKeys.length === 0 &&
    !nvidiaKey &&
    !geminiKey &&
    !cfConfigured
  ) {
    throw new Error(
      "[ai-fallback-chain] No AI providers configured. Set OPENROUTER_API and/or GROQ_API_KEY and/or NVIDIA_API_KEY and/or GEMINI_API_KEY and/or CLOUDFLARE_AI_TOKEN + CLOUDFLARE_ACCOUNT_ID.",
    );
  }

  // GROQ BIG-PAYLOAD GUARD — R3 per-entry clamp (2026-09-29; hard data from
  // dispatch logs): Groq free tier enforces an 8000 TPM ceiling COUNTING both
  // prompt and max_tokens (observed 413s: 'Requested 16664', 'Requested
  // 9094'). Pre-R3: est > 7200 dropped ALL groq entries for the call. R3:
  // each groq entry's max_tokens is clamped to the remaining window when the
  // caller's maxTokens would not fit — the entry survives only while the
  // clamp keeps ≥ GROQ_CLAMP_FLOOR output room; below the floor (P4-review
  // payloads ~10.4–11.1k est) the entry is dropped as before. Normal-sized
  // calls are untouched. GROQ_MAX_TOKENS_CLAMP=0 = pre-R3 behavior verbatim.
  const promptTokens = Math.ceil(prompt.length / 4);
  const estTokens =
    promptTokens + (options.maxTokens ?? DEFAULT_CHAIN_MODELS * 1024) + 800;
  const groqWindow = GROQ_TPM_WINDOW - promptTokens - GROQ_TPM_RESERVE;
  const groqClampOn = process.env.GROQ_MAX_TOKENS_CLAMP !== "0";
  // F2-ج: the vision chain's groq entry (llama-4-scout) is NOT subject to
  // the text-platform 8k window law — scout carries its own model-level
  // 30k TPM window and a meal-scan payload is ~2-3.5k est (never clamped
  // in practice). The guard stays for the text chains unchanged.
  const skipGroq =
    options.chain !== "fast" &&
    options.chain !== "vision" &&
    estTokens > GROQ_TPM_WINDOW &&
    (!groqClampOn || groqWindow < GROQ_CLAMP_FLOOR);
  // Per-entry max_tokens for surviving groq entries (undefined = caller's own).
  const groqClampTokens =
    options.chain !== "fast" && options.chain !== "vision" && !skipGroq && estTokens > GROQ_TPM_WINDOW
      ? groqWindow
      : undefined;
  if (skipGroq) {
    console.log(
      `${LP} payload ~${estTokens}t exceeds Groq 8k TPM window → openrouter/nvidia-only for this call`,
    );
  } else if (groqClampTokens !== undefined) {
    console.log(
      `${LP} payload ~${estTokens}t exceeds Groq 8k TPM window → R3 clamp: groq entries kept with max_tokens ${groqClampTokens}t (floor ${GROQ_CLAMP_FLOOR})`,
    );
  }

  // INF-4: the local walk entry carries the chain entry's quality tier so
  // the winning attempt can tag the result (untagged → "strong" — the CF
  // agile-role leads' measured default).
  type ChainEntry = { provider: AIProvider; model: string; maxTokens?: number; tier?: AIQualityTier };
  // F2-ج VISION GUARD: an image payload MUST ride the vision chain — a
  // text-only ladder would hand the image to a non-vision model (silent
  // hallucination over an image the model never processed). Loud throw,
  // never a silent text-only send.
  if (Array.isArray(options.images) && options.images.length > 0 && options.chain !== "vision") {
    throw new Error(
      '[ai-fallback-chain] images require chain:"vision" — a text-only ladder must never receive an image payload (F2-ج vision law)',
    );
  }
  let activeChain0: ChainEntry[] =
    options.chain === "fast"
      ? INTERLEAVED_FAST_CHAIN
      : options.chain === "vision"
        ? INTERLEAVED_VISION_CHAIN
        : INTERLEAVED_STRONGEST_CHAIN;
  // Unconditional (pre-343 verbatim): the counter advances on EVERY chain
  // call — fast-chain calls included — so the strongest-chain rotation
  // resumes in phase across mixed call types.
  chainCallSeq += 1;
  if (options.chain !== "fast" && options.chain !== "vision") {
    // ── PROVIDER-LEAD ROTATION (2026-08-27 owner directive "parallel or
    // alternating"; 3-way since 2026-09-09; RESTORED on every call by the
    // Phase 5-A Gemini-first cancellation, owner order 2026-10-31) ──
    // Every call rotates which provider LEADS the chain: openrouter → groq
    // → nvidia → openrouter … Without this, entry #1 of
    // INTERLEAVED_STRONGEST_CHAIN (a strong OpenRouter model) succeeds almost
    // every time → the other providers are never reached and their free
    // budgets idle while OpenRouter's ~50/day free ceiling burns. With
    // rotation, each provider's own strength order stays intact and the load
    // is spread across ALL configured keys. Lead slots of unconfigured
    // providers degrade gracefully (the next configured provider's first
    // entry simply leads). The fast chain keeps groq-first (speed law) and
    // never rotates. Gemini is NEVER a lead provider (not in LEAD_SEQ) —
    // the cancelled gemini-first law is gone; gemini answers only from its
    // TAIL slot when every rotated lead has failed.
    const LEAD_SEQ: AIProvider[] = ["openrouter", "groq", "nvidia"];
    const leadProvider = LEAD_SEQ[(chainCallSeq - 1) % LEAD_SEQ.length];
    const leadConfigured =
      leadProvider === "openrouter"
        ? openrouterKeys.length > 0
        : leadProvider === "groq"
          ? groqKeys.length > 0 && !skipGroq
          : !!nvidiaKey;
    if (leadConfigured && leadProvider !== "openrouter") {
      const firstIdx = activeChain0.findIndex((e) => e.provider === leadProvider);
      if (firstIdx > 0) {
        activeChain0 = [
          activeChain0[firstIdx],
          ...activeChain0.slice(0, firstIdx),
          ...activeChain0.slice(firstIdx + 1),
        ];
      }
    }
    console.log(
      `${LP} lead=${leadConfigured ? leadProvider : "openrouter(fallback)"} (call #${chainCallSeq}, orKeys=${openrouterKeys.length}, groqKeys=${groqKeys.length})`,
    );
    if (skipGroq) activeChain0 = activeChain0.filter((e) => e.provider !== "groq");
    // R3: surviving groq entries carry their own clamped max_tokens; every
    // other entry keeps the caller's value (byte-identical to pre-R3).
    if (groqClampTokens !== undefined) {
      activeChain0 = activeChain0.map((e) =>
        e.provider === "groq" ? { ...e, maxTokens: groqClampTokens } : e,
      );
    }
  }

  // Ops knob: GEMINI_MODEL swaps the gemini arm's model at runtime (no
  // deploy) — e.g. falling back to gemini-2.5-flash if 3.8-flash is busy.
  const geminiModelOverride = (process.env.GEMINI_MODEL || "").trim();
  if (geminiModelOverride) {
    activeChain0 = activeChain0.map((e) =>
      e.provider === "gemini" ? { ...e, model: geminiModelOverride } : e,
    );
  }

  // ── CLOUDFLARE AGILE-ROLE ENTRY (Phase 5-C / stage ج — §6-ب first wave,
  // owner order 2026-10-31 «نفّذ جميع المراحل المتبقية» approving §12-3) ──
  // CF rides the walk ONLY for the two first-wave roles (blog:pairing →
  // 70b-fp8-fast · blog:latin-tokens-ar → scout) — a MEASURED role
  // assignment under the NO-FORCED-PRIORITY law (Phase-3 live evidence:
  // valid JSON in both modes, 7/7 calls each; every other task type keeps
  // its existing chain untouched). The role entry LEADS the walk: pairing
  // falls back to the ordinary chain on any CF failure exactly as §6-ب
  // prescribes. Three honest skip conditions, each WITHOUT consuming
  // attempt budget (the cooldown-skip pattern):
  //   1. CF_ARM_ENABLED=0 (kill switch — zero-effect rollback), no
  //      CLOUDFLARE_AI_TOKEN/CLOUDFLARE_ACCOUNT_ID, or an unrecognized
  //      tag → no entry at all.
  //   2. options.onDelta set (STREAMING): CF has NO streaming in JSON
  //      mode — EVO's chat path is excluded STRUCTURALLY (§6-ب).
  //   3. Neuron BARRIER ≥95% of the 10k/day free allocation (§8-ج): every
  //      new CF call is skipped honestly and the role falls to the next
  //      provider — the free allocation is never drained to zero.
  let cfSkippedReason: string | null = null;
  const cfRoleModel = cfRoleForTag(options.tag);
  if (
    cfRoleModel &&
    cfArmEnabled() &&
    cfConfigured &&
    !options.onDelta &&
    activeChain0.every((e) => e.provider !== "cloudflare")
  ) {
    if (await cfNeuronBarrierTripped()) {
      cfSkippedReason =
        "neuron barrier ≥95% of the 10k/day free allocation (§8-ج drain guard)";
      console.warn(
        `${LP} cloudflare role entry SKIPPED: ${cfSkippedReason} — the role falls to the ordinary chain`,
      );
    } else {
      activeChain0 = [
        { provider: "cloudflare" as AIProvider, model: cfRoleModel },
        ...activeChain0,
      ];
      console.log(
        `${LP} cloudflare role entry leads: ${cfRoleModel} (measured first-wave agile role — the ordinary chain follows as fallback)`,
      );
    }
  } else if (cfRoleModel && !cfArmEnabled()) {
    cfSkippedReason = "CF_ARM_ENABLED=0 (kill switch)";
  } else if (cfRoleModel && !cfConfigured) {
    cfSkippedReason = "CLOUDFLARE_AI_TOKEN/CLOUDFLARE_ACCOUNT_ID not configured";
  } else if (cfRoleModel && options.onDelta) {
    cfSkippedReason = "streaming call — CF excluded structurally (no streaming in JSON mode)";
  }
  if (cfSkippedReason) {
    errors.push(`cloudflare: role entry skipped — ${cfSkippedReason}`);
  }

  // ── Time-budget enforcement (Vercel Hobby guarantee) ──────────────────
  const requestedModels =
    options.maxModels ??
    (typeof _maxOpenRouterModels === "number" && _maxOpenRouterModels > 0
      ? _maxOpenRouterModels
      : DEFAULT_CHAIN_MODELS);
  const maxModels = Math.max(1, Math.min(requestedModels, activeChain0.length));
  const callerTimeoutMs = options.timeoutMs ?? 60_000;
  // Clamp so that maxModels × effTimeout ≤ budget AND never exceeds caller intent.
  const effTimeoutMs = Math.min(callerTimeoutMs, Math.floor(CHAIN_TOTAL_BUDGET_MS / maxModels));
  // INF-2 (audit AI-GENERATION-PIPELINES 2026-11-15, P1 bucket 8): the
  // UNIFIED CHAIN DEADLINE. The old "maxModels × effTimeout ≤ budget"
  // clamp ignored the inner attempt multipliers (per-entry key fallback ×
  // 2 keys × 2 empty-retries ⇒ worst case ≈ 4-6× the claimed budget, so
  // the "≤52s guarantee" in the header was false and Vercel killed the
  // function mid-chain). A single wall-clock deadline is now checked
  // before EVERY attempt — model walk, key switch and empty-retry alike
  // — and each attempt's timeout is clamped to the REMAINING time. The
  // chain stops honestly with the attempts-so-far error list.
  const chainDeadlineMs = Date.now() + CHAIN_TOTAL_BUDGET_MS;

  const { maxModels: _omit, timeoutMs: _omit2, chain: _omit3, onUsage: _omit4, validate: _omit5, ...callOptions } = options;

  /** Quota/auth-style failures justify burning another KEY on the SAME model. */
  const looksLikeQuota = (m: string) => /\b(401|402|429|403)\b|quota|rate.?limit|credit|insufficient/i.test(m);

  let attempted = 0;
  chain_walk: for (const { provider, model, maxTokens: entryMaxTokens, tier } of activeChain0) {
    if (attempted >= maxModels) break;

    // BLOG-PROVIDER-FAILOVER (owner order 2026-10-16 «بحيث تنتقل للمزوّد
    // التالي عند نفاد الحصة … وتجنب تكرار المحاولات الفاشلة»): a
    // provider that answered with an exhaustion-class error earlier in
    // this window is SKIPPED without a network call and WITHOUT consuming
    // attempt budget — the next HEALTHY provider takes the slot within
    // the SAME maxModels budget. Registry is OPT-IN via
    // AI_PROVIDER_COOLDOWN_MS (canary law — absent env = the pre-2026-10-16
    // walk, byte-identical).
    // INF-3 (audit AI-GENERATION-PIPELINES 2026-11-15, P1 bucket 8): the
    // cooldown SCOPE is now class-aware — a quota/auth/payment failure
    // (429/402/401) freezes the PROVIDER (the account is dry), but a
    // GONE failure (404/dead model) freezes only the offending
    // MODEL-scoped entry. The old provider-wide freeze let ONE dead model
    // (the measured 404 on a retired id) evict every healthy entry of
    // the provider for 30 minutes.
    const cdProvider = cooldownState(`chain:${provider}`);
    const cdModel = cooldownState(`chain:${provider}:${model}`);
    const cd = cdProvider ?? cdModel;
    if (cd) {
      errors.push(
        `${provider}${cdModel && !cdProvider ? `/${model}` : ""}: quota-cooldown until ${new Date(cd.until).toISOString()} (${cd.reason}) — entries skipped, no call made`,
      );
      console.log(
        `${LP} ${provider}${cdModel && !cdProvider ? `/${model}` : ""} in quota-cooldown → skipping its entries until ${new Date(cd.until).toISOString()}`,
      );
      continue;
    }

    const baseUrl = AI_PROVIDERS[provider].baseUrl;
    // AI-PROVIDERS-REPAIR (2026-12-20) — MODEL CAPABILITY LIMITS BEFORE THE
    // SEND (owner order «تُراعى حدود التوكنز الفعلية قبل إرسال الطلب»):
    // clamp the entry's output room to the model's measured catalog
    // ceiling, and DROP the entry honestly when the prompt alone leaves no
    // output room in the model's context window — a 400/413 "context length
    // exceeded" discovered per attempt burns budget, keys and time.
    const limits = chainModelLimits(provider, model);
    let entryCallerMaxTokens: number | undefined = callOptions.maxTokens;
    if (limits) {
      const clamped = clampEntryToModelLimits(
        limits,
        promptTokens,
        entryCallerMaxTokens ?? DEFAULT_CHAIN_MODELS * 1024,
      );
      if (clamped === null) {
        errors.push(
          `${provider}/${model}: prompt ~${promptTokens}t leaves no output room in its ${limits.context}t context (measured catalog limit) — entry dropped, no call made`,
        );
        console.log(
          `${LP} ${provider}/${model} dropped by model-limits: prompt ~${promptTokens}t vs context ${limits.context}t`,
        );
        continue;
      }
      if (entryCallerMaxTokens === undefined || clamped < entryCallerMaxTokens) {
        entryCallerMaxTokens = clamped;
      }
    }
    // DUAL-KEY POOL rotation: round-robin across every configured OpenRouter
    // account so the ~50/day free ceiling is shared instead of burned on one.
    // GROQ DUAL-KEY POOL (2026-12-21): the same rotation law for Groq —
    // round-robin across the configured keys, and keys under a KEY-scoped
    // auth cooldown (chain:groq:key#N — a dead/revoked key, never the
    // sibling) are filtered out before the walk burns attempts on them.
    let candidateKeys: string[] = [];
    if (provider === "openrouter" && openrouterKeys.length > 0) {
      const first = openrouterKeys[orKeyCursor++ % openrouterKeys.length];
      candidateKeys = [first, ...openrouterKeys.filter((k) => k !== first)];
    } else if (provider === "groq" && groqKeys.length > 0) {
      const first = groqKeys[groqKeyCursor++ % groqKeys.length];
      const rotated = [first, ...groqKeys.filter((k) => k !== first)];
      const cooledOut = rotated.filter(
        (k) => cooldownState(`chain:groq:key#${groqKeys.indexOf(k) + 1}`),
      );
      if (cooledOut.length > 0) {
        console.warn(
          `${LP} groq key#${cooledOut.map((k) => groqKeys.indexOf(k) + 1).join(",#")} in auth-cooldown → skipped for ${model}`,
        );
      }
      candidateKeys = rotated.filter(
        (k) => !cooldownState(`chain:groq:key#${groqKeys.indexOf(k) + 1}`),
      );
      if (candidateKeys.length === 0) {
        errors.push(
          `groq/${model}: every configured key is in auth-cooldown — entry skipped, no call made`,
        );
        continue;
      }
    } else if (provider === "nvidia" && nvidiaKey) {
      candidateKeys = [nvidiaKey];
    } else if (provider === "gemini" && geminiKey) {
      candidateKeys = [geminiKey];
    } else if (provider === "cloudflare" && cfToken) {
      // Phase 5-C: the CF role entry (inserted above for first-wave agile
      // tags only). Single token — the account id rides the adapter.
      candidateKeys = [cfToken];
    }
    if (candidateKeys.length === 0) {
      errors.push(`${provider}/${model}: key not configured`);
      continue;
    }
    attempted++;

    // R3 per-entry options + AI-PROVIDERS-REPAIR model-limits clamp: the
    // EFFECTIVE max_tokens for this entry = min(caller, groq R3 window
    // clamp, measured model output ceiling); all other options byte-
    // identical to the caller's.
    const effectiveEntryMaxTokens = (() => {
      const candidates: number[] = [];
      if (entryCallerMaxTokens !== undefined) candidates.push(entryCallerMaxTokens);
      if (entryMaxTokens !== undefined) candidates.push(entryMaxTokens);
      return candidates.length ? Math.min(...candidates) : undefined;
    })();
    const attemptOptions =
      effectiveEntryMaxTokens !== undefined &&
      effectiveEntryMaxTokens !== callOptions.maxTokens
        ? { ...callOptions, maxTokens: effectiveEntryMaxTokens }
        : callOptions;

    // Inner key-fallback loop ONLY triggers on auth/quota-style errors —
    // ordinary failures fall through to the next MODEL as before.
    // EMPTY-RESPONSE RETRY (2026-08-27): OpenRouter's free pool frequently
    // swallows a request and returns 200-with-empty-content; an immediate
    // identical retry very often succeeds. Retry each entry ONCE on empty.
    // GROQ DUAL-KEY POOL (2026-12-21): groq rides the SAME indexed loop —
    // keyIdx feeds the key-scoped auth cooldown mark below.
    for (let keyIdx = 0; keyIdx < candidateKeys.length; keyIdx++) {
      const apiKey = candidateKeys[keyIdx];
      for (let attemptNo = 0; attemptNo < 2; attemptNo++) {
        // INF-2: the unified deadline — checked before EVERY attempt
        // (model walk, key switch, empty-retry). A breach stops the whole
        // chain honestly (the aggregate error below carries every
        // attempt so far).
        if (Date.now() >= chainDeadlineMs) {
          errors.push(
            `chain deadline (${Math.round(CHAIN_TOTAL_BUDGET_MS / 1000)}s wall clock) exceeded before ${provider}/${model} attempt — stopping honestly`,
          );
          console.warn(`${LP} INF-2 chain deadline exceeded — stopping before ${provider}/${model}`);
          break chain_walk;
        }
        // Phase 89 streaming: when the caller passed onDelta, this attempt
        // streams raw deltas through the chain-level callback. attemptStreamed
        // marks that THIS attempt already pushed tokens to the user — after
        // that, a failure must abort the chain (no silent model switch that
        // would splice two different answers into one visible stream).
        let attemptStreamed = false;
        const streamTap = options.onDelta
          ? (chunk: string) => {
              attemptStreamed = true;
              options.onDelta?.(chunk);
            }
          : undefined;
        // R2 meter: one t0 per attempt — the [ai-meter] line + daily
        // (provider×model×function) counters are written at every exit.
        const attemptT0 = Date.now();
        // INF-19 (P2-3): the REAL-usage observation tap for THIS attempt —
        // the converter calls it with the provider-reported usage block of
        // the response that actually answered (absent ⇒ the provider did
        // not report one and the meter falls back to the chars/4 estimate,
        // the pre-P2-3 behavior). The chain owns the tap (a caller's own
        // onUsage is stripped from callOptions above — two taps would race
        // on the same callback slot).
        let attemptUsage: AIUsageSnapshot | undefined;
        const usageTap = (u: AIUsageSnapshot) => {
          attemptUsage = u;
        };
        const meteredOptions = { ...attemptOptions, onUsage: usageTap };
        try {
          // INF-2: the attempt timeout never outlives the remaining
          // chain budget (a 100ms floor avoids a degenerate zero/negative
          // timeout — an expired remainder is caught by the pre-check
          // above before an attempt can start).
          const attemptTimeoutMs = Math.max(
            100,
            Math.min(effTimeoutMs, chainDeadlineMs - Date.now()),
          );
          const { text } = streamTap
            ? {
                text: await callAIStream(
                  prompt,
                  { ...meteredOptions, timeoutMs: attemptTimeoutMs },
                  { provider, apiKey, model, baseUrl },
                  streamTap,
                ),
              }
            : await callAIWithFallback(
                prompt,
                { ...meteredOptions, timeoutMs: attemptTimeoutMs },
                {
                  provider,
                  apiKey,
                  model,
                  baseUrl,
                },
              );
          if (text && text.trim().length > 0) {
            // AI-PROVIDERS-REPAIR (2026-12-20) — JSON-CONTRACT GATE (owner
            // order «لا تُعتبر استجابة ناقصة أو JSON تالف نجاحًا»): on a
            // jsonMode call the winning text must parse as JSON via the
            // platform's ONE tolerant parser (the 161.5 parseJSON — fenced /
            // prose / truncation-repair tolerant, so a fenced-but-valid body
            // never fails here). A broken body is an HONEST FAILURE: the
            // throw below lands in the catch → metered "fail" → the walk
            // fails over to the next entry — never a chain "success" the
            // caller's own parser would reject (the 2026-12-16 P4
            // «invalid review JSON» class died exactly here: a dead-weight
            // model answered, the chain returned, the step failed).
            if (callOptions.jsonMode) {
              const parsed = parseJSON(text);
              if (parsed === null || typeof parsed !== "object") {
                throw new Error(
                  `${provider}/${model}: jsonMode contract violated — response is not parseable JSON (chain-level gate, failing over)`,
                );
              }
            }
            // ADSENSE-READINESS-AUDIT-CLOSURE (2026-12-24) — CALLER-
            // CONTRACT GATE: the JSON gate's law for caller-owned content
            // contracts. A winning text that violates the caller's declared
            // contract is an HONEST FAILURE of this entry (metered "fail",
            // walk fails over to the next entry) — never a chain "success"
            // the caller's own post-check would reject (the 2026-12-24 AR
            // P2 stall: sub-floor drafts from the first tail counted as
            // success and the ×3 fresh-process retry re-rolled the same
            // model byte-identically). A streamed attempt rethrows per the
            // attemptStreamed law below (no model splice mid-stream).
            if (options.validate) {
              const contractError = options.validate(text);
              if (contractError) {
                throw new Error(
                  `${provider}/${model}: caller contract violated — ${contractError} (chain-level gate, failing over)`,
                );
              }
            }
            // INF-4: the observable quality tier of the WINNING entry rides
            // the result (untagged entries — the measured CF agile-role
            // leads — default "strong"). The log line carries it too so the
            // degradation is visible in run logs without any caller change.
            const qualityTier: AIQualityTier = tier ?? "strong";
            console.log(
              `${LP} ${provider}/${model} succeeded (tier=${qualityTier})${attemptNo ? " after empty-retry" : ""}${streamTap ? " (streamed)" : ""}`,
            );
            meterTap(
              options.tag,
              provider,
              model,
              "ok",
              Date.now() - attemptT0,
              // INF-19: REAL usage replaces the chars/4 estimate whenever
              // the provider reported it — exactly one token metric family
              // per attempt (no double counting: usage present ⇒ the
              // estimate is not passed).
              attemptUsage
                ? undefined
                : Math.ceil(prompt.length / 4) + Math.ceil(text.length / 4),
              attemptUsage,
            );
            return { text: text.trim(), model, provider, qualityTier };
          }
          meterTap(options.tag, provider, model, "empty", Date.now() - attemptT0);
          throw new Error(`${model}: empty response`);
        } catch (e) {
          const msg = e instanceof Error ? e.message : String(e);
          errors.push(`${provider}/${model}: ${msg}`);
          // R2 meter: the failure outcome (quota-class vs ordinary fail —
          // an empty-response throw is already metered "empty" above).
          if (!/empty response/i.test(msg)) {
            meterTap(
              options.tag,
              provider,
              model,
              meterQuotaClass(msg) ? "quota" : "fail",
              Date.now() - attemptT0,
            );
          }
          // BLOG-PROVIDER-FAILOVER (owner order 2026-10-16): exhaustion-class
          // failure (429 quota / 402 payment / 401-403 auth / 404 gone) →
          // cool the PROVIDER for the window so later calls skip it and the
          // next provider leads. Transient (5xx/timeout/empty) stays
          // retryable as before (the ×3 step-retry rides it out).
          // P2-3 UNIFICATION (Phase 5-F / stage و, §10-و — the Phase-4
          // gap): a Groq PER-MINUTE 429 (seconds-scale hint or per-minute
          // wording, NO daily markers — groq429PerMinuteClass) is TRANSIENT.
          // The grounded-search path already treats it patiently (BLOG-
          // RECOVERY 2026-10-20: never a registry mark); the generation
          // chain now matches — no cooldown mark for this class. The entry
          // still fails over to the next provider exactly as before; only
          // the 30-min provider freeze is lifted (a TPM hiccup must not
          // evict the platform's best live survivor for half an hour).
          const perMinuteGroq429 =
            provider === "groq" && groq429PerMinuteClass(msg);
          const cls = perMinuteGroq429 ? null : classifyForCooldown(msg);
          if (cls) {
            // INF-3 scope law + AI-PROVIDERS-REPAIR (2026-12-20): quota/auth
            // class → PROVIDER scope (the account is dry, every entry of the
            // provider fails alike) EXCEPT a Groq 429 that names ONE model
            // («Rate limit reached for model `X` in organization …») —
            // Groq's TPM/TPD buckets are PER MODEL per org (live evidence
            // 2026-12-20: gpt-oss-120b's daily 429 froze gpt-oss-20b and
            // qwen3.8-27b needlessly for 30 minutes while both carried
            // their own healthy buckets); the named-model class freezes
            // ONLY that model. Gone class → MODEL scope (unchanged — the
            // provider's other models stay healthy).
            const modelScopedQuota =
              provider === "groq" &&
              cls === "quota" &&
              /for model [`''][^`'" ]+[`'']/i.test(msg);
            // GROQ DUAL-KEY POOL (2026-12-21): an AUTH-class failure (401/
            // 403/invalid api key) names ONE KEY, not the account family —
            // with >1 Groq key configured the mark is KEY-scoped
            // (chain:groq:key#N, the candidateKeys filter consults it) so
            // a dead/revoked key never freezes its healthy sibling. Quota
            // 429/402 stays org-scoped as before (Groq buckets are per
            // ORG×model — a same-org sibling shares them).
            const groqKeyScopedAuth =
              provider === "groq" &&
              groqKeys.length > 1 &&
              GROQ_AUTH_KEY_CLASS_RE.test(msg);
            const scope =
              groqKeyScopedAuth
                ? `chain:groq:key#${groqKeys.indexOf(apiKey) + 1}`
                : cls === "gone" || modelScopedQuota
                  ? `chain:${provider}:${model}`
                  : `chain:${provider}`;
            markCooldown(scope, `${cls}: ${provider}/${model}: ${msg.slice(0, 120)}`);
          }
          if (attemptStreamed) {
            // Mid-stream failure AFTER user-visible tokens — rethrow so the
            // caller can decide (route sends an SSE error event; the client
            // keeps the partial text).
            throw new Error(
              `[ai-fallback-chain] stream failed mid-way on ${provider}/${model}: ${msg}`,
            );
          }
          console.warn(`${LP} ${provider}/${model} notice, trying next:`, msg);
        }
        const lastErr = errors[errors.length - 1] || "";
        const isEmpty = /empty response/i.test(lastErr);
        if (isEmpty && attemptNo === 0 && provider === "openrouter") {
          console.log(`${LP} empty response → one immediate retry of ${provider}/${model}`);
          continue;
        }
        break;
      }
      // Only a quota/auth problem on OpenRouter or Groq justifies switching
      // ACCOUNT (the dual-key pools); everything else falls through to the
      // next model in the chain.
      const lastErr = errors[errors.length - 1] || "";
      if (!looksLikeQuota(lastErr) || (provider !== "openrouter" && provider !== "groq")) break;
      if (!candidateKeys.some((k) => k !== apiKey)) break;
      console.log(`${LP} quota/auth error → switching ${provider === "groq" ? "Groq" : "OpenRouter"} key/account for ${model}`);
    }
  }

  // All providers failed
  const cds = activeCooldowns();
  const finalError = new Error(
    `[ai-fallback-chain] All AI providers failed.` +
      (options.tag ? ` (system: ${options.tag})\n` : "\n") +
      `OpenRouter keys configured: ${openrouterKeys.length}.\n` +
      `Groq keys configured: ${groqKeys.length}.\n` +
      `NVIDIA key: ${nvidiaKey ? "present" : "MISSING"}.\n` +
      `Gemini key: ${geminiKey ? "present" : "MISSING"}.\n` +
      `Cloudflare config: ${cfConfigured ? "present (token+account)" : "MISSING"}.\n` +
      (cds.length
        ? `Active quota-cooldowns: ${cds
            .map((c) => `${c.scope} until ${new Date(c.until).toISOString()}`)
            .join("; ")}\n`
        : "") +
      `Errors:\n  - ${errors.join("\n  - ")}`,
  );
  console.error(finalError.message);
  throw finalError;
}
