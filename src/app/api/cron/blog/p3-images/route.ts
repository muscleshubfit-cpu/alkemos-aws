import { NextRequest, NextResponse } from "next/server";
import {
  fetchFeaturedImage,
  getRecentFeaturedImageUrls,
  getRecentImageUrls,
  type SourcedImage,
} from "@/lib/blog-images";
import { selectImagesWithDiscovery } from "@/lib/blog-image-discovery";
import { getGlobalImageMemory, registerImageUsage } from "@/lib/image-asset-system";
import { verifyCronAuth } from "@/lib/cron-auth";
import { cronBlogQueueQuerySchema } from "@/lib/validation/schemas";
import { sanitizeImageQuery } from "@/lib/image-safety";
import { type ImagePlanItem } from "@/lib/blog-pipeline";
import {
  getQueueIdParam,
  fetchQueueItem,
  requireRowLang,
  updateQueueItem,
  markQueueItemFailed,
  type QueueItem,
} from "@/lib/blog-queue";
import { isSupabaseAdminConfigured } from "@/lib/supabase/admin";

export const maxDuration = 60;

/**
 * PIPELINE V3 · PHASE 3 — Image sourcing (3–5 images, ONE language).
 * IMAGE SAFETY LAW (2026-08-27 owner hard rule): every prompt is built
 * through src/lib/image-safety.ts — PEOPLE-FREE subjects only, zero
 * negations. Image #1 is ANCHORED to the article's focus keyword/title
 * so the featured/og:image is always on-topic. Bundle stays FLAT.
 *
 * GET /api/cron/blog/p3-images?queueId=<uuid>
 */
const MIN_IMAGES = 3;
const MAX_IMAGES = 5;

// PHASE 62 VARIETY: rotating fallback queries — the single hardcoded
// "fitness equipment gym" was a repeat magnet whenever a slot ran dry.
const FALLBACK_QUERIES = [
  "dumbbell rack gym",
  "healthy meal bowl",
  "kettlebell wooden floor",
  "running shoes gym floor",
  "protein shake blender",
  "yoga mat home gym",
  "barbell plates close up",
  "fresh vegetables kitchen",
];

/**
 * BLOG-DIVERSITY-ENGINE (2026-11-13) — the V2 image-sourcing PRIMARY path.
 * Owner order §2 «تحسين البحث عن الصور»: the legacy single-query +
 * random-index pick (below, kept as the fallback) produced the same
 * generic scenes across articles. V2 plans 4-6 PRECISE English queries
 * from the article itself (model visual brief, deterministic per-domain
 * fallback), runs each against the SAME free stock sources (the
 * PARALLEL Pexels+Unsplash+Pixabay pool — FINAL-PHASE law: every fetch
 * path, including this fallback, rides the parallel pool — no
 * sequential-ladder bypass), downloads and fingerprints (dHash) every
 * candidate + the last 30 articles' images, REJECTS near-duplicates
 * (<10 Hamming bits), ranks the rest by relevance × visual diversity,
 * re-phrases weak queries via the alternatives, and adopts the
 * bilingual twin's cover when the pair already sourced one (owner
 * order §3). Diagnostics are stored on the bundle for the batch
 * review. Any failure degrades to the legacy path — P3 never dies.
 */
