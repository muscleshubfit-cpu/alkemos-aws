import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  EMA_ALPHA_PER_DAY,
  WINDOW_DAYS,
  MIN_FOOD_DAYS,
  MIN_WEIGH_INS,
  MIN_SPAN_DAYS,
  PARTIAL_DAY_RATIO,
  KCAL_PER_KG,
  TDEE_MIN,
  TDEE_MAX,
  MAX_WEEKLY_SHIFT_KCAL,
  MIN_TARGET_CALORIES,
  FAT_FLOOR_SHARE,
  FIBER_G_PER_1000_KCAL,
  parseIsoDay,
  weightEntriesFromProgressRows,
  foodDaysFromLogRows,
  resolveDailyWeights,
  computeEmaTrendSeries,
  computeAdaptiveTdee,
  buildWeeklyAdjustmentProposal,
  type WeightEntry,
  type FoodDayEntry,
  type WeightTrendPoint,
  type BaselineMacros,
} from "@/lib/nutrition/adaptive-tdee";

/**
 * adaptive-tdee-f5a.test.ts — F5-أ canary (openCalory integration review
 * Wave 5 item 1 «اتجاه وزن EMA + TDEE تكيفي» — owner order 2026-12-01
 * UTC «نفّذ البند التالي غير المنفذ حسب ترتيب الخطة المعتمدة في
 * المستودع: docs/opencalory-integration-review-2026-11-28/»).
 *
 * The plan's FOUR acceptance criteria, all pinned here:
 *   (1) unit tests with every reference case — calibration / ready /
 *       limits / time gaps;
 *   (2) the honest «قيد المعايرة» state with its exact missing counters;
 *   (3) ZERO auto-application — the module writes nothing and imports
 *       nothing (structural source pins);
 *   (4) ZERO touch of fitness-math.ts (structural source pin — the
 *       general calculator is not even imported).
 */

const read = (p: string) => readFileSync(join(process.cwd(), p), "utf8");
const MODULE_SRC = "src/lib/nutrition/adaptive-tdee.ts";

/** Day helper: YYYY-MM-DD + n days (UTC arithmetic, like the engine). */
function day(iso: string, offsetDays = 0): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + offsetDays)).toISOString().slice(0, 10);
}

/** n daily weigh-ins ending on endDay, linear weight from w0 to w1. */
function dailyWeights(
  endDay: string,
  n: number,
  flatKg: number,
): WeightEntry[] {
  return Array.from({ length: n }, (_, i) => ({
    date: day(endDay, -(n - 1 - i)),
    scaleKg: flatKg,
  }));
}

/** n food days ending on endDay at a fixed calorie level. */
function foodDaysAt(
  endDay: string,
  n: number,
  kcal: number,
): FoodDayEntry[] {
  return Array.from({ length: n }, (_, i) => ({
    date: day(endDay, -i),
    calories: kcal,
  }));
}

/** The feasible accessor: throws when the outcome is a refusal. */
function propose(
  input: Parameters<typeof buildWeeklyAdjustmentProposal>[0],
) {
  const outcome = buildWeeklyAdjustmentProposal(input);
  if (outcome.status !== "feasible") {
    throw new Error(`expected a feasible proposal, got ${JSON.stringify(outcome)}`);
  }
  return outcome.proposal;
}

const TODAY = "2026-12-01";

describe("F5-أ — the documented constants (canary-pinned)", () => {
  it("carries the reference algorithm's constants verbatim", () => {
    expect(EMA_ALPHA_PER_DAY).toBe(0.1);
    expect(WINDOW_DAYS).toBe(21);
    expect(MIN_FOOD_DAYS).toBe(10);
    expect(MIN_WEIGH_INS).toBe(4);
    expect(MIN_SPAN_DAYS).toBe(10);
    expect(PARTIAL_DAY_RATIO).toBe(0.4);
    expect(KCAL_PER_KG).toBe(7700);
    expect(TDEE_MIN).toBe(1000);
    expect(TDEE_MAX).toBe(6000);
    expect(MAX_WEEKLY_SHIFT_KCAL).toBe(200);
    expect(MIN_TARGET_CALORIES).toBe(500);
    expect(FAT_FLOOR_SHARE).toBe(0.2);
    expect(FIBER_G_PER_1000_KCAL).toBe(14);
  });
});

