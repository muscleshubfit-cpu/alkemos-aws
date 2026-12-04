/**
 * EVO weekly learning runner (EVO-4 — W4 E1+E2+E3, master plan §4 W4).
 *
 * SERVER-ONLY (service-role): loads the three REAL plan sources (plans ·
 * meal_plans · external_plans) + plan_swaps, runs the deterministic
 * aggregators from evo-nutrition-learning.ts, and refreshes
 * evo_nutrition_patterns (migration 0080).
 *
 * F4-هـ (the F5-هـ frame — plan 04 §F4-هـ «تعلم الأنماط من اليوميات»):
 * the diaries (food_logs — F2-أ) join the E1 feed. The runner reads the
 * member diary rows (per member per day, newest-first capped at
 * EVO_DIARY_ROWS_MAX), groups them into DiarySource[] and the pure
 * buildE1DraftsWithDiaries merges plans + diaries into the E1 buckets
 * (food_frequency carries `logs` = distinct member-days;
 * calories_by_goal blends member mean logged-day calories under the
 * same honesty floors). ZERO PII ever enters the patterns (the 0080
 * aggregate-only posture, pinned by the canary).
 *
 * CALLED BY (documented callers):
 *   1. The weekly GHA workflow (.github/workflows/evo-weekly-learning.yml)
 *      via scripts/ai-jobs-runner/evo-learning.mts — the primary, automatic
 *      cadence (same native-GHA posture as process-ai-jobs).
 *   2. Nothing else today — the route surface was deliberately NOT added
 *      (the job needs zero owner interaction; YAGNI + honest scope).
 *
 * WRITE SEMANTICS (0080):
 *   - E1 buckets are RECOMPUTED WHOLESALE (delete family → insert fresh) —
 *     stale keys can never survive a refresh;
 *   - FAIL-CLOSED READS (the F5-هـ review round 2026-12-03): a wholesale
 *     refresh computed from INCOMPLETE reads would REPLACE good rows with
 *     partial results — so a read failure on ANY required E1 source
 *     (plans · meal_plans · external_plans · food_logs · the goal map) now
 *     THROWS BEFORE THE FIRST WRITE: the existing patterns are KEPT
 *     untouched, the GHA run goes honestly RED, and the next healthy cycle
 *     refreshes them;
 *   - FAIL-CLOSED PER TYPE (the 2026-12-04 review round on bf0b9c74): the
 *     E3 swap_volume reads are fail-closed per swap type too — a failed
 *     week OR total plan_swaps read used to fall through as `count ?? 0`,
 *     so a half-healthy pair (one read failed, the other count > 0)
 *     UPSERTED a FABRICATED zero that REPLACED the previous swap_volume
 *     row. Now either failed read skips that type's draft AND upsert
 *     entirely: the previous row is kept as-is, the failure lands in
 *     `errors[]` (the GHA run still ends honestly RED via the runner's
 *     exit-1-on-errors law), and the other swap type refreshes
 *     independently;
 *   - exemplar + swap_volume are UPSERTed on (bucket, key);
 *   - swap_removed / swap_added are NEVER touched here — they accumulate
 *     live from /api/plans/member-edit swap diffs.
 */

import { supabaseAdmin, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import type { Json } from "@/lib/supabase/types";
import {
  buildE1DraftsWithDiaries,
  buildExemplarSkeleton,
  pickExemplarSource,
  type DiarySource,
  type EvoPatternBucket,
  type NutritionPlanSource,
  type NutritionPatternDraft,
  EVO_AGG_SOURCES_MAX,
  EVO_DIARY_ROWS_MAX,
} from "@/lib/evo-nutrition-learning";

export type EvoLearningSummary = {
  ok: boolean;
  sources_read: number;
  plans_read: number;
  meal_plans_read: number;
  external_plans_read: number;
  /** F4-هـ (the F5-هـ frame): diary rows/members that fed the merged E1. */
  diary_rows_read: number;
  diary_members: number;
  drafts_upserted: number;
  exemplar: boolean;
  swap_volume_rows: number;
  errors: string[];
};

/** The E1 families the runner owns and refreshes wholesale. */
const E1_BUCKETS: EvoPatternBucket[] = [
  "calories_by_goal",
  "macros_by_goal",
  "meal_count",
  "food_frequency",
];

type LooseRow = Record<string, unknown>;

function loose(value: unknown): LooseRow {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as LooseRow)
    : {};
}

