"use client";

/**
 * WebMCP browser tools (Phase 576, owner order 2026-12-11) — the
 * client-plane half of the agent surface. If the browser speaks the
 * WebMCP modelContext API (Chrome AI / in-browser assistants), register
 * the site's READ-ONLY search tools on every page load; the in-browser
 * agent can then call them with the user's own session context.
 *
 * Laws kept:
 *   - READ-ONLY tools only (search calls GET endpoints; no writes).
 *   - Registration happens on mount (page load) — never deferred — so
 *     agent scanners that execute the page see the registrations.
 *   - AbortController signal revokes registration on unmount.
 *   - Feature-detected: zero impact when the API is absent (all major
 *     browsers today) — one tiny component, no bundle weight beyond it.
 *   - fetch() to same-origin endpoints only (CSP connect-src 'self').
 */

import { useEffect } from "react";

type ModelContextTool = {
  name: string;
  description: string;
  inputSchema: {
    type: "object";
    properties: Record<string, unknown>;
    required?: string[];
  };
  execute: (args: Record<string, unknown>) => Promise<unknown>;
};

type ModelContextHost = {
  registerTool?: (tool: ModelContextTool, opts?: { signal?: AbortSignal }) => void;
};

const SEARCH_TOOLS: ModelContextTool[] = [
  {
    name: "alkemos_search",
    description:
      "Search Alkemos (alkemos.com) across foods, exercises, programs, tools, diet plans, memberships and key pages. Bilingual (English/Arabic). Returns titles, factual info and source URLs.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Search query (English or Arabic)" },
        lang: { type: "string", enum: ["en", "ar"], description: "Preferred result language" },
      },
      required: ["query"],
    },
    execute: async (args) => {
      const q = String(args.query ?? "").slice(0, 200);
      const lang = args.lang === "ar" ? "ar" : "en";
      const res = await fetch(
        `/api/agent-search?q=${encodeURIComponent(q)}&lang=${lang}`,
        { headers: { Accept: "application/json" } },
      );
      return await res.json();
    },
  },
  {
    name: "alkemos_food_nutrition",
    description:
      "Search the Alkemos food library by name (English or Arabic) and get per-100g nutrition (calories, protein, carbs, fat, fiber, sugar) with the food's source URL.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Food name (e.g. 'chicken breast', 'صدور الدجاج')" },
      },
      required: ["query"],
    },
    execute: async (args) => {
      const q = String(args.query ?? "").slice(0, 200);
      const res = await fetch(
        `/api/agent-search?q=${encodeURIComponent(q)}&format=json`,
        { headers: { Accept: "application/json" } },
      );
      const data = (await res.json()) as { results?: Array<{ type: string }> };
      // Food rows are always first in the unified search — filter to them.
      const foods = (data.results ?? []).filter((r) => r.type === "food");
      return { query: q, count: foods.length, results: foods };
    },
  },
];

export function WebMcpTools(): null {
  useEffect(() => {
    const nav = navigator as Navigator & { modelContext?: ModelContextHost };
    const doc =
      typeof document !== "undefined"
        ? (document as Document & { modelContext?: ModelContextHost })
        : undefined;
    const host = nav?.modelContext ?? doc?.modelContext;
    if (!host || typeof host.registerTool !== "function") return;

    const controller = new AbortController();
    for (const tool of SEARCH_TOOLS) {
      try {
        host.registerTool(tool, { signal: controller.signal });
      } catch {
        // Registration failures must never break the page.
      }
    }
    return () => controller.abort();
  }, []);

  return null;
}

export default WebMcpTools;
