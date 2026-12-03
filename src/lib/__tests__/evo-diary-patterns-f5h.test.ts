import { describe, it, expect, vi } from "vitest";

/**
 * evo-diary-patterns-f5h.test.ts — the F4-هـ canary (the F5-هـ frame,
 * owner order «نفّذ البند التالي غير المنفذ حسب ترتيب الخطة المعتمدة
 * في المستودع»): the diary feed of evo_nutrition_patterns — plan 04
 * §F4-هـ «تغذية جدول evo_nutrition_patterns (E1 القائم بميجريشن
 * 0080) من اليوميات — تجميع نقي بلا LLM (تكرار الأغذية/توزيع
 * السعرات حسب الهدف) يُحقن بمولد الخطط» riding the F5-هـ frame.
 *
 * Acceptance criteria pinned here:
 *   (1) ZERO PII — the drafts carry only goal classes, normalized food
 *       names and numbers; member identity and dates NEVER enter the
 *       output (JSON.stringify sweep over every draft).
 *   (2) A PATTERN ACTUALLY FEEDS FROM TEST DATA — diary test rows
 *       produce food_frequency rows (logs = distinct member-days) and
 *       calories_by_goal samples (one per member with ≥EVO_MIN_DIARY_DAYS
 *       usable logged days, keyed by HIS goal class).
 *   (3) The injection block wording follows the data honestly (rows
 *       carrying diary signal say plans AND diaries; plan-only rows
 *       keep the original wording).
 *
 * Plus the zero-regression law: with NO diary sources the emission is
 * exactly aggregateNutritionPatterns' own (payload modulo the additive
 * `logs: 0` key).
 */

import {
  EVO_MIN_DIARY_DAYS,
  EVO_MIN_FOOD_PLANS,
  EVO_MIN_GOAL_SAMPLE,
  buildE1DraftsWithDiaries,
  buildPlatformKnowledgeBlock,
  aggregateNutritionPatterns,
  classifyGoal,
  normalizeFoodName,
  type DiarySource,
  type EvoPatternRow,
  type NutritionPlanSource,
} from "@/lib/evo-nutrition-learning";

/* ── fixtures ─────────────────────────────────────────────────────── */

const planContent = (calories: number, foods: string[]) => ({
  daily_calories: calories,
  macros: { protein_g: 150, carbs_g: 200, fat_g: 50 },
  meals: [
    { name: "الفطور", items: foods.map((f) => ({ food: f, amount: "100g", calories: 200 })) },
  ],
});

const planSource = (goal: string, calories: number, foods: string[]): NutritionPlanSource => ({
  origin: "plans",
  approved: true,
  goalText: goal,
  content: planContent(calories, foods),
});

const diaryMember = (
  goal: string | null,
  days: Array<{ date: string; calories: number; foodNames: string[] }>,
): DiarySource => ({ goalText: goal, days });

/* ── criterion 2: a pattern actually feeds from diary test data ──── */

