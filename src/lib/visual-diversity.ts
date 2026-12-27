/**
 * src/lib/visual-diversity.ts — TRUE-VISUAL-DIVERSITY-ENGINE (2026-12-27)
 * ─────────────────────────────────────────────────────────────────────────
 * OWNER ORDER (TRUE-VISUAL-DIVERSITY task): «النظام رفع عدد الصور الفريدة
 * تقنيًا لكنه لم يحقق التنوع البصري المطلوب — ما زالت الصور تتكرر في
 * الأشخاص والموديلات والمشاهد والزوايا حتى عندما تختلف الروابط».
 *
 * THE MEASURED PRODUCTION FAILURE (live audit 2026-12-27, alkemos.com,
 * 165 articles / 154 unique stock images, multi-signature clustering):
 *   • 154/155 images = PEXELS (99.4% single-source imagery; Unsplash and
 *     Pixabay were configured but effectively NEVER queried — the
 *     top-up ladder only calls them when Pexels returns < 12 results,
 *     which never happens for fitness queries).
 *   • 14 VISUAL FAMILIES covering 37 images that look like each other
 *     across UNRELATED articles — worst: 4 near-identical "fork wrapped
 *     in a blue measuring tape" covers on 4 unrelated articles, ~5
 *     "letter-tile flat-lay" formula covers, and consecutive Pexels
 *     photo IDs (31144004/31144008/31144010 · 5910759/5910773 ·
 *     13013765/13013768) landing on different articles = the SAME
 *     photographer's SAME shooting session (same model, gear, styling,
 *     palette) — URL-unique but visually identical to the visitor.
 *
 * WHAT THIS MODULE ADDS on top of the existing dHash near-duplicate
 * check (which only catches the SAME photo re-cropped — Hamming < 10):
 *
 *   1. MULTI-SIGNATURE FINGERPRINT — dHash (local gradient) + aHash
 *      (global brightness structure) + pHash (32×32 DCT low-freq —
 *      robust to crop/angle changes) + a 64-bin RGB color histogram
 *      (palette). Same person/scene/session keeps a close pHash AND a
 *      close palette even when dHash is far — that is exactly the
 *      "same scene, different angle/URL" class the owner measured.
 *      100% local computation on the already-required jpeg-js decode
 *      (no new dependency, no AI service, no paid API — the cost is
 *      the same 96px thumbnail download the dHash path already pays).
 *
 *   2. FAMILY RELATION — a pair classifier over the signatures with
 *      thresholds VALIDATED against the live production clusters:
 *      near-dup (same photo) / family (same person, session, scene or
 *      visual formula across angles and URLs) / unrelated.
 *
 *   3. SAME-SESSION DETECTION — the free-stock strongest proxy for
 *      "same model, same shoot": photo IDs from the same source with
 *      NUMERICALLY ADJACENT ids (same photographer upload batch) plus
 *      the same creator. NO facial recognition, NO biometric identity
 *      processing (owner law: no personal-identity recognition) — only
 *      public stock-API metadata (photo id + photographer credit).
 *
 *   4. AVERAGE-LINKAGE CLUSTERING — groups the whole asset corpus
 *      into visual families WITHOUT single-linkage chaining (a
 *      merge requires EVERY cross pair to be family-related), used
 *      by the remediation channel and the diversity tests.
 *
 * This module is PURE (no fetch, no DB) so it stays trivially
 * testable; the fetch/download side stays in blog-image-discovery.ts
 * and the registry stays in image-asset-system.ts — the owner's
 * «نظام مركزي واحد» law is untouched.
 */

/* ─────────────────────────────────────────────────────────────────
 * 1) The multi-signature fingerprint
 * ───────────────────────────────────────────────────────────────── */

/** The full visual fingerprint of one image (all 64-char binary except
 *  colorSig — the 64-bin RGB histogram as a compact hex string). */
export type VisualSignature = {
  /** 64-bit difference hash — catches the same photo re-cropped. */
  dhash: string;
  /** 64-bit average hash — coarse global brightness layout. */
  ahash: string;
  /** 64-bit DCT perceptual hash — robust to crop/angle, the backbone
   *  of same-scene/same-session detection. */
  phash: string;
  /** 64-bin RGB color histogram (4×4×4), hex-encoded counts. */
  colorSig: string;
};

