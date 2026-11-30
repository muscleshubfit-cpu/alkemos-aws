-- =====================================================================
-- Alkemos — Migration 0139: label_scan foundation (F2-د — owner order
-- 2026-11-30 «نفّذ البند التالي غير المنفذ حسب ترتيب الخطة المعتمدة في
-- المستودع» opening Wave 4 item 1: OCR ملصق التغذية — docs/opencalory-
-- integration-review-2026-11-28/04-PHASED-PLAN-AR.md §F2-د: «نفس خط F2-ج
-- بمخطط مختلف (label-OCR) → تعبئة طعام مخصص جاهز للحفظ بورقة HITL»).
--
-- WHAT LANDS HERE (the atomicity layer ONLY — the job type, processor,
-- vision-chain role and UI live in the code of the same commit):
--   1. `enqueue_image_scan(...)` — THE GENERALIZED atomic enqueue door
--      for BOTH member image-analysis kinds (meal_scan + label_scan).
--      0138's `enqueue_meal_scan` counted only job_type='meal_scan';
--      label OCR is the same image-analysis family (D-3 §2-1: «يحكم
--      F2-ج/F4-ب وكل ما يمس ميزة تحليل الوجبات من الصور»), so the
--      independent scan budget (2/day/member + 900/month global —
--      owner numbers, unchanged) now counts BOTH kinds TOGETHER:
--      one budget per member per day across meal-photo AND label
--      scans, and one platform-wide monthly cap across both. The
--      0138 function is NEVER EDITED (the 2026-11-05 law — the 0107
--      correction pattern: the fix ships as a NEW migration); the TS
--      route switches BOTH kinds to this door in the same commit and
--      0138 stays in the DB untouched and uncalled.
--        · SAME advisory-lock family as 0138 (hashtext('meal_scan_quota'))
--          so even a stray legacy caller would still serialize with
--          the new door.
--        · Per-KIND twin dedup within 3 minutes (NUT-9 — a double
--          click returns the same job; kinds are distinct features).
--        · SUCCESS + IN-FLIGHT counting (queued/processing/done) — a
--          FAILED scan of either kind releases the reservation
--          (success-only, the ai_plan_usage law).
--        · p_kind whitelist ('meal_scan' | 'label_scan') — anything
--          else is refused honestly (never a silent generic insert).
--      The LIMITS arrive as parameters from the TS layer (single
--      source: memberships.ts + meal-scan-shared.ts) — SQL is the
--      atomic enforcer, not the policy home.
--   2. Two PARTIAL indexes for the label_scan population (the 0138
--      pair keeps serving the meal_scan population; the BOTH-kinds
--      counts use the two index sets together).
--
-- NO new bucket: label photos ride the SAME private transient
-- `meal-scans` bucket (the "same pipeline as F2-ج" law — 0138's
-- 2.5MB/image-mimes bucket, service-role only, objects deleted the
-- moment processing completes; the sweep covers the whole bucket, so
-- label photos are swept by the exact same 24h safety net).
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

-- ── 1) The generalized atomic enqueue door (both image kinds) ────────
create or replace function public.enqueue_image_scan(
  p_user_id uuid,
  p_kind text,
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

  -- Kind whitelist: the door serves EXACTLY the two image-analysis job
  -- types — anything else is refused (never a generic insert path).
  if p_kind not in ('meal_scan', 'label_scan') then
    return jsonb_build_object('ok', false, 'code', 'bad_kind');
  end if;

  -- Serialize ALL image-scan enqueues (both kinds) against each other
  -- AND against any stray legacy 0138 caller: SAME lock key family —
  -- the two counts + the insert below are one indivisible unit.
  perform pg_advisory_xact_lock(hashtext('meal_scan_quota'));

  -- Same-member PER-KIND twin dedup (NUT-9, race-safe under the lock):
  -- a queued/processing scan of the SAME kind for the SAME member
  -- inside 3 minutes is returned AS-IS — a double click never burns
  -- two budget slots (a meal scan and a label scan are different
  -- features and never dedup into each other).
  select id into v_twin
  from public.ai_jobs
  where job_type = p_kind
    and status in ('queued', 'processing')
    and requested_by = p_user_id
    and created_at >= now() - interval '3 minutes'
  order by created_at desc
  limit 1;
  if v_twin is not null then
    return jsonb_build_object('ok', true, 'id', v_twin, 'dedup', true);
  end if;

  -- Daily per-member budget: BOTH kinds together (the independent
  -- image-analysis quota, D-3 §2-1 as generalized to every feature
  -- touching meal-image analysis — meal photos AND nutrition labels).
  -- SUCCESS + IN-FLIGHT (a failed scan releases its slot; in-flight
  -- closes the burst-bypass hole).
  select count(*) into v_user_today
  from public.ai_jobs
  where job_type in ('meal_scan', 'label_scan')
    and requested_by = p_user_id
    and status in ('queued', 'processing', 'done')
    and created_at >= v_today_start;

  -- Global monthly operations cap: BOTH kinds together — blocks even
  -- when individual daily slots remain (owner decision #4 verbatim).
  select count(*) into v_global_month
  from public.ai_jobs
  where job_type in ('meal_scan', 'label_scan')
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
  values (p_kind, 'queued', p_payload, p_user_id)
  returning id into v_new_id;

  return jsonb_build_object('ok', true, 'id', v_new_id, 'dedup', false);
end;
$$;

-- Service-role only (the 0138 pattern): browsers must never reach the
-- quota door directly — the TS route's eligibility gate + sanitizer
-- stand before it.
revoke all on function public.enqueue_image_scan(uuid, text, int, int, jsonb) from public;
revoke all on function public.enqueue_image_scan(uuid, text, int, int, jsonb) from anon;
revoke all on function public.enqueue_image_scan(uuid, text, int, int, jsonb) from authenticated;
grant execute on function public.enqueue_image_scan(uuid, text, int, int, jsonb) to service_role;

-- ── 2) Partial indexes for the label_scan population (index-only
--      scans for the both-kinds counts — the 0138 pair serves the
--      meal_scan population; both populations are tiny by design) ────
create index if not exists idx_ai_jobs_label_scan_user_day
  on public.ai_jobs (requested_by, created_at)
  where job_type = 'label_scan' and status in ('queued', 'processing', 'done');

create index if not exists idx_ai_jobs_label_scan_month
  on public.ai_jobs (created_at)
  where job_type = 'label_scan' and status in ('queued', 'processing', 'done');

-- ── VERIFY (run after execution; every flag must be true) ────────────
-- select
--   exists (
--     select 1 from pg_proc p
--     join pg_namespace n on n.oid = p.pronamespace
--     where n.nspname = 'public' and p.proname = 'enqueue_image_scan'
--   ) as rpc_ok,
--   (select count(*) from pg_indexes where schemaname = 'public' and tablename = 'ai_jobs'
--      and indexname in ('idx_ai_jobs_label_scan_user_day', 'idx_ai_jobs_label_scan_month')) = 2 as indexes_ok,
--   not exists (
--     select 1 from information_schema.role_table_grants
--     where grantee in ('anon', 'authenticated')
--       and table_schema = 'public' and table_name = 'ai_jobs'
--       and privilege_type in ('INSERT', 'UPDATE', 'DELETE')
--   ) as no_browser_writes_ok,
--   exists (select 1 from storage.buckets where id = 'meal-scans') as shared_bucket_ok;
