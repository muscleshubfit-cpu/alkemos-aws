import {
  type DedupFoodShape,
  type LocalFoodEntry,
  type LocalFoodIndex,
  canonicalKey,
  cookingStateOf,
  jaccard,
  macroAffinity,
  nameTokens,
  normalizeBarcode,
  rowsCollide,
} from "./food-catalog-search";

/**
 * FOOD-LIBRARY-MERGE — the F3-د merge core (openCalory integration
 * review, Wave 2 item 3: «دمج مكتبة Alkemos (8,162) مع الكتالوج» —
 * docs/opencalory-integration-review-2026-11-28/04-PHASED-PLAN-AR.md
 * §F3-د; owner order 2026-11-29 «نفّذ البند التالي غير المنفذ حسب
 * ترتيب الخطة المعتمدة في المستودع»).
 *
 * WHAT THIS IS: the PURE matching half of the one-time merge build line
 * (scripts/food-catalog/library-merge.ts — the runner). It answers ONE
 * question with the SAME law the live unified search already enforces
 * per query (src/lib/food-catalog-search.ts — the F1-أ four-channel
 * engine, imported here as the single law source): which catalog rows
 * collide with which private-library rows, through which channel?
 *
 * THE MERGE IS LOGICAL, NEVER PHYSICAL (the D-2 separation law,
 * migration 0123): zero rows are written to food_catalog, zero rows of
 * src/lib/foods.ts are touched — the library's values stay canonical
 * (acceptance criterion 1: «صفر صف Alkemos يُستبدل بقيم المصدر» —
 * structurally impossible here: this module produces a MAP, not data).
 * The map lands in food_catalog_aliases as two additive row families:
 *
 *   kind = 'id'       legacy_id = "alkemos:<slug>"  → canonical_id = the
 *                     library row's BEST catalog counterpart (the
 *                     enrichment bridge the F4-أ grounding extension
 *                     will read). "alkemos:" is a fresh legacy-id
 *                     namespace — it can never collide with the F3-a
 *                     source-id aliases ('usda:…', 'cnf:…', 'staple:…').
 *   kind = 'barcode'  legacy_id = <absorbed row's normalized EAN-13> →
 *                     canonical_id = "alkemos:<slug>" — the merge-
 *                     preservation law (§3.2 «الباركود الأول المتاح»):
 *                     an absorbed product's barcode keeps resolving,
 *                     and it routes to the tier-0 LIBRARY winner, not
 *                     the absorbed catalog row (the migration 0123
 *                     header anticipated exactly these rows: "barcode
 *                     rows arrive with the F3-d library merge").
 *
 * THE THREE PATHS (the plan's scope, verbatim from the review §3.1 —
 * identical thresholds to the live route so the offline map and the
 * runtime dedup NEVER disagree):
 *   A. BARCODE      — normalized EAN-13 equality. The private library
 *                     carries no barcodes (measured, review §2.5), so
 *                     this channel is implemented, runs, and honestly
 *                     reports 0 matches.
 *   B. CANONICAL    — normalized name+brand key equality, gated by
 *                     cooking-state compatibility (raw never merges
 *                     with cooked; dried never merges with anything).
 *   C. SIMILARITY   — token-set Jaccard ≥ 0.75 AND macro affinity
 *                     (calories ±20 or 12% · protein/carbs/fat ±3g or
 *                     20%), same cooking gate.
 * A catalog row is recorded against the FIRST library row it collides
 * with, in the exact order the runtime engine tests collisions (key
 * hit, then inverted-token candidates in index order) — one row, one
 * winner, deterministic.
 */

// ────────────────────────────────────────────────────────────────────────────
// Public types
// ────────────────────────────────────────────────────────────────────────────

/** The catalog face this core needs — a subset of the DB row (per-100g
 * values ALREADY scaled when basis='serving', the caller's duty — same
 * law as food-catalog-search's mapCatalogRow). */
export type LibraryMergeCatalogRow = {
  id: string;
  name: string;
  brand?: string | null;
  barcode?: string | null;
  per100g: { calories: number; protein: number; carbs: number; fat: number };
  /** the catalog row's accuracy tier (1-4) — the counterpart ranking. */
  accuracyTier?: number | null;
  /** the catalog row's search rank — the counterpart ranking tiebreak. */
  searchRank?: number | null;
};

/** Which of the three paths fired for a pair (the FIRST that fired —
 * the runtime engine's evaluation order). */
export type LibraryMatchChannel = "barcode" | "canonical" | "similarity";

