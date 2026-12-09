import { NextRequest, NextResponse } from "next/server";
import { FOODS } from "@/lib/foods";
import { searchQuerySchema, barcodeQuerySchema } from "@/lib/validation/schemas";
// KETO-LAW 2026-10-25: the manual-edit drawer (التبديل اليدوي) ranks
// keto-safe rows first when the OWNING plan is keto (?diet=keto) — the
// same constraint law the generation/swap gates use, imported from the
// PURE gate module (zero imports — no bundle concern).
import { checkItemConstraints } from "@/lib/plan-ai-validation";
// F1-أ (openCalory review Wave 1 item 3 — owner order 2026-11-29): the
// unified search's catalog layer + the four-channel dedup engine. The
// shared normalizer now lives THERE (single copy on the route side).
import {
  nameTokens,
  normalizeFoodText,
  normalizeBarcode,
  searchFoodCatalog,
  dedupeExternalRows,
  dedupShapeOf,
  getLocalFoodIndex,
  lookupBarcodeAlias,
  lookupCatalogBarcode,
} from "@/lib/food-catalog-search";

/**
 * GET /api/food-search?q=chicken+breast[&lang=ar|en][&limit=10][&offset=0]
 *
 * Unified food search combining:
 *   1. Our local food database (FOODS array — hand-curated + USDA import)
 *   2. The open food catalog (food_catalog — F1-أ, 2026-11-29: 147,739
 *      ODbL rows via PostgREST, public-read RLS, trigram-indexed names)
 *   3. Open Food Facts (for commercial products with images)
 *
 * LAYER ORDER (F1-أ criterion 3): local library (1) → catalog (2) → OFF
 * live (4) — the library wins any duplicate (the review's §3.3 bridge
 * law), the catalog's own rows are pre-deduplicated by the F3-a build,
 * and OFF rows colliding with either layer are dropped by the four-
 * channel engine (barcode / canonical key / Jaccard+macros / tier
 * ladder — src/lib/food-catalog-search.ts). External layers ride the
 * FIRST page only (offset=0), like OFF always has: offset pages are a
 * LOCAL-library concern (external rows would repeat on every page).
 *
 * The response contract is UNCHANGED for every existing consumer
 * (criterion 1 — the canaries pin it): the envelope keeps
 * results/count/localCount/offCount/totalLocal/nextOffset and gains the
 * ADDITIVE catalogCount; local rows keep their exact shape; catalog rows
 * carry the same core shape (name/source/per100g) plus ADDITIVE optional
 * fields (barcode/micros/servingOptions/brand/catalogId/accuracyTier/
 * defaultGrams); OFF rows additionally carry barcode. A Server-Timing
 * header decomposes the wall clock (local/catalog/off/total) so the
 * p95 criterion stays measurable in production (criterion 2).
 *
 * F1-ج (Wave 1 item 4 — owner order 2026-11-29 «تحصين OFF الحي»): the
 * live OFF half is HARDENED. A strict CLOSED 2.5s window (ONE
 * AbortController over connect + headers + body parse, cleared in
 * finally — zero pending timers) replaces the historical loose 8s
 * (which owned the whole p95/p99 tail: F1-أ closure §5 measured
 * external p95=651ms vs local p95=79ms, all of it OFF); and a FAILED
 * OFF (transport error / non-2xx / the deadline — never an honest
 * empty 200) lets the catalog stand in for it: the catalog's kept cap
 * widens from the page limit to the full over-fetched budget, plus one
 * bounded compensating fetch when the first budget was the binding
 * constraint. OFF failure can never lose LOCAL results (they never
 * depended on OFF) and can never hang the response past the window.
 * Server-Timing gains the additive `off` and `fallback` metrics.
 *
 * LANG PARAM (FOOD-ARABIZATION Phase 0, 2026-09-19): ?lang=ar returns the
 * local row's `nameAr` (real MSA Arabic for the curated 80 + the 481-slug
 * SEO_FOOD_BAND pilot) — anything else, INCLUDING the default (no param),
 * keeps the historical `nameEn` contract. Matching is UNCHANGED: it
 * already searches BOTH nameAr and nameEn (lines below), so Arabic queries
 * now reach the translated band. Pinned by food-search-lang.test.ts.
 * Consumers: meal-planner FoodSearchInput (lang from useI18n) +
 * CoachClientView auto-calc. External names (catalog/OFF) are out of
 * scope for the language law (external dataset names, not our data) —
 * the catalog is ~99.99% Latin-script by the measured import.
 *
 * BUG HISTORY (Phase 99, 2026-09-02): commit 00d6dfa ("remove source
 * names") find-replaced the REAL domain world.openfoodfacts.org into the
 * nonexistent world.product-database.org — DNS fails instantly (HTTP 000)
 * and the external half of this search died SILENTLY. Restored 2026-09-02.
 *
 * FOOD-LIBRARY-COMPLETENESS 2026-10-25 (owner order item 7 — «تأكد من
 * إتاحة مكتبة الأطعمة الكاملة… وحدد سبب غياب الأصناف المعروفة»):
 * the measured gaps on the LIVE endpoint, all in the LOCAL half:
 *   (a) «ارز» (typed without hamza) returned 0 rows while «أرز أبيض»
 *       exists — raw substring matching with ZERO Arabic normalization;
 *   (b) «صدور دجاج» returned exactly 1 row (the exact-name one) while
 *       «صدر دجاج مشوي…» etc. never surface — substring requires the
 *       query as a CONTIGUOUS ordered substring of the name;
 *   (c) "chicken" surfaced 5 «Babyfood…» USDA rows in the top 10 —
 *       array-order ranking, no relevance model.
 * The fix (local half only, OFF untouched):
 *   - Arabic-aware normalization on BOTH sides (hamza/alef shapes, ya,
 *     ta-marbuta, diacritics, tatweel, punctuation, the definite article)
 *     — «ارز» now reaches «أرز أبيض (مطبوخ)»;
 *   - TOKEN matching: every query word must appear in the normalized
 *     name, in ANY order («دجاج صدور» reaches the same rows);
 *   - relevance ranking: exact > starts-with > all-tokens > substring,
 *     with noise rows (Babyfood/Infant formula) demoted, not hidden;
 *   - pagination: ?limit (1..30, default 10) + ?offset + totalLocal so
 *     the combobox can progressive-load the FULL library, page by page.
 */

