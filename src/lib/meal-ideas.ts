/**
 * MEAL-IDEAS SERVER CORE — F2-هـ + F4-د (owner order 2026-12-01 «نفّذ
 * البند التالي غير المنفذ حسب ترتيب الخطة المعتمدة في المستودع» —
 * Wave 4 item 2): the processor + budget math + grounding assembly for
 * «توليد 1-3 أفكار مخصصة للمتبقي من ماكروز اليوم». Runs ONLY in
 * server contexts: the GHA ai_jobs runner (the processor entry lives in
 * ai-job-processors.ts) and the enqueue route's precheck helpers.
 *
 * LAWS RIDING THIS MODULE:
 *   - AGENTS §8: the AI call rides dispatchAI("diary:meal-ideas") — the
 *     registry + the text chain own routing; NO direct engine call, the
 *     role id INLINE as the first argument (the guard's token scan).
 *   - Plan 04 §F2-هـ acceptance criteria, ALL FOUR:
 *     (1) ideas are delivered to the SAME HITL sheet pattern — this
 *         processor NEVER writes food_logs (no direct save, anywhere);
 *     (2) keto/diet constraints ride the EXISTING plan-ai-validation
 *         gate — checkItemConstraints (halal + diet + allergy +
 *         clinical + keto-dairy) + constraintsTextViolation on titles;
 *     (3) the quota is counted — the unified monthly SWAP quota (meal
 *         family; checkSwapQuota at enqueue, success-only plan_swaps
 *         recording by the runner with migration 0110's UNIQUE job_ref);
 *     (4) ZERO items outside the library/catalog — grounding is
 *         MANDATORY (the meal-scan engine: library findFoodForAIItem
 *         first, catalog exact-match second); the schema does not even
 *         ACCEPT model macros, and an ungroundable item is dropped.
 *   - Server-side truth (the #3 FIX law): the browser payload carries
 *     ONLY {logDate, mealKey, lang}. Remaining macros are computed from
 *     the member's OWN food_logs; targets from his latest committed
 *     nutrition plan, else his questionnaires via computeNutritionTargets;
 *     constraints from his questionnaire + the plan's diet. NOTHING is
 *     trusted from the client.
 *   - HITL recovery law: the result lives in ai_jobs.result until the
 *     member reviews it (the client keeps 24h refs) — a dead tab never
 *     loses a finished result the member paid a swap unit for.
 */

