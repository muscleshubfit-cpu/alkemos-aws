#!/usr/bin/env node
/**
 * scripts/blog-runner/unified-image-remediation.mts
 *
 * UNIFIED-IMAGE-ASSET-SYSTEM (2026-12-26) — the remediation channel for
 * the measured published-image duplication debt. The live audit this
 * system was built from (2026-12-26, measured from production):
 *
 *   • 165 published blog articles share 128 unique cover photos — 25
 *     TRUE cross-article duplicate groups (worst: one photo on 5
 *     unrelated articles; a "training shoes + mat" photo on 4
 *     supplement articles — also the semantic-irrelevance class).
 *   • Recipe og:image declared the raw 1200×627 CDN default while the
 *     blog declared a sized 1200×630 crop — the unjustified dimension
 *     drift between sections (fixed in code by buildPlatformAssets; this
 *     script does NOT touch recipe rows).
 *
 * TWO PHASES (both idempotent, re-runnable, DRY_RUN=1 default):
 *
 *   PHASE A — REGISTRY BACKFILL: every image usage currently live in
 *   production is registered in image_asset_registry (0151) so the
 *   GLOBAL dedup memory starts from the FULL current state, not from
 *   the moment the system deployed:
 *     - every published blog_posts row's featured_image (family blog)
 *     - every markdown body image of those rows (family blog)
 *     - every published recipes row's image_url (family recipe)
 *   Each sighting = one register_image_usage RPC call → usage_count
 *   ends up equal to the REAL number of usages. dHash computed by the
 *   same dHash pipeline the P3 discovery uses (96px CDN thumb).
 *
 *   PHASE B — DUPLICATE-COVER REPAIR: for every duplicate cover group,
 *   the EARLIEST published article keeps the photo (its SEO history is
 *   the oldest); every LATER article gets a NEW topical cover sourced
 *   through the full unified safety pipeline:
 *     - query built from the article's own title/focus_keyword (AR
 *       translated through the deterministic AR→EN vocabulary),
 *     - sanitizeImageQuery + the altTextUnsafe modesty screens (the
 *       image-safety choke point — unchanged law),
 *     - the cover RELEVANCE FLOOR (passesCoverRelevanceFloor — the
 *       candidate's alt must share the query's subject) PLUS the
 *       603-POST-AUDIT DOMAIN ANCHOR (a replacement must carry at
 *       least one fitness/nutrition domain token — the false-friend
 *       class matched one generic word with zero domain content),
 *     - exclusion of EVERY known URL (the backfilled registry + all
 *       current covers + this run's picks — global, not a window),
 *     - writes featured_image + cover_alt + updated_at (603-POST-AUDIT:
 *       the alt travels with the image — the editor-path law; a swap
 *       without its alt leaves a misleading description behind).
 *       slug/title/content/links/faq/meta/is_published: NEVER touched.
 *   Pairs (linked_post_id twins sharing a cover BY DESIGN — the pair
 *   cover law) are detected and EXCLUDED from repair: a deliberate
 *   share is not a defect. Only true cross-article duplicates repair.
 *
 *   PHASE D — COVER-ALT RESYNC (603 post-audit): the measured rows whose
 *   cover changed without its alt get their VLM-audited true
 *   description, exact-value-guarded on the current featured_image.
 *
 * CHANNEL LAW (the published-quality-repair precedent):
 *   - DRY_RUN=1 (default) reports the plan, zero writes.
 *   - Per-article refusal: an article with NO safe relevant candidate
 *     is SKIPPED honestly (reported), never forced with a random photo
 *     (the owner's «لا تستبدل الصور بصور عشوائية» law).
 *   - Idempotent: re-runs converge (a no-longer-duplicated row skips;
 *     the registry backfill just bumps honest usage counts).
 *   - After APPLY, call /api/cron/blog/flush-cache?slug=…&language=…
 *     per repaired row (CRON_SECRET) so the reader-visible page and the
 *     og:image update for the visitor (the 2026-12-26 cache-layer law:
 *     a purge success is not the proof — a live read is).
 *
 * ENV: NEXT_PUBLIC_SUPABASE_URL · SUPABASE_SERVICE_ROLE_KEY ·
 *      PEXELS_API_KEY (fail-fast without it — the IMAGE SOURCE LAW) ·
 *      optional SITE_URL + CRON_SECRET (post-apply flush; absent = the
 *      flush step self-heals within TTL and is reported skipped).
 *
 * EXIT: 0 ok · 1 at least one failure · 2 misconfig.
 *
 * Usage:
 *   DRY_RUN=1 bun|tsx scripts/blog-runner/unified-image-remediation.mts
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { fetchImageCandidates } from "../../src/lib/blog-images";
import {
  signatureImageUrl,
  translateArabicToImageEnglish,
} from "../../src/lib/blog-image-discovery";
import {
  clusterVisualFamilies,
  extractCreator,
  isVisuallySafeReplacement,
  SAME_SESSION_ID_WINDOW,
  type VisualSignature,
} from "../../src/lib/visual-diversity";
import {
  sanitizeImageQuery,
  hasNsfwVocabulary,
  hasImmodestSignal,
  hasFemaleSubjectSignal,
  hasReligiousSymbolSignal,
  hasChildOrAnimalSubjectSignal,
  hasFitnessDomainSignal,
  normalizeImageUrlForCompare,
} from "../../src/lib/image-safety";
import {
  buildPlatformAssets,
  extractPhotoId,
  extractSourceHost,
  imageAltRelevance,
  tokenVariants,
  MIN_COVER_RELEVANCE,
} from "../../src/lib/image-asset-system";
import { altPatchDecision } from "../../src/lib/blog-cover-alt";
import { localizedCoverAlt } from "../../src/lib/blog-cover-alt-ai";

const DRY_RUN = process.env.DRY_RUN !== "0";
const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || "";
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const PEXELS_KEY = process.env.PEXELS_API_KEY || "";
const SITE_URL = process.env.SITE_URL || "https://alkemos.com";
const CRON_SECRET = process.env.CRON_SECRET || "";

if (!SUPABASE_URL || !SERVICE_KEY) {
  console.error("[unified-image-remediation] missing env: NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY");
  process.exit(2);
}

type BlogRow = {
  id: string;
  slug: string;
  language: "en" | "ar";
  title: string;
  focus_keyword: string | null;
  category: string;
  featured_image: string | null;
  published_at: string | null;
  linked_post_id: string | null;
  content: string;
};

const supabase: SupabaseClient = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

/* ── honest counters ── */
let failures = 0;
let backfilledBlog = 0;
let backfilledRecipes = 0;
let groupsDetected = 0;
let repairPlanned = 0;
let repairSkippedNoCandidate = 0;
let repairApplied = 0;
let flushesOk = 0;
let flushesSkipped = 0;
// TRUE-VISUAL-DIVERSITY counters
let visualFamiliesDetected = 0;
let visualFamilyMembers = 0;
let visualRepairPlanned = 0;
let visualRepairSkipped = 0;
let visualRepairApplied = 0;
// FINAL-PHASE counters (creator backfill)
let creatorsBackfilled = 0;
let creatorsFailed = 0;

const log = (m: string) => console.log(`[unified-image-remediation] ${m}`);
const warn = (m: string) => console.warn(`[unified-image-remediation] ${m}`);

/* ═══════════════════ PHASE A — registry backfill ═══════════════════ */

/** Every markdown body image URL of a post (the getRecentImageUrls regex). */
function bodyImageUrls(content: string): string[] {
  const out: string[] = [];
  const re = /!\[[^\]]*\]\((https?:\/\/[^)\s]+)[^)]*\)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(content || "")) !== null) out.push(m[1]);
  return out;
}

/** Register one sighting (best-effort per row; a failure is a failure).
 *  TRUE-VISUAL-DIVERSITY: the backfill now registers the FULL
 *  multi-signature + creator (0152 columns) so the family/session
 *  memory works from the full publishing history. When the 0152 RPC
 *  params are not live yet, it retries the legacy payload (the
 *  channel never blocks on migration timing). FINAL-PHASE: the stock
 *  credit line rides along — the creator (photographer) it carries is
 *  the same-session/overuse evidence, and it was being dropped on the
 *  floor (measured: 0/320 registry rows had a creator).
 *  NEAR-DUP-FLUX (2026-12-28): a KNOWN stable photo id (e.g. the
 *  Pixabay hit id — the /get/ URL carries none) overrides the
 *  URL-derived one so the registry stops minting id-less rows for
 *  signed-URL sources. */
async function registerSighting(
  url: string | null | undefined,
  family: "blog" | "recipe",
  alt?: string | null,
  credit?: string | null,
  photoId?: string | null,
): Promise<boolean> {
  const urlStr = url ?? "";
  const normalized = normalizeImageUrlForCompare(urlStr) || "";
  if (!normalized) return false;
  const sig = await signatureImageUrl(urlStr);
  const dhash = sig?.dhash ?? null;
  const creator = extractCreator(credit ?? null);
  const legacyPayload = {
    p_normalized_url: normalized,
    p_alt: alt ?? null,
    p_credit: credit ?? null,
    p_source_host: extractSourceHost(urlStr),
    p_photo_id: photoId ?? extractPhotoId(urlStr),
    p_dhash: dhash,
    p_width: null,
    p_height: null,
    p_family: family,
  };
  const fullPayload = {
    ...legacyPayload,
    p_ahash: sig?.ahash ?? null,
    p_phash: sig?.phash ?? null,
    p_color_sig: sig?.colorSig ?? null,
    p_creator: creator,
  };
  let { error } = await supabase.rpc("register_image_usage", fullPayload);
  if (error) {
    // migration-timing fallback: 0152 columns/RPC params not live yet.
    ({ error } = await supabase.rpc("register_image_usage", legacyPayload));
  }
  if (error) {
    warn(`registry write failed for ${normalized.slice(0, 70)}: ${error.message}`);
    return false;
  }
  return true;
}

