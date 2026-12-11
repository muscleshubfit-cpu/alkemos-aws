import { NextRequest, NextResponse } from "next/server";

import { handleAgentMcpRequest } from "@/lib/mcp-server";

/**
 * POST /api/mcp — the Alkemos stateless MCP server (Phase 576, owner
 * order 2026-12-11). Advertised by /.well-known/mcp/server-card.json
 * (SEP-1649 card; aliases at server-cards.json / mcp.json).
 *
 * Transport: streamable-http, STATELESS mode — every POST carries a
 * complete JSON-RPC 2.0 request (object or batch) and receives the
 * complete response. Notifications (no id) → 202 with no body. GET is
 * 405 (stateless servers don't stream). Initialize / ping / tools/list /
 * tools/call are implemented in src/lib/mcp-server.ts (pure + tested).
 *
 * SECURITY: READ-ONLY public catalog tools only (no auth surface, no
 * writes, no member actions — see SECURITY.md §Agent surface). CORS is
 * open for browser-based agent clients WITHOUT credentials.
 */
export const dynamic = "force-dynamic";
export const maxDuration = 20;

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

export async function POST(request: NextRequest): Promise<NextResponse> {
  let parsed: unknown;
  try {
    parsed = await request.json();
  } catch {
    return NextResponse.json(
      { jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error: invalid JSON" } },
      { status: 400, headers: CORS_HEADERS },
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
