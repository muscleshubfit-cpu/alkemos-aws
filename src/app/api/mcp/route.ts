import { NextRequest, NextResponse } from "next/server";

import { handleAgentMcpRequest } from "@/lib/mcp-server";
import { clientIp, rateLimit } from "@/lib/rate-limit";

/**
 * POST /api/mcp — the Alkemos stateless MCP server (Phase 576, owner
 * order 2026-12-11; HARDENED by the Phase-576 corrective review, owner
 * order 2026-12-11 Cairo — see docs/archive/CLOUDFLARE-AGENT-READINESS-
 * CORRECTIVE-2026-12-11.md §MCP-protection). Advertised by
 * /.well-known/mcp/server-card.json (SEP-1649 card; aliases at
 * server-cards.json / mcp.json).
 *
 * Transport: streamable-http, STATELESS mode — every POST carries a
 * complete JSON-RPC 2.0 request (object or batch) and receives the
 * complete response. Notifications (no id) → 202 with no body. GET is
 * 405 (stateless servers don't stream). Initialize / ping / tools/list /
 * tools/call are implemented in src/lib/mcp-server.ts (pure + tested).
 *
 * SECURITY (corrective-review hardening — the 576 first pass shipped the
 * endpoint with input validation but NO abuse guards; all four guards
 * below are additive and keep legitimate agents unaffected):
 *   1. RATE LIMIT — per-IP fixed window (60 req/min; a legitimate agent
 *      session is initialize + tools/list + a handful of tools/call).
 *      429 + Retry-After, never cached.
 *   2. REQUEST SIZE CAP — 128 KB: Content-Length is checked BEFORE the
 *      body is read, and a streamed read aborts the moment the cap is
 *      exceeded (chunked bodies carry no Content-Length) → 413. The
 *      biggest legitimate request (a 64-entry batch) is a few KB.
 *   3. BATCH CAP — enforced in mcp-server.ts (≤ 64 entries/batch,
 *      JSON-RPC allows servers to cap batches).
 *   4. READ-ONLY: public catalog tools only (no auth surface, no
 *      writes, no member actions — SECURITY.md §Agent surface). CORS is
 *      open for browser-based agent clients WITHOUT credentials.
 */
export const dynamic = "force-dynamic";
export const maxDuration = 20;

/** Hard cap on the POST body (bytes). A 64-entry JSON-RPC batch is ~KBs. */
export const MCP_MAX_BODY_BYTES = 128 * 1024;
/** Per-IP fixed window (requests / milliseconds). */
export const MCP_RATE_MAX = 60;
export const MCP_RATE_WINDOW_MS = 60_000;

const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Accept, Mcp-Session-Id, Mcp-Protocol-Version, Authorization",
  "Access-Control-Expose-Headers": "Mcp-Session-Id",
  "Access-Control-Max-Age": "86400",
};

export async function OPTIONS(): Promise<NextResponse> {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET(): Promise<NextResponse> {
  // Stateless server: no server-initiated streams (spec allows 405).
  return new NextResponse(
    JSON.stringify({
      error:
        "This is a stateless MCP endpoint — POST JSON-RPC 2.0 requests (initialize, tools/list, tools/call).",
    }),
    {
      status: 405,
      headers: {
        "Content-Type": "application/json",
        Allow: "POST, OPTIONS",
        ...CORS_HEADERS,
      },
    },
  );
}

/**
 * Reads the request body with a hard byte cap. The Content-Length header
 * is checked first (fail before reading anything); a chunked body (no
 * Content-Length) is read incrementally and the reader is CANCELLED as
 * soon as the accumulated size passes the cap — memory stays bounded in
 * both cases. Returns null when the cap is exceeded.
 */
async function readBodyWithCap(request: NextRequest): Promise<string | null> {
  const declared = Number(request.headers.get("content-length") || 0);
  if (declared && declared > MCP_MAX_BODY_BYTES) return null;

  const reader = request.body?.getReader();
  if (!reader) return "";

  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      total += value.byteLength;
      if (total > MCP_MAX_BODY_BYTES) {
        await reader.cancel().catch(() => undefined);
        return null;
      }
      chunks.push(value);
    }
  }
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(merged);
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  // 1) Abuse guard first (cheapest check — fail fast before any parse).
  const rl = await rateLimit(`mcp:${clientIp(request)}`, MCP_RATE_MAX, MCP_RATE_WINDOW_MS);
  if (!rl.allowed) {
    return NextResponse.json(
      {
        jsonrpc: "2.0",
        id: null,
        error: { code: -32000, message: "Too many MCP requests from this address — slow down." },
      },
      {
        status: 429,
        headers: {
          ...CORS_HEADERS,
          "Retry-After": "60",
          "Cache-Control": "no-store",
        },
      },
    );
  }

  // 2) Size cap (declared + streamed — see readBodyWithCap).
  const text = await readBodyWithCap(request);
  if (text === null) {
    return NextResponse.json(
      {
        jsonrpc: "2.0",
        id: null,
        error: { code: -32700, message: `Parse error: request body exceeds the size cap (${MCP_MAX_BODY_BYTES} bytes)` },
      },
      {
        status: 413,
        headers: { ...CORS_HEADERS, "Cache-Control": "no-store" },
      },
    );
  }

  // 3) Parse (JSON-RPC 2.0 law: parse errors answer -32700).
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return NextResponse.json(
      { jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error: invalid JSON" } },
      { status: 400, headers: { ...CORS_HEADERS, "Cache-Control": "no-store" } },
    );
  }

  const result = await handleAgentMcpRequest(parsed);
  if (result.body === null) {
    // Notification(s): accepted, no response body (JSON-RPC 2.0 law).
    return new NextResponse(null, { status: 202, headers: CORS_HEADERS });
  }

  return NextResponse.json(result.body, {
    status: 200,
    headers: { ...CORS_HEADERS, "Cache-Control": "no-store" },
  });
}