describe("buildE1DraftsWithDiaries — the diary feed (criterion 2)", () => {
  it("feeds food_frequency from diary member-days (a food logged 3× in ONE day counts ONE day)", () => {
    const diaries = [
      diaryMember("خسارة وزن", [
        { date: "2026-12-01", calories: 1800, foodNames: ["بيض مسلوق", "بيض مسلوق", "بيض مسلوق"] },
        { date: "2026-12-02", calories: 1900, foodNames: ["بيض مسلوق"] },
        { date: "2026-12-03", calories: 2000, foodNames: ["بيض مسلوق", "شوفان"] },
      ]),
      diaryMember(null, [
        { date: "2026-12-01", calories: 0, foodNames: ["بيض مسلوق"] },
      ]),
    ];
    const drafts = buildE1DraftsWithDiaries([], diaries);
    const eggs = drafts.find(
      (d) => d.bucket === "food_frequency" && d.key === normalizeFoodName("بيض مسلوق"),
    );
    // member-days: m0:2026-12-01 + m0:2026-12-02 + m0:2026-12-03 + m1:2026-12-01 = 4
    expect(eggs).toBeDefined();
    expect(eggs!.payload).toEqual({ plans: 0, logs: 4, display: "بيض مسلوق" });
    expect(eggs!.sample_size).toBe(4);
    // شوفان has ONE member-day only → below the floor (3) → withheld
    const oats = drafts.find(
      (d) => d.bucket === "food_frequency" && d.key === normalizeFoodName("شوفان"),
    );
    expect(oats).toBeUndefined();
  });

  it("feeds calories_by_goal with ONE sample per member (his mean, ≥EVO_MIN_DIARY_DAYS usable days)", () => {
    const diaries = [
      diaryMember("خسارة وزن", [
        { date: "2026-12-01", calories: 1800, foodNames: [] },
        { date: "2026-12-02", calories: 1900, foodNames: [] },
        { date: "2026-12-03", calories: 2200, foodNames: [] },
      ]),
      diaryMember("خسارة وزن", [
        { date: "2026-12-01", calories: 1500, foodNames: [] },
        { date: "2026-12-02", calories: 1500, foodNames: [] },
        { date: "2026-12-03", calories: 1500, foodNames: [] },
      ]),
      diaryMember("خسارة وزن", [
        { date: "2026-12-01", calories: 1600, foodNames: [] },
        { date: "2026-12-02", calories: 1600, foodNames: [] },
        { date: "2026-12-03", calories: 1700, foodNames: [] },
      ]),
    ];
    const drafts = buildE1DraftsWithDiaries([], diaries);
    const fatLoss = drafts.find((d) => d.bucket === "calories_by_goal" && d.key === "fat-loss");
    expect(fatLoss).toBeDefined();
    // member means: round(5900/3)=1967 ; 1500 ; round(4900/3)=1633 → avg round(5100/3)=1700
    expect(fatLoss!.payload.avg).toBe(1700);
    expect(fatLoss!.payload.min).toBe(1500);
    expect(fatLoss!.payload.max).toBe(1967);
    expect(fatLoss!.payload.count).toBe(3);
    expect(fatLoss!.payload.diaries).toBe(3);
    expect(fatLoss!.sample_size).toBe(3);
  });

  it("withholds a member with fewer than EVO_MIN_DIARY_DAYS usable days (one logged day is a mood, not a habit)", () => {
    expect(EVO_MIN_DIARY_DAYS).toBe(3);
    const diaries = [
      diaryMember("خسارة وزن", [
        { date: "2026-12-01", calories: 1800, foodNames: [] },
        { date: "2026-12-02", calories: 1800, foodNames: [] },
      ]),
    ];
    const drafts = buildE1DraftsWithDiaries([], diaries);
    expect(drafts.find((d) => d.bucket === "calories_by_goal")).toBeUndefined();
  });

  it("excludes 0-kcal logged days from the mean (incomplete logging, not a 0-calorie intake)", () => {
    const diaries = [
      diaryMember("خسارة وزن", [
        { date: "2026-12-01", calories: 1800, foodNames: [] },
        { date: "2026-12-02", calories: 0, foodNames: ["شاي"] },
        { date: "2026-12-03", calories: 1800, foodNames: [] },
        { date: "2026-12-04", calories: 1800, foodNames: [] },
      ]),
      diaryMember("خسارة وزن", [
        { date: "2026-12-01", calories: 1900, foodNames: [] },
        { date: "2026-12-02", calories: 0, foodNames: ["قهوة"] },
        { date: "2026-12-03", calories: 1900, foodNames: [] },
        { date: "2026-12-04", calories: 1900, foodNames: [] },
      ]),
      diaryMember("خسارة وزن", [
        { date: "2026-12-01", calories: 2000, foodNames: [] },
        { date: "2026-12-02", calories: 0, foodNames: [] },
        { date: "2026-12-03", calories: 2000, foodNames: [] },
        { date: "2026-12-04", calories: 2000, foodNames: [] },
      ]),
    ];
    const drafts = buildE1DraftsWithDiaries([], diaries);
    const fatLoss = drafts.find((d) => d.bucket === "calories_by_goal");
    expect(fatLoss!.payload.avg).toBe(1900); // the 0-days never drag the mean
    expect(fatLoss!.payload.count).toBe(3);
  });

  it("applies the unknown-goal guard: a member without a goal text contributes foods, NEVER a goal-keyed sample", () => {
    const diaries = [
      diaryMember(null, [
        { date: "2026-12-01", calories: 1800, foodNames: ["تونة"] },
        { date: "2026-12-02", calories: 1800, foodNames: ["تونة"] },
        { date: "2026-12-03", calories: 1800, foodNames: ["تونة"] },
      ]),
    ];
    const drafts = buildE1DraftsWithDiaries([], diaries);
    expect(drafts.find((d) => d.bucket === "calories_by_goal")).toBeUndefined();
    expect(
      drafts.find((d) => d.bucket === "food_frequency" && d.key === normalizeFoodName("تونة")),
    ).toBeDefined();
  });

  it("merges plans + diaries under the combined floors with the honest weighted average", () => {
    // 2 plans (1800, 2000) + 1 diary member (mean 1500): avg = round((1800+2000+1500)/3) = 1767
    const plans = [
      planSource("خسارة وزن", 1800, ["بيض مسلوق"]),
      planSource("خسارة وزن", 2000, ["بيض مسلوق"]),
    ];
    const diaries = [
      diaryMember("خسارة وزن", [
        { date: "2026-12-01", calories: 1500, foodNames: [] },
        { date: "2026-12-02", calories: 1500, foodNames: [] },
        { date: "2026-12-03", calories: 1500, foodNames: [] },
      ]),
    ];
    const drafts = buildE1DraftsWithDiaries(plans, diaries);
    const fatLoss = drafts.find((d) => d.bucket === "calories_by_goal" && d.key === "fat-loss");
    expect(fatLoss).toBeDefined();
    expect(fatLoss!.payload.avg).toBe(1767);
    expect(fatLoss!.payload.min).toBe(1500);
    expect(fatLoss!.payload.max).toBe(2000);
    expect(fatLoss!.payload.count).toBe(3); // 2 plans + 1 member
    expect(fatLoss!.payload.diaries).toBe(1);
  });

  it("lets diary member-days push a thin plan food across the combined floor", () => {
    // a food with 2 plans (below the plan floor alone) + 2 member-days → 4 ≥ 3
    const plans = [
      planSource("خسارة وزن", 1800, ["عدس"]),
      planSource("بناء العضل", 2200, ["عدس"]),
    ];
    const diaries = [
      diaryMember("خسارة وزن", [
        { date: "2026-12-01", calories: 1500, foodNames: ["عدس"] },
        { date: "2026-12-02", calories: 1500, foodNames: [] },
        { date: "2026-12-03", calories: 1500, foodNames: [] },
      ]),
      diaryMember(null, [{ date: "2026-12-04", calories: 1600, foodNames: ["عدس"] }]),
    ];
    const drafts = buildE1DraftsWithDiaries(plans, diaries);
    const lentils = drafts.find(
      (d) => d.bucket === "food_frequency" && d.key === normalizeFoodName("عدس"),
    );
    expect(lentils).toBeDefined();
    expect(lentils!.payload).toEqual({ plans: 2, logs: 2, display: "عدس" });
    expect(lentils!.sample_size).toBe(4);
  });

  it("keeps the display form honest across both families (most frequent raw spelling of the SAME normalized key wins)", () => {
    // "أرز" (plan raw) and "ارز" (diary raw) normalize to the SAME key
    // — the hamza-alef unification; the display is the most frequent
    // RAW spelling across both families.
    const plans = [
      planSource("خسارة وزن", 1800, ["أرز"]),
      planSource("بناء العضل", 2200, ["أرز"]),
    ];
    const diaries = [
      diaryMember(null, [
        { date: "2026-12-01", calories: 1500, foodNames: ["ارز"] },
        { date: "2026-12-02", calories: 1500, foodNames: ["ارز"] },
        { date: "2026-12-03", calories: 1500, foodNames: ["ارز"] },
      ]),
    ];
    const drafts = buildE1DraftsWithDiaries(plans, diaries);
    const rice = drafts.find(
      (d) => d.bucket === "food_frequency" && d.key === normalizeFoodName("ارز"),
    );
    expect(rice).toBeDefined();
    expect(rice!.payload.plans).toBe(2);
    expect(rice!.payload.logs).toBe(3);
    // the diary spelling appeared 3× (member-days), the plan spelling 2×
    expect(rice!.payload.display).toBe("ارز");
  });
});

