/**
 * AI FUNCTION REGISTRY — the central decision layer of the AI-Router
 * unification (Phase 388, owner order 2026-10-31 «ابدأ تنفيذ خطة توحيد
 * منظومة الذكاء الاصطناعي وفق التقرير المعتمد» — the approved design §6-ب
 * of docs/AI-ROUTER-UNIFICATION-AUDIT-2026-10-31.md).
 *
 * WHAT THIS FILE IS
 *   Pure DATA — the single central source that defines, for EVERY AI
 *   function of the platform, its model ladder (primary + failover order),
 *   its call policy (maxTokens / timeoutMs / maxModels / jsonMode /
 *   temperature / chain) and its descriptive metadata (family, role,
 *   deterministic gates, metering scope, entry surface, ops knobs, and the
 *   measured rationale that USED TO live as inline comments at each call
 *   site). It contains NO network code, NO secrets, NO side effects — it is
 *   fully unit-testable and reviewable in one read.
 *
 * WHAT THIS FILE IS NOT (the engine stays the engine — AGENTS §8)
 *   It does NOT replace, bypass or shadow `src/lib/ai-provider.ts`: the two
 *   engines (`callFreeAIFallbackChain` + `callGroundedSearch`) remain the
 *   ONLY transport. The global chains (INTERLEAVED_STRONGEST_CHAIN /
 *   INTERLEAVED_FAST_CHAIN), the 3-way lead rotation, the R3 groq clamp,
 *   the CF role insertion, cooldowns and the neuron barrier keep living
 *   VERBATIM inside the engine — the registry DOCUMENTS the ladder roles
 *   and never copies the engine's ordered lists (anti-drift law: one
 *   algorithm, zero second copies; the T3 canaries pin the correspondence).
 *
 * LAW: TAGS ARE THE IDS (backward compatibility at zero cost)
 *   Every registry id IS the existing chain `tag` verbatim
 *   ("plan:nutrition", "evo-chat", "ai-job:faq", …) so logs, Upstash
 *   counters, the Gemini weekly report and evo_call_stats keep aggregating
 *   identically before and after every migration frame.
 *
 * LAW: NO ENTRY WITHOUT EVIDENCE (owner rule)
 *   Every ladder entry carries its evidence {source,status}. A status of
 *   "wave-2-pending" marks candidates NOT yet adopted — a role-probe
 *   through the real code path is the ONLY path to "measured"
 *   (no model is adopted for a function without function-specific testing).
 *
 * LAW: ZERO BEHAVIOR AT MIGRATION (R1 lands with ZERO consumers)
 *   R1 introduces the registry + router + golden canaries ONLY — no
 *   production call site changes. Families migrate frame-by-frame (R3
 *   plans · R4 blog · R5 EVO) behind dispatchAI(), each frame proven
 *   zero-behavior by re-running the golden canaries against the frozen
 *   pre-migration values. Global rollback without a deploy:
 *   AI_ROUTER_MODE=legacy (see ai-router.ts).
 *
 * LAW: GEMINI — optional tail, single key (owner order 2026-10-31, clause 6)
 *   GEMINI_API_KEY2 is RETIRED permanently: no path reads a second key and
 *   no ladder may depend on one. Gemini rides as an ordinary TAIL entry on
 *   measured availability, never a forced priority.
 */

import type { AIProvider } from "./ai-provider";

/* ───────────────────────────── Types ───────────────────────────── */

/** Function families (policy inheritance groups — audit §4 D-5). */
export type AIFunctionFamily =
  | "plans" // nutrition/workout generation + swaps + normalize (plan-generator.ts)
  | "blog" // the paired pipeline + pairing + topics + latin tools (blog-*.ts)
  | "evo" // chat/memory/eval family — fast chain, streaming where marked
  | "social" // social post generation (social-posts.ts)
  | "recipes" // the healthy-recipes pipeline (recipe:* — HEALTHY-RECIPES-PLATFORM 2026-11-10)
  | "demo" // visitor synchronous demo surfaces (Vercel, EVO-style)
  | "tools" // the ai_jobs article tools (ai-job-processors.ts)
  | "diary"; // the member food-diary AI features (meal scan F2-ج — meal-scan.ts)

/** One ladder slot. `role` is declared, never implied:
 *  - "lead-rotated": the strongest-chain 3-way rotation candidate
 *    (openrouter → groq → nvidia on EVERY call — engine law, pre-343 state).
 *  - "fixed-lead": a measured provider-role assignment that leads its tag
 *    (the CF first-wave agile roles) and falls to the ordinary chain.
 *  - "tail": the last-resort slot (gemini on both chains). */
export interface AILadderEntry {
  provider: AIProvider;
  model: string;
  role?: "lead-rotated" | "fixed-lead" | "tail";
  evidence: {
    /** Report/run/phase the measurement comes from. */
    source: string;
    status: "measured" | "wave-2-pending";
  };
}

/** Declared role requirements of the function (structural constraints the
 *  router and CI honor: streaming excludes cloudflare BY CONSTRUCTION). */
export interface AIFunctionRole {
  /** The call contract is strict JSON (jsonMode at the engine). */
  json: boolean;
  /** The surface streams tokens to a user (SSE) — CF excluded structurally. */
  streaming: boolean;
  language: "ar" | "en" | "both";
  /** Payload weight class — feeds the R3 groq clamp decision, documented. */
  payloadClass: "light" | "medium" | "heavy";
}

/** The call policy — EXACTLY the values the call site passes today.
 *  Fields absent from a live call site stay ABSENT here (the engine
 *  defaults rule); the golden canaries pin byte-parity per function. */
export interface AIFunctionPolicy {
  maxTokens?: number;
  timeoutMs?: number;
  maxModels?: number;
  temperature?: number;
  jsonMode?: boolean;
  /** Which global chain the function rides (absent = "strongest", the
   *  engine default). "fast" never rotates BY DESIGN (speed law);
   *  "vision" (F2-ج) is the only ladder an image may ride — static
   *  order like "fast" (the rotated leads are text-only models). */
  chain?: "strongest" | "fast" | "vision";
  /** The time-pocket governor the engine clamps against (52s Vercel /
   *  480–600s GHA via env — per-surface, unchanged). */
  budgetEnv?: "AI_CHAIN_TOTAL_BUDGET_MS";
}

/** Grounded-search arm ladder (the §6-أ language-split FINAL state) —
 *  OWNED here as the single central source, READ + EXECUTED by the
 *  engine's groundedArmOrder() (frame 443: the engine holds NO second
 *  copy of the split; dispatchGrounded passes this policy per call and
 *  the engine's env handles — GROUNDED_ARM_ORDER override ·
 *  GEMINI_GROUNDED_ENABLED kill-switch — still win inside it). */
export interface AIGroundingSpec {
  armsAr: readonly string[];
  armsEn: readonly string[];
  /** Gemini's googleSearch arm is DORMANT (free tier has no grounding for
   *  current models) — rides last, skipped keyless. */
  geminiDormant: true;
  note: string;
}

/** Where the function is triggered from (audit §3-ج) — descriptive. */
export type AIFunctionEntrySurface =
  | "ai_jobs" // queued via POST /api/ai/jobs → process-ai-jobs.yml runner
  | "vercel-sync" // synchronous Vercel function (demo surfaces, normalize)
  | "vercel-stream" // synchronous Vercel function with SSE (EVO chat)
  | "gha-workflow"; // native GitHub Actions runner (blog pipeline steps)

export interface AIFunctionEntry {
  surface: AIFunctionEntrySurface;
  trigger: string;
}

/** Language-template expansion (the tag carries the language suffix).
 *  style "suffix" → `${id}-${lang}` (blog:pick-topic-ar · blog:topics-en)
 *  style "colon"  → `${id}:${lang}` (social-posts:ar · social-posts:en) */
export interface AILangTemplate {
  style: "suffix" | "colon";
  variants: readonly ("ar" | "en")[];
}

/** The full function specification (design §6-ب). */
export interface AIFunctionSpec {
  id: string;
  family: AIFunctionFamily;
  /** Declare when this spec inherits its family's shared policy shape —
   *  documentation of provenance (values are explicit either way). */
  inherits?: string;
  role: AIFunctionRole;
  ladder: AILadderEntry[];
  policy: AIFunctionPolicy;
  /** Deterministic gates governing this function (REFERENCES, never
   *  executed here — they stay at their sites, audit §3-د). */
  gates: string[];
  metering: { scope: string };
  entry: AIFunctionEntry;
  langTemplate?: AILangTemplate;
  grounding?: AIGroundingSpec;
  knobs?: string[];
  doc: {
    since: string;
    rationale: string;
    evidence: string;
  };
}

/* ─────────────── Shared ladder building blocks ───────────────
 * The strongest-chain rotation candidates + gemini tail. These document
 * the ROLES; the ordered list itself is the engine's
 * INTERLEAVED_STRONGEST_CHAIN (never copied here — anti-drift law). */

const ROTATED_LEADS: AILadderEntry[] = [
  // AI-PROVIDERS-REPAIR (2026-12-20, owner order — live battery, 3 rounds,
  // GHA runs #50646035681 → #50650563761 via scripts/ai-providers/
  // model-battery.mts): the rotation candidates are re-measured. The OLD
  // 550B ultra twin pair is DEAD on both providers (HTTP 400 live, every
  // round — the catalogs still list them). NVIDIA carries NO lead today:
  // no NIM model completed within production budgets (qwen4-35b-a3b
  // passed all four tests at 76s/225s/125s — over every timeout; the
  // nemotron-3.5 thinking models burned even T1's small budget). The
  // engine's LEAD_SEQ keeps nvidia configured — a healthy future NIM
  // model re-enters by battery evidence, never by name (161.2 law).
  //
  // AI-PROVIDERS-REPAIR-R2 (owner order 2026-12-21, independent-review
  // gap 2): the OpenRouter lead is REMOVED — nvidia/nemotron-3.5-super-
  // vl:free carries NO heavy-class evidence (T3 429'd the free tier's
  // 50-req/day cap; T4 never ran) and must not lead the STRONGEST
  // (heavy) chain. It rides the FAST chain's last tail instead (its
  // measured T1+T2 light-class passes) — the separate light path. It
  // re-enters a heavy ladder ONLY on a measured T3+T4 battery pass.
  {
    provider: "groq",
    model: "openai/gpt-oss-120b",
    role: "lead-rotated",
    evidence: {
      source:
        "AI-PROVIDERS-REPAIR battery rounds 1+3: T1 374ms · T2 1.5s · T3 P2 3.6s/1005w pass — consistent with PHASE-177's 85.3% live survival. R2 re-run (2026-12-20, runs #50677343288/#50677356668/#50679589098 — production-shaped T4): T1+T2+T3 pass again (447ms/1.7s/4.6s/1571w) but T4 FAILED 3/3 deterministically (1088/1088/940 words < the 1111-word draft + H2 loss 6/7·5/7·6/7) — the old mini-shape T4 pass is RETIRED (gap 1); the anchor claim is the P2-class heavy writing call only, and groq stays excluded from P4 by the engine's R3 TPM guard regardless",
      status: "measured",
    },
  },
  {
    provider: "gemini",
    model: "gemini-flash-lite-latest",
    role: "lead-rotated",
    evidence: {
      source:
        "AI-PROVIDERS-REPAIR battery round 3: T1 2.4s · T2 4.4s ar=1.0 · T3 7.3s/1444w pass under the old (too-small) T4 shape. R2 re-run (production-shaped T4, 3 rounds): T1+T2+T3 pass but T4 1/3 (R1 pass 5.1s · R2 unparseable review JSON · R3 length shrink 1076 < 1111) — DEMOTED below gemini-3.1-flash-lite (3/3) in the strongest chain's gemini tails by the measured re-ranking law",
      status: "measured",
    },
  },
];

const GEMINI_TAIL: AILadderEntry = {
  provider: "gemini",
  model: "gemini-3.1-flash-lite",
  role: "tail",
  evidence: {
    source:
      "AI-PROVIDERS-REPAIR battery round 3: all-four pass under the old shape, T1 381ms — the fastest gemini measured; own free-tier bucket. R2 re-run (production-shaped T4, 3 rounds #50677343288/#50677356668/#50679589098): T4 3/3 PASS (6.7s/6.4s/5.6s) — THE only consistent production-shape survivor (completed review + length + H2 sequence + FAQ on every draw); PROMOTED to the first gemini tail and the blog:review fixed-lead by the measured re-ranking law",
    status: "measured",
  },
};

/** The fast chain ladder IS copied verbatim (it never rotates — a static
 *  list by design) so future frames can reason about it; the T3 canary
 *  pins byte-parity with the engine's INTERLEAVED_FAST_CHAIN. */
