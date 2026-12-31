/**
 * Queue helpers for the blog generation pipeline.
 *
 * PIPELINE V3 (2026-08-27 lang split): one queue row == ONE article in
 * ONE language (`language` column: 'en' | 'ar'). Each step processes a
 * single queue item identified by its UUID; the queueId is threaded from
 * P0 (which inserts the row and returns its id) through every subsequent
 * step via `?queueId=<uuid>`.
 *
 * PHASE 157 (SEO-GEO-5.0, owner «نفذ توصيتك»): the daily topic is ONE,
 * but it produces TWO rows (en + ar) sharing a `pair_id` + a sealed
 * `sharedBrief` — each language still executes its FULL P1→P5 pipeline
 * by itself in its own window (AR 05:00 UTC · EN 22:00 UTC). Rows without
 * pair_id are legacy/degraded independent runs and remain fully valid.
 *
 * This file centralizes:
 *   1. Reading the queueId + lang query params.
 *   2. Fetching the queue row by id (NOT by status).
 *   3. Resolving a row's pipeline language defensively.
 *   4. Validating the queue row is in the EXPECTED status.
 *   5. Performing UPDATEs with explicit error checking
 *      (see MH-QUEUE-HANDOFF-007 root cause).
 *   6. PHASE 157 pairing lookups: findAdoptablePairRow (my-language
 *      researched twin row, ≤144h — WEEKLY CADENCE 2026-11-13) +
 *      findRecentPairRows (both sides of a pair_id for the JOIN path
 *      and the P5 handshake). Both DEGRADE to null/[] on any error —
 *      including migration 0076 not applied — so the pipeline falls
 *      back to the exact legacy V3 behavior.
 *   7. WEEKLY CADENCE quota attribution (owner order 2026-11-13 «4
 *      مقالات إجمالًا أسبوعيًا: 2 عربية و2 إنجليزية»): pure ISO-week
 *      helpers + countAutomatedPublishedThisWeek — the publish-layer
 *      weekly guard's source of truth (creation-week attribution,
 *      mirroring the daily counter's creation-day law).
 */

import type { NextRequest } from "next/server";
import { supabaseAdmin, isSupabaseAdminConfigured } from "@/lib/supabase/admin";

export type PipelineLang = "en" | "ar";

// ═══════════════════════════════════════════════════════════════
// WEEKLY CADENCE (owner order 2026-11-13) — pure week attribution
// helpers shared by the P5 weekly quota guard (this module) and the
// weekly backstop model (blog-pipeline-dispatch.ts). ISO week starts
// MONDAY 00:00 UTC — matching the scheduled days AR Mon+Thu · EN
// Tue+Fri, so each week's quota window opens exactly when its first
// slot's day begins.
// ═══════════════════════════════════════════════════════════════

/** ISO weekday index: 0 = Monday … 6 = Sunday. */
export function isoDayOfWeek(d: Date): number {
  return (d.getUTCDay() + 6) % 7;
}

/** Monday 00:00 UTC of the given instant's ISO week (pure, UTC-only). */
export function isoWeekStartUTC(now: Date = new Date()): Date {
  const dayStart = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
  return new Date(dayStart.getTime() - isoDayOfWeek(now) * 86_400_000);
}

/** BIWEEKLY CADENCE law (owner order 2026-12-28 «مقال عربي واحد كل 14
 *  يومًا ومقال إنجليزي واحد كل 14 يومًا بفاصل 12 ساعة»): max ONE
 *  automated published article per language per rolling 14-day window
 *  measured in Cairo calendar days. */
export const BLOG_CADENCE_DAYS_PER_LANG = 14;

// ═══════════════════════════════════════════════════════════════
// CAIRO DAY MATH (BIWEEKLY CADENCE 2026-12-28 — «جميع المواعيد بتوقيت
// Africa/Cairo»): every cadence boundary in the publishing policy is a
// CALENDAR DAY in Africa/Cairo (not UTC, not rolling 24h windows), so
// «one article every 14 days» reads exactly as a human in Cairo reads
// it: published on Cairo day D → next automated article allowed on
// Cairo day D+14, any time that day. DST is absorbed automatically by
// Intl (Cairo = UTC+2 winter / UTC+3 summer) — a slot at 05:00 UTC is
// 07:00 Cairo in winter and 08:00 Cairo in summer, always the same
// Cairo day for our 05:00–17:00 UTC slot grid.
// ═══════════════════════════════════════════════════════════════

let cairoDayFmt: Intl.DateTimeFormat | null = null;

/** The Cairo calendar day of an instant, as a day number (days since
 *  Unix epoch on the Cairo wall calendar). Pure: no I/O; deterministic
 *  for a given instant (Intl with full-icu, Node ≥ 16). */
export function cairoDayNumber(d: Date): number {
  if (!cairoDayFmt) {
    cairoDayFmt = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Africa/Cairo",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
  }
  const [y, m, day] = cairoDayFmt.format(d).split("-").map(Number);
  return Math.floor(Date.UTC(y, m - 1, day) / 86_400_000);
}

/** Whole Cairo calendar days from `earlier` to `later` (positive when
 *  later is on a later Cairo day; 0 = same Cairo day; negative allowed —
 *  callers gate on `>=` thresholds). Pure. */
export function cairoDaysBetween(earlier: Date, later: Date): number {
  return cairoDayNumber(later) - cairoDayNumber(earlier);
}

/** RESUME freshness window (WEEKLY CADENCE 2026-11-13): a MY-language
 *  row stuck mid-pipeline stays resumable for 144h — the worst
 *  same-language slot gap under the weekly schedule is 96h (Thu 05:00
 *  → next Mon 05:00 / Fri 22:00 → next Tue 22:00), and failed-slot
 *  top-ups may extend the wait by a day; evergreen fitness research
 *  stays valid across it (the 2026-09-29 widening rationale). */
export const RESUME_MAX_AGE_HOURS = 144;

export type QueueItem = {
  id: string;
  topic: string;
  focus_keyword: string;
  // LEGACY dual-language columns — kept so old published rows render in
  // admin tooling, but V3 single-language rows leave them null until P1
  // of an 'ar' row mirrors its values in for reporting convenience.
  topic_ar?: string | null;
  focus_keyword_ar?: string | null;
  // LANGUAGE SPLIT (2026-08-27): mandatory since migration 0026 applied.
  language?: string | null;
  category: string;
  status: string;
  article_bundle: string | null;
  error_message: string | null;
  en_post_id: string | null;
  ar_post_id: string | null;
  /** Phase 157: twin row link (0076) — null = legacy independent run. */
  pair_id?: string | null;
  created_at: string;
};

/**
 * Read the `queueId` query parameter from the request URL.
 *
 * Returns null if the parameter is missing or empty.
 */
export function getQueueIdParam(request: NextRequest): string | null {
  const url = new URL(request.url);
  const qid = url.searchParams.get("queueId");
  if (!qid || qid.trim().length === 0) return null;
  return qid.trim();
}