/* ── criterion 1: zero PII ────────────────────────────────────────── */

describe("buildE1DraftsWithDiaries — the zero-PII law (criterion 1)", () => {
  it("never emits member identity or dates — only goal classes, food names and numbers", () => {
    const diaries = [
      diaryMember("خسارة وزن", [
        { date: "2026-12-01", calories: 1800, foodNames: ["بيض مسلوق"] },
        { date: "2026-12-02", calories: 1900, foodNames: ["بيض مسلوق"] },
        { date: "2026-12-03", calories: 2000, foodNames: ["بيض مسلوق"] },
      ]),
      diaryMember("بناء العضل", [
        { date: "2026-12-01", calories: 2800, foodNames: ["أرز"] },
        { date: "2026-12-02", calories: 2900, foodNames: ["أرز"] },
        { date: "2026-12-03", calories: 3000, foodNames: ["أرز"] },
      ]),
    ];
    const drafts = buildE1DraftsWithDiaries([], diaries);
    expect(drafts.length).toBeGreaterThan(0);
    const blob = JSON.stringify(drafts);
    // no member bookkeeping (the internal memberIndex:date identity),
    // no raw dates, no user ids — the 0080 aggregate-only posture
    expect(blob).not.toContain("0:2026-12");
    expect(blob).not.toContain("1:2026-12");
    expect(blob).not.toContain("2026-12-01");
    expect(blob).not.toContain("user_id");
    expect(blob).not.toContain("userId");
    for (const d of drafts) {
      // only the three allowed buckets can come from diaries
      expect(["calories_by_goal", "macros_by_goal", "meal_count", "food_frequency"]).toContain(
        d.bucket,
      );
    }
  });
});