const FAST_CHAIN_LADDER: AILadderEntry[] = [
  {
    provider: "groq",
    model: "openai/gpt-oss-20b",
    role: "fixed-lead",
    evidence: {
      source:
        "OWNER DIRECTIVE #1 speed law + AI-PROVIDERS-REPAIR battery round 3: T1 439ms + T2 1.2s pass (reasoning-channel mirror) — the speed lead holds",
      status: "measured",
    },
  },
  {
    provider: "groq",
    model: "openai/gpt-oss-120b",
    evidence: {
      source:
        "PHASE-177 quality slot + AI-PROVIDERS-REPAIR battery rounds 1+3: T1+T2+T3 pass with the fastest latencies (the FAST chain is the light path — T4-class heavy evidence is not its riding requirement)",
      status: "measured",
    },
  },
  {
    provider: "groq",
    model: "qwen/qwen3.8-27b",
    evidence: {
      source:
        "AI-PROVIDERS-REPAIR battery round 3: T1 94-383ms + T2 clean MSA pass + stable across draws — REPLACES nvidia/lightning-30b-a3b (measured burning even T1's 400t budget on reasoning twice, finish=length)",
      status: "measured",
    },
  },
  // INF-5 (audit AI-GENERATION-PIPELINES 2026-11-15, P0-5): the OpenRouter
  // `nvidia/nemotron-3-super-120b-a12b:free` mirror entry is PURGED with the
  // engine's INTERLEAVED_FAST_CHAIN entry it mirrors — the id 404'd twice
  // 2026-10-21 (run 39632881785); this ladder must stay byte-identical to
  // the engine chain (the T3 canary pins the parity).
  GEMINI_TAIL,
  // AI-PROVIDERS-REPAIR-R2 (owner order 2026-12-21, independent-review
  // gap 2): the OpenRouter super-vl LAST tail — the separate LIGHT path
  // its measured T1 (1.75s) + T2 (clean MSA) passes earn. Heavy-class
  // evidence is absent (T3 429'd the free-tier daily cap; T4 untested)
  // — it holds NO strongest-chain slot and never leads here (slow for a
  // speed chain by measurement); it is the chain's only independent-
  // provider last resort behind the gemini tail.
  {
    provider: "openrouter",
    model: "nvidia/nemotron-3.5-super-vl:free",
    role: "tail",
    evidence: {
      source:
        "AI-PROVIDERS-REPAIR battery round 3 (run #50650563761): T1 1.75s pass + T2 14.2s clean-MSA pass at light budgets — the light-class measurements; T3 quota (50-req/day free cap) → excluded from every heavy ladder; re-enters heavy only on a measured T3+T4 pass",
      status: "measured",
    },
  },
];

/** The CF first-wave agile role lead (Phase 5-C) — measured JSON role. */
const CF_PAIRING_LEAD: AILadderEntry = {
  provider: "cloudflare",
  model: "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
  role: "fixed-lead",
  evidence: {
    source:
      "Phase-3 role probe 7/7 valid JSON both modes + led production run 41146215738 (25.34 neurons, paired attempt 1)",
    status: "measured",
  },
};

const CF_SCOUT_LEAD: AILadderEntry = {
  provider: "cloudflare",
  model: "@cf/meta/llama-4-scout-17b-16e-instruct",
  role: "fixed-lead",
  evidence: {
    source:
      "Phase-3 role probe — literal stability Jaccard 1.0; served production latin-tokens 19.16×2 neurons (run 06a682ce window)",
    status: "measured",
  },
};

/* ───────────────── The registry — every live AI function ─────────────────
 * ORDER: plans → blog → tools (article tools) → social → demo → evo.
 * Every policy value below was read from the ACTUAL option block at the
 * call site (audit §3-ب) — golden canaries pin them byte-for-byte. */

