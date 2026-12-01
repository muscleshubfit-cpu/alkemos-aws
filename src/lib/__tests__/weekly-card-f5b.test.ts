import { describe, it, expect, beforeEach, vi } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * weekly-card-f5b.test.ts — F5-ب canary (openCalory integration review
 * Wave 5 item 2 «بطاقة تسجيل أسبوعي للعضو» — owner order 2026-12-01/02
 * «انتقل إلى البند التالي F5-ب (البطاقة الأسبوعية) حسب ترتيب الخطة
 * المعتمدة في المستودع. نفّذه كاملاً، مع استيعاب WeeklyAdjustmentOutcome
 * الجديد… راعِ سلامة السعرات… حافظ على منع التطبيق التلقائي»).
 *
 * Pins the FOUR acceptance criteria of 04-PHASED-PLAN-AR.md §F5-ب:
 *
 *   (1) «القبول يتطلب ضغطة صريحة» — the read path performs ZERO
 *       writes (behavioral: no rpc, no insert/update/delete anywhere
 *       in buildWeeklyCard), the write path is reachable ONLY from the
 *       member POST route, and the card surfaces TWO explicit presses
 *       (the member-gated button + the confirm dialog restating the
 *       exact numbers);
 *   (2) «التعديل يسجل بسجل تدقيق» — the append-only ledger (0143):
 *       the table's at-rest laws, the RLS posture (member + coach
 *       read, ZERO write policies), and the RPC call's FULL provenance;
 *   (3) «المدرب يرى نفس البطاقة بعميله» — the coach route builds the
 *       card with the VERY SAME server core, read-only (no POST);
 *   (4) «التوقيت: مرة/أسبوع كحد أقصى» — the rolling 7-day cooldown:
 *       the shared math (boundaries pinned), the payload's timing
 *       state, the early honest refusal, and the RPC's atomic gate.
 *
 * Plus the owner order's own laws: the FULL WeeklyAdjustmentOutcome
 * absorption (feasible / liftedForFeasibility / the four refusals with
 * their blocking arithmetic / the calibrating state), the calorie
 * safety law (<800 kcal is NEVER adoptable through the normal press),
 * the ladder's rung 0 (the accepted adjustment becomes the effective
 * target), the honest surfaces, and constraint 5 (zero source-project
 * reference on user-facing surfaces).
 *
 * Plus the F5-ب review-note fix (§11): the Mifflin echo's gender law —
 * EXPLICIT known-value matching only (the platform's own keys + the
 * documented Arabic vocabulary), null on missing / unrecognized /
 * ambiguous gender. The male-by-default and the includes("f")
 * substring sniff are both dead ("prefer not to say" used to answer
 * female — the "f" lives inside "prefer").
 */

const read = (p: string) => readFileSync(join(process.cwd(), p), "utf8");

// ── the admin client: module-mocked (the meal-ideas canary pattern) so
// the feeds + ladder run against controllable rows, rpc answers are
// scripted per test, and EVERY write attempt (insert/update/upsert/
// delete on any table) is RECORDED — criterion 1's behavioral proof.
// The mock's chain is THENABLE (the supabase-js builder law); the
// maybeSingle terminator returns the FIRST row of the table's list
// (tests that need "latest" provide single-row or ordered fixtures). ──
const tableData: Record<string, Array<Record<string, unknown>>> = {};
const rpcResults: Record<string, unknown> = {};
const rpcCalls: Array<{ fn: string; args: Record<string, unknown> }> = [];
const writeAttempts: string[] = [];

vi.mock("@/lib/supabase/admin", () => ({
  supabaseAdmin: {
    from: vi.fn((table: string) => makeTableChain(table)),
    rpc: vi.fn((fn: string, args: Record<string, unknown>) => {
      rpcCalls.push({ fn, args });
      const r = rpcResults[fn];
      if (r instanceof Error) {
        return Promise.resolve({ data: null, error: { message: "boom" } });
      }
      return Promise.resolve({ data: r ?? null, error: null });
    }),
    storage: {
      from: vi.fn(() => {
        throw new Error("storage not exercised by this canary (pure math)");
      }),
    },
  },
  isSupabaseAdminConfigured: true,
}));

function makeTableChain(table: string): Record<string, unknown> {
  const rows = () => tableData[table] ?? [];
  const chain: Record<string, unknown> = {};
  const recordWrite = (m: string) => () => {
    writeAttempts.push(`${table}.${m}`);
    return Promise.resolve({ data: null, error: null });
  };
  chain.then = (
    onFulfilled: (v: unknown) => unknown,
    onRejected?: (r: unknown) => unknown,
  ) => Promise.resolve({ data: rows(), error: null }).then(onFulfilled, onRejected);
  for (const m of ["select", "eq", "in", "gte", "order", "limit"]) {
    chain[m] = vi.fn(() => chain);
  }
  chain.maybeSingle = vi.fn(async () => ({ data: rows()[0] ?? null, error: null }));
  chain.insert = vi.fn(recordWrite("insert"));
  chain.update = vi.fn(recordWrite("update"));
  chain.upsert = vi.fn(recordWrite("upsert"));
  chain.delete = vi.fn(recordWrite("delete"));
  return chain;
}

