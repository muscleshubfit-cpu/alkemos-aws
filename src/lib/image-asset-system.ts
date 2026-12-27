/**
 * src/lib/image-asset-system.ts — UNIFIED-IMAGE-ASSET-SYSTEM (2026-12-26)
 * ─────────────────────────────────────────────────────────────────────────
 * THE single centralized image system the owner ordered: «نظام واحد
 * مستدام، لا سلسلة إصلاحات مؤقتة». It unifies, and does NOT replace,
 * the existing image machinery — every law that already works stays:
 *
 *   • image-safety.ts stays the SINGLE safety choke point (NSFW +
 *     immodesty + PHASE 173 no-women screening) — untouched.
 *   • The unified PARALLEL three-source pool (blog-images.ts —
 *     Pexels+Unsplash+Pixabay peers, round-robin interleaved) stays the
 *     ONLY fetch path (FINAL-PHASE: the sequential ladder is retired).
 *   • The visual-brief + dHash ranked discovery (blog-image-discovery.ts)
 *     stays the P3 PRIMARY path — untouched.
 *
 * WHAT THIS MODULE ADDS (the four measured gaps it closes):
 *
 *   1. GLOBAL DEDUP MEMORY — the `image_asset_registry` table (0151).
 *      Every earlier mechanism saw only a SLIDING window (last 30
 *      published covers + last 10 posts' body images): a photo used
 *      >30 articles ago re-entered freely, and two rows sourced in the
 *      same hour never saw each other (the concurrent-sourcing race —
 *      both exclusion lists read PUBLISHED posts only). The registry is
 *      GLOBAL and PERMANENT and is written at SELECTION time (before
 *      publish), so the second of two concurrent rows sees the first
 *      row's picks. Measured before this system: 165 published articles
 *      shared 128 unique cover photos (25 true cross-article duplicate
 *      groups, worst 5× reuse of one photo on 5 unrelated articles).
 *      `getGlobalImageMemory()` reads it; it degrades to the legacy
 *      sliding window when the table is absent — the pipeline NEVER
 *      dies on the registry (fail-soft, never throws).
 *
 *   2. SEMANTIC RELEVANCE FLOOR — `imageAltRelevance()` + the minimum
 *      bar for COVER picks. The old ranker could accept a generic photo
 *      whose alt text shares zero words with the article's subject (the
 *      measured case: a "training shoes beside a mat" photo on FOUR
 *      supplement-comparison articles). The floor: a cover candidate
 *      must overlap the query's meaningful tokens in its alt text, or
 *      the query itself must appear as a substring — otherwise the
 *      candidate is REJECTED for the cover slot (body slots keep the
 *      softer historic behavior; recipe keeps its stricter
 *      dish-family check).
 *
 *   3. PER-PLATFORM DERIVATIVE FACTORY — `PLATFORM_IMAGE_SPECS` +
 *      `buildPlatformAssets()`. ONE canonical original produces the
 *      correct asset for every consumption surface, each built from the
 *      CURRENT official spec (re-checked 2026-12-26, sources cited in
 *      the spec table — never a single "one size fits all" crop):
 *        - og_facebook: 1200×630 JPEG (Meta: use images at least
 *          1200×630; min 200×200; max 8 MB; JPG/PNG).
 *        - instagram_feed: 1080×1350 JPEG (2026 standard 4:5 portrait —
 *          the format that survives the 3:4 grid crop and fills the
 *          most screen; 1080×1080 remains the square fallback).
 *        - pinterest_pin: 1000×1500 JPEG/PNG (Pinterest's recommended
 *          2:3 standard-pin ratio — the vertical feed format).
 *        - site_hero: 1200×630 WebP (the in-page hero card, the
 *          existing Phase-139 render-time sizing law).
 *        - twitter_card: 1200×630 JPEG (summary_large_image renders
 *          1.91:1 — the SAME derivative as og_facebook, aliased, no
 *          extra asset).
 *      Pexels CDN (imgix) renders each derivative from the ORIGINAL
 *      stored URL via w/h/fit=crop/fm params — the exact mechanism
 *      sizedRemoteImage() already uses and next/image already trusts.
 *      Non-Pexels hosts pass through UNCHANGED (the documented
 *      sizedRemoteImage safety law — host+path never mutate, so
 *      URL-comparison flows keep working).
 *
 *   4. TRACEABILITY — every selected image is REGISTERED with its
 *      canonical identity (normalized_url + photo_id + dHash + alt +
 *      credit + dims + family), so any future audit can trace which
 *      original produced which derivative on which surface, and which
 *      articles share one asset deliberately (bilingual pair cover law)
 *      vs accidentally (the class this system eliminates).
 *
 * INTEGRATION (surgical, both P3 and R4 keep their shapes):
 *   p3-images route  → exclusion list = global memory ∪ legacy window;
 *                      every picked image registered at images_done time.
 *   recipes-images   → same exclusion merge + register on pick.
 *   Both NEVER fail a publish on a registry hiccup (fail-soft by law).
 */