export const AI_FUNCTION_REGISTRY: Record<string, AIFunctionSpec> = {
  /* ═══════════════════════ FAMILY: plans ═══════════════════════ */

  "plan:nutrition": {
    id: "plan:nutrition",
    family: "plans",
    role: { json: true, streaming: false, language: "both", payloadClass: "heavy" },
    ladder: [...ROTATED_LEADS, GEMINI_TAIL],
    policy: {
      // INF-9 / P2-2 (audit AI-GENERATION-PIPELINES 2026-11-15): 0.7 → 0.5
      // — structured JSON tasks ran at creative temperatures (malformed/
      // truncated output risk, amplified by the INF-4 tail). 0.5 = the top
      // of the audit's 0.4-0.5 alignment band: intra-plan variety across
      // meals survives (the variety block + randomization seed carry it),
      // structure comes first. AI_ROUTER_MODE=legacy restores 0.7 (rollback).
      temperature: 0.5,
      maxTokens: 7000,
      jsonMode: true,
      timeoutMs: 70_000,
      // QUALITY-FIRST LAW (2026-08-28i): 5 buckets — under provider
      // saturation the strongest available model must stay reachable.
      maxModels: 5,
      budgetEnv: "AI_CHAIN_TOTAL_BUDGET_MS",
    },
    gates: ["PLAN_AI_SANITY", "validateNutritionPlanAIOutput", "plan-audit (independent)", "normalizeNutritionPlan (recompute)"],
    metering: { scope: "plan:nutrition" },
    entry: {
      surface: "ai_jobs",
      trigger: "coach/member plan intent → unified monthly pool gate → ai_jobs queue (success-only)",
    },
    knobs: ["AI_CHAIN_TOTAL_BUDGET_MS"],
    doc: {
      since: "2026-08-28 (quality-first ladder) · 2026-08-28i (5 buckets) · INF-9/P2-2 2026-11-15 (temperature 0.7→0.5 — structured-task alignment)",
      rationale:
        "Heaviest Arabic JSON ask on the platform (7000 tokens — full plans with 2 structured alternatives per meal; GHA-native budget workflow sets AI_CHAIN_TOTAL_BUDGET_MS=180000). Temperature aligned to the structured band (INF-9): deterministic variety comes from the seed + avoid-lists, not from sampling heat.",
      evidence: "plan-generator.ts:553 option block (audit §3-ب row 22) · INF-9 row (audit §3)",
    },
  },

  "plan:workout": {
    id: "plan:workout",
    family: "plans",
    role: { json: true, streaming: false, language: "both", payloadClass: "heavy" },
    ladder: [...ROTATED_LEADS, GEMINI_TAIL],
    policy: {
      // INF-9 / P2-2: 0.7 → 0.5 — same structured-task alignment as
      // plan:nutrition (see that row). AI_ROUTER_MODE=legacy restores 0.7.
      temperature: 0.5,
      maxTokens: 4000,
      jsonMode: true,
      // QUALITY-FIRST LAW: 4 buckets + a humane 35s window (was 26s — too
      // tight for a multi-week program on slow models).
      timeoutMs: 35_000,
      maxModels: 4,
      budgetEnv: "AI_CHAIN_TOTAL_BUDGET_MS",
    },
    gates: ["validateWorkoutPlanAIOutput", "plan-audit (independent)", "normalizeWorkoutPlan (recompute)"],
    metering: { scope: "plan:workout" },
    entry: {
      surface: "ai_jobs",
      trigger: "coach/member plan intent → role gate + unified pool → ai_jobs queue",
    },
    knobs: ["AI_CHAIN_TOTAL_BUDGET_MS"],
    doc: {
      since: "2026-08-28 (4 buckets) · window fix 2026-09 (26s→35s) · WOR-7/P2-1 2026-11-15 (deterministic multi-week stamp) · INF-9/P2-2 2026-11-15 (temperature 0.7→0.5)",
      rationale:
        "Weekly-split JSON authored by the model + the deterministic 4-week periodization stamp (progression deltas + week-4 deload + goal-keyed cardio — src/lib/workout-periodization.ts, WOR-7): the saved plan is genuinely multi-week on the AI path AND the local fallback; 35s per-model window for slow strong models. Temperature aligned to the structured band (INF-9).",
      evidence: "plan-generator.ts:715 option block (audit §3-ب row 23) · workout-periodization.ts (WOR-7/P2-1) · INF-9 row (audit §3)",
    },
  },

  "plan:nutrition-alt": {
    id: "plan:nutrition-alt",
    family: "plans",
    role: { json: true, streaming: false, language: "ar", payloadClass: "medium" },
    ladder: [...ROTATED_LEADS, GEMINI_TAIL],
    policy: {
      // INF-9 / P2-2: 0.8 → 0.6 — out of the creative tier (the audit's
      // «إبقاء 0.8 فقط حيث التنويع هدف صريح»): the swap's DIFFERENCE goal
      // is served by the avoid-lists + variety seed, not sampling heat,
      // but it keeps a small premium over the deterministic band so a
      // regenerated meal is never a near-copy of the rejected one.
      // AI_ROUTER_MODE=legacy restores 0.8.
      temperature: 0.6,
      maxTokens: 2600,
      jsonMode: true,
      timeoutMs: 60_000,
      maxModels: 3,
      budgetEnv: "AI_CHAIN_TOTAL_BUDGET_MS",
    },
    gates: ["validateRegeneratedMeal", "swap-ownership law (member unified monthly quota / staff unlimited)"],
    metering: { scope: "plan:nutrition-alt" },
    entry: { surface: "ai_jobs", trigger: "member/coach meal swap → unified monthly quota gate → queue" },
    knobs: ["AI_CHAIN_TOTAL_BUDGET_MS"],
    doc: {
      since: "swap durability frames (0102/0103) · INF-9/P2-2 2026-11-15 (temperature 0.8→0.6)",
      rationale: "Single-meal regeneration JSON — one equivalent meal with constraints. Temperature out of the creative tier (INF-9); swap variety rides the avoid-lists + seed.",
      evidence: "plan-generator.ts:880 option block (audit §3-ب row 24) · INF-9 row (audit §3)",
    },
  },

  "plan:item-regen": {
    id: "plan:item-regen",
    family: "plans",
    role: { json: true, streaming: false, language: "ar", payloadClass: "light" },
    ladder: [...ROTATED_LEADS, GEMINI_TAIL],
    policy: {
      // INF-9 / P2-2: 0.7 → 0.5 — structured-task alignment. Legacy: 0.7.
      temperature: 0.5,
      maxTokens: 400,
      jsonMode: true,
      timeoutMs: 30_000,
      maxModels: 3,
      budgetEnv: "AI_CHAIN_TOTAL_BUDGET_MS",
    },
    gates: ["validateRegeneratedFoodItem"],
    metering: { scope: "plan:item-regen" },
    entry: { surface: "ai_jobs", trigger: "member/coach food-item swap → unified monthly quota gate → queue" },
    knobs: ["AI_CHAIN_TOTAL_BUDGET_MS"],
    doc: {
      since: "swap durability frames · INF-9/P2-2 2026-11-15 (temperature 0.7→0.5)",
      rationale: "Tiny JSON (one food item + grams) — light call, deep walk 3. Temperature aligned to the structured band (INF-9).",
      evidence: "plan-generator.ts:2425 option block (audit §3-ب row 25) · INF-9 row (audit §3)",
    },
  },

  "plan:day-regen": {
    id: "plan:day-regen",
    family: "plans",
    role: { json: true, streaming: false, language: "ar", payloadClass: "medium" },
    ladder: [...ROTATED_LEADS, GEMINI_TAIL],
    policy: {
      // INF-9 / P2-2: 0.7 → 0.5 — structured-task alignment (the day's
      // exercises feed the WOR-4 library matcher — shape fidelity first).
      // Legacy: 0.7.
      temperature: 0.5,
      maxTokens: 1200,
      jsonMode: true,
      timeoutMs: 45_000,
      maxModels: 3,
      budgetEnv: "AI_CHAIN_TOTAL_BUDGET_MS",
    },
    gates: ["validateRegeneratedWorkoutDay", "findExerciseInLibrary (post-shape)"],
    metering: { scope: "plan:day-regen" },
    entry: { surface: "ai_jobs", trigger: "member/coach day regeneration → unified monthly quota gate → queue" },
    knobs: ["AI_CHAIN_TOTAL_BUDGET_MS"],
    doc: {
      since: "swap durability frames · INF-9/P2-2 2026-11-15 (temperature 0.7→0.5)",
      rationale: "One training-day JSON (1200 tokens — exercises with sets/reps). Temperature aligned to the structured band (INF-9).",
      evidence: "plan-generator.ts:2522 option block (audit §3-ب row 26)",
    },
  },

  "plan:exercise-corrective": {
    id: "plan:exercise-corrective",
    family: "plans",
    role: { json: true, streaming: false, language: "ar", payloadClass: "light" },
    ladder: [...ROTATED_LEADS, GEMINI_TAIL],
    policy: {
      temperature: 0.4,
      maxTokens: 900,
      jsonMode: true,
      timeoutMs: 45_000,
      maxModels: 2,
      budgetEnv: "AI_CHAIN_TOTAL_BUDGET_MS",
    },
    gates: ["deterministic substitute pool (choice_index ∈ pool)", "PLAN-REGEN-CONSTRAINTS audit axes"],
    metering: { scope: "plan:exercise-corrective" },
    entry: { surface: "ai_jobs", trigger: "member/coach corrective substitution → quota gate → queue" },
    knobs: ["AI_CHAIN_TOTAL_BUDGET_MS"],
    doc: {
      since: "PLAN-REGEN-CONSTRAINTS (2026-10-24)",
      rationale: "Corrective-exercise choice from the approved pool — small strict JSON, walk 2.",
      evidence: "plan-generator.ts:2299 option block (audit §3-ب row 27)",
    },
  },

  "plan:json-normalize": {
    id: "plan:json-normalize",
    family: "plans",
    role: { json: true, streaming: false, language: "ar", payloadClass: "medium" },
    ladder: [...ROTATED_LEADS, GEMINI_TAIL],
    policy: {
      temperature: 0.3, // low temp for faithful extraction
      maxTokens: 4000,
      jsonMode: true,
      timeoutMs: 26_000,
      maxModels: 2,
      budgetEnv: "AI_CHAIN_TOTAL_BUDGET_MS",
    },
    gates: ["schema check (meals|days)", "normalizeNutritionPlan/normalizeWorkoutPlan"],
    metering: { scope: "plan:json-normalize" },
    entry: { surface: "vercel-sync", trigger: "coach text→JSON: POST /api/plans/normalize (coach-only)" },
    knobs: ["AI_CHAIN_TOTAL_BUDGET_MS"],
    doc: {
      since: "coach normalize path",
      rationale: "Faithful text→JSON extraction (low temperature), Vercel 52s-clamped.",
      evidence: "plan-generator.ts:2027 option block (audit §3-ب row 28)",
    },
  },

  /* ═══════════════════════ FAMILY: diary ═══════════════════════ */

  "diary:meal-scan": {
    id: "diary:meal-scan",
    family: "diary",
    role: {
      json: true,
      streaming: false,
      language: "both",
      // The image (~1,300 tokens) + prompt (~350) + output (~800-1,800)
      // — the MEAL-SCAN-COST-STUDY §5 measured model (~2.4k total).
      payloadClass: "medium",
    },
    // F2-ج (owner order 2026-11-30 «ابدأ تنفيذ البند F2-ج … نفّذ دعم الصور
    // في المحول المناسب»): the ONLY vision function of the platform. The
    // ladder IS the engine's INTERLEAVED_VISION_CHAIN — gemini-only after
    // the live measurement frame (2026-11-29T17:48Z) proved the study's
    // backup paths dead on the free tiers (groq scout deprecated
    // free-tier 2026-07-17 · openrouter :free 404): a scoped,
    // owner-ordered exception to the cancelled gemini-first law — gemini
    // is the ONLY free vision transport left (cost study §6 + live run).
    ladder: [
      // AI-PROVIDERS-REPAIR (2026-12-20, battery round 3 — run #50650563761):
      // the vision ladder is re-ranked by MEASUREMENT — the old
      // gemini-3.5-flash lead measured 22s T1 + a daily-quota 429 on T2,
      // and gemini-3.8-flash hung 45s on T2, while the LITE families
      // swept all four battery tests. Vision capability is unchanged (the
      // lite families accept inline images); each family still bills its
      // OWN free-tier bucket (a 503/429 on one falls through to the next
      // — the F2-ج family precedent). The ladder stays byte-equal to
      // the engine's INTERLEAVED_VISION_CHAIN (the canary pins it).
      {
        provider: "gemini",
        model: "gemini-flash-lite-latest",
        role: "fixed-lead",
        evidence: {
          source:
            "AI-PROVIDERS-REPAIR battery round 3 (run #50650563761): all-four pass (T1 2.4s · T2 4.4s ar=1.0 · T3 7.3s/1444w · T4 4.3s/6-6 under the OLD too-small T4 shape; the R2 production-shaped T4 re-run measured it 1/3 — a TEXT-class verdict that does not touch its vision evidence) — still the ONLY free vision transport (groq scout 404 · openrouter :free 404, the F2-ج live frame)",
          status: "measured",
        },
      },
      {
        provider: "gemini",
        model: "gemini-3.1-flash-lite",
        evidence: {
          source:
            "AI-PROVIDERS-REPAIR battery round 3: all-four pass, T1 381ms — own free-tier bucket (GEMINI_GROUNDED_MODELS precedent: a 503 on one family falls through to the next). R2 re-run: the production-shaped T4 survivor 3/3 — the strongest TEXT verdict of the vision families",
          status: "measured",
        },
      },
      {
        provider: "gemini",
        model: "gemini-3.5-flash-lite",
        role: "tail",
        evidence: {
          source:
            "AI-PROVIDERS-REPAIR battery round 3: all-four pass (3.3s/3.3s/7.5s/5.0s under the old T4 shape; the R2 production-shaped re-run measured it 1/3 — a TEXT-class verdict) — the third lite-family last resort",
          status: "measured",
        },
      },
    ],
    policy: {
      // Deterministic identification task — the audit's structured band
      // floor (INF-9) and the source implementation's temperature 0.
      temperature: 0.1,
      // Source parity: 3,200 output tokens cover a 15-item decomposition
      // with the 18-key micros record (the study §5 output model ~800-1,800).
      maxTokens: 3200,
      jsonMode: true,
      // Vision inference is slower than text — 60s per model on the GHA
      // runner (the source's 25s was a synchronous-route cap; the queue
      // has no user waiting). Budget: 480000/3 = 160s ≫ 60s (caller-bound).
      timeoutMs: 60_000,
      maxModels: 3,
      chain: "vision",
      budgetEnv: "AI_CHAIN_TOTAL_BUDGET_MS",
    },
    gates: [
      "schemas-meal-scan Zod (strict positive/bounded)",
      "grounding: library findFoodForAIItem + catalog exact-match (hallucinated macros replaced)",
      "HITL — no save without member review + explicit confirm (D-3 بند 5)",
    ],
    metering: { scope: "diary:meal-scan" },
    entry: {
      surface: "ai_jobs",
      trigger:
        "member meal photo → eligibility gate (paid tiers, D-3 بند 1) + atomic daily/monthly quota RPC → ai_jobs queue (success-only, image deleted after processing)",
    },
    knobs: ["AI_CHAIN_TOTAL_BUDGET_MS", "GEMINI_MODEL", "MEAL_SCAN_ENABLED"],
    doc: {
      since: "2026-11-30 (F2-ج executive frame — owner order; D-3 five clauses + the 2026-11-30 operational decisions: paid-only · 2 scans/day/member · 900/month global cap)",
      rationale:
        "Meal-photo decomposition for the food diary: ONE vision call per scan on the free-tier vision chain, three anti-hallucination defenses (strict Zod + grounding to the curated library/catalog + mandatory HITL review before any save). The image never persists — deleted the moment processing completes (owner decision 5).",
      evidence:
        "src/lib/ai/schemas-meal-scan.ts (adapted from the MIT source — study §2) · src/lib/meal-scan.ts (processor core) · docs/archive/MEAL-SCAN-COST-STUDY-F2C-2026-11-29.md §2/§4/§5/§6",
    },
  },

  "diary:label-ocr": {
    id: "diary:label-ocr",
    family: "diary",
    role: {
      json: true,
      streaming: false,
      language: "both",
      // The label image (~1,300 tokens) + prompt (~300) + output
      // (~400-700 — one compact object, no 15-item array) — the
      // measured label-OCR model (~2k total, under the meal-scan's
      // ~2.4k on the same free-tier budget).
      payloadClass: "medium",
    },
    // F2-د (Wave 4 item 1 — owner order 2026-11-30 «نفّذ البند التالي
    // غير المنفذ حسب ترتيب الخطة المعتمدة في المستودع»): «نفس خط F2-ج
    // بمخطط مختلف (label-OCR)» — the SECOND vision function, riding the
    // IDENTICAL gemini-only ladder VERBATIM (one transport, two functions
    // — the canary pins the byte equality; the 2026-11-29 live-measured
    // purge applies to the vision transport, not to one role).
    ladder: [
      // AI-PROVIDERS-REPAIR (2026-12-20, battery round 3 — run #50650563761):
      // the vision ladder is re-ranked by MEASUREMENT — the old
      // gemini-3.5-flash lead measured 22s T1 + a daily-quota 429 on T2,
      // and gemini-3.8-flash hung 45s on T2, while the LITE families
      // swept all four battery tests. Vision capability is unchanged (the
      // lite families accept inline images); each family still bills its
      // OWN free-tier bucket (a 503/429 on one falls through to the next
      // — the F2-ج family precedent). The ladder stays byte-equal to
      // the engine's INTERLEAVED_VISION_CHAIN (the canary pins it).
      {
        provider: "gemini",
        model: "gemini-flash-lite-latest",
        role: "fixed-lead",
        evidence: {
          source:
            "AI-PROVIDERS-REPAIR battery round 3 (run #50650563761): all-four pass (T1 2.4s · T2 4.4s ar=1.0 · T3 7.3s/1444w · T4 4.3s/6-6 under the OLD too-small T4 shape; the R2 production-shaped T4 re-run measured it 1/3 — a TEXT-class verdict that does not touch its vision evidence) — still the ONLY free vision transport (groq scout 404 · openrouter :free 404, the F2-ج live frame)",
          status: "measured",
        },
      },
      {
        provider: "gemini",
        model: "gemini-3.1-flash-lite",
        evidence: {
          source:
            "AI-PROVIDERS-REPAIR battery round 3: all-four pass, T1 381ms — own free-tier bucket (GEMINI_GROUNDED_MODELS precedent: a 503 on one family falls through to the next). R2 re-run: the production-shaped T4 survivor 3/3 — the strongest TEXT verdict of the vision families",
          status: "measured",
        },
      },
      {
        provider: "gemini",
        model: "gemini-3.5-flash-lite",
        role: "tail",
        evidence: {
          source:
            "AI-PROVIDERS-REPAIR battery round 3: all-four pass (3.3s/3.3s/7.5s/5.0s under the old T4 shape; the R2 production-shaped re-run measured it 1/3 — a TEXT-class verdict) — the third lite-family last resort",
          status: "measured",
        },
      },
    ],
    policy: {
      // Deterministic extraction — printed numbers, zero creativity (the
      // structured band floor INF-9; the source's label-OCR temperature 0
      // spirit, the meal-scan's 0.1 letter).
      temperature: 0.1,
      // One compact object (name/brand/barcode/serving + one or two
      // macro columns) — 1,600 covers it with margin.
      maxTokens: 1600,
      jsonMode: true,
      timeoutMs: 60_000,
      maxModels: 3,
      chain: "vision",
      budgetEnv: "AI_CHAIN_TOTAL_BUDGET_MS",
    },
    gates: [
      "schemas-label-ocr Zod (units g/ml/serving + printed-value ranges — the plan's criterion 1+2)",
      "post-normalization range re-check (derived per-100g ≤ 5,000 kcal / 100g macro caps)",
      "HITL — no custom-food save without member review + explicit confirm",
    ],
    metering: { scope: "diary:label-ocr" },
    entry: {
      surface: "ai_jobs",
      trigger:
        "member label photo → eligibility gate (paid tiers, D-3 بند 1 generalized) + the shared atomic image-scan budget door (enqueue_image_scan RPC, migration 0139) → ai_jobs queue (success-only, image deleted after processing)",
    },
    knobs: ["AI_CHAIN_TOTAL_BUDGET_MS", "GEMINI_MODEL", "LABEL_SCAN_ENABLED"],
    doc: {
      since: "2026-11-30 (F2-د — Wave 4 item 1 of docs/opencalory-integration-review-2026-11-28/; owner order «نفّذ البند التالي غير المنفذ حسب ترتيب الخطة المعتمدة في المستودع»)",
      rationale:
        "Nutrition-label OCR: ONE vision call per label on the free-tier vision chain, reading the printed panel into a custom-food draft. The label's printed values ARE the declared truth (no grounding — a documented decision), so the defenses are strict bounded Zod + the post-derivation range re-check + the mandatory HITL review before any save. The image never persists (the F2-ج law, same bucket, same sweep).",
      evidence:
        "src/lib/ai/schemas-label-ocr.ts (adapted from the MIT source's label-OCR concept — study §2 + 01 audit §4) · src/lib/label-ocr.ts (processor core) · docs/opencalory-integration-review-2026-11-28/04-PHASED-PLAN-AR.md §F2-د",
    },
  },

  "diary:meal-ideas": {
    id: "diary:meal-ideas",
    family: "diary",
    role: {
      json: true,
      streaming: false,
      language: "both",
      // Prompt (~600: remaining budget + constraint block + shape) +
      // output (~700-1000: 3 ideas × ≤6 items of name/nameEn/grams, NO
      // macros — the schema refuses them, grounding owns every number).
      payloadClass: "medium",
    },
    // F2-هـ (Wave 4 item 2 — owner order 2026-12-01 «نفّذ البند التالي
    // غير المنفذ حسب ترتيب الخطة المعتمدة في المستودع»): the diary's
    // TEXT chain function — the standard rotated text ladder (the
    // plan:nutrition-alt precedent, the closest member meal-text
    // function), NOT the vision chain: meal ideas analyze no image.
    ladder: [...ROTATED_LEADS, GEMINI_TAIL],
    policy: {
      // INF-9's own exception band: ideas ARE an explicit variety goal
      // («إبقاء 0.8 فقط حيث التنويع هدف صريح») — 0.6 matches the meal
      // swap's difference goal (three DISTINCT ideas, never near-copies).
      temperature: 0.6,
      // 3 ideas × ≤6 items + why lines ≈ 700-1000 tokens — 2000 covers
      // the repair retry's larger listing too.
      maxTokens: 2000,
      jsonMode: true,
      timeoutMs: 60_000,
      maxModels: 3,
      budgetEnv: "AI_CHAIN_TOTAL_BUDGET_MS",
    },
    gates: [
      "schemas-meal-ideas Zod (ideas 1-3 · items 1-6 · grams 10-2000 · NO model macros — grounding owns every number)",
      "grounding MANDATORY: library findFoodForAIItem + catalog exact (an unanchored item is DROPPED — plan criterion 4)",
      "plan-ai-validation constraint gate: checkItemConstraints (halal + diet + allergy + clinical + keto-dairy, on the ANCHOR's real carbs) + constraintsTextViolation on titles/reasons",
      "budget law: each idea's computed calories ∈ [50, min(2000, 1.25×remaining)]",
      "HITL — no diary save without member review + explicit confirm (plan criterion 1)",
    ],
    metering: { scope: "diary:meal-ideas" },
    entry: {
      surface: "ai_jobs",
      trigger:
        "member diary ideas button → no-targets/depleted honest precheck + the unified monthly SWAP quota (meal family — checkSwapQuota; success-only plan_swaps recording with 0110's UNIQUE job_ref) → ai_jobs queue",
    },
    knobs: ["AI_CHAIN_TOTAL_BUDGET_MS", "MEAL_IDEAS_ENABLED"],
    doc: {
      since: "2026-12-01 (F2-هـ — Wave 4 item 2 of docs/opencalory-integration-review-2026-11-28/; owner order «نفّذ البند التالي غير المنفذ حسب ترتيب الخطة المعتمدة في المستودع»)",
      rationale:
        "Meal ideas sized to the day's remaining macros: ONE text call per job on the standard rotated ladder, with mandatory grounding (zero items outside the library/catalog — the schema refuses model macros entirely), the platform's existing dietary-constraint gate, and the mandatory HITL review before any diary save. The quota is the unified monthly swap quota (meal family) — a text feature, deliberately NOT the D-3 image-scan budget.",
      evidence:
        "src/lib/ai/schemas-meal-ideas.ts · src/lib/meal-ideas.ts (processor core: budget math + grounding assembly + repair retry) · docs/opencalory-integration-review-2026-11-28/04-PHASED-PLAN-AR.md §F2-هـ",
    },
  },

  /* ═══════════════════════ FAMILY: blog ═══════════════════════ */

  "blog:research": {
    id: "blog:research",
    family: "blog",
    role: { json: true, streaming: false, language: "both", payloadClass: "heavy" },
    ladder: [
      // The grounded arm ladder is language-split — documented below in
      // `grounding`; generation synthesis rides the ordinary chain.
      ...ROTATED_LEADS,
      GEMINI_TAIL,
    ],
    policy: {
      temperature: 0.7,
      maxTokens: 4000,
      timeoutMs: 180_000,
      budgetEnv: "AI_CHAIN_TOTAL_BUDGET_MS",
    },
    gates: [
      "live-evidence gate 344 (200-without-URLs = honest failure)",
      "normalizeResearch (topics>0, keywords≥5)",
      "researchSource stamp (fallback never silent)",
    ],
    metering: { scope: "blog:research" },
    entry: { surface: "gha-workflow", trigger: "blog-post-{ar,en}.yml P0 + manual dispatch (same workflow)" },
    grounding: {
      armsAr: ["tavily", "groq", "exa", "gemini"],
      armsEn: ["exa", "tavily", "groq", "gemini"],
      geminiDormant: true,
      note: "§6-أ FINAL language-split state (Phase 5-B): EN leads Exa (80/80 · 46% authority · μ=529ms), AR leads Tavily (10/11 Arabic) and reaches Exa THIRD with the English-equivalent query; groq = agentic browser_search; gemini = dormant last arm (GEMINI_GROUNDED_ENABLED=0 drops it). FRAME 443: the engine's groundedArmOrder() READS this spec as its single source (the former independent engine-side split is gone) — changing this ladder changes the actual walk.",
    },
    knobs: ["GROUNDED_ARM_ORDER", "GEMINI_GROUNDED_ENABLED", "TAVILY_*", "EXA_*"],
    doc: {
      since: "5-A/5-B (2026-10-31) · maxTokens 4000 fix (run 41129910118)",
      rationale:
        "P0 research: synthesis JSON over live sources. maxTokens 4000 (PHASE 171 family — CoT-heavy reasoning models truncate a 2500 cap mid-JSON once the §6-أ evidence base grew ~+2k tokens). timeoutMs 180s: OR reasoning CoT runs 30–90s on the real research prompt (live 38846158680).",
      evidence: "blog-research.ts:511 option block + groundedArmOrder (audit §3-ب row 1)",
    },
  },

  "blog:pairing": {
    id: "blog:pairing",
    family: "blog",
    role: { json: true, streaming: false, language: "both", payloadClass: "light" },
    ladder: [CF_PAIRING_LEAD, ...ROTATED_LEADS, GEMINI_TAIL],
    policy: {
      temperature: 0.3,
      maxTokens: 400,
      jsonMode: true,
      timeoutMs: 45_000,
      // AUDIT §9-2.5: 2→3 deep walk for a light call; PHASE 5-E (§10-هـ):
      // 3→4 — same precedent one slot deeper, riding the CF role lead.
      maxModels: 4,
      budgetEnv: "AI_CHAIN_TOTAL_BUDGET_MS",
    },
    gates: ["parsePairingJSON (strict candidates match)", "PAIRING_MAX_ATTEMPTS=3", "neuron barrier 95% / warning 80%"],
    metering: { scope: "blog:pairing" },
    entry: { surface: "gha-workflow", trigger: "pipeline pairing step (CREATE + RESUME with restricted candidate set)" },
    knobs: ["CF_ARM_ENABLED", "AI_PROVIDER_COOLDOWN_MS"],
    doc: {
      since: "Phase 5-C (CF role) · 5-E (resume pairing + 3→4)",
      rationale: "AR↔EN topic pairing choice — a MEASURED CF agile role (strict JSON, 400 tokens) with the ordinary chain as fallback.",
      evidence: "blog-pairing.ts:301 option block + cf-role-probe GREEN ×2 (41145616267, 41145984029) + COMPLETE-EXAM 2026-12-21 (runs #50796929163/#50802005645/#50805374891): the CF 70b role lead measured T1+T2+T3 pass 3/3 on the live battery (~445 neurons/call at the T4 shape, 882ms T1 — its T4-class strict-JSON failure is a HEAVY-class fact, irrelevant to this light role)",
    },
  },

  "blog:pick-topic": {
    id: "blog:pick-topic",
    family: "blog",
    langTemplate: { style: "suffix", variants: ["ar", "en"] },
    role: { json: true, streaming: false, language: "both", payloadClass: "light" },
    ladder: [...ROTATED_LEADS, GEMINI_TAIL],
    policy: {
      temperature: 0.4,
      maxTokens: 120,
      jsonMode: true,
      // PHASE 177: 40s killed the strongest model's CoT — 220 aborts in 14d
      // lived exactly here; GHA budget 360s/3 = 120s allows 90s comfortably.
      timeoutMs: 90_000,
      maxModels: 3,
      budgetEnv: "AI_CHAIN_TOTAL_BUDGET_MS",
    },
    gates: ["index ∈ candidate set (deterministic fallback pick)"],
    metering: { scope: "blog:pick-topic-{lang}" },
    entry: { surface: "gha-workflow", trigger: "pipeline P1 pick (auto + manual dispatch share the workflow)" },
    knobs: ["AI_CHAIN_TOTAL_BUDGET_MS"],
    doc: {
      since: "PHASE 177 window fix",
      rationale: "P1 topic choice — tiny JSON (index); 90s window funds ultra-550b CoT.",
      evidence: "blog-pipeline.ts:213 option block (audit §3-ب row 3)",
    },
  },

  "blog:outline": {
    id: "blog:outline",
    family: "blog",
    langTemplate: { style: "suffix", variants: ["ar", "en"] },
    role: { json: false, streaming: false, language: "both", payloadClass: "medium" },
    ladder: [...ROTATED_LEADS, GEMINI_TAIL],
    policy: {
      temperature: 0.6,
      maxTokens: 4000,
      // jsonMode deliberately DROPPED (PHASE 161.5 pattern): Groq strict
      // json mode hard-fails when a reasoning model burns completion tokens
      // on hidden CoT — the tolerant 161.5-hardened parseJSON salvages
      // partial/fenced JSON instead.
      jsonMode: false,
      // PHASE 177: 70s→110s (ultra-550b outline aborts at 70s, 220×/14d);
      // BLOG-PROVIDER-FAILOVER 2026-10-16: maxModels 2→3 (run 38847288514 —
      // a healthy groq entry sat beyond a 2-deep walk).
      timeoutMs: 110_000,
      maxModels: 3,
      budgetEnv: "AI_CHAIN_TOTAL_BUDGET_MS",
    },
    gates: ["outline gates (H2 5–8 · LSI · imagePlan · IMAGE LAW 173)", "slugBase latin law"],
    metering: { scope: "blog:outline-{lang}" },
    entry: { surface: "gha-workflow", trigger: "pipeline P1 outline" },
    knobs: ["AI_CHAIN_TOTAL_BUDGET_MS"],
    doc: {
      since: "PHASE 171 (2600→4000) · 177 · 2026-10-16 failover",
      rationale: "P1 outline JSON (~700 tokens + reasoning CoT headroom).",
      evidence: "blog-pipeline.ts:314 option block (audit §3-ب row 4)",
    },
  },

  "blog:content": {
    id: "blog:content",
    family: "blog",
    langTemplate: { style: "suffix", variants: ["ar", "en"] },
    role: { json: false, streaming: false, language: "both", payloadClass: "heavy" },
    ladder: [...ROTATED_LEADS, GEMINI_TAIL],
    policy: {
      temperature: 0.7,
      maxTokens: 6400,
      jsonMode: false, // tolerant extraction instead of strict-mode hard fails
      // GROQ FREE FIT: 8k TPM counts max_tokens — 6400 keeps a 1500-2500-word
      // article (~3000 output tokens) under the ceiling with headroom.
      // R3: maxModels 2→3 — the 480s budget funds a third live entry; the
      // per-entry clamp re-admits groq at ~4.8-4.9k max_tokens.
      // ADSENSE-READINESS-AUDIT-CLOSURE (2026-12-24): the caller rides a
      // chain-level LENGTH-CONTRACT GATE (dispatchAI validate →
      // articleContractViolation in blog-pipeline.ts) — a sub-floor draft is
      // an honest failure of its entry and the walk fails over in-call
      // (the AR stall class: 51581749532 counted sub-floor drafts as chain
      // success, the ×3 fresh-process retry re-rolled the same model).
      // The floor itself is caller-owned single-source — never a policy
      // field here.
      timeoutMs: 150_000,
      maxModels: 3,
      budgetEnv: "AI_CHAIN_TOTAL_BUDGET_MS",
    },
    gates: ["BLOG_EXECUTION_WORD_FLOOR 1000 (P2 rejection net)", "P5 battery later"],
    metering: { scope: "blog:content-{lang}" },
    entry: { surface: "gha-workflow", trigger: "pipeline P2 content generation" },
    knobs: ["AI_CHAIN_TOTAL_BUDGET_MS", "GROQ_MAX_TOKENS_CLAMP"],
    doc: {
      since: "2026-08-27 · R3 (2026-09-29) 2→3",
      rationale: "P2 full-article generation — the pipeline's heaviest writing call.",
      evidence: "blog-pipeline.ts:545 option block (audit §3-ب row 5)",
    },
  },

  "blog:review": {
    id: "blog:review",
    family: "blog",
    langTemplate: { style: "suffix", variants: ["ar", "en"] },
    role: { json: false, streaming: false, language: "both", payloadClass: "heavy" },
    // AI-PROVIDERS-REPAIR-R2 (owner order 2026-12-21, independent-review
    // gap 3 «أصلح التناقض بين ترتيب blog:review وحارس Groq القديم. لا
    // تسجل Groq بديلًا لـP4 طالما أن الحارس يستبعده»): this ladder is
    // now EXPLICIT and guard-consistent — it lists ONLY the entries the
    // engine's walk can actually serve for a P4-shaped payload. The
    // shared ROTATED_LEADS spread is deliberately NOT used here because
    // it documents groq entries that the engine's R3 TPM guard DROPS
    // for this call (see policy note below) — a ladder that lists
    // unservable providers is a contradiction, not documentation.
    ladder: [
      {
        provider: "gemini",
        model: "gemini-3.1-flash-lite",
        role: "fixed-lead",
        evidence: {
          source:
            "AI-PROVIDERS-REPAIR-R2 3-round production-shaped battery re-run (runs #50677343288/#50677356668/#50679589098): T4 3/3 PASS (6.7s/6.4s/5.6s — the ONLY model with a consistently completed review that preserves the length contract, the H2 sequence and the FAQ on EVERY draw) — PROMOTED to the fixed-lead by the measured re-ranking law (its sibling flash-lite-latest answered 1/3); own free-tier bucket (a 503/429 here falls through to the tail)",
          status: "measured",
        },
      },
      {
        provider: "gemini",
        model: "gemini-flash-lite-latest",
        role: "tail",
        evidence: {
          source:
          "AI-PROVIDERS-REPAIR-R2 3-round production-shaped battery re-run: T4 1/3 (R1 pass 5.1s · R2 unparseable review JSON · R3 length shrink 1076 < 1111) — DEMOTED from the fixed-lead to the tail by the measured re-ranking law; own free-tier bucket independent of the lead's",
          status: "measured",
        },
      },
    ],
    policy: {
      temperature: 0.4,
      maxTokens: 6400,
      jsonMode: false,
      // GUARD-CONSISTENT LADDER (R2, gap 3): groq is EXCLUDED for this
      // call BY DESIGN and BY ARITHMETIC — the R3 Groq TPM guard computes
      // est = prompt/4 + maxTokens + 800 ≈ 10.4–11.3k for the production
      // (CONTENT-QUALITY-PIPELINE-REDESIGN 2026-12-25: +137 est tokens from
      // the POLISH-ONLY law + SUBSTANCE CONTRACT — same-commit window update)
      // review payload, over the 7.2k request window; the clamp floor
      // (3800 output tokens) is not met, so every groq entry is dropped
      // before the network call (a P4 request CANNOT fit Groq's free-tier
      // 8k TPM window without cutting the article below the length
      // contract — the guard is not raised without a measured proof of
      // load tolerance, owner law 2026-12-21). OpenRouter/NVIDIA carry no
      // P4 entry today either (measured: OR :free heavy calls 429 the
      // 50/day cap or fail T2; every NIM model is over the timeout
      // budgets) — so the measured P4 set is gemini-only UNTIL a future
      // battery T4 pass (production shape) re-admits an INDEPENDENT
      // provider (OpenRouter re-entry = the battery's expanded live
      // catalog discovery; 161.2 live-call law). An independent-provider
      // P4 failover is therefore PENDING that evidence — documented
      // honestly here, never claimed.
      // AI-PROVIDERS-COMPLETE-EXAM 2026-12-21 (3 rounds, runs
      // #50796929163/#50802005645/#50805374891 + the live failover probe
      // in #50805374891): the comprehensive sweep of EVERY project-defined
      // provider re-measured the independent set on the production-shaped
      // T4 and NONE passed — CF llama-3.3-70b T4 0/3 (deterministic
      // strict-JSON break: raw unescaped newlines inside the JSON string
      // — the ONLY independent model that completes the heavy payload at
      // all: finish=stop ×3 at 22-26s, ~445 neurons/call; a CF-side JSON
      // fix makes it the leading independent re-entry candidate) · CF
      // llama-4-scout over budget (T2 timeout ×2, T3 timeout — its role
      // cap is 30s) · Mistral blocked at the ACCOUNT level (HTTP 402
      // «You need a subscription» ×3 — never a model verdict) · groq
      // gpt-oss-120b 0/3 again (4-6/7 H2s + FAQ loss) · gpt-oss-20b 1/2 ·
      // qwen3.8-27b 0/1 measured (1109<1111 shrink) + 2× the request-too-
      // large 429 TPM wall · no OR :free / NIM model reaches T3. The LIVE
      // failover probe (gemini lead poisoned via the engine's own
      // GEMINI_MODEL knob) measured the pending state directly: the walk
      // drops groq by the TPM arithmetic → openrouter lead no-ops → both
      // poisoned gemini tails 404 → honest NO ANSWER — the independent
      // P4 failover remains PENDING exactly as documented.
      // BLOG-PROVIDER-FAILOVER 2026-10-16: 110s→150s + budget 480s→600s
      // (run 38851515578 — every non-gemini entry aborted at 110s on the
      // ~11.8k-token payload).
      // R2 BATTERY OUTCOME (3 rounds, production shape — runs
      // #50677343288/#50677356668/#50679589098): NO independent provider
      // passed the production-shaped T4 (groq gpt-oss-120b 0/3
      // deterministic shrink · gpt-oss-20b 2/3 with a structure fail ·
      // qwen3.8-27b quota-blocked · every OR :free re-probe 429 · every
      // NIM model over budget) — the measured P4 set stays gemini-only
      // and the independent-provider P4 failover stays PENDING that
      // future evidence (never claimed before measured).
      timeoutMs: 150_000,
      maxModels: 4,
      budgetEnv: "AI_CHAIN_TOTAL_BUDGET_MS",
    },
    gates: ["BLOG_EXECUTION_WORD_FLOOR 1000", "length-preservation contract", "P5 battery + R1 repair loop"],
    metering: { scope: "blog:review-{lang}" },
    entry: { surface: "gha-workflow", trigger: "pipeline P4 review/enhance (+ repair directives)" },
    knobs: ["AI_CHAIN_TOTAL_BUDGET_MS", "GROQ_MAX_TOKENS_CLAMP"],
    doc: {
      since: "PHASE 177 (4 models) · 2026-10-16 (150s/600s) · AI-PROVIDERS-REPAIR-R2 2026-12-21 (guard-consistent explicit ladder; 3-round production-shaped battery re-ranked the lead to gemini-3.1-flash-lite 3/3)",
      rationale:
        "P4 review — full-draft payload, deep walk 4, real CoT window. The ladder lists ONLY guard-eligible entries (gemini lite ×2): groq is dropped by the R3 TPM guard at this payload size (est 10.4-11.3k > 7.2k window; clamp below the 3800 floor — window updated by the 2026-12-25 redesign, +137 est tokens), openrouter/nvidia carry no measured P4-capable entry — an independent-provider P4 fallback is pending the next battery's production-shaped T4 evidence (never claimed before measured).",
      evidence: "blog-pipeline.ts:1010 option block (audit §3-ب row 6) · blog-p4-review-contract.ts (the shared prompt the battery measures) · battery runs #50677343288/#50677356668/#50679589098 (production-shaped T4, 3 rounds: 3.1-lite 3/3 · flash-lite-latest 1/3) · COMPLETE-EXAM 2026-12-21 runs #50796929163/#50802005645/#50805374891 (the every-provider sweep: 3.1-lite 1 pass + 1 structure-fail + 1 transient — still the best measured P4 set, no independent pass)",
    },
  },

  "blog:latin-tokens-ar": {
    id: "blog:latin-tokens-ar",
    family: "blog",
    role: { json: true, streaming: false, language: "ar", payloadClass: "light" },
    ladder: [CF_SCOUT_LEAD, ...ROTATED_LEADS, GEMINI_TAIL],
    policy: {
      temperature: 0.2,
      maxTokens: 1200,
      jsonMode: true,
      timeoutMs: 60_000,
      maxModels: 3,
      budgetEnv: "AI_CHAIN_TOTAL_BUDGET_MS",
    },
    gates: ["isValidArabicTermValue (per value — pure MSA only)", "dictionary pass first (deterministic)"],
    metering: { scope: "blog:latin-tokens-ar" },
    entry: { surface: "gha-workflow", trigger: "P4 localized latin repair (token-only conversion call)" },
    knobs: ["CF_ARM_ENABLED", "LATIN_REPAIR_LEGACY"],
    doc: {
      since: "R2 Execution-Path Audit §9-4 · CF role Phase 5-C",
      rationale: "Token-only {token→arabic} JSON (est <1k tokens ⇒ groq-eligible); a MEASURED CF scout agile role leads.",
      evidence: "blog-pipeline.ts:1364 option block + probe Jaccard 1.0 + COMPLETE-EXAM 2026-12-21: the scout role lead measured T1 pass 3/3 (9.7s) and T2 pass 1/3 with 2 timeouts at the 45s window — the latin-token role payload is sub-second-class light (the timeouts are a HEAVY-class fact, irrelevant to this role), and its 131k context carries the T4 shape comfortably",
    },
  },

  // AI-QUALITY-REPAIR-LOOP (owner order 2026-11-16): the dialect twin
  // of blog:latin-tokens-ar — the context-aware conversion call for
  // ARABIC dialect markers the deterministic dictionary cannot fix
  // position-safely (عشان/عايز/مش…). Mirrors the latin-tokens policy
  // exactly (same payload class, same ladder, same per-value gate).
  "blog:dialect-tokens-ar": {
    id: "blog:dialect-tokens-ar",
    family: "blog",
    role: { json: true, streaming: false, language: "ar", payloadClass: "light" },
    ladder: [CF_SCOUT_LEAD, ...ROTATED_LEADS, GEMINI_TAIL],
    policy: {
      temperature: 0.2,
      maxTokens: 1200,
      jsonMode: true,
      timeoutMs: 60_000,
      maxModels: 3,
      budgetEnv: "AI_CHAIN_TOTAL_BUDGET_MS",
    },
    gates: [
      "isValidArabicTermValue (per value — pure MSA only)",
      "deterministic-dialect-dictionary pass first (position-safe swaps only)",
      "validateDialectRepair (blog-msa — strong=0, weak strictly improved, no NEW latin, preservation family)",
    ],
    metering: { scope: "blog:dialect-tokens-ar" },
    entry: { surface: "gha-workflow", trigger: "P4 localized dialect repair (marker+context conversion call)" },
    knobs: ["CF_ARM_ENABLED"],
    doc: {
      since: "AI-QUALITY-REPAIR-LOOP 2026-11-16",
      rationale:
        "Token-only {marker→MSA} JSON with each marker's sentence for disambiguation (est <1.5k tokens ⇒ groq-eligible); repairs the live «حاجة» failure class (the 2026-11-16 scheduled AR run + 8/13 AR runs).",
      evidence: "blog-pipeline.ts translateDialectTokens + blog-msa.ts validateDialectRepair",
    },
  },

  // COVER-ALT-INTEGRITY (owner order 2026-12-27 «IMAGE-ALT-INTEGRITY +
  // GOVERNANCE-GATES-CLOSURE»): the EN→AR alt-description chain for
  // image-change paths — a cover pick's screened stock alt is ENGLISH,
  // and 20 live AR rows measured EN/mixed alts because every writer
  // dumped it raw. One short faithful {alt} JSON per changed cover;
  // blog-cover-alt.ts gates the value with the five selection screens +
  // MSA + zero-Latin, and every failure degrades to the honest
  // same-language fallback (never an English alt on an Arabic row).
  "blog:cover-alt-ar": {
    id: "blog:cover-alt-ar",
    family: "blog",
    role: { json: true, streaming: false, language: "ar", payloadClass: "light" },
    ladder: [CF_SCOUT_LEAD, ...ROTATED_LEADS, GEMINI_TAIL],
    policy: {
      temperature: 0.2,
      maxTokens: 400,
      jsonMode: true,
      timeoutMs: 60_000,
      maxModels: 3,
      budgetEnv: "AI_CHAIN_TOTAL_BUDGET_MS",
    },
    gates: [
      "isValidCoverAlt/coverAltUnsafe (blog-cover-alt — the five selection screens, single-source)",
      "MSA strong=0 + zero-Latin + no markdown/URLs (blog-cover-alt)",
      "honest degradation: null → the article-title fallback, never an EN alt on an AR row",
    ],
    metering: { scope: "blog:cover-alt-ar" },
    entry: { surface: "gha-workflow", trigger: "P5 publish + unified-image-remediation + ai-job drafts (AR rows' cover alts)" },
    knobs: ["CF_ARM_ENABLED"],
    doc: {
      since: "IMAGE-ALT-INTEGRITY 2026-12-27",
      rationale:
        "One-{{\"alt\"}} JSON with an ≤300-char source description (est <1k tokens ⇒ groq-eligible); the mirrors-latin-tokens light ladder — same payload class as the measured scout role.",
      evidence: "src/lib/blog-cover-alt-ai.ts translateCoverAltToArabic (the server twin of the pure blog-cover-alt.ts leaf — the parse-json client-bundle precedent) + the 2026-12-27 live measured 20-row EN/mixed alt class it closes",
    },
  },

  "blog:latin-repair-ar": {
    id: "blog:latin-repair-ar",
    family: "blog",
    role: { json: false, streaming: false, language: "ar", payloadClass: "heavy" },
    ladder: [...ROTATED_LEADS, GEMINI_TAIL],
    policy: {
      temperature: 0.2,
      maxTokens: 6400,
      jsonMode: false,
      timeoutMs: 110_000,
      maxModels: 3,
      budgetEnv: "AI_CHAIN_TOTAL_BUDGET_MS",
    },
    gates: ["sentinel parsing (LATIN_REPAIR_MAIN/NOTES)", "P4/P5 MSA gates (scanLatinContamination)"],
    metering: { scope: "blog:latin-repair-ar" },
    entry: {
      surface: "gha-workflow",
      trigger: "LEGACY full-article latin repair — reachable ONLY via LATIN_REPAIR_LEGACY=1 (rollback flag)",
    },
    knobs: ["LATIN_REPAIR_LEGACY", "AI_CHAIN_TOTAL_BUDGET_MS"],
    doc: {
      since: "Phase 176 + R2 split (2026-09-29)",
      rationale: "Legacy full-article repair path kept verbatim behind the rollback flag.",
      evidence: "blog-pipeline.ts:1420 option block (audit §3-ب row 8)",
    },
  },

  "blog:topics": {
    id: "blog:topics",
    family: "blog",
    langTemplate: { style: "suffix", variants: ["ar", "en"] },
    role: { json: true, streaming: false, language: "both", payloadClass: "light" },
    ladder: [...ROTATED_LEADS, GEMINI_TAIL],
    policy: {
      temperature: 0.85,
      maxTokens: 800, // (was 600) Groq json_validate_failed truncation 2026-08-28
      jsonMode: true,
      timeoutMs: 22_000,
      maxModels: 2, // Vercel Hobby budget
      budgetEnv: "AI_CHAIN_TOTAL_BUDGET_MS",
    },
    gates: ["topic shape check + deterministic fallback list"],
    metering: { scope: "blog:topics-{lang}" },
    entry: { surface: "vercel-sync", trigger: "smart topic suggestions (auto + manual editor)" },
    knobs: ["AI_CHAIN_TOTAL_BUDGET_MS"],
    doc: {
      since: "topic-suggest frames",
      rationale: "Light JSON topic list; Vercel 52s clamp (22s × 2).",
      evidence: "blog-topics.ts:657 option block (audit §3-ب row 9)",
    },
  },

  /* ── BLOG VISUAL-BRIEF — the P3 image-discovery planner (diversity
   * engine 2026-11-13): turns the article (title/topic/H2s) into a
   * precise ENGLISH multi-query stock-search plan. Light JSON payload,
   * deterministic per-domain fallback below it (blog-image-discovery.ts)
   * — a failed/invalid brief NEVER fails the pipeline. */
  "blog:visual-brief": {
    id: "blog:visual-brief",
    family: "blog",
    langTemplate: { style: "suffix", variants: ["ar", "en"] },
    role: { json: true, streaming: false, language: "both", payloadClass: "light" },
    ladder: [...ROTATED_LEADS, GEMINI_TAIL],
    policy: {
      temperature: 0.4,
      maxTokens: 900,
      jsonMode: true,
      timeoutMs: 45_000,
      maxModels: 3,
      budgetEnv: "AI_CHAIN_TOTAL_BUDGET_MS",
    },
    gates: ["validateBriefQueries (≥3 EN queries · scene spread ≥3 · 2-8 words)", "deterministic domain-scene fallback (never fails P3)"],
    metering: { scope: "blog:visual-brief-{lang}" },
    entry: { surface: "gha-workflow", trigger: "pipeline P3 image discovery (visual brief + multi-query plan)" },
    knobs: ["AI_CHAIN_TOTAL_BUDGET_MS"],
    doc: {
      since: "BLOG-DIVERSITY-ENGINE (2026-11-13)",
      rationale: "Light JSON brief; the old P3 searched one generic query per slot and picked randomly — the brief plans specific, scene-diverse EN queries with alternatives.",
      evidence: "blog-image-discovery.ts buildVisualBrief option block",
    },
  },

  /* ── BLOG DRAFT-GENERATE — the manual≡auto engine twin (§6-و, ت4) ──
   * The manual article request's PRIMARY path is the SAME paired pipeline
   * as automatic generation (Phase 162: enqueue dispatches
   * blog-post-{ar|en}.yml; the row becomes a dispatch receipt). This spec
   * registers the FALLBACK single-shot draft generator (runArticleGenerate,
   * dispatched with the historical tag "ai-job:article-generate" — tags are
   * the ids, so its counters/logs keep accumulating identically) as a blog-
   * family function: the ladder/policy BELOW is byte-identical to the
   * ai-job:article-generate spec, and ت4 (ai-registry.test.ts) pins that
   * identity on every run — the two engines resolve ONE policy from ONE
   * source, with ONLY the declared draft-vs-pipeline deltas (word contract
   * 1100-1400 vs 1500-2500 · one call vs six phases · is_published=false
   * always) living in the docs, never in the routing. */
  "blog:draft-generate": {
    id: "blog:draft-generate",
    family: "blog",
    role: { json: true, streaming: false, language: "both", payloadClass: "heavy" },
    ladder: [...ROTATED_LEADS, GEMINI_TAIL],
    policy: {
      temperature: 0.7,
      maxTokens: 6000,
      jsonMode: true,
      timeoutMs: 120_000,
      maxModels: 4,
      budgetEnv: "AI_CHAIN_TOTAL_BUDGET_MS",
    },
    gates: [
      "SEO-SLUG + IMAGE BUNDLE law (enrichment never fails the article)",
      "manual publish battery at editor publish (phase5-D)",
      "single-shot DRAFT spec — NEVER auto-published (is_published=false)",
    ],
    metering: { scope: "ai-job:article-generate" }, // the historical tag (tags-are-the-ids law)
    entry: {
      surface: "ai_jobs",
      trigger: "manual draft request → blog-pipeline-dispatch FIRST (Phase 162 twin); this engine runs ONLY when dispatch fails (fail-open)",
    },
    knobs: ["AI_CHAIN_TOTAL_BUDGET_MS"],
    doc: {
      since: "2026-08-28e · PHASE 161.4 · Phase 162 (pipeline-first twin)",
      rationale:
        "ENGINE TWIN (ت4): ladder/policy byte-identical to ai-job:article-generate — one source for both engines. Declared deltas: draft word contract 1100-1400 (coach review) vs the pipeline's 1500-2500; one call vs P0→P5; drafts land is_published=false. Permissions + execution context preserved per owner law (JOB_GATE coach request vs cron).",
      evidence: "ai-job-processors.ts runArticleGenerate option block (audit §3-ب row 10) + blog-pipeline-dispatch.ts (Phase 162)",
    },
  },

  /* ═══════════════ FAMILY: tools (ai_jobs article tools) ═══════════════ */

  "ai-job:article-generate": {
    id: "ai-job:article-generate",
    family: "tools",
    role: { json: true, streaming: false, language: "both", payloadClass: "heavy" },
    ladder: [...ROTATED_LEADS, GEMINI_TAIL],
    policy: {
      temperature: 0.7,
      // GROQ ELIGIBILITY LAW: 6000 keeps est ≈ 6975 < 7200 → still
      // groq-eligible while covering the 1100-1400-word contract.
      maxTokens: 6000,
      jsonMode: true,
      // PHASE 161.4: 120s × 4 = exactly the 480s workflow budget — per-model
      // time in the proven full-article class.
      timeoutMs: 120_000,
      maxModels: 4,
      budgetEnv: "AI_CHAIN_TOTAL_BUDGET_MS",
    },
    gates: [
      "coach/editor JOB_GATE",
      "single-shot DRAFT spec (1100-1400 words) — NEVER auto-published",
      "SEO-SLUG + IMAGE BUNDLE law (enrichment never fails the article)",
      "manual publish battery at editor publish (phase5-D)",
    ],
    metering: { scope: "ai-job:article-generate" },
    entry: {
      surface: "ai_jobs",
      trigger: "manual draft request → pipeline dispatch FIRST (Phase 162 twin); this single-shot engine is the FALLBACK when dispatch fails",
    },
    knobs: ["AI_CHAIN_TOTAL_BUDGET_MS"],
    doc: {
      since: "2026-08-28e · PHASE 161.4 (120s×4) · Phase 162 (pipeline-first)",
      rationale: "Fallback single-call draft generator — rides the SAME editorial-law blocks (no-fork canary) with the draft word contract.",
      evidence: "ai-job-processors.ts:1181 option block (audit §3-ب row 10)",
    },
  },

  // ── The ten editor article tools (ai-job-processors.ts:584) ──
  // HEAVY = {timeoutMs:120s, maxModels:3} for JSON tools;
  // LIGHT = {timeoutMs:70s, maxModels:2} for free-text tools (PHASE 177).

  "ai-job:paraphrase": {
    id: "ai-job:paraphrase",
    family: "tools",
    role: { json: false, streaming: false, language: "both", payloadClass: "medium" },
    ladder: [...ROTATED_LEADS, GEMINI_TAIL],
    policy: {
      temperature: 0.7,
      maxTokens: 4000,
      jsonMode: false,
      timeoutMs: 70_000,
      maxModels: 2,
      budgetEnv: "AI_CHAIN_TOTAL_BUDGET_MS",
    },
    gates: ["sentinel split (===CORRECTED===/===NOTES===)"],
    metering: { scope: "ai-job:paraphrase" },
    entry: { surface: "ai_jobs", trigger: "editor paraphrase button → ai_jobs(article_tool) → runner" },
    knobs: ["AI_CHAIN_TOTAL_BUDGET_MS"],
    doc: {
      since: "owner directive #3 (editor tools)",
      rationale: "LIGHT free-text rephrase (sentinel output, no JSON).",
      evidence: "ai-job-processors.ts:584 LIGHT branch (audit §3-ب rows 11-20)",
    },
  },

  "ai-job:summarize_bullets": {
    id: "ai-job:summarize_bullets",
    family: "tools",
    role: { json: false, streaming: false, language: "both", payloadClass: "medium" },
    ladder: [...ROTATED_LEADS, GEMINI_TAIL],
    policy: {
      temperature: 0.7,
      maxTokens: 1400,
      jsonMode: false,
      timeoutMs: 70_000,
      maxModels: 2,
      budgetEnv: "AI_CHAIN_TOTAL_BUDGET_MS",
    },
    gates: ["sentinel split"],
    metering: { scope: "ai-job:summarize_bullets" },
    entry: { surface: "ai_jobs", trigger: "editor summarize button" },
    knobs: ["AI_CHAIN_TOTAL_BUDGET_MS"],
    doc: {
      since: "owner directive #3",
      rationale: "LIGHT bullets summary — capped 1400 tokens.",
      evidence: "ai-job-processors.ts:584 (maxTokens branch: summarize_bullets→1400)",
    },
  },

  "ai-job:proofread": {
    id: "ai-job:proofread",
    family: "tools",
    role: { json: false, streaming: false, language: "both", payloadClass: "medium" },
    ladder: [...ROTATED_LEADS, GEMINI_TAIL],
    policy: {
      temperature: 0.3, // faithful correction
      maxTokens: 4000,
      jsonMode: false,
      timeoutMs: 70_000,
      maxModels: 2,
      budgetEnv: "AI_CHAIN_TOTAL_BUDGET_MS",
    },
    gates: ["sentinel split"],
    metering: { scope: "ai-job:proofread" },
    entry: { surface: "ai_jobs", trigger: "editor proofread button" },
    knobs: ["AI_CHAIN_TOTAL_BUDGET_MS"],
    doc: {
      since: "owner directive #3",
      rationale: "LIGHT proofread — low temperature for fidelity.",
      evidence: "ai-job-processors.ts:584 (temperature branch: proofread→0.3)",
    },
  },

  "ai-job:seo_pack": {
    id: "ai-job:seo_pack",
    family: "tools",
    role: { json: true, streaming: false, language: "both", payloadClass: "medium" },
    ladder: [...ROTATED_LEADS, GEMINI_TAIL],
    policy: {
      temperature: 0.7,
      maxTokens: 1600,
      jsonMode: true,
      timeoutMs: 120_000,
      maxModels: 3,
      budgetEnv: "AI_CHAIN_TOTAL_BUDGET_MS",
    },
    gates: ["parseJSON (meta_description required)"],
    metering: { scope: "ai-job:seo_pack" },
    entry: { surface: "ai_jobs", trigger: "editor SEO pack button" },
    knobs: ["AI_CHAIN_TOTAL_BUDGET_MS"],
    doc: {
      since: "owner directive #3",
      rationale: "HEAVY JSON tool — full SEO pack (meta + LSI + title variants + subheadings), 1600 tokens.",
      evidence: "ai-job-processors.ts:578-593 HEAVY/needsJson branch",
    },
  },

  "ai-job:subheadings": {
    id: "ai-job:subheadings",
    family: "tools",
    role: { json: false, streaming: false, language: "both", payloadClass: "medium" },
    ladder: [...ROTATED_LEADS, GEMINI_TAIL],
    policy: {
      temperature: 0.7,
      maxTokens: 4000,
      jsonMode: false,
      timeoutMs: 70_000,
      maxModels: 2,
      budgetEnv: "AI_CHAIN_TOTAL_BUDGET_MS",
    },
    gates: ["sentinel split"],
    metering: { scope: "ai-job:subheadings" },
    entry: { surface: "ai_jobs", trigger: "editor subheadings button" },
    knobs: ["AI_CHAIN_TOTAL_BUDGET_MS"],
    doc: {
      since: "owner directive #3",
      rationale: "LIGHT free-text subheading suggestions.",
      evidence: "ai-job-processors.ts:584 LIGHT branch",
    },
  },

  "ai-job:seo_title": {
    id: "ai-job:seo_title",
    family: "tools",
    role: { json: true, streaming: false, language: "both", payloadClass: "light" },
    ladder: [...ROTATED_LEADS, GEMINI_TAIL],
    policy: {
      temperature: 0.7,
      maxTokens: 4000,
      jsonMode: true,
      timeoutMs: 120_000,
      maxModels: 3,
      budgetEnv: "AI_CHAIN_TOTAL_BUDGET_MS",
    },
    gates: ["parseJSON (title_variants[0] fallback net)"],
    metering: { scope: "ai-job:seo_title" },
    entry: { surface: "ai_jobs", trigger: "editor SEO title button" },
    knobs: ["AI_CHAIN_TOTAL_BUDGET_MS"],
    doc: {
      since: "legacy editor tools (kept working through the queue)",
      rationale: "HEAVY JSON tool — title variants.",
      evidence: "ai-job-processors.ts:578-593 HEAVY/needsJson branch",
    },
  },

  "ai-job:meta_desc": {
    id: "ai-job:meta_desc",
    family: "tools",
    role: { json: true, streaming: false, language: "both", payloadClass: "light" },
    ladder: [...ROTATED_LEADS, GEMINI_TAIL],
    policy: {
      temperature: 0.7,
      maxTokens: 4000,
      jsonMode: true,
      timeoutMs: 120_000,
      maxModels: 3,
      budgetEnv: "AI_CHAIN_TOTAL_BUDGET_MS",
    },
    gates: ["parseJSON (meta_description) · ≤300 chars"],
    metering: { scope: "ai-job:meta_desc" },
    entry: { surface: "ai_jobs", trigger: "editor meta description button" },
    knobs: ["AI_CHAIN_TOTAL_BUDGET_MS"],
    doc: {
      since: "legacy editor tools",
      rationale: "HEAVY JSON tool — meta description.",
      evidence: "ai-job-processors.ts:578-593 HEAVY/needsJson branch",
    },
  },

  "ai-job:faq": {
    id: "ai-job:faq",
    family: "tools",
    role: { json: true, streaming: false, language: "both", payloadClass: "medium" },
    ladder: [...ROTATED_LEADS, GEMINI_TAIL],
    policy: {
      temperature: 0.7,
      maxTokens: 4000,
      jsonMode: true,
      timeoutMs: 120_000,
      maxModels: 3,
      budgetEnv: "AI_CHAIN_TOTAL_BUDGET_MS",
    },
    gates: ["parseJSON (faq[].question/answer, ≤6)"],
    metering: { scope: "ai-job:faq" },
    entry: { surface: "ai_jobs", trigger: "editor FAQ button" },
    knobs: ["AI_CHAIN_TOTAL_BUDGET_MS"],
    doc: {
      since: "legacy editor tools",
      rationale: "HEAVY JSON tool — article-specific FAQ pairs.",
      evidence: "ai-job-processors.ts:578-593 HEAVY/needsJson branch",
    },
  },

  "ai-job:cta": {
    id: "ai-job:cta",
    family: "tools",
    role: { json: false, streaming: false, language: "both", payloadClass: "light" },
    ladder: [...ROTATED_LEADS, GEMINI_TAIL],
    policy: {
      temperature: 0.7,
      maxTokens: 4000,
      jsonMode: false,
      timeoutMs: 70_000,
      maxModels: 2,
      budgetEnv: "AI_CHAIN_TOTAL_BUDGET_MS",
    },
    gates: ["sentinel split · REAL-products-only rule (no 'book a session')"],
    metering: { scope: "ai-job:cta" },
    entry: { surface: "ai_jobs", trigger: "editor CTA button" },
    knobs: ["AI_CHAIN_TOTAL_BUDGET_MS"],
    doc: {
      since: "owner directive #3",
      rationale: "LIGHT free-text CTA — references only Alkemos's REAL products.",
      evidence: "ai-job-processors.ts:584 LIGHT branch",
    },
  },

  "ai-job:image_prompt": {
    id: "ai-job:image_prompt",
    family: "tools",
    role: { json: false, streaming: false, language: "en", payloadClass: "light" },
    ladder: [...ROTATED_LEADS, GEMINI_TAIL],
    policy: {
      temperature: 0.7,
      maxTokens: 4000,
      jsonMode: false,
      timeoutMs: 70_000,
      maxModels: 2,
      budgetEnv: "AI_CHAIN_TOTAL_BUDGET_MS",
    },
    gates: ["PHASE 173 image-safety law (never women/girls; adult men or non-human only)"],
    metering: { scope: "ai-job:image_prompt" },
    entry: { surface: "ai_jobs", trigger: "editor image-prompt button" },
    knobs: ["AI_CHAIN_TOTAL_BUDGET_MS"],
    doc: {
      since: "owner directive #3",
      rationale: "LIGHT free-text EN image prompt (cover-directing, safety-law bound).",
      evidence: "ai-job-processors.ts:584 LIGHT branch",
    },
  },

  /* ═══════════════════ FAMILY: social ═══════════════════ */

  "social-posts": {
    id: "social-posts",
    family: "social",
    langTemplate: { style: "colon", variants: ["ar", "en"] },
    role: { json: true, streaming: false, language: "both", payloadClass: "medium" },
    ladder: [...ROTATED_LEADS, GEMINI_TAIL],
    policy: {
      temperature: 0.75,
      // platform-conditional: linkedin 2600 · everything else 2200 (declared
      // payload-contract override — routing policy stays registry-owned).
      maxTokens: 2200,
      jsonMode: true,
      timeoutMs: 70_000,
      maxModels: 3,
      budgetEnv: "AI_CHAIN_TOTAL_BUDGET_MS",
    },
    gates: ["field-shape check per platform"],
    metering: { scope: "social-posts:{lang}" },
    entry: { surface: "ai_jobs", trigger: "coach social-post request → ai_jobs(social_post) → runner" },
    knobs: ["AI_CHAIN_TOTAL_BUDGET_MS"],
    doc: {
      since: "social-post frames",
      rationale: "Marketing JSON (platform-conditional token budget: linkedin 2600).",
      evidence: "social-posts.ts:165 option block (audit §3-ب row 21)",
    },
  },

  /* ═══════════════════ FAMILY: demo (visitor surfaces) ═══════════════════ */

  "meal-demo": {
    id: "meal-demo",
    family: "demo",
    // WOR-17 (audit AI-GENERATION-PIPELINES, plan §9 P2 item 8 — executed
    // 2026-11-16): the demo surfaces are BILINGUAL (meal-plan-demo/route.ts
    // branches on req.language ar|en for prompt + copy + locale) — the old
    // "en" stamp was metadata drift, never read by the engine.
    role: { json: true, streaming: false, language: "both", payloadClass: "medium" },
    ladder: [...ROTATED_LEADS, GEMINI_TAIL],
    policy: {
      temperature: 0.4,
      maxTokens: 3000,
      jsonMode: true,
      // TWO attempts (first + retry) must fit the 60s function budget.
      timeoutMs: 20_000,
      // maxModels intentionally absent at the call site → engine default 2.
      budgetEnv: "AI_CHAIN_TOTAL_BUDGET_MS",
    },
    gates: ["parseDemoPlanText + ±20% calorie deviation (honest 422)", "subscriber-only monthly quota (success-only — 402 for free/guest)"],
    metering: { scope: "meal-demo" },
    entry: { surface: "vercel-sync", trigger: "visitor /ai-meal-planner demo (page public; generation subscriber-only — 402 for free/guest)" },
    knobs: ["AI_CHAIN_TOTAL_BUDGET_MS"],
    doc: {
      since: "demo surfaces (EVO interactive pattern)",
      rationale: "Synchronous visitor demo — one call + one bounded JSON-shape retry, both inside the request.",
      evidence: "meal-plan-demo/route.ts:138-147 callOpts (audit §3-ب row 29)",
    },
  },

  "workout-demo": {
    id: "workout-demo",
    family: "demo",
    // WOR-17 (audit plan §9 P2 item 8): bilingual surface — see meal-demo.
    role: { json: true, streaming: false, language: "both", payloadClass: "medium" },
    ladder: [...ROTATED_LEADS, GEMINI_TAIL],
    policy: {
      temperature: 0.4,
      maxTokens: 3000,
      jsonMode: true,
      timeoutMs: 20_000,
      // maxModels intentionally absent → engine default 2.
      budgetEnv: "AI_CHAIN_TOTAL_BUDGET_MS",
    },
    gates: ["parseWorkoutPlanText + shape check", "subscriber-only monthly quota (success-only — 402 for free/guest)"],
    metering: { scope: "workout-demo" },
    entry: { surface: "vercel-sync", trigger: "visitor /ai-workout-planner demo (page public; generation subscriber-only — 402 for free/guest)" },
    knobs: ["AI_CHAIN_TOTAL_BUDGET_MS"],
    doc: {
      since: "demo surfaces (EVO interactive pattern)",
      rationale: "Synchronous visitor demo — same pattern as meal-demo.",
      evidence: "workout-plan-demo/route.ts:143-151 callOpts (audit §3-ب row 30)",
    },
  },

  /* ═══════════════════ FAMILY: evo (fast chain) ═══════════════════ */

  "evo-chat": {
    id: "evo-chat",
    family: "evo",
    role: { json: false, streaming: true, language: "both", payloadClass: "light" },
    ladder: FAST_CHAIN_LADDER,
    policy: {
      temperature: 0.6,
      maxTokens: 800,
      timeoutMs: 16_000,
      maxModels: 3,
      chain: "fast", // speed law — never rotates; CF excluded STRUCTURALLY (streaming)
      budgetEnv: "AI_CHAIN_TOTAL_BUDGET_MS",
    },
    gates: ["crisis shield", "daily quota (member 10/day · anon salted-hash)", "intent regex → pool gate", "evo_call_stats ledger"],
    metering: { scope: "evo-chat" },
    entry: { surface: "vercel-stream", trigger: "POST /api/ai/chat (SSE) — the ONLY EVO surface" },
    knobs: ["AI_CHAIN_TOTAL_BUDGET_MS"],
    doc: {
      since: "Phase 89 (true token streaming)",
      rationale: "Interactive SSE chat — fast chain, streaming fallback contract (mid-stream failure aborts honestly, never splices).",
      evidence: "chat/route.ts:653 option block (audit §3-ب row 31)",
    },
  },

  "evo-memory": {
    id: "evo-memory",
    family: "evo",
    role: { json: false, streaming: false, language: "both", payloadClass: "light" },
    ladder: FAST_CHAIN_LADDER,
    policy: {
      temperature: 0.2,
      maxTokens: 400,
      timeoutMs: 12_000,
      maxModels: 2,
      chain: "fast",
      budgetEnv: "AI_CHAIN_TOTAL_BUDGET_MS",
    },
    gates: ["validateMemoryFacts (≤5 facts ×300 chars, dedup vs active)"],
    metering: { scope: "evo-memory" },
    entry: { surface: "vercel-sync", trigger: "chat route post-turn memory extraction" },
    knobs: ["AI_CHAIN_TOTAL_BUDGET_MS"],
    doc: {
      since: "EVO memory frames",
      rationale: "Cheap fact-extraction call after turns (low temperature).",
      evidence: "chat/route.ts:954 option block (audit §3-ب row 32)",
    },
  },

  "evo-eval": {
    id: "evo-eval",
    family: "evo",
    role: { json: false, streaming: false, language: "both", payloadClass: "light" },
    ladder: FAST_CHAIN_LADDER,
    policy: {
      temperature: 0.6,
      maxTokens: 800,
      timeoutMs: 20_000,
      maxModels: 3,
      chain: "fast",
      budgetEnv: "AI_CHAIN_TOTAL_BUDGET_MS",
    },
    gates: ["EVAL FIDELITY law (rides the production mechanism)", "judge + code-computed boolean facts"],
    metering: { scope: "evo-eval" },
    entry: { surface: "gha-workflow", trigger: "evo-weekly-eval.yml (Thu 21:00 UTC) — 10 reference questions" },
    knobs: ["AI_CHAIN_TOTAL_BUDGET_MS"],
    doc: {
      since: "EVO-5 eval frames",
      rationale: "Weekly eval answer — SAME selection mechanism as production (never a separate key).",
      evidence: "evo-eval-runner.ts:90 option block (audit §3-ب row 33)",
    },
  },

  "evo-eval-judge": {
    id: "evo-eval-judge",
    family: "evo",
    role: { json: false, streaming: false, language: "both", payloadClass: "light" },
    ladder: FAST_CHAIN_LADDER,
    policy: {
      temperature: 0,
      maxTokens: 300,
      timeoutMs: 15_000,
      maxModels: 2,
      chain: "fast",
      budgetEnv: "AI_CHAIN_TOTAL_BUDGET_MS",
    },
    gates: ["parseEvalVerdict + deterministic safety/language axes"],
    metering: { scope: "evo-eval-judge" },
    entry: { surface: "gha-workflow", trigger: "evo-weekly-eval.yml judge step (cheap grader)" },
    knobs: ["AI_CHAIN_TOTAL_BUDGET_MS"],
    doc: {
      since: "EVO-5 eval frames",
      rationale: "Cheap strict grader (temperature 0).",
      evidence: "evo-eval-runner.ts:119 option block (audit §3-ب row 34)",
    },
  },

  /* ═══════════════════ FAMILY: recipes (HEALTHY-RECIPES-PLATFORM — owner
     order 2026-11-10 «Alkemos Healthy Recipes – Full Implementation»).
     Five functions, all through the SAME engine doors (no parallel motor,
     no new keys — plan §6.1). Nutrition numbers are NEVER model output:
     recipe:structure proposes the skeleton (ingredients/grams/states),
     and R2 recomputes every number from nutrient_reference (plan §5.2). ═══════════════════ */

  "recipe:idea": {
    id: "recipe:idea",
    family: "recipes",
    role: { json: true, streaming: false, language: "both", payloadClass: "light" },
    ladder: [...ROTATED_LEADS, GEMINI_TAIL],
    policy: {
      temperature: 0.7,
      maxTokens: 700,
      jsonMode: true,
      timeoutMs: 45_000,
      maxModels: 3,
      budgetEnv: "AI_CHAIN_TOTAL_BUDGET_MS",
    },
    gates: [
      "zod idea schema (themeAr/En, cuisine, goal, mealType from the closed taxonomy)",
      "Q-GATE-4/5 dup + intent-collision checks at R0",
      "deterministic fallback idea list (no AI) on failure",
    ],
    metering: { scope: "recipe:idea" },
    entry: { surface: "gha-workflow", trigger: "recipes pipeline R0 (daily cron 06:30 UTC)" },
    knobs: ["AI_CHAIN_TOTAL_BUDGET_MS"],
    doc: {
      since: "HEALTHY-RECIPES-PLATFORM P3 (2026-11-10)",
      rationale:
        "Recipe concept choice for the 14-day cadence pair (theme + cuisine + goal + meal) inside the closed taxonomy. Light JSON (~300 tokens).",
      evidence: "plan §6.1 table row 1 — rides the standard rotated ladder like blog:topics.",
    },
  },

  "recipe:structure": {
    id: "recipe:structure",
    family: "recipes",
    role: { json: true, streaming: false, language: "both", payloadClass: "medium" },
    ladder: [...ROTATED_LEADS, GEMINI_TAIL],
    policy: {
      temperature: 0.4,
      maxTokens: 2600,
      // jsonMode deliberately FALSE (the PHASE 161.5 pattern): strict json
      // mode hard-fails on reasoning models that burn completion tokens on
      // hidden CoT — the hardened parseJSON salvages fenced/partial JSON.
      jsonMode: false,
      timeoutMs: 90_000,
      maxModels: 3,
      budgetEnv: "AI_CHAIN_TOTAL_BUDGET_MS",
    },
    gates: [
      "zod structure schema (ingredients with amount_g + weight_state + ref slug guesses)",
      "N-GATE-1/2 ingredient-reference grounding at R1 (all refs must resolve)",
      "≤2 targeted repair cycles with the missing-refs feedback, then honest hold",
      "diets wiped before storage (D-GATE-1 — rules engine only)",
    ],
    metering: { scope: "recipe:structure" },
    entry: { surface: "gha-workflow", trigger: "recipes pipeline R1" },
    knobs: ["AI_CHAIN_TOTAL_BUDGET_MS"],
    doc: {
      since: "HEALTHY-RECIPES-PLATFORM P3 (2026-11-10)",
      rationale:
        "The recipe skeleton JSON (servings/times/ingredients+grams/steps outline). The ONLY model output touching nutrition STRUCTURALLY — every number is recomputed by R2 from nutrient_reference.",
      evidence: "plan §6.1 table row 2 — mirrors the blog:outline payload class.",
    },
  },

  "recipe:author-ar": {
    id: "recipe:author-ar",
    family: "recipes",
    role: { json: true, streaming: false, language: "ar", payloadClass: "medium" },
    ladder: [...ROTATED_LEADS, GEMINI_TAIL],
    policy: {
      temperature: 0.6,
      maxTokens: 3000,
      jsonMode: false,
      timeoutMs: 110_000,
      maxModels: 3,
      budgetEnv: "AI_CHAIN_TOTAL_BUDGET_MS",
    },
    gates: [
      "MSA + latin-contamination laws (Q-GATE-1 — blog-msa.ts verbatim)",
      "steps 3–15 (Q-GATE-3)",
      "narrative numbers must match computed nutrition (N-GATE-4)",
      "original authoring — the EN text is never in the prompt",
    ],
    metering: { scope: "recipe:author-ar" },
    entry: { surface: "gha-workflow", trigger: "recipes pipeline R3 (Arabic half)" },
    knobs: ["AI_CHAIN_TOTAL_BUDGET_MS"],
    doc: {
      since: "HEALTHY-RECIPES-PLATFORM P3 (2026-11-10)",
      rationale:
        "Original Arabic authoring from the shared structure ONLY (independent production, never a translation — the Phase-157 blog pattern hardened).",
      evidence: "plan §6.1 table row 3.",
    },
  },

  "recipe:author-en": {
    id: "recipe:author-en",
    family: "recipes",
    role: { json: true, streaming: false, language: "en", payloadClass: "medium" },
    ladder: [...ROTATED_LEADS, GEMINI_TAIL],
    policy: {
      temperature: 0.6,
      maxTokens: 3000,
      jsonMode: false,
      timeoutMs: 110_000,
      maxModels: 3,
      budgetEnv: "AI_CHAIN_TOTAL_BUDGET_MS",
    },
    gates: [
      "steps 3–15 (Q-GATE-3)",
      "narrative numbers must match computed nutrition (N-GATE-4)",
      "original authoring — the AR text is never in the prompt",
    ],
    metering: { scope: "recipe:author-en" },
    entry: { surface: "gha-workflow", trigger: "recipes pipeline R3 (English half)" },
    knobs: ["AI_CHAIN_TOTAL_BUDGET_MS"],
    doc: {
      since: "HEALTHY-RECIPES-PLATFORM P3 (2026-11-10)",
      rationale:
        "Original English authoring from the shared structure ONLY. The two halves never see each other's prose.",
      evidence: "plan §6.1 table row 4.",
    },
  },

  "recipe:verify-narrative": {
    id: "recipe:verify-narrative",
    family: "recipes",
    role: { json: true, streaming: false, language: "both", payloadClass: "light" },
    ladder: [...ROTATED_LEADS, GEMINI_TAIL],
    policy: {
      temperature: 0.2,
      maxTokens: 900,
      jsonMode: true,
      timeoutMs: 60_000,
      maxModels: 2,
      budgetEnv: "AI_CHAIN_TOTAL_BUDGET_MS",
    },
    gates: [
      "advisory ONLY — flags inconsistencies, never decides numbers",
      "feeds RERUN_TARGET like every other diagnostic",
    ],
    metering: { scope: "recipe:verify-narrative" },
    entry: { surface: "gha-workflow", trigger: "recipes pipeline R5 (sampled consistency read)" },
    knobs: ["AI_CHAIN_TOTAL_BUDGET_MS"],
    doc: {
      since: "HEALTHY-RECIPES-PLATFORM P3 (2026-11-10)",
      rationale:
        "Optional critical read for cross-version consistency (samples). Advisory — the deterministic gates own every verdict.",
      evidence: "plan §6.1 table row 5.",
    },
  },
};

