-- ============================================================================
-- 20261130150300_0141_food_custom_fiber_clean_stack_guard.sql
-- 0141 — OPENCALORY-F2D-REVIEW-FIXES clean-stack guard (Phase 554 — the
--        0111/0113 precedent class, verbatim): the db-migrate validate job
--        (run #49, commit d02d840) ran the migration chain on the throwaway
--        local Supabase stack and 0140 FAILED as a NEW (hard-gated) file:
--          ERROR: relation "public.food_custom" does not exist
--        Root cause: on a clean stack the BASELINE file 0137 (food_custom's
--        creator) fails in its single transaction — its final statement
--        extends the food_logs source CHECK, and food_logs never landed
--        there (0135 belongs to the documented pre-repo drift family: the
--        manual-era chain cannot bootstrap a fresh database —
--        docs/DB-MIGRATION-PIPELINE-2026-10-27.md §4) — so the whole 0137
--        transaction, food_custom included, rolls back, and 0140's
--        unguarded `alter table public.food_custom` dies at parse time.
--        0140 itself is IMMUTABLE: pushed, ledger-applied and probe-verified
--        on PRODUCTION (the fiber column measured live in the PostgREST
--        spec — migration_state GREEN, deploy #299's migrate gate).
--
-- WHAT THIS FILE DOES (additive + idempotent — the 0107/0111 pattern):
--   1. Re-asserts food_custom in its MEASURED production shape (0137's
--      creation + 0140's fiber): `create table if not exists` with the
--      full column set. On production: a verified no-op (the table exists
--      — 0137 applied + 0140's fiber probed). On a clean stack: the table
--      EXISTS before this file's re-assertions, so the chain is
--      self-sufficient from here on.
--      NO FK to profiles here (the 0111 clean-stack-guard law: the guard's
--      create only ever executes on a throwaway stack, and coupling it to
--      the profiles precondition would make the guard fragile; production
--      keeps 0137's FK untouched — this CREATE never runs there).
--   2. Re-asserts the two indexes of 0137 (the upsert key + the recency
--      path) — no-ops wherever they exist.
--   3. Re-asserts 0140's body VERBATIM (the fiber column + the fiber CHECK
--      + the four NOT VALID macro upper-bounds) — no-op where 0140 applied.
--   4. Restores 0137's RLS posture idempotently (owner-only CRUD, no coach
--      policy BY DESIGN, anon revoked) — the deterministic policy reset.
--      The food_logs source CHECK (0137 part 3) is deliberately NOT
--      re-asserted: food_logs does not exist on a clean stack (that exact
--      statement is what rolls 0137 back there), it is already applied on
--      production, and this chain does not need it.
--
-- Idempotent: safe to re-run (IF NOT EXISTS / drop-if-exists everywhere).
-- No data is modified or removed. Applied by the repo-owned pipeline.
-- Migration law (same commit): INDEX.md row + probe row in
-- scripts/db/migration_probes.py (strong: swagger table + fiber column —
-- both already true on production, so the state gate is green) + canary
-- (src/lib/__tests__/label-ocr.test.ts — the 0141 contract block).
-- ============================================================================

-- ============================================================
-- 1) food_custom — the full MEASURED production shape
--    (0137's creation + 0140's fiber) — clean-stack guard
-- ============================================================
create table if not exists public.food_custom (
  id uuid primary key default gen_random_uuid(),
  -- the member (RLS owner). NO FK here on purpose (the 0111 guard law);
  -- production's live FK from 0137 is untouched — this CREATE is a
  -- verified no-op there.
  user_id uuid not null,
  -- normalized EAN-13 when born from a barcode scan; NULL for a purely
  -- hand-typed custom food (both first-class).
  barcode text check (barcode is null or barcode ~ '^[0-9]{8,14}$'),
  -- the member-typed identity (the HITL truth — no external dataset).
  name text not null,
  name_ar text,
  brand text,
  -- the member-completed per-100g macros (the F2-ب contract).
  calories real not null check (calories >= 0),
  protein real not null check (protein >= 0),
  carbs real not null check (carbs >= 0),
  fat real not null check (fat >= 0),
  -- 0140: the member-completed per-100g fiber (NULL = no fiber data).
  fiber real,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 0137's indexes, re-asserted (the upsert key + the recency path).
create unique index if not exists food_custom_user_barcode_uniq
  on public.food_custom (user_id, barcode);

create index if not exists food_custom_user_created_idx
  on public.food_custom (user_id, created_at);

-- ============================================================
-- 2) 0140's body, VERBATIM re-assertion (no-op where 0140 applied)
-- ============================================================
alter table public.food_custom
  add column if not exists fiber real;

alter table public.food_custom
  drop constraint if exists food_custom_fiber_check;
alter table public.food_custom
  add constraint food_custom_fiber_check
  check (fiber is null or (fiber >= 0 and fiber <= 80));

alter table public.food_custom
  drop constraint if exists food_custom_calories_upper;
alter table public.food_custom
  add constraint food_custom_calories_upper
  check (calories <= 5000) not valid;

alter table public.food_custom
  drop constraint if exists food_custom_protein_upper;
alter table public.food_custom
  add constraint food_custom_protein_upper
  check (protein <= 100) not valid;

alter table public.food_custom
  drop constraint if exists food_custom_carbs_upper;
alter table public.food_custom
  add constraint food_custom_carbs_upper
  check (carbs <= 100) not valid;

alter table public.food_custom
  drop constraint if exists food_custom_fat_upper;
alter table public.food_custom
  add constraint food_custom_fat_upper
  check (fat <= 100) not valid;

-- ============================================================
-- 3) 0137's RLS posture, idempotent re-assertion (owner-only CRUD)
-- ============================================================
alter table public.food_custom enable row level security;

-- Deterministic policy reset (the 0065 PART A pattern — same as 0137).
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

-- Grants (the 0135/0137 posture): private member data — anon gets
-- NOTHING, authenticated gets exactly the CRUD the policies gate.
revoke all on public.food_custom from anon;
grant select, insert, update, delete on public.food_custom to authenticated;
