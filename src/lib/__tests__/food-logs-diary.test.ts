import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  macrosFromSnapshot,
  buildLogInsert,
  dayTotals,
  mealRows,
  rescaleRow,
  frequentItems,
  copyDayInserts,
  MEAL_KEYS,
  type NutritionSnapshot,
} from "@/lib/data/food-logs";
import type { FoodLog } from "@/lib/supabase/types";

/**
 * food-logs-diary.test.ts — F2-أ canary (openCalory integration review
 * Wave 2 item 1 «يومية الطعام اليومية» — owner order 2026-11-29 «نفّذ
 * البند التالي غير المنفذ حسب ترتيب الخطة المعتمدة في المستودع»).
 *
 * Pins the FIVE acceptance criteria of 04-PHASED-PLAN-AR.md §F2-أ:
 *
 *   (1) «لقطة التغذية لا تتأثر بتحرير الكتالوج لاحقًا» — the snapshot
 *       is FROZEN into the row at logging time; mutating the source
 *       food object afterwards (the "catalog edit") never reaches the
 *       logged row, and a grams edit re-scales from the row's OWN
 *       snapshot.
 *   (2) «صفر كتابة من متصفح غير مالك الصف» — pinned at the SQL layer
 *       (the RLS contract: owner-only CRUD under auth.uid() = user_id +
 *       coach SELECT-only via is_coach_over + anon revoked) and by the
 *       module's import law (no food-table read on any write path);
 *       the LIVE browser proof is the frame's test-account battery.
 *   (3) «واجهة عربية/إنجليزية كاملة» — wiring pins: the view is built
 *       bilingual (isAr ternaries like the meal-planner precedent),
 *       the nav label exists in BOTH dictionaries.
 *   (4) «قراءة يوم ≤200ms» — the read path is one indexed query (the
 *       (user_id, log_date) index pinned below) with plain-column
 *       sums (dayTotals parses no jsonb) — the live number is measured
 *       by the frame's closure battery and reported in the closure
 *       report.
 *   (5) «الأفعال السريعة الثلاثة تعمل» — raw add (a compose path with
 *       NO search dependency), copy day (full-day mapping), pin
 *       frequent items (deterministic grouping).
 */

const MIGRATION = readFileSync(
  join(process.cwd(), "supabase/migrations/20261129080000_0135_food_logs_diary_foundation.sql"),
  "utf8",
);
const VIEW = readFileSync(
  join(process.cwd(), "src/components/views/DiaryView.tsx"),
  "utf8",
);
const PAGE = readFileSync(
  join(process.cwd(), "src/app/(app)/(authed)/diary/page.tsx"),
  "utf8",
);
const NAV = readFileSync(join(process.cwd(), "src/hooks/use-nav.tsx"), "utf8");
const APP_LAYOUT = readFileSync(
  join(process.cwd(), "src/components/AppLayout.tsx"),
  "utf8",
);
const I18N = readFileSync(join(process.cwd(), "src/lib/i18n.tsx"), "utf8");
const TYPES = readFileSync(
  join(process.cwd(), "src/lib/supabase/types.ts"),
  "utf8",
);
const DATA_LAYER = readFileSync(
  join(process.cwd(), "src/lib/data/food-logs.ts"),
  "utf8",
);

// ── fixtures ─────────────────────────────────────────────────────────
const chicken: NutritionSnapshot = {
  calories: 165,
  protein: 31,
  carbs: 0,
  fat: 3.6,
  fiber: 0,
  sugar: 0,
};

const row = (over: Partial<FoodLog> = {}): FoodLog => ({
  id: "log-1",
  user_id: "user-a",
  log_date: "2026-11-29",
  meal: "lunch",
  name: "Chicken Breast",
  name_ar: "صدور دجاج",
  source: "library",
  source_id: "chicken-breast",
  barcode: null,
  grams: 150,
  nutrition_snapshot: { ...chicken },
  calories: 248,
  protein: 47,
  carbs: 0,
  fat: 5,
  created_at: "2026-11-29T10:00:00.000Z",
  updated_at: "2026-11-29T10:00:00.000Z",
  ...over,
});