/** Latest fitness-survey goal per client (newest-first first-wins).
 *
 * FAIL-CLOSED (the F5-هـ review round): the goal map is a REQUIRED source of
 * the wholesale E1 refresh — an empty map from a failed read would silently
 * rewrite every goal-keyed bucket (calories_by_goal / macros_by_goal) into
 * the unknown-goal lane, i.e. REPLACE good data with incomplete results.
 * A failed read therefore THROWS (the caller aborts before any write); an
 * empty map from a genuinely empty table is valid and returns as-is. */
async function loadGoalMap(): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  const { data, error } = await supabaseAdmin!
    .from("fitness_questionnaires")
    .select("client_id, data, created_at")
    .order("created_at", { ascending: false })
    .limit(2000);
  if (error) {
    throw new Error(
      `evo-learning: fitness_questionnaires (goal map) read failed — E1 refresh aborted, the existing patterns are kept: ${error.message}`,
    );
  }
  for (const row of (data ?? []) as LooseRow[]) {
    const clientId = String(row.client_id ?? "");
    if (!clientId || map.has(clientId)) continue;
    const goal = String(loose(row.data).goal ?? "").trim();
    if (goal) map.set(clientId, goal);
  }
  return map;
}

/**
 * Run one full weekly learning cycle. Throws on hard failures (missing
 * service-role config, a REQUIRED source read failure — the F5-هـ review
 * round: the wholesale E1 refresh is aborted BEFORE any write so the
 * existing patterns are kept — and failed writes) so the GHA runner can
 * exit honestly RED. The E3 swap_volume reads are fail-closed PER TYPE
 * (the 2026-12-04 review round on bf0b9c74): a failed week or total read
 * skips that type's draft and upsert — the previous row is kept — and the
 * failure lands in `errors[]` (the runner still exits 1 while errors is
 * non-empty, so the run shows red honestly until the reads are healthy).
 */
