/**
 * NUTRITION-TOOLS-SHARED — the single source for the nutrition-tools
 * cluster (FEATURE-DISCOVERY 2026-12-05; rebuilt FEATURE-DISCOVERY-REPAIR
 * 2026-12-05 by the owner's approved copy: NINE independent cards, one
 * per implemented feature — the smart-scanning umbrella card is RETIRED
 * because it hid three features with different entitlements behind one
 * «free account» badge).
 *
 * The TOOLS-shared precedent (Phase 195): the cluster data lives here
 * and every consumer (homepage · /tools hub · the food library · the
 * member dashboard) renders from the SAME array — no drift between
 * surfaces.
 *
 * Client-safe by law (the foods-shared pattern): pure data + derived
 * counts, zero side effects, safe for client import.
 *
 * ENTITLEMENT LAW (المصدر: src/lib/memberships.ts + meal-scan-shared.ts
 * — الأسعار والصلاحيات; NOTHING here changes a live quota or gate):
 *   - "free"   — public, no account (the planner + the food library
 *                with its open-catalog tab).
 *   - "member" — any signed-in member (free tier included): the food
 *                diary, the barcode scanner, the nutrition profile,
 *                meal ideas & the weekly card.
 *   - "paid"   — paid memberships only (Premium and above): the AI
 *                image scans (meal photo + nutrition label) and the
 *                CSV data export.
 *   - The two AI scan features share ONE quota of 2 scans/day
 *     (MEAL_SCAN_DAILY_LIMIT, atomically counted over BOTH job kinds
 *     by enqueue_image_scan — migration 0139). Their badges state the
 *     shared quota explicitly (the owner's approved badge copy), so a
 *     subscriber knows the two features draw from the SAME allowance.
 *
 * DEEP-LINK LAW (FEATURE-DISCOVERY-REPAIR): the in-diary tools link
 * straight to the tool that actually works — /diary?tool=barcode opens
 * the barcode scanner, ?tool=meal-scan the AI meal-photo panel,
 * ?tool=label-scan the label OCR panel, ?tool=ideas the meal-ideas
 * panel, ?tool=export scrolls to the CSV export button. DiaryView
 * reads the param on mount (client-side only — zero route changes).
 */

import { CATALOG_TOTAL_ROWS } from "./foods-shared";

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
  /** Per-entry badge override — the owner's approved wording for the
   * scan features (the shared 2/day quota stated in the badge itself).
   * Falls back to NUTRITION_ACCESS_LABELS[access] when absent. */
  badgeAr?: string;
  badgeEn?: string;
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

/** Resolve an entry's badge label (override first, then the access law). */
export function nutritionToolBadge(
  tool: NutritionToolEntry,
  isAr: boolean,
): string {
  const override = isAr ? tool.badgeAr : tool.badgeEn;
  return override ?? (isAr
    ? NUTRITION_ACCESS_LABELS[tool.access].ar
    : NUTRITION_ACCESS_LABELS[tool.access].en);
}

/** The section copy — the owner's approved title + intro (one wording on
 * every surface: /tools, the homepage band, the food library, the
 * dashboard). The catalog number derives from the pinned constant. */
export const NUTRITION_SECTION_TITLE_AR = "أدوات التغذية والمتابعة";
export const NUTRITION_SECTION_TITLE_EN = "Nutrition & Food Tracking Tools";
export const NUTRITION_SECTION_INTRO_AR =
  "كل ما تحتاجه لتنظيم أكلك ومتابعة تقدمك: ابحث عن الأطعمة، خطط وجباتك، سجّل ما تتناوله، وتابع بياناتك الغذائية من مكان واحد.";
export const NUTRITION_SECTION_INTRO_EN =
  "Everything you need to organize your nutrition and track your progress: discover foods, plan meals, log what you eat, and understand your nutrition data in one place.";

/**
 * The nutrition-tools cluster — NINE independent cards (the owner's
 * approved order and copy, FEATURE-DISCOVERY-REPAIR 2026-12-05). Route
 * audit (all verified live routes):
 *   /diary .............. the member food diary (authed → /auth for
 *                         guests — the honest gate) — INSIDE its add
 *                         dialog: the barcode scanner, the AI
 *                         meal-photo scan, the nutrition-label OCR;
 *                         in its toolbar: meal ideas, the weekly
 *                         adjustment card, and the CSV export button.
 *   /nutrition-profile .. the member's nutrition profile (authed).
 *   /foods .............. the food library (curated 8,162 tab + the
 *                         open-catalog 147,971 tab, shared ?q=).
 *   /meal-planner ....... the manual planner + the unified search
 *                         (public).
 */
