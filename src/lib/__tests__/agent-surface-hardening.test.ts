import { describe, beforeEach, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

/**
 * AGENT-SURFACE HARDENING (Phase-576 corrective review, 2026-12-11 Cairo)
 * — route-level proof for the abuse guards added on top of Phase 576's
 * first pass. The 576 code shipped input validation but NO abuse
 * guards; the corrective review adds, and pins here:
 *
 * POST /api/mcp:
 *   • per-IP rate limit → 429 + Retry-After (never cached, CORS kept)
 *   • request-size cap 128 KB → 413 both via the declared Content-Length
 *     (rejected BEFORE the body is read) and via a streamed chunked
 *     body with no Content-Length (read aborted at the cap)
 *   • invalid JSON → 400 with the JSON-RPC -32700 parse error
 *   • a legitimate initialize still answers 200 with CORS + no-store
 *   • GET stays 405 (stateless law), OPTIONS stays 204 + CORS
 *
 * GET /api/agent-search (the Search-for-Agents + WebMCP browser tools'
 * endpoint — the other half of the agent search surface):
 *   • per-IP rate limit → 429 + Retry-After (never cached)
 *   • valid query → 200 JSON (the normal path unaffected)
 *   • invalid (short) query → 400 (pre-existing validation, pinned here)
 */

const rateLimitMock = vi.fn(async () => ({ allowed: true, remaining: 0, resetAt: Date.now() }));

vi.mock("@/lib/rate-limit", () => ({
  clientIp: vi.fn(() => "127.0.0.1"),
  rateLimit: rateLimitMock,
}));

const mcpUrl = "http://localhost/api/mcp";
const searchUrl = (q: string) => `http://localhost/api/agent-search?q=${encodeURIComponent(q)}`;

async function importMcpRoute() {
  return import("@/app/api/mcp/route");
}

function postReq(body: BodyInit, headers: Record<string, string> = {}): NextRequest {
  return new NextRequest(mcpUrl, {
    method: "POST",
    body,
    headers: { "Content-Type": "application/json", ...headers },
  }) as NextRequest;
}

describe("POST /api/mcp — corrective-review abuse guards", () => {
  beforeEach(() => {
    rateLimitMock.mockClear();
    rateLimitMock.mockResolvedValue({ allowed: true, remaining: 0, resetAt: Date.now() });
  });

  it("legitimate initialize answers 200 with CORS and no-store", async () => {
    const { POST } = await importMcpRoute();
    const res = await POST(
      postReq(JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize" })),
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("access-control-allow-origin")).toBe("*");
    expect(res.headers.get("cache-control")).toBe("no-store");
    const body = (await res.json()) as { result: { serverInfo: { name: string } } };
    expect(body.result.serverInfo.name).toBe("alkemos-agent-tools");
  });

  it("oversized DECLARED body (Content-Length) → 413 before the body is read", async () => {
    const { POST, MCP_MAX_BODY_BYTES } = await importMcpRoute();
    // A string body makes undici set the declared Content-Length header.
    const oversized = JSON.stringify({ jsonrpc: "2.0", id: 1, method: "ping" }) + " ".repeat(MCP_MAX_BODY_BYTES);
    const res = await POST(postReq(oversized));
    expect(res.status).toBe(413);
    expect(res.headers.get("access-control-allow-origin")).toBe("*");
    const body = (await res.json()) as { error: { code: number } };
    expect(body.error.code).toBe(-32700);
  });

  it("oversized CHUNKED body (no Content-Length) → read aborted at the cap → 413", async () => {
    const { POST, MCP_MAX_BODY_BYTES } = await importMcpRoute();
    const chunks: Uint8Array[] = [];
    let emitted = 0;
    const encoder = new TextEncoder();
    while (emitted <= MCP_MAX_BODY_BYTES) {
      const chunk = encoder.encode(`{"jsonrpc":"2.0","id":${emitted},"method":"ping"},`);
      chunks.push(chunk);
      emitted += chunk.byteLength;
    }
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        for (const c of chunks) controller.enqueue(c);
        controller.close();
      },
    });
    // Stream body → no Content-Length: only the streamed cap can stop it.
    const req = new NextRequest(mcpUrl, {
      method: "POST",
      body: stream,
      duplex: "half",
      headers: { "Content-Type": "application/json" },
    }) as unknown as NextRequest;
    const res = await POST(req);
    expect(res.status).toBe(413);
  });

  it("rate-limited caller → 429 + Retry-After + no-store (never cached)", async () => {
    const { POST } = await importMcpRoute();
    rateLimitMock.mockResolvedValue({ allowed: false, remaining: 0, resetAt: Date.now() });
    const res = await POST(postReq(JSON.stringify({ jsonrpc: "2.0", id: 1, method: "ping" })));
    expect(res.status).toBe(429);
    expect(res.headers.get("retry-after")).toBe("60");
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("access-control-allow-origin")).toBe("*");
    const body = (await res.json()) as { error: { code: number; message: string } };
    expect(body.error.message).toContain("slow down");
  });

  it("invalid JSON body → 400 with the JSON-RPC -32700 parse error", async () => {
    const { POST } = await importMcpRoute();
    const res = await POST(postReq("{invalid-json"));
    expect(res.status).toBe(400);
    const body = (await res.json()) as { error: { code: number; message: string } };
    expect(body.error.code).toBe(-32700);
  });

  it("GET stays 405 (stateless law) with Allow + CORS; OPTIONS stays 204 + CORS", async () => {
    const { GET, OPTIONS } = await importMcpRoute();
    const get = await GET();
    expect(get.status).toBe(405);
    expect(get.headers.get("allow")).toBe("POST, OPTIONS");
    expect(get.headers.get("access-control-allow-origin")).toBe("*");
    const options = await OPTIONS();
    expect(options.status).toBe(204);
    expect(options.headers.get("access-control-allow-origin")).toBe("*");
  });
});

describe("GET /api/agent-search — corrective-review rate limit (the WebMCP tools' endpoint)", () => {
  beforeEach(() => {
    rateLimitMock.mockClear();
    rateLimitMock.mockResolvedValue({ allowed: true, remaining: 0, resetAt: Date.now() });
  });

  it("valid query → 200 JSON results (the legitimate path unaffected)", async () => {
    const { GET } = await import("@/app/api/agent-search/route");
    const req = new NextRequest(searchUrl("chicken breast")) as NextRequest;
    const res = await GET(req);
    expect(res.status).toBe(200);
    const body = (await res.json()) as { query: string; results: Array<{ urlEn: string }> };
    expect(body.query).toBe("chicken breast");
    expect(body.results.length).toBeGreaterThan(0);
    expect(body.results[0].urlEn).toContain("https://alkemos.com/foods/");
  });

  it("too-short query → 400 (pre-existing validation pinned)", async () => {
    const { GET } = await import("@/app/api/agent-search/route");
    const req = new NextRequest(searchUrl("x")) as NextRequest;
    const res = await GET(req);
    expect(res.status).toBe(400);
  });

  it("rate-limited caller → 429 + Retry-After, never cached", async () => {
    const { GET } = await import("@/app/api/agent-search/route");
    rateLimitMock.mockResolvedValue({ allowed: false, remaining: 0, resetAt: Date.now() });
    const req = new NextRequest(searchUrl("chicken")) as NextRequest;
    const res = await GET(req);
    expect(res.status).toBe(429);
    expect(res.headers.get("retry-after")).toBe("60");
    expect(res.headers.get("cache-control")).toBe("no-store");
    const body = (await res.json()) as { error: string };
    expect(body.error).toContain("slow down");
  });
});
