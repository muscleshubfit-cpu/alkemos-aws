/**
 * food-catalog-source-index.migration-contract.test.ts — 0153 canary
 * (MIGRATION-GATE-57014 STABILITY, owner order 2026-12-27
 * «IMAGE-ALT-INTEGRITY + GOVERNANCE-GATES-CLOSURE» — بند بوابة الهجرات).
 *
 * Pins every object the migration law (AGENTS §6) requires to ship in the
 * SAME commit, mirroring the food-catalog-migration-contract.test.ts
 * text-contract pattern (the notifications-retention/539 precedent: read
 * the sources as text, assert the law objects):
 *
 *   A. THE SQL CONTRACT — 0153 creates the composite index
 *      food_catalog_source_id_idx (source, id) with `if not exists`
 *      (idempotent by construction — a re-run is a no-op), touches NO
 *      other object (additive-only: no policies, no triggers, no RPC
 *      edits, no row writes) and carries the measured 57014 evidence in
 *      its header (8 failing gate runs + the live 11.76s/6.5s/0.755s
 *      reads against the 0.7s indexed floor).
 *   B. THE PROBE ROW — scripts/db/migration_probes.py registers 0153 as
 *      a WEAK rest_rows probe (an index is not PostgREST-observable — the
 *      honest-strength class) pinning the curated_egypt-arab-foods
 *      family end-state at the deep offset=302 walk, and the migration
 *      file name matches the registry row exactly.
 *   C. THE INDEX LEDGER — supabase/migrations/INDEX.md carries the 0153
 *      row.
 */
import { describe, expect, it } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const MIGRATION_FILE =
  "supabase/migrations/20261227154000_0153_food_catalog_source_id_index.sql";
const read = (rel: string): string =>
  readFileSync(join(process.cwd(), rel), "utf8");

describe("0153 food_catalog_source_id_idx — migration contract (0153 canary)", () => {
  it("A1: the migration file exists and creates exactly the composite (source, id) index", () => {
    expect(existsSync(join(process.cwd(), MIGRATION_FILE))).toBe(true);
    const sql = read(MIGRATION_FILE);
    // idempotent by construction — a re-run is a no-op
    expect(sql).toMatch(
      /create\s+index\s+if\s+not\s+exists\s+food_catalog_source_id_idx\s+on\s+public\.food_catalog\s+\(source,\s*id\)/i,
    );
  });

  it("A2: additive-only — no policy/trigger/RPC/data writes in 0153", () => {
    const sql = read(MIGRATION_FILE).toLowerCase();
    for (const forbidden of [
      "create policy",
      "drop policy",
      "create trigger",
      "create or replace function",
      "insert into",
      "update ",
      "delete from",
      "alter table",
    ]) {
      expect(sql).not.toContain(forbidden);
    }
  });

  it("A3: the header carries the measured 57014 evidence (not assumptions)", () => {
    const sql = read(MIGRATION_FILE);
    expect(sql).toContain("57014");
    expect(sql).toContain("11.76s"); // the live cold read above the ~8s timeout
    expect(sql).toContain("148,042"); // the unindexed seq-scan surface
    expect(sql).toContain("curated_egypt-arab-foods"); // the affected family
  });

  it("B1: the probe registry carries the 0153 row with the weak deep-walk", () => {
    const probes = read("scripts/db/migration_probes.py");
    expect(probes).toContain(MIGRATION_FILE.split("/").pop() as string);
    expect(probes).toContain("0153 FOOD-CATALOG-SOURCE-ID-INDEX");
    expect(probes).toContain('"strength": "weak"');
    // the deep family walk only a >=303-row family serves
    expect(probes).toContain("&order=id.asc&limit=1&offset=302");
  });

  it("C1: INDEX.md carries the 0153 row", () => {
    const index = read("supabase/migrations/INDEX.md");
    expect(index).toContain("| 0153 |");
    expect(index).toContain("`20261227154000_0153_food_catalog_source_id_index.sql`");
  });

  it("D1: idempotency double-run contract — `if not exists` appears once and the statement list is exactly the index", () => {
    const sql = read(MIGRATION_FILE);
    // strip comments FIRST (a `;` inside a comment must never split a
    // statement), then split — the surviving DDL must be exactly one idempotent index.
    const statements = sql
      .replace(/--[^\n]*/g, "")
      .split(";")
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    expect(statements).toHaveLength(1);
    expect(statements[0]).toMatch(
      /^create\s+index\s+if\s+not\s+exists\s+food_catalog_source_id_idx/i,
    );
  });
});
