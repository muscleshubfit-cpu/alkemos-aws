import { describe, it, expect, vi, beforeEach } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * member-profile-f5h.test.ts — the F5-هـ canary (Wave-5 item 5, owner
 * order «نفّذ البند التالي غير المنفذ حسب ترتيب الخطة المعتمدة في
 * المستودع» — plan 04 §F5-هـ: «صفحة ملخص غذائي بالملف (اتجاه · التزام ·
 * أطعمة متكررة · ملاحظات) تربط الخطة القادمة والمحادثة مع المدرب»).
 *
 * Pins the four-section payload contract:
 *   - اتجاه — the F5-أ engine's OWN series (computeAdaptiveTdee +
 *     weightTrendFromEngine, the F5-ج widget's exact calls);
 *   - التزام — the F5-ج window math (windowDaysFromRows — a day is
 *     LOGGED when ≥1 row EXISTS, never the calorie sum);
 *   - أطعمة متكررة — the member's own rows grouped on the frozen name,
 *     the days signal (distinct logged days), the mean portion and the
 *     honest kcal share;
 *   - ملاحظات — the ladder's winning rung, the engine counters, the
 *     last logged day;
 * and the honest no_targets guidance state (the F5-ب §2-8 / F5-ج
 * precedent — the target is the bar).
 *
 * Plus the READ-ONLY law (a behavioral write-recorder proves ZERO
 * writes anywhere on this path) and the member-scoped reads (the
 * user_id/client_id filters the feeds are read with).
 */

vi.mock("@/lib/supabase/admin", () => {
  const tableData: Record<string, Array<Record<string, unknown>>> = {};
  // The F5-هـ review round (read-failure law): a table named here answers
  // EVERY read with { data: null, error } — the simulated query failure.
  const failingTables = new Set<string>();
  const tableReads: string[] = [];
  const writeAttempts: string[] = [];
  const eqCalls: Array<{ table: string; column: string; value: unknown }> = [];
  return {
    __setTables: (data: Record<string, Array<Record<string, unknown>>>) => {
      for (const k of Object.keys(tableData)) delete tableData[k];
      Object.assign(tableData, data);
    },
    __setFailingTables: (tables: string[]) => {
      failingTables.clear();
      for (const t of tables) failingTables.add(t);
    },
    __resetSpy: () => {
      tableReads.length = 0;
      writeAttempts.length = 0;
      eqCalls.length = 0;
      failingTables.clear();
    },
    __spy: { tableReads, writeAttempts, eqCalls },
    isSupabaseAdminConfigured: true,
    supabaseAdmin: {
      from: vi.fn((table: string) => {
        tableReads.push(table);
        const readsFail = failingTables.has(table);
        const filters: Array<[string, unknown]> = [];
        const rows = () => {
          let out = tableData[table] ?? [];
          for (const [col, val] of filters) out = out.filter((r) => r[col] === val);
          return out;
        };
        const readResult = () =>
          readsFail
            ? { data: null, error: { message: `simulated read failure: ${table}` } }
            : { data: rows(), error: null };
        const singleReadResult = () =>
          readsFail
            ? { data: null, error: { message: `simulated read failure: ${table}` } }
            : { data: rows()[0] ?? null, error: null };
        const chain: Record<string, unknown> = {};
        chain.then = (
          onFulfilled: (v: unknown) => unknown,
          onRejected?: (r: unknown) => unknown,
        ) => Promise.resolve(readResult()).then(onFulfilled, onRejected);
        chain.select = vi.fn(() => chain);
        chain.eq = vi.fn((column: string, value: unknown) => {
          eqCalls.push({ table, column, value });
          filters.push([column, value]);
          return chain;
        });
        for (const m of ["order", "limit", "gte"]) {
          (chain as Record<string, unknown>)[m] = vi.fn(() => chain);
        }
        chain.maybeSingle = vi.fn(async () => singleReadResult());
        const recordWrite = (m: string) => () => {
          writeAttempts.push(`${table}.${m}`);
          return Promise.resolve({ data: null, error: null });
        };
        chain.insert = vi.fn(recordWrite("insert"));
        chain.update = vi.fn(recordWrite("update"));
        chain.upsert = vi.fn(recordWrite("upsert"));
        chain.delete = vi.fn(recordWrite("delete"));
        chain.rpc = vi.fn(recordWrite("rpc"));
        return chain;
      }),
    },
  };
});