describe("F5-أ review round R1 — parseIsoDay refuses calendar-impossible days", () => {
  it("accepts real calendar days — leap years included — with exact epochs", () => {
    for (const d of ["2026-12-01", "2024-02-29", "2028-02-29", "2000-02-29"]) {
      const t = parseIsoDay(d);
      expect(t).not.toBeNull();
      expect(new Date(t as number).toISOString().slice(0, 10)).toBe(d);
    }
    expect(parseIsoDay("2026-12-01")).toBe(Date.UTC(2026, 11, 1));
  });

  it("refuses Feb 29 on non-leap years — the 4/100/400 century law", () => {
    // Years divisible by 4 but by 100 and not 400 are NOT leap years.
    const refused = ["2027-02-29", "2026-02-29", "2023-02-29", "1900-02-29", "2100-02-29"]
      .filter((d) => parseIsoDay(d) !== null);
    expect(refused).toEqual([]);
    expect(parseIsoDay("2000-02-29")).not.toBeNull(); // ÷400 → leap
    expect(parseIsoDay("2024-02-29")).not.toBeNull(); // ÷4, not ÷100
  });

  it("refuses impossible months and days", () => {
    const refused = [
      "2026-13-01", // month 13
      "2026-00-10", // month 0
      "2026-01-00", // day 0
      "2026-01-32", // day 32
      "2026-12-32",
      "2026-02-30", // February overflow
      "2026-02-31",
      "2026-04-31", // 30-day months
      "2026-06-31",
      "2026-09-31",
      "2026-11-31",
      "2026-00-00",
    ].filter((d) => parseIsoDay(d) !== null);
    expect(refused).toEqual([]);
    // the REAL month-edges still pass:
    expect(parseIsoDay("2026-04-30")).not.toBeNull();
    expect(parseIsoDay("2026-02-28")).not.toBeNull();
  });

  it("keeps the strict shape law (anything but a real YYYY-MM-DD is null)", () => {
    const refused = [
      "2026-1-01",
      "26-12-01",
      "2026/12/01",
      "2026-12-1",
      "2026-12-01T00:00:00Z",
      "2026-12-01 ",
      " 2026-12-01",
      "2026-12-01\n",
      "",
      "not-a-date",
    ].filter((d) => parseIsoDay(d) !== null);
    expect(refused).toEqual([]);
  });

  it("refuses years 0000-0099 (the Date.UTC 1900+year quirk)", () => {
    // Date.UTC(50, …) means 1950 — a miscomputed epoch is worse than a
    // rejection, so those years are refused by the round-trip guard.
    const refused = ["0000-01-01", "0050-06-15", "0099-12-31"].filter(
      (d) => parseIsoDay(d) !== null,
    );
    expect(refused).toEqual([]);
    expect(parseIsoDay("0100-01-01")).not.toBeNull(); // the quirk's boundary
  });

  it("the feeds drop impossible-day rows honestly (no silent normalization)", () => {
    expect(
      weightEntriesFromProgressRows([
        { id: "x", weight: 80, created_at: "2027-02-29T08:00:00Z" },
        { id: "y", weight: 81, created_at: "2027-02-29T23:30:00+03:00" },
      ]),
    ).toEqual([]);
    expect(
      foodDaysFromLogRows([{ log_date: "2027-02-29", calories: 1500 }]),
    ).toEqual([]);
    expect(
      foodDaysFromLogRows([{ log_date: "2028-02-29", calories: 1500 }]),
    ).toEqual([{ date: "2028-02-29", calories: 1500 }]);
    expect(
      resolveDailyWeights([
        { date: "2027-02-29", scaleKg: 80 },
        { date: "2024-02-29", scaleKg: 79 },
      ]),
    ).toEqual([{ date: "2024-02-29", scaleKg: 79, trendKg: 79 }]);
  });

  it("an impossible today falls back to the last weigh-in day (the unparseable law)", () => {
    const r = computeAdaptiveTdee({
      weights: dailyWeights("2026-11-20", 20, 80),
      foodDays: [{ date: "2026-11-20", calories: 2000 }],
      targetCalories: 2500,
      today: "2027-02-29", // calendar-impossible → unparseable
    });
    expect(r.avgCalories).toBe(2000);
    expect(r.loggedFoodDays).toBe(1);
  });
});

describe("F5-أ — row feeds (the two Alkemos tables, pure adapters)", () => {
  it("maps progress_entries rows to weigh-in days by the UTC law", () => {
    const entries = weightEntriesFromProgressRows([
      { id: "e1", weight: 80, created_at: "2026-11-15T22:30:00Z" },
      { id: "e2", weight: 80.4, created_at: "2026-11-15T23:30:00+03:00" },
      // 01:30 local (+05:00) is still 2026-11-15 in UTC — the UTC day wins.
      { id: "e3", weight: 79.6, created_at: "2026-11-16T01:30:00+05:00" },
      { id: "e4", weight: 79, created_at: "2026-11-17" },
    ]);
    expect(entries.map((e) => [e.date, e.scaleKg, e.entryId])).toEqual([
      ["2026-11-15", 80, "e1"],
      ["2026-11-15", 80.4, "e2"],
      ["2026-11-15", 79.6, "e3"],
      ["2026-11-17", 79, "e4"],
    ]);
  });

  it("drops progress rows without a usable weight or timestamp", () => {
    expect(
      weightEntriesFromProgressRows([
        { id: "x", weight: null, created_at: "2026-11-15T22:30:00Z" },
        { id: "x", weight: 0, created_at: "2026-11-15T22:30:00Z" },
        { id: "x", weight: -3, created_at: "2026-11-15T22:30:00Z" },
        { id: "x", weight: Number.NaN, created_at: "2026-11-15T22:30:00Z" },
        { id: "x", weight: 80, created_at: "garbage" },
      ]),
    ).toEqual([]);
  });

  it("sums food_logs calories per diary day, ascending, dropping junk", () => {
    const days = foodDaysFromLogRows([
      { log_date: "2026-11-20", calories: 900 },
      { log_date: "2026-11-20", calories: 610 },
      { log_date: "2026-11-19", calories: 1500 },
      { log_date: "not-a-date", calories: 500 },
      { log_date: "2026-11-19", calories: null },
    ]);
    expect(days).toEqual([
      { date: "2026-11-19", calories: 1500 },
      { date: "2026-11-20", calories: 1510 },
    ]);
  });
});

