import "server-only";

/**
 * MCP SERVER (stateless) — the tool layer of the Agent Readiness surface
 * (Phase 576, owner order 2026-12-11 «دمج وتحسين ميزات Cloudflare Agent
 * Readiness»).
 *
 * WHAT THIS IS: a STATELESS Model Context Protocol server over JSON-RPC
 * 2.0, exposed at POST /api/mcp with the streamable-http transport, and
 * advertised by the server card at /.well-known/mcp/server-card.json
 * (SEP-1649 shape; aliases served at server-cards.json and mcp.json).
 * Discovery consumers (IDE agents, in-browser agents) probe the card,
 * then call /api/mcp with initialize / tools/list / tools/call.
 *
 * SECURITY POSTURE (SECURITY.md §Agent surface):
 *   - READ-ONLY ONLY. Every tool queries public catalog data — no DB
 *     writes, no auth sessions, no cookies, no PII, no purchases, no
 *     account changes. Nothing an agent can call here mutates state.
 *     Member actions (purchase, plan generation, diary) stay on the
 *     authenticated website surfaces — never exposed as tools.
 *   - NO AUTH REQUIRED: all data is public catalog data (same as the
 *     public pages); CORS is open (Access-Control-Allow-Origin: *) for
 *     browser-based agent clients, with credentials NOT allowed.
 *   - NO EXTERNAL CALLS: the handlers read the local data arrays.
 *
 * Protocol notes: stateless = no sessions; each POST carries the full
 * JSON-RPC request and receives the full response (MCP streamable-http
 * stateless mode). Notifications (requests without "id") get HTTP 202
 * and no body. GET is 405 (no server-initiated streams in stateless
 * mode). Batching (a JSON array) is accepted for older clients.
 */

import { readFile } from "node:fs/promises";
import path from "node:path";

import {
  getDietPlanCatalog,
  getFood,
  getMemberships,
  getPrograms,
  getTools,
  searchAll,
  searchExercises,
  searchFoods,
  validQuery,
  type AgentSearchLang,
} from "@/lib/agent-search";

const SITE =
  process.env.NEXT_PUBLIC_SITE_URL ||
  process.env.NEXT_PUBLIC_APP_URL ||
  "https://alkemos.com";

const SERVER_NAME = "alkemos-agent-tools";
const SERVER_VERSION = "1.0.0";
const PROTOCOL_VERSION = "2025-06-18";
const SUPPORTED_PROTOCOL_VERSIONS = ["2025-06-18", "2025-03-26", "2024-11-05"];

const SERVER_INSTRUCTIONS =
  "Alkemos (alkemos.com) is a bilingual (English/Arabic) fitness & nutrition platform. " +
  "These read-only tools search the platform's public data: foods with per-100g nutrition, " +
  "an 868+ exercise library, workout programs, free calculators, diet plans and membership " +
  "tiers with prices. Every result carries source URLs to cite (English and Arabic variants). " +
  "Do not fabricate prices or nutrition values — always read them from these tools and cite the URL.";

// ---------------------------------------------------------------------------
// Tool definitions (JSON Schema inputs; annotations mark everything
// read-only). Descriptions are English with a bilingual note.
// ---------------------------------------------------------------------------

export type McpToolDefinition = {
  name: string;
  description: string;
  inputSchema: {
    type: "object";
    properties: Record<string, unknown>;
    required?: string[];
  };
  annotations: { readOnlyHint: true };
};