import { dispatchAI } from "@/lib/ai-router";
import { parseJSON } from "@/lib/parse-json";
import {
  validateMealIdeasText,
  type MealIdeasResponse,
  type MealIdeaItemInput,
} from "@/lib/ai/schemas-meal-ideas";
import { findFoodForAIItem } from "@/lib/plan-food-grounding";
import { lookupCatalogExactAnchor } from "@/lib/meal-scan";
import {
  checkItemConstraints,
  constraintsTextViolation,
  type ClientItemConstraints,
} from "@/lib/plan-ai-validation";
// The SAME prompt block + target math the plan surfaces use — one law,
// every surface (exported this frame; the canary pins meal-ideas rides
// the identical block builder, not a paraphrase).
import {
  constraintPromptBlock,
  computeMacrosForDiet,
  computeNutritionTargets,
  constraintsFromContext,
} from "@/lib/plan-generator";
import { classifyDietText, resolvePlanDietType, type DietType } from "@/lib/diet-types";
import { supabaseAdmin, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import type { ClientContext } from "@/lib/ai-local";
import {
  MEAL_IDEAS_COUNT,
  MEAL_IDEAS_REMAINING_FLOOR_KCAL,
  type MealIdea,
  type MealIdeaItem,
  type MealIdeasJobResult,
} from "@/lib/meal-ideas-shared";

/* ───────────────────────── Ops knobs ───────────────────────── */

/** MEAL_IDEAS_ENABLED=0 → the feature is paused everywhere (the
 * kill-switch pattern — zero-deploy rollback, independent from the two
 * image-scan switches: a text feature). */
export function mealIdeasEnabled(): boolean {
  return process.env.MEAL_IDEAS_ENABLED !== "0";
}

/** Budget-fit law: one idea's computed calories must land in
 * [MEAL_IDEAS_MIN_IDEA_KCAL, min(absolute ceiling, 1.25 × remaining)] —
 * ideas are sized to the remaining budget, never far above it, and a
 * single meal never exceeds the plan-item bound family's absolute
 * ceiling (PLAN_AI_SANITY.itemKcalMax = 2000 — the same number family). */
export const MEAL_IDEAS_MIN_IDEA_KCAL = 50;
export const MEAL_IDEAS_MAX_IDEA_KCAL = 2000;
export const MEAL_IDEAS_BUDGET_FACTOR = 1.25;

/** The absolute upper bound for one idea given the remaining calories. */
export function ideaKcalCeiling(remainingKcal: number): number {
  return Math.min(
    MEAL_IDEAS_MAX_IDEA_KCAL,
    Math.max(150, Math.round(remainingKcal * MEAL_IDEAS_BUDGET_FACTOR)),
  );
}

/** Is one idea's total within the budget law? */
export function ideaWithinBudget(totalKcal: number, remainingKcal: number): boolean {
  return (
    totalKcal >= MEAL_IDEAS_MIN_IDEA_KCAL && totalKcal <= ideaKcalCeiling(remainingKcal)
  );
}

/* ───────────────────────── Budget math (pure) ─────────────────── */

/** The four-macro budget shape (targets, consumed and remaining). */
export type MacroBudget = {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
};

/** Remaining = max(0, target − consumed) per macro; `depleted` when the
 * remaining calories fall under the honest floor (nothing left to
 * suggest — NO ideas are fabricated against a depleted budget). */
export function remainingMacros(
  target: MacroBudget,
  consumed: MacroBudget,
): { remaining: MacroBudget; depleted: boolean } {
  const rem = {
    calories: Math.max(0, Math.round(target.calories - consumed.calories)),
    protein: Math.max(0, Math.round(target.protein - consumed.protein)),
    carbs: Math.max(0, Math.round(target.carbs - consumed.carbs)),
    fat: Math.max(0, Math.round(target.fat - consumed.fat)),
  };
  return { remaining: rem, depleted: rem.calories < MEAL_IDEAS_REMAINING_FLOOR_KCAL };
}

/** One idea's computed macros — the diary's own ×grams/100 law
 * (macrosFromSnapshot's math, summed over the items). */
export function ideaTotalMacros(items: Array<{ grams: number; per100g: MealIdeaItem["per100g"] }>): MacroBudget {
  return items.reduce(
    (acc, it) => {
      const f = Math.max(0, it.grams) / 100;
      return {
        calories: acc.calories + it.per100g.calories * f,
        protein: acc.protein + it.per100g.protein * f,
        carbs: acc.carbs + it.per100g.carbs * f,
        fat: acc.fat + it.per100g.fat * f,
      };
    },
    { calories: 0, protein: 0, carbs: 0, fat: 0 },
  );
}

/* ───────────────────────── Grounding (criterion 4) ─────────────── */

function num(v: unknown): number {
  const n = typeof v === "number" ? v : parseFloat(String(v ?? ""));
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

/** Parse the catalog micros json safely → Record<string, number> (the
 * meal-scan core's local helper, same law: only positive values ride). */
function catalogMicros(
  raw: Record<string, unknown> | null | undefined,
): Record<string, number> | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw)) {
    const n = num(v);
    if (n > 0) out[k] = n;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

/**
 * Ground ONE suggested item (the meal-scan engine, mandatory edition):
 * library first (curated 8,162 rows, exact + ranked containment), then
 * catalog exact-match. A hit supplies the per-100g truth — the model
 * never sent macros (the schema refuses them). Returns null when NO
 * anchor exists → the caller DROPS the item (criterion 4: zero items
 * outside the library/catalog).
 */
export async function groundIdeaItem(
  item: MealIdeaItemInput,
  lang: "ar" | "en",
): Promise<MealIdeaItem | null> {
  // 1. Library (synchronous, curated, bilingual).
  const lib =
    findFoodForAIItem(item.name) ??
    (item.nameEn ? findFoodForAIItem(item.nameEn) : null);
  if (lib) {
    return {
      name: lang === "ar" ? lib.nameAr || item.name : lib.nameEn || item.name,
      nameEn: lib.nameEn,
      grams: item.grams,
      per100g: {
        calories: Math.round(num(lib.per100g.calories)),
        protein: Math.round(num(lib.per100g.protein) * 10) / 10,
        carbs: Math.round(num(lib.per100g.carbs) * 10) / 10,
        fat: Math.round(num(lib.per100g.fat) * 10) / 10,
        ...(num(lib.per100g.fiber) > 0
          ? { fiber: Math.round(num(lib.per100g.fiber) * 10) / 10 }
          : {}),
      },
      grounded: {
        source: "library",
        id: lib.slug,
        slug: lib.slug,
        nameAr: lib.nameAr,
        nameEn: lib.nameEn,
      },
    };
  }
  // 2. Catalog exact (async, conservative — normalized-exact or T2 only).
  const cat = await lookupCatalogExactAnchor(item.nameEn ?? item.name);
  if (cat && num(cat.calories) > 0) {
    return {
      name: lang === "ar" ? item.name : String(cat.name ?? item.name),
      nameEn: String(cat.name ?? item.nameEn ?? item.name),
      grams: item.grams,
      per100g: {
        calories: Math.round(num(cat.calories)),
        protein: Math.round(num(cat.protein) * 10) / 10,
        carbs: Math.round(num(cat.carbs) * 10) / 10,
        fat: Math.round(num(cat.fat) * 10) / 10,
      },
      micros: catalogMicros(cat.micronutrients_json),
      grounded: {
        source: "catalog",
        id: String(cat.id),
        nameEn: String(cat.name ?? ""),
        accuracyTier: cat.accuracy_tier ? Number(cat.accuracy_tier) : undefined,
      },
    };
  }
  // 3. No anchor → null (the caller drops the item — criterion 4).
  return null;
}

/** The injected grounding contract (the assembler stays pure + testable). */
export type GroundIdeaItemFn = (
  item: MealIdeaItemInput,
  lang: "ar" | "en",
) => Promise<MealIdeaItem | null>;

/* ───────────────────── The assembler (pure core) ───────────────── */

export type AssembleMealIdeasOpts = {
  groundItem: GroundIdeaItemFn;
  constraints?: ClientItemConstraints | null;
  remaining: MacroBudget;
  lang: "ar" | "en";
};

export type AssembleMealIdeasOutcome = {
  ideas: MealIdea[];
  /** Names the grounding could not anchor (feed the repair retry). */
  droppedUngrounded: string[];
  /** Names the constraint gate rejected (diet/allergy/clinical/halal). */
  droppedConstraint: string[];
  /** Idea titles whose computed total breached the budget law. */
  droppedBudget: string[];
};

/**
 * Assemble the final ideas (criterion 4 + 2 + the budget law):
 *   - every item is grounded (ungroundable → dropped, name recorded);
 *   - every item passes checkItemConstraints on BOTH the model's name
 *     and the anchored row's name + the anchor's real carbs (keto carb
 *     counting runs on VERIFIED data, not the model's claim);
 *   - idea titles/reasons pass constraintsTextViolation (free text is
 *     scanned with the negation stripper — the same law as plan notes);
 *   - the idea's computed calories fit [min, min(2000, 1.25×remaining)];
 *   - an idea with zero surviving items is dropped;
 *   - at most MEAL_IDEAS_COUNT ideas ride.
 */
export async function assembleMealIdeas(
  parsed: MealIdeasResponse,
  opts: AssembleMealIdeasOpts,
): Promise<AssembleMealIdeasOutcome> {
  const out: AssembleMealIdeasOutcome = {
    ideas: [],
    droppedUngrounded: [],
    droppedConstraint: [],
    droppedBudget: [],
  };
  for (const idea of parsed.ideas.slice(0, MEAL_IDEAS_COUNT)) {
    // Free-text gate on the title + the reason (one law, both fields).
    const textViolation =
      constraintsTextViolation(idea.name, opts.constraints) ??
      (idea.why ? constraintsTextViolation(idea.why, opts.constraints) : null);
    if (textViolation) {
      out.droppedConstraint.push(idea.name);
      continue;
    }
    const items: MealIdeaItem[] = [];
    for (const raw of idea.items) {
      const grounded = await opts.groundItem(raw, opts.lang);
      if (!grounded) {
        out.droppedUngrounded.push(raw.name);
        continue;
      }
      // Constraint gate on BOTH names with the ANCHOR's real carbs —
      // the keto carb ceiling counts verified grams, never the model's
      // imagination (the model sent none by schema law anyway).
      const violation =
        checkItemConstraints(raw.name, { carbs_g: grounded.per100g.carbs }, opts.constraints) ??
        checkItemConstraints(grounded.name, { carbs_g: grounded.per100g.carbs }, opts.constraints);
      if (violation) {
        out.droppedConstraint.push(raw.name);
        continue;
      }
      items.push(grounded);
    }
    if (items.length === 0) continue;
    const total = ideaTotalMacros(items);
    if (!ideaWithinBudget(Math.round(total.calories), opts.remaining.calories)) {
      out.droppedBudget.push(idea.name);
      continue;
    }
    out.ideas.push({ name: idea.name, why: idea.why ?? "", items });
  }
  return out;
}

/* ───────────────────────── Prompt ──────────────────────────────── */

export const MEAL_IDEAS_SYSTEM_PROMPT = [
  "You are the Alkemos meal-ideas nutritionist.",
  "You suggest meals that fit the member's remaining daily macro budget using ONLY real, commonly available foods",
  "(Egyptian and Arabic dishes are a primary context).",
  "Every item you name is matched against a documented food database — an unmatched name is DELETED, so name foods people actually buy.",
  "You never output nutrition values — only food names, English names and gram portions; the verified per-100g values are attached from the database.",
  "Answer ONLY compact JSON — no commentary, no markdown fences.",
].join(" ");

const MEAL_LABEL: Record<string, { ar: string; en: string }> = {
  breakfast: { ar: "الفطور", en: "breakfast" },
  lunch: { ar: "الغداء", en: "lunch" },
  dinner: { ar: "العشاء", en: "dinner" },
  snack: { ar: "الوجبة الخفيفة", en: "snack" },
};

/** The user prompt (Arabic core — the regenerateMeal precedent; the
 * item-naming rule flips with the member's language). */
export function buildMealIdeasPrompt(opts: {
  lang: "ar" | "en";
  mealKey: string;
  remaining: MacroBudget;
  constraints?: ClientItemConstraints | null;
  /** The repair note naming the first attempt's rejections (one retry). */
  repairNote?: string;
}): string {
  const mealLabel = MEAL_LABEL[opts.mealKey] ?? MEAL_LABEL.snack;
  const nameRule =
    opts.lang === "ar"
      ? 'اكتب "name" لكل صنف بالعربية و"nameEn" بالاسم الإنجليزي الشائع.'
      : 'Write every item "name" in English (nameEn optional).';
  const lines = [
    `اقترح ${MEAL_IDEAS_COUNT} أفكار وجبات لوجبة ${mealLabel.ar} تكمل ما تبقى من أهداف اليوم.`,
    `المتبقي الآن: ${opts.remaining.calories} سعرة · بروتين ${opts.remaining.protein} جم · كارب ${opts.remaining.carbs} جم · دهون ${opts.remaining.fat} جم`,
    constraintPromptBlock(opts.constraints),
    `قواعد إلزامية تُفحص آليًا قبل عرض النتيجة — أي خرق يُحذف صنفه أو فكرته:`,
    `- كل صنف طعام حقيقي متوفر (مصري/عربي أولًا) — ممنوع اختلاق أصناف أو ماركات؛ كل اسم يُطابق مكتبة أطعمة موثقة وما لا يطابق يُحذف.`,
    `- لا ترسل أي قيم غذائية — فقط اسم الصنف والكمية بالجرام؛ القيم تُجلب من الصف الموثق نفسه.`,
    `- كل فكرة بين 1 و6 أصناف، ومجموع سعراتها (محسوبًا من الأصناف بالقيم الموثقة) قريب من المتبقي ولا يتجاوز ${ideaKcalCeiling(opts.remaining.calories)} سعرة.`,
    `- «why» جملة قصيرة تشرح ملاءمة الفكرة للمتبقي والقيود — بلا ذكر أصناف ممنوعة.`,
    nameRule,
    `أعد JSON فقط بهذا الشكل تمامًا:`,
    `{"ideas":[{"name":"اسم الفكرة","why":"سبب قصير","items":[{"name":"صدر دجاج مشوي","nameEn":"Chicken Breast","grams":150}]}]}`,
  ];
  const base = lines.filter(Boolean).join("\n");
  return opts.repairNote ? `${base}\n\n${opts.repairNote}` : base;
}

/** The repair directive naming the first attempt's exact rejections
 *  (the regenerateMeal repair law — one retry, the note names names). */
export function mealIdeasRepairNote(o: AssembleMealIdeasOutcome): string {
  const parts: string[] = [];
  if (o.droppedUngrounded.length) {
    parts.push(
      `الأصناف التالية لم تطابق أي صف موثق وحُذفت — استبدلها بأصناف حقيقية شائعة: ${o.droppedUngrounded.slice(0, 15).join("، ")}.`,
    );
  }
  if (o.droppedConstraint.length) {
    parts.push(
      `الأصناف/الأفكار التالية خالفت القيود الإلزامية وحُذفت — التزم بالقيود أعلاه: ${o.droppedConstraint.slice(0, 15).join("، ")}.`,
    );
  }
  if (o.droppedBudget.length) {
    parts.push(
      `الأفكار التالية تجاوزت سقف السعرات المتبقية وحُذفت — اجعل الحصص أصغر: ${o.droppedBudget.slice(0, 6).join("، ")}.`,
    );
  }
  if (!parts.length) return "";
  return `محاولتك السابقة رُفضت للأسباب التالية — أعد المحاولة كاملة بصيغة JSON نفسها:\n- ${parts.join("\n- ")}`;
}

/* ─────────────────── Server-side member truth ──────────────────── */

/** The member's daily targets + the diet the constraints enforce.
 * F5-ب (this same commit): source gains "adjustment" — rung 0, the
 * member's latest ACCEPTED weekly adjustment (his own explicit press),
 * which overrides the budget while the diet still resolves from the
 * lower rungs. */
export type MemberTargets = {
  budget: MacroBudget;
  dietType: DietType;
  source: "adjustment" | "plan" | "questionnaire";
};

function numOr(v: unknown, d: number): number {
  const n = typeof v === "number" ? v : parseFloat(String(v ?? ""));
  return Number.isFinite(n) && n > 0 ? n : d;
}

/** Latest questionnaire row (data jsonb) — best-effort VALUE, null on
 * any failure (the constraints degrade to the halal-only law); the
 * failure itself now rides in readFailed. */
async function latestQuestionnaire(
  userId: string,
  table: "nutrition_questionnaires" | "fitness_questionnaires",
): Promise<ReadHealth<Record<string, unknown> | null>> {
  if (!isSupabaseAdminConfigured || !supabaseAdmin) {
    return { value: null, readFailed: true };
  }
  try {
    const { data, error } = await supabaseAdmin
      .from(table)
      .select("data")
      .eq("client_id", userId)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) return { value: null, readFailed: true };
    const d = (data as { data?: unknown } | null)?.data;
    return {
      value:
        d && typeof d === "object" && !Array.isArray(d)
          ? (d as Record<string, unknown>)
          : null,
      readFailed: false,
    };
  } catch {
    return { value: null, readFailed: true };
  }
}