/**
 * Read + validate the `lang` query parameter ('en' | 'ar').
 *
 * P0 REQUIRES it (the language IS the run's identity). Later steps may
 * pass it too for logging symmetry, but they always derive truth from
 * the ROW (rowLang below), never from the URL — the URL only sets up
 * the row once, at P0 time.
 */
export function getLangParam(request: NextRequest): PipelineLang | null {
  const url = new URL(request.url);
  const raw = url.searchParams.get("lang");
  return raw === "en" || raw === "ar" ? raw : null;
}

/**
 * Defensive row-language resolution. Migration 0026 backfills every
 * legacy row, so a NULL here means the migration was not applied yet —
 * callers surface an actionable error instead of silently generating
 * the wrong language.
 */
export function rowLang(qi: Pick<QueueItem, "language">): PipelineLang {
  return qi.language === "ar" ? "ar" : qi.language === "en" ? "en" : (null as unknown as PipelineLang);
}

export function isLangColumnMissing(lang: PipelineLang | null): boolean {
  return lang !== "en" && lang !== "ar";
}

/**
 * Fetch a queue item by id. Returns null if the row doesn't exist
 * (e.g. queueId was malformed, or Step 1's INSERT silently failed).
 *
 * Throws an Error if Supabase returns an error (network / RLS / etc).
 */
export async function fetchQueueItem(
  queueId: string,
): Promise<{ data: QueueItem | null; error: string | null }> {
  if (!isSupabaseAdminConfigured || !supabaseAdmin) {
    return { data: null, error: "Supabase admin not configured." };
  }
  const { data, error } = await supabaseAdmin
    .from("blog_generation_queue")
    .select("*")
    .eq("id", queueId)
    .maybeSingle();
  if (error) return { data: null, error: `Queue read: ${error.message}` };
  return { data: (data as QueueItem | null) ?? null, error: null };
}

/**
 * Validate the queue item is in the EXPECTED status before processing.
 *
 * Defensive: if a prior step's UPDATE silently failed (e.g. column
 * doesn't exist — see MH-QUEUE-HANDOFF-007), the queue item would
 * still be in the prior step's status. This function catches that
 * case and returns a clear error message identifying the queueId +
 * actual vs expected status.
 *
 * Returns null if the status matches, or a descriptive error string
 * if it doesn't.
 */
export function validateQueueStatus(
  qi: QueueItem,
  expected: string,
): string | null {
  if (qi.status !== expected) {
    return (
      `Queue item ${qi.id} is in status "${qi.status}" but step expects "${expected}". ` +
      `This means a prior step's UPDATE silently failed (or the queueId was wrong). ` +
      `Investigate the prior step.`
    );
  }
  return null;
}

const MISSING_LANG_MSG =
  "Queue row has no `language` value — RUN_ON_SUPABASE_0026_LANG_SPLIT.sql was not applied to this database. Apply it first (AGENTS.md §6 has the link).";

/**
 * Throws when the row predates migration 0026. Centralizing the guard
 * keeps per-route boilerplate to one line while making the failure mode
 * loudly actionable.
 */
export function requireRowLang(qi: QueueItem): PipelineLang {
  const lang = rowLang(qi);
  if (isLangColumnMissing(lang)) throw new Error(MISSING_LANG_MSG);
  return lang;
}

/**
 * Update the queue item's status (and optionally article_bundle +
 * error_message). Returns null on success, or a descriptive error
 * string on failure.
 *
 * IMPORTANT: this function CAPTURES the UPDATE response's error field
 * (the previous code didn't — see MH-QUEUE-HANDOFF-007 root cause).
 * If the UPDATE fails (e.g. due to a column not existing in the
 * production schema), this function returns the error message and
 * the caller can throw or return a 500.
 */
export async function updateQueueItem(
  queueId: string,
  updates: { status: string; article_bundle?: string; error_message?: string; en_post_id?: string; ar_post_id?: string; topic?: string; topic_ar?: string; focus_keyword?: string; focus_keyword_ar?: string },
  /**
   * ART-6 (audit AI-GENERATION-PIPELINES 2026-11-15, P1 bucket 5): the
   * optional COMPARE-AND-SWAP guard — when expectStatus is set, the update
   * only lands while the row still carries that status (a lost race
   * affects zero rows and returns a named error instead of silently
   * overwriting a concurrent writer's state).
   */
  opts?: { expectStatus?: string },
): Promise<string | null> {
  if (!isSupabaseAdminConfigured || !supabaseAdmin) {
    return "Supabase admin not configured.";
  }
  if (opts?.expectStatus) {
    const { data, error } = await supabaseAdmin
      .from("blog_generation_queue")
      .update(updates)
      .eq("id", queueId)
      .eq("status", opts.expectStatus)
      .select("id")
      .maybeSingle();
    if (error) return `Queue update ${queueId}: ${error.message}`;
    if (!data) return `Queue CAS update ${queueId}: lost the race (status no longer "${opts.expectStatus}")`;
    return null;
  }
  const { error } = await supabaseAdmin
    .from("blog_generation_queue")
    .update(updates)
    .eq("id", queueId);
  if (error) return `Queue update ${queueId}: ${error.message}`;
  return null;
}

/**
 * Mark a queue item as failed with a descriptive error message.
 * Best-effort — never throws (used in catch blocks).
 *
 * ART-2 (audit AI-GENERATION-PIPELINES 2026-11-15, P1 bucket 5): the
 * failure ALSO increments the row's resume_count (read-modify-write,
 * best-effort) — the RESUME walk now caps consecutive failed resumes
 * (≤ MAX_RESUME_ATTEMPTS) so a deterministically-failing row can never
 * starve every slot and backstop for the whole 144h window. A missing
 * column (migration not yet applied) degrades to the legacy write. */
export const MAX_RESUME_ATTEMPTS = 2;

export async function markQueueItemFailed(
  queueId: string,
  errorMessage: string,
): Promise<void> {
  if (!isSupabaseAdminConfigured || !supabaseAdmin) return;
  try {
    // ART-2: read the current counter, then increment (PostgREST has no
    // `col = col + 1` expression — the read-modify-write is bounded by the
    // single-writer GHA serialization the queue already relies on).
    let resumeUpdate: Record<string, unknown> = {};
    try {
      const { data: row } = await supabaseAdmin
        .from("blog_generation_queue")
        .select("resume_count")
        .eq("id", queueId)
        .maybeSingle();
      const current = typeof (row as { resume_count?: unknown } | null)?.resume_count === "number"
        ? (row as { resume_count: number }).resume_count
        : 0;
      resumeUpdate = { resume_count: current + 1 };
    } catch {
      /* column not applied yet → legacy write below only */
    }
    await supabaseAdmin
      .from("blog_generation_queue")
      .update({
        status: "failed",
        error_message: errorMessage.slice(0, 2000), // cap to avoid DB column overflow
        ...resumeUpdate,
      })
      .eq("id", queueId);
  } catch {
    // Best-effort — the queue item stays in its current status if this fails.
  }
}

