import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Phase 344 — P0 REAL-search law (owner order 2026-10-06 «نفّذ إصلاح P0
 * بحيث يستخدم بحثًا خارجيًا حقيقيًا [Google Search grounding] وتدخل نتائج
 * البحث الفعلية في عملية توليد المقال، مع إزالة الاعتماد على محاكاة البحث
 * أو الـ curated fallback كبديل للبحث الحقيقي»). Source-pinning canary in
 * the blog-topic-dedup / blog-editorial-rules style: the behavioral URL/
 * body/evidence contract is pinned in ai-provider-gemini.test.ts; this file
 * pins the PIPELINE wiring — the research step rides the grounded call,
 * the curated/LLM-simulation substitution paths are GONE at runtime, and
 * the live evidence flows into P1/P2 prompts.
 */

const libDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const researchSrc = readFileSync(join(libDir, "blog-research.ts"), "utf8");
const pipelineSrc = readFileSync(join(libDir, "blog-pipeline.ts"), "utf8");
const providerSrc = readFileSync(join(libDir, "ai-provider.ts"), "utf8");

describe("Phase 344 — P0 uses the REAL grounded search (no simulation, no substitute)", () => {
  // BLOG-PROVIDER-FAILOVER 2026-10-16 (owner order «افحص دعم البحث
  // المُسنَد لدى كل مزوّد»): the premise evolved from gemini-only to the
  // cross-provider REAL-search walk (gemini googleSearch → openrouter web
  // plugin → groq compound; NVIDIA honestly excluded). The REAL-search law
  // itself is UNTOUCHED — every arm must return live-search evidence.
  it("blog-research rides callGroundedSearch (cross-provider real-search failover)", () => {
    // R4 (AI-Router unification): the call site now rides dispatchGrounded —
    // the SAME single engine through the central router (the no-direct-call
    // law below keeps it the only path).
    expect(researchSrc).toContain('import { dispatchGrounded } from "./ai-router"');
    expect(researchSrc).toContain('await dispatchGrounded(');
    expect(researchSrc).toContain('"blog:research"');
    expect(researchSrc).toContain("USE YOUR GOOGLE SEARCH TOOL");
  });

  it("the pre-343 chain call is gone from the research step (an LLM-memory answer is not research)", () => {
    expect(researchSrc).not.toContain("callFreeAIFallbackChain");
    expect(researchSrc).not.toContain("use your training knowledge");
  });

  it("NO curated-fallback substitution at runtime — a failed/ungrounded attempt THROWS honestly", () => {
    // The retired runtime path (verbatim pre-344 return):
    expect(researchSrc).not.toContain(
      'return { data: fallbackResearch(lang, recentTitles), source: "curated-fallback" };',
    );
    // The honest-failure rethrow is present:
    expect(researchSrc).toContain("console.error(`[blog-research] P0 ${lang} grounded search failed:");
    expect(researchSrc).toContain("throw e;");
  });

  it("the grounding evidence is attached from groundingMetadata (authoritative — never model-fabricated)", () => {
    expect(researchSrc).toContain("data.searchedQueries = grounding.searchQueries;");
    expect(researchSrc).toContain("data.sources = grounding.sources;");
  });

  it("fallbackResearch survives as a TEST FIXTURE ONLY (blog-*-tests import it)", () => {
    expect(researchSrc).toContain("export function fallbackResearch");
    // …and the fixture law is documented in the source:
    expect(researchSrc).toContain("TEST FIXTURE ONLY");
  });

  it("the research artifact carries the new evidence fields (legacy rows stay optional)", () => {
    expect(researchSrc).toContain("searchedQueries?: string[];");
    expect(researchSrc).toContain("sources?: ResearchSource[];");
    expect(researchSrc).toContain("export type ResearchSource = { title: string; url: string };");
  });
});

describe("Phase 344 — the live search results enter article generation (P1 + P2)", () => {
  it("P1: researchDigest carries LIVE SEARCH QUERIES + TOP LIVE SEARCH RESULTS (empty for legacy rows)", () => {
    expect(pipelineSrc).toContain("LIVE SEARCH QUERIES (real Google Search this research ran)");
    expect(pipelineSrc).toContain("TOP LIVE SEARCH RESULTS (real pages the research grounded on");
  });

  it("P2: the writing prompt gains VERIFIED SEARCH CONTEXT from the grounded sources", () => {
    expect(pipelineSrc).toContain("VERIFIED SEARCH CONTEXT");
    expect(pipelineSrc).toContain("${searchContextBlock}");
  });

  it("the FACT GUARD citation law is untouched (owner scope: feed results, not rewrite citations)", () => {
    expect(pipelineSrc).toContain("the citation law above is unchanged");
  });
});

describe("Phase 344 — the grounded call lives in the native adapter (no consumer-side fetch)", () => {
  it("tools:[{googleSearch:{}}] is built inside geminiBuildBody (ai-provider.ts alone)", () => {
    expect(providerSrc).toContain("...(options.googleSearch ? { tools: [{ googleSearch: {} }] } : {}),");
    expect(providerSrc).toContain("export async function callGeminiGroundedSearch(");
  });

  it("the ungrounded-200 honest gate + the JSON-mode suppression are both present", () => {
    expect(providerSrc).toContain("HONEST GROUNDING GATE");
    expect(providerSrc).toContain("no Google-Search grounding evidence");
    expect(providerSrc).toContain("if (options.jsonMode && !options.googleSearch) {");
  });
});

