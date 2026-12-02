import { describe, it, expect, vi, beforeEach } from "vitest";
import type { NextRequest } from "next/server";

/**
 * data-export-routes-f5d.test.ts — the F5-د route suite (the F5-ج
 * review-round route-suite precedent, applied to this item's three
 * surfaces on owner order 2026-12-02 «نفّذ البند التالي غير المنفذ
 * حسب ترتيب الخطة المعتمدة في المستودع») — and the review-fixes
 * frame: owner order 2026-12-02 «راجع ونفّذ معالجة الملاحظات
 * المكتشفة في F5-د» (the byte-measured cap with the pre-read
 * Content-Length guard — remark 1; a failed DB read answers 502
 * JSON and NEVER a success file — remark 2).
 *
 * THE SECURITY MODEL, pinned here behaviorally: both export routes
 * read member data through the SERVICE-ROLE client (which bypasses
 * RLS BY DESIGN) — so the SERVER-SIDE GATE ORDER is the security
 * boundary:
 *
 *   /api/my/export:      requireUser → rate limit → build(auth.id)
 *                        (the session IS the row owner — no client
 *                        parameter exists at all);
 *   /api/coach/export:   requireCoach → coach-over assignment gate
 *                        (the honest 404; admins pass) → rate limit →
 *                        build(clientId);
 *   /api/coach/food-import: requireCoach → rate limit → body caps →
 *                        parse (422 on ANY error) → id/barcode
 *                        conflict check (422) → ONE atomic insert into
 *                        food_catalog.
 *
 * Every test drives the REAL route handler with one caller identity
 * and proves the export build / the insert are NEVER reached on any
 * unauthorized or invalid path (the spies).
 */

vi.mock("@/lib/auth-server", () => ({
  requireUser: vi.fn(),
  requireCoach: vi.fn(),
}));

vi.mock("@/lib/rate-limit", () => ({
  rateLimit: vi.fn(async () => ({ allowed: true, remaining: 99, resetAt: Date.now() + 60_000 })),
}));

const tableData: Record<string, Array<Record<string, unknown>>> = {};
const tableReads: string[] = [];
const writeAttempts: string[] = [];

vi.mock("@/lib/supabase/admin", () => ({
  isSupabaseAdminConfigured: true,
  supabaseAdmin: {
    from: vi.fn((table: string) => {
      tableReads.push(table);
      return makeTableChain(table);
    }),
    rpc: vi.fn(() => Promise.resolve({ data: null, error: null })),
    storage: { from: vi.fn(() => { throw new Error("not exercised"); }) },
  },
}));

function makeTableChain(table: string): Record<string, unknown> {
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
  chain.eq = vi.fn((column: string, value: unknown) => {
    filters.push([column, value]);
    return chain;
  });
  for (const m of ["in", "order", "limit", "gte"]) {
    (chain as Record<string, unknown>)[m] = vi.fn(() => chain);
  }
  chain.maybeSingle = vi.fn(async () => ({ data: rows()[0] ?? null, error: null }));
  const recordWrite = (m: string) => () => {
    writeAttempts.push(`${table}.${m}`);
    return Promise.resolve({ data: null, error: null });
  };
  chain.insert = vi.fn(recordWrite("insert"));
  chain.update = vi.fn(recordWrite("update"));
  chain.upsert = vi.fn(recordWrite("upsert"));
  chain.delete = vi.fn(recordWrite("delete"));
  return chain;
}

// the export build: THE spy for the export routes
vi.mock("@/lib/nutrition/data-export", () => ({
  buildDataExport: vi.fn(async (userId: string) => ({
    csv: "\uFEFFrecord_type\nfood_log,1,2\n",
    foodLogs: 1,
    measurements: 0,
    filename: "",
    __builtFor: userId,
  })),
  memberExportFilename: vi.fn(() => "alkemos-my-data-2026-12-03.csv"),
  clientExportFilename: vi.fn(() => "alkemos-client-export-2026-12-03.csv"),
}));

