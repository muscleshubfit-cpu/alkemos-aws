import {
  EXERCISES,
  EQUIPMENT_LABELS,
  LEVEL_LABELS,
  type Exercise,
} from "@/lib/exercises";
import { MUSCLE_LABELS } from "@/lib/exercises-shared";
import { getExerciseImages } from "@/lib/exercise-images";
import { resolveFeedImageMeta, type FeedImageMeta } from "@/lib/rss-images";
import { familyLastmod } from "@/lib/sitemap-lastmod";

/**
 * EXERCISES RSS (SECTION-RSS 2026-12-26 — the recipes-rss.ts precedent,
 * decision ق7: one dedicated feed per language).
 *
 * DATA SOURCE (the actual one — never invented): the SAME static bilingual
 * library the 868 EN + 868 AR exercise pages render from (src/lib/exercises
 * — EXERCISES, 868 rows, mirrored by generateStaticParams and
 * sitemap-exercises.xml). Titles/descriptions reuse the pages' OWN
 * generateMetadata constructions byte-for-byte; links point at the feed's
 * own language tree (the blog-feed §12.19 P0-2 law — AR subscribers get
 * /ar/exercises/… links); images are the pages' OWN og:image (the real
 * self-hosted 0.webp start-position photo, ?v=4, 640×427 — the branded
 * family card only as the pages' own fallback for a photoless row).
 *
 * Per-item pubDate is deliberately OMITTED: the frozen dataset carries no
 * per-exercise publish dates, and fabricating them is forbidden — the
 * channel's lastBuildDate rides the family's truthful sitemap lastmod
 * (familyLastmod("exercises"), the same single source sitemap-exercises
 * .xml uses).
 *
 * Cached: revalidate = 3600 on the route segment (static data — the feed
 * changes only when a deploy changes the library).
 */

export const EXERCISES_RSS_SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ||
  process.env.NEXT_PUBLIC_APP_URL ||
  "https://alkemos.com";

/** The family's measured photo geometry (repo law §12.53 item 2 / SOCIAL-OG-EX: 640×427 webp). */
const EXERCISE_PHOTO_WIDTH = 640;
const EXERCISE_PHOTO_HEIGHT = 427;

function esc(s: string): string {
  return s
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/** The page's own <title> base (no brand suffix — the item's natural name). */
function itemTitle(ex: Exercise, lang: "en" | "ar"): string {
  return lang === "ar"
    ? `${ex.nameAr} — طريقة الأداء الصحيحة والخطوات`
    : `${ex.nameEn} — Proper Form & Instructions`;
}

/** The page's own meta description (generateMetadata, byte-faithful). */
function itemDescription(ex: Exercise, lang: "en" | "ar"): string {
  if (lang === "ar") {
    const muscles = ex.primaryMuscles.map((m) => MUSCLE_LABELS[m]?.ar ?? m).join("، ");
    return `تعلّم كيف تؤدي تمرين ${ex.nameAr} بأداء صحيح. العضلات المستهدفة: ${muscles}. المعدات: ${EQUIPMENT_LABELS[ex.equipment].ar}. المستوى: ${LEVEL_LABELS[ex.level].ar}.`;
  }
  const muscles = ex.primaryMuscles.join(", ");
  return `Learn proper form for ${ex.nameEn}. Target muscles: ${muscles}. Equipment: ${EQUIPMENT_LABELS[ex.equipment].en}. Level: ${LEVEL_LABELS[ex.level].en}.`;
}

/**
 * The page's OWN og:image: the real self-hosted start-position photo
 * (0.webp, cover-first SOCIAL-OG-EX law) with the ?v=4 cache-bust, or the
 * branded family card the page itself falls back to for a photoless row.
 */
export function exerciseFeedImageUrl(ex: Exercise, lang: "en" | "ar"): string {
  const primaryPhoto = getExerciseImages(ex.imageKey)[0];
  const cacheBust = (p: string) => `${EXERCISES_RSS_SITE_URL}${p}?v=4`;
  return primaryPhoto
    ? cacheBust(primaryPhoto)
    : `${EXERCISES_RSS_SITE_URL}/images/og/og-home-${lang}.png?v=4`;
}

function item(ex: Exercise, lang: "en" | "ar", image: { url: string } & FeedImageMeta): string {
  const link = `${EXERCISES_RSS_SITE_URL}${lang === "ar" ? "/ar" : ""}/exercises/${ex.slug}`;
  return `    <item>
      <title>${esc(itemTitle(ex, lang))}</title>
      <link>${esc(link)}</link>
      <guid isPermaLink="true">${esc(link)}</guid>
      <description>${esc(itemDescription(ex, lang))}</description>
      <enclosure url="${esc(image.url)}" type="${esc(image.type)}"${image.length ? ` length="${image.length}"` : ""} />
      <media:content url="${esc(image.url)}" type="${esc(image.type)}" medium="image" width="${image.width ?? EXERCISE_PHOTO_WIDTH}" height="${image.height ?? EXERCISE_PHOTO_HEIGHT}" />
    </item>`;
}

export async function buildExercisesRss(channel: {
  title: string;
  link: string;
  description: string;
  language: "en" | "ar";
  selfUrl: string;
}): Promise<string> {
  const lang = channel.language;
  // Every image is self-hosted under /images/ — measured from disk once
  // per path (real bytes, cached); the dataset is static so this is the
  // full, sitemap-mirrored surface (868 rows, never a truncated subset).
  const items: string[] = [];
  for (const ex of EXERCISES) {
    const url = exerciseFeedImageUrl(ex, lang);
    let meta: FeedImageMeta;
    try {
      meta = await resolveFeedImageMeta(url, EXERCISES_RSS_SITE_URL);
    } catch {
      meta = { type: "image/webp" };
    }
    items.push(item(ex, lang, { url, ...meta }));
  }
  const lastBuild = familyLastmod("exercises").toUTCString();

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
${items.join("\n")}
  </channel>
</rss>`;
}
