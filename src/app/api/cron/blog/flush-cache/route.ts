import { NextRequest, NextResponse } from "next/server";
import { verifyCronAuth } from "@/lib/cron-auth";
import { revalidateBlogPost } from "@/lib/blog-cache-revalidate";

export const dynamic = "force-dynamic";
export const maxDuration = 20;

/**
 * BLOG-CACHE-REFRESH — the runner-callable flush lever (2026-12-26).
 *
 * WHY THIS EXISTS (the 2026-12-26 corrective review of
 * PUBLISHED-CONTENT-QUALITY-REVIEW-FIX): the repair channel writes a
 * published row via GitHub Actions, but the READER-visible page sits
 * behind three stacked TTL layers (Next data-cache tags · Next ISR
 * revalidate=3600 · the Cloudflare zone rule edge_ttl=43200 that
 * overrides the origin s-maxage). The cf-*-cache-purge workflows purge
 * the CLOUDFLARE EDGE ONLY — a post-purge request re-fetches whatever
 * the ORIGIN still serves, and the origin's ISR prerender can still be
 * the pre-write build output (the measured 2026-12-25 incident: the
 * deploy verification seeded ISR at 22:37 with pre-write content while
 * the DB write landed 22:40 — the edge then re-latched the stale HTML
 * for up to edge_ttl). A purge success is therefore NOT evidence the
 * page updated; only the 3-layer invalidation INSIDE the live server
 * plus a direct content read is.
 *
 * The admin surface already had the machinery (POST
 * /api/admin/blog/revalidate — BLOG-CACHE-REFRESH 2026-10-21) but it
 * is admin-session-gated, so an Actions runner cannot call it. This is
 * the cron-auth twin (the recipes pipeline's /api/cron/recipes/
 * flush-cache pattern, applied to blog posts): the runner calls THIS
 * route on the live origin (Bearer CRON_SECRET — the same repo secret
 * the cron workflows already use) and revalidateBlogPost() runs inside
 * the live process where the caches actually live:
 *
 *   1. Data cache — revalidateTag(blog-og | blog-full | blog-slug-pools)
 *   2. ISR routes — revalidatePath(article | listing | rss | sitemap)
 *   3. Cloudflare edge — purgeCloudflareEdgeUrls (env-gated on
 *      CLOUDFLARE_ZONE_ID + CLOUDFLARE_PURGE_TOKEN, the documented
 *      shared/.env path on the origin box; absent vars degrade to an
 *      honest reported skip — the edge then self-heals within TTL).
 *
 * Pure cache action: NO DB write (the row was already updated by
 * whoever calls this). A cache failure is never fatal to the row.
 *
 * GET /api/cron/blog/flush-cache?slug=<post-slug>&language=en|ar
 *   → 200 { ok, slug, language, refreshed } — the honest outcome echo
 *     (ok=false + error only if the origin-side revalidation threw).
 *   401 wrong/absent bearer · 400 missing/invalid slug or language.
 */
export async function GET(request: NextRequest) {
  if (!verifyCronAuth(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const slug = url.searchParams.get("slug")?.trim() || "";
  const language = url.searchParams.get("language")?.trim() || "";

  if (!slug || (language !== "en" && language !== "ar")) {
    return NextResponse.json(
      {
        error:
          "Missing or invalid input — expected ?slug=<post-slug>&language=en|ar",
      },
      { status: 400 },
    );
  }

  const refreshed = await revalidateBlogPost({ slug, language });

  return NextResponse.json(
    {
      ok: refreshed.ok,
      step: "blog-flush-cache",
      slug,
      language,
      refreshed,
    },
    { status: refreshed.ok ? 200 : 502 },
  );
}
