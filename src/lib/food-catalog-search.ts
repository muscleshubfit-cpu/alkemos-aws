import { FOODS } from "./foods";
// F2-ب (2026-11-29): the shared barcode law moved to the client-safe
// slice (foods-shared) by the calculateNutrition precedent — this module
// imports the server-only FOODS array and the client scanner needed the
// law. Imported + re-exported here so every existing server-side
// importer (the route · the F1-أ canary · the merge pipeline) keeps
// importing from this module unchanged.
import { normalizeBarcode } from "./foods-shared";
// FEATURE-DISCOVERY (2026-12-05): the browse filter's source-group law —
// the GROUP ids resolve to the exact DB `source` values through the
// client-safe single source (foods-shared.ts), so the UI and the read
// path can never drift apart.
// FOODS-LIBRARY-VISIBILITY (2026-12-10): EGYPT_ARAB_LIBRARY joins the
// resolvable groups (the dedicated Egypt/Arab tab's read path) and
// normalizeFoodText moved to foods-shared (re-exported below — one law,
// two exports, the normalizeBarcode precedent).
import {
  CATALOG_SOURCE_GROUPS,
  EGYPT_ARAB_LIBRARY,
  normalizeFoodText as normalizeFoodTextShared,
  FOOD_TEXT_STOP_WORDS,
} from "./foods-shared";
export { normalizeBarcode };
export const normalizeFoodText = normalizeFoodTextShared;

/**
 * food-catalog-search.ts — F1-أ (openCalory integration review, Wave 1 item 3:
 * "توحيد البحث خلف الكتالوج" — docs/opencalory-integration-review-2026-11-28/
 * 04-PHASED-PLAN-AR.md §F1-أ; owner order 2026-11-29 «نفّذ البند التالي غير
 * المنفذ حسب ترتيب الخطة المعتمدة في المستودع»).
 *
 * The open food catalog (147,739 rows — the ODbL `food_catalog` table, F3-ب
 * migration 0123 + data files 0124-0132) becomes the SECOND search layer of
 * /api/food-search, behind the private Alkemos library and ahead of live
 * Open Food Facts:
 *
 *   layer 1 — Alkemos library (src/lib/foods.ts, hand-curated, wins ANY
 *             grouping — the review's §3.3 bridge law)
 *   layer 2 — food_catalog (this module — quality-ranked by accuracy_tier)
 *   layer 4 — live Open Food Facts (the route's existing external half)
 *
 * SEPARATION LAW (D-2, migration 0123 header): the catalog table stores
 * source rows VERBATIM and the private library stays pure commercial
 * property — the logical merge happens HERE, at the query layer only.
 *
 * This module owns three things:
 *
 *   A. searchFoodCatalog() — the read path. Plain PostgREST over the SAME
 *      public env the app already uses (NEXT_PUBLIC_SUPABASE_URL + the anon
 *      key — the catalog's RLS is public read, migration 0123), one bounded
 *      request, ILIKE against the trigram GIN index (food_catalog_name_
 *      trgm_idx — the substrate F3-ب built for THIS frame). Silent-fail by
 *      contract: any error/timeout returns [] so the unified route can
 *      never 500 because of the catalog half (the same silent-fail law as
 *      the OFF half).
 *
 *   B. The four-channel dedup engine (the runtime sibling of the pipeline's
 *      dedup.ts, per the review's §3):
 *      1. BARCODE — normalized EAN-13 equality (UPC-A zero-padded, 8-14
 *         digits validated — the source's normalizeBarcode law).
 *      2. CANONICAL KEY — normalized name+brand equality, gated by
 *         cooking-state compatibility (raw never merges with cooked, dried
 *         never merges with anything — §3.1 path B).
 *      3. SIMILARITY — token-set Jaccard ≥ 0.75 AND macro affinity
 *         (calories ±20 or 12% · protein/carbs/fat ±3g or 20% — §3.1
 *         path C), same cooking gate.
 *      4. TIER LADDER — collisions resolve to the better layer: the
 *         Alkemos library (tier 0) beats the catalog, the catalog
 *         (accuracy_tier 1-4) beats live OFF (tier 4); within the catalog
 *         the DB order (accuracy_tier asc, search_rank desc) already
 *         ranks the winner first.
 *      A 100%-recall candidate filter (an inverted token index — the
 *      runtime mirror of the pipeline's documented prefix filter) keeps
 *      the Jaccard pass linear over candidates instead of the whole
 *      8,162-row library.
 *
 *   C. The cached local-library index — the private library's dedup face
 *      (canonical keys both languages + token sets + macros + cooking
 *      state per row), built once per process from the static FOODS array.
 *
 * The response contract law (F1-أ acceptance criterion 1): every public
 * field this module produces is ADDITIVE (barcode / micros /
 * servingOptions / brand / catalogId / accuracyTier / defaultGrams) — the
 * historical /api/food-search row shape is unchanged, pinned by the
 * food-search canaries (food-search-lang + this frame's unification test).
 */

// ────────────────────────────────────────────────────────────────────────────
// Public row types (ADDITIVE to the historical contract)
// ────────────────────────────────────────────────────────────────────────────

/** The catalog layer's public row — every field beyond the historical
 * SearchResult shape is optional/additive (criterion 1). */
export type CatalogFoodRow = {
  name: string;
  source: "catalog";
  per100g: { calories: number; protein: number; carbs: number; fat: number };
  /** additive — the normalized EAN-13 when the row carries one. */
  barcode?: string;
  /** additive — the parsed micronutrients object (e.g. { sodiumMg: 400 }). */
  micros?: Record<string, number>;
  /** additive — the parsed serving options (cup/spoon/portion, per F1-ب). */
  servingOptions?: ServingOption[];
  /** additive — brand, when present. */
  brand?: string;
  /** additive — the catalog id (stable across refreshes: source:legacy-id). */
  catalogId?: string;
  /** additive — 1 curated · 2 foundation/survey · 3 sr-legacy/cnf · 4 crowd. */
  accuracyTier?: number;
  /** additive — a sane default portion in grams (100 for per-100g rows). */
  defaultGrams?: number;
  /** additive — fiber per 100g when the row documents it (the honest
   * per-100g contract: fiber rides along wherever the source recorded it). */
  fiber?: number;
};

export type ServingOption = {
  id: string;
  label: string;
  unit: string;
  grams: number;
  defaultAmount: number;
};