/* ─────────────────────── Lookup helpers ─────────────────────── */

export interface ResolvedRegistrySpec {
  /** The concrete tag the engine was called with (language-expanded when
   *  a template matched, the literal id otherwise). */
  effectiveId: string;
  spec: AIFunctionSpec;
}

/** Resolve a registry spec by the LIVE tag — handles language-template
 *  expansion ("blog:pick-topic-ar" → the "blog:pick-topic" template spec)
 *  before the exact-id lookup. Returns null for unknown ids. */
export function resolveRegistrySpec(id: string): ResolvedRegistrySpec | null {
  const direct = AI_FUNCTION_REGISTRY[id];
  if (direct) return { effectiveId: id, spec: direct };
  if (id.length > 3) {
    for (const sep of ["-", ":"]) {
      const idx = id.lastIndexOf(sep);
      if (idx <= 0 || idx === id.length - 1) continue;
      const stem = id.slice(0, idx);
      const variant = id.slice(idx + 1);
      const tpl = AI_FUNCTION_REGISTRY[stem];
      if (
        tpl?.langTemplate &&
        tpl.langTemplate.style === (sep === "-" ? "suffix" : "colon") &&
        (tpl.langTemplate.variants as readonly string[]).includes(variant)
      ) {
        return { effectiveId: id, spec: tpl };
      }
    }
  }
  return null;
}