/** Build the member's ClientContext from his questionnaires (the
 *  constraints + the questionnaire-fallback targets feed). Read health
 *  is deliberately IGNORED here — this surface keeps its historical
 *  best-effort semantics (the fail-closed posture is the member-profile
 *  surface's own law, not this one's). */
async function memberContext(userId: string): Promise<ClientContext | null> {
  const [nutritionH, fitnessH] = await Promise.all([
    latestQuestionnaire(userId, "nutrition_questionnaires"),
    latestQuestionnaire(userId, "fitness_questionnaires"),
  ]);
  const nutrition = nutritionH.value;
  const fitness = fitnessH.value;
  if (!nutrition && !fitness) return null;
  return { nutrition: nutrition ?? {}, fitness: fitness ?? {} };
}

/**
 * The member's targets — SERVER-SIDE truth. F5-ب adds RUNG 0 on top of
 * the F2-هـ ladder:
 *   0. his latest ACCEPTED weekly adjustment (nutrition_goal_adjustments,
 *      migration 0143 — the member's own explicit press) overrides the
 *      budget; the diet still resolves from the lower rungs below;
 *   1. his latest meal plan row (is_current first, then newest — the
 *      COMMITTED truth: daily_calories + macros; missing macros derive
 *      via the platform's own computeMacrosForDiet on the resolved diet);
 *   2. questionnaire fallback: computeNutritionTargets (the #3 FIX law —
 *      the same server math plan generation uses, flagged honestly in
 *      the result so the sheet says «computed from your questionnaire»).
 *   Neither → null (the route answers the honest no_targets refusal).
 *
 * READ SCHEDULE (the F5-ج review round, owner order 2026-12-02 «تحقيق
 * شرط الأداء الأصلي ≤500ms بقياس حقيقي موثق»): the ladder's four reads
 * (the nutrition questionnaire, rung 0's adjustment, rung 1's plans and
 * the fitness questionnaire rung 2 may need) now issue in ONE parallel
 * wave instead of the historical three-to-four stacked sequential
 * round-trips — the ladder was the coach-widgets route's critical path
 * after the auth+gate floor. The RESOLUTION PRECEDENCE above is
 * unchanged and byte-equivalent (pinned by the F5-ب/F2-هـ canaries over
 * the same fixtures); each read keeps its own best-effort catch and
 * falls through exactly as before. Cost: the fitness questionnaire is
 * now always read (one extra indexed single-row lookup on the
 * plan-present path — the standard latency-for-parallelism trade,
 * documented here).
 *
 * READ HEALTH (the F5-هـ review round 2026-12-03 — member-profile
 * read-failure law): the fall-through semantics are UNCHANGED, but the
 * rung readers now report whether their query FAILED, so a null result
 * can be told apart from a genuinely empty ladder at the surfaces that
 * must fail closed (the member profile) instead of silently answering
 * the no_targets guidance from a Supabase outage.
 */