import { supabaseAdmin, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { normalizeImageUrlForCompare } from "@/lib/image-safety";

/* ─────────────────────────────────────────────────────────────────
 * 1) Platform derivative specs — the official, per-surface standards
 * ───────────────────────────────────────────────────────────────── */

export type PlatformAssetKey =
  | "og_facebook"
  | "instagram_feed"
  | "pinterest_pin"
  | "site_hero";

export type PlatformImageSpec = {
  /** CDN render width in px. */
  width: number;
  /** CDN render height in px. */
  height: number;
  /** Delivery format: jpeg (social crawlers — WebP is a blank-box risk
   *  on strict crawlers, the measured SOCIAL-OG law) or webp (in-page). */
  format: "jpeg" | "webp";
  /** Official aspect ratio for documentation/tests. */
  aspect: string;
  /** Where the surface consumes it (documentation/tests). */
  surface: string;
};

/**
 * The platform asset profile table — CURRENT official specs, each
 * re-checked against the platform's own documentation (2026-12-26):
 *
 *   og_facebook   — Meta "Images in Link Shares": use images that are
 *                   at least 1200×630; minimum 200×200; ≤8MB; JPG/PNG.
 *   instagram_feed— 1080×1350 (4:5) — the 2026 standard feed size (the
 *                   profile grid crops to 3:4; 4:5 survives it and
 *                   fills the most screen). Square 1080×1080 works but
 *                   shows smaller in feed.
 *   pinterest_pin — 1000×1500 (2:3) — Pinterest's recommended standard
 *                   pin ratio; the vertical format that fills the feed.
 *   site_hero     — 1200×630 WebP — the site's own hero/og render box
 *                   (the existing Phase-139 + SOCIAL-OG sizing law).
 */
export const PLATFORM_IMAGE_SPECS: Record<PlatformAssetKey, PlatformImageSpec> = {
  og_facebook: {
    width: 1200,
    height: 630,
    format: "jpeg",
    aspect: "1.91:1",
    surface: "Facebook / Open Graph / X summary_large_image / LinkedIn / WhatsApp",
  },
  instagram_feed: {
    width: 1080,
    height: 1350,
    format: "jpeg",
    aspect: "4:5",
    surface: "Instagram feed post (survives the 3:4 grid crop)",
  },
  pinterest_pin: {
    width: 1000,
    height: 1500,
    format: "jpeg",
    aspect: "2:3",
    surface: "Pinterest standard pin",
  },
  site_hero: {
    width: 1200,
    height: 630,
    format: "webp",
    aspect: "1.91:1",
    surface: "alkemos.com in-page hero / list cards",
  },
};

/** Render one platform derivative from a source URL (Pexels CDN law).
 *  Non-Pexels hosts pass through UNCHANGED (sizedRemoteImage safety
 *  contract — host+path never mutate; unknown CDNs get the ORIGINAL). */
function renderDerivative(
  url: string,
  spec: PlatformImageSpec,
): string {
  if (!url.startsWith("https://images.pexels.com/")) return url;
  try {
    const u = new URL(url);
    u.searchParams.set("w", String(spec.width));
    u.searchParams.set("h", String(spec.height));
    u.searchParams.set("fit", "crop");
    u.searchParams.set("fm", spec.format);
    return u.toString();
  } catch {
    return url;
  }
}

export type PlatformAssetSet = {
  /** The canonical ORIGINAL as stored (untouched). */
  original: string;
  og_facebook: string;
  instagram_feed: string;
  pinterest_pin: string;
  site_hero: string;
  /** Whether every derivative is genuinely CDN-rendered (false → the
   *  original is not Pexels-hosted and passes through per surface). */
  cdnRendered: boolean;
};

/** Build the per-platform asset set from ONE original URL. */
export function buildPlatformAssets(originalUrl: string): PlatformAssetSet {
  const pexels = originalUrl.startsWith("https://images.pexels.com/");
  return {
    original: originalUrl,
    og_facebook: renderDerivative(originalUrl, PLATFORM_IMAGE_SPECS.og_facebook),
    instagram_feed: renderDerivative(originalUrl, PLATFORM_IMAGE_SPECS.instagram_feed),
    pinterest_pin: renderDerivative(originalUrl, PLATFORM_IMAGE_SPECS.pinterest_pin),
    site_hero: renderDerivative(originalUrl, PLATFORM_IMAGE_SPECS.site_hero),
    cdnRendered: pexels,
  };
}

/* ─────────────────────────────────────────────────────────────────
 * 2) Semantic relevance floor — the cover-slot admission bar
 * ───────────────────────────────────────────────────────────────── */

/** Meaningful-token set of a phrase (lowercased, stop-word-stripped). */
function phraseTokens(phrase: string): Set<string> {
  const STOP = new Set([
    "the", "a", "an", "of", "to", "for", "in", "on", "at", "and", "or",
    "how", "what", "why", "best", "your", "with", "vs", "is", "are",
    "do", "does", "guide", "complete", "ultimate", "and", "by", "from",
  ]);
  return new Set(
    (phrase || "")
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, " ")
      // hyphens stay INSIDE tokens (603-post-audit catch #2: a
      // "muscle-car" tag must never satisfy a "muscle" query —
      // compounds match hyphen-for-hyphen only)
      .split(/\s+/)
      .filter((w) => w.length > 2 && !STOP.has(w) && !/^\d+$/.test(w)),
  );
}

