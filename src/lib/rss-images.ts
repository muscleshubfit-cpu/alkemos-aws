import fs from "node:fs";
import path from "node:path";

/**
 * SECTION RSS FEEDS — shared image-metadata resolution (2026-12-26).
 *
 * WHY: the section feeds (recipes / exercises / foods) carry each item's
 * REAL share image (the page's own og:image — never an invented or
 * placeholder file) in BOTH the RSS 2.0 <enclosure> and the MRSS
 * <media:content> tags, the two tags Pinterest's auto-publish and every
 * media-aware reader read first. The RSS 2.0 spec wants an enclosure to
 * carry url + type + length — so:
 *
 *   - SELF-HOSTED images (/images/…): the byte length is MEASURED from
 *     public/ on disk (real, never invented) and the MIME type derives
 *     from the file extension.
 *   - EXTERNAL images (recipes ride the Pexels/Unsplash/Pixabay CDN):
 *     a bounded HEAD probe (4s timeout, 1h module cache, fail-soft)
 *     supplies the served content-length/content-type when the CDN
 *     answers. Any failure degrades honestly to url+type only — the
 *     blog-feed precedent (src/lib/rss.ts) — never a fabricated number.
 *   - width/height come from the URL's own crop params (w=/h=) when
 *     present, e.g. Pexels ?fit=crop&h=627&w=1200 → 1200×627.
 */

export type FeedImageMeta = {
  /** MIME type (always present — extension-derived, probe-refined). */
  type: string;
  /** REAL byte size — measured from disk or the CDN response, never invented. */
  length?: number;
  width?: number;
  height?: number;
};

const PROBE_TTL_MS = 3_600_000; // one ISR window
const PROBE_TIMEOUT_MS = 4_000;

const probeCache = new Map<string, { at: number; meta: FeedImageMeta | null }>();
const diskCache = new Map<string, number | null>();

/** Extension-derived MIME (jpg/jpeg CDN links without an extension default to image/jpeg). */
export function mimeFromImageUrl(url: string): string {
  const clean = url.split("?")[0].split("#")[0].toLowerCase();
  if (clean.endsWith(".png")) return "image/png";
  if (clean.endsWith(".webp")) return "image/webp";
  if (clean.endsWith(".gif")) return "image/gif";
  if (clean.endsWith(".avif")) return "image/avif";
  return "image/jpeg";
}

/** Real crop dimensions carried by the URL itself (w=/width=, h=/height=), else null. */
export function dimsFromUrl(url: string): { width: number; height: number } | null {
  try {
    const u = new URL(url);
    const w = Number(u.searchParams.get("w") ?? u.searchParams.get("width") ?? NaN);
    const h = Number(u.searchParams.get("h") ?? u.searchParams.get("height") ?? NaN);
    if (Number.isFinite(w) && Number.isFinite(h) && w > 0 && h > 0 && w < 20000 && h < 20000) {
      return { width: Math.round(w), height: Math.round(h) };
    }
  } catch {
    /* not a parseable URL — nothing to read */
  }
  return null;
}

/**
 * A same-site (or root-relative) /images/… path, else null.
 * `https://alkemos.com/images/x.webp?v=4` → `/images/x.webp`
 */
export function selfHostedImagePath(url: string, siteUrl: string): string | null {
  let p: string | null = null;
  if (url.startsWith("/")) {
    p = url;
  } else {
    try {
      const u = new URL(url);
      const site = new URL(siteUrl);
      if (u.origin === site.origin) p = u.pathname;
    } catch {
      return null;
    }
  }
  if (!p || !p.startsWith("/images/")) return null;
  return p;
}

/** Measured on-disk size of a public/ asset (module-cached), else null. */
export function selfHostedImageBytes(imagePath: string): number | null {
  if (diskCache.has(imagePath)) return diskCache.get(imagePath) ?? null;
  let size: number | null = null;
  try {
    size = fs.statSync(path.join(process.cwd(), "public", imagePath)).size;
  } catch {
    size = null; // honest absence — never a guessed number
  }
  diskCache.set(imagePath, size);
  return size;
}

/** Bounded HEAD probe of a remote image (fail-soft, 1h cache). */
async function probeRemoteImage(url: string): Promise<FeedImageMeta | null> {
  const hit = probeCache.get(url);
  if (hit && Date.now() - hit.at < PROBE_TTL_MS) return hit.meta;
  let meta: FeedImageMeta | null = null;
  try {
    const res = await fetch(url, {
      method: "HEAD",
      signal: AbortSignal.timeout(PROBE_TIMEOUT_MS),
    });
    if (res.ok) {
      const type = res.headers.get("content-type")?.split(";")[0]?.trim() ?? "";
      const len = Number(res.headers.get("content-length"));
      meta = {
        type: type.startsWith("image/") ? type : mimeFromImageUrl(url),
        ...(Number.isFinite(len) && len > 0 ? { length: len } : {}),
      };
    }
  } catch {
    meta = null; // CDN hiccup, offline build box — degrade to url+type
  }
  probeCache.set(url, { at: Date.now(), meta });
  return meta;
}

/** Resolve url → {type, length?, width?, height?} for a feed image. */
export async function resolveFeedImageMeta(url: string, siteUrl: string): Promise<FeedImageMeta> {
  const dims = dimsFromUrl(url);
  const base: FeedImageMeta = { type: mimeFromImageUrl(url), ...(dims ?? {}) };

  const selfPath = selfHostedImagePath(url, siteUrl);
  if (selfPath) {
    const bytes = selfHostedImageBytes(selfPath);
    return bytes ? { ...base, length: bytes } : base;
  }

  const remote = await probeRemoteImage(url);
  if (!remote) return base;
  return {
    ...base,
    type: remote.type,
    ...(remote.length ? { length: remote.length } : {}),
  };
}