/** Hamming distance between two equal-length binary strings. */
export function signatureHamming(
  a: string | null | undefined,
  b: string | null | undefined,
): number {
  if (!a || !b || a.length !== b.length) return Number.POSITIVE_INFINITY;
  let d = 0;
  for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) d += 1;
  return d;
}

/** Box-sample a decoded RGBA buffer into a GW×GH grayscale matrix. */
function grayscaleMatrix(
  data: Uint8Array,
  width: number,
  height: number,
  GW: number,
  GH: number,
): number[][] {
  const gray = new Float64Array(width * height);
  for (let i = 0, p = 0; p < gray.length; i += 4, p += 1) {
    gray[p] = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
  }
  const out: number[][] = [];
  for (let gy = 0; gy < GH; gy += 1) {
    const y0 = Math.floor((gy * height) / GH);
    const y1 = Math.max(y0 + 1, Math.floor(((gy + 1) * height) / GH));
    const row: number[] = [];
    for (let gx = 0; gx < GW; gx += 1) {
      const x0 = Math.floor((gx * width) / GW);
      const x1 = Math.max(x0 + 1, Math.floor(((gx + 1) * width) / GW));
      let sum = 0;
      let n = 0;
      for (let y = y0; y < y1 && y < height; y += 1) {
        for (let x = x0; x < x1 && x < width; x += 1) {
          sum += gray[y * width + x];
          n += 1;
        }
      }
      row.push(n > 0 ? sum / n : 0);
    }
    out.push(row);
  }
  return out;
}

/** bits → 64-char binary string. */
function bitsToBinary(bits: number[]): string {
  return bits.map((b) => (b ? "1" : "0")).join("");
}

/**
 * Compute the full multi-signature from decoded RGBA pixels.
 * Returns null when the image is too small to fingerprint honestly.
 */
export function computeVisualSignature(
  data: Uint8Array,
  width: number,
  height: number,
): VisualSignature | null {
  if (!data || width < 32 || height < 32) return null;
  try {
    // dHash — 9×8 grayscale, horizontal gradient (the existing law).
    const d = grayscaleMatrix(data, width, height, 9, 8);
    const dbits: number[] = [];
    for (let y = 0; y < 8; y += 1) {
      for (let x = 0; x < 8; x += 1) dbits.push(d[y][x] < d[y][x + 1] ? 1 : 0);
    }
    // aHash — 8×8 global average threshold.
    const a = grayscaleMatrix(data, width, height, 8, 8);
    let aMean = 0;
    for (const row of a) for (const v of row) aMean += v;
    aMean /= 64;
    const abits: number[] = [];
    for (let y = 0; y < 8; y += 1) for (let x = 0; x < 8; x += 1) abits.push(a[y][x] > aMean ? 1 : 0);
    // pHash — 32×32 DCT (type-II, orthonormal basis), keep the 8×8
    // low-frequency block, threshold at the median of AC coefficients.
    const G = 32;
    const g32 = grayscaleMatrix(data, width, height, G, G);
    const cos = new Float64Array(G * G);
    for (let k = 0; k < G; k += 1) {
      for (let n = 0; n < G; n += 1) {
        cos[k * G + n] =
          Math.cos((Math.PI * (2 * n + 1) * k) / (2 * G)) * (k === 0 ? 1 / Math.SQRT2 : 1);
      }
    }
    // 2-D DCT via two 1-D passes: rows then columns.
    const mid = new Float64Array(G * G);
    for (let y = 0; y < G; y += 1) {
      for (let u = 0; u < G; u += 1) {
        let s = 0;
        for (let n = 0; n < G; n += 1) s += cos[u * G + n] * g32[y][n];
        mid[y * G + u] = s;
      }
    }
    const dct2 = new Float64Array(G * G);
    for (let x = 0; x < G; x += 1) {
      for (let v = 0; v < G; v += 1) {
        let s = 0;
        for (let n = 0; n < G; n += 1) s += cos[v * G + n] * mid[n * G + x];
        dct2[v * G + x] = s;
      }
    }
    const low: number[] = [];
    for (let u = 0; u < 8; u += 1) for (let v = 0; v < 8; v += 1) low.push(dct2[u * G + v]);
    // Median over the 7×7 AC sub-block (first row AND first column
    // excluded) — the exact basis the production-validated thresholds
    // were calibrated on (the 2026-12-27 live audit); a median over the
    // full-minus-DC block shifts the bit pattern and hides the
    // same-session/same-scene families.
    const ac: number[] = [];
    for (let u = 1; u < 8; u += 1) for (let v = 1; v < 8; v += 1) ac.push(dct2[u * G + v]);
    ac.sort((x, y) => x - y);
    const med = ac[Math.floor(ac.length / 2)];
    const pbits = low.map((x) => (x > med ? 1 : 0));
    // color histogram — 4×4×4 = 64 bins over the RGB cube.
    const hist = new Float64Array(64);
    const step = Math.max(1, Math.floor(Math.min(width, height) / 32));
    let counted = 0;
    for (let y = 0; y < height; y += step) {
      for (let x = 0; x < width; x += step) {
        const i = (y * width + x) * 4;
        const r = Math.min(3, Math.floor((data[i] / 256) * 4));
        const gg = Math.min(3, Math.floor((data[i + 1] / 256) * 4));
        const b = Math.min(3, Math.floor((data[i + 2] / 256) * 4));
        hist[r * 16 + gg * 4 + b] += 1;
        counted += 1;
      }
    }
    // hex-encode counts scaled to 0..255 per bin (compact, comparable).
    let colorSig = "";
    for (let i = 0; i < 64; i += 1) {
      const v = counted > 0 ? Math.round((hist[i] / counted) * 255) : 0;
      colorSig += v.toString(16).padStart(2, "0");
    }
    return {
      dhash: bitsToBinary(dbits),
      ahash: bitsToBinary(abits),
      phash: bitsToBinary(pbits),
      colorSig,
    };
  } catch {
    return null;
  }
}