// ==========================================================================
// §1 — criterion 1: the frozen snapshot (the honest-history law)
// ==========================================================================
describe("F2-أ criterion 1 — the nutrition snapshot is frozen at logging time", () => {
  it("computes macros from the snapshot × grams (100g = the snapshot itself)", () => {
    expect(macrosFromSnapshot(chicken, 100)).toEqual({
      calories: 165,
      protein: 31,
      carbs: 0,
      fat: 4, // 3.6 rounds to 4
    });
  });

  it("scales linearly with grams", () => {
    const m = macrosFromSnapshot(chicken, 200);
    expect(m.calories).toBe(330);
    expect(m.protein).toBe(62);
  });

  it("a LATER EDIT of the picked food object never reaches the built row (the catalog-edit immunity)", () => {
    const liveCatalogRow = { ...chicken }; // what the search returned
    const insert = buildLogInsert({
      user_id: "user-a",
      log_date: "2026-11-29",
      meal: "dinner",
      name: "Chicken Breast",
      source: "catalog",
      source_id: "usda:1105904",
      grams: 150,
      snapshot: liveCatalogRow,
    });
    // …later, the catalog row is corrected/edited upstream…
    liveCatalogRow.calories = 999;
    liveCatalogRow.protein = 999;
    // …the logged row keeps what the member actually logged…
    expect(insert.nutrition_snapshot).toEqual({
      calories: 165,
      protein: 31,
      carbs: 0,
      fat: 3.6,
      fiber: 0,
      sugar: 0,
    });
    expect(insert.calories).toBe(248); // 165 × 1.5
    expect(insert.protein).toBe(47); // 31 × 1.5 — NOT 999-based
  });

  it("a grams edit re-scales from the ROW'S OWN snapshot, never from any live source", () => {
    const log = row();
    // the "catalog" now says something completely different…
    const next = rescaleRow(log, 250);
    expect(next.grams).toBe(250);
    expect(next.calories).toBe(413); // 165 × 2.5 from the row's own 165
    expect(next.protein).toBe(78); // 31 × 2.5
  });

  it("dayTotals sums PLAIN columns — no jsonb parsing on the read path", () => {
    const logs = [
      row({ calories: 248, protein: 47, carbs: 0, fat: 5 }),
      row({ id: "log-2", meal: "snack", calories: 100, protein: 10, carbs: 12, fat: 3 }),
    ];
    const t = dayTotals(logs);
    expect(t.calories).toBe(348);
    expect(t.protein).toBe(57);
    expect(t.carbs).toBe(12);
    expect(t.fat).toBe(8);
  });
});

