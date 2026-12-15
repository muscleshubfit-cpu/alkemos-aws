import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";

/**
 * SITE-REVIEW-IMPLEMENTATION-PLAN-2026-12-15 · M1-2 (E-06 — the site
 * review's pay-gateway text defect, owner order 2026-12-16): the `next`
 * banner on /auth must MATCH THE AUTH MODE. Pre-fix it said «Log in to
 * continue your subscription» even when the bounced checkout visitor had
 * toggled to SIGN UP (and the Arabic mirror likewise said «سجّل الدخول…»)
 * — a contradictory first step on the highest-value path the site has
 * (/checkout?tier=… → /auth?mode=…&next=/checkout…).
 *
 * This canary pins the FIXED state exactly as the plan's acceptance
 * criterion reads («النص مطابق للوضع» — the text matches the mode):
 *  1. the banner heading AND return line in AuthView are mode-conditional
 *     (isSignup) via the four auth.nextBanner.* i18n keys — the old
 *     single-mode hardcoded literals are gone from the component;
 *  2. all four keys exist in BOTH dictionaries (en + ar) with the exact
 *     mode-matching strings — signup says «Sign up / أنشئ حسابك» and
 *     login says «Log in / سجّل الدخول» (never swapped);
 *  3. the return line matches the mode too (creating your account vs
 *     logging in) — no half-fixed banner.
 */

const view = readFileSync("src/components/views/AuthView.tsx", "utf8");
const i18n = readFileSync("src/lib/i18n.tsx", "utf8");

/** The `next` banner block: from the Banner comment to the demo notice. */
const bannerBlock =
  view.split("Banner: explain why auth is needed")[1]?.split("auth.demoNotice")[0] ?? "";

const EN = {
  "auth.nextBanner.loginTitle": "Log in to continue your subscription",
  "auth.nextBanner.loginSub":
    "You'll be returned to checkout automatically after logging in.",
  "auth.nextBanner.signupTitle": "Sign up to continue your subscription",
  "auth.nextBanner.signupSub":
    "You'll be returned to checkout automatically after creating your account.",
} as const;

const AR = {
  "auth.nextBanner.loginTitle": "سجّل الدخول لإكمال عملية الاشتراك",
  "auth.nextBanner.loginSub": "ستعود تلقائيًا إلى صفحة الدفع بعد تسجيل الدخول.",
  "auth.nextBanner.signupTitle": "أنشئ حسابك لإكمال عملية الاشتراك",
  "auth.nextBanner.signupSub": "ستعود تلقائيًا إلى صفحة الدفع بعد إنشاء حسابك.",
} as const;

describe("M1-2 (E-06) — the /auth `next` banner text matches the auth mode in BOTH languages", () => {
  it("the banner block exists (extraction anchor intact)", () => {
    expect(bannerBlock.length, "banner block not found — the anchor comment or demoNotice moved").toBeGreaterThan(0);
  });

  it("banner heading and return line are mode-conditional (isSignup) via the four i18n keys", () => {
    expect(bannerBlock).toContain("isSignup");
    for (const key of [
      "auth.nextBanner.signupTitle",
      "auth.nextBanner.loginTitle",
      "auth.nextBanner.signupSub",
      "auth.nextBanner.loginSub",
    ]) {
      expect(bannerBlock, `${key} missing from the banner block`).toContain(`t("${key}")`);
    }
  });

  it("the pre-fix single-mode literals are gone from AuthView (a revert fails here)", () => {
    // The strings now live ONLY in the i18n dictionaries — the component
    // must not hardcode either language's banner text again.
    expect(view).not.toContain("Log in to continue your subscription");
    expect(view).not.toContain("سجّل الدخول لإكمال عملية الاشتراك");
    expect(view).not.toContain("You'll be returned to checkout automatically");
    expect(view).not.toContain("ستعود تلقائيًا إلى صفحة الدفع");
  });

  it.each(Object.entries(EN))("EN dictionary carries %s verbatim", (key, value) => {
    expect(i18n, `EN key ${key} missing or drifted`).toContain(`"${key}": "${value}"`);
  });

  it.each(Object.entries(AR))("AR dictionary carries %s verbatim", (key, value) => {
    expect(i18n, `AR key ${key} missing or drifted`).toContain(`"${key}": "${value}"`);
  });

  it("signup strings say SIGN UP and login strings say LOG IN — never swapped (EN)", () => {
    expect(EN["auth.nextBanner.signupTitle"]).toContain("Sign up");
    expect(EN["auth.nextBanner.signupSub"]).toContain("creating your account");
    expect(EN["auth.nextBanner.loginTitle"]).toContain("Log in");
    expect(EN["auth.nextBanner.loginSub"]).toContain("logging in");
    // The mode words must not leak across the modes.
    expect(EN["auth.nextBanner.signupTitle"]).not.toContain("Log in");
    expect(EN["auth.nextBanner.loginTitle"]).not.toContain("Sign up");
  });

  it("signup strings say SIGN UP and login strings say LOG IN — never swapped (AR)", () => {
    expect(AR["auth.nextBanner.signupTitle"]).toContain("أنشئ حسابك");
    expect(AR["auth.nextBanner.signupSub"]).toContain("بعد إنشاء حسابك");
    expect(AR["auth.nextBanner.loginTitle"]).toContain("سجّل الدخول");
    expect(AR["auth.nextBanner.loginSub"]).toContain("بعد تسجيل الدخول");
    // The mode words must not leak across the modes.
    expect(AR["auth.nextBanner.signupTitle"]).not.toContain("سجّل الدخول");
    expect(AR["auth.nextBanner.loginTitle"]).not.toContain("أنشئ حسابك");
  });
});