export type MemberTargetsRead = {
  targets: MemberTargets | null;
  /** True when ANY rung's feed read FAILED (query error or throw). A
   * null `targets` + readFailed=true is INDETERMINATE (no data vs a
   * failed query cannot be told apart) — the member-profile surface
   * fails closed on it; a null `targets` + readFailed=false is the
   * honest, genuinely-empty no_targets state. */
  readFailed: boolean;
};

export async function fetchMemberTargetsDetailed(
  userId: string,
): Promise<MemberTargetsRead> {
  if (!isSupabaseAdminConfigured || !supabaseAdmin) {
    return { targets: null, readFailed: true };
  }

  // ONE parallel wave: every rung's feed read at once (each read is
  // best-effort — a failed read falls through its rung exactly as the
  // sequential ladder did: null for the single-row reads, [] for plans;
  // the read HEALTH rides alongside for the fail-closed surfaces).
  const [nutritionQH, adjustmentH, planRowsH, fitnessQH] = await Promise.all([
    latestQuestionnaire(userId, "nutrition_questionnaires"),
    readLatestAdjustment(userId),
    readLatestPlans(userId),
    latestQuestionnaire(userId, "fitness_questionnaires"),
  ]);
  const readFailed =
    nutritionQH.readFailed ||
    adjustmentH.readFailed ||
    planRowsH.readFailed ||
    fitnessQH.readFailed;
  const nutritionQ = nutritionQH.value;
  const adjustmentRow = adjustmentH.value;
  const planRows = planRowsH.value;
  const fitnessQ = fitnessQH.value;

  // Rung 0 — F5-ب: the latest ACCEPTED weekly adjustment. His goals
  // changed by his own explicit press; the effective budget IS the
  // adjusted one until the next acceptance replaces it.
  let adjustmentBudget: MacroBudget | null = null;
  {
    const a = adjustmentRow as
      | { applied_calories?: unknown; applied_macros?: unknown }
      | null;
    const adjMacros = (a?.applied_macros ?? {}) as {
      protein?: unknown;
      carbs?: unknown;
      fat?: unknown;
    };
    if (
      a &&
      numOr(a.applied_calories, 0) > 0 &&
      numOr(adjMacros.protein, 0) > 0 &&
      numOr(adjMacros.carbs, 0) > 0 &&
      numOr(adjMacros.fat, 0) > 0
    ) {
      adjustmentBudget = {
        calories: Math.round(numOr(a.applied_calories, 0)),
        protein: Math.round(numOr(adjMacros.protein, 0)),
        carbs: Math.round(numOr(adjMacros.carbs, 0)),
        fat: Math.round(numOr(adjMacros.fat, 0)),
      };
    }
  }
  // Rung 1 — the latest committed meal plan.
  {
    const rows = planRows as Array<{
      content?: unknown;
      is_current?: boolean | null;
      status?: string | null;
    }>;
    const plan =
      rows.find((r) => r.is_current === true) ??
      rows.find((r) => String(r.status ?? "") === "approved") ??
      rows[0];
    const content =
      plan && plan.content && typeof plan.content === "object"
        ? (plan.content as Record<string, unknown>)
        : null;
    const dailyCalories = numOr(content?.daily_calories, 0);
    if (content && dailyCalories > 0) {
      const diet =
        resolvePlanDietType(content as never, nutritionQ?.diet) ??
        classifyDietText(nutritionQ?.diet);
      const rawMacros = content.macros as
        | { protein_g?: unknown; carbs_g?: unknown; fat_g?: unknown }
        | undefined;
      const hasMacros =
        rawMacros && numOr(rawMacros.protein_g, 0) > 0 && numOr(rawMacros.carbs_g, 0) > 0 && numOr(rawMacros.fat_g, 0) > 0;
      const macros = hasMacros
        ? {
            protein_g: Math.round(numOr(rawMacros!.protein_g, 0)),
            carbs_g: Math.round(numOr(rawMacros!.carbs_g, 0)),
            fat_g: Math.round(numOr(rawMacros!.fat_g, 0)),
          }
        : computeMacrosForDiet(diet, dailyCalories, numOr(nutritionQ?.weight, 80));
      // Rung 0 override: the accepted adjustment replaces the BUDGET;
      // the diet keeps resolving from this rung (the adjustment changes
      // calories/macros, never the diet).
      return {
        targets: {
          budget: adjustmentBudget ?? {
            calories: Math.round(dailyCalories),
            protein: macros.protein_g,
            carbs: macros.carbs_g,
            fat: macros.fat_g,
          },
          dietType: diet,
          source: adjustmentBudget ? "adjustment" : "plan",
        },
        readFailed,
      };
    }
  }
  // Rung 2 — questionnaire fallback (computeNutritionTargets' own law).
  const ctx: ClientContext | null =
    nutritionQ || fitnessQ
      ? { nutrition: nutritionQ ?? {}, fitness: fitnessQ ?? {} }
      : null;
  const dietFallback = classifyDietText(nutritionQ?.diet);
  if (!ctx) {
    // No plan and no questionnaire — but an ACCEPTED adjustment proves
    // the member once had targets; his applied budget stays the truth
    // (the diet honestly falls to the balanced default).
    return {
      targets: adjustmentBudget
        ? { budget: adjustmentBudget, dietType: dietFallback, source: "adjustment" }
        : null,
      readFailed,
    };
  }
  const t = computeNutritionTargets(ctx);
  if (!(t.dailyCalories > 0)) {
    return {
      targets: adjustmentBudget
        ? { budget: adjustmentBudget, dietType: dietFallback, source: "adjustment" }
        : null,
      readFailed,
    };
  }
  return {
    targets: {
      budget: adjustmentBudget ?? {
        calories: Math.round(t.dailyCalories),
        protein: t.macros.protein_g,
        carbs: t.macros.carbs_g,
        fat: t.macros.fat_g,
      },
      dietType: t.dietType,
      source: adjustmentBudget ? "adjustment" : "questionnaire",
    },
    readFailed,
  };
}

