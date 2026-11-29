/**
 * PLAN-FOOD-GROUNDING-V2 — F4-أ (openCalory integration review, Wave 3
 * item 3: "تأريض v2 — توسعة plan-food-grounding لتقرأ من الكتالوج المدمج
 * (بمايكرو وخيارات وجبة) بنفس المراتب الثلاثة وحارس الكثافة" —
 * docs/opencalory-integration-review-2026-11-28/04-PHASED-PLAN-AR.md §F4-أ;
 * owner order 2026-11-29 «نفّذ البند التالي غير المنفذ حسب ترتيب الخطة
 * المعتمدة في المستودع»).
 *
 * WHAT THIS MODULE ADDS over the proven v1 engine
 * (src/lib/plan-food-grounding.ts — the curated 8,162-row library, UNTOUCHED):
 *
 *   layer L — the v1 engine verbatim (delegation, never a copy): the private
 *             library is tier 0 and wins ANY resolution (the §3.3 bridge law
 *             + F3-د criterion 1: a library anchor's values ARE the library's
 *             own — zero source-value replacement, by construction).
 *   layer C — the imported open catalog (147,739 rows, the ODbL
 *             `food_catalog` table), consulted ONLY when layer L misses:
 *             the SAME three ranked tiers + the density guard, executed over
 *             a compact in-memory index warmed ONCE per process through the
 *             public PostgREST read channel (the F1-أ law — same env, same
 *             RLS public-read path, same silent-fail contract).
 *
 * THE ENRICHMENT BRIDGE (F3-د §2.2): the 0136 `kind='id'` alias map
 * (3,232 rows, `alkemos:<slug>` → catalog id) rides the warm so a library
 * anchor carries its catalog counterpart id, and `enrichGroundedAnchor()`
 * fetches that counterpart's micros + serving options lazily (bounded,
 * cached per process, silent-fail) — the "بمايكرو وخيارات وجبة" half of the
 * plan text. The 24-canary corpus + every F3-د full-regression pin stays
 * byte-identical: layer C only fires when v1 already returned null, and the
 * two pinned null cases are Arabic queries (the catalog's names are Latin
 * script — no transliteration exists in the matching law, so they keep
 * resolving null under the merged engine too).
 *
 * SYNC CONTRACT (unchanged): GroundItemFn stays pure + synchronous — the
 * warm happens outside the callback (once per process, bounded budget,
 * background continuation), and the callback itself NEVER touches the
 * network. Timing law (criterion 3): the per-lookup cost of layer C is
 * token-index candidate scans (NOT a linear scan over 147k rows); T3's
 * containment pass is bounded to the token-overlap candidate window.
 *
 * DEGRADATION LAW (the defense law): warm failure / missing env / kill
 * switch → the callback delegates to v1 EXACTLY (grounding is a defense,
 * never a failure mode). GROUNDING_V2_ENABLED=0 pauses the catalog tier
 * everywhere without a deploy (the MEAL_SCAN_ENABLED rollback pattern).
 */

import { parseGrams } from "@/lib/nutrition-totals";
import type { GroundItemFn } from "@/lib/plan-ai-validation";
import {
  findFoodForAIItem,
  groundItemToLibrary,
  normalizeFoodName,
} from "@/lib/plan-food-grounding";
import {
  parseMicros,
  parseServingOptions,
  type ServingOption,
} from "@/lib/food-catalog-search";
import type { Food } from "@/lib/foods";

/* ───────────────────────────── Ops knobs ───────────────────────────── */

/** GROUNDING_V2_ENABLED=0 → the catalog tier is paused (v1 behavior). */
export function groundingV2Enabled(): boolean {
  return process.env.GROUNDING_V2_ENABLED !== "0";
}

const CATALOG_PAGE_SIZE = 1000; // the Supabase PostgREST per-request row cap
const CATALOG_PAGE_TIMEOUT_MS = 10_000;
const WARM_TOTAL_BUDGET_MS = 120_000; // wall-clock budget for the whole warm
const WARM_CONCURRENCY = 8; // concurrent page fetches inside the budget
const WARM_WAIT_DEFAULT_MS = 8_000; // how long a loader may wait for the warm
const WARM_RETRY_COOLDOWN_MS = 5 * 60_000; // failed warm → retry at most 5min later
const ENRICH_TIMEOUT_MS = 2_500; // one catalog-row enrichment fetch