/** The dedup face of any row from any layer — everything the four channels
 * read. Computed from public fields (or the richer local-library index). */
export type DedupFoodShape = {
  keys: string[];
  tokens: string[];
  barcode?: string | null;
  per100g: { calories: number; protein: number; carbs: number; fat: number };
  cooking: CookingState;
};

export type CookingState = "raw" | "cooked" | "dried" | "other";

// ────────────────────────────────────────────────────────────────────────────
// Normalization (mirrors the route's historical law — plan-ai-validation's
// normFood, kept dependency-free here so nothing drags a bundle along)
// ────────────────────────────────────────────────────────────────────────────

/** Normalized, stop-worded, deduped tokens of a name (search-signal law of
 * the route's historical queryTokens). normalizeFoodText itself now lives
 * in foods-shared (the client-safe slice — re-exported above). */
export function nameTokens(name: string): string[] {
  const norm = normalizeFoodTextShared(name);
  return [...new Set(norm.split(" ").filter((w) => w.length >= 2 && !FOOD_TEXT_STOP_WORDS.has(w)))];
}

/** RAW (non-Arabic-normalized) lowercase tokens — the DB half's token law:
 * the stored catalog names are raw strings, so the ILIKE patterns must stay
 * raw too (the Arabic-aware normalization is an in-memory law for the local
 * library and the dedup keys, where BOTH sides are in memory).
 * FOODS-LIBRARY-VISIBILITY (2026-12-10): Arabic diacritics + tatweel are
 * stripped BEFORE tokenizing — the historical tokenizer treated them as
 * separators (they are Mn marks, not \p{L} letters), so a vocalized query
 * like «الكُشري» shattered into «الك» + «شري» and the first fragment failed
 * the AND. Stripping marks first keeps the word whole; the stored values
 * carry no diacritics (measured: the pack cores + the imported sources),
 * so raw matching still works. Latin queries are byte-identical to the
 * historical law (Arabic marks never appear in them). */
export function rawQueryTokens(q: string): string[] {
  const norm = String(q || "")
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  return [...new Set(norm.split(" ").filter((w) => w.length >= 2 && !FOOD_TEXT_STOP_WORDS.has(w)))];
}

/**
 * Channel 1's barcode law (the pipeline's normalizeBarcode, verbatim):
 * digits only, 8-14 length, UPC-A (≤12 digits) zero-padded to EAN-13.
 * Anything else is not a barcode (null) — never a crash, never a wildcard.
 * (F2-ب: the implementation lives in foods-shared — see the re-export
 * at the top of this file — one law, two exports, canary-pinned equal.)
 */

/** Cooking-state detection (channel 2/3's gate — §3.1 path B: «دجاج نيء»
 * لا يدمج بـ«دجاج مطبوخ»؛ و«مجفف» لا يدمج بغيره أبدًا). */
export function cookingStateOf(name: string): CookingState {
  const t = normalizeFoodText(name);
  if (/(^|\s)(dried|dehydrated|مجفف)(\s|$)/.test(t)) return "dried";
  if (/(^|\s)(raw|uncooked|نيء|غير مطبوخ)(\s|$)/.test(t)) return "raw";
  if (
    /(^|\s)(cooked|boiled|baked|roasted|grilled|fried|steamed|مطبوخ|مسلوق|مشوي|مقلي)(\s|$)/.test(
      t,
    )
  )
    return "cooked";
  return "other";
}

/** Canonical key of a name+brand pair (channel 2). */
export function canonicalKey(name: string, brand?: string | null): string {
  return normalizeFoodText(name) + "|" + normalizeFoodText(brand || "");
}

// ────────────────────────────────────────────────────────────────────────────
// The cached local-library index (layer 1's dedup face)
// ────────────────────────────────────────────────────────────────────────────

export type LocalFoodEntry = DedupFoodShape & {
  slug: string;
  nameAr: string;
  nameEn: string;
};

export type LocalFoodIndex = {
  entries: LocalFoodEntry[];
  byKey: Map<string, LocalFoodEntry>;
  /** inverted token index — the 100%-recall candidate filter for Jaccard
   * (any pair with J ≥ 0.75 shares ≥ 1 token by definition). */
  byToken: Map<string, number[]>;
};

let localIndexCache: LocalFoodIndex | null = null;

/**
 * The private library's dedup index, built ONCE per process from the static
 * FOODS array (both language names + macros + cooking state per row).
 * Alkemos library rows are tier 0 — they win ANY grouping (§3.3), so a
 * catalog/OFF row colliding with ANY library row (not just the current
 * page's) is dropped: the library row remains reachable on some page of
 * the same query, and the library's values stay canonical.
 */
export function getLocalFoodIndex(): LocalFoodIndex {
  if (localIndexCache) return localIndexCache;
  const entries: LocalFoodEntry[] = [];
  const byKey = new Map<string, LocalFoodEntry>();
  const byToken = new Map<string, number[]>();
  for (const f of FOODS) {
    const nameEn = f.nameEn || "";
    const nameAr = f.nameAr || "";
    const tokens = [...new Set([...nameTokens(nameEn), ...nameTokens(nameAr)])];
    const entry: LocalFoodEntry = {
      slug: f.slug,
      nameAr,
      nameEn,
      keys: [canonicalKey(nameEn, ""), canonicalKey(nameAr, "")],
      tokens,
      barcode: null, // the private library carries no barcodes (measured, 535 §2.5)
      per100g: {
        calories: f.per100g?.calories ?? 0,
        protein: f.per100g?.protein ?? 0,
        carbs: f.per100g?.carbs ?? 0,
        fat: f.per100g?.fat ?? 0,
      },
      cooking: cookingStateOf(nameEn + " " + nameAr),
    };
    const idx = entries.length;
    entries.push(entry);
    for (const k of entry.keys) if (!byKey.has(k)) byKey.set(k, entry);
    for (const t of tokens) {
      const arr = byToken.get(t);
      if (arr) arr.push(idx);
      else byToken.set(t, [idx]);
    }
  }
  localIndexCache = { entries, byKey, byToken };
  return localIndexCache;
}

// ────────────────────────────────────────────────────────────────────────────
// The four-channel dedup engine
// ────────────────────────────────────────────────────────────────────────────

/** Macro affinity (§3.1 path C): calories within ±20 or 12% relative, and
 * each of protein/carbs/fat within ±3g or 20% relative. */
