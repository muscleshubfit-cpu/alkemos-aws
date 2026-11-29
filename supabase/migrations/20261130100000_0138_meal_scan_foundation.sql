-- =====================================================================
-- Alkemos — Migration 0138: meal_scan foundation (F2-ج — owner order
-- 2026-11-30 «ابدأ تنفيذ البند F2-ج (مسح صور الوجبات) وفق الخطة
-- المعتمدة في المستودع، ووفق نتائج الدراسة البحثية
-- docs/archive/MEAL-SCAN-COST-STUDY-F2C-2026-11-29.md»).
--
-- WHAT LANDS HERE (the storage + atomicity layer ONLY — the job type,
-- processor, routing and UI live in the code of the same commit):
--   1. The PRIVATE `meal-scans` storage bucket (owner decision #5: no
--      permanent image storage — objects are deleted the moment
--      processing completes; the bucket needs NO storage policies: the
--      /api/upload service-role path writes, the runner's service role
--      reads/deletes — the 0027 private-bucket pattern verbatim).
--   2. `enqueue_meal_scan(...)` — THE atomic enqueue door for the
--      feature: advisory-locked quota accounting + same-twin dedup +
--      the ai_jobs insert in ONE transaction. This is the concurrency
--      protection the owner's order demanded («افحص حماية الحصص من
--      التكرار والتجاوز والتزامن»):
--        · DAILY per-member quota (2/day UTC, owner decision #2 —
--          renews DAILY, never monthly) counts SUCCESSFUL + IN-FLIGHT
--          scans (queued/processing/done); a FAILED scan releases the
--          reservation (success-only convention, the ai_plan_usage
--          law) — and in-flight counting closes the burst-bypass hole
--          N parallel enqueues could race through.
--        · GLOBAL monthly operations cap (900/month UTC, owner
--          decision #4 — «مع منع تجاوز السقف حتى لو بقيت حصص
--          فردية») across ALL members, same success+in-flight count.
--        · Same-member twin dedup within 3 minutes (the NUT-9 law,
--          race-safe under the advisory lock — a double-click returns
--          the SAME job, it can never burn two daily slots).
--      The LIMITS arrive as parameters from the TS layer (single
--      source: memberships.ts + meal-scan-shared.ts) — SQL is the
--      atomic enforcer, not the policy home.
--   3. Two PARTIAL indexes serving both counts index-only.
--
-- SECURITY: SECURITY DEFINER with a pinned search_path, executable by
-- the SERVICE ROLE ONLY (browsers/anon/authenticated are revoked — the
-- eligibility gate and payload sanitization live in the TS route BEFORE
-- the RPC is ever called; the RPC itself is the quota atomicity layer,
-- never a public door). ai_jobs writes stay service-role-exclusive
-- (the 0024 law — no browser write policies exist and none are added).
--
-- Idempotent — safe to run multiple times.
-- =====================================================================

-- ── 1) The private meal-scans bucket ─────────────────────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('meal-scans', 'meal-scans', false, 2621440,
    array['image/jpeg','image/png','image/webp','image/heic','image/heif'])
on conflict (id) do nothing;

-- No storage.objects policies on purpose: the bucket is service-role
-- only (upload via /api/upload, download+delete via the ai-jobs runner).
-- Private-by-default + zero policies = zero member-facing surface.