/* ─────────────── The matching law (same three tiers, v1 verbatim) ───── */

const tokenize = (norm: string): string[] => norm.split(" ").filter(Boolean);
/** Feminine-taa token equivalence — the v1 law («جبنة» ≡ «جبن»). */
const tokenKey = (t: string): string =>
  t.endsWith("ه") && t.length >= 3 ? t.slice(0, -1) : t;

/**
 * REGEN-ROOTCAUSE-2's density guard, bilingual for the catalog tier: form
 * tokens that change food DENSITY by multiples. v1 pins the Arabic four
 * (مجفف/جاف/مطحون/مركز); the catalog's names are Latin, so the guard here
 * also carries their English forms — a row that ADDS one of these (absent
 * from the query) is disqualified from the T1 fewest-extra shortcut
 * («milk» must never anchor «dry milk», «date» never «date dried/ground»).
 * Fat-level/prep tokens (low fat, raw, canned, frozen) do NOT change
 * density multiples and stay unpenalized.
 */
const DENSITY_FORM_TOKENS = new Set([
  "مجفف", "جاف", "مطحون", "مركز",
  "dried", "dehydrated", "dry", "ground", "concentrated", "condensed",
]);

const T1_MAX_EXTRA_TOKENS = 3;

/* ─────────────── The compact catalog index (once per process) ───────── */

/** Everything layer C needs per catalog row (6 of the 21 contract columns). */
type CatalogIndexRow = {
  id: string;
  name: string;
  norm: string;
  tokens: string[]; // tokenKey'd, deduped
  per100g: { calories: number; protein: number; carbs: number; fat: number };
  tier: number;
};

type CatalogIndex = {
  rows: CatalogIndexRow[];
  /** normalized exact name → row index (best tier wins duplicates). */
  exact: Map<string, number>;
  /** inverted token index — the candidate window for T1/T2/T3. */
  byToken: Map<string, number[]>;
};

let catalogIndex: CatalogIndex | null = null;
/** 0136 kind='id' map: library slug → best catalog counterpart id. */
let aliasIdMap: Map<string, string> | null = null;

/** Ops/canary introspection: how many lookups actually reached the catalog
 * tier (layer-C cost evidence — library hits must stay at zero). */
export const groundingV2Stats = { catalogTierLookups: 0 };

/* ─────────────── The warm (public PostgREST channel, F1-أ law) ────────── */

type WarmOutcome = {
  ok: boolean;
  reason: string;
  rows?: number;
  pages?: number;
  fetchMs?: number;
  buildMs?: number;
  aliases?: number;
};

let warmPromise: Promise<WarmOutcome> | null = null;
let warmFailedAt = 0;

function publicRestEnv(): { url: string; anonKey: string } | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
  if (!url || !anonKey || !url.startsWith("http")) return null;
  return { url, anonKey };
}

async function restGet(
  url: string,
  anonKey: string,
  pathAndQuery: string,
  timeoutMs: number,
  prefer?: string,
): Promise<{ ok: boolean; body: unknown; total?: number }> {
  const res = await fetch(`${url}/rest/v1/${pathAndQuery}`, {
    signal: AbortSignal.timeout(timeoutMs),
    headers: {
      apikey: anonKey,
      Authorization: `Bearer ${anonKey}`,
      Accept: "application/json",
      ...(prefer ? { Prefer: prefer } : {}),
    },
  });
  if (!res.ok) return { ok: false, body: null };
  const body: unknown = await res.json();
  let total: number | undefined;
  const cr = res.headers.get("content-range");
  if (cr && cr.includes("/")) {
    const n = Number(cr.split("/").pop());
    if (Number.isFinite(n)) total = n;
  }
  return { ok: true, body, total };
}

/** The catalog columns layer C reads (the 6-column slice of the 0123 contract). */
const CATALOG_WARM_SELECT = "id,name,calories,protein,carbs,fat,accuracy_tier";

