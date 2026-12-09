/**
 * MACRO-TRACKER shared content — FAQ pairs consumed by BOTH the client
 * landing page (src/app/(en)/macro-tracker/page.tsx) and the server
 * layout's JSON-LD (src/app/(en)/macro-tracker/layout.tsx). One source
 * of truth so the visible copy and the structured data can never drift
 * apart (same pattern as for-coaches/content.ts).
 *
 * P0 SEO audit (2026-09-30, finding #1): the site had ZERO pages
 * matching "macro tracker" / "macro tracking app" intents.
 *
 * HONESTY LAW (capability inventory re-verified SITE-CONTENT-SYNC
 * 2026-12-05 — the nutrition waves shipped):
 *   - Macro tracking WITHOUT an account lives at the PLANNING level:
 *     macro calculator targets → meal planner with live per-meal &
 *     per-day macro totals (8,162+ curated foods + the open catalog
 *     behind unified search, free, no signup) → AI meal-plan generation
 *     (subscriber feature — monthly quotas) → weight/measurement
 *     tracking to verify the results.
 *   - Signed-in members DO get a daily food diary (with barcode
 *     scanning; AI meal-photo & label scan on paid tiers). The FAQ
 *     below states both scopes explicitly and honestly.
 */

export const MACRO_TRACKER_FAQ_EN: Array<{ q: string; a: string }> = [
  {
    q: "Is Alkemos a macro tracker?",
    a: "Alkemos tracks your macros at the planning level. The macro calculator sets your daily protein, carb, and fat targets, the meal planner totals the macros of every meal you build from 8,162+ foods in real time, and the AI meal planner generates a full day of eating in grams from your calorie target. You can plan a complete day with live macro totals without an account.",
  },
  {
    q: "Does Alkemos have a daily food diary?",
    a: "Yes — with a free account. The member food diary logs what you actually ate, searches the 8,162+ curated library plus a 148,042-row open catalog, and scans barcodes. Paid tiers add AI meal-photo scanning and nutrition-label OCR. This page's tools — the calculator and the meal planner — stay planning-level and work fully without an account.",
  },
  {
    q: "How do I calculate my macro targets?",
    a: "Use the free macro calculator: enter your body stats, goal, and activity level, and it splits your daily calories into protein, carbs, and fat. The result feeds directly into the meal planner — every food you add updates the totals against your targets live.",
  },
  {
    q: "Can I see the macros of individual foods?",
    a: "Yes. The food database lists calories, protein, carbs, and fat for 8,162+ foods with smart serving sizes — browsable for free in English and Arabic, with curated collections for high-protein, low-carb, and keto picks.",
  },
  {
    q: "Can I generate a full meal plan for my macros?",
    a: "Yes. The AI Meal Planner generates a complete day of meals in grams from your calorie target and diet system — generation is a subscriber feature (Premium and above) with a monthly quota, and meal swaps are available through the EVO AI coach with a unified monthly swap quota.",
  },
  {
    q: "How do I know the plan is working?",
    a: "Track the outcome: weekly check-ins capture your weight, five body measurements, energy, and plan adherence (1–10), with progress photos and an interactive weight chart in the same free account — so your macros and your results sit in one place.",
  },
  {
    q: "Is the macro tracker free?",
    a: "Yes. The macro calculator, the food database, and the meal planner's live macro totals all work without paying. AI meal-plan generation is a subscriber feature (Premium and above) with monthly quotas, and paid tiers add deeper features.",
  },
];

export const MACRO_TRACKER_FAQ_AR: Array<{ q: string; a: string }> = [
  {
    q: "هل Alkemos متتبّع ماكروز؟",
    a: "Alkemos يتتبّع ماكروزك على مستوى التخطيط. حاسبة الماكروز تضبط أهدافك اليومية من البروتين والكربوهيدرات والدهون، ومخطط الوجبات يجمع ماكروز كل وجبة تبنيها من 8,162+ صنفًا غذائيًا لحظيًا، ومخطط الوجبات بالذكاء الاصطناعي يولّد يومًا كاملًا بالغرامات من رقم سعراتك. يمكنك تخطيط يوم كامل بمجاميع ماكروز حيّة دون أي حساب.",
  },
  {
    q: "هل لدى Alkemos يوميات طعام يومية؟",
    a: "نعم — بحساب مجاني. يوميات العضو تسجّل ما أكلته فعلًا، وتبحث في مكتبة منسّقة بـ8,162+ صنف وكتالوج مفتوح بـ148,042 صفًا، وتدعم مسح الباركود. والاشتراكات المدفوعة تضيف مسح صورة الوجبة ومسح ملصق التغذية بالذكاء الاصطناعي. أما أدوات هذه الصفحة — الحاسبة ومخطط الوجبات — فتبقى أدوات تخطيط تعمل كاملة بلا حساب.",
  },
  {
    q: "كيف أحسب أهداف الماكروز؟",
    a: "استخدم حاسبة الماكروز المجانية: أدخل بيانات جسمك وهدفك ومستوى نشاطك، فتوزّع سعراتك اليومية على بروتين وكربوهيدرات ودهون. النتيجة تُغذّى مباشرة في مخطط الوجبات — كل صنف تضيفه يحدّث المجاميع مقابل أهدافك لحظيًا.",
  },
  {
    q: "هل يمكنني رؤية ماكروز كل صنف غذائي؟",
    a: "نعم. قاعدة الأطعمة تعرض السعرات والبروتين والكربوهيدرات والدهون لـ8,162+ صنفًا بمقاسات تقديم ذكية — متاحة للتصفح مجانًا بالعربية والإنجليزية، مع مجموعات منتقاة للأطعمة عالية البروتين ومنخفضة الكربوهيدرات والكيتو.",
  },
  {
    q: "هل يمكنني توليد خطة وجبات كاملة لماكروزي؟",
    a: "نعم. مخطط الوجبات بالذكاء الاصطناعي يولّد يومًا كاملًا من الوجبات بالغرامات من رقم سعراتك ونظامك الغذائي — والتوليد ميزة مشتركين (بريميوم وأعلى) بحصة شهرية، مع تبديلات وجبات متاحة عبر مدرب EVO الذكي بحصة تبديلات شهرية موحدة.",
  },
  {
    q: "كيف أعرف أن الخطة تعمل؟",
    a: "تتبّع النتيجة: التسجيلات الأسبوعية تلتقط وزنك وخمسة قياسات جسم وطاقتك والتزامك بالخطة (1–10)، مع صور تقدّم ومخطط وزن تفاعلي في نفس الحساب المجاني — فتجلس ماكروزك ونتائجك في مكان واحد.",
  },
  {
    q: "هل متتبّع الماكروز مجاني؟",
    a: "نعم. حاسبة الماكروز وقاعدة الأطعمة ومجاميع الماكروز الحيّة في مخطط الوجبات اليدوي — كلها تعمل بلا دفع. توليد الخطط بالذكاء الاصطناعي ميزة مشتركين (بريميوم وأعلى) بحصة شهرية تتجدد مع دورة الاشتراك، والباقات المدفوعة ترفع حصة التوليد وتضيف مزايا أعمق.",
  },
];
