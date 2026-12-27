import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import jpeg from "jpeg-js";

/**
 * TRUE-VISUAL-DIVERSITY-ENGINE (owner order 2026-12-27) — the battery
 * that measures VISUAL DIVERSITY, not URL uniqueness.
 *
 * WHY THIS BATTERY EXISTS: the live 2026-12-27 production audit
 * measured 154/155 blog images from ONE source, with 14 visual
 * families of lookalike covers across UNRELATED articles — worst:
 * four near-identical "fork wrapped in a blue measuring tape" covers
 * (different URLs) and same-photographer same-session batches
 * (adjacent stock photo ids) spread across articles. Every image was
 * URL-unique, so the previous metric (unique-URL count) was green while
 * the visitor saw the same photos. These tests pin the OPPOSITE:
 * family relation, same-session guard, creator quotas, source
 * rebalancing, and an end-to-end pick-set diversity score measured on
 * the actual multi-signature fingerprints (dHash + aHash + pHash +
 * color palette) of synthetic JPEG fixtures — REAL JPEG bytes through
 * the REAL decode pipeline, no network.
 *
 * FIXTURE GEOMETRY (validated live before pinning):
 *   FORK family — white background + gray horizontal band + blue
 *   accent. Small shifts (±8px) = the near-duplicate class (dHash
 *   ≤ 10 bits). Bigger shifts (20/30px, same palette) = the FAMILY
 *   class: dHash 16-21 (NOT a near-dup) but pHash 6-12 + palette
 *   ≥ 0.98 → same visual formula across angles/links — the measured
 *   "same person, different photo" production failure.
 *   GYM / FOOD / SLEEP / LAB — four structurally and chromatically
 *   distinct scenes; every pair must classify as unrelated.
 *
 * NO identity recognition is used anywhere (owner law): the
 * same-session guard reads PUBLIC stock metadata only (photo id +
 * photographer credit) — pinned by its own test block.
 */

vi.mock("@/lib/ai-router", () => ({
  // The model brief path is pinned by a dedicated test below; the
  // deterministic fallback drives the end-to-end flows.
  dispatchAI: vi.fn(async () => {
    throw new Error("model unavailable (test)");
  }),
}));

vi.mock("@/lib/blog-queue", () => ({
  findRecentPairRows: vi.fn(async () => []),
}));

vi.mock("@/lib/blog-images", () => ({
  fetchImageCandidates: vi.fn(),
}));

import {
  computeVisualSignature,
  classifyVisualRelation,
  paletteIntersection,
  signatureHamming,
  isSameSession,
  extractCreator,
  stockPhotoId,
  clusterVisualFamilies,
  visualDiversityScore,
  familyCollisionRate,
  isVisuallySafeReplacement,
  type VisualSignature,
} from "@/lib/visual-diversity";
import {
  visualSignatureFromJpegBytes,
  rankImageCandidates,
  selectImagesWithDiscovery,
  CREATOR_SOFT_QUOTA,
  CREATOR_HARD_QUOTA,
  SOURCE_DOMINANCE_SHARE,
  type RankContext,
} from "@/lib/blog-image-discovery";
import { fetchImageCandidates, type ImageCandidate } from "@/lib/blog-images";

/* ─────────────────────────────────────────────────────────────────
 * Synthetic JPEG fixtures (deterministic pixels → deterministic
 * signatures) — the same data-URL trick the discovery battery uses.
 * ───────────────────────────────────────────────────────────────── */

function encode(
  w: number,
  h: number,
  value: (x: number, y: number) => [number, number, number],
): Uint8Array {
  const data = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const [r, g, b] = value(x, y);
      const i = (y * w + x) * 4;
      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = b;
      data[i + 3] = 255;
    }
  }
  return new Uint8Array(
    jpeg.encode({ data: Buffer.from(data), width: w, height: h }, 92).data,
  );
}

const W = 160;
const H = 160;

/** The "fork family" scene: white bg + gray band + blue accent. */
function fork(shift: number, accentX: number): Uint8Array {
  return encode(W, H, (x, y) => {
    if (y >= 60 + shift && y < 110 + shift) {
      const v = Math.round(120 + (x / W) * 60);
      return [v, v, v];
    }
    if (y >= 130 && y < 145 && x >= accentX && x < accentX + 30) return [40, 90, 200];
    return [240, 240, 240];
  });
}

