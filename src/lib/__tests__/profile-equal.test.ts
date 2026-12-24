import { describe, it, expect } from "vitest";
import { isSameProfile } from "@/lib/profile-equal";
import type { Profile } from "@/lib/supabase/types";

/**
 * SUPPORT-TICKETS-UI-REPAIR (2026-12-24) — unit tests for the
 * referential-stability gate of `onAuthChange` (src/lib/data/auth.ts).
 *
 * The auth context used to hand consumers a FRESH profile object on every
 * Supabase auth event (token refresh included), re-rendering every
 * `useAuth()` consumer and re-running every `}, [profile])` loader — the
 * measured root cause of the owner-reported «الصفحة تعيد التحميل أثناء
 * الكتابة» class (views with a top-level `if (loading)` collapsed and
 * destroyed in-progress input). These tests pin the exactness of the
 * content-equality gate that now keeps the identity stable.
 */

const base: Profile = {
  id: "u-1",
  email: "member@example.com",
  full_name: "Test Member",
  phone: null,
  role: "client",
  coach_kind: null,
  invite_adopted_at: null,
  avatar_url: null,
  referral_code: "ABC123",
  is_test_account: false,
  created_at: "2026-01-01T00:00:00.000Z",
};

describe("isSameProfile — referential stability gate", () => {
  it("same reference is trivially equal", () => {
    expect(isSameProfile(base, base)).toBe(true);
    expect(isSameProfile(null, null)).toBe(true);
  });

  it("same CONTENT in a fresh object is equal (the token-refresh case)", () => {
    const refetched: Profile = { ...base };
    expect(isSameProfile(base, refetched)).toBe(true);
  });

  it("null vs non-null is never equal (sign-in / sign-out edges)", () => {
    expect(isSameProfile(null, base)).toBe(false);
    expect(isSameProfile(base, null)).toBe(false);
  });

  it("any real content change is detected (role edit → fresh identity must propagate)", () => {
    expect(isSameProfile(base, { ...base, role: "coach" })).toBe(false);
    expect(isSameProfile(base, { ...base, full_name: "Renamed" })).toBe(false);
    expect(isSameProfile(base, { ...base, coach_kind: "site" })).toBe(false);
    expect(isSameProfile(base, { ...base, avatar_url: "https://x/y.png" })).toBe(false);
  });

  it("null-valued fields flipping to strings (and back) are content changes", () => {
    expect(isSameProfile(base, { ...base, phone: "+20100" })).toBe(false);
    expect(isSameProfile({ ...base, phone: "+20100" }, base)).toBe(false);
  });

  it("a different key set is never equal (schema drift must not be silenced)", () => {
    const short = { ...base } as Profile;
    delete (short as Record<string, unknown>).referral_code;
    expect(isSameProfile(base, short)).toBe(false);
    expect(isSameProfile(short, base)).toBe(false);
  });

  it("boolean false vs null-style falsy confusion does not slip through", () => {
    // Object.is(false, null) is false — the gate must NOT use loose truthiness.
    const withTest: Profile = { ...base, is_test_account: true };
    expect(isSameProfile(base, withTest)).toBe(false);
  });
});
