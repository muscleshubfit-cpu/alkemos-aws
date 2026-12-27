import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

/**
 * TRUE-VISUAL-DIVERSITY (2026-12-27) — the PARALLEL MULTI-SOURCE pool
 * battery for blog-images.ts fetchImageCandidates.
 *
 * THE MEASURED FAILURE it pins: the old Pexels-first-with-top-up ladder
 * only queried Unsplash/Pixabay when Pexels returned fewer than `limit`
 * safe results — for fitness queries Pexels ALWAYS returns 15, so the
 * production site ended up 99.4% single-source (live audit 2026-12-27:
 * 154/155 images from Pexels). One source = one aesthetic = the same
 * photographers, models, gyms and formulas across every article.
 *
 * The new law pinned here: ALL THREE configured sources are queried IN
 * PARALLEL and the pool is INTERLEAVED round-robin (each source keeps
 * its own relevance order), so no single source can own the pool even
 * when it returns the most rows — and a missing key or a failing
 * source degrades fail-soft (the pool never empties because of it).
 */

import { fetchImageCandidates, fetchFeaturedImage } from "@/lib/blog-images";

const pexelsPhoto = (id: number) => ({
  alt: "gym equipment",
  photographer: `Photographer ${id}`,
  width: 1200,
  height: 627,
  src: { landscape: `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg` },
});
const unsplashPhoto = (id: number) => ({
  alt_description: "home gym setup",
  width: 1200,
  height: 800,
  urls: { regular: `https://images.unsplash.com/photo-${id}-abc` },
  user: { name: `Creator ${id}` },
});
const pixabayPhoto = (id: number) => ({
  // NEAR-DUP-FLUX (2026-12-28): the STABLE numeric id rides the hit —
  // largeImageURL is a per-request SIGNED /get/ link that changes on
  // every API call for the SAME photo (measured live: two live covers
  // byte-identical under two different /get/ URLs).
  id,
  tags: "kettlebell, training",
  largeImageURL: `https://pixabay.com/get/large-${id}.jpg`,
  user: `Pixuser ${id}`,
  imageWidth: 1200,
  imageHeight: 800,
});

function mockFetch(opts?: { failSource?: "pexels" | "unsplash" | "pixabay" }) {
  return vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (url.includes("api.pexels.com")) {
      if (opts?.failSource === "pexels") return new Response("boom", { status: 500 });
      return Response.json({ photos: [pexelsPhoto(1), pexelsPhoto(2), pexelsPhoto(3), pexelsPhoto(4)] });
    }
    if (url.includes("api.unsplash.com")) {
      if (opts?.failSource === "unsplash") return new Response("boom", { status: 500 });
      return Response.json({ results: [unsplashPhoto(10), unsplashPhoto(11), unsplashPhoto(12)] });
    }
    if (url.includes("pixabay.com")) {
      if (opts?.failSource === "pixabay") return new Response("boom", { status: 500 });
      return Response.json({ hits: [pixabayPhoto(20), pixabayPhoto(21)] });
    }
    return new Response("not found", { status: 404 });
  });
}

describe("fetchImageCandidates — parallel 3-source round-robin pool", () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("queries ALL THREE sources in parallel and interleaves round-robin (rank 0 of each, then rank 1…)", async () => {
    vi.stubEnv("PEXELS_API_KEY", "test-key");
    vi.stubEnv("UNSPLASH_ACCESS_KEY", "test-key");
    vi.stubEnv("PIXABAY_API_KEY", "test-key");
    const fetchMock = mockFetch();
    vi.stubGlobal("fetch", fetchMock);
    const out = await fetchImageCandidates("dumbbell rack", { limit: 9 });
    // (pixabay returns only 2 rows — its slot at rank 2 goes back to
    //  the next available source: the interleave never stalls)
    expect(out.map((c) => c.source)).toEqual([
      "pexels", "unsplash", "pixabay",
      "pexels", "unsplash", "pixabay",
      "pexels", "unsplash", "pexels",
    ]);
    // every source's own relevance order is preserved inside the interleave
    expect(out[0].url).toContain("images.pexels.com/photos/1/");
    expect(out[1].url).toContain("photo-10-abc");
    expect(out[2].url).toContain("large-20");
    expect(out[3].url).toContain("images.pexels.com/photos/2/");
    // candidates carry creator + photoId (the session/quota evidence)
    expect(out[0].creator).toBe("Photographer 1");
    expect(out[0].photoId).toBe("1");
    expect(out[1].creator).toBe("Creator 10");
    // NEAR-DUP-FLUX: the Pixabay hit id rides the candidate — the signed
    // /get/ URL carries NO stable identity, so the id is the only
    // registry/session evidence a re-pick can be matched on.
    const pix = out.find((c) => c.source === "pixabay");
    expect(pix?.photoId).toBe("20");
    expect(pix?.credit).toBe("Photo by Pixuser 20 on Pixabay");
    // all three source APIs were queried for ONE pool build
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("degrades fail-soft when a source key is absent or a source fails — the pool never empties", async () => {
    vi.stubEnv("PEXELS_API_KEY", "test-key");
    // UNSPLASH_ACCESS_KEY intentionally absent → Unsplash contributes nothing
    vi.stubEnv("PIXABAY_API_KEY", "test-key");
    vi.stubGlobal("fetch", mockFetch({ failSource: "pixabay" }));
    const out = await fetchImageCandidates("dumbbell rack", { limit: 8 });
    expect(out.length).toBeGreaterThan(0);
    expect(out.every((c) => c.source === "pexels")).toBe(true);
  });

  it("caps a single source's dominance even when it returns far more rows than the others", async () => {
    vi.stubEnv("PEXELS_API_KEY", "test-key");
    vi.stubEnv("UNSPLASH_ACCESS_KEY", "test-key");
    vi.stubEnv("PIXABAY_API_KEY", "test-key");
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes("api.pexels.com")) {
          return Response.json({
            photos: Array.from({ length: 15 }, (_, i) => pexelsPhoto(100 + i)),
          });
        }
        if (url.includes("api.unsplash.com")) {
          return Response.json({ results: [unsplashPhoto(10)] });
        }
        if (url.includes("pixabay.com")) {
          return Response.json({ hits: [pixabayPhoto(20)] });
        }
        return new Response("not found", { status: 404 });
      }),
    );
    const out = await fetchImageCandidates("dumbbell rack", { limit: 12 });
    // interleave law: positions 0,1,2 = the three sources' heads — a
    // 15-row Pexels result can never fill the pool alone.
    expect(out[0].source).toBe("pexels");
    expect(out[1].source).toBe("unsplash");
    expect(out[2].source).toBe("pixabay");
    expect(out.slice(0, 6).map((c) => c.source)).toEqual([
      "pexels", "unsplash", "pixabay", "pexels", "pexels", "pexels",
    ]);
  });
});

