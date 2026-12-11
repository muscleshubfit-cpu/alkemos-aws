import "server-only";

/**
 * Unified AGENT SEARCH — the read-only data layer behind the Agent
 * Readiness surface (Phase 576, owner order 2026-12-11 «دمج وتحسين ميزات
 * Cloudflare Agent Readiness»).
 *
 * WHAT THIS IS: a single, dependency-light search over the platform's
 * LOCAL data sources (the curated food library, the exercise library,
 * the workout programs, the free tools, the membership tiers, the diet
 * systems and a curated page index). It powers:
 *   1. /.well-known/search (rewritten to /api/agent-search) — the
 *      "Search for Agents" convention (the same contract Cloudflare
 *      serves for its Search-for-Agents zones: `?q=` queries, results
 *      with source URLs), served FIRST-PARTY with zero new services.
 *   2. The /api/mcp MCP tools (search_site, search_foods, ...) — see
 *      src/lib/mcp-server.ts.
 *
 * LAWS KEPT (this file is additive — zero change to any existing route):
 *   - READ-ONLY: no DB writes, no auth, no cookies, no PII — only
 *     public catalog data and public URLs.
 *   - BILINGUAL: every row carries the AR and EN name and both URL
 *     variants (the site's language law: ar/en are independent
 *     surfaces — llms.txt §Language model).
 *   - TOOL-SERVING-TRUTH: nutrition numbers come from the Food row
 *     itself (per-100g reference) — never recomputed, never invented.
 *   - NO EXTERNAL CALLS: unlike /api/food-search (which layers the
 *     live open catalog + OFF), this search stays on the local arrays —
 *     fast, deterministic, zero egress, always available.
 *   - server-only: FOODS/EXERCISES arrays are server-only by the bundle
 *     law (2026-09-05) — importing them marks this module server-only.
 */

import { FOODS, getFoodBySlug } from "@/lib/foods";
import { EXERCISES } from "@/lib/exercises";
import { CATEGORY_LABELS, EQUIPMENT_LABELS, LEVEL_LABELS } from "@/lib/exercises-shared";
import { WORKOUT_PROGRAMS } from "@/lib/workout-programs";
import { TOOLS } from "@/lib/tools-shared";
import { MEMBERSHIPS } from "@/lib/memberships";
import { DIET_LEVELS, DIET_SYSTEMS } from "@/lib/diet-plan-matrix";
import { normalizeFoodText } from "@/lib/foods-shared";

const SITE =
  process.env.NEXT_PUBLIC_SITE_URL ||
  process.env.NEXT_PUBLIC_APP_URL ||
  "https://alkemos.com";

export type AgentSearchLang = "en" | "ar";

export type AgentSearchResult = {
  type: "food" | "exercise" | "program" | "tool" | "diet" | "page" | "membership";
  slug?: string;
  titleEn: string;
  titleAr: string;
  /** One factual line — numbers only from the data row itself. */
  infoEn?: string;
  infoAr?: string;
  urlEn: string;
  urlAr: string;
};

export type AgentFoodRow = {
  slug: string;
  nameEn: string;
  nameAr: string;
  category: string;
  per100g: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    fiber: number;
    sugar: number;
  };
  defaultGrams: number;
  defaultServingEn: string;
  defaultServingAr: string;
  urlEn: string;
  urlAr: string;
};

export type AgentExerciseRow = {
  slug: string;
  nameEn: string;
  nameAr: string;
  categoryEn: string;
  categoryAr: string;
  equipmentEn: string;
  equipmentAr: string;
  levelEn: string;
  levelAr: string;
  urlEn: string;
  urlAr: string;
};

// ---------------------------------------------------------------------------
// Curated static page index — mirrors the llms.txt section list (edited
// together by convention, same as llms-full.txt's sync note).
// ---------------------------------------------------------------------------

type StaticPage = { slug: string; titleEn: string; titleAr: string; keywords: string };