/**
 * UNCHANGED WRAPPER (every existing caller keeps its best-effort
 * contract — F5-ب/F5-ج/meal-ideas/weekly-card ride this): the same
 * ladder, the same null-on-no-target semantics. The member-profile
 * surface alone switches to fetchMemberTargetsDetailed to tell a
 * failed read from an honest no_targets.
 */
export async function fetchMemberTargets(userId: string): Promise<MemberTargets | null> {
  return (await fetchMemberTargetsDetailed(userId)).targets;
}

/** Read-health wrapper (the F5-هـ review round — the member-profile
 * read-failure law): the rung readers keep their fall-through VALUES
 * (null for the single-row reads, [] for plans) but now carry the honest
 * READ HEALTH alongside, so the fail-closed surfaces can tell "no data"
 * from "the query failed". */
type ReadHealth<T> = { value: T; readFailed: boolean };

/** Rung 0's single-row feed read (best-effort VALUE — null on any
 * failure, the same fall-through the sequential ladder had inside its
 * try; the failure itself now rides in readFailed). */
async function readLatestAdjustment(
  userId: string,
): Promise<ReadHealth<Record<string, unknown> | null>> {
  if (!isSupabaseAdminConfigured || !supabaseAdmin) {
    return { value: null, readFailed: true };
  }
  try {
    const { data: adj, error } = await supabaseAdmin
      .from("nutrition_goal_adjustments")
      .select("applied_calories, applied_macros")
      .eq("user_id", userId)
      .order("accepted_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) return { value: null, readFailed: true };
    return { value: (adj ?? null) as Record<string, unknown> | null, readFailed: false };
  } catch {
    return { value: null, readFailed: true }; // adjustment read failed — the ladder below is the truth
  }
}

/** Rung 1's feed read (best-effort VALUE — [] on any failure, the same
 * fall-through the sequential ladder had inside its try; the failure
 * itself now rides in readFailed). */
async function readLatestPlans(
  userId: string,
): Promise<ReadHealth<Array<Record<string, unknown>>>> {
  if (!isSupabaseAdminConfigured || !supabaseAdmin) {
    return { value: [], readFailed: true };
  }
  try {
    const { data: plans, error } = await supabaseAdmin
      .from("plans")
      .select("id, content, is_current, status, created_at")
      .eq("client_id", userId)
      .eq("type", "meal")
      .order("created_at", { ascending: false })
      .limit(10);
    if (error) return { value: [], readFailed: true };
    return { value: (plans ?? []) as Array<Record<string, unknown>>, readFailed: false };
  } catch {
    return { value: [], readFailed: true }; // plan read failed — fall through to the questionnaire rung
  }
}

/** The member's consumed macros for one diary date (food_logs column
 *  sums — the frozen snapshot truth of record). */
export async function fetchConsumedMacros(
  userId: string,
  logDate: string,
): Promise<MacroBudget> {
  const empty: MacroBudget = { calories: 0, protein: 0, carbs: 0, fat: 0 };
  if (!isSupabaseAdminConfigured || !supabaseAdmin) return empty;
  try {
    const { data } = await supabaseAdmin
      .from("food_logs")
      .select("calories, protein, carbs, fat")
      .eq("user_id", userId)
      .eq("log_date", logDate);
    return (data ?? []).reduce<MacroBudget>(
      (acc, r) => ({
        calories: acc.calories + numOr((r as { calories?: unknown }).calories, 0),
        protein: acc.protein + numOr((r as { protein?: unknown }).protein, 0),
        carbs: acc.carbs + numOr((r as { carbs?: unknown }).carbs, 0),
        fat: acc.fat + numOr((r as { fat?: unknown }).fat, 0),
      }),
      empty,
    );
  } catch {
    return empty;
  }
}

/** The member's constraint bundle — the SAME constraintsFromContext the
 *  plan surfaces use (one law, every surface), with the plan-committed
 *  diet winning over the questionnaire's raw answer. */
export async function memberConstraints(
  userId: string,
  dietType: DietType | null,
): Promise<ClientItemConstraints | undefined> {
  const ctx = await memberContext(userId);
  if (!ctx) return undefined;
  return constraintsFromContext(ctx, dietType);
}

/* ─────────────────── The enqueue-route precheck ────────────────── */

export type MealIdeasPrecheck =
  | { ok: true }
  | { ok: false; code: "no_targets" | "depleted" };

/**
 * The route's honest precheck (before any quota gate burns attention):
 * no targets on file → no_targets; remaining under the floor → depleted
 * (the friendly «you've met today's targets» answer — NO job, NO quota,
 * NO AI call). The processor RE-checks at processing time (the truth of
 * the moment governs — a meal logged while the job waited is honored).
 */
export async function precheckMealIdeas(
  userId: string,
  logDate: string,
): Promise<MealIdeasPrecheck> {
  const targets = await fetchMemberTargets(userId);
  if (!targets) return { ok: false, code: "no_targets" };
  const consumed = await fetchConsumedMacros(userId, logDate);
  const { depleted } = remainingMacros(targets.budget, consumed);
  return depleted ? { ok: false, code: "depleted" } : { ok: true };
}

/* ───────────────────────── The processor ───────────────────────── */

/**
 * The meal_ideas job processor: fetch the member's truth (consumed +
 * targets + constraints) → honest-depleted short-circuit → text chain →
 * strict Zod → mandatory grounding + constraint + budget assembly (one
 * repair retry on total failure — the regenerateMeal law) → the result
 * the HITL sheet renders. NEVER writes food_logs (criterion 1 — the
 * sheet's explicit confirm owns the save). Throws honestly on failure
 * (the queue's requeue/backoff law owns retries; a permanently-failed
 * job never burns a swap unit — success-only recording).
 */
export async function processMealIdeasJob(
  payload: Record<string, unknown>,
  ctx?: { requestedBy?: string | null },
): Promise<MealIdeasJobResult> {
  const userId = typeof ctx?.requestedBy === "string" ? ctx.requestedBy : "";
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId)) {
    throw new Error("meal-ideas: payload carries no valid requester");
  }
  const logDate = String(payload?.logDate ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(logDate)) {
    throw new Error("meal-ideas: payload carries no valid logDate");
  }
  const lang: "ar" | "en" = payload?.lang === "en" ? "en" : "ar";
  const mealKey = String(payload?.mealKey ?? "snack");

  // The member's truth — all server-side.
  const targets = await fetchMemberTargets(userId);
  if (!targets) {
    throw new Error("meal-ideas: member has no nutrition targets on file (no_targets)");
  }
  const consumed = await fetchConsumedMacros(userId, logDate);
  const { remaining, depleted } = remainingMacros(targets.budget, consumed);
  if (depleted) {
    // The honest empty answer — a DONE job, and the runner does NOT
    // burn a swap unit for it (the member got no ideas; success-only
    // means a generated idea set, not a polite «you're done»).
    return {
      ideas: [],
      remaining,
      depleted: true,
      model: "none",
      provider: "none",
    };
  }
  const constraints = await memberConstraints(userId, targets.dietType);
  const startedAt = Date.now();

  // NOTE (guard law, scripts/check-ai-router-guard.sh): the role id
  // rides INLINE as the first argument so the guard's token scan sees
  // the literal.
  const attempt = async (repairNote?: string) => {
    const { text, model, provider, qualityTier } = await dispatchAI(
      "diary:meal-ideas",
      buildMealIdeasPrompt({ lang, mealKey, remaining, constraints, repairNote }),
      { systemPrompt: MEAL_IDEAS_SYSTEM_PROMPT },
    );
    const parsed = validateMealIdeasText(text, parseJSON as (t: string) => unknown);
    const assembled = await assembleMealIdeas(parsed, {
      groundItem: groundIdeaItem,
      constraints,
      remaining,
      lang,
    });
    return { assembled, model, provider, qualityTier };
  };

  let { assembled, model, provider, qualityTier } = await attempt();
  if (assembled.ideas.length === 0) {
    // ONE repair retry naming the exact rejections (the regenerateMeal
    // law — total failure only; partial drops are honest filtering).
    const note = mealIdeasRepairNote(assembled);
    if (note) {
      const retry = await attempt(note);
      if (retry.assembled.ideas.length > 0) {
        ({ assembled, model, provider, qualityTier } = retry);
      }
    }
  }
  if (assembled.ideas.length === 0) {
    throw new Error(
      "meal-ideas: no idea passed the documentation bars (grounding + constraints + budget) after one repair retry",
    );
  }

  const groundedCount = assembled.ideas.reduce((s, i) => s + i.items.length, 0);
  return {
    ideas: assembled.ideas,
    remaining,
    ...(targets.source === "questionnaire" ? { computedFromQuestionnaire: true } : {}),
    model,
    provider,
    qualityTier,
    elapsedMs: Date.now() - startedAt,
    groundedCount,
  };
}