async function sourceImagesV2(
  plan: ImagePlanItem[],
  coverHint: string,
  queueId: string,
  ctx: {
    lang: "en" | "ar";
    topic: string;
    title: string;
    focusKeyword: string;
    sections: string[];
    pairId?: string | null;
  },
): Promise<{ images: Array<NonNullable<SourcedImage>>; diagnostics: Record<string, unknown> }> {
  // Visual-dedup memory: recent FEATURED covers + recent BODY images (the
  // legacy memory saw covers only — a repeated scene could re-enter
  // through a body slot). Degrades to [] on any failure.
  const recentUrls = await getRecentImageUrls(30, 10);
  // UNIFIED-IMAGE-ASSET-SYSTEM (0151): the GLOBAL registry memory —
  // every canonical URL + dHash ever registered. Merged with the
  // sliding window the exclusion becomes the FULL publishing history
  // (measured gap: photos used >30 articles ago re-entered freely;
  // concurrent rows never saw each other). Fail-soft by law — a
  // registry hiccup degrades to the legacy window, never blocks P3.
  const globalMemory = await getGlobalImageMemory({
    urls: recentUrls,
    hashes: {},
    fromRegistry: false,
    assets: [],
  });
  const mergedExclusion = Array.from(
    new Set([...recentUrls, ...globalMemory.urls]),
  );
  const registryHashes = Object.values(globalMemory.hashes);
  // TRUE-VISUAL-DIVERSITY (0152): the FULL registry assets — multi-
  // signature + creator + source — feed the family-relation memory,
  // the same-session guard, the creator quotas and the source
  // rebalancing inside the discovery ranker. Pre-0152 rows degrade
  // gracefully (dHash-only memory) — the backfill channel fills them.
  const registryAssets = globalMemory.assets;
  let images: Array<NonNullable<SourcedImage>> = [];
  let diagnostics: Record<string, unknown> = {};
  try {
    const result = await selectImagesWithDiscovery({
      lang: ctx.lang,
      queueId,
      topic: ctx.topic,
      title: ctx.title,
      focusKeyword: ctx.focusKeyword,
      sections: ctx.sections,
      imagePlanSubjects: plan.map((p) => p.subject),
      pairId: ctx.pairId ?? null,
      excludeUrls: mergedExclusion,
      recentImageUrls: recentUrls,
      knownHashes: registryHashes,
      knownAssets: registryAssets,
      minImages: MIN_IMAGES,
      maxImages: MAX_IMAGES,
    });
    images = result.images;
    diagnostics = result.diagnostics as unknown as Record<string, unknown>;
    console.log(
      `[blog/p3-images] V2 discovery: brief=${result.diagnostics.briefSource} ` +
        `twinCover=${result.diagnostics.twinCoverAdopted} ` +
        `nearDupRejected=${result.diagnostics.nearDuplicateRejected} ` +
        `picked=${images.length}`,
    );
  } catch (e) {
    console.warn(
      `[blog/p3-images] V2 discovery failed — legacy path: ${e instanceof Error ? e.message : e}`,
    );
  }

  // MIN-fill via the LEGACY path (model brief empty + all sources weak):
  // keep whatever V2 picked, top up with the historical single-query flow.
  if (images.length < MIN_IMAGES) {
    const legacy = (await sourceImages(plan, coverHint, queueId)).filter(
      (im): im is NonNullable<SourcedImage> => Boolean(im),
    );
    const seen = new Set(images.map((i) => i.url));
    for (const img of legacy) {
      if (images.length >= MAX_IMAGES) break;
      if (img && !seen.has(img.url)) {
        images.push(img);
        seen.add(img.url);
      }
    }
    diagnostics.legacyFill = legacy.length;
  }
  // UNIFIED-IMAGE-ASSET-SYSTEM (0151): the LEGACY-fill images register
  // here too (the V2 picks already registered inside the discovery
  // module) — every image that enters a bundle lands in the ledger.
  for (const img of images) {
    if (!img.url) continue;
    registerImageUsage({
      url: img.url,
      alt: img.alt,
      credit: img.credit,
      family: "blog",
    }).catch(() => undefined);
  }
  return { images: images.slice(0, MAX_IMAGES), diagnostics };
}

async function sourceImages(
  plan: ImagePlanItem[],
  coverHint: string,
  queueId: string,
): Promise<SourcedImage[]> {
  // Image #1 = topical COVER derived from focus keyword/title (drives
  // featured_image + og:image). Plan items fill positions 2..N.
  // IMAGE SOURCE LAW (FINAL-PHASE 2026-12-27): every pick rides the
  // unified PARALLEL three-source pool (Pexels+Unsplash+Pixabay peers,
  // round-robin interleaved — the retired sequential ladder was the
  // 99.4%-single-source root cause). Every position carries its own
  // variationKey = `${queueId}-${slot}` which rotates the picked result
  // inside each search — no two slots repeat the same photo.
  // PHASE 62 VARIETY: every fetch also excludes the last 30 published
  // featured images so new posts stop recycling recent cover photos.
  const excludeUrls = await getRecentFeaturedImageUrls(30);
  const coverKey = `${queueId}-cover`;
  const queries: string[] = [sanitizeImageQuery(coverHint).query];
  for (const p of plan.slice(0, MAX_IMAGES - 1)) {
    queries.push(sanitizeImageQuery(p.subject).query);
  }

  const keys = [coverKey, ...plan.slice(0, MAX_IMAGES - 1).map((_, i) => `${queueId}-${i + 1}`)];
  const settled = await Promise.allSettled(
    queries.map((q, i) => fetchFeaturedImage(q, { variationKey: keys[i], excludeUrls })),
  );
  const okImages = settled
    .filter((s): s is PromiseFulfilledResult<SourcedImage> => s.status === "fulfilled")
    .map((s) => s.value)
    .filter((v): v is SourcedImage => Boolean(v));

  // ART-17 (audit AI-GENERATION-PIPELINES 2026-11-15, P1 bucket 5): the
  // completion loop used to start at i = queries.length and stop at
  // MAX_IMAGES — when the planned queries already numbered ≥ MAX (the V2
  // brief plans 4-6), a failed primary arm left the article starved with
  // ZERO fallback attempts (the loop body never ran; FALLBACK_QUERIES was
  // dead code). The loop now draws DIRECTLY from FALLBACK_QUERIES with a
  // per-run rotation seed, tries every entry once, and stops at MIN.
  const fallbackSeed = Math.floor(Math.random() * FALLBACK_QUERIES.length);
  for (let i = 0; okImages.length < MIN_IMAGES && i < FALLBACK_QUERIES.length; i++) {
    try {
      const fallbackQuery = FALLBACK_QUERIES[(fallbackSeed + i) % FALLBACK_QUERIES.length];
      const extra = await fetchFeaturedImage(fallbackQuery, {
        variationKey: `${queueId}-extra-${i}`,
        excludeUrls: [...excludeUrls, ...okImages.map((im) => im!.url)],
      });
      if (extra) okImages.push(extra);
    } catch {
      continue; // try the next fallback — one stock hiccup must not starve the article
    }
  }
  return okImages.slice(0, MAX_IMAGES);
}