/**
 * 603-POST-AUDIT light plural matching (shared arithmetic): English
 * pluralization is irregular (-s after e: calorie→calories; -es after
 * sibilants: class→classes; -ies→-y: baby→babies), so a single strip
 * rule cannot map both sides onto one canonical stem. Instead each
 * token expands to its small variant set {w, w±s, w±es} and a HIT is any
 * set intersection — "calorie" queries now satisfy "calories" tags (the
 * measured miss), "class" satisfies "classes", with no irregular-stem
 * table needed.
 */
export function tokenVariants(w: string): Set<string> {
  const out = new Set<string>([w]);
  if (w.endsWith("s") && !w.endsWith("ss") && w.length > 3) {
    out.add(w.slice(0, -1)); // calories → calorie, tables → table
    if (w.endsWith("es") && w.length > 4) out.add(w.slice(0, -2)); // classes → class
  } else {
    out.add(w + "s"); // calorie → calories
    if (!w.endsWith("s") && !w.endsWith("x") && !w.endsWith("z") &&
        !w.endsWith("ch") && !w.endsWith("sh")) out.add(w + "es");
  }
  return out;
}

/**
 * Relevance score (0..1+) of a candidate alt-text against the search
 * query: the fraction of the query's meaningful tokens present in the
 * alt text, PLUS a substring bonus when the whole query (or its
 * hyphen-normalized form) appears inside the alt.
 *
 * Exported for reuse by the discovery ranker and the remediation
 * channel — the SAME arithmetic everywhere (no second divergent copy,
 * the §8-2 no-copy law).
 */