describe("F5-أ — daily weight resolution (the reference's same-day law)", () => {
  it("keeps ONE point per day — the LATEST-created weigh-in wins", () => {
    const points = resolveDailyWeights([
      { date: "2026-11-11", scaleKg: 80, createdAtMs: 1_000 },
      { date: "2026-11-11", scaleKg: 80.6, createdAtMs: 2_000 },
      { date: "2026-11-12", scaleKg: 80.2, createdAtMs: 3_000 },
    ]);
    expect(points.map((p) => p.date)).toEqual(["2026-11-11", "2026-11-12"]);
    expect(points[0].scaleKg).toBe(80.6);
    expect(points[0].trendKg).toBe(80.6); // seeded at scale
    expect(points[1].scaleKg).toBe(80.2);
  });

  it("with equal creation stamps the later row wins; junk rows are dropped", () => {
    const points = resolveDailyWeights([
      { date: "2026-11-11", scaleKg: 80, createdAtMs: 5 },
      { date: "2026-11-11", scaleKg: 81, createdAtMs: 5 },
      { date: "bad/date", scaleKg: 80 },
      { date: "2026-11-12", scaleKg: 0 },
    ]);
    expect(points).toEqual([
      { date: "2026-11-11", scaleKg: 81, trendKg: 81 },
    ]);
  });
});

describe("F5-أ — the time-adjusted EMA trend (reference equation)", () => {
  it("seeds the first point's trend at its scale value", () => {
    const [p] = computeEmaTrendSeries([
      { date: "2026-11-01", scaleKg: 80, trendKg: 80 },
    ]);
    expect(p.trendKg).toBe(80);
  });

  it("one-day step: αeff = 0.1 → trend = 0.9·w1 + 0.1·w2", () => {
    const pts = computeEmaTrendSeries([
      { date: "2026-11-01", scaleKg: 80, trendKg: 80 },
      { date: "2026-11-02", scaleKg: 82, trendKg: 82 },
    ]);
    expect(pts[1].trendKg).toBeCloseTo(80 + 0.1 * (82 - 80), 12);
    expect(pts[1].trendKg).toBeCloseTo(0.9 * 80 + 0.1 * 82, 12);
  });

  it("a 3-day gap weighs MORE: αeff = 1 − 0.9³ = 0.271", () => {
    const pts = computeEmaTrendSeries([
      { date: "2026-11-01", scaleKg: 80, trendKg: 80 },
      { date: "2026-11-04", scaleKg: 84, trendKg: 84 }, // gap = 3
    ]);
    const alphaEff = 1 - Math.pow(1 - EMA_ALPHA_PER_DAY, 3);
    expect(alphaEff).toBeCloseTo(0.271, 12);
    expect(pts[1].trendKg).toBeCloseTo(80 + alphaEff * 4, 12);
    // …strictly closer to the new weight than the 1-day step would be:
    expect(pts[1].trendKg).toBeGreaterThan(80.4);
  });

  it("same-day points still move the trend by one α step (gap ≥ 1)", () => {
    const pts = computeEmaTrendSeries([
      { date: "2026-11-01", scaleKg: 80, trendKg: 80 },
      { date: "2026-11-01", scaleKg: 83, trendKg: 83 },
    ]);
    expect(pts[1].trendKg).toBeCloseTo(80.3, 12);
  });
});

describe("F5-أ — the honest calibrating state (acceptance 2)", () => {
  it("empty feeds → calibrating with every counter at zero and no TDEE", () => {
    const r = computeAdaptiveTdee({
      weights: [],
      foodDays: [],
      targetCalories: 2500,
      today: TODAY,
    });
    expect(r.status).toBe("calibrating");
    expect(r.loggedFoodDays).toBe(0);
    expect(r.weighInDays).toBe(0);
    expect(r.spanDays).toBe(0);
    expect(r.observedTdee).toBeNull();
    expect(r.weeklyRateKg).toBeNull();
    expect(r.avgCalories).toBeNull();
    expect(r.latestScaleKg).toBeNull();
    expect(r.latestTrendKg).toBeNull();
    expect(r.weightSeries).toEqual([]);
    expect(r.tdeeSeries).toEqual([]);
  });

  it("9 food days (one short of the bar) → calibrating, counter says 9/10", () => {
    const r = computeAdaptiveTdee({
      weights: dailyWeights(TODAY, 21, 80),
      foodDays: foodDaysAt(TODAY, 9, 2000),
      targetCalories: 2500,
      today: TODAY,
    });
    expect(r.status).toBe("calibrating");
    expect(r.loggedFoodDays).toBe(9);
    expect(r.requiredFoodDays).toBe(10);
    expect(r.weighInDays).toBe(21);
    expect(r.spanDays).toBe(20);
    expect(r.observedTdee).toBeNull();
  });

  it("3 weigh-ins → calibrating, counter says 3/4", () => {
    const r = computeAdaptiveTdee({
      weights: [
        { date: day(TODAY, -20), scaleKg: 80 },
        { date: day(TODAY, -15), scaleKg: 80 },
        { date: day(TODAY, -10), scaleKg: 80 },
      ],
      foodDays: foodDaysAt(TODAY, 15, 2000),
      targetCalories: 2500,
      today: TODAY,
    });
    expect(r.status).toBe("calibrating");
    expect(r.weighInDays).toBe(3);
    expect(r.requiredWeighInDays).toBe(4);
    expect(r.spanDays).toBe(10);
    expect(r.loggedFoodDays).toBe(15);
  });

  it("span of 9 days → calibrating, counter says 9/10", () => {
    const r = computeAdaptiveTdee({
      // ten daily weigh-ins → span exactly 9 (< 10)
      weights: dailyWeights(TODAY, 10, 80),
      foodDays: foodDaysAt(TODAY, 10, 2000),
      targetCalories: 2500,
      today: TODAY,
    });
    expect(r.status).toBe("calibrating");
    expect(r.spanDays).toBe(9);
    expect(r.requiredSpanDays).toBe(10);
    expect(r.weighInDays).toBe(10);
    expect(r.loggedFoodDays).toBe(10);
  });
});