import {
  WEEKLY_ADJUSTMENT_COOLDOWN_DAYS,
  MIN_ADOPTABLE_CALORIES,
  supervisionRequiredFor,
  lockedUntilFrom,
  refusalText,
  blockingArithmeticText,
  isFeasibleOutcome,
  signedKcal,
} from "@/lib/nutrition/weekly-card-shared";
import {
  buildWeeklyCard,
  acceptWeeklyAdjustment,
} from "@/lib/nutrition/weekly-card";
import { fetchMemberTargets } from "@/lib/meal-ideas";
import type { WeeklyCardPayload } from "@/lib/nutrition/weekly-card-shared";

/* ── fixture helpers ───────────────────────────────────────────────── */

/** A YYYY-MM-DD n days before the real clock (the engine's window is
 * computed against the live UTC today — fixtures ride the same clock). */
function dayAgo(n: number): string {
  return new Date(Date.now() - n * 86_400_000).toISOString().slice(0, 10);
}

/** A full-ISO timestamptz n days before the real clock. */
function isoAgo(n: number): string {
  return new Date(Date.now() - n * 86_400_000).toISOString();
}

/** A READY engine feed: 14 logged food days at 2000 kcal + 4 weigh-ins
 * (span 15) with a gentle decline — the observed TDEE lands near 2190
 * (deterministic EMA math; assertions use ranges + exact laws, never
 * the brittle exact float). */
function seedReadyFeeds(): void {
  const logs: Array<Record<string, unknown>> = [];
  for (let i = 1; i <= 14; i += 1) {
    logs.push({ log_date: dayAgo(i), calories: 2000 });
  }
  tableData["food_logs"] = logs;
  tableData["progress_entries"] = [1, 6, 11, 16].map((d) => ({
    id: `w-${d}`,
    weight: 90.0 - (16 - d) * 0.05,
    created_at: dayAgo(d),
  }));
}

/** A committed meal plan as the baseline target (the F2-هـ rung-1 row). */
function seedPlan(
  calories: number,
  macros: { protein_g: number; carbs_g: number; fat_g: number },
): void {
  tableData["plans"] = [
    {
      content: { daily_calories: calories, macros },
      is_current: true,
      status: "approved",
    },
  ];
}

const PLAN_2200 = { protein_g: 165, carbs_g: 220, fat_g: 73 };
const PLAN_500 = { protein_g: 40, carbs_g: 50, fat_g: 17 };
const PLAN_1300_PROTEIN300 = { protein_g: 300, carbs_g: 20, fat_g: 20 };

beforeEach(() => {
  for (const k of Object.keys(tableData)) delete tableData[k];
  for (const k of Object.keys(rpcResults)) delete rpcResults[k];
  rpcCalls.length = 0;
  writeAttempts.length = 0;
});

/* ═══════════════ 1 — The shared slice (single-source constants) ═══ */

describe("F5-ب — the shared slice (the single-source laws)", () => {
  it("the once-a-week cooldown is 7 days (criterion 4's number, one home)", () => {
    expect(WEEKLY_ADJUSTMENT_COOLDOWN_DAYS).toBe(7);
  });

  it("the adoptable-calorie floor is 800 (the owner order's safety law)", () => {
    expect(MIN_ADOPTABLE_CALORIES).toBe(800);
  });

  it("supervisionRequiredFor: below 800 → true; 800 and above → false; junk → false", () => {
    expect(supervisionRequiredFor(799)).toBe(true);
    expect(supervisionRequiredFor(500)).toBe(true);
    expect(supervisionRequiredFor(800)).toBe(false);
    expect(supervisionRequiredFor(801)).toBe(false);
    expect(supervisionRequiredFor(2400)).toBe(false);
    expect(supervisionRequiredFor(NaN)).toBe(false);
  });

  it("lockedUntilFrom = acceptedAt + 7 days exactly (boundaries included)", () => {
    const accepted = "2026-12-01T12:00:00.000Z";
    const locked = lockedUntilFrom(accepted, Date.parse("2026-12-03T00:00:00Z"));
    expect(locked).toBe("2026-12-08T12:00:00.000Z");
    // exactly 7 days later → the lock has JUST expired
    expect(
      lockedUntilFrom(accepted, Date.parse("2026-12-08T12:00:00Z")),
    ).toBe("2026-12-08T12:00:00.000Z");
    expect(lockedUntilFrom(null, Date.now())).toBeNull();
    expect(lockedUntilFrom("junk", Date.now())).toBeNull();
  });

  it("signedKcal renders the honest sign", () => {
    expect(signedKcal(200)).toBe("+200");
    expect(signedKcal(-140)).toBe("-140");
    expect(signedKcal(0)).toBe("0");
  });

  it("the four refusal reasons carry four DISTINCT bilingual labels", () => {
    const reasons = [
      "result-not-ready",
      "baseline-unusable",
      "floor-cap-conflict",
      "constraints-infeasible",
    ] as const;
    for (const r of reasons) {
      expect(refusalText(r, true)).toBeTruthy();
      expect(refusalText(r, false)).toBeTruthy();
      expect(refusalText(r, true)).not.toBe(refusalText(r, false));
    }
    // distinctness within each language
    const ar = new Set(reasons.map((r) => refusalText(r, true)));
    const en = new Set(reasons.map((r) => refusalText(r, false)));
    expect(ar.size).toBe(4);
    expect(en.size).toBe(4);
  });

  it("the labels carry the supervision + lifted + coach + timing wording (the owner order's surfaces)", () => {
    const read2 = read("src/lib/nutrition/weekly-card-shared.ts");
    for (const token of [
      "supervisionTitleAr",
      "supervisionBodyAr",
      "liftedAr",
      "liftedEn",
      "coachNoteAr",
      "coachNoteEn",
      "lockedBodyAr",
      "lockedBodyEn",
      "appliedBodyAr",
      "appliedBodyEn",
      "acceptDialogBodyAr",
      "acceptDialogBodyEn",
      "macrosSumNoteAr",
      "macrosSumNoteEn",
    ]) {
      expect(read2).toContain(token);
    }
  });
});