type SearchResult = {
  name: string;
  source: "local" | "catalog" | "openfoodfacts";
  slug?: string;
  url?: string;
  per100g: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  };
  image?: string;
  brand?: string;
  /** F1-أ (additive): the normalized EAN-13 for catalog/OFF rows that
   * carry one (the dedup engine's channel 1; consumers may ignore it). */
  barcode?: string;
  /** F1-أ (additive — catalog rows only): parsed micronutrients record
   * (e.g. { sodiumMg: 400 }) when the row carries one. */
  micros?: Record<string, number>;
  /** F1-أ (additive — catalog rows only): parsed serving options
   * (cup/spoon/portion — the F1-ب contract) when present. */
  servingOptions?: Array<{
    id: string;
    label: string;
    unit: string;
    grams: number;
    defaultAmount: number;
  }>;
  /** F1-أ (additive — catalog rows only): the catalog row id. */
  catalogId?: string;
  /** F1-أ (additive — catalog rows only): 1 curated · 2 foundation/survey
   * · 3 sr-legacy/cnf · 4 crowd data. */
  accuracyTier?: number;
  /** KETO-LAW 2026-10-25: present only under ?diet=keto — false = this row
   * breaches the keto limits at a reference 150g portion (the drawer
   * badges it «غير كيتو» and the ranking sinks it). */
  ketoOk?: boolean;
  /** F2-ب (additive — barcode mode, OFF rows only): the product's macros
   * are INCOMPLETE (at least one of the four per-100g values missing on
   * the source product) — the client routes the row into the HITL mini
   * completion interface before logging (criterion 4) and tags the
   * accuracy tier honestly (crowd data = 4). */
  needsCompletion?: boolean;
  /** PLAN-EDIT-2026-10-24 (owner order — coach plan-editor autocomplete):
   * the LOCAL row's default serving size (grams + Arabic/English label)
   * so the editor can prefill "150 جرام" on pick. Open Food Facts rows
   * carry no serving — the compose form leaves the amount to the member
   * (the honest ask; TOOL-SERVING-TRUTH 2026-12-10). Additive + optional:
   * the historical contract is unchanged. F1-أ: catalog rows carry a
   * plain defaultGrams (the row's DOCUMENTED serving weight — set only
   * from serving_weight_grams, never a 100 fallback; TOOL-SERVING-TRUTH
   * 2026-12-10) when applicable. */
  defaultGrams?: number;
  servingAr?: string;
  servingEn?: string;
};

/** The OFF half's outcome (F1-ج). "ok" = a 2xx answer — including an
 * HONEST empty one (0 products is a legitimate "not found", never the
 * fallback's trigger); "failed" = transport error / non-2xx / the closed
 * deadline — the catalog fallback's trigger. durMs feeds the additive
 * Server-Timing `off` metric (the hardening's live measurement face). */
type OffHalfResult = {
  status: "ok" | "failed";
  rows: SearchResult[];
  durMs: number;
};