export const MCP_TOOLS: McpToolDefinition[] = [
  {
    name: "search_foods",
    description:
      "Search the curated Alkemos food library (8,162+ foods) by name (English or Arabic). " +
      "Returns per-100g reference nutrition (calories, protein, carbs, fat, fiber, sugar), " +
      "the documented default serving, and the food's public page URL.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Food name, English or Arabic (e.g. 'chicken breast', 'صدور الدجاج')" },
        limit: { type: "number", description: "Max results (1-20, default 8)" },
      },
      required: ["query"],
    },
    annotations: { readOnlyHint: true },
  },
  {
    name: "get_food",
    description:
      "Get one food's full nutrition profile by its slug (from search_foods results): per-100g reference values, " +
      "documented default serving in grams, and the source URL.",
    inputSchema: {
      type: "object",
      properties: {
        slug: { type: "string", description: "Food slug, e.g. 'chicken-breast'" },
      },
      required: ["slug"],
    },
    annotations: { readOnlyHint: true },
  },
  {
    name: "search_exercises",
    description:
      "Search the exercise library (868+ exercises, English or Arabic names). Returns category, equipment, level and the exercise's public page URL.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Exercise name, English or Arabic (e.g. 'squat', 'سكوات')" },
        limit: { type: "number", description: "Max results (1-20, default 8)" },
      },
      required: ["query"],
    },
    annotations: { readOnlyHint: true },
  },
  {
    name: "get_programs",
    description: "List the ready-made workout programs (home & gym, beginner to advanced) with their public page URLs.",
    inputSchema: {
      type: "object",
      properties: {},
    },
    annotations: { readOnlyHint: true },
  },
  {
    name: "get_diet_plans",
    description:
      "The diet plan library summary: the diet systems (balanced, high-protein, keto, vegetarian) and the six calorie levels, with the public library URL.",
    inputSchema: {
      type: "object",
      properties: {},
    },
    annotations: { readOnlyHint: true },
  },
  {
    name: "get_memberships",
    description:
      "Membership tiers with prices and key limits (Free / Premium / Pro / Coaching) — the single source of truth is the live memberships module; never fabricate prices.",
    inputSchema: {
      type: "object",
      properties: {},
    },
    annotations: { readOnlyHint: true },
  },
  {
    name: "get_tools",
    description: "List the free fitness & nutrition calculators (calorie, BMI, macro, body fat, water tracker…) with their public URLs.",
    inputSchema: {
      type: "object",
      properties: {},
    },
    annotations: { readOnlyHint: true },
  },
  {
    name: "search_site",
    description:
      "Unified site search across foods, exercises, programs, tools, diet plans, memberships and key pages — English or Arabic queries.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Search query (English or Arabic)" },
        limit: { type: "number", description: "Max results (1-20, default 12)" },
      },
      required: ["query"],
    },
    annotations: { readOnlyHint: true },
  },
  {
    name: "get_llms_index",
    description:
      "The site's llms.txt guide for AI models: full section map, sources of truth and citation rules (bilingual platform).",
    inputSchema: {
      type: "object",
      properties: {},
    },
    annotations: { readOnlyHint: true },
  },
];

// ---------------------------------------------------------------------------
// Tool dispatch (read-only; returns a JSON-serializable payload)
// ---------------------------------------------------------------------------

function argLang(v: unknown): AgentSearchLang {
  return v === "ar" ? "ar" : "en";
}

function argLimit(v: unknown): number | undefined {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? Math.min(Math.floor(n), 20) : undefined;
}

async function callTool(name: string, args: Record<string, unknown>): Promise<unknown> {
  switch (name) {
    case "search_foods": {
      const q = args.query;
      if (!validQuery(q)) throw toolError("query must be a 2-200 character string");
      const results = searchFoods(q, argLimit(args.limit) ?? 8);
      return { query: q, count: results.length, results };
    }
    case "get_food": {
      const slug = typeof args.slug === "string" ? args.slug.trim() : "";
      if (!slug || slug.length > 200) throw toolError("slug must be a non-empty string");
      const food = getFood(slug);
      if (!food) throw toolError(`food '${slug}' not found — use search_foods first`);
      return food;
    }
    case "search_exercises": {
      const q = args.query;
      if (!validQuery(q)) throw toolError("query must be a 2-200 character string");
      const results = searchExercises(q, argLimit(args.limit) ?? 8);
      return { query: q, count: results.length, results };
    }
    case "get_programs":
      return { count: getPrograms().length, results: getPrograms() };
    case "get_diet_plans":
      return getDietPlanCatalog();
    case "get_memberships":
      return { source: `${SITE}/memberships`, tiers: getMemberships() };
    case "get_tools":
      return { count: getTools().length, results: getTools() };
    case "search_site": {
      const q = args.query;
      if (!validQuery(q)) throw toolError("query must be a 2-200 character string");
      return searchAll(q, { limit: argLimit(args.limit) ?? 12, lang: argLang(args.lang) });
    }
    case "get_llms_index":
      return { url: `${SITE}/llms.txt`, content: await loadLlmsIndex() };
    default:
      throw toolError(`unknown tool '${name}' — call tools/list for the available tools`, -32602);
  }
}

function toolError(message: string, code = -32602): { code: number; message: string } {
  const err = new Error(message) as Error & { jsonRpcCode?: number };
  err.jsonRpcCode = code;
  return err as unknown as { code: number; message: string };
}

async function loadLlmsIndex(): Promise<string> {
  try {
    return await readFile(path.join(process.cwd(), "public", "llms.txt"), "utf8");
  } catch {
    return `LLM guide unavailable at runtime — fetch ${SITE}/llms.txt directly.`;
  }
}

