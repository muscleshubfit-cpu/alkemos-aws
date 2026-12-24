import type { Profile } from "@/lib/supabase/types";

/**
 * SUPPORT-TICKETS-UI-REPAIR (2026-12-24, owner task «إصلاح أعطال واجهة
 * تذاكر الدعم» + the comprehensive site review): content-equality check
 * for `Profile` rows used to stabilize the auth context's object
 * identity.
 *
 * WHY THIS EXISTS (the measured root cause): `onAuthChange` re-fetches
 * the profile on EVERY Supabase auth event (INITIAL_SESSION ·
 * TOKEN_REFRESHED · USER_UPDATED · …) and used to hand consumers a
 * FRESH object each time — even when the content was byte-identical.
 * `AuthCtx` is memoized on `profile`, so a new identity re-rendered
 * every `useAuth()` consumer, and the views that key data-loading
 * effects on the profile OBJECT (`}, [profile])` re-ran their loader —
 * most with a top-level `if (loading) return` that collapsed the whole
 * surface and destroyed whatever the user was typing (support replies,
 * questionnaires, diary notes, …). Emitting the SAME reference when
 * the content is unchanged lets React bail out of the re-render
 * entirely and silences the whole effect-storm class.
 *
 * The profiles row is ALL primitives (id · email · full_name · phone ·
 * role · coach_kind · invite_adopted_at · avatar_url · referral_code ·
 * is_test_account · created_at — supabase/types.ts), so a shallow
 * per-key compare with `Object.is` is exact: nested-structure
 * false-negatives cannot occur. A genuine content change (role edit,
 * name change) still produces a fresh object and re-renders normally.
 *
 * This is PURE presentation-layer identity stabilization: it never
 * touches signup, role assignment, B2B conversion or any permission
 * path (owner constraint + AGENTS role-safety law 0105).
 */
export function isSameProfile(a: Profile | null, b: Profile | null): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  const ka = Object.keys(a) as (keyof Profile)[];
  const kb = Object.keys(b) as (keyof Profile)[];
  if (ka.length !== kb.length) return false;
  for (const key of ka) {
    if (!Object.prototype.hasOwnProperty.call(b, key)) return false;
    if (!Object.is(a[key], b[key])) return false;
  }
  return true;
}