export async function GET(request: NextRequest) {
  // M6 (audit 2026-09-07): constant-time CRON_SECRET check.
  if (!verifyCronAuth(request))
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  if (!isSupabaseAdminConfigured)
    return NextResponse.json({ error: "Supabase admin not configured." }, { status: 500 });

  // Wave 3 zod gate — the queueId envelope (auth-first preserved: the
  // CRON_SECRET 401 above stays the real boundary). Missing/empty
  // re-derives the legacy «Missing queueId query parameter» 400
  // verbatim; oversized garbage 400s BEFORE the doomed DB roundtrip.
  const parsedQueueQuery = cronBlogQueueQuerySchema.safeParse({
    queueId: new URL(request.url).searchParams.get("queueId"),
  });
  if (!parsedQueueQuery.success) {
    const rawQueueId = getQueueIdParam(request);
    if (!rawQueueId)
      return NextResponse.json({ error: "Missing queueId query parameter" }, { status: 400 });
    return NextResponse.json(
      { error: parsedQueueQuery.error.issues[0]?.message ?? "Invalid request" },
      { status: 400 },
    );
  }

  const queueId = getQueueIdParam(request);
  if (!queueId)
    return NextResponse.json({ error: "Missing queueId query parameter" }, { status: 400 });

  let qi: QueueItem | null = null;

  try {
    const { data, error: fetchErr } = await fetchQueueItem(queueId);
    if (fetchErr) throw new Error(fetchErr);
    if (!data)
      return NextResponse.json({ ok: false, queueId, skipped: true, reason: "queue_item_not_found" }, { status: 404 });
    qi = data;

    const lang = requireRowLang(qi);

    if (qi.status !== "written" && qi.status !== "failed") {
      if (qi.status === "images_done" || qi.status === "reviewed") {
        return NextResponse.json({ ok: true, step: "p3", queueId: qi.id, lang, idempotent: true });
      }
      if (qi.status === "published")
        return NextResponse.json({ ok: true, step: "p3", queueId: qi.id, lang, idempotent: true });
      return NextResponse.json(
        { ok: false, queueId: qi.id, skipped: true, reason: "wrong_status", actual_status: qi.status },
        { status: 409 },
      );
    }

    const bundle = qi.article_bundle ? JSON.parse(qi.article_bundle) : {};
    // BLOG-RECOVERY-3 (2026-10-21): artifact-preserving resume — a failed
    // row that already sourced its images keeps them (re-fetching would
    // swap the article's images for new ones for no reason).
    if (qi.status === "failed" && Array.isArray(bundle.images) && bundle.images.length > 0) {
      console.warn(`[blog/p3-images] RESUME: failed row ${qi.id} carries ${bundle.images.length} sourced image(s) — skipping (the failure was in a later stage)`);
      return NextResponse.json({ ok: true, step: "p3", queueId: qi.id, lang, resumed: true, images: bundle.images.length });
    }
    const plan: ImagePlanItem[] = bundle.outline?.imagePlan ?? [];
    if (plan.length === 0) {
      throw new Error("p3: image plan missing — rerun p1-outline");
    }

    // BLOG-DIVERSITY-ENGINE (2026-11-13): V2 discovery is the PRIMARY
    // path (multi-query plan + visual fingerprint dedup + ranked pick +
    // twin-cover adoption); the legacy single-query flow stays as the
    // fallback inside sourceImagesV2. Diagnostics ride the bundle for
    // the batch review.
    const { images: imgs, diagnostics } = await sourceImagesV2(
      plan,
      `${qi.focus_keyword || ""} ${bundle.outline?.title || qi.topic || ""}`.trim(),
      qi.id,
      {
        lang,
        topic: qi.topic || "",
        title: String(bundle.outline?.title || qi.topic || ""),
        focusKeyword: qi.focus_keyword || "",
        sections: Array.isArray(bundle.outline?.sections)
          ? bundle.outline.sections.map((s: unknown) => String(s))
          : [],
        pairId: qi.pair_id ?? null,
      },
    );
    if (imgs.length === 0) {
      throw new Error("p3: no images could be sourced");
    }

    const updateErr = await updateQueueItem(qi.id, {
      status: "images_done",
      article_bundle: JSON.stringify({
        ...bundle,
        images: imgs,
        imageDiagnostics: diagnostics,
      }),
    });
    if (updateErr) throw new Error(updateErr);

    return NextResponse.json({
      ok: true,
      step: "p3",
      queueId: qi.id,
      lang,
      images: imgs.length,
      briefSource: diagnostics.briefSource ?? "legacy",
      twinCoverAdopted: diagnostics.twinCoverAdopted ?? false,
      nearDuplicateRejected: diagnostics.nearDuplicateRejected ?? 0,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("[blog/p3-images] Error:", msg);
    if (queueId) await markQueueItemFailed(queueId, `p3: ${msg || "Unknown"}`);
    return NextResponse.json({ error: msg || "Failed" }, { status: 500 });
  }
}