/** All registered base ids (templates listed once). */
export function listRegistryIds(): string[] {
  return Object.keys(AI_FUNCTION_REGISTRY);
}

/* ─────────────── Future-function registration (design §6-ج) ───────────────
 * registerFunction() is the ONE-STEP graph path for a NEW AI function:
 * register here + processor/gates at its surface — ZERO engine edits, ZERO
 * independent chain (the function inherits its family's ladder shape). */

/** Validation errors thrown by assertValidRegistration (unit-pinned). */
export function assertValidRegistration(spec: AIFunctionSpec): void {
  if (!spec || typeof spec.id !== "string" || !spec.id.trim()) {
    throw new Error("[ai-registry] registerFunction: spec.id is required");
  }
  if (spec.id !== spec.id.trim() || /\s/.test(spec.id)) {
    throw new Error(`[ai-registry] registerFunction: id must be trimmed and whitespace-free ("${spec.id}")`);
  }
  // INF-8 (audit AI-GENERATION-PIPELINES 2026-11-15, P0-6): the family
  // whitelist is now DERIVED from the AIFunctionFamily union — a
  // Record<AIFunctionFamily, true> makes adding a family to the type
  // without whitelisting it a COMPILE error. The hand-maintained array
  // had drifted: "recipes" existed in the type (HEALTHY-RECIPES-PLATFORM
  // 2026-11-10) but not here, so registerFunction() on any recipe:*
  // spec threw "unknown family" — undetected because the static specs
  // bypass this checker and no test registered a recipes spec.
  const KNOWN_FAMILY_FLAGS: Record<AIFunctionFamily, true> = {
    plans: true,
    blog: true,
    evo: true,
    social: true,
    recipes: true,
    diary: true,
    demo: true,
    tools: true,
  };
  const KNOWN_FAMILIES = Object.keys(KNOWN_FAMILY_FLAGS) as AIFunctionFamily[];
  if (!KNOWN_FAMILIES.includes(spec.family)) {
    throw new Error(`[ai-registry] registerFunction: unknown family "${String(spec.family)}"`);
  }
  if (!Array.isArray(spec.ladder) || spec.ladder.length === 0) {
    throw new Error(`[ai-registry] registerFunction: "${spec.id}" needs at least one ladder entry`);
  }
  // OWNER LAW — no entry without evidence (a new slot must name its probe).
  for (const entry of spec.ladder) {
    if (!entry?.evidence?.source || !entry.evidence.source.trim()) {
      throw new Error(
        `[ai-registry] registerFunction: "${spec.id}" ladder entry ${entry.provider}/${entry.model} carries no evidence.source — the no-model-without-evidence law`,
      );
    }
    if (entry.evidence.status === "wave-2-pending" && entry.role === "fixed-lead") {
      throw new Error(
        `[ai-registry] registerFunction: "${spec.id}" cannot pin a fixed-lead on a wave-2-pending entry — a role probe must measure it first`,
      );
    }
  }
  // STREAMING EXCLUDES CLOUDFLARE — structural law (no streaming in JSON
  // mode on CF; EVO excluded by construction).
  if (spec.role.streaming && spec.ladder.some((e) => e.provider === "cloudflare")) {
    throw new Error(
      `[ai-registry] registerFunction: "${spec.id}" is streaming but its ladder contains cloudflare — structurally excluded`,
    );
  }
  // A streaming function must ride the fast chain (the strongest chain's
  // deep walks are incompatible with interactive TTFT budgets).
  if (spec.role.streaming && spec.policy.chain && spec.policy.chain !== "fast") {
    throw new Error(`[ai-registry] registerFunction: "${spec.id}" is streaming but rides chain "${spec.policy.chain}"`);
  }
  if (spec.grounding && !spec.grounding.armsAr?.length && !spec.grounding.armsEn?.length) {
    throw new Error(`[ai-registry] registerFunction: "${spec.id}" declares grounding with no arms`);
  }
}

/** Register a NEW function at runtime (in-memory — production specs are
 *  code-reviewed constants; this path serves the owner-mandated one-step
 *  registration flow for future functions). Idempotent overwrite is
 *  rejected unless `allowOverwrite` is explicitly true (deliberate). */
export function registerFunction(spec: AIFunctionSpec, allowOverwrite = false): void {
  assertValidRegistration(spec);
  if (!allowOverwrite && AI_FUNCTION_REGISTRY[spec.id]) {
    throw new Error(
      `[ai-registry] registerFunction: "${spec.id}" is already registered — pass allowOverwrite=true for a deliberate replacement`,
    );
  }
  AI_FUNCTION_REGISTRY[spec.id] = spec;
}
