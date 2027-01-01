/**
 * src/lib/data-credits-content.ts — the public data-attribution page's
 * content (SITE-CONTENT-SYNC 2026-12-05, executing approved gate D-4 of
 * docs/opencalory-integration-review-2026-11-28/ — owner order 2026-11-28
 * (537): «اعتماد صفحة الإسناد العامة للبيانات /data-credits»).
 *
 * SINGLE SOURCE: every license name, source name, and attribution sentence
 * below is derived from LICENSES-DATA.md — the repo's licensing + attribution
 * ledger (§1/§2/§2.1/§4). That ledger remains the internal authority; this
 * module is its public rendering face. When the ledger changes, this module
 * changes in the same frame (the docs-parity convention).
 *
 * HONESTY LAWS (the ledger's own):
 *   - The open catalog (public.food_catalog, 148,042 live rows) is stored
 *     SEPARATE from the private curated library (8,162 foods) — the D-2
 *     separation. The page states both layers plainly.
 *   - Serving search results through the site is NOT distribution of the
 *     database (LICENSES-DATA §1); attribution on this page is proactive
 *     good practice (that is exactly what D-4 approved).
 *   - Zero reference to the review/project codenames — the fifth
 *     constraint (no source-project tokens on any user-facing surface).
 *
 * Client-safe: pure data, zero imports.
 */

export const DATA_CREDITS_PATH = "/data-credits";
export const DATA_CREDITS_PATH_AR = "/ar/data-credits";
export const DATA_CREDITS_PUBLISHED = "2026-12-05";

export const DATA_CREDITS_META = {
  titleEn: "Data Sources & Credits — The Open Food Catalog Behind Search | Alkemos",
  // SEO-DESC-BUDGET (2026-12-08 GEO/AEO audit): trimmed 179 → 147 /
  // 181 → 140 chars — every source (USDA · CNF · OFF · ODbL · CC0
  // Egyptian/Arab pack) preserved inside the snippet window.
  descriptionEn:
    "How Alkemos credits its food data: the curated private library, the open ODbL catalog (USDA, CNF, Open Food Facts), and the CC0 Egyptian/Arab pack.",
  titleAr: "مصادر البيانات والإسناد — الكتالوج المفتوح خلف بحث الأطعمة",
  descriptionAr:
    "كيف يُسند Alkemos بيانات الأطعمة: المكتبة المنسّقة، والكتالوج المفتوح (USDA، CNF، Open Food Facts)، وحزمة الأطعمة المصرية/العربية برخصة CC0.",
  h1En: "Data Sources & Credits",
  h1Ar: "مصادر البيانات والإسناد",
  introEn:
    "Food search on Alkemos reads two layers: a hand-curated private library that Alkemos owns and maintains, and an open catalog compiled from public, openly-licensed databases. Open licenses carry obligations and courtesies — this page credits every source by name, states its license, and explains exactly how each one is used. Nothing on this page is decoration: it is the public record of where your food numbers come from.",
  introAr:
    "بحث الأطعمة في Alkemos يقرأ طبقتين: مكتبة منسّقة خاصة يملكها Alkemos ويصونها، وكتالوج مفتوح مجمَّع من قواعد بيانات عامة بتراخيص مفتوحة. التراخيص المفتوحة تحمل التزامات وآدابًا يُستحسن مراعاتها — هذه الصفحة تُسند كل مصدر باسمه، وتذكر رخصته، وتشرح كيف يُستخدم بالضبط. لا شيء في هذه الصفحة زينة: إنها السجل العام لمصدر أرقام أطعمتك.",
} as const;

/** The unified attribution statement — LICENSES-DATA.md §4 verbatim. */
export const DATA_CREDITS_ATTRIBUTION_EN =
  "The food catalog is an Open Database (ODbL-1.0) compiled from: USDA FoodData Central (CC0), Health Canada CNF (Contains information licensed under the Open Government Licence – Canada), Open Food Facts (ODbL), and curated regional packs (ODbL/CC0).";

export type DataCreditSource = {
  nameEn: string;
  nameAr: string;
  licenseEn: string;
  licenseAr: string;
  useEn: string;
  useAr: string;
  attributionEn: string;
  attributionAr: string;
};

