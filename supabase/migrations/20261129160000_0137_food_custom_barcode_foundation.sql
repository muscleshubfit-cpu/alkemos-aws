-- ============================================================================
-- 20261129160000_0137_food_custom_barcode_foundation.sql
-- 0137 — OPENCALORY-F2B-BARCODE-SCAN (Wave 3 item 1 of the approved plan
--        docs/opencalory-integration-review-2026-11-28/ — owner order
--        2026-11-29 «نفّذ البند التالي غير المنفذ حسب ترتيب الخطة
--        المعتمدة في المستودع» = F2-ب: barcode scanning — the daily
--        friction killer: scan a packaged product instead of typing).
-- ============================================================================
-- WHAT THIS FILE DOES (idempotent):
--
--   1. food_custom — the member's OWN custom foods, created through the
--      HITL mini interface when a scanned barcode resolves to NO complete
--      row anywhere in the ladder (library aliases → food_catalog → live
--      Open Food Facts). Member-owned behind RLS (the plan's wording:
--      «جدول food_custom بملكية عضو وRLS»): owner full CRUD only, coach
--      has NO policy (the logged diary rows — with their frozen snapshots
--      — are the coach-visible truth of record, 0135's law), anon gets
--      NOTHING (revoked). The table starts EMPTY (members create their
--      own rows through the app, never a seed).
--
--   2. The barcode column — normalized EAN-13 (UPC-A zero-padded by the
--      shared normalizeBarcode law, client AND server), 8-14 digits
--      CHECK-guarded at the DB level (belt-and-braces under the route's
--      server-side format check — acceptance criterion 2). UNIQUE per
--      (user_id, barcode) PARTIAL (NULL barcodes stay unlimited): the
--      member's second completion of the same product UPSERTS over the
--      first — his latest manual truth wins for HIM.
--
--   3. food_logs.source CHECK extension — adds 'custom' (a row logged
--      from the member's own saved custom food; source_id carries the
--      food_custom row id). This is the sanctioned schema-evolution
--      path: migration 0135's FILE is never edited (the edit-guard law)
--      — the constraint is dropped and re-created HERE with the four
--      historical values plus the new one, additively (existing rows
--      unaffected: every stored value remains valid under the new CHECK).
--
-- Migration law compliance (AGENTS §6 — all in this same commit):
-- INDEX.md row + types.ts table + probe row in
-- scripts/db/migration_probes.py (strong: swagger table + barcode/user
-- columns — the born-empty private-table posture of 0135) + canary test
-- src/lib/__tests__/barcode-scan.test.ts.
-- ============================================================================

-- ============================================================
-- 1) food_custom — the member's own custom foods (F2-ب)
-- ============================================================
create table if not exists public.food_custom (
  id uuid primary key default gen_random_uuid(),
  -- the member (RLS owner). FK cascade: a deleted profile takes his
  -- custom foods with him (the 0001 / 0135 precedent).
  user_id uuid not null references public.profiles(id) on delete cascade,
  -- normalized EAN-13 when the food was born from a barcode scan;
  -- NULL for a purely hand-typed custom food (both are first-class).
  -- 8-14 digits, DB-guarded (the shared normalizeBarcode law).
  barcode text check (barcode is null or barcode ~ '^[0-9]{8,14}$'),
  -- the member-typed identity (the HITL truth — no external dataset).
  name text not null,
  name_ar text,
  brand text,
  -- the member-completed per-100g macros (the values HE reviewed and
  -- confirmed — acceptance criterion 4's manual completion). The diary
  -- freezes its own snapshot at logging time (0135's law) — these
  -- columns are the REUSABLE master for future scans, not history.
  calories real not null check (calories >= 0),
  protein real not null check (protein >= 0),
  carbs real not null check (carbs >= 0),
  fat real not null check (fat >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- One custom food per (member, barcode) — the upsert key: a
-- re-completion of the same product replaces the member's earlier
-- manual truth. A FULL unique index (not partial) on purpose: the
-- client upserts through PostgREST's ON CONFLICT (user_id, barcode),
-- which can only infer a full index — and PostgreSQL's default
-- NULLS DISTINCT keeps multiple NULL-barcode rows (pure hand-typed
-- custom foods) legal under the same index.
create unique index if not exists food_custom_user_barcode_uniq
  on public.food_custom (user_id, barcode);

-- The member's recency/list path (future surfaces: custom-food chips).
create index if not exists food_custom_user_created_idx
  on public.food_custom (user_id, created_at);

-- ============================================================
-- 2) RLS — member full CRUD on own rows (the plan's ownership);
--    no coach policy BY DESIGN; anon revoked
-- ============================================================
alter table public.food_custom enable row level security;

-- Deterministic policy reset (the 0065 PART A pattern): drop ANY
-- policy on this table first, so the end-state is exactly the four
-- named policies below no matter what a partial re-run looked like.
do $$
declare r record;
begin
  for r in
    select policyname from pg_policies
    where schemaname = 'public' and tablename = 'food_custom'
  loop
    execute format('drop policy if exists %I on public.food_custom', r.policyname);
  end loop;
end $$;

-- The member: own rows only, full CRUD (his custom foods are his).
drop policy if exists food_custom_owner_select on public.food_custom;
create policy food_custom_owner_select on public.food_custom
  for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists food_custom_owner_insert on public.food_custom;
create policy food_custom_owner_insert on public.food_custom
  for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists food_custom_owner_update on public.food_custom;
create policy food_custom_owner_update on public.food_custom
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists food_custom_owner_delete on public.food_custom;
create policy food_custom_owner_delete on public.food_custom
  for delete to authenticated
  using (auth.uid() = user_id);

-- Grants (the 0135 posture): private member data — anon gets NOTHING,
-- authenticated gets exactly the CRUD the owner policies gate.
revoke all on public.food_custom from anon;
grant select, insert, update, delete on public.food_custom to authenticated;

-- ============================================================
-- 3) food_logs.source CHECK extension — add 'custom' (additive:
--    0135's file stays untouched; the constraint evolves HERE)
-- ============================================================
-- 0135's inline CHECK created the constraint under the default name
-- food_logs_source_check. Drop-if-exists + re-create with the four
-- historical values plus 'custom' — idempotent statement by statement.
alter table public.food_logs drop constraint if exists food_logs_source_check;
alter table public.food_logs add constraint food_logs_source_check
  check (source in ('library', 'catalog', 'openfoodfacts', 'manual', 'custom'));