async function phaseBackfill(): Promise<void> {
  log(`PHASE A — registry backfill ${DRY_RUN ? "(DRY RUN)" : "(APPLY)"}`);
  // A1: blog posts — featured + body images.
  const { data: posts, error: postsErr } = await supabase
    .from("blog_posts")
    .select("id, slug, language, title, featured_image, cover_alt, content, is_published")
    .eq("is_published", true)
    .order("published_at", { ascending: true })
    .limit(500);
  if (postsErr || !posts) {
    warn(`blog_posts read failed: ${postsErr?.message ?? "no data"}`);
    failures += 1;
    return;
  }
  log(`published blog rows: ${posts.length}`);
  for (const p of posts as (BlogRow & { cover_alt: string | null })[]) {
    if (!DRY_RUN) {
      if (p.featured_image && (await registerSighting(p.featured_image, "blog", p.cover_alt))) {
        backfilledBlog += 1;
      }
      for (const u of bodyImageUrls(p.content)) {
        await registerSighting(u, "blog");
        backfilledBlog += 1;
      }
    } else {
      if (p.featured_image) backfilledBlog += 1;
      backfilledBlog += bodyImageUrls(p.content).length;
    }
  }
  // A2: recipes — the master image per published pair.
  const { data: recipes, error: recErr } = await supabase
    .from("recipes")
    .select("pair_slug, image_url, image_alt_en, status")
    .eq("status", "published")
    .limit(200);
  if (recErr || !recipes) {
    warn(`recipes read failed: ${recErr?.message ?? "no data"}`);
    failures += 1;
    return;
  }
  for (const r of recipes as Array<{ pair_slug: string; image_url: string | null; image_alt_en: string | null }>) {
    if (!r.image_url) continue;
    if (!DRY_RUN) {
      if (await registerSighting(r.image_url, "recipe", r.image_alt_en)) {
        backfilledRecipes += 1;
      }
    } else {
      backfilledRecipes += 1;
    }
  }
  log(`backfill sightings: blog=${backfilledBlog} recipes=${backfilledRecipes}`);
}

/* ═══════════════ PHASE A2 — creator backfill (FINAL-PHASE) ═══════════════ */

/**
 * FINAL-PHASE (2026-12-27): fill the registry's creator column for
 * Pexels-hosted assets. Measured live: 0/320 rows carried a creator —
 * the same-session guard (adjacent stock photo ids + same photographer)
 * and the creator overuse quotas were armed IN CODE but inert IN DATA:
 * every side of the comparison was null, so neither could ever fire
 * against the historical corpus. The photographer name comes from the
 * PUBLIC Pexels photo endpoint (GET /v1/photos/:id → .photographer) —
 * public stock-API metadata only, NEVER identity recognition (owner law).
 *
 * PRIORITY (budget-limited, rate-safe — the free tier allows 200
 * req/hour and Phase B/C searches share it): rows whose photo id sits in
 * an ADJACENCY GROUP (another registry photo id within
 * SAME_SESSION_ID_WINDOW — the measured same-session class:
 * 31144004/08/10, 5910759/73, 13013765/68) are backfilled FIRST, then
 * the rest by usage_count. A row whose photo lookup fails (404 /
 * timeout) is skipped honestly — no fabricated names. Idempotent: rows
 * with a creator are never re-asked; re-runs fill the remaining budget.
 */
const CREATOR_BACKFILL_BUDGET = 100;

async function fetchPexelsCreator(photoId: string): Promise<string | null> {
  try {
    const res = await fetch(`https://api.pexels.com/v1/photos/${photoId}`, {
      headers: { Authorization: PEXELS_KEY },
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { photographer?: string | null } | null;
    const name = data?.photographer?.trim();
    return name ? name : null;
  } catch {
    return null;
  }
}

async function phaseCreatorBackfill(): Promise<void> {
  log(`PHASE A2 — creator backfill ${DRY_RUN ? "(DRY RUN)" : "(APPLY)"} (budget ${CREATOR_BACKFILL_BUDGET}/run)`);
  const { data, error } = await supabase
    .from("image_asset_registry")
    .select("normalized_url, photo_id, creator, source_host, usage_count")
    .is("creator", null)
    .limit(5000);
  if (error || !data) {
    warn(`creator backfill registry read failed: ${error?.message ?? "no data"}`);
    return;
  }
  type RegRow = {
    normalized_url: string;
    photo_id: string | null;
    source_host: string | null;
    usage_count: number | null;
  };
  const pending = (data as RegRow[]).filter(
    (r) => r.source_host === "pexels" && r.photo_id && /^\d+$/.test(r.photo_id),
  );
  if (pending.length === 0) {
    log("creator backfill: nothing pending (all rows carry a creator) — clean");
    return;
  }
  // Adjacency groups among the PENDING ids themselves AND the whole
  // registry (a pending id adjacent to an ALREADY-creator-backed id is
  // also priority — it arms a live guard pair).
  const { data: allIds } = await supabase
    .from("image_asset_registry")
    .select("photo_id")
    .not("photo_id", "is", null)
    .limit(5000);
  const knownIds = ((allIds ?? []) as Array<{ photo_id: string | null }>)
    .map((r) => (r.photo_id && /^\d+$/.test(r.photo_id) ? Number(r.photo_id) : null))
    .filter((n): n is number => n !== null)
    .sort((a, b) => a - b);
  const isAdjacent = (id: number): boolean => {
    // binary search the neighbours
    let lo = 0;
    let hi = knownIds.length - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (knownIds[mid] === id) {
        return (
          (mid > 0 && id - knownIds[mid - 1] <= SAME_SESSION_ID_WINDOW) ||
          (mid < knownIds.length - 1 && knownIds[mid + 1] - id <= SAME_SESSION_ID_WINDOW)
        );
      }
      if (knownIds[mid] < id) lo = mid + 1;
      else hi = mid - 1;
    }
    return false;
  };
  const priority = [
    ...pending.filter((r) => isAdjacent(Number(r.photo_id))),
    ...pending
      .filter((r) => !isAdjacent(Number(r.photo_id)))
      .sort((a, b) => (b.usage_count ?? 0) - (a.usage_count ?? 0)),
  ].slice(0, CREATOR_BACKFILL_BUDGET);
  const adjacentCount = priority.filter((r) => isAdjacent(Number(r.photo_id))).length;
  log(
    `creator backfill: pending=${pending.length} (adjacent-priority=${adjacentCount}) — this run asks ${priority.length}`,
  );
  if (DRY_RUN) {
    for (const r of priority.slice(0, 8)) log(`  would ask Pexels for photo ${r.photo_id}`);
    if (priority.length > 8) log(`  … and ${priority.length - 8} more`);
    return;
  }
  let updated = 0;
  let failed = 0;
  for (const r of priority) {
    const creator = await fetchPexelsCreator(r.photo_id!);
    if (!creator) {
      failed += 1;
      continue;
    }
    const { error: updErr } = await supabase
      .from("image_asset_registry")
      .update({ creator, credit: `Photo by ${creator} on Pexels` })
      .eq("normalized_url", r.normalized_url)
      .is("creator", null); // exact-value guard: never overwrite evidence
    if (updErr) {
      failed += 1;
      warn(`creator update failed for ${r.normalized_url.slice(0, 60)}: ${updErr.message}`);
      continue;
    }
    updated += 1;
  }
  creatorsBackfilled += updated;
  creatorsFailed += failed;
  log(`creator backfill applied=${updated} failed=${failed}`);
}

/* ═══════════════ PHASE B — duplicate-cover repair ═══════════════ */

/** The article's own topical EN search query (deterministic, no model). */
/** Category → the EN context word stock sites rank on (the false-friend
 *  guard: "split" alone matched Split-CROATIA railway stations — the
 *  category word anchors the query inside the fitness domain). */
const CATEGORY_HINT: Record<string, string> = {
  workout: "workout",
  training: "training",
  nutrition: "nutrition",
  supplements: "supplements",
  "weight-loss": "fat loss",
  "muscle-building": "muscle training",
  recovery: "recovery",
  sleep: "sleep",
};

function coverQueryFor(row: {
  language: "en" | "ar";
  title: string;
  focus_keyword: string | null;
  category?: string | null;
}): string {
  // Stock-search noise words: they match nothing useful on Pexels and
  // burned query slots in the measured skip class ("muscle guide").
  const NOISE = new Set([
    "guide", "program", "plan", "complete", "ultimate", "detailed",
    "step", "steps", "evidence", "measured", "science", "beginners",
  ]);
  const hint = CATEGORY_HINT[row.category ?? ""] ?? "";
  const concat = `${row.title} ${row.focus_keyword ?? ""}`;
  const withHint = (terms: string[]): string => {
    const joined = terms.join(" ");
    return hint && !joined.includes(hint) ? `${joined} ${hint}` : joined;
  };
  if (row.language === "ar") {
    const en = translateArabicToImageEnglish(concat).filter((w) => !NOISE.has(w)).slice(0, 3);
    if (en.length > 0) return withHint(en);
    return withHint(["fitness", "gym", "equipment"]);
  }
  const stop = new Set([
    "the", "a", "an", "of", "to", "for", "in", "on", "at", "and", "or",
    "how", "what", "why", "best", "your", "with", "vs", "is", "are",
    "do", "does",
    ...NOISE,
  ]);
  const words = concat
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !stop.has(w) && !/^\d+$/.test(w));
  const uniq = [...new Set(words)].slice(0, 3);
  return uniq.length > 0 ? withHint(uniq) : withHint(["fitness", "gym", "equipment"]);
}

const altUnsafe = (alt: string | null | undefined): boolean =>
  !alt
    ? false
    : hasNsfwVocabulary(alt) ||
      hasImmodestSignal(alt) ||
      hasFemaleSubjectSignal(alt) ||
      // 603-POST-AUDIT: the Lent/cross/communion false-friend class never
      // enters a replacement pool.
      hasReligiousSymbolSignal(alt) ||
      // 603-POST-AUDIT: child/pet subject stock (the skiing-children and
      // sleeping-cat DRY catches) never enters either.
      hasChildOrAnimalSubjectSignal(alt);

/** The REPLACEMENT relevance floor (stricter than the 0.2 selection
 *  floor): an existing published cover is only swapped when the
 *  alternative shares at least HALF the query's meaningful tokens —
 *  the measured false-friend class (a "Metabolic Workout" neon dance
 *  scene for a train-after-40 article) passes 0.2 but not 0.5. */
const REMEDIATION_RELEVANCE_FLOOR = 0.5;

/** The visual-family repair memory — the FULL multi-signature
 *  evidence every candidate is checked against (TRUE-VISUAL-
 *  DIVERSITY: URL exclusion alone left same-person/same-scene
 *  covers in place). */
type VisualMemory = {
  urls: Set<string>;
  signatures: Array<{ sig: VisualSignature; url: string }>;
  assets: Array<{ url: string; creator?: string | null }>;
};

async function rememberUrl(memory: VisualMemory, url: string, creator?: string | null): Promise<void> {
  const k = normalizeImageUrlForCompare(url);
  if (k) memory.urls.add(k);
  const sig = await signatureImageUrl(url);
  if (sig) {
    memory.signatures.push({ sig, url });
    memory.assets.push({ url, creator: creator ?? null });
  }
}

/** NEAR-DUP-FLUX (2026-12-28) — the unified replacement-pick verdict,
 *  single-sourced in visual-diversity.isVisuallySafeReplacement and
 *  unit-pinned there. THE LAW: a candidate whose signature failed to
 *  compute is UNVERIFIABLE and is SKIPPED honestly in EVERY pass —
 *  the measured Phase-C fluctuation (6 writes to one row across 5
 *  runs) came from null-signature candidates passing structurally
 *  (`nearDup = h ? … : false` and a null candidate side skipping the
 *  memory loop). A pick that cannot be proven visually distinct is
 *  not a safe pick — the next run would detect the family it created
 *  and re-repair the same row again. */