-- ── 2) The atomic enqueue door ───────────────────────────────────────
create or replace function public.enqueue_meal_scan(
  p_user_id uuid,
  p_daily_limit int,
  p_global_cap int,
  p_payload jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_today_start timestamptz := date_trunc('day', now());
  v_month_start timestamptz := date_trunc('month', now());
  v_twin uuid;
  v_user_today int;
  v_global_month int;
  v_new_id uuid;
begin
  if p_user_id is null then
    return jsonb_build_object('ok', false, 'code', 'no_user');
  end if;

  -- Serialize ALL meal_scan enqueues against each other: the two counts
  -- + the insert below are one indivisible unit — parallel submits see
  -- each other's in-flight rows and the caps can never be overshot by a
  -- race (the concurrency protection the owner's order demanded).
  perform pg_advisory_xact_lock(hashtext('meal_scan_quota'));

  -- Same-member twin dedup (NUT-9, race-safe under the lock): a
  -- queued/processing scan for the SAME member inside 3 minutes is
  -- returned AS-IS — a double-click never burns two daily slots.
  select id into v_twin
  from public.ai_jobs
  where job_type = 'meal_scan'
    and status in ('queued', 'processing')
    and requested_by = p_user_id
    and created_at >= now() - interval '3 minutes'
  order by created_at desc
  limit 1;
  if v_twin is not null then
    return jsonb_build_object('ok', true, 'id', v_twin, 'dedup', true);
  end if;

  -- Daily per-member quota: SUCCESS + IN-FLIGHT (a failed scan releases
  -- its reservation — success-only; in-flight closes the burst bypass).
  select count(*) into v_user_today
  from public.ai_jobs
  where job_type = 'meal_scan'
    and requested_by = p_user_id
    and status in ('queued', 'processing', 'done')
    and created_at >= v_today_start;

  -- Global monthly operations cap: blocks even when individual daily
  -- slots remain (owner decision #4 verbatim).
  select count(*) into v_global_month
  from public.ai_jobs
  where job_type = 'meal_scan'
    and status in ('queued', 'processing', 'done')
    and created_at >= v_month_start;

  if v_user_today >= p_daily_limit then
    return jsonb_build_object(
      'ok', false, 'code', 'daily_exhausted',
      'used', v_user_today, 'limit', p_daily_limit,
      'renews_at', (v_today_start + interval '1 day')
    );
  end if;

  if v_global_month >= p_global_cap then
    return jsonb_build_object(
      'ok', false, 'code', 'global_cap',
      'used', v_global_month, 'limit', p_global_cap,
      'renews_at', (v_month_start + interval '1 month')
    );
  end if;

  insert into public.ai_jobs (job_type, status, payload, requested_by)
  values ('meal_scan', 'queued', p_payload, p_user_id)
  returning id into v_new_id;

  return jsonb_build_object('ok', true, 'id', v_new_id, 'dedup', false);
end;
$$;

-- Service-role only (the 0133 pattern): browsers must never reach the
-- quota door directly — the TS route's eligibility gate + sanitizer
-- stand before it.
revoke all on function public.enqueue_meal_scan(uuid, int, int, jsonb) from public;
revoke all on function public.enqueue_meal_scan(uuid, int, int, jsonb) from anon;
revoke all on function public.enqueue_meal_scan(uuid, int, int, jsonb) from authenticated;
grant execute on function public.enqueue_meal_scan(uuid, int, int, jsonb) to service_role;

-- ── 3) Partial indexes for the two counts (index-only scans; the
--      meal_scan population is tiny by design — ≤ the monthly cap) ────
create index if not exists idx_ai_jobs_meal_scan_user_day
  on public.ai_jobs (requested_by, created_at)
  where job_type = 'meal_scan' and status in ('queued', 'processing', 'done');

create index if not exists idx_ai_jobs_meal_scan_month
  on public.ai_jobs (created_at)
  where job_type = 'meal_scan' and status in ('queued', 'processing', 'done');

-- ── VERIFY (run after execution; every flag must be true) ────────────
-- select
--   exists (select 1 from storage.buckets where id = 'meal-scans') as bucket_ok,
--   (select count(*) from pg_indexes where schemaname = 'public' and tablename = 'ai_jobs'
--      and indexname in ('idx_ai_jobs_meal_scan_user_day', 'idx_ai_jobs_meal_scan_month')) = 2 as indexes_ok,
--   exists (
--     select 1 from pg_proc p
--     join pg_namespace n on n.oid = p.pronamespace
--     where n.nspname = 'public' and p.proname = 'enqueue_meal_scan'
--   ) as rpc_ok,
--   not exists (
--     select 1 from information_schema.role_table_grants
--     where grantee in ('anon', 'authenticated')
--       and table_schema = 'public' and table_name = 'ai_jobs'
--       and privilege_type in ('INSERT', 'UPDATE', 'DELETE')
--   ) as no_browser_writes_ok;