/** Per-source obligations — LICENSES-DATA.md §2/§2.1 (names/licenses verbatim). */
export const DATA_CREDIT_SOURCES: readonly DataCreditSource[] = [
  {
    nameEn: "USDA FoodData Central",
    nameAr: "مركز الغذاء بوزارة الزراعة الأمريكية (USDA FoodData Central)",
    licenseEn: "CC0 1.0 / public domain (US works)",
    licenseAr: "رخصة النطاق العام (CC0 1.0) لأعمال أمريكية",
    useEn: "Foundation and survey datasets in the open catalog — staple foods, branded foods, and nutrient references.",
    useAr: "مجموعات البيانات الأساسية والمسحية بالكتالوج المفتوح — الأطعمة الأساسية والأطعمة ذات العلامات التجارية ومراجع المغذيات.",
    attributionEn: "Data from USDA FoodData Central",
    attributionAr: "بيانات من مركز الغذاء بوزارة الزراعة الأمريكية (USDA FoodData Central)",
  },
  {
    nameEn: "Health Canada — Canadian Nutrient File (CNF)",
    nameAr: "الملف الكندي للمغذيات — هيئة الصحة الكندية (Health Canada CNF)",
    licenseEn: "Open Government Licence – Canada 2.0",
    licenseAr: "رخصة الحكومة المفتوحة – كندا (OGL-Canada 2.0)",
    useEn: "Canadian nutrient-file rows in the open catalog — a national reference layer for common foods.",
    useAr: "صفوف الملف الكندي للمغذيات بالكتالوج المفتوح — طبقة مرجعية وطنية للأطعمة الشائعة.",
    attributionEn:
      "Contains information licensed under the Open Government Licence – Canada.",
    attributionAr:
      "يحتوي على معلومات مرخّصة برخصة الحكومة المفتوحة – كندا.",
  },
  {
    nameEn: "Open Food Facts",
    nameAr: "منصة المنتجات الغذائية المفتوحة (Open Food Facts)",
    licenseEn: "ODbL-1.0",
    licenseAr: "رخصة قواعد البيانات المفتوحة (ODbL-1.0)",
    useEn: "Packaged-product rows in the open catalog, plus a live lookup for packaged products during search and barcode scans.",
    useAr: "صفوف المنتجات المعبأة بالكتالوج المفتوح، مع استعلام حي للمنتجات المعبأة أثناء البحث ومسح الباركود.",
    attributionEn: "Data from Open Food Facts — https://world.openfoodfacts.org (ODbL)",
    attributionAr: "بيانات من منصة المنتجات الغذائية المفتوحة (Open Food Facts) — https://world.openfoodfacts.org (ODbL)",
  },
  {
    nameEn: "Curated regional packs (incl. the Alkemos Egyptian/Arab pack)",
    nameAr: "الحزم الإقليمية المنسّقة (ومنها حزمة الأطعمة المصرية/العربية من Alkemos)",
    licenseEn: "ODbL-1.0 / CC0 — per pack",
    licenseAr: "حسب كل حزمة: رخصة قواعد البيانات المفتوحة (ODbL-1.0) أو النطاق العام (CC0)",
    useEn: "Region-tuned rows: the Egyptian/Arab pack is authored by the Alkemos team (303 foods, two batches) from documented sources and released CC0 — see the note below.",
    useAr: "صفوف مضبوطة إقليميًا: حزمة الأطعمة المصرية/العربية ألّفها فريق Alkemos (303 أصناف على دفعتين) من مصادر موثقة وأُصدرت برخصة النطاق العام (CC0) — انظر الملاحظة أدناه.",
    attributionEn: "Per pack: see each pack's own attribution.",
    attributionAr: "حسب كل حزمة: لكل حزمة إسنادها الخاص.",
  },
];

