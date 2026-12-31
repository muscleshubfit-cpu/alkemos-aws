import { NextRequest, NextResponse } from "next/server";
import { verifyCronAuth } from "@/lib/cron-auth";
import { supabaseAdmin, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import {
  getRecipeQueueIdParam,
  fetchRecipeQueueItem,
  updateRecipeQueueItem,
  lastPublishedPairPublishedAt,
  consecutiveRecipeFailureDays,
  markRecipeQueueFailed,
  recipesPublishEnabled,
} from "@/lib/recipes-queue";
import { RECIPES_CADENCE_DAYS, recipeCadenceVerdict } from "@/lib/blog-pipeline-dispatch";

export const maxDuration = 60;

/**
 * RECIPES PIPELINE · R6 — the atomic publish (plan §6.2 / §3.7).
 *
 * ONE transaction via publish_recipe_pair(): the RPC re-checks the
 * pair (exactly two versions), the verification battery, and the image
 * — then publishes BOTH versions together or throws. «ممنوع نشر نسخة
 * منفردة» is enforced IN THE DATABASE, not by pipeline discipline.
 *
 * Layers around it (plan §11-2): the kill-switch env, the circuit
 * breaker, the daily-quota layer check, and the ISR flush. A failed
 * transaction leaves the recipe `verified` but UNPUBLISHED — nothing
 * partial ever reaches the site.
 *
 * GET /api/cron/recipes/r6-publish?queueId=<uuid>
 */
export async function GET(request: NextRequest) {
  if (!verifyCronAuth(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isSupabaseAdminConfigured || !supabaseAdmin) {
    return NextResponse.json({ error: "Supabase admin not configured" }, { status: 500 });
  }

  const queueId = getRecipeQueueIdParam(request);
  if (!queueId) return NextResponse.json({ error: "Missing queueId query parameter" }, { status: 400 });

  try {
    const { data: qi, error: fetchErr } = await fetchRecipeQueueItem(queueId);
    if (fetchErr) throw new Error(fetchErr);
    if (!qi) {
      return NextResponse.json({ ok: false, queueId, skipped: true, reason: "queue_item_not_found" }, { status: 404 });
    }
    if (qi.status === "published") {
      return NextResponse.json({ ok: true, step: "r6", queueId: qi.id, idempotent: true });
    }
    if (qi.status !== "gates_passed") {
      return NextResponse.json(
        { ok: false, queueId: qi.id, skipped: true, reason: "wrong_status", actual_status: qi.status },
        { status: 409 },
      );
    }
    if (!qi.recipe_id) throw new Error("queue row carries no recipe_id — rerun r1-structure");

    // Layer 0 — the kill switch (default TRUE; owner-only off switch).
    if (!recipesPublishEnabled()) {
      return NextResponse.json({ ok: true, step: "r6", queueId, skipped: true, reason: "publish_disabled" });
    }

    // Layer 1 — the circuit breaker (3 consecutive failed days).
    const streak = await consecutiveRecipeFailureDays();
    if (streak >= 3) {
      return NextResponse.json({ ok: true, step: "r6", queueId, skipped: true, reason: "circuit_breaker_tripped", streak });
    }

    // Layer 2 — RECIPES BIWEEKLY CADENCE (owner clarification 2026-12-31
    // «وصفة واحدة كل أسبوعين»): the single pure decision
    // (recipeCadenceVerdict), measured in Cairo calendar days
    // («جميع المواعيد بتوقيت Africa/Cairo»). not_due = honest skip;
    // UNVERIFIED (the anchor could not be read) = FAIL-CLOSED 503 — the
    // pair is NOT published and the row stays `gates_passed` for the next
    // RESUME (owner review 2026-12-31: the old «degrades open» could
    // publish with no cadence check; the recipes_one_per_day_uidx index
    // only guards the same-day race, not the 14-day window).
    const cadence = recipeCadenceVerdict(await lastPublishedPairPublishedAt(), new Date());
    if (cadence.verdict === "unverified") {
      return NextResponse.json(
        { ok: false, step: "r6", queueId, skipped: true, reason: "cadence_unverified", cadenceDays: RECIPES_CADENCE_DAYS },
        { status: 503 },
      );
    }
    if (cadence.verdict === "not_due") {
      return NextResponse.json({
        ok: true,
        step: "r6",
        queueId,
        skipped: true,
        reason: "cadence_not_due",
        daysSinceLastPair: cadence.daysSince,
        cadenceDays: RECIPES_CADENCE_DAYS,
      });
    }

    // Layer 3 — the structural guard: the unique partial index
    // recipes_one_per_day_uidx (scheduled_for) backs this same check
    // INSIDE the transaction.

    // THE atomic publish — both versions together or nothing.
    const { error: rpcErr } = await supabaseAdmin.rpc("publish_recipe_pair", {
      p_recipe_id: qi.recipe_id,
    });
    if (rpcErr) {
      // The recipe stays `verified` + unpublished — never a single half.
      const qErr = await updateRecipeQueueItem(queueId, {
        status: "held",
        error_message: `R6: publish_recipe_pair failed — ${rpcErr.message}`.slice(0, 2000),
        rerun_target: null,
      });
      void qErr;
      return NextResponse.json(
        { ok: false, queueId, held: true, error: rpcErr.message },
        { status: 500 },
      );
    }

    // ISR flush — LIVE on the origin (the 2026-11-10 first-publish
    // lesson: this handler runs inside the GHA runner process, where
    // revalidateTag/revalidatePath mutate the RUNNER's caches, not the
    // production server's — the listings kept the pre-publish empty
    // render until the hourly TTL healed them). The BLOG-CONTENT-CACHE-
    // REFRESH 2026-10-21 precedent: call the origin's live flush route
    // (same CRON_SECRET, staged on the server) so the invalidation runs
    // INSIDE the live Next.js server. Non-fatal by design: the publish
    // itself is already atomic and durable; a flush failure only delays
    // the listings by at most the hourly TTL (honestly reported).
    let cacheFlush: Record<string, unknown> = { attempted: false };
    const flushUrl = `${(process.env.SITE_URL || "https://alkemos.com").replace(/\/$/, "")}/api/cron/recipes/flush-cache?recipeId=${qi.recipe_id}&_=${Date.now()}`;
    try {
      const res = await fetch(flushUrl, {
        headers: { authorization: `Bearer ${process.env.CRON_SECRET ?? ""}` },
        signal: AbortSignal.timeout(20_000),
      });
      const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
      cacheFlush = { attempted: true, ok: res.ok, status: res.status, ...body };
    } catch (e) {
      cacheFlush = {
        attempted: true,
        ok: false,
        error: e instanceof Error ? e.message : "flush-cache call failed",
        note: "non-fatal — the hourly TTL self-heals the listings",
      };
    }

    const now = new Date().toISOString();
    const qErr = await updateRecipeQueueItem(queueId, {
      status: "published",
      published_at: now,
      error_message: null,
      rerun_target: null,
    });
    if (qErr) throw new Error(qErr);

    return NextResponse.json({
      ok: true,
      step: "r6",
      queueId,
      recipeId: qi.recipe_id,
      publishedAt: now,
      cacheFlush,
    });
  } catch (err) {
    console.error("[recipes/r6] failed:", err);
    await markRecipeQueueFailed(queueId, `R6: ${err instanceof Error ? err.message : "unknown"}`);
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : "unknown" },
      { status: 500 },
    );
  }
}
