/**
 * POST-LOGIN REDIRECT DECISION — LOGIN-FLOW-REPAIR 2026-12-09 (owner
 * order: «أصلح أي توجيه خاطئ إلى لوحة تحكم الكوتشيز»).
 *
 * THE BUG THIS TABLE CLOSES (measured on main before the fix):
 * AuthView's login arm called `goAfterLogin(profile?.role !== "client")`
 * — when signIn returned a NULL profile (the profiles row read failed,
 * or the row was missing at the moment of login), `undefined !==
 * "client"` evaluated TRUE and the member was navigated("coach") —
 * straight into the STAFF console. The /coach page then bounced the
 * non-coach to /dashboard, whose AuthGate bounced the still-null
 * profile back to /auth — the member saw his successful login
 * "fail". The same arm's admin check read the STALE useAuth closure
 * profile (null at submit time), so an ADMIN logging in by email also
 * landed on /coach instead of his /admin console (Phase 51 law).
 *
 * THE LAW (one decision table, the auth-callback-redirect precedent):
 * only a DEFINITE role opens a staff console. An unknown role
 * (null / undefined / a read that failed) is NEVER treated as staff —
 * the member surface is the safe default for exactly one reason: the
 * vast majority of logins are clients, /coach itself bounces
 * non-coaches away, and the dashboard's AuthGate sends genuine staff
 * (once their profile loads) to their own console anyway. Fail-safe
 * direction: CLOSED for staff surfaces, OPEN for the member surface.
 *
 * Access protection is untouched: /coach keeps its own isCoach gate,
 * /admin its admin gate, and the (authed) AuthGate still bounces
 * guests to /auth — this module only decides where a JUST-logged-in
 * user lands, never who may see what.
 */

export type PostLoginView = "coach" | "admin" | "dashboard";

/**
 * Where a fresh login lands, from the FRESH profile role the submit
 * actually received (never a stale hook value). "admin" keeps the
 * Phase 51 STAFF CONSOLE IDENTITY law (the admin gets HIS console);
 * "coach" is the coaches console; everything else — client AND
 * unknown — lands on the member dashboard.
 */
export function postLoginView(role: string | null | undefined): PostLoginView {
  if (role === "admin") return "admin";
  if (role === "coach") return "coach";
  // Unknown role (profile null / undefined / fetch failed): the MEMBER
  // surface. This single line is the regression fix — see the header.
  return "dashboard";
}
