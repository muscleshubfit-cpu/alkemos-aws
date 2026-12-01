/**
 * Quick validation of the F3-ج migration: replay onto an in-memory SQLite
 * catalog built from the same DDL contract (the fork's validate.ts pattern,
 * scoped to this pack): (1) valid SQL, (2) idempotent re-run, (3) row count
 * == the pack's, (4) sample rows intact.
 */
import { Database } from 'bun:sqlite';
import fs from 'node:fs';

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

const sql = fs.readFileSync(
  '/home/z/my-project/alkemos-aws/supabase/migrations/20261130235000_0142_egypt_arab_food_pack.sql',
  'utf8',
);
const db = new Database(':memory:');
db.run(DDL);
// strip BEGIN/COMMIT (SQLite in-memory single-connection autocommit replay)
const body = sql.replace(/^BEGIN;$/m, '').replace(/^COMMIT;$/m, '');
db.run('BEGIN');
db.exec(body);
db.run('COMMIT');
const count1 = db.query("SELECT count(*) c FROM food_catalog WHERE source = 'curated_egypt-arab-foods'").get();
const tierCheck = db.query("SELECT count(*) c FROM food_catalog WHERE source = 'curated_egypt-arab-foods' AND accuracy_tier != 1").get();
const regionCheck = db.query("SELECT count(*) c FROM food_catalog WHERE source = 'curated_egypt-arab-foods' AND region != 'EG'").get();
const basisCheck = db.query("SELECT count(*) c FROM food_catalog WHERE source = 'curated_egypt-arab-foods' AND basis != 'per100g'").get();
// idempotency: replay the whole file again
db.exec(body);
const count2 = db.query("SELECT count(*) c FROM food_catalog WHERE source = 'curated_egypt-arab-foods'").get();
// sample rows
const koshari = db.query("SELECT calories, protein, carbs, fat, serving_weight_grams FROM food_catalog WHERE id = 'eg:koshari'").get();
const baladi = db.query("SELECT calories, protein, carbs FROM food_catalog WHERE id = 'eg:baladi-bread'").get();
const arabic = db.query("SELECT count(*) c FROM food_catalog WHERE source = 'curated_egypt-arab-foods' AND aliases LIKE '%\xD9\x83%'").get();
console.log('first replay :', count1);
console.log('second replay:', count2, '(idempotent if equal)');
console.log('non-tier-1   :', tierCheck);
console.log('non-EG region:', regionCheck);
console.log('non-per100g  :', basisCheck);
console.log('koshari      :', JSON.stringify(koshari));
console.log('baladi-bread :', JSON.stringify(baladi));
console.log('arabic-alias rows (LIKE ك):', arabic);