/* ═══════════════ 2 — The migration contract (0143, at rest) ════════ */

describe("F5-ب — criterion 2: the append-only audit ledger (migration 0143)", () => {
  const SQL = read(
    "supabase/migrations/20261201164500_0143_weekly_adjustment_foundation.sql",
  );

  it("the ledger table exists with the full provenance columns", () => {
    expect(SQL).toMatch(/create table if not exists public\.nutrition_goal_adjustments/);
    for (const col of [
      "user_id",
      "accepted_at",
      "baseline_calories",
      "baseline_macros",
      "applied_calories",
      "applied_macros",
      "delta_calories",
      "observed_tdee",
      "weekly_rate_kg",
      "window_counters",
      "outcome_snapshot",
      "goal_delta_kcal",
      "source",
    ]) {
      expect(SQL).toContain(col);
    }
  });

  it("the at-rest laws: delta ±200, TDEE band 1000–6000, source member_press ONLY", () => {
    expect(SQL).toContain("delta_calories >= -200 and delta_calories <= 200");
    expect(SQL).toContain("observed_tdee >= 1000 and observed_tdee <= 6000");
    expect(SQL).toContain("check (source in ('member_press'))");
  });

  it("RLS: member reads his own history + coach reads via is_coach_over — and ZERO write policies", () => {
    expect(SQL).toContain("goal_adjustments_owner_select");
    expect(SQL).toContain("goal_adjustments_coach_read");
    expect(SQL).toContain("public.is_coach_over(user_id)");
    const policyBodies = SQL.split("create policy").slice(1).map((s) => s.split(";")[0]);
    expect(policyBodies.length).toBe(2);
    for (const body of policyBodies) {
      expect(body).not.toMatch(/for\s+(insert|update|delete)/i);
    }
    expect(SQL).toContain("revoke all on public.nutrition_goal_adjustments from anon");
  });

  it("the clean-stack guard (0111/0141): the coach policy applies ONLY where is_coach_over exists", () => {
    // The db-migrate test-stack gate caught the first push: the coach
    // policy calls a MANUAL-era function a freshly bootstrapped stack
    // lacks — the policy is created verbatim where the function exists
    // (production, live since 0030) and skipped with a NOTICE where it
    // does not, so the file is self-sufficient on a clean database.
    expect(SQL).toMatch(/p\.proname = 'is_coach_over'/);
    expect(SQL).toMatch(
      /execute 'create policy goal_adjustments_coach_read on public\.nutrition_goal_adjustments for select to authenticated using \(public\.is_coach_over\(user_id\)\)'/,
    );
    expect(SQL).toMatch(/raise notice 'clean-stack guard/);
    // the member policy has NO such dependency — it always applies
    const ownerPolicy = SQL.slice(
      SQL.indexOf("create policy goal_adjustments_owner_select"),
    ).split(";")[0];
    expect(ownerPolicy).not.toContain("pg_proc");
  });

  it("the atomic door: advisory lock + rolling cooldown + floor re-check + insert, service-role ONLY", () => {
    expect(SQL).toMatch(
      /pg_advisory_xact_lock\(hashtext\('weekly_adjustment_accept'\)\)/,
    );
    expect(SQL).toContain("make_interval(days => p_cooldown_days)");
    expect(SQL).toContain("'weekly_locked'");
    expect(SQL).toContain("p_applied_calories < p_min_adoptable_calories");
    expect(SQL).toContain("'below_adoptable_floor'");
    expect(SQL).toMatch(
      /revoke all on function public\.accept_weekly_adjustment[\s\S]*?from authenticated/,
    );
    expect(SQL).toMatch(
      /grant execute on function public\.accept_weekly_adjustment[\s\S]*?to service_role/,
    );
    expect(SQL).toContain("nutrition_goal_adjustments_user_accepted_idx");
  });

  it("the migration law rides the same commit: INDEX row + types.ts + probes", () => {
    expect(read("supabase/migrations/INDEX.md")).toContain("| 0143 |");
    const types = read("src/lib/supabase/types.ts");
    expect(types).toContain("nutrition_goal_adjustments: {");
    expect(types).toContain("accept_weekly_adjustment: {");
    const probes = read("scripts/db/migration_probes.py");
    expect(probes).toContain("20261201164500_0143_weekly_adjustment_foundation.sql");
    expect(probes).toContain('"nutrition_goal_adjustments"');
    expect(probes).toContain('"accept_weekly_adjustment"');
    expect(probes).toContain('"delta_calories"');
    expect(probes).toContain('"outcome_snapshot"');
  });
});

/* ═════ 3 — Criterion 1: the explicit press (zero auto-application) ═ */

describe("F5-ب — criterion 1: acceptance requires the member's explicit press", () => {
  it("the read path (buildWeeklyCard) performs ZERO writes — no rpc, no insert/update/delete", async () => {
    seedReadyFeeds();
    seedPlan(2200, PLAN_2200);
    const card = await buildWeeklyCard("u1");
    expect(card.status).toBe("ok");
    expect(rpcCalls).toEqual([]);
    expect(writeAttempts).toEqual([]);
  });

  it("the write path is reached ONLY through acceptWeeklyAdjustment — and ONLY from the member POST route", () => {
    const myRoute = read("src/app/api/my/weekly-adjustment/route.ts");
    const getSlice = myRoute.slice(
      myRoute.indexOf("export async function GET"),
      myRoute.indexOf("export async function POST"),
    );
    expect(getSlice).toContain("buildWeeklyCard");
    expect(getSlice).not.toContain("acceptWeeklyAdjustment");
    const postSlice = myRoute.slice(myRoute.indexOf("export async function POST"));
    expect(postSlice).toContain("acceptWeeklyAdjustment");
    // the empty-body law: the POST never reads numbers from the request
    expect(myRoute).not.toMatch(/request\.json\(\)/);
  });

  it("the card's accept flow is TWO explicit presses, member-gated, supervision-gated", () => {
    const card = read("src/components/diary/WeeklyAdjustmentCard.tsx");
    // the accept button renders ONLY in member mode + a feasible
    // proposal + NOT supervision
    expect(card).toMatch(/mode === "member" && proposal && !supervision/);
    // the first press only OPENS the confirm dialog…
    expect(card).toContain("onClick={() => setConfirmOpen(true)}");
    // …which restates the exact numbers before the second press posts
    expect(card).toContain("acceptDialogBodyAr");
    expect(card).toMatch(/method: "POST"/);
    // the coach surface never posts
    expect(card).toContain("/api/coach/weekly-adjustment?clientId=");
  });

  it("the coach route is READ-ONLY (no POST export, by design)", () => {
    const coachRoute = read("src/app/api/coach/weekly-adjustment/route.ts");
    expect(coachRoute).not.toMatch(/export async function POST/);
    expect(coachRoute).not.toContain("acceptWeeklyAdjustment");
  });
});

/* ═════ 4 — The WeeklyAdjustmentOutcome absorption (owner order) ═══ */

describe("F5-ب — absorbing the FULL WeeklyAdjustmentOutcome (the owner order)", () => {
  it("a ready member with a feasible window: the proposal rides the payload, macros sum EXACT (4/4/9)", async () => {
    seedReadyFeeds();
    seedPlan(2200, PLAN_2200);
    const card = await buildWeeklyCard("u1");
    expect(card.status).toBe("ok");
    expect(card.baseline).not.toBeNull();
    expect(card.baseline?.source).toBe("plan");
    expect(card.baseline?.calories).toBe(2200);
    expect(card.adaptive?.status).toBe("ready");
    expect(card.adaptive?.observedTdee).not.toBeNull();
    expect(card.adaptive?.observedTdee ?? 0).toBeGreaterThan(2000);
    expect(card.adaptive?.observedTdee ?? 0).toBeLessThan(2400);
    const outcome = card.outcome;
    expect(isFeasibleOutcome(outcome)).toBe(true);
    if (!isFeasibleOutcome(outcome)) return;
    const p = outcome.proposal;
    // the ±200 weekly cap, through the WHOLE card path
    expect(Math.abs(p.deltaCalories)).toBeLessThanOrEqual(200);
    expect(p.proposedCalories).toBeGreaterThanOrEqual(2000);
    expect(p.proposedCalories).toBeLessThanOrEqual(2400);
    // protein PINNED at the member's own target
    expect(p.proposedMacros.proteinG).toBe(165);
    // the F5-أ exact-sum law: 4p + 4c + 9f == announced calories
    expect(
      4 * p.proposedMacros.proteinG +
        4 * p.proposedMacros.carbsG +
        9 * p.proposedMacros.fatG,
    ).toBe(p.proposedCalories);
    // a normal adoptable recommendation (≥800) — no supervision
    expect(card.supervisionRequired).toBe(false);
  });

  it("the honest lift surfaces: liftedForFeasibility rides the payload untouched", async () => {
    // protein 280 at a 1300 baseline with a low-burn window (flat weight,
    // 1050 kcal/day → observed TDEE 1050 → desired level clamps to 1100):
    // 1120 kcal of pinned protein + the fat floor cannot fit 1100 → the
    // engine LIFTS in 10-kcal steps to the smallest feasible level (1420,
    // still under the ±200 cap) and FLAGS it (F5-أ §9-2).
    const logs: Array<Record<string, unknown>> = [];
    for (let i = 1; i <= 14; i += 1) {
      logs.push({ log_date: dayAgo(i), calories: 1050 });
    }
    tableData["food_logs"] = logs;
    tableData["progress_entries"] = [1, 6, 11, 16].map((d) => ({
      id: `w-${d}`,
      weight: 90.0,
      created_at: dayAgo(d),
    }));
    seedPlan(1300, { protein_g: 280, carbs_g: 40, fat_g: 25 });
    const card = await buildWeeklyCard("u1");
    expect(isFeasibleOutcome(card.outcome)).toBe(true);
    if (!isFeasibleOutcome(card.outcome)) return;
    const p = card.outcome.proposal;
    expect(p.liftedForFeasibility).toBe(true);
    expect(p.proposedCalories).toBe(1420);
    expect(p.proposedCalories).toBeLessThanOrEqual(1500);
    expect(
      4 * p.proposedMacros.proteinG +
        4 * p.proposedMacros.carbsG +
        9 * p.proposedMacros.fatG,
    ).toBe(p.proposedCalories);
    // the card explains the lift (the shared label is wired)
    const cardSrc = read("src/components/diary/WeeklyAdjustmentCard.tsx");
    expect(cardSrc).toMatch(/liftedForFeasibility/);
    expect(cardSrc).toContain("L.liftedAr");
  });

  it("the honest refusal with its blocking arithmetic rides the payload verbatim", async () => {
    // protein 300 at a 1300 baseline: even the cap (1500) cannot hold
    // 1200 kcal of pinned protein + the 306-kcal fat floor (1506 > 1500)
    // → constraints-infeasible with the arithmetic (F5-أ §9-2).
    seedReadyFeeds();
    seedPlan(1300, PLAN_1300_PROTEIN300);
    const card = await buildWeeklyCard("u1");
    const outcome = card.outcome;
    expect(outcome).not.toBeNull();
    expect(outcome?.status).toBe("infeasible");
    if (
      !outcome ||
      outcome.status !== "infeasible" ||
      (outcome.reason !== "floor-cap-conflict" &&
        outcome.reason !== "constraints-infeasible")
    ) {
      throw new Error("expected an arithmetic refusal");
    }
    expect(outcome.reason).toBe("constraints-infeasible");
    expect(outcome.capCalories).toBe(1500);
    expect(outcome.pinnedProteinKcal).toBe(1200);
    expect(outcome.fatFloorKcalAtCap).toBe(306);
    expect(outcome.minimumMacrosKcal).toBe(1506);
    // the bilingual blocking sentence fills THOSE numbers
    const ar = blockingArithmeticText(outcome, true);
    const en = blockingArithmeticText(outcome, false);
    expect(ar).toContain("1200");
    expect(ar).toContain("306");
    expect(ar).toContain("1506");
    expect(ar).toContain("1500");
    expect(en).toContain("1506");
    // no arithmetic on the non-arithmetic reasons
    expect(
      blockingArithmeticText({ status: "infeasible", reason: "result-not-ready" }, true),
    ).toBe("");
    expect(
      blockingArithmeticText({ status: "infeasible", reason: "baseline-unusable" }, false),
    ).toBe("");
  });

  it("the calibrating state: the three EXACT counters, no fabricated numbers", async () => {
    // a plan (so a baseline exists) but only 3 logged food days and no
    // weigh-ins → honest calibration with the exact missing counters.
    seedPlan(2200, PLAN_2200);
    tableData["food_logs"] = [
      { log_date: dayAgo(1), calories: 2000 },
      { log_date: dayAgo(2), calories: 2000 },
      { log_date: dayAgo(3), calories: 2000 },
    ];
    const card = await buildWeeklyCard("u1");
    expect(card.adaptive?.status).toBe("calibrating");
    expect(card.adaptive?.counters.loggedFoodDays).toBe(3);
    expect(card.adaptive?.counters.requiredFoodDays).toBe(10);
    expect(card.adaptive?.counters.weighInDays).toBe(0);
    expect(card.adaptive?.counters.requiredWeighInDays).toBe(4);
    expect(card.adaptive?.counters.spanDays).toBe(0);
    expect(card.adaptive?.counters.requiredSpanDays).toBe(10);
    expect(card.adaptive?.observedTdee).toBeNull();
    expect(card.adaptive?.weeklyRateKg).toBeNull();
    // the engine refuses to propose on incomplete data — verbatim
    expect(card.outcome).toEqual({ status: "infeasible", reason: "result-not-ready" });
  });

  it("no targets anywhere: the honest no_targets guidance (the F2-هـ precedent)", async () => {
    const card = await buildWeeklyCard("u1");
    expect(card.status).toBe("no_targets");
    expect(card.baseline).toBeNull();
    expect(card.adaptive).toBeNull();
    expect(card.outcome).toBeNull();
    expect(card.supervisionRequired).toBe(false);
    // the ladder itself still answers null (regression — F2-هـ law)
    expect(await fetchMemberTargets("u1")).toBeNull();
  });
});

/* ═══════════ 5 — The calorie-safety law (the owner order) ══════════ */

describe("F5-ب — the safety law: below 800 kcal is NEVER an ordinary adoption", () => {
  it("a feasible proposal below 800: supervisionRequired rides the payload — the values stay honest, the adoption does not", async () => {
    // a 500-kcal baseline: the ±200 window tops at 700 → the (honest)
    // proposal is 700 kcal — below the adoptable floor.
    seedReadyFeeds();
    seedPlan(500, PLAN_500);
    const card = await buildWeeklyCard("u1");
    expect(isFeasibleOutcome(card.outcome)).toBe(true);
    if (!isFeasibleOutcome(card.outcome)) return;
    expect(card.outcome.proposal.proposedCalories).toBeLessThan(800);
    expect(card.outcome.proposal.proposedCalories).toBeGreaterThanOrEqual(500);
    expect(card.supervisionRequired).toBe(true);
    // the exact-sum law holds even here (never a fudged set)
    const m = card.outcome.proposal.proposedMacros;
    expect(4 * m.proteinG + 4 * m.carbsG + 9 * m.fatG).toBe(
      card.outcome.proposal.proposedCalories,
    );
  });

  it("the accept path REFUSES a below-floor proposal — 403 semantics, zero RPC calls", async () => {
    seedReadyFeeds();
    seedPlan(500, PLAN_500);
    const res = await acceptWeeklyAdjustment("u1");
    expect(res.ok).toBe(false);
    if (res.ok) return;
    expect(res.code).toBe("supervision_required");
    expect(res.error).toBeTruthy();
    expect(res.errorEn).toBeTruthy();
    expect(rpcCalls).toEqual([]);
    expect(writeAttempts).toEqual([]);
  });

  it("the RPC's below_adoptable_floor answer surfaces the SAME refusal (defense in depth)", async () => {
    seedReadyFeeds();
    seedPlan(2200, PLAN_2200);
    rpcResults["accept_weekly_adjustment"] = {
      ok: false,
      code: "below_adoptable_floor",
      applied_calories: 700,
      min_adoptable_calories: 800,
    };
    const res = await acceptWeeklyAdjustment("u1");
    expect(res.ok).toBe(false);
    if (res.ok) return;
    expect(res.code).toBe("supervision_required");
  });

  it("the member route maps the safety refusal to 403 and the lock to 429", () => {
    const route = read("src/app/api/my/weekly-adjustment/route.ts");
    expect(route).toMatch(/result\.code === "supervision_required"\s*\?\s*403/);
    expect(route).toMatch(/result\.code === "weekly_locked"\s*\?\s*429/);
  });
});

/* ═══════════════ 6 — Criterion 4: once a week at most ══════════════ */

describe("F5-ب — criterion 4: the once-a-week timing gate", () => {
  it("a recent acceptance (2 days ago): locked, with the exact unlock date", async () => {
    seedReadyFeeds();
    seedPlan(2200, PLAN_2200);
    tableData["nutrition_goal_adjustments"] = [
      {
        accepted_at: isoAgo(2),
        baseline_calories: 2200,
        applied_calories: 2310,
        delta_calories: 110,
      },
    ];
    const card = await buildWeeklyCard("u1");
    expect(card.timing.canAcceptNow).toBe(false);
    expect(card.timing.lockedUntil).not.toBeNull();
    expect(card.timing.acceptedAt).not.toBeNull();
    const until = Date.parse(card.timing.lockedUntil ?? "");
    const accepted = Date.parse(card.timing.acceptedAt ?? "");
    expect(Math.round((until - accepted) / 86_400_000)).toBe(7);
    expect(card.lastAccepted).toEqual({
      acceptedAt: card.timing.acceptedAt,
      baselineCalories: 2200,
      appliedCalories: 2310,
      deltaCalories: 110,
    });
  });

  it("an acceptance 8 days ago: acceptance is open again", async () => {
    seedReadyFeeds();
    seedPlan(2200, PLAN_2200);
    tableData["nutrition_goal_adjustments"] = [
      {
        accepted_at: isoAgo(8),
        baseline_calories: 2200,
        applied_calories: 2100,
        delta_calories: -100,
      },
    ];
    const card = await buildWeeklyCard("u1");
    expect(card.timing.canAcceptNow).toBe(true);
    expect(card.timing.lockedUntil).not.toBeNull(); // the past unlock date is still shown
  });

  it("the accept path refuses EARLY on a fresh lock — the honest answer, zero writes", async () => {
    seedReadyFeeds();
    seedPlan(2200, PLAN_2200);
    tableData["nutrition_goal_adjustments"] = [
      {
        accepted_at: isoAgo(2),
        baseline_calories: 2200,
        applied_calories: 2310,
        delta_calories: 110,
      },
    ];
    const res = await acceptWeeklyAdjustment("u1");
    expect(res.ok).toBe(false);
    if (res.ok) return;
    expect(res.code).toBe("weekly_locked");
    expect(res.lockedUntil).toBeTruthy();
    expect(rpcCalls).toEqual([]);
  });

  it("the RPC's weekly_locked answer (a race another press won) surfaces the same refusal", async () => {
    seedReadyFeeds();
    seedPlan(2200, PLAN_2200);
    rpcResults["accept_weekly_adjustment"] = {
      ok: false,
      code: "weekly_locked",
      locked_until: "2026-12-10T00:00:00Z",
    };
    const res = await acceptWeeklyAdjustment("u1");
    expect(res.ok).toBe(false);
    if (res.ok) return;
    expect(res.code).toBe("weekly_locked");
    expect(res.lockedUntil).toBe("2026-12-10T00:00:00Z");
  });
});

/* ═════ 7 — Criterion 2 (runtime): the acceptance's audit provenance ═ */

describe("F5-ب — criterion 2 (runtime): the acceptance writes the FULL audit row once", () => {
  it("a valid press: one RPC call carrying the whole provenance + a fresh payload back", async () => {
    seedReadyFeeds();
    seedPlan(2200, PLAN_2200);
    rpcResults["accept_weekly_adjustment"] = {
      ok: true,
      id: "adj-1",
      accepted_at: "2026-12-02T10:00:00Z",
    };
    const res = await acceptWeeklyAdjustment("u1");
    expect(res.ok).toBe(true);
    expect(rpcCalls.length).toBe(1);
    const call = rpcCalls[0];
    expect(call.fn).toBe("accept_weekly_adjustment");
    expect(call.args.p_user_id).toBe("u1");
    // the policy numbers from the single source
    expect(call.args.p_cooldown_days).toBe(7);
    expect(call.args.p_min_adoptable_calories).toBe(800);
    // the provenance: baseline before, applied after, the window, the union
    expect(call.args.p_baseline_calories).toBe(2200);
    expect(call.args.p_applied_calories).toBeGreaterThan(2000);
    expect(call.args.p_applied_calories).toBeLessThanOrEqual(2400);
    const applied = call.args.p_applied_macros as Record<string, number>;
    expect(
      4 * applied.protein + 4 * applied.carbs + 9 * applied.fat,
    ).toBe(call.args.p_applied_calories);
    const window = call.args.p_window_counters as Record<string, number>;
    expect(window.loggedFoodDays).toBeGreaterThanOrEqual(10);
    expect(window.weighInDays).toBeGreaterThanOrEqual(4);
    expect(window.spanDays).toBeGreaterThanOrEqual(10);
    const snapshot = call.args.p_outcome_snapshot as { status: string };
    expect(snapshot.status).toBe("feasible");
    // NO direct table writes anywhere — the ledger insert is the RPC's alone
    expect(writeAttempts).toEqual([]);
    // the fresh card rides back (the client re-renders from the server's truth)
    if (!res.ok) return;
    expect(res.payload.status).toBe("ok");
  });

  it("an RPC error surfaces the honest rpc_error refusal", async () => {
    seedReadyFeeds();
    seedPlan(2200, PLAN_2200);
    rpcResults["accept_weekly_adjustment"] = new Error("boom");
    const res = await acceptWeeklyAdjustment("u1");
    expect(res.ok).toBe(false);
    if (res.ok) return;
    expect(res.code).toBe("rpc_error");
  });
});

/* ═════ 8 — Criterion 3: the coach sees the SAME card, read-only ════ */

describe("F5-ب — criterion 3: the coach's read-only copy of the same card", () => {
  it("the coach route builds the card with the VERY SAME server core", () => {
    const coachRoute = read("src/app/api/coach/weekly-adjustment/route.ts");
    expect(coachRoute).toContain(
      'import { buildWeeklyCard } from "@/lib/nutrition/weekly-card"',
    );
    // the coach-over gate: staff-only + the assignment check for
    // non-admins (the is_coach_over definition, service-side)
    expect(coachRoute).toContain("requireCoach");
    expect(coachRoute).toContain("coach_assignments");
    expect(coachRoute).toMatch(/eq\("coach_id", auth\.id\)/);
    expect(coachRoute).toMatch(/eq\("client_id", clientId\)/);
    // the honest 404 for a coach over nobody's client
    expect(coachRoute).toMatch(/status: 404/);
  });

  it("the coach's card renders through the SAME component, read-only", () => {
    const coachView = read("src/components/views/CoachClientView.tsx");
    expect(coachView).toContain(
      'import { WeeklyAdjustmentCard } from "@/components/diary/WeeklyAdjustmentCard"',
    );
    expect(coachView).toMatch(/mode="coach"/);
    // and the member's diary carries the member mode
    const diary = read("src/components/views/DiaryView.tsx");
    expect(diary).toContain(
      'import { WeeklyAdjustmentCard } from "@/components/diary/WeeklyAdjustmentCard"',
    );
    expect(diary).toMatch(/mode="member"/);
  });
});

/* ═════ 9 — The ladder's rung 0: the adjustment IS the target ═══════ */

describe("F5-ب — the target ladder's rung 0 (the accepted adjustment)", () => {
  it("an accepted adjustment OVERRIDES the plan's budget; the diet still resolves from the ladder", async () => {
    tableData["nutrition_goal_adjustments"] = [
      {
        accepted_at: isoAgo(9),
        baseline_calories: 2200,
        applied_calories: 2300,
        delta_calories: 100,
        applied_macros: { protein: 170, carbs: 230, fat: 77 },
      },
    ];
    seedPlan(2200, PLAN_2200);
    const t = await fetchMemberTargets("u1");
    expect(t?.source).toBe("adjustment");
    expect(t?.budget.calories).toBe(2300);
    expect(t?.budget.protein).toBe(170);
    expect(t?.dietType).toBeTruthy();
  });

  it("regression: with NO adjustment the ladder answers the F2-هـ way (plan rung verbatim)", async () => {
    seedPlan(2200, PLAN_2200);
    const t = await fetchMemberTargets("u1");
    expect(t?.source).toBe("plan");
    expect(t?.budget.calories).toBe(2200);
    expect(t?.budget.protein).toBe(165);
  });

  it("an adjustment with NO plan and NO questionnaire: the applied budget stays the truth", async () => {
    tableData["nutrition_goal_adjustments"] = [
      {
        accepted_at: isoAgo(9),
        baseline_calories: 2200,
        applied_calories: 2400,
        delta_calories: 200,
        applied_macros: { protein: 180, carbs: 240, fat: 80 },
      },
    ];
    const t = await fetchMemberTargets("u1");
    expect(t?.source).toBe("adjustment");
    expect(t?.budget.calories).toBe(2400);
  });

  it("the card's baseline IS the effective target — a member with an accepted adjustment rebases from it", async () => {
    seedReadyFeeds();
    seedPlan(2200, PLAN_2200);
    tableData["nutrition_goal_adjustments"] = [
      {
        accepted_at: isoAgo(9),
        baseline_calories: 2200,
        applied_calories: 2400,
        delta_calories: 200,
        applied_macros: { protein: 180, carbs: 240, fat: 80 },
      },
    ];
    const card: WeeklyCardPayload = await buildWeeklyCard("u1");
    expect(card.baseline?.source).toBe("adjustment");
    expect(card.baseline?.calories).toBe(2400);
    expect(card.baseline?.protein).toBe(180);
  });

  it("a malformed adjustment row (unusable macros) falls through to the ladder honestly", async () => {
    tableData["nutrition_goal_adjustments"] = [
      {
        accepted_at: isoAgo(9),
        baseline_calories: 2200,
        applied_calories: 2400,
        delta_calories: 200,
        applied_macros: { protein: 0, carbs: 0, fat: 0 },
      },
    ];
    seedPlan(2200, PLAN_2200);
    const t = await fetchMemberTargets("u1");
    expect(t?.source).toBe("plan");
    expect(t?.budget.calories).toBe(2200);
  });
});

/* ═══════════ 10 — Constraint 5: no source reference ════════════════ */

describe("F5-ب — constraint 5: zero source-project reference on user-facing surfaces", () => {
  const USER_FACING = [
    "src/components/diary/WeeklyAdjustmentCard.tsx",
    "src/components/views/DiaryView.tsx",
    "src/components/views/CoachClientView.tsx",
    "src/lib/nutrition/weekly-card-shared.ts",
  ];
  for (const path of USER_FACING) {
    it(`${path} carries no source-project name`, () => {
      expect(read(path)).not.toMatch(/openCalory|opencalory/i);
    });
  }
});

/* ═══ 11 — The Mifflin echo's gender law (F5-ب review-note fix) ══════
 * The review note on mifflinEchoFromQuestionnaires: the echo's gender
 * resolution must be EXPLICIT matching of the known values ONLY —
 * never a male-by-default when the value is missing/unrecognized, and
 * never a substring sniff (the old includes("f") read the "f" in
 * "prefer" and answered FEMALE for "prefer not to say"). Ambiguous or
 * absent gender = an ABSENT echo (null) — §2-7's honest-absence law. */

describe("F5-ب — the Mifflin echo's gender law (explicit matching, never a guess)", () => {
  /** The shared fixture: a plan (rung 1 — so a baseline target exists)
   * + the two questionnaires with everything EXCEPT gender fixed:
   * age 30 / weight 80 / height 180 / activity "moderate" →
   * fitness-math's own integers 2759 (male) / 2502 (female). */
  function seedEchoFixture(gender: unknown): void {
    seedPlan(2200, PLAN_2200);
    tableData["nutrition_questionnaires"] = [
      { data: { age: 30, weight: 80, height: 180, gender } },
    ];
    tableData["fitness_questionnaires"] = [{ data: { activity: "moderate" } }];
  }

  it("male — the platform's own key: the echo flows through fitness-math verbatim (2759)", async () => {
    seedEchoFixture("male");
    const card = await buildWeeklyCard("u1");
    expect(card.status).toBe("ok");
    expect(card.adaptive).not.toBeNull();
    expect(card.adaptive?.mifflinTdeeEstimate).toBe(2759);
  });

  it("female — the platform's own key: the echo flows through fitness-math verbatim (2502)", async () => {
    seedEchoFixture("female");
    const card = await buildWeeklyCard("u1");
    expect(card.status).toBe("ok");
    expect(card.adaptive?.mifflinTdeeEstimate).toBe(2502);
  });

  it("a MISSING gender value: the echo is ABSENT (null) — never a guessed male", async () => {
    // the old law would have answered MALE here (the default branch);
    // the echo must stay honestly absent instead.
    seedEchoFixture(undefined);
    const card = await buildWeeklyCard("u1");
    expect(card.status).toBe("ok");
    expect(card.adaptive?.mifflinTdeeEstimate).toBeNull();
    // the empty string is the same missing truth
    seedEchoFixture("");
    expect((await buildWeeklyCard("u1")).adaptive?.mifflinTdeeEstimate).toBeNull();
  });

  it("an UNRECOGNIZED gender value: the echo is ABSENT (null)", async () => {
    seedEchoFixture("helicopter");
    const card = await buildWeeklyCard("u1");
    expect(card.status).toBe("ok");
    expect(card.adaptive?.mifflinTdeeEstimate).toBeNull();
  });

  it("'prefer not to say': the echo is ABSENT — the old substring bug (the 'f' in 'prefer') is dead", async () => {
    // THE review note's named case: includes("f") read the "f" inside
    // "prefer" and answered FEMALE for a value that says NOTHING about
    // gender — full-string matching kills the whole class.
    expect("prefer not to say".includes("f")).toBe(true); // the old bug's premise, pinned
    seedEchoFixture("prefer not to say");
    const card = await buildWeeklyCard("u1");
    expect(card.status).toBe("ok");
    expect(card.adaptive?.mifflinTdeeEstimate).toBeNull();
  });

  it("the documented Arabic values map EXPLICITLY (ذكر male / أنثى female) — the vocabulary stays, the sniffing goes", async () => {
    seedEchoFixture("ذكر");
    expect((await buildWeeklyCard("u1")).adaptive?.mifflinTdeeEstimate).toBe(2759);
    seedEchoFixture("أنثى");
    expect((await buildWeeklyCard("u1")).adaptive?.mifflinTdeeEstimate).toBe(2502);
    // case/whitespace drift still resolves through the explicit sets
    seedEchoFixture("  Female ");
    expect((await buildWeeklyCard("u1")).adaptive?.mifflinTdeeEstimate).toBe(2502);
  });

  it("the source law: NO substring sniffing for gender — the explicit known-value sets are the only door", () => {
    const src = read("src/lib/nutrition/weekly-card.ts");
    // the dead pattern: no includes("f") anywhere in the module
    expect(src).not.toMatch(/includes\("f"\)/);
    // the live law: the two explicit sets resolve the gender
    expect(src).toContain("FEMALE_GENDER_VALUES");
    expect(src).toContain("MALE_GENDER_VALUES");
    // and the echo's gender is resolved ONLY through them
    expect(src).toMatch(/FEMALE_GENDER_VALUES\.has\(genderRaw\)/);
    expect(src).toMatch(/MALE_GENDER_VALUES\.has\(genderRaw\)/);
  });
});
