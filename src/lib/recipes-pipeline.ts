/**
 * RECIPES-PIPELINE — the generation logic of the recipe pair (one pair
 * every 14 days — RECIPES_CADENCE_DAYS, owner decision 2026-12-31)
 * (HEALTHY-RECIPES-PLATFORM plan §6 — R0 idea / R1 structure / R3 authoring).
 *
 * LAWS:
 *  - Every AI call goes through dispatchAI("recipe:*") — the unified
 *    engine, no parallel motor, no new keys (owner §2 + plan §1-4/6).
 *  - The two language versions are authored INDEPENDENTLY: the AR prompt
 *    never contains EN prose and vice versa (never a translation).
 *  - AI proposes STRUCTURE only; every nutrition number is recomputed by
 *    recipes-nutrition.ts from nutrient_reference (R2 — pure code).
 *  - diets[] from the model are WIPED before storage (D-GATE-1): the
 *    rules engine re-derives them in R2.
 *  - Failures are honest: targeted repair ≤ 2 cycles, then held/failed
 *    with a readable reason. Nothing partial is ever published.
 */

import { z } from "zod";
import { randomUUID } from "crypto";
import { dispatchAI } from "./ai-router";
import { supabaseAdmin, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import {
  RECIPE_CUISINES,
  RECIPE_GOALS,
  RECIPE_MEAL_TYPES,
  isRecipeCuisine,
  isRecipeGoal,
  isRecipeMealType,
  type RecipeCuisine,
  type RecipeGoal,
  type RecipeMealType,
} from "./recipes-shared";
import { findBlogIntentCollision } from "./intent-map";

/* ───────────────────────── R0 — the idea ───────────────────────── */

export type RecipeIdea = {
  ideaId: string;
  themeAr: string;
  themeEn: string;
  cuisine: RecipeCuisine;
  goal: RecipeGoal;
  mealType: RecipeMealType;
  brief: string;
  sealedAt: string;
};

const ideaSchema = z.object({
  themeAr: z.string().trim().min(6).max(120),
  themeEn: z.string().trim().min(6).max(120),
  brief: z.string().trim().min(20).max(500),
});

/** Deterministic rotation slot: least-recently-used cuisine × mealType
 *  over the last 14 published recipes (the coverage matrix, plan §6.2 R0).
 *
 *  RC1 (forensics 2026-11-12 — the Ful-Medames loop): the comparator
 *  MUST sort DESCENDING (never-used = 1e9 first, then the OLDEST use) —
 *  the previous ascending form picked the MOST-recently-used slot, so
 *  after the first egyptian×breakfast publish every later day demanded
 *  the same slot and the models answered Ful Medames variants over and
 *  over (Q-GATE-4 100% overlap · pair_slug/one-per-day duplicates). */
export async function pickIdeaSlot(): Promise<{ cuisine: RecipeCuisine; mealType: RecipeMealType }> {
  let recent: Array<{ cuisines: string[]; meal_types: string[] }> = [];
  if (isSupabaseAdminConfigured && supabaseAdmin) {
    const { data } = await supabaseAdmin
      .from("recipes")
      .select("cuisines, meal_types")
      .eq("status", "published")
      .order("published_at", { ascending: false })
      .limit(14);
    recent = (data as never[]) ?? [];
  }
  const lastUseCuisine = new Map<string, number>();
  const lastUseMeal = new Map<string, number>();
  recent.forEach((row, i) => {
    for (const c of row.cuisines ?? []) if (!lastUseCuisine.has(c)) lastUseCuisine.set(c, i);
    for (const m of row.meal_types ?? []) if (!lastUseMeal.has(m)) lastUseMeal.set(m, i);
  });
  const neverUsed = 1e9;
  const cuisine = [...RECIPE_CUISINES].sort(
    (a, b) => (lastUseCuisine.get(b) ?? neverUsed) - (lastUseCuisine.get(a) ?? neverUsed),
  )[0];
  const mealType = [...RECIPE_MEAL_TYPES].sort(
    (a, b) => (lastUseMeal.get(b) ?? neverUsed) - (lastUseMeal.get(a) ?? neverUsed),
  )[0];
  return { cuisine, mealType };
}

/** The deterministic fallback idea bank (no AI — plan §6.2 R0 failure
 *  path). One entry per cuisine × meal family; safe, on-brand dishes. */
const FALLBACK_IDEAS: Record<string, Array<{ themeAr: string; themeEn: string; brief: string }>> = {
  // 2026-12-08 (SEO-GEO-AEO round 2): every cuisine gained ONE extra entry
  // chosen for a LOW-overlap ingredient base vs the published corpus
  // (measured against the Dec-8 live set — no published dish shares the
  // protein+base pair). The Dec-8 run exhausted the Egyptian bank (tagine
  // published · lentil soup + ful medames burned by holds) and the
  // deterministic pick then collided with Q-GATE-4 — the bank now has a
  // fresh slot per cuisine for that endgame.
  egyptian: [
    { themeAr: "طاجن صدر دجاج بالفرن مع الخضار", themeEn: "Oven-baked chicken breast tagine with vegetables", brief: "صدور دجاج مشوية بالفرن مع كوسة وجزر وبصل في صلصة طماطم خفيفة — غداء عائلي مصري عالي البروتين." },
    { themeAr: "شوربة عدس بالليمون والكمون", themeEn: "Egyptian lentil soup with lemon and cumin", brief: "شوربة عدس أصفر كريمية بزيت الزيتون والكمون وعصير الليمون — إفطار شتوي مغذٍ غني بالألياف." },
    { themeAr: "فول بالبيض وزيت الزيتون", themeEn: "Ful medames with egg and olive oil", brief: "طبق فول مصري كلاسيكي مع بيضة مسلوقة وزيت زيتون وكمون — إفطار بروتين متوازن." },
    { themeAr: "محشي كوسة بالفرن باللحم المفروم", themeEn: "Oven-baked zucchini boats with lean ground beef", brief: "كوسة محشية بلحم بقري مفروم قليل الدهن وقلب من الأرز تُخبز بالفرن." },
    { themeAr: "بطاطس مشوية بالأعشاب والثوم مع سلطة زبادي بالخيار", themeEn: "Herb-roasted potatoes with yogurt cucumber salad", brief: "بطاطس مشوية بالفرن بالأعشاب والثوم مع سلطة زبادي بالخيار — طبق غني بالكربوهيدات المعقدة لوجبة ما قبل التمرين." },
    { themeAr: "سمك بلطي مشوي بالفلفل والكمون", themeEn: "Grilled tilapia with bell pepper and cumin", brief: "فيليه بلطي متبل بالكمون والفلفل يشوى مع شرائح الفلفل — عشاء مصري خفيف غني بالبروتين وقليل الدهون." },
  ],
  gulf: [
    { themeAr: "دجاج مشوي بخلطة بهارات خليجية", themeEn: "Grilled chicken with Gulf spice blend", brief: "صدور دجاج متبلة بالبهارات الخليجية والليمون تشوى مع أرز بني بالكمون." },
    { themeAr: "سمك هامور بالفرن بالبهارات", themeEn: "Oven-baked grouper with Arabian spices", brief: "شرائح هامور بالفرن مع الليمون والزعفران وخضار سوتيه — عشاء خليجي غني بالبروتين." },
    { themeAr: "شوربة شوفان خليجية بالدجاج", themeEn: "Gulf-style chicken and oats soup", brief: "شوربة دجاج بالشوفان والبهارات — وجبة ما قبل التمرين بطاقة متوازنة." },
    { themeAr: "شوربة قرع بالزنجبيل والكمون", themeEn: "Pumpkin ginger soup with cumin", brief: "شوربة قرع عسلي بالزنجبيل والكمون وزيت الزيتون — طبق خليجي دافئ قليل السعرات غني بفيتامين أ." },
  ],
  arab: [
    { themeAr: "تبولة البقوليات الكاملة", themeEn: "Levantine bulgur tabbouleh", brief: "تبولة بالبرغل والبقدونس والطماطم وزيت الزيتون — سلطة عربية غنية بالألياف." },
    { themeAr: "مشاوي مشكلة مع حمص بالطحينة", themeEn: "Mixed grill with hummus and tahini", brief: "أسياخ دجاج ولحم قليل الدهن مع حمص بالطحينة وسلطة." },
    { themeAr: "مجدرة العدس بالبرغل", themeEn: "Mujadara lentils and bulgur", brief: "مجدرة عدس وبرغل بالبصل المكرمل وزيت الزيتون — طبق نباتي اقتصادي." },
    { themeAr: "فتة حمص بالطحينة والزبادي اليوناني", themeEn: "Chickpea fatteh with tahini and Greek yogurt", brief: "فتة حمص بالطحينة والزبادي اليوناني وخبز محمص وصنوبر — فطور عربي دسم بالبروتين النباتي." },
  ],
  mediterranean: [
    { themeAr: "سلمون مشوي مع سلطة يونانية", themeEn: "Grilled salmon with Greek salad", brief: "سلمون مشوي بزيت الزيتون والليمون مع سلطة يونانية بالخيار والطماطم والفيتا." },
    { themeAr: "صفيحة دجاج بالزعتر وزيت الزيتون", themeEn: "Chicken thighs with oregano and olive oil", brief: "أوراك دجاج بالفرن بالزعتر والليمون مع بطاطس مشوية." },
    { themeAr: "سلطة كينوا بالخضار والحمص", themeEn: "Quinoa salad with vegetables and chickpeas", brief: "سلطة كينوا باردة بالحمص والخضار الملونة وزيت الزيتون." },
    { themeAr: "سلطة عدس فرنسي بالخردل والجوز", themeEn: "French lentil salad with mustard and walnuts", brief: "سلطة عدس أخضر بصلصة الخردل والليمون والجوز المحمص — طبق متوسطي غني بالألياف والحديد." },
  ],
  asian: [
    { themeAr: "ستير فراي دجاج بالخضار وصوص الصويا", themeEn: "Chicken stir-fry with vegetables and soy sauce", brief: "دجاج بالووك مع بروكلي وجزر وفلفل وصوص صويا خفيف فوق أرز بسمتي." },
    { themeAr: "شوربة دجاج بالزنجبيل والنعناع", themeEn: "Ginger chicken noodle soup", brief: "شوربة دجاج آسيوية بالزنجبيل والثوم مع خضار — عشاء خفيف دافئ." },
    { themeAr: "توفو مقلي بالكاجو والخضار", themeEn: "Tofu cashew stir-fry", brief: "توفو مقلي مع كاجو وخضار وصوص صويا — طبق نباتي عالي البروتين." },
    { themeAr: "شوربة وودلز بالخضار وصفار البيض", themeEn: "Vegetable noodle soup with egg", brief: "شوربة نودلز قمح كامل بالخضار وصفار بيض مسلوق وبصل أخضر — عشاء آسيوي خفيف متوازن." },
  ],
  international: [
    { themeAr: "أومليت البيض بالسبانخ والفيتا", themeEn: "Spinach and feta omelette", brief: "أومليت ببيض كامل وبياض إضافي مع سبانخ وجبنة فيتا — إفطار بروتين عالي." },
    { themeAr: "سلطة دجاج سيزر بالزبادي", themeEn: "Yogurt caesar chicken salad", brief: "دجاج مشوي فوق خس روماني مع صوص زبادي خفيف وبارميزان." },
    { themeAr: "شوفان بين بروتين بالموز وزبدة الفول السوداني", themeEn: "Overnight protein oats with banana and peanut butter", brief: "شوفان ليلي بالزبادي اليوناني والموز وزبدة الفول السوداني." },
    { themeAr: "بان كيك الشوفان البروتيني بالموز", themeEn: "Oat protein pancakes with banana", brief: "بان كيك بالشوفان المطحون والبيض والموز — فطور ما بعد التمرين بكربوهيدرات معقدة وبروتين." },
  ],
};

/** RC2 (forensics 2026-11-12): the anti-dup corpus is ALL recipe rows —
 *  published AND in_production/held/failed alike. The DB guards are
 *  status-blind (recipes_pair_slug_uidx is GLOBAL; a stale
 *  in_production master from an abandoned attempt burns its slug
 *  forever), so the idea layer must steer clear of every existing
 *  slug — the published-only check let "Ful Medames" pass R0 on
 *  2026-11-12 and die at R1 with a raw duplicate-key. */
export async function listRecentPairSlugs(limit = 60): Promise<string[]> {
  if (!isSupabaseAdminConfigured || !supabaseAdmin) return [];
  const { data } = await supabaseAdmin
    .from("recipes")
    .select("pair_slug")
    .order("created_at", { ascending: false })
    .limit(limit);
  return ((data as Array<{ pair_slug: string }>) ?? []).map((r) => r.pair_slug);
}

/** 2026-12-08 (SEO-GEO-AEO round 2 — run 48135588682, the Dec-8 R5 hold):
 *  published-recipe INGREDIENT profiles for the idea prompt. The anti-dup
 *  prompt carried only pair_slug dish NAMES — a "distinct dish" still
 *  landed on a near-identical ingredient base three times in a row
 *  (shrimp-cauliflower tabbouleh vs the published sea-bream-quinoa
 *  tabbouleh · ful medames vs the fava/cumin breakfast corpus → Q-GATE-4
 *  Jaccard 73-75% ×3, whole repair budget burned, no publish). The
 *  profiles let the model steer the INGREDIENT BASE away from every
 *  published recipe BEFORE the deterministic gate measures it — the gate
 *  itself is untouched (same 70% ceiling, same Jaccard). */
export async function listPublishedIngredientProfiles(limit = 16): Promise<string[]> {
  if (!isSupabaseAdminConfigured || !supabaseAdmin) return [];
  const { data: recent } = await supabaseAdmin
    .from("recipes")
    .select("id, pair_slug")
    .eq("status", "published")
    .order("published_at", { ascending: false })
    .limit(limit);
  const rows = (recent ?? []) as Array<{ id: string; pair_slug: string }>;
  if (rows.length === 0) return [];
  const { data: ings } = await supabaseAdmin
    .from("recipe_ingredients")
    .select("recipe_id, name_en")
    .in("recipe_id", rows.map((r) => r.id));
  const byRecipe = new Map<string, string[]>();
  for (const row of ((ings ?? []) as Array<{ recipe_id: string; name_en: string }>)) {
    const list = byRecipe.get(row.recipe_id) ?? [];
    list.push(row.name_en);
    byRecipe.set(row.recipe_id, list);
  }
  return rows.map((r) => `${r.pair_slug}: ${(byRecipe.get(r.id) ?? []).join(", ")}`);
}

export async function generateRecipeIdea(): Promise<{ idea: RecipeIdea; source: string }> {
  const slot = await pickIdeaSlot();
  const usedSlugs = await listRecentPairSlugs(30);
  const avoid = usedSlugs.length > 0
    ? `ALREADY-USED themes (pair_slug) — do NOT propose these dishes or close variants of them: ${usedSlugs.join(", ")}.`
    : "";
  // 2026-12-08: published ingredient profiles — the DIVERSITY law below
  // (see listPublishedIngredientProfiles for the measured failure class).
  const profiles = await listPublishedIngredientProfiles(16);
  const diversity = profiles.length > 0
    ? [
        `PUBLISHED RECIPES with their FULL ingredient lists — the deterministic publish gate REJECTS any new recipe whose ingredient set overlaps >70% (Jaccard) with ANY published recipe:`,
        ...profiles.map((p) => `- ${p}`),
        `DIVERSITY LAW: vary the PROTEIN source and the carb/vegetable BASE from every published recipe above — sharing ubiquitous staples (oil, salt, pepper, lemon, onion, garlic) is fine, but the core ingredient COMBINATION must be clearly new. Never propose another take on a published dish (same starred ingredient + same base).`,
      ].join("\n")
    : "";
  const prompt = [
    `Pick today's healthy recipe concept for Alkemos (fitness & nutrition platform, Egyptian/Arab audience).`,
    `REQUIRED slot: cuisine=${slot.cuisine}, mealType=${slot.mealType}.`,
    avoid,
    diversity,
    `Rules: a real dish that fits the cuisine AND the meal type; gym-friendly (visible protein source, honest macros); distinct from every already-used theme;`,
    `themeAr = the dish name in Modern Standard Arabic; themeEn = the English name; brief = 1-2 sentences describing the dish and its fitness value (Arabic).`,
    `Respond with STRICT JSON only: {"themeAr":"...","themeEn":"...","brief":"..."}`,
  ]
    .filter(Boolean)
    .join("\n");

  try {
    const { text, provider, model } = await dispatchAI("recipe:idea", prompt, {
      systemPrompt: "You are a strict JSON API endpoint. Output ONE valid JSON object and nothing else.",
    });
    const parsed = parseJsonLoose(text);
    const idea = ideaSchema.parse(parsed);
    return {
      idea: sealIdea({ ...idea, cuisine: slot.cuisine, mealType: slot.mealType, goal: "maintenance" }),
      source: `${provider}:${model}`,
    };
  } catch {
    // Deterministic fallback (plan §6.2 R0 — بلا AI). Prefer the first
    // bank entry whose slug is NOT already used (RC2: the corpus is ALL
    // rows — a random re-pick of a burned slug is a guaranteed R1
    // duplicate-key), else the random legacy pick.
    const bank = FALLBACK_IDEAS[slot.cuisine] ?? FALLBACK_IDEAS.international;
    const pick = bank.find((e) => !usedSlugs.includes(pairSlugify(e.themeEn)))
      ?? bank[Math.floor(Math.random() * bank.length)];
    return {
      idea: sealIdea({ ...pick, cuisine: slot.cuisine, mealType: slot.mealType, goal: "maintenance" }),
      source: "fallback:deterministic",
    };
  }
}

function sealIdea(base: {
  themeAr: string;
  themeEn: string;
  brief: string;
  cuisine: RecipeCuisine;
  mealType: RecipeMealType;
  goal: RecipeGoal;
}): RecipeIdea {
  return {
    ideaId: randomUUID(),
    themeAr: base.themeAr,
    themeEn: base.themeEn,
    cuisine: base.cuisine,
    goal: base.goal,
    mealType: base.mealType,
    brief: base.brief,
    sealedAt: new Date().toISOString(),
  };
}

/** R0 gate: theme must not duplicate ANY existing recipe row (Q-GATE-4/5
 *  at idea time). RC2 (forensics 2026-11-12): the corpus is ALL statuses —
 *  the DB unique indexes are status-blind, so a published-only check let
 *  an idea collide with a stale in_production master and die at R1. */
export async function ideaPassesGuards(idea: RecipeIdea): Promise<string | null> {
  // REC-9 (audit AI-GENERATION-PIPELINES 2026-11-15, P1 bucket 9): the
  // guard corpus is now UNLIMITED (one indexed column; the corpus grows
  // one row/day) — the old 200-row window let an idea collide with an
  // older slug sail through R0 and die at R1 on the raw duplicate-key,
  // classified failed instead of a therapeutic r0 hold.
  const themes = new Set(await listRecentPairSlugs(5000));
  if (themes.has(pairSlugify(idea.themeEn))) {
    return `theme "${idea.themeEn}" duplicates a recent pair_slug — rerun r0-idea`;
  }
  const collision = findBlogIntentCollision(idea.themeEn, idea.themeAr);
  if (collision) {
    return `idea collides with canonical intent "${collision.entry.cluster}" (${collision.entry.canonical}) — rerun r0-idea`;
  }
  return null;
}

/* ───────────────────────── R1 — the structure ───────────────────────── */

export type StructuredIngredient = {
  position: number;
  nameAr: string;
  nameEn: string;
  amountG: number;
  weightState: "raw" | "cooked";
  nutrientRefSlug: string;
  isOptional: boolean;
  noteAr?: string | null;
  noteEn?: string | null;
};

export type RecipeStructure = {
  servings: number;
  prepMinutes: number;
  cookMinutes: number;
  budgetTier: "low" | "medium" | "high";
  ingredients: StructuredIngredient[];
  stepsOutlineAr: string[];
  stepsOutlineEn: string[];
  cuisine: RecipeCuisine;
  mealType: RecipeMealType;
};

const structureSchema = z.object({
  servings: z.number().int().min(1).max(12),
  prepMinutes: z.number().int().min(0).max(600),
  cookMinutes: z.number().int().min(0).max(600),
  budgetTier: z.enum(["low", "medium", "high"]),
  ingredients: z
    .array(
      z.object({
        nameAr: z.string().trim().min(2).max(80),
        nameEn: z.string().trim().min(2).max(80),
        amountG: z.number().positive().max(5000),
        weightState: z.enum(["raw", "cooked"]),
        nutrientRefSlug: z.string().trim().min(2).max(80),
        isOptional: z.boolean().default(false),
      }),
    )
    .min(3)
    .max(25),
  stepsOutlineAr: z.array(z.string().trim().min(10).max(400)).min(3).max(15),
  stepsOutlineEn: z.array(z.string().trim().min(10).max(400)).min(3).max(15),
});

/** Load the reference catalog (slug + bilingual names + flags) for the R1
 *  prompt and grounding. */
export async function loadNutrientCatalog(): Promise<
  Array<{ slug: string; nameAr: string; nameEn: string; category: string }>
> {
  if (!isSupabaseAdminConfigured || !supabaseAdmin) return [];
  const { data, error } = await supabaseAdmin
    .from("nutrient_reference")
    .select("slug, name_ar, name_en, category")
    .order("slug");
  if (error || !data) return [];
  return (data as Array<Record<string, string>>).map((r) => ({
    slug: r.slug,
    nameAr: r.name_ar,
    nameEn: r.name_en,
    category: r.category,
  }));
}

export async function generateRecipeStructure(
  idea: RecipeIdea,
  catalog: Array<{ slug: string; nameAr: string; nameEn: string }>,
  repairFeedback?: string,
): Promise<{ structure: RecipeStructure; source: string }> {
  const catalogList = catalog.map((c) => `${c.slug} | ${c.nameEn} | ${c.nameAr}`).join("\n");
  const prompt = [
    `Design the recipe skeleton for: "${idea.themeEn}" / "${idea.themeAr}" (${idea.cuisine} cuisine, ${idea.mealType}).`,
    `Brief: ${idea.brief}`,
    ``,
    `HARD RULES:`,
    `1. Every ingredient MUST reference EXACTLY one slug from the CATALOG below (the nutrientRefSlug field) — no invented slugs.`,
    `2. Every ingredient MUST have amountG in GRAMS (a positive number) and weightState ("raw" or "cooked" — the state its grams are measured in).`,
    `3. Include the cooking fat/oil/sauce as a real ingredient (olive-oil/butter/ghee/tahini/...) when anything is cooked.`,
    `4. Season honestly: salt/spices in realistic grams (e.g. salt 2-4g).`,
    `5. servings 1-12, realistic prep/cook minutes. stepsOutlineAr/En: 3-15 short imperative steps each (skeleton, not prose).`,
    `6. Do NOT compute or output any nutrition numbers — the platform computes them from the reference data.`,
    // REC-3 (audit P1): the quantity-law prompt side — the R5 gate holds
    // violations; the instruction makes the FIRST attempt compliant.
    `7. QUANTITY LAW (gate-enforced): realistic amounts per ingredient — spices/salt ≤ 60g, oils/sweeteners ≤ 300g, meats ≤ 2500g, whole recipe 100g-15kg, one serving 50-1200g and 50-1500 kcal. Hallucinated quantities hold the recipe.`,
    // REC-5: the weight-state prompt side — the state must match the ref
    // row's own slug (a "-cooked" slug takes cooked grams).
    `8. WEIGHT STATE (gate-enforced): weightState must match the reference slug's own state — a "...-raw" slug takes RAW grams, a "...-cooked" slug takes COOKED grams (mismatches are converted by cooking yield at R2, changing the numbers).`,
    // REC-14: the halal narrative law (the ingredient catalog is halal by
    // construction; the R3 narrative is the guarded surface).
    `9. HALAL LAW (gate-enforced on every text surface): the platform is strictly halal — the final article/tips/substitutions/meta must NEVER mention pork, bacon, ham, lard, wine, beer, rum or any alcohol (exception: "turkey bacon" and cooking vinegar such as خل التفاح/خل النبيذ).`,
    ``,
    `CATALOG (slug | English | Arabic):`,
    catalogList,
    ...(repairFeedback ? [``, `REPAIR FEEDBACK from the previous attempt (fix these exactly):`, repairFeedback] : []),
    ``,
    `Respond with STRICT JSON only:`,
    `{"servings":N,"prepMinutes":N,"cookMinutes":N,"budgetTier":"low|medium|high",`,
    `"ingredients":[{"nameAr":"...","nameEn":"...","amountG":N,"weightState":"raw|cooked","nutrientRefSlug":"catalog-slug","isOptional":false}],`,
    `"stepsOutlineAr":["..."],"stepsOutlineEn":["..."]}`,
  ].join("\n");

  const { text, provider, model } = await dispatchAI("recipe:structure", prompt, {
    systemPrompt: "You are a strict JSON API endpoint. Output ONE valid JSON object and nothing else. Never invent catalog slugs.",
  });
  const parsed = structureSchema.parse(parseJsonLoose(text));

  const structure: RecipeStructure = {
    servings: parsed.servings,
    prepMinutes: parsed.prepMinutes,
    cookMinutes: parsed.cookMinutes,
    budgetTier: parsed.budgetTier,
    cuisine: idea.cuisine,
    mealType: idea.mealType,
    ingredients: parsed.ingredients.map((ing, i) => ({
      position: i + 1,
      nameAr: ing.nameAr,
      nameEn: ing.nameEn,
      amountG: ing.amountG,
      weightState: ing.weightState,
      nutrientRefSlug: ing.nutrientRefSlug,
      isOptional: ing.isOptional,
    })),
    stepsOutlineAr: parsed.stepsOutlineAr,
    stepsOutlineEn: parsed.stepsOutlineEn,
  };
  return { structure, source: `${provider}:${model}` };
}

/** Ground the structure: every ref slug must exist in the catalog. Returns
 *  the missing slugs (empty = grounded). */
export function groundStructure(
  structure: RecipeStructure,
  catalog: ReadonlySet<string>,
): string[] {
  const missing: string[] = [];
  for (const ing of structure.ingredients) {
    if (!catalog.has(ing.nutrientRefSlug)) missing.push(ing.nutrientRefSlug);
  }
  return missing;
}

/* ───────────────────────── R3 — the authoring ───────────────────────── */

export type AuthoredVersion = {
  language: "ar" | "en";
  title: string;
  excerpt: string;
  steps: Array<{ position: number; text: string }>;
  tips: string;
  storageInfo: string;
  substitutions: Array<{ from: string; to: string; note: string }>;
  metaTitle: string;
  metaDescription: string;
};

/* REC-12 (audit AI-GENERATION-PIPELINES, plan §9 P2 item 7 — executed
 * 2026-11-16): the zod ceilings MIRROR the GATE ceilings. The audit's
 * fail-fast pillar demanded the cheap deterministic checks run at R3
 * (done by the P1 sweep — r3EarlyDeterministicViolations inside the
 * retry loop); the sweep left the shared schema allowing metaTitle up
 * to 90 while clampMetaTitle rejects at 70 (ar) / 60 (en) — a draw the
 * battery ALWAYS rejected at the schema's door would still burn the
 * parse. Same law, now FOUR aligned layers: prompt (≤70/≤60) → zod
 * (70/60) → the R3 early battery → R5 Q-GATE-2. metaDescription was
 * already aligned (50-160 both sides). */
const AUTHORED_META_TITLE_MAX: Record<"ar" | "en", number> = { ar: 70, en: 60 };

const authoredSchemaFor = (language: "ar" | "en") =>
  z.object({
    title: z.string().trim().min(5).max(110),
    excerpt: z.string().trim().min(40).max(400),
    steps: z.array(z.string().trim().min(15).max(700)).min(3).max(15),
    tips: z.string().trim().max(800).default(""),
    storageInfo: z.string().trim().max(500).default(""),
    substitutions: z
      .array(z.object({ from: z.string().trim().min(2), to: z.string().trim().min(2), note: z.string().trim().max(300) }))
      .max(6)
      .default([]),
    metaTitle: z.string().trim().min(5).max(AUTHORED_META_TITLE_MAX[language]),
    metaDescription: z.string().trim().min(50).max(160),
  });

export async function authorRecipeVersion(
  language: "ar" | "en",
  input: {
    themeAr: string;
    themeEn: string;
    cuisine: string;
    mealType: string;
    servings: number;
    prepMinutes: number;
    cookMinutes: number;
    ingredients: ReadonlyArray<{ nameAr: string; nameEn: string; amountG: number; weightState: string }>;
    stepsOutline: readonly string[];
    computedPerServing: { calories: number; protein: number; carbs: number; fat: number; fiber: number };
    /** AI-QUALITY-REPAIR-LOOP (owner order 2026-11-16): the ONE-SHOT
     * repair directive — the exact deterministic gate violations the
     * previous authoring attempt (or the R5 hold the runner reset)
     * produced, threaded into the prompt as a B1-style REPAIR note so
     * the model fixes the NAMED causes instead of re-reading the
     * identical prompt and reproducing the identical violations. Absent
     * on every normal run (byte-identical prompt). */
    repairDirective?: string;
  },
): Promise<{ version: AuthoredVersion; source: string }> {
  const ar = language === "ar";
  const ingredientLines = input.ingredients
    .map((i) =>
      ar
        ? `- ${i.nameAr}: ${i.amountG} جم (${i.weightState === "raw" ? "نيئ" : "مطبوخ"})`
        : `- ${i.nameEn}: ${i.amountG} g (${i.weightState})`,
    )
    .join("\n");

  // AI-QUALITY-REPAIR-LOOP: the sanitized one-shot repair block (the
  // B1 sanitize law — control chars stripped, single line, ≤1500 chars).
  // Absent ⇒ the prompt array is byte-identical to the pre-2026-11-16
  // authoring prompt (normal runs never see it).
  const repairBlock = (() => {
    const raw = input.repairDirective;
    if (!raw) return null;
    const cleaned = raw.replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim();
    return cleaned ? cleaned.slice(0, 1500) : null;
  })();

  const prompt = ar
    ? [
        `اكتب النسخة العربية الأصلية لوصفة «${input.themeAr}» (${input.cuisine} — ${input.mealType}).`,
        ``,
        `الحقائق المشتركة الثابتة (لا تغيّرها أبدًا):`,
        `- الحصص: ${input.servings} · التحضير: ${input.prepMinutes} دقيقة · الطهي: ${input.cookMinutes} دقيقة`,
        `- المكونات بالأوزان:`,
        ingredientLines,
        `- القيم المحسوبة لكل حصة (اذكرها كما هي حرفيًا إن ذكرتها): ${input.computedPerServing.calories} سعرة · بروتين ${input.computedPerServing.protein} جم · كربوهيدرات ${input.computedPerServing.carbs} جم · دهون ${input.computedPerServing.fat} جم · ألياف ${input.computedPerServing.fiber} جم`,
        ``,
        `المطلوب: عربية فصحى حديثة رصينة (ممنوع العامية)، مقدمة تحريرية فريدة (لا ترجمة لأي نص آخر)،`,
        `خطوات مرقمة 3-15 خطوة عملية مفصلة، نصائح، معلومات تخزين، بدائل واقعية، عنوان جذاب،`,
        `metaTitle ≤ 70 حرفًا، metaDescription بين 50 و160 حرفًا.`,
        // REC-14 (audit P1): the halal narrative law — R5 scans every text
        // surface with the same token law the ingredient gate uses.
        `قانون الحلال (تُفحص آليًّا كل نصوص الوصفة): ممنوع نهائيًا ذكر لحم الخنزير أو مشتقاته (بيكون/لحم مقدد/هام) أو أي مشروب كحولي (نبيذ/بيرة/روم) في أي نص — الاستثناءان: «بيكون رومي» وخل الطبخ (خل التفاح/خل النبيذ).`,
        // REC-15 (audit P1): steps↔ingredients coherence — both directions
        // are gate-enforced at R5.
        `قانون تماسك الخطوات (تُفحص آليًّا): كل خطوة تذكر فقط مكونات القائمة الفعلية — لا تذكر مكوّنًا غير موجود بالقائمة (ولا حتى كريمات/أجبانًا غير مدرجة)، وكل مكوّن غير اختياري يجب أن يظهر في خطوة واحدة على الأقل.`,
        `مخطط الخطوات المقترح:`,
        input.stepsOutline.map((s, i) => `${i + 1}. ${s}`).join("\n"),
        ...((repairBlock
          ? [
              ``,
              `إعادة إصلاح موجّهة — النسخة السابقة رُفضت بوابات الجودة الحتمية لهذه المخالفات بالضبط (أصلح كل واحدة عند سببها الحقيقي؛ التعليمات أعلاه كلها سارية كاملة):`,
              repairBlock,
              `إصلاح المخالفة يعني تصحيح سببها — ممنوع التغطية بحشو أو تكرار أو اختلاق معلومات.`,
            ]
          : []) as string[]),
        ``,
        `أخرج JSON صارمًا فقط بالحقول:`,
        `{"title":"...","excerpt":"...","steps":["..."],"tips":"...","storageInfo":"...","substitutions":[{"from":"...","to":"...","note":"..."}],"metaTitle":"...","metaDescription":"..."}`,
      ].join("\n")
    : [
        `Write the original English version of the recipe "${input.themeEn}" (${input.cuisine} — ${input.mealType}).`,
        ``,
        `Fixed shared facts (NEVER change them):`,
        `- Servings: ${input.servings} · Prep: ${input.prepMinutes} min · Cook: ${input.cookMinutes} min`,
        `- Ingredients with weights:`,
        ingredientLines,
        `- Computed values per serving (quote verbatim if you mention them): ${input.computedPerServing.calories} kcal · protein ${input.computedPerServing.protein} g · carbs ${input.computedPerServing.carbs} g · fat ${input.computedPerServing.fat} g · fiber ${input.computedPerServing.fiber} g`,
        ``,
        `Deliver: a unique editorial voice (this is NOT a translation of any other text), an engaging excerpt,`,
        `3-15 numbered practical steps, tips, storage info, realistic substitutions, a compelling title,`,
        `metaTitle ≤ 60 chars, metaDescription between 50 and 160 chars.`,
        // REC-14: the halal narrative law (EN side).
        `HALAL LAW (gate-enforced on every text surface): NEVER mention pork, bacon, ham, lard, wine, beer, rum or any alcohol anywhere in the text — the only exceptions: "turkey bacon" and cooking vinegar.`,
        // REC-15: steps↔ingredients coherence (EN side).
        `STEPS COHERENCE (gate-enforced): steps mention ONLY ingredients from the actual list — never a listed-nowhere ingredient (not even creams/cheeses absent from the list), and every non-optional ingredient must appear in at least one step.`,
        `Suggested steps outline:`,
        input.stepsOutline.map((s, i) => `${i + 1}. ${s}`).join("\n"),
        ...((repairBlock
          ? [
              ``,
              `DIRECTED REPAIR RETRY — the previous version of this recipe was REJECTED by the deterministic quality gates for EXACTLY these violations (fix every one at its actual cause; all the standing instructions above still apply in full):`,
              repairBlock,
              `Fixing a violation means correcting its cause — NEVER mask it with filler, repetition, or invented facts.`,
            ]
          : []) as string[]),
        ``,
        `Respond with STRICT JSON only:`,
        `{"title":"...","excerpt":"...","steps":["..."],"tips":"...","storageInfo":"...","substitutions":[{"from":"...","to":"...","note":"..."}],"metaTitle":"...","metaDescription":"..."}`,
      ].join("\n");

  // NOTE (guard law, scripts/check-ai-router-guard.sh check 3): the two
  // authoring ids ride an INLINE conditional first argument — the guard's
  // token scan sees both literals. A variable indirection (const fn = …)
  // hides them and reads as dead registrations (the 24de79d1 CI lesson).
  const { text, provider, model } = await dispatchAI(
    ar ? "recipe:author-ar" : "recipe:author-en",
    prompt,
    {
      systemPrompt: ar
        ? "أنت واجهة JSON صارمة. أخرج كائن JSON واحدًا صحيحًا فقط بلا أي نص خارجه."
        : "You are a strict JSON API endpoint. Output ONE valid JSON object and nothing else.",
    },
  );
  const parsed = authoredSchemaFor(language).parse(parseJsonLoose(text));

  const version: AuthoredVersion = {
    language,
    title: parsed.title,
    excerpt: parsed.excerpt,
    steps: parsed.steps.map((text, i) => ({ position: i + 1, text })),
    tips: parsed.tips,
    storageInfo: parsed.storageInfo,
    substitutions: parsed.substitutions,
    metaTitle: parsed.metaTitle,
    metaDescription: parsed.metaDescription,
  };
  return { version, source: `${provider}:${model}` };
}

/* ───────────── R5 advisory — the sampled narrative read ───────────── */
/* plan §6.1 row 5 / §6.2 R5: recipe:verify-narrative is an OPTIONAL,
 * SAMPLED cross-version consistency read. Advisory ONLY — it never
 * decides a number (the deterministic battery owns every numeric
 * verdict); at worst it holds the pair with a rerun-target exactly
 * like every other diagnostic. Fail-open: any provider/parse trouble
 * degrades to «no advisory», never blocks the deterministic verdict. */

export type NarrativeAdvisoryIssue = {
  severity: "high" | "low";
  language: "ar" | "en" | "both";
  field: string;
  problem: string;
};

export type NarrativeAdvisory = {
  consistent: boolean;
  issues: NarrativeAdvisoryIssue[];
};

const narrativeAdvisorySchema = z.object({
  consistent: z.boolean(),
  issues: z
    .array(
      z.object({
        severity: z.enum(["high", "low"]).catch("low"),
        language: z.enum(["ar", "en", "both"]).catch("both"),
        field: z.string().trim().max(60).catch(""),
        problem: z.string().trim().min(3).max(400),
      }),
    )
    .max(10)
    .default([]),
});

/** Deterministic 1-in-3 sample by scheduled day (days 1, 4, 7, … of the
 * month → ~10 pairs/month). No randomness — audits reproduce exactly
 * which days carried the advisory read. */
export function narrativeAdvisorySampled(scheduledFor: string): boolean {
  const day = Number((scheduledFor ?? "").slice(8, 10));
  return Number.isFinite(day) && day >= 1 && day <= 31 && day % 3 === 1;
}

/** Tolerant parse for the advisory payload (fail-open → null). */
export function parseNarrativeAdvisory(text: string): NarrativeAdvisory | null {
  try {
    return narrativeAdvisorySchema.parse(parseJsonLoose(text));
  } catch {
    return null;
  }
}

export async function verifyPairNarrative(input: {
  themeAr: string;
  themeEn: string;
  servings: number;
  prepMinutes: number;
  cookMinutes: number;
  ingredients: ReadonlyArray<{ nameAr: string; nameEn: string; amountG: number }>;
  perServing: { calories: number; protein: number; carbs: number; fat: number; fiber: number };
  versions: ReadonlyArray<{ language: "ar" | "en"; title: string; excerpt: string; steps: string[]; tips: string }>;
}): Promise<{ advisory: NarrativeAdvisory; source: string } | null> {
  const factLines = input.ingredients
    .map((i) => `- ${i.nameEn} / ${i.nameAr}: ${i.amountG} g`)
    .join("\n");
  const ar = input.versions.find((v) => v.language === "ar");
  const en = input.versions.find((v) => v.language === "en");
  if (!ar || !en) return null;

  const prompt = [
    `Cross-version consistency audit for the recipe pair "${input.themeEn}" / «${input.themeAr}».`,
    ``,
    `SHARED TRUTH (both versions must describe exactly this):`,
    `- Servings: ${input.servings} · Prep: ${input.prepMinutes} min · Cook: ${input.cookMinutes} min`,
    `- Ingredients (same grams in both):`,
    factLines,
    `- Computed per serving: ${input.perServing.calories} kcal · protein ${input.perServing.protein} g · carbs ${input.perServing.carbs} g · fat ${input.perServing.fat} g · fiber ${input.perServing.fiber} g`,
    ``,
    `ARABIC VERSION:`,
    `Title: ${ar.title}`,
    `Excerpt: ${ar.excerpt}`,
    `Steps: ${ar.steps.map((s, i) => `${i + 1}. ${s}`).join(" ")}`,
    `Tips: ${ar.tips}`,
    ``,
    `ENGLISH VERSION:`,
    `Title: ${en.title}`,
    `Excerpt: ${en.excerpt}`,
    `Steps: ${en.steps.map((s, i) => `${i + 1}. ${s}`).join(" ")}`,
    `Tips: ${en.tips}`,
    ``,
    `Flag ONLY material contradictions: a step, technique, ingredient emphasis, serving/storage`,
    `instruction, or preparation claim that differs between the two versions OR contradicts the`,
    `shared truth. IGNORE stylistic voice, length, and phrasing differences — the two versions are`,
    `independently authored originals, NOT translations, so different prose is CORRECT by design.`,
    `Do NOT evaluate nutrition numbers (deterministic gates own them).`,
    ``,
    `Respond with STRICT JSON only:`,
    `{"consistent":true|false,"issues":[{"severity":"high"|"low","language":"ar"|"en"|"both","field":"...","problem":"..."}]}`,
    `severity "high" = a reader would follow materially different instructions; "low" = minor drift.`,
  ].join("\n");

  try {
    const { text, provider, model } = await dispatchAI("recipe:verify-narrative", prompt, {
      systemPrompt:
        "You are a strict JSON consistency-audit endpoint. Output ONE valid JSON object and nothing else.",
    });
    const advisory = parseNarrativeAdvisory(text);
    if (!advisory) return null;
    return { advisory, source: `${provider}:${model}` };
  } catch {
    // Advisory fail-open (plan §6.1 row 5): provider trouble never blocks
    // the deterministic verdict.
    return null;
  }
}

/* ───────────────────────── small helpers ───────────────────────── */

/** Tolerant JSON parse (the PHASE 161.5 hardened pattern: strips code
 *  fences, finds the outermost braces). */
export function parseJsonLoose(text: string): unknown {
  let t = (text ?? "").trim();
  t = t.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "");
  const first = t.indexOf("{");
  const last = t.lastIndexOf("}");
  if (first > 0 || last < t.length - 1) {
    if (first !== -1 && last > first) t = t.slice(first, last + 1);
  }
  return JSON.parse(t);
}