/** Four structurally + chromatically distinct scenes. */
const GYM = encode(W, H, (x, y) => (x > 40 && x < 120 && y > 40 && y < 120 ? [60, 60, 70] : [30, 30, 35]));
const FOOD = encode(W, H, (x, y) => ((x + y) % 40 < 20 ? [200, 150, 60] : [230, 200, 120]));
const SLEEP = encode(W, H, (x, y) => [Math.round(20 + (x / W) * 15), Math.round(24 + (y / H) * 15), 60]);
const LAB = encode(W, H, (x, y) => ((x % 80 < 40) === (y % 80 < 40) ? [220, 225, 235] : [180, 190, 205]));

/** FORK_A + a re-crop of it (near-duplicate) + two wider variants (family). */
const FORK_A = fork(0, 100);
const FORK_A_RESCALE = fork(-6, 92); // small change → the SAME photo class
const FORK_B = fork(20, 100); // family: dHash far, pHash+palette close
const FORK_C = fork(30, 100); // family

function sigOf(bytes: Uint8Array): VisualSignature {
  const s = visualSignatureFromJpegBytes(bytes);
  if (!s) throw new Error("fixture signature failed");
  return s;
}

/* ─────────────────────────────────────────────────────────────────
 * 1) The multi-signature fingerprint
 * ───────────────────────────────────────────────────────────────── */

describe("computeVisualSignature — the full multi-signature", () => {
  it("produces dhash/ahash/phash (64 binary chars) + colorSig (128 hex)", () => {
    const s = sigOf(FORK_A);
    expect(s.dhash).toMatch(/^[01]{64}$/);
    expect(s.ahash).toMatch(/^[01]{64}$/);
    expect(s.phash).toMatch(/^[01]{64}$/);
    expect(s.colorSig).toMatch(/^[0-9a-f]{128}$/);
  });

  it("identical bytes → identical signature", () => {
    expect(signatureHamming(sigOf(FORK_A).dhash, sigOf(FORK_A).dhash)).toBe(0);
  });

  it("refuses images too small to fingerprint honestly (null, never fabricated)", () => {
    expect(computeVisualSignature(new Uint8Array(16 * 16 * 4), 16, 16)).toBeNull();
  });
});

/* ─────────────────────────────────────────────────────────────────
 * 2) Family relation — the measured production failure classes
 * ───────────────────────────────────────────────────────────────── */

describe("classifyVisualRelation — near-dup vs family vs unrelated", () => {
  it("SAME PHOTO re-cropped → near-duplicate (the dHash law, unchanged)", () => {
    expect(classifyVisualRelation(sigOf(FORK_A), sigOf(FORK_A_RESCALE))).toBe("near-duplicate");
  });

  it("SAME SCENE, different angle/link (dHash FAR but pHash+palette close) → family — the fork×4 class", () => {
    const a = sigOf(FORK_A);
    expect(classifyVisualRelation(a, sigOf(FORK_B))).toBe("family");
    expect(classifyVisualRelation(a, sigOf(FORK_C))).toBe("family");
  });

  it("distinct scenes (gym/food/sleep/lab) → unrelated", () => {
    const scenes = [GYM, FOOD, SLEEP, LAB].map(sigOf);
    for (let i = 0; i < scenes.length; i += 1) {
      for (let j = i + 1; j < scenes.length; j += 1) {
        expect(classifyVisualRelation(scenes[i], scenes[j])).toBeNull();
      }
    }
  });

  it("family shares the palette; distinct scenes rarely do", () => {
    expect(paletteIntersection(sigOf(FORK_A).colorSig, sigOf(FORK_B).colorSig)).toBeGreaterThan(0.9);
    expect(paletteIntersection(sigOf(GYM).colorSig, sigOf(FOOD).colorSig)).toBeLessThan(0.3);
  });
});

/* ─────────────────────────────────────────────────────────────────
 * 3) Same-session guard — public stock metadata ONLY
 * ───────────────────────────────────────────────────────────────── */

