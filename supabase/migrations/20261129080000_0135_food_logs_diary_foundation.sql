-- ============================================================================
-- 20261129080000_0135_food_logs_diary_foundation.sql
-- 0135 — OPENCALORY-F2A-FOOD-DIARY (Wave 2 item 1 of the approved plan
--        docs/opencalory-integration-review-2026-11-28/ — owner order
--        2026-11-29 «نفّذ البند التالي غير المنفذ حسب ترتيب الخطة
--        المعتمدة في المستودع» = F2-أ: the member food diary — the
--        retention engine the later waves (barcode / meal scan /
--        analytics) all write into).
-- ============================================================================
-- WHAT THIS FILE DOES (schema-only, idempotent — ZERO touch of any
-- existing table/policy/index; the table starts EMPTY: members create
-- their own rows through the app, never a seed):
--
--   1. food_logs — one row per logged food item. The NUTRITION SNAPSHOT
--      (jsonb, the per100g record the member saw at logging time) is
--      FROZEN INTO THE ROW: a later edit of the library or the open
--      catalog can never rewrite history (acceptance criterion 1 — the
--      day totals are denormalized macros computed from the row's OWN
--      snapshot at write time, so the read path never joins any food
--      table).
--
--   2. Indexes for the two hot paths (acceptance criterion 4 — the day
--      read ≤200ms):
--      a) (user_id, log_date) — the day view + copy-day source reads;
--      b) (user_id, created_at) — the frequent-items recency scan.
--
--   3. RLS (the plan's exact wording — member full CRUD on own rows +
--      coach READ over assigned clients via public.is_coach_over):
--      - owner: SELECT / INSERT / UPDATE / DELETE with
--        auth.uid() = user_id (INSERT/UPDATE under WITH CHECK);
--      - coach: SELECT-only via public.is_coach_over(user_id) — the
--        SECURITY DEFINER stable function granted to authenticated
--        (0030 precedent; admins are coach-over-everyone by its own
--        definition — the plan names this exact function);
--      - the coach has NO write policy on this table BY DESIGN (F5-ج
--        coach dashboards are read-only surfaces of a later wave);
--      - anon gets NOTHING (revoked) — the diary is private member
--        data, unlike the public-read catalog tables of 0123.
--
-- Migration law compliance (AGENTS §6 — all in this same commit):
-- INDEX.md row + types.ts table + probe row in
-- scripts/db/migration_probes.py (strong: swagger table + snapshot /
-- day / macro columns) + canary test
-- src/lib/__tests__/food-logs-diary.test.ts.
-- ============================================================================

-- ============================================================
-- 1) food_logs — the member's food diary (F2-أ)
-- ============================================================
create table if not exists public.food_logs (
  id uuid primary key default gen_random_uuid(),
  -- the member (RLS owner). FK cascade: a deleted profile takes his
  -- diary with him (the 0001 progress_entries / 0095 audit precedent).
  user_id uuid not null references public.profiles(id) on delete cascade,
  -- the diary DAY the member navigated to — a plain calendar DATE the
  -- member chooses (no timezone math; timestamps below stay UTC per
  -- the 2026-11-21 UTC-TIME-LAW).
  log_date date not null,
  -- the meal period the entry was logged under.
  meal text not null default 'snack'
    check (meal in ('breakfast', 'lunch', 'dinner', 'snack')),
  -- food identity, frozen at logging time (what the member picked).
  name text not null,
  name_ar text,
  -- 'library' (Alkemos FOODS) | 'catalog' (food_catalog row) |
  -- 'openfoodfacts' (live OFF row) | 'manual' (the raw-add quick
  -- action — a food typed by hand, no search).
  source text not null default 'manual'
    check (source in ('library', 'catalog', 'openfoodfacts', 'manual')),
  -- library slug / catalog id — kept for provenance ONLY; no FK and no
  -- join on the read path (the snapshot below is the truth of record).
  source_id text,
  -- normalized EAN-13 when the picked row carried one (F2-ب barcode
  -- scanning lands on this same table in a later wave).
  barcode text,
  -- the logged quantity in grams (the single scaling knob; serving
  -- options are F1-ب, a later wave).
  grams real not null check (grams > 0),
  -- THE NUTRITION SNAPSHOT — the per100g record frozen at logging
  -- time: {"calories":165,"protein":31,"carbs":0,"fat":3.6,"fiber":0,
  -- "sugar":0}. Acceptance criterion 1: editing the library or the
  -- catalog later NEVER rewrites a logged row — the row never reads
  -- any food table again.
  nutrition_snapshot jsonb not null
    check ((nutrition_snapshot->>'calories') is not null),
  -- denormalized macros computed from the row's OWN snapshot × grams
  -- at write time — the day totals SUM these without parsing jsonb
  -- (acceptance criterion 4) and stay honest history under any later
  -- catalog edit (criterion 1).
  calories real not null,
  protein real not null,
  carbs real not null,
  fat real not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Hot path a) the day read: WHERE user_id = ? AND log_date = ?
create index if not exists food_logs_user_date_idx
  on public.food_logs (user_id, log_date);

-- Hot path b) the frequent-items recency scan: last N rows of a member
create index if not exists food_logs_user_created_idx
  on public.food_logs (user_id, created_at);

-- ============================================================
-- 2) RLS — member full CRUD on own rows + coach read via
--    public.is_coach_over (the plan's exact contract)
-- ============================================================
alter table public.food_logs enable row level security;

-- Deterministic policy reset (the 0065 PART A pattern): drop ANY
-- policy on this table first, so the end-state is exactly the five
-- named policies below no matter what a partial re-run looked like.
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

-- PART B — the member: own rows only, full CRUD (the diary is his).
-- (each policy is ALSO explicitly drop-if-exists'd before its create —
-- the 0001 belt-and-braces on top of the PART A sweep, so a partial
-- re-run is deterministic statement by statement.)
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

-- PART C — the coach: READ-only over his assigned clients through the
-- plan-named relation (is_coach_over = assigned coach OR admin — the
-- repo's own 0030 SECURITY DEFINER stable function). No INSERT/UPDATE/
-- DELETE policy exists for the coach: RLS blocks all three by absence,
-- exactly like the 0065 immutable-ledger posture — the coach SURFACES
-- (F5-ج) read, they never write a client's diary.
drop policy if exists food_logs_coach_read on public.food_logs;
create policy food_logs_coach_read on public.food_logs
  for select to authenticated
  using (public.is_coach_over(user_id));

-- PART D — grants (belt-and-braces, the 0064/0065 pattern): the diary
-- is private member data — anon gets NOTHING (unlike 0123's public
-- catalog reads), and authenticated gets exactly the CRUD the owner
-- policies above already gate (RLS stays the real boundary; the grants
-- just fail any anon attempt LOUDLY with permission denied).
revoke all on public.food_logs from anon;
grant select, insert, update, delete on public.food_logs to authenticated;