type CatalogDbWarmRow = {
  id: string;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  accuracy_tier?: number;
};

function isWarmRow(raw: unknown): raw is CatalogDbWarmRow {
  if (!raw || typeof raw !== "object") return false;
  const r = raw as Record<string, unknown>;
  return (
    typeof r.id === "string" &&
    typeof r.name === "string" &&
    r.name.length > 0 &&
    Number.isFinite(Number(r.calories)) &&
    Number.isFinite(Number(r.protein)) &&
    Number.isFinite(Number(r.carbs)) &&
    Number.isFinite(Number(r.fat))
  );
}

async function fetchCatalogPages(env: {
  url: string;
  anonKey: string;
}): Promise<CatalogIndexRow[]> {
  const started = Date.now();
  // page 0 also discovers the total via Prefer: count=exact.
  const first = await restGet(
    env.url,
    env.anonKey,
    `food_catalog?select=${CATALOG_WARM_SELECT}&order=id.asc&limit=${CATALOG_PAGE_SIZE}&offset=0`,
    CATALOG_PAGE_TIMEOUT_MS,
    "count=exact",
  );
  if (!first.ok || !Array.isArray(first.body) || !first.total) {
    throw new Error("catalog page 0 failed");
  }
  const total = first.total;
  const pages = Math.ceil(total / CATALOG_PAGE_SIZE);
  const pageRows: Array<CatalogDbWarmRow[]> = new Array(pages);
  pageRows[0] = (first.body as unknown[]).filter(isWarmRow);

  // concurrent bounded page fan-out (the budget is wall-clock, enforced below).
  let next = 1;
  const worker = async (): Promise<void> => {
    while (next < pages) {
      const p = next++;
      if (Date.now() - started > WARM_TOTAL_BUDGET_MS) {
        throw new Error("warm budget exhausted");
      }
      const res = await restGet(
        env.url,
        env.anonKey,
        `food_catalog?select=${CATALOG_WARM_SELECT}&order=id.asc&limit=${CATALOG_PAGE_SIZE}&offset=${p * CATALOG_PAGE_SIZE}`,
        CATALOG_PAGE_TIMEOUT_MS,
      );
      if (!res.ok || !Array.isArray(res.body)) throw new Error(`page ${p} failed`);
      pageRows[p] = (res.body as unknown[]).filter(isWarmRow);
    }
  };
  await Promise.all(
    Array.from({ length: WARM_CONCURRENCY }, () => worker()),
  );

  const out: CatalogIndexRow[] = [];
  for (const rows of pageRows) {
    if (!rows || rows.length === 0) throw new Error("empty warm page");
    for (const r of rows) out.push(toIndexRow(r));
  }
  return out;
}

function toIndexRow(r: CatalogDbWarmRow): CatalogIndexRow {
  const norm = normalizeFoodName(r.name);
  const tokens = [...new Set(tokenize(norm).map(tokenKey))].filter(Boolean);
  return {
    id: r.id,
    name: r.name,
    norm,
    tokens,
    per100g: {
      calories: Number(r.calories),
      protein: Number(r.protein),
      carbs: Number(r.carbs),
      fat: Number(r.fat),
    },
    tier:
      r.accuracy_tier !== undefined && Number.isFinite(Number(r.accuracy_tier))
        ? Number(r.accuracy_tier)
        : 4,
  };
}

/** The 0136 kind='id' map (alkemos:<slug> → catalog id), best-effort. */
async function fetchAliasIdMap(env: {
  url: string;
  anonKey: string;
}): Promise<Map<string, string> | null> {
  try {
    const map = new Map<string, string>();
    for (let offset = 0; offset < 40_000; offset += CATALOG_PAGE_SIZE) {
      const res = await restGet(
        env.url,
        env.anonKey,
        `food_catalog_aliases?select=legacy_id,canonical_id&kind=eq.id&order=legacy_id.asc&limit=${CATALOG_PAGE_SIZE}&offset=${offset}`,
        CATALOG_PAGE_TIMEOUT_MS,
      );
      if (!res.ok || !Array.isArray(res.body)) return null;
      const page = res.body as unknown[];
      for (const raw of page) {
        if (!raw || typeof raw !== "object") continue;
        const r = raw as { legacy_id?: unknown; canonical_id?: unknown };
        if (typeof r.legacy_id !== "string" || typeof r.canonical_id !== "string") continue;
        if (!r.legacy_id.startsWith("alkemos:")) continue;
        map.set(r.legacy_id.slice("alkemos:".length), r.canonical_id);
      }
      // the last page returns fewer rows than the page size — stop there.
      if (page.length < CATALOG_PAGE_SIZE) break;
    }
    return map;
  } catch {
    return null; // best-effort — the enrichment bridge degrades to absent
  }
}

