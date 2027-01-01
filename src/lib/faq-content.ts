/**
 * FAQ content — single source of truth for BOTH language versions.
 *
 * FULL-SITE AUDIT + AR EXPANSION (2026-08-30): previously these arrays
 * lived inline in src/app/faq/page.tsx and fed that page's FAQPage
 * JSON-LD. With the new /ar/faq mirror (same commit) the AR page needs
 * the same data for its Arabic-first schema — so the arrays moved here
 * and both pages import them.
 *
 * PRIORITY-PAGES Implementation (2026-10-19, audit §E-2): each answer
 * now carries a destination link chip (EVO → /evo · planners → the two
 * AI planners · payments/lifecycle → /memberships · personal coach →
 * /coaching). AR rows link their own /ar/* mirrors. Links are display-
 * only — the FAQPage JSON-LD on both /faq pages keeps building from
 * q/a (links are invisible to the schema).
 */

export const FAQS_EN = [
  { q: "What is Alkemos?", a: "A bilingual, all-in-one fitness and nutrition platform: the EVO AI engine plus an exercise library and a food database for personalized plans and smart tracking.", links: [{ label: "Try the free tools", href: "/tools" }] },
  { q: "What is EVO?", a: "EVO is the platform's intelligent performance engine. It reads your data and goal, builds personalized nutrition and workout plans, and suggests smart meal and exercise swaps. Chat is free for everyone (10 messages a day); plan generation and swaps are subscriber features with monthly quotas.", links: [{ label: "Meet EVO", href: "/evo" }] },
  { q: "Is there a personal coach?", a: "EVO is an AI coach. If you want human supervision, there's a separate personal coaching subscription you can join via the coaching page.", links: [{ label: "Online coaching", href: "/coaching" }] },
  { q: "How many AI plans per month?", a: "A single monthly quota covers nutrition and workout plans together. It's a subscriber feature (Premium and above): Premium 4, Pro 8, and Coaching 8 successful generations per month. Free members keep every free tool and EVO chat. Failed generations never count, and the quota renews with your subscription cycle.", links: [{ label: "AI Meal Planner", href: "/ai-meal-planner" }, { label: "AI Workout Planner", href: "/ai-workout-planner" }] },
  { q: "What are swaps and how many do I get?", a: "Swaps replace individual meals or exercises within your plan and never regenerate the whole plan. They are a subscriber feature with a single monthly quota for both: Premium 8 per month and Pro/Coaching 16 per month (a meal swap or an exercise swap each uses one unit). The quota renews with your subscription cycle.", links: [{ label: "EVO swaps", href: "/evo" }] },
  { q: "Payment methods?", a: "PayPal (the primary method, instant and secure), InstaPay, and Vodafone Cash. PayPal payments go through automatically; the manual methods require uploading a receipt, which the team reviews within 24 hours.", links: [{ label: "Memberships & prices", href: "/memberships" }] },
  { q: "Is my data safe?", a: "Yes. Access to your data is controlled at the database level itself: only you can view your records, along with the coach assigned to you (if any) and the authorized platform team when needed for support and operations." },
  { q: "What does a free account give me?", a: "Every plan you generate is saved to your account instead of staying on a single device. Your plans sync across your devices, and you can manage them from your plans page. You also get your dashboard with progress tracking and questionnaires. Creating the account is free.", links: [{ label: "See the plans", href: "/memberships" }] },
  { q: "Is Alkemos mobile-friendly?", a: "Yes, fully responsive and installable as a progressive web app (PWA) on mobile." },
  // SITE-CONTENT-SYNC 2026-12-05: the nutrition-wave member surfaces,
  // stated by their implemented quotas (tier-limits.ts).
  {
    q: "Does Alkemos have a food diary and meal scanning?",
    a: "Yes. Signed-in members get a daily food diary with barcode scanning (free accounts included) and can search an 8,162-food curated library plus a 148,042-row open catalog. Paid memberships add AI meal-photo scanning and nutrition-label OCR, which share a daily budget of 2 scans, separate from the quotas for plan generation and swaps.",
    links: [{ label: "See the tiers", href: "/memberships" }],
  },
  {
    q: "Where do Alkemos food values come from?",
    a: "A hand-curated bilingual library Alkemos maintains, plus an open catalog compiled from openly-licensed public databases (USDA FoodData Central, Health Canada CNF, Open Food Facts). Sources and licenses are credited publicly on the data-credits page.",
    links: [{ label: "Data sources & credits", href: "/data-credits" }],
  },
  { q: "When will I see results?", a: "Results vary by individual, consistency, starting point, and goals. Alkemos provides structured tools and guidance to help you make measurable progress over time." },
];