describe("F5-أ — the ready state and the observed-TDEE equation", () => {
  it("flat weight at steady intake → observed TDEE = the intake itself", () => {
    const r = computeAdaptiveTdee({
      weights: dailyWeights(TODAY, 21, 80),
      foodDays: foodDaysAt(TODAY, 15, 2500),
      targetCalories: 2500,
      today: TODAY,
    });
    expect(r.status).toBe("ready");
    expect(r.observedTdee).toBe(2500); // Δtrend = 0 → TDEE = avg − 0
    expect(r.weeklyRateKg).toBe(0);
    expect(r.avgCalories).toBe(2500);
    expect(r.latestScaleKg).toBe(80);
    expect(r.latestTrendKg).toBe(80);
  });

  it("declining trend → observed = avg − (Δtrend/span)·7700 (verified from the engine's own series)", () => {
    // 21 daily weigh-ins ramping 80 → 76 kg (−0.2/day, 20-day span).
    const ramp: WeightEntry[] = Array.from({ length: 21 }, (_, i) => ({
      date: day(TODAY, -(20 - i)),
      scaleKg: 80 - 0.2 * i,
    }));
    const r = computeAdaptiveTdee({
      weights: ramp,
      foodDays: foodDaysAt(TODAY, 15, 2000),
      targetCalories: 2500,
      today: TODAY,
    });
    expect(r.status).toBe("ready");
    const series: WeightTrendPoint[] = r.weightSeries;
    const deltaTrend =
      series[series.length - 1].trendKg - series[0].trendKg;
    const span = 20;
    // The equation under test, re-derived from the returned series:
    const expectedObserved = 2000 - (deltaTrend / span) * KCAL_PER_KG;
    expect(r.observedTdee).toBeCloseTo(expectedObserved, 9);
    expect(r.weeklyRateKg).toBeCloseTo((deltaTrend / span) * 7, 9);
    // Losing weight at maintenance-labeled intake ⇒ real burn is HIGHER
    // than the logged intake — the direction the card will explain.
    expect(r.observedTdee).toBeGreaterThan(2000);
    expect(r.weeklyRateKg).toBeLessThan(0);
  });

  it("echoes the caller's mifflin estimate; null when not provided", () => {
    const base = {
      weights: dailyWeights(TODAY, 21, 80),
      foodDays: foodDaysAt(TODAY, 15, 2500),
      targetCalories: 2500,
      today: TODAY,
    };
    expect(
      computeAdaptiveTdee({ ...base, mifflinTdeeEstimate: 2650 })
        .mifflinTdeeEstimate,
    ).toBe(2650);
    expect(computeAdaptiveTdee(base).mifflinTdeeEstimate).toBeNull();
  });

  it("determinism: same feeds → byte-identical result", () => {
    const input = {
      weights: dailyWeights(TODAY, 21, 80),
      foodDays: foodDaysAt(TODAY, 15, 2500),
      targetCalories: 2500,
      today: TODAY,
    };
    expect(JSON.stringify(computeAdaptiveTdee(input))).toBe(
      JSON.stringify(computeAdaptiveTdee(input)),
    );
  });

  it("an unparseable today falls back to the last weigh-in day", () => {
    // Window then ends 2026-11-20 — a food day AFTER it never counts.
    const r = computeAdaptiveTdee({
      weights: dailyWeights("2026-11-20", 20, 80),
      foodDays: [
        { date: "2026-11-20", calories: 2000 },
        { date: "2026-11-21", calories: 3000 }, // after the window end
      ],
      targetCalories: 2500,
      today: "not-a-date",
    });
    expect(r.avgCalories).toBe(2000);
    expect(r.loggedFoodDays).toBe(1);
  });
});