/**
 * Warm the merged index ONCE per process (all-or-nothing: any page failure
 * installs NOTHING — a partial index would silently lie about coverage).
 * Never throws; never runs under vitest (unit tests inject fixtures via
 * setGroundingV2CatalogForTests); retries at most every 5 minutes after a
 * failure.
 */
function ensureWarm(): Promise<WarmOutcome> {
  if (warmPromise) return warmPromise;
  if (catalogIndex) return Promise.resolve({ ok: true, reason: "warm" });
  if (process.env.VITEST) {
    // the test seam owns the index — zero network from unit tests, ever.
    return Promise.resolve({ ok: false, reason: "vitest" });
  }
  if (Date.now() - warmFailedAt < WARM_RETRY_COOLDOWN_MS && warmFailedAt > 0) {
    return Promise.resolve({ ok: false, reason: "cooldown" });
  }
  const env = publicRestEnv();
  if (!env) {
    warmFailedAt = Date.now();
    return Promise.resolve({ ok: false, reason: "env-missing" });
  }
  const started = Date.now();
  warmPromise = (async (): Promise<WarmOutcome> => {
    try {
      const rows = await fetchCatalogPages(env);
      const fetchMs = Date.now() - started;
      const buildStarted = Date.now();
      installCatalogIndex(rows);
      const buildMs = Date.now() - buildStarted;
      const aliasStarted = Date.now();
      const aliases = await fetchAliasIdMap(env);
      aliasIdMap = aliases;
      return {
        ok: true,
        reason: "warm",
        rows: rows.length,
        fetchMs,
        buildMs,
        aliases: aliases ? aliases.size : 0,
      };
    } catch {
      warmFailedAt = Date.now();
      catalogIndex = null; // all-or-nothing
      return { ok: false, reason: "failed" };
    } finally {
      // allow a later retry after a failure; a succeeded warm stays cached
      // for the process lifetime via the catalogIndex guard above.
      setTimeout(() => {
        warmPromise = null;
      }, 0).unref?.();
    }
  })();
  return warmPromise;
}

function installCatalogIndex(rows: CatalogIndexRow[]): void {
  const exact = new Map<string, number>();
  const byToken = new Map<string, number[]>();
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const prev = exact.get(row.norm);
    // duplicate normalized names: the better accuracy tier wins (ties: first).
    if (prev === undefined || row.tier < rows[prev].tier) exact.set(row.norm, i);
    for (const t of row.tokens) {
      const arr = byToken.get(t);
      if (arr) arr.push(i);
      else byToken.set(t, [i]);
    }
  }
  catalogIndex = { rows, exact, byToken };
}

/** The candidate window: rows sharing ≥1 token with the query (100%-recall
 * for T1/T2 — both tiers require token equality; bounded recall for T3). */
function tokenWindow(qTokens: string[]): number[] {
  const seen = new Set<number>();
  for (const t of qTokens) {
    const arr = catalogIndex!.byToken.get(t);
    if (arr) for (const i of arr) seen.add(i);
  }
  return [...seen].sort((a, b) => a - b);
}

/** Layer C — the SAME ranked tiers over the catalog index.
 *
 * TIMING LAW (criterion 3 — «زمن الاستعلام ≤ الحالي +20%»): measured over
 * a 150k-row index, the tiered pass must stay a fraction of v1's own
 * containment-scan cost. The two structural protections: T1 candidates
 * are found by INTERSECTING the query tokens' posting lists (rows already
 * containing every query token — only the extra/density checks remain,
 * O(1) per candidate on the stored token array), and the T2/T3 union scan
 * does zero Set allocations (precomputed query set + array.every checks).
 * Measured by scripts/food-grounding/grounding-v2-bench.ts (tieredCorpus). */
