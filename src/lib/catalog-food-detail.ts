/**
 * catalog-food-detail.ts — FOODS-LIBRARY-COMPLETION (2026-12-09): the
 * server-side resolver behind the catalog detail pages
 * (/foods/catalog/[id] + the /ar mirror).
 *
 * TWO resolution paths, ONE shape:
 *
 *   1. The Egypt/Arab pack family (ids 'eg:*') — resolved OFFLINE from the
 *      repo's own pack cores (src/lib/egypt-food-pack.ts batch 1 +
 *      egypt-food-pack-b2.ts batch 2). The cores are the single source of
 *      truth that produced migrations 0142/0145 — the b1/b2 canaries pin the
 *      artifacts to them and the migration-state probes pin the landed rows —
 *      so rendering from the core IS rendering the landed row, with ZERO
 *      build-time network (the 303 flagship pages prerender instantly and
 *      never depend on PostgREST availability).
 *
 *   2. Every other catalog id (usda:/off:/cnf:/staple:/alkemos:/curated:) —
 *      resolved LIVE through the public anon lens (getCatalogFoodById —
 *      RLS public read, migration 0123), on-demand only, silent-fail →
 *      the page renders an honest 404.
 *
 * The detail pages are PUBLIC (no auth, no login gate — the library is
 * free); indexing follows the honest thin-tail policy: the bilingual
 * tier-1 Egypt/Arab family (eg:) is indexable; every other catalog row
 * renders with full metadata but noindex,follow (the arabicless-mirror
 * precedent — 148k thin pages must not flood the index; the family's
 * 303 bilingual pages carry recipes, sources and the calculator).
 */
import {
  EGYPT_EXTRA_INGREDIENTS,
  EGYPT_NR_TABLE,
  EGYPT_STRAIGHTS,
  type EgyptPackRow,
  buildEgyptPack,
} from "./egypt-food-pack";
import { B2_EXTRA_INGREDIENTS, B2_STRAIGHTS, buildEgyptPackBatch2 } from "./egypt-food-pack-b2";
import { CATALOG_SOURCE_GROUPS } from "./foods-shared";
import { getCatalogFoodById, isValidCatalogId } from "./food-catalog-search";
// TOOL-SERVING-TRUTH (2026-12-10): the documented-serving resolver —
// defaultGrams carries ONLY the row's own documented serving (never a
// 100 fallback; the calculator labels its per-100g basis explicitly
// when none exists).
import { documentedServingGrams } from "./nutrition-totals";

/** The Egypt/Arab pack family's source code (both batches, one family). */
export const EGYPT_PACK_SOURCE = "curated_egypt-arab-foods";

export type CatalogIngredientDisplay = {
  slug: string;
  grams: number;
  nameEn: string;
  nameAr: string;
};

export type CatalogFoodPageData = {
  id: string;
  /** The row's primary (Latin) name — always present. */
  name: string;
  /** The first Arabic-script alias (the pack rows' Arabic name). */
  arabicName?: string;
  aliases: string[];
  brand?: string;
  barcode?: string;
  /** The raw DB source code (e.g. curated_egypt-arab-foods / usda_sr_legacy). */
  sourceCode: string;
  /** The resolved source-GROUP id (usda | off | cnf | curated). */
  sourceGroupId: string;
  accuracyTier: number;
  region?: string | null;
  category?: string | null;
  per100g: { calories: number; protein: number; carbs: number; fat: number };
  fiber?: number;
  micros?: Record<string, number> | null;
  servingOptions?: Array<{
    id: string;
    label: string;
    unit: string;
    grams: number;
    defaultAmount: number;
  }> | null;
  defaultGrams?: number;
  /** true = resolved from the repo pack cores (the eg: family — prerendered). */
  fromPackCore: boolean;
  /** true = the row belongs to the Egypt/Arab pack family (indexable). */
  isEgyptPack: boolean;
  /** pack-core-only transparency fields (the authored evidence + recipe). */
  evidence?: string;
  sourceKind?: string;
  recipe?: CatalogIngredientDisplay[];
  recipeYieldG?: number;
};

// ─── the pack-family index (built once per process — pure data) ─────────────
let egPackById: Map<string, { row: EgyptPackRow; batch: 1 | 2 }> | null = null;

function egPackIndex(): Map<string, { row: EgyptPackRow; batch: 1 | 2 }> {
  if (egPackById) return egPackById;
  const map = new Map<string, { row: EgyptPackRow; batch: 1 | 2 }>();
  for (const row of buildEgyptPack()) map.set(row.id, { row, batch: 1 });
  for (const row of buildEgyptPackBatch2()) map.set(row.id, { row, batch: 2 });
  egPackById = map;
  return map;
}

const ARABIC_RE = /[\u0600-\u06FF]/;

/** Resolve one recipe ingredient slug to its bilingual display name — the
 * same documented rows the recipe math resolves against (NR seed + the
 * batch extras + the batch straights). Unknown slugs (impossible — the
 * builds throw) fall back to the slug itself, never a crash. */
