import { NextResponse } from "next/server";

/**
 * GET /api/agent-api-catalog — the RFC 9727 API catalog (linkset format)
 * for the agent surface (Phase 576, owner order 2026-12-11). Public URL:
 *   /.well-known/api-catalog (next.config.ts rewrite → this route)
 *
 * Lists the site's PUBLIC read-only agent APIs with their human-readable
 * documentation pages. Served as application/linkset+json per the RFC.
 * Also advertised in the Link response header on every public HTML page
 * (next.config.ts, rel="api-catalog").
 */
export const revalidate = 3600;
export const dynamic = "force-static";

const SITE =
  process.env.NEXT_PUBLIC_SITE_URL ||
  process.env.NEXT_PUBLIC_APP_URL ||
  "https://alkemos.com";

export async function GET(): Promise<NextResponse> {
  const catalog = {
    linkset: [
      {
        anchor: `${SITE}/`,
        links: [
          { rel: "describedby", href: `${SITE}/llms.txt`, type: "text/plain" },
          { rel: "api-catalog", href: `${SITE}/.well-known/api-catalog`, type: "application/linkset+json" },
        ],
      },
      {
        anchor: `${SITE}/.well-known/search`,
        links: [{ rel: "service-doc", href: `${SITE}/llms.txt`, type: "text/plain" }],
      },
      {
        anchor: `${SITE}/api/mcp`,
        links: [
          { rel: "service-desc", href: `${SITE}/.well-known/mcp/server-card.json`, type: "application/json" },
          { rel: "service-doc", href: `${SITE}/llms.txt`, type: "text/plain" },
        ],
      },
      {
        anchor: `${SITE}/api/food-search`,
        links: [{ rel: "service-doc", href: `${SITE}/foods`, type: "text/html" }],
      },
      {
        anchor: `${SITE}/api/exercises-search`,
        links: [{ rel: "service-doc", href: `${SITE}/exercises`, type: "text/html" }],
      },
    ],
  };

  // Plain NextResponse (not NextResponse.json) so the RFC's content type
  // (application/linkset+json) is served verbatim.
  return new NextResponse(JSON.stringify(catalog, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/linkset+json",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