import {
  buildMemberProfile,
  MemberProfileReadError,
} from "@/lib/nutrition/member-profile";
import {
  frequentFoodsFromRows,
  MEMBER_PROFILE_TOP_FOODS,
  type MemberProfileFoodRow,
} from "@/lib/nutrition/member-profile-shared";
import { MEMBER_PROFILE_WINDOW_DAYS } from "@/lib/nutrition/member-profile-shared";

const adminMock = vi.hoisted(() => vi.mocked({}));
void adminMock;

type SetTables = (d: Record<string, Array<Record<string, unknown>>>) => void;
type ResetSpy = () => void;

// The mock's spy handles (injected from the module factory scope).
interface AdminSpyModule {
  __setTables: SetTables;
  __setFailingTables: (tables: string[]) => void;
  __resetSpy: () => void;
  __spy: {
    tableReads: string[];
    writeAttempts: string[];
    eqCalls: Array<{ table: string; column: string; value: unknown }>;
  };
}
const spyMod = (await import("@/lib/supabase/admin")) as unknown as AdminSpyModule;

const TODAY = "2026-12-03";
const foodRow = (
  date: string,
  name: string,
  nameAr: string | null,
  grams: number,
  calories: number,
): MemberProfileFoodRow => ({
  log_date: date,
  name,
  name_ar: nameAr,
  grams,
  calories,
  // the snapshot slice is display-only here (the denormalized calories
  // column above is the read path the profile aggregates)
  nutrition_snapshot: null,
});

beforeEach(() => {
  spyMod.__resetSpy();
});

/* ── the pure frequent-foods aggregation ───────────────────────────── */

describe("frequentFoodsFromRows — the member's own top foods", () => {
  it("groups on the frozen name, carries the days signal and the honest kcal share", () => {
    const rows = [
      foodRow("2026-11-10", "Boiled eggs", "بيض مسلوق", 100, 155),
      foodRow("2026-11-11", "Boiled eggs", "بيض مسلوق", 200, 310),
      foodRow("2026-11-12", "Boiled eggs", "بيض مسلوق", 100, 155),
      foodRow("2026-11-12", "Rice", "أرز", 150, 195),
      // outside the 60-day window → ignored
      foodRow("2026-01-01", "Old food", null, 100, 100),
      // future day → ignored (the window is bounded on both ends)
      foodRow("2026-12-31", "Future food", null, 100, 100),
    ];
    const out = frequentFoodsFromRows(rows, TODAY);
    expect(out.length).toBe(2);
    const eggs = out[0];
    expect(eggs.key).toBe("boiled eggs");
    expect(eggs.name).toBe("Boiled eggs");
    expect(eggs.nameAr).toBe("بيض مسلوق");
    expect(eggs.logs).toBe(3);
    expect(eggs.days).toBe(3);
    expect(eggs.avgGrams).toBe(133); // round((100+200+100)/3)
    expect(eggs.kcal).toBe(620);
    const rice = out[1];
    expect(rice.days).toBe(1);
    expect(rice.logs).toBe(1);
    // days first (the habit signal), then logs, then the stable name
    expect(out.map((f) => f.name)).toEqual(["Boiled eggs", "Rice"]);
  });

  it("counts a food logged 5× in ONE day as ONE day (and five logs)", () => {
    const rows = [
      ...Array.from({ length: 5 }, () => foodRow("2026-12-01", "Tea", "شاي", 200, 0)),
      foodRow("2026-11-20", "Oats", "شوفان", 40, 150),
      foodRow("2026-11-21", "Oats", "شوفان", 50, 190),
    ];
    const out = frequentFoodsFromRows(rows, TODAY);
    const oats = out.find((f) => f.name === "Oats")!;
    expect(oats.days).toBe(2);
    expect(oats.logs).toBe(2);
    const tea = out.find((f) => f.name === "Tea")!;
    expect(tea.days).toBe(1);
    expect(tea.logs).toBe(5);
    expect(tea.kcal).toBe(0); // the honest 0-kcal record
    // the habit signal ranks first: oats (2 days) > tea (1 day)
    expect(out[0].name).toBe("Oats");
  });

  it("caps the display at the constant and is deterministic on ties", () => {
    const rows = Array.from({ length: 20 }, (_, i) =>
      foodRow(`2026-11-${String((i % 28) + 1).padStart(2, "0")}`, `Food ${i}`, null, 100, 100),
    );
    const out = frequentFoodsFromRows(rows, TODAY);
    expect(out.length).toBeLessThanOrEqual(MEMBER_PROFILE_TOP_FOODS);
    // the same input always produces the same order
    expect(JSON.stringify(out)).toBe(JSON.stringify(frequentFoodsFromRows(rows, TODAY)));
  });

  it("keeps the AR name once seen (a later row without one never erases it)", () => {
    const rows = [
      foodRow("2026-11-10", "Rice", null, 100, 130),
      foodRow("2026-11-11", "Rice", "أرز", 100, 130),
    ];
    const out = frequentFoodsFromRows(rows, TODAY);
    expect(out[0].nameAr).toBe("أرز");
  });

  it("returns [] on an unusable today (never throws)", () => {
    expect(frequentFoodsFromRows([foodRow("2026-12-01", "x", null, 1, 1)], "not-a-date")).toEqual([]);
  });
});