describe("isSameSession — adjacent stock ids by the same creator", () => {
  it("detects the measured production class (31144004 vs 31144010, same photographer)", () => {
    expect(
      isSameSession(
        { url: "https://images.pexels.com/photos/31144004/pexels-photo-31144004.jpeg", creator: "katrin" },
        { url: "https://images.pexels.com/photos/31144010/pexels-photo-31144010.jpeg", creator: "katrin" },
      ),
    ).toBe(true);
  });

  it("ignores different creators, distant ids, and id-less hosts", () => {
    const a = { url: "https://images.pexels.com/photos/31144004/pexels-photo-31144004.jpeg", creator: "katrin" };
    expect(isSameSession(a, { url: "https://images.pexels.com/photos/31144010/pexels-photo-31144010.jpeg", creator: "mikhail" })).toBe(false);
    expect(isSameSession(a, { url: "https://images.pexels.com/photos/31144190/pexels-photo-31144190.jpeg", creator: "katrin" })).toBe(false);
    expect(isSameSession(a, { url: "https://cdn.pixabay.com/photo/2020/02/01/x-1280.jpg", creator: "katrin" })).toBe(false);
  });

  it("uses PUBLIC stock metadata only — no identity recognition is performed anywhere (owner law)", () => {
    // The guard's entire evidence is the URL's stock photo id and the
    // photographer CREDIT LINE — public stock-API metadata. It never
    // processes faces, embeddings or any biometric identity signal.
    expect(stockPhotoId("https://images.pexels.com/photos/5910773/pexels-photo-5910773.jpeg")).toBe(5910773);
    expect(extractCreator("Photo by Katrin Holmes on Pexels")).toBe("katrin holmes");
    expect(extractCreator("Photo by X on Unsplash")).toBe("x");
    expect(extractCreator("Pexels")).toBeNull();
  });
});

/* ─────────────────────────────────────────────────────────────────
 * 4) Clustering — average linkage, NO single-link chaining
 * ───────────────────────────────────────────────────────────────── */

/** A crafted signature with controlled bit-distances (see block docs).
 *  The colorSig spreads weight evenly over the given bins — partial
 *  overlap keeps the STRUCTURAL arms in play (they require ci ≥ 0.62)
 *  while staying below the palette-only formula/similar arms, so the
 *  phash geometry is exactly what drives these fixtures. */
function crafted(ph: string, dh: string, ah: string, bins: number[]): VisualSignature {
  const per = Math.round(255 / bins.length);
  const arr: string[] = [];
  for (let i = 0; i < 64; i += 1) arr.push(bins.includes(i) ? per.toString(16).padStart(2, "0") : "00");
  return { dhash: dh, ahash: ah, phash: ph, colorSig: arr.join("") };
}
/** Flip the `count` bits starting at position `from` (disjoint regions
 *  keep pairwise distances exact and independent). */
function flipRange(s: string, from: number, count: number): string {
  const arr = s.split("");
  for (let i = from; i < from + count && i < arr.length; i += 1) {
    arr[i] = arr[i] === "1" ? "0" : "1";
  }
  return arr.join("");
}
const BASE_PH = "0".repeat(64);
const BASE_DH = "0".repeat(64);
const BASE_AH = "1".repeat(64);
// X = base; Y = X with region-A flips; Z = Y with region-B flips;
// palettes overlap 75% for the adjacent pairs, 50% for X~Z:
//   X~Y: dh=12 ph=8, ci=.75  → family (structural arm)
//   Y~Z: dh=12 ph=8, ci=.75  → family (structural arm)
//   X~Z: dh=24 ph=18, ci=.5  → unrelated (no family arm, no similar arm)
const X_SIG = crafted(BASE_PH, BASE_DH, BASE_AH, [0, 1, 2, 3]);
const Y_SIG = crafted(
  flipRange(BASE_PH, 0, 8),
  flipRange(BASE_DH, 0, 12),
  flipRange(BASE_AH, 0, 16),
  [1, 2, 3, 4],
);
const Z_SIG = crafted(
  flipRange(flipRange(BASE_PH, 0, 8), 20, 10),
  flipRange(flipRange(BASE_DH, 0, 12), 12, 12),
  flipRange(flipRange(BASE_AH, 0, 16), 16, 16),
  [2, 3, 4, 5],
);

