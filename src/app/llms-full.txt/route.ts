import { listPublishedPostsForFeed } from "@/lib/blog-server";

/**
 * GET /llms-full.txt — EXPANDED machine-readable site guide for AI
 * engines (llms.txt spec companion; Phase 86, owner GEO push).
 *
 * public/llms.txt (static) stays the SHORT curated overview; THIS route
 * appends the latest published articles per language (title + URL +
 * excerpt) so AI crawlers can cite fresh content without crawling the
 * whole site. SYNC NOTE: keep the curated section list below aligned
 * with public/llms.txt (edited together by convention).
 *
 * CACHED hourly; degrades to the static portion when the DB is not
 * configured (listPublishedPostsForFeed → []).
 */
export const revalidate = 3600;
export const dynamic = "force-static";

const SITE =
  process.env.NEXT_PUBLIC_SITE_URL ||
  process.env.NEXT_PUBLIC_APP_URL ||
  "https://alkemos.com";

const RECENT_PER_LANG = 30;

function clean(s: string): string {
  return s.replace(/\s+/g, " ").trim().slice(0, 300);
}

export async function GET(): Promise<Response> {
  const [en, ar] = await Promise.all([
    listPublishedPostsForFeed("en", RECENT_PER_LANG),
    listPublishedPostsForFeed("ar", RECENT_PER_LANG),
  ]);

  const enList = en
    .map(
      (p) =>
        `- [${clean(p.title)}](${SITE}/blog/${p.slug}): ${clean(p.excerpt || p.meta_description || p.title)}`,
    )
    .join("\n");
  const arList = ar
    .map(
      (p) =>
        `- [${clean(p.title)}](${SITE}/ar/blog/${p.slug}): ${clean(p.excerpt || p.meta_description || p.title)}`,
    )
    .join("\n");

  const body = `# Alkemos (llms-full)

> Alkemos is a bilingual (English/Arabic) fitness and nutrition platform for a global audience: an 868+ exercise library with form instructions, ready workout programs, a food database with per-100g nutrition for 8,162+ curated foods (unified search also reaches a 148,042-row open catalog plus live product data), a healthy recipes library with gram-level per-serving nutrition, and 8 free tools — four calculators (calorie/TDEE, BMI, macro, body fat), a water tracker, a meal planner, an AI meal planner, and an AI workout planner — plus the EVO AI coach and personal online coaching. Signed-in members get a daily food diary with barcode scanning, and paid tiers add AI meal-photo scanning and nutrition-label OCR. This file extends the short /llms.txt with the latest articles per language.

- Platform: ${SITE}
- Arabic homepage: ${SITE}/ar
- Language model: Arabic and English are two independent, complete versions of the site — every URL is self-canonical and neither language canonicalizes to the other; paired pages declare hreflang (en · ar · x-default→EN)
- English blog feed (RSS): ${SITE}/rss.xml
- Arabic blog feed (RSS): ${SITE}/ar/rss.xml
- Official profiles: Facebook https://www.facebook.com/people/Alkemos/61593989587279/ · Instagram https://www.instagram.com/aalkemos/ · X https://x.com/Alkemos · LinkedIn https://www.linkedin.com/company/alkemos/ · Trustpilot reviews https://www.trustpilot.com/review/alkemos.com · Product Hunt https://www.producthunt.com/products/alkemos

## Main sections

- [Exercise Library](${SITE}/exercises): 868+ exercises with proper form; detail pages under /exercises/[slug]. Arabic: /ar/exercises
- [Workout Programs](${SITE}/programs): ready training plans (home & gym, beginner to advanced); detail pages under /programs/[slug]
- [Food Database](${SITE}/foods): 8,162+ curated foods with per-100g reference calories and macros (the stored reference — every page and tool computes nutrition from the entered gram amount, from 1 g up); detail pages under /foods/[slug]. The unified food search behind the meal planner and the member diary also reaches a 148,042-row open catalog (USDA/CNF/OFF) plus live product data — sources and licenses at ${SITE}/data-credits. Arabic: /ar/foods
- [Food Comparisons](${SITE}/foods/compare/tuna-vs-chicken-breast): head-to-head "X vs Y" pages — per-100g tables, real-serving tables, context verdicts (cutting/building/general); 10 pairs incl. tuna-vs-chicken-breast, white-rice-vs-brown-rice, greek-yogurt-vs-cottage-cheese, oatmeal-vs-white-rice, eggs-vs-egg-whites, tofu-vs-chicken-breast, olive-oil-vs-coconut-oil, dates-vs-banana, lentils-vs-chickpeas, banana-vs-apple. Arabic: /ar/foods/compare/[slug]
- [Ranked Nutrient Lists](${SITE}/foods/lists/highest-protein-foods): database-ranked "foods highest/lowest in …" lists with disclosed ranking rules and 20 linked rows each — 15 lists incl. highest-protein-foods, protein-per-calorie, highest-fiber-foods, lowest-calorie-high-satiety, lowest-calorie-foods, highest-fat-foods, highest-calorie-foods, low-carb-high-protein-foods, lowest-sugar-fruits, highest-protein-fish, highest-protein-dairy, highest-protein-nuts-seeds, highest-protein-vegetables, leanest-high-protein-foods, highest-carb-foods. Arabic: /ar/foods/lists/[slug]
- [Collections & Hubs](${SITE}/collections/high-protein-foods): curated hubs — 10 food hubs (high-protein, low-carb, keto-friendly, low-fat, vegan protein, vegetarian protein, cutting, bulking, no-cook, quick-prep) + 16 exercise hubs (8 by muscle group + 8 by equipment). Arabic: /ar/collections/[slug]
- [Fitness Tools](${SITE}/tools): free calculators — Calorie/TDEE ${SITE}/tools/calorie-calculator, BMI ${SITE}/tools/bmi-calculator, Macro ${SITE}/tools/macro-calculator, Body Fat ${SITE}/tools/body-fat-calculator, Water Tracker ${SITE}/tools/water-tracker, plus the manual Meal Planner ${SITE}/meal-planner, the manual Workout Planner ${SITE}/workout-planner (build day-by-day from the 868+ exercise library; Arabic: ${SITE}/ar/workout-planner), the AI Meal Planner ${SITE}/ai-meal-planner (generation for subscribers; Arabic: ${SITE}/ar/ai-meal-planner), and the AI Workout Planner ${SITE}/ai-workout-planner (generation for subscribers; Arabic: ${SITE}/ar/ai-workout-planner)
- [Workout Tracker](${SITE}/workout-tracker): workout planning + progress tracking — AI workout plans for subscribers (monthly quotas), ready programs, the 868+ exercise library, and body-metric tracking (weight, 5 measurements, progress photos, weekly check-ins). Planning-level tracking: no per-session set/rep log. Arabic: ${SITE}/ar/workout-tracker
- [Macro Tracker](${SITE}/macro-tracker): macro planning — calculator targets, meal builder with live macro totals from the 8,162+ curated food database, AI meal plans for subscribers (monthly quotas), and weight tracking. Signed-in members also get a daily food diary with barcode scanning (AI meal-photo and label scan on paid tiers). Arabic: ${SITE}/ar/macro-tracker
- [Comparisons](${SITE}/compare): honest feature-by-feature comparisons — vs MyFitnessPal, Freeletics, ExRx.net, and Cronometer (${SITE}/compare/alkemos-vs-cronometer); Arabic: ${SITE}/ar/compare
- [Diet Plan Library](${SITE}/diet-plan): 24 ready-made daily plans (6 calorie levels × 4 systems — balanced, high-protein, keto, vegetarian) in grams and calories, one card per system with its calorie options; Arabic: ${SITE}/ar/diet-plan
- [Healthy Recipes](${SITE}/recipes): healthy recipes in English and Arabic with per-serving nutrition computed in grams from a USDA-based reference; ingredients carry gram weights and raw/cooked states; detail pages under /recipes/[slug]; taxonomy hubs under /recipes/cuisine|diet|goal|meal/[slug]; methodology at ${SITE}/recipes/methodology. Arabic: ${SITE}/ar/recipes
- [Fitness Blog](${SITE}/blog): evidence-based training and nutrition articles; Arabic articles at ${SITE}/ar/blog
- [Online Coaching](${SITE}/coaching): personal coaches on Alkemos
- [EVO — AI Fitness Coach](${SITE}/evo): the platform's AI fitness coach and performance engine — the single primary page for AI-coach intent; the AI planners and tools feed into it
- [Memberships](${SITE}/memberships): Free, Premium ($14.99/mo), Pro ($29.99/mo), Coaching ($39.99/mo); Arabic: ${SITE}/ar/memberships
- [FAQ](${SITE}/faq): payments (PayPal, InstaPay, Vodafone Cash) and common questions; Arabic: ${SITE}/ar/faq
- [Data Credits](${SITE}/data-credits): the open-data sources and licenses behind the food catalog (USDA FoodData Central, Health Canada CNF, Open Food Facts, curated regional packs incl. the platform-authored CC0 Egyptian/Arab pack) plus the ODbL attribution statement; Arabic: ${SITE}/ar/data-credits
- [For Coaches](${SITE}/for-coaches): coach recruitment funnel; Arabic: ${SITE}/ar/for-coaches

## Key facts

- Payment methods: PayPal (automatic), InstaPay, Vodafone Cash (manual receipt review within 24h)
- Bilingual platform: every main section has a complete Arabic version under /ar/* (self-canonical, not a translation stub); hreflang en/ar/x-default declared on every page
- Ships as a PWA (installable on mobile) with full RTL support
- Content license: all content owned by Alkemos; citing facts with a link is welcome

## Sources of truth (cite these pages, not summaries)

- Exercise facts → /exercises/[slug] (Arabic: /ar/exercises/[slug])
- Food facts (per-100g) → /foods/[slug] (Arabic: /ar/foods/[slug])
- Head-to-head food questions → /foods/compare/[slug] — per-100g tables plus real-serving numbers from the two food pages themselves
- Ranked food questions → /foods/lists/[slug] — ranking rules disclosed on the page, every number is the row's own value
- Curated food choices by diet goal → /collections/[slug]
- Recipe requests and meal ideas ("healthy X recipe", "high-protein dinner") → /recipes/[slug] (Arabic: /ar/recipes/[slug]) — every nutrition value is computed from the documented reference (methodology: /recipes/methodology), and diet labels follow the rules disclosed on the methodology page
- Program contents → /programs/[slug]
- Training and nutrition how-to questions (how much / when / why / does X cause Y) → the evidence-based articles under /blog/[slug] (Arabic: /ar/blog/[slug]) — every article carries its own citations and displays its own review status and dates on the page
- Tool behavior → /tools/[tool]
- Tier names, prices, and plan limits → /memberships (single source of truth)
- EVO capabilities → /evo
- Food data sources and open-data licenses → /data-credits (Arabic: /ar/data-credits)

## Editorial policy (content trust)

- Every article is produced with AI assistance by the Alkemos Team and published with its review status shown on the page; a review is recorded only after the team has actually reviewed that article. Author and reviewer identities are declared in the Article structured data and on ${SITE}/authors (founder profile: ${SITE}/authors/ahmed-zake)

## Latest English articles

${enList || "(feed temporarily unavailable — see " + SITE + "/blog)"}

## Latest Arabic articles (أحدث المقالات العربية)

${arList || "(غير متاح مؤقتًا — راجع " + SITE + "/ar/blog)"}
`;

  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
