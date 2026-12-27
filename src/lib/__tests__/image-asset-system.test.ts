import { describe, it, expect, vi, beforeEach } from "vitest";

/**
 * UNIFIED-IMAGE-ASSET-SYSTEM (2026-12-26) — the battery that pins the
 * system the owner ordered («نظام واحد مستدام، لا سلسلة إصلاحات
 * مؤقتة»). Five surfaces, one per owner requirement:
 *
 *   1. DEDUP — the GLOBAL registry memory (registry ∪ legacy, no
 *      sliding window) and the registration write.
 *   2. SEMANTIC RELEVANCE — imageAltRelevance + the cover floor, pinned
 *      against the MEASURED failure cases from production (a
 *      "training shoes beside a mat" photo on supplement articles).
 *   3. FILE INTEGRITY — buildPlatformAssets derivatives are real CDN
 *      transforms with honest params; non-Pexels passes through
 *      untouched (host+path never mutate).
 *   4. PLATFORM COMPAT — the official spec table per platform (Meta /
 *      Instagram 4:5 2026 / Pinterest 2:3), each derivative's URL
 *      params match its spec exactly.
 *   5. SHARE PREVIEWS — the og asset form the recipe pages and feeds
 *      declare (1200×630 jpeg, the same one the blog declares).
 *
 * The registry functions mock the admin client (the
 * affiliate-store-admin precedent); the floor itself is pure.
 */

const { mockFrom, mockRpc } = vi.hoisted(() => ({
  mockFrom: vi.fn(),
  mockRpc: vi.fn(),
}));

vi.mock("@/lib/supabase/admin", () => ({
  isSupabaseAdminConfigured: true,
  supabaseAdmin: { from: (t: unknown) => mockFrom(t), rpc: mockRpc },
}));

import {
  PLATFORM_IMAGE_SPECS,
  buildPlatformAssets,
  imageAltRelevance,
  passesCoverRelevanceFloor,
  MIN_COVER_RELEVANCE,
  getGlobalImageMemory,
  registerImageUsage,
  extractPhotoId,
  extractSourceHost,
  __resetRegistryProbe,
} from "@/lib/image-asset-system";

const PEXELS_ORIGINAL =
  "https://images.pexels.com/photos/5910773/pexels-photo-5910773.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200";

beforeEach(() => {
  mockFrom.mockReset();
  mockRpc.mockReset();
  __resetRegistryProbe();
});

/* ─── 4) PLATFORM COMPAT — the official spec table ─── */

describe("PLATFORM_IMAGE_SPECS — current official platform specs", () => {
  it("og_facebook: 1200×630 JPEG (Meta images-in-link-shares standard)", () => {
    // Meta: use images that are at least 1200×630; min 200×200; ≤8MB.
    expect(PLATFORM_IMAGE_SPECS.og_facebook.width).toBe(1200);
    expect(PLATFORM_IMAGE_SPECS.og_facebook.height).toBe(630);
    expect(PLATFORM_IMAGE_SPECS.og_facebook.format).toBe("jpeg");
  });

  it("instagram_feed: 1080×1350 JPEG (the 2026 4:5 standard feed size)", () => {
    // 1080×1350 (4:5) fills the most screen and survives the 3:4 grid.
    expect(PLATFORM_IMAGE_SPECS.instagram_feed.width).toBe(1080);
    expect(PLATFORM_IMAGE_SPECS.instagram_feed.height).toBe(1350);
    expect(PLATFORM_IMAGE_SPECS.instagram_feed.format).toBe("jpeg");
    expect(
      PLATFORM_IMAGE_SPECS.instagram_feed.width / PLATFORM_IMAGE_SPECS.instagram_feed.height,
    ).toBeCloseTo(1080 / 1350, 5);
  });

  it("pinterest_pin: 1000×1500 JPEG (Pinterest recommended 2:3 standard pin)", () => {
    expect(PLATFORM_IMAGE_SPECS.pinterest_pin.width).toBe(1000);
    expect(PLATFORM_IMAGE_SPECS.pinterest_pin.height).toBe(1500);
    expect(
      PLATFORM_IMAGE_SPECS.pinterest_pin.width / PLATFORM_IMAGE_SPECS.pinterest_pin.height,
    ).toBeCloseTo(2 / 3, 5);
  });

  it("site_hero: 1200×630 WebP (the in-page hero render box)", () => {
    expect(PLATFORM_IMAGE_SPECS.site_hero.width).toBe(1200);
    expect(PLATFORM_IMAGE_SPECS.site_hero.height).toBe(630);
    expect(PLATFORM_IMAGE_SPECS.site_hero.format).toBe("webp");
  });

  it("every spec declares its consumption surface (documentation law)", () => {
    for (const key of Object.keys(PLATFORM_IMAGE_SPECS) as Array<keyof typeof PLATFORM_IMAGE_SPECS>) {
      expect(PLATFORM_IMAGE_SPECS[key].surface.length).toBeGreaterThan(10);
      expect(PLATFORM_IMAGE_SPECS[key].aspect).toMatch(/^\d+(\.\d+)?:\d+$/);
    }
  });
});