/** Shape of an Open Food Facts product row that this endpoint consumes. */
type OffProduct = {
  product_name?: string | null;
  code?: string | null;
  brands?: string | null;
  image_front_small_url?: string | null;
  nutriments?: Record<string, number> | null;
};

/**
 * F2-ب — the OFF PRODUCT rung of the barcode ladder: one product by
 * barcode (`/api/v2/product/{code}.json`), through the SAME hardened
 * closed window + UA policy as the search half (the F1-ج law — ONE
 * AbortController over connect+headers+body, cleared in finally).
 *
 * An OFF product with INCOMPLETE macros is still returned, flagged
 * `needsCompletion` (acceptance criterion 4: «منتج OFF ببيانات ناقصة →
 * إكمال يدوي بواجهة HITL مصغرة + وسم طبقة الدقة») — the member
 * completes the values through the client's HITL interface before
 * logging; the row carries accuracyTier 4 (crowd data — the honest
 * tier tag). COMPLETE = all four per-100g macro keys explicitly
 * present on the product (an explicit 0 is a claim, a missing key is
 * a gap — the key-presence law).
 *
 * Silent-fail: not found (status 0) / non-2xx / transport / deadline →
 * { row: null } — the ladder is exhausted and the honest answer is an
 * empty result (the client then offers the custom-food creation).
 */
async function fetchOffProduct(
  barcode: string,
): Promise<{ row: SearchResult | null; durMs: number }> {
  const offUrl = `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(
    barcode,
  )}.json?fields=product_name,brands,nutriments,image_front_small_url,code`;
  const startedAt = performance.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), OFF_TIMEOUT_MS);
  try {
    const offRes = await fetch(offUrl, {
      signal: controller.signal,
      headers: {
        // OFF bot-shield policy — pinned VERBATIM (the F1-ج canary law).
        "User-Agent": "Alkemos/1.0 (https://alkemos.com; contact via site support)",
        Accept: "application/json",
      },
    });
    if (!offRes.ok) return { row: null, durMs: performance.now() - startedAt };
    const offData = await offRes.json();
    const product: OffProduct | null = offData?.product ?? null;
    // v2 contract: status 1 + product = found; anything else = not found.
    if (offData?.status !== 1 || !product) {
      return { row: null, durMs: performance.now() - startedAt };
    }
    const n = product.nutriments || {};
    const has = (k: string) => Number.isFinite(Number(n[k]));
    const complete =
      has("energy-kcal_100g") &&
      has("proteins_100g") &&
      has("carbohydrates_100g") &&
      has("fat_100g");
    const row: SearchResult = {
      name: product.product_name || product.code || "Unknown",
      source: "openfoodfacts" as const,
      brand: product.brands || undefined,
      image: product.image_front_small_url || undefined,
      per100g: {
        calories: Math.round(n["energy-kcal_100g"] || 0),
        protein: Math.round((n["proteins_100g"] || 0) * 10) / 10,
        carbs: Math.round((n["carbohydrates_100g"] || 0) * 10) / 10,
        fat: Math.round((n["fat_100g"] || 0) * 10) / 10,
      },
      barcode,
      accuracyTier: 4,
      needsCompletion: !complete,
    };
    return { row, durMs: performance.now() - startedAt };
  } catch {
    return { row: null, durMs: performance.now() - startedAt };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * F2-ب — BARCODE MODE. `?barcode=` REPLACES the text query (the two
 * modes are mutually exclusive; the param wins when both are present).
 *
 * The resolution ladder (a barcode identifies ONE product — at most one
 * row is ever returned; the tier ladder of the review §3.1 decides the
 * winner, no dedup engine needed):
 *
 *   rung 1 — the library-merge barcode map (0136 kind='barcode', 50
 *            rows): the barcode routes to an alkemos:<slug> LIBRARY
 *            winner — tier 0 wins any grouping (§3.3), so this rung is
 *            checked FIRST. Falls through silently when the slug does
 *            not resolve (impossible per 0136's dangling check, guarded
 *            anyway).
 *   rung 2 — the catalog's own barcode row (partial UNIQUE index,
 *            0123) — mapped by the SAME mapCatalogRow law as a text
 *            search row.
 *   rung 3 — live Open Food Facts product fetch (the hardened window +
 *            UA policy above); incomplete macros flag the row for the
 *            client's HITL completion (criterion 4).
 *
 * Rungs 1+2 are two bounded PostgREST reads run IN PARALLEL; rung 3
 * fires only when both miss. The member's OWN custom foods (food_custom,
 * 0137) are RLS-private to him — the CLIENT checks them before calling
 * this route (the anon channel can never read member rows, by design).
 *
 * Server-Timing decomposes the ladder: catalog (the parallel PostgREST
 * rungs) / off (rung 3, when it ran) / total — the same measurement
 * surface as the text mode.
 */
