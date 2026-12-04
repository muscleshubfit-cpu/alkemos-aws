/**
 * NUTRITION-TOOLS-SHARED — the single source for the nutrition-tools
 * cluster (FEATURE-DISCOVERY 2026-12-05: بعد موجات التغذية المنفذة،
 * لكل ميزة مدخل واضح في مكانها الطبيعي — لا أدوات مدفونة).
 *
 * The TOOLS-shared precedent (Phase 195): the hub data lives here and
 * every consumer (homepage · /tools hub · the food library · the member
 * dashboard) renders from the SAME array — no drift between surfaces.
 *
 * Client-safe by law (the foods-shared pattern): pure data + derived
 * counts, zero side effects, safe for client import.
 *
 * ENTITLEMENT LAW (المصدر: src/lib/memberships.ts — الأسعار والصلاحيات):
 * the `access` badge is derived from the LIVE code, never invented:
 *   - "free"     — public, no account (the planner's unified search).
 *   - "member"   — any signed-in member (free tier included): the food
 *                  diary, the barcode scanner, the nutrition profile,
 *                  meal ideas (bounded by the unified swap quota).
 *   - "paid"     — paid memberships only (Premium and above): the AI
 *                  photo scans (meal photo + nutrition label — the flat
 *                  2/day member quota, MEAL_SCAN_DAILY_LIMIT) and the
 *                  CSV data export (savedResultsExport/mealPlannerExport).
 */

export type NutritionToolAccess = "free" | "member" | "paid";

export type NutritionToolEntry = {
  /** the real route this tool lives at (every href exists). */
  href: string;
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
  icon: string;
  access: NutritionToolAccess;
  /** APP-SHELL ROUTES have NO /ar mirror (the authed app serves BOTH
   * languages from the same path — /diary renders Arabic by the user's
   * language context, verified live: /ar/diary is a 404). Consumers
   * must NOT prefix these hrefs with /ar — the no-broken-links law. */
  appShell?: boolean;
};

/** The access badge labels — one law, both languages. */
export const NUTRITION_ACCESS_LABELS: Record<
  NutritionToolAccess,
  { ar: string; en: string }
> = {
  free: { ar: "مجاني للجميع", en: "Free for everyone" },
  member: { ar: "بحساب مجاني", en: "With a free account" },
  paid: { ar: "للمشتركين", en: "For subscribers" },
};

/**
 * The nutrition-tools cluster. Route audit (all verified live routes):
 *   /diary .............. the member food diary (authed → /auth for
 *                         guests — the honest gate) — INSIDE it: the
 *                         barcode scanner, the AI meal-photo scan, the
 *                         nutrition-label OCR, meal ideas, the weekly
 *                         adjustment card, and the CSV export button.
 *   /nutrition-profile .. the member's nutrition profile (authed).
 *   /meal-planner ....... the manual planner + the unified search that
 *                         reaches the curated library + the open
 *                         catalog + live product data (public).
 *   /foods?tab=catalog .. the open-catalog browse (public, new).
 */
export const NUTRITION_TOOLS: NutritionToolEntry[] = [
  {
    href: "/diary",
    nameAr: "يومية الطعام",
    nameEn: "Food Diary",
    descAr: "سجّل وجباتك يوميًا وتابع سعراتك وماكروزك مقابل أهدافك — مع ماسح باركود وأفكار وجبات وبطاقة أسبوعية.",
    descEn: "Log your meals daily and track calories and macros against your targets — with a barcode scanner, meal ideas, and a weekly card.",
    icon: "calories",
    access: "member",
    appShell: true,
  },
  {
    href: "/nutrition-profile",
    nameAr: "ملفك الغذائي",
    nameEn: "Nutrition Profile",
    descAr: "ملخص من بياناتك المسجّلة: الالتزام والاتجاهات والأصناف المتكررة — وربط بخطتك القادمة ومحادثة المدرب.",
    descEn: "A summary from your own logged data: adherence, trends, and frequent foods — linked to your next plan and coach chat.",
    icon: "scroll",
    access: "member",
    appShell: true,
  },
  {
    href: "/foods?tab=catalog",
    nameAr: "الكتالوج المفتوح",
    nameEn: "Open Catalog",
    descAr: "تصفّح وابحث في 147,971 سجلًا غذائيًا (منتجات + قواعد USDA وCNF) مع المغذيات الدقيقة — من مكتبة الأطعمة مباشرة.",
    descEn: "Browse and search 147,971 food records (products + USDA & CNF bases) with micronutrients — right from the Food Library.",
    icon: "fruits",
    access: "free",
  },
  {
    href: "/meal-planner",
    nameAr: "مخطط الوجبات",
    nameEn: "Meal Planner",
    descAr: "ابنِ يومك الغذائي بالغرامات من المكتبة المنسقة والكتالوج المفتوح وبيانات المنتجات الحية — بحساب مباشر للماكروز.",
    descEn: "Build your day in grams from the curated library, the open catalog, and live product data — with live macro totals.",
    icon: "mealplanner",
    access: "free",
  },
  {
    href: "/diary",
    nameAr: "المسح الذكي (باركود وصورة وملصق)",
    nameEn: "Smart scanning (barcode, photo, label)",
    descAr: "داخل اليومية: امسح باركود المنتج، أو صوّر وجبتك لتحليلها بالذكاء الاصطناعي، أو صوّر الملصق الغذائي لإنشاء صنفك. الباركود لكل عضو؛ المسح بالصورة للمشتركين (حصتان يوميًا).",
    descEn: "Inside the diary: scan a product barcode, photograph your meal for AI analysis, or capture a nutrition label to create your own food. Barcode for every member; photo scanning for subscribers (2/day).",
    icon: "evo",
    access: "member",
    appShell: true,
  },
  {
    href: "/memberships",
    nameAr: "تصدير بياناتك (CSV)",
    nameEn: "Export your data (CSV)",
    descAr: "يومياتك وقياساتك كاملة بملف CSV واحد — زر واحد من داخل اليومية (ميزة اشتراك).",
    descEn: "Your full diary and measurements in one CSV file — a single button inside the diary (a subscription feature).",
    icon: "macros",
    access: "paid",
  },
];

/** The locale-aware href of a nutrition tool — THE single resolution law
 * for every consumer (the app-shell routes have no /ar mirror; the
 * public pages do). Exported so chips/cards never guess again. */
export function nutritionToolHref(
  tool: NutritionToolEntry,
  isAr: boolean,
): string {
  return tool.appShell ? tool.href : isAr ? `/ar${tool.href}` : tool.href;
}

export const NUTRITION_TOOLS_COUNT = NUTRITION_TOOLS.length;

/**
 * The homepage #eat section's catalog note — one honest line stating the
 * open-catalog layer with its record count, linking the catalog tab.
 * (Kept here so the number and the wording live beside the cluster's
 * single source — the same module the /tools hub and the foods page
 * render from. Numbers derive from foods-shared's pinned constants.)
 */
export const CATALOG_HOME_NOTE_AR = `وفي المكتبة نفسها تبويب «الكتالوج المفتوح»: 147,971 سجلًا غذائيًا من USDA وCNF ومنتجات Open Food Facts — بالبحث والتصفية من نفس الصفحة.`;
export const CATALOG_HOME_NOTE_EN = `Inside the same library, the "Open catalog" tab adds 147,971 food records from USDA, CNF, and Open Food Facts products — searchable and filterable on the same page.`;