// ═══════════════════════════════════════════════════════════════
// R5 REPAIR OBSERVABILITY (Execution-Path Audit §10 Phase R5,
// 2026-09-30 — owner order «نفّذ R5 فقط»): the R1 loop recovers
// rows in-run, but NOTHING recorded that a published row had ever
// been repaired — «repair-first vs regenerate» was unmeasurable.
// P5 now stamps a `repairLoop` marker into the row's bundle at the
// exact moment it issues a repair directive (the same bundle-stamp
// precedent as researchSource:"fallback" / coachRequested). The
// marker SURVIVES the repair chain (P2-force writes
// `{...bundle, content}` and P4 writes `{...bundle, review}`), so a
// row that publishes afterwards carries the proof — and
// /api/ai/queue-health counts it. Pure observability: no gate,
// status, or repair-budget behavior changes anywhere.
// ═══════════════════════════════════════════════════════════════

/** Shape of the `repairLoop` bundle stamp (one row, cumulative). */
export type RepairLoopStamp = {
  /** How many repair directives P5 has issued for this row so far. */
  directives: number;
  /** The rerunTarget of the most recent directive. */
  lastTarget: string;
  /** ISO timestamp of the most recent directive. */
  lastAt: string;
};

/**
 * Pure: read the `repairLoop` stamp from a bundle JSON string.
 * Defensive against every bundle shape (raw string / null / garbage /
 * partial stamp) — returns null when there is no valid stamp, so
 * callers never mistake a malformed marker for a repaired row.
 */
export function parseBundleRepairLoop(bundleJson: string | null): RepairLoopStamp | null {
  if (!bundleJson) return null;
  try {
    const parsed = JSON.parse(bundleJson) as { repairLoop?: unknown } | null;
    if (parsed === null || typeof parsed !== "object") return null;
    const st = (parsed as { repairLoop?: unknown }).repairLoop;
    if (st === null || typeof st !== "object") return null;
    const o = st as { directives?: unknown; lastTarget?: unknown; lastAt?: unknown };
    if (
      typeof o.directives !== "number" ||
      !Number.isFinite(o.directives) ||
      o.directives < 1
    ) {
      return null;
    }
    return {
      directives: Math.floor(o.directives),
      lastTarget: typeof o.lastTarget === "string" ? o.lastTarget : "",
      lastAt: typeof o.lastAt === "string" ? o.lastAt : "",
    };
  } catch {
    return null; // unparseable bundle → no valid stamp
  }
}

/**
 * Stamp (or increment) the `repairLoop` marker on a queue row's
 * bundle — best-effort, NEVER throws (called from P5's catch block
 * where the honest markFailed already ran). `knownBundle` lets the
 * P5 caller pass the bundle it already fetched; when omitted the
 * helper reads the row itself, and if the row cannot be read it
 * writes NOTHING (a blind write could wipe a real bundle).
 */
export async function stampQueueRowRepairDirective(
  queueId: string,
  target: string,
  knownBundle?: string | null,
): Promise<void> {
  if (!isSupabaseAdminConfigured || !supabaseAdmin) return;
  try {
    let existing: string | null = knownBundle ?? null;
    if (knownBundle === undefined) {
      const { data, error } = await supabaseAdmin
        .from("blog_generation_queue")
        .select("article_bundle")
        .eq("id", queueId)
        .maybeSingle();
      if (error || !data) {
        // Row unreadable/missing — do not write (see docblock).
        console.warn(
          `[blog-queue] stampQueueRowRepairDirective skipped: ${
            error ? error.message : "row not found"
          }`,
        );
        return;
      }
      existing = (data as { article_bundle?: string | null }).article_bundle ?? null;
    }
    // ART-16: optimistic-locked stamp (the observability marker can no
    // longer be erased by a racing P0 adoption write). The pre-read bundle
    // (the caller's knownBundle, or the fresh read above) rides the first
    // CAS attempt. F-2: the verify predicate — the fresh row already
    // carries this directive's count when a merge-writer (P2/P4 re-spread
    // the bundle) carried our marker onward; re-stamping would DOUBLE the
    // counter, so `directives >= target` is the done-signal and only an
    // erased marker (below target / absent) retries.
    let directivesTarget = 0;
    await stampQueueBundleField(queueId, (base) => {
      const prev = parseBundleRepairLoop(JSON.stringify(base));
      directivesTarget = (prev?.directives ?? 0) + 1;
      base.repairLoop = {
        directives: directivesTarget,
        lastTarget: target,
        lastAt: new Date().toISOString(),
      };
    }, existing, (fresh) => {
      const st = parseBundleRepairLoop(JSON.stringify(fresh ?? {}));
      return directivesTarget > 0 && (st?.directives ?? 0) >= directivesTarget;
    });
  } catch (e) {
    console.warn(
      `[blog-queue] stampQueueRowRepairDirective degraded: ${e instanceof Error ? e.message : e}`,
    );
  }
}

// ═══════════════════════════════════════════════════════════════
// PHASE 171 (blog-audit proposal ج) — ONE-AUTOMATIC-ARTICLE/DAY LAW,
// enforced at the PUBLISH layer. The marker `coachRequested` is stamped
// into article_bundle by P0 when the run was coach-triggered (topic or
// job_id present); it survives P1–P4 (every step spreads the bundle).
// Coach rows are EXEMPT from the daily quota (Phase 162 owner override);
// automated rows must refuse to publish when today's automated article
// already landed (the double-publish race's last line of defense).
// ═══════════════════════════════════════════════════════════════

/**
 * Pure: does this queue row's bundle mark it as coach-requested?
 * Defensive against every bundle shape (raw string / null / garbage).
 */
export function bundleMarksCoachRequest(bundleJson: string | null): boolean {
  if (!bundleJson) return false;
  try {
    const parsed = JSON.parse(bundleJson) as { coachRequested?: unknown } | null;
    return parsed !== null && typeof parsed === "object"
      && (parsed as { coachRequested?: unknown }).coachRequested === true;
  } catch {
    return false;
  }
}

/**
 * Pure: read the `researchSource` stamp from a bundle JSON string.
 * AUDIT_REPORT §9-1.3 stamps P0's research arm outcome as a top-level
 * `"fallback" | "model"` marker; this is the defensive reader the
 * queue-health fallback scan parses rows with (2026-10-30 — see its
 * comment for why the scan fetches + parses instead of filtering
 * server-side). Defensive against every bundle shape (raw string /
 * null / garbage / legacy rows without the stamp): anything that is
 * not exactly "fallback" or "model" reads as null, so a stray prose
 * mention can never count as a fallback day.
 */