/* ─── 3) FILE INTEGRITY — real derivative URLs from ONE original ─── */

describe("buildPlatformAssets — derivative factory", () => {
  it("renders every platform derivative from the original with the spec's exact params", () => {
    const set = buildPlatformAssets(PEXELS_ORIGINAL);
    expect(set.cdnRendered).toBe(true);
    expect(set.original).toBe(PEXELS_ORIGINAL);

    const og = new URL(set.og_facebook);
    expect(og.searchParams.get("w")).toBe("1200");
    expect(og.searchParams.get("h")).toBe("630");
    expect(og.searchParams.get("fit")).toBe("crop");
    expect(og.searchParams.get("fm")).toBe("jpeg");
    expect(og.origin + og.pathname).toBe("https://images.pexels.com/photos/5910773/pexels-photo-5910773.jpeg");

    const ig = new URL(set.instagram_feed);
    expect(ig.searchParams.get("w")).toBe("1080");
    expect(ig.searchParams.get("h")).toBe("1350");
    expect(ig.searchParams.get("fm")).toBe("jpeg");

    const pin = new URL(set.pinterest_pin);
    expect(pin.searchParams.get("w")).toBe("1000");
    expect(pin.searchParams.get("h")).toBe("1500");
    expect(pin.searchParams.get("fm")).toBe("jpeg");

    const hero = new URL(set.site_hero);
    expect(hero.searchParams.get("w")).toBe("1200");
    expect(hero.searchParams.get("h")).toBe("630");
    expect(hero.searchParams.get("fm")).toBe("webp");
  });

  it("NEVER mutates host or path — every derivative keeps the original identity", () => {
    const set = buildPlatformAssets(PEXELS_ORIGINAL);
    const origin = new URL(PEXELS_ORIGINAL);
    for (const url of [set.og_facebook, set.instagram_feed, set.pinterest_pin, set.site_hero]) {
      const u = new URL(url);
      expect(u.origin).toBe(origin.origin);
      expect(u.pathname).toBe(origin.pathname);
    }
  });

  it("passes NON-Pexels URLs through UNCHANGED per surface (the sizedRemoteImage safety law)", () => {
    const unsplash = "https://images.unsplash.com/photo-1517838-1234-abcd?w=1080";
    const set = buildPlatformAssets(unsplash);
    expect(set.cdnRendered).toBe(false);
    expect(set.og_facebook).toBe(unsplash);
    expect(set.instagram_feed).toBe(unsplash);
    expect(set.pinterest_pin).toBe(unsplash);
    expect(set.site_hero).toBe(unsplash);
  });

  it("extracts the pexels photo id and source host for traceability", () => {
    expect(extractPhotoId(PEXELS_ORIGINAL)).toBe("5910773");
    expect(extractSourceHost(PEXELS_ORIGINAL)).toBe("pexels");
    expect(extractSourceHost("/images/exercises/Bench_Press/0.webp")).toBe("self");
  });
});

/* ─── 2) SEMANTIC RELEVANCE — the measured failure cases ─── */