// ---------------------------------------------------------------------------
// JSON-RPC 2.0 handling — pure function, fully testable without a server
// ---------------------------------------------------------------------------

export type JsonRpcId = string | number | null;

export type JsonRpcRequest = {
  jsonrpc?: string;
  id?: JsonRpcId;
  method?: string;
  params?: Record<string, unknown>;
};

export type McpHttpResult = {
  /** null → HTTP 202 Accepted (notification), no body. */
  body: unknown | null;
};

function ok(id: JsonRpcId, result: unknown): McpHttpResult {
  return { body: { jsonrpc: "2.0", id, result } };
}

function err(id: JsonRpcId, code: number, message: string): McpHttpResult {
  return { body: { jsonrpc: "2.0", id, error: { code, message } } };
}

export async function handleAgentMcpMessage(
  msg: unknown,
): Promise<McpHttpResult> {
  if (msg === null || typeof msg !== "object" || Array.isArray(msg)) {
    return err(null, -32600, "Invalid Request: expected a JSON-RPC 2.0 object");
  }
  const req = msg as JsonRpcRequest;
  const isNotification = req.id === undefined || req.id === null;

  // JSON-RPC 2.0 law: notifications NEVER receive a response — not even
  // an error (the client is not waiting for one). Handle this before any
  // method validation so unknown notification methods stay silent too.
  if (isNotification) return { body: null };

  if (typeof req.method !== "string" || !req.method) {
    return err(req.id ?? null, -32600, "Invalid Request: missing method");
  }

  try {
    switch (req.method) {
      case "initialize": {
        const requested = (req.params?.protocolVersion as string) || PROTOCOL_VERSION;
        const protocolVersion = SUPPORTED_PROTOCOL_VERSIONS.includes(requested)
          ? requested
          : PROTOCOL_VERSION;
        return ok(req.id ?? null, {
          protocolVersion,
          capabilities: { tools: { listChanged: false } },
          serverInfo: { name: SERVER_NAME, version: SERVER_VERSION, title: "Alkemos Agent Tools" },
          instructions: SERVER_INSTRUCTIONS,
        });
      }
      case "ping":
        return ok(req.id ?? null, {});
      case "tools/list":
        return ok(req.id ?? null, { tools: MCP_TOOLS });
      case "tools/call": {
        const name = req.params?.name;
        const args = (req.params?.arguments as Record<string, unknown>) ?? {};
        if (typeof name !== "string" || !name) {
          return err(req.id ?? null, -32602, "Invalid params: tools/call requires params.name");
        }
        if (!MCP_TOOLS.some((t) => t.name === name)) {
          return err(
            req.id ?? null,
            -32602,
            `Unknown tool '${name}' — call tools/list for the available tools`,
          );
        }
        try {
          const payload = await callTool(name, args);
          return ok(req.id ?? null, {
            content: [{ type: "text", text: JSON.stringify(payload, null, 2) }],
            structuredContent: payload,
            isError: false,
          });
        } catch (e) {
          const message = e instanceof Error ? e.message : "tool execution failed";
          return ok(req.id ?? null, {
            content: [{ type: "text", text: message }],
            isError: true,
          });
        }
      }
      default:
        return err(req.id ?? null, -32601, `Method not found: ${req.method}`);
    }
  } catch (e) {
    return err(req.id ?? null, -32603, e instanceof Error ? e.message : "Internal error");
  }
}

/** Entry: accepts a single JSON-RPC object or a batch array. Returns
 *  null when the whole input was notifications (→ HTTP 202).
 * Corrective-review hardening (Phase-576 corrective review, 2026-12-11
 * Cairo): batches are capped — JSON-RPC 2.0 explicitly lets servers
 * limit batch size, and an unbounded array would let one cheap POST do
 * unbounded sequential work (the 576 first pass had no cap). */
export const MCP_MAX_BATCH = 64;

export async function handleAgentMcpRequest(parsed: unknown): Promise<McpHttpResult> {
  if (Array.isArray(parsed)) {
    if (!parsed.length) return err(null, -32600, "Invalid Request: empty batch");
    if (parsed.length > MCP_MAX_BATCH) {
      return err(
        null,
        -32600,
        `Invalid Request: batch of ${parsed.length} exceeds the cap of ${MCP_MAX_BATCH}`,
      );
    }
    const out: unknown[] = [];
    for (const m of parsed) {
      const r = await handleAgentMcpMessage(m);
      if (r.body !== null) out.push(r.body);
    }
    return { body: out.length ? out : null };
  }
  return handleAgentMcpMessage(parsed);
}