/** Decode a colorSig hex string into 64 normalized bin weights (0..1). */
export function colorSigToBins(colorSig: string): Float64Array | null {
  if (!colorSig || colorSig.length !== 128 || !/^[0-9a-f]+$/i.test(colorSig)) return null;
  const out = new Float64Array(64);
  let total = 0;
  for (let i = 0; i < 64; i += 1) {
    out[i] = parseInt(colorSig.slice(i * 2, i * 2 + 2), 16);
    total += out[i];
  }
  if (total <= 0) return null;
  for (let i = 0; i < 64; i += 1) out[i] /= total;
  return out;
}

/** Palette similarity = histogram intersection ∈ [0,1]. */
export function paletteIntersection(
  colorSigA: string | null | undefined,
  colorSigB: string | null | undefined,
): number {
  const a = colorSigToBins(colorSigA ?? "");
  const b = colorSigToBins(colorSigB ?? "");
  if (!a || !b) return 0;
  let s = 0;
  for (let i = 0; i < 64; i += 1) s += Math.min(a[i], b[i]);
  return s;
}

/* ─────────────────────────────────────────────────────────────────
 * 2) Family relation — the pair classifier
 * ───────────────────────────────────────────────────────────────── */

/** Relation verdict between two images' signatures. */
export type VisualRelation =
  | "near-duplicate" // the same photo (any crop/size) — always REJECT
  | "family" // same person / session / scene / formula — quota applies
  | "similar" // closer than average — soft diversity penalty
  | null; // unrelated