describe("F5-أ — the partial-day bar (40% of the day's target)", () => {
  it("a day below the bar is not counted; at/above it counts with FULL calories", () => {
    const r = computeAdaptiveTdee({
      weights: dailyWeights(TODAY, 21, 80),
      foodDays: [
        // target 2500 → bar 1000
        { date: day(TODAY, -1), calories: 999 }, // just below → dropped
        { date: day(TODAY, -2), calories: 1000 }, // exactly at → kept
        { date: day(TODAY, -3), calories: 1500 }, // above → kept
        { date: day(TODAY, -4), calories: 500 }, // below → dropped
      ],
      targetCalories: 2500,
      today: TODAY,
    });
    expect(r.loggedFoodDays).toBe(2);
    expect(r.avgCalories).toBe(1250); // (1000 + 1500) / 2 — full values
  });

  it("a food day OUTSIDE the 21-day window never counts (boundary)", () => {
    const r = computeAdaptiveTdee({
      weights: dailyWeights(TODAY, 21, 80),
      foodDays: [
        { date: day(TODAY, -20), calories: 2500 }, // window's first day — IN
        { date: day(TODAY, -21), calories: 2500 }, // one day older — OUT
      ],
      targetCalories: 2500,
      today: TODAY,
    });
    expect(r.loggedFoodDays).toBe(1);
  });

  it("weigh-ins outside the window never count toward weigh-in days", () => {
    const r = computeAdaptiveTdee({
      weights: [
        ...dailyWeights(TODAY, 4, 80), // 4 in-window days
        { date: day(TODAY, -30), scaleKg: 80 }, // far outside
      ],
      foodDays: foodDaysAt(TODAY, 15, 2500),
      targetCalories: 2500,
      today: TODAY,
    });
    expect(r.weighInDays).toBe(4);
  });
});

describe("F5-أ — the observed-TDEE clamps (1000–6000)", () => {
  it("upper clamp: intake above 6000 with flat trend clamps to 6000", () => {
    const r = computeAdaptiveTdee({
      weights: dailyWeights(TODAY, 21, 80),
      foodDays: foodDaysAt(TODAY, 15, 9000),
      targetCalories: 2500,
      today: TODAY,
    });
    expect(r.status).toBe("ready");
    expect(r.observedTdee).toBe(TDEE_MAX); // 9000 → 6000
    expect(r.weeklyRateKg).toBe(0);
  });

  it("lower clamp: very low intake with flat trend clamps to 1000", () => {
    const r = computeAdaptiveTdee({
      weights: dailyWeights(TODAY, 21, 80),
      foodDays: foodDaysAt(TODAY, 15, 500),
      targetCalories: 1000, // bar 400 → the 500-kcal days all count
      today: TODAY,
    });
    expect(r.status).toBe("ready");
    expect(r.observedTdee).toBe(TDEE_MIN); // 500 → 1000
  });

  it("a losing streak at low intake stays above the floor (slope term)", () => {
    // 80 → 76 kg over the window at 1500 kcal/day: the −slope·7700 term
    // pushes the estimate ABOVE the intake — the clamp is not needed.
    const ramp: WeightEntry[] = Array.from({ length: 21 }, (_, i) => ({
      date: day(TODAY, -(20 - i)),
      scaleKg: 80 - 0.2 * i,
    }));
    const r = computeAdaptiveTdee({
      weights: ramp,
      foodDays: foodDaysAt(TODAY, 15, 1500),
      targetCalories: 2000,
      today: TODAY,
    });
    expect(r.status).toBe("ready");
    expect(r.observedTdee).toBeGreaterThan(1500);
  });
});

describe("F5-أ — the historical TDEE series (ready windows only)", () => {
  it("keeps only ready windows, ascending, with the flat-trend TDEE", () => {
    const r = computeAdaptiveTdee({
      weights: dailyWeights(TODAY, 30, 80),
      foodDays: foodDaysAt(TODAY, 25, 2500),
      targetCalories: 2500,
      today: TODAY,
    });
    // Early windows (a lone weigh-in at the history's start) cannot be
    // ready — they are honestly filtered out:
    expect(r.tdeeSeries.length).toBeLessThan(r.weightSeries.length);
    expect(r.tdeeSeries.length).toBeGreaterThan(0);
    const dates = r.tdeeSeries.map((p) => p.date);
    expect([...dates].sort()).toEqual(dates);
    for (const p of r.tdeeSeries) {
      expect(p.observedTdee).toBe(2500);
      expect(p.avgCalories).toBe(2500);
    }
  });
});