export function bundleResearchSource(
  bundleJson: string | null,
): "fallback" | "model" | null {
  if (!bundleJson) return null;
  try {
    const parsed = JSON.parse(bundleJson) as { researchSource?: unknown } | null;
    if (parsed === null || typeof parsed !== "object") return null;
    const v = (parsed as { researchSource?: unknown }).researchSource;
    return v === "fallback" || v === "model" ? v : null;
  } catch {
    return null;
  }
}

/**
 * Stamp `coachRequested: true` onto a queue row's bundle (best-effort,
 * never throws). Used by P0 when an ADOPTED/JOINED row is consumed by a
 * coach-triggered run — the row then bypasses the P5 daily quota.
 */
/* ─────────────── ART-16 (audit AI-GENERATION-PIPELINES 2026-11-15, P1
 * bucket 5): OPTIMISTIC LOCKING for the article_bundle stamps.
 * The repair-loop / coach-requested markers were read-modify-write with
 * NO guard — two writers (a P5 repair stamp racing a P0 adoption stamp)
 * could silently erase each other's marker (a lost coachRequested marker
 * wrongly subjects the row to the daily quota). The helper below writes
 * CONDITIONALLY so a lost race retries on the fresh value (re-merging the
 * marker), twice, then degrades with a LOUD warn — never a silent erase.
 *
 * F-2 (SITE-REVIEW-INDEPENDENT-2026-12-15, E-03 — owner closure order
 * 2026-12-15): the original CAS passed the ENTIRE bundle bytes as a
 * PostgREST URL filter (.eq("article_bundle", <tens of KB>)) — filters
 * are URL-only in PostgREST (the body is data), so the request line blew
 * past Cloudflare's URI budget and every stamp write died 414
 * Request-URI Too Large (production run #49421606969: the marker NEVER
 * landed and the R5 repair telemetry was blind). The bundle bytes must
 * NOT ride the URL. An atomic body-side WHERE would need an RPC or a
 * version column (schema change — deliberately out of this fix's
 * scope); the write is therefore restructured as:
 *   1. NULL bundle → the ORIGINAL tiny `.is()` CAS stays (atomic, no
 *      414 risk — a racing bundle-creating writer loses 0 rows here).
 *   2. String bundle → short `.eq("id")`-only write + a post-write
 *      VERIFY read (read-your-own-write; PostgREST/Postgres is strongly
 *      consistent): if the row now carries our stamp — either our exact
 *      bytes or a merge-descendant from a phase writer that re-spread
 *      the bundle — we are done; if the marker was erased by a
 *      replace-writer we retry on the fresh value so BOTH markers
 *      survive. The `carriesStamp` predicate is what keeps a
 *      merge-preserved marker from re-stamping (and a repairLoop
 *      counter from double-counting).
 *
 * F-11 (SITE-REVIEW-STAMP-RACE-2026-12-15, E-13 — corrective review of
 * commit 4de60668): F-2's post-write verify could not see a race that
 * landed INSIDE the read→write window. `next` is built from a snapshot
 * that can be arbitrarily old (the P5 pre-read bundle rides attempt 0
 * by ART-16 design), a concurrent writer landing between that snapshot
 * and the unconditional id-filtered write was silently CLOBBERED — and
 * the verify read then saw our own bytes back and declared victory. The
 * string path then re-read the row immediately BEFORE writing
 * (verify-before-write guard): the write only fired while the bundle was
 * byte-identical to the base we mutated; any newer value discarded `next`
 * (stale bytes are never written) and re-merged onto the fresh value on
 * the next attempt — merge, never overwrite.
 *
 * F-12 (SITE-REVIEW-STAMP-RPC-2026-12-15 — the third corrective round,
 * owner order on commit 6cb64121): the F-11 guard SHRINKS the window but
 * is not an atomic CAS — a writer landing between the guard read and the
 * id-filtered write was still clobbered. The full-atomic option F-2/F-11
 * documented as out-of-scope is now IN scope by the owner's order: the
 * server-side CAS RPC (migration 0149, public.stamp_queue_bundle_cas)
 * performs the base-match check and the merge write as ONE UPDATE
 * statement inside the database. The string path (and the NULL-CAS path)
 * now call the RPC FIRST — the args ride the POST body, so the 414 law
 * holds structurally (nothing bundle-sized ever rides a URL). On a clean
 * CAS loss the raced value is checked with the SAME carriesStamp
 * predicate (an in-flight duplicate that already carries this stamp's
 * effect means done — the repairLoop counter cannot double-count), else
 * the attempt re-merges onto the fresh value. When the RPC is
 * UNAVAILABLE (migration not applied / schema cache cold / transient
 * error) the writer degrades LOUDLY, once, to the F-11 client path —
 * guard read + short id-filtered write + verify read, and the atomic
 * .is() NULL-CAS — exactly as they stood, so the marker still lands
 * (E-03's lesson: a stamp that stops landing blinds the R5 telemetry). */