export const FAQS_AR = [
  { q: "ما هي منصة Alkemos؟", a: "منصة لياقة وتغذية متكاملة تعمل بالعربية والإنجليزية: محرك الذكاء الاصطناعي EVO مع مكتبة تمارين وقاعدة أطعمة لتقديم خطط مخصصة وتتبع ذكي.", links: [{ label: "جرّب الأدوات المجانية", href: "/ar/tools" }] },
  { q: "ما هو EVO؟", a: "EVO هو محرك الأداء الذكي في المنصة. يقرأ بياناتك وهدفك، ويبني لك خطط تغذية وتمارين مخصصة، ويقترح تبديلات ذكية للوجبات والتمارين. المحادثة مجانية للجميع (10 رسائل يوميًا)، وتوليد الخطط والتبديلات ميزة متاحة للمشتركين بحصص شهرية.", links: [{ label: "تعرّف على EVO", href: "/ar/evo" }] },
  { q: "هل يوجد مدرب خاص؟", a: "EVO هو مدرب ذكاء اصطناعي. وإن أردت متابعة بشرية مباشرة، فيتوفر اشتراك تدريب أونلاين مع مدرب خاص منفصل يمكنك الانضمام إليه عبر صفحة التدريب الأونلاين.", links: [{ label: "التدريب الأونلاين", href: "/ar/coaching" }] },
  { q: "كم خطة بالذكاء الاصطناعي أحصل عليها شهريًا؟", a: "حصة شهرية واحدة تجمع خطط التغذية والتمارين معًا، وهي ميزة متاحة للمشتركين (بريميوم فأعلى): بريميوم 4، وبرو 8، والتدريب الأونلاين 8 توليدات ناجحة شهريًا. ويحتفظ المجانيون بكل أدوات المنصة المجانية ومحادثة EVO. التوليد الفاشل لا يُحتسب إطلاقًا، وتتجدد الحصة مع دورة الاشتراك.", links: [{ label: "مخطط الوجبات بالذكاء الاصطناعي", href: "/ar/ai-meal-planner" }, { label: "مخطط التمارين بالذكاء الاصطناعي", href: "/ar/ai-workout-planner" }] },
  { q: "ما هي التبديلات وكم عددها؟", a: "التبديل هو استبدال وجبة أو تمرين فردي داخل خطتك دون إعادة إنشاء الخطة كاملة، وهو ميزة متاحة للمشتركين بحصة شهرية موحدة للوجبات والتمارين معًا: بريميوم 8 تبديلات شهريًا وبرو والتدريب الأونلاين 16 شهريًا (كل تبديل، لوجبة أو تمرين، يستهلك وحدة واحدة من الحصة نفسها). تتجدد الحصة مع دورة الاشتراك.", links: [{ label: "تبديلات EVO", href: "/ar/evo" }] },
  { q: "ما هي طرق الدفع المتاحة؟", a: "PayPal (الطريقة الرئيسية، فورية وآمنة)، InstaPay، و Vodafone Cash. PayPal يعالج الدفع تلقائيًا؛ أما الطرق اليدوية فتتطلب رفع إيصال يراجعه الفريق خلال 24 ساعة.", links: [{ label: "العضويات والأسعار", href: "/ar/memberships" }] },
  { q: "هل بياناتي آمنة؟", a: "نعم. الوصول إلى بياناتك محكوم على مستوى قاعدة البيانات نفسها: لا يطّلع عليها إلا أنت، والمدرب المعيّن لك إن وُجد، وفريق المنصة المصرّح له عند الحاجة للدعم والتشغيل." },
  { q: "ماذا يمنحني الحساب المجاني؟", a: "كل خطة تولّدها تُحفظ في حسابك بدلًا من البقاء على جهاز واحد، وتتزامن عبر أجهزتك، ويمكنك إدارتها من صفحة «خططي». كما تحصل على لوحة تحكمك التي تتضمن متابعة التقدم والاستبيانات. وإنشاء الحساب مجاني.", links: [{ label: "اطّلع على الباقات", href: "/ar/memberships" }] },
  { q: "هل المنصة متوافقة مع الجوال؟", a: "نعم، الموقع متجاوب بالكامل ويمكن تثبيته كتطبيق ويب تقدمي (PWA) على الجوال." },
  // SITE-CONTENT-SYNC 2026-12-05: مرايا أسطح الموجة بحصصها المنفذة.
  {
    q: "هل لدى Alkemos يوميات طعام ومسح للوجبات؟",
    a: "نعم. الأعضاء المسجّلون يحصلون على يومية طعام لكل يوم بمسح الباركود (المجانيون مشمولون)، وببحث يشمل مكتبة منسّقة من 8,162 صنف وكتالوجًا مفتوحًا من 148,042 صفًا. والعضويات المدفوعة تضيف مسح صورة الوجبة بالذكاء الاصطناعي وقراءة ملصق التغذية (OCR)، بميزانية يومية مشتركة قدرها مسحان لصور الوجبات وملصقات التغذية معًا، وهي مستقلة عن ميزانية توليد الخطط والتبديلات.",
    links: [{ label: "اطّلع على الباقات", href: "/ar/memberships" }],
  },
  {
    q: "من أين تأتي قيم الأطعمة في Alkemos؟",
    a: "من مكتبة ثنائية اللغة منتقاة يدويًا يصونها Alkemos، إضافة إلى كتالوج مفتوح مجمَّع من قواعد بيانات عامة مفتوحة الترخيص (USDA FoodData Central، Health Canada CNF، Open Food Facts). المصادر والتراخيص مُسندة علنًا في صفحة مصادر البيانات.",
    links: [{ label: "مصادر البيانات والإسناد", href: "/ar/data-credits" }],
  },
  { q: "متى سأرى النتائج؟", a: "تختلف النتائج من شخص لآخر حسب الانتظام ونقطة البداية والأهداف. توفر Alkemos أدوات وإرشادًا منظمًا لمساعدتك على إحراز تقدم قابل للقياس بمرور الوقت." },
];