/* ── the server core ───────────────────────────────────────────────── */

describe("buildMemberProfile — the four-section payload", () => {
  it("answers the honest no_targets guidance (everything analytical null)", async () => {
    spyMod.__setTables({});
    const payload = await buildMemberProfile("member-1");
    expect(payload).toEqual({
      status: "no_targets",
      trend: null,
      adherence: null,
      frequentFoods: [],
      notes: null,
    });
  });

  it("builds the full payload from the member's own feeds — read-only, member-scoped", async () => {
    // FEATURE-DISCOVERY-REPAIR (2026-12-05) — the clock grounding: the
    // fixture dates are FIXED (Nov 28 → Dec 3, 2026) while the engine
    // anchors its 7-day window on the REAL clock (member-profile.ts
    // Date.now()), so the test only held while «today» stayed ≤
    // 2026-12-04 — it broke at the 2026-12-05 UTC rollover (the window
    // slid to Nov 29→Dec 5 and dropped Nov 28: loggedDays 5→4). Ground
    // the clock at 2026-12-04T12:00:00Z so the original semantics (the
    // window Nov 28→Dec 4 · 5 logged days · last day Dec 3) hold forever.
    vi.useFakeTimers({ now: new Date("2026-12-04T12:00:00Z") });
    try {
    spyMod.__setTables({
      // the F5-ب ladder rung 2: a nutrition questionnaire target
      nutrition_questionnaires: [
        {
          client_id: "member-1",
          data: { weight: 80, height: 175, age: 30, gender: "male", target_weight: 75, activity: "moderate" },
          created_at: "2026-11-01T00:00:00Z",
        },
      ],
      fitness_questionnaires: [],
      // no adjustment, no plans → the questionnaire rung wins
      nutrition_goal_adjustments: [],
      plans: [],
      progress_entries: [
        { client_id: "member-1", weight: 80.0, created_at: "2026-11-20T08:00:00Z" },
        { client_id: "member-1", weight: 79.6, created_at: "2026-11-25T08:00:00Z" },
        { client_id: "member-1", weight: 79.2, created_at: "2026-11-30T08:00:00Z" },
        { client_id: "member-1", weight: 78.9, created_at: "2026-12-02T08:00:00Z" },
      ],
      food_logs: [
        { user_id: "member-1", ...foodRow("2026-11-28", "Boiled eggs", "بيض مسلوق", 100, 155) },
        { user_id: "member-1", ...foodRow("2026-11-29", "Boiled eggs", "بيض مسلوق", 100, 155) },
        { user_id: "member-1", ...foodRow("2026-12-01", "Boiled eggs", "بيض مسلوق", 100, 155) },
        { user_id: "member-1", ...foodRow("2026-12-02", "Rice", "أرز", 150, 195) },
        { user_id: "member-1", ...foodRow("2026-12-03", "Rice", "أرز", 150, 195) },
      ],
    });
    const payload = await buildMemberProfile("member-1");

    expect(payload.status).toBe("ok");
    // التزام — the 7-day window (Nov 28 → Dec 3 inside; days: 28,29,1,2,3 logged)
    expect(payload.adherence).not.toBeNull();
    expect(payload.adherence!.windowDays).toBe(MEMBER_PROFILE_WINDOW_DAYS);
    expect(payload.adherence!.loggedDays).toBe(5);
    expect(payload.adherence!.days.every((d) => typeof d.logged === "boolean")).toBe(true);
    // اتجاه — the engine's own counters ride the trend (4 weigh-ins)
    expect(payload.trend).not.toBeNull();
    expect(payload.trend!.weighInDays).toBe(4);
    expect(payload.trend!.status).toBe("calibrating"); // honest: 5 food days < 10
    // أطعمة متكررة — the member's own top foods
    expect(payload.frequentFoods.map((f) => f.name)).toEqual(["Boiled eggs", "Rice"]);
    expect(payload.frequentFoods[0].days).toBe(3);
    // ملاحظات — the ladder's winning rung + the engine counters + the last day
    expect(payload.notes!.targetSource).toBe("questionnaire");
    expect(payload.notes!.targetDailyCalories).toBeGreaterThan(0);
    expect(payload.notes!.weighInDays).toBe(4);
    expect(payload.notes!.lastLoggedDay).toBe("2026-12-03");

    // the feeds were read MEMBER-SCOPED (the user_id/client_id filters)
    const foodScope = spyMod.__spy.eqCalls.filter(
      (c) => c.table === "food_logs" && c.column === "user_id",
    );
    expect(foodScope.length).toBeGreaterThan(0);
    expect(foodScope.every((c) => c.value === "member-1")).toBe(true);
    const weightScope = spyMod.__spy.eqCalls.filter(
      (c) => c.table === "progress_entries" && c.column === "client_id",
    );
    expect(weightScope.length).toBeGreaterThan(0);
    expect(weightScope.every((c) => c.value === "member-1")).toBe(true);

    // READ-ONLY: zero writes anywhere on this path
    expect(spyMod.__spy.writeAttempts).toEqual([]);
    } finally {
      vi.useRealTimers();
    }
  });

  it("keeps the frequent foods honest when nothing was logged (empty, not fabricated)", async () => {
    spyMod.__setTables({
      nutrition_questionnaires: [
        {
          client_id: "member-1",
          data: { weight: 80, height: 175, age: 30, gender: "male", target_weight: 75, activity: "moderate" },
          created_at: "2026-11-01T00:00:00Z",
        },
      ],
      fitness_questionnaires: [],
      nutrition_goal_adjustments: [],
      plans: [],
      progress_entries: [],
      food_logs: [],
    });
    const payload = await buildMemberProfile("member-1");
    expect(payload.status).toBe("ok");
    expect(payload.frequentFoods).toEqual([]);
    expect(payload.notes!.lastLoggedDay).toBeNull();
    expect(payload.trend!.series.length).toBe(0); // no weigh-ins — honest
  });
});