describe("clusterVisualFamilies — visual families without chaining", () => {
  it("groups the fork family and keeps every distinct scene out of it", () => {
    const clusters = clusterVisualFamilies([
      { key: "forkA", signature: sigOf(FORK_A), url: "u1" },
      { key: "forkB", signature: sigOf(FORK_B), url: "u2" },
      { key: "forkC", signature: sigOf(FORK_C), url: "u3" },
      { key: "gym", signature: sigOf(GYM), url: "u4" },
      { key: "food", signature: sigOf(FOOD), url: "u5" },
      { key: "sleep", signature: sigOf(SLEEP), url: "u6" },
    ]);
    expect(clusters).toHaveLength(1);
    expect(clusters[0]).toEqual(["forkA", "forkB", "forkC"]);
  });

  it("vetoes single-linkage chaining: X~Y family, Y~Z family, X~Z unrelated → NO cluster", () => {
    // The naive union-find chained 37 production images into one
    // mega-family; average linkage with the unrelated-pair veto cannot.
    // sanity of the crafted geometry: X~Y and Y~Z family, X~Z unrelated.
    expect(classifyVisualRelation(X_SIG, Y_SIG)).toBe("family");
    expect(classifyVisualRelation(Y_SIG, Z_SIG)).toBe("family");
    expect(classifyVisualRelation(X_SIG, Z_SIG)).toBeNull();
    const clusters = clusterVisualFamilies([
      { key: "X", signature: X_SIG },
      { key: "Y", signature: Y_SIG },
      { key: "Z", signature: Z_SIG },
    ]);
    // X,Y merge (a true family pair) — but Z NEVER joins: its merge with
    // {X,Y} is vetoed by the unrelated X~Z pair. The chain is broken.
    expect(clusters).toEqual([["X", "Y"]]);
  });
});

/* ─────────────────────────────────────────────────────────────────
 * 5) Diversity metrics — measure VARIETY, not URL uniqueness
 * ───────────────────────────────────────────────────────────────── */

describe("visualDiversityScore / familyCollisionRate — the honest metrics", () => {
  it("scores an all-one-family pick set 0 — the BEFORE state (URL-unique, visually identical)", () => {
    const picks = [FORK_A, FORK_B, FORK_C].map((b, i) => ({
      key: `f${i}`, // three DIFFERENT urls — unique-URL metric would call this diverse
      signature: sigOf(b),
      url: `https://images.pexels.com/photos/90000${i}/pexels-photo-90000${i}.jpeg`,
    }));
    expect(visualDiversityScore(picks)).toBe(0);
  });

  it("scores a distinct-scene pick set 1 — the AFTER goal", () => {
    const picks = [GYM, FOOD, SLEEP, LAB].map((b, i) => ({
      key: `s${i}`,
      signature: sigOf(b),
      url: `https://images.unsplash.com/photo-90000${i}-abc`,
    }));
    expect(visualDiversityScore(picks)).toBe(1);
  });

  it("familyCollisionRate counts picks landing inside already-used families", () => {
    const corpus = [
      { key: "usedFork", signature: sigOf(FORK_A), url: "https://x/1" },
      { key: "usedGym", signature: sigOf(GYM), url: "https://x/2" },
    ];
    const picks = [
      { key: "p1", signature: sigOf(FORK_B), url: "https://x/3" }, // fork family → collision
      { key: "p2", signature: sigOf(FOOD), url: "https://x/4" }, // fresh
    ];
    expect(familyCollisionRate(picks, corpus)).toBe(0.5);
  });
});

/* ─────────────────────────────────────────────────────────────────
 * 6) The ranker's anti-repetition rules
 * ───────────────────────────────────────────────────────────────── */

function cand(over: Partial<ImageCandidate> & { url: string }): ImageCandidate {
  return {
    url: over.url,
    alt: over.alt ?? "barbell squat rack gym",
    credit: over.credit ?? "Photo by Someone on Pexels",
    source: over.source ?? "pexels",
    rank: over.rank ?? 0,
    creator: over.creator,
    photoId: over.photoId,
  };
}

function rankOne(c: ImageCandidate, ctx: Partial<RankContext>): number | string {
  const ranked = rankImageCandidates([c], {
    query: "barbell squat rack gym",
    usedHashes: [],
    pickedSceneTypes: [],
    excludeUrls: [],
    ...ctx,
  }, new Map(), new Map());
  const r = ranked[0];
  return r.rejected ?? r.score;
}