describe("F5-أ — the weekly adjustment proposal (recommendation ONLY)", () => {
  const readyResult = computeAdaptiveTdee({
    weights: dailyWeights(TODAY, 21, 80),
    foodDays: foodDaysAt(TODAY, 15, 2500),
    targetCalories: 2500,
    today: TODAY,
  });
  const baseline: BaselineMacros = {
    calories: 2500,
    proteinG: 150,
    carbsG: 250,
    fatG: 69,
    fiberG: 35,
  };

  it("refuses with the reason on a calibrating result — no proposal on incomplete data", () => {
    const calibrating = computeAdaptiveTdee({
      weights: dailyWeights(TODAY, 5, 80),
      foodDays: foodDaysAt(TODAY, 5, 2000),
      targetCalories: 2500,
      today: TODAY,
    });
    expect(calibrating.status).toBe("calibrating");
    expect(
      buildWeeklyAdjustmentProposal({ result: calibrating, baseline }),
    ).toEqual({ status: "infeasible", reason: "result-not-ready" });
  });

  it("observed above baseline → +200 kcal cap, protein pinned, carbs absorb", () => {
    const up = computeAdaptiveTdee({
      weights: dailyWeights(TODAY, 21, 80),
      foodDays: foodDaysAt(TODAY, 15, 3200),
      targetCalories: 3200,
      today: TODAY,
    });
    expect(up.observedTdee).toBe(3200);
    const p = propose({ result: up, baseline });
    expect(p.proposedCalories).toBe(2700); // 2500 + 200 cap
    expect(p.deltaCalories).toBe(200);
    expect(p.liftedForFeasibility).toBe(false); // the derived level fits as-is
    expect(p.proposedMacros.proteinG).toBe(150); // pinned — never scaled
    // fat floor = ceil(2700/45) = 60; scaled = round(69·2700/2500) = 75 →
    // aligned to 76 (≡ 2700 mod 4 — only fat's 9 kcal/g closes the residue):
    expect(p.proposedMacros.fatG).toBe(76);
    // carbs absorb the EXACT remainder: (2700 − 600 − 684)/4 = 354 →
    // 600 + 684 + 1416 = 2700 — the announced number, exactly.
    expect(p.proposedMacros.carbsG).toBe(354);
    // fiber: 2700/1000 · 14 = 37.8 → 38
    expect(p.proposedMacros.fiberG).toBe(38);
    expect(p.observedTdee).toBe(3200);
    expect(p.currentBaselineCalories).toBe(2500);
  });

  it("observed below baseline → −200 kcal cap with the same laws", () => {
    const down = computeAdaptiveTdee({
      weights: dailyWeights(TODAY, 21, 80),
      foodDays: foodDaysAt(TODAY, 15, 1800),
      targetCalories: 1800,
      today: TODAY,
    });
    const p = propose({ result: down, baseline });
    expect(p.proposedCalories).toBe(2300); // 2500 − 200 cap
    expect(p.deltaCalories).toBe(-200);
    expect(p.proposedMacros.proteinG).toBe(150);
    // floor = ceil(2300/45) = 52; scaled = round(69·2300/2500) = 63 →
    // aligned to 64 (≡ 2300 mod 4): 576 kcal
    expect(p.proposedMacros.fatG).toBe(64);
    // (2300 − 600 − 576)/4 = 281 → 600 + 576 + 1124 = 2300 exactly
    expect(p.proposedMacros.carbsG).toBe(281);
    expect(p.proposedMacros.fiberG).toBe(32);
  });

  it("rounds the target to the nearest 10 kcal before clamping", () => {
    const odd = computeAdaptiveTdee({
      weights: dailyWeights(TODAY, 21, 80),
      foodDays: foodDaysAt(TODAY, 15, 3157),
      targetCalories: 3157,
      today: TODAY,
    });
    const p = propose({
      result: odd,
      baseline: { ...baseline, calories: 3150 },
    });
    // target = roundTo10(3157) = 3160, inside [2950, 3350]
    expect(p.proposedCalories).toBe(3160);
    expect(p.deltaCalories).toBe(10);
  });

  it("folds the goal delta into the target before the ±200 clamp", () => {
    const p = propose({
      result: readyResult,
      baseline,
      goalDeltaKcal: -500,
    });
    // target = roundTo10(2500 − 500) = 2000 → clamped to 2300
    expect(p.proposedCalories).toBe(2300);
    expect(p.deltaCalories).toBe(-200);
  });

  it("the fat FLOOR wins when the scaled fat would underfeed it", () => {
    const down = computeAdaptiveTdee({
      weights: dailyWeights(TODAY, 21, 80),
      foodDays: foodDaysAt(TODAY, 15, 1800),
      targetCalories: 1800,
      today: TODAY,
    });
    const p = propose({
      result: down,
      baseline: { ...baseline, fatG: 40 }, // 14% of calories only
    });
    // floor = ceil(2300/45) = 52 (a TRUE ≥20% share: 468 kcal); scaled
    // = round(40·2300/2500) = 37 loses — and fat 52 ≡ 2300 mod 4 as-is.
    expect(p.proposedMacros.fatG).toBe(52);
    expect(p.proposedMacros.fatG * 45).toBeGreaterThanOrEqual(2300); // ≥20%
  });

  it("never proposes below the 500 kcal floor — and its macros now sum exactly (the discovered conflict)", () => {
    const low = computeAdaptiveTdee({
      weights: dailyWeights(TODAY, 21, 80),
      foodDays: foodDaysAt(TODAY, 15, 300),
      targetCalories: 600, // bar 240 → the days count
      today: TODAY,
    });
    // observed is floor-clamped to 1000; with a −700 goal delta the
    // target lands at 300 → the ±200 clamp holds 400 → the 500 floor wins.
    const p = propose({
      result: low,
      baseline: { calories: 600, proteinG: 90, carbsG: 70, fatG: 20 },
      goalDeltaKcal: -700,
    });
    expect(p.proposedCalories).toBe(500);
    expect(p.deltaCalories).toBe(-100);
    expect(p.liftedForFeasibility).toBe(false);
    // The OLD bug: protein 90 (360) + scaled fat 17 (153) + carbs clamped
    // at 0 = a 513-kcal sum announced as 500. Now: the scaled fat cannot
    // fit the 140-kcal room, so fat falls to its TRUE floor
    // ceil(500/45) = 12 g (108 kcal — a real ≥20% share) and carbs close
    // the remainder exactly: (500 − 360 − 108)/4 = 8 g. Sum = 500. Exact.
    expect(p.proposedMacros).toEqual({
      calories: 500,
      proteinG: 90, // still pinned
      carbsG: 8,
      fatG: 12,
      fiberG: 7,
    });
    expect(p.proposedMacros.calories).toBe(
      p.proposedMacros.proteinG * 4 +
        p.proposedMacros.carbsG * 4 +
        p.proposedMacros.fatG * 9,
    );
  });

  it("a matched baseline proposes identity (delta 0) — pure value", () => {
    const p = propose({ result: readyResult, baseline });
    expect(p.proposedCalories).toBe(2500);
    expect(p.deltaCalories).toBe(0);
    expect(p.proposedMacros.proteinG).toBe(150);
    // scaled = round(69·1) = 69 → aligned DOWN to 68 (≡ 2500 mod 4, the
    // nearest aligned value); floor 56 loses. 612 kcal of fat.
    expect(p.proposedMacros.fatG).toBe(68);
    // carbs absorb the exact remainder: (2500 − 600 − 612)/4 = 322 →
    // 600 + 612 + 1288 = 2500 exactly.
    expect(p.proposedMacros.carbsG).toBe(322);
    expect(p.proposedMacros.fiberG).toBe(35);
  });

  it("is a PURE value — inputs are never mutated (acceptance 3)", () => {
    const snapshot = JSON.stringify({ readyResult, baseline });
    buildWeeklyAdjustmentProposal({ result: readyResult, baseline });
    expect(JSON.stringify({ readyResult, baseline })).toBe(snapshot);
  });

  it("rejects an unusable baseline with the reason — never a guessed proposal", () => {
    expect(
      buildWeeklyAdjustmentProposal({
        result: readyResult,
        baseline: { ...baseline, calories: Number.NaN },
      }),
    ).toEqual({ status: "infeasible", reason: "baseline-unusable" });
    expect(
      buildWeeklyAdjustmentProposal({
        result: readyResult,
        baseline: { ...baseline, calories: 0 },
      }),
    ).toEqual({ status: "infeasible", reason: "baseline-unusable" });
    // non-finite macros are refused too — never invented:
    expect(
      buildWeeklyAdjustmentProposal({
        result: readyResult,
        baseline: { ...baseline, proteinG: Number.NaN },
      }),
    ).toEqual({ status: "infeasible", reason: "baseline-unusable" });
    expect(
      buildWeeklyAdjustmentProposal({
        result: readyResult,
        baseline: { ...baseline, fatG: Number.NaN },
      }),
    ).toEqual({ status: "infeasible", reason: "baseline-unusable" });
  });
});