export const FAMILY_NEAR_DUP_BITS = 10; // dHash — same photo re-cropped
export const FAMILY_PHASH_STRICT = 10; // pHash — same scene, close crop
export const FAMILY_PHASH_LOOSE = 14; // pHash — same visual formula
export const FAMILY_PALETTE_STRICT = 0.62;
export const FAMILY_PALETTE_LOOSE = 0.72;
export const FAMILY_AHASH_BITS = 8;
/** TRUE-VISUAL-DIVERSITY formula arm — calibrated 2026-12-26 on the FULL
 *  live corpus (156 covers, 12,046 distinct pairs, 44 audit-verified
 *  family pairs): same-CONCEPT shots (fork+measuring-tape ×4, the
 *  white-studio stock formulas) are structurally DIFFERENT (dHash
 *  p50=30, pHash p50=30 across true family pairs — the structural
 *  arms cannot see them) but share the palette almost exactly
 *  (ci ≥ 0.93 on 0.1% of distinct pairs only). This arm is what makes
 *  the engine catch the class the owner actually reported. */
export const FAMILY_FORMULA_PALETTE = 0.93;
/** Soft "samey look" threshold (palette-only, penalty not quota):
 *  ≈ p99 of the distinct-pair distribution. */
export const SIMILAR_PALETTE = 0.85;

/**
 * Classify the relation of two images by multi-signature distance.
 * Thresholds validated against the live 2026-12-27 production clusters
 * (they separate the fork×4 / letter-tile / same-session groups from
 * the genuinely varied people-and-gym shots).
 */
export function classifyVisualRelation(
  a: VisualSignature | null | undefined,
  b: VisualSignature | null | undefined,
): VisualRelation {
  if (!a || !b) return null;
  const dh = signatureHamming(a.dhash, b.dhash);
  if (dh <= FAMILY_NEAR_DUP_BITS) return "near-duplicate";
  const ph = signatureHamming(a.phash, b.phash);
  const ah = signatureHamming(a.ahash, b.ahash);
  const ci = paletteIntersection(a.colorSig, b.colorSig);
  // structural arms — same scene/same crop family
  if (ph <= FAMILY_PHASH_STRICT && ci >= FAMILY_PALETTE_STRICT) return "family";
  if (ph <= FAMILY_PHASH_LOOSE && ci >= FAMILY_PALETTE_LOOSE) return "family";
  if (ah <= FAMILY_AHASH_BITS && ci >= 0.7) return "family";
  if (ph <= 12 && ci >= 0.8) return "family";
  // formula arm (calibrated on the live corpus) — same visual CONCEPT
  // across structurally different shots: the fork×4 / white-studio
  // formula class. Palette intersection alone, at 0.1% distinct-pair
  // false-positive rate.
  if (ci >= FAMILY_FORMULA_PALETTE) return "family";
  // soft "samey look" — a penalty signal, never a quota rejection
  if (ci >= SIMILAR_PALETTE) return "similar";
  if (ph <= FAMILY_PHASH_STRICT + 6 && ci >= FAMILY_PALETTE_LOOSE) return "similar";
  return null;
}

/* ─────────────────────────────────────────────────────────────────
 * 3) Same-session detection (metadata proxy — NO identity recognition)
 * ───────────────────────────────────────────────────────────────── */

/** Extract the stock photo numeric id from a canonical stock URL. */
export function stockPhotoId(url: string): number | null {
  const m = String(url || "").match(/pexels-photo-(\d+)/i);
  if (m) return Number(m[1]);
  const u = String(url || "").match(/photo-(\d+)-[0-9a-f]+/i);
  if (u) return Number(u[1]);
  return null;
}

/** Extract the creator name from a stock credit line. */
export function extractCreator(credit: string | null | undefined): string | null {
  if (!credit) return null;
  const m = String(credit).match(/^Photo by (.+?) on (Pexels|Unsplash|Pixabay)$/i);
  return m ? m[1].trim().toLowerCase() : null;
}

/** Consecutive-id window on the same stock host = one upload batch. */
export const SAME_SESSION_ID_WINDOW = 50;

/**
 * SAME-SESSION GUARD: two photos from the same source, by the SAME
 * creator, with numerically adjacent ids — the free-stock proxy for
 * "same model, same shoot" (measured: 31144004/08/10, 5910759/73,
 * 13013765/68 all landed on different articles). Uses public stock
 * metadata only — never face/embedding identity processing.
 */
