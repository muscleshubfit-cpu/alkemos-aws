import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";

/**
 * SITE-REVIEW-IMPLEMENTATION-PLAN-2026-12-15 · M1-3 (E-08 — the site
 * review's auth-autocomplete defect, owner order «نفّذ البند التالي غير
 * المنفّذ» 2026-12-15): every /auth input carries its PROPER autocomplete
 * token. Pre-fix the review measured bare `autocomplete=""` on ALL /auth
 * fields (login: email/password · signup: fullname/phone/email/password),
 * blinding password managers and iOS/Android autofill — and login here is
 * the direct pay gateway (/checkout → /auth?next=/checkout…).
 *
 * This canary pins the FIXED state exactly as the plan's acceptance
 * criterion reads («فحص DOM حي يؤكد السمات؛ اختبار وحدة يثبّتها ضد
 * الانجراف»):
 *  1. EVERY <Input> block in AuthView carries an explicit autoComplete
 *     prop — the pre-fix token-less state cannot silently return;
 *  2. the field tokens are the plan's exact ones: fullname→name ·
 *     phone→tel · email→email (login/signup) · forgot-email→email;
 *  3. the password token is MODE-conditional — current-password (login)
 *     vs new-password (signup) — never hardcoded single-mode and never
 *     swapped.
 */

const view = readFileSync("src/components/views/AuthView.tsx", "utf8");

/** Extract one JSX <Input …/> block by its id attribute. */
const inputBlock = (id: string): string =>
  view.match(new RegExp(`<Input\\s+id="${id}"[\\s\\S]*?/>`))?.[0] ?? "";

describe("M1-3 (E-08) — /auth fields carry their proper autocomplete tokens", () => {
  it("every /auth <Input> block carries an explicit autoComplete prop (the review measured bare autocomplete=\"\")", () => {
    const blocks = [...view.matchAll(/<Input\s+id="([\w-]+)"[\s\S]*?\/>/g)];
    // the five measured /auth fields: forgot-email + login/signup's four
    expect(
      blocks.map((m) => m[1]).sort(),
      "expected exactly the five /auth inputs (forgot-email, fullname, phone, email, password)"
    ).toEqual(["email", "forgot-email", "fullname", "password", "phone"]);
    for (const m of blocks) {
      expect(
        m[0],
        `input id=${m[1]} lost its autoComplete prop — E-08 regression`
      ).toContain("autoComplete");
    }
  });

  it.each([
    ["forgot-email", "email"],
    ["fullname", "name"],
    ["phone", "tel"],
    ["email", "email"],
  ])("input %s pins its exact token autoComplete=%s", (id, token) => {
    const block = inputBlock(id);
    expect(block, `${id} <Input> block not found`).toBeTruthy();
    expect(block, `${id} must carry autoComplete="${token}"`).toContain(
      `autoComplete="${token}"`
    );
  });

  it("the password token is MODE-conditional: current-password (login) vs new-password (signup)", () => {
    const pwd = inputBlock("password");
    expect(pwd, "password <Input> block not found").toBeTruthy();
    expect(
      pwd,
      "the password token must stay mode-selected via isSignup — login=current-password, signup=new-password"
    ).toContain('autoComplete={isSignup ? "new-password" : "current-password"}');
  });

  it("the password tokens are never hardcoded single-mode and never swapped", () => {
    const pwd = inputBlock("password");
    // single-token hardcodes are the pre-fix state (one mode gets the
    // wrong token — password managers would offer to OVERWRITE the user's
    // saved password at signup, or fail to offer it at login)
    expect(pwd).not.toMatch(/autoComplete="(current-password|new-password)"/);
    // an inverted selector would hand signup the login token and vice versa
    expect(pwd).not.toContain('isSignup ? "current-password" : "new-password"');
    // and no autoComplete="off"/"" may appear on any auth field
    for (const m of view.matchAll(/<Input\s+id="([\w-]+)"[\s\S]*?\/>/g)) {
      expect(m[0], `input id=${m[1]} must not disable autocomplete`).not.toMatch(
        /autoComplete="(off|)"/
      );
    }
  });

  it("the coach-register precedent stays autocomplete-clean (same tokens, same intent — pinned against drift)", () => {
    const coach = readFileSync(
      "src/app/(en)/for-coaches/register/page.tsx",
      "utf8"
    );
    for (const token of ["name", "email", "new-password", "tel"]) {
      expect(coach, `coach register lost autoComplete="${token}"`).toContain(
        `autoComplete="${token}"`
      );
    }
  });
});