async function stampQueueBundleField(
  queueId: string,
  mutate: (base: Record<string, unknown>) => void,
  /** ART-16: an optional pre-read bundle (the caller may already hold it)
   *  rides the FIRST attempt; a lost CAS re-reads fresh inside the loop.
   *  F-11: normalized to canonical bytes at entry — the same
   *  normalization the verify read applies (an object-shaped jsonb read
   *  is stringified), so every byte comparison below is well-defined. */
  preReadBundle?: string | null,
  /** F-2: post-write verify predicate — does the freshly-read bundle
   *  already carry THIS stamp's effect (exact bytes or merged)? Used to
   *  distinguish "a concurrent merge-writer preserved the marker" (done)
   *  from "a replace-writer erased it" (retry). Counter-style stamps MUST
   *  supply it (else a merge-preserved marker would double-count on
   *  retry); idempotent marker stamps may omit it (byte equality then
   *  decides). F-11: the SAME predicate also decides the pre-write
   *  guard — a raced-in duplicate stamp that already carried this
   *  effect means done, so the repairLoop counter can never
   *  double-count through the read→write window either. F-12: it ALSO
   *  decides the RPC CAS-loss branch (the raced value after an atomic
   *  rejection) — the double-count guard covers the atomic path too. */
  carriesStamp?: (fresh: Record<string, unknown> | null) => boolean,
): Promise<void> {
  if (!isSupabaseAdminConfigured || !supabaseAdmin) return;
  // F-11: every bundle value in this loop is normalized to canonical
  // BYTES (string values pass through verbatim — jsonb string scalars keep
  // their exact bytes; an object-shaped jsonb read is stringified exactly
  // like the verify read does) so all byte comparisons are well-defined.
  const toBytes = (v: unknown): string | null =>
    typeof v === "string"
      ? v
      : v === null || v === undefined
        ? null
        : JSON.stringify(v);
  const preRead =
    preReadBundle === undefined ? undefined : toBytes(preReadBundle);
  // F-12: does a freshly-read bundle already carry this stamp's effect?
  // The raced-duplicate guard shared by the RPC CAS-loss branch and the
  // post-write verify — parse-gated so garbage never counts.
  const carriesEffect = (bytes: string | null): boolean => {
    if (bytes === null || !carriesStamp) return false;
    try {
      const parsed = JSON.parse(bytes) as Record<string, unknown> | null;
      return (
        parsed !== null &&
        typeof parsed === "object" &&
        carriesStamp(parsed) === true
      );
    } catch {
      return false;
    }
  };
  // F-12: the atomic server-side CAS (migration 0149) — ONE UPDATE inside
  // Postgres performs the base-match check and the merge write. Degrades
  // LOUDLY to the F-11 client path when the RPC is unavailable; the flag
  // flips off ONCE per call so at most one round trip is wasted.
  let rpcUsable = typeof supabaseAdmin.rpc === "function";
  for (let attempt = 0; attempt < 3; attempt++) {
    let existing: string | null;
    if (attempt === 0 && preRead !== undefined) {
      existing = preRead;
    } else {
      const { data, error: readErr } = await supabaseAdmin
        .from("blog_generation_queue")
        .select("article_bundle")
        .eq("id", queueId)
        .maybeSingle();
      if (readErr || !data) {
        console.warn(
          `[blog-queue] stampQueueBundleField read failed (attempt ${attempt + 1}): ${readErr?.message ?? "row not found"}`,
        );
        return;
      }
      existing = toBytes((data as { article_bundle?: unknown }).article_bundle);
    }
    const base: Record<string, unknown> = {};
    if (existing) {
      try {
        Object.assign(base, JSON.parse(existing) as Record<string, unknown>);
      } catch {
        /* unparseable bundle → start fresh, marker still stamps */
      }
    }
    mutate(base);
    const next = JSON.stringify(base);
    if (next === existing) return; // nothing to change
    // ── F-12: the atomic CAS via the RPC (migration 0149) ──────────────
    // Both the NULL-bundle CAS and the string-bundle CAS ride this ONE
    // call: p_expected = null matches only a NULL bundle (what .is() did,
    // now server-side), a string is matched semantically as jsonb. The
    // args travel in the POST body — never the URL (the 414 law).
    if (rpcUsable) {
      const { data: won, error: rpcErr } = await supabaseAdmin.rpc(
        "stamp_queue_bundle_cas",
        { p_queue_id: queueId, p_expected: existing, p_next: next },
      );
      if (!rpcErr && won === true) {
        // The CAS won atomically — our bytes are live. Post-write verify
        // (F-2 semantics preserved): a replace-writer racing AFTER the
        // win is still detected here and re-merged on retry; a merge-writer
        // that carried the marker onward means done.
        const { data: after, error: verifyErr } = await supabaseAdmin
          .from("blog_generation_queue")
          .select("article_bundle")
          .eq("id", queueId)
          .maybeSingle();
        if (verifyErr) {
          console.warn(
            `[blog-queue] stampQueueBundleField verify read failed (attempt ${attempt + 1}): ${verifyErr.message}`,
          );
          return;
        }
        if (!after) {
          console.warn(
            `[blog-queue] stampQueueBundleField: row ${queueId} vanished after write (attempt ${attempt + 1}) — marker unverifiable`,
          );
          return;
        }
        const current = toBytes(
          (after as { article_bundle?: unknown }).article_bundle,
        );
        if (current === next) return; // our exact bytes are live — the stamp won
        if (carriesEffect(current)) {
          return; // a concurrent merge-writer carried the marker onward — done
        }
        continue; // erased by a replace-writer → re-merge onto the fresh value
      }
      if (!rpcErr && won === false) {
        // The atomic CAS was REJECTED: the live value moved under the base
        // we merged on (or the row vanished) — the concurrent writer's
        // bytes were NEVER overwritten by us. Read the raced value and
        // apply the F-11 guard-mismatch semantics: a raced-in duplicate
        // that already carries this stamp's effect means done (the
        // repairLoop counter cannot double-count), anything newer discards
        // `next` and re-merges fresh next attempt — merge, never overwrite.
        const { data: racedRow, error: racedErr } = await supabaseAdmin
          .from("blog_generation_queue")
          .select("article_bundle")
          .eq("id", queueId)
          .maybeSingle();
        if (racedErr) {
          console.warn(
            `[blog-queue] stampQueueBundleField raced read failed (attempt ${attempt + 1}): ${racedErr.message}`,
          );
          return;
        }
        if (!racedRow) {
          console.warn(
            `[blog-queue] stampQueueBundleField: row ${queueId} vanished before write (attempt ${attempt + 1}) — writing nothing`,
          );
          return;
        }
        if (
          carriesEffect(
            toBytes((racedRow as { article_bundle?: unknown }).article_bundle),
          )
        ) {
          return; // the raced-in writer already carried this stamp — done
        }
        continue; // NEVER write stale bytes over a newer value
      }
      // The RPC itself failed (migration 0149 not applied / schema cache
      // cold / transient): degrade LOUDLY, once, to the F-11 client path
      // for the rest of this call — the stamp must still land (E-03's
      // lesson: a stamp that stops landing blinds the R5 telemetry).
      console.warn(
        `[blog-queue] stampQueueBundleField rpc degraded to the guarded write (attempt ${attempt + 1}): ${rpcErr?.message ?? "unknown rpc error"}`,
      );
      rpcUsable = false;
      // fall through: the F-11 client path below runs THIS attempt
    }
    // ── F-11: the client path (the fallback, preserved verbatim) ───────
    if (existing === null) {
      // ART-16: the NULL-bundle CAS — preserved from the original write.
      // A NULL bundle matches via .is() (PostgREST eq-null does not match
      // NULL); the filter is a few bytes long so it can never 414. The
      // filter rides BEFORE the terminal .maybeSingle() (the builder
      // chain ends there). PostgREST returns the affected row on success
      // — a lost race updates 0 rows and we retry on the fresh value.
      const { data: updated, error: writeErr } = await supabaseAdmin
        .from("blog_generation_queue")
        .update({ article_bundle: next })
        .eq("id", queueId)
        .is("article_bundle", null)
        .select("id")
        .maybeSingle();
      if (writeErr) {
        console.warn(`[blog-queue] stampQueueBundleField write failed: ${writeErr.message}`);
        return;
      }
      if (updated) return; // won the NULL CAS
      continue; // lost the race — re-read fresh and merge (never overwrite)
    }
    // F-11 (E-13, SITE-REVIEW-STAMP-RACE-2026-12-15): the READ→WRITE guard.
    // `next` was merged from `existing` — a snapshot that can be
    // arbitrarily old (the P5 pre-read bundle rides attempt 0 by ART-16
    // design). A concurrent writer landing between that snapshot and the
    // unconditional id-filtered write below would be silently CLOBBERED,
    // and the post-write verify could never see it (it reads our own
    // bytes back and declares victory). Re-read the row immediately
    // before writing and fire the write ONLY while the bundle is
    // byte-identical to the base we mutated; anything newer discards
    // `next` (stale bytes are never written) and re-merges onto the fresh
    // value next attempt — merge, never overwrite. Both sides are
    // normalized bytes, so the comparison is exact. With F-12 this path
    // runs only as the RPC-unavailable fallback — kept verbatim.
    const { data: guardRow, error: guardErr } = await supabaseAdmin
      .from("blog_generation_queue")
      .select("article_bundle")
      .eq("id", queueId)
      .maybeSingle();
    if (guardErr) {
      console.warn(
        `[blog-queue] stampQueueBundleField guard read failed (attempt ${attempt + 1}): ${guardErr.message}`,
      );
      return; // unreadable right before the write → write NOTHING
    }
    if (!guardRow) {
      console.warn(
        `[blog-queue] stampQueueBundleField: row ${queueId} vanished before write (attempt ${attempt + 1}) — writing nothing`,
      );
      return;
    }
    const guard = toBytes((guardRow as { article_bundle?: unknown }).article_bundle);
    if (guard !== existing) {
      // A concurrent writer landed INSIDE the read→write window. If the
      // raced value already carries this stamp's effect (an in-flight
      // duplicate), we are done — re-stamping would double-count; else
      // discard `next` and re-merge onto the fresh value next attempt.
      if (guard !== null) {
        try {
          const raced = JSON.parse(guard) as Record<string, unknown> | null;
          if (
            raced !== null &&
            typeof raced === "object" &&
            carriesStamp?.(raced)
          ) {
            return; // the raced-in writer already carried this stamp — done
          }
        } catch {
          /* unparseable raced value → fall through and re-merge fresh */
        }
      }
      continue; // NEVER write stale bytes over a newer value
    }
    // F-2 (E-03): the STRING-bundle write. The old `.eq("article_bundle",
    // <full bundle>)` filter put tens of KB on the request line → 414 at
    // the Cloudflare edge. The write filters on the short row id ONLY;
    // the race guards are the F-11 pre-write read above and the post-write
    // verify read below (the RPC path above is the atomic primary).
    const { error: writeErr } = await supabaseAdmin
      .from("blog_generation_queue")
      .update({ article_bundle: next })
      .eq("id", queueId);
    if (writeErr) {
      console.warn(`[blog-queue] stampQueueBundleField write failed: ${writeErr.message}`);
      return;
    }
    // Verify read: did OUR bytes land — and did they SURVIVE? A value other
    // than ours means a concurrent writer raced the write window; a
    // merge-writer (the phase routes re-spread the bundle) preserves the
    // marker, a replace-writer erases it — the predicate tells them apart.
    const { data: after, error: verifyErr } = await supabaseAdmin
      .from("blog_generation_queue")
      .select("article_bundle")
      .eq("id", queueId)
      .maybeSingle();
    if (verifyErr) {
      console.warn(
        `[blog-queue] stampQueueBundleField verify read failed (attempt ${attempt + 1}): ${verifyErr.message}`,
      );
      return;
    }
    if (!after) {
      console.warn(
        `[blog-queue] stampQueueBundleField: row ${queueId} vanished after write (attempt ${attempt + 1}) — marker unverifiable`,
      );
      return;
    }
    const readBack = (after as { article_bundle?: unknown }).article_bundle ?? null;
    const current = typeof readBack === "string"
      ? readBack
      : readBack === null || readBack === undefined
        ? null
        : JSON.stringify(readBack); // jsonb-object read → normalize to bytes
    if (current === next) return; // our exact bytes are live — the stamp won
    if (current !== null) {
      try {
        const freshBase = JSON.parse(current) as Record<string, unknown> | null;
        if (
          freshBase !== null &&
          typeof freshBase === "object" &&
          carriesStamp?.(freshBase)
        ) {
          return; // a concurrent merge-writer carried the marker onward — done
        }
      } catch {
        /* unparseable fresh value → fall through and re-stamp */
      }
    }
    // The marker was erased by a replace-writer (or the fresh bytes are
    // unparseable): retry on the fresh value so the marker survives
    // (merge, never overwrite).
  }
  console.warn(
    `[blog-queue] stampQueueBundleField: 3 CAS attempts lost on ${queueId} — the marker was NOT stamped (loud by design, never a silent erase)`,
  );
}

