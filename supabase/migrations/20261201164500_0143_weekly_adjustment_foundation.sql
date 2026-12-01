-- ============================================================================
-- 20261201164500_0143_weekly_adjustment_foundation.sql
-- 0143 — OPENCALORY-F5B-WEEKLY-CARD (Wave 5 item 2 of the approved plan
--        docs/opencalory-integration-review-2026-11-28/ — owner order
--        2026-12-01/02 «انتقل إلى البند التالي F5-ب (البطاقة الأسبوعية)
--        حسب ترتيب الخطة المعتمدة في المستودع. نفّذه كاملاً…» = F5-ب:
--        the member's weekly check-in card over the adaptive-TDEE engine
--        (F5-أ 557) — the recommendation surface with the EXPLICIT-press
--        acceptance, its audit ledger, and the once-a-week timing gate.
-- ============================================================================
-- WHAT THIS FILE DOES (schema-only + ONE service-role RPC, idempotent —
-- ZERO touch of any existing table/policy/index/function; the table starts
-- EMPTY: rows are born ONLY from the member's own explicit press through
-- the verified API route):
--
--   1. nutrition_goal_adjustments — THE APPEND-ONLY AUDIT LEDGER of every
--      accepted weekly adjustment (plan 04 §F5-ب acceptance criterion 2:
--      «التعديل يسجل بسجل تدقيق»). One row per acceptance, carrying the
--      FULL provenance: the baseline before, the applied target after,
--      the delta, the window's observed TDEE + weekly rate + readiness
--      counters, the COMPLETE WeeklyAdjustmentOutcome snapshot (the F5-أ
--      union — feasible proposal with its exact 4/4/9 macros, or the
--      honest refusal with its blocking arithmetic), the goal delta used,
--      and the single legal source 'member_press'. NO update/delete
--      policy exists for ANY role — the ledger is write-once history
--      (the 0065 plan_swaps / 0135 posture: member SELECT + coach SELECT
--      via public.is_coach_over, writes happen ONLY through the RPC below
--      after the route's server-side recomputation; anon gets NOTHING).
--
--   2. accept_weekly_adjustment(...) — THE atomic acceptance door (the
--      0138 enqueue_meal_scan pattern): advisory-locked once-a-week
--      timing gate (plan 04 §F5-ب criterion 4: «التوقيت: مرة/أسبوع كحد
--      أقصى» — a rolling cooldown in DAYS, arrived as a parameter from
--      the TS layer's single source) + the adoptable-calorie floor
--      (the owner order's safety law: a recommendation below the floor
--      is NEVER adoptable as a normal recommendation without specialist
--      supervision — the route refuses first with the bilingual guidance;
--      the RPC re-refuses atomically, defense in depth) + the ledger
--      INSERT in ONE transaction. SECURITY DEFINER with a pinned
--      search_path, executable by the SERVICE ROLE ONLY (browsers/anon/
--      authenticated are revoked — the eligibility, recomputation and
--      payload validation live in the TS route BEFORE the RPC is ever
--      called; the RPC itself is the timing/safety atomicity layer,
--      never a public door).
--
--   3. One index for the two hot paths: (user_id, accepted_at DESC) —
--      the timing gate's latest-row read AND the target ladder's rung-0
--      effective-budget read (fetchMemberTargets, the same commit).
--
--   CLEAN-STACK GUARD (the 0111/0141 precedent — discovered by the
--   db-migrate test-stack gate on the first push): the coach-read
--   policy calls public.is_coach_over(user_id), a MANUAL-era function
--   (0030A) that does not exist on a freshly bootstrapped test stack
--   (the documented manual-family cascade — the same class that makes
--   baseline 0135/0137 fail there). Production has carried the function
--   live since 0030 (0135/0065 policies use it), so the policy is
--      · created VERBATIM wherever the function exists (production),
--      · skipped with an explicit NOTICE where it does not (a clean
--        test stack) — the file stays self-sufficient on a fresh
--        database, exactly the 0141 clean-stack-guard law. The member
--        policy has no such dependency and always applies.
--
-- WHY A DEDICATED LEDGER (not a row in the 0019 audit_log): the central
-- audit_log is the FINANCIAL-tables trigger trail, coach-readable only;
-- a member's own goal history must be readable by HIM (and by his coach)
-- — the 0065 append-only ledger posture with full provenance columns is
-- the repo's own audit-trail pattern for member-facing history.
--
-- Migration law compliance (AGENTS §6 — all in this same commit):
-- INDEX.md row + types.ts (table + RPC) + probe row in
-- scripts/db/migration_probes.py (strong: swagger table + delta/outcome
-- columns + the RPC) + canary src/lib/__tests__/weekly-card-f5b.test.ts.
-- ============================================================================

-- ============================================================
-- 1) nutrition_goal_adjustments — the append-only audit ledger
-- ============================================================
create table if not exists public.nutrition_goal_adjustments (
  id uuid primary key default gen_random_uuid(),
  -- the member (RLS owner). FK cascade: a deleted profile takes his goal
  -- history with him (the 0001 progress_entries / 0135 food_logs law).
  user_id uuid not null references public.profiles(id) on delete cascade,
  -- the acceptance moment (server clock, UTC — the repo time law).
  accepted_at timestamptz not null default now(),
  -- the member's target BEFORE this acceptance (the proposal's baseline).
  baseline_calories integer not null check (baseline_calories > 0),
  -- the baseline macros snapshot {protein,carbs,fat,fiber?}.
  baseline_macros jsonb not null,
  -- the APPLIED daily calorie target (the accepted proposal's level).
  applied_calories integer not null check (applied_calories > 0),
  -- the applied macros snapshot {protein,carbs,fat,fiber} — the F5-أ
  -- exact-sum law: 4·protein + 4·carbs + 9·fat == applied_calories.
  applied_macros jsonb not null,
  -- applied − baseline. The F5-أ weekly cap rides the STORAGE LAYER too:
  -- a ledger row can never claim a shift beyond ±200 (the engine's own
  -- law, enforced again at rest).
  delta_calories integer not null
    check (delta_calories >= -200 and delta_calories <= 200),
  -- the window's observed TDEE (the F5-أ clamp band, enforced at rest).
  observed_tdee real not null check (observed_tdee >= 1000 and observed_tdee <= 6000),
  -- the window's trend slope × 7 (kg/week).
  weekly_rate_kg real not null,
  -- the readiness counters snapshot {loggedFoodDays, weighInDays,
  -- spanDays} — the calibration state the acceptance was judged on.
  window_counters jsonb not null,
  -- the COMPLETE WeeklyAdjustmentOutcome snapshot (the F5-أ union as
  -- accepted — feasible with its proposal, never anything else here,
  -- but stored whole for honest provenance).
  outcome_snapshot jsonb not null,
  -- the goal delta the proposal was computed with (platform law:
  -- detectGoalAdjustmentPct × observedTdee).
  goal_delta_kcal integer not null default 0,
  -- the ONLY legal source: the member's own explicit press. No row is
  -- ever born from automation, a coach, or a batch.
  source text not null default 'member_press'
    check (source in ('member_press')),
  created_at timestamptz not null default now()
);

-- Hot path: the timing gate's latest-row read + the ladder's rung-0 read
-- (WHERE user_id = ? ORDER BY accepted_at DESC LIMIT 1).
create index if not exists nutrition_goal_adjustments_user_accepted_idx
  on public.nutrition_goal_adjustments (user_id, accepted_at desc);

-- ============================================================
-- 2) RLS — member reads his own history, coach reads his assigned
--    clients' history; NOBODY updates or deletes (append-only ledger)
-- ============================================================
alter table public.nutrition_goal_adjustments enable row level security;

-- Deterministic policy reset (the 0065/0135 pattern): drop ANY policy on
-- this table first, so the end-state is exactly the two named policies
-- below no matter what a partial re-run looked like.
do $$
declare r record;
begin
  for r in
    select policyname from pg_policies
    where schemaname = 'public' and tablename = 'nutrition_goal_adjustments'
  loop
    execute format('drop policy if exists %I on public.nutrition_goal_adjustments', r.policyname);
  end loop;
end $$;

-- PART B — the member: reads his OWN acceptance history (the audit trail
-- is his to see; criterion 2's record is member-visible by design).
drop policy if exists goal_adjustments_owner_select on public.nutrition_goal_adjustments;
create policy goal_adjustments_owner_select on public.nutrition_goal_adjustments
  for select to authenticated
  using (auth.uid() = user_id);

-- PART C — the coach: READ-only over his assigned clients through the
-- plan-named relation (is_coach_over = assigned coach OR admin — the
-- 0030 SECURITY DEFINER stable function; criterion 3's coach view). No
-- INSERT/UPDATE/DELETE policy exists for the coach — the coach SURFACES
-- read, they never accept on a client's behalf (the explicit press is
-- the member's alone).
-- CLEAN-STACK GUARD (0111/0141): the function is a manual-era object a
-- freshly bootstrapped test stack lacks (production has it live since
-- 0030) — the policy is created verbatim where the function exists and
-- skipped with a NOTICE where it does not, so this file is
-- self-sufficient on a clean database.
do $$
begin
  if exists (
    select 1 from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'is_coach_over'
  ) then
    execute 'drop policy if exists goal_adjustments_coach_read on public.nutrition_goal_adjustments';
    execute 'create policy goal_adjustments_coach_read on public.nutrition_goal_adjustments for select to authenticated using (public.is_coach_over(user_id))';
  else
    raise notice 'clean-stack guard: public.is_coach_over does not exist here — the coach-read policy is skipped (production carries the function live since 0030; the 0141 precedent)';
  end if;
end $$;

-- PART D — grants (belt-and-braces, the 0064/0065/0135 pattern): the
-- ledger is private member data — anon gets NOTHING, and authenticated
-- gets exactly the SELECT the two policies above already gate. There is
-- deliberately NO write grant and NO write policy for browsers: writes
-- happen ONLY through the service-role RPC below, after the route's
-- session verification + full server-side recomputation.
revoke all on public.nutrition_goal_adjustments from anon;
grant select on public.nutrition_goal_adjustments to authenticated;

-- ============================================================
-- 3) accept_weekly_adjustment — the atomic acceptance door
--    (advisory-locked timing gate + safety floor + the ledger insert)
-- ============================================================
create or replace function public.accept_weekly_adjustment(
  p_user_id uuid,
  p_cooldown_days int,
  p_min_adoptable_calories int,
  p_baseline_calories int,
  p_baseline_macros jsonb,
  p_applied_calories int,
  p_applied_macros jsonb,
  p_delta_calories int,
  p_observed_tdee real,
  p_weekly_rate_kg real,
  p_window_counters jsonb,
  p_outcome_snapshot jsonb,
  p_goal_delta_kcal int
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_last_accepted_at timestamptz;
  v_locked_until timestamptz;
  v_new_id uuid;
begin
  if p_user_id is null then
    return jsonb_build_object('ok', false, 'code', 'no_user');
  end if;

  -- Serialize ALL acceptances against each other: the timing check + the
  -- insert below are one indivisible unit — parallel presses see each
  -- other's rows and the once-a-week law can never be raced through (the
  -- 0138 concurrency pattern; the double-shift race where a second
  -- request rebases on the first one's row is structurally closed).
  perform pg_advisory_xact_lock(hashtext('weekly_adjustment_accept'));

  -- The once-a-week timing gate (criterion 4): a rolling cooldown from
  -- the member's LATEST acceptance. The policy NUMBER arrives from the
  -- TS layer's single source (weekly-card-shared.ts) — SQL is the atomic
  -- enforcer, not the policy home (the 0138 law).
  select accepted_at into v_last_accepted_at
  from public.nutrition_goal_adjustments
  where user_id = p_user_id
  order by accepted_at desc
  limit 1;

  if v_last_accepted_at is not null then
    v_locked_until := v_last_accepted_at + make_interval(days => p_cooldown_days);
    if now() < v_locked_until then
      return jsonb_build_object(
        'ok', false, 'code', 'weekly_locked',
        'accepted_at', v_last_accepted_at,
        'locked_until', v_locked_until
      );
    end if;
  end if;

  -- The adoptable-calorie floor (the owner order's safety law): a level
  -- below the floor is NEVER adoptable as a normal recommendation — the
  -- route refuses first with the specialist-supervision guidance; this
  -- atomic re-check is defense in depth (the same single-source number).
  if p_applied_calories < p_min_adoptable_calories then
    return jsonb_build_object(
      'ok', false, 'code', 'below_adoptable_floor',
      'applied_calories', p_applied_calories,
      'min_adoptable_calories', p_min_adoptable_calories
    );
  end if;

  -- The ledger insert (the audit record — criterion 2). The table's own
  -- CHECK constraints re-validate the weekly cap and the TDEE band at
  -- rest; a hostile caller cannot park an out-of-law row.
  insert into public.nutrition_goal_adjustments (
    user_id,
    baseline_calories, baseline_macros,
    applied_calories, applied_macros, delta_calories,
    observed_tdee, weekly_rate_kg, window_counters,
    outcome_snapshot, goal_delta_kcal, source
  ) values (
    p_user_id,
    p_baseline_calories, p_baseline_macros,
    p_applied_calories, p_applied_macros, p_delta_calories,
    p_observed_tdee, p_weekly_rate_kg, p_window_counters,
    p_outcome_snapshot, p_goal_delta_kcal, 'member_press'
  )
  returning id into v_new_id;

  return jsonb_build_object('ok', true, 'id', v_new_id, 'accepted_at', now());
end;
$$;

-- Service-role only (the 0138 pattern): browsers must never reach the
-- acceptance door directly — the TS route's session gate + full
-- server-side recomputation + bilingual honest refusals stand before it.
revoke all on function public.accept_weekly_adjustment(uuid, int, int, int, jsonb, int, jsonb, int, real, real, jsonb, jsonb, int) from public;
revoke all on function public.accept_weekly_adjustment(uuid, int, int, int, jsonb, int, jsonb, int, real, real, jsonb, jsonb, int) from anon;
revoke all on function public.accept_weekly_adjustment(uuid, int, int, int, jsonb, int, jsonb, int, real, real, jsonb, jsonb, int) from authenticated;
grant execute on function public.accept_weekly_adjustment(uuid, int, int, int, jsonb, int, jsonb, int, real, real, jsonb, jsonb, int) to service_role;

-- ── VERIFY (run after execution; every flag must be true) ────────────
-- select
--   to_regclass('public.nutrition_goal_adjustments') is not null as table_ok,
--   (select count(*) from pg_indexes where schemaname = 'public'
--      and tablename = 'nutrition_goal_adjustments') = 2 as indexes_ok,
--   exists (
--     select 1 from pg_policies
--     where schemaname = 'public' and tablename = 'nutrition_goal_adjustments'
--       and policyname in ('goal_adjustments_owner_select', 'goal_adjustments_coach_read')
--   ) as rls_ok,
--   not exists (
--     select 1 from pg_policies
--     where schemaname = 'public' and tablename = 'nutrition_goal_adjustments'
--       and cmd in ('INSERT', 'UPDATE', 'DELETE')
--   ) as no_write_policies_ok,
--   exists (
--     select 1 from pg_proc p
--     join pg_namespace n on n.oid = p.pronamespace
--     where n.nspname = 'public' and p.proname = 'accept_weekly_adjustment'
--   ) as rpc_ok,
--   not exists (
--     select 1 from information_schema.routine_privileges
--     where routine_schema = 'public' and routine_name = 'accept_weekly_adjustment'
--       and grantee in ('anon', 'authenticated') and privilege_type = 'EXECUTE'
--   ) as rpc_service_role_only_ok;
