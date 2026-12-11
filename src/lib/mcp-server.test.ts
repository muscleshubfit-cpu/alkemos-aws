import { describe, expect, it } from "vitest";

import { handleAgentMcpRequest, MCP_MAX_BATCH, MCP_TOOLS } from "@/lib/mcp-server";

/**
 * AGENT-READINESS (Phase 576) — behavioral tests for the stateless MCP
 * server: JSON-RPC 2.0 envelope, tool discovery (tools/list) and the
 * read-only tool dispatch. Laws pinned:
 *   - every tool is marked readOnlyHint (no write surface, ever)
 *   - unknown tools/methods fail LOUDLY with the right JSON-RPC codes
 *   - notifications produce no body (HTTP 202 at the route layer)
 *   - batches are capped (corrective-review hardening) — an unbounded
 *     array must never let one cheap POST do unbounded sequential work
 */

const rpc = (id: number | string, method: string, params?: Record<string, unknown>) => ({
  jsonrpc: "2.0" as const,
  id,
  method,
  ...(params ? { params } : {}),
});

describe("mcp-server — tool catalog invariants", () => {
  it("exposes the full read-only tool set", () => {
    const names = MCP_TOOLS.map((t) => t.name);
    expect(names).toEqual([
      "search_foods",
      "get_food",
      "search_exercises",
      "get_programs",
      "get_diet_plans",
      "get_memberships",
      "get_tools",
      "search_site",
      "get_llms_index",
    ]);
    for (const tool of MCP_TOOLS) {
      expect(tool.annotations.readOnlyHint).toBe(true);
      expect(tool.description.length).toBeGreaterThan(20);
      expect(tool.inputSchema.type).toBe("object");
      // Tools WITH inputs must declare required; empty-param tools may omit it.
      if (Object.keys(tool.inputSchema.properties ?? {}).length > 0) {
        expect(Array.isArray(tool.inputSchema.required)).toBe(true);
        expect(tool.inputSchema.required?.length).toBeGreaterThan(0);
      }
    }
  });
});

describe("mcp-server — JSON-RPC envelope", () => {
  it("initialize returns capabilities + serverInfo", async () => {
    const r = await handleAgentMcpRequest(rpc(1, "initialize", { protocolVersion: "2025-06-18" }));
    const body = r.body as { result: Record<string, unknown> };
    expect(body.result.protocolVersion).toBe("2025-06-18");
    expect(body.result.serverInfo).toMatchObject({ name: "alkemos-agent-tools" });
    expect((body.result.capabilities as Record<string, unknown>)).toHaveProperty("tools");
  });

  it("falls back to the server protocol version on unknown versions", async () => {
    const r = await handleAgentMcpRequest(rpc(2, "initialize", { protocolVersion: "1999-01-01" }));
    const body = r.body as { result: { protocolVersion: string } };
    expect(body.result.protocolVersion).toBe("2025-06-18");
  });

  it("ping answers {}", async () => {
    const r = await handleAgentMcpRequest(rpc(3, "ping"));
    expect((r.body as { result: unknown }).result).toEqual({});
  });

  it("tools/list returns the catalog verbatim", async () => {
    const r = await handleAgentMcpRequest(rpc(4, "tools/list"));
    const body = r.body as { result: { tools: typeof MCP_TOOLS } };
    expect(body.result.tools.length).toBe(MCP_TOOLS.length);
    expect(body.result.tools[0].name).toBe("search_foods");
  });

  it("unknown method → -32601", async () => {
    const r = await handleAgentMcpRequest(rpc(5, "resources/list"));
    expect((r.body as { error: { code: number } }).error.code).toBe(-32601);
  });

  it("invalid request (non-object) → -32600", async () => {
    const r = await handleAgentMcpRequest("not-an-object");
    expect((r.body as { error: { code: number } }).error.code).toBe(-32600);
  });

  it("notifications (no id) produce no body", async () => {
    const r = await handleAgentMcpRequest({ jsonrpc: "2.0", method: "notifications/initialized" });
    expect(r.body).toBeNull();
  });

  it("batch: mixed notifications + requests", async () => {
    const r = await handleAgentMcpRequest([
      { jsonrpc: "2.0", method: "notifications/initialized" },
      rpc(6, "ping"),
    ]);
    const body = r.body as unknown[];
    expect(Array.isArray(body)).toBe(true);
    expect(body.length).toBe(1);
    expect((body[0] as { id: number }).id).toBe(6);
  });

  it("batch cap: a batch above the cap fails loudly (-32600), never processed", async () => {
    const oversized = Array.from({ length: MCP_MAX_BATCH + 1 }, (_, i) => rpc(i + 1, "ping"));
    const r = await handleAgentMcpRequest(oversized);
    const body = r.body as { error: { code: number; message: string } };
    expect(body.error.code).toBe(-32600);
    expect(body.error.message).toContain(String(MCP_MAX_BATCH + 1));
    expect(body.error.message).toContain(String(MCP_MAX_BATCH));
  });

  it("batch cap: a batch exactly at the cap still processes fully", async () => {
    const atCap = Array.from({ length: MCP_MAX_BATCH }, (_, i) => rpc(i + 1, "ping"));
    const r = await handleAgentMcpRequest(atCap);
    const body = r.body as Array<{ id: number }>;
    expect(Array.isArray(body)).toBe(true);
    expect(body.length).toBe(MCP_MAX_BATCH);
  });
});