// ==========================================================================
// §2 — criterion 2: the RLS contract (SQL-layer pins; the LIVE browser
//      proof is the frame's test-account battery, reported in the
//      closure report)
// ==========================================================================
describe("F2-أ criterion 2 — RLS: zero writes from a non-owner browser", () => {
  it("enables RLS on food_logs", () => {
    expect(MIGRATION).toMatch(/alter table public\.food_logs enable row level security/);
  });

  it("the member owns his rows: SELECT/INSERT/UPDATE/DELETE all gated on auth.uid() = user_id", () => {
    expect(MIGRATION).toMatch(
      /create policy food_logs_owner_select on public\.food_logs\s+for select to authenticated\s+using \(auth\.uid\(\) = user_id\)/,
    );
    expect(MIGRATION).toMatch(
      /create policy food_logs_owner_insert on public\.food_logs\s+for insert to authenticated\s+with check \(auth\.uid\(\) = user_id\)/,
    );
    expect(MIGRATION).toMatch(
      /create policy food_logs_owner_update on public\.food_logs\s+for update to authenticated\s+using \(auth\.uid\(\) = user_id\)\s+with check \(auth\.uid\(\) = user_id\)/,
    );
    expect(MIGRATION).toMatch(
      /create policy food_logs_owner_delete on public\.food_logs\s+for delete to authenticated\s+using \(auth\.uid\(\) = user_id\)/,
    );
  });

  it("the coach reads through the plan-named relation is_coach_over — and has NO write policy", () => {
    expect(MIGRATION).toMatch(
      /create policy food_logs_coach_read on public\.food_logs\s+for select to authenticated\s+using \(public\.is_coach_over\(user_id\)\)/,
    );
    // every policy on this table: exactly the five named ones — no
    // coach insert/update/delete exists BY DESIGN.
    const policies = MIGRATION.match(/create policy (\w+) on public\.food_logs/g) ?? [];
    expect(policies.sort()).toEqual(
      [
        "create policy food_logs_coach_read on public.food_logs",
        "create policy food_logs_owner_delete on public.food_logs",
        "create policy food_logs_owner_insert on public.food_logs",
        "create policy food_logs_owner_select on public.food_logs",
        "create policy food_logs_owner_update on public.food_logs",
      ].sort(),
    );
    expect(MIGRATION).not.toMatch(/food_logs_coach_(insert|update|delete)/);
  });

  it("anon gets NOTHING (revoked) — the diary is private member data", () => {
    expect(MIGRATION).toMatch(/revoke all on public\.food_logs from anon/);
    expect(MIGRATION).toMatch(
      /grant select, insert, update, delete on public\.food_logs to authenticated/,
    );
  });

  it("the deterministic reset drops ANY pre-existing policy first (the 0065 pattern)", () => {
    expect(MIGRATION).toMatch(
      /select policyname from pg_policies\s+where schemaname = 'public' and tablename = 'food_logs'/,
    );
  });

  it("the data layer never reads a food table on any path (no catalog join can rewrite history)", () => {
    expect(DATA_LAYER).not.toMatch(/from\("food_catalog"\)/);
    expect(DATA_LAYER).not.toMatch(/from\("nutrient_reference"\)/);
    expect(DATA_LAYER).not.toMatch(/@\/lib\/foods/);
  });
});

// ==========================================================================
// §3 — criteria 4+5 (structure): the indexes and the quick actions
// ==========================================================================
describe("F2-أ — the day-read substrate (criterion 4) and the quick actions (criterion 5)", () => {
  it("carries the (user_id, log_date) day-read index + the (user_id, created_at) recency index", () => {
    expect(MIGRATION).toMatch(
      /create index if not exists food_logs_user_date_idx\s+on public\.food_logs \(user_id, log_date\)/,
    );
    expect(MIGRATION).toMatch(
      /create index if not exists food_logs_user_created_idx\s+on public\.food_logs \(user_id, created_at\)/,
    );
  });

  it("raw add works WITHOUT any search (a manual source row builds from typed numbers)", () => {
    const insert = buildLogInsert({
      user_id: "user-a",
      log_date: "2026-11-29",
      meal: "snack",
      name: "Homemade Koshari Plate",
      source: "manual",
      grams: 300,
      snapshot: { calories: 180, protein: 6, carbs: 30, fat: 4 },
    });
    expect(insert.source).toBe("manual");
    expect(insert.source_id).toBeNull();
    expect(insert.calories).toBe(540); // 180 × 3
    expect(insert.carbs).toBe(90);
  });

  it("copy day maps EVERY source row to the target day with the same frozen snapshot and meal", () => {
    const source = [
      row({ id: "s1", meal: "breakfast", grams: 100, calories: 165 }),
      row({ id: "s2", meal: "lunch", grams: 200, calories: 330 }),
      row({ id: "s3", meal: "snack", name: "Greek Yogurt", grams: 150, calories: 90 }),
    ];
    const inserts = copyDayInserts(source, "2026-11-30", "user-a");
    expect(inserts).toHaveLength(3);
    for (const [i, ins] of inserts.entries()) {
      expect(ins.log_date).toBe("2026-11-30");
      expect(ins.meal).toBe(source[i].meal);
      expect(ins.grams).toBe(source[i].grams);
      expect(ins.nutrition_snapshot).toEqual(source[i].nutrition_snapshot); // same values…
      expect(ins.nutrition_snapshot).not.toBe(source[i].nutrition_snapshot); // …but a frozen COPY
      expect(ins.user_id).toBe("user-a");
    }
  });

  it("pin: frequent items group deterministically (count desc, recency, name) and cap at the limit", () => {
    const logs = [
      row({ name: "Chicken Breast", created_at: "2026-11-29T10:00:00Z", grams: 150 }),
      row({ name: "Chicken Breast", created_at: "2026-11-28T10:00:00Z", grams: 200 }),
      row({ name: "Chicken Breast", created_at: "2026-11-27T10:00:00Z", grams: 180 }),
      row({ name: "Oats", created_at: "2026-11-29T09:00:00Z" }),
      row({ name: "oats", created_at: "2026-11-29T08:00:00Z" }), // case-folded into the same group
      row({ name: "Rice", created_at: "2026-11-26T10:00:00Z" }),
    ];
    const top = frequentItems(logs, 2);
    expect(top.map((t) => t.name)).toEqual(["Chicken Breast", "Oats"]);
    expect(top[0].count).toBe(3);
    expect(top[0].grams).toBe(150); // the MOST RECENT portion wins the default
    expect(top[1].count).toBe(2);
  });

  it("mealRows filters the four meal periods (the day view's grouping)", () => {
    const logs = [
      row({ meal: "breakfast" }),
      row({ id: "x2", meal: "lunch" }),
      row({ id: "x3", meal: "lunch" }),
      row({ id: "x4", meal: "snack" }),
    ];
    expect(mealRows(logs, "lunch")).toHaveLength(2);
    expect(mealRows(logs, "dinner")).toHaveLength(0);
    expect(MEAL_KEYS).toEqual(["breakfast", "lunch", "dinner", "snack"]);
  });
});