const STATIC_PAGES: StaticPage[] = [
  { slug: "memberships", titleEn: "Memberships & pricing", titleAr: "الاشتراكات والأسعار", keywords: "membership pricing plans premium pro coaching free subscription price tiers quotas" },
  { slug: "tools", titleEn: "Free fitness & nutrition tools (calculators)", titleAr: "أدوات اللياقة والتغذية المجانية (حاسبات)", keywords: "tools calculators calorie bmi macro body fat water tracker calculators free" },
  { slug: "foods", titleEn: "Food library (nutrition database)", titleAr: "مكتبة الأطعمة (قاعدة البيانات الغذائية)", keywords: "foods nutrition database calories protein macros library catalog" },
  { slug: "exercises", titleEn: "Exercise library", titleAr: "مكتبة التمارين", keywords: "exercises workout library form instructions muscles" },
  { slug: "programs", titleEn: "Workout programs", titleAr: "برامج التدريب", keywords: "programs workout training split routine beginner advanced home gym" },
  { slug: "diet-plan", titleEn: "Diet plan library (ready-made daily plans)", titleAr: "مكتبة خطط النظام الغذائي (خطط يومية جاهزة)", keywords: "diet plan meal calories balanced high protein keto vegetarian ready made" },
  { slug: "recipes", titleEn: "Healthy recipes", titleAr: "وصفات صحية", keywords: "recipes cooking healthy meal ideas per serving nutrition" },
  { slug: "blog", titleEn: "Evidence-based fitness blog", titleAr: "المدونة العلمية للياقة", keywords: "blog articles evidence training nutrition guides" },
  { slug: "evo", titleEn: "EVO — AI fitness coach", titleAr: "EVO — مدرّب اللياقة الذكي", keywords: "evo ai coach chat assistant planner" },
  { slug: "ai-meal-planner", titleEn: "AI meal planner", titleAr: "مخطط الوجبات بالذكاء الاصطناعي", keywords: "ai meal planner nutrition plan generation" },
  { slug: "ai-workout-planner", titleEn: "AI workout planner", titleAr: "مخطط التمارين بالذكاء الاصطناعي", keywords: "ai workout planner training plan generation" },
  { slug: "meal-planner", titleEn: "Manual meal planner", titleAr: "مخطط الوجبات اليدوي", keywords: "meal planner build meal foods" },
  { slug: "workout-planner", titleEn: "Manual workout planner", titleAr: "مخطط التمارين اليدوي", keywords: "workout planner build routine exercises" },
  { slug: "macro-tracker", titleEn: "Macro tracker (food diary)", titleAr: "متتبع المغذيات (يوميات الطعام)", keywords: "macro tracker diary log food daily" },
  { slug: "coaching", titleEn: "1-on-1 online coaching", titleAr: "التدريب الأونلاين الفردي", keywords: "coaching personal coach 1on1 training nutrition supervision" },
  { slug: "for-coaches", titleEn: "For coaches (join the platform)", titleAr: "للمدربين (انضم للمنصة)", keywords: "coach join recruit apply trainer income" },
  { slug: "coaches", titleEn: "Coaches directory", titleAr: "دليل المدربين", keywords: "coaches list directory specialties" },
  { slug: "compare", titleEn: "Platform comparisons", titleAr: "مقارنات المنصة", keywords: "compare myfitnesspal freeletics exrx comparison vs" },
  { slug: "collections", titleEn: "Collections & hubs", titleAr: "المجموعات والألبومات", keywords: "collections hubs high protein keto foods exercises" },
  { slug: "about", titleEn: "About Alkemos", titleAr: "عن Alkemos", keywords: "about mission story founder" },
  { slug: "faq", titleEn: "FAQ (payments, features)", titleAr: "الأسئلة الشائعة (الدفع والميزات)", keywords: "faq payment paypal instapay vodafone questions" },
  { slug: "data-credits", titleEn: "Data sources & licenses (USDA, CNF, OFF)", titleAr: "مصادر البيانات والتراخيص", keywords: "data credits usda open food facts license odbl sources" },
  { slug: "authors/ahmed-zake", titleEn: "About the author (Ahmed Zake)", titleAr: "عن المؤلف (أحمد زكي)", keywords: "author ahmed zake certifications review" },
  { slug: "affiliate-store", titleEn: "Affiliate store (fitness products)", titleAr: "متجر المنتات (الأفلييت)", keywords: "store shop products supplements equipment amazon affiliate" },
  { slug: "contact", titleEn: "Contact", titleAr: "تواصل معنا", keywords: "contact email support message" },
  { slug: "privacy", titleEn: "Privacy policy", titleAr: "سياسة الخصوصية", keywords: "privacy policy data gdpr" },
  { slug: "terms", titleEn: "Terms of service", titleAr: "شروط الاستخدام", keywords: "terms service legal" },
];