export function isSameSession(
  a: { url?: string | null; creator?: string | null },
  b: { url?: string | null; creator?: string | null },
): boolean {
  if (!a.url || !b.url) return false;
  const idA = stockPhotoId(a.url);
  const idB = stockPhotoId(b.url);
  if (idA === null || idB === null) return false;
  if (Math.abs(idA - idB) > SAME_SESSION_ID_WINDOW) return false;
  const cA = a.creator ?? null;
  const cB = b.creator ?? null;
  if (!cA || !cB) return false;
  return cA === cB;
}

/* ─────────────────────────────────────────────────────────────────
 * 4) Average-linkage family clustering (no single-link chaining)
 * ───────────────────────────────────────────────────────────────── */

export type ClusterableAsset = {
  key: string;
  signature: VisualSignature | null;
  /** extra same-session evidence (photo url + creator). */
  url?: string;
  creator?: string | null;
};

/**
 * Cluster assets into VISUAL FAMILIES: repeatedly merge the pair of
 * clusters with the best average pairwise relation score, but a merge
 * is vetoed when ANY cross pair is unrelated (no chaining). Mirrors the
 * average-linkage refinement that produced the honest 14-family audit
 * (the naive union-find had chained 37 images into one mega-cluster).
 */
export function clusterVisualFamilies(assets: ClusterableAsset[]): string[][] {
  const scored = assets.filter((a) => a.signature);
  const n = scored.length;
  if (n === 0) return [];
  const relationScore = (i: number, j: number): number => {
    const rel = classifyVisualRelation(scored[i].signature, scored[j].signature);
    if (rel === "near-duplicate") return 1;
    if (rel === "family") return 0.7;
    if (rel === "similar") return 0.4;
    if (isSameSession(scored[i], scored[j])) return 0.7;
    return -1; // unrelated → merge veto
  };
  let clusters: number[][] = scored.map((_, i) => [i]);
  let merged = true;
  while (merged) {
    merged = false;
    let best: { s: number; a: number; b: number } | null = null;
    for (let x = 0; x < clusters.length; x += 1) {
      for (let y = x + 1; y < clusters.length; y += 1) {
        let sum = 0;
        let veto = false;
        for (const i of clusters[x]) {
          for (const j of clusters[y]) {
            const s = relationScore(i, j);
            if (s < 0) {
              veto = true;
              break;
            }
            sum += s;
          }
          if (veto) break;
        }
        if (veto) continue;
        const avg = sum / (clusters[x].length * clusters[y].length);
        if (avg > 0 && (!best || avg > best.s)) best = { s: avg, a: x, b: y };
      }
    }
    if (best) {
      clusters[best.a] = clusters[best.a].concat(clusters[best.b]);
      clusters = clusters.filter((_, idx) => idx !== best!.b);
      merged = true;
    }
  }
  return clusters
    .filter((c) => c.length >= 2)
    .map((c) => c.map((i) => scored[i].key).sort());
}

/* ─────────────────────────────────────────────────────────────────
 * 5) Diversity metrics — measure VARIETY, not URL uniqueness
 * ───────────────────────────────────────────────────────────────── */

/**
 * TRUE DIVERSITY SCORE of a set of picked images (0..1): the share of
 * pick-pairs that are UNRELATED. 1 = every pair visually distinct
 * (what the owner asked the visitor to see); 0 = everything from one
 * visual family. This is what the tests and the audit report measure —
 * NOT the count of distinct URLs (the previous system's vanity metric).
 */
export function visualDiversityScore(
  picks: Array<{ key: string; signature: VisualSignature | null; url?: string; creator?: string | null }>,
): number {
  if (picks.length < 2) return 1;
  let unrelated = 0;
  let total = 0;
  for (let i = 0; i < picks.length; i += 1) {
    for (let j = i + 1; j < picks.length; j += 1) {
      const rel = classifyVisualRelation(picks[i].signature, picks[j].signature);
      if (rel === "near-duplicate" || rel === "family") {
        // related pair
      } else if (isSameSession(picks[i], picks[j])) {
        // session pair
      } else {
        unrelated += 1;
      }
      total += 1;
    }
  }
  return total === 0 ? 1 : unrelated / total;
}

/**
 * FAMILY COLLISION RATE against a corpus of already-used images: how
 * many of the picks land inside a visual family the corpus already
 * used (the cross-article repetition the owner sees). 0 is the goal
 * for NEW articles.
 */
