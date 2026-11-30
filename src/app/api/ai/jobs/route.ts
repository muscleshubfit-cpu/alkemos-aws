import { NextRequest, NextResponse } from "next/server";
import { requireUser, requireCoach, authRequired } from "@/lib/auth-server";
import { checkSwapQuota, checkUnifiedPlanQuota, checkMealScanQuota } from "@/lib/tier-limits";
import {
  isAiJobType,
  JOB_GATE,
  JOB_ETA_MINUTES,
  MAX_PAYLOAD_BYTES,
  enqueueAiJob,
  sanitizeJobPayload,
} from "@/lib/ai-jobs";
import { dispatchAiJobsRunner } from "@/lib/ai-runner-dispatch";
import { dispatchBlogPipeline, usableCoachTopic } from "@/lib/blog-pipeline-dispatch";
import { aiJobEnqueueBodySchema } from "@/lib/validation/schemas";
import {
  MEAL_SCAN_LABELS,
  MEAL_SCAN_DAILY_LIMIT,
  MEAL_SCAN_GLOBAL_MONTHLY_CAP,
} from "@/lib/meal-scan-shared";
import { LABEL_OCR_LABELS } from "@/lib/label-ocr-shared";
import { MEAL_IDEAS_LABELS } from "@/lib/meal-ideas-shared";

/**
 * AI Jobs API — enqueue + poll.
 *
 * OWNER DIRECTIVE (2026-08-27): ALL batch AI work goes through the
 * `ai_jobs` queue and executes natively in GitHub Actions
 * (process-ai-jobs.yml). This route NEVER calls an AI model — it only
 * validates, gates, writes the queue row (service-role), and serves
 * job status back to the UI.
 *
 * POST /api/ai/jobs        body: { type, payload }
 *   Gates per type:
 *     plan_* / article_tool / article_generate / social_post → coach only
 *       (2026-11-14): PLUS a member SELF-SERVICE branch for
 *       plan_nutrition / plan_workout — a CLIENT may enqueue a plan job
 *       for HIMSELF only (payload.clientId === requester, enforced
 *       below) gated by his unified monthly quota; coaches keep the
 *       B2B gates below. This powers the Plans-section generation.
 *     meal_regenerate / exercise_regenerate → logged-in user AND the
 *       INDEPENDENT monthly swap quota for that type (2026-11-14 —
 *       evolved from the retired weekly C16 limits), recorded on success.
 * GET  /api/ai/jobs?id=<uuid>   → own single job (status/result)
 * GET  /api/ai/jobs?limit=10    → own recent jobs (queue visibility)
 *
 * EVENT-DRIVEN DISPATCH (§8, 2026-08-28): GitHub de-registered repo-wide
 * scheduled workflows (the every-10-min worker had ONE run ever) — so after a
 * successful enqueue this route PUSH-triggers the runner via the GitHub
 * API (fail-open; requires GITHUB_DISPATCH_TOKEN on the deployment).
 * The response carries runnerDispatched so clients/logs can warn when
 * only the backstop layers (daily Vercel cron / scheduler) remain.
 *
 * SECURITY: every row carries requested_by = verified session id; RLS lets
 * users SELECT only their own rows; there are NO browser write policies.
 *
 * Wave 2B (2026-09-17): the POST body passes the central zod envelope
 * gate (aiJobEnqueueBodySchema — type is a bounded string, payload stays
 * unknown, unknown keys stripped). Every gate failure re-derives the
 * legacy «Unknown job type» 400 verbatim (legacy coerced non-string
 * types through String() and they died on the same check anyway). The
 * isAiJobType allowlist, the 40KB envelope cap (413) and the
 * sanitizeJobPayload policy inside enqueueAiJob stay this route's.
 */
export const maxDuration = 30;