export async function markQueueRowCoachRequested(queueId: string): Promise<void> {
  if (!isSupabaseAdminConfigured || !supabaseAdmin) return;
  try {
    // ART-16: optimistic-locked stamp (a racing writer can no longer
    // erase the coachRequested quota-exemption marker). F-2: the stamp
    // is idempotent AND carries its own verify predicate — a concurrent
    // merge-writer that preserved coachRequested never re-stamps.
    await stampQueueBundleField(
      queueId,
      (base) => {
        base.coachRequested = true;
      },
      undefined,
      (fresh) => fresh?.coachRequested === true,
    );
  } catch (e) {
    console.warn(
      `[blog-queue] markQueueRowCoachRequested degraded: ${e instanceof Error ? e.message : e}`,
    );
  }
}

/**
 * How many AUTOMATIC (non-coach) queue rows for this language were
 * created this CAIRO day (BIWEEKLY CADENCE 2026-12-28 — «جميع
 * المواعيد بتوقيت Africa/Cairo»; was the UTC day before) and reached
 * status "published" — i.e. today's automated daily quota already
 * consumed. Attribution is by the row's CREATION day (the run's day),
 * NOT the publish timestamp: a late-night top-up run that publishes
 * just after midnight still counts against the day it was dispatched
 * for, so the next day's slot stays clean. Returns null when the DB is
 * unavailable (caller degrades open).
 */
export async function countAutomatedPublishedToday(
  lang: "en" | "ar",
  now: Date = new Date(),
): Promise<number | null> {
  if (!isSupabaseAdminConfigured || !supabaseAdmin) return null;
  try {
    const dayStart = new Date(cairoDayNumber(now) * 86_400_000).toISOString();
    const { data, error } = await supabaseAdmin
      .from("blog_generation_queue")
      .select("article_bundle")
      .eq("language", lang)
      .eq("status", "published")
      .gte("created_at", dayStart)
      .limit(50);
    if (error) {
      console.warn(`[blog-queue] countAutomatedPublishedToday degraded: ${error.message}`);
      return null;
    }
    const rows = (data as Array<{ article_bundle: string | null }> | null) ?? [];
    return rows.filter((r) => !bundleMarksCoachRequest(r.article_bundle)).length;
  } catch (e) {
    console.warn(
      `[blog-queue] countAutomatedPublishedToday degraded: ${e instanceof Error ? e.message : e}`,
    );
    return null;
  }
}

/**
 * The cadence anchor lookup result: `ok:true` means the DB ANSWERED
 * (at = the anchor instant, or null when the language has never
 * published an automated article — genuinely due); `ok:false` means
 * the DB was unavailable. Since the FAIL-CLOSED law (owner order
 * 2026-12-31 «فشل قراءة قاعدة البيانات يجب أن يمنع الإنشاء والنشر»)
 * an unreadable anchor is `unverified` for EVERY caller: p0-research
 * and p5-publish refuse (503 `cadence_unverified`, nothing created or
 * published), r0/r6 of the recipes refuse the same way, and the daily
 * backstop skips conservatively — "never published" dispatches, "DB
 * down" must not (the two must never be conflated).
 */