describe("rankImageCandidates — TRUE-VISUAL-DIVERSITY rules", () => {
  it("REJECTS a same-session candidate (adjacent id, same creator — the same model/shoot)", () => {
    const out = rankOne(
      cand({ url: "https://images.pexels.com/photos/31144010/pexels-photo-31144010.jpeg", creator: "katrin" }),
      { usedAssets: [{ url: "https://images.pexels.com/photos/31144004/pexels-photo-31144004.jpeg", creator: "katrin" }] },
    );
    expect(out).toBe("same-session");
  });

  it("REJECTS a photographer at the hard creator quota", () => {
    const creatorCounts: Record<string, number> = { katrin: CREATOR_HARD_QUOTA };
    const out = rankOne(
      cand({ url: "https://images.pexels.com/photos/400001/pexels-photo-400001.jpeg", creator: "katrin" }),
      { creatorCounts },
    );
    expect(out).toBe("creator-overused");
  });

  it("halves the score at the soft creator quota (never starves — the fail-soft law)", () => {
    const url = "https://images.pexels.com/photos/400002/pexels-photo-400002.jpeg";
    const base = rankOne(cand({ url, creator: "ana" }), { creatorCounts: {} });
    const soft = rankOne(cand({ url, creator: "ana" }), { creatorCounts: { ana: CREATOR_SOFT_QUOTA } });
    expect(typeof base).toBe("number");
    expect(soft).toBeCloseTo((base as number) * 0.5, 5);
  });

  it("REJECTS a candidate whose signature is family to 2+ used images (the family already spread)", () => {
    const url = "https://images.pexels.com/photos/400003/pexels-photo-400003.jpeg";
    const sigs = new Map([[url, sigOf(FORK_C)]]);
    const ranked = rankImageCandidates(
      [cand({ url })],
      {
        query: "barbell squat rack gym",
        usedHashes: [],
        pickedSceneTypes: [],
        excludeUrls: [],
        usedSignatures: [sigOf(FORK_A), sigOf(FORK_B)],
      },
      new Map(),
      sigs,
    );
    expect(ranked[0].rejected).toBe("family-overused");
  });

  it("penalizes a family relation to one used image instead of rejecting it", () => {
    const url = "https://images.pexels.com/photos/400004/pexels-photo-400004.jpeg";
    const sigs = new Map([[url, sigOf(FORK_B)]]);
    const plain = rankImageCandidates(
      [cand({ url })],
      { query: "barbell squat rack gym", usedHashes: [], pickedSceneTypes: [], excludeUrls: [] },
      new Map(),
      sigs,
    );
    const related = rankImageCandidates(
      [cand({ url })],
      { query: "barbell squat rack gym", usedHashes: [], pickedSceneTypes: [], excludeUrls: [], usedSignatures: [sigOf(FORK_A)] },
      new Map(),
      sigs,
    );
    expect(plain[0].rejected).toBeUndefined();
    expect(related[0].rejected).toBeUndefined();
    expect(related[0].score).toBeLessThan(plain[0].score);
    // documented formula: (relevance×0.5 + diversity×0.5) × 0.45 with the
    // family-capped diversity 0.35 (both multipliers stack by design).
    const expected = (related[0].relevance * 0.5 + 0.35 * 0.5) * 0.45;
    expect(related[0].score).toBeCloseTo(expected, 5);
  });

  it("boosts the non-dominant source when one source owns the window (the 99.4% measurement)", () => {
    const pexelsUrl = "https://images.pexels.com/photos/400005/pexels-photo-400005.jpeg";
    const unsplashUrl = "https://images.unsplash.com/photo-400005-abc";
    const ctx = {
      query: "barbell squat rack gym",
      usedHashes: [],
      pickedSceneTypes: [],
      excludeUrls: [],
      recentSourceCounts: { pexels: 40, unsplash: 0, pixabay: 0 } as Record<string, number>,
    };
    const ranked = rankImageCandidates(
      [cand({ url: pexelsUrl }), cand({ url: unsplashUrl, source: "unsplash" as const })],
      ctx,
      new Map(),
      new Map(),
    );
    const p = ranked.find((r) => r.candidate.url === pexelsUrl)!;
    const u = ranked.find((r) => r.candidate.url === unsplashUrl)!;
    expect(u.score).toBeCloseTo(p.score * 1.15, 5); // SOURCE_REBALANCE_BOOST
    expect(p.score).toBeGreaterThan(0);
  });

  it("keeps the historic dHash near-duplicate rejection intact (backward compat)", () => {
    const url = "https://images.pexels.com/photos/400006/pexels-photo-400006.jpeg";
    const ranked = rankImageCandidates(
      [cand({ url })],
      {
        query: "barbell squat rack gym",
        usedHashes: [sigOf(FORK_A).dhash],
        pickedSceneTypes: [],
        excludeUrls: [],
      },
      new Map([[url, sigOf(FORK_A_RESCALE).dhash]]),
      new Map(),
    );
    expect(ranked[0].rejected).toBe("near-duplicate");
  });
});

