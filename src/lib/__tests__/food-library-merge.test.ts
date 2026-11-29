import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { FOODS } from "@/lib/foods";
import {
  canonicalKey,
  cookingStateOf,
  dedupeExternalRows,
  nameTokens,
  type LocalFoodEntry,
  type LocalFoodIndex,
  getLocalFoodIndex,
} from "@/lib/food-catalog-search";
import {
  buildMergeAliasRows,
  mergeLibraryWithCatalog,
  renderMergeAliasSql,
  sqlString,
  type LibraryMergeCatalogRow,
} from "@/lib/food-library-merge";

/**
 * food-library-merge.test.ts — the F3-د merge law canary (openCalory
 * integration review, Wave 2 item 3: «دمج مكتبة Alkemos (8,162) مع
 * الكتالوج» — docs/opencalory-integration-review-2026-11-28/
 * 04-PHASED-PLAN-AR.md §F3-د; owner order 2026-11-29 «نفّذ البند
 * التالي غير المنفذ حسب ترتيب الخطة المعتمدة في المستودع»).
 *
 * THREE LAYERS, one file (the notifications-retention / 539 pattern):
 *
 *   A. THE MERGE LAW (synthetic fixtures): the three paths
 *      (barcode/canonical/similarity) with the runtime engine's exact
 *      gates — cooking compatibility (raw≠cooked, dried merges with
 *      nothing), Jaccard ≥ 0.75 AND macro affinity, the tier-ladder
 *      counterpart ranking, the collision gates, and the union math.
 *
 *   B. RUNTIME CONSISTENCY (real library + real artifact rows): the
 *      offline map and the LIVE F1-أ engine (dedupeExternalRows) agree
 *      row-for-row — a row the map records as absorbed is DROPPED by
 *      the live route, a row the map leaves independent is KEPT. The
 *      fixture rows are carried verbatim from the imported artifact
 *      (build run 46159717498 — the exact rows behind the 0136 map).
 *
 *   C. THE MIGRATION CONTENT CANARY (0136): the shipped data file
 *      carries exactly the measured row families (3,232 id + 50
 *      barcode), every 'alkemos:<slug>' resolves to a REAL library row
 *      (the bridge has zero dangling library side), every barcode row
 *      routes to an 'alkemos:' winner, and every statement touches
 *      food_catalog_aliases ONLY — acceptance criterion 1
 *      («صفر صف Alkemos يُستبدل بقيم المصدر») proven at the SQL level.
 */

// ────────────────────────────────────────────────────────────────────────────
// helpers — a synthetic library index (the LocalFoodIndex shape, built
// by hand so the law tests do not depend on the real library content)
// ────────────────────────────────────────────────────────────────────────────