// ---------------------------------------------------------------------------
// Matching — reuses the platform's shared bilingual normalizer
// (diacritics/alef/ya/ta-marbuta folding + ال stripping) so Arabic
// queries match exactly the way the site's own food search matches.
// ---------------------------------------------------------------------------

function tokens(q: string): string[] {
  return normalizeFoodText(q).split(" ").filter(Boolean);
}

function haystackScore(queryTokens: string[], haystack: string): number {
  const norm = normalizeFoodText(haystack);
  if (!norm || !queryTokens.length) return 0;
  let score = 0;
  for (const t of queryTokens) {
    if (!t) continue;
    if (norm.includes(t)) score += 2;
    else if (t.length >= 4 && norm.slice(0, Math.max(8, t.length + 2)).includes(t.slice(0, 4)))
      score += 1;
  }
  return score;
}

function clampLimit(raw: number | undefined, fallback: number, max: number): number {
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) return fallback;
  return Math.min(Math.floor(n), max);
}

export function validQuery(q: unknown): q is string {
  return typeof q === "string" && q.trim().length >= 2 && q.trim().length <= 200;
}

// ---------------------------------------------------------------------------
// Per-source search functions (all read-only, all local data)
// ---------------------------------------------------------------------------

export function searchFoods(query: string, limit = 8): AgentFoodRow[] {
  const qt = tokens(query);
  if (!qt.length) return [];
  const scored: Array<{ row: AgentFoodRow; score: number }> = [];
  for (const f of FOODS) {
    const score = haystackScore(qt, `${f.nameEn} ${f.nameAr} ${f.slug.replace(/-/g, " ")}`);
    if (score >= 2) {
      scored.push({
        score,
        row: {
          slug: f.slug,
          nameEn: f.nameEn,
          nameAr: f.nameAr,
          category: f.category,
          per100g: f.per100g,
          defaultGrams: f.defaultGrams,
          defaultServingEn: f.defaultServingEn,
          defaultServingAr: f.defaultServingAr,
          urlEn: `${SITE}/foods/${f.slug}`,
          urlAr: `${SITE}/ar/foods/${f.slug}`,
        },
      });
    }
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, clampLimit(limit, 8, 20)).map((s) => s.row);
}

export function getFood(slug: string): AgentFoodRow | null {
  const f = getFoodBySlug(String(slug).slice(0, 200));
  if (!f) return null;
  return {
    slug: f.slug,
    nameEn: f.nameEn,
    nameAr: f.nameAr,
    category: f.category,
    per100g: f.per100g,
    defaultGrams: f.defaultGrams,
    defaultServingEn: f.defaultServingEn,
    defaultServingAr: f.defaultServingAr,
    urlEn: `${SITE}/foods/${f.slug}`,
    urlAr: `${SITE}/ar/foods/${f.slug}`,
  };
}

export function searchExercises(query: string, limit = 8): AgentExerciseRow[] {
  const qt = tokens(query);
  if (!qt.length) return [];
  const scored: Array<{ row: AgentExerciseRow; score: number }> = [];
  for (const e of EXERCISES) {
    const score = haystackScore(qt, `${e.nameEn} ${e.nameAr} ${e.slug.replace(/-/g, " ")}`);
    if (score >= 2) {
      scored.push({
        score,
        row: {
          slug: e.slug,
          nameEn: e.nameEn,
          nameAr: e.nameAr,
          categoryEn: CATEGORY_LABELS[e.category]?.en ?? e.category,
          categoryAr: CATEGORY_LABELS[e.category]?.ar ?? e.category,
          equipmentEn: EQUIPMENT_LABELS[e.equipment]?.en ?? e.equipment,
          equipmentAr: EQUIPMENT_LABELS[e.equipment]?.ar ?? e.equipment,
          levelEn: LEVEL_LABELS[e.level]?.en ?? e.level,
          levelAr: LEVEL_LABELS[e.level]?.ar ?? e.level,
          urlEn: `${SITE}/exercises/${e.slug}`,
          urlAr: `${SITE}/ar/exercises/${e.slug}`,
        },
      });
    }
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, clampLimit(limit, 8, 20)).map((s) => s.row);
}