export function macroAffinity(
  a: { calories: number; protein: number; carbs: number; fat: number },
  b: { calories: number; protein: number; carbs: number; fat: number },
): boolean {
  const close = (x: number, y: number, abs: number, rel: number) =>
    Math.abs(x - y) <= abs || Math.abs(x - y) <= rel * Math.max(Math.abs(x), Math.abs(y), 1e-9);
  return (
    close(a.calories, b.calories, 20, 0.12) &&
    close(a.protein, b.protein, 3, 0.2) &&
    close(a.carbs, b.carbs, 3, 0.2) &&
    close(a.fat, b.fat, 3, 0.2)
  );
}

/** Token-set Jaccard similarity (§3.1 path C's ≥ 0.75 threshold). */
export function jaccard(a: string[], b: string[]): number {
  if (a.length === 0 || b.length === 0) return 0;
  const [small, large] = a.length <= b.length ? [a, b] : [b, a];
  const largeSet = new Set(large);
  let inter = 0;
  for (const t of small) if (largeSet.has(t)) inter += 1;
  return inter / (a.length + b.length - inter);
}

/** Cooking-state gate: only EQUAL states merge — raw never with cooked,
 * dried never with anything (§3.1 path B's compatibility rule). */
function cookingCompatible(a: CookingState, b: CookingState): boolean {
  return a === b;
}

/** Do two rows represent the same food? Channels 1-3 (channel 4 — the tier
 * ladder — is applied by the caller's layer order). */
export function rowsCollide(a: DedupFoodShape, b: DedupFoodShape): boolean {
  // Channel 1 — barcode equality (both normalized, both present).
  if (a.barcode && b.barcode && a.barcode === b.barcode) return true;
  // Channel 2 — canonical-key equality under the cooking gate.
  if (cookingCompatible(a.cooking, b.cooking)) {
    const aKeys = new Set(a.keys);
    if (b.keys.some((k) => aKeys.has(k))) return true;
    // Channel 3 — similarity: Jaccard ≥ 0.75 AND macro affinity.
    if (
      jaccard(a.tokens, b.tokens) >= 0.75 &&
      macroAffinity(a.per100g, b.per100g)
    )
      return true;
  }
  return false;
}

/** The dedup shape of a catalog/OFF row (computed from its public fields). */
export function dedupShapeOf(row: {
  name: string;
  brand?: string;
  barcode?: string | null;
  per100g: { calories: number; protein: number; carbs: number; fat: number };
}): DedupFoodShape {
  return {
    keys: [canonicalKey(row.name, row.brand)],
    tokens: nameTokens(row.name),
    barcode: row.barcode ? normalizeBarcode(row.barcode) : null,
    per100g: row.per100g,
    cooking: cookingStateOf(row.name),
  };
}

/**
 * Drop the external rows that collide with the private library (tier 0 —
 * the library wins ANY grouping) or with an already-kept row of a better
 * layer. `keptShapes` carries the dedup faces of rows already accepted
 * (earlier layers + earlier rows of the same layer, in winner order).
 */
export function dedupeExternalRows<T extends { name: string; brand?: string; barcode?: string | null; per100g: { calories: number; protein: number; carbs: number; fat: number } }>(
  rows: T[],
  localIndex: LocalFoodIndex,
  keptShapes: DedupFoodShape[] = [],
): { kept: T[]; deduped: number } {
  const kept: T[] = [];
  let deduped = 0;
  for (const row of rows) {
    const shape = dedupShapeOf(row);
    // layer 1 — the private library (key lookup + token-filtered candidates)
    let collides = false;
    for (const k of shape.keys) {
      if (localIndex.byKey.has(k)) {
        const e = localIndex.byKey.get(k)!;
        if (cookingCompatible(shape.cooking, e.cooking)) {
          collides = true;
          break;
        }
      }
    }
    if (!collides) {
      const candidates = new Set<number>();
      for (const t of shape.tokens) {
        const arr = localIndex.byToken.get(t);
        if (arr) for (const i of arr) candidates.add(i);
      }
      for (const i of candidates) {
        if (rowsCollide(shape, localIndex.entries[i])) {
          collides = true;
          break;
        }
      }
    }
    // better layers / earlier same-layer rows (channel 4 — the ladder)
    if (!collides) {
      for (const s of keptShapes) {
        if (rowsCollide(shape, s)) {
          collides = true;
          break;
        }
      }
    }
    if (collides) {
      deduped += 1;
    } else {
      kept.push(row);
      keptShapes.push(shape);
    }
  }
  return { kept, deduped };
}

// ────────────────────────────────────────────────────────────────────────────
// B2. Barcode lookups (F2-ب — the resolution ladder's two PostgREST
//     rungs; the OFF rung lives in the route like the OFF half always has)
// ────────────────────────────────────────────────────────────────────────────

/** The barcode-alias map row (0136's kind='barcode' family): a barcode
 * absorbed by the library merge → its LIBRARY winner (alkemos:<slug>).
 * The library is tier 0 — it wins any grouping (§3.3), so this rung is
 * checked BEFORE the catalog's own barcode row. */
export type BarcodeAlias = {
  legacy_id: string;
  canonical_id: string;
};

/**
 * Rung 1 — the library-merge barcode map: does this barcode route to an
 * Alkemos library winner? One bounded PostgREST query on the public
 * aliases table (kind='barcode', legacy_id = the normalized EAN-13 —
 * the exact shape 0136 landed, 50 rows). Silent-fail: [] on any error.
 */
export async function lookupBarcodeAlias(
  barcode: string,
  timeoutMs = 2500,
): Promise<BarcodeAlias[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
  if (!url || !anonKey || !url.startsWith("http")) return [];
  try {
    const res = await fetch(
      `${url}/rest/v1/food_catalog_aliases?select=legacy_id,canonical_id&kind=eq.barcode&legacy_id=eq.${encodeURIComponent(barcode)}&limit=1`,
      {
        signal: AbortSignal.timeout(timeoutMs),
        headers: {
          apikey: anonKey,
          Authorization: `Bearer ${anonKey}`,
          Accept: "application/json",
        },
      },
    );
    if (!res.ok) return [];
    const body: unknown = await res.json();
    if (!Array.isArray(body)) return [];
    return body.filter(
      (r): r is BarcodeAlias =>
        !!r &&
        typeof (r as BarcodeAlias).legacy_id === "string" &&
        typeof (r as BarcodeAlias).canonical_id === "string",
    );
  } catch {
    return []; // silent-fail law — the ladder falls through to the catalog
  }
}