/* ── the read-failure law (the F5-هـ review round 2026-12-03): a Supabase
 * read failure is NEVER silently converted to empty data — "no data
 * exists" and "the query failed" are told apart. A failed feed read (or
 * an indeterminate ladder null) throws MemberProfileReadError; the
 * route answers a safe 500 and the page renders its retry card — the
 * member is never shown a fabricated-empty profile. ── */

describe("buildMemberProfile — the read-failure law (no silent empty data)", () => {
  const validTargetTables = () => ({
    nutrition_questionnaires: [
      {
        client_id: "member-1",
        data: { weight: 80, height: 175, age: 30, gender: "male", target_weight: 75, activity: "moderate" },
        created_at: "2026-11-01T00:00:00Z",
      },
    ],
    fitness_questionnaires: [],
    nutrition_goal_adjustments: [],
    plans: [],
    progress_entries: [
      { client_id: "member-1", weight: 80.0, created_at: "2026-12-01T08:00:00Z" },
      { client_id: "member-1", weight: 79.5, created_at: "2026-12-02T08:00:00Z" },
    ],
    food_logs: [
      { user_id: "member-1", ...foodRow("2026-12-01", "Boiled eggs", "بيض مسلوق", 100, 155) },
      { user_id: "member-1", ...foodRow("2026-12-02", "Rice", "أرز", 150, 195) },
    ],
  });

  it("rejects on a food_logs read failure — never a fabricated-empty frequent list", async () => {
    spyMod.__setTables(validTargetTables());
    spyMod.__setFailingTables(["food_logs"]);
    await expect(buildMemberProfile("member-1")).rejects.toThrow(MemberProfileReadError);
    await expect(buildMemberProfile("member-1")).rejects.toThrow(/food_logs/);
    // READ-ONLY law still holds on the failure path
    expect(spyMod.__spy.writeAttempts).toEqual([]);
    spyMod.__setFailingTables([]);
  });

  it("rejects on a progress_entries read failure — never a fabricated-empty trend", async () => {
    spyMod.__setTables(validTargetTables());
    spyMod.__setFailingTables(["progress_entries"]);
    await expect(buildMemberProfile("member-1")).rejects.toThrow(/progress_entries/);
    expect(spyMod.__spy.writeAttempts).toEqual([]);
    spyMod.__setFailingTables([]);
  });

  it("rejects when the target ladder's reads fail — an indeterminate null is NOT the no_targets guidance", async () => {
    // every ladder table fails AND is genuinely empty — the honest
    // no_targets answer is IMPOSSIBLE to tell apart from an outage, so
    // the core must fail closed instead of guiding the member to "go
    // complete the questionnaire" from a broken read.
    spyMod.__setTables({
      nutrition_questionnaires: [],
      fitness_questionnaires: [],
      nutrition_goal_adjustments: [],
      plans: [],
      progress_entries: [],
      food_logs: [],
    });
    spyMod.__setFailingTables([
      "nutrition_questionnaires",
      "fitness_questionnaires",
      "nutrition_goal_adjustments",
      "plans",
    ]);
    await expect(buildMemberProfile("member-1")).rejects.toThrow(
      /target ladder .*read failed.*indeterminate/,
    );
    expect(spyMod.__spy.writeAttempts).toEqual([]);
    spyMod.__setFailingTables([]);
  });

  it("still answers the honest no_targets when the same tables are genuinely empty and every read SUCCEEDS", async () => {
    spyMod.__setTables({});
    const payload = await buildMemberProfile("member-1");
    expect(payload).toEqual({
      status: "no_targets",
      trend: null,
      adherence: null,
      frequentFoods: [],
      notes: null,
    });
  });
});