/* ─────────────────────────────────────────────────────────────────
 * 7b) NEAR-DUP-FLUX guard — the replacement-pick verdict
 *     (owner order 2026-12-28: the Phase-C fluctuation + near-dup=1)
 * ───────────────────────────────────────────────────────────────── */

describe("isVisuallySafeReplacement — the NEAR-DUP-FLUX guard", () => {
  // THE MEASURED FLUCTUATION: the channel's Phase C wrote ONE row 6
  // times across 5 runs because a null-signature candidate passed the
  // visual checks STRUCTURALLY (nearDup computed only when a hash
  // existed; the memory loop skipped itself on a null candidate side).
  // THE MEASURED near-dup=1: two live covers byte-identical under two
  // different Pixabay /get/ signed URLs (dHash hamming 0) — URL
  // exclusion is structurally blind on signed links, the signature
  // guard is the only defense.
  const forkSig = sigOf(FORK_A);
  const forkFamilySig = sigOf(FORK_B); // family of FORK_A
  const distinctSig = sigOf(GYM);

  it("REJECTS a null signature — unverifiable is NOT safe (the 6-writes fluctuation root cause)", () => {
    expect(isVisuallySafeReplacement(null, "https://pixabay.com/get/gX_1280.jpg", {})).toBe(false);
    expect(
      isVisuallySafeReplacement(undefined, "https://pixabay.com/get/gY_1280.jpg", {
        knownHashes: [forkSig.dhash],
        signatures: [forkSig],
      }),
    ).toBe(false);
  });

  it("REJECTS a byte-identical re-pick under a DIFFERENT signed URL (hamming 0 — the Pixabay /get/ class)", () => {
    // different URL, identical photo bytes → the URL exclusion can
    // never see it; the knownHashes arm must.
    expect(
      isVisuallySafeReplacement(
        sigOf(FORK_A),
        "https://pixabay.com/get/gDIFFERENT-signed-hash_1280.jpg",
        { knownHashes: [forkSig.dhash] },
      ),
    ).toBe(false);
  });

  it("keeps the <= boundary parity with classifyVisualRelation (hamming exactly 10 still rejects)", () => {
    const h = forkSig.dhash;
    let flipped = "";
    let flippedCount = 0;
    for (const ch of h) {
      if (flippedCount < 10 && ch === "0") {
        flipped += "1";
        flippedCount += 1;
      } else flipped += ch;
    }
    expect(signatureHamming(h, flipped)).toBe(10);
    expect(isVisuallySafeReplacement({ ...forkSig, dhash: flipped }, "u", { knownHashes: [h] })).toBe(false);
  });

  it("REJECTS a family member of the live memory (the next run's Phase-C detection, pre-empted)", () => {
    expect(
      isVisuallySafeReplacement(forkFamilySig, "https://images.pexels.com/photos/1/pexels-photo-1.jpeg", {
        signatures: [forkSig],
      }),
    ).toBe(false);
    // strict mode (includeSimilar) makes no difference for family
    expect(
      isVisuallySafeReplacement(forkFamilySig, "https://images.pexels.com/photos/1/pexels-photo-1.jpeg", {
        signatures: [forkSig],
      }, { includeSimilar: true }),
    ).toBe(false);
  });

  it("REJECTS a same-session neighbour (adjacent stock id, same creator)", () => {
    expect(
      isVisuallySafeReplacement(distinctSig, "https://images.pexels.com/photos/31144010/pexels-photo-31144010.jpeg", {
        assets: [
          {
            url: "https://images.pexels.com/photos/31144004/pexels-photo-31144004.jpeg",
            creator: "beyzaa",
          },
        ],
      }, { creator: "Beyzaa" }),
    ).toBe(false);
  });

  it("ACCEPTS a verifiable, visually distinct candidate (the repair goal)", () => {
    expect(
      isVisuallySafeReplacement(distinctSig, "https://images.pexels.com/photos/2/pexels-photo-2.jpeg", {
        knownHashes: [forkSig.dhash],
        signatures: [forkSig, forkFamilySig],
        assets: [{ url: "https://images.pexels.com/photos/31144004/pexels-photo-31144004.jpeg", creator: "beyzaa" }],
      }),
    ).toBe(true);
  });

  it("accepts with empty evidence — an empty memory cannot starve the pick", () => {
    expect(isVisuallySafeReplacement(distinctSig, "https://images.pexels.com/photos/3/pexels-photo-3.jpeg", {})).toBe(true);
  });
});

