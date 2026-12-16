import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";

/**
 * SITE-REVIEW-IMPLEMENTATION-PLAN-2026-12-15 · M1-4 (E-07 — the site
 * review's cookie-banner overlay defect, owner order «نفّذ البند التالي
 * غير المنفّذ» 2026-12-16): pre-fix, the mobile banner (measured 142px
 * collapsed at 390×844 — EN and AR alike; 94px at desktop 1280×900) sat
 * on a STATIC 112px body reservation, so the last 30px of every
 * cold-consent page stayed covered even fully scrolled; the review
 * measured the /auth «Sign up» click landing on the banner's
 * <summary.cursor-pointer> (a paying-path bounce: the visitor must
 * reject cookies before signing up).
 *
 * This canary pins the FIXED state exactly as the plan's acceptance
 * criterion reads («على 390×844: نقر "Sign up" و"Forgot password?"
 * و"Log in" يصل لوجهته دون رفض click-interception»):
 *  1. BOTH body reservations (mobile + min-width:768px) ride the LIVE
 *     --mhe-cookie-bar-h the banner publishes — a hardcoded static px
 *     under-reservation (the pre-fix 112px/88px class) cannot return;
 *  2. the pre-paint fallbacks equal the MEASURED collapsed bounds
 *     (142px mobile / 94px desktop, production build) so the
 *     pre-hydration window is already correct;
 *  3. the banner still PUBLISHES its height while visible (offsetHeight
 *     through a ResizeObserver) and resets it to 0px when hidden — the
 *     reservation's data source cannot silently disappear.
 */

const css = readFileSync("src/app/globals.css", "utf8");
const component = readFileSync("src/components/CookieConsent.tsx", "utf8");

/** Extract the `html:not([data-mhe-consent-ok]) body { … }` rule blocks. */
const reservationRules = [
  ...css.matchAll(
    /html:not\(\[data-mhe-consent-ok\]\)\s*body\s*\{[^}]*\}/g
  ),
].map((m) => m[0]);

describe("M1-4 (E-07) — the cookie banner never covers the page's last content row", () => {
  it("globals.css keeps exactly the two reservation rules (mobile + min-width:768px)", () => {
    // one base rule + one inside the desktop media query — a third would
    // mean a stray/duplicated reservation drifting from the no-cover law
    expect(reservationRules.length).toBe(2);
  });

  it("the mobile reservation rides the live bar height with the MEASURED 142px pre-paint fallback", () => {
    const mobile = reservationRules[0];
    expect(
      mobile,
      "the mobile rule must reserve var(--mhe-cookie-bar-h, 142px) — the pre-fix static 112px under-reserved the measured 142px bar (E-07)"
    ).toContain("padding-bottom: calc(");
    expect(mobile).toContain("var(--mhe-cookie-bar-h, 142px)");
    expect(mobile).toContain("env(safe-area-inset-bottom, 0px)");
  });

  it("the desktop (min-width:768px) reservation rides the same live variable with the measured 94px fallback", () => {
    const desktop = reservationRules[1];
    expect(desktop).toContain("var(--mhe-cookie-bar-h, 94px)");
    expect(desktop).toContain("env(safe-area-inset-bottom, 0px)");
  });

  it("no hardcoded static under-reservation can return (the pre-fix 112px/88px class)", () => {
    // the exact regression values the review measured against — a bare
    // static calc(112px/88px …) is the E-07 state again. (The exact
    // measured fallbacks are pinned by the two tests above, so any
    // drift — smaller OR larger — already fails them.)
    for (const rule of reservationRules) {
      expect(rule).not.toMatch(/calc\(\s*112px/);
      expect(rule).not.toMatch(/calc\(\s*88px/);
    }
  });

  it("CookieConsent still publishes --mhe-cookie-bar-h while visible (the reservation's data source)", () => {
    // the NO-COVER LAW publish: the bar's live offsetHeight on :root
    expect(component).toContain(
      'root.style.setProperty("--mhe-cookie-bar-h", `${el.offsetHeight}px`)'
    );
    // observed for size changes (text rewrap, details expansion, font scale)
    expect(component).toContain("new ResizeObserver(publish)");
  });

  it("CookieConsent resets the published height to 0px when the banner is hidden", () => {
    // hidden banner = zero reservation — a stale nonzero value would
    // reserve blank space at every page bottom forever
    expect(component).toContain(
      'root.style.setProperty("--mhe-cookie-bar-h", "0px")'
    );
  });
});