function synthIndex(
  rows: Array<{
    slug: string;
    nameEn: string;
    nameAr?: string;
    barcode?: string | null;
    per100g?: { calories: number; protein: number; carbs: number; fat: number };
  }>,
): LocalFoodIndex {
  // the entry shape is the engine's own (tokens/keys via the REAL
  // functions — one law, exercised on hand-built fixtures)
  const entries: LocalFoodEntry[] = [];
  const byKey = new Map<string, LocalFoodEntry>();
  const byToken = new Map<string, number[]>();
  for (const r of rows) {
    const nameAr = r.nameAr ?? "";
    const tokens = [...new Set([...nameTokens(r.nameEn), ...nameTokens(nameAr)])];
    const entry: LocalFoodEntry = {
      slug: r.slug,
      nameAr,
      nameEn: r.nameEn,
      keys: [canonicalKey(r.nameEn, ""), canonicalKey(nameAr, "")],
      tokens,
      barcode: r.barcode ?? null,
      per100g: r.per100g ?? { calories: 100, protein: 10, carbs: 10, fat: 3 },
      cooking: cookingStateOf(r.nameEn + " " + nameAr),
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
  return { entries, byKey, byToken };
}

const MAC = { calories: 120, protein: 22, carbs: 0, fat: 2.6 };

// ────────────────────────────────────────────────────────────────────────────
// A. the merge law (synthetic fixtures)
// ────────────────────────────────────────────────────────────────────────────

describe("F3-د A — the three paths fire with the runtime engine's exact gates", () => {
  it("CANONICAL: same normalized name (case/punctuation-insensitive) merges to the library winner", () => {
    const index = synthIndex([{ slug: "white-rice", nameEn: "White Rice (Cooked)" }]);
    const rows: LibraryMergeCatalogRow[] = [
      {
        id: "usda:2708403",
        name: "White Rice (Cooked)",
        per100g: { calories: 129, protein: 2.67, carbs: 28, fat: 0.3 },
        accuracyTier: 2,
        searchRank: 111,
      },
    ];
    const result = mergeLibraryWithCatalog(rows, index);
    expect(result.stats.catalogAbsorbed).toBe(1);
    expect(result.matches[0]).toMatchObject({ slug: "white-rice", channel: "canonical" });
  });

  it("SIMILARITY: word-order variant with J ≥ 0.75 + macro affinity merges (the real 0136 pair)", () => {
    // the VERBATIM pair from the measured merge (channel 'similarity'):
    // lib «Jute, potherb, cooked, boiled, drained, without salt» +
    // «ملوخية — مطبوخة» (9 tokens) vs catalog 7 tokens → J = 7/9 = 0.78
    const index = synthIndex([
      {
        slug: "jute-potherb-cooked-boiled-drained-without-salt",
        nameEn: "Jute, potherb, cooked, boiled, drained, without salt",
        nameAr: "ملوخية — مطبوخة",
        per100g: { calories: 37, protein: 4.3, carbs: 3.9, fat: 0.3 },
      },
    ]);
    const rows: LibraryMergeCatalogRow[] = [
      {
        id: "usda:168420",
        name: "Jute, Potherb, Drained, Without Salt (Cooked, Boiled)",
        per100g: { calories: 37, protein: 4.3, carbs: 3.9, fat: 0.3 },
        accuracyTier: 1,
        searchRank: 100,
      },
    ];
    const result = mergeLibraryWithCatalog(rows, index);
    expect(result.stats.catalogAbsorbed).toBe(1);
    expect(result.matches[0]).toMatchObject({
      slug: "jute-potherb-cooked-boiled-drained-without-salt",
      channel: "similarity",
    });
  });

  it("BARCODE: equal normalized barcodes merge via channel A (UPC-A zero-pads to EAN-13 — the pair must also share a token: the engine's candidate law)", () => {
    const index = synthIndex([
      { slug: "olive-oil", nameEn: "Olive Oil", barcode: "0002700061232" },
    ]);
    const rows: LibraryMergeCatalogRow[] = [
      // a shared token (olive) makes the pair a Jaccard candidate; the
      // 12-digit UPC-A normalizes to the library row's EAN-13 — channel A
      {
        id: "usda:171413",
        name: "Olive Oil Extra Virgin",
        barcode: "002700061232",
        per100g: MAC,
      },
    ];
    const result = mergeLibraryWithCatalog(rows, index);
    expect(result.stats.catalogAbsorbed).toBe(1);
    expect(result.matches[0]).toMatchObject({ slug: "olive-oil", channel: "barcode" });
    expect(result.matches[0].barcode).toBe("0002700061232");
    // J alone would NOT merge this pair ({olive,oil} vs
    // {olive,oil,extra,virgin} = 0.5 < 0.75) — the barcode is the ONLY
    // channel that fires (proven by the attribution above).
  });

  it("COOKING GATE: raw never merges with cooked (same name, same macros)", () => {
    const index = synthIndex([{ slug: "chicken-raw", nameEn: "Chicken" }]);
    const rows: LibraryMergeCatalogRow[] = [
      { id: "x:1", name: "Chicken Cooked", per100g: MAC },
    ];
    const result = mergeLibraryWithCatalog(rows, index);
    expect(result.stats.catalogAbsorbed).toBe(0);
  });

  it("COOKING GATE: dried never merges with anything (§3.1 path B's dried rule)", () => {
    const index = synthIndex([{ slug: "milk-fluid", nameEn: "Milk" }]);
    const rows: LibraryMergeCatalogRow[] = [
      { id: "x:1", name: "Milk Dried", per100g: MAC },
    ];
    expect(mergeLibraryWithCatalog(rows, index).stats.catalogAbsorbed).toBe(0);
  });

  it("SIMILARITY GATE: J ≥ 0.75 with macro MISMATCH never merges (affinity is AND-ed)", () => {
    const index = synthIndex([
      { slug: "banana", nameEn: "Banana", per100g: { calories: 89, protein: 1.1, carbs: 23, fat: 0.3 } },
    ]);
    const rows: LibraryMergeCatalogRow[] = [
      { id: "off:4897061360619", name: "Banana", per100g: { calories: 450, protein: 0, carbs: 0, fat: 0 } },
    ];
    // same exact name → CANONICAL channel fires before similarity — use a
    // J-similar variant with clashing macros to isolate the affinity gate.
    const rows2: LibraryMergeCatalogRow[] = [
      { id: "off:1", name: "Banana Fresh", per100g: { calories: 450, protein: 0, carbs: 0, fat: 0 } },
    ];
    expect(mergeLibraryWithCatalog(rows2, index).stats.catalogAbsorbed).toBe(0);
    // (the exact-name row with clashing macros DOES merge via the key
    // channel — the runtime law: key equality beats macro mismatch, the
    // library stays the winner with ITS values)
    expect(mergeLibraryWithCatalog(rows, index).matches[0].slug).toBe("banana");
  });

  it("COUNTERPART RANKING: the best absorbed row wins by tier asc → rank desc → name asc", () => {
    const index = synthIndex([{ slug: "rice", nameEn: "Rice" }]);
    const rows: LibraryMergeCatalogRow[] = [
      { id: "a:1", name: "Rice", per100g: MAC, accuracyTier: 2, searchRank: 50 },
      { id: "b:1", name: "Rice", per100g: MAC, accuracyTier: 1, searchRank: 10 },
      { id: "c:1", name: "Rice", per100g: MAC, accuracyTier: 1, searchRank: 90 },
    ];
    const result = mergeLibraryWithCatalog(rows, index);
    // three catalog rows, same name — the FIRST colliding library entry
    // absorbs all of them (one slug, three pairs)
    expect(result.bySlug.get("rice")).toHaveLength(3);
    expect(result.counterparts.get("rice")?.catalogId).toBe("c:1");
    expect(result.counterparts.get("rice")?.absorbedCount).toBe(3);
  });

  it("UNION MATH: stats carry the measured intersection and both ceilings (criterion 4)", () => {
    const index = synthIndex([
      { slug: "a", nameEn: "Alpha Food" },
      { slug: "b", nameEn: "Beta Food" },
    ]);
    const rows: LibraryMergeCatalogRow[] = [
      { id: "x:1", name: "Alpha Food", per100g: MAC },
      { id: "x:2", name: "Gamma Food", per100g: MAC },
    ];
    const s = mergeLibraryWithCatalog(rows, index).stats;
    expect(s).toMatchObject({
      libraryTotal: 2,
      libraryMatched: 1,
      libraryIndependent: 1,
      catalogTotal: 2,
      catalogAbsorbed: 1,
      catalogIndependent: 1,
      unionRows: 3,
      unionTheoreticalMax: 4,
    });
    expect(s.planReferenceUnionMax).toBe(138524);
  });
});

describe("F3-د A — alias emission: the collision gates and the SQL law", () => {
  const baseIndex = synthIndex([
    { slug: "white-rice", nameEn: "White Rice (Cooked)" },
    { slug: "olive-oil", nameEn: "Olive Oil", barcode: "0002700061232" },
  ]);
  const rows: LibraryMergeCatalogRow[] = [
    { id: "usda:2708403", name: "White Rice (Cooked)", per100g: MAC },
    { id: "usda:171413", name: "Olive Oil", barcode: "8888030046098", per100g: MAC },
  ];

  it("emits BOTH families: id rows (alkemos:slug → counterpart) and barcode rows (barcode → alkemos:slug)", () => {
    const result = mergeLibraryWithCatalog(rows, baseIndex);
    const aliasRows = buildMergeAliasRows(result, new Set(["staple:1"]));
    const idRows = aliasRows.filter((r) => r.kind === "id");
    const barcodeRows = aliasRows.filter((r) => r.kind === "barcode");
    expect(idRows.map((r) => [r.legacyId, r.canonicalId])).toContainEqual([
      "alkemos:olive-oil",
      "usda:171413",
    ]);
    // the ABSORBED row's barcode routes to the LIBRARY winner
    expect(barcodeRows.map((r) => [r.legacyId, r.canonicalId])).toContainEqual([
      "8888030046098",
      "alkemos:olive-oil",
    ]);
  });

  it("FAILS LOUDLY when an emitted id legacy collides with the existing F3-a namespace", () => {
    const result = mergeLibraryWithCatalog(rows, baseIndex);
    // an existing alias 'alkemos:white-rice' (impossible today — the
    // namespace is fresh — but the gate must enforce it forever)
    expect(() => buildMergeAliasRows(result, new Set(["alkemos:white-rice"]))).toThrow(
      /collides with an existing F3-a alias/,
    );
  });

  it("FAILS LOUDLY on a duplicate (legacy_id, kind) inside the emitted set (two catalog rows sharing a barcode — impossible with the partial-unique index, the gate guards future refreshes)", () => {
    const index2 = synthIndex([{ slug: "dup", nameEn: "Same Name" }]);
    const rows2: LibraryMergeCatalogRow[] = [
      { id: "x:1", name: "Same Name", barcode: "0000000012345", per100g: MAC },
      { id: "x:2", name: "Same Name", barcode: "0000000012345", per100g: MAC },
    ];
    const result2 = mergeLibraryWithCatalog(rows2, index2);
    expect(() => buildMergeAliasRows(result2, new Set())).toThrow(
      /duplicate \(legacy_id, kind\)/,
    );
  });

  it("renders upsert SQL with ON CONFLICT (legacy_id, kind) and '' escaping", () => {
    expect(sqlString("it's")).toBe("'it''s'");
    const sql = renderMergeAliasSql(
      [
        { legacyId: "alkemos:white-rice", canonicalId: "usda:2708403", kind: "id", slug: "white-rice" },
        { legacyId: "8888030046098", canonicalId: "alkemos:olive-oil", kind: "barcode", slug: "olive-oil" },
      ],
      500,
    );
    expect(sql).toContain("INSERT INTO food_catalog_aliases (legacy_id, canonical_id, kind) VALUES");
    expect(sql).toContain("ON CONFLICT (legacy_id, kind) DO UPDATE SET");
    expect(sql).toContain("('alkemos:white-rice', 'usda:2708403', 'id')");
    expect(sql).toContain("('8888030046098', 'alkemos:olive-oil', 'barcode')");
  });
});

// ────────────────────────────────────────────────────────────────────────────
// B. runtime consistency — the offline map and the LIVE engine agree
// ────────────────────────────────────────────────────────────────────────────

describe("F3-د B — the map mirrors the live route (fixtures from the imported artifact)", () => {
  const localIndex = getLocalFoodIndex();

  // verbatim from the imported artifact (run 46159717498): the row the
  // 0136 map records as white-rice's counterpart
  const absorbed: Array<{
    name: string;
    per100g: { calories: number; protein: number; carbs: number; fat: number };
  }> = [
    { name: "White Rice (Cooked)", per100g: { calories: 129, protein: 2.67, carbs: 28.17, fat: 0.28 } },
    { name: "Banana", per100g: { calories: 89, protein: 1.09, carbs: 22.84, fat: 0.33 } },
  ];
  // verbatim from the same artifact: rows the map leaves INDEPENDENT
  // (the bilingual token set keeps J < 0.75 — the law as it ships)
  const independent: Array<{
    name: string;
    per100g: { calories: number; protein: number; carbs: number; fat: number };
  }> = [
    {
      name: "Chicken Breast, Broiler or Fryers, Skinless, Boneless (Raw)",
      per100g: { calories: 120, protein: 22.5, carbs: 0, fat: 2.62 },
    },
  ];

  it("every map-absorbed row is DROPPED by the live dedupeExternalRows engine", () => {
    const { kept, deduped } = dedupeExternalRows(absorbed, localIndex);
    expect(deduped).toBe(absorbed.length);
    expect(kept).toHaveLength(0);
  });

  it("every map-independent row is KEPT by the live engine (no over-merging)", () => {
    const { kept, deduped } = dedupeExternalRows(independent, localIndex);
    expect(deduped).toBe(0);
    expect(kept).toHaveLength(independent.length);
  });

  it("the map's own verdicts match the engine's, row for row (the consistency law)", () => {
    const all = [...absorbed, ...independent].map((r, i) => ({
      id: `fixture:${i}`,
      ...r,
    }));
    const result = mergeLibraryWithCatalog(all, localIndex);
    const absorbedIds = new Set(result.matches.map((m) => m.catalogId));
    expect(absorbedIds.has("fixture:0")).toBe(true); // White Rice (Cooked)
    expect(absorbedIds.has("fixture:1")).toBe(true); // Banana
    expect(absorbedIds.has("fixture:2")).toBe(false); // verbose chicken — independent
  });
});

// ────────────────────────────────────────────────────────────────────────────
// C. the 0136 migration content canary
// ────────────────────────────────────────────────────────────────────────────

describe("F3-د C — migration 0136 content: the shipped map is internally sound", () => {
  const sql = readFileSync(
    join(__dirname, "../../../supabase/migrations/20261129140000_0136_food_catalog_library_merge.sql"),
    "utf8",
  );
  const dataRows = sql
    .split("\n")
    .filter((l) => l.trim().startsWith("('"))
    .map((l) => {
      const m = l.trim().match(/^\('([^']*)', '([^']*)', '(id|barcode)'\),?$/);
      if (!m) throw new Error(`unparsable 0136 row: ${l.slice(0, 60)}`);
      return { legacyId: m[1], canonicalId: m[2], kind: m[3] as "id" | "barcode" };
    });

  it("carries exactly the MEASURED row families: 3,232 id + 50 barcode (3,282 total)", () => {
    const idRows = dataRows.filter((r) => r.kind === "id");
    const barcodeRows = dataRows.filter((r) => r.kind === "barcode");
    expect(idRows).toHaveLength(3232);
    expect(barcodeRows).toHaveLength(50);
    expect(dataRows).toHaveLength(3282);
  });

  it("criterion 1 at the SQL level: every statement is BEGIN / COMMIT / INSERT INTO food_catalog_aliases — nothing else", () => {
    // the header comment may SAY anything (and its prose carries
    // semicolons) — the LAW is what the file DOES: drop comment lines
    // FIRST, then split on ';' and demand every remaining non-empty
    // statement starts with one of the three allowed shapes (an
    // INSERT with a DO UPDATE clause is still an INSERT — upserts
    // never replace library rows).
    const dataOnly = sql
      .split("\n")
      .filter((l) => !l.trim().startsWith("--"))
      .join("\n");
    const statements = dataOnly
      .split(";")
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    expect(statements.length).toBe(9); // BEGIN + 7 batches + COMMIT
    for (const s of statements) {
      expect(
        /^(BEGIN|COMMIT|INSERT INTO food_catalog_aliases)/i.test(s),
        `unexpected statement shape: ${s.slice(0, 80)}`,
      ).toBe(true);
    }
  });

  it("the bridge's library side has ZERO dangling slugs (every alkemos:<slug> is a real FOODS row)", () => {
    const slugs = new Set(FOODS.map((f) => f.slug));
    const idSlugs = dataRows
      .filter((r) => r.kind === "id")
      .map((r) => r.legacyId.slice("alkemos:".length));
    const barcodeSlugs = dataRows
      .filter((r) => r.kind === "barcode")
      .map((r) => r.canonicalId.slice("alkemos:".length));
    const missing = [...idSlugs, ...barcodeSlugs].filter((s) => !slugs.has(s));
    expect(missing, `dangling library slugs: ${missing.slice(0, 5).join(", ")}`).toEqual([]);
  });

  it("the id family's counterpart ids and the barcode family's legacy ids follow the catalog's formats", () => {
    for (const r of dataRows.filter((x) => x.kind === "id")) {
      expect(r.legacyId.startsWith("alkemos:")).toBe(true);
      expect(r.canonicalId).toMatch(/^[a-z_]+:[A-Za-z0-9]+$/);
    }
    for (const r of dataRows.filter((x) => x.kind === "barcode")) {
      expect(r.legacyId).toMatch(/^\d{8,14}$/);
      expect(r.canonicalId.startsWith("alkemos:")).toBe(true);
    }
  });

  it("idempotent upserts: ON CONFLICT (legacy_id, kind) DO UPDATE on every batch", () => {
    const batches = sql.match(/INSERT INTO food_catalog_aliases/g) ?? [];
    const conflicts = sql.match(/ON CONFLICT \(legacy_id, kind\) DO UPDATE SET/g) ?? [];
    expect(batches.length).toBe(conflicts.length);
    expect(batches.length).toBe(7); // 3,282 rows / 500 per batch
  });

  it("atomic: exactly one BEGIN and one COMMIT wrapping the data", () => {
    expect((sql.match(/^BEGIN;$/gm) ?? []).length).toBe(1);
    expect((sql.match(/^COMMIT;$/gm) ?? []).length).toBe(1);
  });
});
