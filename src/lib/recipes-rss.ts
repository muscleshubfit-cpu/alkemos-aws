import { listRecipesForFeed, type RecipeFeedItem } from "@/lib/recipes-server";
import { resolveFeedImageMeta, mimeFromImageUrl, type FeedImageMeta } from "@/lib/rss-images";
import { buildPlatformAssets } from "@/lib/image-asset-system";

/**
 * RECIPES RSS (HEALTHY-RECIPES-PLATFORM plan §9.1 / decision ق7 — a
 * separate feed per language, the blog rss.ts precedent).
 *
 * KEPT SEPARATE from src/lib/rss.ts on purpose: the blog feed builder
 * hardcodes /blog/ item links and blog-only channel fields; the recipes
 * family owns its own tiny builder with the same escaping discipline.
 */

export const RECIPES_RSS_SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ||
  process.env.NEXT_PUBLIC_APP_URL ||
  "https://alkemos.com";

const MAX_ITEMS = 50;

function esc(s: string): string {
  return s
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function item(
  post: RecipeFeedItem,
  lang: "en" | "ar",
  image?: { url: string } & FeedImageMeta,
): string {
  const base = RECIPES_RSS_SITE_URL;
  const link = `${base}${lang === "ar" ? "/ar" : ""}/recipes/${post.slug}`;
  const pubDate = post.published_at ? new Date(post.published_at).toUTCString() : null;
  // SECTION-RSS (2026-12-26): the item's REAL share image (the page's own
  // og:image = recipes.image_url) in BOTH RSS 2.0 <enclosure> and MRSS
  // <media:content> — the two tags Pinterest auto-publish reads first.
  // Additive only: title/link/guid/description/pubDate stay byte-identical
  // to the pre-image feed; an item without an image degrades honestly to
  // the exact old shape. length/width/height are measured (CDN HEAD probe
  // or URL crop params) — never fabricated.
  const imageTags = image
    ? `      <enclosure url="${esc(image.url)}" type="${esc(image.type)}"${image.length ? ` length="${image.length}"` : ""} />
      <media:content url="${esc(image.url)}" type="${esc(image.type)}" medium="image"${image.width ? ` width="${image.width}"` : ""}${image.height ? ` height="${image.height}"` : ""} />`
    : "";
  return `    <item>
      <title>${esc(post.title)}</title>
      <link>${esc(link)}</link>
      <guid isPermaLink="true">${esc(link)}</guid>
      <description>${esc(post.excerpt)}</description>
${imageTags ? `${imageTags}\n` : ""}      ${pubDate ? `<pubDate>${pubDate}</pubDate>` : ""}
    </item>`;
}

export async function buildRecipesRss(channel: {
  title: string;
  link: string;
  description: string;
  language: "en" | "ar";
  selfUrl: string;
}): Promise<string> {
  const posts = await listRecipesForFeed(channel.language, MAX_ITEMS);
  // UNIFIED-IMAGE-ASSET-SYSTEM (0151): the feed carries the page's REAL
  // og:image — which the recipe detail pages now declare as the official
  // 1200×630 JPEG derivative (the SAME unified spec the blog declares).
  // The raw 1200×627 CDN default retired with the unified og spec.
  for (const p of posts) {
    if (p.imageUrl) p.imageUrl = buildPlatformAssets(p.imageUrl).og_facebook;
  }
  // Resolve every distinct share image once (CDN probes are cached +
  // fail-soft), then render. No image → the exact pre-image item shape.
  const imageUrls = [...new Set(posts.map((p) => p.imageUrl).filter((u): u is string => !!u))];
  const metaByUrl = new Map<string, FeedImageMeta>();
  await Promise.all(
    imageUrls.map(async (u) => {
      try {
        metaByUrl.set(u, await resolveFeedImageMeta(u, RECIPES_RSS_SITE_URL));
      } catch {
        metaByUrl.set(u, { type: mimeFromImageUrl(u) });
      }
    }),
  );
  const items = posts
    .map((p) => {
      const image = p.imageUrl ? { url: p.imageUrl, ...(metaByUrl.get(p.imageUrl) ?? { type: mimeFromImageUrl(p.imageUrl) }) } : undefined;
      return item(p, channel.language, image);
    })
    .join("\n");
  const lastBuild =
    posts.find((p) => p.published_at)?.published_at ?? null;
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>${esc(channel.title)}</title>
    <link>${esc(channel.link)}</link>
    <description>${esc(channel.description)}</description>
    <language>${channel.language === "ar" ? "ar-eg" : "en-us"}</language>
    ${lastBuild ? `<lastBuildDate>${new Date(lastBuild).toUTCString()}</lastBuildDate>` : ""}
    <atom:link href="${esc(channel.selfUrl)}" rel="self" type="application/rss+xml" />
    <generator>Alkemos (Next.js)</generator>
${items}
  </channel>
</rss>`;
}
