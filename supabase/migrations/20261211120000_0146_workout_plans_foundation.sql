-- ============================================================================
-- 20261211120000_0146_workout_plans_foundation.sql
-- 0146 — RESOURCES-UNIFY-INPLACE-USE (owner order 2026-12-11 «نفّذ مرحلة
--        التوسع الشامل لتجربة الإضافة والاستخدام داخل Alkemos»): the
--        workout planner's OWN save destination — the exact meal_plans
--        twin (RUN_ON_SUPABASE_ORIGINAL_0008 precedent, modernized to the
--        0135+ idempotent style). The manual workout planner
--        (/workout-planner — the /meal-planner twin) builds its draft in
--        localStorage (mhe:workout-planner-draft) for everyone; SAVING
--        the plan requires an account and lands HERE, owner-scoped, with
--        the tier caps mirrored 1:1 from the meal planner
--        (workoutPlannerMaxSaved: free 1 / premium 10 / pro 50 /
--        coaching 50 — memberships.ts, the same commit).
-- ============================================================================
-- WHAT THIS FILE DOES (schema-only, idempotent, ZERO touch of any existing
-- table/policy/index; the table starts EMPTY — rows are born ONLY from the
-- member's own explicit «حفظ الخطة» press through
-- POST /api/tools/save-workout-plan after its zod + tier gates):
--
--   1. workout_plans — the member's saved manual workout plans. Columns
--      mirror meal_plans one-for-one where the domains correspond:
--        plan_data jsonb NOT NULL — { days: [{ name, items: [{ name,
--          exerciseSlug, sets, reps }] }] } (the draft's own shape —
--          the WorkoutExercise contract the app's plan surfaces already
--          use: name + sets + reps);
--        day_count / total_sets / total_exercises int — the honest
--          denormalized aggregates the save route computes (the
--          total_calories/meal_count law of meal_plans, translated to
--          the training domain — no invented nutrition);
--        title text — the member's own plan name.
--
--   2. RLS — the meal_plans posture verbatim: owner-only full CRUD for
--      authenticated (insert/select/update/delete all gated on
--      auth.uid() = user_id), NOTHING for anon (no policy, no grant).
--      The service role (the save/list APIs) bypasses RLS by design.
--
--   3. One index for the two hot paths (the 0008 precedent):
--      (user_id, created_at desc) — the profile's saved-plans list and
--      the save route's count-current cap check.
--
-- Migration law compliance (AGENTS §6 — all in this same commit):
-- INDEX.md row + types.ts table + probe row in
-- scripts/db/migration_probes.py (strong: swagger table + the
-- plan_data/day_count columns that define the contract — the born-empty
-- private-table posture of 0135/0137) + canary test
-- src/lib/__tests__/resources-unify-inplace-use.test.ts.
-- ============================================================================

-- ============================================================
-- 1) workout_plans — the member's saved manual workout plans
-- ============================================================
create table if not exists public.workout_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text,
  -- The plan's own days/items shape (the draft's WorkoutDraft contract:
  -- days[].items[] = { name, exerciseSlug, sets, reps }). Frozen at save
  -- time — the same private-copy law as meal_plans.plan_data.
  plan_data jsonb not null,
  -- Denormalized aggregates the save route computes (no invention).
  day_count        int,
  total_sets       int,
  total_exercises  int,
  created_at timestamptz not null default now()
);

create index if not exists workout_plans_user_id_idx
  on public.workout_plans (user_id, created_at desc);

alter table public.workout_plans enable row level security;

-- Owner-only CRUD (the meal_plans policy set, verbatim posture).
drop policy if exists "Users can insert their own workout plans" on public.workout_plans;
create policy "Users can insert their own workout plans"
  on public.workout_plans for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can view their own workout plans" on public.workout_plans;
create policy "Users can view their own workout plans"
  on public.workout_plans for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can update their own workout plans" on public.workout_plans;
create policy "Users can update their own workout plans"
  on public.workout_plans for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own workout plans" on public.workout_plans;
create policy "Users can delete their own workout plans"
  on public.workout_plans for delete
  to authenticated
  using (auth.uid() = user_id);

-- Anon gets NOTHING (no grant, no policy — the 0135 posture).
grant select, insert, update, delete on public.workout_plans to authenticated;
