-- ============================================================================
-- 20261215180000_0149_blog_queue_stamp_bundle_cas_rpc.sql
-- 0149 — SITE-REVIEW-STAMP-RPC (the third corrective round of
--        SITE-REVIEW-INDEPENDENT-2026-12-15, owner order 2026-12-15): the
--        residual read→write window F-11 left open in stampQueueBundleField
--        (src/lib/blog-queue.ts). The verify-before-write guard SHRANK the
--        window but is not an atomic CAS: a concurrent writer landing
--        between the guard read and the id-filtered UPDATE is still
--        silently clobbered. This migration ships the full-atomic option
--        F-2/F-11 documented as out-of-scope THEN (the owner order now
--        names it): a service-role RPC that performs the base-match check
--        and the merge write as ONE UPDATE statement inside the database.
--
-- WHY AN RPC (not a version/etag column): a version column is a schema
--        change every bundle writer must adopt (P2-force/P4 re-spread the
--        bundle in-run — each would need stamp-aware version handling);
--        the CAS-RPC changes ZERO writer behavior — non-racing callers
--        simply win on attempt 0, and the bundle bytes ride the POST body
--        (PostgREST RPC args), NEVER the URL — the 414 law of F-2 holds
--        structurally.
--
-- WHAT IT DOES: public.stamp_queue_bundle_cas(p_queue_id, p_expected, p_next)
--   returns boolean —
--   * p_expected NULL  → matches ONLY a NULL bundle (the atomic NULL-CAS
--     the client's .is() filter used to do — now server-side, one step);
--   * p_expected text  → parsed to jsonb and compared SEMANTICALLY
--     (article_bundle IS jsonb; jsonb equality is key-order/whitespace
--     insensitive — strictly stronger than the client's byte compare);
--   * the UPDATE fires ONLY while the live row still matches the base the
--     caller merged on → true (won, our bytes are live) / false (lost the
--     race or the row vanished — the caller re-reads fresh and re-merges:
--     merge, never overwrite);
--   * unparsable bytes on either side → false (never a match, never a
--     write); p_next NULL → false (never nulls a live bundle).
--
-- ACCESS (the 0133 house style): SECURITY DEFINER + fixed search_path,
--        EXECUTE revoked from public/anon/authenticated, granted to
--        service_role ONLY — the sole writer is the server-side service
--        client (src/lib/supabase/admin.ts); no member-facing surface.
--
-- Idempotent: create-or-replace + re-runnable grants (re-apply = no-op).
-- The PostgREST schema cache is reloaded by the apply pipeline
-- (scripts/db/apply_migrations.py ends with NOTIFY pgrst, 'reload schema').
-- ============================================================================

create or replace function public.stamp_queue_bundle_cas(
  p_queue_id uuid,
  p_expected text,
  p_next text
)
returns boolean
language plpgsql
security definer
set search_path = public
as $func$
declare
  v_expected jsonb;
  v_next jsonb;
  v_rows int;
begin
  -- defensive: the caller always sends merged bytes; a NULL next would
  -- null a live bundle — refuse it outright.
  if p_next is null then
    return false;
  end if;
  -- parse both sides defensively: an unparsable side can never match
  -- safely, and a clean CAS loss (false) sends the caller to re-read
  -- fresh and re-merge — never a blind write.
  begin
    v_expected := p_expected::jsonb;
  exception when others then
    return false;
  end;
  begin
    v_next := p_next::jsonb;
  exception when others then
    return false;
  end;
  -- THE atomic step: the base-match check and the merge write are ONE
  -- statement — no concurrent writer can land between them. A writer that
  -- committed first makes the match fail (0 rows, false); a writer that
  -- commits after lands ON TOP of our bytes (the caller's post-write
  -- verify read + carriesStamp predicate handle that outcome — F-2).
  update public.blog_generation_queue
     set article_bundle = v_next
   where id = p_queue_id
     and article_bundle is not distinct from v_expected;
  get diagnostics v_rows = row_count;
  return v_rows > 0;
end;
$func$;

-- The stamp writer is ops telemetry (server-side service client only) —
-- never a member-facing surface: anon/authenticated get NO execute.
revoke all on function public.stamp_queue_bundle_cas(uuid, text, text) from public;
revoke all on function public.stamp_queue_bundle_cas(uuid, text, text) from anon;
revoke all on function public.stamp_queue_bundle_cas(uuid, text, text) from authenticated;
grant execute on function public.stamp_queue_bundle_cas(uuid, text, text) to service_role;