/**
 * Rung 2 — the catalog's own barcode row: the partial UNIQUE index
 * (0123) makes this a one-row indexed hit. Reuses mapCatalogRow so the
 * returned shape is byte-identical to a text-search catalog row
 * (per-100g scaling law + additive fields). Silent-fail: null.
 */
export async function lookupCatalogBarcode(
  barcode: string,
  timeoutMs = 2500,
): Promise<CatalogFoodRow | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
  if (!url || !anonKey || !url.startsWith("http")) return null;
  try {
    const res = await fetch(
      `${url}/rest/v1/food_catalog?select=${CATALOG_SELECT}&barcode=eq.${encodeURIComponent(barcode)}&limit=1`,
      {
        signal: AbortSignal.timeout(timeoutMs),
        headers: {
          apikey: anonKey,
          Authorization: `Bearer ${anonKey}`,
          Accept: "application/json",
        },
      },
    );
    if (!res.ok) return null;
    const body: unknown = await res.json();
    if (!Array.isArray(body) || body.length === 0) return null;
    return mapCatalogRow(body[0] as CatalogDbRow);
  } catch {
    return null; // silent-fail law — the ladder falls through to OFF
  }
}

// ────────────────────────────────────────────────────────────────────────────
// A0. FOODS-LIBRARY-COMPLETION (2026-12-09) — the Arabic-script token law
//     (shared by searchFoodCatalog + browseFoodCatalog) + the by-id read
//     for the catalog detail pages.
// ────────────────────────────────────────────────────────────────────────────

const ARABIC_SCRIPT_RE = /[\u0600-\u06FF]/;

/** Does this raw token carry Arabic script? (The language gate — NOT the
 * in-memory Arabic normalizer: the DB values are raw strings, so the
 * DB-side matching stays raw too.) */
export function tokenHasArabicScript(t: string): boolean {
  return ARABIC_SCRIPT_RE.test(t);
}

/** The curated-pack source values — the ONLY catalog rows that carry
 * Arabic-script aliases (the Egypt/Arab pack family lands its Arabic names
 * in `aliases`; every other source's names and aliases are Latin). Scoping
 * the aliases ILIKE to this subset keeps the scan bounded with ZERO recall
 * loss: no row outside it can ever match an Arabic token. */
const ARABIC_ALIAS_SOURCE_VALUES =
  CATALOG_SOURCE_GROUPS.find((g) => g.id === "curated")?.values ?? [];

// FOODS-LIBRARY-VISIBILITY (2026-12-10) — the Arabic VARIANT law.
//
// The stored catalog values are RAW strings: the pack's Arabic aliases carry
// their authored orthography (أ/إ for hamza-alef words like «أرز»/«إسكندراني»,
// ة endings like «ملوخية», ى like «مربى», NO definite article on dish names
// like «كشري»). A user query in any common alternative spelling — «الكشري»
// (definite article), «ملوخيه» (heh ending), «ارز» (bare alef), «مربي» —
// failed the raw ILIKE (measured live 2026-12-10: «الكشري» 0 rows,
// «ملوخيه» 0 rows, while «كشري»/«ملوخية» matched). The fix is QUERY-SIDE
// ONLY: expand each Arabic token into its orthographic VARIANTS and OR the
// ILIKE patterns across them — ZERO rows are added, renamed, or fabricated;
// every variant is a legitimate alternative spelling of what the user
// actually typed. (The in-memory library half solves the same problem the
// other way — normalizeFoodText on BOTH sides — because both sides live in
// memory there; the DB half only controls the query.)

/** Strip Arabic diacritics + tatweel from a single token (the stored values
 * carry none — measured on the pack cores and the imported sources). */
function stripArabicMarks(t: string): string {
  return t.replace(/[\u064B-\u065F\u0670\u0640]/g, "");
}

/**
 * The orthographic variants of one Arabic token — the query-side expansion
 * law. Bounded (≤ `max`, default 5), deduped, and derived ONLY from the
 * token itself, with the endings/shapes applied to BOTH the raw form and
 * the definite-article-stripped form (so «الملوخيه» reaches the stored
 * «ملوخية» through ال-strip + ه→ة TOGETHER):
 *   - the token as typed (marks stripped), plus its «ال»-stripped form
 *     when the remainder is ≥ 3 chars (both stay — a name that
 *     legitimately carries «ال» still matches);
 *   - ة ↔ ه and ى ↔ ي on each form (covers «ملوخيه» ↔ stored «ملوخية»
 *     and «مربي» ↔ stored «مربى»/«كشرى» both ways);
 *   - hamza-alef shapes: whole-token {ا→أ, ا→إ} when the form carries
 *     exactly ONE alef («ارز» → «أرز» — the authored pack spelling), and
 *     FIRST-OCCURRENCE-only otherwise (a whole-token map on a multi-alef
 *     word would hamza-ify every alef — «أسكندرأني» junk; the first
 *     occurrence is where Arabic carries the hamza: «اسكندراني» →
 *     «إسكندراني»); the {أ إ آ ٱ} → bare ا direction rides the same
 *     loop's base form when the user typed the hamza.
 */
export function arabicTokenVariants(t: string, max = 5): string[] {
  const base = stripArabicMarks(t);
  if (!base) return [];
  const out = new Set<string>([base]);
  // The definite article: keep the raw form AND the stripped form.
  let stripped: string | null = null;
  if (base.length >= 5 && base.startsWith("ال")) {
    stripped = base.slice(2);
    out.add(stripped);
  }
  const forms = stripped ? [base, stripped] : [base];
  // The ending + letter shapes, on BOTH forms.
  for (const f of forms) {
    if (f.includes("ة")) out.add(f.replace(/ة/g, "ه"));
    if (f.includes("ه")) out.add(f.replace(/ه/g, "ة"));
    if (f.includes("ى")) out.add(f.replace(/ى/g, "ي"));
    if (f.includes("ي")) out.add(f.replace(/ي/g, "ى"));
  }
  // Hamza-alef shapes — bounded per the law above.
  for (const f of forms) {
    const alefCount = [...f].filter((ch) => ch === "ا").length;
    if (alefCount === 1) {
      out.add(f.replace(/ا/g, "أ"));
      out.add(f.replace(/ا/g, "إ"));
    } else if (alefCount >= 2) {
      const first = f.indexOf("ا");
      out.add(f.slice(0, first) + "أ" + f.slice(first + 1));
      out.add(f.slice(0, first) + "إ" + f.slice(first + 1));
    }
  }
  return [...out].filter(Boolean).slice(0, Math.max(1, max));
}