async function handleBarcodeLookup(
  barcodeRaw: string,
  lang: "ar" | "en",
  t0: number,
): Promise<NextResponse> {
  // Criterion 2 — the server-side format check: 8-14 digits, digits
  // only. Anything else is an honest 400, never a lookup key.
  const bParsed = barcodeQuerySchema.safeParse(barcodeRaw);
  if (!bParsed.success) {
    return NextResponse.json(
      { error: "Invalid barcode — 8 to 14 digits" },
      { status: 400 },
    );
  }
  // Criterion 1 — the shared normalizeBarcode law: UPC-A (≤12 digits)
  // zero-padded to EAN-13 BEFORE every rung looks (the source's exact
  // normalization, the dedup engine's channel-1 law).
  const barcode = normalizeBarcode(bParsed.data);
  if (!barcode) {
    // Unreachable after the schema (same law twice — belt and braces).
    return NextResponse.json(
      { error: "Invalid barcode — 8 to 14 digits" },
      { status: 400 },
    );
  }

  // Rungs 1+2 in parallel (both bounded, both silent-fail).
  const [aliases, catalogRow] = await Promise.all([
    lookupBarcodeAlias(barcode).catch(() => []),
    lookupCatalogBarcode(barcode).catch(() => null),
  ]);
  const tPostgrest = performance.now();

  let row: SearchResult | null = null;
  let offDurMs: number | null = null;
  let offRan = false;

  // Rung 1 — the library winner (tier 0 beats the catalog row the same
  // barcode also exists on — the merge law).
  const aliasHit = aliases.find((a) => a.canonical_id.startsWith("alkemos:"));
  if (aliasHit) {
    const slug = aliasHit.canonical_id.slice("alkemos:".length);
    const food = FOODS.find((f) => f.slug === slug);
    if (food) {
      row = {
        name: lang === "ar" ? food.nameAr : food.nameEn,
        source: "local" as const,
        slug: food.slug,
        url: `/foods/${food.slug}`,
        per100g: food.per100g,
        defaultGrams: food.defaultGrams,
        servingAr: food.defaultServingAr,
        servingEn: food.defaultServingEn,
        barcode,
      };
    }
  }

  // Rung 2 — the catalog's own row (mapped by the shared law).
  if (!row && catalogRow) {
    row = {
      name: catalogRow.name,
      source: "catalog" as const,
      per100g: catalogRow.per100g,
      barcode,
      ...(catalogRow.brand ? { brand: catalogRow.brand } : {}),
      ...(catalogRow.micros ? { micros: catalogRow.micros } : {}),
      ...(catalogRow.servingOptions ? { servingOptions: catalogRow.servingOptions } : {}),
      ...(catalogRow.catalogId ? { catalogId: catalogRow.catalogId } : {}),
      ...(catalogRow.accuracyTier !== undefined ? { accuracyTier: catalogRow.accuracyTier } : {}),
      ...(catalogRow.defaultGrams !== undefined ? { defaultGrams: catalogRow.defaultGrams } : {}),
    };
  }

  // Rung 3 — live OFF (only when both PostgREST rungs missed).
  if (!row) {
    offRan = true;
    const off = await fetchOffProduct(barcode);
    offDurMs = off.durMs;
    row = off.row;
  }

  const tEnd = performance.now();
  const results = row ? [row] : [];
  const timingParts = [
    `catalog;dur=${Math.round(tPostgrest - t0)}`,
  ];
  if (offRan) timingParts.push(`off;dur=${Math.round(offDurMs ?? 0)}`);
  timingParts.push(`total;dur=${Math.round(tEnd - t0)}`);

  return NextResponse.json(
    {
      results,
      count: results.length,
      localCount: row?.source === "local" ? 1 : 0,
      catalogCount: row?.source === "catalog" ? 1 : 0,
      offCount: row?.source === "openfoodfacts" ? 1 : 0,
      totalLocal: row?.source === "local" ? 1 : 0,
      nextOffset: null,
      // additive — the NORMALIZED EAN-13 actually searched (the client
      // shows/saves this, never its raw UPC-A form).
      barcode,
    },
    { headers: { "Server-Timing": timingParts.join(", ") } },
  );
}

/**
 * F2-ب — the OFF PRODUCT rung: see fetchOffProduct above (the barcode
 * ladder's rung 3). The functions below are the TEXT-MODE halves —
 * untouched by this frame (the canary law: byte-identical behavior).
 */

