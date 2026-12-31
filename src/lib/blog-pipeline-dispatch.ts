/**
 * BLOG PIPELINE DISPATCH — coach generation rides the AUTOMATIC pipeline.
 *
 * PHASE 162 (owner directive 2026-09-10: «مطلوب مسار الكوتش للتوليد يكون
 * نفس مسار التوليد الالى دون تعطيل للتوليد الالى»): article_generate no
 * longer runs a parallel generation system of its own by default — the
 * coach's request DISPATCHES the exact workflow the automatic daily
 * generation uses (`blog-post-ar.yml` / `blog-post-en.yml`, the same files
 * the 05:00/22:00 UTC cron slots fire). The article therefore inherits the
 * full automatic path for free: P0 research → P1 outline → P2 content
 * (1500-2500 words) → P3 images → P4 review/links → P5 PUBLISH + sitemap
 * + the bilingual pairing handshake (`linked_post_id` bidirectional).
 *
 * AUTOMATIC GENERATION IS UNTOUCHED: the cron triggers, concurrency groups
 * (`blog-pipeline-ar` / `blog-pipeline-en`, cancel-in-progress false) and
 * Phase-119 one-slot-per-day tables are exactly as they were — a coach
 * dispatch simply queues another run of the same workflow (never cancels a
 * running one, never skips a scheduled one).
 *
 * TOPIC OVERRIDE: an optional coach topic (≥ MIN_TOPIC_CHARS so it can be
 * legally sealed into a shared brief) rides workflow_dispatch inputs →
 * `PIPELINE_TOPIC` → P0, which seals it into MY side of the pair's brief
 * (the twin keeps its researched topic). Empty/short topic = the pipeline's
 * own research picks the title — the same «مفروض يختار العنوان بنفس نظام
 * التوليد» behavior the automatic run has.
 *
 * TOKEN: `GITHUB_DISPATCH_TOKEN` (same secret and same fine-grained-PAT
 * law as `ai-runner-dispatch.ts` — this repo only, Actions: Read+write).
 *
 * FAIL-OPEN BY DESIGN: a false return NEVER fails the enqueue — the route
 * leaves the ai_jobs row queued and the proven single-shot draft generator
 * (`runArticleGenerate` in ai-job-processors.ts, hardened by 161.4/161.5)
 * processes it as the fallback, so generation never silently dies.
 */

// BIWEEKLY CADENCE (2026-12-28): the pure Cairo-day attribution helpers
// (cairoDayNumber/cairoDaysBetween) live in blog-queue.ts next to the
// cadence anchor query that shares them — single source, no cycle
// (queue never imports this module).
import { cairoDaysBetween } from "./blog-queue";

const REPO = "muscleshubfit-cpu/alkemos-aws"; // OPS-TRANSITION 2026-10-10: coach pipeline dispatch targets the new repo
const DISPATCH_TIMEOUT_MS = 8_000;

/** Mirrors blog-pairing MIN_TOPIC_CHARS — a topic shorter than this cannot
 * be sealed into a SharedBrief, so it is NOT honored as an override (the
 * pipeline's research picks the title instead, exactly like automatic runs). */
const MIN_TOPIC_CHARS = 10;

// ═════════════════════════════════════════════════════════════════
// PHASE 171 (blog-audit proposal ج — 2026-09-10): DOUBLE-PUBLISH RACE
// CLOSURE. Live evidence: EN published TWO posts on 09-05 (23:07 + 23:33)
// and 09-04; AR two on 09-04 — violating the Phase-119 one-article/day
// law. Root cause: the 23:00 UTC backstop counted RUNS and saw GitHub's
// documented 30–90 min cron delay as a "missed slot" → extra dispatch →
// the delayed scheduled run then fired too → both published. The race
// laws SURVIVE the BIWEEKLY CADENCE rework verbatim, carried by the
// cadence engine below (the old daily/weekly slot helpers were retired
// with the weekly cadence itself — git history preserves them):
//   (1) GRACE: SLOT_GRACE_MINUTES — a scheduled slot owns its day until
//       slot+90 min (slotPendingToday in computeCadenceTopUp), so a
//       merely-late scheduled run is never preempted by the backstop.
//   (2) IN-FLIGHT PROTECTION: a run created inside CADENCE_RECENT_RUN_MS
//       blocks a new dispatch — a started run owns the attempt.
//   (3) PUBLISH-LAYER GUARDS (blog-queue.ts + the p0/p5 routes): even
//       if two runs DO race through, the second AUTOMATIC publish is
//       refused (the 1-per-Cairo-day guard AND the 14-Cairo-day cadence
//       guard) — coach-requested rows are exempt (owner override,
//       Phase 162).
// ═════════════════════════════════════════════════════════════════

