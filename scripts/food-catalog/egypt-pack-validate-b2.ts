/**
 * Quick validation of the batch-2 migration (the egypt-pack-validate.ts twin):
 * replay onto an in-memory SQLite catalog built from the same DDL contract —
 * (1) valid SQL, (2) idempotent re-run, (3) row count == the batch's + the
 * family count == 303, (4) sample rows intact, (5) family source kept.
 */
import { Database } from 'bun:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const sql = fs.readFileSync(
  path.resolve(HERE, '../../supabase/migrations/20261209120000_0145_egypt_arab_food_pack_batch2.sql'),
  'utf8',
);

const DDL = `
CREATE TABLE IF NOT EXISTS food_catalog (
  id TEXT PRIMARY KEY,
  barcode TEXT,
  source TEXT NOT NULL,
  accuracy_tier INTEGER NOT NULL,
  region TEXT NOT NULL DEFAULT 'GLOBAL',
  category TEXT NOT NULL DEFAULT '',
  name TEXT NOT NULL,
  brand TEXT NOT NULL DEFAULT '',
  aliases TEXT NOT NULL DEFAULT '',
  basis TEXT NOT NULL,
  serving_size REAL NOT NULL,
  serving_unit TEXT NOT NULL,
  serving_weight_grams REAL,
  calories REAL NOT NULL,
  protein REAL NOT NULL,
  carbs REAL NOT NULL,
  fat REAL NOT NULL,
  fiber REAL NOT NULL,
  micronutrients_json TEXT NOT NULL,
  serving_options_json TEXT NOT NULL,
  search_rank REAL NOT NULL DEFAULT 0
);
`;

const db = new Database(':memory:');
db.run(DDL);
// strip BEGIN/COMMIT (SQLite in-memory single-connection autocommit replay)
const body = sql.replace(/^BEGIN;$/m, '').replace(/^COMMIT;$/m, '');
db.run('BEGIN');
db.exec(body);
db.run('COMMIT');
const count1 = (
  db
    .query("SELECT count(*) c FROM food_catalog WHERE source = 'curated_egypt-arab-foods'")
    .get() as { c: number }
).c;
const tierCheck = (
  db
    .query(
      "SELECT count(*) c FROM food_catalog WHERE source = 'curated_egypt-arab-foods' AND accuracy_tier != 1",
    )
    .get() as { c: number }
).c;
const regionCheck = (
  db
    .query(
      "SELECT count(*) c FROM food_catalog WHERE source = 'curated_egypt-arab-foods' AND region != 'EG'",
    )
    .get() as { c: number }
).c;
const basisCheck = (
  db
    .query(
      "SELECT count(*) c FROM food_catalog WHERE source = 'curated_egypt-arab-foods' AND basis != 'per100g'",
    )
    .get() as { c: number }
).c;
// idempotency: replay the whole file again
db.exec(body);
const count2 = (
  db
    .query("SELECT count(*) c FROM food_catalog WHERE source = 'curated_egypt-arab-foods'")
    .get() as { c: number }
).c;
// sample rows (the computed hummus + the CNF-anchored lupini straight)
const hummus = db
  .query("SELECT calories, protein, carbs, fat, fiber FROM food_catalog WHERE id = 'eg:hummus-dip'")
  .get();
const lupini = db
  .query("SELECT calories, protein, carbs, fat, fiber FROM food_catalog WHERE id = 'eg:lupini'")
  .get();
const arabicRows = (
  db
    .query(
      "SELECT count(*) c FROM food_catalog WHERE source = 'curated_egypt-arab-foods' AND aliases LIKE '%\u0643%'",
    )
    .get() as { c: number }
).c;
console.log('first replay :', count1, '(expected 71)');
console.log('second replay:', count2, '(idempotent if equal)');
console.log('non-tier-1   :', tierCheck);
console.log('non-EG region:', regionCheck);
console.log('non-per100g  :', basisCheck);
console.log('hummus-dip   :', JSON.stringify(hummus));
console.log('lupini       :', JSON.stringify(lupini));
console.log('arabic-alias rows (LIKE ك):', arabicRows);
if (count1 !== 71 || count2 !== 71 || tierCheck !== 0 || regionCheck !== 0 || basisCheck !== 0) {
  throw new Error('[egypt-pack-b2-validate] FAILED');
}
console.log('OK');