/* ── the surface wiring (the F2-أ registration-pin precedent) ─────── */

describe("F5-هـ — the surface wiring (page · route · nav · labels)", () => {
  const PAGE = readFileSync(
    join(process.cwd(), "src/app/(app)/(authed)/nutrition-profile/page.tsx"),
    "utf8",
  );
  const NAV = readFileSync(join(process.cwd(), "src/hooks/use-nav.tsx"), "utf8");
  const APP_LAYOUT = readFileSync(
    join(process.cwd(), "src/components/AppLayout.tsx"),
    "utf8",
  );
  const I18N = readFileSync(join(process.cwd(), "src/lib/i18n.tsx"), "utf8");
  const VIEW = readFileSync(
    join(process.cwd(), "src/components/views/NutritionProfileView.tsx"),
    "utf8",
  );
  const SURFACE_LOCALE = readFileSync(
    join(process.cwd(), "src/lib/surface-locale.ts"),
    "utf8",
  );

  it("the page renders the view under the authed (noindex) group", () => {
    expect(PAGE).toMatch(/import \{ NutritionProfileView \} from "@\/components\/views\/NutritionProfileView"/);
    expect(PAGE).toMatch(/return <NutritionProfileView \/>/);
  });

  it("the router knows the view (View type + the known list)", () => {
    expect(NAV).toMatch(/\| "nutrition-profile"/);
    expect(NAV).toMatch(/"progress", "diary", "nutrition-profile", "plans"/);
  });

  it("the member nav carries the entry (right after the diary)", () => {
    expect(APP_LAYOUT).toMatch(/\{ to: "nutrition-profile", label: t\("nav\.nutritionProfile"\), emoji: "🥗" \}/);
  });

  it("the nav label exists in BOTH dictionaries", () => {
    expect(I18N).toMatch(/"nav\.nutritionProfile": "Nutrition Profile"/);
    expect(I18N).toMatch(/"nav\.nutritionProfile": "ملفك الغذائي"/);
  });

  it("the route folder is registered in the special-surface prefixes (the route-tree law)", () => {
    expect(SURFACE_LOCALE).toMatch(/"\/diary",\s*\n\s*\/\/ F5-هـ[^\n]*\n(?:\s*\/\/[^\n]*\n)*\s*"\/nutrition-profile",/);
  });

  it("the view is bilingual (every string an isAr ternary) and links the plan + the coach chat", () => {
    expect(VIEW).toMatch(/isAr \? L\.titleAr : L\.titleEn/);
    expect(VIEW).toMatch(/href="\/plans"/);
    expect(VIEW).toMatch(/\/api\/my\/coach-whatsapp/);
    expect(VIEW).toMatch(/wa\.me/);
    // the fifth constraint: zero mention of the source project anywhere
    expect(VIEW).not.toMatch(/openCalory|opencalory/i);
  });
});