/* ─────────────────────────────────────────────────────────────────
 * 8) End-to-end selection — the TRUE diversity assertion
 * ───────────────────────────────────────────────────────────────── */

describe("selectImagesWithDiscovery — the pick set is VISUALLY diverse", () => {
  beforeEach(() => {
    vi.mocked(fetchImageCandidates).mockReset();
  });

  /** data: URL of a fixture — fetchable by Node's undici, no network. */
  function dataUrl(bytes: Uint8Array): string {
    return `data:image/jpeg;base64,${Buffer.from(bytes).toString("base64")}`;
  }

  it("picks at most ONE member of a visual family even when every family member is URL-unique and relevance-tied", async () => {
    const FORK_A2 = FORK_A_RESCALE; // near-dup of A
    // The pool: 4 SAME-FAMILY candidates (all distinct URLs, all
    // relevance-tied) + 3 distinct scenes. The OLD engine (URL dedup
    // + dHash only) could return forkA + forkB + forkC — three
    // "unique" images that look identical. The TRUE engine must not.
    const pool: ImageCandidate[] = [
      cand({ url: dataUrl(FORK_A), source: "pexels", alt: "barbell squat rack gym" }),
      cand({ url: dataUrl(FORK_B), source: "pexels", alt: "barbell squat rack gym" }),
      cand({ url: dataUrl(FORK_C), source: "unsplash", alt: "barbell squat rack gym" }),
      cand({ url: dataUrl(FORK_A2), source: "pixabay", alt: "barbell squat rack gym" }),
      cand({ url: dataUrl(GYM), source: "pexels", alt: "barbell squat rack gym" }),
      cand({ url: dataUrl(FOOD), source: "unsplash", alt: "barbell squat rack gym" }),
      cand({ url: dataUrl(SLEEP), source: "pixabay", alt: "barbell squat rack gym" }),
    ];
    vi.mocked(fetchImageCandidates).mockResolvedValue(pool);

    const result = await selectImagesWithDiscovery({
      lang: "en",
      queueId: "test-queue-1",
      topic: "barbell squat strength training",
      title: "Barbell Squat Rack Gym Training",
      focusKeyword: "barbell squat",
      sections: ["setup", "execution"],
      imagePlanSubjects: ["barbell rack"],
      pairId: null,
      excludeUrls: [],
      recentImageUrls: [],
      minImages: 3,
      maxImages: 4,
    });

    expect(result.images.length).toBeGreaterThanOrEqual(3);
    // THE assertion: measure the pick set on the actual signatures —
    // at most ONE fork-family member among 4 picks (the family can
    // contribute its best member ONCE; a second lookalike never).
    const pickedSigs = result.images.map((img) => sigOf(jpegBytesOfDataUrl(img.url)));
    const forkSigs = [FORK_A, FORK_B, FORK_C, FORK_A2].map(sigOf);
    const forkPicks = pickedSigs.filter((p) =>
      forkSigs.some((f) => classifyVisualRelation(p, f) !== null),
    );
    expect(forkPicks.length).toBeLessThanOrEqual(1);
    // (the re-crop FORK_A2 is a near-duplicate of FORK_A — if both were
    // picked, forkPicks would already be 2. The ≤1 above IS the
    // no-re-crop contract.)
    // and the set as a whole is visually diverse (the honest metric).
    expect(
      visualDiversityScore(result.images.map((img, i) => ({ key: `p${i}`, signature: jpegBytesSig(img.url), url: img.url }))),
    ).toBeGreaterThanOrEqual(0.9);
  });

  function jpegBytesOfDataUrl(url: string): Uint8Array {
    const b64 = url.slice(url.indexOf(",") + 1);
    return new Uint8Array(Buffer.from(b64, "base64"));
  }
  function jpegBytesSig(url: string): VisualSignature {
    return sigOf(jpegBytesOfDataUrl(url));
  }
});