export type AgentProgramRow = {
  slug: string;
  nameEn: string;
  nameAr: string;
  summaryEn: string;
  summaryAr: string;
  urlEn: string;
  urlAr: string;
};

export function getPrograms(): AgentProgramRow[] {
  return WORKOUT_PROGRAMS.map((p) => ({
    slug: p.slug,
    nameEn: p.nameEn,
    nameAr: p.nameAr,
    summaryEn: cleanLine(p.descriptionEn),
    summaryAr: cleanLine(p.descriptionAr),
    urlEn: `${SITE}/programs/${p.slug}`,
    urlAr: `${SITE}/ar/programs/${p.slug}`,
  }));
}

export type AgentToolRow = {
  slug: string;
  nameEn: string;
  nameAr: string;
  descEn: string;
  descAr: string;
  urlEn: string;
  urlAr: string;
};

export function getTools(): AgentToolRow[] {
  return TOOLS.map((t) => ({
    slug: t.slug,
    nameEn: t.nameEn,
    nameAr: t.nameAr,
    descEn: t.descEn,
    descAr: t.descAr,
    urlEn: `${SITE}/tools/${t.slug}`,
    urlAr: `${SITE}/ar/tools/${t.slug}`,
  }));
}

export type AgentMembershipRow = {
  id: string;
  nameEn: string;
  nameAr: string;
  priceMonthly: number | null;
  priceYearly: number | null;
  taglineEn: string;
  taglineAr: string;
  evoChatDailyLimit: number | null;
  aiPlanMonthlyLimit: number;
  aiSwapMonthlyLimit: number;
  adsEnabled: boolean;
  urlEn: string;
  urlAr: string;
};

/** The tiers' single source of truth is src/lib/memberships.ts — this is
 *  a read-only projection of it (no numbers invented, per the source-of-
 *  truth map in STATE.md). */
export function getMemberships(): AgentMembershipRow[] {
  return MEMBERSHIPS.map((m) => ({
    id: m.id,
    nameEn: m.nameEn,
    nameAr: m.nameAr,
    priceMonthly: m.priceMonthly,
    priceYearly: m.priceYearly,
    taglineEn: m.taglineEn,
    taglineAr: m.taglineAr,
    evoChatDailyLimit: m.limits.evoChatDailyLimit,
    aiPlanMonthlyLimit: m.limits.aiPlanMonthlyLimit ?? 0,
    aiSwapMonthlyLimit: m.limits.evoSwapMonthlyLimit ?? 0,
    adsEnabled: m.limits.adsEnabled,
    urlEn: `${SITE}/memberships`,
    urlAr: `${SITE}/ar/memberships`,
  }));
}

export type AgentDietPlanCatalog = {
  systems: Array<{ slug: string; nameEn: string; nameAr: string }>;
  calorieLevels: number[];
  urlEn: string;
  urlAr: string;
  noteEn: string;
  noteAr: string;
};

export function getDietPlanCatalog(): AgentDietPlanCatalog {
  return {
    systems: DIET_SYSTEMS.map((s) => ({ slug: s.slug, nameEn: s.nameEn, nameAr: s.nameAr })),
    calorieLevels: [...DIET_LEVELS],
    urlEn: `${SITE}/diet-plan`,
    urlAr: `${SITE}/ar/diet-plan`,
    noteEn:
      "24 ready-made daily plans (6 calorie levels x 4 systems), in grams and calories, per system card.",
    noteAr:
      "24 خطة يومية جاهزة (6 مستويات سعرات × 4 أنظمة)، بالجرامات والسعرات، لكل نظام في بطاقته.",
  };
}

