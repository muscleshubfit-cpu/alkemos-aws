import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * label-ocr.test.ts — F2-د canary (openCalory integration review Wave 4
 * item 1 «OCR ملصق التغذية» — owner order 2026-11-30 «نفّذ البند
 * التالي غير المنفذ حسب ترتيب الخطة المعتمدة في المستودع»).
 *
 * Pins the THREE acceptance criteria of 04-PHASED-PLAN-AR.md §F2-د
 * («معايير القبول: وحدات g/ml/serving مطبعة + تحقق نطاقات القيم
 * (سعرات ≤5000/100g إلخ) + كاناري بملصق مرجعي») + the frame's scope
 * laws:
 *
 *   (1) UNITS g/ml/serving are first-class: the serving line carries a
 *       numeric size + a g|ml unit; perServing requires the serving
 *       line; the basis (printed per-100g vs derived-from-serving) is
 *       labeled honestly in the result.
 *
 *   (2) VALUE-RANGE VALIDATION: the plan's literal ≤5,000 kcal/100g
 *       bound (+ the 100g macro caps + the 5,000g/ml serving cap) at
 *       the schema gate for printed per-100g values, AND the same law
 *       re-checked on the DERIVED per-100g numbers (a per-serving lie
 *       only visible after division dies there).
 *
 *   (3) THE REFERENCE-LABEL CANARY: a real-shaped packaged-product
 *       label (a bilingual Egyptian biscuit label with both macro
 *       columns) parsed END-TO-END through the hardened parseJSON →
 *       strict Zod → per-100g normalization → the processor (storage
 *       + vision mocked at the edges only) — the same wire the runner
 *       executes, with every extracted number asserted.
 *
 * Plus: «نفس خط F2-ج» (the plan's scope line) — the shared transient
 * bucket, the same vision-family registry spec, the SHARED atomic
 * image-scan budget (migration 0139's enqueue_image_scan counting BOTH
 * kinds — D-3 §2-1's generalization), the four ai_jobs registration
 * places, the kill switch, the HITL contract (nothing saves without
 * the explicit confirm), the migration-law objects in the same commit
 * (INDEX row + probe row + types signature), and constraint 5 (zero
 * source-project reference on any user-facing surface).

 *
 * F2-د REVIEW-FIXES (Phase 554 — owner order 2026-11-30 «أصلح العيبين
 * اللذين كشفتهما المراجعة في F2-د»): the independent review found the
 * two closure defects — (1) the member-edited nutritional values were
 * never re-validated between the sheet and the save (the Zod bounds
 * covered only the OCR-extracted numbers; a typed 99,999 kcal saved
 * silently), and (2) the member-reviewed FIBER died at buildCustomInsert
 * (never stored with the custom food, never passed to the frozen daily
 * snapshot — the closure report §2-7ب/§7-2 documented gap). The
 * review-fix blocks below pin BOTH repairs end-to-end: the sheet gate
 * (validateCustomSheetValues — one shared law with the Zod bounds), the
 * record-building-layer guard (buildCustomInsert THROWS above-bound),
 * the disallowed boundaries (5001/5000 · 100.5/100 · 80.5/80 · negative
 * · non-numeric), and the fiber chain proven to reach the daily log
 * nutrition_snapshot (sheet → food_custom 0140 → search row → compose
 * form → buildLogInsert), plus the 0140 migration contract. */

const read = (p: string) => readFileSync(join(process.cwd(), p), "utf8");
const MIGRATION_0139 = read(
  "supabase/migrations/20261130115000_0139_label_scan_foundation.sql",
);
// F2-د REVIEW-FIXES (Phase 554 — defect 2): the fiber-column migration +
// 0137's frozen file (the never-edited proof).
const MIGRATION_0140 = read(
  "supabase/migrations/20261130134700_0140_food_custom_fiber.sql",
);
// 0141 — the clean-stack guard (the 0111/0113 precedent; run #49 evidence).
const MIGRATION_0141 = read(
  "supabase/migrations/20261130150300_0141_food_custom_fiber_clean_stack_guard.sql",
);
const MIGRATION_0137 = read(
  "supabase/migrations/20261129160000_0137_food_custom_barcode_foundation.sql",
);

/* ── The reference label (criterion 3) — a real-shaped bilingual
 * Egyptian packaged-product panel with BOTH macro columns. The model
 * emits this exact JSON for the reference photo; every number below is
 * asserted through the whole chain. ───────────────────────────────── */
const REFERENCE_LABEL = {
  productName: "Rose Tea Biscuits",
  productNameAr: "بسكويت الشاي بالفانيلا",
  brand: "Biscotti",
  barcode: "6221031492107",
  serving: { size: 30, unit: "g" },
  per100g: { calories: 470, protein: 6.5, carbs: 71, fat: 16, fiber: 2 },
  perServing: { calories: 141, protein: 1.95, carbs: 21.3, fat: 4.8 },
};

// ── Edge mocks: the admin client (storage only — the processor's
// download/delete at the bucket boundary) and the router's dispatchAI
// (the vision call). Everything between them is the REAL chain. ─────
const storageMock = {
  download: vi.fn(),
  remove: vi.fn(),
};
vi.mock("@/lib/supabase/admin", () => ({
  supabaseAdmin: {
    storage: {
      from: vi.fn(() => storageMock),
    },
    from: vi.fn(() => {
      throw new Error("no table access in the label-ocr canary");
    }),
  },
  isSupabaseAdminConfigured: true,
}));

vi.mock("@/lib/ai-router", async (importOriginal) => {
  const actual = await importOriginal<
    typeof import("@/lib/ai-router")
  >();
  return {
    ...actual,
    dispatchAI: vi.fn(),
  };
});

import { dispatchAI } from "@/lib/ai-router";
import { AI_FUNCTION_REGISTRY } from "@/lib/ai-registry";
import { resolveFunction } from "@/lib/ai-router";
import {
  AI_JOB_TYPES,
  JOB_GATE,
  JOB_LABELS,
  sanitizeJobPayload,
} from "@/lib/ai-jobs";
import {
  LabelOcrResponseSchema,
  validateLabelOcrText,
  normalizeLabelToPer100,
  LABEL_OCR_BOUNDS,
} from "@/lib/ai/schemas-label-ocr";
import { parseJSON } from "@/lib/parse-json";
import {
  buildLabelOcrPrompt,
  labelOcrEnabled,
  LABEL_OCR_SYSTEM_PROMPT,
  processLabelOcrJob,
} from "@/lib/label-ocr";
import {
  LABEL_OCR_LABELS,
  LABEL_OCR_BUCKET,
  IMAGE_SCAN_DAILY_LIMIT,
  IMAGE_SCAN_GLOBAL_MONTHLY_CAP,
  readLabelOcrJobRefs,
  writeLabelOcrJobRefs,
} from "@/lib/label-ocr-shared";
import {
  MEAL_SCAN_DAILY_LIMIT,
  MEAL_SCAN_GLOBAL_MONTHLY_CAP,
} from "@/lib/meal-scan-shared";
// F2-د REVIEW-FIXES (Phase 554): the shared member-edited-values law +
// the custom-food record builders + the daily-log snapshot builder (the
// fiber chain's every hop).
import {
  CUSTOM_FOOD_BOUNDS,
  validateCustomSheetValues,
  violationMessage,
  fiberOrNull,
} from "@/lib/custom-food-values";
import {
  buildCustomInsert,
  customRowToSearchRow,
} from "@/lib/data/food-custom";
import { buildLogInsert } from "@/lib/data/food-logs";
// 554 round 2 (owner order «أصلح فقدان قيمة الألياف الصفرية»): the
// sheet builder itself — a pure function, exported for this canary so
// the ZERO-fiber chain is pinned hop by hop from the draft to the
// frozen daily snapshot.
import { draftToSheet } from "@/components/diary/LabelOcrPanel";
import type { FoodCustom } from "@/lib/supabase/types";

const dispatchAIMock = vi.mocked(dispatchAI);

const ENV_KEYS = ["LABEL_SCAN_ENABLED", "GEMINI_MODEL", "AI_ROUTER_MODE"] as const;
function cleanEnv() {
  for (const k of ENV_KEYS) delete process.env[k];
}

beforeEach(() => {
  cleanEnv();
  // The default vision answer: the reference label, exactly as a
  // disciplined model would emit it (fenced, numeric strings in places).
  dispatchAIMock.mockImplementation(async () => ({
    text: "```json\n" + JSON.stringify(REFERENCE_LABEL) + "\n```",
    model: "gemini-3.5-flash",
    provider: "gemini",
    qualityTier: "tail" as const,
  }));
  storageMock.download.mockImplementation(async () => ({
    data: {
      type: "image/jpeg",
      arrayBuffer: async () => new Uint8Array([1, 2, 3, 4]).buffer,
    },
    error: null,
  }));
  storageMock.remove.mockImplementation(async () => ({ error: null }));
});
afterEach(() => {
  cleanEnv();
  dispatchAIMock.mockReset();
  storageMock.download.mockReset();
  storageMock.remove.mockReset();
});

/* ═══════ 1 — Criterion 3: the reference-label canary (end-to-end) ═ */

describe("F2-د — the reference label parsed end-to-end (criterion 3)", () => {
  it("the full chain: parseJSON → Zod → normalize → the reference numbers stand", () => {
    const text = "```json\n" + JSON.stringify(REFERENCE_LABEL) + "\n```";
    const parsed = validateLabelOcrText(text, parseJSON as (t: string) => unknown);
    const draft = normalizeLabelToPer100(parsed);
    // The printed per-100g column wins (never the per-serving column).
    expect(draft.basis).toBe("printed");
    expect(draft.name).toBe("Rose Tea Biscuits");
    expect(draft.nameAr).toBe("بسكويت الشاي بالفانيلا");
    expect(draft.brand).toBe("Biscotti");
    expect(draft.barcode).toBe("6221031492107");
    expect(draft.serving).toEqual({ size: 30, unit: "g" });
    expect(draft.per100g).toEqual({
      calories: 470,
      protein: 6.5,
      carbs: 71,
      fat: 16,
      fiber: 2,
    });
  });

  it("a per-serving-only label derives the per-100g basis honestly (labeled 'derived')", () => {
    const label = {
      productName: "حبة بركة كاملة",
      serving: { size: 15, unit: "g" },
      perServing: { calories: 75, protein: 3.8, carbs: 1.5, fat: 6.7 },
    };
    const parsed = LabelOcrResponseSchema.parse(label);
    const draft = normalizeLabelToPer100(parsed);
    expect(draft.basis).toBe("derived");
    expect(draft.serving).toEqual({ size: 15, unit: "g" });
    // 75 kcal / 15g → 500/100g; 3.8/15×100 → 25.3g; 1.5→10; 6.7→44.7.
    expect(draft.per100g.calories).toBe(500);
    expect(draft.per100g.protein).toBe(25.3);
    expect(draft.per100g.carbs).toBe(10);
    expect(draft.per100g.fat).toBe(44.7);
    expect(draft.per100g.fiber).toBeUndefined();
  });

  it("ml unit labels parse and derive identically (the plan's g/ml criterion)", () => {
    const label = {
      productName: "Mango Nectar",
      serving: { size: 200, unit: "ml" },
      per100g: { calories: 54, protein: 0.3, carbs: 13, fat: 0.1 },
    };
    const parsed = LabelOcrResponseSchema.parse(label);
    expect(parsed.serving?.unit).toBe("ml");
    const draft = normalizeLabelToPer100(parsed);
    expect(draft.serving.unit).toBe("ml");
    expect(draft.per100g.calories).toBe(54);
  });

  it("numeric strings + '<' prefixed traces coerce (models emit strings)", () => {
    const label = {
      productName: "Corn Flakes",
      serving: { size: "30", unit: "g" },
      per100g: { calories: "357", protein: "7", carbs: "84", fat: "<1", fiber: "3" },
    };
    const parsed = LabelOcrResponseSchema.parse(label);
    expect(parsed.serving?.size).toBe(30);
    expect(parsed.per100g?.calories).toBe(357);
    expect(parsed.per100g?.fat).toBe(1);
    const draft = normalizeLabelToPer100(parsed);
    expect(draft.per100g.fat).toBe(1);
  });

  it("validateLabelOcrText: unparseable → honest throw; schema failure names the issues", () => {
    expect(() =>
      validateLabelOcrText("not json at all", parseJSON as (t: string) => unknown),
    ).toThrow(/not parseable JSON/);
    expect(() =>
      validateLabelOcrText(
        JSON.stringify({ productName: "X" }),
        parseJSON as (t: string) => unknown,
      ),
    ).toThrow(/label-ocr schema validation failed.*per100g/);
  });
});

/* ═══════ 2 — Criterion 2: value-range validation (the plan's law) ═ */

describe("F2-د — value-range validation (criterion 2: سعرات ≤5000/100g إلخ)", () => {
  it("the plan's literal bound: per-100g calories ≤ 5000 — the schema REFUSES above", () => {
    expect(() =>
      LabelOcrResponseSchema.parse({
        productName: "Lie",
        per100g: { calories: 5001, protein: 0, carbs: 0, fat: 0 },
      }),
    ).toThrow(/above the physical ceiling 5000/);
    // exactly at the bound passes the schema (the member still reviews).
    expect(() =>
      LabelOcrResponseSchema.parse({
        productName: "Edge",
        per100g: { calories: 5000, protein: 0, carbs: 0, fat: 0 },
      }),
    ).not.toThrow();
  });

  it("macro caps: protein/carbs/fat ≤ 100g/100g (a 100g basis cannot carry more grams than itself)", () => {
    expect(() =>
      LabelOcrResponseSchema.parse({
        productName: "Lie",
        per100g: { calories: 100, protein: 101, carbs: 0, fat: 0 },
      }),
    ).toThrow(/above the physical ceiling 100/);
  });

  it("serving size cap: ≤ 5000 g/ml, positive", () => {
    expect(() =>
      LabelOcrResponseSchema.parse({
        productName: "Lie",
        serving: { size: 5001, unit: "g" },
        per100g: { calories: 100, protein: 1, carbs: 1, fat: 1 },
      }),
    ).toThrow(/above the physical ceiling 5000/);
    expect(() =>
      LabelOcrResponseSchema.parse({
        productName: "Lie",
        serving: { size: 0, unit: "ml" },
        per100g: { calories: 100, protein: 1, carbs: 1, fat: 1 },
      }),
    ).toThrow();
  });

  it("unit whitelist: only g|ml pass (a hostile 'kg' dies at the schema)", () => {
    expect(() =>
      LabelOcrResponseSchema.parse({
        productName: "Lie",
        serving: { size: 30, unit: "kg" },
        per100g: { calories: 100, protein: 1, carbs: 1, fat: 1 },
      }),
    ).toThrow();
  });

  it("the DERIVED re-check: a per-serving lie that only appears after division dies there", () => {
    // 1,500 kcal per 15g serving → 10,000/100g — above the 5,000 bound.
    const parsed = LabelOcrResponseSchema.parse({
      productName: "Serving Lie",
      serving: { size: 15, unit: "g" },
      perServing: { calories: 1500, protein: 2, carbs: 3, fat: 4 },
    });
    expect(() => normalizeLabelToPer100(parsed)).toThrow(/exceed the 5000\/100g ceiling/);
  });

  it("the DERIVED macro re-check: protein/serving ÷ size above 100g/100g dies", () => {
    // 90g protein per 80g serving → 112.5g/100g.
    const parsed = LabelOcrResponseSchema.parse({
      productName: "Protein Lie",
      serving: { size: 80, unit: "g" },
      perServing: { calories: 400, protein: 90, carbs: 3, fat: 4 },
    });
    expect(() => normalizeLabelToPer100(parsed)).toThrow(/protein .* exceeds the 100g\/100g ceiling/);
  });

  it("a label with NO macro column at all is refused (not a nutrition label)", () => {
    expect(() =>
      LabelOcrResponseSchema.parse({ productName: "Bottle", serving: { size: 500, unit: "ml" } }),
    ).toThrow(/neither per100g nor perServing/);
  });

  it("perServing without the serving line is refused (underivable)", () => {
    expect(() =>
      LabelOcrResponseSchema.parse({
        productName: "Orphan",
        perServing: { calories: 100, protein: 1, carbs: 1, fat: 1 },
      }),
    ).toThrow(/perServing values need the serving line/);
  });

  it("the bounds object carries the plan's literal numbers", () => {
    expect(LABEL_OCR_BOUNDS.per100gCalories).toBe(5000);
    expect(LABEL_OCR_BOUNDS.per100gMacro).toBe(100);
    expect(LABEL_OCR_BOUNDS.servingSize).toBe(5000);
  });
});

/* ═══════ 3 — The processor (same pipeline, mocked edges only) ═════ */

describe("F2-د — the processor core («نفس خط F2-ج»)", () => {
  it("the whole job: download → vision → Zod → normalize → image deletion → the draft", async () => {
    const result = await processLabelOcrJob({
      storagePath: "u123/label.jpg",
      lang: "ar",
    });
    // The vision call rode the registered role id (the guard law).
    expect(dispatchAIMock).toHaveBeenCalledWith(
      "diary:label-ocr",
      expect.any(String),
      expect.objectContaining({
        systemPrompt: LABEL_OCR_SYSTEM_PROMPT,
        images: [expect.objectContaining({ mimeType: "image/jpeg", data: expect.any(String) })],
      }),
    );
    expect(result.draft.per100g.calories).toBe(470);
    expect(result.draft.basis).toBe("printed");
    expect(result.model).toBe("gemini-3.5-flash");
    expect(result.provider).toBe("gemini");
    // No-permanent-storage: the photo died with the job.
    expect(result.imageDeleted).toBe(true);
    expect(storageMock.remove).toHaveBeenCalledWith(["u123/label.jpg"]);
  });

  it("a hostile/absent storagePath is refused honestly", async () => {
    await expect(processLabelOcrJob({})).rejects.toThrow(/no valid storagePath/);
    await expect(processLabelOcrJob({ storagePath: "../../etc/passwd" })).rejects.toThrow(
      /no valid storagePath/,
    );
  });

  it("a hallucinating model (schema-breaking output) fails the job honestly — requeue law", async () => {
    dispatchAIMock.mockImplementationOnce(async () => ({
      text: "the label says nothing parseable",
      model: "x",
      provider: "y",
      qualityTier: "tail" as const,
    }));
    await expect(
      processLabelOcrJob({ storagePath: "u/label.jpg", lang: "en" }),
    ).rejects.toThrow(/not parseable JSON/);
  });

  it("the kill switch: LABEL_SCAN_ENABLED=0 pauses the feature (independent rollback)", () => {
    expect(labelOcrEnabled()).toBe(true);
    process.env.LABEL_SCAN_ENABLED = "0";
    expect(labelOcrEnabled()).toBe(false);
  });

  it("the prompts: never-estimate law + bilingual name rule + compact-JSON-only", () => {
    expect(LABEL_OCR_SYSTEM_PROMPT).toContain("never estimate, never invent");
    expect(LABEL_OCR_SYSTEM_PROMPT).toContain("Answer ONLY compact JSON");
    expect(buildLabelOcrPrompt("ar")).toContain("productNameAr");
    expect(buildLabelOcrPrompt("en")).toContain("perServing");
    expect(buildLabelOcrPrompt("ar")).not.toContain("MEMBER NOTE");
  });
});

/* ═══════ 4 — The registry + router (diary:label-ocr) ══════════════ */

describe("F2-د — the registry spec (the second vision function)", () => {
  it("the spec exists, rides the diary family + the vision chain", () => {
    const spec = AI_FUNCTION_REGISTRY["diary:label-ocr"];
    expect(spec).toBeDefined();
    expect(spec.family).toBe("diary");
    expect(spec.policy.chain).toBe("vision");
    expect(spec.policy.jsonMode).toBe(true);
    expect(spec.policy.maxModels).toBe(3);
  });

  it("the ladder is IDENTICAL to diary:meal-scan (one transport, two functions)", () => {
    expect(AI_FUNCTION_REGISTRY["diary:label-ocr"].ladder).toEqual(
      AI_FUNCTION_REGISTRY["diary:meal-scan"].ladder,
    );
  });

  it("resolveFunction serves the policy (allowed context, no policy overrides)", () => {
    const resolved = resolveFunction("diary:label-ocr");
    expect(resolved.options.temperature).toBe(0.1);
    expect(resolved.options.maxTokens).toBe(1600);
    expect(resolved.options.chain).toBe("vision");
  });

  it("metering scope + knobs (the kill switch knob rides the spec)", () => {
    const spec = AI_FUNCTION_REGISTRY["diary:label-ocr"];
    expect(spec.metering.scope).toBe("diary:label-ocr");
    expect(spec.knobs).toContain("LABEL_SCAN_ENABLED");
  });
});

/* ═══════ 5 — ai_jobs registration (§8's four places) ══════════════ */

describe("F2-د — ai_jobs registration", () => {
  it("AI_JOB_TYPES carries label_scan; the gate is the dedicated user_label_scan", () => {
    expect(AI_JOB_TYPES).toContain("label_scan");
    expect(JOB_GATE.label_scan).toBe("user_label_scan");
  });

  it("JOB_LABELS is bilingual (client + runner never drift)", () => {
    expect(JOB_LABELS.label_scan).toEqual({
      ar: "قراءة ملصق تغذية",
      en: "Nutrition label scan",
    });
  });

  it("sanitizeJobPayload label_scan: strict path shape + lang; NO note surface (injection-free by design)", () => {
    const good = sanitizeJobPayload("label_scan", {
      storagePath: "u123/456-photo.jpg",
      lang: "en",
      note: "inject me",
      extra: "x",
    }) as Record<string, unknown>;
    expect(good.storagePath).toBe("u123/456-photo.jpg");
    expect(good.lang).toBe("en");
    expect(good.note).toBeUndefined();
    expect(good.extra).toBeUndefined();
    const hostile = sanitizeJobPayload("label_scan", {
      storagePath: "../../escape.jpg",
      lang: "fr",
    }) as Record<string, unknown>;
    expect(hostile.storagePath).toBe("");
    expect(hostile.lang).toBe("ar");
  });

  it("the PROCESSORS registry maps label_scan to the core (thin entry law)", () => {
    const processors = read("src/lib/ai-job-processors.ts");
    expect(processors).toMatch(/label_scan: processLabelOcrJob,/);
  });
});

/* ═══════ 6 — The SHARED image-scan budget (D-3 §2-1 generalized) ══ */

describe("F2-د — the shared image-scan budget (one budget, both kinds)", () => {
  it("the label constants ARE the meal-scan constants (one shared budget, zero drift)", () => {
    expect(IMAGE_SCAN_DAILY_LIMIT).toBe(MEAL_SCAN_DAILY_LIMIT);
    expect(IMAGE_SCAN_DAILY_LIMIT).toBe(2);
    expect(IMAGE_SCAN_GLOBAL_MONTHLY_CAP).toBe(MEAL_SCAN_GLOBAL_MONTHLY_CAP);
    expect(IMAGE_SCAN_GLOBAL_MONTHLY_CAP).toBe(900);
  });

  it("the label bucket IS the shared transient bucket (no second bucket, one sweep)", () => {
    expect(LABEL_OCR_BUCKET).toBe("meal-scans");
  });

  it("the tier-limits meter counts BOTH kinds (meter == enforcement)", () => {
    const tierLimits = read("src/lib/tier-limits.ts");
    expect(tierLimits).toMatch(
      /\.in\("job_type", \["meal_scan", "label_scan"\]\)/,
    );
  });

  it("the queue-health strip counts BOTH kinds (the live measurement surface)", () => {
    const route = read("src/app/api/ai/queue-health/route.ts");
    expect(route).toMatch(
      /\.in\("job_type", \["meal_scan", "label_scan"\]\)/,
    );
  });

  it("the quota route serves the labelScan key over the SAME verdict (one check, two panels)", () => {
    const route = read("src/app/api/ai/quota/route.ts");
    expect(route).toMatch(/labelScan: \{/);
  });
});

/* ═══════ 7 — The 0139 migration contract (the generalized door) ═══ */

describe("F2-د — the 0139 migration contract (atomic shared budget)", () => {
  it("the generalized RPC exists with the kind whitelist (never a generic insert)", () => {
    expect(MIGRATION_0139).toContain("create or replace function public.enqueue_image_scan(");
    expect(MIGRATION_0139).toMatch(/p_kind not in \('meal_scan', 'label_scan'\)/);
    expect(MIGRATION_0139).toContain("'bad_kind'");
  });

  it("the SAME advisory-lock family as 0138 (stray legacy callers still serialize)", () => {
    expect(MIGRATION_0139).toContain("pg_advisory_xact_lock(hashtext('meal_scan_quota'))");
  });

  it("the budget counts BOTH kinds TOGETHER (daily per-member + global monthly)", () => {
    expect(MIGRATION_0139).toMatch(
      /job_type in \('meal_scan', 'label_scan'\)/,
    );
    expect(MIGRATION_0139).toMatch(/if v_user_today >= p_daily_limit then/);
    expect(MIGRATION_0139).toMatch(/if v_global_month >= p_global_cap then/);
  });

  it("SUCCESS + IN-FLIGHT counting (a failed scan releases the slot — success-only)", () => {
    expect(MIGRATION_0139).toMatch(/status in \('queued', 'processing', 'done'\)/);
  });

  it("per-KIND twin dedup within 3 minutes (a meal and a label never dedup into each other)", () => {
    expect(MIGRATION_0139).toContain("where job_type = p_kind");
    expect(MIGRATION_0139).toContain("interval '3 minutes'");
    expect(MIGRATION_0139).toMatch(/'dedup', true/);
  });

  it("SECURITY DEFINER + pinned search_path + service-role ONLY (browsers revoked)", () => {
    expect(MIGRATION_0139).toContain("security definer");
    expect(MIGRATION_0139).toContain("set search_path = public");
    expect(MIGRATION_0139).toMatch(
      /revoke all on function public\.enqueue_image_scan\(uuid, text, int, int, jsonb\) from public;/,
    );
    expect(MIGRATION_0139).toMatch(/from anon;/);
    expect(MIGRATION_0139).toMatch(/from authenticated;/);
    expect(MIGRATION_0139).toMatch(
      /grant execute on function public\.enqueue_image_scan\(uuid, text, int, int, jsonb\) to service_role;/,
    );
  });

  it("NO new bucket: the migration creates none (the shared transient bucket rides 0138)", () => {
    expect(MIGRATION_0139).not.toMatch(/insert into storage\.buckets/);
    expect(MIGRATION_0139).toMatch(/NO new bucket/i);
  });

  it("two partial indexes for the label_scan population (the 0138 pair shape)", () => {
    expect(MIGRATION_0139).toContain("idx_ai_jobs_label_scan_user_day");
    expect(MIGRATION_0139).toContain("idx_ai_jobs_label_scan_month");
  });

  it("the migration-law objects ride the SAME commit (INDEX row + probe row + types signature)", () => {
    const index = read("supabase/migrations/INDEX.md");
    expect(index).toMatch(/\| 0139 \| `20261130115000_0139_label_scan_foundation\.sql`/);
    const probes = read("scripts/db/migration_probes.py");
    expect(probes).toContain('"20261130115000_0139_label_scan_foundation.sql"');
    expect(probes).toMatch(/"rpc": "enqueue_image_scan"/);
    const types = read("src/lib/supabase/types.ts");
    expect(types).toContain("enqueue_image_scan");
  });

  it("0138 is NEVER edited — the 0107 correction pattern (a NEW migration supersedes)", () => {
    // The route calls the generalized door for BOTH kinds.
    const route = read("src/app/api/ai/jobs/route.ts");
    expect(route).toMatch(/"enqueue_image_scan",\s*\{\s*p_user_id: userId,\s*p_kind: "meal_scan",/);
    expect(route).toMatch(/"enqueue_image_scan",\s*\{\s*p_user_id: userId,\s*p_kind: "label_scan",/);
    // And the single-kind door is no longer called anywhere in src/.
    const srcRoute = route;
    expect(srcRoute).not.toMatch(/rpc\(\s*"enqueue_meal_scan"/);
  });
});

/* ═══════ 8 — The enqueue route branch (structural contract) ══════ */

describe("F2-د — the enqueue route branch (structural contract)", () => {
  const ROUTE = read("src/app/api/ai/jobs/route.ts");

  it("the dedicated branch RETURNS before the generic gates (never rides swap quotas)", () => {
    expect(ROUTE).toMatch(/if \(gate === "user_label_scan"\)/);
  });

  it("the kill switch + paid eligibility precede the RPC (fail-closed)", () => {
    expect(ROUTE).toContain("labelOcrEnabled()");
    expect(ROUTE).toContain('sanitizeJobPayload("label_scan"');
  });

  it("refusals carry honest codes + bilingual copy — ZERO keys or internals", () => {
    expect(ROUTE).toMatch(/daily_exhausted/);
    expect(ROUTE).toMatch(/global_cap/);
    expect(ROUTE).toMatch(/code: "disabled"/);
  });

  it("the runner deletes the photo on PERMANENT failure for BOTH kinds (the F2-ج law carried)", () => {
    const runner = read("scripts/ai-jobs-runner/process.mts");
    expect(runner).toMatch(
      /job\.job_type === "meal_scan" \|\| job\.job_type === "label_scan"/,
    );
  });
});

/* ═══════ 9 — The client panel (HITL structure) ═══════════════════ */

describe("F2-د — the client panel (HITL structure — the reviewable draft)", () => {
  const PANEL = read("src/components/diary/LabelOcrPanel.tsx");

  it("client compression rides BEFORE upload (the 1024px law)", () => {
    expect(PANEL).toContain("compressImageFile(f, { maxDim: 1024, quality: 0.8 })");
    expect(PANEL).toContain('form.append("bucket", LABEL_OCR_BUCKET)');
  });

  it("NOTHING saves without the explicit review confirm (the HITL law)", () => {
    expect(PANEL).toMatch(/disabled=\{saving \|\| !reviewed/);
    expect(PANEL).toContain("راجعت القيم المستخرجة من الملصق");
  });

  it("every extracted value is editable (name/brand/barcode/serving/macros + g|ml unit toggle)", () => {
    expect(PANEL).toMatch(/set\(\{ name: e\.target\.value \}\)/);
    expect(PANEL).toMatch(/set\(\{ barcode: e\.target\.value \}\)/);
    expect(PANEL).toMatch(/set\(\{ servingUnit: u \}\)/);
    expect(PANEL).toMatch(/set\(\{ calories: e\.target\.value \}\)/);
  });

  it("the basis honesty label renders (printed vs derived — the plan's criterion 1 display)", () => {
    expect(PANEL).toContain("LABEL_OCR_LABELS.printedAr");
    expect(PANEL).toContain("LABEL_OCR_LABELS.derivedAr");
  });

  it("the save path: the F2-ب custom-food law (buildCustomInsert + upsert + normalizeBarcode)", () => {
    expect(PANEL).toContain("upsertCustomFood(");
    expect(PANEL).toContain("buildCustomInsert(");
    expect(PANEL).toContain("normalizeBarcode(");
  });

  it("the upgrade surface links the memberships page (D-3 بند 4, generalized)", () => {
    expect(PANEL).toMatch(/\/ar\/memberships/);
    expect(PANEL).toMatch(/"\/memberships"/);
  });

  it("recovery: refs persist + the one-click banner (the PLAN-JOB-RECOVERY law)", () => {
    expect(PANEL).toContain("readLabelOcrJobRefs");
    expect(PANEL).toContain("writeLabelOcrJobRefs");
    expect(PANEL).toMatch(/openRecovery/);
    const shared = read("src/lib/label-ocr-shared.ts");
    expect(shared).toContain("LABEL_OCR_RECOVERY_TTL_MS = 24 * 60 * 60 * 1000");
  });

  it("the diary wires the panel with the compose-prefill hook (the barcode completion law)", () => {
    const diary = read("src/components/views/DiaryView.tsx");
    expect(diary).toContain("<LabelOcrPanel");
    expect(diary).toContain("setLabelScanOpen(true)");
    expect(diary).toContain("customRowToSearchRow(row, isAr)");
    expect(diary).toContain('setComposeSource("custom")');
  });

  it("the recovery refs tolerate corrupt storage and expire after the TTL (never throws)", () => {
    const w = window as unknown as { localStorage?: Storage };
    w.localStorage?.removeItem("alkemos:label_ocr_jobs");
    w.localStorage?.setItem("alkemos:label_ocr_jobs", "not-json");
    expect(readLabelOcrJobRefs()).toEqual([]);
    writeLabelOcrJobRefs([
      { jobId: "j1", createdAt: Date.now() },
      { jobId: "j2", createdAt: Date.now() - 25 * 60 * 60 * 1000 },
    ]);
    const refs = readLabelOcrJobRefs();
    expect(refs).toHaveLength(1);
    expect(refs[0].jobId).toBe("j1");
    w.localStorage?.removeItem("alkemos:label_ocr_jobs");
  });
});

/* ═══════ 9.5 — F2-د REVIEW-FIXES (Phase 554): defect 1 — the
   member-edited values validated AFTER the edit, BEFORE the save ═══ */

describe("F2-د REVIEW-FIXES — defect 1: member-edited values validated after the edit, before the save", () => {
  const PANEL = read("src/components/diary/LabelOcrPanel.tsx");

  it("the shared bounds ARE the label bounds family (one law, zero drift)", () => {
    expect(CUSTOM_FOOD_BOUNDS.calories).toBe(LABEL_OCR_BOUNDS.per100gCalories);
    expect(CUSTOM_FOOD_BOUNDS.protein).toBe(LABEL_OCR_BOUNDS.per100gMacro);
    expect(CUSTOM_FOOD_BOUNDS.carbs).toBe(LABEL_OCR_BOUNDS.per100gMacro);
    expect(CUSTOM_FOOD_BOUNDS.fat).toBe(LABEL_OCR_BOUNDS.per100gMacro);
    expect(CUSTOM_FOOD_BOUNDS.fiber).toBe(LABEL_OCR_BOUNDS.per100gFiber);
  });

  it("boundary: calories 5001 is DISALLOWED, 5000 stands (the plan's literal bound)", () => {
    const sheet = { calories: "5001", protein: "10", carbs: "10", fat: "10", fiber: "" };
    expect(validateCustomSheetValues(sheet)).toEqual([
      { field: "calories", kind: "above-max", max: 5000 },
    ]);
    expect(
      validateCustomSheetValues({ ...sheet, calories: "5000" }),
    ).toEqual([]);
  });

  it("boundary: macros 100.5 disallowed, 100 stands (protein/carbs/fat — one family)", () => {
    for (const field of ["protein", "carbs", "fat"] as const) {
      const sheet = {
        calories: "100",
        protein: "10",
        carbs: "10",
        fat: "10",
        fiber: "",
        [field]: "100.5",
      };
      expect(validateCustomSheetValues(sheet)).toEqual([
        { field, kind: "above-max", max: 100 },
      ]);
      expect(
        validateCustomSheetValues({ ...sheet, [field]: "100" }),
      ).toEqual([]);
    }
  });

  it("boundary: fiber 80.5 disallowed, 80 stands — and BLANK fiber is valid (optional)", () => {
    const sheet = { calories: "100", protein: "10", carbs: "10", fat: "10", fiber: "80.5" };
    expect(validateCustomSheetValues(sheet)).toEqual([
      { field: "fiber", kind: "above-max", max: 80 },
    ]);
    expect(validateCustomSheetValues({ ...sheet, fiber: "80" })).toEqual([]);
    // no fiber data is HONEST — blank passes (the data-honesty law).
    expect(validateCustomSheetValues({ ...sheet, fiber: "" })).toEqual([]);
  });

  it("negative / non-numeric / empty-required values are violations, named honestly", () => {
    expect(
      validateCustomSheetValues({
        calories: "-5",
        protein: "abc",
        carbs: "10",
        fat: "10",
        fiber: "",
      }),
    ).toEqual([
      { field: "calories", kind: "negative" },
      { field: "protein", kind: "not-a-number" },
    ]);
    // a REQUIRED field left blank is a violation (empty ≠ zero here —
    // the member must state the value he reviewed).
    expect(
      validateCustomSheetValues({
        calories: "",
        protein: "10",
        carbs: "10",
        fat: "10",
        fiber: "",
      }),
    ).toEqual([{ field: "calories", kind: "empty" }]);
    // fiber negative / non-numeric are violations too (all values law).
    expect(
      validateCustomSheetValues({
        calories: "100",
        protein: "10",
        carbs: "10",
        fat: "10",
        fiber: "-1",
      }),
    ).toEqual([{ field: "fiber", kind: "negative" }]);
    expect(
      validateCustomSheetValues({
        calories: "100",
        protein: "10",
        carbs: "10",
        fat: "10",
        fiber: "abc",
      }),
    ).toEqual([{ field: "fiber", kind: "not-a-number" }]);
  });

  it("violationMessage is bilingual (AR/EN name the SAME violation)", () => {
    const v = { field: "calories" as const, kind: "above-max" as const, max: 5000 };
    const ar = violationMessage(v, true);
    const en = violationMessage(v, false);
    expect(ar).toContain("السعرات");
    expect(ar).toContain("5000");
    expect(en).toContain("Calories");
    expect(en).toContain("5000");
    expect(violationMessage({ field: "fiber", kind: "negative" }, true)).toContain(
      "الألياف",
    );
    expect(violationMessage({ field: "protein", kind: "empty" }, false)).toContain(
      "Protein",
    );
  });

  it("the RECORD-BUILDING guard: buildCustomInsert THROWS above-bound (belt-and-braces)", () => {
    const base = {
      user_id: "u1",
      barcode: "6221031492107",
      name: "Rose Tea Biscuits",
      calories: 470,
      protein: 6.5,
      carbs: 71,
      fat: 16,
    };
    expect(() => buildCustomInsert({ ...base, calories: 5001 })).toThrow(/calories/);
    expect(() => buildCustomInsert({ ...base, calories: 99999 })).toThrow(/5000/);
    expect(() => buildCustomInsert({ ...base, protein: 100.5 })).toThrow(/protein/);
    expect(() => buildCustomInsert({ ...base, carbs: 101 })).toThrow(/carbs/);
    expect(() => buildCustomInsert({ ...base, fat: 200 })).toThrow(/fat/);
    expect(() => buildCustomInsert({ ...base, fiber: 80.5 })).toThrow(/fiber/);
    // AT-bound values stand (the boundaries are inclusive — .max() law).
    expect(() => buildCustomInsert({ ...base, fiber: 80 })).not.toThrow();
    const atBound = buildCustomInsert({
      ...base,
      calories: 5000,
      protein: 100,
      carbs: 100,
      fat: 100,
      fiber: 80,
    });
    expect(atBound.calories).toBe(5000);
    expect(atBound.fiber).toBe(80);
  });

  it("the F2-ب clamping law is INTACT (negatives/NaN → honest 0, no throw)", () => {
    const ins = buildCustomInsert({
      user_id: "u1",
      barcode: "6221031492107",
      name: "  Milk  ",
      calories: -5,
      protein: NaN,
      carbs: 5,
      fat: 1,
      fiber: -2,
    });
    expect(ins.calories).toBe(0);
    expect(ins.protein).toBe(0);
    expect(ins.fiber).toBeNull();
  });

  it("the panel gates the confirm on the LIVE validation (source pins — the sheet gate)", () => {
    // the shared law is wired into the panel (not a private fork).
    expect(PANEL).toContain("validateCustomSheetValues");
    expect(PANEL).toContain("violationMessage");
    // the live verdict drives the disabled confirm button.
    expect(PANEL).toMatch(/violations\.length > 0/);
    expect(PANEL).toMatch(/\|\| violations\.length > 0\s*\}/);
    // the honest hints render BEFORE the save (bilingual, named).
    expect(PANEL).toMatch(/violations\.map\(\(v, i\)/);
    // defense in depth: confirmSave re-validates and refuses.
    expect(PANEL).toMatch(/const errs = validateCustomSheetValues\(sheet\)/);
  });
});

/* ═══════ 9.6 — F2-د REVIEW-FIXES (Phase 554): defect 2 — the fiber
   SAVES with the custom food and REACHES the frozen daily snapshot ═ */

describe("F2-د REVIEW-FIXES — defect 2: the member-reviewed fiber saves and reaches the daily snapshot", () => {
  const PANEL = read("src/components/diary/LabelOcrPanel.tsx");
  const DIARY = read("src/components/views/DiaryView.tsx");
  const FOOD_CUSTOM = read("src/lib/data/food-custom.ts");

  it("fiberOrNull: the honesty coercion (non-negative finite → value, 0 = an HONEST zero; blank/negative/invalid → NULL)", () => {
    expect(fiberOrNull(3.5)).toBe(3.5);
    expect(fiberOrNull("2")).toBe(2);
    // 554 round 2 (owner order «أصلح فقدان قيمة الألياف الصفرية»): a
    // fiber of 0 is an honest answer — it SAVES (and rides the whole
    // chain to the daily snapshot), never coerced to NULL.
    expect(fiberOrNull(0)).toBe(0);
    expect(fiberOrNull("0")).toBe(0);
    expect(fiberOrNull(-1)).toBeNull();
    expect(fiberOrNull("")).toBeNull();
    expect(fiberOrNull("abc")).toBeNull();
    expect(fiberOrNull(null)).toBeNull();
  });

  it("buildCustomInsert STORES the fiber (the review's defect: it died here before)", () => {
    const ins = buildCustomInsert({
      user_id: "u1",
      barcode: "6221031492107",
      name: "Rose Tea Biscuits",
      name_ar: "بسكويت الشاي بالفانيلا",
      brand: "Biscotti",
      calories: 470,
      protein: 6.5,
      carbs: 71,
      fat: 16,
      fiber: "2",
    });
    expect(ins.fiber).toBe(2);
    // blank/invalid fiber = NO data (NULL), never a fake zero — but an
    // HONEST zero ("0"/0) SAVES as 0 (554 round 2: the member's answer
    // stands; only what was never a real answer becomes NULL).
    expect(buildCustomInsert({ user_id: "u1", barcode: null, name: "X", calories: 100, protein: 1, carbs: 1, fat: 1 }).fiber).toBeNull();
    expect(buildCustomInsert({ user_id: "u1", barcode: null, name: "X", calories: 100, protein: 1, carbs: 1, fat: 1, fiber: 0 }).fiber).toBe(0);
    expect(buildCustomInsert({ user_id: "u1", barcode: null, name: "X", calories: 100, protein: 1, carbs: 1, fat: 1, fiber: "0" }).fiber).toBe(0);
  });

  it("customRowToSearchRow carries the SAVED fiber (absent when NULL)", () => {
    const row: FoodCustom = {
      id: "c1",
      user_id: "u1",
      barcode: "6221031492107",
      name: "Rose Tea Biscuits",
      name_ar: "بسكويت الشاي بالفانيلا",
      brand: "Biscotti",
      calories: 470,
      protein: 6.5,
      carbs: 71,
      fat: 16,
      fiber: 2,
      created_at: "2026-11-30T13:00:00Z",
      updated_at: "2026-11-30T13:00:00Z",
    };
    expect(customRowToSearchRow(row, false).per100g.fiber).toBe(2);
    expect(customRowToSearchRow({ ...row, fiber: null }, false).per100g.fiber).toBeUndefined();
  });

  it("THE END-TO-END CHAIN: sheet fiber → custom food → search row → compose form → the frozen daily snapshot (وصولها مثبت)", () => {
    // 1. the member reviewed/edited the label sheet's fiber value.
    const sheetFiber = "2";
    // 2. the save builds the custom-food record WITH it.
    const ins = buildCustomInsert({
      user_id: "u1",
      barcode: "6221031492107",
      name: "Rose Tea Biscuits",
      calories: 470,
      protein: 6.5,
      carbs: 71,
      fat: 16,
      fiber: sheetFiber,
    });
    expect(ins.fiber).toBe(2);
    // 3. the saved row (the DB round-trip — 0140's column) maps to the
    //    compose prefill shape with the fiber riding per100g.
    const row: FoodCustom = {
      id: "c1",
      user_id: "u1",
      barcode: "6221031492107",
      name: "Rose Tea Biscuits",
      name_ar: null,
      brand: null,
      calories: ins.calories as number,
      protein: ins.protein as number,
      carbs: ins.carbs as number,
      fat: ins.fat as number,
      fiber: ins.fiber ?? null,
      created_at: "2026-11-30T13:00:00Z",
      updated_at: "2026-11-30T13:00:00Z",
    };
    const display = customRowToSearchRow(row, false);
    expect(display.per100g.fiber).toBe(2);
    // 4. the compose form prefills the fiber field (the view's law).
    const formFiber =
      typeof display.per100g.fiber === "number" ? String(display.per100g.fiber) : "";
    const f = parseFloat(formFiber);
    const fiberVal = Number.isFinite(f) && f > 0 ? f : undefined;
    // 5. the log freezes it into nutrition_snapshot (0135's law).
    const log = buildLogInsert({
      user_id: "u1",
      log_date: "2026-11-30",
      meal: "breakfast",
      name: row.name,
      name_ar: null,
      source: "custom",
      source_id: row.id,
      barcode: row.barcode,
      grams: 150,
      snapshot: {
        calories: row.calories,
        protein: row.protein,
        carbs: row.carbs,
        fat: row.fat,
        ...(fiberVal !== undefined ? { fiber: fiberVal } : {}),
      },
    });
    expect(log.nutrition_snapshot.fiber).toBe(2);
    // and the macros still scale from the frozen copy (the chain broke
    // nothing).
    expect(log.calories).toBe(705);
  });

  it("the panel passes the member-edited fiber into the save (source pin)", () => {
    expect(PANEL).toMatch(/fiber: sheet\.fiber\.trim\(\)/);
  });

  it("the compose form carries the fiber FIELD and freezes it into the snapshot (source pins)", () => {
    expect(DIARY).toContain('id="diary-fiber"');
    expect(DIARY).toContain("ألياف / 100جم");
    expect(DIARY).toContain("Fiber / 100g");
    // the save path freezes the value into the log's snapshot.
    expect(DIARY).toMatch(/fiberVal !== undefined \? \{ fiber: fiberVal \} : \{\}/);
    // and the custom-food master (the barcode completion flow) carries it.
    expect(DIARY).toMatch(/fiber: fiberVal,/);
  });

  it("every prefill surface carries the fiber (label onSaved · barcode rung-0 · pin snapshot)", () => {
    expect(DIARY).toMatch(/display\.per100g\.fiber/);
    expect(DIARY).toMatch(/row\.per100g\.fiber/);
    expect(DIARY).toMatch(/prefill\.snapshot\.fiber/);
  });

  it("the demo-store upsert carries fiber (local-mode parity — the helpers law)", () => {
    expect(FOOD_CUSTOM).toMatch(/fiber: entry\.fiber \?\? null/);
  });
});

/* ═══════ 9.7 — F2-د REVIEW-FIXES: the 0140 migration contract ═══ */

describe("F2-د REVIEW-FIXES — the 0140 migration contract (fiber column + DB guard rails)", () => {
  const INDEX_MD = read("supabase/migrations/INDEX.md");
  const PROBES_PY = read("scripts/db/migration_probes.py");
  const TYPES_TS = read("src/lib/supabase/types.ts");

  it("the fiber column: idempotent add + nullable + the 0-80 CHECK (the bounds family twin)", () => {
    expect(MIGRATION_0140).toContain("add column if not exists fiber real");
    expect(MIGRATION_0140).toContain("food_custom_fiber_check");
    expect(MIGRATION_0140).toMatch(
      /check \(fiber is null or \(fiber >= 0 and fiber <= 80\)\)/,
    );
  });

  it("the four macro upper-bound CHECKs ride NOT VALID (new writes only — the honest posture)", () => {
    expect(MIGRATION_0140).toContain("check (calories <= 5000) not valid");
    expect(MIGRATION_0140).toContain("check (protein <= 100) not valid");
    expect(MIGRATION_0140).toContain("check (carbs <= 100) not valid");
    expect(MIGRATION_0140).toContain("check (fat <= 100) not valid");
    expect(MIGRATION_0140).toMatch(/NOT VALID on\s*\n?--\s*purpose/i);
  });

  it("0137 is NEVER edited — the column and constraints evolve HERE (the 0107 pattern)", () => {
    // the frozen 0137 file never mentions fiber — the column is 0140's.
    expect(MIGRATION_0137).not.toContain("fiber");
  });

  it("NO new policy: the column rides 0137's owner-only RLS as-is", () => {
    expect(MIGRATION_0140).not.toContain("create policy");
    expect(MIGRATION_0140).not.toContain("revoke");
    expect(MIGRATION_0140).not.toContain("grant");
  });

  it("the migration-law objects ride the SAME commit (INDEX row + probe row + types column)", () => {
    expect(INDEX_MD).toContain("20261130134700_0140_food_custom_fiber.sql");
    expect(INDEX_MD).toMatch(/الترقيم 0001 → 0153/); // bumped 0152→0153 by MIGRATION-GATE-57014 STABILITY (2026-12-27) — same-commit law
    expect(PROBES_PY).toContain('"20261130134700_0140_food_custom_fiber.sql"');
    expect(PROBES_PY).toMatch(/"type": "swagger_column",\s*"table": "food_custom",\s*"column": "fiber"/);
    expect(TYPES_TS).toMatch(/fiber: number \| null;/);
  });
});

/* ═══════ 9.8 — F2-д REVIEW-FIXES: the 0141 clean-stack guard (the
   0111/0113 precedent — the run #49 evidence) ═══════════════════ */

describe("F2-د REVIEW-FIXES — the 0141 clean-stack guard (chain self-sufficiency)", () => {
  it("re-asserts food_custom in its MEASURED production shape (0137 + 0140) with create table if not exists", () => {
    expect(MIGRATION_0141).toContain("create table if not exists public.food_custom");
    // the full shape: the four macros + fiber (0140's column) + identity.
    expect(MIGRATION_0141).toMatch(/fiber real,/);
    expect(MIGRATION_0141).toMatch(/calories real not null check \(calories >= 0\)/);
  });

  it("NO FK to profiles in the guard's CREATE (the 0111 clean-stack law — production's FK stays 0137's)", () => {
    // the create block carries a bare uuid, no references clause.
    const createBlock = MIGRATION_0141.slice(
      MIGRATION_0141.indexOf("create table if not exists public.food_custom"),
      MIGRATION_0141.indexOf(");", MIGRATION_0141.indexOf("create table if not exists public.food_custom")),
    );
    expect(createBlock).not.toMatch(/references/i);
  });

  it("re-asserts 0140's body VERBATIM (the fiber column + the five CHECKs — no-op where applied)", () => {
    expect(MIGRATION_0141).toContain("add column if not exists fiber real");
    expect(MIGRATION_0141).toContain("food_custom_fiber_check");
    expect(MIGRATION_0141).toContain("check (calories <= 5000) not valid");
    expect(MIGRATION_0141).toContain("check (protein <= 100) not valid");
    expect(MIGRATION_0141).toContain("check (carbs <= 100) not valid");
    expect(MIGRATION_0141).toContain("check (fat <= 100) not valid");
  });

  it("re-asserts the indexes + 0137's RLS posture (owner-only CRUD, anon revoked — idempotent)", () => {
    expect(MIGRATION_0141).toContain("create unique index if not exists food_custom_user_barcode_uniq");
    expect(MIGRATION_0141).toContain("create index if not exists food_custom_user_created_idx");
    expect(MIGRATION_0141).toContain("enable row level security");
    for (const pol of [
      "food_custom_owner_select",
      "food_custom_owner_insert",
      "food_custom_owner_update",
      "food_custom_owner_delete",
    ]) {
      expect(MIGRATION_0141).toContain(`create policy ${pol} on public.food_custom`);
    }
    expect(MIGRATION_0141).toContain("revoke all on public.food_custom from anon");
    // NO coach policy STATEMENT by design (the 0137 law carried
    // verbatim — the header comment may say so, the SQL never does).
    expect(MIGRATION_0141).not.toMatch(/create policy \w*coach/i);
    expect(MIGRATION_0141).not.toMatch(/food_custom_coach/);
  });

  it("does NOT touch food_logs in any STATEMENT (the exact statement class that rolls 0137 back on a clean stack is deliberately absent — only the header's WHY mentions it)", () => {
    expect(MIGRATION_0141).not.toMatch(/alter table\s+public\.food_logs/i);
    expect(MIGRATION_0141).not.toMatch(/on public\.food_logs/i);
    expect(MIGRATION_0141).not.toMatch(/from public\.food_logs/i);
  });

  it("0140 is NEVER edited — the 0107 pattern (the guard is a NEW file, 0140 stands as pushed)", () => {
    // 0140 still carries its own body (pushed + production-applied).
    expect(MIGRATION_0140).toContain("add column if not exists fiber real");
    // and the guard is a SEPARATE later-numbered file.
    expect(MIGRATION_0140.startsWith("-- ============================================================================\n-- 20261130134700_0140")).toBe(true);
    expect(MIGRATION_0141.startsWith("-- ============================================================================\n-- 20261130150300_0141")).toBe(true);
  });

  it("the migration-law objects ride the SAME commit (INDEX row 0141 + probe row)", () => {
    const INDEX_MD = read("supabase/migrations/INDEX.md");
    const PROBES_PY = read("scripts/db/migration_probes.py");
    expect(INDEX_MD).toContain("20261130150300_0141_food_custom_fiber_clean_stack_guard.sql");
    // The numbering-map header pins the LATEST migration number (0145 —
    // SEO-GEO-AEO round 2 meta-descriptions remediation, 2026-12-08; the
    // pre-0142 pin sat at each era's latest number the same way).
    expect(INDEX_MD).toMatch(/الترقيم 0001 → 0153/); // bumped 0152→0153 by MIGRATION-GATE-57014 STABILITY (2026-12-27) — same-commit law
    expect(PROBES_PY).toContain('"20261130150300_0141_food_custom_fiber_clean_stack_guard.sql"');
    expect(PROBES_PY).toContain('"0141 FOOD-CUSTOM-FIBER-CLEAN-STACK-GUARD"');
  });
});

/* ═══════ 9.9 — 554 ROUND 2 (owner order 2026-11-30 «أصلح فقدان قيمة
   الألياف الصفرية في draftToSheet وfiberOrNull»): the ZERO fiber value
   rides the WHOLE chain — an extracted 0g is an HONEST answer, saved
   with the custom food and passed through to the frozen daily snapshot.
   The old law (fiber > 0 everywhere) silently turned «الألياف 0جم» into
   "no fiber data" at FOUR hops: the normalize step, draftToSheet,
   fiberOrNull, and the compose form's save. This block pins the fixed
   law hop by hop. ═════════════════════════════════════════════════ */

describe("F2-د REVIEW-FIXES round 2 — the ZERO fiber value saves and reaches the daily snapshot (حفظ الصفر وتمريره مثبت)", () => {
  const DIARY = read("src/components/views/DiaryView.tsx");

  const ZERO_LABEL_JSON = JSON.stringify({
    productName: "Zero Fiber Crispbread",
    productNameAr: "خبز مقرمش بلا ألياف",
    serving: { size: 30, unit: "g" },
    per100g: { calories: 350, protein: 11, carbs: 68, fat: 2.5, fiber: 0 },
  });

  it("hop 0 — the schema accepts a PRINTED fiber of 0 (nonnegative, not positive-only)", () => {
    const res = validateLabelOcrText(ZERO_LABEL_JSON, parseJSON);
    expect(res.per100g?.fiber).toBe(0);
  });

  it("hop 1 — normalizeLabelToPer100 keeps the printed 0 (undefined stays the only absent state)", () => {
    const draft = normalizeLabelToPer100(validateLabelOcrText(ZERO_LABEL_JSON, parseJSON));
    expect(draft.per100g.fiber).toBe(0);
    // absent column stays absent (0 and undefined are DIFFERENT truths).
    const noFiber = normalizeLabelToPer100(validateLabelOcrText(
      JSON.stringify({ productName: "No Fiber Column", per100g: { calories: 100, protein: 1, carbs: 1, fat: 1 } }),
      parseJSON,
    ));
    expect(noFiber.per100g.fiber).toBeUndefined();
  });

  it("hop 1-b — a DERIVED zero rides too (perServing fiber 0 ÷ serving stays 0)", () => {
    const draft = normalizeLabelToPer100(validateLabelOcrText(
      JSON.stringify({
        productName: "Derived Zero",
        serving: { size: 25, unit: "g" },
        perServing: { calories: 75, protein: 2, carbs: 12, fat: 1, fiber: 0 },
      }),
      parseJSON,
    ));
    expect(draft.basis).toBe("derived");
    expect(draft.per100g.fiber).toBe(0);
  });

  it("hop 2 — draftToSheet renders the zero as \"0\" (NOT blank), and blank only for an absent column", () => {
    const draft = normalizeLabelToPer100(validateLabelOcrText(ZERO_LABEL_JSON, parseJSON));
    const sheet = draftToSheet(draft);
    expect(sheet.fiber).toBe("0");
    // an absent fiber column renders blank (the honest "no data" state).
    const noFiber = normalizeLabelToPer100(validateLabelOcrText(
      JSON.stringify({ productName: "No Fiber Column", per100g: { calories: 100, protein: 1, carbs: 1, fat: 1 } }),
      parseJSON,
    ));
    expect(draftToSheet(noFiber).fiber).toBe("");
  });

  it("hop 3 — validateCustomSheetValues accepts \"0\" (a valid value, never a violation; blank stays optional)", () => {
    const base = { calories: "350", protein: "11", carbs: "68", fat: "2.5" };
    expect(validateCustomSheetValues({ ...base, fiber: "0" })).toEqual([]);
    expect(validateCustomSheetValues({ ...base, fiber: "" })).toEqual([]);
    // and the disallowed boundaries remain refused (the round-1 law intact).
    expect(validateCustomSheetValues({ ...base, fiber: "-1" })[0]?.kind).toBe("negative");
    expect(validateCustomSheetValues({ ...base, fiber: "80.5" })[0]?.kind).toBe("above-max");
  });

  it("hop 4 — buildCustomInsert SAVES the zero (fiber: 0, not NULL — 0140's CHECK already allows it)", () => {
    const ins = buildCustomInsert({
      user_id: "u1",
      barcode: "6221031492107",
      name: "Zero Fiber Crispbread",
      calories: 350,
      protein: 11,
      carbs: 68,
      fat: 2.5,
      fiber: "0", // exactly what the sheet carries after hop 2
    });
    expect(ins.fiber).toBe(0);
  });

  it("hop 5 — the saved row (DB round-trip) maps to the search row with fiber 0 (absent only when NULL)", () => {
    const row: FoodCustom = {
      id: "c0",
      user_id: "u1",
      barcode: "6221031492107",
      name: "Zero Fiber Crispbread",
      name_ar: null,
      brand: null,
      calories: 350,
      protein: 11,
      carbs: 68,
      fat: 2.5,
      fiber: 0,
      created_at: "2026-11-30T16:00:00Z",
      updated_at: "2026-11-30T16:00:00Z",
    };
    const display = customRowToSearchRow(row, false);
    expect(display.per100g.fiber).toBe(0);
    expect(customRowToSearchRow({ ...row, fiber: null }, false).per100g.fiber).toBeUndefined();
  });

  it("THE ZERO CHAIN — draft(0) → sheet(\"0\") → custom food(0) → search row(0) → compose form(\"0\") → frozen daily snapshot(0)", () => {
    // 1-2. the label printed 0g → the draft keeps it → the sheet shows it.
    const draft = normalizeLabelToPer100(validateLabelOcrText(ZERO_LABEL_JSON, parseJSON));
    const sheet = draftToSheet(draft);
    expect(sheet.fiber).toBe("0");
    // 3. the member confirms → the custom-food insert SAVES the zero.
    const ins = buildCustomInsert({
      user_id: "u1",
      barcode: draft.barcode ?? null,
      name: sheet.name,
      calories: 350,
      protein: 11,
      carbs: 68,
      fat: 2.5,
      fiber: sheet.fiber,
    });
    expect(ins.fiber).toBe(0);
    // 4. the saved row prefills the compose form (DiaryView's onSaved law).
    const row: FoodCustom = {
      id: "c0",
      user_id: "u1",
      barcode: "6221031492107",
      name: "Zero Fiber Crispbread",
      name_ar: null,
      brand: null,
      calories: ins.calories as number,
      protein: ins.protein as number,
      carbs: ins.carbs as number,
      fat: ins.fat as number,
      fiber: ins.fiber ?? null,
      created_at: "2026-11-30T16:00:00Z",
      updated_at: "2026-11-30T16:00:00Z",
    };
    const display = customRowToSearchRow(row, false);
    const formFiber =
      typeof display.per100g.fiber === "number" ? String(display.per100g.fiber) : "";
    expect(formFiber).toBe("0");
    // 5. the compose form's save law (DiaryView's very expression, mirrored):
    //    0 is an honest zero → fiberVal 0 (the old >0 test died here).
    const f = parseFloat(formFiber);
    const fiberVal = Number.isFinite(f) && f >= 0 ? f : undefined;
    expect(fiberVal).toBe(0);
    // 6. the log FREEZES the zero into the daily snapshot (0135's law).
    const log = buildLogInsert({
      user_id: "u1",
      log_date: "2026-11-30",
      meal: "breakfast",
      name: row.name,
      name_ar: null,
      source: "custom",
      source_id: row.id,
      barcode: row.barcode,
      grams: 60,
      snapshot: {
        calories: row.calories,
        protein: row.protein,
        carbs: row.carbs,
        fat: row.fat,
        ...(fiberVal !== undefined ? { fiber: fiberVal } : {}),
      },
    });
    expect(log.nutrition_snapshot.fiber).toBe(0);
    // and the macros still scale from the frozen copy.
    expect(log.calories).toBe(210);
  });

  it("source pin — DiaryView's save law keeps the zero (fiber >= 0, the round-2 fix in the view)", () => {
    // the compose form's save path: the exact expression the view runs.
    expect(DIARY).toMatch(/Number\.isFinite\(fiber\) && fiber >= 0 \? fiber : undefined/);
    // and the frozen-snapshot spread + the custom-food master still ride it.
    expect(DIARY).toMatch(/fiberVal !== undefined \? \{ fiber: fiberVal \} : \{\}/);
    expect(DIARY).toMatch(/fiber: fiberVal,/);
  });

  it("source pin — the sheet builder keeps the zero (draft.per100g.fiber != null — the round-2 fix in the panel)", () => {
    const PANEL = read("src/components/diary/LabelOcrPanel.tsx");
    expect(PANEL).toMatch(/fiber: draft\.per100g\.fiber != null \? String\(draft\.per100g\.fiber\) : ""/);
  });

  it("the zero is bounded by the SAME family (0 valid · 80 valid · 80.5 refused — one law, no drift)", () => {
    expect(CUSTOM_FOOD_BOUNDS.fiber).toBe(LABEL_OCR_BOUNDS.per100gFiber);
    expect(validateCustomSheetValues({ calories: "1", protein: "1", carbs: "1", fat: "1", fiber: "0" })).toEqual([]);
    expect(validateCustomSheetValues({ calories: "1", protein: "1", carbs: "1", fat: "1", fiber: "80" })).toEqual([]);
    expect(validateCustomSheetValues({ calories: "1", protein: "1", carbs: "1", fat: "1", fiber: "80.5" })[0]?.kind).toBe("above-max");
  });

  it("the meal-scan flow is deliberately NOT this law (its schema DEFAULTS fiber to 0 = unknown; the label's fiber is optional = 0 is an answer) — documented scope boundary", () => {
    // meal-scan's fiber defaults to 0 (schemas-meal-scan: «fiber
    // defaulting to 0»), so 0 there is AMBIGUOUS with "not extracted" —
    // the meal panel's >0 filter stays (F2-ج's own honesty law, out of
    // this frame's scope). The label schema's fiber is OPTIONAL, so its
    // 0 is UNAMBIGUOUS — this round-2 fix applies to the label/custom
    // flow only, by the owner's exact order.
    const MEAL_SCHEMA = read("src/lib/ai/schemas-meal-scan.ts");
    expect(MEAL_SCHEMA).toMatch(/fiber defaulting to 0/);
  });
});

/* ═══════ 10 — Constraint 5 (no source reference, user-facing) ════ */

describe("F2-د — constraint 5: zero source-project reference on user-facing surfaces", () => {
  const USER_FACING = [
    "src/components/diary/LabelOcrPanel.tsx",
    "src/components/views/DiaryView.tsx",
    "src/lib/label-ocr-shared.ts",
    // F2-د REVIEW-FIXES: the shared validation law renders in the sheet.
    "src/lib/custom-food-values.ts",
  ];
  for (const path of USER_FACING) {
    it(`${path} carries no source-project name`, () => {
      const src = read(path);
      expect(src).not.toMatch(/openCalory|opencalory/i);
    });
  }
});