/** One library ↔ catalog match (the winner is ALWAYS the library row). */
export type LibraryCatalogMatch = {
  /** the catalog row's id (the absorbed side). */
  catalogId: string;
  /** the winning library row's slug. */
  slug: string;
  channel: LibraryMatchChannel;
  /** the absorbed row's normalized EAN-13, when it carries one. */
  barcode: string | null;
  accuracyTier: number | null;
  searchRank: number | null;
};

/** The best catalog counterpart of one library row — the catalog
 * layer's documented order: accuracy_tier asc → search_rank desc →
 * name asc (deterministic). */
export type LibraryCounterpart = {
  slug: string;
  catalogId: string;
  accuracyTier: number | null;
  searchRank: number | null;
  absorbedCount: number;
};

export type LibraryMergeStats = {
  libraryTotal: number;
  libraryMatched: number;
  libraryIndependent: number;
  catalogTotal: number;
  catalogAbsorbed: number;
  catalogIndependent: number;
  channelCounts: Record<LibraryMatchChannel, number>;
  /** absorbed rows per accuracy tier — provenance of the intersection. */
  absorbedByTier: Record<string, number>;
  /** the UNION the unified search exposes: every library row + every
   * NON-absorbed catalog row (absorbed rows are logically represented
   * by their library winner — they are the same food). */
  unionRows: number;
  /** the theoretical ceiling: no overlap at all (library + catalog as
   * imported). */
  unionTheoreticalMax: number;
  /** the plan-time reference ceiling (130,362 + 8,162 — review 01 §2;
   * the ACTUAL import is larger: 147,739 + 8,162, hence the
   * unionTheoreticalMax above. Both documented — honesty over
   * number-laundering). */
  planReferenceUnionMax: 138524;
};

export type LibraryMergeResult = {
  /** every (slug, catalogId) pair, in catalog-row encounter order. */
  matches: LibraryCatalogMatch[];
  /** slug → absorbed catalog rows (encounter order). */
  bySlug: Map<string, LibraryCatalogMatch[]>;
  /** slug → the single best counterpart (the 'id' alias target). */
  counterparts: Map<string, LibraryCounterpart>;
  stats: LibraryMergeStats;
};

// ────────────────────────────────────────────────────────────────────────────
// The merge core
// ────────────────────────────────────────────────────────────────────────────

/** The dedup face of a catalog row — identical law to
 * food-catalog-search's dedupShapeOf (kept private there, rebuilt here
 * from the SAME exported primitives so there is exactly one law). */
function catalogShape(row: LibraryMergeCatalogRow): DedupFoodShape {
  return {
    keys: [canonicalKey(row.name, row.brand)],
    tokens: nameTokens(row.name),
    barcode: row.barcode ? normalizeBarcode(row.barcode) : null,
    per100g: row.per100g,
    cooking: cookingStateOf(row.name),
  };
}

/** Entry identity → index (the byKey fast path returns entries, not
 * indices — one O(n) pass up front keeps per-row lookups O(1)). */
function buildEntryIndexOf(localIndex: LocalFoodIndex): Map<LocalFoodEntry, number> {
  const m = new Map<LocalFoodEntry, number>();
  localIndex.entries.forEach((e, i) => m.set(e, i));
  return m;
}

/** Channel A+B+C for one catalog row against the library — the winning
 * library entry index (or null), and the channel that fired first.
 * Mirrors dedupeExternalRows' collision order EXACTLY: the byKey fast
 * path (with the runtime's cooking gate — the same law, inlined as
 * equality), then token-filtered candidates in index order judged by
 * rowsCollide ITSELF (the single law function), the channel attributed
 * in rowsCollide's internal order: barcode → canonical → similarity. */