export function familyCollisionRate(
  picks: Array<{ key: string; signature: VisualSignature | null; url?: string; creator?: string | null }>,
  usedCorpus: Array<{ key: string; signature: VisualSignature | null; url?: string; creator?: string | null }>,
): number {
  if (picks.length === 0) return 0;
  let collisions = 0;
  for (const p of picks) {
    const hit = usedCorpus.some(
      (u) =>
        u.key !== p.key &&
        (classifyVisualRelation(p.signature, u.signature) !== null ||
          (p.url && u.url && isSameSession(p, u))),
    );
    if (hit) collisions += 1;
  }
  return collisions / picks.length;
}

/* ─────────────────────────────────────────────────────────────────
 * 6) NEAR-DUP-FLUX guard (2026-12-28) — the replacement-pick verdict
 * ─────────────────────────────────────────────────────────────────
 *
 * THE MEASURED FLUCTUATION (owner order 2026-12-28 «الإغلاق الشامل
 * للمتبقي من نظام الصور»): the remediation channel's Phase C wrote
 * ONE row 6 times across 5 runs, and the closing audit kept measuring
 * near-dup=1 (two supplement covers byte-identical under two different
 * Pixabay /get/ signed URLs — MD5-identical, dHash hamming 0). Root
 * cause, proven from the live run logs: a fingerprint fetch that
 * stumbles returns null and the OLD pick logic let null-signature
 * candidates pass STRUCTURALLY (`nearDup = h ? … : false`, and the
 * memory loop skipped itself when the candidate side was null) — a
 * pick that cannot be verified distinct is not a safe pick, so the
 * next run detected the family it created and re-repaired again, and
 * again. THE LAW THIS GUARD PINS: a replacement pick must be
 * VERIFIABLE (signature computed) and VERIFIED distinct — near-dup of
 * any known hash (the byte-identical re-pick class, URL-blind by
 * design on signed Pixabay links), not visually related (near-dup /
 * family — optionally similar) to any live-memory signature, and not
 * a same-session neighbour. null signature ⇒ NOT safe — honest skip.
 */
export type VisualGuardEvidence = {
  /** dHash strings of every known/used image (nulls tolerated). */
  knownHashes?: Array<string | null | undefined>;
  /** Successful multi-signatures of the live/repair visual memory. */
  signatures?: VisualSignature[];
  /** Memory assets for the same-session guard (url + creator). */
  assets?: Array<{ url?: string | null; creator?: string | null }>;
};

/** A replacement pick is acceptable ONLY when every visual check can
 *  run AND passes. Unverifiable (null signature) is NOT acceptable. */
export function isVisuallySafeReplacement(
  sig: VisualSignature | null | undefined,
  url: string,
  evidence: VisualGuardEvidence,
  opts?: { creator?: string | null; includeSimilar?: boolean },
): boolean {
  if (!sig) return false; // unverifiable ≠ safe — the fluctuation hole
  const hashes = evidence.knownHashes ?? [];
  if (
    hashes.some((k) => signatureHamming(sig.dhash, k ?? null) <= FAMILY_NEAR_DUP_BITS)
  ) {
    return false; // near-duplicate of a known image (same photo, any URL)
  }
  for (const m of evidence.signatures ?? []) {
    const rel = classifyVisualRelation(sig, m);
    if (rel === "near-duplicate" || rel === "family") return false;
    if (opts?.includeSimilar && rel === "similar") return false;
  }
  const assets = (evidence.assets ?? []).filter((a) => a && a.url);
  // creators are compared on the extractCreator law (lowercased) — a
  // raw-side "Beyzaa" vs a registry-side "beyzaa" is the same person.
  const candCreator = (opts?.creator ?? null)?.trim().toLowerCase() || null;
  if (
    assets.some((a) =>
      isSameSession(
        { url: a.url ?? null, creator: a.creator ?? null },
        { url, creator: candCreator },
      ),
    )
  ) {
    return false; // same-session neighbour (adjacent id, same creator)
  }
  return true;
}
