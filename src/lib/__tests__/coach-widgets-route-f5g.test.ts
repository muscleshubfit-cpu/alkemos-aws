import { describe, it, expect, vi, beforeEach } from "vitest";
import type { NextRequest } from "next/server";

/**
 * coach-widgets-route-f5g.test.ts — the F5-ج REVIEW-ROUND route suite
 * (owner order 2026-12-02, note 2: «مراجعة حدود الأمان: المسار يستخدم
 * supabaseAdmin الذي يتجاوز RLS؛ أثبت سلامة عزل بيانات العملاء عبر
 * جميع مسارات القراءة، واختبارات تمنع الوصول غير المصرح به»).
 *
 * THE SECURITY MODEL, pinned here behaviorally: the widgets route reads
 * member data through the SERVICE-ROLE client (supabaseAdmin), which
 * bypasses RLS BY DESIGN — so the SERVER-SIDE GATE ORDER is the
 * security boundary:
 *
 *   1. requireCoach (staff-only — a client-role session gets 403, an
 *      anonymous call gets 401);
 *   2. the coach-over assignment gate (coach_assignments lookup, the
 *      honest 404 for a client the coach is NOT assigned to — admins
 *      pass by the platform's is_coach_over definition);
 *   3. ONLY THEN buildCoachWidgets(clientId) — and the core eq-scopes
 *      every read to that verified clientId (pinned in
 *      coach-widgets-f5g.test.ts's ownership-scoping recorder).
 *
 * Every test below drives the REAL route handler with one caller
 * identity and proves the widgets build is NEVER reached on any
 * unauthorized path (the build spy) — these are the tests that FAIL if
 * anyone ever reorders the gates, drops one, or passes an unverified
 * id to the build.
 */

// the auth gate: per-test controlled (requireCoach returns the caller
// identity, or a 401/403 Response — exactly as the real helper does)
vi.mock("@/lib/auth-server", () => ({
  requireCoach: vi.fn(),
}));

// the admin client: only the coach_assignments gate read is exercised
// at this level (the feeds are the build's own business — mocked next)
vi.mock("@/lib/supabase/admin", () => ({
  isSupabaseAdminConfigured: true,
  supabaseAdmin: {
    from: vi.fn((table: string) => {
      tableReads.push(table);
      return makeTableChain(table);
    }),
  },
}));

// the widgets build: THE spy — the whole suite's assertion surface
vi.mock("@/lib/nutrition/coach-widgets", () => ({
  buildCoachWidgets: vi.fn(async (userId: string) => ({
    status: "ok",
    adherence: null,
    weightTrend: null,
    calorieBank: null,
    micros: null,
    __builtFor: userId,
  })),
}));

import { GET } from "@/app/api/coach/widgets/route";
import { buildCoachWidgets } from "@/lib/nutrition/coach-widgets";
import { requireCoach } from "@/lib/auth-server";

const tableData: Record<string, Array<Record<string, unknown>>> = {};
const tableReads: string[] = [];

function makeTableChain(table: string): Record<string, unknown> {
  // the eq filters are APPLIED (the gate's own semantics: the assignment
  // lookup only finds the row that matches BOTH coach_id and client_id)
  const filters: Array<[string, unknown]> = [];
  const rows = () => {
    let out = tableData[table] ?? [];
    for (const [col, val] of filters) out = out.filter((r) => r[col] === val);
    return out;
  };
  const chain: Record<string, unknown> = {};
  chain.then = (
    onFulfilled: (v: unknown) => unknown,
    onRejected?: (r: unknown) => unknown,
  ) => Promise.resolve({ data: rows(), error: null }).then(onFulfilled, onRejected);
  chain.select = vi.fn(() => chain);
  chain.eq = vi.fn((col: string, val: unknown) => {
    filters.push([col, val]);
    return chain;
  });
  for (const m of ["order", "limit"]) {
    chain[m] = vi.fn(() => chain);
  }
  chain.maybeSingle = vi.fn(async () => ({ data: rows()[0] ?? null, error: null }));
  return chain;
}

const MEMBER_A = "0691ab09-b3ab-4118-99e2-f98d8af345ba";
const MEMBER_B = "ddeced7e-8aff-4d40-9ff2-3498ba42db44";
const COACH_1 = "1d01c596-374a-4a58-bfff-6662c27bee40";

function makeRequest(clientId: string): NextRequest {
  const url = `http://localhost:3000/api/coach/widgets?clientId=${clientId}`;
  return { url, nextUrl: new URL(url) } as unknown as NextRequest;
}