/* ── the zero-regression law ──────────────────────────────────────── */

describe("buildE1DraftsWithDiaries — zero diaries ≡ aggregateNutritionPatterns", () => {
  const sources: NutritionPlanSource[] = [
    planSource("خسارة وزن", 1800, ["بيض مسلوق", "شوفان"]),
    planSource("خسارة وزن", 2000, ["بيض مسلوق", "تونة"]),
    planSource("بناء العضل", 2800, ["أرز", "تونة"]),
    planSource("الحفاظ على الوزن", 2300, ["خبز أسمر"]),
  ];

  it("emits the SAME drafts (bucket/key/sample_size/payload modulo the additive logs:0 key)", () => {
    const expected = aggregateNutritionPatterns(sources);
    const got = buildE1DraftsWithDiaries(sources, []);
    expect(expected.length).toBeGreaterThan(0);
    expect(got.map((d) => `${d.bucket}:${d.key}`)).toEqual(
      expected.map((d) => `${d.bucket}:${d.key}`),
    );
    for (let i = 0; i < expected.length; i++) {
      expect(got[i].bucket).toBe(expected[i].bucket);
      expect(got[i].key).toBe(expected[i].key);
      expect(got[i].sample_size).toBe(expected[i].sample_size);
      const { logs: _logs, ...payload } = got[i].payload as Record<string, unknown>;
      expect(payload).toEqual(expected[i].payload);
      if (expected[i].bucket === "food_frequency") expect(_logs).toBe(0);
    }
  });

  it("respects the same honesty floors on the plan half (thin goal/food signal stays withheld)", () => {
    expect(EVO_MIN_FOOD_PLANS).toBe(3);
    expect(EVO_MIN_GOAL_SAMPLE).toBe(3);
    const thin = [planSource("خسارة وزن", 1800, ["بيض"])];
    const got = buildE1DraftsWithDiaries(thin, []);
    // the goal-keyed and food buckets stay withheld below their floors
    // (meal_count carries no floor by design — the original behavior);
    // the merged emission agrees with the original function EXACTLY.
    expect(got.map((d) => d.bucket)).toEqual(["meal_count"]);
    expect(got).toEqual(aggregateNutritionPatterns(thin));
    expect(
      got.find((d) => d.bucket === "calories_by_goal" || d.bucket === "food_frequency"),
    ).toBeUndefined();
  });
});

