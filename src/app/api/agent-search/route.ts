import { NextRequest, NextResponse } from "next/server";

import {
  formatAgentSearchMarkdown,
  searchAll,
  validQuery,
  type AgentSearchLang,
} from "@/lib/agent-search";
import { clientIp, rateLimit } from "@/lib/rate-limit";

/**
 * GET /api/agent-search — the first-party "Search for Agents" endpoint
 * (Phase 576, owner order 2026-12-11; HARDENED by the Phase-576
 * corrective review, 2026-12-11 Cairo). Public URL:
 *   /.well-known/search?q=… (next.config.ts rewrite → this route)
 *
 * The contract mirrors the convention Cloudflare serves for its
 * Search-for-Agents zones: `?q=` keyword/natural-language queries,
 * results WITH source URLs. Output is content-negotiated:
 *   - Accept: text/markdown (or ?format=markdown) → text/markdown body
 *     (the convention's native format for agents).
 *   - Otherwise JSON (in-browser WebMCP tools and generic clients).
 *
 * READ-ONLY: local data arrays only — no DB, no auth, no cookies, no PII.
 * Cache: short public TTL so the edge can reuse repeated agent queries
 * without ever serving stale content for long.
 *
 * Corrective-review hardening: a per-IP fixed-window rate limit (120
 * req/min) — the 576 first pass shipped the endpoint with input
 * validation but no abuse guard. Edge-cached repeats (identical q=)
 * never reach the origin at all, so the bucket only counts uncached
 * queries; a legitimate agent or browser tool makes a handful per
 * session. 429 is never cached and carries Retry-After.
 */
export const dynamic = "force-dynamic";
export const maxDuration = 20;

/** Per-IP fixed window (requests / milliseconds). */
export const AGENT_SEARCH_RATE_MAX = 120;
export const AGENT_SEARCH_RATE_WINDOW_MS = 60_000;

export async function GET(request: NextRequest): Promise<NextResponse> {
  const rl = await rateLimit(
    `agent-search:${clientIp(request)}`,
    AGENT_SEARCH_RATE_MAX,
    AGENT_SEARCH_RATE_WINDOW_MS,
  );
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many search requests — slow down." },
      { status: 429, headers: { "Retry-After": "60", "Cache-Control": "no-store" } },
    );
  }

  const sp = request.nextUrl.searchParams;
  const q = (sp.get("q") ?? "").trim();
  const format = (sp.get("format") ?? "").toLowerCase();
  const langParam = (sp.get("lang") ?? "").toLowerCase();
  const lang: AgentSearchLang = langParam === "ar" ? "ar" : "en";
  const limitRaw = Number(sp.get("limit"));
  const limit = Number.isFinite(limitRaw) && limitRaw > 0 ? limitRaw : undefined;

  if (!validQuery(q)) {
    return NextResponse.json(
      { error: "Provide ?q= (2-200 characters)" },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const search = searchAll(q, { limit, lang });
  const accept = (request.headers.get("accept") ?? "").toLowerCase();
  const wantMarkdown = format === "markdown" || (format !== "json" && accept.includes("text/markdown"));

  if (wantMarkdown) {
    const body = formatAgentSearchMarkdown(search, lang);
    return new NextResponse(body, {
      status: 200,
      headers: {
        "Content-Type": "text/markdown; charset=utf-8",
        "Cache-Control": "public, max-age=60, s-maxage=600",
        "X-Robots-Tag": "noindex",
      },
    });
  }

  return NextResponse.json(search, {
    headers: {
      "Cache-Control": "public, max-age=60, s-maxage=300",
      "X-Robots-Tag": "noindex",
    },
  });
}