function ingredientDisplay(slug: string): { en: string; ar: string } {
  const nr = EGYPT_NR_TABLE[slug];
  if (nr) return { en: nr.nameEn, ar: nr.nameAr };
  const extra = EGYPT_EXTRA_INGREDIENTS[slug] ?? B2_EXTRA_INGREDIENTS[slug];
  if (extra) return { en: extra.nameEn, ar: extra.nameAr };
  const straight = [...EGYPT_STRAIGHTS, ...B2_STRAIGHTS].find((s) => s.slug === slug);
  if (straight) return { en: straight.nameEn, ar: straight.nameAr };
  return { en: slug, ar: slug };
}

function egPackRowToPageData(entry: {
  row: EgyptPackRow;
  batch: 1 | 2;
}): CatalogFoodPageData {
  const { row, batch } = entry;
  const arabicName = row.aliases.find((a) => ARABIC_RE.test(a));
  const recipe: CatalogIngredientDisplay[] | undefined =
    row.recipe.length > 0
      ? row.recipe.map(([slug, grams]) => {
          const d = ingredientDisplay(slug);
          return { slug, grams, nameEn: d.en, nameAr: d.ar };
        })
      : undefined;
  const household = row.servingOptions.find((s) => s.id !== "g");
  return {
    id: row.id,
    name: row.name,
    arabicName,
    aliases: row.aliases,
    sourceCode: EGYPT_PACK_SOURCE,
    sourceGroupId: "curated",
    accuracyTier: row.accuracyTier,
    region: row.region,
    category: row.category,
    per100g: {
      calories: row.per100g.calories,
      protein: row.per100g.protein,
      carbs: row.per100g.carbs,
      fat: row.per100g.fat,
    },
    fiber: row.per100g.fiber,
    micros: Object.keys(row.micros).length > 0 ? row.micros : null,
    servingOptions: row.servingOptions,
    // TOOL-SERVING-TRUTH: the pack row's DOCUMENTED serving only — its
    // first household option's weight (the card's «حصة موثقة»); a pack
    // row without a household option documents NO default serving
    // (undefined — never a 100; the calculator labels its basis).
    defaultGrams:
      household != null
        ? documentedServingGrams({
            servingOptions: [household],
          }) ?? undefined
        : undefined,
    fromPackCore: true,
    isEgyptPack: true,
    evidence: row.evidence,
    sourceKind: `${row.sourceKind} (batch ${batch})`,
    recipe,
  };
}

/** Next.js hands a dynamic-route param in its URL-ENCODED form — a colon id
 * arrives as "eg%3Akoshari" (raw-colon requests are normalized the same
 * way). The decode is the entry gate; malformed sequences and
 * double-encoding both fail the id validator right after (honest 404).
 * A no-op for already-decoded values — both request forms serve. */
export function decodeCatalogId(raw: string): string | null {
  try {
    return decodeURIComponent(raw);
  } catch {
    return null;
  }
}

/**
 * Resolve one catalog food for the detail pages. Returns null for any id
 * that is not a real catalog row (invalid shape / unknown id / read
 * failure) — the page renders an honest 404, never an empty 200.
 */
export async function getCatalogFoodPageData(
  rawId: string,
): Promise<CatalogFoodPageData | null> {
  const id = decodeCatalogId(rawId);
  if (!id) return null;
  if (!isValidCatalogId(id)) return null;
  // the pack family — offline, instant, prerenderable
  if (id.startsWith("eg:")) {
    const entry = egPackIndex().get(id);
    if (!entry) return null;
    return egPackRowToPageData(entry);
  }
  // every other source — the live public lens
  const row = await getCatalogFoodById(id);
  if (!row) return null;
  const sourceCode = row.sourceCode ?? "catalog";
  const group = CATALOG_SOURCE_GROUPS.find((g) =>
    sourceCode !== "catalog" ? g.values.includes(sourceCode) : false,
  );
  const arabicName = row.aliases?.find((a) => ARABIC_RE.test(a));
  return {
    id: row.catalogId ?? id,
    name: row.name,
    arabicName,
    aliases: row.aliases ?? [],
    brand: row.brand,
    barcode: row.barcode,
    sourceCode,
    sourceGroupId: group?.id ?? "catalog",
    accuracyTier: row.accuracyTier ?? 4,
    region: row.region ?? null,
    category: row.category ?? null,
    per100g: row.per100g,
    fiber: row.fiber,
    micros: row.micros ?? null,
    servingOptions: row.servingOptions ?? null,
    // TOOL-SERVING-TRUTH: only the live row's own documented serving
    // weight (mapCatalogRow sets it solely from serving_weight_grams);
    // undefined when the source documented none — never a 100 fallback.
    defaultGrams: row.defaultGrams,
    fromPackCore: false,
    isEgyptPack: false,
  };
}