export type CadenceAnchor = { ok: true; at: string | null } | { ok: false };

/** The single cadence decision every guard consumes (pure, injected clock).
 *  `unverified` = the anchor could not be read → the caller MUST refuse. */
export type CadenceVerdict =
  /** A publish inside the window → create/publish refused. */
  | { verdict: "not_due"; daysSince: number }
  /** Never published, or the window elapsed → create/publish allowed. */
  | { verdict: "due"; daysSince: number | null }
  /** The anchor could NOT be read → create/publish refused (FAIL-CLOSED). */
  | { verdict: "unverified" };

/**
 * CADENCE VERDICT — the ONE law behind the article (p0/p5) and recipe
 * (r0/r6) cadence guards. Owner review 2026-12-31 (recipes) and owner
 * order 2026-12-31 (articles): a guard that skipped itself when the
 * anchor read failed («degrades open») let a DB hiccup create or publish
 * with NO cadence check at all. The law now: unreadable → `unverified`,
 * and every guard refuses. Cairo calendar days via cairoDaysBetween.
 */
export function cadenceVerdict(
  anchor: CadenceAnchor,
  now: Date,
  cadenceDays: number,
): CadenceVerdict {
  if (!anchor.ok) return { verdict: "unverified" };
  if (anchor.at === null) return { verdict: "due", daysSince: null };
  const daysSince = cairoDaysBetween(new Date(anchor.at), now);
  return daysSince < cadenceDays
    ? { verdict: "not_due", daysSince }
    : { verdict: "due", daysSince };
}

/** The article cadence decision (14 Cairo days per language). */
export function blogCadenceVerdict(anchor: CadenceAnchor, now: Date): CadenceVerdict {
  return cadenceVerdict(anchor, now, BLOG_CADENCE_DAYS_PER_LANG);
}

/**
 * The created_at of the LATEST AUTOMATIC (non-coach) queue row for
 * this language that reached status "published" — the BIWEEKLY
 * CADENCE anchor. Attribution mirrors the daily counter's law: the
 * row's CREATION day (the run's day), NOT the publish timestamp — a
 * top-up run that publishes just after a Cairo-midnight boundary still
 * anchors the cadence to the day it was dispatched for, so the next
 * cycle stays anchored to a whole number of Cairo days. The p5-publish
 * cadence guard refuses a new automated article when fewer than
 * BLOG_CADENCE_DAYS_PER_LANG (14) Cairo days have elapsed since this
 * instant — the hard cap behind «مقال عربي واحد كل 14 يومًا ومقال
 * إنجليزي واحد كل 14 يومًا», holding against retries, manual workflow
 * re-runs and backstop dispatches alike (coach-marked rows stay
 * exempt, Phase 162).
 */
export async function lastAutomatedPublishedCreatedAt(
  lang: "en" | "ar",
): Promise<CadenceAnchor> {
  if (!isSupabaseAdminConfigured || !supabaseAdmin) return { ok: false };
  try {
    const { data, error } = await supabaseAdmin
      .from("blog_generation_queue")
      .select("created_at, article_bundle")
      .eq("language", lang)
      .eq("status", "published")
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) {
      console.warn(`[blog-queue] lastAutomatedPublishedCreatedAt degraded: ${error.message}`);
      return { ok: false };
    }
    const rows = (data as Array<{ created_at: string; article_bundle: string | null }> | null) ?? [];
    const automated = rows.find((r) => !bundleMarksCoachRequest(r.article_bundle));
    return { ok: true, at: automated?.created_at ?? null };
  } catch (e) {
    console.warn(
      `[blog-queue] lastAutomatedPublishedCreatedAt degraded: ${e instanceof Error ? e.message : e}`,
    );
    return { ok: false };
  }
}

// ═══════════════════════════════════════════════════════════════
// PHASE 157 — pairing lookups (degrade to legacy on ANY failure)
// ═══════════════════════════════════════════════════════════════

/**
 * RESUME path (BLOG-RECOVERY-3, owner order 2026-10-21 «استكمال دون
 * فقدان العمل»): the newest MY-language row within RESUME_MAX_AGE_HOURS
 * (144h — WEEKLY CADENCE 2026-11-13, was 48h under the daily schedule)
 * that sits in a mid-pipeline state — researched/outlined/writing/
 * written/images_done/reviewed — or was honestly marked failed AFTER
 * some stages completed (markQueueItemFailed keeps the row's bundle with
 * every completed artifact). NEVER returns a published row. The P0 route
 * returns this row's id instead of creating a new one; the per-stage
 * idempotency and artifact gates then skip completed work and re-run only
 * from the first incomplete stage — a stuck P5 (e.g. a quality-gate
 * rejection) costs a pure-code re-evaluation, not a full regeneration.
 * Any error → null (the route degrades to the legacy ADOPT/JOIN/CREATE
 * walk).
 */
export async function findResumableRow(
  lang: "en" | "ar",
): Promise<QueueItem | null> {
  if (!isSupabaseAdminConfigured || !supabaseAdmin) return null;
  try {
    const since = new Date(
      Date.now() - RESUME_MAX_AGE_HOURS * 3_600_000,
    ).toISOString();
    const { data, error } = await supabaseAdmin
      .from("blog_generation_queue")
      .select("*")
      .eq("language", lang)
      .in("status", [
        "researched",
        "outlined",
        "writing",
        "written",
        "images_done",
        "reviewed",
        "failed",
      ])
      .gte("created_at", since)
      // ART-2 (audit P1): the resume cap — a row that already failed
      // MAX_RESUME_ATTEMPTS resumes is EXCLUDED (it is deterministically
      // broken; every further resume burns a full P2→P4 budget and
      // starves the slots). The `.lte` also covers pre-migration rows
      // (default 0). A missing column errors the query → null → the
      // P0 route degrades to the ADOPT/JOIN/CREATE walk (honest, loud in
      // the logs, never a silent wrong pick).
      .lte("resume_count", MAX_RESUME_ATTEMPTS)
      .order("created_at", { ascending: false })
      .limit(1);
    if (error) {
      console.warn(
        `[blog-queue] findResumableRow degraded: ${error.message}`,
      );
      return null;
    }
    return (data as QueueItem[] | null)?.[0] ?? null;
  } catch (e) {
    console.warn(
      `[blog-queue] findResumableRow degraded: ${e instanceof Error ? e.message : e}`,
    );
    return null;
  }
}