/* ── criterion 3 (deterministic half): the injection wording ─────── */

describe("buildPlatformKnowledgeBlock — the honest diary-aware wording", () => {
  const row = (bucket: string, key: string, payload: Record<string, unknown>, sample_size: number): EvoPatternRow => ({
    bucket,
    key,
    payload,
    sample_size,
  });

  it("says plans AND real diaries when food rows carry diary signal", () => {
    const block = buildPlatformKnowledgeBlock([
      row("food_frequency", normalizeFoodName("بيض مسلوق"), { plans: 5, logs: 9, display: "بيض مسلوق" }, 14),
      row("food_frequency", normalizeFoodName("صدر دجاج"), { plans: 4, logs: 7, display: "صدر دجاج" }, 11),
      row("food_frequency", normalizeFoodName("أرز"), { plans: 3, logs: 2, display: "أرز" }, 5),
    ]);
    expect(block).toContain("ويوميات أعضائها الحقيقية");
    expect(block).not.toContain("من خطط حقيقية على منصة");
  });

  it("keeps the original plan-only wording when NO row carries diary signal (never a claimed source)", () => {
    const block = buildPlatformKnowledgeBlock([
      row("food_frequency", normalizeFoodName("بيض مسلوق"), { plans: 9, display: "بيض مسلوق" }, 9),
      row("food_frequency", normalizeFoodName("صدر دجاج"), { plans: 7, display: "صدر دجاج" }, 7),
      row("food_frequency", normalizeFoodName("أرز"), { plans: 6, display: "أرز" }, 6),
    ]);
    expect(block).toContain("أصناف متكررة في خطط المنصة (استخدمها كأساس مألوف");
    expect(block).not.toContain("ويوميات أعضائها الحقيقية");
    // old rows (no logs key) still render — the compatibility law
    expect(block).toContain("بيض مسلوق");
  });

  it("sorts the injected foods by plans + member-days (the combined signal)", () => {
    const block = buildPlatformKnowledgeBlock([
      row("food_frequency", normalizeFoodName("بيض مسلوق"), { plans: 2, logs: 2, display: "بيض مسلوق" }, 4),
      row("food_frequency", normalizeFoodName("أرز"), { plans: 9, display: "أرز" }, 9),
      row("food_frequency", normalizeFoodName("صدر دجاج"), { plans: 4, logs: 20, display: "صدر دجاج" }, 24),
    ]);
    const eggs = block.indexOf("بيض مسلوق");
    const rice = block.indexOf("أرز");
    const chicken = block.indexOf("صدر دجاج");
    expect(chicken).toBeLessThan(rice); // 24 > 9
    expect(rice).toBeLessThan(eggs); // 9 > 4
  });

  it("marks calorie rows that blend diary members with the honest sample unit", () => {
    const block = buildPlatformKnowledgeBlock([
      row("calories_by_goal", "fat-loss", { count: 12, avg: 1650, min: 1400, max: 1900, diaries: 4 }, 12),
      row("food_frequency", normalizeFoodName("بيض مسلوق"), { plans: 5, logs: 9, display: "بيض مسلوق" }, 14),
      row("food_frequency", normalizeFoodName("صدر دجاج"), { plans: 4, logs: 7, display: "صدر دجاج" }, 11),
      row("food_frequency", normalizeFoodName("أرز"), { plans: 3, logs: 2, display: "أرز" }, 5),
    ]);
    expect(block).toContain("من 12 خطة/يومية عضو");
  });

  it("keeps the plan-only sample unit on calorie rows without diary members", () => {
    const block = buildPlatformKnowledgeBlock([
      row("calories_by_goal", "fat-loss", { count: 12, avg: 1650, min: 1400, max: 1900 }, 12),
      row("macros_by_goal", "fat-loss", { count: 12, avg_protein: 130, avg_carbs: 140, avg_fat: 46 }, 12),
    ]);
    expect(block).toContain("من 12 خطة)");
  });
});

/* ── the runner: a pattern feeds end-to-end from food_logs test rows ── */