/**
 * One token's PostgREST condition: Latin tokens AND against `name` (the
 * trigram-indexed historical law, unchanged); Arabic tokens OR across
 * `name` + `aliases` × the token's orthographic VARIANTS (the alias column
 * carries the pack's Arabic names; the variants are the query-side law
 * above) — in the FUNCTION form `or(...)` (this Supabase PostgREST build
 * REJECTS `or=(...)` nested inside `and=(...)`: PGRST100 — the form was
 * measured live 2026-12-09; `or(...)` parses and serves). An Arabic token
 * with no expandable shape keeps the exact historical predicate.
 */
export function catalogTokenPredicatePart(t: string, maxVariants = 5): string {
  if (tokenHasArabicScript(t)) {
    const variants = arabicTokenVariants(t, maxVariants);
    const parts = variants.flatMap((v) => [
      `name.ilike.*${v}*`,
      `aliases.ilike.*${v}*`,
    ]);
    return `or(${parts.join(",")})`;
  }
  return `name.ilike.*${t}*`;
}

/**
 * The WHOLE query's ANDed token predicates under a SHARED variant budget
 * (FOODS-LIBRARY-VISIBILITY 2026-12-10). The route validates q ≤ 100
 * chars; a pathological all-Arabic 100-char query could otherwise expand
 * into a ~10KB URL that the PostgREST gateway refuses (414 → the honest
 * 503 «تعذر الوصول» — right answer to the WRONG question). The budget
 * keeps the assembled predicate bounded: the first Arabic tokens spend the
 * budget (the ones a real query leads with), the rest fall back to their
 * as-typed form — recall for real queries, a bounded URL for junk.
 */
export const ARABIC_VARIANT_BUDGET = 18;

/** The ANDed per-token predicates with the shared variant budget applied. */
export function catalogQueryPredicates(tokens: string[]): string[] {
  const parts: string[] = [];
  let budget = ARABIC_VARIANT_BUDGET;
  for (const t of tokens) {
    if (tokenHasArabicScript(t)) {
      const max = Math.max(1, Math.min(5, budget));
      const spent = arabicTokenVariants(t, max).length - 1;
      budget = Math.max(0, budget - spent);
      parts.push(catalogTokenPredicatePart(t, max));
    } else {
      parts.push(catalogTokenPredicatePart(t));
    }
  }
  return parts;
}

/** A catalog id is `[namespace]:[legacy-id]` (the F3-а contract: eg:/usda:/
 * off:/cnf:/staple:/alkemos:/curated: …). The validator is the ONLY gate
 * the detail pages trust — anything else is an honest 404, never a
 * wildcard scan. */
export function isValidCatalogId(id: string): boolean {
  return (
    typeof id === "string" &&
    id.length > 0 &&
    id.length <= 200 &&
    /^[a-z][a-z0-9_]{0,31}:[A-Za-z0-9._-]{1,160}$/.test(id)
  );
}

/** The detail-page read's public shape: a catalog row plus the display-only
 * fields (the raw source code · the Arabic-name aliases · category · region). */
export type CatalogFoodDetail = CatalogFoodRow & {
  sourceCode?: string;
  region?: string | null;
  category?: string | null;
  aliases?: string[];
};

/** One catalog row by its stable id — the same public anon lens (RLS public
 * read, migration 0123) the search halves use, plus the display-only
 * columns. Silent-fail: null on env missing / network / non-2xx / bad id
 * (the detail page renders an honest 404, never an empty 200). */
export async function getCatalogFoodById(
  id: string,
  timeoutMs = 4000,
): Promise<CatalogFoodDetail | null> {
  if (!isValidCatalogId(id)) return null;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
  if (!url || !anonKey || !url.startsWith("http")) return null;
  try {
    const res = await fetch(
      `${url}/rest/v1/food_catalog?select=${CATALOG_SELECT},region,category,aliases&id=eq.${encodeURIComponent(id)}&limit=1`,
      {
        signal: AbortSignal.timeout(timeoutMs),
        headers: {
          apikey: anonKey,
          Authorization: `Bearer ${anonKey}`,
          Accept: "application/json",
        },
      },
    );
    if (!res.ok) return null;
    const body: unknown = await res.json();
    if (!Array.isArray(body) || body.length === 0) return null;
    const dbRow = body[0] as CatalogDbRow;
    const mapped = mapCatalogRow(dbRow);
    if (!mapped) return null;
    const detail = mapped as CatalogFoodDetail;
    detail.sourceCode = typeof dbRow.source === "string" ? dbRow.source : undefined;
    detail.region = typeof dbRow.region === "string" ? dbRow.region : null;
    detail.category = typeof dbRow.category === "string" ? dbRow.category : null;
    if (typeof dbRow.aliases === "string" && dbRow.aliases.trim().length > 0) {
      detail.aliases = dbRow.aliases.split(" | ").filter(Boolean);
    }
    return detail;
  } catch {
    return null; // silent-fail law — the page renders an honest 404
  }
}

// ────────────────────────────────────────────────────────────────────────────
// A. searchFoodCatalog — the PostgREST read path
// ────────────────────────────────────────────────────────────────────────────

/** The catalog columns this module reads (a SUBSET of the 21-column F3-a
 * contract — everything the response mapping + dedup channels need).
 * FOODS-LIBRARY-COMPLETION (2026-12-09): fiber joined the SELECT — the
 * per-100g rows document it, the diary freeze supports it, and the detail
 * pages surface it (additive field, zero contract break). */
const CATALOG_SELECT = [
  "id",
  "barcode",
  "source",
  "accuracy_tier",
  "name",
  "brand",
  "basis",
  "serving_size",
  "serving_unit",
  "serving_weight_grams",
  "calories",
  "protein",
  "carbs",
  "fat",
  "fiber",
  "micronutrients_json",
  "serving_options_json",
  "search_rank",
].join(",");

/** A raw PostgREST row of food_catalog (the subset we select). */
type CatalogDbRow = {
  id: string;
  barcode: string | null;
  source: string;
  accuracy_tier: number;
  name: string;
  brand: string | null;
  basis: string;
  serving_size: number;
  serving_unit: string;
  serving_weight_grams: number | null;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number | null;
  micronutrients_json: string;
  serving_options_json: string;
  search_rank: number;
  // present on the detail/browse reads (not the CATALOG_SELECT contract)
  region?: string | null;
  category?: string | null;
  aliases?: string | null;
};

