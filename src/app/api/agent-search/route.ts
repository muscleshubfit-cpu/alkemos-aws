import { NextRequest, NextResponse } from "next/server";

import {
  formatAgentSearchMarkdown,
  searchAll,
  validQuery,
  type AgentSearchLang,
} from "@/lib/agent-search";

/**
 * GET /api/agent-search — the first-party "Search for Agents" endpoint
 * (Phase 576, owner order 2026-12-11). Public URL:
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
 */
export const dynamic = "force-dynamic";
export const maxDuration = 20;

export async function GET(request: NextRequest): Promise<NextResponse> {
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
