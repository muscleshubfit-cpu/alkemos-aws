import { describe, it, expect } from "vitest";
import { postLoginView } from "@/lib/auth-post-login";

/**
 * LOGIN-FLOW-REPAIR 2026-12-09 canary — the post-login redirect
 * decision table. Every row pins the file header's law; the null/
 * undefined rows are THE regression: an unknown role must never open
 * the coaches console (the exact wrong-redirect bug this closes).
 */
describe("postLoginView — the post-login redirect decision table", () => {
  it("an explicit coach lands on the coaches console", () => {
    expect(postLoginView("coach")).toBe("coach");
  });

  it("an explicit admin lands on HIS console (Phase 51 staff-identity law)", () => {
    expect(postLoginView("admin")).toBe("admin");
  });

  it("a client lands on the member dashboard", () => {
    expect(postLoginView("client")).toBe("dashboard");
  });

  it("THE REGRESSION: an unknown role NEVER opens the coaches console", () => {
    // signIn's profile can be null (profiles row read failed / row
    // missing at login time) — the pre-fix code treated that as staff
    // and sent the member to /coach. The table must keep him on the
    // member surface.
    expect(postLoginView(null)).toBe("dashboard");
    expect(postLoginView(undefined)).toBe("dashboard");
    expect(postLoginView("")).toBe("dashboard");
  });

  it("an unexpected future role stays on the member surface (fail-safe direction)", () => {
    expect(postLoginView("some-new-role")).toBe("dashboard");
  });
});