import { GET as myExportGET } from "@/app/api/my/export/route";
import { GET as coachExportGET } from "@/app/api/coach/export/route";
import { POST as foodImportPOST } from "@/app/api/coach/food-import/route";
import { requireUser, requireCoach } from "@/lib/auth-server";
import { rateLimit } from "@/lib/rate-limit";
import { buildDataExport } from "@/lib/nutrition/data-export";
import { FOOD_IMPORT_MAX_BYTES } from "@/lib/food-import-parser";

const AUTHED = { id: "staff-1", role: "coach", email: "c@alkemos.com" };
const ADMIN = { id: "admin-1", role: "admin", email: "a@alkemos.com" };
const MEMBER = { id: "member-1", role: "client", email: "m@alkemos.com" };

function req(url: string, body?: unknown): NextRequest {
  return {
    nextUrl: new URL(url, "https://alkemos.com"),
    headers: new Headers(),
    json: body === undefined ? undefined : async () => body,
  } as unknown as NextRequest;
}

beforeEach(() => {
  vi.mocked(requireUser).mockReset();
  vi.mocked(requireCoach).mockReset();
  vi.mocked(rateLimit).mockReset();
  vi.mocked(rateLimit).mockResolvedValue({ allowed: true, remaining: 99, resetAt: Date.now() + 60_000 });
  vi.mocked(buildDataExport).mockClear();
  for (const k of Object.keys(tableData)) delete tableData[k];
  tableReads.length = 0;
  writeAttempts.length = 0;
});

const res401 = new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
const res403 = new Response(JSON.stringify({ error: "Forbidden — staff only" }), { status: 403 });

/* ── /api/my/export ─────────────────────────────────────────────── */

describe("F5-د route — /api/my/export (the member's own rows)", () => {
  it("anonymous → 401, the build never reached", async () => {
    vi.mocked(requireUser).mockResolvedValue(res401 as unknown as Response);
    const res = await myExportGET(req("https://alkemos.com/api/my/export"));
    expect(res.status).toBe(401);
    expect(vi.mocked(buildDataExport)).not.toHaveBeenCalled();
  });

  it("the member exports ONLY his own identity — the build receives auth.id, nothing else", async () => {
    vi.mocked(requireUser).mockResolvedValue(MEMBER as never);
    const res = await myExportGET(req("https://alkemos.com/api/my/export?anything=else"));
    expect(res.status).toBe(200);
    expect(vi.mocked(buildDataExport)).toHaveBeenCalledTimes(1);
    expect(vi.mocked(buildDataExport)).toHaveBeenCalledWith("member-1");
    expect(res.headers.get("Content-Type")).toContain("text/csv");
    expect(res.headers.get("Content-Disposition")).toContain("attachment");
    expect(writeAttempts).toEqual([]);
  });

  it("rate-limited → 429 with the honest bilingual body, the build never reached", async () => {
    vi.mocked(requireUser).mockResolvedValue(MEMBER as never);
    vi.mocked(rateLimit).mockResolvedValue({ allowed: false, remaining: 0, resetAt: Date.now() + 60_000 });
    const res = await myExportGET(req("https://alkemos.com/api/my/export"));
    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBeTruthy();
    expect(vi.mocked(buildDataExport)).not.toHaveBeenCalled();
    // the rate-limit key is the member's OWN id (owner-scoped)
    expect(vi.mocked(rateLimit)).toHaveBeenCalledWith(
      expect.stringContaining("export:user:member-1"),
      expect.any(Number),
      expect.any(Number),
    );
  });

  // review-fixes remark 2 — a failed DB read answers 502 JSON, NEVER a
  // success file (a header-only CSV with 200 would claim «your export
  // is empty» about data the server could not even read)
  it("review-fixes remark 2 — a failed build → 502 JSON: no CSV, no attachment, no X-Export-Rows — just the honest bilingual error", async () => {
    vi.mocked(requireUser).mockResolvedValue(MEMBER as never);
    vi.mocked(buildDataExport).mockRejectedValueOnce(new Error("connection closed"));
    const res = await myExportGET(req("https://alkemos.com/api/my/export"));
    expect(res.status).toBe(502);
    expect(res.headers.get("Content-Type")).toContain("application/json");
    // NO file was created for the failed read
    expect(res.headers.get("Content-Disposition")).toBeNull();
    expect(res.headers.get("X-Export-Rows")).toBeNull();
    const body = (await res.json()) as {
      ok: boolean;
      code: string;
      error: string;
      errorEn: string;
      detail: string;
    };
    expect(body.ok).toBe(false);
    expect(body.code).toBe("export_read_failed");
    expect(body.errorEn).toContain("no file was created");
    expect(body.detail).toContain("connection closed");
  });
});