export type SearchFoodCatalogOptions = {
  /** max rows to return (the route passes its page limit). */
  limit?: number;
  /** total wall-clock budget for the catalog half. */
  timeoutMs?: number;
};

/**
 * Search the open food catalog through PostgREST (the public anon path —
 * RLS public read, migration 0123) with the trigram GIN index on name.
 *
 * Matching law: every raw token (≥2 chars, stop-worded) must appear as a
 * substring of the name, in any order — the same order-free token law as
 * the local half, executed DB-side as ANDed ILIKEs (each one trigram-
 * indexed). Queries with NO token of at least 3 trigram-effective
 * characters are skipped entirely (a 1-2 char pattern cannot use the
 * trigram index and only adds noise) — returns [] in that case.
 *
 * Ordering (the layer's internal rank): accuracy_tier asc → search_rank
 * desc → name asc (deterministic for the canaries).
 *
 * Silent-fail contract: env missing / network error / timeout / non-2xx /
 * malformed body → [] (the unified route never fails because of this half).
 */
export async function searchFoodCatalog(
  q: string,
  opts: SearchFoodCatalogOptions = {},
): Promise<CatalogFoodRow[]> {
  const limit = Math.min(30, Math.max(1, opts.limit ?? 10));
  const timeoutMs = opts.timeoutMs ?? 4000;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
  if (!url || !anonKey || !url.startsWith("http")) return [];

  const tokens = rawQueryTokens(q);
  // The trigram gate: at least one token long enough to extract a trigram.
  if (!tokens.some((t) => t.length >= 3)) return [];

  // FOODS-LIBRARY-COMPLETION (2026-12-09) — the Arabic half: Arabic-script
  // tokens also match the curated pack rows' `aliases` column (the Egypt/Arab
  // pack family lands its Arabic names there). Zero recall is lost by scoping
  // to the curated sources — no other row carries an Arabic alias — and the
  // scan stays bounded (a few hundred curated rows, never a full-table
  // ILIKE). The pure-Latin path below is byte-identical to the historical law.
  const hasArabic = tokens.some(tokenHasArabicScript);

  const params = new URLSearchParams();
  params.set("select", CATALOG_SELECT);
  if (hasArabic) {
    params.set(
      "source",
      `in.(${ARABIC_ALIAS_SOURCE_VALUES.map((v) => `"${v}"`).join(",")})`,
    );
    params.set(
      "and",
      "(" + catalogQueryPredicates(tokens).join(",") + ")",
    );
  } else if (tokens.length === 1) {
    params.set("name", `ilike.*${tokens[0]}*`);
  } else {
    params.set(
      "and",
      "(" + tokens.map((t) => `name.ilike.*${t}*`).join(",") + ")",
    );
  }
  params.set("order", "accuracy_tier.asc,search_rank.desc,name.asc");
  params.set("limit", String(limit));

  try {
    const res = await fetch(`${url}/rest/v1/food_catalog?${params.toString()}`, {
      signal: AbortSignal.timeout(timeoutMs),
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${anonKey}`,
        Accept: "application/json",
      },
    });
    if (!res.ok) return [];
    const body: unknown = await res.json();
    if (!Array.isArray(body)) return [];
    const rows: CatalogFoodRow[] = [];
    for (const raw of body) {
      const mapped = mapCatalogRow(raw as CatalogDbRow);
      if (mapped) rows.push(mapped);
    }
    return rows;
  } catch {
    // silent-fail law (the OFF half's contract): the catalog half NEVER
    // fails the unified response — the library results always come through.
    return [];
  }
}

// ────────────────────────────────────────────────────────────────────────────
// A2. browseFoodCatalog — the PAGINATED + FILTERED public read path
//     (FEATURE-DISCOVERY 2026-12-05: the open catalog becomes browsable
//     from the Food Library page itself — /api/catalog-foods is its route)
// ────────────────────────────────────────────────────────────────────────────

/** One browse row — a CatalogFoodRow plus the additive browse fields
 * (the category badge + the raw source code for the group badge). */
export type CatalogBrowseRow = CatalogFoodRow & {
  category?: string | null;
  sourceCode?: string;
  /** FOODS-LIBRARY-COMPLETION (2026-12-09) — display-only: the row's
   * aliases, split from the ' | '-joined column (the Egypt/Arab pack's
   * Arabic name rides first). Present only when the row carries any. */
  aliases?: string[];
};

export type BrowseFoodCatalogOptions = {
  /** free-text query (same token law as searchFoodCatalog; empty = browse). */
  q?: string;
  /** 1-based page number. */
  page?: number;
  /** page size (1..50 — the route caps it). */
  limit?: number;
  /** filter: the source GROUP id (usda|off|cnf|curated) — resolved to the
   * exact `source` values via the client-safe CATALOG_SOURCE_GROUPS law
   * (foods-shared.ts). Invalid ids are ignored (honest all-rows answer,
   * never an error). */
  sourceGroup?: string;
  /** filter: accuracy tier 1..4. Out-of-range values are ignored. */
  tier?: number;
  /** filter: exact category string (the DB taxonomy value). */
  category?: string;
  /** skip Prefer:count=exact (pages ≥2 of an infinite scroll — the client
   * already holds the total; the count is the expensive half of the query
   * for wide filters). When skipped, `total` comes back null. */
  withCount?: boolean;
};

export type BrowseFoodCatalogResult = {
  rows: CatalogBrowseRow[];
  /** the EXACT matching total (Prefer:count=exact), or null when the
   * caller skipped the count (pages ≥2). */
  total: number | null;
  /** the caller's resolved 1-based page. */
  page: number;
  limit: number;
  hasMore: boolean;
  /** honest failure flag: true when the catalog half could not be read
   * (env missing / network / timeout / non-2xx) — the route surfaces a
   * 503 instead of an empty page that would read as "no results". */
  failed: boolean;
};

/**
 * Browse/search the open catalog PAGINATED — the Food Library's catalog
 * tab read path. The SAME laws as searchFoodCatalog (token matching with
 * the trigram gate · accuracy_tier asc → search_rank desc → name asc ·
 * silent env guard) plus:
 *
 *   - pagination: limit/offset against a 1-based `page`;
 *   - filters: source group (in.cs over the group's exact values) ·
 *     accuracy tier · exact category;
 *   - exact total via Prefer:count=exact — SKIPPED on the unfiltered
 *     first page (the full-table count measured ~2.9s; the pinned
 *     CATALOG_TOTAL_ROWS constant is the honest same number) and on
 *     pages ≥2 (the client already holds the total).
 *
 * Rows unscaleable by mapCatalogRow's basis guard are skipped — a page
 * may return fewer than `limit` USABLE rows while hasMore stays honest:
 * the continuation decision rides the RAW row count received and the
 * matching total (FEATURE-DISCOVERY-REPAIR 2026-12-05), so a dropped
 * row never ends the scroll one page early. The measured import carries
 * ZERO such rows.
 */
export async function browseFoodCatalog(
  opts: BrowseFoodCatalogOptions = {},
): Promise<BrowseFoodCatalogResult> {
  const limit = Math.min(50, Math.max(1, Math.floor(opts.limit ?? 20)));
  const page = Math.max(1, Math.floor(opts.page ?? 1));
  const offset = (page - 1) * limit;
  const timeoutMs = 6000;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";
  const empty: BrowseFoodCatalogResult = {
    rows: [],
    total: null,
    page,
    limit,
    hasMore: false,
    failed: false,
  };
  if (!url || !anonKey || !url.startsWith("http")) {
    return { ...empty, failed: true };
  }

  // Filters → the exact DB predicates (invalid ids are IGNORED, not fatal).
  // FOODS-LIBRARY-VISIBILITY (2026-12-10): the dedicated Egypt/Arab tab's
  // group (EGYPT_ARAB_LIBRARY) resolves BESIDE the catalog tab's four
  // filter groups — the same "invalid ids are ignored" law applies.
  const sourceGroup = [ ...CATALOG_SOURCE_GROUPS, EGYPT_ARAB_LIBRARY ].find(
    (g) => g.id === opts.sourceGroup,
  );
  const tier =
    opts.tier !== undefined && [1, 2, 3, 4].includes(Number(opts.tier))
      ? Number(opts.tier)
      : undefined;
  const category =
    typeof opts.category === "string" && opts.category.length > 0 && opts.category.length <= 120
      ? opts.category
      : undefined;

  // The query tokens (empty q = pure browse).
  const q = typeof opts.q === "string" ? opts.q : "";
  const tokens = q ? rawQueryTokens(q) : [];
  const hasQuery = tokens.some((t) => t.length >= 3);
  // The trigram gate: a query with NO trigram-effective token matches
  // NOTHING in the catalog (same law as searchFoodCatalog) — the honest
  // empty answer, never a full-table scan.
  if (q && !hasQuery) {
    return { ...empty, total: opts.withCount === false ? null : 0 };
  }

  // FOODS-LIBRARY-COMPLETION (2026-12-09) + FOODS-LIBRARY-VISIBILITY
  // (2026-12-10): the Arabic-script half — the same shared token law as
  // searchFoodCatalog. Arabic aliases live ONLY on the curated pack rows,
  // so an Arabic query under a source group OUTSIDE the Arabic-capable
  // subset is honestly empty (never a scan) — while a group INSIDE the
  // subset (the "curated" filter pill AND the dedicated "egypt-arab"
  // tab, whose single source value carries the pack's Arabic names)
  // searches normally. Pure-Latin queries keep the historical predicate.
  const hasArabic = tokens.some(tokenHasArabicScript);
  if (
    hasArabic &&
    sourceGroup &&
    !sourceGroup.values.every((v) => ARABIC_ALIAS_SOURCE_VALUES.includes(v))
  ) {
    return { ...empty, total: opts.withCount === false ? null : 0 };
  }

  const andParts: string[] = [];
  if (hasQuery) {
    andParts.push(...catalogQueryPredicates(tokens));
  }
  if (tier !== undefined) andParts.push(`accuracy_tier.eq.${tier}`);
  if (category !== undefined) andParts.push(`category.eq.${category}`);

  const params = new URLSearchParams();
  params.set("select", CATALOG_SELECT + ",category,aliases");
  if (sourceGroup) {
    params.set("source", `in.(${sourceGroup.values.map((v) => `"${v}"`).join(",")})`);
  } else if (hasArabic) {
    params.set(
      "source",
      `in.(${ARABIC_ALIAS_SOURCE_VALUES.map((v) => `"${v}"`).join(",")})`,
    );
  }
  if (andParts.length > 0) params.set("and", `(${andParts.join(",")})`);
  params.set("order", "accuracy_tier.asc,search_rank.desc,name.asc");
  params.set("limit", String(limit));
  params.set("offset", String(offset));

  // The count: only when asked for (the route asks on page 1 of a fresh
  // search/filter, or when the client needs it) — never on the unfiltered
  // first page (the pinned constant covers it) nor blindly on scroll pages.
  const wantCount = opts.withCount !== false && !(page === 1 && !hasQuery && !sourceGroup && tier === undefined && category === undefined);

  try {
    const res = await fetch(`${url}/rest/v1/food_catalog?${params.toString()}`, {
      signal: AbortSignal.timeout(timeoutMs),
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${anonKey}`,
        Accept: "application/json",
        ...(wantCount ? { Prefer: "count=exact" } : {}),
      },
    });
    // CATALOG-PAGINATION (2026-12-10): a 416 with Prefer:count=exact is
    // PostgREST's "requested range beyond the result set" — NOT a
    // failure. The exact total rides the response's content-range
    // (*/N), so the honest answer is zero rows for THIS range + the
    // known total, and the UI folds an out-of-range page link back to
    // the last honest page (never «تعذر الوصول», never «لا نتائج»).
    if (res.status === 416 && wantCount) {
      const cr = res.headers.get("content-range") || "";
      const m416 = /\/(\d+)$/.exec(cr);
      return {
        rows: [],
        total: m416 ? Number(m416[1]) : null,
        page,
        limit,
        hasMore: false,
        failed: false,
      };
    }
    if (!res.ok) return { ...empty, failed: true };
    const body: unknown = await res.json();
    if (!Array.isArray(body)) return { ...empty, failed: true };

    let total: number | null = null;
    if (wantCount) {
      const cr = res.headers.get("content-range") || "";
      const m = /\/(\d+)$/.exec(cr);
      if (m) total = Number(m[1]);
    }

    const rows: CatalogBrowseRow[] = [];
    for (const raw of body) {
      const mapped = mapCatalogRow(raw as CatalogDbRow);
      if (!mapped) continue;
      const browseRow = mapped as CatalogBrowseRow;
      const dbRow = raw as CatalogDbRow & { category?: string | null };
      browseRow.category = dbRow.category ?? null;
      browseRow.sourceCode = typeof dbRow.source === "string" ? dbRow.source : undefined;
      // FOODS-LIBRARY-COMPLETION (2026-12-09): the Arabic-name aliases ride
      // along display-only (additive — the browse row shows the Arabic name
      // beside the Latin one; the unified-search rows stay untouched).
      if (typeof dbRow.aliases === "string" && dbRow.aliases.trim().length > 0) {
        browseRow.aliases = dbRow.aliases.split(" | ").filter(Boolean);
      }
      rows.push(browseRow);
    }
    // FEATURE-DISCOVERY-REPAIR (2026-12-05): the pagination decision rides
    // the RAW row count received from PostgREST and the matching total —
    // NEVER the post-mapping count. mapCatalogRow may DROP unscaleable
    // rows; a dropped row must not end the scroll one page early:
    //   - total known (count=exact): hasMore = offset + rawCount < total;
    //   - total skipped (pages ≥ 2): a FULL raw page (rawCount === limit)
    //     means more rows may follow — keep scrolling; a short RAW page
    //     is the honest end of the result set.
    const rawCount = body.length;
    return {
      rows,
      total,
      page,
      limit,
      hasMore: total !== null ? offset + rawCount < total : rawCount === limit,
      failed: false,
    };
  } catch {
    // Network/timeout/non-2xx: the honest failure flag — the route says
    // 503 so the UI can say «تعذر الاتصال» instead of «لا نتائج».
    return { ...empty, failed: true };
  }
}