export async function POST(request: NextRequest) {
  try {
    // ── Auth: jobs require a logged-in identity when Supabase is wired. ──
    let userId: string | undefined;
    let authTier: string | undefined;
    let authRole: string | undefined;
    if (authRequired) {
      const auth = await requireUser(request);
      if (auth instanceof Response) return auth;
      userId = auth.id;
      authTier = auth.membership_tier;
      authRole = auth.role;
    }

    const body = await request.json().catch(() => null);

    // Wave 2B zod envelope gate — the legacy «Unknown job type» 400 is
    // re-derived verbatim on every gate failure (non-object bodies and
    // non-string types all died on the same check in legacy).
    const parsedJob = aiJobEnqueueBodySchema.safeParse(body);
    if (!parsedJob.success) {
      return NextResponse.json({ error: "Unknown job type" }, { status: 400 });
    }
    const type = parsedJob.data.type;
    // The gate keeps payload shape-open (z.unknown — scalar payloads
    // behaved identically in legacy through the `any` body); this cast
    // only restores the enqueue signature, it changes no runtime step:
    // the REAL payload policy is sanitizeJobPayload inside enqueueAiJob.
    const payload = parsedJob.data.payload as Record<string, unknown> | undefined;

    if (!isAiJobType(type)) {
      return NextResponse.json({ error: "Unknown job type" }, { status: 400 });
    }

    // Payload envelope cap — plan payloads carry questionnaires inline,
    // everything else is smaller; 40 KB rejects abuse without breaking UX.
    const size = JSON.stringify(payload ?? {}).length;
    if (size > MAX_PAYLOAD_BYTES) {
      return NextResponse.json(
        { error: "Payload too large" },
        { status: 413 },
      );
    }

    // ── Per-type gating BEFORE any write. ──────────────────────────────
    const gate = JOB_GATE[type];

    // ── F2-ج MEAL SCAN + F2-د LABEL OCR (owner orders 2026-11-30 —
    //    D-3's five clauses + the frames' operational decisions): two
    //    DEDICATED gate branches — the paid-membership eligibility, the
    //    per-feature kill switch and the shared atomic image-scan
    //    budget RPC. Both branches RETURN: neither job type ever rides
    //    the generic coach/swap-quota paths below, and the enqueue
    //    itself goes through enqueue_image_scan (migration 0139 — the
    //    generalized advisory-locked door counting BOTH kinds against
    //    the 2/day + 900/month budget; 0138's enqueue_meal_scan stays
    //    in the DB untouched — the never-edit law — and is superseded
    //    by this door), NEVER the generic enqueueAiJob.
    if (gate === "user_meal_scan") {
      if (!authRequired || !userId) {
        return NextResponse.json(
          { error: "Not configured" },
          { status: 501 },
        );
      }
      const { mealScanEnabled } = await import("@/lib/meal-scan");
      if (!mealScanEnabled()) {
        return NextResponse.json(
          {
            error: MEAL_SCAN_LABELS.pausedAr,
            errorEn: MEAL_SCAN_LABELS.pausedEn,
            code: "disabled",
          },
          { status: 503 },
        );
      }
      // D-3 بند 1 — PAID MEMBERSHIPS ONLY (fail-closed on read failure).
      const quota = await checkMealScanQuota({ userId });
      if (!quota.eligible) {
        return NextResponse.json(
          {
            error: MEAL_SCAN_LABELS.upgradeAr,
            errorEn: MEAL_SCAN_LABELS.upgradeEn,
            code: "subscription_required",
            subscriptionRequired: true,
          },
          { status: 402 },
        );
      }
      // The sanitized payload — the storage path the /api/upload service
      // built + the HITL prefill context (whitelist law, hostile values
      // degrade to ""/defaults and the processor refuses an empty path).
      const clean = sanitizeJobPayload("meal_scan", payload ?? {}) as {
        storagePath: string;
      };
      if (!clean.storagePath) {
        return NextResponse.json(
          { error: "Bad request — no uploaded photo path" },
          { status: 400 },
        );
      }
      const { supabaseAdmin, isSupabaseAdminConfigured } = await import(
        "@/lib/supabase/admin"
      );
      if (!isSupabaseAdminConfigured || !supabaseAdmin) {
        return NextResponse.json({ error: "Server not configured" }, { status: 501 });
      }
      // The atomic door: advisory-locked daily/monthly budget accounting
      // (counting BOTH image kinds — meal + label) + per-kind twin dedup
      // + the insert — ONE transaction (migration 0139, the generalized
      // door; 0138's single-kind counts are superseded, its function stays
      // untouched in the DB). The limits arrive from the shared constants
      // (memberships.ts mirrors the daily number for the advertised
      // limits — canary-pinned).
      const { data: rpcData, error: rpcError } = await supabaseAdmin.rpc(
        "enqueue_image_scan",
        {
          p_user_id: userId,
          p_kind: "meal_scan",
          p_daily_limit: MEAL_SCAN_DAILY_LIMIT,
          p_global_cap: MEAL_SCAN_GLOBAL_MONTHLY_CAP,
          p_payload: clean,
        },
      );
      if (rpcError) {
        console.error("[api/ai/jobs] meal_scan RPC error:", rpcError.message);
        return NextResponse.json(
          { error: "Something went wrong on our side. Please try again in a moment." },
          { status: 500 },
        );
      }
      const verdict = (rpcData ?? {}) as {
        ok?: boolean;
        id?: string;
        code?: string;
        used?: number;
        limit?: number;
        dedup?: boolean;
      };
      if (!verdict.ok) {
        const daily = verdict.code === "daily_exhausted";
        return NextResponse.json(
          {
            error: daily ? MEAL_SCAN_LABELS.dailyExhaustedAr : MEAL_SCAN_LABELS.globalCapAr,
            errorEn: daily ? MEAL_SCAN_LABELS.dailyExhaustedEn : MEAL_SCAN_LABELS.globalCapEn,
            code: daily ? "daily_exhausted" : "global_cap",
            rateLimited: true,
            used: verdict.used ?? 0,
            limit: verdict.limit ?? 0,
          },
          { status: 429, headers: { "Retry-After": "3600" } },
        );
      }
      // EVENT-DRIVEN AI DISPATCH LAW — push-trigger the runner.
      const runnerDispatched = await dispatchAiJobsRunner();
      return NextResponse.json({
        jobId: verdict.id,
        dedup: verdict.dedup === true,
        etaMinutes: runnerDispatched ? 3 : JOB_ETA_MINUTES,
        runnerDispatched,
        message: MEAL_SCAN_LABELS.processingAr,
      });
    }

    // ── F2-د LABEL OCR (Wave 4 item 1 — owner order 2026-11-30 «نفّذ
    //    البند التالي غير المنفذ حسب ترتيب الخطة المعتمدة في
    //    المستودع»): the SAME dedicated branch shape as meal_scan —
    //    its own kill switch (LABEL_SCAN_ENABLED — per-feature
    //    rollback), the SAME paid-membership eligibility (D-3 §2-1
    //    generalized to every meal-image-analysis feature), and the
    //    SAME shared atomic image-scan budget door counting BOTH
    //    kinds. This branch RETURNS before every generic gate below.
    if (gate === "user_label_scan") {
      if (!authRequired || !userId) {
        return NextResponse.json(
          { error: "Not configured" },
          { status: 501 },
        );
      }
      const { labelOcrEnabled } = await import("@/lib/label-ocr");
      if (!labelOcrEnabled()) {
        return NextResponse.json(
          {
            error: LABEL_OCR_LABELS.pausedAr,
            errorEn: LABEL_OCR_LABELS.pausedEn,
            code: "disabled",
          },
          { status: 503 },
        );
      }
      // D-3 بند 1 (generalized) — PAID MEMBERSHIPS ONLY (fail-closed on
      // read failure; the label budget is the same scan budget).
      const quota = await checkMealScanQuota({ userId });
      if (!quota.eligible) {
        return NextResponse.json(
          {
            error: LABEL_OCR_LABELS.upgradeAr,
            errorEn: LABEL_OCR_LABELS.upgradeEn,
            code: "subscription_required",
            subscriptionRequired: true,
          },
          { status: 402 },
        );
      }
      // The sanitized payload — the storage path + the member's language
      // (whitelist law; hostile values degrade to "" and the processor
      // refuses an empty path).
      const clean = sanitizeJobPayload("label_scan", payload ?? {}) as {
        storagePath: string;
      };
      if (!clean.storagePath) {
        return NextResponse.json(
          { error: "Bad request — no uploaded photo path" },
          { status: 400 },
        );
      }
      const { supabaseAdmin, isSupabaseAdminConfigured } = await import(
        "@/lib/supabase/admin"
      );
      if (!isSupabaseAdminConfigured || !supabaseAdmin) {
        return NextResponse.json({ error: "Server not configured" }, { status: 501 });
      }
      // The SAME shared atomic door (migration 0139) with kind=
      // label_scan — the budget counts meal + label scans together.
      const { data: rpcData, error: rpcError } = await supabaseAdmin.rpc(
        "enqueue_image_scan",
        {
          p_user_id: userId,
          p_kind: "label_scan",
          p_daily_limit: MEAL_SCAN_DAILY_LIMIT,
          p_global_cap: MEAL_SCAN_GLOBAL_MONTHLY_CAP,
          p_payload: clean,
        },
      );
      if (rpcError) {
        console.error("[api/ai/jobs] label_scan RPC error:", rpcError.message);
        return NextResponse.json(
          { error: "Something went wrong on our side. Please try again in a moment." },
          { status: 500 },
        );
      }
      const verdict = (rpcData ?? {}) as {
        ok?: boolean;
        id?: string;
        code?: string;
        used?: number;
        limit?: number;
        dedup?: boolean;
      };
      if (!verdict.ok) {
        const daily = verdict.code === "daily_exhausted";
        return NextResponse.json(
          {
            error: daily ? LABEL_OCR_LABELS.dailyExhaustedAr : LABEL_OCR_LABELS.globalCapAr,
            errorEn: daily ? LABEL_OCR_LABELS.dailyExhaustedEn : LABEL_OCR_LABELS.globalCapEn,
            code: daily ? "daily_exhausted" : "global_cap",
            rateLimited: true,
            used: verdict.used ?? 0,
            limit: verdict.limit ?? 0,
          },
          { status: 429, headers: { "Retry-After": "3600" } },
        );
      }
      // EVENT-DRIVEN AI DISPATCH LAW — push-trigger the runner.
      const runnerDispatched = await dispatchAiJobsRunner();
      return NextResponse.json({
        jobId: verdict.id,
        dedup: verdict.dedup === true,
        etaMinutes: runnerDispatched ? 3 : JOB_ETA_MINUTES,
        runnerDispatched,
        message: LABEL_OCR_LABELS.processingAr,
      });
    }

    // ── F2-هـ MEAL IDEAS (Wave 4 item 2 — owner order 2026-12-01 «نفّذ
    //    البند التالي غير المنفذ حسب ترتيب الخطة المعتمدة في
    //    المستودع»): a dedicated gate branch — the diary's TEXT feature
    //    «توليد 1-3 أفكار مخصصة للمتبقي من ماكروز اليوم». It rides the
    //    UNIFIED MONTHLY SWAP QUOTA (the "meal" family — checkSwapQuota
    //    here, success-only plan_swaps recording by the runner with
    //    migration 0110's UNIQUE job_ref), NOT the image-scan budget: D-3
    //    §2-1 governs photo analysis only and the zero-new-structure law
    //    forbids inventing a parallel quota for a text feature. The
    //    branch RETURNS before every generic gate below (the two scan
    //    branches' shape).
    if (gate === "user_meal_ideas") {
      if (!authRequired || !userId) {
        return NextResponse.json(
          { error: "Not configured" },
          { status: 501 },
        );
      }
      const { mealIdeasEnabled, precheckMealIdeas } = await import("@/lib/meal-ideas");
      if (!mealIdeasEnabled()) {
        return NextResponse.json(
          {
            error: MEAL_IDEAS_LABELS.pausedAr,
            errorEn: MEAL_IDEAS_LABELS.pausedEn,
            code: "disabled",
          },
          { status: 503 },
        );
      }
      // The sanitized payload — ONLY {logDate, mealKey, lang} (the
      // whitelist law; the remaining macros / targets / constraints are
      // computed SERVER-side from the member's own rows — #3 FIX).
      const clean = sanitizeJobPayload("meal_ideas", payload ?? {}) as {
        logDate: string;
      };
      if (!clean.logDate) {
        return NextResponse.json(
          { error: "Bad request — no diary date" },
          { status: 400 },
        );
      }
      // The honest precheck BEFORE any quota attention burns: no targets
      // on file → the honest no_targets refusal; remaining under the
      // floor → the friendly depleted answer (NO job, NO quota, NO AI
      // call — the member already met today's targets). The processor
      // re-checks at processing time (the truth of the moment governs).
      const precheck = await precheckMealIdeas(userId, clean.logDate);
      if (precheck.ok === false && precheck.code === "no_targets") {
        return NextResponse.json(
          {
            error: MEAL_IDEAS_LABELS.noTargetsAr,
            errorEn: MEAL_IDEAS_LABELS.noTargetsEn,
            code: "no_targets",
          },
          { status: 400 },
        );
      }
      if (precheck.ok === false && precheck.code === "depleted") {
        return NextResponse.json(
          {
            depleted: true,
            code: "depleted",
            message: MEAL_IDEAS_LABELS.depletedAr,
            messageEn: MEAL_IDEAS_LABELS.depletedEn,
          },
          { status: 200 },
        );
      }
      // The unified swap quota (meal family) — CHECK-ONLY here (the
      // AI-QUOTAS completion-order law): the unit is recorded by the
      // runner when the job lands `done` (success-only; a failed idea
      // request never burns a paid unit). NO staff bypass: the diary is
      // a member surface (the F2-ج law — a staff member without a paid
      // subscription is honestly not eligible).
      const swapCheck = await checkSwapQuota(userId, "meal", authTier, false);
      if (!swapCheck.allowed) {
        return NextResponse.json(
          {
            error: swapCheck.subscriptionRequired
              ? MEAL_IDEAS_LABELS.upgradeAr
              : MEAL_IDEAS_LABELS.exhaustedAr,
            errorEn: swapCheck.subscriptionRequired
              ? MEAL_IDEAS_LABELS.upgradeEn
              : MEAL_IDEAS_LABELS.exhaustedEn,
            code: swapCheck.subscriptionRequired
              ? "subscription_required"
              : "swap_quota_exhausted",
            subscriptionRequired: swapCheck.subscriptionRequired,
            rateLimited: !swapCheck.subscriptionRequired,
            used: swapCheck.used,
            limit: swapCheck.limit,
            renewsAt: swapCheck.renewsAt ?? null,
          },
          {
            status: swapCheck.subscriptionRequired ? 402 : 429,
            headers: { "Retry-After": swapCheck.subscriptionRequired ? "3600" : "86400" },
          },
        );
      }
      // The generic enqueue (sanitizeJobPayload already ran — the
      // whitelist shape IS the stored payload; the swap quota needs no
      // atomic door: it is check-at-enqueue + success-only recording,
      // the documented soft convention of the swap family).
      const { supabaseAdmin, isSupabaseAdminConfigured } = await import(
        "@/lib/supabase/admin"
      );
      if (!isSupabaseAdminConfigured || !supabaseAdmin) {
        return NextResponse.json({ error: "Server not configured" }, { status: 501 });
      }
      // NUT-9 (the audit's double-click law, scoped to this surface): the
      // generic enqueueAiJob dedup keys on payload.clientId, which this
      // member-self-service payload never carries — so a QUEUED/PROCESSING
      // meal_ideas job for the SAME member + diary date within the last 3
      // minutes is returned AS-IS: one click, one job, one swap unit.
      // Best-effort by the queue's law — a lookup error proceeds to a
      // fresh insert (never blocks the click).
      try {
        const dedupWindowStart = new Date(Date.now() - 3 * 60 * 1000).toISOString();
        const { data: recent } = await supabaseAdmin
          .from("ai_jobs")
          .select("id, payload")
          .eq("job_type", "meal_ideas")
          .eq("requested_by", userId)
          .in("status", ["queued", "processing"])
          .gte("created_at", dedupWindowStart)
          .order("created_at", { ascending: false })
          .limit(5);
        const twin = ((recent ?? []) as Array<{ id: string; payload?: Record<string, unknown> }>).find(
          (r) => String(r.payload?.logDate ?? "") === clean.logDate,
        );
        if (twin) {
          const runnerDispatched = await dispatchAiJobsRunner();
          return NextResponse.json({
            jobId: twin.id,
            dedup: true,
            etaMinutes: runnerDispatched ? 3 : JOB_ETA_MINUTES,
            runnerDispatched,
            message: MEAL_IDEAS_LABELS.processingAr,
          });
        }
      } catch {
        /* best-effort — a fresh insert below */
      }
      const { id } = await enqueueAiJob({
        type,
        payload: clean,
        requestedBy: userId,
      });
      // EVENT-DRIVEN AI DISPATCH LAW — push-trigger the runner.
      const runnerDispatched = await dispatchAiJobsRunner();
      return NextResponse.json({
        jobId: id,
        etaMinutes: runnerDispatched ? 3 : JOB_ETA_MINUTES,
        runnerDispatched,
        message: MEAL_IDEAS_LABELS.processingAr,
      });
    }

    if (gate === "coach") {
      if (authRequired) {
        // AI-QUOTAS 2026-11-14 — MEMBER SELF-SERVICE GENERATION: a client
        // may enqueue plan_nutrition / plan_workout for HIMSELF only
        // (payload.clientId === requester — verified below before any
        // write, quota-gated after). Coaches/admins keep the coach gate
        // (requireCoach) and the B2B ownership/activation gates below.
        // This powers the Plans-section generation button.
        const isClientSelfPlanJob =
          authRole === "client" &&
          (type === "plan_nutrition" || type === "plan_workout");
        if (!isClientSelfPlanJob) {
          const coachAuth = await requireCoach(request);
          if (coachAuth instanceof Response) return coachAuth;
        }
      }
    } else if (authRole && authRole !== "client") {
      // STAFF QUOTA SEMANTICS (T-4PILLAR + admin role 2026-08-29): staff
      // (coach | admin) crafting client plans use meal/exercise swaps as
      // an EDITING tool, not as client self-service — quota-bypass them.
      // The UNIFIED monthly swap quota (2026-11-14 completion order —
      // free 0 · premium 8 · pro 16 · coaching 16) is enforced below for
      // client self-service, and plan-creation is gated by the unified
      // monthly pool (success-only, ai_plan_usage — see the check further
      // below).
    } else {
      // user_swap_meal | user_swap_exercise → enforce the UNIFIED monthly
      // swap quota (AI-QUOTAS completion order 2026-11-14 §1/§2 — meal and
      // exercise swaps draw from ONE quota; the per-type split is retired;
      // per-subscription cycle windows). AI-PLAN-QUALITY 2026-10-24 law
      // carried forward: CHECK-ONLY here — the unit is recorded by the
      // runner when the job lands `done` (success-only); a permanently
      // FAILED regeneration never burns a paid unit.
      if (userId) {
        const swapType = gate === "user_swap_meal" ? "meal" : "exercise";
        const limitCheck = await checkSwapQuota(userId, swapType, authTier, Boolean(authRole && authRole !== "client"));
        if (!limitCheck.allowed) {
          const limitText =
            limitCheck.subscriptionRequired
              ? "التبديلات متاحة لمشتركي بريميوم وأعلى — اشترك للحصول على حصة تبديلات شهرية للوجبات والتمارين."
              : `انتهت حصة التبديلات لهذه الدورة (${limitCheck.used}/${limitCheck.limit}) — تتجدد مع دورة الاشتراك. جدّد اشتراكك أو رقِّه لإضافة استحقاقات جديدة.`;
          return NextResponse.json(
            {
              error: `⏰ ${limitText}`,
              rateLimited: true,
              subscriptionRequired: limitCheck.subscriptionRequired,
              used: limitCheck.used,
              limit: limitCheck.limit,
              renewsAt: limitCheck.renewsAt ?? null,
            },
            {
              status: limitCheck.subscriptionRequired ? 402 : 429,
              headers: { "Retry-After": "3600" },
            },
          );
        }
      }
    }

    // ── 0034: COACH PER-CLIENT AI QUOTA (SUPERSEDED 2026-09-02 →
    //    2026-09-13) ──────────────────────────────────────────────
    // The old 4 nutrition + 4 workout coach-side cap is GONE, and the
    // 2026-09-02 one-balance law (weekly 1+1/2+2 + monthly 4+4/8+8) was
    // itself superseded by the Phase 183 UNIFIED monthly quota (kept as
    // a MONTHLY QUOTA by the 2026-11-14 corrective order): ONE success-
    // only budget per client identity (nutrition + workout COMBINED),
    // fed by coach AND EVO AND planner generations (owner decree
    // 2026-09-13 «البوول الموحد»). Owner order 2026-10-28 «تجميع حصص
    // الاشتراكات المدفوعة»: the quota size is the AGGREGATE of every
    // distinct effectively-active paid tier (free 0 — subscriber-only
    // 2026-11-14 · premium 4 · pro 8 · coaching 8; premium+pro = 12). Editing tools (meal/
    // exercise regenerate — staff-bypassed above) and manual uploads stay
    // UNLIMITED. Admins remain unlimited (staff quota semantics). A coach
    // may also only generate for his OWN clients — ownership verified
    // below.
    // ── AI-QUOTAS 2026-11-14 — MEMBER SELF-SERVICE PLAN GENERATION ─────
    // A client enqueues plan_nutrition / plan_workout for HIMSELF only,
    // gated by his unified monthly quota (subscriber-only: free → 402;
    // exhausted → 429 with the cycle renewal date). The runner bills his
    // own quota on success (planPoolBillingForRequester's client branch).
    if (
      authRequired &&
      (type === "plan_nutrition" || type === "plan_workout") &&
      authRole === "client" &&
      userId
    ) {
      const clientId = String(payload?.clientId ?? "");
      if (clientId !== userId) {
        return NextResponse.json(
          {
            error:
              "توليد الخطط من حسابك يتم لعنوان حسابك فقط — حدّد نفسك كمستهدف الخطة.",
            code: "self_service_only",
          },
          { status: 403 },
        );
      }
      const selfQuota = await checkUnifiedPlanQuota({
        userId,
        tierHint: authTier,
      });
      if (!selfQuota.allowed) {
        return NextResponse.json(
          {
            error: selfQuota.subscriptionRequired
              ? "توليد الخطط بالذكاء الاصطناعي متاح لمشتركي بريميوم وأعلى — اشترك لتوليد خطط التغذية والتمارين بحصة شهرية تتجدد مع دورة الاشتراك."
              : `استهلكت حصة توليد الخطط لهذه الدورة (${selfQuota.used}/${selfQuota.limit} — تغذية وتمارين من الحصة نفسها). تتجدد الحصة في ${selfQuota.renewsAt ? new Date(selfQuota.renewsAt).toLocaleDateString("ar-EG") : ""}.`,
            code: selfQuota.subscriptionRequired
              ? "subscription_required"
              : "plan_quota_exhausted",
            subscriptionRequired: selfQuota.subscriptionRequired,
            rateLimited: true,
            used: selfQuota.used,
            limit: selfQuota.limit,
            renewsAt: selfQuota.renewsAt,
          },
          {
            status: selfQuota.subscriptionRequired ? 402 : 429,
            headers: { "Retry-After": selfQuota.subscriptionRequired ? "3600" : "86400" },
          },
        );
      }
    }

    if (
      authRequired &&
      (type === "plan_nutrition" || type === "plan_workout") &&
      authRole === "coach"
    ) {
      const clientId = String(payload?.clientId ?? "");
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(clientId)) {
        return NextResponse.json(
          { error: "الخطة محتاج عميل محدد — افتح صفحة العميل ثم ولّد الخطة منه." },
          { status: 400 },
        );
      }
      const { supabaseAdmin, isSupabaseAdminConfigured } = await import(
        "@/lib/supabase/admin"
      );
      if (!isSupabaseAdminConfigured || !supabaseAdmin) {
        return NextResponse.json({ error: "Server not configured" }, { status: 501 });
      }
      // PLAN-REGEN-CONSTRAINTS 2026-10-24 (owner order item 3): SITE COACH
      // (coach_kind='site' — migration 0067's B2C follow-up roster) generates
      // for the members in HIS site_coach_assignments roster; the B2B money
      // gates below (coach_assignments ownership + active coaching
      // subscription + the client's unified pool) never apply to him — his
      // member already paid the SITE, and his jobs do NOT burn the member's
      // pool (runner-side planPoolBillingForRequester skips coach_kind='site').
      const { data: requesterProfile } = await supabaseAdmin
        .from("profiles")
        .select("role, coach_kind")
        .eq("id", userId!)
        .maybeSingle();
      if (String(requesterProfile?.coach_kind ?? "").toLowerCase() === "site") {
        const { data: rostered } = await supabaseAdmin
          .from("site_coach_assignments")
          .select("client_id")
          .eq("client_id", clientId)
          .eq("coach_id", userId!)
          .maybeSingle();
        if (!rostered) {
          return NextResponse.json(
            { error: "هذا العميل ليس ضمن أعضاء متابعتك — كل مدرب موقع يولّد الخطط لأعضائه هو فقط." },
            { status: 403 },
          );
        }
        // Site-side work: no B2B activation gate, no client-pool burn —
        // skip straight to the enqueue (the runner records nothing).
      } else {
      const { data: owned } = await supabaseAdmin
        .from("coach_assignments")
        .select("client_id")
        .eq("client_id", clientId)
        .eq("coach_id", userId!)
        .maybeSingle();
      if (!owned) {
        return NextResponse.json(
          { error: "هذا العميل ليس من عملائك — كل مدرب يولّد خططًا لعملائه هو فقط." },
          { status: 403 },
        );
      }
      // ── OWNER DECREE (2026-08-30): «المدرب قدر يولد خطط للعميل بدون ما
      // يدفع او يفعل اشتراك العميل» — plan generation REQUIRES an ACTIVE
      // PAID coaching subscription (the $6/$16 wallet activation).
      // Assignment alone is NOT enough. Admins bypass (staff semantics —
      // this whole block only runs for authRole === "coach").
      const nowIso = new Date().toISOString();
      const { data: activeCoaching } = await supabaseAdmin
        .from("subscriptions")
        .select("id")
        .eq("client_id", clientId)
        .eq("tier", "coaching")
        .eq("status", "active")
        .or(`end_date.is.null,end_date.gt.${nowIso}`)
        .limit(1)
        .maybeSingle();
      if (!activeCoaching) {
        return NextResponse.json(
          {
            error:
              "هذا العميل لم يُفعّل اشتراكه بعد — فعّل اشتراكه أولًا من صفحته (شهر 6$ — 3 شهور 16$ تُخصم من محفظتك) وبعدها يمكنك توليد الخطط له.",
            code: "client_not_activated",
          },
          { status: 402 },
        );
      }
      // ── OWNER DECREE (2026-09-01, carried by the 2026-09-13 unified
      // pool «البوول الموحد» — kept as a MONTHLY QUOTA by the 2026-11-14
      // corrective order): «توليد الخطط بيتحسب من الرصيد سواء عن
      // طريق المدرب او عن طريق ايفو» — the coach's generation burns
      // the CLIENT's UNIFIED plan quota (ONE quota for nutrition +
      // workout COMBINED, sized 2026-10-28 as the AGGREGATE of every
      // distinct effectively-active paid tier: free 0 — subscriber-only
      // 2026-11-14 · premium 4 · pro 8 · coaching 8; premium+pro = 12,
      // success-only via ai_plan_usage — the member's widget and this
      // gate read the same ledger). The old per-kind split and weekly
      // caps are retired (Phase 183).
      // Soft-quota convention: the enqueue check reads SUCCESS rows —
      // a pending-but-unfinished job isn't counted yet, so two quick
      // enqueues can race past by a 1-off (same documented parity as
      // the weekly swaps).
      const clientQuota = await checkUnifiedPlanQuota({ userId: clientId });
      // NUT-9 (audit AI-GENERATION-PIPELINES 2026-11-15, P1 bucket 9):
      // the quota check counts SUCCESS rows only, so N parallel enqueues
      // all passed and each later burned quota on success (the member
      // double-clicked and paid twice for one plan). The IN-FLIGHT count
      // (queued/processing plan jobs for THIS client) now rides the
      // verdict — a remaining quota of 1 with 1 job already in the air
      // blocks the second click with the same honest message. Best-effort
      // read: an error degrades to the legacy success-only convention.
      if (!clientQuota.unlimited && clientQuota.allowed) {
        try {
          const { count: inflight, error: inflightErr } = await supabaseAdmin
            .from("ai_jobs")
            .select("id", { count: "exact", head: true })
            .in("job_type", ["plan_nutrition", "plan_workout"])
            .in("status", ["queued", "processing"])
            .eq("payload->>clientId", clientId);
          if (!inflightErr && (inflight ?? 0) > 0 && clientQuota.remaining <= (inflight ?? 0)) {
            const renewsOn = clientQuota.renewsAt
              ? new Date(clientQuota.renewsAt).toLocaleDateString("ar-EG")
              : "";
            return NextResponse.json(
              {
                error: `لديك بالفعل توليد خطة قيد التنفيذ الآن — انتظر اكتماله قبل طلب توليد آخر (تُخصم الحصة عند النجاح فقط، وتتجدد في ${renewsOn}).`,
                code: "client_plan_generation_inflight",
                rateLimited: true,
                used: clientQuota.used,
                limit: clientQuota.limit,
                inflight: inflight ?? 0,
              },
              { status: 429, headers: { "Retry-After": "600" } },
            );
          }
        } catch {
          /* best-effort — the legacy success-only convention stays */
        }
      }
      if (!clientQuota.unlimited && !clientQuota.allowed) {
        const renewsOn = clientQuota.renewsAt
          ? new Date(clientQuota.renewsAt).toLocaleDateString("ar-EG")
          : "";
        const message = clientQuota.subscriptionRequired
          ? "هذا العميل ليس لديه اشتراك فعّال — توليد الخطط متاح لمشتركي بريميوم وأعلى. يمكنك تعديل الخطة الحالية أو رفع خطة يدويًا دون حدود."
          : `حصة توليد الخطط الموحدة للعميل انتهت (${clientQuota.used}/${clientQuota.limit} — تغذية وتمارين من الحصة نفسها). التوليد — منك أو من إيفو لدى العميل — يُخصم من الحصة نفسها وتتجدد في ${renewsOn}. يمكنك تعديل الخطة الحالية أو رفع خطة يدويًا دون حدود.`;
        return NextResponse.json(
          {
            error: message,
            code: clientQuota.subscriptionRequired
              ? "client_subscription_required"
              : "client_plan_quota_exhausted",
            rateLimited: true,
            used: clientQuota.used,
            limit: clientQuota.limit,
          },
          { status: 402, headers: { "Retry-After": "86400" } },
        );
      }
      } // end B2B gates (the site-coach branch above skips them)
    }

    // ── MEMBER-SWAP-DURABILITY 2026-10-26 (owner order items 1-2) ──────
    // PLAN-TARGET OWNERSHIP GATE: a swap payload that carries planId
    // targets a plan row the RUNNER will later write into (service-role
    // materialization). The browser-supplied planId/clientId were never
    // verified against the REQUESTER before this frame — a hostile member
    // could enqueue a swap onto ANOTHER member's plan (IDOR through the
    // queue; the browser persist path /api/plans/member-edit WAS gated).
    // The gate: client → his OWN plan; coach → his assigned roster
    // (coach_assignments or site_coach_assignments); admin → any. The
    // payload's clientId, when present, must match the plan's real
    // client_id (forging defense). Runner-side defense-in-depth lives in
    // materializeSwapIntoPlan (same law, verified from requested_by).
    if (
      authRequired &&
      userId &&
      (type === "meal_regenerate" ||
        type === "exercise_regenerate" ||
        type === "food_item_regenerate")
    ) {
      const planIdRaw = String(payload?.planId ?? "");
      if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(planIdRaw)) {
        const { supabaseAdmin, isSupabaseAdminConfigured } = await import(
          "@/lib/supabase/admin"
        );
        if (!isSupabaseAdminConfigured || !supabaseAdmin) {
          return NextResponse.json({ error: "Server not configured" }, { status: 501 });
        }
        const { verifySwapPlanOwnershipForEnqueue, swapOwnershipErrorMessage } = await import(
          "@/lib/plan-swap-ownership"
        );
        const payloadClientId = String(payload?.clientId ?? "") || null;
        const verdict = await verifySwapPlanOwnershipForEnqueue({
          planId: planIdRaw,
          requesterId: userId,
          requesterRole: authRole ?? "client",
          payloadClientId,
          db: supabaseAdmin as unknown as Parameters<
            typeof verifySwapPlanOwnershipForEnqueue
          >[0]["db"],
        });
        if (!verdict.ok) {
          const status = verdict.code === "not_found" ? 404 : 403;
          return NextResponse.json(
            { error: swapOwnershipErrorMessage(verdict, true), code: `swap_${verdict.code}` },
            { status },
          );
        }
      }
    }

    // ── Enqueue via service-role (sanitization happens inside —
    // clamps/undefined degradation, never throws: the INF-16 dead
    // JobPayloadError branch was removed 2026-11-16; real errors are
    // honest 500s through the outer catch). ──
    const { id } = await enqueueAiJob({
      type,
      payload: payload ?? {},
      requestedBy: userId ?? null,
    });

    // ── COACH PIPELINE PARITY (Phase 162, owner directive 2026-09-10
    // «مطلوب مسار الكوتش للتوليد يكون نفس مسار التوليد الالى دون تعطيل
    // للتوليد الالى»): article_generate DISPATCHES the exact workflow the
    // automatic daily generation uses (blog-post-{lang}.yml — research →
    // outline → content → images → review → PUBLISH + pairing handshake).
    // The ai_jobs row becomes the coach's RECEIPT (done + pipelineDispatched
    // result); the pipeline's own queue (blog_generation_queue) tracks the
    // real work. The automatic cron schedule is untouched — a dispatch only
    // queues another run of the same workflow. FAIL-OPEN: dispatch failure
    // falls through to the legacy path below (runner + single-shot draft
    // generator), so generation never silently dies. Tone/audience/keywords
    // stay in the payload for the fallback generator; the pipeline inherits
    // its own (stronger) quality contract. ──
    if (type === "article_generate") {
      const lang = payload?.language === "en" ? "en" : "ar";
      const pipelineDispatched = await dispatchBlogPipeline({
        lang,
        topic: String(payload?.topic ?? ""),
        jobId: id,
      });
      if (pipelineDispatched) {
        const { supabaseAdmin, isSupabaseAdminConfigured } = await import(
          "@/lib/supabase/admin"
        );
        if (isSupabaseAdminConfigured && supabaseAdmin) {
          await supabaseAdmin
            .from("ai_jobs")
            .update({
              status: "done",
              result: {
                pipelineDispatched: true,
                language: lang,
                topic: usableCoachTopic(payload?.topic) ?? "",
                workflow: lang === "en" ? "blog-post-en.yml" : "blog-post-ar.yml",
              },
              error_message: null,
              finished_at: new Date().toISOString(),
            })
            .eq("id", id);
        }
        return NextResponse.json({
          jobId: id,
          pipelineDispatched: true,
          etaMinutes: 45,
          message:
            "المقال دخل نفس خط التوليد الآلي (بحث ← محتوى ← صور ← مراجعة ← نشر) — هينشر في المدونة تلقائيًا خلال ~30-60 دقيقة، والنسخة باللغة التانية هتتولد وترتبط به في نافذتها.",
        });
      }
    }

    // ── Push-trigger the GHA runner (§8 EVENT-DRIVEN DISPATCH LAW). ────
    // The */10 GitHub scheduler is de-registered repo-wide (Phase 18) —
    // without this push a plan job waits for the daily Vercel catch-up.
    const runnerDispatched = await dispatchAiJobsRunner();

    return NextResponse.json({
      jobId: id,
      etaMinutes: runnerDispatched ? 3 : JOB_ETA_MINUTES,
      runnerDispatched,
      message: `تم إرسال الطلب — النتيجة تظهر خلال ~${runnerDispatched ? 3 : JOB_ETA_MINUTES} دقائق.`,
    });
  } catch (e) {
    // Phase 216 (P2-6 — deep-audit confirmed-16, owner §7-approved
    // 2026-09-16): raw internal error text never reaches the client —
    // the server log keeps the detail, the client gets a generic message.
    console.error("[api/ai/jobs] POST error:", e);
    return NextResponse.json(
      { error: "Something went wrong on our side. Please try again in a moment." },
      { status: 500 },
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    if (!authRequired) {
      // Demo mode without DB has no queue to poll anyway.
      return NextResponse.json({ error: "Not configured" }, { status: 501 });
    }
    const auth = await requireUser(request);
    if (auth instanceof Response) return auth;
    const userId = auth.id;

    const { supabaseAdmin, isSupabaseAdminConfigured } = await import(
      "@/lib/supabase/admin"
    );
    if (!isSupabaseAdminConfigured || !supabaseAdmin) {
      return NextResponse.json({ error: "Not configured" }, { status: 501 });
    }

    const url = new URL(request.url);
    const id = url.searchParams.get("id");

    if (id) {
      if (!/^[0-9a-f-]{36}$/i.test(id)) {
        return NextResponse.json({ error: "Bad id" }, { status: 400 });
      }
      const { data } = await supabaseAdmin
        .from("ai_jobs")
        .select("id, job_type, status, result, error_message, created_at, finished_at")
        .eq("id", id)
        .eq("requested_by", userId) // hard ownership filter on top of RLS
        .maybeSingle();
      if (!data?.id) {
        return NextResponse.json({ error: "Not found" }, { status: 404 });
      }
      return NextResponse.json(data);
    }

    const limit = Math.min(20, Math.max(1, Number(url.searchParams.get("limit")) || 10));
    // T-4PILLAR-COMPLETE: `payload` rides along so the coach recovery card
    // can resolve which client a finished plan_nutrition/plan_workout job
    // belongs to (plans rows carry no job_id). Rows are hard-filtered to
    // requested_by = caller, and plan payloads only ever contain data the
    // coach themselves enqueued — no cross-user exposure.
    const { data } = await supabaseAdmin
      .from("ai_jobs")
      .select("id, job_type, status, error_message, created_at, finished_at, payload")
      .eq("requested_by", userId)
      .order("created_at", { ascending: false })
      .limit(limit);

    return NextResponse.json({ jobs: data ?? [] });
  } catch (e) {
    // Phase 216 (P2-6 — deep-audit confirmed-16, owner §7-approved
    // 2026-09-16): same law as the POST handler — generic client message,
    // full detail stays in the server log.
    console.error("[api/ai/jobs] GET error:", e);
    return NextResponse.json(
      { error: "Something went wrong on our side. Please try again in a moment." },
      { status: 500 },
    );
  }
}
