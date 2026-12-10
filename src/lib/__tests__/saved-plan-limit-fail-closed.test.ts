/**
 * saved-plan-limit-fail-closed.test.ts — FINAL-CORRECTIVE-REVIEW
 * (owner order 2026-12-11 «نفّذ مراجعة تصحيحية نهائية لمرحلة التوسع،
 * دون إعادة تنفيذ ما اكتمل» — البندان 1 و2). Three layers, same file:
 *
 *   A. SOURCE PINS — the 0148 clean-stack guard SQL implements the
 *      0111/0141/0143 law verbatim (six-value CHECK at 0147's final
 *      live form, NO-FK guard law, pg_proc coach guard, anon revoked).
 *
 *   B. SOURCE PINS — the fail-closed save law: BOTH plan-save routes
 *      (workout + meal — the comparison the order demanded exposed the
 *      SHARED defect) destructure the count query's error and refuse
 *      the save (503) when the cap cannot be verified; both planner
 *      clients carry the honest AR/EN toast branch.
 *
 *   C. ROUTE BEHAVIOR — POST /api/tools/save-workout-plan and
 *      /api/tools/save-meal-plan against an in-memory supabase mock
 *      that fails/succeeds the count query on demand. The four canaries:
 *        1. count FAILS + capped member → 503, ZERO insert calls (the
 *           old code silently read null as 0 and saved — the exact
 *           defect this review kills)
 *        2. count ok + at the cap → 403 "Limit reached" (the legacy
 *           behavior preserved untouched)
 *        3. count ok + under the cap → 200 ok + exactly one insert
 *        4. staff (unlimited) + count FAILS → the save proceeds (no
 *           verification needed — the 2026-09-01 owner decree keeps
 *           its exact meaning; a count failure never blocks staff)
 */
import { describe, expect, it, vi, beforeEach } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { NextRequest } from "next/server";

vi.mock("@/lib/auth-server", () => ({
  // authRequired truthy: the route's demo-mode short-circuit must not fire
  authRequired: true,
  requireUser: vi.fn(),
}));
vi.mock("@/lib/supabase/admin", () => ({
  isSupabaseAdminConfigured: true,
}));

vi.mock("@supabase/supabase-js", () => {
  type CountRes = { count: number | null; error: { message: string } | null };
  type InsertRes = {
    data: { id: string; created_at: string } | null;
    error: { message: string } | null;
  };
  const state = {
    countResult: { count: 0, error: null } as CountRes,
    insertResult: {
      data: { id: "plan-1", created_at: "2026-12-11T12:00:00Z" },
      error: null,
    } as InsertRes,
    insertCalls: [] as Array<{ table: string; payload: Record<string, unknown> }>,
  };
  const createClient = () => ({
    from(table: string) {
      return {
        select() {
          // The count query shape: .select("*", {count,head}).eq(...).
          return { eq: async () => state.countResult };
        },
        insert(payload: Record<string, unknown>) {
          state.insertCalls.push({ table, payload });
          return { select: () => ({ single: async () => state.insertResult }) };
        },
      };
    },
  });
  return { createClient, __planSaveState: state };
});

import { POST as saveWorkoutPlan } from "@/app/api/tools/save-workout-plan/route";
import { POST as saveMealPlan } from "@/app/api/tools/save-meal-plan/route";
import { requireUser } from "@/lib/auth-server";

type PlanSaveState = {
  countResult: { count: number | null; error: { message: string } | null };
  insertResult: {
    data: { id: string; created_at: string } | null;
    error: { message: string } | null;
  };
  insertCalls: Array<{ table: string; payload: Record<string, unknown> }>;
};
const state: PlanSaveState = (
  await import("@supabase/supabase-js") as unknown as {
    __planSaveState: PlanSaveState;
  }
).__planSaveState;

const read = (rel: string): string =>
  readFileSync(join(process.cwd(), rel), "utf8");

const WORKOUT_ROUTE = "src/app/api/tools/save-workout-plan/route.ts";
const MEAL_ROUTE = "src/app/api/tools/save-meal-plan/route.ts";
const GUARD_SQL =
  "supabase/migrations/20261211150000_0148_food_logs_diary_clean_stack_guard.sql";