export const DATA_CREDITS_SECTIONS = [
  {
    id: "two-layers",
    headingEn: "Two layers behind every search",
    headingAr: "طبقتان خلف كل عملية بحث",
    paragraphsEn: [
      "Layer one is the Alkemos curated library: 8,162 foods hand-curated and bilingual, owned and maintained by the platform — it wins any overlap in search results. Layer two is the open catalog: 148,042 rows compiled from the openly-licensed databases credited on this page, stored in its own table, and always shown with the source layer and accuracy tier it came from. Live product data can additionally be fetched during search and barcode scans.",
      "The two layers never mix in storage. The open catalog lives in its own table with its own license scope, and the private library stays platform property — search results merge them only at the query level, so every row you see still knows where it came from.",
    ],
    paragraphsAr: [
      "الطبقة الأولى هي مكتبة Alkemos المنسّقة: 8,162 صنفًا منتقى يدويًا وثنائي اللغة، تملكه المنصة وتصونه — وهي تسبق أي تعارض في نتائج البحث. والطبقة الثانية هي الكتالوج المفتوح: 148,042 صفًا مجمّعة من قواعد البيانات العامة المفتوحة الترخيص والمُسندة في هذه الصفحة، مخزنة في جدولها الخاص، وتُعرض دائمًا مع طبقة المصدر ومستوى الدقة اللذين جاءت منهما. ويمكن إضافة بيانات المنتجات الحية أثناء البحث ومسح الباركود.",
      "الطبقتان لا تختلطان في التخزين أبدًا. الكتالوج المفتوح يعيش في جدوله الخاص بنطاق رخصه، والمكتبة الخاصة تبقى ملكًا للمنصة — دمج النتائج يقع في طبقة الاستعلام وحدها، فكل صف تراه يعرف من أين جاء.",
    ],
  },
  {
    id: "attribution",
    headingEn: "The attribution statement",
    headingAr: "نص الإسناد",
    paragraphsEn: [
      "The catalog as a whole is an Open Database under ODbL-1.0. The single attribution sentence that covers it, quoted from the platform's data ledger:",
    ],
    paragraphsAr: [
      "الكتالوج ككل قاعدة بيانات مفتوحة برخصة قواعد البيانات المفتوحة (ODbL-1.0). جملة الإسناد الرسمية الواحدة التي تغطيه (نص سجل بيانات المنصة الرسمي بالإنجليزية، منقول حرفيًا):",
    ],
  },
  {
    id: "egypt-pack",
    headingEn: "The Egyptian/Arab pack: authored here, released CC0",
    headingAr: "حزمة الأطعمة المصرية/العربية: مؤلَّفة هنا ومُصدرة برخصة النطاق العام (CC0)",
    paragraphsEn: [
      "The 303-food Egyptian/Arab pack (authored in two batches) was authored by the Alkemos team, not copied: composition figures for composed dishes were computed ingredient-by-ingredient from documented sources (the platform's own nutrient reference, USDA equivalents), with live Open Food Facts used only as an independent verification reference on a sample — zero rows copied from it. The pack is dedicated to the public domain under CC0 1.0 by its authors.",
      "For the people who cook and eat these foods every day, that means the numbers on koshari, molokhia, feteer and 300 more carry a documented, citable provenance — in Arabic and English.",
    ],
    paragraphsAr: [
      "حزمة الأطعمة المصرية/العربية (303 أصناف على دفعتين) ألّفها فريق Alkemos ولم تُنسخ: قيم التركيب للأطباق المركّبة حُسبت مكونًا بمكون من مصادر موثقة (مرجع المغذيات الخاص بالمنصة ومكافئات وزارة الزراعة الأمريكية (USDA))، واستُخدمت منصة المنتجات الغذائية المفتوحة (Open Food Facts) مرجعَ تحقق مستقلًا على عينة فقط — صفر صفوف منسوخة منها. والحزمة مهداة إلى النطاق العام برخصة النطاق العام (CC0 1.0) من مؤلفيها.",
      "لكل من يطهو هذه الأطعمة ويتناولها يوميًا، هذا يعني أن أرقام الكشري والملوخية والفطير و300 صنفًا غيرها تحمل مصدرًا موثقًا قابلًا للاستشهاد — بالعربية والإنجليزية.",
    ],
  },
  {
    id: "what-this-means",
    headingEn: "What this means for the numbers you see",
    headingAr: "ماذا يعني هذا للأرقام التي تراها",
    paragraphsEn: [
      "Every catalog-sourced row in the diary, the meal planner, and food search carries its source and a documented accuracy tier — from tier 1 (curated) to tier 4 (crowd data) — so a careful member can always see the quality of the data behind a decision. Micronutrient values are shown only where the source actually carries them; an absent nutrient is absent, never a zero that reads as measured.",
      "The curated library pages remain the platform's own reference, standardized per 100g with a public methodology page for sources, conventions, and limits. Alkemos never invents a food value: every number comes from one of the layers credited on this page.",
    ],
    paragraphsAr: [
      "كل صف من الكتالوج في اليومية ومخطط الوجبات والبحث عن الأطعمة يحمل مصدره ومستوى دقة موثقًا — من المستوى 1 (منسّق) إلى المستوى 4 (بيانات المجتمع) — فيستطيع العضو الدقيق أن يرى جودة البيانات خلف أي قرار. وقيم المغذيات الدقيقة تُعرض فقط حيث يحملها المصدر فعلًا؛ المغذي الغائب غائب — وليس صفرًا يوهم بأنه مقيس.",
      "صفحات المكتبة المنسّقة تبقى مرجع المنصة الخاص، موحّدة على كل 100 جرام مع صفحة منهجية عامة للمصادر والأعراف والحدود. ولا يختلق Alkemos قيمة غذائية أبدًا: كل رقم يأتي من إحدى الطبقتين المُسندتين في هذه الصفحة.",
    ],
  },
] as const;