function cleanLine(s: string | undefined | null, max = 160): string {
  const t = String(s || "").replace(/\s+/g, " ").trim();
  return t.length > max ? `${t.slice(0, max - 1)}…` : t;
}

// ---------------------------------------------------------------------------
// Unified search — the /.well-known/search + search_site surface
// ---------------------------------------------------------------------------

export function searchAll(
  query: string,
  opts: { limit?: number; lang?: AgentSearchLang } = {},
): { query: string; count: number; results: AgentSearchResult[] } {
  const limit = clampLimit(opts.limit, 12, 20);
  const results: AgentSearchResult[] = [];
  const push = (r: AgentSearchResult) => {
    if (results.length < limit) results.push(r);
  };

  const foods = searchFoods(query, 4);
  for (const f of foods) {
    push({
      type: "food",
      slug: f.slug,
      titleEn: f.nameEn,
      titleAr: f.nameAr,
      infoEn: `${f.per100g.calories} kcal, ${f.per100g.protein} g protein, ${f.per100g.carbs} g carbs, ${f.per100g.fat} g fat per 100 g`,
      infoAr: `${f.per100g.calories} سعرة، ${f.per100g.protein} جم بروتين، ${f.per100g.carbs} جم كربوهيدرات، ${f.per100g.fat} جم دهون لكل 100 جم`,
      urlEn: f.urlEn,
      urlAr: f.urlAr,
    });
  }

  const exercises = searchExercises(query, 3);
  for (const e of exercises) {
    push({
      type: "exercise",
      slug: e.slug,
      titleEn: e.nameEn,
      titleAr: e.nameAr,
      infoEn: `${e.categoryEn} · ${e.equipmentEn} · ${e.levelEn}`,
      infoAr: `${e.categoryAr} · ${e.equipmentAr} · ${e.levelAr}`,
      urlEn: e.urlEn,
      urlAr: e.urlAr,
    });
  }

  const qt = tokens(query);
  if (qt.length) {
    for (const p of WORKOUT_PROGRAMS) {
      if (results.length >= limit) break;
      if (haystackScore(qt, `${p.nameEn} ${p.nameAr} ${p.slug}`) >= 2) {
        push({
          type: "program",
          slug: p.slug,
          titleEn: p.nameEn,
          titleAr: p.nameAr,
          infoEn: cleanLine(p.descriptionEn, 120),
          infoAr: cleanLine(p.descriptionAr, 120),
          urlEn: `${SITE}/programs/${p.slug}`,
          urlAr: `${SITE}/ar/programs/${p.slug}`,
        });
      }
    }

    for (const t of TOOLS) {
      if (results.length >= limit) break;
      if (haystackScore(qt, `${t.nameEn} ${t.nameAr} ${t.slug} ${t.descEn} ${t.descAr}`) >= 2) {
        push({
          type: "tool",
          slug: t.slug,
          titleEn: t.nameEn,
          titleAr: t.nameAr,
          infoEn: cleanLine(t.descEn, 120),
          infoAr: cleanLine(t.descAr, 120),
          urlEn: `${SITE}/tools/${t.slug}`,
          urlAr: `${SITE}/ar/tools/${t.slug}`,
        });
      }
    }

    for (const p of STATIC_PAGES) {
      if (results.length >= limit) break;
      if (haystackScore(qt, `${p.titleEn} ${p.titleAr} ${p.slug.replace(/[-/]/g, " ")} ${p.keywords}`) >= 2) {
        push({
          type: "page",
          slug: p.slug,
          titleEn: p.titleEn,
          titleAr: p.titleAr,
          urlEn: `${SITE}/${p.slug}`,
          urlAr: p.slug === "" ? `${SITE}/ar` : `${SITE}/ar/${p.slug}`,
        });
      }
    }

    for (const m of MEMBERSHIPS) {
      if (results.length >= limit) break;
      if (haystackScore(qt, `${m.nameEn} ${m.nameAr} membership subscription price`) >= 2) {
        push({
          type: "membership",
          slug: m.id,
          titleEn: `${m.nameEn} membership`,
          titleAr: `اشتراك ${m.nameAr}`,
          infoEn: `${m.priceMonthly === 0 ? "Free" : `$${m.priceMonthly}/mo or $${m.priceYearly}/yr`} — ${m.taglineEn}`,
          infoAr: `${m.priceMonthly === 0 ? "مجاني" : `${m.priceMonthly}$ شهريًا أو ${m.priceYearly}$ سنويًا`} — ${m.taglineAr}`,
          urlEn: `${SITE}/memberships`,
          urlAr: `${SITE}/ar/memberships`,
        });
      }
    }

    for (const s of DIET_SYSTEMS) {
      if (results.length >= limit) break;
      if (haystackScore(qt, `${s.nameEn} ${s.nameAr} diet plan`) >= 2) {
        push({
          type: "diet",
          slug: s.slug,
          titleEn: `${s.nameEn} diet plans`,
          titleAr: `خطط ${s.nameAr}`,
          urlEn: `${SITE}/diet-plan`,
          urlAr: `${SITE}/ar/diet-plan`,
        });
      }
    }
  }

  return { query, count: results.length, results };
}