/** GitHub's documented worst-case scheduled-run delay (high load). */
export const SLOT_GRACE_MINUTES = 90;

export type PipelineDispatchLang = "ar" | "en";

// ═════════════════════════════════════════════════════════════════
// BIWEEKLY CADENCE (owner order 2026-12-28 «سياسة النشر الجديدة»):
// ONE Arabic article every 14 days + ONE English article every 14
// days with a 12-HOUR gap after the Arabic one — every anchor in
// Africa/Cairo. RECIPES ARE NOT PART OF THIS POLICY (owner order
// 2026-12-31 «لا تغيّر وتيرة الوصفات اليومية أو توقفها… لا تخلط
// سياسة المقالات بسياسة الوصفات»): the recipe pair keeps its own
// DAILY law below (one AR+EN pair per day, the 2026-11-10
// HEALTHY-RECIPES-PLATFORM law restored verbatim after the 2026-12-28
// closure had folded it into the weekly slowdown).
//
//   AR   Monday 05:00 UTC  = 07:00 Cairo (winter) / 08:00 (summer)
//   EN   Monday 17:00 UTC  = 19:00 Cairo (winter) / 20:00 (summer)
//        — exactly 12 hours after the AR slot, same Cairo day.
//   Pair completion keeps its direction: the AR slot CREATEs the pair
//   and its EN twin row; the EN slot 12h later ADOPTs/resumes the twin
//   (well inside the 144h pairing windows in blog-pairing.ts).
//
// The cadence is enforced by CALENDAR-DAY math in Africa/Cairo (the
// policy timezone — cairoDayNumber/cairoDaysBetween in blog-queue.ts,
// single source): the p5-publish guard refuses a new automated
// article for a language whose last automated published row was
// created fewer than BLOG_CADENCE_DAYS_PER_LANG (14) Cairo days ago,
// and the p0-research CREATE path refuses to open a new row for the
// same reason (a clean skip BEFORE any AI burn — resume/adopt/join of
// an existing cycle's rows stay untouched, and coach rows stay exempt
// per Phase 162).
//
// The GitHub cron schedule is the WEEKLY MONDAY HEARTBEAT (GitHub
// cron cannot express a true 14-day interval): on off weeks the P0
// cadence guard skips cleanly (zero AI burn) and the publish layer
// never sees a row; on due weeks the same heartbeat publishes. The
// daily 00:20 UTC server-side backstop (dispatch-pipelines) tops a
// genuinely missed cycle up on the first fire AFTER the 14th Cairo
// day, subject to the same guards — so the two channels can never
// double-publish (the publish-layer guards refuse) nor double-burn
// (the backstop checks the slot-imminence and recent-run windows
// below before dispatching).
// ═════════════════════════════════════════════════════════════════

/** One scheduled heartbeat slot. `day`: 0 = Monday … 6 = Sunday (ISO
 *  weekday of the UTC clock). */
export type CadenceSlot = { day: number; hourUTC: number };

/** AR heartbeat slot — Monday 05:00 UTC (cron `0 5 * * 1`), the
 *  Phase-119 morning anchor kept verbatim = 07:00 Cairo winter. */
export const AR_CADENCE_SLOT: CadenceSlot = { day: 0, hourUTC: 5 };

/** EN heartbeat slot — Monday 17:00 UTC (cron `0 17 * * 1`), exactly
 *  12 hours after AR_CADENCE_SLOT = 19:00 Cairo winter. */
export const EN_CADENCE_SLOT: CadenceSlot = { day: 0, hourUTC: 17 };

/** The AR→EN separation the policy mandates (hours). */
export const AR_EN_GAP_HOURS = 12;

export type CadenceTopUpDecision = {
  /** Cairo-day distance from the last automated publish to now. */
  daysSinceLastPublish: number | null;
  /** True when a new automated article for the cadence is allowed by
   *  the calendar (null last-publish = never published = due). */
  due: boolean;
  /** True when today is the slot weekday and the slot+grace has NOT
   *  elapsed yet — the scheduled heartbeat owns the day, so the
   *  backstay must not preempt it. */
  slotPendingToday: boolean;
  /** True when a run was created inside the recent-run window (an
   *  in-flight or just-finished attempt — never double-dispatch). */
  recentRun: boolean;
  /** How many top-up dispatches this backstop fire may issue (0 or 1). */
  dispatchNow: number;
  /** Human-readable verdict for the route's status line. */
  reason: string;
};

/** Default in-flight protection window: a workflow run created within
 *  the last 3 hours counts as "an attempt is already in play" — the
 *  pipeline (P0→P5) completes in well under 2h, so a run inside this
 *  window is either still running or just finished; the next daily
 *  fire retries if it failed honestly. */
export const CADENCE_RECENT_RUN_MS = 3 * 3_600_000;