/** Latin slug builder (the blog slugifyAscii pattern — lowercase, ascii
 *  letters/digits/hyphens, collapsed). */
function latinSlug(title: string): string {
  return title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export function pairSlugify(title: string): string {
  return latinSlug(title) || "recipe";
}

/** REC-19 (audit AI-GENERATION-PIPELINES, plan §9 P2 item 8 — executed
 *  2026-11-16): the R1 master insert's pair_slug derivation. A title
 *  with NO latin letters/digits (an Arabic-only or drifted themeEn)
 *  slugifies to "" and the bare pairSlugify fallback "recipe" is a
 *  GUARANTEED second-occurrence collision against the GLOBAL unique
 *  index recipes_pair_slug_uidx. THIS wrapper keeps pairSlugify pure
 *  (its deterministic "recipe" fallback stays — the dedup comparisons
 *  in generateRecipeIdea rely on it) and degrades the empty-slug edge
 *  to a practically-collision-free unique form recipe-<8 hex>.
 *  Legitimate latin titles are byte-identical to pairSlugify — no
 *  behavior change on the normal path. */
export function pairSlugForMasterInsert(title: string): string {
  return latinSlug(title) || `recipe-${randomUUID().slice(0, 8)}`;
}

/** Unique slug per language against the recipe_versions table. */
export async function uniqueRecipeSlug(base: string, language: "ar" | "en"): Promise<string> {
  const root = pairSlugify(base);
  if (!isSupabaseAdminConfigured || !supabaseAdmin) return root;
  for (let i = 0; i < 5; i++) {
    const candidate = i === 0 ? root : `${root}-${i + 1}`;
    const { data } = await supabaseAdmin
      .from("recipe_versions")
      .select("id")
      .eq("slug", candidate)
      .eq("language", language)
      .maybeSingle();
    if (!data) return candidate;
  }
  return `${root}-${randomUUID().slice(0, 6)}`;
}

/** Taxonomy zod guards for R1 outputs (cuisine/goal/mealType closed sets). */
export function normalizeTaxonomyValue(v: string): string | null {
  if (isRecipeCuisine(v) || isRecipeGoal(v) || isRecipeMealType(v)) return v;
  return null;
}