/** Relevance score for one normalized name against the query tokens.
 * Higher wins: exact (100) > starts-with (80) > all tokens anywhere (60)
 * > contiguous substring on either raw field (40). Noise rows (baby food /
 * infant formula — never what a coach adds to a client plan) demote by
 * 100 points AFTER the band score, so they only surface when nothing
 * else matches. */
function scoreName(
  nameArNorm: string,
  nameEnNorm: string,
  tokens: string[],
  rawQ: string,
  rawAr: string,
  rawEn: string,
): number {
  if (tokens.length === 0) return 0;
  const allIn = (name: string) => tokens.every((t) => name.includes(t));
  const anyIn = (name: string) => tokens.some((t) => name.includes(t));
  const both = nameArNorm + " " + nameEnNorm;
  let score = 0;
  if (nameArNorm === tokens.join(" ") || nameEnNorm === tokens.join(" ")) score = 100;
  else if (nameArNorm.startsWith(tokens.join(" ")) || nameEnNorm.startsWith(tokens.join(" "))) score = 80;
  else if (allIn(nameArNorm) || allIn(nameEnNorm) || (allIn(both) && tokens.length > 1)) score = 60;
  else if (rawAr.includes(rawQ) || rawEn.includes(rawQ)) score = 40;
  else if (anyIn(both)) score = 25;
  else return 0;
  // Noise rows (baby food / infant formula — never what a coach adds to a
  // client plan) sink to the BOTTOM of the ranking, never hidden: the
  // library-completeness law keeps every real row reachable, and a literal
  // «babyfood» query still finds its rows.
  if (/babyfood|baby food|infant formula|رضيع|أطفال|اطفال/.test(nameEnNorm + " " + nameArNorm)) {
    score = Math.min(score, 5);
  }
  return score;
}

/** KETO-LAW 2026-10-25 — is this library row keto-safe? The gate's own
 * tables (dairy law + forbidden tokens + the item carb ceiling) evaluated
 * at a REFERENCE 150g portion: a row that would breach the keto limits at
 * a typical serving carries ketoOk:false and sinks in the ranking. The
 * row stays VISIBLE and pickable — the coach keeps full override freedom
 * (default demotion, never a hidden row: the library-completeness law). */
function rowKetoOk(nameA: string, nameB: string, carbsPer100g: number): boolean {
  const macros = { carbs_g: Math.round((carbsPer100g || 0) * 1.5) };
  return (
    checkItemConstraints(nameA, macros, { dietType: "keto" }) === null &&
    checkItemConstraints(nameB, macros, { dietType: "keto" }) === null
  );
}

/**
 * F1-ج — the OFF half's STRICT CLOSED timeout (the hardening this frame
 * is named for). The historical 8s AbortSignal.timeout owned the whole
 * response tail (F1-أ closure §5: every slow sample was OFF) and left an
 * un-cancellable internal timer alive for the full window. The hardened
 * law, pinned by the F1-ج canary:
 *
 *   · ONE AbortController for the WHOLE operation — connect + headers +
 *     BODY PARSE all live inside the same hard window, so a headers-fast,
 *     body-dripping response is aborted at the deadline, not after it;
 *   · the window is 2.5s — roughly 2× the worst HEALTHY OFF latency ever
 *     measured (700-1200ms typical, 1072ms max observed in the F1-أ
 *     measurement): a healthy response is never cut, a pathological one
 *     cannot hang the search for 8 seconds;
 *   · clearTimeout() in `finally` — ZERO pending timeouts the moment
 *     this half returns, in every outcome (acceptance «صفر مهلات معلقة»).
 *
 * The URL, page size, field list, nutrition filter and UA policy are the
 * HISTORICAL values, unchanged (the UA string is pinned verbatim by the
 * canary — OFF's bot shield policy). The half still maps the product
 * barcode (additive, F1-أ) for the dedup engine's channel 1.
 */
const OFF_TIMEOUT_MS = 2500;