export async function runEvoWeeklyLearning(): Promise<EvoLearningSummary> {
  if (!isSupabaseAdminConfigured || !supabaseAdmin) {
    throw new Error("evo-learning: SUPABASE service-role not configured");
  }
  const summary: EvoLearningSummary = {
    ok: false,
    sources_read: 0,
    plans_read: 0,
    meal_plans_read: 0,
    external_plans_read: 0,
    diary_rows_read: 0,
    diary_members: 0,
    drafts_upserted: 0,
    exemplar: false,
    swap_volume_rows: 0,
    errors: [],
  };

  /* ── load sources (newest-first; E2 recency ties break on this order) ── */
  const goalMap = await loadGoalMap();

  const [plansRes, mealPlansRes, externalRes, diaryRes] = await Promise.all([
    supabaseAdmin
      .from("plans")
      .select("id, client_id, content, approved_at, created_at")
      .eq("type", "meal")
      .eq("status", "approved")
      .order("created_at", { ascending: false })
      .limit(EVO_AGG_SOURCES_MAX),
    supabaseAdmin
      .from("meal_plans")
      .select("id, user_id, plan_data, total_calories, total_protein, total_carbs, total_fat, created_at")
      .order("created_at", { ascending: false })
      .limit(EVO_AGG_SOURCES_MAX),
    supabaseAdmin
      .from("external_plans")
      .select("id, content, status, created_at")
      .eq("plan_type", "meal")
      .eq("status", "final")
      .order("created_at", { ascending: false })
      .limit(EVO_AGG_SOURCES_MAX),
    // F4-هـ (the F5-هـ frame): the DIARY feed — food_logs rows per member
    // per day (the denormalized calories — the F2-أ indexed-read law, no
    // jsonb parse; name_ar ?? name as the display form). Newest-first
    // capped read, reversed in memory for deterministic ascending order.
    supabaseAdmin
      .from("food_logs")
      .select("user_id, log_date, calories, name, name_ar")
      .order("log_date", { ascending: false })
      .limit(EVO_DIARY_ROWS_MAX),
  ]);

  // FAIL-CLOSED (the F5-هـ review round): every source below feeds the
  // WHOLESALE E1 refresh — a read failure means the refresh would compute
  // INCOMPLETE buckets, and writing them would replace good rows with
  // partial results. Abort BEFORE any aggregation or write; the existing
  // patterns stay untouched and the run ends RED for the owner to see.
  const requiredReadFailures: string[] = [];
  if (plansRes.error) requiredReadFailures.push(`plans: ${plansRes.error.message}`);
  if (mealPlansRes.error) requiredReadFailures.push(`meal_plans: ${mealPlansRes.error.message}`);
  if (externalRes.error) requiredReadFailures.push(`external_plans: ${externalRes.error.message}`);
  if (diaryRes.error) requiredReadFailures.push(`food_logs: ${diaryRes.error.message}`);
  if (requiredReadFailures.length > 0) {
    throw new Error(
      `evo-learning: required E1 source read failed — refresh aborted BEFORE any write, the existing patterns are kept (${requiredReadFailures.join("; ")})`,
    );
  }

  const sources: NutritionPlanSource[] = [];

  for (const row of (plansRes.data ?? []) as LooseRow[]) {
    summary.plans_read += 1;
    const clientId = String(row.client_id ?? "");
    sources.push({
      origin: "plans",
      approved: Boolean(row.approved_at),
      goalText: goalMap.get(clientId) ?? null,
      content: row.content,
    });
  }
  for (const row of (mealPlansRes.data ?? []) as LooseRow[]) {
    summary.meal_plans_read += 1;
    const userId = String(row.user_id ?? "");
    sources.push({
      origin: "meal_plans",
      approved: false,
      goalText: goalMap.get(userId) ?? null,
      content: row.plan_data,
      totals: {
        calories: (row.total_calories as number | null) ?? null,
        protein: (row.total_protein as number | null) ?? null,
        carbs: (row.total_carbs as number | null) ?? null,
        fat: (row.total_fat as number | null) ?? null,
      },
    });
  }
  for (const row of (externalRes.data ?? []) as LooseRow[]) {
    summary.external_plans_read += 1;
    sources.push({
      origin: "external_plans",
      approved: true, // final status is the admin-import quality bar
      goalText: null, // walk-in import — no client, no survey, no goal guess
      content: row.content,
    });
  }
  summary.sources_read = sources.length;

  /* ── F4-هـ: the diary sources — one per member, his days grouped, the
   * goal from the SAME fitness-survey map the plans use. ZERO PII: the
   * member identity/dates stay HERE (bookkeeping for the per-member-day
   * dedup); only goal classes, normalized food names and numbers enter
   * the drafts (the 0080 aggregate-only posture). ── */
  const diarySources: DiarySource[] = [];
  {
    type DiaryRow = {
      user_id: string;
      log_date: string;
      calories: number | null;
      name: string;
      name_ar: string | null;
    };
    const rows = ((diaryRes.data ?? []) as DiaryRow[]).slice().reverse();
    summary.diary_rows_read = rows.length;
    const byMember = new Map<
      string,
      Map<string, { calories: number; names: Set<string> }>
    >();
    for (const row of rows) {
      const userId = String(row?.user_id ?? "");
      const date = String(row?.log_date ?? "");
      if (!userId || !date) continue;
      const days = byMember.get(userId) ?? new Map<string, { calories: number; names: Set<string> }>();
      const day = days.get(date) ?? { calories: 0, names: new Set<string>() };
      const c = Number(row?.calories);
      if (Number.isFinite(c) && c > 0) day.calories += c; // unusable rows add 0 (honest)
      const raw = String(row?.name_ar ?? row?.name ?? "").trim();
      if (raw) day.names.add(raw);
      days.set(date, day);
      byMember.set(userId, days);
    }
    for (const [userId, days] of byMember) {
      diarySources.push({
        goalText: goalMap.get(userId) ?? null,
        days: [...days.entries()]
          .sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))
          .map(([date, day]) => ({
            date,
            calories: day.calories,
            foodNames: [...day.names],
          })),
      });
    }
    summary.diary_members = diarySources.length;
  }

  /* ── E1: aggregate (pure, zero-LLM) — plans AND diaries in ONE merged
   * pass (F4-هـ); with zero diary rows the emission is EXACTLY the
   * previous aggregateNutritionPatterns output (the canary pins it). ── */
  const drafts: NutritionPatternDraft[] = buildE1DraftsWithDiaries(sources, diarySources);

  /* ── E2: pick + skeletonize the exemplar (deterministic, anonymous) ── */
  const exemplarSource = pickExemplarSource(sources);
  const skeleton = exemplarSource ? buildExemplarSkeleton(exemplarSource.content) : null;
  if (skeleton) {
    drafts.push({ bucket: "exemplar", key: "latest", payload: skeleton, sample_size: 1 });
    summary.exemplar = true;
  }

  /* ── E3 (volume half): swap counts from plan_swaps — FAIL-CLOSED per type
   * (the 2026-12-04 review round on bf0b9c74): a failed read used to fall
   * through as `count ?? 0`, so a half-healthy pair (the other read count
   * > 0) upserted a FABRICATED zero that REPLACED the previous
   * swap_volume row. Either failed read now skips the draft for THAT swap
   * type entirely: no draft, no upsert — the previous row is kept as-is,
   * the failure is reported in `errors[]`, and the other type refreshes
   * independently. ── */
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  for (const swapType of ["meal", "exercise"] as const) {
    const [weekRes, totalRes] = await Promise.all([
      supabaseAdmin
        .from("plan_swaps")
        .select("*", { count: "exact", head: true })
        .eq("swap_type", swapType)
        .gte("created_at", weekAgo),
      supabaseAdmin
        .from("plan_swaps")
        .select("*", { count: "exact", head: true })
        .eq("swap_type", swapType),
    ]);
    if (weekRes.error) summary.errors.push(`plan_swaps(week ${swapType}): ${weekRes.error.message}`);
    if (totalRes.error) summary.errors.push(`plan_swaps(total ${swapType}): ${totalRes.error.message}`);
    // FAIL-CLOSED per type: with either read failed, the payload would
    // carry a fabricated zero (last_week or total) — writing it would
    // replace the previous row with wrong data. Skip the draft and the
    // upsert for THIS type; keep the existing row untouched.
    if (weekRes.error || totalRes.error) continue;
    const lastWeek = weekRes.count ?? 0;
    if (lastWeek > 0 || (totalRes.count ?? 0) > 0) {
      drafts.push({
        bucket: "swap_volume",
        key: swapType,
        payload: { last_week: lastWeek, total: totalRes.count ?? 0 },
        sample_size: lastWeek,
      });
      summary.swap_volume_rows += 1;
    }
  }

  /* ── write: E1 wholesale refresh ── */
  const { error: delErr } = await supabaseAdmin
    .from("evo_nutrition_patterns")
    .delete()
    .in("bucket", E1_BUCKETS);
  if (delErr) {
    throw new Error(`evo-learning: E1 refresh delete failed: ${delErr.message}`);
  }
  const e1Drafts = drafts.filter((d) => (E1_BUCKETS as string[]).includes(d.bucket));
  if (e1Drafts.length > 0) {
    const { error: insErr } = await supabaseAdmin
      .from("evo_nutrition_patterns")
      .insert(
        e1Drafts.map((d) => ({
          bucket: d.bucket,
          key: d.key,
          payload: d.payload as Json,
          sample_size: d.sample_size,
          computed_at: new Date().toISOString(),
        })),
      );
    if (insErr) {
      throw new Error(`evo-learning: E1 insert failed: ${insErr.message}`);
    }
    summary.drafts_upserted += e1Drafts.length;
  }

  /* ── write: exemplar + swap_volume upserted on (bucket, key) ── */
  const upsertDrafts = drafts.filter((d) => d.bucket === "exemplar" || d.bucket === "swap_volume");
  if (upsertDrafts.length > 0) {
    const { error: upErr } = await supabaseAdmin
      .from("evo_nutrition_patterns")
      .upsert(
        upsertDrafts.map((d) => ({
          bucket: d.bucket,
          key: d.key,
          payload: d.payload as Json,
          sample_size: d.sample_size,
          computed_at: new Date().toISOString(),
        })),
        { onConflict: "bucket,key" },
      );
    if (upErr) {
      throw new Error(`evo-learning: exemplar/swap upsert failed: ${upErr.message}`);
    }
    summary.drafts_upserted += upsertDrafts.length;
  }

  summary.ok = summary.errors.length === 0;
  return summary;
}