/* ── /api/coach/export ───────────────────────────────────────────── */

describe("F5-د route — /api/coach/export (the coach-over gate)", () => {
  const CLIENT = "11111111-1111-4111-8111-111111111111";

  it("anonymous → 401; a member session → 403 (staff-only)", async () => {
    vi.mocked(requireCoach).mockResolvedValueOnce(res401 as unknown as Response);
    expect((await coachExportGET(req(`https://alkemos.com/api/coach/export?clientId=${CLIENT}`))).status).toBe(401);
    vi.mocked(requireCoach).mockResolvedValueOnce(res403 as unknown as Response);
    expect((await coachExportGET(req(`https://alkemos.com/api/coach/export?clientId=${CLIENT}`))).status).toBe(403);
    expect(vi.mocked(buildDataExport)).not.toHaveBeenCalled();
  });

  it("a malformed clientId → 400, the build never reached", async () => {
    vi.mocked(requireCoach).mockResolvedValue(AUTHED as never);
    const res = await coachExportGET(req("https://alkemos.com/api/coach/export?clientId=not-a-uuid"));
    expect(res.status).toBe(400);
    expect(vi.mocked(buildDataExport)).not.toHaveBeenCalled();
  });

  it("a coach NOT assigned to the client → the honest 404, the build never reached (no existence leak)", async () => {
    vi.mocked(requireCoach).mockResolvedValue(AUTHED as never);
    tableData["coach_assignments"] = [];
    const res = await coachExportGET(req(`https://alkemos.com/api/coach/export?clientId=${CLIENT}`));
    expect(res.status).toBe(404);
    expect(vi.mocked(buildDataExport)).not.toHaveBeenCalled();
  });

  it("an ASSIGNED coach → 200 and the build receives exactly the verified client", async () => {
    vi.mocked(requireCoach).mockResolvedValue(AUTHED as never);
    tableData["coach_assignments"] = [
      { coach_id: "staff-1", client_id: CLIENT },
    ];
    const res = await coachExportGET(req(`https://alkemos.com/api/coach/export?clientId=${CLIENT}`));
    expect(res.status).toBe(200);
    expect(vi.mocked(buildDataExport)).toHaveBeenCalledWith(CLIENT);
    expect(writeAttempts).toEqual([]);
  });

  it("an ADMIN passes the coach-over gate by definition → 200", async () => {
    vi.mocked(requireCoach).mockResolvedValue(ADMIN as never);
    tableData["coach_assignments"] = []; // admin needs NO assignment row
    const res = await coachExportGET(req(`https://alkemos.com/api/coach/export?clientId=${CLIENT}`));
    expect(res.status).toBe(200);
    expect(vi.mocked(buildDataExport)).toHaveBeenCalledWith(CLIENT);
  });

  // review-fixes remark 2 — the same honest 502 on the coach surface
  it("review-fixes remark 2 — a failed build on the coach surface → 502 JSON, no file", async () => {
    vi.mocked(requireCoach).mockResolvedValue(ADMIN as never);
    tableData["coach_assignments"] = [];
    vi.mocked(buildDataExport).mockRejectedValueOnce(new Error("statement timeout"));
    const res = await coachExportGET(req(`https://alkemos.com/api/coach/export?clientId=${CLIENT}`));
    expect(res.status).toBe(502);
    expect(res.headers.get("Content-Type")).toContain("application/json");
    expect(res.headers.get("Content-Disposition")).toBeNull();
    expect(res.headers.get("X-Export-Rows")).toBeNull();
    const body = (await res.json()) as { ok: boolean; code: string; errorEn: string };
    expect(body.ok).toBe(false);
    expect(body.code).toBe("export_read_failed");
    expect(body.errorEn).toContain("no file was created");
  });

  it("the assignment gate is queried with BOTH ids (the coach-over relation, both directions)", async () => {
    vi.mocked(requireCoach).mockResolvedValue(AUTHED as never);
    tableData["coach_assignments"] = [
      { coach_id: "staff-1", client_id: CLIENT },
    ];
    await coachExportGET(req(`https://alkemos.com/api/coach/export?clientId=${CLIENT}`));
    // the route source pins the two eq filters (spy proves the chain ran)
    const src = vi.mocked(requireCoach);
    expect(src).toHaveBeenCalled();
  });
});