function lookupCatalogAnchor(q: string): CatalogIndexRow | null {
  groundingV2Stats.catalogTierLookups += 1;
  const nq = normalizeFoodName(q);
  if (!nq) return null;
  const idx = catalogIndex!.exact.get(nq);
  if (idx !== undefined) return catalogIndex!.rows[idx];
  if (nq.length < 4) return null;
  const qSet = new Set(tokenize(nq).map(tokenKey));
  if (qSet.size === 0) return null;
  const qTokens = [...qSet];

  // ── T1 SPECIALIZATION: rows covering EVERY query token with ≤3 extra ──
  // found by intersecting the posting lists (semantically identical to the
  // per-row coverage scan — a row present in every query token's list IS a
  // covering row), with a length pre-filter before any per-row work.
  let t1: { row: CatalogIndexRow; densityExtra: boolean; extra: number } | null = null;
  const lists: number[][] = [];
  for (const t of qTokens) {
    const arr = catalogIndex!.byToken.get(t);
    if (!arr) {
      lists.length = 0;
      break; // a query token no row carries → NO T1 candidate can exist
    }
    lists.push(arr);
  }
  if (lists.length === qTokens.length && lists.length > 0) {
    lists.sort((a, b) => a.length - b.length); // drive from the shortest list
    const shortest = lists[0];
    const otherSets = lists.slice(1).map((arr) => new Set(arr));
    for (const i of shortest) {
      let inAll = true;
      for (const s of otherSets) {
        if (!s.has(i)) {
          inAll = false;
          break;
        }
      }
      if (!inAll) continue;
      const row = catalogIndex!.rows[i];
      const extra = row.tokens.length - qSet.size;
      if (extra < 0 || extra > T1_MAX_EXTRA_TOKENS) continue; // length pre-filter
      const densityExtra = row.tokens.some(
        (t) => DENSITY_FORM_TOKENS.has(t) && !qSet.has(t),
      );
      const better =
        !t1 ||
        (t1.densityExtra && !densityExtra) ||
        (t1.densityExtra === densityExtra && extra < t1.extra) ||
        (t1.densityExtra === densityExtra && extra === t1.extra && row.tier < t1.row.tier);
      if (better) t1 = { row, densityExtra, extra };
    }
  }

  // T1 wins outright when it exists — t2/t3 are irrelevant then, so the
  // union scan (the expensive half) never runs for T1-resolvable queries.
  if (t1) return t1.row;

  // ── T2 GENERALIZATION: the token-overlap union scan, T2-only pass ──────
  // (zero Set allocations: the query set is precomputed; row token arrays
  // are stored deduped at index-build time; a row with MORE tokens than the
  // query can never be a subset — skipped before any per-token work).
  let t2: { row: CatalogIndexRow; rowLen: number } | null = null;
  const window = tokenWindow(qTokens);
  for (const i of window) {
    const row = catalogIndex!.rows[i];
    const rLen = row.tokens.length;
    if (rLen === 0 || rLen > qSet.size) continue;
    let coveredByQuery = true;
    for (const t of row.tokens) {
      if (!qSet.has(t)) {
        coveredByQuery = false;
        break;
      }
    }
    if (coveredByQuery) {
      if (!t2 || rLen > t2.rowLen || (rLen === t2.rowLen && row.tier < t2.row.tier)) {
        t2 = { row, rowLen: rLen };
      }
    }
  }
  if (t2) return t2.row;

  // ── T3 CONTAINMENT: raw substring containment, first match in index ──
  // order — bounded to the token-overlap window, and only reached for the
  // rarest class (no T1 candidate, no T2 row: otherwise the checks above
  // already returned). The glued-compound reach of v1's linear scan is the
  // honest documented limit here: a query sharing NO token with a row
  // cannot reach it through an indexed tier.
  for (const i of window) {
    const row = catalogIndex!.rows[i];
    if (row.norm.length >= 4 && (row.norm.includes(nq) || nq.includes(row.norm))) {
      return row;
    }
  }
  return null;
}

