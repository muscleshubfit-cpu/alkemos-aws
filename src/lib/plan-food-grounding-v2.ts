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

/** REVIEW-FIX 1 (independent review, 2026-11-30): how long a cold loader
 * waits for the warm before proceeding. Raised 8s → 30s to COVER the
 * measured live warm (21.0-23.4s for 147,739+3,232) so the FIRST plan
 * generation of a process grounds every item through ONE consistent engine
 * state (before: the 8s race let the warm complete mid-generation — items
 * grounded before completion silently missed the catalog tier). The warm
 * still runs in the background when the wait expires (self-upgrade law
 * unchanged); env override GROUNDING_V2_WARM_WAIT_MS respected as before. */
export const GROUNDING_V2_WARM_WAIT_DEFAULT_MS = 30_000;
const WARM_RETRY_COOLDOWN_MS = 5 * 60_000; // failed warm → retry at most 5min later
const ENRICH_TIMEOUT_MS = 2_500; // one catalog-row enrichment fetch
const ENRICH_PLAN_BUDGET_MS = 8_000; // REVIEW-FIX 3: the plan-flow enrichment pass's wall-clock budget
const ENRICH_PLAN_CONCURRENCY = 6; // REVIEW-FIX 3: bounded concurrent enrichment fetches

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
  /** REVIEW-FIX 2 (independent review, 2026-11-30): the UNIQUE glued
   * (de-spaced) row forms ≥4 chars, sorted lexicographically — one structure
   * serving the T3 glued probe's three lookups (exact de-glued equality,
   * longest glued-prefix of the query, rows starting with the query). One
   * row per form: the best accuracy tier wins (ties: first). */
  glued: Array<{ g: string; i: number }>;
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
  fetcher: typeof fetch = fetch,
): Promise<{ ok: boolean; body: unknown; total?: number }> {
  const res = await fetcher(`${url}/rest/v1/${pathAndQuery}`, {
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

async function fetchCatalogPages(
  env: {
    url: string;
    anonKey: string;
  },
  fetcher: typeof fetch = fetch,
): Promise<CatalogIndexRow[]> {
  const started = Date.now();
  // page 0 also discovers the total via Prefer: count=exact.
  const first = await restGet(
    env.url,
    env.anonKey,
    `food_catalog?select=${CATALOG_WARM_SELECT}&order=id.asc&limit=${CATALOG_PAGE_SIZE}&offset=0`,
    CATALOG_PAGE_TIMEOUT_MS,
    "count=exact",
    fetcher,
  );
  if (!first.ok || !Array.isArray(first.body) || !first.total) {
    throw new Error("catalog page 0 failed");
  }
  const total = first.total;
  const pages = Math.ceil(total / CATALOG_PAGE_SIZE);
  // REVIEW-FIX 1 (independent review, 2026-11-30): pages are kept RAW
  // (pre-isWarmRow) so the completeness verification below measures what the
  // CHANNEL actually delivered — the guards below catch whole-page lies
  // (truncation/count-drift/duplicates/emptiness); REVIEW-FIX 4 (isWarmRow
  // gap, 2026-11-30) then closes the per-row half: a row the validator
  // REJECTS may never silently shrink the installed index either.
  const pageRaw: Array<unknown[]> = new Array(pages);
  pageRaw[0] = first.body as unknown[];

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
        undefined,
        fetcher,
      );
      if (!res.ok || !Array.isArray(res.body)) throw new Error(`page ${p} failed`);
      pageRaw[p] = res.body as unknown[];
    }
  };
  await Promise.all(
    Array.from({ length: WARM_CONCURRENCY }, () => worker()),
  );

  /* REVIEW-FIX 1 (independent review, 2026-11-30) — the all-or-nothing
   * completeness law, made STRUCTURAL (a truncated middle page used to
   * install a silently incomplete index — the old check only caught fully
   * EMPTY pages). Four independent guards, any violation → throw → NOTHING
   * installs → v1 verbatim (never a partial index lying about coverage):
   *   (1) every non-final page must be FULL (page truncation);
   *   (2) the assembled RAW count must EQUAL the count=exact total from
   *       page 0 (deletion drift / short final page);
   *   (3) no row id may appear twice (insertion drift duplicates one row
   *       while another silently vanishes — the count alone would pass);
   *   (4) every page must be non-empty (the pre-existing law, kept). */
  const seenIds = new Set<string>();
  let assembled = 0;
  for (let p = 0; p < pages; p++) {
    const raw = pageRaw[p];
    if (!raw || raw.length === 0) throw new Error(`empty warm page ${p}`);
    if (p < pages - 1 && raw.length !== CATALOG_PAGE_SIZE) {
      throw new Error(`short warm page ${p} (${raw.length} rows)`);
    }
    assembled += raw.length;
    for (const rawRow of raw) {
      const id =
        rawRow && typeof rawRow === "object" && typeof (rawRow as { id?: unknown }).id === "string"
          ? (rawRow as { id: string }).id
          : null;
      if (id) {
        if (seenIds.has(id)) throw new Error(`duplicate row id ${id} (warm drift)`);
        seenIds.add(id);
      }
    }
  }
  if (assembled !== total) {
    throw new Error(`warm count mismatch (assembled ${assembled} != total ${total})`);
  }

  const out: CatalogIndexRow[] = [];
  let accepted = 0;
  for (const raw of pageRaw) {
    for (const r of raw) {
      if (isWarmRow(r)) {
        out.push(toIndexRow(r));
        accepted += 1;
      }
    }
  }
  /* REVIEW-FIX 4 (isWarmRow gap, independent-review follow-up 2026-11-30):
   * the index may only be LOCKED when the ACCEPTED row count EQUALS the
   * count=exact total. The guards above verify what the CHANNEL delivered
   * (raw assembled === total); this one verifies what the VALIDATOR
   * accepted — before it, a row failing isWarmRow (empty name, null /
   * non-finite macro) silently shrank the installed index (accepted <
   * total) while the warm still reported ok and LOCKED for the process
   * lifetime. Any rejection → throw → NOTHING installs → v1 verbatim
   * (never an index lying about the coverage it claims). */
  if (accepted !== total) {
    throw new Error(
      `warm accepted ${accepted} of ${total} rows — incomplete index refused`,
    );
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

/** The 0136 kind='id' map (alkemos:<slug> → catalog id), best-effort.
 *
 * REVIEW-FIX 1 (independent review, 2026-11-30): the map now rides the SAME
 * all-or-nothing completeness law as the catalog pages — the query filters
 * SERVER-SIDE to the alkemos:<slug> rows (legacy_id=like.alkemos:* — the
 * table's kind='id' rows also carry ~61k internal usda:/off: id aliases
 * that are NOT ours to map), count=exact on page 0, every non-final page
 * FULL, assembled count === total, and zero duplicate slugs. Any violation
 * → null → the enrichment bridge is honestly ABSENT (never a partial map). */
async function fetchAliasIdMap(
  env: {
    url: string;
    anonKey: string;
  },
  fetcher: typeof fetch = fetch,
): Promise<Map<string, string> | null> {
  try {
    const first = await restGet(
      env.url,
      env.anonKey,
      `food_catalog_aliases?select=legacy_id,canonical_id&kind=eq.id&legacy_id=like.alkemos%3A*&order=legacy_id.asc&limit=${CATALOG_PAGE_SIZE}&offset=0`,
      CATALOG_PAGE_TIMEOUT_MS,
      "count=exact",
      fetcher,
    );
    if (!first.ok || !Array.isArray(first.body) || !first.total) return null;
    const total = first.total;
    const pages = Math.ceil(total / CATALOG_PAGE_SIZE);
    const pageRaw: unknown[][] = [first.body as unknown[]];
    for (let p = 1; p < pages; p++) {
      const res = await restGet(
        env.url,
        env.anonKey,
        `food_catalog_aliases?select=legacy_id,canonical_id&kind=eq.id&legacy_id=like.alkemos%3A*&order=legacy_id.asc&limit=${CATALOG_PAGE_SIZE}&offset=${p * CATALOG_PAGE_SIZE}`,
        CATALOG_PAGE_TIMEOUT_MS,
        undefined,
        fetcher,
      );
      if (!res.ok || !Array.isArray(res.body)) return null;
      pageRaw[p] = res.body as unknown[];
    }
    const map = new Map<string, string>();
    let assembled = 0;
    for (let p = 0; p < pages; p++) {
      const raw = pageRaw[p];
      if (!raw || raw.length === 0) return null;
      if (p < pages - 1 && raw.length !== CATALOG_PAGE_SIZE) return null;
      assembled += raw.length;
      for (const rawRow of raw) {
        if (!rawRow || typeof rawRow !== "object") continue;
        const r = rawRow as { legacy_id?: unknown; canonical_id?: unknown };
        if (typeof r.legacy_id !== "string" || typeof r.canonical_id !== "string") continue;
        if (!r.legacy_id.startsWith("alkemos:")) continue;
        map.set(r.legacy_id.slice("alkemos:".length), r.canonical_id);
      }
    }
    if (assembled !== total || map.size !== assembled) return null;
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
  // REVIEW-FIX 2 (independent review, 2026-11-30): the glued (de-spaced)
  // forms of every row — one row per unique form (best tier, ties: first),
  // sorted for the T3 glued probe's binary searches. Built in the same single
  // pass as the exact/token indexes (a few ms for 147k rows, measured).
  const gluedBest = new Map<string, number>();
  const glueNorm = (norm: string): string => norm.replace(/ /g, "");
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
    const g = glueNorm(row.norm);
    if (g.length >= 4) {
      const gp = gluedBest.get(g);
      if (gp === undefined || row.tier < rows[gp].tier) gluedBest.set(g, i);
    }
  }
  const glued = Array.from(gluedBest.entries(), ([g, i]) => ({ g, i })).sort((a, b) =>
    a.g < b.g ? -1 : a.g > b.g ? 1 : 0,
  );
  catalogIndex = { rows, exact, byToken, glued };
}

/** lower_bound over the sorted glued forms (first entry with g >= target). */
function gluedLowerBound(glued: Array<{ g: string; i: number }>, target: string): number {
  let lo = 0;
  let hi = glued.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (glued[mid].g < target) lo = mid + 1;
    else hi = mid;
  }
  return lo;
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
  // already returned).
  for (const i of window) {
    const row = catalogIndex!.rows[i];
    if (row.norm.length >= 4 && (row.norm.includes(nq) || nq.includes(row.norm))) {
      return row;
    }
  }

  /* ── T3 GLUED PROBE (REVIEW-FIX 2 — independent review, 2026-11-30): ──
   * v1's linear scan reached queries sharing NO token with their row through
   * raw substring containment — glued compounds («whiterice»), stems and
   * plurals («salmons»→«salmon»), and glued Arabic («شوفانمطبوخ»→«شوفان»,
   * which layer L still resolves by delegation). The windowed pass above
   * cannot reach those rows; these INDEXED probes restore v1's reach over
   * 147k rows WITHOUT a linear scan (criterion 3 keeps governing — every
   * probe is a binary search over the sorted glued-form array):
   *   (a) exact de-glued equality — «whiterice» anchors the «White Rice» row
   *       (strictly beyond v1 itself: the glued compound resolves to its own
   *       spaced row);
   *   (b) the LONGEST glued form that prefixes the query's glued form — v1's
   *       row-⊆-query direction («salmons»→«salmon»-shaped rows);
   *   (c) rows whose glued form STARTS WITH the query — v1's query-⊆-row
   *       direction («romanesc»→«Romanesco»); the shortest (closest) row
   *       wins, ties by accuracy tier. The density guard does NOT apply —
   *       v1's T3 never carried it (a query naming the dried form anchors the
   *       dried row). */
  const nqGlued = nq.replace(/ /g, "");
  if (nqGlued.length >= 4) {
    const glued = catalogIndex!.glued;
    // (a) exact de-glued equality.
    const exactPos = gluedLowerBound(glued, nqGlued);
    if (exactPos < glued.length && glued[exactPos].g === nqGlued) {
      return catalogIndex!.rows[glued[exactPos].i];
    }
    // (b) the longest glued form that PREFIXES the query's glued form.
    for (let len = nqGlued.length - 1; len >= 4; len--) {
      const cand = nqGlued.slice(0, len);
      const pos = gluedLowerBound(glued, cand);
      if (pos < glued.length && glued[pos].g === cand) {
        return catalogIndex!.rows[glued[pos].i];
      }
    }
    // (c) rows whose glued form STARTS WITH the query's glued form.
    let best: { i: number; len: number } | null = null;
    for (let p = exactPos; p < glued.length && glued[p].g.startsWith(nqGlued); p++) {
      const rowIdx = glued[p].i;
      const len = glued[p].g.length;
      if (
        !best ||
        len < best.len ||
        (len === best.len && catalogIndex!.rows[rowIdx].tier < catalogIndex!.rows[best.i].tier)
      ) {
        best = { i: rowIdx, len };
      }
    }
    if (best) return catalogIndex!.rows[best.i];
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
 * Fetch one catalog row's enrichment (micros + serving options, the
 * "بمايكرو وخيارات وجبة" half of the plan text) by id — bounded, cached per
 * process, silent-fail. REVIEW-FIX 3 (independent review, 2026-11-30): the
 * cache/fetch law extracted to its own function so the plan-flow enrichment
 * pass below reuses the SAME single-copy law.
 */
async function fetchEnrichmentById(
  catalogId: string,
  timeoutMs: number,
): Promise<GroundingEnrichment | null> {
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

/**
 * Fetch the anchor's catalog counterpart row (micros + serving options) —
 * bounded, cached per process, silent-fail. For a library anchor this reads
 * its 0136 id-map counterpart; for a catalog anchor the row it anchored to.
 * The plan-flow pass below is the actual consumer since REVIEW-FIX 3.
 */
export async function enrichGroundedAnchor(
  anchor: GroundedAnchorV2,
  timeoutMs: number = ENRICH_TIMEOUT_MS,
): Promise<GroundingEnrichment | null> {
  const catalogId =
    anchor.catalogCounterpartId ??
    (anchor.source === "catalog" ? anchor.id : undefined);
  if (!catalogId) return null;
  return fetchEnrichmentById(catalogId, timeoutMs);
}

/* ── REVIEW-FIX 3 (independent review, 2026-11-30): the plan-flow ────── */
/* ── enrichment pass — the wiring the review asked for. The enrichment ─ */
/* ── bridge existed since F4-أ but had NO plan consumer; this pass is ─── */
/* ── called by plan-generator's generateNutritionPlanAI on the FINAL ──── */
/* ── validated content (both the AI and the local-fallback paths), so the */
/* ── anchored counterpart's micros + serving options ride the SAVED plan */
/* ── items as additive jsonb (the same frozen per-100g micros law the ── */
/* ── diary's nutrition_snapshot follows — no migration). Bounded and ─── */
/* ── silent-fail by law: a cold/paused catalog tier or a failed fetch ─── */
/* ── leaves the plan exactly as the gate validated it. ────────────────── */

/** A plan item the enrichment pass can decorate — the saved content's item
 * shape plus the two additive enrichment fields. */
export type EnrichablePlanItem = {
  food: string;
  micros?: Record<string, number>;
  servingOptions?: ServingOption[];
};

/**
 * Enrich plan items with their anchored catalog counterpart's micros +
 * serving options. Anchors are resolved in-memory through the merged
 * engine (cheap); the counterpart fetches run bounded (concurrency 6,
 * per-fetch timeout 2.5s, whole-pass wall-clock budget 8s — the rest stay
 * un-enriched, honestly) and cached per process. Returns how many items
 * actually got enrichment attached. Never throws.
 */
export async function enrichPlanItemsWithCatalogMetadata(
  items: EnrichablePlanItem[],
  opts: {
    budgetMs?: number;
    concurrency?: number;
    timeoutMs?: number;
  } = {},
): Promise<number> {
  try {
    if (!groundingV2Enabled()) return 0; // the kill switch governs the whole tier
    if (!catalogIndex) return 0; // cold — zero network, v1-only behavior
    if (!Array.isArray(items) || items.length === 0) return 0;
    const targets: Array<{ item: EnrichablePlanItem; catalogId: string }> = [];
    for (const item of items) {
      if (!item || typeof item.food !== "string" || !item.food.trim()) continue;
      const anchor = findMergedFoodForAIItem(item.food);
      if (!anchor) continue; // no anchor → nothing to enrich (honest)
      const catalogId =
        anchor.catalogCounterpartId ??
        (anchor.source === "catalog" ? anchor.id : undefined);
      if (catalogId) targets.push({ item, catalogId });
    }
    if (targets.length === 0) return 0;
    const ids = [...new Set(targets.map((t) => t.catalogId))];
    const deadline = Date.now() + (opts.budgetMs ?? ENRICH_PLAN_BUDGET_MS);
    const concurrency = Math.max(
      1,
      Math.min(opts.concurrency ?? ENRICH_PLAN_CONCURRENCY, ids.length),
    );
    const timeoutMs = opts.timeoutMs ?? ENRICH_TIMEOUT_MS;
    const results = new Map<string, GroundingEnrichment | null>();
    let next = 0;
    const worker = async (): Promise<void> => {
      while (next < ids.length) {
        if (Date.now() >= deadline) return; // budget spent — skip the rest silently
        const id = ids[next++];
        results.set(id, await fetchEnrichmentById(id, timeoutMs));
      }
    };
    await Promise.all(Array.from({ length: concurrency }, () => worker()));
    let enriched = 0;
    for (const t of targets) {
      const e = results.get(t.catalogId);
      if (!e) continue;
      if (e.micros) t.item.micros = e.micros;
      if (e.servingOptions) t.item.servingOptions = e.servingOptions;
      enriched += 1;
    }
    return enriched;
  } catch {
    return 0; // enrichment is a defense, never a failure mode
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
 * bounded (REVIEW-FIX 1: the default now COVERS the measured live warm
 * 21.0-23.4s — see GROUNDING_V2_WARM_WAIT_DEFAULT_MS — so the first
 * generation of a process grounds through ONE consistent engine state;
 * the warm still completes in the background when the wait expires and the
 * closure self-upgrades per call). Returns null when the tier is paused
 * (GROUNDING_V2_ENABLED=0) so the loader falls back to v1.
 */
export async function getMergedGroundItemFn(
  warmWaitMs: number = Number(process.env.GROUNDING_V2_WARM_WAIT_MS) > 0
    ? Number(process.env.GROUNDING_V2_WARM_WAIT_MS)
    : GROUNDING_V2_WARM_WAIT_DEFAULT_MS,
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

/** TEST SEAM (REVIEW-FIX 1 canary) — run the REAL page pipeline (page fetch
 * → completeness verification → install) against an injected fetcher,
 * bypassing the vitest/cooldown gates so the all-or-nothing warm law itself
 * is under test. Throwing = NOTHING installed (the same law the live
 * ensureWarm enforces). Never used by any production path. */
export async function warmGroundingV2WithFetcherForTests(
  fetcher: typeof fetch,
): Promise<{ rows: number }> {
  const env = { url: "https://grounding-v2-canary.invalid", anonKey: "canary" };
  const rows = await fetchCatalogPages(env, fetcher);
  installCatalogIndex(rows);
  return { rows: rows.length };
}
