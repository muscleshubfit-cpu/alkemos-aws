import { FOODS } from "@/lib/foods";
import { resolveFeedImageMeta, type FeedImageMeta } from "@/lib/rss-images";
import { familyLastmod } from "@/lib/sitemap-lastmod";

/**
 * FOODS RSS (SECTION-RSS 2026-12-26 — the recipes-rss.ts precedent,
 * decision ق7: one dedicated feed per language).
 *
 * DATA SOURCE (the actual one — never invented): the SAME curated slice
 * the foods family advertises everywhere — `FOODS.filter(tags.length > 0)`
 * — the deterministic selection criterion of sitemap-foods.xml (the Phase
 * 141 crawl-budget law: the USDA long tail ships ENGLISH text as nameAr
 * and stays off every advertised surface; hand-curated rows carry real
 * Arabic names). The feed therefore mirrors the sitemap-advertised set
 * exactly: the same rows, the same slugs, both languages.
 *
 * Titles/descriptions reuse the food pages' OWN generateMetadata
 * constructions byte-for-byte; links point at the feed's own language tree
 * (the §12.19 P0-2 law); images are the pages' OWN og:image — the static
 * branded family card (1200×630 PNG) every /foods/[slug] and
 * /ar/foods/[slug] page declares (per-food photos do not exist in this
 * family; inventing them is forbidden).
 *
 * Per-item pubDate is deliberately OMITTED (frozen reference data has no
 * per-food publish dates); the channel's lastBuildDate rides the family's
 * truthful sitemap lastmod — familyLastmod("foods").
 */

export const FOODS_RSS_SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ||
  process.env.NEXT_PUBLIC_APP_URL ||
  "https://alkemos.com";

/** The branded family og card's measured geometry (1200×630 — the repo OG law). */
const OG_CARD_WIDTH = 1200;
const OG_CARD_HEIGHT = 630;

function esc(s: string): string {
  return s
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/** The page's own <title> base (generateMetadata, byte-faithful). */
function itemTitle(food: (typeof FOODS)[number], lang: "en" | "ar"): string {
  return lang === "ar"
    ? `${food.nameAr} — السعرات والماكروز لكل 100 جرام`
    : `${food.nameEn} — Calories, Macros & Nutrition per 100g`;
}

/** The page's own meta description (generateMetadata, byte-faithful). */
function itemDescription(food: (typeof FOODS)[number], lang: "en" | "ar"): string {
  if (lang === "ar") {
    return `القيمة الغذائية لـ ${food.nameAr}: ${food.per100g.calories} سعرة، ${food.per100g.protein} جرام بروتين، ${food.per100g.carbs} جرام كربوهيدرات، ${food.per100g.fat} جرام دهون لكل 100 جرام. الحصة الافتراضية: ${food.defaultServingAr} (${food.defaultGrams} جرام).`;
  }
  return `${food.nameEn} nutrition facts: ${food.per100g.calories} kcal, ${food.per100g.protein}g protein, ${food.per100g.carbs}g carbs, ${food.per100g.fat}g fat per 100g. Default serving: ${food.defaultServingEn} (${food.defaultGrams}g).`;
}

/** The page's OWN og:image — the static branded family card (?v=4, 1200×630 PNG). */
export function foodFeedImageUrl(lang: "en" | "ar"): string {
  return `${FOODS_RSS_SITE_URL}/images/og/og-home-${lang}.png?v=4`;
}

function item(
  food: (typeof FOODS)[number],
  lang: "en" | "ar",
  image: { url: string } & FeedImageMeta,
): string {
  const link = `${FOODS_RSS_SITE_URL}${lang === "ar" ? "/ar" : ""}/foods/${food.slug}`;
  return `    <item>
      <title>${esc(itemTitle(food, lang))}</title>
      <link>${esc(link)}</link>
      <guid isPermaLink="true">${esc(link)}</guid>
      <description>${esc(itemDescription(food, lang))}</description>
      <enclosure url="${esc(image.url)}" type="${esc(image.type)}"${image.length ? ` length="${image.length}"` : ""} />
      <media:content url="${esc(image.url)}" type="${esc(image.type)}" medium="image" width="${image.width ?? OG_CARD_WIDTH}" height="${image.height ?? OG_CARD_HEIGHT}" />
    </item>`;
}

export async function buildFoodsRss(channel: {
  title: string;
  link: string;
  description: string;
  language: "en" | "ar";
  selfUrl: string;
}): Promise<string> {
  const lang = channel.language;
  // The sitemap-advertised curated slice (Phase 141 law — same criterion,
  // same rows, same order as sitemap-foods.xml's loop over FOODS).
  const curated = FOODS.filter((f) => (f.tags?.length ?? 0) > 0);
  const imageUrl = foodFeedImageUrl(lang);
  let imageMeta: FeedImageMeta;
  try {
    imageMeta = await resolveFeedImageMeta(imageUrl, FOODS_RSS_SITE_URL);
  } catch {
    imageMeta = { type: "image/png" };
  }
  const items = curated
    .map((f) => item(f, lang, { url: imageUrl, ...imageMeta }))
    .join("\n");
  const lastBuild = familyLastmod("foods").toUTCString();

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>${esc(channel.title)}</title>
    <link>${esc(channel.link)}</link>
    <description>${esc(channel.description)}</description>
    <language>${lang === "ar" ? "ar-eg" : "en-us"}</language>
    <lastBuildDate>${lastBuild}</lastBuildDate>
    <atom:link href="${esc(channel.selfUrl)}" rel="self" type="application/rss+xml" />
    <generator>Alkemos (Next.js)</generator>
${items}
  </channel>
</rss>`;
}