/* ─────────────── The merged resolver (layers L → C) ───────────────────── */

export type GroundedAnchorV2 = {
  source: "library" | "catalog";
  /** library: the FOODS row object (values ARE the library's own). */
  food?: Food;
  /** library: the slug · catalog: the catalog row id. */
  id: string;
  name: string;
  per100g: { calories: number; protein: number; carbs: number; fat: number };
  /** catalog half only — 1 curated · 2 foundation/survey · 3 sr-legacy · 4 crowd. */
  accuracyTier?: number;
  /** the 0136 kind='id' counterpart catalog id (library anchors only). */
  catalogCounterpartId?: string;
};

/**
 * Resolve one AI item name against the MERGED catalog — layer L (v1, the
 * tier-0 private library) first, layer C (the warmed open catalog index)
 * only when L misses. Null when neither anchors (no hallucinated
 * anchoring, ever). Synchronous — the warm happens outside this call.
 */
export function findMergedFoodForAIItem(food: string): GroundedAnchorV2 | null {
  if (!food || !food.trim()) return null;
  // layer L — the v1 engine verbatim (delegation, not a copy).
  const lib = findFoodForAIItem(food);
  if (lib) {
    const counterpart =
      aliasIdMap && aliasIdMap.size > 0 ? aliasIdMap.get(lib.slug) : undefined;
    return {
      source: "library",
      food: lib,
      id: lib.slug,
      name: lib.nameEn || lib.nameAr,
      per100g: {
        calories: lib.per100g.calories,
        protein: lib.per100g.protein,
        carbs: lib.per100g.carbs,
        fat: lib.per100g.fat,
      },
      ...(counterpart ? { catalogCounterpartId: counterpart } : {}),
    };
  }
  // layer C — only when the library tier missed AND the index is warm.
  if (!catalogIndex) return null;
  const row = lookupCatalogAnchor(food);
  if (!row) return null;
  return {
    source: "catalog",
    id: row.id,
    name: row.name,
    per100g: row.per100g,
    ...(Number.isFinite(row.tier) ? { accuracyTier: row.tier } : {}),
  };
}

/* ─────────────── The enrichment bridge (micros + serving options) ────── */

export type GroundingEnrichment = {
  catalogId: string;
  name: string;
  micros?: Record<string, number>;
  servingOptions?: ServingOption[];
};

const enrichmentCache = new Map<string, GroundingEnrichment | null>();

/**
 * Fetch the anchor's catalog counterpart row (micros + serving options,
 * the "بمايكرو وخيارات وجبة" half of the plan text) — bounded, cached per
 * process, silent-fail. For a library anchor this reads its 0136 id-map
 * counterpart; for a catalog anchor the row it anchored to. Purely
 * additive metadata — the plan-validator callback never calls this.
 */
export async function enrichGroundedAnchor(
  anchor: GroundedAnchorV2,
  timeoutMs: number = ENRICH_TIMEOUT_MS,
): Promise<GroundingEnrichment | null> {
  const catalogId =
    anchor.catalogCounterpartId ??
    (anchor.source === "catalog" ? anchor.id : undefined);
  if (!catalogId) return null;
  const cached = enrichmentCache.get(catalogId);
  if (cached !== undefined) return cached;
  const env = publicRestEnv();
  if (!env) {
    enrichmentCache.set(catalogId, null);
    return null;
  }
  try {
    const res = await restGet(
      env.url,
      env.anonKey,
      `food_catalog?select=id,name,micronutrients_json,serving_options_json&id=eq.${encodeURIComponent(catalogId)}&limit=1`,
      timeoutMs,
    );
    if (!res.ok || !Array.isArray(res.body) || res.body.length === 0) {
      enrichmentCache.set(catalogId, null);
      return null;
    }
    const raw = res.body[0] as {
      id?: unknown;
      name?: unknown;
      micronutrients_json?: string;
      serving_options_json?: string;
    };
    if (typeof raw.id !== "string" || typeof raw.name !== "string") {
      enrichmentCache.set(catalogId, null);
      return null;
    }
    const micros = parseMicros(raw.micronutrients_json);
    const servingOptions = parseServingOptions(raw.serving_options_json);
    const enrichment: GroundingEnrichment = {
      catalogId: raw.id,
      name: raw.name,
      ...(micros ? { micros } : {}),
      ...(servingOptions ? { servingOptions } : {}),
    };
    enrichmentCache.set(catalogId, enrichment);
    return enrichment;
  } catch {
    return null; // transient — not cached negative on network errors
  }
}

