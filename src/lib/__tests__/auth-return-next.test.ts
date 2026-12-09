import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";

/**
 * LOGIN-FLOW-REPAIR-2 (2026-12-09, owner task) — the RETURN-TO-REQUESTED-
 * PAGE law: «أصلح تدفق تسجيل الدخول بحيث يعود المستخدم إلى الصفحة المحمية
 * التي طلبها قبل تسجيل الدخول، بدل تحويله دائمًا إلى /dashboard».
 *
 * THE GAP THIS CLOSES: the `next` machinery already existed end-to-end
 * (AuthView's safeNext branch · the /auth page's searchParams read ·
 * signInGoogle's callback wiring · the auth-callback decision table), and
 * the checkout page already bounced guests with its URL preserved — but
 * the GATES dropped the requested URL on the floor: AuthGate and
 * AdminGate (plus the four B2B coach sub-surfaces) bounced guests to a
 * BARE /auth, so every protected deep link (e.g. /diary?tool=barcode)
 * funneled to /dashboard after login.
 *
 * THE LAW (checkout precedent, one line): every guest bounce to /auth
 * carries the exact requested URL (path + query) as ?next= — sanitized
 * by safeNext at consumption, with the ROLE gates untouched (they still
 * decide who may see what AFTER the return lands). This canary
 * source-pins every bounce point (the marketing-msa-surface pattern).
 */
const GATES_WITH_NEXT: Array<[string, string]> = [
  ["src/app/(app)/auth-gate.tsx", "authNextHref(window.location.pathname, window.location.search)"],
  ["src/app/(app)/admin/admin-gate.tsx", "encodeURIComponent(`${window.location.pathname}${window.location.search}`)"],
  ["src/app/(app)/(authed)/coach/wallet/page.tsx", "encodeURIComponent(`${window.location.pathname}${window.location.search}`)"],
  ["src/app/(app)/(authed)/coach/help/page.tsx", "encodeURIComponent(`${window.location.pathname}${window.location.search}`)"],
  ["src/app/(app)/(authed)/coach/affiliate/page.tsx", "encodeURIComponent(`${window.location.pathname}${window.location.search}`)"],
  ["src/app/(app)/(authed)/coach/ads/page.tsx", "encodeURIComponent(`${window.location.pathname}${window.location.search}`)"],
];

describe("auth-return-next (LOGIN-FLOW-REPAIR-2 — return to the requested protected page)", () => {
  it.each(GATES_WITH_NEXT)("%s bounces guests with the requested URL as ?next=", (rel, needle) => {
    const src = readFileSync(rel, "utf8");
    expect(src).toContain(needle);
    // …and never to a bare /auth (the dropped-URL regression).
    expect(src).not.toContain('router.replace("/auth")');
  });

  it("the consumption side stays wired: AuthView honors `next` via safeNext BEFORE the role default", () => {
    const src = readFileSync("src/components/views/AuthView.tsx", "utf8");
    expect(src).toContain("window.location.href = safeNext(next)");
    expect(src).toContain("postLoginView(freshRole)");
    // next-check precedes the role default in the decision body.
    const nextIdx = src.indexOf("window.location.href = safeNext(next)");
    const viewIdx = src.indexOf("const view = postLoginView(freshRole);");
    expect(nextIdx).toBeGreaterThan(-1);
    expect(viewIdx).toBeGreaterThan(nextIdx);
    // The Google arm forwards the same `next` to the OAuth callback.
    expect(src).toContain("signInGoogle(next)");
  });

  it("the /auth page still reads `next` from the URL (the relay entry point)", () => {
    const src = readFileSync("src/app/(app)/auth/page.tsx", "utf8");
    expect(src).toContain('searchParams.get("next")');
    expect(src).toContain("safeNext(next)");
  });

  it("the helper builds the checkout-precedent href (path + query, encoded once)", () => {
    const src = readFileSync("src/app/(app)/auth-gate.tsx", "utf8");
    expect(src).toContain("export function authNextHref(pathname: string, search: string): string");
    expect(src).toContain("return `/auth?next=${encodeURIComponent(target)}`");
  });

  it("the login↔signup mode toggle PRESERVES the relay params (next/coach) — the dropped-query regression", () => {
    const src = readFileSync("src/components/views/AuthView.tsx", "utf8");
    // The toggle link builds from the relayed params, never a fixed query.
    expect(src).toContain('authModeHref(isSignup ? "login" : "signup", next, coach)');
    expect(src).not.toContain('"/auth?mode=login"');
    expect(src).not.toContain('"/auth?mode=signup"');
    // The three «back to login» navigations relay the params too.
    expect(src.split('navigate("auth", { mode: "login", next, coach });').length - 1).toBe(3);
  });

  it("use-nav's auth route relays mode + next + coach (byte-identical for mode-only callers)", () => {
    const src = readFileSync("src/hooks/use-nav.tsx", "utf8");
    expect(src).toContain('if (params.next) q.set("next", String(params.next));');
    expect(src).toContain('if (params.coach) q.set("coach", String(params.coach));');
    // …and the fixed single-param construction is gone.
    expect(src).not.toContain("params.mode ? `/auth?mode=${encodeURIComponent(params.mode)}`");
  });
});