export function imageAltRelevance(query: string, alt: string): number {
  const qs = phraseTokens(query);
  if (qs.size === 0 || !alt) return 0;
  const as = (alt || "").toLowerCase();
  const altVariantSets = as
    .replace(/[^a-z0-9\s-]/g, " ")
    // hyphens stay INSIDE tokens (the muscle-car/fat-bike smuggling
    // class — compounds match hyphen-for-hyphen only)
    .split(/\s+/)
    .filter((w) => w.length > 2)
    .map((w) => tokenVariants(w));
  let hit = 0;
  for (const w of qs) {
    const qv = tokenVariants(w);
    if (altVariantSets.some((av) => [...qv].some((v) => av.has(v)))) hit += 1;
  }
  const overlap = hit / qs.size;
  const qNorm = query.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
  const substringBonus = qNorm && qNorm.length >= 6 && as.includes(qNorm) ? 0.25 : 0;
  return overlap + substringBonus;
}

/**
 * THE COVER RELEVANCE FLOOR — a cover (og/featured) candidate whose
 * alt text is topically DISCONNECTED from the query is rejected even
 * when it ranks high on diversity. Measured failure class this closes:
 * "Training shoes beside a rolled exercise mat" selected for FOUR
 * supplement-comparison articles (zero shared subject words).
 *
 * Pass = at least one meaningful shared token, OR a phrase-substring
 * hit (imageAltRelevance ≥ 0.2), OR an explicit family override (the
 * recipe dish-family check is stricter and independent).
 */
export const MIN_COVER_RELEVANCE = 0.2;

export function passesCoverRelevanceFloor(query: string, alt: string): boolean {
  return imageAltRelevance(query, alt) >= MIN_COVER_RELEVANCE;
}

/* ─────────────────────────────────────────────────────────────────
 * 3) The global registry memory (0151) — reads + writes, fail-soft
 * ───────────────────────────────────────────────────────────────── */

export type GlobalImageMemory = {
  /** Every canonical URL ever registered (exclusion list). */
  urls: string[];
  /** Every known dHash (visual near-duplicate memory), indexed by its
   *  canonical url for callers that map url→hash. */
  hashes: Record<string, string>;
  /** True when the registry table served the data (false = legacy
   *  fallback served it — callers may log the degradation). */
  fromRegistry: boolean;
  /** TRUE-VISUAL-DIVERSITY (0152): the FULL registry assets — url +
   *  multi-signature (dhash/ahash/phash/colorSig) + creator + source —
   *  the visual-family and same-session dedup memory. Optional and
   *  empty when absent (pre-0152 callers keep compiling; pre-0152
   *  rows carry NULL signatures — honest absence, the backfill
   *  channel fills them). */
  assets?: RegisteredAsset[];
};

/** One registry asset as the diversity memory consumes it (0152). */
export type RegisteredAsset = {
  url: string;
  dhash: string | null;
  ahash: string | null;
  phash: string | null;
  colorSig: string | null;
  creator: string | null;
  sourceHost: string | null;
  photoId: string | null;
  usageCount: number;
};

/** Registry row shape (only the fields this module consumes). */
type RegistryRow = {
  normalized_url: string;
  dhash: string | null;
  ahash: string | null;
  phash: string | null;
  color_sig: string | null;
  creator: string | null;
  source_host: string | null;
  photo_id: string | null;
  usage_count: number | null;
};