/**
 * The cadence backstop's dispatch decision (pure — injected clock,
 * unit-testable). Inputs:
 *   - lastPublishedAt: created_at of the language's latest AUTOMATED
 *     published queue row (null = never / DB unknown — the caller
 *     decides; the route treats null as "never published" only when
 *     the DB answered, see postsCountUnknown handling there).
 *   - lastRunAt: the workflow's latest run creation (null = never).
 *   - slot: the heartbeat slot ({ day, hourUTC }).
 *   - cadenceDays: the per-language cadence (14 blog · 7 recipes).
 *   - postsCountUnknown: DB-unavailable flag — the route then does
 *     NOT dispatch (conservative; the heartbeat channel still fires).
 */
export function computeCadenceTopUp(opts: {
  now: Date;
  lastPublishedAt: Date | null;
  lastRunAt: Date | null;
  slot: CadenceSlot;
  cadenceDays: number;
  graceMinutes?: number;
  recentRunMs?: number;
  postsCountUnknown?: boolean;
}): CadenceTopUpDecision {
  const grace = opts.graceMinutes ?? SLOT_GRACE_MINUTES;
  const days =
    opts.lastPublishedAt === null
      ? null
      : cairoDaysBetween(opts.lastPublishedAt, opts.now);
  const due = days === null || days >= opts.cadenceDays;
  const nowMin = opts.now.getUTCHours() * 60 + opts.now.getUTCMinutes();
  const isoToday = (opts.now.getUTCDay() + 6) % 7; // 0 = Monday
  const slotPendingToday =
    isoToday === opts.slot.day &&
    nowMin < opts.slot.hourUTC * 60 + grace;
  const recentRun =
    opts.lastRunAt !== null &&
    opts.now.getTime() - opts.lastRunAt.getTime() <
      (opts.recentRunMs ?? CADENCE_RECENT_RUN_MS);
  const blocked =
    !due ||
    slotPendingToday ||
    recentRun ||
    (opts.postsCountUnknown ?? false);
  return {
    daysSinceLastPublish: days,
    due,
    slotPendingToday,
    recentRun,
    dispatchNow: blocked ? 0 : 1,
    reason: opts.postsCountUnknown
      ? "posts count unavailable — cadence decision needs the DB (conservative skip)"
      : !due
        ? `cadence not due (${days} < ${opts.cadenceDays} Cairo days since last automated publish)`
        : slotPendingToday
          ? "slot pending today — the scheduled heartbeat owns this day"
          : recentRun
            ? "recent run inside the in-flight window — no double dispatch"
            : days === null
              ? "never published — due"
              : `due (${days} >= ${opts.cadenceDays} Cairo days)`,
  };
}

/**
 * Sanitize a raw coach topic into an override-usable string (or null):
 * trimmed, capped at 300 chars, and only when it is long enough to be
 * sealable in a shared brief.
 */
export function usableCoachTopic(raw: unknown): string | null {
  const t = typeof raw === "string" ? raw.trim().slice(0, 300) : "";
  return t.length >= MIN_TOPIC_CHARS ? t : null;
}

/**
 * Push-dispatch the language's pipeline workflow. True ONLY when GitHub
 * accepted the dispatch (HTTP 204). Never throws.
 */
export async function dispatchBlogPipeline(opts: {
  lang: PipelineDispatchLang;
  /** Raw coach topic — sanitized internally; null/short = no override. */
  topic?: string | null;
  /** ai_jobs receipt id — echoed into the workflow logs for traceability. */
  jobId?: string | null;
}): Promise<boolean> {
  const token = process.env.GITHUB_DISPATCH_TOKEN;
  if (!token) {
    console.warn(
      "[blog-pipeline-dispatch] GITHUB_DISPATCH_TOKEN missing — article_generate falls back to the single-shot draft generator.",
    );
    return false;
  }
  const workflow = opts.lang === "en" ? "blog-post-en.yml" : "blog-post-ar.yml";
  const inputs: Record<string, string> = {};
  const topic = usableCoachTopic(opts.topic);
  if (topic) inputs.topic = topic;
  if (opts.jobId) inputs.job_id = String(opts.jobId).slice(0, 64);
  try {
    const res = await fetch(
      `https://api.github.com/repos/${REPO}/actions/workflows/${workflow}/dispatches`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: "application/vnd.github+json",
          "X-GitHub-Api-Version": "2022-11-28",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ ref: "main", inputs }),
        signal: AbortSignal.timeout(DISPATCH_TIMEOUT_MS),
      },
    );
    if (res.status !== 204) {
      console.warn(`[blog-pipeline-dispatch] dispatch rejected: HTTP ${res.status}`);
      return false;
    }
    return true;
  } catch (e) {
    console.warn(
      `[blog-pipeline-dispatch] dispatch failed: ${e instanceof Error ? e.message : e}`,
    );
    return false;
  }
}