describe("runEvoWeeklyLearning — the diary feed end-to-end (criterion 2)", () => {
  it("reads food_logs, groups per member per day and writes the merged E1 drafts (zero PII)", async () => {
    vi.resetModules();
    // The table-chain mock (the data-export-routes-f5d pattern): reads
    // resolve from tableData, writes are recorded and resolve clean.
    const tableData: Record<string, Array<Record<string, unknown>>> = {
      fitness_questionnaires: [
        { client_id: "member-1", data: { goal: "خسارة وزن" }, created_at: "2026-12-01T00:00:00Z" },
        { client_id: "member-2", data: { goal: "خسارة وزن" }, created_at: "2026-12-01T00:00:00Z" },
        { client_id: "member-3", data: { goal: "خسارة وزن" }, created_at: "2026-12-01T00:00:00Z" },
      ],
      plans: [],
      meal_plans: [],
      external_plans: [],
      food_logs: [
        // member-1 · 3 days — the two rows on 12-01 dedup to ONE
        // member-day for بيض مسلوق (his day sums 1800/1500/1800 → 1700)
        { user_id: "member-1", log_date: "2026-12-01", calories: 900, name: "Boiled eggs", name_ar: "بيض مسلوق" },
        { user_id: "member-1", log_date: "2026-12-01", calories: 900, name: "Boiled eggs", name_ar: "بيض مسلوق" },
        { user_id: "member-1", log_date: "2026-12-02", calories: 1500, name: "Boiled eggs", name_ar: "بيض مسلوق" },
        { user_id: "member-1", log_date: "2026-12-03", calories: 1800, name: "Boiled eggs", name_ar: "بيض مسلوق" },
        // member-2 · 3 days (his mean 2000)
        { user_id: "member-2", log_date: "2026-12-01", calories: 2000, name: "Tuna", name_ar: "تونة" },
        { user_id: "member-2", log_date: "2026-12-02", calories: 2000, name: "Tuna", name_ar: "تونة" },
        { user_id: "member-2", log_date: "2026-12-03", calories: 2000, name: "Tuna", name_ar: "تونة" },
        // member-3 · 3 days (his mean 1400)
        { user_id: "member-3", log_date: "2026-12-01", calories: 1400, name: "Tuna", name_ar: "تونة" },
        { user_id: "member-3", log_date: "2026-12-02", calories: 1400, name: "Tuna", name_ar: "تونة" },
        { user_id: "member-3", log_date: "2026-12-03", calories: 1400, name: "Tuna", name_ar: "تونة" },
      ],
    };
    const inserts: Array<Record<string, unknown>> = [];
    const upserts: Array<Record<string, unknown>> = [];
    const deletes: Array<unknown> = [];

    vi.doMock("@/lib/supabase/admin", () => ({
      isSupabaseAdminConfigured: true,
      supabaseAdmin: {
        from: vi.fn((table: string) => {
          const rows = () => tableData[table] ?? [];
          const chain: Record<string, unknown> = {};
          const applyFilters = (fs: Array<[string, unknown]>) => {
            let out = rows();
            for (const [col, val] of fs) {
              out = col === "bucket" ? out.filter((r) => (val as unknown[]).includes(r[col])) : out.filter((r) => r[col] === val);
            }
            return out;
          };
          const filters: Array<[string, unknown]> = [];
          chain.then = (onFulfilled: (v: unknown) => unknown) =>
            Promise.resolve({ data: applyFilters(filters), error: null }).then(onFulfilled);
          chain.select = vi.fn(() => chain);
          chain.eq = vi.fn((c: string, v: unknown) => {
            filters.push([c, v]);
            return chain;
          });
          chain.in = vi.fn((c: string, v: unknown) => {
            filters.push([c, v]);
            return chain;
          });
          for (const m of ["order", "limit", "gte"]) {
            (chain as Record<string, unknown>)[m] = vi.fn(() => chain);
          }
          chain.delete = vi.fn(() => {
            deletes.push(table);
            const del = {
              in: vi.fn(() => ({
                then: (onFulfilled: (v: unknown) => unknown) =>
                  Promise.resolve({ data: null, error: null }).then(onFulfilled),
              })),
            };
            return del;
          });
          chain.insert = vi.fn((vals: Array<Record<string, unknown>>) => {
            for (const v of vals) inserts.push({ ...v, __table: table });
            return Promise.resolve({ data: null, error: null });
          });
          chain.upsert = vi.fn((vals: Array<Record<string, unknown>>) => {
            for (const v of vals) upserts.push({ ...v, __table: table });
            return Promise.resolve({ data: null, error: null });
          });
          return chain;
        }),
      },
    }));

    const { runEvoWeeklyLearning } = await import("@/lib/evo-learning-runner");
    const summary = await runEvoWeeklyLearning();

    // the honest runner counters
    expect(summary.diary_rows_read).toBe(10);
    expect(summary.diary_members).toBe(3);
    expect(summary.errors).toEqual([]);
    expect(summary.ok).toBe(true);
    // the E1 family was wholesale-refreshed (delete + insert)
    expect(deletes).toContain("evo_nutrition_patterns");
    // the merged E1 drafts carry the diary feed
    const eggs = inserts.find(
      (r) => r.bucket === "food_frequency" && r.key === normalizeFoodName("بيض مسلوق"),
    );
    expect(eggs).toBeDefined();
    expect(eggs!.payload).toEqual({ plans: 0, logs: 3, display: "بيض مسلوق" }); // 3 member-days
    const calories = inserts.find((r) => r.bucket === "calories_by_goal" && r.key === "fat-loss");
    expect(calories).toBeDefined();
    // member means 1700/2000/1400 → avg round(5100/3) = 1700, min 1400, max 2000
    expect(calories!.payload).toEqual({ count: 3, avg: 1700, min: 1400, max: 2000, diaries: 3 });
    // ZERO PII: no member identity or dates ever enter the patterns
    const blob = JSON.stringify([...inserts, ...upserts]);
    expect(blob).not.toContain("member-1");
    expect(blob).not.toContain("2026-12-01");
    vi.doUnmock("@/lib/supabase/admin");
  });
});