describe("fetchFeaturedImage — FINAL-PHASE single-pick law (no sequential ladder bypass)", () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("ONE single pick queries ALL THREE sources in parallel — no Pexels-only shortcut", async () => {
    vi.stubEnv("PEXELS_API_KEY", "test-key");
    vi.stubEnv("UNSPLASH_ACCESS_KEY", "test-key");
    vi.stubEnv("PIXABAY_API_KEY", "test-key");
    const fetchMock = mockFetch();
    vi.stubGlobal("fetch", fetchMock);
    const img = await fetchFeaturedImage("dumbbell rack", { variationKey: "k-1" });
    expect(img).toBeTruthy();
    expect(img!.url).toMatch(/images\.pexels\.com|images\.unsplash\.com|pixabay\.com/);
    expect(img!.alt).toBeTypeOf("string");
    expect(img!.credit).toBeTypeOf("string");
    // the retired ladder made ONE Pexels call per pick; the unified law
    // asks all three peers in parallel for the SAME pick.
    expect(fetchMock).toHaveBeenCalledTimes(3);
    const calledUrls = fetchMock.mock.calls.map((c) => String(c[0]));
    expect(calledUrls.some((u) => u.includes("api.pexels.com"))).toBe(true);
    expect(calledUrls.some((u) => u.includes("api.unsplash.com"))).toBe(true);
    expect(calledUrls.some((u) => u.includes("pixabay.com/api"))).toBe(true);
  });

  it("degrades fail-soft to the remaining sources when one key is absent", async () => {
    vi.stubEnv("PEXELS_API_KEY", "test-key");
    vi.stubEnv("PIXABAY_API_KEY", "test-key");
    // UNSPLASH_ACCESS_KEY intentionally absent
    vi.stubGlobal("fetch", mockFetch());
    const img = await fetchFeaturedImage("dumbbell rack", { variationKey: "k-2" });
    expect(img).toBeTruthy();
    expect(img!.url).toMatch(/images\.pexels\.com|pixabay\.com/);
  });

  it("returns null when NOTHING is safe/configured — never fabricates an image", async () => {
    // no stock keys at all → the pool is empty → honest null
    const img = await fetchFeaturedImage("dumbbell rack", { variationKey: "k-3" });
    expect(img).toBeNull();
  });

  it("honors the exclude list — a rejected URL is never re-suggested", async () => {
    vi.stubEnv("PEXELS_API_KEY", "test-key");
    vi.stubEnv("UNSPLASH_ACCESS_KEY", "test-key");
    vi.stubEnv("PIXABAY_API_KEY", "test-key");
    vi.stubGlobal("fetch", mockFetch());
    const pool = await fetchImageCandidates("dumbbell rack", { limit: 12 });
    expect(pool.length).toBeGreaterThan(1);
    const excluded = pool.slice(0, -1).map((c) => c.url);
    const img = await fetchFeaturedImage("dumbbell rack", {
      variationKey: "k-4",
      excludeUrls: excluded,
    });
    expect(img).toBeTruthy();
    expect(excluded).not.toContain(img!.url);
    expect(pool[pool.length - 1].url).toBe(img!.url);
  });
});