/**
 * ADOPT path: the OLDEST eligible MY-language `researched` row that
 * carries a pair_id (its twin's window created it for me) — FIFO
 * (created_at ASCENDING — BLOG-WEEKLY-COMPENSATION-FIX 2026-11-13 §5,
 * owner approval «موافق على تنفيذ الاصلاح»): the oldest waiting twin
 * is the closest to its 144h expiry, so consuming it first makes twin
 * starvation structurally impossible. The previous newest-first order
 * let a Tuesday slot eat the fresh 41h twin while the older 137h one
 * starved past 144h in the compound weekend-failure scenario — its
 * Arabic side then published orphaned, with no hreflang twin. Returns
 * null when no candidate exists OR on any error — including migration
 * 0076 not yet applied (PostgREST rejects the unknown column) — in
 * which case the route degrades to the exact legacy V3 single-row
 * behavior.
 *
 * The caller validates freshness + the sealed brief via
 * isAdoptablePairRow/extractSharedBrief (pure, unit-tested). The
 * RESUME lookups (findResumableRow / findResumePairCandidate) stay
 * NEWEST-first on purpose — resume wants the freshest pending work;
 * the contrast is pinned in blog-adopt-order.test.ts.
 */
export async function findAdoptablePairRow(
  lang: "en" | "ar",
): Promise<QueueItem | null> {
  if (!isSupabaseAdminConfigured || !supabaseAdmin) return null;
  try {
    const { data, error } = await supabaseAdmin
      .from("blog_generation_queue")
      .select("*")
      .eq("language", lang)
      .eq("status", "researched")
      .not("pair_id", "is", null)
      .order("created_at", { ascending: true })
      .limit(5);
    if (error) {
      console.warn(
        `[blog-queue] findAdoptablePairRow degraded: ${error.message} (0076 applied?)`,
      );
      return null;
    }
    return (data as QueueItem[] | null)?.[0] ?? null;
  } catch (e) {
    console.warn(
      `[blog-queue] findAdoptablePairRow degraded: ${e instanceof Error ? e.message : e}`,
    );
    return null;
  }
}

/**
 * Both rows of a pair (P5 handshake + JOIN context). Never throws:
 * any error → [] (the handshake is best-effort and the publish must
 * never fail because of it). Includes MY row — callers filter.
 */
export async function findRecentPairRows(
  pairId: string,
): Promise<QueueItem[]> {
  if (!isSupabaseAdminConfigured || !supabaseAdmin) return [];
  try {
    const { data, error } = await supabaseAdmin
      .from("blog_generation_queue")
      .select("*")
      .eq("pair_id", pairId)
      .order("created_at", { ascending: true })
      .limit(4);
    if (error) {
      console.warn(
        `[blog-queue] findRecentPairRows degraded: ${error.message} (0076 applied?)`,
      );
      return [];
    }
    return (data as QueueItem[] | null) ?? [];
  } catch (e) {
    console.warn(
      `[blog-queue] findRecentPairRows degraded: ${e instanceof Error ? e.message : e}`,
    );
    return [];
  }
}

/**
 * BLOG-DIVERSITY-ENGINE (2026-11-13) — the LRU angle-rotation input: the
 * newest-first angle ids (bundle.outline.angle) of this language's recent
 * queue rows. Best-effort by law: any failure / missing column → [] (the
 * caller keeps the legacy random angle draw).
 */
export async function getRecentAngleIds(
  lang: PipelineLang,
  limit = 8,
): Promise<string[]> {
  if (!isSupabaseAdminConfigured || !supabaseAdmin) return [];
  try {
    const { data } = await supabaseAdmin
      .from("blog_generation_queue")
      .select("article_bundle")
      .eq("language", lang)
      .order("created_at", { ascending: false })
      .limit(limit * 3);
    const out: string[] = [];
    for (const r of data ?? []) {
      try {
        const bundle =
          typeof r.article_bundle === "string" && r.article_bundle
            ? JSON.parse(r.article_bundle)
            : null;
        const angle =
          bundle && typeof bundle === "object" && !Array.isArray(bundle)
            ? (bundle as { outline?: { angle?: unknown } }).outline?.angle
            : null;
        if (typeof angle === "string" && angle && !out.includes(angle)) out.push(angle);
      } catch {
        /* skip malformed bundles */
      }
      if (out.length >= limit) break;
    }
    return out;
  } catch {
    return [];
  }
}

/**
 * PHASE 5-E / stage هـ (owner order 2026-10-31 «نفّذ جميع المراحل
 * المتبقية» approving Phase-4 §12-6 — the Phase-1 §8-6(أ)
 * recommendation): the RESUME-PAIR candidate lookup.
 *
 * The freshest OTHER-language row within RESUME_MAX_AGE_HOURS (144h —
 * WEEKLY CADENCE 2026-11-13, was 48h) that (a) sits in the
 * research-bearing `researched` state, (b) carries NO pair_id (the
 * measured 0/6 root: BOTH languages' pairing calls failed at CREATE),
 * and (c) has a non-empty topic column. Such a row + MY unpaired
 * resumable row are exactly the two sealed subjects a constrained
 * resume-pairing call (runResumePairingSelection) can bind into ONE
 * pair — each side's candidate set is its OWN row's topic, so the
 * anti-blind law holds by construction.
 *
 * Returns null on no candidate OR any error (the route degrades to the
 * plain resume — unpaired, honest).
 */
export async function findResumePairCandidate(
  otherLang: "en" | "ar",
): Promise<QueueItem | null> {
  if (!isSupabaseAdminConfigured || !supabaseAdmin) return null;
  try {
    const { data, error } = await supabaseAdmin
      .from("blog_generation_queue")
      .select("*")
      .eq("language", otherLang)
      .eq("status", "researched")
      .is("pair_id", null)
      .not("topic", "is", null)
      .order("created_at", { ascending: false })
      .limit(1);
    if (error) {
      console.warn(
        `[blog-queue] findResumePairCandidate degraded: ${error.message}`,
      );
      return null;
    }
    const row = (data as QueueItem[] | null)?.[0] ?? null;
    if (row && (!row.topic || row.topic.trim().length < 10)) return null;
    return row;
  } catch (e) {
    console.warn(
      `[blog-queue] findResumePairCandidate degraded: ${e instanceof Error ? e.message : e}`,
    );
    return null;
  }
}

/**
 * PHASE 5-E / stage هـ — attach a sealed pair to an EXISTING queue row
 * (the resume-pair write). Updates pair_id + article_bundle ONLY — the
 * row's status and every completed artifact stay untouched (the resume
 * continues from its own state; only the pairing linkage changes).
 * Best-effort: returns the error string or null.
 */
export async function attachPairToQueueRow(
  queueId: string,
  pairId: string,
  articleBundle: string,
): Promise<string | null> {
  if (!isSupabaseAdminConfigured || !supabaseAdmin) {
    return "Supabase admin not configured.";
  }
  const { error } = await supabaseAdmin
    .from("blog_generation_queue")
    .update({ pair_id: pairId, article_bundle: articleBundle })
    .eq("id", queueId);
  if (error) return `Queue pair-attach ${queueId}: ${error.message}`;
  return null;
}
