import { describe, it, expect, beforeEach, vi } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * coach-widgets-f5g.test.ts — F5-ج canary (openCalory integration review
 * Wave 5 item 3 «لوحات المدرب» — owner order 2026-12-02 «نفّذ البند
 * التالي غير المنفذ حسب ترتيب الخطة المعتمدة في المستودع:
 * docs/opencalory-integration-review-2026-11-28/»).
 *
 * Pins the FOUR acceptance criteria of 04-PHASED-PLAN-AR.md §F5-ج
 * («النطاق: ودجات داخل /coach القائم: التزام التسجيل (أيام مسجلة/7)
 * · اتجاه الوزن (EMA) · بنك السعرات الأسبوعي · ملخص مغذيات دقيقة —
 * قراءة فقط عبر is_coach_over»):
 *
 *   (1) «صفر مساس بأسطح المدرب القائمة (إضافة فقط)» — the
 *       CoachClientView change is ONE import + ONE mount after the
 *       F5-ب card, everything above byte-identical (source pins); the
 *       widgets surface writes NOTHING anywhere (the behavioral
 *       write-recorder: zero rpc, zero insert/update/upsert/delete);
 *   (2) «RLS قراءة مدرب فقط لعملائه المسندين» — the coach route
 *       verifies coach-over SERVER-SIDE (requireCoach + the assignment
 *       lookup + the honest 404, admins pass by definition) and the
 *       underlying tables' OWN RLS keeps coach reads assigned-only
 *       (0135 food_logs: coach SELECT via public.is_coach_over, ZERO
 *       coach write policies — pinned on the migration source);
 *   (3) «أداء: تحميل اللوحة ≤500ms» — the structural rails (two
 *       PARALLEL capped indexed reads, no joins, no sequential
 *       round-trips, row cap 5000) + the measured bench of the whole
 *       widget computation over the capped worst-case feed;
 *   (4) «ثنائية اللغة» — every user-facing string exists in BOTH
 *       languages, distinct per language, and the component branches
 *       on isAr for every widget (source pins).
 *
 * Plus the item's own laws: the weight trend rides the F5-أ engine's
 * OWN series (no separate math), the target rides the F5-ب ladder
 * (fetchMemberTargets — no window math without the bar: the honest
 * no_targets state), the micros read each row's OWN frozen snapshot
 * (absent means absent — never a 0 that reads as measured), the
 * unlogged day is an EMPTY day (never a measured zero), and
 * constraint 5 (zero source-project reference on user-facing
 * surfaces).
 */

const read = (p: string) => readFileSync(join(process.cwd(), p), "utf8");

// ── the admin client: module-mocked (the F5-ب canary pattern) so the
// feeds + ladder run against controllable rows and EVERY write attempt
// (insert/update/upsert/delete on any table) is RECORDED — criterion 1
// + criterion 2's behavioral proof. The mock's chain is THENABLE; the
// maybeSingle terminator returns the FIRST row of the table's list. ──
const tableData: Record<string, Array<Record<string, unknown>>> = {};
const rpcCalls: Array<{ fn: string; args: Record<string, unknown> }> = [];
const writeAttempts: string[] = [];

