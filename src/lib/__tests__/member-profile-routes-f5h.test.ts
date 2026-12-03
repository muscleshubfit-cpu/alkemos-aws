import { describe, it, expect, vi, beforeEach } from "vitest";
import type { NextRequest } from "next/server";

/**
 * member-profile-routes-f5h.test.ts — the F5-هـ route suite (the F5-د
 * route-suite precedent, applied to the member nutrition profile on
 * owner order «نفّذ البند التالي غير المنفذ حسب ترتيب الخطة المعتمدة في
 * المستودع» — Wave-5 item 5).
 *
 * THE SECURITY MODEL, pinned here behaviorally: the route reads member
 * data through the SERVICE-ROLE client (which bypasses RLS BY DESIGN) —
 * so the SERVER-SIDE GATE is the security boundary:
 *
 *   /api/my/nutrition-profile: requireUser → buildMemberProfile(auth.id)
 *     (the session IS the row owner — no client parameter exists AT
 *     ALL; a spoofed ?clientId=… is IGNORED: the build is called with
 *     the session id and the session id only);
 *   GET-only: no POST/PUT/DELETE handler exists (read-only by design);
 *   Server-Timing (auth/profile/total) rides EVERY response — the
 *   F5-ج measurement surface law.
 */

vi.mock("@/lib/auth-server", () => ({
  requireUser: vi.fn(),
}));

vi.mock("@/lib/supabase/admin", () => ({
  isSupabaseAdminConfigured: true,
  supabaseAdmin: { from: vi.fn(() => { throw new Error("never reached"); }) },
}));

vi.mock("@/lib/nutrition/member-profile", () => ({
  buildMemberProfile: vi.fn(async (userId: string) => ({
    status: "ok",
    trend: null,
    adherence: null,
    frequentFoods: [],
    notes: null,
    __builtFor: userId,
  })),
}));

import { GET } from "@/app/api/my/nutrition-profile/route";
import { requireUser } from "@/lib/auth-server";
import { buildMemberProfile } from "@/lib/nutrition/member-profile";

const MEMBER = { id: "member-1", role: "client", email: "m@alkemos.com" };

function req(url: string): NextRequest {
  return {
    nextUrl: new URL(url, "https://alkemos.com"),
    headers: new Headers(),
  } as unknown as NextRequest;
}

beforeEach(() => {
  vi.mocked(requireUser).mockReset();
  vi.mocked(buildMemberProfile).mockClear();
});

/* ── the session gate ─────────────────────────────────────────────── */

describe("GET /api/my/nutrition-profile", () => {
  it("answers 401 for an unauthenticated caller (and never builds)", async () => {
    vi.mocked(requireUser).mockResolvedValue(
      new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 }) as never,
    );
    const res = await GET(req("https://alkemos.com/api/my/nutrition-profile"));
    expect(res.status).toBe(401);
    expect(buildMemberProfile).not.toHaveBeenCalled();
  });

  it("answers 500 when the server is not configured (and never builds)", async () => {
    const { isSupabaseAdminConfigured } = await import("@/lib/supabase/admin");
    vi.mocked(requireUser).mockResolvedValue(MEMBER as never);
    const mod = await import("@/lib/supabase/admin");
    const restore = Object.getOwnPropertyDescriptor(mod, "isSupabaseAdminConfigured");
    Object.defineProperty(mod, "isSupabaseAdminConfigured", { value: false, configurable: true });
    const res = await GET(req("https://alkemos.com/api/my/nutrition-profile"));
    expect(res.status).toBe(500);
    expect(buildMemberProfile).not.toHaveBeenCalled();
    Object.defineProperty(mod, "isSupabaseAdminConfigured", {
      value: restore?.value,
      configurable: true,
    });
    expect(isSupabaseAdminConfigured).toBeDefined();
  });

  it("builds for the SESSION id only — a spoofed clientId parameter is IGNORED", async () => {
    vi.mocked(requireUser).mockResolvedValue(MEMBER as never);
    const res = await GET(
      req("https://alkemos.com/api/my/nutrition-profile?clientId=someone-else"),
    );
    expect(res.status).toBe(200);
    // the payload was built for the SESSION member — never the query param
    expect(buildMemberProfile).toHaveBeenCalledTimes(1);
    expect(buildMemberProfile).toHaveBeenCalledWith("member-1");
    const body = (await res.json()) as { __builtFor: string };
    expect(body.__builtFor).toBe("member-1");
  });

  it("carries the Server-Timing header (auth/profile/total) — the F5-ج law", async () => {
    vi.mocked(requireUser).mockResolvedValue(MEMBER as never);
    const res = await GET(req("https://alkemos.com/api/my/nutrition-profile"));
    expect(res.status).toBe(200);
    const timing = res.headers.get("Server-Timing") ?? "";
    expect(timing).toContain("auth;dur=");
    expect(timing).toContain("profile;dur=");
    expect(timing).toContain("total;dur=");
  });

  it("is read-only by design — the module exports GET ONLY (no POST/PUT/DELETE)", async () => {
    const mod = await import("@/app/api/my/nutrition-profile/route");
    expect(typeof mod.GET).toBe("function");
    expect((mod as Record<string, unknown>).POST).toBeUndefined();
    expect((mod as Record<string, unknown>).PUT).toBeUndefined();
    expect((mod as Record<string, unknown>).DELETE).toBeUndefined();
  });
});