describe("imageAltRelevance + the cover floor", () => {
  it("scores real overlap: shared meaningful tokens count", () => {
    // The good case: query words present in the alt.
    expect(imageAltRelevance("protein supplements comparison", "protein powder jars compared on a table")).toBeGreaterThan(0);
    // The MEASURED bad case from production: a generic shoes/mat photo
    // for a supplement article — ZERO shared subject words.
    expect(imageAltRelevance("protein supplements comparison", "Training shoes beside a rolled exercise mat in a bright home room")).toBeLessThan(MIN_COVER_RELEVANCE);
  });

  it("scores the substring bonus when the whole query appears in the alt", () => {
    expect(imageAltRelevance("fat burn scrabble", "Conceptual art featuring the words Fat Burn using Scrabble tiles")).toBeGreaterThan(0.25);
  });

  it("stop words do not count as overlap", () => {
    expect(imageAltRelevance("the best guide", "a how to ultimate article")).toBe(0);
  });

  it("the floor rejects the measured irrelevant cover class and accepts the relevant one", () => {
    // The exact production failure: 6339725 (training shoes + mat) was
    // the cover of FOUR supplement articles. The floor demotes it.
    expect(passesCoverRelevanceFloor("protein supplements comparison", "Training shoes beside a rolled exercise mat in a bright home room")).toBe(false);
    expect(passesCoverRelevanceFloor("build muscle without supplements", "Training shoes beside a rolled exercise mat in a bright home room")).toBe(false);
    // A topically-connected alt passes.
    expect(passesCoverRelevanceFloor("protein supplements comparison", "protein powder containers compared side by side")).toBe(true);
    expect(passesCoverRelevanceFloor("kettlebell home workout", "kettlebell training in a home living room")).toBe(true);
  });

  it("603-post-audit: light plural stemming — calories-tagged stock satisfies a calorie query", () => {
    // The measured miss: token equality was plural-blind in BOTH
    // directions, so "calorie" queries never matched "calories" tags.
    expect(imageAltRelevance("calorie cycling diet", "calories food diary with calculator")).toBeGreaterThan(0);
    expect(passesCoverRelevanceFloor("calorie cycling diet", "calories food diary with calculator")).toBe(true);
    // The measured frog case stays documented: ONE generic shared word
    // ("overload" in "work overload") still scores the floor's 0.5 — the
    // token floor alone cannot close that class; the 603-post-audit
    // DOMAIN ANCHOR (image-safety hasFitnessDomainSignal) is what does.
    expect(imageAltRelevance("progressive overload", "work overload stack of paperwork")).toBe(0.5);
  });
});

/* ─── 1) DEDUP — the GLOBAL registry memory ─── */

function registryRowsSelect(rows: Array<{ normalized_url: string; dhash: string | null }>) {
  // Two live chains share `from(table).select(...)`:
  //   probe:  select("normalized_url").limit(1)          → no error
  //   memory: select("normalized_url, dhash, usage_count")... order().limit(5000) → rows
  const byArg = (arg: string) => {
    if (arg.includes("dhash")) {
      return {
        limit: () => Promise.resolve({ data: rows, error: null }),
        order: () => ({
          limit: () => Promise.resolve({ data: rows, error: null }),
        }),
      };
    }
    return {
      limit: () => Promise.resolve({ data: [], error: null }),
      order: () => ({
        limit: () => Promise.resolve({ data: [], error: null }),
      }),
    };
  };
  return { select: byArg };
}

describe("getGlobalImageMemory — the global dedup memory", () => {
  it("merges registry URLs + hashes with the legacy window (union, deduped)", async () => {
    mockFrom.mockImplementation((table: string) => {
      expect(table).toBe("image_asset_registry");
      return registryRowsSelect([
        { normalized_url: "https://images.pexels.com/photos/1/a.jpeg", dhash: "11110000" },
        { normalized_url: "https://images.pexels.com/photos/2/b.jpeg", dhash: null },
      ]);
    });
    const legacy = {
      urls: ["https://images.pexels.com/photos/2/b.jpeg?w=96", "https://images.pexels.com/photos/3/c.jpeg"],
      hashes: { "https://images.pexels.com/photos/3/c.jpeg": "00001111" },
      fromRegistry: false,
    };
    const mem = await getGlobalImageMemory(legacy);
    expect(mem.fromRegistry).toBe(true);
    // union: 2 registry + 1 NEW legacy URL (the /2 duplicate collapses)
    expect(mem.urls.length).toBe(3);
    expect(mem.urls).toContain("https://images.pexels.com/photos/1/a.jpeg");
    expect(mem.urls).toContain("https://images.pexels.com/photos/3/c.jpeg");
    // hashes merged: registry + legacy survivor
    expect(mem.hashes["https://images.pexels.com/photos/1/a.jpeg"]).toBe("11110000");
    expect(mem.hashes["https://images.pexels.com/photos/3/c.jpeg"]).toBe("00001111");
  });

  it("degrades to the legacy window when the registry read fails (never throws)", async () => {
    // probe succeeds (table present) but the memory read errors —
    // the honest fallback, the pipeline NEVER dies on the registry.
    const byArg = (arg: string) => {
      const readFail =
        arg.includes("dhash")
          ? { data: null, error: { message: "boom" } }
          : { data: [], error: null };
      return {
        limit: () => Promise.resolve(readFail),
        order: () => ({ limit: () => Promise.resolve(readFail) }),
      };
    };
    mockFrom.mockImplementation(() => ({ select: byArg }));
    const legacy = { urls: ["https://x/y.jpeg"], hashes: {}, fromRegistry: false };
    const mem = await getGlobalImageMemory(legacy);
    expect(mem).toBe(legacy); // the honest fallback — the pipeline NEVER dies
  });

  it("reports registry absence as fallback when the table errors on probe", async () => {
    // probe shape: from("image_asset_registry").select("normalized_url").limit(1)
    mockFrom.mockImplementation(() => ({
      select: () => ({
        limit: () => Promise.resolve({ data: [], error: { code: "42P01", message: "table missing" } }),
      }),
    }));
    const mem = await getGlobalImageMemory({ urls: ["u1"], hashes: {}, fromRegistry: false });
    expect(mem.fromRegistry).toBe(false);
    expect(mem.urls).toEqual(["u1"]);
  });
});