function collideWithLibrary(
  shape: DedupFoodShape,
  localIndex: LocalFoodIndex,
  entryIndexOf: Map<LocalFoodEntry, number>,
): { entryIndex: number; channel: LibraryMatchChannel } | null {
  // The runtime's key-hit fast path (dedupeExternalRows loop 1):
  // key hit AND cooking compatibility.
  for (const k of shape.keys) {
    const e = localIndex.byKey.get(k);
    if (e && shape.cooking === e.cooking) {
      const idx = entryIndexOf.get(e);
      if (idx !== undefined) return { entryIndex: idx, channel: "canonical" };
    }
  }
  // The runtime's candidate loop (dedupeExternalRows loop 2):
  // 100%-recall token filter, index order, rowsCollide as the judge.
  const candidates = new Set<number>();
  for (const t of shape.tokens) {
    const arr = localIndex.byToken.get(t);
    if (arr) for (const i of arr) candidates.add(i);
  }
  const ordered = [...candidates].sort((a, b) => a - b);
  const shapeKeys = new Set(shape.keys);
  for (const i of ordered) {
    const e = localIndex.entries[i];
    if (!rowsCollide(shape, e)) continue;
    // attribute the channel in rowsCollide's internal order
    if (shape.barcode && e.barcode && shape.barcode === e.barcode) {
      return { entryIndex: i, channel: "barcode" };
    }
    if (shape.cooking === e.cooking && e.keys.some((k) => shapeKeys.has(k))) {
      return { entryIndex: i, channel: "canonical" };
    }
    if (
      shape.cooking === e.cooking &&
      jaccard(shape.tokens, e.tokens) >= 0.75 &&
      macroAffinity(shape.per100g, e.per100g)
    ) {
      return { entryIndex: i, channel: "similarity" };
    }
    // rowsCollide fired but no channel re-derives it (impossible by
    // construction — the three branches ARE rowsCollide); fall through.
  }
  return null;
}

/** The best catalog counterpart of a slug — the catalog layer's
 * documented order (accuracy_tier asc, search_rank desc, name asc). */
function bestCounterpart(
  slug: string,
  absorbed: LibraryCatalogMatch[],
  namesById: Map<string, string>,
): LibraryCounterpart {
  let best: LibraryCatalogMatch | null = null;
  let bestName = "";
  for (const m of absorbed) {
    const name = namesById.get(m.catalogId) ?? "";
    if (
      !best ||
      (m.accuracyTier ?? 9) < (best.accuracyTier ?? 9) ||
      ((m.accuracyTier ?? 9) === (best.accuracyTier ?? 9) &&
        (m.searchRank ?? -1) > (best.searchRank ?? -1)) ||
      ((m.accuracyTier ?? 9) === (best.accuracyTier ?? 9) &&
        (m.searchRank ?? -1) === (best.searchRank ?? -1) &&
        name < bestName)
    ) {
      best = m;
      bestName = name;
    }
  }
  const b = best!;
  return {
    slug,
    catalogId: b.catalogId,
    accuracyTier: b.accuracyTier,
    searchRank: b.searchRank,
    absorbedCount: absorbed.length,
  };
}

/**
 * The F3-د merge: run the three paths of the live engine over the FULL
 * catalog (not just one query's page) and collect the match map.
 * `catalogRows` must be in a deterministic order (the runner sorts by
 * id) so the map, the report and the emitted SQL are byte-stable.
 */
export function mergeLibraryWithCatalog(
  catalogRows: LibraryMergeCatalogRow[],
  localIndex: LocalFoodIndex,
): LibraryMergeResult {
  const matches: LibraryCatalogMatch[] = [];
  const bySlug = new Map<string, LibraryCatalogMatch[]>();
  const namesById = new Map<string, string>();
  const channelCounts: Record<LibraryMatchChannel, number> = {
    barcode: 0,
    canonical: 0,
    similarity: 0,
  };
  const absorbedByTier: Record<string, number> = {};
  const entryIndexOf = buildEntryIndexOf(localIndex);

  for (const row of catalogRows) {
    namesById.set(row.id, row.name);
    const shape = catalogShape(row);
    const hit = collideWithLibrary(shape, localIndex, entryIndexOf);
    if (!hit) continue;
    const entry = localIndex.entries[hit.entryIndex];
    const barcode = row.barcode ? normalizeBarcode(row.barcode) : null;
    const match: LibraryCatalogMatch = {
      catalogId: row.id,
      slug: entry.slug,
      channel: hit.channel,
      barcode,
      accuracyTier:
        row.accuracyTier !== null && row.accuracyTier !== undefined
          ? Number(row.accuracyTier)
          : null,
      searchRank:
        row.searchRank !== null && row.searchRank !== undefined
          ? Number(row.searchRank)
          : null,
    };
    matches.push(match);
    channelCounts[hit.channel] += 1;
    const tierKey = String(match.accuracyTier ?? "unknown");
    absorbedByTier[tierKey] = (absorbedByTier[tierKey] ?? 0) + 1;
    const list = bySlug.get(entry.slug);
    if (list) list.push(match);
    else bySlug.set(entry.slug, [match]);
  }

  const counterparts = new Map<string, LibraryCounterpart>();
  for (const [slug, absorbed] of [...bySlug.entries()].sort((a, b) =>
    a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0,
  )) {
    counterparts.set(slug, bestCounterpart(slug, absorbed, namesById));
  }

  const libraryTotal = localIndex.entries.length;
  const libraryMatched = bySlug.size;
  const catalogTotal = catalogRows.length;
  const catalogAbsorbed = matches.length;
  const stats: LibraryMergeStats = {
    libraryTotal,
    libraryMatched,
    libraryIndependent: libraryTotal - libraryMatched,
    catalogTotal,
    catalogAbsorbed,
    catalogIndependent: catalogTotal - catalogAbsorbed,
    channelCounts,
    absorbedByTier,
    unionRows: libraryTotal + (catalogTotal - catalogAbsorbed),
    unionTheoreticalMax: libraryTotal + catalogTotal,
    planReferenceUnionMax: 138524,
  };

  return { matches, bySlug, counterparts, stats };
}