/** requireCoach resolving to a staff caller (the AuthUser shape the
 * route reads: id + role). */
function asStaff(id: string, role: "coach" | "admin") {
  vi.mocked(requireCoach).mockResolvedValue({ id, role } as never);
}

beforeEach(() => {
  for (const k of Object.keys(tableData)) delete tableData[k];
  tableReads.length = 0;
  vi.mocked(requireCoach).mockReset();
  vi.mocked(buildCoachWidgets).mockClear();
});

describe("F5-ج review round — the unauthorized-access gates (route-level)", () => {
  it("anonymous (no session) → 401, and the widgets build is NEVER reached", async () => {
    vi.mocked(requireCoach).mockResolvedValue(
      new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 }) as never,
    );
    const res = await GET(makeRequest(MEMBER_A));
    expect(res.status).toBe(401);
    expect(buildCoachWidgets).not.toHaveBeenCalled();
  });

  it("a client-role session (the member himself) → 403, and the build is NEVER reached", async () => {
    vi.mocked(requireCoach).mockResolvedValue(
      new Response(JSON.stringify({ error: "Forbidden — staff only" }), { status: 403 }) as never,
    );
    const res = await GET(makeRequest(MEMBER_A));
    expect(res.status).toBe(403);
    expect(buildCoachWidgets).not.toHaveBeenCalled();
  });

  it("a coach NOT assigned to the client → the honest 404, and the build is NEVER reached", async () => {
    asStaff(COACH_1, "coach");
    // no coach_assignments row links COACH_1 to MEMBER_A
    const res = await GET(makeRequest(MEMBER_A));
    expect(res.status).toBe(404);
    expect(buildCoachWidgets).not.toHaveBeenCalled();
    // the gate DID run (the assignment lookup happened before the 404)
    expect(tableReads).toContain("coach_assignments");
  });

  it("a malformed clientId → 400 before any member data is touched", async () => {
    asStaff(COACH_1, "coach");
    const res = await GET(makeRequest("not-a-uuid"));
    expect(res.status).toBe(400);
    expect(buildCoachWidgets).not.toHaveBeenCalled();
    expect(tableReads).toEqual([]); // not even the gate ran
  });

  it("an ASSIGNED coach → 200, and the build runs with EXACTLY the gate-verified clientId", async () => {
    asStaff(COACH_1, "coach");
    tableData["coach_assignments"] = [
      { coach_id: COACH_1, client_id: MEMBER_A },
      { coach_id: "someone-else", client_id: MEMBER_B },
    ];
    const res = await GET(makeRequest(MEMBER_A));
    expect(res.status).toBe(200);
    expect(buildCoachWidgets).toHaveBeenCalledTimes(1);
    expect(buildCoachWidgets).toHaveBeenCalledWith(MEMBER_A);
    const body = (await res.json()) as Record<string, unknown>;
    expect(body.status).toBe("ok");
  });

  it("an assigned coach for a DIFFERENT client (member B is assigned to another coach) → 404, no build", async () => {
    asStaff(COACH_1, "coach");
    tableData["coach_assignments"] = [
      { coach_id: "someone-else", client_id: MEMBER_B },
    ];
    const res = await GET(makeRequest(MEMBER_B));
    expect(res.status).toBe(404);
    expect(buildCoachWidgets).not.toHaveBeenCalled();
  });

  it("an ADMIN passes the gate BY DEFINITION (no assignment lookup) and the build runs", async () => {
    asStaff("admin-root", "admin");
    const res = await GET(makeRequest(MEMBER_A));
    expect(res.status).toBe(200);
    expect(buildCoachWidgets).toHaveBeenCalledTimes(1);
    expect(buildCoachWidgets).toHaveBeenCalledWith(MEMBER_A);
    // admins skip the assignment lookup (the is_coach_over definition)
    expect(tableReads).not.toContain("coach_assignments");
  });

  it("the 200 response carries the Server-Timing measurement surface (the review-round note 1)", async () => {
    asStaff(COACH_1, "coach");
    tableData["coach_assignments"] = [{ coach_id: COACH_1, client_id: MEMBER_A }];
    const res = await GET(makeRequest(MEMBER_A));
    const timing = res.headers.get("Server-Timing") ?? "";
    expect(timing).toMatch(/auth;dur=\d+/);
    expect(timing).toMatch(/gate;dur=\d+/);
    expect(timing).toMatch(/widgets;dur=\d+/);
    expect(timing).toMatch(/total;dur=\d+/);
  });
});