describe("F5-أ review round R2 — announced calories == the macros sum, exactly", () => {
  const makeReady = (kcal: number, target: number) =>
    computeAdaptiveTdee({
      weights: dailyWeights(TODAY, 21, 80),
      foodDays: foodDaysAt(TODAY, 15, kcal),
      targetCalories: target,
      today: TODAY,
    });

  it("every feasible proposal: calories === 4·protein + 4·carbs + 9·fat, all laws held", () => {
    const baselines: BaselineMacros[] = [
      { calories: 2500, proteinG: 150, carbsG: 250, fatG: 69, fiberG: 35 },
      { calories: 2500, proteinG: 120, carbsG: 280, fatG: 69 },
      { calories: 1800, proteinG: 200, carbsG: 150, fatG: 60 },
      { calories: 1600, proteinG: 170, carbsG: 140, fatG: 53 },
      { calories: 3100, proteinG: 210, carbsG: 330, fatG: 86 },
      { calories: 2200, proteinG: 195, carbsG: 180, fatG: 61 },
    ];
    for (const b of baselines) {
      const result = makeReady(b.calories, b.calories);
      expect(result.status).toBe("ready");
      const outcome = buildWeeklyAdjustmentProposal({ result, baseline: b });
      if (outcome.status !== "feasible") {
        throw new Error(
          `expected feasible for baseline ${JSON.stringify(b)}, got ${JSON.stringify(outcome)}`,
        );
      }
      const p = outcome.proposal;
      const m = p.proposedMacros;
      // THE review-round invariant — the announced calories equal the
      // macros' own sum, exactly, in every scenario:
      expect(m.calories).toBe(m.proteinG * 4 + m.carbsG * 4 + m.fatG * 9);
      // the documented limits hold on the ANNOUNCED number:
      expect(Math.abs(p.deltaCalories)).toBeLessThanOrEqual(MAX_WEEKLY_SHIFT_KCAL);
      expect(m.calories).toBeGreaterThanOrEqual(MIN_TARGET_CALORIES);
      // protein pinned; the fat floor as a true share (45·f ≥ C ⟺ 9f ≥ 0.2C,
      // integer-exact — no float rounding);
      expect(m.proteinG).toBe(Math.round(b.proteinG));
      expect(m.fatG * 45).toBeGreaterThanOrEqual(m.calories);
      // integer grams only — never fractional inventions:
      expect(Number.isInteger(m.carbsG)).toBe(true);
      expect(Number.isInteger(m.fatG)).toBe(true);
      expect(Number.isInteger(m.fiberG)).toBe(true);
    }
  });

  it("lifts the level for feasibility when the pinned protein cannot fit — flagged, capped", () => {
    const result = makeReady(1300, 1300);
    // propose() itself throws (with the refusal JSON) unless feasible —
    // the narrowing the battery above uses explicitly.
    const p = propose({
      result,
      baseline: { calories: 1300, proteinG: 280, carbsG: 30, fatG: 40 },
    });
    // Desired = 1300 (the observed TDEE itself), but pinned protein
    // 280 g (1120 kcal) + the fat floor leave no room at 1300 → the
    // engine climbs in 10-kcal steps to the SMALLEST feasible level
    // (1420: fat 32 g at its floor + carbs 3 g — sum exact) and never
    // past the 1500 cap (1300 + 200).
    expect(p.proposedCalories).toBe(1420);
    expect(p.deltaCalories).toBe(120);
    expect(p.liftedForFeasibility).toBe(true);
    expect(p.proposedMacros.proteinG).toBe(280); // still pinned
    expect(p.proposedMacros.fatG).toBe(32); // ceil(1420/45) = 32, aligned
    expect(p.proposedMacros.carbsG).toBe(3);
    expect(p.proposedMacros.calories).toBe(1120 + 288 + 12);
  });

  it("refuses honestly when even the ±200 cap cannot hold the pinned protein + fat floor", () => {
    const result = makeReady(1300, 1300);
    const outcome = buildWeeklyAdjustmentProposal({
      result,
      baseline: { calories: 1300, proteinG: 300, carbsG: 20, fatG: 40 },
    });
    // Protein 300 g = 1200 kcal; the fat floor at the 1500 cap is
    // 9 × ceil(1500/45) = 306 kcal → the macros need ≥ 1506 > the cap.
    // No invented values, no broken limits — the refusal carries the
    // blocking arithmetic for F5-ب's card.
    expect(outcome).toEqual({
      status: "infeasible",
      reason: "constraints-infeasible",
      capCalories: 1500,
      pinnedProteinKcal: 1200,
      fatFloorKcalAtCap: 306,
      minimumMacrosKcal: 1506,
    });
  });

  it("refuses when the 500 floor and the ±200 cap leave an empty window", () => {
    const result = makeReady(2500, 2500);
    const outcome = buildWeeklyAdjustmentProposal({
      result,
      baseline: { calories: 250, proteinG: 30, carbsG: 20, fatG: 8 },
    });
    // baseline 250 + 200 = 450 < the 500 floor — neither law may be
    // broken, so the window is honestly empty.
    expect(outcome).toEqual({
      status: "infeasible",
      reason: "floor-cap-conflict",
      capCalories: 450,
      pinnedProteinKcal: 120,
      fatFloorKcalAtCap: 90,
      minimumMacrosKcal: 210,
    });
  });

  it("determinism: the outcome union is byte-identical across runs", () => {
    const input = () => ({
      result: makeReady(1300, 1300),
      baseline: { calories: 1300, proteinG: 280, carbsG: 30, fatG: 40 } as BaselineMacros,
    });
    expect(JSON.stringify(buildWeeklyAdjustmentProposal(input()))).toBe(
      JSON.stringify(buildWeeklyAdjustmentProposal(input())),
    );
  });

  it("purity: the refusal path never mutates its inputs either", () => {
    const result = makeReady(1300, 1300);
    const baseline: BaselineMacros = {
      calories: 1300,
      proteinG: 300,
      carbsG: 20,
      fatG: 40,
    };
    const snapshot = JSON.stringify({ result, baseline });
    buildWeeklyAdjustmentProposal({ result, baseline });
    expect(JSON.stringify({ result, baseline })).toBe(snapshot);
  });
});

describe("F5-أ — structural purity pins (acceptances 3 and 4)", () => {
  const src = read(MODULE_SRC);

  it("the engine imports NOTHING — pure, client-safe, side-effect-free", () => {
    // Real import statements start a line — there are none, so the
    // module cannot even reach Supabase, the network, or any other
    // module by construction.
    expect(src).not.toMatch(/^\s*import\b/m);
    expect(src).not.toMatch(/\brequire\s*\(/);
  });

  it("references no module import path — Supabase and fitness-math stay untouched", () => {
    // acceptance 4: fitness-math.ts is never imported (and no other
    // module is either — the zero-dependency law, weight-summary style).
    expect(src).not.toMatch(/@\/lib\//);
  });

  it("never re-declares the Mifflin formula (fitness-math stays the single source)", () => {
    expect(src).not.toMatch(/6\.25\s*\*/);
    expect(src).not.toMatch(/10\s*\*\s*\w+\s*\+/);
  });

  it("fitness-math.ts keeps its own laws (the general calculator's byte law)", () => {
    const math = read("src/lib/fitness-math.ts");
    expect(math).toMatch(/calculateCalorieTargets/);
    expect(math).toMatch(/ACTIVITY_FACTORS/);
  });
});