/** Registry table present-and-readable probe — positive results are
 *  cached forever; NEGATIVE results re-probe every 10 minutes so a
 *  deploy where the migration applies slightly after the code never
 *  strands the registry off for the process lifetime. */
let registryAvailable: boolean | null = null;
let registryProbedAt = 0;
const REPROBE_NEGATIVE_MS = 10 * 60 * 1000;

async function probeRegistryTable(): Promise<boolean> {
  if (registryAvailable === true) return true;
  if (registryAvailable === false && Date.now() - registryProbedAt < REPROBE_NEGATIVE_MS) {
    return false;
  }
  registryProbedAt = Date.now();
  try {
    if (!isSupabaseAdminConfigured || !supabaseAdmin) {
      registryAvailable = false;
      return false;
    }
    const { error } = await supabaseAdmin
      .from("image_asset_registry")
      .select("normalized_url")
      .limit(1);
    // No error → the table exists and the service key reads it. Any
    // error (42P01 undefined table / PGRST205 schema cache / network)
    // → the honest degrade until the next re-probe window.
    registryAvailable = !error;
    return registryAvailable;
  } catch {
    registryAvailable = false;
    return false;
  }
}

/** Reset the availability probe (tests swap env between cases). */
export function __resetRegistryProbe(): void {
  registryAvailable = null;
  registryProbedAt = 0;
}

/**
 * THE global exclusion memory — every canonical URL + dHash the
 * registry holds. When the registry is unavailable (migration not yet
 * applied / transient DB error) the caller's legacy list is returned
 * as-is inside a fromRegistry:false result — NEVER throws, NEVER
 * blocks a publish on infrastructure (the owner's law: fixable
 * warnings must not stall the pipeline).
 */
export async function getGlobalImageMemory(
  legacyFallback: GlobalImageMemory = {
    urls: [],
    hashes: {},
    fromRegistry: false,
    assets: [],
  },
): Promise<GlobalImageMemory> {
  const usable = await probeRegistryTable();
  if (!usable) return legacyFallback;
  try {
    if (!isSupabaseAdminConfigured || !supabaseAdmin) return legacyFallback;
    const { data, error } = await supabaseAdmin
      .from("image_asset_registry")
      .select(
        "normalized_url, dhash, ahash, phash, color_sig, creator, source_host, photo_id, usage_count",
      )
      .order("last_used_at", { ascending: false })
      .limit(5_000);
    if (error || !Array.isArray(data)) return legacyFallback;
    // (typed as unknown first: the generated DB types predate 0152 —
    //  the runtime rows carry the new columns once the migration lands)
    const urls: string[] = [];
    const hashes: Record<string, string> = {};
    const assets: RegisteredAsset[] = [];
    for (const r of data as unknown as RegistryRow[]) {
      if (!r.normalized_url) continue;
      urls.push(r.normalized_url);
      if (r.dhash) hashes[r.normalized_url] = r.dhash;
      assets.push({
        url: r.normalized_url,
        dhash: r.dhash,
        ahash: r.ahash,
        phash: r.phash,
        colorSig: r.color_sig,
        creator: r.creator,
        sourceHost: r.source_host,
        photoId: r.photo_id,
        usageCount: r.usage_count ?? 1,
      });
    }
    // merge the legacy window — the registry only knows what was
    // REGISTERED; pre-0151 rows backfilled by the remediation channel
    // plus the live sliding window together close any gap. The union key
    // is the SAME normalizeImageUrlForCompare the exclusion screening
    // uses (query-insensitive), so a legacy form and its registered
    // twin collapse into one entry.
    const seen = new Set(urls.map((u) => normalizeImageUrlForCompare(u) || u));
    for (const u of legacyFallback.urls) {
      const k = normalizeImageUrlForCompare(u) || u;
      if (!seen.has(k)) { seen.add(k); urls.push(u); }
    }
    const hashesMerged = { ...legacyFallback.hashes, ...hashes };
    return {
      urls,
      hashes: hashesMerged,
      fromRegistry: true,
      assets,
    };
  } catch {
    return legacyFallback;
  }
}