const WORKOUT_BODY = {
  title: "Push day",
  plan_data: {
    days: [
      {
        name: "Day 1",
        items: [
          { name: "Bench Press", exerciseSlug: "barbell-bench-press", sets: 3, reps: 10 },
        ],
      },
    ],
  },
};
const MEAL_BODY = {
  title: "Cut day",
  plan_data: {
    meals: [
      {
        name: "Breakfast",
        items: [
          {
            name: "Oats",
            source: "local",
            grams: 40,
            per100g: { calories: 379, protein: 13, carbs: 58, fat: 6 },
          },
        ],
      },
    ],
  },
};

const post = (path: string, body: unknown) =>
  new NextRequest(`http://localhost${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

const mockedRequireUser = vi.mocked(requireUser);

beforeEach(() => {
  state.countResult = { count: 0, error: null };
  state.insertResult = {
    data: { id: "plan-1", created_at: "2026-12-11T12:00:00Z" },
    error: null,
  };
  state.insertCalls = [];
  // free member by default (workoutPlannerMaxSaved = mealPlannerMaxSaved = 1)
  mockedRequireUser.mockResolvedValue({
    id: "u-1",
    membership_tier: "free",
    is_staff: false,
  } as never);
});

// ══════════════════════════════════════════════════════════════════════
// A. SOURCE PINS — the 0148 clean-stack guard (the 0141 twin law)
// ══════════════════════════════════════════════════════════════════════
describe("0148 guard source pins (the 0111/0141/0143 law verbatim)", () => {
  const sql = read(GUARD_SQL);

  it("re-asserts food_logs idempotently at 0147's FINAL six-value CHECK", () => {
    expect(sql).toContain("create table if not exists public.food_logs");
    expect(sql).toContain(
      "check (source in ('library', 'catalog', 'openfoodfacts', 'manual', 'custom', 'recipe'))",
    );
    expect(sql).toContain(
      "alter table public.food_logs drop constraint if exists food_logs_source_check",
    );
  });

  it("carries NO FK to profiles (the 0111/0141 guard law)", () => {
    expect(sql).toContain("user_id uuid not null,");
    expect(sql).not.toMatch(/user_id uuid[^,\n]*references/i);
  });

  it("guards the coach policy behind pg_proc (the 0143 law)", () => {
    expect(sql).toContain("p.proname = 'is_coach_over'");
    expect(sql).toMatch(/raise notice 'clean-stack guard/i);
    // the owner policies + grants are re-asserted verbatim
    expect(sql).toContain("create policy food_logs_owner_select on public.food_logs");
    expect(sql).toContain("revoke all on public.food_logs from anon");
  });
});

// ══════════════════════════════════════════════════════════════════════
// B. SOURCE PINS — the fail-closed save law (both twins)
// ══════════════════════════════════════════════════════════════════════
describe("the fail-closed save law (both plan-save twins)", () => {
  const workout = read(WORKOUT_ROUTE);
  const meal = read(MEAL_ROUTE);

  it("BOTH routes destructure the count error and refuse unverifiable saves", () => {
    for (const [name, src] of [
      ["workout", workout],
      ["meal", meal],
    ] as const) {
      expect(src, `${name}: destructure`).toContain("error: countError");
      expect(src, `${name}: the fail-closed gate`).toContain(
        "countError && !unlimited && maxSaved !== null",
      );
      expect(src, `${name}: the body`).toContain('"Could not verify limit"');
      expect(src, `${name}: the status`).toContain("{ status: 503 }");
      // ORDER: the 503 refusal comes BEFORE the cap comparison — a
      // failed count can never fall through to the (count || 0) gate.
      expect(
        src.indexOf("countError && !unlimited && maxSaved !== null"),
        `${name}: 503 before the cap check`,
      ).toBeLessThan(src.indexOf("(count || 0) >= maxSaved"));
    }
  });

  it("staff unlimited is untouched (the 2026-09-01 decree)", () => {
    expect(workout).toContain("const unlimited = auth.is_staff === true;");
    expect(meal).toContain("const unlimited = auth.is_staff === true;");
    expect(workout).toContain("no verification, so a count failure never blocks them");
    expect(meal).toContain("no verification (the 2026-09-01 owner decree");
  });

  it("both planner clients carry the honest AR/EN toast branch", () => {
    const workoutPage = read("src/app/(en)/workout-planner/page.tsx");
    const mealPage = read("src/app/(en)/meal-planner/page.tsx");
    for (const [name, src] of [
      ["workout", workoutPage],
      ["meal", mealPage],
    ] as const) {
      expect(src, `${name}: the branch`).toContain(
        'data.error === "Could not verify limit"',
      );
      expect(src, `${name}: the AR copy`).toContain(
        "تعذّر التحقق من حد الحفظ الآن — لم يُحفظ شيء. أعد المحاولة بعد قليل.",
      );
      expect(src, `${name}: the EN copy`).toContain(
        "Could not verify your save limit right now — nothing was saved.",
      );
    }
  });
});

// ══════════════════════════════════════════════════════════════════════
// C. ROUTE BEHAVIOR — the four canaries (both twins)
// ══════════════════════════════════════════════════════════════════════
describe("save-workout-plan — the count query is verified, never guessed", () => {
  it("1. count FAILS + capped member → 503 and ZERO inserts (the old code saved)", async () => {
    state.countResult = { count: null, error: { message: "connection reset" } };
    const res = await saveWorkoutPlan(
      post("/api/tools/save-workout-plan", WORKOUT_BODY),
    );
    expect(res.status).toBe(503);
    const body = await res.json();
    expect(body.error).toBe("Could not verify limit");
    expect(state.insertCalls).toHaveLength(0);
  });

  it("2. count ok + at the cap → 403 Limit reached (legacy behavior untouched)", async () => {
    state.countResult = { count: 1, error: null };
    const res = await saveWorkoutPlan(
      post("/api/tools/save-workout-plan", WORKOUT_BODY),
    );
    expect(res.status).toBe(403);
    const body = await res.json();
    expect(body.error).toBe("Limit reached");
    expect(body.limit).toBe(1);
    expect(state.insertCalls).toHaveLength(0);
  });

  it("3. count ok + under the cap → 200 with exactly one insert", async () => {
    const res = await saveWorkoutPlan(
      post("/api/tools/save-workout-plan", WORKOUT_BODY),
    );
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(body.id).toBe("plan-1");
    expect(state.insertCalls).toHaveLength(1);
    expect(state.insertCalls[0].table).toBe("workout_plans");
    expect(state.insertCalls[0].payload.user_id).toBe("u-1");
  });

  it("4. staff + count FAILS → the save proceeds (unlimited needs no verification)", async () => {
    mockedRequireUser.mockResolvedValue({
      id: "u-1",
      membership_tier: "coaching",
      is_staff: true,
    } as never);
    state.countResult = { count: null, error: { message: "connection reset" } };
    const res = await saveWorkoutPlan(
      post("/api/tools/save-workout-plan", WORKOUT_BODY),
    );
    expect(res.status).toBe(200);
    expect(state.insertCalls).toHaveLength(1);
  });
});

describe("save-meal-plan — the same law on the nutrition twin", () => {
  it("1. count FAILS + capped member → 503 and ZERO inserts", async () => {
    state.countResult = { count: null, error: { message: "timeout" } };
    const res = await saveMealPlan(post("/api/tools/save-meal-plan", MEAL_BODY));
    expect(res.status).toBe(503);
    const body = await res.json();
    expect(body.error).toBe("Could not verify limit");
    expect(state.insertCalls).toHaveLength(0);
  });

  it("2. count ok + at the cap → 403 Limit reached", async () => {
    state.countResult = { count: 1, error: null };
    const res = await saveMealPlan(post("/api/tools/save-meal-plan", MEAL_BODY));
    expect(res.status).toBe(403);
    expect((await res.json()).error).toBe("Limit reached");
    expect(state.insertCalls).toHaveLength(0);
  });

  it("3. count ok + under the cap → 200, one insert, remaining math intact", async () => {
    const res = await saveMealPlan(post("/api/tools/save-meal-plan", MEAL_BODY));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(body.remaining).toBe(0); // maxSaved 1 - (count 0 + 1)
    expect(state.insertCalls).toHaveLength(1);
    expect(state.insertCalls[0].table).toBe("meal_plans");
  });

  it("4. staff + count FAILS → the save proceeds", async () => {
    mockedRequireUser.mockResolvedValue({
      id: "u-1",
      membership_tier: "coaching",
      is_staff: true,
    } as never);
    state.countResult = { count: null, error: { message: "timeout" } };
    const res = await saveMealPlan(post("/api/tools/save-meal-plan", MEAL_BODY));
    expect(res.status).toBe(200);
    expect(state.insertCalls).toHaveLength(1);
    // remaining is null for unlimited (the legacy contract untouched)
    expect((await res.json()).remaining).toBe(null);
  });
});