/* ── the read-failure law (the F5-هـ review round 2026-12-04): the
 * wholesale E1 refresh is FAIL-CLOSED — a read failure on ANY required
 * source aborts the cycle BEFORE the delete/insert, so the existing
 * patterns are NEVER replaced with results computed from incomplete
 * reads. The E1 family refresh is wholesale (delete → insert): an
 * incomplete input is not "less data", it is WRONG data replacing
 * good data. ── */

describe("runEvoWeeklyLearning — the read-failure law (fail-closed before the E1 refresh)", () => {
  /** The table-chain mock (the E2E pattern above, parameterized): a
   * table named in `failing` answers EVERY read with
   * { data: null, error } — the simulated read failure. Write attempts
   * are recorded and must stay EMPTY under the law. */
  const adminMockFactory = (
    tableData: Record<string, Array<Record<string, unknown>>>,
    failing: Set<string>,
    writes: { deletes: unknown[]; inserts: unknown[]; upserts: unknown[] },
  ) => () => ({
    isSupabaseAdminConfigured: true,
    supabaseAdmin: {
      from: vi.fn((table: string) => {
        const readsFail = failing.has(table);
        const rows = () => tableData[table] ?? [];
        const chain: Record<string, unknown> = {};
        const applyFilters = (fs: Array<[string, unknown]>) => {
          let out = rows();
          for (const [col, val] of fs) {
            out = col === "bucket" ? out.filter((r) => (val as unknown[]).includes(r[col])) : out.filter((r) => r[col] === val);
          }
          return out;
        };
        const filters: Array<[string, unknown]> = [];
        chain.then = (onFulfilled: (v: unknown) => unknown) =>
          Promise.resolve(
            readsFail
              ? { data: null, error: { message: `simulated read failure: ${table}` } }
              : { data: applyFilters(filters), error: null },
          ).then(onFulfilled);
        chain.select = vi.fn(() => chain);
        chain.eq = vi.fn((c: string, v: unknown) => {
          filters.push([c, v]);
          return chain;
        });
        chain.in = vi.fn((c: string, v: unknown) => {
          filters.push([c, v]);
          return chain;
        });
        for (const m of ["order", "limit", "gte"]) {
          (chain as Record<string, unknown>)[m] = vi.fn(() => chain);
        }
        chain.delete = vi.fn(() => {
          writes.deletes.push(table);
          const del = {
            in: vi.fn(() => ({
              then: (onFulfilled: (v: unknown) => unknown) =>
                Promise.resolve({ data: null, error: null }).then(onFulfilled),
            })),
          };
          return del;
        });
        chain.insert = vi.fn((vals: Array<Record<string, unknown>>) => {
          for (const v of vals) writes.inserts.push({ ...v, __table: table });
          return Promise.resolve({ data: null, error: null });
        });
        chain.upsert = vi.fn((vals: Array<Record<string, unknown>>) => {
          for (const v of vals) writes.upserts.push({ ...v, __table: table });
          return Promise.resolve({ data: null, error: null });
        });
        return chain;
      }),
    },
  });

  /** A healthy dataset: diaries + goal map (every read succeeds → the
   * cycle would normally complete and wholesale-refresh E1). */
  const healthyTables = (): Record<string, Array<Record<string, unknown>>> => ({
    fitness_questionnaires: [
      { client_id: "member-1", data: { goal: "خسارة وزن" }, created_at: "2026-12-01T00:00:00Z" },
    ],
    plans: [],
    meal_plans: [],
    external_plans: [],
    food_logs: [
      { user_id: "member-1", log_date: "2026-12-01", calories: 1800, name: "Boiled eggs", name_ar: "بيض مسلوق" },
      { user_id: "member-1", log_date: "2026-12-02", calories: 1900, name: "Boiled eggs", name_ar: "بيض مسلوق" },
      { user_id: "member-1", log_date: "2026-12-03", calories: 2000, name: "Boiled eggs", name_ar: "بيض مسلوق" },
    ],
  });

  it("keeps the existing E1 patterns when the food_logs read fails — no delete, no insert (the named finding)", async () => {
    vi.resetModules();
    const writes = { deletes: [] as unknown[], inserts: [] as unknown[], upserts: [] as unknown[] };
    vi.doMock("@/lib/supabase/admin", adminMockFactory(healthyTables(), new Set(["food_logs"]), writes));
    const { runEvoWeeklyLearning } = await import("@/lib/evo-learning-runner");
    await expect(runEvoWeeklyLearning()).rejects.toThrow(
      /required E1 source read failed.*\(food_logs:/,
    );
    // the wholesale E1 refresh NEVER started — the old rows stay as-is
    expect(writes.deletes).toEqual([]);
    expect(writes.inserts).toEqual([]);
    expect(writes.upserts).toEqual([]);
    vi.doUnmock("@/lib/supabase/admin");
  });

  it("keeps the existing E1 patterns when ANY required plan source read fails (plans)", async () => {
    vi.resetModules();
    const writes = { deletes: [] as unknown[], inserts: [] as unknown[], upserts: [] as unknown[] };
    vi.doMock("@/lib/supabase/admin", adminMockFactory(healthyTables(), new Set(["plans"]), writes));
    const { runEvoWeeklyLearning } = await import("@/lib/evo-learning-runner");
    await expect(runEvoWeeklyLearning()).rejects.toThrow(/required E1 source read failed/);
    expect(writes.deletes).toEqual([]);
    expect(writes.inserts).toEqual([]);
    expect(writes.upserts).toEqual([]);
    vi.doUnmock("@/lib/supabase/admin");
  });

  it("keeps the existing E1 patterns when the goal-map read fails (goal attribution is a required source)", async () => {
    vi.resetModules();
    const writes = { deletes: [] as unknown[], inserts: [] as unknown[], upserts: [] as unknown[] };
    vi.doMock("@/lib/supabase/admin", adminMockFactory(healthyTables(), new Set(["fitness_questionnaires"]), writes));
    const { runEvoWeeklyLearning } = await import("@/lib/evo-learning-runner");
    await expect(runEvoWeeklyLearning()).rejects.toThrow(
      /fitness_questionnaires \(goal map\) read failed.*existing patterns are kept/,
    );
    expect(writes.deletes).toEqual([]);
    expect(writes.inserts).toEqual([]);
    expect(writes.upserts).toEqual([]);
    vi.doUnmock("@/lib/supabase/admin");
  });
});
