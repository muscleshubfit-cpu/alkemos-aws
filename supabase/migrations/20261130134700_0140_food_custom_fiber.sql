-- ============================================================================
-- 20261130134700_0140_food_custom_fiber.sql
-- 0140 — OPENCALORY-F2D-REVIEW-FIXES (Phase 554 — owner order 2026-11-30
--        «أصلح العيبين اللذين كشفتهما المراجعة في F2-د»): the independent
--        review of the F2-د closure (LABEL-OCR-F2D-2026-11-30 §2-7ب/§7-2)
--        found the fiber gap documented there as an honest-report item, and
--        the owner ordered it CLOSED: the label's fiber — extracted,
--        displayed and member-edited in the HITL sheet — must SAVE with
--        the member's custom food and flow through to the diary's frozen
--        daily snapshot.
-- ============================================================================
-- WHAT THIS FILE DOES (idempotent):
--
--   1. food_custom.fiber — the member-completed per-100g fiber (nullable:
--      NULL = no fiber data, the data-honesty law — 0 is an honest value
--      only when a member means it, and the TS layer stores fiber only
--      when positive, the label schema's own law). The column rides the
--      SAME record the four macros ride; the diary freezes its OWN
--      snapshot per log row (0135's law — never rewritten), so this
--      column is the REUSABLE master for future scans, not history.
--      Belt-and-braces CHECK: 0 ≤ fiber ≤ 80 (the plan's criterion-2
--      bounds family — the same ceiling LABEL_OCR_BOUNDS and the TS
--      record-building guard apply; a hostile browser-channel write
--      dies HERE even if it bypasses the TS).
--
--   2. Upper-bound CHECKs on the four macro columns — the DB twin of the
--      F2-د REVIEW-FIXES record-building-layer guard (buildCustomInsert
--      throws above-bound in TS; these CHECKs are the belt-and-braces
--      for writes that never saw TS). They are added NOT VALID on
--      purpose: enforced for every NEW write, while LEGACY rows stay
--      untouched (the table was born empty on 2026-11-29 and the TS
--      layer already refused out-of-range values at every entry since
--      this commit — validating legacy rows would risk failing the
--      pipeline on data that predates this guard; the honest posture,
--      not a hidden one).
--
--   3. NOTHING ELSE: no new table, no new policy (RLS owner-only CRUD
--      from 0137 governs the column as-is), no edit to 0137's FILE (the
--      edit-guard law — the column and constraints evolve HERE, the
--      0107 correction pattern; migration_edit_guard.py proves it).
--
-- Migration law compliance (AGENTS §6 — all in this same commit):
-- INDEX.md row + types.ts column + probe row in
-- scripts/db/migration_probes.py (strong: swagger column — the
-- born-empty private-table posture of 0135/0137) + canary test
-- src/lib/__tests__/label-ocr.test.ts (the F2-د canary — the review-fix
-- contract block).
-- ============================================================================

-- ============================================================
-- 1) the fiber column + its belt-and-braces CHECK
-- ============================================================
alter table public.food_custom
  add column if not exists fiber real;

-- The fiber bound (the plan's criterion-2 family; NULL = no data).
alter table public.food_custom
  drop constraint if exists food_custom_fiber_check;
alter table public.food_custom
  add constraint food_custom_fiber_check
  check (fiber is null or (fiber >= 0 and fiber <= 80));

-- ============================================================
-- 2) upper-bound CHECKs on the four macros (NOT VALID — new
--    writes only; legacy rows untouched, documented honestly)
-- ============================================================
-- calories ≤ 5000 per 100g (the plan's literal criterion-2 bound).
alter table public.food_custom
  drop constraint if exists food_custom_calories_upper;
alter table public.food_custom
  add constraint food_custom_calories_upper
  check (calories <= 5000) not valid;

-- macros ≤ 100g/100g (a 100g basis cannot carry more grams than itself).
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
