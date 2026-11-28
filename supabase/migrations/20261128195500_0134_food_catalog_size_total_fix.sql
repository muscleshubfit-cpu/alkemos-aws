-- ============================================================================
-- 20261128195500_0134_food_catalog_size_total_fix.sql
-- 0134 — OPENCALORY-F3B-FOOD-CATALOG-SIZE-TOTAL-FIX (owner order 2026-11-29:
--        «راجع وأصلح خطأ قياس حجم كتالوج الأغذية في get_food_catalog_size()»).
--        THE BUG: 0133's total_ok measured pg_total_relation_size of
--        food_catalog ALONE, while acceptance criterion 3 (F3-ب —
--        docs/opencalory-integration-review-2026-11-28/04-PHASED-PLAN-AR.md)
--        caps BOTH tables together with their indexes — an aliases-table
--        bloat that pushed the SUM over the cap left the gate GREEN as
--        long as the main table alone stayed under it.
--
-- THE 0107 PATTERN (AGENTS §6 — immutable-after-landing law): 0133 is
-- recorded by the production ledger and is NEVER edited — the correction
-- ships as this NEW migration replacing the function with the corrected
-- gate (create or replace keeps the recorded file's text intact).
--
-- THE FIX — total_ok is now the SUM of BOTH tables' heap+indexes against
-- the plan's 150 MB cap:
--     pg_total_relation_size('public.food_catalog')
--   + pg_total_relation_size('public.food_catalog_aliases')
--   <= 157286400
--   so an aliases-table bloat ALONE now turns the standing gate RED even
--   when the main table by itself is under the cap (the exact scenario
--   this migration exists for — asserted by the canary's differential
--   test against 0133's expression and proven live on a real PostgreSQL
--   with an inflated aliases table).
--
-- UNCHANGED ON PURPOSE: the signature and the four returned columns
-- (types.ts regeneration is byte-identical — no shape change),
-- food_catalog_pretty (still the main table, its own name), and the
-- service-role-only access posture re-asserted below.
-- ============================================================================

create or replace function public.get_food_catalog_size()
returns table (
  food_catalog_bytes          bigint,
  food_catalog_aliases_bytes  bigint,
  food_catalog_pretty          text,
  total_ok                    boolean
)
language sql
security definer
set search_path = public
as $$
  select pg_total_relation_size('public.food_catalog'),
         pg_total_relation_size('public.food_catalog_aliases'),
         pg_size_pretty(pg_total_relation_size('public.food_catalog')),
         pg_total_relation_size('public.food_catalog')
           + pg_total_relation_size('public.food_catalog_aliases')
           <= 157286400;
$$;

-- Measurement is ops telemetry: service-role only (unchanged from 0133;
-- re-asserted so this file is self-contained).
revoke all on function public.get_food_catalog_size() from public;
revoke all on function public.get_food_catalog_size() from anon;
revoke all on function public.get_food_catalog_size() from authenticated;
grant execute on function public.get_food_catalog_size() to service_role;