function visuallySafePick(
  url: string,
  sig: VisualSignature | null | undefined,
  creator: string | null | undefined,
  knownHashes: Array<{ hash: string; url: string }>,
  memory: VisualMemory | undefined,
  includeSimilar: boolean,
): boolean {
  return isVisuallySafeReplacement(
    sig,
    url,
    {
      knownHashes: knownHashes.map((k) => k.hash),
      signatures: memory ? memory.signatures.map((s) => s.sig) : [],
      assets: memory ? memory.assets : [],
    },
    { creator: creator ?? null, includeSimilar },
  );
}

/** Pick a NEW cover for one article through the full unified pipeline. */
async function pickReplacementCover(
  row: BlogRow,
  excludeUrls: Set<string>,
  knownHashes: Array<{ hash: string; url: string }>,
  visualMemory?: VisualMemory,
): Promise<{ url: string; alt: string; credit: string; photoId: string | null } | null> {
  // The query LADDER: the full 3-term topical query (category-anchored —
  // the false-friend guard), then its tighter 2-term core (wider stock
  // matching — the measured skip class was 3-token AR-translated queries
  // returning too few floor-passing results), then the focus keyword
  // when it is already Latin.
  const full = coverQueryFor(row);
  const twoTerm = full.split(/\s+/).slice(0, 2).join(" ");
  const rawQueries = [full, twoTerm, row.focus_keyword || ""]
    .map((q) => sanitizeImageQuery(q).query)
    .filter((q) => q.split(/\s+/).length >= 2);
  const seenQ = new Set<string>();
  const ladder = rawQueries.filter((q) => {
    if (seenQ.has(q)) return false;
    seenQ.add(q);
    return true;
  }).slice(0, 3);
  for (const q of ladder) {
    const candidates = await fetchImageCandidates(q, {
      variationKey: `remediate-${row.slug}`,
      excludeUrls: Array.from(excludeUrls),
      limit: 12,
    });
    if (candidates.length === 0) continue;
    // relevance-ordered: the floor first (cover law), then token overlap.
    const sigs = new Map<string, VisualSignature | null>();
    for (const c of candidates.slice(0, 8)) {
      sigs.set(c.url, await signatureImageUrl(c.url));
    }
    const safe = candidates
      .filter(
        (c) =>
          !altUnsafe(c.alt) &&
          !excludeUrls.has(normalizeImageUrlForCompare(c.url)) &&
          // 603-POST-AUDIT DOMAIN ANCHOR: a replacement must carry at least
          // ONE fitness/nutrition domain token. The measured false friends
          // (skiing children, seagulls, Giza pyramids, toy frog, Hulk
          // figurine, motivational lightbox) all matched ONE generic query
          // word ("beginner"/"better"/"overload") with ZERO domain content —
          // the 0.5 floor alone cannot see that. Honest skip when the whole
          // pool is off-domain (never random).
          hasFitnessDomainSignal(c.alt),
      )
      .map((c) => ({ c, rel: imageAltRelevance(q, c.alt) }))
      .sort((a, b) => b.rel - a.rel);
    // 1st pass — SUBJECT ANCHOR (603-post-audit, first post-fix DRY-run
    // catch): the query's HEAD word is its subject ("sauna muscle
    // recovery" — sauna). The 0.5 floor with a 3-token query prefers
    // generic-token matchers (a leg-cramp photo carrying "muscle" +
    // "recovery") over the TRUE subject image (a sauna room whose alt
    // carries only "sauna" = 0.33). The anchor pass runs FIRST: a
    // candidate sharing the query's head token with at least a third of
    // the query's tokens as overlap wins before any generic floor-passer.
    // All other guards still apply (safety + domain + exclusion +
    // near-dup + visual memory). NEAR-DUP-FLUX: the guard now also
    // rejects UNVERIFIABLE (null-signature) candidates in every pass.
    const SUBJECT_ANCHOR_RELEVANCE = 0.3;
    const headWord = (q.toLowerCase().match(/[a-z][a-z-]{2,}/) || [])[0] ?? "";
    const headVariants = headWord ? tokenVariants(headWord) : new Set<string>();
    const altHasHead = (alt: string) => {
      // hyphens stay INSIDE tokens (the muscle-car smuggling class —
      // compounds match hyphen-for-hyphen only)
      const toks = alt
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, " ")
        .split(/\s+/)
        .filter((w) => w.length > 2);
      return toks.some((t) => {
        const tv = tokenVariants(t);
        return [...headVariants].some((v) => tv.has(v));
      });
    };
    if (headWord) {
      for (const { c } of safe) {
        const rel = imageAltRelevance(q, c.alt);
        if (rel < SUBJECT_ANCHOR_RELEVANCE) break; // sorted — nothing below
        if (!altHasHead(c.alt)) continue;
        if (
          !visuallySafePick(
            c.url,
            sigs.get(c.url) ?? null,
            c.creator,
            knownHashes,
            visualMemory,
            true,
          )
        )
          continue;
        return { url: c.url, alt: c.alt || q, credit: c.credit, photoId: c.photoId ?? null };
      }
    }
    // 2nd pass: relevance floor + no near-duplicate against history +
    // TRUE-VISUAL-DIVERSITY: not visually related to the repair memory
    // (family/same-session — the same person/scene must not re-enter).
    // The REPLACEMENT floor is STRICTER than the selection floor
    // (REMEDIATION_RELEVANCE_FLOOR, half the query's tokens): a swap is
    // only honest when the alternative is CLEARLY on-topic — the owner
    // law «لا تستبدل الصور عشوائيًا» (a weak-topic swap of an existing
    // cover is a regression, not a repair).
    for (const { c, rel } of safe) {
      if (rel < REMEDIATION_RELEVANCE_FLOOR) break; // sorted — nothing better below
      if (
        !visuallySafePick(
          c.url,
          sigs.get(c.url) ?? null,
          c.creator,
          knownHashes,
          visualMemory,
          true,
        )
      )
        continue;
      return { url: c.url, alt: c.alt || q, credit: c.credit, photoId: c.photoId ?? null };
    }
    // 3rd pass: floor-passing only (near-dup tolerated vs starving —
    // but a VISUAL FAMILY of the replaced photo never re-enters: the
    // owner would see the same image again). The domain anchor keeps
    // guarding here too — a floor pass without domain content is still
    // a false friend. NEAR-DUP-FLUX: the shared guard now covers this
    // pass TOO (near-dup of any known hash + family of the memory +
    // unverifiable-null skip) — the old code skipped the knownHashes
    // near-dup check here entirely, the second structural hole the
    // byte-identical Pixabay re-pick slipped through.
    const floorPassing = safe.filter(
      (s) => s.rel >= REMEDIATION_RELEVANCE_FLOOR && hasFitnessDomainSignal(s.c.alt),
    );
    for (const s of floorPassing) {
      if (
        !visuallySafePick(
          s.c.url,
          sigs.get(s.c.url) ?? null,
          s.c.creator,
          knownHashes,
          visualMemory,
          false,
        )
      )
        continue;
      return { url: s.c.url, alt: s.c.alt || q, credit: s.c.credit, photoId: s.c.photoId ?? null };
    }
  }
  return null;
}

async function flushCache(slug: string, language: string): Promise<boolean> {
  if (!CRON_SECRET) {
    flushesSkipped += 1;
    return false;
  }
  try {
    const res = await fetch(
      `${SITE_URL}/api/cron/blog/flush-cache?slug=${encodeURIComponent(slug)}&language=${language}`,
      { headers: { Authorization: `Bearer ${CRON_SECRET}` }, signal: AbortSignal.timeout(20_000) },
    );
    if (res.ok) {
      flushesOk += 1;
      return true;
    }
    warn(`flush-cache ${language}/${slug} → HTTP ${res.status}`);
    flushesSkipped += 1;
    return false;
  } catch (e) {
    warn(`flush-cache ${language}/${slug} failed: ${e instanceof Error ? e.message : e}`);
    flushesSkipped += 1;
    return false;
  }
}

/** Build the SHARED visual memory: every live cover's URL + FULL
 *  signature (cached downloads — the same fingerprints Phase A just
 *  registered). Feeds both repair phases; a candidate related to ANY
 *  live cover's visual family is rejected for replacement picks.
 *  FINAL-PHASE: creator evidence is merged from the REGISTRY (backfilled
 *  by Phase A2 / carried by P3 registrations) — the same-session guard
 *  needs BOTH sides' creator, and a null side disarms it. */
async function buildGlobalVisualMemory(): Promise<VisualMemory> {
  const memory: VisualMemory = { urls: new Set(), signatures: [], assets: [] };
  // registry creator evidence first (url → creator).
  const creatorByNormUrl = new Map<string, string | null>();
  try {
    const { data: reg } = await supabase
      .from("image_asset_registry")
      .select("normalized_url, creator")
      .not("creator", "is", null)
      .limit(5000);
    for (const r of (reg ?? []) as Array<{ normalized_url: string; creator: string | null }>) {
      if (r.normalized_url && r.creator) creatorByNormUrl.set(r.normalized_url, r.creator);
    }
    log(`visual memory: ${creatorByNormUrl.size} registry creator evidence row(s)`);
  } catch {
    // fail-soft — the guard degrades to signature-only evidence.
  }
  const { data: posts, error } = await supabase
    .from("blog_posts")
    .select("featured_image, content, is_published")
    .eq("is_published", true)
    .limit(500);
  if (error || !posts) {
    warn(`visual memory build failed (degraded to URL-only): ${error?.message ?? "no data"}`);
    return memory;
  }
  const remember = async (rawUrl: string) => {
    const key = normalizeImageUrlForCompare(rawUrl);
    await rememberUrl(memory, rawUrl, key ? (creatorByNormUrl.get(key) ?? null) : null);
  };
  for (const p of posts as Array<{ featured_image: string | null; content: string }>) {
    if (p.featured_image) await remember(p.featured_image);
    for (const u of bodyImageUrls(p.content)) await remember(u);
  }
  log(`visual memory: ${memory.urls.size} URLs · ${memory.signatures.length} signatures`);
  return memory;
}