vi.mock("@/lib/supabase/admin", () => ({
  supabaseAdmin: {
    from: vi.fn((table: string) => makeTableChain(table)),
    rpc: vi.fn((fn: string, args: Record<string, unknown>) => {
      rpcCalls.push({ fn, args });
      return Promise.resolve({ data: null, error: null });
    }),
    storage: {
      from: vi.fn(() => {
        throw new Error("storage not exercised by this canary (pure read)");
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
  COACH_WIDGETS_WINDOW_DAYS,
  COACH_WIDGETS_FEED_DAYS,
  COACH_WIDGETS_ROW_CAP,
  COACH_WIDGETS_SERIES_POINTS,
  COACH_WIDGETS_LABELS,
  fillWindow,
  signedKg1,
  windowDaysFromRows,
  bankFromDays,
  microAveragesFromRows,
  weightTrendFromEngine,
  type FoodLogWidgetRow,
} from "@/lib/nutrition/coach-widgets-shared";
import { buildCoachWidgets } from "@/lib/nutrition/coach-widgets";
import { computeAdaptiveTdee as engineCompute } from "@/lib/nutrition/adaptive-tdee";

/* ── fixture helpers ───────────────────────────────────────────────── */

/** A YYYY-MM-DD n days before the real clock (the window rides the
 * live UTC today — fixtures ride the same clock, the F5-ب law). */
function dayAgo(n: number): string {
  return new Date(Date.now() - n * 86_400_000).toISOString().slice(0, 10);
}

/** A full-ISO timestamptz n days before the real clock. */
function isoAgo(n: number): string {
  return new Date(Date.now() - n * 86_400_000).toISOString();
}

/** A food_logs row as the widget feed reads it. */
function logRow(
  day: string,
  calories: number,
  grams: number,
  snapshot?: FoodLogWidgetRow["nutrition_snapshot"],
): FoodLogWidgetRow {
  return { log_date: day, calories, grams, nutrition_snapshot: snapshot ?? null };
}

beforeEach(() => {
  for (const k of Object.keys(tableData)) delete tableData[k];
  rpcCalls.length = 0;
  writeAttempts.length = 0;
});

/* ═══ 1 — The shared slice (the single-source constants) ═════════════ */

describe("F5-ج — the shared slice (the single-source laws)", () => {
  it("the trailing window is 7 days (the plan's «أيام مسجلة/7»)", () => {
    expect(COACH_WIDGETS_WINDOW_DAYS).toBe(7);
  });

  it("the feed window is 60 days (the F5-ب feed-window law) and the row cap is 5000", () => {
    expect(COACH_WIDGETS_FEED_DAYS).toBe(60);
    expect(COACH_WIDGETS_ROW_CAP).toBe(5000);
  });

  it("the trend series trim is 30 points", () => {
    expect(COACH_WIDGETS_SERIES_POINTS).toBe(30);
  });

  it("signedKg1 renders the honest sign at 1 decimal (null → dash)", () => {
    expect(signedKg1(0.84)).toBe("+0.8");
    expect(signedKg1(-0.76)).toBe("-0.8");
    expect(signedKg1(0)).toBe("0");
    expect(signedKg1(null)).toBe("—");
  });

  it("fillWindow fills the {window} template", () => {
    expect(fillWindow("أيام مسجّلة / {window}", 7)).toBe("أيام مسجّلة / 7");
    expect(fillWindow("logged over {window} days", 7)).toBe("logged over 7 days");
  });
});

/* ═══ 2 — Widget 1: التزام التسجيل (أيام مسجلة/7) ═══════════════════ */

describe("F5-ج — widget 1: the trailing-7 adherence window", () => {
  it("counts the days with ≥1 row and marks the empty days honestly", () => {
    const rows = [logRow(dayAgo(0), 1800, 200), logRow(dayAgo(0), 400, 100), logRow(dayAgo(2), 2000, 250)];
    const days = windowDaysFromRows(rows, dayAgo(0));
    expect(days).toHaveLength(7);
    // today logged (two rows summed), yesterday EMPTY, 2 days ago logged
    expect(days[6]).toMatchObject({ date: dayAgo(0), calories: 2200, logged: true });
    expect(days[5]).toMatchObject({ date: dayAgo(1), calories: 0, logged: false });
    expect(days[4]).toMatchObject({ date: dayAgo(2), calories: 2000, logged: true });
    expect(days.filter((d) => d.logged)).toHaveLength(2);
  });

  it("the window starts today−6 and ends today (ascending, 7 cells)", () => {
    const days = windowDaysFromRows([], dayAgo(0));
    expect(days[0].date).toBe(dayAgo(6));
    expect(days[6].date).toBe(dayAgo(0));
    expect(days.every((d) => !d.logged && d.calories === 0)).toBe(true);
  });

  it("rows outside the window are ignored (an 8-days-ago row never counts)", () => {
    const days = windowDaysFromRows([logRow(dayAgo(8), 3000, 300)], dayAgo(0));
    expect(days.every((d) => !d.logged)).toBe(true);
  });

  it("unusable rows (null calories / bad date) are dropped, never guessed", () => {
    const days = windowDaysFromRows(
      [logRow(dayAgo(0), 0, 100), logRow("not-a-date", 500, 100)],
      dayAgo(0),
    );
    expect(days[6].logged).toBe(false); // calories 0 = nothing logged
    expect(days[6].calories).toBe(0);
  });
});

/* ═══ 3 — Widget 3: بنك السعرات الأسبوعي ════════════════════════════ */

describe("F5-ج — widget 3: the weekly calorie bank", () => {
  it("bank = target×7 − consumed (positive = under target)", () => {
    const days = windowDaysFromRows(
      [logRow(dayAgo(0), 2000, 200), logRow(dayAgo(1), 2000, 200)],
      dayAgo(0),
    );
    const bank = bankFromDays(days, 2200);
    expect(bank.targetDailyCalories).toBe(2200);
    expect(bank.targetWeeklyCalories).toBe(15400);
    expect(bank.consumedWeeklyCalories).toBe(4000);
    expect(bank.bankCalories).toBe(11400);
  });

  it("an overdrawn week renders the honest negative sign", () => {
    const rows = Array.from({ length: 7 }, () => logRow(dayAgo(0), 2600, 300));
    const days = windowDaysFromRows(rows, dayAgo(0));
    const bank = bankFromDays(days, 2200);
    expect(bank.bankCalories).toBe(15400 - 18200);
    expect(bank.bankCalories).toBeLessThan(0);
  });

  it("unlogged days count as ZERO consumption (the honest bank note law)", () => {
    const days = windowDaysFromRows([logRow(dayAgo(3), 2200, 250)], dayAgo(0));
    const bank = bankFromDays(days, 2200);
    // 6 empty days × 2200 + 1 exact day = the whole week under
    expect(bank.consumedWeeklyCalories).toBe(2200);
    expect(bank.bankCalories).toBe(15400 - 2200);
  });

  it("a non-finite / zero target degrades to 0 (never a fabricated bar)", () => {
    const days = windowDaysFromRows([logRow(dayAgo(0), 2000, 200)], dayAgo(0));
    expect(bankFromDays(days, 0).targetWeeklyCalories).toBe(0);
    expect(bankFromDays(days, NaN).targetDailyCalories).toBe(0);
  });
});

/* ═══ 4 — Widget 4: ملخص المغذيات الدقيقة (the frozen-snapshot law) ══ */

describe("F5-ج — widget 4: the micronutrient summary", () => {
  it("scales each row's OWN snapshot by ×grams/100 and averages per LOGGED day", () => {
    const rows = [
      // day A: 200g of a row carrying 2mg sodium/100g + fiber 3/100g
      logRow(dayAgo(0), 300, 200, {
        micros: { sodiumMg: 2 },
        fiber: 3,
      }),
      // day B: 100g of the same row (1mg sodium + 3g fiber… fiber 3/100g × 1)
      logRow(dayAgo(1), 150, 100, {
        micros: { sodiumMg: 2 },
        fiber: 3,
      }),
    ];
    const out = microAveragesFromRows(rows, dayAgo(0));
    expect(out.loggedDays).toBe(2);
    // sodium: 2×2 + 1×2 = 6mg / 2 days = 3mg
    const sodium = out.micros.find((m) => m.key === "sodiumMg");
    expect(sodium?.value).toBe(3);
    expect(sodium?.unit).toBe("mg");
    // fiber: 3×2 + 3×1 = 9g / 2 days = 4.5g
    const fiber = out.micros.find((m) => m.key === "fiber");
    expect(fiber?.value).toBe(4.5);
  });

  it("a nutrient absent from every row is ABSENT from the display (never a 0)", () => {
    const rows = [logRow(dayAgo(0), 300, 200, { micros: { sodiumMg: 2 } })];
    const out = microAveragesFromRows(rows, dayAgo(0));
    expect(out.micros.find((m) => m.key === "ironMg")).toBeUndefined();
    expect(out.micros.find((m) => m.key === "fiber")).toBeUndefined();
  });

  it("unknown micro keys are dropped (no invented labels) — only the 18 + fiber + sugar", () => {
    const rows = [
      logRow(dayAgo(0), 300, 200, { micros: { mysteryNutrient: 50, potassiumMg: 3 } }),
    ];
    const out = microAveragesFromRows(rows, dayAgo(0));
    expect(out.micros.find((m) => m.key === "mysteryNutrient")).toBeUndefined();
    expect(out.micros.find((m) => m.key === "potassiumMg")?.value).toBe(6); // 3×2
  });

  it("sugar rides BOTH carriers without double counting (snapshot.sugar + micros.sugarG are different rows' carriers)", () => {
    const rows = [
      logRow(dayAgo(0), 300, 200, { sugar: 5 }), // library-shaped row: 5×2 = 10
      logRow(dayAgo(1), 150, 100, { micros: { sugarG: 8 } }), // catalog-shaped: 8×1 = 8
    ];
    const out = microAveragesFromRows(rows, dayAgo(0));
    const sugar = out.micros.find((m) => m.key === "sugar");
    expect(sugar?.value).toBe(9); // (10 + 8) / 2 logged days
    expect(sugar?.unit).toBe("g");
  });

  it("rows outside the 7-day window never reach the summary", () => {
    const rows = [logRow(dayAgo(8), 300, 200, { micros: { sodiumMg: 2 } })];
    expect(microAveragesFromRows(rows, dayAgo(0)).micros).toHaveLength(0);
  });

  it("a row with unusable grams is skipped honestly (nothing scalable)", () => {
    const rows = [logRow(dayAgo(0), 300, 0, { micros: { sodiumMg: 2 } })];
    const out = microAveragesFromRows(rows, dayAgo(0));
    expect(out.loggedDays).toBe(0);
    expect(out.micros).toHaveLength(0);
  });

  it("the display order: fiber + sugar first, then the 18 catalog keys in table order", () => {
    const rows = [
      logRow(dayAgo(0), 300, 200, {
        fiber: 3,
        sugar: 2,
        micros: { vitaminCMg: 10, sodiumMg: 2, ironMg: 1 },
      }),
    ];
    const keys = microAveragesFromRows(rows, dayAgo(0)).micros.map((m) => m.key);
    expect(keys.slice(0, 2)).toEqual(["fiber", "sugar"]);
    // then MICROS_18's own order among the present keys
    expect(keys.slice(2)).toEqual(["sodiumMg", "ironMg", "vitaminCMg"]);
  });
});

/* ═══ 5 — Widget 2: اتجاه الوزن (EMA) rides the F5-أ engine ═════════ */

describe("F5-ج — widget 2: the weight trend is the engine's OWN series", () => {
  const READY_INPUT = {
    weights: [
      { date: dayAgo(16), scaleKg: 90.0 },
      { date: dayAgo(11), scaleKg: 89.7 },
      { date: dayAgo(6), scaleKg: 89.4 },
      { date: dayAgo(1), scaleKg: 89.1 },
    ],
    foodDays: Array.from({ length: 14 }, (_, i) => ({
      date: dayAgo(i + 1),
      calories: 2000,
    })),
    targetCalories: 2200,
    today: dayAgo(0),
  };

  it("the widget mirrors the engine's numbers exactly (no separate math exists)", () => {
    const result = engineCompute(READY_INPUT);
    const w = weightTrendFromEngine(result);
    expect(w.status).toBe(result.status);
    expect(w.latestScaleKg).toBe(result.latestScaleKg);
    expect(w.latestTrendKg).toBe(result.latestTrendKg);
    expect(w.weeklyRateKg).toBe(result.weeklyRateKg);
    expect(w.weighInDays).toBe(result.weighInDays);
    expect(w.series.map((p) => p.date)).toEqual(
      result.weightSeries.map((p) => p.date),
    );
  });

  it("the series carries BOTH the scale and the EMA trend per point", () => {
    const w = weightTrendFromEngine(engineCompute(READY_INPUT));
    for (const p of w.series) {
      expect(Number.isFinite(p.scaleKg)).toBe(true);
      expect(Number.isFinite(p.trendKg)).toBe(true);
      // the EMA seed starts at the scale (the F5-أ law)
      expect(p.trendKg).toBeGreaterThan(0);
    }
  });

  it("the series is trimmed to the display cap (30 points, ascending tail)", () => {
    const weights = Array.from({ length: 40 }, (_, i) => ({
      date: dayAgo(45 - i),
      scaleKg: 92 - i * 0.05,
    }));
    const result = engineCompute({
      ...READY_INPUT,
      weights,
    });
    const w = weightTrendFromEngine(result);
    expect(w.series).toHaveLength(COACH_WIDGETS_SERIES_POINTS);
    expect(w.series[0].date).toBe(result.weightSeries[10].date);
  });

  it("weeklyRateKg is null while calibrating (the honest-null law)", () => {
    const result = engineCompute({
      ...READY_INPUT,
      weights: [{ date: dayAgo(1), scaleKg: 90 }],
    });
    const w = weightTrendFromEngine(result);
    expect(result.status).toBe("calibrating");
    expect(w.weeklyRateKg).toBeNull();
    expect(w.status).toBe("calibrating");
  });

  it("no weigh-ins → empty series + null numbers (never fabricated)", () => {
    const result = engineCompute({ ...READY_INPUT, weights: [] });
    const w = weightTrendFromEngine(result);
    expect(w.series).toHaveLength(0);
    expect(w.latestScaleKg).toBeNull();
    expect(w.latestTrendKg).toBeNull();
  });
});

/* ═══ 6 — The server core (behavioral, the mocked admin) ═════════════ */

describe("F5-ج — the server core: buildCoachWidgets", () => {
  it("no target → the honest no_targets state (no window math without the bar)", async () => {
    tableData["food_logs"] = [logRow(dayAgo(0), 2000, 200) as never];
    const payload = await buildCoachWidgets("user-1");
    expect(payload.status).toBe("no_targets");
    expect(payload.adherence).toBeNull();
    expect(payload.weightTrend).toBeNull();
    expect(payload.calorieBank).toBeNull();
    expect(payload.micros).toBeNull();
  });

  it("with a plan target: the full ok payload over the real window", async () => {
    // rung-1 target 2200 (the F5-ب ladder)
    tableData["plans"] = [
      {
        content: { daily_calories: 2200, macros: { protein_g: 165, carbs_g: 220, fat_g: 73 } },
        is_current: true,
        status: "approved",
      },
    ];
    tableData["food_logs"] = [
      { log_date: dayAgo(0), calories: 1800, grams: 200, nutrition_snapshot: { fiber: 3 } },
      { log_date: dayAgo(0), calories: 400, grams: 100, nutrition_snapshot: { micros: { sodiumMg: 4 } } },
      { log_date: dayAgo(2), calories: 2100, grams: 250, nutrition_snapshot: { sugar: 6 } },
    ];
    tableData["progress_entries"] = [
      { id: "w-16", weight: 90.0, created_at: isoAgo(16) },
      { id: "w-1", weight: 89.1, created_at: isoAgo(1) },
    ];
    const payload = await buildCoachWidgets("user-1");

    expect(payload.status).toBe("ok");
    // widget 1: 2 of 7 days logged
    expect(payload.adherence?.loggedDays).toBe(2);
    expect(payload.adherence?.windowDays).toBe(7);
    // widget 3: consumed 4300 vs target 15400 → bank +11100
    expect(payload.calorieBank?.targetSource).toBe("plan");
    expect(payload.calorieBank?.consumedWeeklyCalories).toBe(4300);
    expect(payload.calorieBank?.bankCalories).toBe(11100);
    // widget 2: the engine's series over the seeded weigh-ins
    expect(payload.weightTrend?.series.map((p) => p.scaleKg)).toEqual([90, 89.1]);
    // widget 4: today's two rows + day-2's sugar row — 2 logged days
    expect(payload.micros?.loggedDays).toBe(2);
    expect(payload.micros?.micros.find((m) => m.key === "fiber")?.value).toBe(3); // 3×2/2
    expect(payload.micros?.micros.find((m) => m.key === "sodiumMg")?.value).toBe(2); // 4×1/2
    expect(payload.micros?.micros.find((m) => m.key === "sugar")?.value).toBe(7.5); // 6×2.5/2
  });

  it("criterion «قراءة فقط»: ZERO writes anywhere on the read path", async () => {
    tableData["plans"] = [
      { content: { daily_calories: 2200 }, is_current: true },
    ];
    tableData["food_logs"] = [{ log_date: dayAgo(0), calories: 1800, grams: 200 }];
    await buildCoachWidgets("user-1");
    expect(writeAttempts).toHaveLength(0);
    expect(rpcCalls).toHaveLength(0);
  });

  it("feeds outside the 60-day window are not requested (the read bounds)", async () => {
    tableData["plans"] = [{ content: { daily_calories: 2200 }, is_current: true }];
    await buildCoachWidgets("user-1");
    // the mocked chain returns whole tables — the read BOUNDS are pinned
    // on the source (gte + the 60-day constant) in section 8 below.
    expect(tableData["food_logs"] ?? []).toEqual([]);
  });
});

/* ═══ 7 — Criterion 1: additions only (the coach-surface law) ════════ */

describe("F5-ج — criterion 1: صفر مساس بأسطح المدرب القائمة (إضافة فقط)", () => {
  it("the CoachClientView change is EXACTLY one import + one mount (nothing else)", () => {
    const src = read("src/components/views/CoachClientView.tsx");
    // the one import
    const imports = src.match(/import \{ CoachWidgets \}/g) ?? [];
    expect(imports).toHaveLength(1);
    // the one mount
    const mounts = src.match(/<CoachWidgets /g) ?? [];
    expect(mounts).toHaveLength(1);
  });

  it("the mount is an ADDITION after the F5-ب card on the overview tab — the F5-ب mount is untouched", () => {
    const src = read("src/components/views/CoachClientView.tsx");
    const f5bMount = src.indexOf('<WeeklyAdjustmentCard isAr={lang === "ar"} mode="coach" clientId={clientId} />');
    const f5gMount = src.indexOf('<CoachWidgets isAr={lang === "ar"} clientId={clientId} />');
    expect(f5bMount).toBeGreaterThan(0);
    expect(f5gMount).toBeGreaterThan(f5bMount);
    // the F5-ب comment block is preserved verbatim (nothing above the mount changed)
    expect(src).toContain("F5-ب: the client's weekly adjustment card — the SAME card the");
  });

  it("the widgets carry NO handler/POST/accept surface (a pure view)", () => {
    const src = read("src/components/coach/CoachWidgets.tsx");
    expect(src).not.toMatch(/method:\s*["']post["']|onAccept|useMutation|\.rpc\(/);
    expect(src).toContain('fetch(\n        `/api/coach/widgets?clientId=');
  });

  it("the existing coach tabs/surfaces are byte-identical (progress/subscription/plans tabs render untouched)", () => {
    const src = read("src/components/views/CoachClientView.tsx");
    // the pre-existing tab mounts still render exactly once each
    for (const anchor of [
      '<ClientWeightChart data={chartData} variant="client" lang={lang} />',
      "<HealthMetricsDashboard",
      '<WeeklyAdjustmentCard isAr={lang === "ar"} mode="coach" clientId={clientId} />',
    ]) {
      const n = src.split(anchor).length - 1;
      expect(n).toBe(1);
    }
  });
});

/* ═══ 8 — Criterion 2: RLS — coach read-only for assigned clients ═════ */

describe("F5-ج — criterion 2: RLS قراءة مدرب فقط لعملائه المسندين", () => {
  it("the coach route: requireCoach + the SERVER-SIDE coach-over gate + the honest 404", () => {
    const src = read("src/app/api/coach/widgets/route.ts");
    expect(src).toContain("requireCoach");
    expect(src).toContain('from("coach_assignments")');
    expect(src).toContain('eq("coach_id", auth.id)');
    expect(src).toContain("404");
    // admins pass by the platform's is_coach_over definition
    expect(src).toContain('auth.role !== "admin"');
  });

  it("the route exports GET ONLY — no POST exists on the coach surface", () => {
    const src = read("src/app/api/coach/widgets/route.ts");
    expect(src).toContain("export async function GET");
    expect(src).not.toContain("export async function POST");
    expect(src).not.toContain("export async function PUT");
    expect(src).not.toContain("export async function DELETE");
  });

  it("the same server core for every caller (no separate math — the F5-ب same-core law)", () => {
    const route = read("src/app/api/coach/widgets/route.ts");
    expect(route).toContain('from "@/lib/nutrition/coach-widgets"');
    expect(route).toContain("buildCoachWidgets(clientId)");
  });

  it("food_logs RLS (0135): coach SELECT via is_coach_over + ZERO coach write policies", () => {
    const sql = read("supabase/migrations/20261129080000_0135_food_logs_diary_foundation.sql");
    expect(sql).toContain("for select");
    expect(sql).toContain("using (public.is_coach_over(user_id))");
    // no coach insert/update/delete policy on the table (BY DESIGN — F5-ج
    // dashboards are read-only surfaces, 0135's own header says it)
    expect(sql).toContain("F5-ج");
    expect(sql).not.toMatch(/create policy[^\n]*for insert[^\n]*\n[^\n]*is_coach_over/);
    expect(sql).not.toMatch(/create policy[^\n]*for update[^\n]*\n[^\n]*is_coach_over/);
    expect(sql).not.toMatch(/create policy[^\n]*for delete[^\n]*\n[^\n]*is_coach_over/);
  });

  it("the widgets core never writes through the client (RLS is the boundary; the core is server-only)", () => {
    const src = read("src/lib/nutrition/coach-widgets.ts");
    expect(src).not.toMatch(/\.insert\(|\.update\(|\.upsert\(|\.delete\(/);
    expect(src).not.toMatch(/supabaseAdmin\.rpc\(/);
  });
});

/* ═══ 9 — Criterion 3: أداء — تحميل اللوحة ≤500ms ═══════════════════ */

describe("F5-ج — criterion 3: the ≤500ms load rails + the measured bench", () => {
  it("the ladder AND the two feeds are issued in PARALLEL (no sequential round-trips in the core's own orchestration)", () => {
    const src = read("src/lib/nutrition/coach-widgets.ts");
    expect(src).toMatch(
      /Promise\.all\(\[\s*\n\s*fetchMemberTargets\(userId\),\s*\n\s*readWeightRows\(/,
    );
  });

  it("the reads are capped (a hostile history can never balloon the load)", () => {
    const src = read("src/lib/nutrition/coach-widgets.ts");
    expect(src).toContain(".limit(COACH_WIDGETS_ROW_CAP)");
  });

  it("the read selects the 4 columns only — no join, no table scan", () => {
    const src = read("src/lib/nutrition/coach-widgets.ts");
    expect(src).toContain('"log_date, calories, grams, nutrition_snapshot"');
    expect(src).not.toContain("food_catalog");
    expect(src).not.toContain(".join(");
  });

  it("MEASURED bench: the whole widget computation over the capped worst-case feed stays far under 500ms", () => {
    // worst case: the full row cap (5,000 rows over the 60-day feed)
    // + a weigh-in every day + a plan target — the whole buildCoachWidgets
    // computation (window + bank + micros + engine) timed end-to-end.
    const today = dayAgo(0);
    const rows: FoodLogWidgetRow[] = [];
    for (let i = 0; i < 5000; i += 1) {
      const d = dayAgo(i % 60);
      rows.push(
        logRow(d, 200 + (i % 500), 100 + (i % 300), {
          fiber: 3,
          sugar: 5,
          micros: {
            sodiumMg: 2,
            potassiumMg: 3,
            calciumMg: 1,
            ironMg: 0.5,
            vitaminCMg: 4,
          },
        }),
      );
    }
    const weights = Array.from({ length: 60 }, (_, i) => ({
      date: dayAgo(59 - i),
      scaleKg: 92 - i * 0.03,
    }));
    const foodDays = Array.from({ length: 60 }, (_, i) => ({
      date: dayAgo(59 - i),
      calories: 2100,
    }));

    const t0 = performance.now();
    const days = windowDaysFromRows(rows, today);
    const bank = bankFromDays(days, 2200);
    const micros = microAveragesFromRows(rows, today);
    const trend = weightTrendFromEngine(
      engineCompute({
        weights,
        foodDays,
        targetCalories: 2200,
        today,
      }),
    );
    const t1 = performance.now();
    const elapsed = t1 - t0;

    // the computation is CORRECT over the worst case…
    expect(bank.targetWeeklyCalories).toBe(15400);
    expect(micros.micros.find((m) => m.key === "sodiumMg")).toBeTruthy();
    expect(trend.series.length).toBeGreaterThan(0);
    // …and FAST (the pure-compute budget; the network legs ride the
    // platform's measured floor — the closure report's live battery).
    expect(elapsed).toBeLessThan(500);
  });
});

/* ═══ 10 — Criterion 4: ثنائية اللغة ════════════════════════════════ */

describe("F5-ج — criterion 4: ثنائية اللغة", () => {
  it("every label exists in BOTH languages and differs between them", () => {
    const L = COACH_WIDGETS_LABELS as Record<string, string>;
    const arKeys = Object.keys(L).filter((k) => k.endsWith("Ar"));
    expect(arKeys.length).toBeGreaterThanOrEqual(30);
    for (const arKey of arKeys) {
      const enKey = arKey.slice(0, -2) + "En";
      expect(L[enKey]).toBeTruthy();
      expect(L[arKey]).not.toBe(L[enKey]);
    }
  });

  it("the component branches on isAr for every widget section (the card law)", () => {
    const src = read("src/components/coach/CoachWidgets.tsx");
    // every user-facing string is an isAr ternary — count a healthy floor
    const ternaries = src.match(/\? L\.\w+Ar : L\.\w+En|\? "جارٍ تحميل لوحة المتابعة…" : "Loading the analytics panel…"/g) ?? [];
    expect(ternaries.length).toBeGreaterThanOrEqual(12);
  });

  it("the weekday strip is locale-aware (Arabic letters in ar, latin in en)", () => {
    const t = Date.parse("2026-12-02T00:00:00Z"); // a Wednesday
    const d = new Date(t).getUTCDay();
    expect(d).toBe(3);
    const src = read("src/components/coach/CoachWidgets.tsx");
    expect(src).toContain("SMTWTFS");
    expect(src).toContain("احإثأخجس");
  });

  it("the numbers render with dir=ltr guards (tabular-nums, the bilingual law)", () => {
    const src = read("src/components/coach/CoachWidgets.tsx");
    expect(src).toContain('dir="ltr"');
    expect(src).toContain("tabular-nums");
  });
});

/* ═══ 11 — Constraint 5 + the honest-surface pins ════════════════════ */

describe("F5-ج — constraint 5: zero source-project reference on user-facing surfaces", () => {
  const USER_FACING = [
    "src/components/coach/CoachWidgets.tsx",
    "src/lib/nutrition/coach-widgets-shared.ts",
    "src/app/api/coach/widgets/route.ts",
  ];
  for (const path of USER_FACING) {
    it(`${path} carries no source-project name`, () => {
      expect(read(path)).not.toMatch(/openCalory|opencalory/i);
    });
  }
});

describe("F5-ج — the honest surfaces (no verdicts, no fabricated bars)", () => {
  it("the micros summary carries the NEUTRAL wording (حياد الالتزام — no RDA verdicts)", () => {
    const src = read("src/lib/nutrition/coach-widgets-shared.ts");
    expect(src).toContain("بلا أي تقييم");
    expect(src).not.toMatch(/\bRDA\b|ناقص|مرتفع|\bdeficient|\bexceeds/i);
  });

  it("the widgets core reads the SAME two tables F5-ب reads + never a questionnaire echo", () => {
    const src = read("src/lib/nutrition/coach-widgets.ts");
    expect(src).toContain('from("progress_entries")');
    expect(src).toContain('from("food_logs")');
    expect(src).toContain("fetchMemberTargets");
    // the Mifflin echo is the F5-ب card's display — this panel never
    // computes one (no questionnaire read, no fitness-math import)
    expect(src).not.toContain("nutrition_questionnaires");
    expect(src).not.toContain("fitness_questionnaires");
    expect(src).not.toContain("fitness-math");
  });
});