// ==========================================================================
// §4 — criterion 3 + wiring: the bilingual surface and its routes
// ==========================================================================
describe("F2-أ criterion 3 + wiring — full AR/EN surface, routable, navigable", () => {
  it("the view is bilingual the meal-planner way (isAr ternaries across the surface)", () => {
    expect(VIEW).toMatch(/const isAr = lang === "ar"/);
    expect(VIEW).toMatch(/isAr \? "يومية الطعام" : "Food Diary"/);
    // the four meal periods carry BOTH dictionaries (MEAL_META) and the
    // display picks by language
    expect(VIEW).toMatch(/breakfast: \{ ar: "الفطور", en: "Breakfast"/);
    expect(VIEW).toMatch(/lunch: \{ ar: "الغداء", en: "Lunch"/);
    expect(VIEW).toMatch(/dinner: \{ ar: "العشاء", en: "Dinner"/);
    expect(VIEW).toMatch(/snack: \{ ar: "الوجبة الخفيفة", en: "Snack"/);
    expect(VIEW).toMatch(/\{isAr \? MEAL_META\[meal\]\.ar : MEAL_META\[meal\]\.en\}/);
    expect(VIEW).toMatch(/isAr \? "نسخ يوم" : "Copy day"/);
    expect(VIEW).toMatch(/isAr \? "إضافة خام" : "Raw add"/);
    expect(VIEW).toMatch(/isAr \? "الأصناف المتكررة" : "Frequent foods"/);
  });

  it("the diary search consumes the unified route (Wave 1) with the member's language", () => {
    expect(VIEW).toMatch(/\/api\/food-search\?q=\$\{encodeURIComponent\(q\)\}&lang=\$\{isAr \? "ar" : "en"\}/);
  });

  it("the page renders DiaryView under the authed (noindex) group", () => {
    expect(PAGE).toMatch(/import \{ DiaryView \} from "@\/components\/views\/DiaryView"/);
    expect(PAGE).toMatch(/return <DiaryView \/>/);
  });

  it("the router knows the diary view (real URL /diary, back-button friendly)", () => {
    expect(NAV).toMatch(/\| "diary"/);
    // F5-هـ (2026-12-03): the nutrition-profile view joined the known
    // list between the diary and plans — the pin evolved with the tree.
    expect(NAV).toMatch(/"progress", "diary", "nutrition-profile", "plans"/);
  });

  it("the member nav carries the diary entry", () => {
    expect(APP_LAYOUT).toMatch(/\{ to: "diary", label: t\("nav\.diary"\), emoji: "🍽️" \}/);
  });

  it("the nav label exists in BOTH dictionaries", () => {
    expect(I18N).toMatch(/"nav\.diary": "Food Diary"/);
    expect(I18N).toMatch(/"nav\.diary": "يومية الطعام"/);
  });

  it("types.ts carries the table + the row type (the migration law)", () => {
    expect(TYPES).toMatch(/food_logs: \{/);
    expect(TYPES).toMatch(/export type FoodLog = Database\["public"\]\["Tables"\]\["food_logs"\]\["Row"\]/);
    expect(TYPES).toMatch(/nutrition_snapshot: NutritionSnapshotJson/);
  });
});

// ==========================================================================
// §5 — migration hygiene pins (the 0123 canary precedent)
// ==========================================================================
describe("F2-أ — migration hygiene (idempotent, scoped, frozen)", () => {
  it("is idempotent (if not exists on every create; policies drop-then-create)", () => {
    const bareCreates =
      MIGRATION.match(/create (?:table|index) (?!if not exists)public\.food_logs/g) ?? [];
    expect(bareCreates).toEqual([]); // table + indexes carry if not exists…
    // …and every policy is explicitly dropped before its recreate (the
    // 0001 belt-and-braces on top of the 0065 sweep — partial re-runs
    // stay deterministic statement by statement).
    const policyNames = [...MIGRATION.matchAll(/create policy (food_logs_\w+) on/g)].map(
      (m) => m[1],
    );
    expect(policyNames.sort()).toEqual(
      [
        "food_logs_coach_read",
        "food_logs_owner_delete",
        "food_logs_owner_insert",
        "food_logs_owner_select",
        "food_logs_owner_update",
      ].sort(),
    );
    for (const p of policyNames) {
      expect(MIGRATION).toContain(`drop policy if exists ${p} on public.food_logs`);
    }
  });

  it("touches NO existing table (zero alter/drop on anything but food_logs)", () => {
    const foreignTargets = MIGRATION.match(
      /(?:alter table|drop table|drop index|drop policy if exists \w+ on) (?!public\.food_logs)public\.\w+/g,
    );
    // the deterministic reset loop drops policies ON food_logs only
    expect(foreignTargets ?? []).toEqual([]);
  });

  it("the snapshot column is structurally guarded (calories key present)", () => {
    expect(MIGRATION).toMatch(
      /nutrition_snapshot jsonb not null\s+check \(\(nutrition_snapshot->>'calories'\) is not null\)/,
    );
  });

  it("FK cascades to profiles (a deleted profile takes his diary)", () => {
    expect(MIGRATION).toMatch(
      /user_id uuid not null references public\.profiles\(id\) on delete cascade/,
    );
  });

  it("meal + source are CHECK-constrained and grams is positive", () => {
    expect(MIGRATION).toMatch(/check \(meal in \('breakfast', 'lunch', 'dinner', 'snack'\)\)/);
    expect(MIGRATION).toMatch(
      /check \(source in \('library', 'catalog', 'openfoodfacts', 'manual'\)\)/,
    );
    expect(MIGRATION).toMatch(/grams real not null check \(grams > 0\)/);
  });

  it("ZERO source-project reference on any user-facing surface (constraint 5)", () => {
    for (const [name, src] of [
      ["view", VIEW],
      ["page", PAGE],
    ] as const) {
      expect(src.toLowerCase()).not.toContain("opencalory");
    }
    // internal repo files (tests/docs/migrations) are the EXPLICIT
    // exception — only user-facing surfaces are bound by the law.
  });
});
