import { describe, it, expect } from "vitest";

/**
 * diary-knowledge-sample-harness.test.ts — the F5-هـ review round canary
 * (2026-12-04, the independent review of the F5-هـ/F4-هـ findings).
 *
 * Pins the measurement harness's HONESTY CORE (the review finding 3 —
 * src/lib/nutrition/diary-knowledge-harness.ts, the pure core the CLI
 * rides):
 *   - the committed SAMPLE SIZE and selection method (6 fixed contexts
 *     × 2 draws per arm — a FIXED, committed sample, never a random or
 *     cherry-picked one; the canary freezes the numbers the report
 *     reads);
 *   - the PATH SEPARATION law: the local fallback structurally IGNORES
 *     the knowledge block, so its outcomes are summarized SEPARATELY —
 *     a path's mean/share is computed from that path's draws only, and
 *     the other path's draws (or failed draws) NEVER contaminate it;
 *   - the item counts (the share DENOMINATORS) are carried in the
 *     stats, and a null share/drift is an honest null (never fabricated
 *     from zero items);
 *   - the fixture carries the diary signal the F4-هـ canary pins (logs
 *     member-days + diaries samples — the same shapes the weekly runner
 *     writes).
 */

import {
  SAMPLE,
  DRAWS_PER_ARM,
  PATTERN_FIXTURE,
  summarizeArmPath,
  countArmFailures,
  armIsMixed,
  type PlanDrawOutcome,
} from "@/lib/nutrition/diary-knowledge-harness";

/* ── the committed sample (size + selection method) ──────────────── */

describe("the committed measurement sample (size + selection method)", () => {
  it("is the FIXED committed sample: 6 contexts × 2 draws per arm (12 per arm), unique ids", () => {
    expect(SAMPLE.length).toBe(6);
    expect(DRAWS_PER_ARM).toBe(2);
    expect(new Set(SAMPLE.map((s) => s.id)).size).toBe(SAMPLE.length);
  });

  it("covers the three goal classes and both languages (a fixed spread, not a cherry-pick)", () => {
    const goals = SAMPLE.map((s) => s.goal);
    expect(goals.filter((g) => g === "خسارة الوزن").length).toBe(2);
    expect(goals.filter((g) => g === "بناء العضل").length).toBe(1);
    expect(goals.filter((g) => g === "الحفاظ على الوزن").length).toBe(1);
    expect(goals.filter((g) => g === "fat loss").length).toBe(1);
    expect(goals.filter((g) => g === "muscle gain").length).toBe(1);
    // 4 AR contexts + 2 EN contexts — the committed spread
    expect(SAMPLE.filter((s) => s.id.endsWith("-ar-") || /[\u0600-\u06FF]/.test(s.id) || /[\u0600-\u06FF]/.test(s.goal)).length).toBeGreaterThanOrEqual(4);
    // every context carries a real member shape (name + nutrition + fitness)
    for (const s of SAMPLE) {
      expect((s.ctx.name ?? "").length).toBeGreaterThan(0);
      expect(s.ctx.nutrition).toBeTruthy();
      expect(s.ctx.fitness).toBeTruthy();
    }
  });
});

/* ── the path separation law (the review's core fix) ─────────────── */