async function fetchOffResults(query: string): Promise<OffHalfResult> {
  const offUrl = `https://world.openfoodfacts.org/api/v2/search?search_terms=${encodeURIComponent(
    query,
  )}&page_size=10&fields=product_name,brands,nutriments,image_front_small_url,code`;
  const startedAt = performance.now();
  // The closed window: one controller, one timer, cleared in finally.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), OFF_TIMEOUT_MS);
  try {
    // Open Food Facts API policy REQUIRES an identifying User-Agent —
    // the default undici UA gets blocked (503/403) by their bot shield.
    // F1-ج: the policy is preserved VERBATIM (canary-pinned).
    const offRes = await fetch(offUrl, {
      signal: controller.signal,
      headers: {
        "User-Agent": "Alkemos/1.0 (https://alkemos.com; contact via site support)",
        Accept: "application/json",
      },
    });

    // A non-2xx (the shield's intermittent 503s) is a FAILURE — the
    // catalog fallback's trigger — not an honest empty answer.
    if (!offRes.ok) {
      return { status: "failed", rows: [], durMs: performance.now() - startedAt };
    }
    // Still inside the SAME abort window: a slow-dripping body is cut at
    // the same 2.5s deadline (the closed-window law — the canary pins a
    // headers-fast/body-hanging response aborting on schedule).
    const offData = await offRes.json();
    const products: OffProduct[] = offData.products || [];
    return {
      status: "ok",
      durMs: performance.now() - startedAt,
      rows: products
        .filter((p) => {
          // Only include products with nutrition data
          const n = p.nutriments || {};
          return n["energy-kcal_100g"] || n["proteins_100g"];
        })
        .map((p) => {
          const n = p.nutriments || {};
          const row: SearchResult = {
            name: p.product_name || p.code || "Unknown",
            source: "openfoodfacts" as const,
            brand: p.brands || undefined,
            image: p.image_front_small_url || undefined,
            per100g: {
              calories: Math.round(n["energy-kcal_100g"] || 0),
              protein: Math.round((n["proteins_100g"] || 0) * 10) / 10,
              carbs: Math.round((n["carbohydrates_100g"] || 0) * 10) / 10,
              fat: Math.round((n["fat_100g"] || 0) * 10) / 10,
            },
          };
          const barcode = normalizeBarcode(p.code);
          if (barcode) row.barcode = barcode;
          return row;
        })
        .slice(0, 10),
    };
  } catch {
    // Transport error / the closed deadline — the silent-fail law holds
    // (the unified response never fails because of this half); the F1-ج
    // difference is the half now REPORTS the failure so the catalog can
    // stand in (the fallback below), instead of just returning [].
    return { status: "failed", rows: [], durMs: performance.now() - startedAt };
  } finally {
    // ZERO pending timeouts the moment this half ends — success, failure
    // or abort (acceptance «صفر مهلات معلقة» — canary-pinned via
    // vi.getTimerCount()).
    clearTimeout(timer);
  }
}