// ═════════════════════════════════════════════════════════════════
// RECIPES DAILY LAW (HEALTHY-RECIPES-PLATFORM 2026-11-10, plan §6.3 —
// restored 2026-12-31 by owner order «لا تغيّر وتيرة الوصفات اليومية
// أو توقفها… لا تخلط سياسة المقالات بسياسة الوصفات»): ONE AR+EN
// pair per DAY at 06:30 UTC (cron `30 6 * * *`), a SEPARATE content
// type with its own daily backstop law — never part of the blog's
// biweekly cadence. The helpers below are the pre-2026-12-28 daily
// engine restored verbatim (git history: the 6e6ecd5^ versions).
// ═════════════════════════════════════════════════════════════════

/** The recipes pair's daily slot hour (UTC) — cron `30 6 * * *`. */
export const RECIPES_SLOT_HOUR_UTC = 6;

/** How many of `slots` (UTC hours) have fully elapsed their grace
 *  window at the given clock (pure). */
export function expectedSlotsThrough(
  slots: readonly number[],
  utcHour: number,
  utcMinute: number,
  graceMinutes: number = SLOT_GRACE_MINUTES,
): number {
  const nowMin = utcHour * 60 + utcMinute;
  return slots.filter((s) => nowMin - s * 60 >= graceMinutes).length;
}

export type TopUpDecision = {
  /** Slots whose grace window elapsed through the given time. */
  expected: number;
  /** Coverage = max(run-count, post-count) — either means "slot served". */
  covered: number;
  /** How many top-up dispatches are warranted (never negative). */
  missing: number;
  /** True when the post count was unavailable and runs alone decided. */
  postsCountUnknown: boolean;
};

/**
 * The backstop's dispatch decision (pure). Coverage semantics:
 *   - runsToday: non-failed workflow runs created in the judged window
 *     (IN-FLIGHT runs count — conclusion null — because a started run
 *     owns the slot).
 *   - postsToday: pairs published in the judged window (nullable — DB
 *     unavailable → fall back to run-counting, the pre-171 behavior).
 */
export function computeTopUp(opts: {
  slots: readonly number[];
  utcHour: number;
  utcMinute: number;
  runsToday: number;
  postsToday: number | null;
  graceMinutes?: number;
}): TopUpDecision {
  const expected = expectedSlotsThrough(
    opts.slots,
    opts.utcHour,
    opts.utcMinute,
    opts.graceMinutes,
  );
  const covered = Math.max(
    opts.runsToday,
    opts.postsToday ?? opts.runsToday,
  );
  return {
    expected,
    covered,
    missing: Math.max(0, expected - covered),
    postsCountUnknown: opts.postsToday === null,
  };
}

export type RecipesJudgingDay = {
  /** The judged UTC day's 00:00 boundary. */
  dayStart: Date;
  /** Runs/posts counting window END (exclusive): the judged day's end
   *  when judging a previous day, or `now` when judging today. */
  windowEnd: Date;
  /** The clock the pure slot expectation reads — a judged previous day
   *  is evaluated at 23:59 (fully elapsed), never at the raw fire time
   *  (00:20 would read "before today's slot" and expect nothing). */
  utcHour: number;
  utcMinute: number;
  /** True when the judged day is a PREVIOUS UTC day. */
  isPreviousDay: boolean;
};

/**
 * M2-1 (2026-12-17): the 00:20 UTC backstop fire happens BEFORE today's
 * 06:30 slot, so the judged day is the most recent day whose slot grace
 * fully elapsed — at 00:20 that is YESTERDAY (evaluated at its 23:59,
 * its full counting window). A fire at/after 07:30 UTC judges TODAY.
 * Pure: injected clock, unit-testable.
 */
export function recipesJudgingDay(
  now: Date,
  slotHour: number = RECIPES_SLOT_HOUR_UTC,
  graceMinutes: number = SLOT_GRACE_MINUTES,
): RecipesJudgingDay {
  const nowMin = now.getUTCHours() * 60 + now.getUTCMinutes();
  const graceEndMin = slotHour * 60 + graceMinutes;
  const todayStart = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
  if (nowMin >= graceEndMin) {
    return {
      dayStart: todayStart,
      windowEnd: now,
      utcHour: now.getUTCHours(),
      utcMinute: now.getUTCMinutes(),
      isPreviousDay: false,
    };
  }
  const dayStart = new Date(todayStart.getTime() - 86_400_000);
  return {
    dayStart,
    windowEnd: new Date(dayStart.getTime() + 86_400_000),
    utcHour: 23,
    utcMinute: 59,
    isPreviousDay: true,
  };
}