/** Map one DB row to the public additive shape. `basis='serving'` rows are
 * scaled to per-100g via serving_weight_grams when it exists and SKIPPED
 * when it does not (the response contract is per-100g — an unscaled
 * per-serving row would lie). The measured import (0124-0132) carries ZERO
 * serving-basis rows; the guard protects future refreshes.
 *
 * TOOL-SERVING-TRUTH (2026-12-10): `defaultGrams` is set ONLY from the
 * row's OWN serving_weight_grams — never a 100 fallback for per-100g
 * rows. Exported additively (the parseMicros/parseServingOptions
 * additive-export precedent) so the anti-fabrication law is unit-tested
 * directly. */
export function mapCatalogRow(row: CatalogDbRow): CatalogFoodRow | null {
  if (!row || typeof row.name !== "string" || !row.name) return null;
  let calories = Number(row.calories);
  let protein = Number(row.protein);
  let carbs = Number(row.carbs);
  let fat = Number(row.fat);
  let fiber = Number(row.fiber);
  if (row.basis === "serving") {
    const w = Number(row.serving_weight_grams);
    if (!Number.isFinite(w) || w <= 0) return null; // unscaleable — skip honestly
    calories = (calories / w) * 100;
    protein = (protein / w) * 100;
    carbs = (carbs / w) * 100;
    fat = (fat / w) * 100;
    fiber = (fiber / w) * 100;
  }
  const round1 = (x: number) => Math.round(x * 10) / 10;
  const out: CatalogFoodRow = {
    name: row.name,
    source: "catalog",
    per100g: {
      calories: Math.round(calories),
      protein: round1(protein),
      carbs: round1(carbs),
      fat: round1(fat),
    },
  };
  // FOODS-LIBRARY-COMPLETION (2026-12-09): fiber rides along additively —
  // only when the row documents a finite value (absent means absent).
  if (Number.isFinite(fiber) && fiber > 0) out.fiber = round1(fiber);
  const barcode = normalizeBarcode(row.barcode);
  if (barcode) out.barcode = barcode;
  if (row.brand) out.brand = row.brand;
  if (typeof row.id === "string" && row.id) out.catalogId = row.id;
  if (Number.isFinite(row.accuracy_tier)) out.accuracyTier = row.accuracy_tier;
  // defaultGrams: the DOCUMENTED serving weight — serving_weight_grams
  // when the row carries one (any basis). TOOL-SERVING-TRUTH
  // (2026-12-10): there is NO 100 fallback for per-100g rows without a
  // serving weight — absence is absence; the tools must ask for the
  // quantity instead of receiving a fabricated "serving".
  const w = Number(row.serving_weight_grams);
  if (Number.isFinite(w) && w > 0) out.defaultGrams = Math.round(w);
  const micros = parseMicros(row.micronutrients_json);
  if (micros) out.micros = micros;
  const servingOptions = parseServingOptions(row.serving_options_json);
  if (servingOptions) out.servingOptions = servingOptions;
  return out;
}

