import { NextRequest, NextResponse } from "next/server";
import { verifyCronAuth } from "@/lib/cron-auth";
import {
  computeCadenceTopUp,
  AR_CADENCE_SLOT,
  EN_CADENCE_SLOT,
  RECIPES_CADENCE_SLOT,
  RECIPES_CADENCE_DAYS,
  type CadenceSlot,
} from "@/lib/blog-pipeline-dispatch";
import { supabaseAdmin, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import {
  lastAutomatedPublishedCreatedAt,
  BLOG_CADENCE_DAYS_PER_LANG,
} from "@/lib/blog-queue";
import { lastPublishedPairPublishedAt } from "@/lib/recipes-queue";

export const maxDuration = 60;

/**
 * SCHEDULER-INDEPENDENT PIPELINE DISPATCHER (SCHEDULE HEALTH LAW §8-3/§8-5).
 *
 * WHY THIS EXISTS (2026-08-27 incident): GitHub silently de-registered ALL
 * scheduled workflows in this repo (last schedule fire 2026-08-26T16:39Z;
 * dispatch/push runs kept working). The API enable + touching-commit remedy
 * did NOT restore firing within 90 min across 9+ cron slots. This endpoint
 * makes blog production independent of GitHub's scheduler:
 *
 * BIWEEKLY CADENCE (owner order 2026-12-28 «مقال عربي واحد كل 14 يومًا ·
 * مقال إنجليزي واحد كل 14 يومًا بفاصل 12 ساعة · وصفة واحدة كل أسبوعين ·
 * جميع المواعيد بتوقيت Africa/Cairo»): the GitHub crons are the WEEKLY
 * MONDAY HEARTBEAT (AR 05:00 UTC = 07:00 Cairo winter · EN 17:00 UTC =
 * 19:00 Cairo winter — exactly 12h after AR; recipes THURSDAY 06:30
 * UTC = 08:30 Cairo winter), and the CADENCE itself lives in the
 * publish layer (14 Cairo days for the articles AND for the recipe pair
 * alike — owner clarification 2026-12-31; p0-research refuses to OPEN a
 * row on an ineligible
 * day, p5-publish refuses to publish inside the window, both
 * coach-exempt per Phase 162). This backstop fires daily at 00:20 UTC
 * (M2-1/E-05, 2026-12-17: the fresh Groq TPD window right after the
 * 00:00 UTC daily-quota reset — the measured evening defect had the
 * top-up dispatches firing at ~199,958/200,000 TPD burned and
 * degrading the generation chain to free openrouter models; the
 * server-side /etc/cron.d/alkemos on the AWS Lightsail origin remains
 * the SOLE fire channel since the 2026-10-10 cutover; the Vercel crons
 * were retired EMPTY at cutover, see docs/VERCEL-LEFTOVERS-AUDIT-2026-11-08.md)
 * and tops up a cycle the heartbeat missed using the pure cadence
 * engine (computeCadenceTopUp — blog-pipeline-dispatch.ts, single
 * source): DUE = the language's last automated published queue row was
 * created ≥14 Cairo days ago (recipes too); the dispatch is blocked
 * when today is the slot weekday and the scheduled heartbeat has not
 * elapsed its grace yet (slotPendingToday — never preempt the
 * scheduler) or a run is inside the 3h in-flight window (never
 * double-dispatch) or the DB is unavailable (conservative skip — the
 * heartbeat channel still fires). At most ONE top-up per language per
 * fire; the publish-layer guards refuse anything out of cadence
 * regardless of path (retries, manual re-runs, backstops, accumulated
 * queue rows alike).
 *
 * It also rescues the every-10-minutes ai-jobs worker when its last run is
 * stale (>15 min) — meaningful when an external cron calls this endpoint
 * every few minutes (Layer 2); harmless when called once daily.
 *
 * AUTH: the caller sends Authorization: Bearer <CRON_SECRET> (the
 * server cron's curl since the 2026-10-10 AWS cutover — originally
 * Vercel Cron; fail-closed, same C4 pattern as the other cron routes).
 *
 * TOKEN: requires GITHUB_DISPATCH_TOKEN (server env — the app's
 * /srv/alkemos/shared/.env on the Lightsail origin, provisioned by
 * deploy-aws.yml) — a fine-grained GitHub PAT scoped to THIS repo with
 * Actions: Read and write ONLY.
 * Never commit a PAT into the repo (§3.2). Without the token the endpoint
 * answers 503 with setup instructions (dormant, never crashes the cron).
 *
 * GET /api/cron/dispatch-pipelines
 */

const REPO = "muscleshubfit-cpu/alkemos-aws"; // OPS-TRANSITION 2026-10-10: coach pipeline dispatch targets the new repo
const EN_WORKFLOW = "blog-post-en.yml";
const AR_WORKFLOW = "blog-post-ar.yml";
const AI_JOBS_WORKFLOW = "process-ai-jobs.yml";
// RECIPES BIWEEKLY CADENCE (owner order 2026-12-28 + clarification
// 2026-12-31 «وصفة واحدة كل أسبوعين»): the pair's backstop — the
// Thursday 06:30 UTC heartbeat is the historical anchor kept verbatim;
// the 14-day cadence lives in the publish layer (was daily → weekly →
// biweekly).
const RECIPES_WORKFLOW = "recipe-post.yml";
// BIWEEKLY CADENCE (owner order 2026-12-28): the two article heartbeats.
const BLOG_CADENCE_PLANS: Array<{
  workflow: string;
  lang: "en" | "ar";
  slot: CadenceSlot;
}> = [
  { workflow: EN_WORKFLOW, lang: "en", slot: EN_CADENCE_SLOT },
  { workflow: AR_WORKFLOW, lang: "ar", slot: AR_CADENCE_SLOT },
];
const AI_JOBS_STALE_MS = 15 * 60 * 1000;

type DispatchCheck = {
  workflow: string;
  /** Cadence scope of the decision (14 Cairo days for both). Absent on
   *  the ai-jobs worker rescue (no quota semantics). */
  scope?: "blog-biweekly" | "recipes-biweekly";
  /** Cairo days since the last automated publish (null = never). */
  daysSinceLastPublish: number | null;
  dispatched: number;
  status: "dispatched" | "up-to-date" | "error";
  detail?: string;
};

function ghHeaders(token: string): HeadersInit {
  return {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
  };
}

/** The workflow's latest run creation time (any conclusion — an
 *  in-flight OR failed attempt both mean "an attempt was made
 *  recently"; the cadence engine's recentRun window decides whether
 *  it blocks a new dispatch). Read-only, never throws upward. */
async function lastRunAt(token: string, workflow: string): Promise<Date | null> {
  const res = await fetch(
    `https://api.github.com/repos/${REPO}/actions/workflows/${workflow}/runs?per_page=1`,
    { headers: ghHeaders(token), signal: AbortSignal.timeout(20_000) },
  );
  if (!res.ok) throw new Error(`last-run query ${workflow}: HTTP ${res.status}`);
  const data = (await res.json()) as { workflow_runs?: Array<{ created_at?: string }> };
  const at = data.workflow_runs?.[0]?.created_at;
  return at ? new Date(at) : null;
}

async function dispatchWorkflow(token: string, workflow: string): Promise<void> {
  const res = await fetch(
    `https://api.github.com/repos/${REPO}/actions/workflows/${workflow}/dispatches`,
    {
      method: "POST",
      headers: ghHeaders(token),
      body: JSON.stringify({ ref: "main" }),
      signal: AbortSignal.timeout(20_000),
    },
  );
  if (res.status !== 204) throw new Error(`dispatch ${workflow}: HTTP ${res.status}`);
}

export async function GET(request: NextRequest) {
  // ── Auth (fail-closed, C4 pattern) ──────────────────────────────────
  // M6 (audit 2026-09-07): constant-time CRON_SECRET check.
  if (!verifyCronAuth(request))
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const token = process.env.GITHUB_DISPATCH_TOKEN;
  if (!token) {
    return NextResponse.json(
      {
        error: "GITHUB_DISPATCH_TOKEN not configured on this deployment.",
        setup:
          "Add a fine-grained GitHub PAT (this repo only, Actions: Read and write) as GITHUB_DISPATCH_TOKEN in the server's shared/.env, then restart the app (pm2 restart).",
      },
      { status: 503 },
    );
  }

  const utcNow = new Date();
  const results: DispatchCheck[] = [];

  // ── Blog language pipelines: cadence top-up (14 Cairo days/lang) ────
  // BIWEEKLY CADENCE (owner order 2026-12-28): the weekly Monday
  // heartbeat owns its slot day (slotPendingToday); this daily fire
  // only tops up a cycle that is DUE (≥14 Cairo days since the
  // language's last automated publish) AND not already being served
  // (in-flight window). The publish layer (p0 row-creation guard +
  // p5 cadence guard) refuses anything out of cadence on every path.
  for (const plan of BLOG_CADENCE_PLANS) {
    try {
      const anchor = await lastAutomatedPublishedCreatedAt(plan.lang);
      const lastRun = await lastRunAt(token, plan.workflow);
      const decision = computeCadenceTopUp({
        now: utcNow,
        lastPublishedAt: anchor.ok && anchor.at ? new Date(anchor.at) : null,
        lastRunAt: lastRun,
        slot: plan.slot,
        cadenceDays: BLOG_CADENCE_DAYS_PER_LANG,
        postsCountUnknown: !anchor.ok,
      });
      let dispatched = 0;
      for (let i = 0; i < decision.dispatchNow; i++) {
        await dispatchWorkflow(token, plan.workflow);
        dispatched += 1;
      }
      results.push({
        workflow: plan.workflow,
        scope: "blog-biweekly",
        daysSinceLastPublish: decision.daysSinceLastPublish,
        dispatched,
        status: dispatched > 0 ? "dispatched" : "up-to-date",
        detail: decision.reason,
      });
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      results.push({
        workflow: plan.workflow,
        scope: "blog-biweekly",
        daysSinceLastPublish: null,
        dispatched: 0,
        status: "error",
        detail: msg,
      });
    }
  }

  // ── Recipes pair: cadence top-up (ONE pair every 14 days) ───────────
  // RECIPES BIWEEKLY CADENCE (owner clarification 2026-12-31): the
  // Thursday 06:30 UTC heartbeat owns its slot day; this daily fire tops
  // up a missed cycle when the last published pair is ≥14 Cairo days
  // old. The r6-publish route's cadence guard + the recipes_one_per_day_uidx
  // structural index remain the publish-layer defenses.
  try {
    const pair = await lastPublishedPairPublishedAt();
    const lastRun = await lastRunAt(token, RECIPES_WORKFLOW);
    const decision = computeCadenceTopUp({
      now: utcNow,
      lastPublishedAt: pair.ok && pair.at ? new Date(pair.at) : null,
      lastRunAt: lastRun,
      slot: RECIPES_CADENCE_SLOT,
      cadenceDays: RECIPES_CADENCE_DAYS,
      postsCountUnknown: !pair.ok,
    });
    let dispatched = 0;
    for (let i = 0; i < decision.dispatchNow; i++) {
      await dispatchWorkflow(token, RECIPES_WORKFLOW);
      dispatched += 1;
    }
    results.push({
      workflow: RECIPES_WORKFLOW,
      scope: "recipes-biweekly",
      daysSinceLastPublish: decision.daysSinceLastPublish,
      dispatched,
      status: dispatched > 0 ? "dispatched" : "up-to-date",
      detail: decision.reason,
    });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    results.push({
      workflow: RECIPES_WORKFLOW,
      scope: "recipes-biweekly",
      daysSinceLastPublish: null,
      dispatched: 0,
      status: "error",
      detail: msg,
    });
  }

  // ── ai-jobs worker: rescue when stale ───────────────────────────────
  try {
    const last = await lastRunAt(token, AI_JOBS_WORKFLOW);
    const stale = !last || utcNow.getTime() - last.getTime() > AI_JOBS_STALE_MS;
    if (stale) {
      await dispatchWorkflow(token, AI_JOBS_WORKFLOW);
      results.push({
        workflow: AI_JOBS_WORKFLOW,
        daysSinceLastPublish: null,
        dispatched: 1,
        status: "dispatched",
        detail: last ? `last run ${last.toISOString()} (>15 min stale)` : "no runs ever",
      });
    } else {
      results.push({
        workflow: AI_JOBS_WORKFLOW,
        daysSinceLastPublish: null,
        dispatched: 0,
        status: "up-to-date",
        detail: `last run ${last?.toISOString()}`,
      });
    }
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    results.push({
      workflow: AI_JOBS_WORKFLOW,
      daysSinceLastPublish: null,
      dispatched: 0,
      status: "error",
      detail: msg,
    });
  }

  return NextResponse.json({
    ok: results.every((r) => r.status !== "error"),
    checkedAt: utcNow.toISOString(),
    results,
  });
}