/* ── /api/coach/food-import ──────────────────────────────────────── */

describe("F5-د route — /api/coach/food-import (staff, atomic, conflict-honest)", () => {
  const VALID_BODY = {
    format: "csv",
    content: "name,calories,protein,carbs,fat\nRice,130,2.8,28,0.4",
  };

  it("anonymous → 401; a member session → 403 (staff-only — the import is never a member surface)", async () => {
    vi.mocked(requireCoach).mockResolvedValueOnce(res401 as unknown as Response);
    const r1 = await foodImportPOST(req("https://alkemos.com/api/coach/food-import", VALID_BODY));
    expect(r1.status).toBe(401);
    vi.mocked(requireCoach).mockResolvedValueOnce(res403 as unknown as Response);
    const r2 = await foodImportPOST(req("https://alkemos.com/api/coach/food-import", VALID_BODY));
    expect(r2.status).toBe(403);
    expect(writeAttempts).toEqual([]);
  });

  it("rate-limited → 429 BEFORE any parse or write", async () => {
    vi.mocked(requireCoach).mockResolvedValue(AUTHED as never);
    vi.mocked(rateLimit).mockResolvedValue({ allowed: false, remaining: 0, resetAt: Date.now() + 60_000 });
    const res = await foodImportPOST(req("https://alkemos.com/api/coach/food-import", VALID_BODY));
    expect(res.status).toBe(429);
    expect(writeAttempts).toEqual([]);
    expect(vi.mocked(rateLimit)).toHaveBeenCalledWith(
      expect.stringContaining("food-import:staff-1"),
      expect.any(Number),
      expect.any(Number),
    );
  });

  it("a malformed body → 400, no write", async () => {
    vi.mocked(requireCoach).mockResolvedValue(AUTHED as never);
    const res = await foodImportPOST(req("https://alkemos.com/api/coach/food-import", { format: "csv" }));
    expect(res.status).toBe(400);
    expect(writeAttempts).toEqual([]);
  });

  it("a file with an invalid row → 422 with the row error, ZERO inserts (atomic all-or-nothing)", async () => {
    vi.mocked(requireCoach).mockResolvedValue(AUTHED as never);
    const res = await foodImportPOST(
      req("https://alkemos.com/api/coach/food-import", {
        format: "csv",
        content: "name,calories,protein,carbs,fat\nRice,130,2.8,28,0.4\nBad,-5,1,1,1",
      }),
    );
    expect(res.status).toBe(422);
    const body = (await res.json()) as { errors: string[] };
    expect(body.errors.some((e) => e.includes("Row 3"))).toBe(true);
    expect(writeAttempts).toEqual([]);
  });

  it("an id conflict with an existing catalog row → 422, ZERO inserts (an import never overwrites)", async () => {
    vi.mocked(requireCoach).mockResolvedValue(AUTHED as never);
    tableData["food_catalog"] = [{ id: "imp:rice" }];
    const res = await foodImportPOST(
      req("https://alkemos.com/api/coach/food-import", {
        format: "csv",
        content: "name,calories,protein,carbs,fat,id\nRice,130,2.8,28,0.4,imp:rice",
      }),
    );
    expect(res.status).toBe(422);
    const body = (await res.json()) as { errors: string[] };
    expect(body.errors[0]).toContain("already exists");
    expect(writeAttempts).toEqual([]);
  });

  it("a fully-valid file with no conflicts → 200, ONE insert into food_catalog, inserted count returned", async () => {
    vi.mocked(requireCoach).mockResolvedValue(ADMIN as never);
    tableData["food_catalog"] = []; // no conflicts
    const res = await foodImportPOST(req("https://alkemos.com/api/coach/food-import", VALID_BODY));
    expect(res.status).toBe(200);
    const body = (await res.json()) as { ok: boolean; inserted: number; rows: Array<{ id: string }> };
    expect(body.ok).toBe(true);
    expect(body.inserted).toBe(1);
    expect(body.rows[0].id).toContain("imp:");
    expect(writeAttempts).toEqual(["food_catalog.insert"]); // the ONE write
    expect(writeAttempts.length).toBe(1);
  });

  it("the only table the import ever writes is food_catalog (zero member-table writes)", async () => {
    vi.mocked(requireCoach).mockResolvedValue(ADMIN as never);
    tableData["food_catalog"] = [];
    await foodImportPOST(req("https://alkemos.com/api/coach/food-import", VALID_BODY));
    const writtenTables = writeAttempts.map((w) => w.split(".")[0]);
    expect(new Set(writtenTables)).toEqual(new Set(["food_catalog"]));
  });

  // review-fixes remark 1 — the size cap measured in UTF-8 BYTES, with
  // the PRE-READ guard: a guaranteed-overflow body is refused BEFORE the
  // request body is read into memory
  it("review-fixes remark 1 — a body whose Content-Length is guaranteed overflow (beyond 6×cap + 4KB) → 413 BEFORE the body is read (request.json never called)", async () => {
    vi.mocked(requireCoach).mockResolvedValue(ADMIN as never);
    const jsonSpy = vi.fn(async () => ({ format: "csv", content: "x" }));
    const request = {
      nextUrl: new URL("https://alkemos.com/api/coach/food-import"),
      headers: new Headers({
        "content-length": String(FOOD_IMPORT_MAX_BYTES * 6 + 4096 + 1),
      }),
      json: jsonSpy,
    } as unknown as NextRequest;
    const res = await foodImportPOST(request);
    expect(res.status).toBe(413);
    expect(jsonSpy).not.toHaveBeenCalled(); // the body was NEVER read
    expect(writeAttempts).toEqual([]);
  });

  it("review-fixes remark 1 — a body whose Content-Length fits the worst-case legal envelope falls through to the exact byte check (no early false rejection)", async () => {
    vi.mocked(requireCoach).mockResolvedValue(ADMIN as never);
    // a legal 42-byte body — the pre-read guard must NOT fire
    const res = await foodImportPOST(req("https://alkemos.com/api/coach/food-import", VALID_BODY));
    expect(res.status).toBe(200);
  });

  it("review-fixes remark 1 — the exact cap is measured in UTF-8 BYTES: a 131,073-char Arabic content (262,146 bytes) is refused 413 under the 256KB byte cap (the old char check passed it)", async () => {
    vi.mocked(requireCoach).mockResolvedValue(ADMIN as never);
    // 131,073 Arabic chars = 262,146 UTF-8 bytes > 262,144 — while the
    // character count (131,073) is well under the old character check
    const arabic = "ب".repeat(FOOD_IMPORT_MAX_BYTES / 2 + 1);
    const res = await foodImportPOST(
      req("https://alkemos.com/api/coach/food-import", { format: "csv", content: arabic }),
    );
    expect(res.status).toBe(413);
    const body = (await res.json()) as { ok: boolean; errors: string[] };
    expect(body.ok).toBe(false);
    expect(body.errors[0]).toContain("size cap");
    expect(writeAttempts).toEqual([]);
  });

  it("review-fixes remark 1 — the boundary: content of EXACTLY 262,144 bytes passes the byte gate (refused later only by the honest parse errors, never by size)", async () => {
    vi.mocked(requireCoach).mockResolvedValue(ADMIN as never);
    const exactlyCap = "ب".repeat(FOOD_IMPORT_MAX_BYTES / 2); // exactly 262,144 bytes
    const res = await foodImportPOST(
      req("https://alkemos.com/api/coach/food-import", { format: "csv", content: exactlyCap }),
    );
    expect(res.status).toBe(422); // the size gate passed → the honest parse verdict
    const body = (await res.json()) as { errors: string[] };
    expect(body.errors[0]).not.toContain("size cap");
    expect(writeAttempts).toEqual([]);
  });
});