// ---------------------------------------------------------------------------
// Markdown formatter — the /.well-known/search response body (the
// Search-for-Agents convention: results in Markdown with source URLs).
// ---------------------------------------------------------------------------

const TYPE_LABEL: Record<AgentSearchResult["type"], { en: string; ar: string }> = {
  food: { en: "Foods", ar: "الأطعمة" },
  exercise: { en: "Exercises", ar: "التمارين" },
  program: { en: "Programs", ar: "البرامج" },
  tool: { en: "Tools", ar: "الأدوات" },
  diet: { en: "Diet plans", ar: "خطط النظام الغذائي" },
  page: { en: "Pages", ar: "الصفحات" },
  membership: { en: "Memberships", ar: "الاشتراكات" },
};

export function formatAgentSearchMarkdown(
  search: { query: string; count: number; results: AgentSearchResult[] },
  lang: AgentSearchLang = "en",
): string {
  const ar = lang === "ar";
  // The heading format is the Search-for-Agents scanner contract (the
  // SKILL.md law): the body MUST start with `# Search results for: "<q>"`
  // (and/or an Accept-Query header) so agents can tell results from an
  // ordinary page — keep it verbatim in both languages, with a translated
  // subtitle beneath for the Arabic surface.
  const lines: string[] = [`# Search results for: "${search.query}"`];
  if (ar) {
    lines.push(`نتائج البحث في Alkemos عن «${search.query}»`);
  }
  lines.push(
    ar
      ? `وُجد ${search.count} نتيجة عبر الأطعمة والتمارين والبرامج والأدوات والخطط والصفحات. المصدر: alkemos.com`
      : `Found ${search.count} results across foods, exercises, programs, tools, plans and pages. Source: alkemos.com`,
  );
  lines.push("");
  if (!search.results.length) {
    lines.push(
      ar
        ? "لا نتائج مطابقة. جرّب مصطلحًا أعم، أو استخدم أداة search_foods عبر /api/mcp."
        : "No matching results. Try a broader term, or use the search_foods tool via /api/mcp.",
    );
    return lines.join("\n");
  }

  const byType = new Map<AgentSearchResult["type"], AgentSearchResult[]>();
  for (const r of search.results) {
    const arr = byType.get(r.type) ?? [];
    arr.push(r);
    byType.set(r.type, arr);
  }
  for (const [type, rows] of byType) {
    lines.push(`## ${TYPE_LABEL[type][ar ? "ar" : "en"]} (${rows.length})`);
    for (const r of rows) {
      const title = ar ? r.titleAr : r.titleEn;
      const info = ar ? r.infoAr ?? r.infoEn : r.infoEn ?? "";
      const url = ar ? r.urlAr : r.urlEn;
      lines.push(`- [${title}](${url})${info ? ` — ${info}` : ""}`);
    }
    lines.push("");
  }
  lines.push(
    ar
      ? "المزيد: دليل الموقع الكامل https://alkemos.com/llms.txt · أدوات الوكلاء https://alkemos.com/.well-known/mcp/server-card.json"
      : "More: full site guide https://alkemos.com/llms.txt · agent tools https://alkemos.com/.well-known/mcp/server-card.json",
  );
  return lines.join("\n");
}