export const NUTRITION_TOOLS: NutritionToolEntry[] = [
  {
    href: "/diary",
    nameAr: "يومية الطعام",
    nameEn: "Food Diary",
    descAr: "سجّل وجباتك خلال اليوم، وتابع السعرات والبروتين والكربوهيدرات والدهون مقارنة بأهدافك اليومية.",
    descEn: "Log your meals throughout the day and track calories, protein, carbohydrates, and fat against your daily targets.",
    icon: "calories",
    access: "member",
    appShell: true,
  },
  {
    href: "/diary?tool=barcode",
    nameAr: "مسح باركود المنتجات",
    nameEn: "Product Barcode Scanner",
    descAr: "امسح باركود المنتج بكاميرا هاتفك للعثور عليه وإضافته بسرعة إلى يومية الطعام.",
    descEn: "Scan a product barcode with your phone camera to find it and add it to your food diary quickly.",
    icon: "evo",
    access: "member",
    appShell: true,
  },
  {
    href: "/diary?tool=meal-scan",
    nameAr: "تحليل الوجبة بالتصوير",
    nameEn: "AI Meal Photo Analysis",
    descAr: "التقط صورة لوجبتك، ودع الذكاء الاصطناعي يحلل مكوناتها ويقدّر قيمتها الغذائية لتسهيل تسجيلها.",
    descEn: "Take a photo of your meal and let AI analyze its contents and estimate its nutritional values to make logging easier.",
    icon: "protein",
    access: "paid",
    badgeAr: "للمشتركين — ضمن الحد اليومي المشترك البالغ عمليتي مسح.",
    badgeEn: "Subscribers — included in the shared limit of 2 daily scans.",
    appShell: true,
  },
  {
    href: "/diary?tool=label-scan",
    nameAr: "قراءة الملصق الغذائي بالتصوير",
    nameEn: "Nutrition Label Scanner",
    descAr: "صوّر جدول القيم الغذائية الموجود على عبوة المنتج لتحويل بياناته إلى صنف غذائي يمكنك استخدامه.",
    descEn: "Photograph a product's nutrition facts label and turn its information into a food entry you can use.",
    icon: "macros",
    access: "paid",
    badgeAr: "للمشتركين — وتُحتسب مع تحليل صور الوجبات ضمن الحد اليومي المشترك البالغ عمليتي مسح.",
    badgeEn: "Subscribers — included in the same shared limit of 2 daily scans with meal photo analysis.",
    appShell: true,
  },
  {
    href: "/nutrition-profile",
    nameAr: "ملفك الغذائي",
    nameEn: "Your Nutrition Profile",
    descAr: "راجع ملخص بياناتك الغذائية واتجاهاتك والأطعمة التي تتكرر في يومياتك، لتفهم تقدمك بصورة أوضح.",
    descEn: "Review your nutrition summary, trends, and frequently logged foods to better understand your progress.",
    icon: "scroll",
    access: "member",
    appShell: true,
  },
  {
    href: "/foods",
    nameAr: "مكتبة الأطعمة والكتالوج المفتوح",
    nameEn: "Food Library & Open Catalog",
    descAr: `ابحث وتصفح آلاف الأصناف في المكتبة المنسقة، أو وسّع بحثك إلى الكتالوج المفتوح الذي يضم ${CATALOG_TOTAL_ROWS.toLocaleString("en-US")} سجلًا غذائيًا.`,
    descEn: `Search and browse the curated food library, or expand your search to the open catalog containing ${CATALOG_TOTAL_ROWS.toLocaleString("en-US")} food records.`,
    icon: "fruits",
    access: "free",
  },
  {
    href: "/meal-planner",
    nameAr: "مخطط الوجبات",
    nameEn: "Meal Planner",
    descAr: "كوّن يومك الغذائي وحدد كميات الأطعمة بالغرامات، مع حساب السعرات والماكروز مباشرة.",
    descEn: "Build your daily meals, set food quantities in grams, and calculate calories and macros as you go.",
    icon: "mealplanner",
    access: "free",
  },
  {
    href: "/diary?tool=ideas",
    nameAr: "أفكار الوجبات والبطاقة الأسبوعية",
    nameEn: "Meal Ideas & Weekly Summary",
    descAr: "اكتشف اقتراحات الوجبات واستفد من ملخصك الأسبوعي لمتابعة التزامك وتوجيه تعديلاتك الغذائية.",
    descEn: "Explore meal suggestions and use your weekly summary to review consistency and guide nutrition adjustments.",
    icon: "laurel",
    access: "member",
    appShell: true,
  },
  {
    href: "/diary?tool=export",
    nameAr: "تصدير بياناتك",
    nameEn: "Export Your Data",
    descAr: "صدّر بياناتك الغذائية وقياساتك في ملف CSV للاحتفاظ بها وتحليلها.",
    descEn: "Export your food diary and measurements into a CSV file for your own records and analysis.",
    icon: "checkseal",
    access: "paid",
    appShell: true,
  },
];

/** The locale-aware href of a nutrition tool — THE single resolution law
 * for every consumer (the app-shell routes have no /ar mirror; the
 * public pages do). Exported so cards/chips never guess again. */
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