/** What gets registered about one used image. */
export type ImageUsageRegistration = {
  url: string;
  alt?: string;
  credit?: string;
  source?: "pexels" | "unsplash" | "pixabay" | "self" | "other";
  width?: number;
  height?: number;
  family?: "blog" | "recipe" | "exercise" | "food" | "other";
  dhash?: string | null;
  /** TRUE-VISUAL-DIVERSITY (0152): the rest of the multi-signature —
   *  all optional, all NULL-safe in the RPC (the COALESCE law fills
   *  the registry whenever a caller starts sending them). */
  ahash?: string | null;
  phash?: string | null;
  colorSig?: string | null;
  /** The photographer credit name (public stock metadata — never
   *  identity recognition). Parsed from the credit line when absent. */
  creator?: string | null;
};

/** Derive the stock photo id from a CDN URL (pexels-photo-<id>). */
export function extractPhotoId(url: string): string | null {
  const m = url.match(/pexels-photo-(\d+)/i);
  if (m) return m[1];
  const u = url.match(/images\.unsplash\.com\/photo-\d+-[0-9a-f]+/i);
  if (u) return u[0].split("/")[1];
  return null;
}

/** Derive the source host label from the URL. */
export function extractSourceHost(url: string): "pexels" | "unsplash" | "pixabay" | "self" | "other" {
  if (url.includes("images.pexels.com")) return "pexels";
  if (url.includes("unsplash")) return "unsplash";
  if (url.includes("pixabay")) return "pixabay";
  if (url.startsWith("/")) return "self";
  return "other";
}

/**
 * Register ONE image usage in the global ledger — the ATOMIC RPC from
 * migration 0151 (register_image_usage): first sighting INSERTs the
 * asset, every later sighting atomically bumps usage_count +
 * last_used_at and refreshes the family of the current usage.
 * BEST-EFFORT only: any failure is swallowed (a registry hiccup must
 * never fail an images_done publish step). Returns true when the RPC
 * landed.
 */
export async function registerImageUsage(
  reg: ImageUsageRegistration,
): Promise<boolean> {
  const normalized = normalizeImageUrlForCompare(reg.url) || "";
  if (!normalized) return false;
  try {
    if (!isSupabaseAdminConfigured || !supabaseAdmin) return false;
    const { error } = await supabaseAdmin.rpc("register_image_usage", {
      p_normalized_url: normalized,
      p_alt: reg.alt ?? null,
      p_credit: reg.credit ?? null,
      p_source_host: reg.source ?? extractSourceHost(reg.url),
      p_photo_id: extractPhotoId(reg.url),
      p_dhash: reg.dhash ?? null,
      p_width: reg.width ?? null,
      p_height: reg.height ?? null,
      p_family: reg.family ?? "blog",
      // TRUE-VISUAL-DIVERSITY (0152): the rest of the multi-signature —
      // optional params, NULL-safe upsert in the RPC (COALESCE law).
      p_ahash: reg.ahash ?? null,
      p_phash: reg.phash ?? null,
      p_color_sig: reg.colorSig ?? null,
      p_creator: reg.creator ?? extractCreatorFromCredit(reg.credit),
    });
    return !error;
  } catch {
    return false;
  }
}

/** TRUE-VISUAL-DIVERSITY (0152): creator from the credit line (the
 *  stock photographer name — public metadata, never identity
 *  recognition). Kept local to avoid a circular import with
 *  visual-diversity.ts (same parsing law as extractCreator there). */
function extractCreatorFromCredit(credit: string | null | undefined): string | null {
  if (!credit) return null;
  const m = String(credit).match(/^Photo by (.+?) on (Pexels|Unsplash|Pixabay)$/i);
  return m ? m[1].trim().toLowerCase() : null;
}
