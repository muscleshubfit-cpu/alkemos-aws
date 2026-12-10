-- ============================================================================
-- 20261211150000_0148_food_logs_diary_clean_stack_guard.sql
-- 0148 — FINAL-CORRECTIVE-REVIEW clean-stack guard (owner order 2026-12-11
--        «نفّذ مراجعة تصحيحية نهائية لمرحلة التوسع، دون إعادة تنفيذ ما
--        اكتمل» — البند 2): the db-migrate validate job RED on push dc2d43b1
--        (GitHub run 48639454116, job 149484693690 — "Chain reality check"
--        step) ran the migration chain on the throwaway local Supabase
--        stack and 0147 FAILED as a NEW (hard-gated) file:
--          ERROR: relation "public.food_logs" does not exist
--
-- ROOT CAUSE (measured from that run's log, not assumed): on a clean
-- stack the BASELINE file 0135 (food_logs' creator) fails in its single
-- transaction — its coach-read policy calls public.is_coach_over(),
-- which never landed there: 0072 (is_coach_over's auto-era creator)
-- itself rolled back at `site_coach_of` creation (its language-sql body
-- validates public.site_coach_assignments at CREATE time and that table
-- is missing — 0067, its creator, failed earlier in the same documented
-- pre-repo drift family), so 0135 rolls back whole, food_logs never
-- exists, and 0147's bare ALTER dies at parse time. Production carries
-- the table LIVE since 0135 — 0147 applied cleanly there (ledger +
-- all 51 probes green, deploy dc2d43b1's migrate gate), so ZERO
-- correction is needed for production: the applied 0135/0137/0147 stay
-- untouched (the 2026-11-10 immutable-after-landing law) and THIS file
-- is the sanctioned fix class — the 0111/0141/0143 clean-stack-guard
-- precedent, exactly as the 0147 landing documented its future
-- treatment («أول ميجريشن مستقبلي يمس food_logs»).
--
-- WHAT THIS FILE DOES (additive + idempotent — the 0141 pattern):
--   1. Re-asserts food_logs in its MEASURED production shape (0135's
--      creation + 0147's six-value source CHECK): `create table if not
--      exists` with the full column set. On production: a verified no-op
--      (the table exists — 0135 applied, 0147's CHECK probed). On a
--      clean stack: the table EXISTS before this file's later
--      re-assertions, so the chain is self-sufficient from here on.
--      NO FK to profiles here (the 0111/0141 guard law: the guard's
--      create only ever executes on a throwaway stack, and coupling it
--      to the profiles precondition would make the guard fragile;
--      production keeps 0135's live FK untouched — this CREATE never
--      runs there).
--   2. Re-asserts 0135's two hot-path indexes — no-ops wherever they
--      exist.
--   3. Re-asserts the source CHECK at its FINAL six-value live form
--      (0147's shape: the four historical values + 'custom' + 'recipe')
--      — drop-if-exists + re-create: on production an identical-shape
--      no-op (the 0141-proven class), on a clean stack it aligns the
--      born table to the production end-state in the same statement.
--   4. Restores 0135's RLS posture idempotently (owner full CRUD; the
--      deterministic 0065 PART A policy sweep). The coach-read policy
--      follows the 0143 law: created verbatim where is_coach_over
--      exists (production — live since 0030), honestly SKIPPED with a
--      NOTICE where it does not (the clean stack — deny-by-absence,
--      the same posture as every other coach surface there).
--   5. Grants (0135's posture): anon gets NOTHING, authenticated gets
--      exactly the CRUD the owner policies gate.
--
-- No data is modified or removed. Applied by the repo-owned pipeline.
-- Migration law (same commit): INDEX.md row + probe row in
-- scripts/db/migration_probes.py (strong, structural — the 0141 twin:
-- the table + the source provenance pair, both already true on
-- production so the state gate stays green) + canary
-- (src/lib/__tests__/saved-plan-limit-fail-closed.test.ts — the 0148
-- contract block: six-value CHECK, no-FK guard law, pg_proc coach
-- guard).
-- ============================================================================

-- ============================================================
-- 1) food_logs — the full MEASURED production shape
--    (0135's creation + 0147's six-value CHECK) — clean-stack guard
-- ============================================================
create table if not exists public.food_logs (
  id uuid primary key default gen_random_uuid(),
  -- the member (RLS owner). NO FK here on purpose (the 0111/0141 guard
  -- law); production's live FK from 0135 is untouched — this CREATE is
  -- a verified no-op there.
  user_id uuid not null,
  -- the diary DAY the member navigated to (0135's own words — no
  -- timezone math; timestamps stay UTC per the 2026-11-21 UTC-TIME-LAW).
  log_date date not null,
  -- the meal period the entry was logged under (0135 verbatim).
  meal text not null default 'snack'
    constraint food_logs_meal_check
    check (meal in ('breakfast', 'lunch', 'dinner', 'snack')),
  -- food identity, frozen at logging time (0135 verbatim).
  name text not null,
  name_ar text,
  -- the FINAL six-value live form (0147's shape): the four historical
  -- values + 'custom' (0137) + 'recipe' (0147). Named explicitly so the
  -- re-assertion below is deterministic on both stacks.
  source text not null default 'manual'
    constraint food_logs_source_check
    check (source in ('library', 'catalog', 'openfoodfacts', 'manual', 'custom', 'recipe')),
  -- library slug / catalog id / recipe id — provenance ONLY (0135's
  -- own law: no FK and no join on the read path; the snapshot below is
  -- the truth of record).
  source_id text,
  -- normalized EAN-13 when the picked row carried one (0135 verbatim).
  barcode text,
  -- the logged quantity in grams (the single scaling knob).
  grams real not null check (grams > 0),
  -- THE NUTRITION SNAPSHOT — the per100g record frozen at logging time
  -- (0135 verbatim: a later edit of any source never rewrites history).
  nutrition_snapshot jsonb not null
    check ((nutrition_snapshot->>'calories') is not null),
  -- denormalized macros computed from the row's OWN snapshot × grams at
  -- write time (0135 verbatim).
  calories real not null,
  protein real not null,
  carbs real not null,
  fat real not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 0135's hot paths, re-asserted (the day read + the recency scan).
create index if not exists food_logs_user_date_idx
  on public.food_logs (user_id, log_date);

create index if not exists food_logs_user_created_idx
  on public.food_logs (user_id, created_at);

-- ============================================================
-- 2) The source CHECK at its FINAL six-value live form
--    (0147's shape) — identical-shape no-op on production
-- ============================================================
alter table public.food_logs drop constraint if exists food_logs_source_check;
alter table public.food_logs add constraint food_logs_source_check
  check (source in ('library', 'catalog', 'openfoodfacts', 'manual', 'custom', 'recipe'));

-- ============================================================
-- 3) 0135's RLS posture, idempotent re-assertion
--    (owner full CRUD; the deterministic policy sweep)
-- ============================================================
alter table public.food_logs enable row level security;

-- Deterministic policy reset (the 0065 PART A pattern — same as 0135):
-- drop ANY policy on this table first, so the end-state is exactly the
-- five named policies below no matter what a partial re-run looked like.
do $$
declare r record;
begin
  for r in
    select policyname from pg_policies
    where schemaname = 'public' and tablename = 'food_logs'
  loop
    execute format('drop policy if exists %I on public.food_logs', r.policyname);
  end loop;
end $$;

-- The member: own rows only, full CRUD (the diary is his) — 0135
-- verbatim (each policy explicitly drop-if-exists'd before its create,
-- belt-and-braces on top of the sweep above).
drop policy if exists food_logs_owner_select on public.food_logs;
create policy food_logs_owner_select on public.food_logs
  for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists food_logs_owner_insert on public.food_logs;
create policy food_logs_owner_insert on public.food_logs
  for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists food_logs_owner_update on public.food_logs;
create policy food_logs_owner_update on public.food_logs
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists food_logs_owner_delete on public.food_logs;
create policy food_logs_owner_delete on public.food_logs
  for delete to authenticated
  using (auth.uid() = user_id);

-- The coach: READ-only over his assigned clients (0135's plan-named
-- relation). The 0143 law: is_coach_over is a MANUAL-era function —
-- created verbatim where it exists (production, live since 0030),
-- honestly skipped with a NOTICE where it does not (the clean stack:
-- deny-by-absence, the same posture as every other coach surface
-- there — 0078 et al).
do $$
begin
  if exists (
    select 1 from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'is_coach_over'
  ) then
    execute 'create policy food_logs_coach_read on public.food_logs'
      || ' for select to authenticated'
      || ' using (public.is_coach_over(user_id))';
  else
    raise notice 'clean-stack guard (0148): public.is_coach_over does not exist here — food_logs_coach_read is skipped (production carries the function live since 0030; the 0143 precedent)';
  end if;
end $$;

-- Grants (0135's posture): the diary is private member data — anon
-- gets NOTHING, authenticated gets exactly the CRUD the owner policies
-- above already gate.
revoke all on public.food_logs from anon;
grant select, insert, update, delete on public.food_logs to authenticated;