export async function GET(request: NextRequest) {
  const t0 = performance.now();
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q") || "";

  // F2-ب — BARCODE MODE: a scanned product code REPLACES the text
  // query (mutually exclusive modes; the param wins when both are
  // present). Absent/empty on every historical consumer → the text
  // path below is byte-identical to before (the canary law).
  const barcodeRaw = searchParams.get("barcode");
  if (barcodeRaw !== null && barcodeRaw.trim() !== "") {
    const barcodeLang = searchParams.get("lang") === "ar" ? "ar" : "en";
    return handleBarcodeLookup(barcodeRaw, barcodeLang, t0);
  }

  // FOOD-ARABIZATION Phase 0: explicit, deterministic language switch.
  // Default (absent/unknown value) = en = the historical contract.
  const lang = searchParams.get("lang") === "ar" ? "ar" : "en";

  // KETO-LAW 2026-10-25: ?diet=keto — the manual-edit drawer passes the
  // OWNING plan's diet so keto plans rank keto-safe rows first.
  const keto = searchParams.get("diet") === "keto";

  // FOOD-LIBRARY-COMPLETENESS: pagination params — bounded, default keeps
  // the historical 10-row page. totalLocal rides every response so the
  // combobox knows whether more library rows exist past the page.
  const limit = Math.min(30, Math.max(1, Number(searchParams.get("limit")) || 10));
  const offset = Math.max(0, Number(searchParams.get("offset")) || 0);

  if (!query.trim()) {
    return NextResponse.json({ results: [] });
  }

  // PHASE 141 / A-7 wave 1: bounded query (Zod). Hostile multi-KB
  // strings no longer flow into the outbound Open Food Facts URL.
  const qParsed = searchQuerySchema.safeParse(query.trim());
  if (!qParsed.success) {
    return NextResponse.json(
      { error: "Invalid query — max 100 characters" },
      { status: 400 },
    );
  }

  const q = qParsed.data.toLowerCase();
  const tokens = nameTokens(qParsed.data);

  // 1. Search local database — matching checks BOTH language fields with
  // Arabic-aware normalization + order-free token matching, then ranks by
  // relevance (the historical 10-row array-order slice is gone). Only the
  // returned `name` honors ?lang (unchanged contract).
  const scored: Array<{ f: (typeof FOODS)[number]; score: number }> = [];
  for (const f of FOODS) {
    const rawAr = f.nameAr.toLowerCase();
    const rawEn = f.nameEn.toLowerCase();
    let score = scoreName(
      normalizeFoodText(f.nameAr),
      normalizeFoodText(f.nameEn),
      tokens,
      q,
      rawAr,
      rawEn,
    );
    // KETO-LAW 2026-10-25: keto-unsafe rows sink BELOW every keto-safe match
    // (same demotion shape as the Babyfood noise floor — visible, ranked
    // last). ketoOk rides the row so the drawer badges it «غير كيتو».
    if (keto && !rowKetoOk(f.nameAr, f.nameEn, f.per100g?.carbs ?? 0)) {
      score = Math.min(score, 10);
    }
    if (score > 0) scored.push({ f, score });
  }
  scored.sort((a, b) => b.score - a.score);
  const totalLocal = scored.length;
  const localResults: SearchResult[] = scored
    .slice(offset, offset + limit)
    .map(({ f }) => ({
      name: lang === "ar" ? f.nameAr : f.nameEn,
      source: "local" as const,
      slug: f.slug,
      url: `/foods/${f.slug}`,
      per100g: f.per100g,
      defaultGrams: f.defaultGrams,
      servingAr: f.defaultServingAr,
      servingEn: f.defaultServingEn,
      // KETO-LAW: present only under ?diet=keto (additive optional field —
      // the historical contract is unchanged for every other consumer).
      ...(keto
        ? { ketoOk: rowKetoOk(f.nameAr, f.nameEn, f.per100g?.carbs ?? 0) }
        : {}),
    }));
  const tLocal = performance.now();

  // 2. External layers (F1-أ): the open catalog + live OFF, fetched IN
  // PARALLEL on the FIRST page only (offset pages are a local-library
  // concern — external rows would repeat on every page). Both halves are
  // silent-fail by contract, so the unified response can never fail
  // because of an external half. F1-ج added: the OFF half now REPORTS its
  // outcome, so a FAILED OFF (transport/non-2xx/closed-timeout — never
  // an honest empty 200) lets the catalog stand in for it below.
  let catalogResults: SearchResult[] = [];
  let offResults: SearchResult[] = [];
  let offHalf: OffHalfResult | null = null;
  let fallbackDurMs: number | null = null;
  if (offset === 0) {
    // DEDUP COMPENSATION: the catalog fetches 2× the page limit because the
    // top catalog matches for common staples are often USDA rows the private
    // library already carries (by design — the library wins any grouping),
    // so the visible layer would starve without headroom; the kept rows are
    // then capped (F1-ج: at the page limit when OFF is healthy, at the FULL
    // budget when OFF failed — the fallback law below) so the response
    // stays bounded.
    const catalogBudget = Math.min(30, limit * 2);
    const offEnabled = q.length >= 3; // the historical OFF gate (q ≥ 3 chars)
    const [catalogRaw, offResult] = await Promise.all([
      // The catalog half: trigram-indexed names, tier-ranked, bounded.
      searchFoodCatalog(qParsed.data, { limit: catalogBudget }).catch(
        () => [] as Awaited<ReturnType<typeof searchFoodCatalog>>,
      ),
      // The OFF half (F1-ج: strict closed window + outcome reporting;
      // skipped entirely for short queries — skipped is not failed).
      offEnabled
        ? fetchOffResults(query).catch(
            (): OffHalfResult => ({ status: "failed", rows: [], durMs: 0 }),
          )
        : Promise.resolve(null),
    ]);
    offHalf = offResult;

    // The four-channel dedup (criterion 4): the private library (tier 0)
    // wins any grouping — a catalog row duplicating ANY library food is
    // dropped (the library row stays reachable on its own page of this
    // same query), then OFF rows are checked against the library AND the
    // kept catalog rows. Within-layer winner order comes from the layers
    // themselves (the catalog arrives accuracy_tier-ranked; the library
    // page is relevance-ranked).
    const localIndex = getLocalFoodIndex();

    // F1-ج — THE CATALOG FALLBACK («fallback للكتالوج عند فشل OFF»): a
    // FAILED OFF half widens the catalog layer's kept cap from the page
    // limit to the full over-fetched budget, so OFF's share of the page
    // flows to the catalog instead of vanishing. An honest empty 200 is
    // NOT a failure (status "ok") and never triggers this. The envelope
    // stays bounded by the healthy three-layer shape: local ≤ limit plus
    // catalog ≤ min(30, 2×limit) — never more rows than a healthy page.
    const offFailed = offHalf !== null && offHalf.status === "failed";
    const catalogCap = offFailed ? catalogBudget : limit;

    let catalogKept = dedupeExternalRows(catalogRaw, localIndex).kept;

    // The compensating fetch: OFF failed AND the dedup starved the layer
    // below the widened cap AND the first budget was the binding
    // constraint (a 30-budget already fetched everything there is) → ONE
    // more bounded catalog query at the max budget. Same query, same
    // deterministic order → the bigger page is a superset of the first,
    // re-deduped by the SAME four-channel engine (the non-duplicate
    // merge law holds in the fallback path too — canary-pinned).
    // Silent-fail: a failed/empty compensating fetch keeps the first
    // result (never trades it for nothing).
    if (offFailed && catalogKept.length < catalogCap && catalogBudget < 30) {
      const tFallback = performance.now();
      const bigger = await searchFoodCatalog(qParsed.data, { limit: 30 }).catch(
        () => [] as Awaited<ReturnType<typeof searchFoodCatalog>>,
      );
      fallbackDurMs = performance.now() - tFallback;
      if (bigger.length > 0) {
        catalogKept = dedupeExternalRows(bigger, localIndex).kept;
      }
    }
    catalogKept = catalogKept.slice(0, catalogCap);

    // OFF rows join only on an OK half (a failed half contributes
    // nothing — its share went to the catalog above), deduped against
    // the library AND the kept catalog rows (the tier ladder).
    if (offHalf !== null && offHalf.status === "ok") {
      offResults = dedupeExternalRows(
        offHalf.rows,
        localIndex,
        catalogKept.map((r) =>
          dedupShapeOf({
            name: r.name,
            brand: r.brand,
            barcode: r.barcode ?? null,
            per100g: r.per100g,
          }),
        ),
      ).kept;
    }

    catalogResults = catalogKept.map((r) => {
      const row: SearchResult = {
        name: r.name,
        source: "catalog" as const,
        per100g: r.per100g,
        ...(r.barcode ? { barcode: r.barcode } : {}),
        ...(r.brand ? { brand: r.brand } : {}),
        ...(r.micros ? { micros: r.micros } : {}),
        ...(r.servingOptions ? { servingOptions: r.servingOptions } : {}),
        ...(r.catalogId ? { catalogId: r.catalogId } : {}),
        ...(r.accuracyTier !== undefined ? { accuracyTier: r.accuracyTier } : {}),
        ...(r.defaultGrams !== undefined ? { defaultGrams: r.defaultGrams } : {}),
      };
      // KETO-LAW honesty on the new layer: under ?diet=keto the drawer
      // badges ketoOk:false rows — catalog rows get the same verdict so
      // the badge never lies by omission (additive, diet-gated only).
      if (keto) {
        row.ketoOk = rowKetoOk(r.name, r.name, r.per100g?.carbs ?? 0);
      }
      return row;
    });
  }
  const tExternal = performance.now();

  // 3. Merge results — layer order (criterion 3): local library first,
  // then the catalog, then Open Food Facts.
  const all = [...localResults, ...catalogResults, ...offResults];

  // Server-Timing (criterion 2's measurement surface): the wall clock of
  // each half, decomposable at the edge — local / catalog+off (parallel,
  // plus any F1-ج compensating fetch) / total. F1-ج adds the OFF half's
  // own clock (`off` — healthy latency vs deadline cuts, measurable
  // live) whenever it ran, and the compensating fetch's cost (`fallback`)
  // whenever it fired. Standard header, additive, ignored by consumers.
  const timingParts = [
    `local;dur=${Math.round(tLocal - t0)}`,
    `external;dur=${Math.round(tExternal - tLocal)}`,
  ];
  if (offHalf !== null) {
    // desc="failed" marks a FAILED half (transport/non-2xx/deadline) — the
    // externally observable failure flag for the live measurement tool
    // (an honest empty 200 carries NO desc: ok, just no products).
    timingParts.push(
      `off;dur=${Math.round(offHalf.durMs)}` +
        (offHalf.status === "failed" ? ';desc="failed"' : ""),
    );
  }
  if (fallbackDurMs !== null) {
    timingParts.push(`fallback;dur=${Math.round(fallbackDurMs)}`);
  }
  timingParts.push(`total;dur=${Math.round(tExternal - t0)}`);
  const timing = timingParts.join(", ");

  return NextResponse.json(
    {
      results: all,
      count: all.length,
      localCount: localResults.length,
      // F1-أ (additive): the catalog layer's kept-row count.
      catalogCount: catalogResults.length,
      offCount: offResults.length,
      totalLocal,
      // Progressive-loading contract: the NEXT page's query string the
      // consumer can issue verbatim (null when the library page is spent).
      nextOffset: offset + limit < totalLocal ? offset + limit : null,
    },
    { headers: { "Server-Timing": timing } },
  );
}