describe("mcp-server — tools/call dispatch (read-only)", () => {
  it("search_foods returns rows with per-100g values and URLs", async () => {
    const r = await handleAgentMcpRequest(
      rpc(7, "tools/call", { name: "search_foods", arguments: { query: "chicken breast", limit: 3 } }),
    );
    const payload = (r.body as { result: { structuredContent: { results: Array<Record<string, unknown>> } } })
      .result.structuredContent;
    expect(payload.results.length).toBeGreaterThan(0);
    expect(payload.results[0]).toHaveProperty("per100g");
    expect(payload.results[0]).toHaveProperty("urlAr");
  });

  it("search_foods with an Arabic query (bilingual law)", async () => {
    const r = await handleAgentMcpRequest(
      rpc(8, "tools/call", { name: "search_foods", arguments: { query: "صدور الدجاج" } }),
    );
    const payload = (r.body as { result: { structuredContent: { results: Array<Record<string, unknown>> } } })
      .result.structuredContent;
    expect(payload.results.length).toBeGreaterThan(0);
  });

  it("get_food with an unknown slug → isError true with an honest message", async () => {
    const r = await handleAgentMcpRequest(
      rpc(9, "tools/call", { name: "get_food", arguments: { slug: "nope-xyz" } }),
    );
    const result = (r.body as { result: { isError: boolean; content: Array<{ text: string }> } }).result;
    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain("not found");
  });

  it("get_memberships returns the 4 tiers with live prices", async () => {
    const r = await handleAgentMcpRequest(rpc(10, "tools/call", { name: "get_memberships", arguments: {} }));
    const tiers = (r.body as { result: { structuredContent: { tiers: Array<Record<string, unknown>> } } })
      .result.structuredContent.tiers;
    expect(tiers.length).toBe(4);
    expect(tiers.map((t) => t.id)).toEqual(["free", "premium", "pro", "coaching"]);
    expect(tiers.find((t) => t.id === "premium")?.priceMonthly).toBe(14.99);
  });

  it("invalid params → isError with the validation message", async () => {
    const r = await handleAgentMcpRequest(
      rpc(11, "tools/call", { name: "search_foods", arguments: { query: "" } }),
    );
    const result = (r.body as { result: { isError: boolean } }).result;
    expect(result.isError).toBe(true);
  });

  it("unknown tool → JSON-RPC error -32602 (never a silent success)", async () => {
    const r = await handleAgentMcpRequest(
      rpc(12, "tools/call", { name: "buy_subscription", arguments: {} }),
    );
    const body = r.body as { error: { code: number; message: string } };
    expect(body.error.code).toBe(-32602);
    expect(body.error.message).toContain("buy_subscription");
  });

  it("search_site returns the unified search payload", async () => {
    const r = await handleAgentMcpRequest(
      rpc(13, "tools/call", { name: "search_site", arguments: { query: "protein" } }),
    );
    const payload = (r.body as { result: { structuredContent: { count: number } } }).result.structuredContent;
    expect(payload.count).toBeGreaterThan(0);
  });

  it("get_llms_index serves the site guide", async () => {
    const r = await handleAgentMcpRequest(rpc(14, "tools/call", { name: "get_llms_index", arguments: {} }));
    const payload = (r.body as { result: { structuredContent: { content: string } } }).result.structuredContent;
    expect(payload.content).toContain("# Alkemos");
    expect(payload.content).toContain("https://alkemos.com");
  });
});