/** Parse micronutrients_json → a finite-number record ({} → null: omitted,
 * not an empty object — the additive law: absent means absent). Exported
 * since F4-أ (2026-11-29): the grounding-v2 enrichment bridge reuses this
 * single parser law for the catalog counterpart rows (additive export —
 * zero behavior change). */
export function parseMicros(json: string | null | undefined): Record<string, number> | null {
  if (!json) return null;
  try {
    const parsed: unknown = JSON.parse(json);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
    const out: Record<string, number> = {};
    let any = false;
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      const n = Number(v);
      if (Number.isFinite(n)) {
        out[k] = n;
        any = true;
      }
    }
    return any ? out : null;
  } catch {
    return null;
  }
}

/** Parse serving_options_json → the validated option array ([] → null).
 * Exported since F4-أ (2026-11-29) — same additive-export law as parseMicros. */
export function parseServingOptions(
  json: string | null | undefined,
): ServingOption[] | null {
  if (!json) return null;
  try {
    const parsed: unknown = JSON.parse(json);
    if (!Array.isArray(parsed) || parsed.length === 0) return null;
    const out: ServingOption[] = [];
    for (const o of parsed) {
      if (!o || typeof o !== "object") continue;
      const opt = o as Record<string, unknown>;
      const grams = Number(opt.grams);
      const amount = Number(opt.defaultAmount);
      if (
        typeof opt.id === "string" &&
        typeof opt.label === "string" &&
        Number.isFinite(grams) &&
        grams > 0
      ) {
        out.push({
          id: opt.id,
          label: opt.label,
          unit: typeof opt.unit === "string" ? opt.unit : "",
          grams,
          defaultAmount: Number.isFinite(amount) ? amount : 1,
        });
      }
    }
    return out.length > 0 ? out : null;
  } catch {
    return null;
  }
}