// ────────────────────────────────────────────────────────────────────────────
// SQL emission (the food_catalog_aliases data-only migration body)
// ────────────────────────────────────────────────────────────────────────────

/** One emitted alias row. */
export type MergeAliasRow = {
  legacyId: string;
  canonicalId: string;
  kind: "id" | "barcode";
  slug: string;
};

/** SQL-string escape — the export-sql.ts law verbatim ('' doubling). */
export function sqlString(value: string): string {
  return `'${value.replace(/'/g, "''")}'`;
}

/**
 * The alias rows of the merge, in emission order (deterministic):
 *   1. kind='id' rows — slug order (alkemos:<slug> → best counterpart);
 *   2. kind='barcode' rows — barcode order (barcode → alkemos:<slug>).
 * Verifies PK uniqueness inside the emitted set (legacy_id, kind) and
 * against the EXISTING F3-a legacy-id namespace for kind='id' (a
 * collision would mean the design broke — fail loudly, never overwrite
 * a source alias).
 */
export function buildMergeAliasRows(
  result: LibraryMergeResult,
  existingLegacyIds: ReadonlySet<string>,
): MergeAliasRow[] {
  const rows: MergeAliasRow[] = [];
  const seen = new Set<string>();

  const push = (
    legacyId: string,
    canonicalId: string,
    kind: "id" | "barcode",
    slug: string,
  ) => {
    const pk = `${legacyId}\u0000${kind}`;
    if (seen.has(pk)) {
      throw new Error(
        `library-merge: duplicate (legacy_id, kind) in emitted set: ${legacyId} / ${kind}`,
      );
    }
    if (kind === "id" && existingLegacyIds.has(legacyId)) {
      throw new Error(
        `library-merge: emitted legacy_id collides with an existing F3-a alias: ${legacyId}`,
      );
    }
    seen.add(pk);
    rows.push({ legacyId, canonicalId, kind, slug });
  };

  // 1. the 'id' family — the library → counterpart bridge.
  for (const [slug, cp] of [...result.counterparts.entries()].sort((a, b) =>
    a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0,
  )) {
    push(`alkemos:${slug}`, cp.catalogId, "id", slug);
  }
  // 2. the 'barcode' family — absorbed products' barcodes route to the
  // library winner (the merge-preservation law; a fresh kind — no
  // existing rows can collide, and barcodes are unique in the catalog
  // by the partial-unique index, measured at import).
  const barcodeRows = result.matches
    .filter((m) => m.barcode)
    .sort((a, b) =>
      (a.barcode ?? "") < (b.barcode ?? "") ? -1 : (a.barcode ?? "") > (b.barcode ?? "") ? 1 : 0,
    );
  for (const m of barcodeRows) {
    push(m.barcode!, `alkemos:${m.slug}`, "barcode", m.slug);
  }
  return rows;
}

/** Render the alias rows as the data-only upsert SQL body (batches of
 * `batchRows` INSERT values — the exact statement shape of the F3-ب
 * data files, valid on PostgreSQL and SQLite alike). */
export function renderMergeAliasSql(rows: MergeAliasRow[], batchRows = 500): string {
  const parts: string[] = [];
  for (let i = 0; i < rows.length; i += batchRows) {
    const batch = rows.slice(i, i + batchRows);
    const values = batch
      .map((r) => `  (${sqlString(r.legacyId)}, ${sqlString(r.canonicalId)}, '${r.kind}')`)
      .join(",\n");
    parts.push(
      `INSERT INTO food_catalog_aliases (legacy_id, canonical_id, kind) VALUES\n${values}\nON CONFLICT (legacy_id, kind) DO UPDATE SET\n  canonical_id = EXCLUDED.canonical_id;`,
    );
  }
  return parts.join("\n\n");
}