async function phaseDedupRepair(globalMemory?: VisualMemory): Promise<void> {
  log(`PHASE B — duplicate-cover repair ${DRY_RUN ? "(DRY RUN)" : "(APPLY)"}`);
  if (!PEXELS_KEY && !DRY_RUN) {
    // Fail fast per the IMAGE SOURCE LAW — never silently randomize.
    warn("PEXELS_API_KEY missing — repair cannot source real photos (exit)");
    process.exit(2);
  }
  const { data: posts, error } = await supabase
    .from("blog_posts")
    .select("id, slug, language, title, focus_keyword, category, featured_image, published_at, linked_post_id, content")
    .eq("is_published", true)
    .order("published_at", { ascending: true })
    .limit(500);
  if (error || !posts) {
    warn(`blog_posts read failed: ${error?.message ?? "no data"}`);
    failures += 1;
    return;
  }
  const rows = posts as BlogRow[];

  // Group by normalized cover URL; map pair twins so deliberate cover
  // shares between linked twins are NOT treated as defects.
  const byUrl = new Map<string, BlogRow[]>();
  for (const r of rows) {
    const key = normalizeImageUrlForCompare(r.featured_image || "");
    if (!key) continue;
    if (!byUrl.has(key)) byUrl.set(key, []);
    byUrl.get(key)!.push(r);
  }
  const partnerIds = new Set<string>();
  for (const r of rows) {
    if (r.linked_post_id) {
      partnerIds.add(r.id);
      const twin = rows.find((x) => x.id === r.linked_post_id);
      if (twin) partnerIds.add(twin.id);
    }
  }

  // Global exclusion = every live cover + every body image (post-repair
  // state must not introduce NEW duplicates against ANY live usage).
  const excludeUrls = new Set<string>();
  const knownHashes: Array<{ hash: string; url: string }> = [];
  for (const r of rows) {
    const key = normalizeImageUrlForCompare(r.featured_image || "");
    if (key) excludeUrls.add(key);
    for (const u of bodyImageUrls(r.content)) {
      const k = normalizeImageUrlForCompare(u);
      if (k) excludeUrls.add(k);
    }
  }

  const repairs: Array<{ row: BlogRow; oldUrl: string; newUrl: string; newAlt: string; credit: string; photoId: string | null }> = [];
  const sharedMemory: VisualMemory = globalMemory ?? { urls: new Set(), signatures: [], assets: [] };
  for (const [key, group] of byUrl) {
    // pair twins inside one group are ONE deliberate usage cluster —
    // count them as a single "keeper" cluster, not duplicates.
    const clusters: BlogRow[][] = [];
    for (const r of group) {
      const cluster = clusters.find((c) =>
        c.some((x) => x.linked_post_id === r.id || r.linked_post_id === x.id),
      );
      if (cluster) cluster.push(r);
      else clusters.push([r]);
    }
    if (clusters.length < 2) continue; // one cluster = one deliberate usage
    groupsDetected += 1;
    // keeper = the cluster whose EARLIEST publish date is oldest.
    clusters.sort((a, b) =>
      String(a[0].published_at ?? "").localeCompare(String(b[0].published_at ?? "")),
    );
    const [keeper, ...loserClusters] = clusters;
    log(
      `duplicate group ${key.split("/").pop()} — keeper ${keeper[0].language}/${keeper[0].slug} ` +
        `(${group.length} rows / ${clusters.length} clusters)`,
    );
    for (const cluster of loserClusters) {
      for (const r of cluster) {
        const pick = await pickReplacementCover(r, excludeUrls, knownHashes, sharedMemory);
        if (!pick) {
          repairSkippedNoCandidate += 1;
          warn(`NO safe relevant candidate for ${r.language}/${r.slug} — SKIPPED honestly (not forced)`);
          continue;
        }
        // COVER-ALT-INTEGRITY (owner order 2026-12-27): the alt TRAVELS
        // WITH THE IMAGE and in the ROW'S language — AR rows get the
        // screened stock alt TRANSLATED to MSA via blog:cover-alt-ar
        // (title as the honest same-language fallback on translation
        // failure; NEVER the raw English alt — the measured 20-row
        // EN/mixed class). EN rows keep the screened stock alt.
        const newAlt = await localizedCoverAlt({
          pickAlt: pick.alt,
          language: r.language,
          fallbackText: r.title,
        });
        repairPlanned += 1;
        repairs.push({ row: r, oldUrl: r.featured_image || "", newUrl: pick.url, newAlt, credit: pick.credit, photoId: pick.photoId ?? null });
        const k = normalizeImageUrlForCompare(pick.url);
        if (k) excludeUrls.add(k);
        const h = (await signatureImageUrl(pick.url))?.dhash ?? null;
        if (h) knownHashes.push({ hash: h, url: pick.url });
        // CROSS-PHASE PICK MEMORY (measured gap 2026-12-26): a Phase-B
        // pick must enter the SHARED visual memory immediately, or the
        // later Phase-C run — which rebuilds its exclusion from this
        // same memory object — can pick a lookalike of it (the
        // athlete-runner near-duplicate pair created across B→C).
        await rememberUrl(sharedMemory, pick.url);
        log(
          `  ${r.language}/${r.slug}: ${r.featured_image?.split("/").pop()} → ${pick.url.split("/").pop()} (alt: ${newAlt.slice(0, 60)})`,
        );
      }
    }
  }
  log(
    `groups=${groupsDetected} planned=${repairPlanned} skipped=${repairSkippedNoCandidate}`,
  );

  // REPAIR_SLUGS — the directed re-repair arm (the false-friend class: a
  // semantic mismatch that slipped the floor — e.g. a "railway station in
  // Split, Croatia" photo on a training-split article). These rows re-source
  // even though they are no longer DUPLICATED: their CURRENT cover is added
  // to the exclusion so the bad pick can never re-enter. Honest skip when
  // no safe relevant candidate exists (never random).
  const forceSlugs = (process.env.REPAIR_SLUGS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  for (const fs of forceSlugs) {
    const r = rows.find((x) => x.slug === fs);
    if (!r) {
      warn(`REPAIR_SLUGS: ${fs} not found among published rows — skipped`);
      continue;
    }
    if (r.featured_image) {
      const k = normalizeImageUrlForCompare(r.featured_image);
      if (k) excludeUrls.add(k);
    }
    const pick = await pickReplacementCover(r, excludeUrls, knownHashes, sharedMemory);
    if (!pick) {
      repairSkippedNoCandidate += 1;
      warn(`REPAIR_SLUGS: NO safe relevant candidate for ${r.language}/${r.slug} — SKIPPED honestly`);
      continue;
    }
    // COVER-ALT-INTEGRITY: same law as the duplicate-group arm — AR rows'
    // alt is the TRANSLATED description (title fallback), never raw English.
    const newAlt = await localizedCoverAlt({
      pickAlt: pick.alt,
      language: r.language,
      fallbackText: r.title,
    });
    repairPlanned += 1;
    repairs.push({ row: r, oldUrl: r.featured_image || "", newUrl: pick.url, newAlt, credit: pick.credit, photoId: pick.photoId ?? null });
    const k = normalizeImageUrlForCompare(pick.url);
    if (k) excludeUrls.add(k);
    const h = (await signatureImageUrl(pick.url))?.dhash ?? null;
    if (h) knownHashes.push({ hash: h, url: pick.url });
    // same cross-phase pick memory law as the duplicate-group arm
    await rememberUrl(sharedMemory, pick.url);
    log(
      `  REPAIR ${r.language}/${r.slug}: ${r.featured_image?.split("/").pop()} → ${pick.url.split("/").pop()} (alt: ${newAlt.slice(0, 60)})`,
    );
  }
  if (forceSlugs.length > 0) {
    log(`force-repair slugs=${forceSlugs.length} (planned total=${repairPlanned})`);
  }

  if (DRY_RUN) {
    log("DRY RUN — zero writes (re-run with DRY_RUN=0 to apply)");
    return;
  }

  // APPLY — one write per repaired row: featured_image + cover_alt +
  // updated_at. 603-POST-AUDIT: the alt TRAVELS WITH THE IMAGE (the
  // editor path's own law — fetch-images route writes featured_image +
  // cover_alt together). The two 603 APPLY runs changed 46 covers without
  // cover_alt, leaving every repaired row with an alt describing the OLD
  // photo — VLM-audited live: 44/44 stale or misleading (e.g. "Adult man
  // in modern kitchen…" over a pills pile).
  for (const rp of repairs) {
    const { error: updErr } = await supabase
      .from("blog_posts")
      .update({
        featured_image: rp.newUrl,
        cover_alt: rp.newAlt,
        updated_at: new Date().toISOString(),
      })
      .eq("id", rp.row.id)
      .eq("featured_image", rp.oldUrl); // exact-value guard: refuse a row that moved under us
    if (updErr) {
      failures += 1;
      warn(`APPLY failed ${rp.row.language}/${rp.row.slug}: ${updErr.message}`);
      continue;
    }
    repairApplied += 1;
    await registerSighting(rp.newUrl, "blog", rp.newAlt, rp.credit, rp.photoId);
    await flushCache(rp.row.slug, rp.row.language);
  }
  log(`applied=${repairApplied}/${repairPlanned} flushOk=${flushesOk} flushSkipped=${flushesSkipped}`);
}

/* ═══════════════ PHASE C — TRUE-VISUAL-DIVERSITY family repair ═══════════════ */

/**
 * The visual-family repair arm (owner order TRUE-VISUAL-DIVERSITY
 * 2026-12-27: «ما زالت الصور تتكرر في الأشخاص والموديلات والمشاهد
 * والزوايا حتى عندما تختلف الروابط»).
 *
 * Measured live 2026-12-27: URL-uniqueness work left 14 visual families
 * (37 lookalike covers) on the live site — worst: 4 near-identical
 * "fork + measuring tape" covers on 4 unrelated articles and
 * same-photographer same-session batches (adjacent stock ids) spread
 * across different articles.
 *
 * Method: fingerprint EVERY published cover with the FULL
 * multi-signature (dhash/ahash/phash/palette — visual-diversity.ts),
 * cluster into visual families (average linkage, no chaining), and for
 * every family spanning UNRELATED articles keep the EARLIEST-published
 * cluster (pair twins still count as ONE deliberate cluster — the pair
 * cover law) and re-source every later member through the full unified
 * pipeline with the family's own signatures in the exclusion memory (a
 * lookalike of the replaced photo can never re-enter). Honest skip per
 * article when no safe relevant candidate exists — NEVER random.
 */
async function phaseVisualFamilyRepair(
  globalMemory: VisualMemory,
): Promise<void> {
  log(`PHASE C — visual-family repair ${DRY_RUN ? "(DRY RUN)" : "(APPLY)"}`);
  if (!PEXELS_KEY && !DRY_RUN) {
    warn("PEXELS_API_KEY missing — visual repair cannot source real photos (exit)");
    process.exit(2);
  }
  const { data: posts, error } = await supabase
    .from("blog_posts")
    .select("id, slug, language, title, focus_keyword, category, featured_image, published_at, linked_post_id, content")
    .eq("is_published", true)
    .order("published_at", { ascending: true })
    .limit(500);
  if (error || !posts) {
    warn(`blog_posts read failed: ${error?.message ?? "no data"}`);
    failures += 1;
    return;
  }
  const rows = posts as BlogRow[];

  // Distinct covers with their signatures (cached downloads).
  const coverByKey = new Map<string, BlogRow[]>();
  for (const r of rows) {
    const key = normalizeImageUrlForCompare(r.featured_image || "");
    if (!key) continue;
    if (!coverByKey.has(key)) coverByKey.set(key, []);
    coverByKey.get(key)!.push(r);
  }
  // NEAR-DUP-FLUX (2026-12-28) — AUDIT↔CHANNEL PARITY: the post-apply
  // visual audit (post-apply-visual-audit.mts) clusters with the
  // registry's CREATOR evidence, so its same-session families count as
  // debt; Phase C used to cluster signatures only and under-detected
  // (measured live: audit 12 families vs channel 3). The registry
  // creator map rides the clusterable entries now — the same
  // methodology on both sides, as the audit's own header promises.
  const creatorByNormUrl = new Map<string, string | null>();
  try {
    const { data: reg } = await supabase
      .from("image_asset_registry")
      .select("normalized_url, creator")
      .not("creator", "is", null)
      .limit(5000);
    for (const r of (reg ?? []) as Array<{ normalized_url: string; creator: string | null }>) {
      if (r.normalized_url && r.creator) creatorByNormUrl.set(r.normalized_url, r.creator);
    }
  } catch {
    // fail-soft — clustering degrades to signature-only evidence.
  }
  const clusterable: Array<{
    key: string;
    signature: VisualSignature | null;
    url: string;
    creator: string | null;
  }> = [];
  for (const [key, rs] of coverByKey) {
    const sig = await signatureImageUrl(rs[0].featured_image || "");
    clusterable.push({
      key,
      signature: sig,
      url: rs[0].featured_image || "",
      creator: creatorByNormUrl.get(key) ?? null,
    });
  }
  log(`fingerprinted ${clusterable.filter((c) => c.signature).length}/${clusterable.length} covers`);

  // Average-linkage visual families.
  const families = clusterVisualFamilies(clusterable);
  visualFamiliesDetected = families.length;
  visualFamilyMembers = families.reduce((a, f) => a + f.length, 0);
  log(`visual families (2+ lookalike covers): ${families.length} — members total ${visualFamilyMembers}`);

  // Exclusion = every live URL (covers + bodies) + this run's picks.
  const excludeUrls = new Set<string>(globalMemory.urls);
  const knownHashes: Array<{ hash: string; url: string }> = [];
  for (const m of globalMemory.signatures) knownHashes.push({ hash: m.sig.dhash, url: m.url });
  const memory: VisualMemory = {
    urls: excludeUrls,
    signatures: [...globalMemory.signatures],
    assets: [...globalMemory.assets],
  };

  const repairs: Array<{ row: BlogRow; oldUrl: string; newUrl: string; newAlt: string; credit: string; photoId: string | null }> = [];
  for (const fam of families) {
    // Article clusters inside the family: pair twins = ONE cluster.
    const clusters: BlogRow[][] = [];
    for (const key of fam) {
      for (const r of coverByKey.get(key) ?? []) {
        const cluster = clusters.find((c) =>
          c.some((x) => x.linked_post_id === r.id || r.linked_post_id === x.id),
        );
        if (cluster) cluster.push(r);
        else clusters.push([r]);
      }
    }
    if (clusters.length < 2) continue; // one article cluster = deliberate
    // keeper = earliest-published cluster (its SEO history is oldest).
    clusters.sort((a, b) =>
      String(a[0].published_at ?? "").localeCompare(String(b[0].published_at ?? "")),
    );
    const [keeper, ...loserClusters] = clusters;
    log(
      `visual family (${fam.length} covers) — keeper ${keeper[0].language}/${keeper[0].slug}; ` +
        `repairing ${loserClusters.length} later cluster(s)`,
    );
    for (const cluster of loserClusters) {
      // PAIR-COVER LAW (owner order §3): a linked twin cluster shares
      // ONE cover — repair it AS A UNIT (one pick applied to every row
      // of the cluster) or skip it honestly. Per-row repair would split
      // the twins' shared cover apart.
      const pick = await pickReplacementCover(cluster[0], excludeUrls, knownHashes, memory);
      if (!pick) {
        visualRepairSkipped += 1;
        warn(`NO safe relevant candidate for ${cluster[0].language}/${cluster[0].slug} (+${cluster.length - 1} twin row(s)) — SKIPPED honestly (not forced)`);
        continue;
      }
      for (const r of cluster) {
        visualRepairPlanned += 1;
        // COVER-ALT-INTEGRITY: same law as Phase B — the AR rows' alt is
        // the TRANSLATED description (title fallback), never raw English.
        const newAlt = await localizedCoverAlt({
          pickAlt: pick.alt,
          language: r.language,
          fallbackText: r.title,
        });
        repairs.push({ row: r, oldUrl: r.featured_image || "", newUrl: pick.url, newAlt, credit: pick.credit, photoId: pick.photoId ?? null });
        log(
          `  ${r.language}/${r.slug}: ${r.featured_image?.split("/").pop()} → ${pick.url.split("/").pop()} (alt: ${newAlt.slice(0, 60)})`,
        );
      }
      await rememberUrl(memory, pick.url);
    }
  }

  if (DRY_RUN) {
    log("DRY RUN — zero writes (re-run with DRY_RUN=0 to apply)");
    return;
  }

  for (const rp of repairs) {
    const { error: updErr } = await supabase
      .from("blog_posts")
      .update({
        featured_image: rp.newUrl,
        // 603-POST-AUDIT: same alt-travels-with-the-image law as Phase B
        // (the editor path precedent) — a cover swap without its alt
        // leaves a misleading description behind.
        cover_alt: rp.newAlt,
        updated_at: new Date().toISOString(),
      })
      .eq("id", rp.row.id)
      .eq("featured_image", rp.oldUrl); // exact-value guard
    if (updErr) {
      failures += 1;
      warn(`APPLY failed ${rp.row.language}/${rp.row.slug}: ${updErr.message}`);
      continue;
    }
    visualRepairApplied += 1;
    await registerSighting(rp.newUrl, "blog", rp.newAlt, rp.credit, rp.photoId);
    await flushCache(rp.row.slug, rp.row.language);
  }
  log(`visual repair applied=${visualRepairApplied}/${visualRepairPlanned} skipped=${visualRepairSkipped}`);
}


/* ═══════════════ PHASE D — cover-alt resync (603 post-audit) ═══════════════ */

/**
 * The 46 cover writes of the two 603 APPLY runs (and every earlier
 * remediation repair) changed featured_image WITHOUT cover_alt — the
 * VLM-audited live result: 44/44 repaired rows carry an alt describing
 * the OLD photo ("Adult man in modern kitchen…" over a pills pile,
 * "Athlete performing push-ups…" over a barbell bench photo) or a bare
 * title-dump. Phase A's backfill then propagates the stale alt into the
 * registry (register_image_usage overwrites alt with the non-null
 * cover_alt), so the lie compounds every run.
 *
 * Phase D restores truth for the measured rows: per-image descriptions
 * verified against the ACTUAL cover photos (vision-model audit
 * 2026-12-27, evidence in the 603-post-audit worklog entry — one VLM
 * "shows" sentence per image, Arabic for AR rows). Guarded by the
 * CURRENT featured_image (imageHash must appear in it) so a row that
 * moved on — e.g. re-repaired by Phase B in this same run — is skipped
 * honestly: the repair arms now carry their own alt. Idempotent by
 * construction (alt equality short-circuits).
 */
const ALT_PATCHES: Array<{
  lang: "ar" | "en";
  slug: string;
  imageHash: string;
  alt: string;
}> = [
  { lang: "ar", slug: "best-creatine-men-guide", imageHash: "g3aa837d1c9fee50", alt: "عبوة بيضاء تنسكب منها كبسولات جيلاتينية صفراء على سطح داكن عاكس" },
  { lang: "ar", slug: "best-creatine-supplement-for-women-guide", imageHash: "gda077ee96b3690b", alt: "كبسولات وأقراص مكملات غذائية متنوعة في علب مبطنة" },
  { lang: "ar", slug: "best-protein-supplement-women-ramadan", imageHash: "g35afa7dcc78fb9e", alt: "رجل بقميص رياضي يحمل عبوة مكمل بروتين ويرفع إبهامه على خلفية وردية" },
  { lang: "ar", slug: "best-protein-timing-after-workout", imageHash: "g698dddefc423598", alt: "حليب يُسكب من إبريق زجاجي في كوب في الهواء الطلق" },
  { lang: "ar", slug: "beta-alanine-guide-selection", imageHash: "pexels-photo-26781685", alt: "لقطة علوية لعلبة مكملات مفتوحة على خلفية بلون الخوخ" },
  { lang: "ar", slug: "bfr-training-guide", imageHash: "g6453a3dd1032be9", alt: "دمبلات خفيفة وحذاء رياضي وكرة تمارين على أرضية خشبية" },
  { lang: "ar", slug: "bmr-calculator-athletes", imageHash: "ga78c232c063ff62", alt: "مكعبات سكر أبيض متناثرة على سطح داكن" },
  { lang: "ar", slug: "calorie-cycling-fat-loss-guide", imageHash: "g65373b37dbdd9a6", alt: "قدمة قياس تُقاس بها سماكة ساندويتش من خبز الحبوب الكاملة" },
  { lang: "ar", slug: "carb-needs-athletes-by-training-intensity", imageHash: "g3224513d4410020", alt: "لقطة قريبة لمعكرونة فارفالي جافة تملأ الإطار" },
  { lang: "ar", slug: "creatine-beginners-guide", imageHash: "gdc112f91dd376ac", alt: "أقراص مكمل بيضاء تنسكب من عبوة بلاستيكية على خلفية صفراء" },
  { lang: "ar", slug: "fat-burners-effectiveness-scientific-comparison", imageHash: "g5e76bb9d7160d00", alt: "ثلاث تفاحات على سطح داكن عاكس بإضاءة درامية" },
  { lang: "ar", slug: "fiber-supplements-athletes-gut-muscle-guide", imageHash: "gb7874437c585da0", alt: "قرص فوّار يذوب في كوب ماء بجوار دمبل أزرق" },
  { lang: "ar", slug: "hiit-strength-training-fat-loss-guide", imageHash: "g41802e7778628c7", alt: "رف دمبلات في صالة رياضية بإضاءة ناعمة ونباتات في الخلفية" },
  { lang: "ar", slug: "how-to-start-muscle-building-beginners", imageHash: "g16b7f8edd60f465", alt: "رياضي يمسك بارًا محمّلًا استعدادًا لتمرين الديدلفت في الصالة" },
  { lang: "ar", slug: "maintain-muscle-prevent-injuries-aggressive-weight-loss", imageHash: "g28bf83ea5155057", alt: "عبوات مسحوق بروتين مكدسة على رف" },
  { lang: "ar", slug: "nutrition-training-athletes-over-40-metabolic-hormonal-adaptation", imageHash: "ge694879ba83daf3", alt: "شريحة لحم بقري طازجة بلون رخامي على سطح حجري" },
  { lang: "ar", slug: "pre-workout-supplements-performance-myths", imageHash: "pexels-photo-13327294", alt: "رياضي عضلي يجلس على مقعد بمضمار رياضي ممسكًا بقارورة خلاط ومكملاته" },
  { lang: "ar", slug: "protein-intake-calculator-muscle-build", imageHash: "g5d59f49e8688149", alt: "مكسرات متنوعة من لوز وجوز وكاجو على ألواح تقطيع خشبية" },
  { lang: "ar", slug: "reduce-water-retention-muscle-building", imageHash: "g2d77af6dd0f5388", alt: "خضروات طازجة مع رذاذ ماء منعش" },
  { lang: "ar", slug: "upper-lower-split-4-days-guide", imageHash: "g61d097578819fee", alt: "رجل عضلي يؤدي تمرين المتوازي في الهواء الطلق" },
  { lang: "en", slug: "12-week-dumbbell-band-muscle-plan", imageHash: "gf63af8d28fa8d0f", alt: "A hand reaching for a dumbbell on a gym rack full of dumbbells" },
  { lang: "en", slug: "adjust-training-volume-cut-muscle-retention", imageHash: "g322df39afc9bce8", alt: "A runner's legs jogging down an empty road toward a dramatic cloudy sky" },
  { lang: "en", slug: "beef-protein-vs-whey-isolate-muscle-comparison", imageHash: "g07d6a956eedfcd9", alt: "A platter of grilled beef steaks garnished with parsley on a rustic table" },
  { lang: "en", slug: "best-fiber-supplement-gut-health-muscle-2026", imageHash: "g161311b2dac2437", alt: "A macro shot of psyllium husk seeds scattered on a glass surface" },
  { lang: "en", slug: "best-protein-timing-after-workout-guide", imageHash: "g88d98ea14d6b2de", alt: "Red kidney beans arranged in a heart shape on a rustic wooden surface" },
  { lang: "en", slug: "build-muscle-without-supplements-guide", imageHash: "g29a741211214491", alt: "Two male bodybuilders posing on stage at a bodybuilding competition" },
  { lang: "en", slug: "protein-after-workout-grams-guide", imageHash: "g79843f38425b193", alt: "A glass pitcher and a glass of milk on a colorful tablecloth outdoors" },
  { lang: "en", slug: "protein-myths-busted-muscle-gain", imageHash: "g22f5be99196a217", alt: "Cooked salmon fillets garnished with scallions and sesame seeds on a white plate" },
  { lang: "ar", slug: "train-after-40-metabolic-health-muscle-retention", imageHash: "ge694879ba83daf3", alt: "A raw marbled beef steak lying on a metal surface" },
  // COVER-ALT-INTEGRITY batch (owner order 2026-12-27 — the 17 live
  // AR rows whose channel/stock alts were ENGLISH or mixed, VLM-verified
  // against the ACTUAL live images 2026-12-27: 17/17 no women/children;
  // 3 further rows of the measured 20 (supplement-labels · hiit · calories)
  // carry women in the IMAGE itself — they go through REPAIR_SLUGS
  // replacement, never an alt patch).
  { lang: "ar", slug: "home-gym-beginners-under-500-dollars", imageHash: "g55e6642a6ed96c2", alt: "سجادة يوغا خضراء ملفوفة ودمبل رمادي وزجاجة ماء على أرضية خشبية بجانب نافذة مشمسة" },
  { lang: "ar", slug: "home-muscle-building-guide-simple-weights", imageHash: "pexels-photo-7446617", alt: "شاب بقميص أبيض ونظارة يمسك دمبلين أحمرين ويمد ذراعيه نحو الكاميرا في المنزل" },
  { lang: "ar", slug: "muscle-building-home-workout-guide", imageHash: "pexels-photo-23224742", alt: "شاب يرفع دمبلًا أزرق في غرفة منزلية خلفها رف خشبي ونباتات" },
  { lang: "ar", slug: "cold-bath-home-wellness", imageHash: "pexels-photo-16718612", alt: "حنفية نحاسية كلاسيكية بجانب خرطوم دش فوق حوض استحمام أبيض بجدار بلاط بيج" },
  { lang: "ar", slug: "home-muscle-building-guide-no-equipment", imageHash: "pexels-photo-17956264", alt: "رجل يتخذ وضعية انطلاق بيدين على الأرض فوق أرضية خشبية بإضاءة درامية خافتة" },
  { lang: "ar", slug: "optimal-rest-periods-resistance-training", imageHash: "pexels-photo-3837754", alt: "رجل ملتحٍ يتمرن مستلقيًا على مقعد داخل صالة رياضية محاطة بالأجهزة" },
  { lang: "ar", slug: "women-bodyweight-muscle-workout", imageHash: "pexels-photo-8033013", alt: "رجل يؤدي تمرين الضغط داخل منزله مع رفع قدميه على كرة لياقة" },
  { lang: "ar", slug: "fat-burning-macro-diet-plan", imageHash: "pexels-photo-5910773", alt: "شوكة وملعقة معدنيتان على خلفية بيضاء بينهما قطع حروف وردية" },
  { lang: "ar", slug: "how-many-hours-sleep-for-muscle-growth", imageHash: "pexels-photo-8637970", alt: "رجل بقميص أحمر طويل الأكمام يضبط ساعة رياضية على معصمه فوق طريق ساحلي" },
  { lang: "ar", slug: "4-week-beginner-muscle-building-plan-guide", imageHash: "g45dfe0a2b5accdb", alt: "ذراع رجل بقميص أزرق داكن ترفع دمبلًا داخل صالة رياضية خلفها صف دمبلات" },
  { lang: "ar", slug: "protein-distribution-daily-meals-muscle-building", imageHash: "pexels-photo-11161463", alt: "طاولة فطور عليها أطباق تقليدية وفاكهة وخبز وإبريق أبيض دون أشخاص" },
  { lang: "ar", slug: "bmr-calculator-athletes", imageHash: "g3a90bd3a5287de1", alt: "ثلاث تفاحات حمراء على خلفية بيضاء حول إحداها شريط قياس أزرق" },
  { lang: "ar", slug: "creatine-brain-muscle-over-50-science-guide", imageHash: "pexels-photo-37407055", alt: "جدار من الطوب الأحمر عليه لافتة زرقاء تحمل الرقم خمسين وتظلله أشجار" },
  { lang: "ar", slug: "home-muscle-gain-8-weeks", imageHash: "pexels-photo-23224745", alt: "رجل يؤدي تمرين الطعن في غرفة معيشة خلفها أريكة ورفوف خشبية ونباتات" },
  { lang: "ar", slug: "water-intake-athlete-guide", imageHash: "pexels-photo-4920438", alt: "رجل ملتحٍ بقميص أبيض يجلس على الإسفلت رافعًا قارورة ماء شفافة نحو الكاميرا" },
  { lang: "ar", slug: "progressive-overload-without-weights-guide", imageHash: "g3d3b7e9fbfc207b", alt: "دمبلان أزرقان على طاولة خلفهما ميزان وكرة تمرين وحذاء رياضي أسود" },
  { lang: "ar", slug: "sleep-recovery-gym-results", imageHash: "pexels-photo-3917335", alt: "رجل بقميص أسود بلا أكمام يجلس متعبًا على مقعد صالة أوزان ويمسح جبهته" },

  // ALT-QUALITY BATCH (owner order 2026-12-28 «سلامة أوصاف الصور التاريخية»):
  // the measured 79 published rows whose cover_alt EQUALED the title. Each was
  // audited with the vision model against the ACTUAL cover photo (2026-12-28,
  // one concrete what-is-shown sentence per image, AR for AR rows / EN for EN
  // rows — no guessing, no outside context). 78 of the 79 are PROVEN-WEAK: the
  // title is a question/guide phrase that does not describe the visible image.
  // The 79th (en/hiit-home-fat-burning-workout) is honestly EXCLUDED — its main
  // subject is a woman, and describing her would need female wording the alt
  // law forbids; its remedy is the REPAIR_SLUGS re-source arm (attempted in the
  // same APPLY run), never an alt patch. Rows re-sourced by Phase B/C of the
  // same run carry their pick's own alt — the image-hash CAS guard skips them
  // honestly.
  { lang: "ar", slug: "best-dynamic-stretching-before-gym", imageHash: "pexels-photo-32610333", alt: "رف معدني في صالة رياضية مليء بكرات لياقة سوداء وأقراص أوزان ملونة ومعدات تدريب متناثرة على الأرض" },
  { lang: "ar", slug: "best-dynamic-stretching-exercises-athletes-injury-prevention", imageHash: "pexels-photo-7187860", alt: "رجل بقميص بنفسجي وشورت أسود يتمرن إطالة واضعًا ذراعيه على سياج معدني أخضر بجانب مضمار ألعاب قوى في يوم مشمس" },
  { lang: "ar", slug: "best-omega-3-supplement-athletes", imageHash: "pexels-photo-29300543", alt: "أربع كبسولات هلامية ذهبية شفافة على سطح عاكس وخلفها وعاء أبيض مقلوب على خلفية داكنة" },
  { lang: "ar", slug: "best-protein-supplement-ramadan", imageHash: "pexels-photo-4378521", alt: "رجل بقميص أسود يمسك بيديه زجاجة شاي شفافة بغطاء أحمر أمام خلفية طبيعية ضبابية" },
  { lang: "ar", slug: "body-recomposition-guide-fat-loss-muscle-gain", imageHash: "pexels-photo-10143151", alt: "قطعتا صدر دجاج نيء على لوح تقطيع خشبي مرشوش بأعشاب مجففة وبجانبهما ثلاث حبات طماطم كرزية حمراء" },
  { lang: "ar", slug: "calculate-daily-calories-muscle-gain-beginners-guide", imageHash: "ge97dcbd1a6ebfe69", alt: "أربعة أطفال يتزلجون على منحدر ثلجي واسع بين أشجار عارية تحت سماء فاتحة" },
  { lang: "ar", slug: "calculate-daily-calories-weight-loss-muscle-gain", imageHash: "pexels-photo-5751072", alt: "فلفلة حلوة برتقالية على خلفية بنفسجية يلتف حولها شريط قياس أصفر بأرقام سوداء" },
  { lang: "ar", slug: "calorie-macro-guide-muscle-fat", imageHash: "pexels-photo-10795063", alt: "شاب يؤدي تمرين الضغط على سطح خارجي بأرضية خشبية وخلفه نباتات ومظلات خضراء وسور معدني" },
  { lang: "ar", slug: "carb-loading-plan-competition", imageHash: "pexels-photo-12499380", alt: "طاولة خشبية عليها طبق بشرائح تفاح وورقة جداول يدوية بقلم أسود وكوب ماء شفاف ومصباح قديم" },
  { lang: "ar", slug: "chest-muscle-bodyweight-home", imageHash: "pexels-photo-4939930", alt: "يد تفتح غطاء صندوق خشبي صغير منقوش على شكل كنز ويدخل الضوء إلى داخله" },
  { lang: "ar", slug: "chest-muscle-home-workout-guide", imageHash: "pexels-photo-5714312", alt: "رجل ملتحٍ يُقاس محيط صدره بشريط قياس وردي على خلفية بيضاء" },
  { lang: "ar", slug: "choose-best-wearable-sleep-tracker-athletes", imageHash: "pexels-photo-27609746", alt: "ساعة ذكية سوداء على معصم تعرض شاشة إحصاءات نوم مع رسم بياني أعمدة بنفسجية وصفراء" },
  { lang: "ar", slug: "choose-creatine-women-guide", imageHash: "pexels-photo-3850684", alt: "ثلاثة أوعية على سطح رخامي أبيض تحتوي كبسولات بيجية وبيضاء بأشكال مختلفة" },
  { lang: "ar", slug: "choose-vitamin-d-supplement-athletes", imageHash: "pexels-photo-39724369", alt: "يد تمسك علبة سوداء دائرية مقسومة إلى ثلاثة أقسام فيها حبوب برتقالية وأقراص بيضاء وكبسولات طويلة" },
  { lang: "ar", slug: "choose-weightlifting-shoes-men", imageHash: "pexels-photo-703010", alt: "ساقا شخص بحذاء رياضي ملون وجوارب مخططة داخل صالة رياضية ويد تمسك قرص وزن أسود على بار حديدي" },
  { lang: "ar", slug: "choose-whey-protein-ramadan-women", imageHash: "pexels-photo-7956582", alt: "رجل ملتحٍ بعمامة وقميص بيج يشرب ماء من كوب زجاجي أمام زخرفة هلال رمضان وشموع مضيئة" },
  { lang: "ar", slug: "common-fat-burning-mistakes", imageHash: "pexels-photo-5908643", alt: "قطع خشبية مرقمة بالأحرف اللاتينية مصفوفة على خلفية بيضاء في صفوف متراصة" },
  { lang: "ar", slug: "compare-whey-soy-protein-athletes", imageHash: "pexels-photo-33921585", alt: "وعاء مكمل أسود مطبوع على واجهته على سطح أمام خلفية ضبابية فيها قوارير ومرطبانات متعددة" },
  { lang: "ar", slug: "creatine-water-retention-scientific-analysis-beginners-guide", imageHash: "pexels-photo-4164512", alt: "رجل بقميص رمادي بلا أكمام يشرب من قارورة بلاستيكية داخل صالة رياضية بين حلقتي جمباز خشبيتين" },
  { lang: "ar", slug: "deload-week-guide", imageHash: "pexels-photo-6636371", alt: "يدا شخص بسترة بيج تمسك شريط قياس أصفر بأرقام سوداء والجسم في خلفية ضبابية" },
  { lang: "ar", slug: "design-diet-fat-loss-egyptian-lifestyle", imageHash: "pexels-photo-2377045", alt: "طبق أزرق فاتح مستدير على سطح أبيض تتوسطه مربعات فاتحة بحروف لاتينية سوداء وبجانبه ورقة سرخس خضراء" },
  { lang: "ar", slug: "healthy-high-protein-meals-office", imageHash: "pexels-photo-5446524", alt: "يد تحمل شوكة فوق طبق أبيض كبير من السلطة بالخس والأفوكادو والجبن والطماطم وبجانبه كوب عصير برتقال" },
  { lang: "ar", slug: "how-to-calc-daily-protein-athletes", imageHash: "pexels-photo-9122012", alt: "زجاجة ماء وردية ومعدات رياضية معدنية ودمبل وردية وكوب زجاجي مليء بحبوب الكورن فليكس والمكسرات على طاولة خشبية" },
  { lang: "ar", slug: "increase-muscle-mass-no-protein-supplements", imageHash: "gce99f0225cfa85cd", alt: "زجاجة دواء بيضاء بغطاء أصفر مقلوبة على سطح أزرق تتناثر منها أقراص وكبسولات ملونة" },
  { lang: "ar", slug: "is-creatine-harmful-to-kidneys-scientific-analysis", imageHash: "pexels-photo-8844391", alt: "يد ممدودة راحتها إلى الأعلى عليها أقراص بيضاء وكبسولات صفراء صغيرة على خلفية ضبابية" },
  { lang: "ar", slug: "muscle-group-frequency-optimal", imageHash: "pexels-photo-31652486", alt: "شاب يقف من الخلف ممسكًا عكازين بقميص ملون ووشاح أحمر على أرض ترابية عند الغروب" },
  { lang: "ar", slug: "nutrition-before-workout-guide", imageHash: "pexels-photo-1640768", alt: "ست حاويات زجاجية شفافة على سطح أبيض تحتوي أرزًا وخضارًا مطبوخًا وزبادي وتوتًا وفراولة وطبقات غرانولا بالفواكه" },
  { lang: "ar", slug: "pre-workout-meal-timing-muscle-performance-guide", imageHash: "pexels-photo-842545", alt: "سلطانية داكنة على لوح خشبي مليئة بسلطة خضراء وأفوكادو وشرائح لحم بصوص أصفر وبجانبها شوكة فضية" },
  { lang: "ar", slug: "progressive-weight-increase", imageHash: "pexels-photo-6550820", alt: "قدمان بجوربين أسودين فوق ميزان حمّام رقمي زجاجي أسود على أرضية خشبية فاتحة" },
  { lang: "ar", slug: "protein-supplements-veg-animal-comparison", imageHash: "pexels-photo-6339725", alt: "رجل أشقر يجلس على سجادة حمراء في صالة رياضية يشرب من زجاجة سوداء أمامه حاسوب محمول ودمبلان صغيران" },
  { lang: "ar", slug: "shoulder-strengthening-prevent-impingement-athletes-over-40", imageHash: "pexels-photo-209969", alt: "رجل ملتحٍ بقميص رمادي وشورت أسود وحذاء رياضي فيروزي يمارس تمرينًا على أرضية رمادية داكنة" },
  { lang: "ar", slug: "sleep-muscle-growth-science", imageHash: "pexels-photo-20379178", alt: "شخص مستلقٍ على مقعد بالأبيض والأسود تظهر عضلات ذراعيه البارزة وهو بقميص بلا أكمام ونظارة" },
  { lang: "ar", slug: "track-macros-without-scale-guide", imageHash: "pexels-photo-15555868", alt: "ثلاثة كتب تصميم جرافيكي بأغلفة ملونة واقفة على أريكة رمادية مزرقة" },
  { lang: "ar", slug: "weekly-fat-burning-diet-plan", imageHash: "pexels-photo-13865666", alt: "رجل ملتحٍ بقميص أزرق بلا أكمام داخل صالة رياضية يمسك بحبل جهاز رفع أثقال ويظهر انعكاسه في المرآة" },
  { lang: "en", slug: "12-week-progressive-overload-intermediate", imageHash: "pexels-photo-812733", alt: "A muscular man in a navy t-shirt squats outdoors holding a loaded barbell with heavy chains in a forested gym area" },
  { lang: "en", slug: "4-day-split-hypertrophy-fat-loss", imageHash: "pexels-photo-13211583", alt: "A muscular bald man in a maroon tank top performs a cable fly exercise in a gym" },
  { lang: "en", slug: "4-week-beginner-muscle-building-plan", imageHash: "pexels-photo-34043563", alt: "A muscular man seen from behind wears a backwards cap and over-ear headphones while lifting chrome dumbbells in a gym" },
  { lang: "en", slug: "best-injury-prevention-strategies-home-workouts", imageHash: "pexels-photo-209969", alt: "A man in a gray t-shirt and teal sneakers holds a plank-like position on a dark gym floor" },
  { lang: "en", slug: "best-plant-based-protein-powder-muscle-gain-2026", imageHash: "pexels-photo-7421385", alt: "Dried chickpeas scattered across a brown paper surface beside the corner of a white plate" },
  { lang: "en", slug: "best-time-to-take-creatine-guide", imageHash: "pexels-photo-39853423", alt: "A bearded young man in a brown shirt checks the smartwatch on his wrist at a desk with a laptop and sticky notes" },
  { lang: "en", slug: "best-time-to-take-magnesium-glycinate-for-sleep", imageHash: "pexels-photo-17604755", alt: "Three small amber pill bottles with white caps lie tilted on a mottled pink surface" },
  { lang: "en", slug: "best-wearable-sleep-tracking-athletes-guide", imageHash: "pexels-photo-24426021", alt: "A hairy forearm wears a smartwatch showing a paused workout with time and heart-rate metrics against a blurred forest background" },
  { lang: "en", slug: "budget-home-gym-equipment-comparison", imageHash: "pexels-photo-5622193", alt: "A digital kitchen scale, a bowl of cucumbers and lettuce, a red measuring tape, a tablet and a notebook arranged on a wooden table" },
  { lang: "en", slug: "calculate-daily-calories-fuel-fat-loss-bulking", imageHash: "pexels-photo-12499375", alt: "Sliced red apples on a cream plate beside a glass of water and a handwritten calorie tracking sheet on a wooden table" },
  { lang: "en", slug: "calculate-maintenance-calories-muscle-gain", imageHash: "pexels-photo-5837247", alt: "A man in a gray tank top and weightlifting belt stands under a loaded barbell on a squat rack in a backyard patio gym" },
  { lang: "en", slug: "calorie-cycling-fat-loss-diet", imageHash: "g5b3f0113096975f", alt: "A person's bare belly behind a wooden board holding a cheeseburger and a pile of french fries" },
  { lang: "en", slug: "choose-smart-scale-body-composition", imageHash: "pexels-photo-4474052", alt: "A pair of bare feet in dark denim hems stands on a vintage mechanical bathroom scale with a teal analog dial on white tiles" },
  { lang: "en", slug: "choose-smartwatch-fitness-tracking", imageHash: "pexels-photo-1682821", alt: "A wrist wears a rose-gold smartwatch showing the time and activity notifications against a blurred sunlit background" },
  { lang: "en", slug: "combine-hiit-strength-fat-loss-guide", imageHash: "pexels-photo-17093368", alt: "A dumbbell, two barbell collar clamps, a thick battle rope, a metal carabiner and a black weight plate arranged on a dark gym floor" },
  { lang: "en", slug: "common-protein-timing-mistakes-muscle-growth", imageHash: "pexels-photo-7615571", alt: "Pills, capsules and herbal powders arranged in small white bowls and corked glass vials on a green surface, viewed from above" },
  { lang: "en", slug: "creatine-cycling-long-term-gains", imageHash: "pexels-photo-16966305", alt: "A muscular man in a gray tank top holds a loaded barbell on a weightlifting competition floor" },
  { lang: "en", slug: "creatine-loading-strength-hypertrophy-guide", imageHash: "pexels-photo-5327520", alt: "The muscular torso of a man in a white tank top gripping a barbell across his shoulders in a dimly lit gym" },
  { lang: "en", slug: "debunking-dark-nutrition-supplement-trends", imageHash: "pexels-photo-2101261", alt: "An overhead arrangement of green onions, cucumbers, tomatoes, leafy greens, oranges, apples, a lemon and a pear on a black surface" },
  { lang: "en", slug: "deload-week-structure-strength-gains", imageHash: "pexels-photo-31197870", alt: "A dark steel building framework with cross beams and light fixtures silhouetted against a pale blue sky" },
  { lang: "en", slug: "does-creatine-make-you-gain-weight-water-retention-vs-muscle", imageHash: "pexels-photo-7811530", alt: "A man in a dark t-shirt and blue wristband stands on a gym floor beside a barbell loaded with black weight plates inside a squat rack" },
  { lang: "en", slug: "eaas-preserve-muscle-intermittent-fasting-science-review", imageHash: "pexels-photo-9574561", alt: "A white tiled laboratory room with a desk holding a microscope, a monitor and a telephone, plus a teal lab stool" },
  { lang: "en", slug: "heart-rate-monitor-fat-loss-guide", imageHash: "pexels-photo-28585010", alt: "A white Holter ECG monitor with color-coded electrode cables lies on printed ECG graph paper beside disposable electrode patches" },
  { lang: "en", slug: "hrv-overtraining-7day-plan-athletes", imageHash: "pexels-photo-1640771", alt: "Four clear meal-prep containers on a white surface hold rice, falafel-style balls, potatoes, carrots, chickpeas and kale" },
  { lang: "en", slug: "hrv-periodized-training-guide", imageHash: "pexels-photo-11589239", alt: "A gloved hand presses buttons on a laboratory balance holding a glass petri dish with blue-and-white capsules" },
  { lang: "en", slug: "improve-gut-health-muscle-gain-4-week-plan", imageHash: "pexels-photo-34043574", alt: "A man in a yellow t-shirt holds a dumbbell behind his neck with both arms in a dimly lit gym" },
  { lang: "en", slug: "intermittent-fasting-muscle-gain-workout-plan", imageHash: "g4997d0337fe1eca", alt: "A glass of water, two pieces of pale sponge cake and two crossed wooden sticks on a round woven bamboo plate" },
  { lang: "en", slug: "lose-belly-fat-without-losing-muscle-cardio-plan", imageHash: "pexels-photo-12499379", alt: "A printed calorie tracking sheet with a pen on a wooden table beside a plate of apple slices and a glass of water" },
  { lang: "en", slug: "macro-tracking-meal-prep-1800-fat-loss", imageHash: "pexels-photo-4730663", alt: "A silver fork lifts pesto-coated noodles above a white plate with pasta, greens and tomato pieces" },
  { lang: "en", slug: "optimize-preworkout-nutrition-evening-training", imageHash: "pexels-photo-33137126", alt: "White wooden letters are arranged across a pink and red watercolor-textured paper background" },
  { lang: "en", slug: "pilates-hypertrophy-muscle-building-guide", imageHash: "pexels-photo-6111587", alt: "A man lies on a Pilates Cadillac table gripping an overhead bar with raised arms in a bright studio with large windows" },
  { lang: "en", slug: "post-workout-recovery-meal-plan-7-recipes", imageHash: "pexels-photo-6659698", alt: "A plate holds bread spread with peanut butter topped with overlapping banana slices beside a wooden cutting board" },
  { lang: "en", slug: "pre-workout-nutrition-guide", imageHash: "pexels-photo-4378525", alt: "A man in a black shirt holds out a plastic shaker bottle with a red lid filled with a light protein drink outdoors" },
  { lang: "en", slug: "progressive-overload-no-weight", imageHash: "pexels-photo-17092542", alt: "A barbell loaded with black weight plates lies on a dark gym floor in front of a wood-paneled wall" },
  { lang: "en", slug: "protein-needs-ozempic-glp1-calculator-guide", imageHash: "pexels-photo-8669986", alt: "A black blood glucose meter sits on a white surface surrounded by colorful candies, a large syringe and a stethoscope" },
  { lang: "en", slug: "protein-per-day-muscle-build-plan", imageHash: "pexels-photo-18060194", alt: "A shirtless muscular man in a black cap lies on a gym bench lifting a dumbbell overhead in a dimly lit gym" },
  { lang: "en", slug: "schedule-cardio-muscle-gain-guide", imageHash: "pexels-photo-3888343", alt: "A bearded man in a white cutoff tank top stands on a treadmill in a gym looking off to the side" },
  { lang: "en", slug: "sleep-better-faster-gym-results", imageHash: "g67dd69a08c4a2127", alt: "A lightbox sign on a table displays a colorful letter message against a blurred pink and purple background" },
  { lang: "en", slug: "sleep-optimization-muscle-recovery-fat-loss-protocol", imageHash: "pexels-photo-15068318", alt: "A glossy red twin-bell alarm clock with a rainbow-striped dial and metal handle sits against a red background" },
  { lang: "en", slug: "smart-water-bottle-hydration-tracking-during-workouts", imageHash: "pexels-photo-6922158", alt: "A gray-haired man in a red long-sleeve shirt with a white towel drinks water from a clear plastic bottle" },
  { lang: "en", slug: "track-macros-no-food-scale", imageHash: "pexels-photo-15555868", alt: "Three books stand upright on a blue-green fabric couch" },
  { lang: "en", slug: "train-muscle-group-frequency-fixes", imageHash: "pexels-photo-14623657", alt: "Three men do push-ups side by side on dark gym flooring in an outdoor gym area with black walls" },
  { lang: "en", slug: "warm-up-before-lifting-5min-routine", imageHash: "pexels-photo-1092882", alt: "A person in red knee sleeves and black lifting shoes adjusts black weight plates on a barbell on dark gym flooring" },
  { lang: "en", slug: "whey-protein-dosage-muscle-gain", imageHash: "pexels-photo-3926644", alt: "A bearded man in a black sleeveless shirt sits in a gym holding a black dumbbell" },
];

let altResyncApplied = 0;
let altResyncSkipped = 0;

async function phaseAltResync(): Promise<void> {
  log(`PHASE D — cover-alt resync ${DRY_RUN ? "(DRY RUN)" : "(APPLY)"} (${ALT_PATCHES.length} measured rows)`);
  const { data: posts, error } = await supabase
    .from("blog_posts")
    .select("id, slug, language, featured_image, cover_alt")
    .eq("is_published", true)
    .limit(500);
  if (error || !posts) {
    warn(`blog_posts read failed: ${error?.message ?? "no data"}`);
    failures += 1;
    return;
  }
  const rows = posts as Array<{
    id: string; slug: string; language: string;
    featured_image: string | null; cover_alt: string | null;
  }>;
  for (const p of ALT_PATCHES) {
    const r = rows.find((x) => x.slug === p.slug && x.language === p.lang);
    if (!r) {
      altResyncSkipped += 1;
      warn(`alt-resync: ${p.lang}/${p.slug} not found among published rows — skipped`);
      continue;
    }
    // COVER-ALT-INTEGRITY: the guard decision is the shared, unit-tested
    // single source (blog-cover-alt altPatchDecision) — image-hash match
    // first (never a blind overwrite), then alt-equality idempotency.
    const decision = altPatchDecision({
      currentFeaturedImage: r.featured_image,
      currentAlt: r.cover_alt,
      patchImageHash: p.imageHash,
      patchAlt: p.alt,
    });
    if (decision === "skip-image-changed") {
      // the row moved on (e.g. re-repaired this same run — the repair arms
      // carry their own alt now) — honest skip, never a blind overwrite.
      altResyncSkipped += 1;
      log(`  ${p.lang}/${p.slug}: cover no longer matches the audited image — skipped`);
      continue;
    }
    if (decision === "skip-already-synced") {
      altResyncSkipped += 1; // idempotent: already synced
      continue;
    }
    if (DRY_RUN) {
      log(`  ${p.lang}/${p.slug}: alt resync planned ("${(r.cover_alt ?? "").slice(0, 40)}…" → "${p.alt.slice(0, 50)}…")`);
      continue;
    }
    const { error: updErr } = await supabase
      .from("blog_posts")
      .update({ cover_alt: p.alt, updated_at: new Date().toISOString() })
      .eq("id", r.id)
      .eq("featured_image", r.featured_image); // exact-value guard
    if (updErr) {
      failures += 1;
      warn(`alt-resync APPLY failed ${p.lang}/${p.slug}: ${updErr.message}`);
      continue;
    }
    altResyncApplied += 1;
    await registerSighting(r.featured_image, "blog", p.alt, null);
    await flushCache(r.slug, r.language);
    log(`  ${p.lang}/${p.slug}: alt resynced to the audited description`);
  }
  log(`alt resync applied=${altResyncApplied} skipped=${altResyncSkipped}`);
}

/* ── main ── */
(async () => {
  try {
    // sanity: the registry table must exist before ANY phase runs.
    const { error: probe } = await supabase
      .from("image_asset_registry")
      .select("normalized_url")
      .limit(1);
    if (probe) {
      console.error(
        `[unified-image-remediation] image_asset_registry unavailable — apply migration 0151 first: ${probe.message}`,
      );
      process.exit(2);
    }
    await phaseBackfill();
    // FINAL-PHASE: creator backfill BEFORE the visual memory builds, so
    // the same-session guard in Phases B/C runs on creator-backed
    // registry evidence (measured pre-fix: 0/320 rows carried a creator).
    await phaseCreatorBackfill();
    // TRUE-VISUAL-DIVERSITY: the SHARED visual memory — signatures of
    // every live cover — so Phase B's replacements never land a
    // lookalike of another cover, and Phase C repairs against the full
    // publishing history (not a window).
    const globalMemory = await buildGlobalVisualMemory();
    await phaseDedupRepair(globalMemory);
    await phaseVisualFamilyRepair(globalMemory);
    // 603-POST-AUDIT: alt truth pass AFTER the repair arms (rows re-sourced
    // this run carry their pick's alt; Phase D only catches what they left).
    await phaseAltResync();
    const rc = failures > 0 ? 1 : 0;
    log(
      `DONE rc=${rc} — backfill(blog=${backfilledBlog} recipes=${backfilledRecipes}) ` +
        `creators(backfilled=${creatorsBackfilled} failed=${creatorsFailed}) ` +
        `groups=${groupsDetected} planned=${repairPlanned} applied=${repairApplied} ` +
        `visualFamilies=${visualFamiliesDetected} visualPlanned=${visualRepairPlanned} ` +
        `visualApplied=${visualRepairApplied} visualSkipped=${visualRepairSkipped} ` +
        `altResync=${altResyncApplied} altResyncSkipped=${altResyncSkipped} ` +
        `skippedNoCandidate=${repairSkippedNoCandidate} failures=${failures}`,
    );
    process.exit(rc);
  } catch (e) {
    console.error("[unified-image-remediation] FATAL:", e instanceof Error ? e.message : e);
    process.exit(1);
  }
})();
