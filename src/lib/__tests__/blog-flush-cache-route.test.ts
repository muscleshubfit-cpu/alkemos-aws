import { describe, it, expect, vi, beforeEach } from "vitest";
import type { NextRequest } from "next/server";

/**
 * BLOG-CACHE-REFRESH runner lever (2026-12-26 corrective review of
 * PUBLISHED-CONTENT-QUALITY-REVIEW-FIX) — route-level proof of the
 * cron-authed flush endpoint GET /api/cron/blog/flush-cache.
 *
 * The contract pinned here:
 *   • Fail-closed auth: no/invalid Bearer → 401 and revalidateBlogPost
 *     is NEVER called (the flush lever cannot be pulled anonymously).
 *   • Input law: exactly ?slug=<post-slug>&language=en|ar — anything
 *     else → 400, no revalidation (a bad slug would silently flush
 *     nothing while reporting success).
 *   • Happy path: revalidateBlogPost runs ONCE with the parsed pair;
 *     the 200 echo carries its honest outcome verbatim (tags + paths
 *     + edge purge state) so the caller can log what was invalidated.
 *   • Honest failure: an origin-side revalidation error (ok=false) is a
 *     502, never a lying 200 — a cache flush that failed must fail the
 *     calling run loudly (a purge/flush success is never itself the
 *     evidence that the page updated; the content read is).
 */
vi.mock("@/lib/cron-auth", () => ({ verifyCronAuth: vi.fn(() => true) }));

const revalidateBlogPost = vi.fn();

vi.mock("@/lib/blog-cache-revalidate", () => ({
  revalidateBlogPost: (...args: unknown[]) => revalidateBlogPost(...args),
}));

import { GET as blogFlushCache } from "@/app/api/cron/blog/flush-cache/route";
import { verifyCronAuth } from "@/lib/cron-auth";

function makeRequest(query: string): NextRequest {
  return {
    url: `http://localhost:3000/api/cron/blog/flush-cache${query}`,
  } as unknown as NextRequest;
}

const HEALTHY_OUTCOME = {
  ok: true,
  invalidated: {
    tags: ["blog-og", "blog-full", "blog-slug-pools"],
    paths: [
      "/blog/pre-workout-meal-timing-muscle-performance-guide",
      "/blog",
      "/rss.xml",
      "/sitemap-blog.xml",
    ],
  },
  edge: { attempted: true, ok: true, urls: [] as string[] },
};

beforeEach(() => {
  vi.clearAllMocks();
  (verifyCronAuth as unknown as ReturnType<typeof vi.fn>).mockReturnValue(true);
  revalidateBlogPost.mockReset();
  revalidateBlogPost.mockResolvedValue(HEALTHY_OUTCOME);
});

describe("blog flush-cache route — auth is fail-closed (cron-auth)", () => {
  it("401 when the bearer is absent/wrong — and the flush lever is never pulled", async () => {
    (verifyCronAuth as unknown as ReturnType<typeof vi.fn>).mockReturnValue(false);
    const res = await blogFlushCache(makeRequest("?slug=x&language=ar"));
    expect(res.status).toBe(401);
    expect(revalidateBlogPost).not.toHaveBeenCalled();
  });
});

describe("blog flush-cache route — input law (slug + language)", () => {
  it.each([
    ["missing slug", "?language=ar"],
    ["missing language", "?slug=some-slug"],
    ["invalid language", "?slug=some-slug&language=fr"],
    ["empty query", ""],
  ])("%s → 400 with no revalidation", async (_label, query) => {
    const res = await blogFlushCache(makeRequest(query));
    expect(res.status).toBe(400);
    expect(revalidateBlogPost).not.toHaveBeenCalled();
  });
});

describe("blog flush-cache route — happy path echoes the honest outcome", () => {
  it("revalidateBlogPost runs once with the parsed pair; 200 carries the outcome", async () => {
    const res = await blogFlushCache(
      makeRequest(
        "?slug=pre-workout-meal-timing-muscle-performance-guide&language=ar",
      ),
    );
    expect(res.status).toBe(200);
    expect(revalidateBlogPost).toHaveBeenCalledTimes(1);
    expect(revalidateBlogPost).toHaveBeenCalledWith({
      slug: "pre-workout-meal-timing-muscle-performance-guide",
      language: "ar",
    });
    const body = (await res.json()) as {
      ok: boolean;
      step: string;
      slug: string;
      language: string;
      refreshed: typeof HEALTHY_OUTCOME;
    };
    expect(body.ok).toBe(true);
    expect(body.step).toBe("blog-flush-cache");
    expect(body.slug).toBe("pre-workout-meal-timing-muscle-performance-guide");
    expect(body.language).toBe("ar");
    // The echo carries the 3-layer scope verbatim — tags + ISR paths +
    // edge purge state — so the caller logs WHAT was invalidated.
    expect(body.refreshed.invalidated.tags).toEqual([
      "blog-og",
      "blog-full",
      "blog-slug-pools",
    ]);
    expect(body.refreshed.invalidated.paths).toContain(
      "/blog/pre-workout-meal-timing-muscle-performance-guide",
    );
    expect(body.refreshed.edge.attempted).toBe(true);
  });

  it("accepts language=en (the twin direction of the same lever)", async () => {
    const res = await blogFlushCache(
      makeRequest(
        "?slug=sleep-optimization-muscle-recovery-fat-loss-protocol&language=en",
      ),
    );
    expect(res.status).toBe(200);
    expect(revalidateBlogPost).toHaveBeenCalledWith({
      slug: "sleep-optimization-muscle-recovery-fat-loss-protocol",
      language: "en",
    });
  });
});

describe("blog flush-cache route — an origin revalidation failure fails LOUDLY", () => {
  it("ok=false outcome → 502 (never a lying 200 — the caller must see the flush failed)", async () => {
    revalidateBlogPost.mockResolvedValue({
      ok: false,
      error: "origin revalidation threw",
      invalidated: { tags: [], paths: [] },
      edge: { attempted: false, ok: false, urls: [] },
    });
    const res = await blogFlushCache(makeRequest("?slug=x&language=en"));
    expect(res.status).toBe(502);
    const body = (await res.json()) as { ok: boolean; refreshed: { error?: string } };
    expect(body.ok).toBe(false);
    expect(body.refreshed.error).toBe("origin revalidation threw");
  });
});