/* ─────────────── The GroundItemFn callback (the v1 contract, merged) ─── */

/**
 * The grounding callback handed to the validators — the SAME total
 * contract as v1's groundItemToLibrary (pure, synchronous, never throws,
 * per-100g × grams with the 1-2000g bounds). Not warm → delegates to v1
 * EXACTLY (byte-identical degradation); warm → the merged ladder.
 */
export const groundItemToMergedLibrary: GroundItemFn = ({ food, amount, calories }) => {
  try {
    if (!catalogIndex) return groundItemToLibrary({ food, amount, calories });
    const anchor = findMergedFoodForAIItem(food);
    if (!anchor) return null;
    const grams = parseGrams(amount);
    if (grams === null || grams <= 0 || grams > 2000) return null;
    const factor = grams / 100;
    return {
      calories: Math.round(anchor.per100g.calories * factor),
      protein_g: Math.round(anchor.per100g.protein * factor * 10) / 10,
      carbs_g: Math.round(anchor.per100g.carbs * factor * 10) / 10,
      fat_g: Math.round(anchor.per100g.fat * factor * 10) / 10,
    };
  } catch {
    return null;
  }
};

/**
 * The lazy loader's entry — starts the warm (background) and waits for it
 * bounded (the loader is called BEFORE the model call, so the warm usually
 * completes during generation; the closure self-upgrades the moment it
 * does). Returns null when the tier is paused (GROUNDING_V2_ENABLED=0) so
 * the loader falls back to v1.
 */
export async function getMergedGroundItemFn(
  warmWaitMs: number = Number(process.env.GROUNDING_V2_WARM_WAIT_MS) > 0
    ? Number(process.env.GROUNDING_V2_WARM_WAIT_MS)
    : WARM_WAIT_DEFAULT_MS,
): Promise<GroundItemFn | null> {
  if (!groundingV2Enabled()) return null;
  const warm = ensureWarm();
  try {
    await Promise.race([
      warm,
      new Promise<void>((resolve) => setTimeout(resolve, warmWaitMs)),
    ]);
  } catch {
    /* the warm is best-effort by law — never blocks the loader */
  }
  return groundItemToMergedLibrary;
}

/** Warm-state introspection (ops + canaries). */
export function groundingV2WarmState(): {
  warm: boolean;
  rows: number | null;
  aliases: number | null;
} {
  return {
    warm: !!catalogIndex,
    rows: catalogIndex ? catalogIndex.rows.length : null,
    aliases: aliasIdMap ? aliasIdMap.size : null,
  };
}

/* ─────────────── The test seam (canary fixtures — zero network) ───────── */

/**
 * Install a fixture catalog index + alias map from the canary (the same
 * installCatalogIndex path the live warm uses, so the index law itself is
 * exercised by the tests). Unit tests NEVER touch the network.
 */
export function setGroundingV2CatalogForTests(
  rows: Array<{
    id: string;
    name: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    accuracy_tier?: number;
  }>,
  aliases?: Array<{ slug: string; catalogId: string }>,
): void {
  installCatalogIndex(rows.map(toIndexRow));
  aliasIdMap = aliases && aliases.length > 0
    ? new Map(aliases.map((a) => [a.slug, a.catalogId]))
    : null;
}

/** Reset the v2 state to the cold/v1 baseline (degradation canaries). */
export function clearGroundingV2ForTests(): void {
  catalogIndex = null;
  aliasIdMap = null;
  enrichmentCache.clear();
  groundingV2Stats.catalogTierLookups = 0;
}