describe("summarizeArmPath — the path separation law", () => {
  const outcome = (o: Partial<PlanDrawOutcome>): PlanDrawOutcome => ({
    arm: "baseline",
    served: "ai",
    ok: true,
    absDriftPct: 5,
    criticals: 0,
    items: 10,
    familiarHits: 0,
    ...o,
  });

  it("summarizes the ai path from the ai draws ONLY — the local fallback's draws never contaminate it", () => {
    const outcomes: PlanDrawOutcome[] = [
      outcome({ arm: "treatment", served: "ai", absDriftPct: 4, items: 100, familiarHits: 10, criticals: 0 }),
      outcome({ arm: "treatment", served: "ai", absDriftPct: 6, items: 100, familiarHits: 30, criticals: 1 }),
      // the local fallback's draws (structurally ignore the block) —
      // must NEVER enter the ai path's summary
      outcome({ arm: "treatment", served: "local-fallback", absDriftPct: 50, items: 100, familiarHits: 90, criticals: 7 }),
      // the other arm's ai draws — must never enter either
      outcome({ arm: "baseline", served: "ai", absDriftPct: 99, items: 100, familiarHits: 99, criticals: 9 }),
      // a failed draw (no served path) — never counted as a plan
      outcome({ arm: "treatment", served: null, ok: false, absDriftPct: null, items: 0, familiarHits: 0 }),
    ];
    const ai = summarizeArmPath(outcomes, "treatment", "ai");
    expect(ai.plans).toBe(2);
    expect(ai.items).toBe(200);
    expect(ai.familiarHits).toBe(40);
    expect(ai.criticals).toBe(1);
    expect(ai.meanAbsDriftPct).toBe(5); // (4 + 6) / 2
    expect(ai.familiarSharePct).toBe(20); // 40 / 200
  });

  it("summarizes the local path separately (its own draws only, its own share)", () => {
    const outcomes: PlanDrawOutcome[] = [
      outcome({ arm: "treatment", served: "local-fallback", absDriftPct: 8, items: 50, familiarHits: 1 }),
      outcome({ arm: "treatment", served: "local-fallback", absDriftPct: 12, items: 50, familiarHits: 3 }),
      outcome({ arm: "treatment", served: "ai", absDriftPct: 1, items: 999, familiarHits: 999 }),
    ];
    const local = summarizeArmPath(outcomes, "treatment", "local-fallback");
    expect(local.plans).toBe(2);
    expect(local.items).toBe(100);
    expect(local.familiarSharePct).toBe(4); // 4 / 100 — NOT diluted by the ai path
    expect(local.meanAbsDriftPct).toBe(10);
  });

  it("answers honest nulls (never fabricated numbers) on an empty path or zero items", () => {
    const empty = summarizeArmPath([], "baseline", "ai");
    expect(empty.plans).toBe(0);
    expect(empty.items).toBe(0);
    expect(empty.meanAbsDriftPct).toBeNull();
    expect(empty.familiarSharePct).toBeNull(); // 0 items → no share, never a fabricated 0%
    // drift null on some draws → the mean rides the non-null draws only
    const partial = summarizeArmPath(
      [
        outcome({ absDriftPct: null, items: 10, familiarHits: 0 }),
        outcome({ absDriftPct: 6, items: 10, familiarHits: 0 }),
      ],
      "baseline",
      "ai",
    );
    expect(partial.plans).toBe(2);
    expect(partial.meanAbsDriftPct).toBe(6);
  });

  it("counts arm failures separately (a failed draw has no served path)", () => {
    const outcomes: PlanDrawOutcome[] = [
      outcome({ arm: "treatment", ok: false, served: null, absDriftPct: null, items: 0, familiarHits: 0 }),
      outcome({ arm: "treatment", served: "ai" }),
      outcome({ arm: "baseline", ok: false, served: null, absDriftPct: null, items: 0, familiarHits: 0 }),
    ];
    expect(countArmFailures(outcomes, "treatment")).toBe(1);
    expect(countArmFailures(outcomes, "baseline")).toBe(1);
    // the failure never entered the ai path's plan count
    expect(summarizeArmPath(outcomes, "treatment", "ai").plans).toBe(1);
  });

  it("flags a mixed arm (both paths present) — the diluted-blend warning's predicate", () => {
    const mixed: PlanDrawOutcome[] = [
      outcome({ arm: "treatment", served: "ai" }),
      outcome({ arm: "treatment", served: "local-fallback" }),
    ];
    const pure: PlanDrawOutcome[] = [
      outcome({ arm: "baseline", served: "ai" }),
      outcome({ arm: "baseline", served: "ai" }),
    ];
    expect(armIsMixed(mixed, "treatment")).toBe(true);
    expect(armIsMixed(pure, "baseline")).toBe(false);
    // an all-local arm is not "mixed" (it is the void-measurement case)
    const allLocal: PlanDrawOutcome[] = [outcome({ arm: "baseline", served: "local-fallback" })];
    expect(armIsMixed(allLocal, "baseline")).toBe(false);
  });
});

/* ── the fixture's diary signal (the F4-هـ shapes the injector reads) ── */

describe("the harness fixture carries the diary-fed signal", () => {
  it("food_frequency rows carry logs (distinct member-days) and calorie rows carry diaries", () => {
    const foods = PATTERN_FIXTURE.filter((r) => r.bucket === "food_frequency");
    expect(foods.length).toBe(6);
    for (const r of foods) {
      expect((r.payload as { logs: number }).logs).toBeGreaterThan(0);
    }
    const calories = PATTERN_FIXTURE.filter((r) => r.bucket === "calories_by_goal");
    expect(calories.length).toBe(3);
    for (const r of calories) {
      expect((r.payload as { diaries: number }).diaries).toBeGreaterThan(0);
    }
  });
});