describe("registerImageUsage — the ledger write", () => {
  it("calls the atomic RPC with the full canonical payload", async () => {
    mockRpc.mockResolvedValue({ data: true, error: null });
    const ok = await registerImageUsage({
      url: PEXELS_ORIGINAL,
      alt: "protein powder jars",
      credit: "Photo by X on Pexels",
      family: "blog",
    });
    expect(ok).toBe(true);
    expect(mockRpc).toHaveBeenCalledWith("register_image_usage", {
      // normalizeImageUrlForCompare is extension-insensitive (the
      // exclusion law) — the canonical key carries no extension.
      p_normalized_url: "https://images.pexels.com/photos/5910773/pexels-photo-5910773",
      p_alt: "protein powder jars",
      p_credit: "Photo by X on Pexels",
      p_source_host: "pexels",
      p_photo_id: "5910773",
      p_dhash: null,
      p_width: null,
      p_height: null,
      p_family: "blog",
      // TRUE-VISUAL-DIVERSITY (0152): the multi-signature + creator
      // params ride every registration (NULL-safe in the RPC).
      p_ahash: null,
      p_phash: null,
      p_color_sig: null,
      p_creator: "x",
    });
  });

  it("swallows an RPC failure (best-effort law — never fails a publish)", async () => {
    mockRpc.mockResolvedValue({ data: null, error: { message: "registry hiccup" } });
    expect(await registerImageUsage({ url: PEXELS_ORIGINAL, family: "blog" })).toBe(false);
    mockRpc.mockRejectedValue(new Error("network"));
    expect(await registerImageUsage({ url: PEXELS_ORIGINAL, family: "blog" })).toBe(false);
  });
});

/* ─── 5) SHARE PREVIEWS — the og asset the surfaces declare ─── */

describe("share-preview asset form (og_facebook derivative)", () => {
  it("produces the exact og URL form the recipe pages + feeds declare (the unified 1200×630)", () => {
    // The exact transform the recipe detail pages apply today — the same
    // one the blog's sizedRemoteImage path has served since SOCIAL-OG.
    const og = buildPlatformAssets(PEXELS_ORIGINAL).og_facebook;
    expect(og).toBe(
      "https://images.pexels.com/photos/5910773/pexels-photo-5910773.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=630&w=1200&fm=jpeg",
    );
    const u = new URL(og);
    expect(u.searchParams.get("h")).toBe("630"); // NOT the raw 627 default
    expect(u.searchParams.get("fm")).toBe("jpeg");
  });

  it("keeps the derivative deterministic — same original, same URLs (stable og:image for crawlers)", () => {
    const a = buildPlatformAssets(PEXELS_ORIGINAL);
    const b = buildPlatformAssets(PEXELS_ORIGINAL);
    expect(a.og_facebook).toBe(b.og_facebook);
    expect(a.instagram_feed).toBe(b.instagram_feed);
    expect(a.pinterest_pin).toBe(b.pinterest_pin);
    expect(a.site_hero).toBe(b.site_hero);
  });
});