export const DATA_CREDITS_FAQ_EN: ReadonlyArray<{ q: string; a: string }> = [
  {
    q: "Is the food catalog on Alkemos open data?",
    a: "The open catalog layer (148,042 rows) is — an ODbL-1.0 Open Database compiled from USDA FoodData Central, Health Canada CNF, Open Food Facts, and curated regional packs. The curated Alkemos library (8,162 foods) is separate and platform-owned. The two live in different tables and never mix in storage.",
  },
  {
    q: "Why does a search result sometimes show an accuracy tier?",
    a: "Catalog rows carry a documented accuracy tier — 1 curated, 2 foundation/survey, 3 SR-Legacy/CNF, 4 crowd data — mirroring how the underlying database was built. Rows from the platform's own curated library sit at the top of the ladder and win any overlap. The tier is shown so you can judge the data you are about to log.",
  },
  {
    q: "Does Alkemos add its own food data?",
    a: "Yes — the platform authors and maintains the curated library, and authored the Egyptian/Arab pack (303 foods, two batches) from documented sources, releasing it CC0. Members can also save their own custom foods (for example when scanning a barcode the databases do not know); those live with the member's account and are visible to them and their assigned coach.",
  },
  {
    q: "Where can I read the exact licenses?",
    a: "The attribution statement and the per-source licenses are on this page. The platform's internal data ledger (LICENSES-DATA.md in the repository) remains the authority this page renders; future sources are added only after a per-source license review.",
  },
];

export const DATA_CREDITS_FAQ_AR: ReadonlyArray<{ q: string; a: string }> = [
  {
    q: "هل كتالوج الأطعمة في Alkemos بيانات مفتوحة؟",
    a: "طبقة الكتالوج المفتوح (148,042 صفًا) كذلك — قاعدة بيانات مفتوحة برخصة قواعد البيانات المفتوحة (ODbL-1.0) مجمّعة من مركز الغذاء بوزارة الزراعة الأمريكية (USDA FoodData Central)، والملف الكندي للمغذيات (Health Canada CNF)، ومنصة المنتجات الغذائية المفتوحة (Open Food Facts)، وحزم إقليمية منسّقة. أما المكتبة المنسّقة (8,162 صنفًا) فمنفصلة وتملكها المنصة. الطبقتان في جدولين مختلفين ولا تختلطان في التخزين.",
  },
  {
    q: "لماذا تعرض بعض نتائج البحث مستوى دقة؟",
    a: "صفوف الكتالوج تحمل مستوى دقة موثقًا — 1 منسّق، 2 أساسي/مسحي، 3 تراثي/كندي، 4 بيانات المجتمع — يعكس طريقة بناء القاعدة الأصلية. وصفوف المكتبة المنسّقة للمنصة تتصدّر السلم وتسبق أي تعارض. المستوى معروض لتحكم على البيانات التي ستسجّلها.",
  },
  {
    q: "هل يضيف Alkemos بيانات أطعمة من عنده؟",
    a: "نعم — المنصة تؤلف وتصون المكتبة المنسّقة، وألّفت حزمة الأطعمة المصرية/العربية (303 أصناف على دفعتين) من مصادر موثقة وأصدرتها برخصة النطاق العام (CC0). ويمكن للأعضاء أيضًا حفظ أطعمة مخصصة لهم (مثلًا عند مسح باركود لا تعرفه القواعد)؛ تعيش مع حساب العضو ويراها هو والمدرب المسنَد إليه.",
  },
  {
    q: "أين أقرأ التراخيص بالضبط؟",
    a: "نص الإسناد وتراخيص كل مصدر في هذه الصفحة. سجل البيانات الداخلي للمنصة (LICENSES-DATA.md بالمستودع) يبقى المرجع الذي تعتمد عليه هذه الصفحة؛ والمصادر المستقبلية لا تُضاف إلا بعد مراجعة ترخيص كل مصدر على حدة.",
  },
];