describe("Phase 344/5-A — default gemini model 3.5-flash + the CANCELLED gemini-first law", () => {
  it("the registry default is 3.5-flash and no 3.8-flash default/lead remains in the live code", () => {
    expect(providerSrc).toContain('defaultModel: "gemini-3.5-flash"');
    expect(providerSrc).not.toContain('defaultModel: "gemini-3.8-flash"');
    expect(providerSrc).not.toContain('"gemini-3.8-flash" leads');
    // F2-ج (live frame 2026-11-29): the ONLY sanctioned 3.8-flash use is
    // the VISION chain's cross-family tail (the GEMINI_GROUNDED_MODELS
    // precedent — a 503 demand spike on 3.5-flash falls through to the
    // next family's own bucket). Never a default, never a lead — pinned
    // by count: exactly ONE occurrence, inside INTERLEAVED_VISION_CHAIN.
    const visionTailUses = providerSrc.match(/model: "gemini-3\.8-flash"/g) ?? [];
    expect(visionTailUses.length).toBe(1);
  });

  it("GEMINI-FIRST CANCELLED (Phase 5-A, owner order 2026-10-31 «إلغاء قانون Gemini-First نهائيًا») — both chain gemini entries ride the TAIL, none leads", () => {
    // Both chain gemini entries (strongest + fast) are 3.5-flash — the
    // behavioral chain-lead pins live in ai-provider.test.ts ([0] and
    // [last]). INF-4 / P2-2 (audit AI-GENERATION-PIPELINES 2026-11-15):
    // both gemini entries now carry tier:"tail" (the observable quality
    // tag — pinned structurally in ai-p2-2-quality-tier.test.ts).
    const switched = providerSrc.match(
      /\{ provider: "gemini", model: "gemini-3\.5-flash", tier: "tail" \}/g,
    );
    expect(switched?.length).toBe(2);
    expect(providerSrc).not.toContain('{ provider: "gemini", model: "gemini-3.8-flash" }');
    // the CANCELLED law's enforcement text is gone from the live code:
    expect(providerSrc).not.toContain("gemini-first (owner 2026-10-06)");
    expect(providerSrc).not.toContain("rotation suspended");
  });
});

describe("PHASE 5-A/5-B — blog-research passes the language + the appropriate search queries (§10-أ/§10-ب)", () => {
  it("the grounded call carries lang + the language-appropriate searchQuery + the ENGLISH-equivalent query for the Exa arm", () => {
    expect(researchSrc).toContain('await dispatchGrounded(');
    expect(researchSrc).toContain("lang,");
    expect(researchSrc).toContain(
      "searchQuery: lang === \"ar\" ? TAVILY_SEARCH_QUERY_AR : TAVILY_SEARCH_QUERY_EN,",
    );
    // PHASE 5-B (§6-أ «Exa بالاستعلام الإنجليزي المكافئ"): the AR walk's
    // exa arm searches in English — the P0 caller passes the equivalent.
    expect(researchSrc).toContain("searchQueryEn: TAVILY_SEARCH_QUERY_EN,");
    expect(researchSrc).toContain("const TAVILY_SEARCH_QUERY_AR =");
    expect(researchSrc).toContain("const TAVILY_SEARCH_QUERY_EN =");
  });

  it("the §6-أ ladder comment names the FINAL language-split arm order (EN exa-first · AR tavily-first; OR removed)", () => {
    expect(researchSrc).toContain("exa(search API) → tavily → groq(browser_search) → gemini");
    expect(researchSrc).toContain("tavily → groq → exa WITH THE");
    expect(researchSrc).toContain("ENGLISH-EQUIVALENT QUERY");
    expect(researchSrc).toContain("REMOVED from");
    expect(researchSrc).toContain("the effective ladder");
  });

  it("PHASE 5-B — the §6-أ full-text deepening rides the bundle with the researchDepth stamp", () => {
    // the artifact carries the optional fields…
    expect(researchSrc).toContain('researchDepth?: "full-text" | "snippets";');
    expect(researchSrc).toContain("fullText?: GroundedFullTextPage[];");
    // …attached AUTHORITATIVELY from the grounded arm result (never model
    // JSON echoes):
    expect(researchSrc).toContain("if (researchDepth) data.researchDepth = researchDepth;");
    expect(researchSrc).toContain("if (fullText && fullText.length > 0) data.fullText = fullText;");
  });
});

describe("PHASE 5-B — researchDigest passes the full text with the researchDepth stamp (§10-ب)", () => {
  it("the digest renders the DEEP EVIDENCE block when fullText is present, stamped researchDepth", () => {
    expect(pipelineSrc).toContain("RESEARCH DEPTH:");
    expect(pipelineSrc).toContain("FULL TEXT of the top");
    expect(pipelineSrc).toContain("extracted live");
    expect(pipelineSrc).toContain("p.text.slice(0, 1_200)");
  });

  it("legacy/snippets-only rows stay byte-identical (the §6-أ soft law: a failed deepening = a normal bundle)", () => {
    // the deep block is conditional on fullText presence — nothing else in
    // the digest changed:
    expect(pipelineSrc).toContain('const deep = (r.fullText ?? []).length');
  });
});
