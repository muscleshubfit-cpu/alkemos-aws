# SITE-PAGES-REWRITING-PLAN.md — الخطة الدائمة لمراجعة وتحسين وإعادة كتابة محتوى صفحات الموقع (AR/EN)

> **المنشأ:** أمر المالك 2027-01-01 (Africa/Cairo) «نفّذ مشروع مراجعة وتحسين وإعادة كتابة المحتوى التحريري لجميع صفحات موقع Alkemos داخل المستودع» — جلسة واحدة، بلا أوامر متابعة.
> **النوع:** خطة دائمة (LIVE) — تُحدَّث مع كل مرحلة؛ هذا الملف هو الجرد والقرار والتقدم، وسجل قبل/بعد الكامل في الأسفل، والدليل الدائم في تاريخ git.
> **آخر تحديث:** 2027-01-01 (Africa/Cairo) — §12 المراحل التحريرية المستقلة الأربع (المدونة · الوصفات · التمارين · الأطعمة) تنفَّذ بالتتابع بأمر المالك؛ سابقًا جولة الإغلاق الثانية §11.

## 1. النطاق والاستثناءات
- **داخل النطاق:** كل الصفحات باللغتين: الرئيسية، التعريفية والتسويقية والثابتة، الخدمات والعضويات والاشتراكات وEVO، التسجيل والدخول والحساب والملف الشخصي، لوحات الأعضاء والمدربين والإدارة، الإعدادات والدعم والمساعدة والأسئلة الشائعة، والأدوات والحاسبات والمخططات وصفحات المتجر والأفلييت، ورسائل الخادم التي تظهر للمستخدم (`src/app/api/**`).
- **خارج نطاق الصفحات العامة (مراحل مستقلة — مأمورة 2027-01-01 وتُنفَّذ في §12):** المدونة والمقالات (`/blog/*`, `/authors/*`)، الوصفات (`/recipes/*`)، التمارين (`/exercises/*`, `/collections/*`, `/equipment/*`, `/muscles/*`)، الأطعمة (`/foods/*`)، وبياناتها في `src/lib/`.
- **الحماية:** لا تغيير ولا اختراع لأي حقيقة: الميزات وآلية العمل، الأسعار والعملات والاشتراكات والحصص والحدود، المزايا المجانية والمدفوعة والصلاحيات، المعلومات العلمية والتغذوية والتدريبية، الوعود والضمانات ومعلومات المؤسس والفريق. لا مساس بالوظائف أو التصميم أو قواعد البيانات أو منطق الصلاحيات. التعديل التقني الوحيد: أداة قياس قراءة-فقط (§3).

## 2. المنهج والمهارات (مطابق لبروتوكول `.agents/README.md`)
1. قُرئت الطبقة المحلية `.agents/ALKEMOS-CONTENT-LAW.md` أولًا، ثم AGENTS.md §1–§4 + §12 وSTATE.md.
2. حُمّلت المهارات الأربع فعليًا في الجلسة (Skill tool) وقُرئت مراجعها: `copywriting` (+`references/ai-tells.md`)، `copy-editing` (+`references/checklist.md`)، `humanizer` (§A–§E)، `humanizer-ar-msa` (أنماط 1–28 +`references/writing-formats.md`).
3. قياس قبل → تحرير نقطي → قياس بعد ومقارنة. الوضع الافتراضي «تحرير نقطي» (copy-editing mode C/B): لا إعادة كتابة بلا مخالفة مقيسة؛ المحتوى السليم تُرك كما هو؛ اختبار «leave-it-alone» على كل تعديل.
4. أولوية العدسات: P1 (تُصلح): اللهجة الدارجة، اللاتيني السائب داخل العربية، كشف التباين «not just / ليس مجرد»، قوائم النفي في النص التسويقي، السؤال المجاب ذاتيًا، الافتتاحيات الجاهزة، عبارات التسويق الجاهزة، الخواتم المعلنة، الحشو، علامات التعجب في سطور الحالة، الأخطاء الإملائية والنحوية، فجوات التكافؤ AR↔EN. P2 (تقدير): مفردات cap (unlock/journey/…) والمؤكدات الفارغة، الشرطات في العناوين وأزرار الدعوة، الروابط الزائدة. P3 (تُترك): تم/يتم في سطور الحالة، الشرطات في النثر الطويل، أسماء العلامات والوحدات والإشارات بين قوسين.

## 3. أداة القياس (التعديل التقني الوحيد — قراءة-فقط)
`scripts/content/site-copy-audit.mts` تستخرج كل سلسلة نصية مواجهة للقارئ من كود TS/TSX (واجهات، صفحات، مكوّنات، قواميس i18n، وحدات المحتوى) عبر TypeScript API، وتطبّق عدسات المهارات الأربع + كواشف المنصة (`scanArabicDialect`, `scanLatinContamination`, `scanOperationalFamilies`)، وتقارن قبل/بعد بحراس: تعددية الأرقام، تعددية المسارات، عدد السلاسل، تعددية وسوم JSX، تعددية مفاتيح i18n — أي خرق = خروج غير صفري. الاستخراج الأساسي: 862 ملفًا / 74,629 سلسلة (نحو 12,000 منها داخل النطاق). أدوات المستودع الرسمية استُخدمت أيضًا: `bun scripts/blog-runner/style-audit.mts --lang <ar|en> --before … --after …` على كل ملف مُعدَّل (المقارنة: أداة المستودع الرسمية `scripts/blog-runner/style-audit.mts` نجحت 26/26 على ملفات المجموعة الرئيسية (13 ملفًا × لغتين)؛ مجموعات المحررين الآخرين تحرسها حراس المقارنة أعلاه).

## 4. الجرد الكامل (111 مسارًا؛ 167 ملف صفحة)
الحالة: **سليمة** = لا تعديل؛ **تحتاج تحريرًا** = تعديلات نقطية نُفّذت؛ **تحتاج إعادة كتابة** = مرشح (§7) ولم يُعد كتابته في هذه المرحلة (قرار مالك).
| المسار | اللغات | مصادر النص | سلاسل مضمّنة | تعديلات | الحالة |
|---|---|---|---|---|---|
| `/(app)/(authed)/coach` | APP(i18n) | (app)/(authed)/coach/page.tsx; views/CoachView.tsx | 0 | 3 | تحتاج تحريرًا (عولجت) |
| `/(app)/(authed)/coach/[clientId]` | APP(i18n) | (app)/(authed)/coach/[clientId]/page.tsx; views/CoachClientView.tsx; views/CoachView.tsx; views/DashboardView.tsx | 0 | 19 | تحتاج تحريرًا (عولجت) |
| `/(app)/(authed)/coach/ads` | APP(i18n) | (app)/(authed)/coach/ads/page.tsx; views/CoachAdsView.tsx | 0 | 3 | تحتاج تحريرًا (عولجت) |
| `/(app)/(authed)/coach/affiliate` | APP(i18n) | (app)/(authed)/coach/affiliate/page.tsx; views/ReferralView.tsx | 0 | 8 | تحتاج تحريرًا (عولجت) |
| `/(app)/(authed)/coach/help` | APP(i18n) | (app)/(authed)/coach/help/page.tsx; views/CoachHelpView.tsx | 0 | 0 | سليمة |
| `/(app)/(authed)/coach/landing` | APP(i18n) | (app)/(authed)/coach/landing/page.tsx; views/CoachLandingEditor.tsx | 0 | 4 | تحتاج تحريرًا (عولجت) |
| `/(app)/(authed)/coach/support` | APP(i18n) | (app)/(authed)/coach/support/page.tsx; views/CoachSupportView.tsx | 0 | 0 | سليمة |
| `/(app)/(authed)/coach/wallet` | APP(i18n) | (app)/(authed)/coach/wallet/page.tsx; views/CoachWalletView.tsx | 0 | 11 | تحتاج تحريرًا (عولجت) |
| `/(app)/(authed)/dashboard` | APP(i18n) | (app)/(authed)/dashboard/page.tsx; views/DashboardView.tsx | 0 | 0 | سليمة |
| `/(app)/(authed)/diary` | APP(i18n) | (app)/(authed)/diary/page.tsx; views/DiaryView.tsx | 0 | 0 | سليمة |
| `/(app)/(authed)/nutrition-profile` | APP(i18n) | (app)/(authed)/nutrition-profile/page.tsx; views/NutritionProfileView.tsx | 0 | 0 | سليمة |
| `/(app)/(authed)/plans` | APP(i18n) | (app)/(authed)/plans/page.tsx; views/PlansView.tsx | 0 | 0 | سليمة |
| `/(app)/(authed)/progress` | APP(i18n) | (app)/(authed)/progress/page.tsx; views/ProgressView.tsx | 0 | 0 | سليمة |
| `/(app)/(authed)/questionnaires` | APP(i18n) | (app)/(authed)/questionnaires/page.tsx; views/QuestionnairesView.tsx | 0 | 1 | تحتاج تحريرًا (عولجت) |
| `/(app)/(authed)/referral` | APP(i18n) | (app)/(authed)/referral/page.tsx; views/ReferralView.tsx | 0 | 8 | تحتاج تحريرًا (عولجت) |
| `/(app)/(authed)/support` | APP(i18n) | (app)/(authed)/support/page.tsx; views/SupportView.tsx | 0 | 0 | سليمة |
| `/(app)/admin` | APP(i18n) | (app)/admin/page.tsx | 0 | 0 | سليمة |
| `/(app)/admin/accounts` | APP(i18n) | (app)/admin/accounts/page.tsx | 0 | 0 | سليمة |
| `/(app)/admin/affiliate-store` | APP(i18n) | (app)/admin/affiliate-store/page.tsx; views/AffiliateStoreAdminView.tsx | 0 | 0 | سليمة |
| `/(app)/admin/affiliate-store/[id]` | APP(i18n) | (app)/admin/affiliate-store/[id]/page.tsx; views/AffiliateStoreEditorView.tsx | 0 | 1 | تحتاج تحريرًا (عولجت) |
| `/(app)/admin/affiliate-store/automation` | APP(i18n) | (app)/admin/affiliate-store/automation/page.tsx; views/AffiliateStoreAutomationView.tsx | 0 | 1 | تحتاج تحريرًا (عولجت) |
| `/(app)/admin/affiliate-store/new` | APP(i18n) | (app)/admin/affiliate-store/new/page.tsx; views/AffiliateStoreEditorView.tsx | 0 | 1 | تحتاج تحريرًا (عولجت) |
| `/(app)/admin/assignments` | APP(i18n) | (app)/admin/assignments/page.tsx; views/AdminAssignmentsView.tsx | 0 | 5 | تحتاج تحريرًا (عولجت) |
| `/(app)/admin/blog` | APP(i18n) | (app)/admin/blog/page.tsx; views/BlogAdminView.tsx | 0 | 10 | تحتاج تحريرًا (عولجت) |
| `/(app)/admin/blog/[id]` | APP(i18n) | (app)/admin/blog/[id]/page.tsx; views/BlogEditorView.tsx | 0 | 4 | تحتاج تحريرًا (عولجت) |
| `/(app)/admin/blog/new` | APP(i18n) | (app)/admin/blog/new/page.tsx; views/BlogEditorView.tsx | 0 | 4 | تحتاج تحريرًا (عولجت) |
| `/(app)/admin/clients` | APP(i18n) | (app)/admin/clients/page.tsx | 0 | 6 | تحتاج تحريرًا (عولجت) |
| `/(app)/admin/coach-pages` | APP(i18n) | (app)/admin/coach-pages/page.tsx; views/AdminCoachPagesView.tsx | 0 | 5 | تحتاج تحريرًا (عولجت) |
| `/(app)/admin/coach-support` | APP(i18n) | (app)/admin/coach-support/page.tsx; views/AdminCoachSupportView.tsx | 0 | 3 | تحتاج تحريرًا (عولجت) |
| `/(app)/admin/coach-system` | APP(i18n) | (app)/admin/coach-system/page.tsx | 0 | 0 | سليمة |
| `/(app)/admin/coaches` | APP(i18n) | (app)/admin/coaches/page.tsx | 0 | 3 | تحتاج تحريرًا (عولجت) |
| `/(app)/admin/dashboard` | APP(i18n) | (app)/admin/dashboard/page.tsx | 0 | 0 | سليمة |
| `/(app)/admin/evo-analytics` | APP(i18n) | (app)/admin/evo-analytics/page.tsx; views/AdminEvoAnalyticsView.tsx | 0 | 4 | تحتاج تحريرًا (عولجت) |
| `/(app)/admin/external-plans` | APP(i18n) | (app)/admin/external-plans/page.tsx; views/AdminExternalPlansView.tsx | 0 | 2 | تحتاج تحريرًا (عولجت) |
| `/(app)/admin/finances` | APP(i18n) | (app)/admin/finances/page.tsx | 0 | 1 | تحتاج تحريرًا (عولجت) |
| `/(app)/admin/food-import` | APP(i18n) | (app)/admin/food-import/page.tsx; views/AdminFoodImportView.tsx | 0 | 0 | سليمة |
| `/(app)/admin/leads` | APP(i18n) | (app)/admin/leads/page.tsx; views/AdminLeadsView.tsx | 0 | 4 | تحتاج تحريرًا (عولجت) |
| `/(app)/admin/local-prices` | APP(i18n) | (app)/admin/local-prices/page.tsx; views/AdminLocalPricesView.tsx | 0 | 0 | سليمة |
| `/(app)/admin/members` | APP(i18n) | (app)/admin/members/page.tsx | 0 | 0 | سليمة |
| `/(app)/admin/payments` | APP(i18n) | (app)/admin/payments/page.tsx; views/AdminPaymentsView.tsx | 0 | 6 | تحتاج تحريرًا (عولجت) |
| `/(app)/admin/recipes` | APP(i18n) | (app)/admin/recipes/page.tsx; views/RecipesAdminView.tsx | 0 | 1 | تحتاج تحريرًا (عولجت) |
| `/(app)/admin/referrals` | APP(i18n) | (app)/admin/referrals/page.tsx; views/AdminReferralsView.tsx | 0 | 4 | تحتاج تحريرًا (عولجت) |
| `/(app)/admin/saved-results` | APP(i18n) | (app)/admin/saved-results/page.tsx; views/AdminSavedResultsView.tsx | 0 | 2 | تحتاج تحريرًا (عولجت) |
| `/(app)/admin/site-assignments` | APP(i18n) | (app)/admin/site-assignments/page.tsx | 0 | 10 | تحتاج تحريرًا (عولجت) |
| `/(app)/admin/site-content` | APP(i18n) | (app)/admin/site-content/page.tsx; views/AdminSiteContentView.tsx | 0 | 1 | تحتاج تحريرًا (عولجت) |
| `/(app)/admin/wallets` | APP(i18n) | (app)/admin/wallets/page.tsx; views/AdminWalletsView.tsx | 0 | 0 | سليمة |
| `/(app)/auth` | APP(i18n) | (app)/auth/page.tsx; views/AuthView.tsx | 0 | 0 | سليمة |
| `/(app)/auth/reset` | APP(i18n) | (app)/auth/reset/page.tsx | 0 | 1 | تحتاج تحريرًا (عولجت) |
| `/(app)/checkout` | APP(i18n) | (app)/checkout/page.tsx; views/CheckoutView.tsx | 0 | 7 | تحتاج تحريرًا (عولجت) |
| `/(app)/preview/coach/[slug]` | APP(i18n) | (app)/preview/coach/[slug]/page.tsx | 0 | 0 | سليمة |
| `/(app)/profile` | APP(i18n) | (app)/profile/page.tsx | 0 | 2 | تحتاج تحريرًا (عولجت) |
| `/(home)` | AR+EN | (ar)/ar/(home)/page.tsx; (en)/(home)/page.tsx; views/LandingView.tsx | 0 | 8 | تحتاج تحريرًا (عولجت) |
| `/about` | AR+EN | (ar)/ar/about/page.tsx; (en)/about/page.tsx; views/StaticPageView.tsx | 0 | 0 | سليمة |
| `/affiliate` | AR+EN | (ar)/ar/affiliate/page.tsx; (en)/affiliate/page.tsx; views/AffiliateProgramView.tsx | 0 | 25 | تحتاج تحريرًا (عولجت) |
| `/affiliate-disclosure` | EN | (en)/affiliate-disclosure/page.tsx | 0 | 0 | سليمة |
| `/affiliate-store` | EN | (en)/affiliate-store/page.tsx | 0 | 0 | سليمة |
| `/affiliate-store/[category]` | EN | (en)/affiliate-store/[category]/page.tsx | 0 | 0 | سليمة |
| `/affiliate-store/[category]/[slug]` | EN | (en)/affiliate-store/[category]/[slug]/page.tsx | 0 | 1 | تحتاج تحريرًا (عولجت) |
| `/ai-meal-planner` | AR+EN | (ar)/ar/ai-meal-planner/page.tsx; (en)/ai-meal-planner/page.tsx | 0 | 14 | تحتاج تحريرًا (عولجت) |
| `/ai-workout-planner` | AR+EN | (ar)/ar/ai-workout-planner/page.tsx; (en)/ai-workout-planner/page.tsx | 0 | 19 | تحتاج تحريرًا (عولجت) |
| `/authors` | AR+EN | خارج النطاق (مرحلة مستقلة) | — | 0 | — |
| `/authors/[slug]` | AR+EN | خارج النطاق (مرحلة مستقلة) | — | 0 | — |
| `/blog` | AR+EN | خارج النطاق (مرحلة مستقلة) | — | 0 | — |
| `/blog/[slug]` | AR+EN | خارج النطاق (مرحلة مستقلة) | — | 0 | — |
| `/blog/category/[slug]` | AR+EN | خارج النطاق (مرحلة مستقلة) | — | 0 | — |
| `/coaches/[slug]` | AR+EN | (ar)/ar/coaches/[slug]/page.tsx; (en)/coaches/[slug]/page.tsx | 0 | 0 | سليمة |
| `/coaching` | AR+EN | (ar)/ar/coaching/page.tsx; (en)/coaching/page.tsx | 0 | 12 | تحتاج تحريرًا (عولجت) |
| `/collections/[slug]` | AR+EN | خارج النطاق (مرحلة مستقلة) | — | 0 | — |
| `/compare` | AR+EN | (ar)/ar/compare/page.tsx; (en)/compare/page.tsx | 0 | 5 | تحتاج تحريرًا (عولجت) |
| `/compare/[slug]` | AR+EN | (ar)/ar/compare/[slug]/page.tsx; (en)/compare/[slug]/page.tsx | 0 | 0 | سليمة |
| `/contact` | AR+EN | (ar)/ar/contact/page.tsx; (en)/contact/page.tsx; views/ContactView.tsx | 0 | 12 | تحتاج تحريرًا (عولجت) |
| `/data-credits` | AR+EN | (ar)/ar/data-credits/page.tsx; (en)/data-credits/page.tsx | 0 | 6 | تحتاج تحريرًا (عولجت) |
| `/diet-plan` | AR+EN | (ar)/ar/diet-plan/page.tsx; (en)/diet-plan/page.tsx | 0 | 19 | تحتاج تحريرًا (عولجت) |
| `/diet-plan/[level]/[system]` | AR+EN | (ar)/ar/diet-plan/[level]/[system]/page.tsx; (en)/diet-plan/[level]/[system]/page.tsx | 0 | 2 | تحتاج تحريرًا (عولجت) |
| `/equipment/[type]` | AR+EN | خارج النطاق (مرحلة مستقلة) | — | 0 | — |
| `/evo` | AR+EN | (ar)/ar/evo/page.tsx; (en)/evo/page.tsx | 0 | 14 | تحتاج تحريرًا (عولجت) |
| `/exercises` | AR+EN | خارج النطاق (مرحلة مستقلة) | — | 0 | — |
| `/exercises/[slug]` | AR+EN | خارج النطاق (مرحلة مستقلة) | — | 0 | — |
| `/faq` | AR+EN | (ar)/ar/faq/page.tsx; (en)/faq/page.tsx; views/StaticPageView.tsx | 0 | 0 | سليمة |
| `/foods` | AR+EN | خارج النطاق (مرحلة مستقلة) | — | 0 | — |
| `/foods/[slug]` | AR+EN | خارج النطاق (مرحلة مستقلة) | — | 0 | — |
| `/foods/catalog/[id]` | AR+EN | خارج النطاق (مرحلة مستقلة) | — | 0 | — |
| `/foods/compare/[slug]` | AR+EN | خارج النطاق (مرحلة مستقلة) | — | 0 | — |
| `/foods/lists/[slug]` | AR+EN | خارج النطاق (مرحلة مستقلة) | — | 0 | — |
| `/foods/methodology` | AR+EN | خارج النطاق (مرحلة مستقلة) | — | 0 | — |
| `/for-coaches` | AR+EN | (ar)/ar/for-coaches/page.tsx; (en)/for-coaches/page.tsx | 0 | 17 | تحتاج تحريرًا (عولجت) |
| `/for-coaches/register` | AR+EN | (ar)/ar/for-coaches/register/page.tsx; (en)/for-coaches/register/page.tsx | 0 | 4 | تحتاج تحريرًا (عولجت) |
| `/guides/macro-tracking-accuracy` | AR+EN | (ar)/ar/guides/macro-tracking-accuracy/page.tsx; (en)/guides/macro-tracking-accuracy/page.tsx | 0 | 0 | سليمة |
| `/macro-tracker` | AR+EN | (ar)/ar/macro-tracker/page.tsx; (en)/macro-tracker/page.tsx | 0 | 0 | سليمة |
| `/meal-planner` | AR+EN | (ar)/ar/meal-planner/page.tsx; (en)/meal-planner/page.tsx | 0 | 0 | سليمة |
| `/memberships` | AR+EN | (ar)/ar/memberships/page.tsx; (en)/memberships/page.tsx | 0 | 5 | تحتاج تحريرًا (عولجت) |
| `/muscles/[group]` | AR+EN | خارج النطاق (مرحلة مستقلة) | — | 0 | — |
| `/privacy` | AR+EN | (ar)/ar/privacy/page.tsx; (en)/privacy/page.tsx; views/StaticPageView.tsx | 0 | 0 | سليمة |
| `/programs` | AR+EN | (ar)/ar/programs/page.tsx; (en)/programs/page.tsx | 0 | 3 | تحتاج تحريرًا (عولجت) |
| `/programs/[slug]` | AR+EN | (ar)/ar/programs/[slug]/page.tsx; (en)/programs/[slug]/page.tsx | 0 | 0 | سليمة |
| `/recipes` | AR+EN | خارج النطاق (مرحلة مستقلة) | — | 0 | — |
| `/recipes/[slug]` | AR+EN | خارج النطاق (مرحلة مستقلة) | — | 0 | — |
| `/recipes/cuisine/[slug]` | AR+EN | خارج النطاق (مرحلة مستقلة) | — | 0 | — |
| `/recipes/diet/[slug]` | AR+EN | خارج النطاق (مرحلة مستقلة) | — | 0 | — |
| `/recipes/goal/[slug]` | AR+EN | خارج النطاق (مرحلة مستقلة) | — | 0 | — |
| `/recipes/meal/[slug]` | AR+EN | خارج النطاق (مرحلة مستقلة) | — | 0 | — |
| `/recipes/methodology` | AR+EN | خارج النطاق (مرحلة مستقلة) | — | 0 | — |
| `/terms` | AR+EN | (ar)/ar/terms/page.tsx; (en)/terms/page.tsx; views/StaticPageView.tsx | 0 | 0 | سليمة |
| `/tools` | AR+EN | (ar)/ar/tools/page.tsx; (en)/tools/page.tsx | 0 | 2 | تحتاج تحريرًا (عولجت) |
| `/tools/bmi-calculator` | AR+EN | (ar)/ar/tools/bmi-calculator/page.tsx; (en)/tools/bmi-calculator/page.tsx | 0 | 0 | سليمة |
| `/tools/body-fat-calculator` | AR+EN | (ar)/ar/tools/body-fat-calculator/page.tsx; (en)/tools/body-fat-calculator/page.tsx | 0 | 0 | سليمة |
| `/tools/calorie-calculator` | AR+EN | (ar)/ar/tools/calorie-calculator/page.tsx; (en)/tools/calorie-calculator/page.tsx | 0 | 2 | تحتاج تحريرًا (عولجت) |
| `/tools/macro-calculator` | AR+EN | (ar)/ar/tools/macro-calculator/page.tsx; (en)/tools/macro-calculator/page.tsx | 0 | 0 | سليمة |
| `/tools/water-tracker` | AR+EN | (ar)/ar/tools/water-tracker/page.tsx; (en)/tools/water-tracker/page.tsx | 0 | 3 | تحتاج تحريرًا (عولجت) |
| `/workout-planner` | AR+EN | (ar)/ar/workout-planner/page.tsx; (en)/workout-planner/page.tsx | 0 | 9 | تحتاج تحريرًا (عولجت) |
| `/workout-tracker` | AR+EN | (ar)/ar/workout-tracker/page.tsx; (en)/workout-tracker/page.tsx | 0 | 2 | تحتاج تحريرًا (عولجت) |

**الإحصاء:** سليمة 35 · تحتاج تحريرًا 53 · خارج النطاق 23 · مرشحة لإعادة الكتابة (محتوى عربي طويل) — §7.

## 5. قرارات التحرير والنتائج
- **التعديلات:** 715 تعديلًا في 103 ملفًا (عربية 474 · إنجليزية 235).
- **حسب العدسة:**

| العدسة | العدد |
|---|---|
| `manual` | 273 |
| `em-dash-short-copy` | 215 |
| `exclamation` | 56 |
| `empty-intensifier` | 50 |
| `cap-vocabulary` | 25 |
| `negation-list` | 25 |
| `contrast-reveal` | 22 |
| `latin-in-ar` | 17 |
| `operational` | 14 |
| `dialect-strong` | 9 |
| `marketing-phrase` | 6 |
| `dialect-weak` | 2 |
| `self-answered-question` | 1 |

- **تصنيف المحررين لكل مجموعة:**
- **A1-commercial:** [{"page": "/coaching, /ar/coaching", "class": "تحتاج تحريرًا", "reason": "قائمة نفي في وصف المتابعة، كلمة journey، فرق تكافؤ في عنوان الأدوات، شرطات قصيرة"}, {"page": "/memberships, /ar/memberships", "class": "تحتاج تحريرًا", "reason": "قائمة نفي قرب زر الاشتراك، فرق تكافؤ (تكييف أسبوعي)، شرطة شعار المجاني"}, {"page": "/for-coaches, /ar/for-coaches (+ /register)", "class": "تحتاج تحريرًا", "reason": "كلمات عامية (كاش، فلوسه، موبايل)، أسماء باقات لاتينية في النص العربي، تكرار مكسور (التحرير التحريرية)، قائمة نفي، unlock"}, {"page": "/data-credits, /ar/data-credits", "class": "تحتاج تحريرًا", "reason": "أخطاء ترجم حرفية (فضائل، المعلّفة، مرخّصة بانفتاح، ترسم) وأخطاء نحوية"}, {"page": "/compare, /ar/compare (+ /compare/[slug])", "class": "تحتاج تحريرًا", "reason": "تكشف بالتباين (not just)، قائمة نفي، مُشدِّقات فارغة، شرطات خلايا الجدول، ترجمة حرفية (المعلّبة، mobile-first، بيوميكانيك)"}, {"page": "/programs, /ar/programs (+ /programs/[slug])", "class": "تحتاج تحريرًا", "reason": "تحرير خفيف: journey/Perfect، عامية (السمانة، جيم)، شرطات العناوين والتسميات"}, {"page": "/diet-plan, /ar/diet-plan (+ /[level]/[system])", "class": "تحتاج تحريرًا", "reason": "تحرير خفيف: قائمة نفي في المقدمة، مبالغة عربية مقابل الإنجليزية، كارت، مُشدِّقات"}, {"page": "/guides/macro-tracking-accuracy, /ar/guides/macro-tracking-accuracy", "class": "سليمة", "reason": "صفر إصابات عدسة؛ لم تُقرأ بالكامل"}, {"page": "all layout.tsx files in bucket (metadata/JSON-LD only)", "class": "سليمة", "reason": "بيانات وصفية فقط، تُركت وفق القاعدة 6"}, {"page": "/affiliate, /ar/affiliate, /affiliate-store/*, affiliate libs", "class": "لم تُراجع بالكامل", "reason": "عولجت الإصابات المقيسة فقط (Truly, genuinely, نفي مزدوج، لهجة «لو عندك»، تعجب)؛ الباقي لم يُقرأ في السياق لنفاد ميزانية الخطوات"}]
- **A2-tools-calc:** [{"surface": "/tools + /ar/tools (page.tsx, layouts)", "class": "تحتاج تحريرًا", "reason": "شرطة في العنوان الفرعي وتكرار «free… free» في الإنجليزية واختلاف المعنى عن التوأم العربي؛ حُررت نقطيًا. البيانات الوصفية للـ layouts تُركت (سليمة)."}, {"surface": "/tools/bmi-calculator (page, layout, content)", "class": "تحتاج تحريرًا", "reason": "الصفحة سليمة؛ المحتوى المرجعي: شرطات في 4 عناوين وسؤالَي FAQ، «quietly»، «journey» غير الحرفية، وترجمة حرفية في موضعين."}, {"surface": "/tools/body-fat-calculator (page, layout, content)", "class": "تحتاج تحريرًا", "reason": "ثلاث سلاسل إنجليزية تفتح بسؤال عربي؛ «lean mass» مترجمة خطأً إلى «الكتلة العضلية»؛ ترجمات حرفية وأخطاء مطابق؛ عنوان يصف قياس الثنيات بأنه «بطريقة الشريط»."}, {"surface": "/tools/calorie-calculator (page, layout, content)", "class": "تحتاج تحريرًا", "reason": "خطأ مطابق في رسالة التحقق واختلاف تسمية «خامل» عن التوأم؛ في المحتوى: «quietly» مرتين، شرطات في 3 عناوين h3، «highest-leverage»، «الدايت»، وأخطاء ترجمة."}, {"surface": "/tools/macro-calculator (page, layout, content)", "class": "تحتاج تحريرًا", "reason": "الصفحة سليمة؛ المحتوى: خطأ مطبعي «ريااضي»، «effortless»، «quietly»، تسمية «إعداد» بدل «نمط»، و«بالثلاثة أشهر» خطأً عن «in months»."}, {"surface": "/tools/water-tracker (page, layout)", "class": "تحتاج تحريرًا", "reason": "شرطة في العنوان الفرعي وعلامة تعجب وإيموجي في شارة الحالة؛ حُررت. المحتوى المرجعي لهذه الأداة خارج الحزمة."}, {"surface": "/guides/macro-tracking-accuracy (macro-accuracy-guide.ts)", "class": "تحتاج تحريرًا", "reason": "شرطة في H1، «quietly»، خطأ مطابق، وترجمة «maintenance» و«whole foods» خطأً."}, {"surface": "tool-article-links.ts (shared strip)", "class": "تحتاج تحريرًا", "reason": "شرطات في نصوص بطاقات الروابط، «عدلك» بدل «توزيعك»، كلمة غير موجودة «نوّقها»، وكلمة لهجية «مطباخ»."}, {"surface": "custom-food-values.ts (dashboard sheet)", "class": "تحتاج تحريرًا", "reason": "«الكارب» خلاف قانون المالك 204؛ وُحّدت إلى «الكربوهيدرات»."}, {"surface": "result-png-export.ts", "class": "سليمة", "reason": "شرطة التذييل فاصل للعلامة والعنوان؛ أسماء الأدوات تتبع اصطلاح الموقع."}, {"surface": "tier-limits.ts", "class": "سليمة", "reason": "لا نصوص موجّهة للمستخدم؛ السلسلة المعلَّمة سبب تدقيق داخلي."}, {"surface": "tool-reference.ts", "class": "سليمة", "reason": "أنواع فقط بلا نص."}]
- **A3-tools-plan:** [{"surface": "/ai-meal-planner · /ar/ai-meal-planner", "class": "تحتاج تحريرًا", "reason": "Em-dashes in H2/H3 and the hero subhead, a trailing negation list, one AR/EN parity gap; point edits applied."}, {"surface": "/ai-workout-planner · /ar/ai-workout-planner", "class": "تحتاج تحريرًا", "reason": "Same class: em-dashes in headings and hero subhead, empty 'actually', one EN grammar slip; point edits applied."}, {"surface": "/meal-planner · /ar/meal-planner", "class": "سليمة", "reason": "Only em-dashes in status lines and toasts; no edit."}, {"surface": "/workout-planner · /ar/workout-planner", "class": "تحتاج تحريرًا", "reason": "Hero subhead em-dash, default day titles with em-dash, one unclear heading and one tautology; point edits applied."}, {"surface": "/macro-tracker · /ar/macro-tracker", "class": "سليمة", "reason": "No actionable hits (brand name and a unit-format token only)."}, {"surface": "/workout-tracker · /ar/workout-tracker", "class": "تحتاج تحريرًا", "reason": "Two AR/EN parity gaps, a question-form AR heading and 'unlocks'; point edits applied."}, {"surface": "12 layout files (planner + tracker families)", "class": "سليمة", "reason": "Metadata titles/descriptions/OG only; left untouched per the SEO rule."}, {"surface": "src/lib/content/meal-planner.ts", "class": "تحتاج تحريرًا", "reason": "Heading em-dashes, 'unlock', two 'quietly', several AR literal-translation slips; point edits applied, AR long-form still reads translated."}, {"surface": "src/lib/content/water-tracker.ts", "class": "تحتاج تحريرًا", "reason": "Heading em-dashes, three empty intensifiers, many AR mistranslations; point edits applied, AR long-form still reads translated."}, {"surface": "src/lib/content/workout-planner.ts", "class": "تحتاج تحريرًا", "reason": "Heading em-dashes, negation lists, empty intensifiers, AR agreement and parity slips; point edits applied."}, {"surface": "shared modules (status lines, prompts, diagnostics, coach print)", "class": "سليمة", "reason": "Remaining hits are status-line em-dashes, HTML tag false positives, protected AI prompts and template placeholders."}]
- **B-member:** [{"page": "/ar/auth (AuthView, auth pages)", "class": "سليمة", "reason": "Only em-dash hits in status lines; copy reads as sound MSA."}, {"page": "/ar/auth/reset", "class": "تحتاج تحريرًا", "reason": "One broken sentence ('أعد الطلب يستغرق ثوانٍ') repaired; em-dashes in status lines left."}, {"page": "profile (AR)", "class": "تحتاج تحريرًا", "reason": "Exclamation in a status line and dialect 'هنرد' fixed."}, {"page": "/ar/checkout (CheckoutView)", "class": "تحتاج تحريرًا", "reason": "Exclamation marks in four status lines fixed (AR+EN); PayPal is a brand and stays."}, {"page": "/ar/dashboard (DashboardView)", "class": "سليمة", "reason": "No P1 hits."}, {"page": "/ar/diary (DiaryView + diary components)", "class": "سليمة", "reason": "Only passive/em-dash status lines and the CSV acronym."}, {"page": "/ar/plans (PlansView)", "class": "سليمة", "reason": "Only the export template hits (markup), left untouched."}, {"page": "/ar/progress, /ar/nutrition-profile, /ar/support, StaticPageView", "class": "سليمة", "reason": "No findings."}, {"page": "dashboard/questionnaires (AR)", "class": "تحتاج تحريرًا", "reason": "One exclamation in a status line fixed."}, {"page": "dashboard/referral (ReferralView)", "class": "تحتاج تحريرًا", "reason": "Exclamations fixed, bare 'QR Code' glossed in Arabic, EN 'unlocks' replaced."}, {"page": "shared: NewsletterForm, LeadCaptureCard, DietPlanDayActions", "class": "تحتاج تحريرًا", "reason": "Status exclamations and one EN negation list fixed."}, {"page": "src/app/api/** user-facing messages (AR)", "class": "تحتاج تحريرًا", "reason": "Dialect words (لازم، الإيميل، أكتر، لحد، يفضل، عليه، كلمة السر) replaced with MSA in 6 routes."}]
- **C-coach-admin:** [["admin/clients", "تحتاج تحريرًا", "لهجة مصرية في رسائل المسح/التخطي وتأكيد الحذف"], ["admin/coaches", "تحتاج تحريرًا", "اتحول/صار يظهر ومايجريشن"], ["admin/dashboard", "سليمة", ""], ["admin/finances", "تحتاج تحريرًا", "اتفاق العدد فقط"], ["admin/site-assignments", "تحتاج تحريرًا", "لهجة مصرية واسعة"], ["admin shell (AdminShell, layout, admin-gate, wrapper pages, ui, AdminNotificationBell)", "سليمة", "سوى عنوان اللوحة"], ["ClientExportButton, CoachWidgets", "سليمة", ""], ["CoachLandingContent (/coaches/[slug])", "تحتاج تحريرًا", "journey، شرطة، الأدمن"], ["AdminAssignmentsView", "تحتاج تحريرًا", "بره/جابه/بيتحدث"], ["AdminCoachPagesView", "تحتاج تحريرًا", "هيوصله/هيشوفه/بيلفظ الحاضر"], ["AdminCoachSupportView", "تحتاج تحريرًا", "رسايل/بيوصلكم"], ["AdminEvoAnalyticsView", "تحتاج تحريرًا", "الكاش/فاضي/بيتعبأ"], ["AdminExternalPlansView", "تحتاج تحريرًا", "هتتولد/موافق"], ["AdminFoodImportView, AdminLocalPricesView, AdminWalletsView, AffiliateStoreAdminView", "سليمة", ""], ["AdminLeadsView", "تحتاج تحريرًا", "اتم/الإيميل/كتابة Leads"], ["AdminPaymentsView", "تحتاج تحريرًا", "بتوقف/الفلوس/أفيليت"], ["AdminReferralsView", "تحتاج تحريرًا", "اللي/الاحالات/اتفاق"], ["AdminSavedResultsView", "تحتاج تحريرًا", "اللي/الإيميل"], ["AdminSiteContentView", "تحتاج تحريرًا", "زوج النفي في الإنجليزية"], ["AffiliateProgramView (/affiliate)", "تحتاج تحريرًا", "قائمة نفي، شرطات، ليك/دقايق"], ["AffiliateStoreAutomationView", "تحتاج تحريرًا", "اتفاق فعل"], ["AffiliateStoreEditorView", "تحتاج تحريرًا", "ترجمة حرفية"], ["AffiliateToolkit", "تحتاج تحريرًا", "مرة تانية"], ["BlogAdminView", "تحتاج تحريرًا", "لهجة مصرية واسعة + خطأ مواءمة"], ["BlogEditorView", "تحتاج تحريرًا", "تعديلات نحوية"], ["CoachAdsView", "تحتاج تحريرًا", "اشتغل/هيظهر/ككارت"], ["CoachClientView", "تحتاج تحريرًا", "تعديلات متفرقة"], ["CoachHelpView, CoachSupportView", "سليمة", ""], ["CoachLandingEditor", "تحتاج تحريرًا", "لو الخطأ تكرر/محتاجة"], ["CoachView", "تحتاج تحريرًا", "بتضيف/لوحة الأدمن/الفلتر"], ["CoachWalletView", "تحتاج تحريرًا", "الأدمن هيراجع/من دول/لينك/اللي"], ["RecipesAdminView", "تحتاج تحريرًا", "الثنائي ← ثنائي اللغة"], ["lib/notification-templates", "تحتاج تحريرًا", "تعجب/تجدد/تذكر"], ["lib/affiliate-store-*, coach-*, coach-cookie", "سليمة", "معرّفات ورسوم لا تُحرَّر"]]

### سجل قبل/بعد (كامل)

**`src/app/(app)/admin/clients/page.tsx`** (6)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | manual | اتمسح ${deleted.length} | تم مسح ${deleted.length} |
| 2 | ar | manual | اتخطى ${skipped.length} | تم تخطي ${skipped.length} |
| 3 | ar | manual | (أدمن أو محمي) | (حساب إدارة أو محمي) |
| 4 | ar | manual | مايجريشن 0067 | هجرة 0067 |
| 5 | ar | manual | حسابات الأدمن محمية | حسابات الإدارة محمية |
| 6 | ar | manual | متأكد من مسح  | هل أنت متأكد من مسح  |

**`src/app/(app)/admin/coaches/page.tsx`** (3)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | manual | اتحول لمدرب موقع — صار يظهر في صفحة تعيين مدربي الموقع | تم تحويله إلى مدرب موقع — يظهر الآن في صفحة تعيين مدربي الموقع |
| 2 | ar | manual | اتحول لمدرب B2B | تم تحويله إلى مدرب B2B |
| 3 | ar | manual | مايجريشن 0067 | هجرة 0067 |

**`src/app/(app)/admin/finances/page.tsx`** (1)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | manual | آخر 6 شهور | آخر 6 أشهر |

**`src/app/(app)/admin/site-assignments/page.tsx`** (10)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | manual | اختار مدرب الموقع الأول من فوق | اختر مدرب الموقع الأول من الأعلى |
| 2 | ar | manual | اتعين  | تم تعيين  |
| 3 | ar | manual | اتشال التعيين | تم إزالة التعيين |
| 4 | ar | manual | ١ — اختار مدرب الموقع | ١ — اختر مدرب الموقع |
| 5 | ar | manual | اللي مفيهوش مدربين موقع؟ افتح صفحة المدربين واضغط «تعيينه مدرب موقع» جنب أي مدرب. | لا يوجد مدربو موقع بعد؟ افتح صفحة المدربين واضغط «تعيينه مدرب موقع» بجانب أي مدرب. |
| 6 | ar | manual | مايجريشن 0067 | هجرة 0067 |
| 7 | ar | manual | العضو هيتعين لـ:  | سيُعيَّن العضو مع:  |
| 8 | ar | manual | حاليًا متابع لـ:  | حاليًا متابع لدى:  |
| 9 | ar | manual | — التعيين هينقله | — التعيين سينقله |
| 10 | ar | manual | وعيّنه من أعلى. | وعيّنه من الأعلى. |

**`src/app/(app)/auth/reset/page.tsx`** (1)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | manual | لا مشكلة — أعد الطلب يستغرق ثوانٍ. | لا مشكلة — أعد طلب الرابط، فالأمر يستغرق ثوانٍ. |

**`src/app/(app)/profile/page.tsx`** (2)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | exclamation | تم رفع الصورة! | تم رفع الصورة |
| 2 | ar | manual | هنرد عليك قريب | سنرد عليك قريبًا |

**`src/app/(ar)/ar/compare/page.tsx`** (3)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | em-dash-short-copy | مقارنات صادقة بندًا بند — الأسعار، | مقارنات صادقة بندًا بند: الأسعار، |
| 2 | ar | em-dash-short-copy | مقارنات الأطعمة — وجهاً لوجه | مقارنات الأطعمة: وجهاً لوجه |
| 3 | ar | dialect-strong | (تنشيف، تضخيم، استخدام يومي) | (خفض الدهون، بناء العضلات، الاستخدام اليومي) |

**`src/app/(ar)/ar/data-credits/page.tsx`** (3)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | em-dash-short-copy | منهجية قاعدة الأطعمة — مصادر المكتبة المنسّقة وأعرافها | منهجية قاعدة الأطعمة: مصادر المكتبة المنسّقة وأعرافها |
| 2 | ar | em-dash-short-copy | قاعدة الأطعمة — تصفّح المكتبة المنسّقة | قاعدة الأطعمة: تصفّح المكتبة المنسّقة |
| 3 | ar | em-dash-short-copy | العضويات — الحدود والمميزات لكل باقة | العضويات: الحدود والمميزات لكل باقة |

**`src/app/(ar)/ar/diet-plan/[level]/[system]/page.tsx`** (2)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | em-dash-short-copy | المكتبة كاملة — كل المستويات والأنظمة | المكتبة كاملة: كل المستويات والأنظمة |
| 2 | ar | em-dash-short-copy | `نظام غذائي ${lv} سعرة — ${sys.nameAr}` | `نظام غذائي ${lv} سعرة: ${sys.nameAr}` |

**`src/app/(ar)/ar/diet-plan/page.tsx`** (9)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | em-dash-short-copy | balanced: "نقطة بداية متوازنة — توزيع | balanced: "نقطة بداية متوازنة: توزيع |
| 2 | ar | em-dash-short-copy | "high-protein": "مصمم لخسارة الدهون وبناء العضلات — 45/35/20 | "high-protein": "مصمم لخسارة الدهون وبناء العضلات: 45/35/20 |
| 3 | ar | em-dash-short-copy | keto: "دهون عالية وكربوهيدرات شبه معدومة — 25/5/70." | keto: "دهون عالية وكربوهيدرات شبه معدومة: 25/5/70." |
| 4 | ar | em-dash-short-copy | vegetarian: "بقول وحبوب وألبان وبيض — 25/50/25 | vegetarian: "بقول وحبوب وألبان وبيض: 25/50/25 |
| 5 | ar | negation-list | والدجاج والعدس والزبادي، لا مساحيق ولا أطعمة لا تجدها في سوقك. | والدجاج والعدس والزبادي. لا شيء في القائمة مسحوق، وكل مكون تجده في سوقك. |
| 6 | ar | manual | فمستوى 1500 سعرة لشخص يحرق 2400 غير مناسب تمامًا | فخطة 1500 سعرة تناسب من يحرق 2400 بشكل مختلف جدًا عن |
| 7 | ar | manual |             لشخص يحرق 1800. ثم اختر |             من يحرق 1800. ثم اختر |
| 8 | ar | dialect-strong | المكتبة — كارت لكل نظام وأسفله اختيارات السعرات | المكتبة: بطاقة لكل نظام وأسفله اختيارات السعرات |
| 9 | ar | em-dash-short-copy | كل خطة باسمها — القائمة الكاملة | كل خطة باسمها: القائمة الكاملة |

**`src/app/(en)/affiliate-store/[category]/[slug]/page.tsx`** (1)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | en | em-dash-short-copy | We never guess a price — open Amazon for the live one. | We never guess a price; open Amazon for the live one. |

**`src/app/(en)/ai-meal-planner/page.tsx`** (14)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | em-dash-short-copy | ولّد خطة يوم كاملة بالغرامات والسعرات في ثوانٍ — الحاسبات والمخطط اليدوي مجانيان دائمًا. | ولّد خطة يوم كاملة بالغرامات والسعرات في ثوانٍ. الحاسبات والمخطط اليدوي مجانيان دائمًا. |
| 2 | en | em-dash-short-copy | Generate a complete day plan in grams and calories in seconds — the calculators and the manual planner stay free. | Generate a complete day plan in grams and calories in seconds. The calculators and the manual planner stay free. |
| 3 | ar | manual | حصة الدورة: ${quota.remaining} متبقٍ من ${quota.limit} | حصة الدورة: ${quota.remaining} من ${quota.limit} متبقية |
| 4 | ar | em-dash-short-copy | مثال لمخرج توليد حقيقي — قبل أن تضغط | مثال لمخرج توليد حقيقي قبل أن تضغط |
| 5 | ar | em-dash-short-copy | احفظ خطتك في حساب — مجانًا | احفظ خطتك في حساب مجاني |
| 6 | en | empty-intensifier | What does AI generation actually add? | What does AI generation add? |
| 7 | ar | manual | ماذا يحسّنه التوليد بالذكاء الاصطناعي؟ | ماذا يضيف التوليد بالذكاء الاصطناعي؟ |
| 8 | ar | manual | فإن خرجت عن الشكل تُرفض لا تُعرض. | فإن خرجت عن الشكل تُرفض لا تُعرض. التوليد ميزة للمشتركين (بريميوم وأعلى). |
| 9 | ar | em-dash-short-copy | حدود الاستخدام — وبقية المسارات | حدود الاستخدام وبقية المسارات |
| 10 | en | em-dash-short-copy | The usage limits — and the rest of the paths | The usage limits and the rest of the paths |
| 11 | ar | em-dash-short-copy | أربعة مسارات للتخطيط — أيها يناسبك؟ | أربعة مسارات للتخطيط: أيها يناسبك؟ |
| 12 | en | em-dash-short-copy | Four ways to plan — which fits you? | Four ways to plan: which fits you? |
| 13 | ar | negation-list | تصفح فوري بالغرامات لكل مستويات السعرات والأنظمة الأربعة — بلا توليد ولا انتظار. | تصفح فوري بالغرامات لكل مستويات السعرات والأنظمة الأربعة. |
| 14 | en | negation-list | Instant browsing in grams across every calorie level and all four systems — no generation, no waiting. | Instant browsing in grams across every calorie level and all four systems. |

**`src/app/(en)/ai-workout-planner/page.tsx`** (19)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | em-dash-short-copy | ولّد نظامًا تدريبيًا أسبوعيًا متوازنًا في ثوانٍ — المكتبة والبرامج الجاهزة مجانية دائمًا. | ولّد نظامًا تدريبيًا أسبوعيًا متوازنًا في ثوانٍ. المكتبة والبرامج الجاهزة مجانية دائمًا. |
| 2 | en | em-dash-short-copy | Generate a balanced weekly split in seconds — the exercise library and ready-made programs stay free. | Generate a balanced weekly split in seconds. The exercise library and ready-made programs stay free. |
| 3 | ar | manual | حصة الدورة: ${quota.remaining} متبقٍ من ${quota.limit} | حصة الدورة: ${quota.remaining} من ${quota.limit} متبقية |
| 4 | ar | em-dash-short-copy | مثال لمخرج توليد حقيقي — قبل أن تضغط | مثال لمخرج توليد حقيقي قبل أن تضغط |
| 5 | ar | em-dash-short-copy | اليوم الأول — صدر وترايسبس | اليوم الأول: صدر وترايسبس |
| 6 | en | em-dash-short-copy | Day 1 — chest & triceps | Day 1: chest & triceps |
| 7 | ar | em-dash-short-copy | اليوم الثاني — ظهر وبايسبس | اليوم الثاني: ظهر وبايسبس |
| 8 | en | em-dash-short-copy | Day 2 — back & biceps | Day 2: back & biceps |
| 9 | ar | em-dash-short-copy | اليوم الثالث — أرجل | اليوم الثالث: أرجل |
| 10 | en | em-dash-short-copy | Day 3 — legs | Day 3: legs |
| 11 | ar | em-dash-short-copy | اليوم الرابع — كتف وبطن | اليوم الرابع: كتف وبطن |
| 12 | en | em-dash-short-copy | Day 4 — shoulders & core | Day 4: shoulders & core |
| 13 | ar | em-dash-short-copy | احفظ نظامك في حساب — مجانًا | احفظ نظامك في حساب مجاني |
| 14 | en | empty-intensifier | What does AI generation actually add? | What does AI generation add? |
| 15 | ar | manual | ماذا يحسّنه التوليد بالذكاء الاصطناعي؟ | ماذا يضيف التوليد بالذكاء الاصطناعي؟ |
| 16 | ar | em-dash-short-copy | حدود الاستخدام — وبقية المسارات | حدود الاستخدام وبقية المسارات |
| 17 | en | em-dash-short-copy | The usage limits — and the rest of the paths | The usage limits and the rest of the paths |
| 18 | en | em-dash-short-copy | How many generations do I get — and what happens when the quota runs out? | How many generations do I get, and what happens when the quota runs out? |
| 19 | en | manual | A free account saves every plan you receive and reaches it from any device. | A free account saves every plan you receive and lets you reach it from any device. |

**`src/app/(en)/coaching/page.tsx`** (12)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | em-dash-short-copy | titleAr: "EVO — مدربك الذكي على مدار الساعة" | titleAr: "EVO: مدربك الذكي على مدار الساعة" |
| 2 | en | em-dash-short-copy | titleEn: "EVO — Your AI Assistant 24/7" | titleEn: "EVO: Your AI Assistant 24/7" |
| 3 | both | cap-vocabulary | {isAr ? "رحلتك في 4 خطوات." : "Your journey in 4 steps."} | {isAr ? "البداية في 4 خطوات." : "Getting started in 4 steps."} |
| 4 | ar | em-dash-short-copy | desc: isAr ? "في ثوانٍ — بالبريد الإلكتروني أو عبر Google." | desc: isAr ? "في ثوانٍ. بالبريد الإلكتروني أو عبر Google." |
| 5 | ar | negation-list | "ترسل وزنك وقياساتك وما تودّ ملاحظته في دقائق — بلا تقارير طويلة ولا جلسات." | "ترسل وزنك وقياساتك وما تودّ ملاحظته في دقائق، وهذه هي المتابعة كلها." |
| 6 | en | negation-list | "You send your weight, measurements, and any notes in minutes — no reports, no sessions." | "You send your weight, measurements, and any notes in minutes, and that is the whole check-in." |
| 7 | ar | manual | {isAr ? "كل ما تحتاجه في منصة واحدة." : "Every tool you need."} | {isAr ? "كل أداة تحتاجها." : "Every tool you need."} |
| 8 | ar | em-dash-short-copy | — وأضف مدربًا بشريًا حين تكون جاهزًا. | وأضف مدربًا بشريًا حين تكون جاهزًا. |
| 9 | en | em-dash-short-copy | — and add a human coach whenever you are ready. | and add a human coach whenever you are ready. |
| 10 | ar | em-dash-short-copy | "مدرب خاص يبني خططك ويتابعك أسبوعيًا — ومعه EVO بلا حدود. $39.99/شهر." | "مدرب خاص يبني خططك ويتابعك أسبوعيًا، ومعه EVO بلا حدود. $39.99/شهر." |
| 11 | en | em-dash-short-copy | "A personal coach builds your plans and checks in weekly — with unlimited EVO. $39.99/mo." | "A personal coach builds your plans and checks in weekly, with unlimited EVO. $39.99/mo." |
| 12 | en | manual | make income by referring your friends through the Affiliate Program (20%) | earn income by referring your friends through the Affiliate Program (20%) |

**`src/app/(en)/compare/page.tsx`** (2)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | en | em-dash-short-copy | Honest, feature-by-feature comparisons — pricing, content depth, | Honest, feature-by-feature comparisons: pricing, content depth, |
| 2 | en | em-dash-short-copy | Food vs Food — head-to-head comparisons | Food vs Food: head-to-head comparisons |

**`src/app/(en)/data-credits/page.tsx`** (3)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | en | em-dash-short-copy | Food database methodology — the curated library's own sources and conventions | Food database methodology: the curated library's own sources and conventions |
| 2 | en | em-dash-short-copy | Food database — browse the curated library | Food database: browse the curated library |
| 3 | en | em-dash-short-copy | Memberships — tier limits and features | Memberships: tier limits and features |

**`src/app/(en)/diet-plan/page.tsx`** (10)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | en | em-dash-short-copy | balanced: "A balanced starting point — a 30/40/30 | balanced: "A balanced starting point: a 30/40/30 |
| 2 | en | em-dash-short-copy | "high-protein": "Built for fat loss and muscle building — 45/35/20 | "high-protein": "Built for fat loss and muscle building: 45/35/20 |
| 3 | en | em-dash-short-copy | keto: "High fat, near-zero carbs — 25/5/70." | keto: "High fat, near-zero carbs: 25/5/70." |
| 4 | en | em-dash-short-copy | vegetarian: "Legumes, grains, dairy, and eggs — 25/50/25 | vegetarian: "Legumes, grains, dairy, and eggs: 25/50/25 |
| 5 | en | em-dash-short-copy |           Diet Plan Library — Ready-Made Plans by Calories  |           Diet Plan Library: Ready-Made Plans by Calories  |
| 6 | en | empty-intensifier | into an actual day of food: | into a real day of food: |
| 7 | en | negation-list | lentils and yogurt — no powders, no ingredients your local market | lentils and yogurt. Nothing on the list is a powder, and every ingredient is |
| 8 | en | negation-list |             does not stock.  |             sold in your local market.  |
| 9 | en | em-dash-short-copy | The library — one card per system, calorie options below | The library: one card per system, calorie options below |
| 10 | en | em-dash-short-copy | Every plan by name — the full 24 | Every plan by name: the full 24 |

**`src/app/(en)/evo/page.tsx`** (14)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | en | contrast-reveal | descEn: "With an active subscription, plans EVO builds for you can be saved to your account as full plans in your plans dashboard — not just | descEn: "With an active subscription, plans EVO builds for you can be saved to your account as full plans in your plans dashboard." |
| 2 | ar | contrast-reveal | descAr: "مع اشتراك فعّال يمكنك حفظ الخطة التي يبنيها EVO لك في حسابك كخطة كاملة في لوحة خططك — لا مجرد نص في محادثة." | descAr: "مع اشتراك فعّال يمكنك حفظ الخطة التي يبنيها EVO لك في حسابك كخطة كاملة في لوحة خططك." |
| 3 | en | contrast-reveal | so your plans evolve with real behavior, not static templates." | so your plans evolve with real behavior." |
| 4 | ar | contrast-reveal | فتتطور خططك مع سلوك حقيقي لا قوالب ثابتة." | فتتطور خططك مع سلوك حقيقي." |
| 5 | en | em-dash-short-copy | titleEn: "Available to Everyone — Free" | titleEn: "Free for Everyone" |
| 6 | ar | em-dash-short-copy | titleAr: "متاح للجميع — مجانًا" | titleAr: "متاح للجميع مجانًا" |
| 7 | en | contrast-reveal | : "An intelligent performance engine — not just a chatbot." | : "An intelligent performance engine that answers from your own data." |
| 8 | ar | contrast-reveal | ? "محرك أداء ذكي — ليس مجرد روبوت محادثة." | ? "محرك أداء ذكي يجيب بناءً على بياناتك." |
| 9 | en | contrast-reveal | Not just a chatbot that answers your questions — EVO analyzes your data, understands your body, | EVO analyzes your data, understands your body, |
| 10 | ar | contrast-reveal | بشكل أسرع وأذكى. ليس مجرد روبوت محادثة يجيب على أسئلتك — بل يحلّل EVO بياناتك، | بشكل أسرع وأذكى. يحلّل EVO بياناتك، |
| 11 | en | manual | descEn: "Compare tiers and limits transparently." | descEn: "Compare tiers and limits." |
| 12 | ar | manual | descAr: "قارن الباقات وحدود الاستخدام بشفافية." | descAr: "قارن الباقات وحدود الاستخدام." |
| 13 | en | contrast-reveal | "An intelligent performance engine, not just a chatbot — available to everyone" | "An intelligent performance engine — available to everyone" |
| 14 | ar | contrast-reveal | "محرك أداء ذكي ليس مجرد روبوت محادثة — متاح للجميع" | "محرك أداء ذكي — متاح للجميع" |

**`src/app/(en)/for-coaches/content.ts`** (3)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | manual | وأدوات التحرير التحريرية (إعادة توليد صنف غذائي أو يوم كامل) | وأدوات التحرير الخاصة بالفريق (إعادة توليد صنف غذائي أو يوم كامل) |
| 2 | ar | latin-in-ar | في عضوية Premium أو Pro والحصول على مميزات المنصة كاملة | في عضوية بريميوم أو برو والحصول على مميزات المنصة كاملة |
| 3 | en | cap-vocabulary | and unlock everything: unlimited EVO chat | and get every feature: unlimited EVO chat |

**`src/app/(en)/for-coaches/page.tsx`** (17)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | en | em-dash-short-copy | {"Train your clients at your prices — " | {"Train your clients at your prices, " |
| 2 | ar | manual | "تفعيل فوري بلا انتظار • بلا بطاقة ائتمان • عملاؤك على المنصة عملاؤك أنت" | "تفعيل فوري • بلا بطاقة ائتمان • عملاؤك على المنصة عملاؤك أنت" |
| 3 | ar | em-dash-short-copy | "من ما تحصّله تبقى لك — بلا عمولة، ورسم منصة ثابت لكل عميل نشط" | "من ما تحصّله تبقى لك: بلا عمولة، ورسم منصة ثابت لكل عميل نشط" |
| 4 | en | em-dash-short-copy | "of what you charge stays yours — 0% revenue commission, fixed platform fee per active client" | "of what you charge stays yours: 0% revenue commission, fixed platform fee per active client" |
| 5 | both | em-dash-short-copy | {isAr ? "سعر عميلك... قرارك وحدك" : "Your client's price — your call alone"} | {isAr ? "سعر عميلك: قرارك وحدك" : "Your client's price: your call alone"} |
| 6 | ar | dialect-strong | "كاش أو فودافون كاش أو InstaPay أو PayPal — العميل يدفع لك مباشرة | "نقدًا أو فودافون كاش أو InstaPay أو PayPal — العميل يدفع لك مباشرة |
| 7 | both | em-dash-short-copy | {isAr ? "عملاؤك أنت... وصلاحياتك معهم" : "Your clients — and your authority over them"} | {isAr ? "عملاؤك أنت، وصلاحياتك معهم" : "Your clients, and your authority over them"} |
| 8 | both | em-dash-short-copy | {isAr ? "خطط الذكاء الاصطناعي — حصة شهرية موحدة" : "AI plans — one unified monthly quota"} | {isAr ? "خطط الذكاء الاصطناعي: حصة شهرية موحدة" : "AI plans: one unified monthly quota"} |
| 9 | ar | manual | وأدوات التحرير التحريرية (إعادة توليد صنف غذائي أو يوم كامل) | وأدوات التحرير الخاصة بالفريق (إعادة توليد صنف غذائي أو يوم كامل) |
| 10 | ar | latin-in-ar | في عضوية Premium أو Pro والحصول على كل مميزات الموقع لنفسك | في عضوية بريميوم أو برو والحصول على كل مميزات الموقع لنفسك |
| 11 | en | cap-vocabulary | and unlock the full site for yourself: | and get every site feature for yourself: |
| 12 | ar | negation-list | ? "دقيقة واحدة وتفعيل فوري — بلا انتظار مراجعة ولا أوراق." | ? "دقيقة واحدة وتفعيل فوري: يصبح حسابك جاهزًا بمجرد إرسال النموذج." |
| 13 | en | negation-list | : "One minute, instant activation — no review queue, no paperwork.", | : "One minute, instant activation: your account is live as soon as you submit the form.", |
| 14 | en | empty-intensifier | : "Generate plans with AI or upload your own — both work, always.", | : "Generate plans with AI or upload your own; both are available.", |
| 15 | en | empty-intensifier | until it fits your client perfectly. | until it fits your client. |
| 16 | ar | dialect-strong | ? "شاركه هذه الصفحة — عمل كامل بأسعاره وفلوسه في يده." | ? "شاركه هذه الصفحة: عمل كامل بأسعاره وأمواله في يده." |
| 17 | en | em-dash-short-copy | : "Send him this page — a full business at his own prices, in his own hands."} | : "Send him this page: a full business at his own prices, in his own hands."} |

**`src/app/(en)/for-coaches/register/page.tsx`** (4)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | both | em-dash-short-copy | {isAr ? "تسجيل المدربين — تفعيل فوري" : "Coach registration — instant activation"} | {isAr ? "تسجيل المدربين: تفعيل فوري" : "Coach registration: instant activation"} |
| 2 | both | exclamation | {isAr ? "تم إنشاء حسابك!" : "Your account is ready!"} | {isAr ? "تم إنشاء حسابك." : "Your account is ready."} |
| 3 | ar | dialect-strong | "رقم الموبايل (اختياري)" | "رقم الهاتف (اختياري)" |
| 4 | ar | dialect-weak | "ارجع لصفحة مميزات المدربين" | "ارجع إلى صفحة مميزات المدربين" |

**`src/app/(en)/memberships/page.tsx`** (5)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | manual | وبرو لتكييفها أسبوعيًا، والتدريب الأونلاين | وبرو لتكييفها وتحسينها، والتدريب الأونلاين |
| 2 | ar | em-dash-short-copy | fitAr: "تتدرب بجدية وتريد خطة تتكيف معك شهريًا — بلا إعلانات" | fitAr: "تتدرب بجدية وتريد خطة تتكيف معك شهريًا، بلا إعلانات" |
| 3 | ar | negation-list | استخدامك. لا تجديد تلقائي ولا عقود." | استخدامك. الاشتراكات لا تتجدد تلقائيًا وليست مرتبطة بعقد." |
| 4 | en | negation-list | grows. No auto-renewal, no contracts."} | grows. Subscriptions never renew automatically, and there is no contract."} |
| 5 | en | manual | make income by referring your friends through the Affiliate Program (20%) | earn income by referring your friends through the Affiliate Program (20%) |

**`src/app/(en)/programs/[slug]/ProgramDetailClient.tsx`** (11)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | em-dash-short-copy | إلى مخطط التمارين — دون مغادرة الصفحة" | إلى مخطط التمارين دون مغادرة الصفحة" |
| 2 | en | em-dash-short-copy | to the workout planner — without leaving the page" | to the workout planner without leaving the page" |
| 3 | ar | em-dash-short-copy | "ستبقى في الصفحة — راجع الخطة من الرابط بعد الإضافة وعدّل ما تشاء." | "ستبقى في الصفحة. راجع الخطة من الرابط بعد الإضافة وعدّل ما تشاء." |
| 4 | en | em-dash-short-copy | "You'll stay on this page — review the plan from the link after adding, then adjust as you like."} | "You'll stay on this page. Review the plan from the link after adding, then adjust as you like."} |
| 5 | en | em-dash-short-copy | "How this program works — and how to progress" | "How this program works, and how to progress" |
| 6 | ar | em-dash-short-copy | "لمن هذا البرنامج — ولمن ليس" | "لمن هذا البرنامج، ولمن ليس" |
| 7 | en | em-dash-short-copy | "Who this program is for — and who it is not" | "Who this program is for, and who it is not" |
| 8 | ar | em-dash-short-copy | "يوم راحة — استرح أو امشي" | "يوم راحة: استرح أو امشي" |
| 9 | en | em-dash-short-copy | "Rest day — relax or walk" | "Rest day: relax or walk" |
| 10 | ar | em-dash-short-copy | "احصل على قسط من الراحة — جسدك يحتاجها للتعافي" | "احصل على قسط من الراحة: جسدك يحتاجها للتعافي" |
| 11 | en | em-dash-short-copy | "Take a rest — your body needs it to recover" | "Take a rest: your body needs it to recover" |

**`src/app/(en)/programs/page.tsx`** (3)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | en | em-dash-short-copy | for all levels and goals — home, gym, or minimal equipment."} | for all levels and goals: home, gym, or minimal equipment."} |
| 2 | ar | em-dash-short-copy | "ابدأ أيًا منها في خطة تمرينك — افتح مخطط التمارين" | "ابدأ أيًا منها في خطة تمرينك: افتح مخطط التمارين" |
| 3 | en | em-dash-short-copy | "Start any of them in your own plan — open the Workout Planner" | "Start any of them in your own plan: open the Workout Planner" |

**`src/app/(en)/tools/calorie-calculator/page.tsx`** (2)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | manual | خامل (بدون رياضة) | خامل (رياضة قليلة أو معدومة) |
| 2 | ar | manual | من فضلك أدخل عمرًا ووزنًا وطولًا صحيحة (أكبر من صفر). | من فضلك أدخل العمر والوزن والطول بقيم صحيحة (أكبر من صفر). |

**`src/app/(en)/tools/page.tsx`** (2)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | em-dash-short-copy | أدوات لياقة وتغذية مجانية — جرّبها فورًا. | أدوات لياقة وتغذية مجانية يمكنك تجربتها فورًا. |
| 2 | en | em-dash-short-copy | Free fitness and nutrition tools — free to try. | Free fitness and nutrition tools you can try right away. |

**`src/app/(en)/tools/water-tracker/page.tsx`** (3)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | em-dash-short-copy | حدّد هدفك اليومي وسجّل أكوابك — يُحفظ سجلك محليًا على جهازك. | حدّد هدفك اليومي وسجّل أكوابك. يُحفظ سجلك محليًا على جهازك. |
| 2 | ar | exclamation | بلغت هدفك اليوم! | بلغت هدفك اليوم |
| 3 | en | exclamation | Goal reached today! 🎉 | Goal reached today |

**`src/app/(en)/workout-planner/page.tsx`** (9)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | em-dash-short-copy | يوم 1 — دفع (… يوم 7 — راحة) | يوم 1: دفع (… يوم 7: راحة) |
| 2 | en | em-dash-short-copy | Day 1 — Push (… Day 7 — Rest) | Day 1: Push (… Day 7: Rest) |
| 3 | ar | em-dash-short-copy | وحدّد المجموعات والتكرارات بنفسك — ثم احفظ الخطة وراجعها في ملفك. | وحدّد المجموعات والتكرارات بنفسك. ثم احفظ الخطة وراجعها في ملفك. |
| 4 | en | em-dash-short-copy | set your own sets and reps — then save the plan and review it in your profile. | set your own sets and reps. Then save the plan and review it in your profile. |
| 5 | en | manual | Add your exercises from the sources | Add exercises from the library, the programs, or the muscle pages |
| 6 | ar | manual | أضِف تمارينك من المصادر | أضِف تمارينك من المكتبة أو البرامج أو صفحات العضلات |
| 7 | ar | manual | المكتبة لا توصف وصفة؛ عدّل المجموعات والتكرارات لكل تمرين | المكتبة لا تفرض جرعات؛ عدّل المجموعات والتكرارات لكل تمرين |
| 8 | ar | manual | (المكتبة لا توصف وصفة) | (المكتبة لا تفرض جرعات) |
| 9 | en | manual | Adds start at 3×8-12 as a starting point — the library documents no prescription | New additions start at 3×8-12 — the library documents no prescription |

**`src/app/(en)/workout-tracker/content.ts`** (2)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | en | cap-vocabulary | and unlocks limited EVO AI coach access (10 messages/day) | and includes limited EVO AI coach access (10 messages/day) |
| 2 | ar | cap-vocabulary | ويفتح وصولًا محدودًا لمدرب EVO الذكي | ويتيح وصولًا محدودًا لمدرب EVO الذكي |

**`src/app/(en)/workout-tracker/page.tsx`** (2)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | manual | ربع ساعة تخطيط وتسجيل أسبوعي واحد يفصلانك عن رؤية تقدّمك الحقيقي | جلسة تخطيط واحدة وتسجيل أسبوعي واحد يفصلانك عن رؤية تقدّمك الحقيقي |
| 2 | ar | self-answered-question | والجانب الغذائي؟ | الجانب الغذائي |

**`src/app/api/admin/external-plans/route.ts`** (5)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | manual | نوع الخطة لازم يكون workout أو meal | يجب أن يكون نوع الخطة workout أو meal |
| 2 | ar | manual | (من حرفين لحد 200 حرف) | (من حرفين إلى 200 حرف) |
| 3 | ar | manual | نوع الخطة لازم يكون workout أو meal | يجب أن يكون نوع الخطة workout أو meal |
| 4 | ar | manual | (من حرفين لحد 200 حرف) | (من حرفين إلى 200 حرف) |
| 5 | ar | manual | نوع الخطة لازم يكون workout أو meal | يجب أن يكون نوع الخطة workout أو meal |

**`src/app/api/admin/staff/route.ts`** (4)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | manual | هذا الإيميل أدمن بالفعل | هذا البريد الإلكتروني مسجل لأدمن بالفعل |
| 2 | ar | manual | هذا الإيميل مدرب بالفعل | هذا البريد الإلكتروني مسجل لمدرب بالفعل |
| 3 | ar | manual | هذا الإيميل مسجل في نظام الدخول | هذا البريد الإلكتروني مسجل في نظام الدخول |
| 4 | ar | manual | عليه ${count} عميل | لديه ${count} عميل |

**`src/app/api/admin/wallets/adjust/route.ts`** (4)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | manual | المبلغ لازم رقم غير صفر | يجب أن يكون المبلغ رقمًا غير صفري |
| 2 | ar | manual | اكتب سبب التعديل — الحساب لازم يفضل مفهوم | اكتب سبب التعديل — يجب أن يبقى الحساب مفهومًا |
| 3 | ar | manual | المبلغ لازم رقم غير صفر | يجب أن يكون المبلغ رقمًا غير صفري |
| 4 | ar | manual | اكتب سبب التعديل — الحساب لازم يفضل مفهوم | اكتب سبب التعديل — يجب أن يبقى الحساب مفهومًا |

**`src/app/api/coach/clients/invite/route.ts`** (2)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | manual | هذا الإيميل عميل مسجل بالفعل | هذا البريد الإلكتروني يخص عميلًا مسجلًا بالفعل |
| 2 | ar | manual | هذا الإيميل من فريق العمل بالفعل | هذا البريد الإلكتروني يخص فريق العمل بالفعل |

**`src/app/api/coach/register/route.ts`** (2)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | manual | كلمة السر لازم تكون 8 حروف أو أكتر | يجب أن تكون كلمة المرور 8 أحرف أو أكثر |
| 2 | ar | manual | كلمة السر لازم تكون 8 حروف أو أكتر | يجب أن تكون كلمة المرور 8 أحرف أو أكثر |

**`src/components/EvoFloatingWidget.tsx`** (2)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | manual | "اكتب سؤالك..." | "اكتب سؤالك…" |
| 2 | en | manual | "Type your question..." | "Type your question…" |

**`src/components/LeadCaptureCard.tsx`** (1)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | exclamation | تم الإرسال! | تم الإرسال |

**`src/components/NewsletterForm.tsx`** (1)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | exclamation | تم الاشتراك بنجاح! | تم الاشتراك بنجاح |

**`src/components/PageBottomPromo.tsx`** (2)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | en | marketing-phrase | "Ready to level up?" | "Ready for a membership?" |
| 2 | ar | marketing-phrase | "هل أنت مستعد للانتقال إلى مستوى أعلى؟" | "هل أنت مستعد للعضوية؟" |

**`src/components/SiteHeader.tsx`** (1)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | manual | labelAr: "أفيليت المدربين" | labelAr: "أفلييت المدربين" |

**`src/components/admin/AdminShell.tsx`** (1)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | manual | لوحة الأدمن 2.0 | لوحة الإدارة 2.0 |

**`src/components/affiliate-store/AffiliateStoreProductCard.tsx`** (1)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | en | em-dash-short-copy | No products here yet — new picks appear as soon as they are saved. | No products here yet; new picks appear as soon as they are saved. |

**`src/components/coach/CoachLandingContent.tsx`** (4)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | en | cap-vocabulary | Start your journey with  | Start training with  |
| 2 | ar | em-dash-short-copy | لنتائج عملائه — النتائج تختلف من شخص لآخر. | لنتائج عملائه. النتائج تختلف من شخص لآخر. |
| 3 | en | em-dash-short-copy | results — results vary from person to person. | results. Results vary from person to person. |
| 4 | ar | manual | في انتظار موافقة الأدمن والصفحة | في انتظار موافقة الإدارة والصفحة |

**`src/components/diet-plan/DietPlanDayActions.tsx`** (2)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | negation-list | إلى مخطط الوجبات — دون مغادرة الصفحة ودون فقدان ما بنيته سابقًا — ثم عدّل الكميات كما تشاء. | إلى مخطط الوجبات. تبقى في هذه الصفحة ويبقى ما بنيته سابقًا، ثم عدّل الكميات كما تشاء. |
| 2 | en | negation-list | meal planner — without leaving the page and without losing anything you already built — then adjust | meal planner. You stay on this page and keep everything you already built, then adjust |

**`src/components/views/AdminAssignmentsView.tsx`** (5)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | manual | أضف أول مدرب من فوق. | أضف أول مدرب من الأعلى. |
| 2 | ar | manual | باقة ٣ شهور | باقة ٣ أشهر |
| 3 | ar | manual | الإجمالي بيتحدث تلقائيًا | يُحدَّث الإجمالي تلقائيًا |
| 4 | ar | manual | بعد تحصيل المبلغ بره الموقع | بعد تحصيل المبلغ خارج الموقع |
| 5 | ar | manual | عميل جابه المدرب ${c.coachName} | أحضره المدرب ${c.coachName} |

**`src/components/views/AdminCoachPagesView.tsx`** (5)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | manual | تم الرفض — السبب هيوصله المدرب في محرر صفحته | تم الرفض — سيرى المدرب السبب في محرر صفحته |
| 2 | ar | manual | هيوصله في جرس إشعاراته | سيصل إليه في جرس إشعاراته |
| 3 | en | manual | Send the complete-your-page bell | Send the «Complete your page» reminder |
| 4 | ar | manual | المدرب هيشوفه في محرر صفحته | سيراه المدرب في محرر صفحته |
| 5 | ar | manual | الموافقة بتنشر المحتوى للعامة فورًا، والرفض بيخفي الصفحة لحد ما المدرب يعدّل — وكل تعديل جديد بيرجع الصفحة للانتظار تلقائيًا. | الموافقة تنشر المحتوى للعامة فورًا، والرفض يخفي الصفحة حتى يعدّل المدرب — وكل تعديل جديد يعيد الصفحة إلى الانتظار تلقائيًا. |

**`src/components/views/AdminCoachSupportView.tsx`** (3)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | manual | رسايل المدربين عن المنصة | رسائل المدربين عن المنصة |
| 2 | ar | manual | — ردك بيوصلكم إشعار فوري للطرفين. | — ردك يرسل إشعارًا فوريًا للطرفين. |
| 3 | ar | manual | لا توجد رسايل بعد | لا توجد رسائل بعد |

**`src/components/views/AdminEvoAnalyticsView.tsx`** (4)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | latin-in-ar | نسبة إصابة الكاش | نسبة إصابة ذاكرة التخزين المؤقت |
| 2 | ar | latin-in-ar |  رد من الكاش |  رد من ذاكرة التخزين المؤقت |
| 3 | ar | latin-in-ar | أكثر الأسئلة تكرارًا (الكاش) | أكثر الأسئلة تكرارًا (ذاكرة التخزين المؤقت) |
| 4 | ar | manual | الكاش فاضي بعد — بيتعبأ تلقائيًا من الأسئلة الشائعة. | لا تزال ذاكرة التخزين المؤقت فارغة — تُملأ تلقائيًا من الأسئلة الشائعة. |

**`src/components/views/AdminExternalPlansView.tsx`** (2)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | manual | هتتولد نسخة جديدة بنفس المواصفات وتستبدل الحالية — موافق؟ | ستتولد نسخة جديدة بنفس المواصفات وتحل محل الحالية — المتابعة؟ |
| 2 | ar | manual | — موافق؟ | — المتابعة؟ |

**`src/components/views/AdminLeadsView.tsx`** (4)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | manual | حذف هذا الـ lead؟ | حذف هذا الـ Lead؟ |
| 2 | ar | manual | اتم التواصل | تم التواصل |
| 3 | ar | latin-in-ar | بحث بالإيميل/الواتساب/النتيجة... | بحث بالبريد الإلكتروني/واتساب/النتيجة... |
| 4 | ar | manual | لا توجد leads بعد | لا توجد Leads بعد |

**`src/components/views/AdminPaymentsView.tsx`** (6)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | manual | عكس عمولات الأفيليت المرتبطة | عكس عمولات الأفلييت المرتبطة |
| 2 | ar | manual | عمولة أفيليت | عمولة أفلييت |
| 3 | ar | manual | مراجعتها للأدمن فقط | مراجعتها للإدارة فقط |
| 4 | ar | manual | بتنصرف من محفظة المدرب ومش ظاهرة هنا. | تُصرف من محفظة المدرب ولا تظهر هنا. |
| 5 | ar | manual | الموافقة بتوقف الاشتراك فورًا + بتلغي عمولات الأفيليت المرتبطة بالدفع (فترة أمان السحب 7 أيام بتحميك من الصرف قبلها). التحويل الفعلي للفلوس  | الموافقة توقف الاشتراك فورًا + تلغي عمولات الأفلييت المرتبطة بالدفع (فترة أمان السحب 7 أيام تحميك من الصرف قبلها). التحويل الفعلي للأموال يد |
| 6 | ar | manual | ملاحظة الأدمن:  | ملاحظة الإدارة:  |

**`src/components/views/AdminReferralsView.tsx`** (4)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | manual | مراجعة الاحالات وطلبات الصرف | مراجعة الإحالات وطلبات الصرف |
| 2 | ar | manual | إجمالي الاحالات | إجمالي الإحالات |
| 3 | ar | manual | مدربين مدعوين | مدربون مدعوون |
| 4 | ar | manual | المدرب اللي سجل برابط أفيليت وبيفعّل عملائه بيولد 20% عمولة للي دعاه من كل تفعيل | المدرب الذي سجّل برابط أفلييت وفعّل عملائه يولّد عمولة 20% لمَن دعاه من كل تفعيل |

**`src/components/views/AdminSavedResultsView.tsx`** (2)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | manual | كل نتائج الأدوات اللي حفظها المستخدمين | كل نتائج الأدوات التي حفظها المستخدمون |
| 2 | ar | latin-in-ar | بحث بالاسم أو الإيميل... | بحث بالاسم أو البريد الإلكتروني... |

**`src/components/views/AdminSiteContentView.tsx`** (1)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | en | negation-list | within ~5 minutes, no deploy and no code. | within ~5 minutes without a deploy or code changes. |

**`src/components/views/AffiliateProgramView.tsx`** (25)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | exclamation | تم نسخ رابطك! 🎉 | تم نسخ رابطك 🎉 |
| 2 | en | exclamation | Your link is copied! 🎉 | Your link is copied 🎉 |
| 3 | en | cap-vocabulary | to unlock your promo toolkit | to access your promo toolkit |
| 4 | ar | manual | كلها جاهزة ليك بعد التسجيل — خلال دقايق. | كلها جاهزة لك بعد التسجيل — خلال دقائق. |
| 5 | ar | em-dash-short-copy | وتقدّم حقيقي — واكسب عمولة | وتقدّم حقيقي، واكسب عمولة |
| 6 | ar | em-dash-short-copy | بمنصة تثق بها — ونتولّى الباقي. | بمنصة تثق بها. ونتولّى الباقي. |
| 7 | ar | em-dash-short-copy | وكل تحديثاتها — لا يتوجب | وكل تحديثاتها. لا يتوجب |
| 8 | ar | negation-list | كل المنتجات رقمية — لا شحن ولا مخازن ولا مرتجعات مادية. | كل المنتجات رقمية، فلا تتعامل مع شحن أو تخزين أو مرتجعات مادية. |
| 9 | ar | em-dash-short-copy | والاشتراكات — مهمتك أن تشارك | والاشتراكات. مهمتك أن تشارك |
| 10 | ar | em-dash-short-copy | والعميل — وأنت تربح | والعميل. وأنت تربح |
| 11 | ar | em-dash-short-copy | دخل محددة — الأرباح تعتمد | دخل محددة. الأرباح تعتمد |
| 12 | ar | em-dash-short-copy | — وأي ممارسات سبام | . وأي ممارسات سبام |
| 13 | ar | em-dash-short-copy | (الشركاء) — وتستخدم | (الشركاء)، وتستخدم |
| 14 | ar | em-dash-short-copy | مستقبلًا — لا توجد قاعدة | مستقبلًا. لا توجد قاعدة |
| 15 | ar | em-dash-short-copy | في لوحتك — انسخه | في لوحتك. انسخه |
| 16 | ar | em-dash-short-copy | لمدة 30 يومًا — حتى لو | لمدة 30 يومًا؛ حتى لو |
| 17 | ar | em-dash-short-copy | بإحالتك — والربط دائم | بإحالتك، والربط دائم |
| 18 | ar | em-dash-short-copy | أونلاين (39.99$) — وتظهر | أونلاين (39.99$). وتظهر |
| 19 | en | negation-list | Everything is digital. No shipping, no warehousing, no physical returns. | Everything is digital, so you never ship, store or handle a physical return. |
| 20 | en | em-dash-short-copy | — automatic renewals do not exist today. | . Automatic renewals do not exist today. |
| 21 | en | em-dash-short-copy | in your dashboard — copy it | in your dashboard. Copy it |
| 22 | en | em-dash-short-copy | on your website — whatever suits you. | on your website, whatever suits you. |
| 23 | en | em-dash-short-copy | for 30 days — even if | for 30 days; even if |
| 24 | en | em-dash-short-copy | under your referral — the bond is permanent | under your referral, and the bond is permanent |
| 25 | en | em-dash-short-copy | Coaching subscription — every commission | Coaching subscription. Every commission |

**`src/components/views/AffiliateStoreAutomationView.tsx`** (1)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | manual | انتهت مسح الربط | انتهى مسح الربط |

**`src/components/views/AffiliateStoreEditorView.tsx`** (1)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | manual | الفئة الفرعية (ورقة الرابط) | الفئة الفرعية (جزء من الرابط) |

**`src/components/views/AffiliateToolkit.tsx`** (1)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | manual | حاول مرة تانية أو تواصل مع الدعم. | حاول مرة أخرى أو تواصل مع الدعم. |

**`src/components/views/BlogAdminView.tsx`** (10)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | manual | هينشر في المدونة تلقائيًا خلال ~30-60 دقيقة، والنسخة باللغة التانية هتتولد وترتبط به في نافذتها. | سيُنشر في المدونة تلقائيًا خلال ~30-60 دقيقة، وستتولد النسخة باللغة الأخرى وترتبط به في نافذتها. |
| 2 | ar | manual | المقال اتولد واتحفظ كمسودة ✅ | تم توليد المقال وحفظه كمسودة ✅ |
| 3 | ar | manual | (يدويًا) | (فحص تجريبي أولًا) |
| 4 | ar | manual | تحتاج إصلاح. تطبّق الإصلاحات؟ | تحتاج إصلاح. تطبيق الإصلاحات الآن؟ |
| 5 | ar | manual | اكتب الموضوع أو سيبه فاضي والنظام يختار العنوان بنفسه | اكتب الموضوع أو اتركه فارغًا ليختار النظام العنوان بنفسه |
| 6 | ar | manual | عادةً 1-3 دقائق، تقدر تكمل تنقل والنتيجة هتتفتح لوحدها. | عادةً 1-3 دقائق، يمكنك متابعة التنقل وستُفتح النتيجة تلقائيًا. |
| 7 | ar | manual | المقال بيتولد في الخلفية | يتولد المقال في الخلفية |
| 8 | ar | manual | اكتب الموضوع أو سيبه فاضي والنظام يختار… | اكتب الموضوع أو اتركه فارغًا ليختار النظام… |
| 9 | ar | manual | لو سيبته فاضي، نفس نظام اختيار مواضيع المدونة الآلي هيختار عنوان جديد | إذا تركتَه فارغًا، سيختار نظام اختيار مواضيع المدونة الآلي نفسه عنوانًا جديدًا |
| 10 | ar | manual | هيولّد المقال ضمن النوع المختار تحديدًا. | سيُولَّد المقال ضمن النوع المختار تحديدًا. |

**`src/components/views/BlogEditorView.tsx`** (4)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | manual | يجب أن يكون أحرف إنجليزية | يجب أن يكون أحرفًا إنجليزية |
| 2 | ar | exclamation | تم إنشاء المقال! | تم إنشاء المقال |
| 3 | ar | manual | هل لا تناسبك؟ | ألا تناسبك؟ |
| 4 | ar | latin-in-ar | نبرة منشورات السوشيال: | نبرة منشورات وسائل التواصل الاجتماعي: |

**`src/components/views/CheckoutView.tsx`** (7)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | exclamation | تم الدفع بنجاح! تم تفعيل اشتراكك 🎉 | تم الدفع بنجاح. تم تفعيل اشتراكك 🎉 |
| 2 | en | exclamation | Payment successful! Your subscription is active 🎉 | Payment successful. Your subscription is active 🎉 |
| 3 | ar | exclamation | تم إرسال طلب الاشتراك! راجعه | تم إرسال طلب الاشتراك. راجعه |
| 4 | en | exclamation | Subscription request sent! | Subscription request sent. |
| 5 | ar | exclamation | تم الدفع بنجاح! | تم الدفع بنجاح |
| 6 | ar | exclamation | تم إرسال طلبك بنجاح! | تم إرسال طلبك بنجاح |
| 7 | en | exclamation | Request sent successfully! | Request sent successfully |

**`src/components/views/CoachAdsView.tsx`** (3)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | manual | اشتغل إعلانك — هيظهر في | تم تشغيل إعلانك — سيظهر في |
| 2 | ar | manual | وإعلانك هيظهر ككارت مميز في | وسيظهر إعلانك كبطاقة مميزة في |
| 3 | ar | manual | ويوصل الزائر لصفحتك العامة مباشرة. | ويوصل الزائر إلى صفحتك العامة مباشرة. |

**`src/components/views/CoachClientView.tsx`** (16)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | manual | (شهر 6$ — 3 شهور 16$ تُخصم | (شهر 6$ — 3 أشهر 16$ تُخصم |
| 2 | ar | exclamation | تم تنسيق الخطة وإضافتها! ( | تم تنسيق الخطة وإضافتها ( |
| 3 | en | exclamation | Plan normalized and added! ( | Plan normalized and added ( |
| 4 | ar | exclamation | تمت الموافقة على الخطة وإرسالها للعميل! | تمت الموافقة على الخطة وإرسالها للعميل |
| 5 | en | exclamation | Plan approved and sent to the client! | Plan approved and sent to the client |
| 6 | ar | manual | (شهر 6$ — 3 شهور 16$؛ | (شهر 6$ — 3 أشهر 16$؛ |
| 7 | ar | manual | لو عندك خطة مكتوبة (من PDF أو وورد)، الصقها في حقل الملاحظات واضغط الزر — هتتحوّل لجدول منظّم قابل للتعديل، والعميل هيقدر يبدّل الوجبات. | إذا كانت لديك خطة مكتوبة (من PDF أو وورد)، الصقها في حقل الملاحظات واضغط الزر — ستتحول إلى جدول منظم قابل للتعديل، وسيتمكن العميل من تبديل ا |
| 8 | ar | exclamation | تم حفظ التعديلات! | تم حفظ التعديلات |
| 9 | ar | exclamation | تم حفظ التعديلات بنجاح! | تم حفظ التعديلات بنجاح |
| 10 | en | exclamation | Changes saved successfully! | Changes saved successfully |
| 11 | ar | exclamation | تم إعادة توليد الوجبة! — | تم إعادة توليد الوجبة — |
| 12 | en | exclamation | Meal regenerated! — | Meal regenerated — |
| 13 | ar | manual | موديل ذيل — راجع العمق | نموذج ذيل — راجع العمق |
| 14 | ar | manual | بموديل ذيل | بنموذج ذيل |
| 15 | ar | manual | نوع الدايت يحدد | نوع النظام الغذائي يحدد |
| 16 | ar | latin-in-ar | ملاحظات إضافية للـ AI | ملاحظات إضافية للذكاء الاصطناعي |

**`src/components/views/CoachLandingEditor.tsx`** (4)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | manual | تعذر رفع الصورة — لو الخطأ تكرر شغّل | تعذر رفع الصورة — إذا تكرر الخطأ شغّل |
| 2 | ar | manual | لو الخطأ تكرر شغّل هجرة 0037 | إذا تكرر الخطأ شغّل هجرة 0037 |
| 3 | ar | manual | لو الخطأ تكرر شغّل هجرات | إذا تكرر الخطأ شغّل هجرات |
| 4 | ar | manual | مرفوضة — محتاجة تعديل | مرفوضة — تحتاج إلى تعديل |

**`src/components/views/CoachView.tsx`** (3)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | manual | الإدارة بتضيفهم لك من لوحة الأدمن | تضيفهم الإدارة لك من لوحة الإدارة |
| 2 | ar | latin-in-ar | جرّب تعديل البحث أو الفلتر. | جرّب تعديل البحث أو التصفية. |
| 3 | ar | manual | الإدارة بتضيف أعضاء الموقع من لوحة الأدمن | تضيف الإدارة أعضاء الموقع من لوحة الإدارة |

**`src/components/views/CoachWalletView.tsx`** (11)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | exclamation | تم شحن محفظتك بنجاح! 🎉 | تم شحن محفظتك بنجاح 🎉 |
| 2 | en | exclamation | Wallet topped up successfully! 🎉 | Wallet topped up successfully 🎉 |
| 3 | ar | manual | الأدمن هيراجع الإيصال ويشحن رصيدك | ستراجع الإدارة الإيصال وتشحن رصيدك |
| 4 | ar | manual | باقة ٣ شهور | باقة ٣ أشهر |
| 5 | ar | manual | وارفع الإيصال والأدمن يراجع ويشحن رصيدك. | وارفع الإيصال وتراجع الإدارة وتشحن رصيدك. |
| 6 | ar | manual | اكتب مبلغ صحيح ( | اكتب مبلغًا صحيحًا ( |
| 7 | ar | manual | مراجعة الأدمن | مراجعة الإدارة |
| 8 | ar | manual | ادفع بأي وسيلة من دول بأي مبلغ، ارفع إيصال الدفع، والأدمن يراجع ويشحن رصيدك. | ادفع بأي وسيلة من الوسائل أدناه بأي مبلغ، ارفع إيصال الدفع، وتراجع الإدارة وتشحن رصيدك. |
| 9 | ar | latin-in-ar | افتح لينك الدفع | افتح رابط الدفع |
| 10 | ar | manual | المبلغ اللي دفعته | المبلغ الذي دفعته |
| 11 | ar | manual | ملاحظة الأدمن | ملاحظة الإدارة |

**`src/components/views/ContactView.tsx`** (6)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | en | exclamation | "Message sent! We'll reply soon." | "Message sent. We'll reply soon." |
| 2 | ar | exclamation | "تم إرسال رسالتك! سنرد عليك قريبًا." | "تم إرسال رسالتك. سنرد عليك قريبًا." |
| 3 | en | manual | "Log in and open a support ticket from dashboard" | "Log in and open a support ticket from your dashboard" |
| 4 | en | manual | "How to get your message solved fast" | "How to get a fast answer" |
| 5 | ar | manual | "كيف نجعل رسالتك تُحل بسرعة" | "كيف تحصل على رد سريع" |
| 6 | en | manual | the coach system is your place: direct registration, a fee wallet, | the coach system is built for you: direct registration, a fee wallet, |

**`src/components/views/LandingView.tsx`** (4)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | en | contrast-reveal | "A structured full-day plan, not just meal suggestions: every meal with its specific foods, | "A structured full-day plan: every meal with its specific foods, |
| 2 | ar | contrast-reveal | "خطة يوم كاملة منظمة، وليست مجرد اقتراحات وجبات: كل وجبة بأصنافها المحددة | "خطة يوم كاملة منظمة: كل وجبة بأصنافها المحددة |
| 3 | en | manual | and clear per-serving nutrition — a new recipe joins the library every day." | and clear per-serving nutrition." |
| 4 | ar | manual | وقيم غذائية واضحة لكل حصة — تُضاف وصفة جديدة إلى المكتبة كل يوم." | وقيم غذائية واضحة لكل حصة." |

**`src/components/views/QuestionnairesView.tsx`** (1)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | exclamation | تم رفع الصورة! | تم رفع الصورة |

**`src/components/views/RecipesAdminView.tsx`** (1)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | manual | خط الإنتاج اليومي الثنائي — | خط الإنتاج اليومي ثنائي اللغة — |

**`src/components/views/ReferralView.tsx`** (8)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | latin-in-ar | تم تحميل QR Code | تم تحميل رمز الاستجابة السريعة (QR Code) |
| 2 | ar | latin-in-ar | تعذر تحميل QR Code | تعذر تحميل رمز الاستجابة السريعة (QR Code) |
| 3 | ar | exclamation | تم إرسال طلب الصرف! | تم إرسال طلب الصرف |
| 4 | en | exclamation | Payout request submitted! | Payout request submitted |
| 5 | en | cap-vocabulary | unlocks after your referral's refund window passes | available after your referral's refund window passes |
| 6 | ar | latin-in-ar | QR Code لرابط الأفلييت | رمز الاستجابة السريعة (QR Code) لرابط الأفلييت |
| 7 | ar | latin-in-ar | امسح أو حمّل QR Code | امسح رمز الاستجابة السريعة (QR Code) أو حمّله |
| 8 | en | cap-vocabulary | and unlocks after it passes | and becomes available after it passes |

**`src/lib/__tests__/homepage-adoption.test.ts`** (1)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | en | manual |     expect(src).toContain("وليست مجرد اقتراحات وجبات");     expect(src).toContain("not just meal suggestions"); |     // SITE-PAGES-REWRITING-PLAN (2027-01-01): the contrast reveal «not just     // meal suggestions» was removed per the copywriting skill' |

**`src/lib/affiliate-content.ts`** (3)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | en | empty-intensifier | 1️⃣ Truly personalized plans: not a generic PDF. | 1️⃣ Personalized plans: not a generic PDF. |
| 2 | ar | empty-intensifier | 1️⃣ خطط مخصصة فعلًا: ليست ملف PDF عامًا. | 1️⃣ خطط مخصصة: ليست ملف PDF عامًا. |
| 3 | en | empty-intensifier | and the experience is genuinely comfortable. | and the experience is comfortable. |

**`src/lib/affiliate-engine-server.ts`** (3)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | dialect-strong | لو عندك استفسار تواصل مع الدعم. | إن كان لديك استفسار فتواصل مع الدعم. |
| 2 | ar | exclamation | عمولة جديدة! 🎉 | عمولة جديدة 🎉 |
| 3 | ar | exclamation | عمولة جديدة! 🎉 | عمولة جديدة 🎉 |

**`src/lib/affiliate-faq.ts`** (2)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | en | negation-list | with no sign-up fee and no subscription. | with no sign-up fee or subscription. |
| 2 | en | empty-intensifier | reaches a genuinely interested fitness and nutrition audience | reaches an audience already interested in fitness and nutrition |

**`src/lib/coaching-geo-answer.ts`** (1)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | manual | وثلاث حفظات. | وثلاث نتائج محفوظة. |

**`src/lib/comparisons.ts`** (61)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | en | em-dash-short-copy | alkemosValue: "EVO AI — plan generation, meal & exercise swaps, 24/7 chat" | alkemosValue: "EVO AI: plan generation, meal & exercise swaps, 24/7 chat" |
| 2 | en | em-dash-short-copy | alkemosValue: "EVO AI — plan generation, meal & exercise swaps, 24/7 chat" | alkemosValue: "EVO AI: plan generation, meal & exercise swaps, 24/7 chat" |
| 3 | ar | em-dash-short-copy | alkemosValueAr: "EVO AI — توليد خطط، تبديلات وجبات وتمارين، ومحادثة على مدار الساعة" | alkemosValueAr: "EVO AI: توليد خطط، تبديلات وجبات وتمارين، ومحادثة على مدار الساعة" |
| 4 | ar | em-dash-short-copy | alkemosValueAr: "EVO AI — توليد خطط، تبديلات وجبات وتمارين، ومحادثة على مدار الساعة" | alkemosValueAr: "EVO AI: توليد خطط، تبديلات وجبات وتمارين، ومحادثة على مدار الساعة" |
| 5 | en | em-dash-short-copy | alkemosValue: "Yes — diary barcode scan (EAN/UPC, custom foods on miss)" | alkemosValue: "Yes: diary barcode scan (EAN/UPC, custom foods on miss)" |
| 6 | en | em-dash-short-copy | alkemosValue: "Yes — diary barcode scan (EAN/UPC, custom foods on miss)" | alkemosValue: "Yes: diary barcode scan (EAN/UPC, custom foods on miss)" |
| 7 | ar | em-dash-short-copy | alkemosValueAr: "نعم — مسح باركود باليومية (EAN/UPC مع أطعمة مخصصة عند الغياب)" | alkemosValueAr: "نعم: مسح باركود باليومية (EAN/UPC مع أطعمة مخصصة عند عدم العثور على المنتج)" |
| 8 | ar | em-dash-short-copy | alkemosValueAr: "نعم — مسح باركود باليومية (EAN/UPC مع أطعمة مخصصة عند الغياب)" | alkemosValueAr: "نعم: مسح باركود باليومية (EAN/UPC مع أطعمة مخصصة عند عدم العثور على المنتج)" |
| 9 | ar | manual | "نعم (قاعدة واسعة من الأطعمة المعلّبة)" | "نعم (قاعدة واسعة من الأطعمة المعبأة)" |
| 10 | ar | manual | "نعم (مسح الأطعمة المعلّبة)" | "نعم (مسح الأطعمة المعبأة)" |
| 11 | en | em-dash-short-copy | alkemosValue: "Available — $39.99/mo with a personal coach" | alkemosValue: "Available: $39.99/mo with a personal coach" |
| 12 | en | em-dash-short-copy | alkemosValue: "Available — $39.99/mo with a personal coach" | alkemosValue: "Available: $39.99/mo with a personal coach" |
| 13 | en | em-dash-short-copy | alkemosValue: "Available — $39.99/mo with a personal coach" | alkemosValue: "Available: $39.99/mo with a personal coach" |
| 14 | en | em-dash-short-copy | alkemosValue: "Available — $39.99/mo with a personal coach" | alkemosValue: "Available: $39.99/mo with a personal coach" |
| 15 | ar | em-dash-short-copy | alkemosValueAr: "متوفر — $39.99 شهريًا مع مدرب خاص" | alkemosValueAr: "متوفر: $39.99 شهريًا مع مدرب خاص" |
| 16 | ar | em-dash-short-copy | alkemosValueAr: "متوفر — $39.99 شهريًا مع مدرب خاص" | alkemosValueAr: "متوفر: $39.99 شهريًا مع مدرب خاص" |
| 17 | ar | em-dash-short-copy | alkemosValueAr: "متوفر — $39.99 شهريًا مع مدرب خاص" | alkemosValueAr: "متوفر: $39.99 شهريًا مع مدرب خاص" |
| 18 | ar | em-dash-short-copy | alkemosValueAr: "متوفر — $39.99 شهريًا مع مدرب خاص" | alkemosValueAr: "متوفر: $39.99 شهريًا مع مدرب خاص" |
| 19 | en | em-dash-short-copy | alkemosValue: "Public program — 20% commission on subscriptions" | alkemosValue: "Public program: 20% commission on subscriptions" |
| 20 | en | em-dash-short-copy | alkemosValue: "Public program — 20% commission on subscriptions" | alkemosValue: "Public program: 20% commission on subscriptions" |
| 21 | en | em-dash-short-copy | alkemosValue: "Public program — 20% commission on subscriptions" | alkemosValue: "Public program: 20% commission on subscriptions" |
| 22 | en | em-dash-short-copy | alkemosValue: "Public program — 20% commission on subscriptions" | alkemosValue: "Public program: 20% commission on subscriptions" |
| 23 | ar | em-dash-short-copy | alkemosValueAr: "برنامج علني — عمولة 20% على الاشتراكات" | alkemosValueAr: "برنامج علني: عمولة 20% على الاشتراكات" |
| 24 | ar | em-dash-short-copy | alkemosValueAr: "برنامج علني — عمولة 20% على الاشتراكات" | alkemosValueAr: "برنامج علني: عمولة 20% على الاشتراكات" |
| 25 | ar | em-dash-short-copy | alkemosValueAr: "برنامج علني — عمولة 20% على الاشتراكات" | alkemosValueAr: "برنامج علني: عمولة 20% على الاشتراكات" |
| 26 | ar | em-dash-short-copy | alkemosValueAr: "برنامج علني — عمولة 20% على الاشتراكات" | alkemosValueAr: "برنامج علني: عمولة 20% على الاشتراكات" |
| 27 | en | em-dash-short-copy | "EVO AI — plan generation + 24/7 chat + meal & exercise swaps" | "EVO AI: plan generation + 24/7 chat + meal & exercise swaps" |
| 28 | ar | em-dash-short-copy | "EVO AI — توليد خطط + محادثة على مدار الساعة + تبديلات وجبات وتمارين" | "EVO AI: توليد خطط + محادثة على مدار الساعة + تبديلات وجبات وتمارين" |
| 29 | en | em-dash-short-copy | "EVO AI — plan generation + 24/7 chat" | "EVO AI: plan generation + 24/7 chat" |
| 30 | ar | em-dash-short-copy | "EVO AI — توليد خطط + محادثة على مدار الساعة" | "EVO AI: توليد خطط + محادثة على مدار الساعة" |
| 31 | en | em-dash-short-copy | "AI Nutrition Coach (meal plans & recipes — no food tracking)" | "AI Nutrition Coach (meal plans & recipes, no food tracking)" |
| 32 | en | em-dash-short-copy | "Training Coach ~$80/yr (12-mo) — nutrition bundle costs more" | "Training Coach ~$80/yr (12-mo); nutrition bundle costs more" |
| 33 | ar | em-dash-short-copy | (خطة 12 شهرًا) — حزمة التغذية بتكلفة إضافية" | (خطة 12 شهرًا)؛ حزمة التغذية بتكلفة إضافية" |
| 34 | en | em-dash-short-copy | "AI coaching only — no personal coaches" | "AI coaching only, no personal coaches" |
| 35 | ar | em-dash-short-copy | "تدريب ذكي فقط — لا مدربين خاصين" | "تدريب ذكي فقط، بلا مدربين خاصين" |
| 36 | en | empty-intensifier | that are genuinely tough and well-paced | that are tough and well-paced |
| 37 | ar | empty-intensifier | يولّد تمارين صعبة فعلًا وإيقاعها جيد | يولّد تمارين صعبة وإيقاعها جيد |
| 38 | en | em-dash-short-copy | "Curated NCCDB/USDA database — the accuracy benchmark" | "Curated NCCDB/USDA database: the accuracy benchmark" |
| 39 | ar | em-dash-short-copy | "قاعدة منسّقة من مصادر NCCDB و USDA — معيار الدقّة" | "قاعدة منسّقة من مصادر NCCDB و USDA: معيار الدقّة" |
| 40 | en | em-dash-short-copy | "Member food diary — barcode scan + AI meal-photo & label scan (paid tiers)" | "Member food diary: barcode scan + AI meal-photo & label scan (paid tiers)" |
| 41 | ar | em-dash-short-copy | "يوميات عضو كاملة — مسح باركود + مسح صورة الوجبة | "يوميات عضو كاملة: مسح باركود + مسح صورة الوجبة |
| 42 | en | contrast-reveal | who need to understand WHY an exercise works (not just HOW to do it), | who need to understand why an exercise works as well as how to perform it, |
| 43 | ar | contrast-reveal | (وليس فقط كيف يؤدّى) | (وكيفية أدائه أيضًا) |
| 44 | en | contrast-reveal | Alkemos is also a complete training platform, not just a reference. | Alkemos is also a complete training platform. |
| 45 | ar | contrast-reveal | Alkemos أيضًا منصة تدريب كاملة، ليس مجرد مرجع. | Alkemos أيضًا منصة تدريب كاملة. |
| 46 | ar | manual | والبيوميكانيك خلف الحركة | والميكانيكا الحيوية خلف الحركة |
| 47 | ar | manual | في بيوميكانيك حركة معيّنة | في الميكانيكا الحيوية لحركة معيّنة |
| 48 | ar | latin-in-ar | الواجهة حديثة، mobile-first، وقابلة للتثبيت كـ PWA — | الواجهة حديثة، مصممة للجوال أولًا، وقابلة للتثبيت كتطبيق PWA — |
| 49 | en | contrast-reveal | so you can see not just your calories and macros but your iron, vitamin D, and omega-3 intake too. | so you can see your calories and macros along with your iron, vitamin D, and omega-3 intake. |
| 50 | ar | contrast-reveal | فلا ترى سعراتك وماكروزك فقط بل حديدك وفيتامين د وأوميغا-3 أيضًا. | فترى سعراتك وماكروزك إلى جانب حديدك وفيتامين د وأوميغا-3. |
| 51 | en | empty-intensifier | Cronometer is simply the more focused tool. | Cronometer is the more focused tool. |
| 52 | ar | empty-intensifier | Cronometer أداة أكثر تركيزًا ببساطة. | Cronometer أداة أكثر تركيزًا. |
| 53 | en | negation-list | Cronometer has no exercise library, no workout programs, and no AI coach — exercise appears only | Cronometer has no exercise library, workout programs, or AI coach; exercise appears only |
| 54 | ar | negation-list | Cronometer بلا مكتبة تمارين ولا برامج تدريب ولا مدرب ذكاء اصطناعي — التمرين يظهر لديه | Cronometer بلا مكتبة تمارين أو برامج تدريب أو مدرب ذكاء اصطناعي؛ التمرين يظهر لديه |
| 55 | en | empty-intensifier | Cronometer's free tier is genuinely usable — | Cronometer's free tier is usable — |
| 56 | ar | empty-intensifier | الفئة المجانية في Cronometer قابلة للاستخدام فعلًا — | الفئة المجانية في Cronometer قابلة للاستخدام — |
| 57 | ar | manual | بعمق كرونوميتر (Cronometer) | بعمق Cronometer |
| 58 | en | empty-intensifier | Alkemos Free is meaningfully more useful. | Alkemos Free is more useful. |
| 59 | ar | empty-intensifier | Alkemos مجاني أكثر فائدة بشكل معنوي. | Alkemos مجاني أكثر فائدة. |
| 60 | ar | manual | الأطعمة المُعلّبة، والعلامات الإقليمية | الأطعمة المُعبأة، والعلامات الإقليمية |
| 61 | ar | dialect-strong | اتباع تقسيم 4 أيام جيم منظّم | اتباع تقسيم 4 أيام في النادي الرياضي منظّم |

**`src/lib/content/bmi-calculator.ts`** (22)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | en | operational:ai-tell-words | posture quietly bias the result. | posture bias the result. |
| 2 | ar | operational:ai-tell-words | المتهاوية تنحرف بالنتيجة بهدوء. | المتهاوية تنحرف بالنتيجة. |
| 3 | en | em-dash-short-copy | en: "Your ideal weight range — and the classic formulas", | en: "Your ideal weight range and the classic formulas", |
| 4 | ar | em-dash-short-copy | ar: "نطاق وزنك المثالي — والمعادلات الكلاسيكية", | ar: "نطاق وزنك المثالي والمعادلات الكلاسيكية", |
| 5 | en | empty-intensifier | \"ideal weight\" is genuinely a band: | \"ideal weight\" is a band: |
| 6 | ar | empty-intensifier | «الوزن المثالي» حزامٌ حقًا: | «الوزن المثالي» حزامٌ: |
| 7 | en | cap-vocabulary | of the entire journey to 24; | of the entire distance to 24; |
| 8 | ar | cap-vocabulary | في الرحلة كلها إلى 24؛ | في المسافة كلها إلى 24؛ |
| 9 | en | em-dash-short-copy | en: "Where BMI fails — and who should ignore it", | en: "Where BMI fails, and who should ignore it", |
| 10 | ar | em-dash-short-copy | ar: "حيث يفشل المؤشر — ومن ينبغي أن يتجاهله", | ar: "حيث يفشل المؤشر ومن ينبغي أن يتجاهله", |
| 11 | en | em-dash-short-copy | en: "What the bands mean for health — without panic", | en: "What the bands mean for health, without panic", |
| 12 | ar | em-dash-short-copy | ar: "ما تعنيه النطاقات للصحة — بلا هلع", | ar: "ما تعنيه النطاقات للصحة بلا هلع", |
| 13 | en | em-dash-short-copy | en: "Healthy weight range for every height — the reference table", | en: "Healthy weight range for every height: the reference table", |
| 14 | ar | em-dash-short-copy | ar: "نطاق الوزن الصحي لكل طول — الجدول المرجعي", | ar: "نطاق الوزن الصحي لكل طول: الجدول المرجعي", |
| 15 | ar | manual | ينجو المؤشر في كل عيادة | يبقى المؤشر في كل عيادة |
| 16 | ar | manual | تحفظك تستخدم الأداة صحيحةً: | تجعلك تستخدم الأداة استخدامًا صحيحًا: |
| 17 | en | em-dash-short-copy | en: "My BMI says overweight but I look fit — am I?", | en: "My BMI says overweight but I look fit. Am I?", |
| 18 | ar | em-dash-short-copy | ar: "مؤشري يقول زيادة وزن لكن مظهري رياضي — هل أنا كذلك؟", | ar: "مؤشري يقول زيادة وزن لكن مظهري رياضي. هل أنا كذلك؟", |
| 19 | en | cap-vocabulary | support the journey; medical supervision | support the effort; medical supervision |
| 20 | ar | cap-vocabulary | يدعمان الرحلة؛ والإشراف الطبي | يدعمان الجهد؛ والإشراف الطبي |
| 21 | en | em-dash-short-copy | en: "I am underweight — should I just eat everything?", | en: "I am underweight. Should I just eat everything?", |
| 22 | ar | em-dash-short-copy | ar: "أنا ناقص الوزن — هل آكل كل شيء ببساطة؟", | ar: "أنا ناقص الوزن. هل آكل كل شيء ببساطة؟", |

**`src/lib/content/body-fat-calculator.ts`** (31)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | manual | يحمل نحو 76.5 كجم كتلة عضلية — عظم وعضل وماء وأعضاء — | يحمل نحو 76.5 كجم كتلة خالية من الدهون — عظم وعضل وماء وأعضاء — |
| 2 | en | em-dash-short-copy | en: "The US Navy method — the exact formulas", | en: "The US Navy method: the exact formulas", |
| 3 | ar | em-dash-short-copy | ar: "طريقة البحرية الأمريكية — الصيغتان الدقيقتان", | ar: "طريقة البحرية الأمريكية: الصيغتان الدقيقتان", |
| 4 | ar | manual | (شريط خياطة من الألياف يتفوق على المعدني؛ | (شريط خياطة من الألياف الزجاجية يتفوق على المعدني؛ |
| 5 | ar | manual | والرياضيون في الموسم يجرون أخفض؛ | وأرقام الرياضيين في الموسم أخفض؛ |
| 6 | ar | manual | أن سلم الإناث يجري أعلى عبر كل حزام | أن سلم الإناث أعلى في كل حزام |
| 7 | ar | manual | مطبقةً ببروتوكول أعلاه، | مطبقةً بالبروتوكول أعلاه، |
| 8 | ar | manual | والصالات — صدقها الخاص: | والصالات — صدقه الخاص: |
| 9 | ar | manual | ar: "وضع الأهداف: كتلة الدهون والكتلة العضلية والرياضيات بينهما", | ar: "وضع الأهداف: كتلة الدهون والكتلة الخالية من الدهون والرياضيات بينهما", |
| 10 | en | cap-vocabulary | The percentage becomes powerful when you convert it | The percentage becomes useful when you convert it |
| 11 | ar | cap-vocabulary | تصبح النسبة قوية حين تحوّلها | تصبح النسبة مفيدة حين تحوّلها |
| 12 | ar | manual | و67.5 كجم كتلة عضلية. | و67.5 كجم كتلة خالية من الدهون. |
| 13 | ar | manual | فيسقط الوزن المطلوب على الميزان من القسمة. | فينتج الوزن المطلوب على الميزان من القسمة. |
| 14 | ar | manual | وتعمل أفضل للمبتدئين والعودين ومن ينطلقون | وتكون أنسب للمبتدئين والعائدين ومن ينطلقون |
| 15 | ar | manual | رقم واحد يستحق الحماية فوق كل شيء: الكتلة العضلية. | رقم واحد يستحق الحماية فوق كل شيء: الكتلة الخالية من الدهون. |
| 16 | en | manual | «ما نسبة الدهون المستهدفة؟» — the answer comes from the categories table above | \"What body fat percentage should I target?\" The answer comes from the categories table above |
| 17 | en | manual | «بأي سرعة أنزل؟» — the honest steering number is | \"How fast should I lose fat?\" The honest steering number is |
| 18 | en | manual | «كيف أتتبع النسبة بدقة؟» — by worshipping consistency, not frequency. | \"How do I track the percentage accurately?\" By worshipping consistency, not frequency. |
| 19 | en | manual | en: "The skinfold cross-check — a second tape-based method", | en: "The skinfold cross-check: a second method using a caliper", |
| 20 | ar | manual | ar: "فحص ثنيات الجلد المتبادل — طريقة شريط ثانية", | ar: "فحص ثنيات الجلد للتأكد: طريقة ثانية بالكاليبر", |
| 21 | en | em-dash-short-copy | en: "My scale says a different body fat every day — why?", | en: "My scale says a different body fat every day. Why?", |
| 22 | ar | em-dash-short-copy | ar: "ميزاني يقول نسبة دهون مختلفة كل يوم — لماذا؟", | ar: "ميزاني يقول نسبة دهون مختلفة كل يوم. لماذا؟", |
| 23 | ar | operational:ai-tell-words | تنزاح أحزمة البالغين بهدوء مع العمر: | تنزاح أحزمة البالغين قليلًا مع العمر: |
| 24 | ar | manual | زِد أمامك شهور تدريب متسقة، واخسر حين يجلس حدثٌ أو صيفٌ في التقويم. | زِد حين يكون أمامك شهور تدريب متسقة، واخسر حين يكون حدثٌ أو صيفٌ في التقويم. |
| 25 | en | empty-intensifier | If you genuinely measure a neck larger than your waist | If you measure a neck larger than your waist |
| 26 | ar | empty-intensifier | إن قست فعلًا رقبة أكبر من خصرك | إن قست رقبة أكبر من خصرك |
| 27 | ar | manual | هما محيط الخصر ونسبة الخصر إلى الطول | هي محيط الخصر ونسبة الخصر إلى الطول |
| 28 | ar | manual | والفارق في الكتلة العضلية تحتها | والفارق في الكتلة الخالية من الدهون تحتها |
| 29 | ar | manual | و60 كيلوغرامًا من الكتلة العضلية — الحساب نفسه | و60 كيلوغرامًا من الكتلة الخالية من الدهون — الحساب نفسه |
| 30 | ar | manual | فثبات الكتلة العضلية يعني | فثبات الكتلة الخالية من الدهون يعني |
| 31 | ar | manual | فلتناسبها أضيق عند: المراهقين | فهي أقل ملاءمةً لكلٍّ من: المراهقين |

**`src/lib/content/calorie-calculator.ts`** (26)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | en | cap-vocabulary | is therefore the single highest-leverage step in any nutrition plan | is therefore the most effective step in any nutrition plan |
| 2 | ar | manual | ar: "معادلات معدل الأيض الأساسي: Mifflin-St Jeor مقابل Harris-Benedict مقابل Katch-McArdle", | ar: "معادلات معدل الأيض الأساسي: مقارنة بين Mifflin-St Jeor و Harris-Benedict و Katch-McArdle", |
| 3 | en | em-dash-short-copy | en: "1. Mifflin-St Jeor (1990) — used by this calculator", | en: "1. Mifflin-St Jeor (1990), used by this calculator", |
| 4 | ar | em-dash-short-copy | ar: "1. معادلة Mifflin-St Jeor (1990) — التي تستخدمها هذه الحاسبة", | ar: "1. معادلة Mifflin-St Jeor (1990)، التي تستخدمها هذه الحاسبة", |
| 5 | en | em-dash-short-copy | en: "2. Harris-Benedict (1919, revised 1984) — the historic classic", | en: "2. Harris-Benedict (1919, revised 1984): the historic classic", |
| 6 | ar | em-dash-short-copy | ar: "2. معادلة Harris-Benedict (1919، المنقحة 1984) — الكلاسيكية التاريخية", | ar: "2. معادلة Harris-Benedict (1919، المنقحة 1984): الكلاسيكية التاريخية", |
| 7 | en | em-dash-short-copy | en: "3. Katch-McArdle — the lean-mass specialist", | en: "3. Katch-McArdle: the lean-mass specialist", |
| 8 | ar | manual | ar: "3. معادلة Katch-McArdle — متخصصة الكتلة العضلية", | ar: "3. معادلة Katch-McArdle: متخصصة الكتلة الخالية من الدهون", |
| 9 | ar | manual | وهي أدق دقة بين المعادلات التي لا تحتاج | وهي الأدق بين المعادلات التي لا تحتاج |
| 10 | ar | manual | كانوا أنحف لكل كيلوغرام من الناس اليوم | كانوا أصغر وأنحف لكل كيلوغرام من الناس اليوم |
| 11 | ar | manual | من الكتلة العضلية وحدها: BMR = 370 + 21.6 × الكتلة العضلية(كجم)، حيث الكتلة العضلية = وزن الجسم | من الكتلة الخالية من الدهون وحدها: BMR = 370 + 21.6 × الكتلة الخالية من الدهون (كجم)، حيث الكتلة الخالية من الدهون = وزن الجسم |
| 12 | ar | manual | فأيضيًا، الكتلة العضلية هي ما يحرق الطاقة فعلًا | فأيضيًا، الكتلة الخالية من الدهون هي ما يحرق الطاقة فعلًا |
| 13 | en | empty-intensifier | and genuinely physical work | and real physical work |
| 14 | en | operational:ai-tell-words | which can quietly range from 100 to 700 | which can range from 100 to 700 |
| 15 | ar | operational:ai-tell-words | ويمكن أن يتراوح بصمت بين 100 و700 | ويمكن أن يتراوح بين 100 و700 |
| 16 | en | operational:ai-tell-words | a high-protein diet quietly spends more calories | a high-protein diet spends more calories |
| 17 | ar | operational:ai-tell-words | تنفق بهدوء سعرات أكثر | تنفق سعرات أكثر |
| 18 | ar | manual | بعد أسابيع من الدايت يهبط | بعد أسابيع من الحمية يهبط |
| 19 | ar | manual | من رقمك ونظامك وملاحظاتك في ثوانٍ | من رقمك ونظامك وتفضيلاتك في ثوانٍ |
| 20 | en | manual | burns about one Medjool date's worth of premium over resting | burns about one Medjool date's worth above what resting burns |
| 21 | en | operational:ai-tell-words | and quietly erases your deficit | and erases your deficit |
| 22 | en | empty-intensifier | and only on genuinely hard training days | and only on hard training days |
| 23 | ar | operational:ai-tell-words | ويمحو عجزك بهدوء | ويمحو عجزك |
| 24 | ar | empty-intensifier | وفي أيام التدريب الشاقة فعلًا فقط | وفي أيام التدريب الشاقة فقط |
| 25 | en | em-dash-short-copy | en: "I hit my target exactly for a month and the scale did not move — is the calculator wrong?", | en: "I hit my target exactly for a month and the scale did not move. Is the calculator wrong?", |
| 26 | ar | em-dash-short-copy | ar: "التزمت بهدفي تمامًا شهرًا كاملًا ولم يتحرك الميزان — هل الحاسبة مخطئة؟", | ar: "التزمت بهدفي تمامًا شهرًا كاملًا ولم يتحرك الميزان. هل الحاسبة مخطئة؟", |

**`src/lib/content/macro-calculator.ts`** (14)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | en | em-dash-short-copy | en: "How the macro calculator works — the five presets", | en: "How the macro calculator works: the five presets", |
| 2 | ar | em-dash-short-copy | ar: "كيف تعمل حاسبة الماكروز — الأنماط الخمسة", | ar: "كيف تعمل حاسبة الماكروز: الأنماط الخمسة", |
| 3 | ar | manual | ريااضي | رياضي |
| 4 | en | empty-intensifier | adherence genuinely improve in ketosis | adherence improve in ketosis |
| 5 | ar | empty-intensifier | التزامهم فعلًا داخل الكيتوزس | التزامهم داخل الكيتوزس |
| 6 | ar | manual | أو إعداد البروتين المرتفع، | أو نمط «عالي البروتين»، |
| 7 | ar | manual | فائض متواضع — لا وليمة — فوق الإعداد المتوازن، | فائض متواضع — لا وليمة — فوق النمط المتوازن، |
| 8 | ar | manual | خطط بالشهرين وسجّل بأمانة. | خطط على مدى شهور وسجّل بأمانة. |
| 9 | en | marketing-phrase | so logging becomes effortless and intake variance collapses | so logging becomes routine and intake variance collapses |
| 10 | ar | marketing-phrase | فيصبح التسجيل بلا جهد وينهار تباين الاستهلاك | فيصبح التسجيل أمرًا روتينيًا وينهار تباين الاستهلاك |
| 11 | en | operational:ai-tell-words | The three errors that quietly ruin otherwise honest logs | The three errors that ruin otherwise honest logs |
| 12 | ar | operational:ai-tell-words | التي تفسد بهدوء سجلاتٍ صادقة فيما عداها | التي تفسد سجلاتٍ صادقة فيما عداها |
| 13 | ar | manual | يبنيان عيونًا معايَرة تبقى دقيقة | يبنيان عينًا معايَرة تبقى دقيقة |
| 14 | ar | manual | لكل 100 بجدول هذه الصفحة | لكل 100 غرام بجدول هذه الصفحة |

**`src/lib/content/meal-planner.ts`** (17)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | en | em-dash-short-copy | How this planner works — in ninety seconds | How this planner works: in ninety seconds |
| 2 | ar | em-dash-short-copy | كيف يعمل هذا المخطط — في تسعين ثانية | كيف يعمل هذا المخطط: في تسعين ثانية |
| 3 | en | cap-vocabulary | Members unlock convenience at scale (more saved plans, deeper history) | Members get more convenience (more saved plans, deeper history) |
| 4 | ar | manual | والأساسيات مجانية دائمًا. ويفتح الأعضاء اليسرَ على نطاق أوسع (خطط محفوظة أكثر، تاريخًا أعمق) | والأساسيات مجانية بحكم التصميم. ويحصل الأعضاء على مزيد من اليسر (خطط محفوظة أكثر، تاريخًا أعمق) |
| 5 | en | em-dash-short-copy | A worked example day — numbers you can copy | A worked example day: numbers you can copy |
| 6 | ar | em-dash-short-copy | مثال يوم مشروح — أرقام يمكنك نسخها | مثال يوم مشروح: أرقام يمكنك نسخها |
| 7 | ar | manual | والدهون تمتطي زيت الزيتون ثلاث مرات | وتدخل الدهون في صورة زيت زيتون ثلاث مرات |
| 8 | ar | manual | والسلة الإجمالية تجري أرخص من أسبوع توصيل | والسلة الإجمالية تكلّف أقل من أسبوع توصيل |
| 9 | en | em-dash-short-copy | Ten planning mistakes — and their one-line repairs | Ten planning mistakes and their one-line repairs |
| 10 | ar | em-dash-short-copy | عشرة أخطاء تخطيط — وإصلاحاتها في سطر واحد | عشرة أخطاء تخطيط وإصلاحاتها في سطر واحد |
| 11 | en | empty-intensifier | the concept of cheating quietly disappears | the concept of cheating disappears |
| 12 | ar | empty-intensifier | فيختفي مفهوم الغش بهدوء — فلا شيء ليغش | فيختفي مفهوم الغش — فلا شيء ليغش |
| 13 | en | empty-intensifier | is where hydration quietly collapses under coffee and workload | is where hydration collapses under coffee and workload |
| 14 | ar | empty-intensifier | هو المكان الذي ينهار فيه الترطيب بهدوء تحت القهوة وحمل العمل | هو المكان الذي ينهار فيه الترطيب تحت القهوة وحمل العمل |
| 15 | ar | manual | لا — الوزنُ تدريبُ مهنة لا أسلوبُ حياة | لا — وزنُ الطعام مرحلةُ تعلّم لا أسلوبُ حياة |
| 16 | ar | manual | بهدوء، على الأكثر. يمكن للكربوهيدرات | قليلًا، على الأكثر. يمكن للكربوهيدرات |
| 17 | ar | manual | أو نباتية، أو لا شيء بذات | أو نباتية، أو لا واحدة منها بعينها |

**`src/lib/content/water-tracker.ts`** (27)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | en | empty-intensifier | which foods quietly carry a large share of your water budget | which foods carry a large share of your water budget |
| 2 | ar | manual | يصل بعد أن يبدأ العجز أصلًا في التكلفة | يصل بعد أن يبدأ العجز أصلًا في تكبيدك الثمن |
| 3 | ar | empty-intensifier | وأي الأطعمة تحمل بهدوء حصة كبيرة من ميزانية مائك | وأي الأطعمة تحمل حصة كبيرة من ميزانية مائك |
| 4 | ar | manual | فشخص بوزن 70 كجم يهبط عند 2450 مل يوميًا. وهذا المضاعف الواحد يجلس عمدًا بين الإطارين الرسميين الكبيرين | فشخص بوزن 70 كجم يستقر عند 2450 مل يوميًا. وهذا المضاعف الواحد يقع عمدًا بين الإطارين الرسميين الكبيرين |
| 5 | ar | manual | وقاعدة الوزن تُشخصن العلم نفسه | وقاعدة الوزن تُشخّص العلم نفسه |
| 6 | en | empty-intensifier | and genuinely increases urine output | and increases urine output |
| 7 | ar | empty-intensifier | ويزيد إفراز البول فعلًا، فأمسية شرب | ويزيد إفراز البول، فأمسية شرب |
| 8 | ar | manual | ومرتان يوميًا تعني أنك تجري جافًا | ومرتان يوميًا تعني أنك توشك على النضوب |
| 9 | ar | manual | علامات توقفٍ وطلبِ رعاية، لا أرض أداة ترطيب | علامات توقفٍ وطلبِ رعاية، لا مجال لأداة ترطيب |
| 10 | ar | manual | وهو إسعاف حقيقي، قاتل أحيانًا، يُرى في عدّائي الماراثون وما فوقه ممن يفرطون في شرب الماء الصافي ساعات، وفي من أُقنعوا بأن أهداف الغالون البط | وهو حالة طارئة حقيقية، قاتلة أحيانًا، يُرى في عدّاء الماراثون والألتراماراثون ممن يفرطون في شرب الماء الصافي ساعات، وفي من أُقنعوا بأن أهداف |
| 11 | ar | manual | فالرشف الثابت عبر اليوم فعالُ الأمان بلا خطر عمليًا | فالرشف الثابت عبر اليوم خالٍ من الخطر عمليًا |
| 12 | ar | manual | وأكثر على غالبية الخضروات والفواكه. لذا فإن تسجيل المشروبات وحدها يقلّ من استهلاكك الحقيقي | وأكثر على غذاءٍ غني بالخضروات والفواكه. لذا فإن تسجيل المشروبات وحدها يقدّر استهلاكك الحقيقي بأقل من حقيقته |
| 13 | ar | manual | ومطابخ المناطق الحارة المالحة العرقة تقترن بها المخللات والشاي | ومطابخ المناطق الحارة كثيرة العرق المالحة تُقرن بالمخللات والشاي |
| 14 | en | em-dash-short-copy | How this tracker works — features and privacy | How this tracker works: features and privacy |
| 15 | ar | em-dash-short-copy | كيف تعمل هذه الأداة — الخصائص والخصوصية | كيف تعمل هذه الأداة: الخصائص والخصوصية |
| 16 | ar | manual | هدف الأداة افتراض مُحسّن جيدًا من وزنك والإطارات الرسمية؛ ولون البول وشعورك يبقيان الحقيقة الأرضية | هدف الأداة افتراضٌ وجيه مستند إلى وزنك والإطارات الرسمية؛ ولون البول وشعورك يبقيان المرجع النهائي |
| 17 | en | em-dash-short-copy | Electrolytes — water's silent partner | Electrolytes: water's silent partner |
| 18 | ar | em-dash-short-copy | الإلكتروليتات — الشريك الصامت للماء | الإلكتروليتات: الشريك الصامت للماء |
| 19 | ar | manual | فالصوديوم والبوتاسيوم والمغنيسيوم والكلوريد تمتطيه | فالصوديوم والبوتاسيوم والمغنيسيوم والكلوريد ترافقه |
| 20 | en | empty-intensifier | The genuinely dangerous pattern is rapid forced intake | The dangerous pattern is rapid forced intake |
| 21 | ar | empty-intensifier | والنمط الخطير فعلًا هو التناول السريع القسري | والنمط الخطير هو التناول السريع القسري |
| 22 | ar | manual | وعند 35 يهبط البالغ بوزن 70 كجم عند 2450 مل | وعند 35 يستقر البالغ بوزن 70 كجم عند 2450 مل |
| 23 | ar | manual | قطعة فولكلور دامغة لا يستطيع أحد تثبيت أصلها الدقيق — فلم توصيةً قائمة على الأدلة يومًا | قطعة فولكلور راسخة لا يستطيع أحد تثبيت أصلها الدقيق — فلم تكن يومًا توصيةً قائمة على الأدلة |
| 24 | ar | manual | أكبر مكسب سهل متاح منفردًا | أكبر مكسب سهل متاح |
| 25 | ar | manual | أو إنابة العجز الطاقي | أو أن يحل محل عجزٍ طاقي |
| 26 | ar | manual | يرطب تطابقًا | يرطب بالطريقة نفسها |
| 27 | ar | manual | يشربون نسخةً يستمتعون بها أكثرَ بوضوح | يشربون من النسخة التي يستمتعون بها قدرًا أكبر بوضوح |

**`src/lib/content/workout-planner.ts`** (41)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | en | negation-list | — no spreadsheet, no PDF template with someone else's anatomy | — no spreadsheet or PDF template built on someone else's anatomy |
| 2 | ar | negation-list | بلا جداول بيانات وبلا قوالب جاهزة مصممة على تشريح شخص آخر | بلا جداول بيانات أو قوالب جاهزة مصممة على تشريح شخص آخر |
| 3 | ar | manual | وأبحاث التدريب تواصل الهبوط على النتيجة نفسها من اتجاهات مختلفة | وأبحاث التدريب تتوصل إلى النتيجة نفسها من اتجاهات مختلفة |
| 4 | ar | manual | هو القاضي الوحيد الصادق في وجوب أن يكون هذا الأسبوع أثقل | هو القاضي الوحيد الصادق على ما إذا كان ينبغي لهذا الأسبوع أن يكون أثقل |
| 5 | ar | manual | حدٌّ يستحق التصريح: | حدٌّ يستحق الذكر بوضوح: |
| 6 | en | em-dash-short-copy | How this planner works — in ninety seconds | How this planner works: in ninety seconds |
| 7 | ar | em-dash-short-copy | كيف يعمل هذا المخطط — في تسعين ثانية | كيف يعمل هذا المخطط: في تسعين ثانية |
| 8 | ar | manual | يهبط كل بند عند 3×8-12 محايدة | يستقر كل بند عند 3×8-12 محايدة |
| 9 | ar | manual | على وجه التعيين ليخرج أسبوع الستة أيام من الصندوق مباشرة | على وجه التعيين ليكون أسبوع الستة أيام جاهزًا بلا أي تعديل |
| 10 | en | empty-intensifier | for anyone whose week is genuinely two or three days | for anyone whose week is two or three days |
| 11 | ar | empty-intensifier | ولمن أسبوعه يومان أو ثلاثة فعلًا | ولمن أسبوعه يومان أو ثلاثة |
| 12 | en | empty-intensifier | Beginners and genuinely short weeks | Beginners and short weeks |
| 13 | ar | empty-intensifier | المبتدئون والأسابيع القصيرة فعلًا | المبتدئون والأسابيع القصيرة |
| 14 | en | empty-intensifier | a walk, easy stretching, or genuinely nothing, written down | a walk, easy stretching, or nothing, written down |
| 15 | ar | empty-intensifier | مشي، أو إطالات خفيفة، أو لا شيء فعلاً، مكتوبًا | مشي، أو إطالات خفيفة، أو لا شيء، مكتوبًا |
| 16 | en | empty-intensifier | means the load has quietly become a warm-up | means the load has become a warm-up |
| 17 | ar | empty-intensifier | فيعني أن الحمل صار تدفئة بهدوء | فيعني أن الحمل صار تدفئة |
| 18 | ar | manual | فالتقدم الحقيقي يجري درجات — سلسلة مكاسب أسبوعية | فالتقدم الحقيقي يسير على شكل درج: سلسلة مكاسب أسبوعية |
| 19 | ar | manual | أسرع طريق موثق إلى ما يخافه المتدربان الأكثر | أسرع طريق موثق إلى ما يخافه المتدربون أكثر |
| 20 | en | em-dash-short-copy | A worked example week — numbers you can copy | A worked example week: numbers you can copy |
| 21 | ar | em-dash-short-copy | مثال أسبوع مشروح — أرقام يمكنك نسخها | مثال أسبوع مشروح: أرقام يمكنك نسخها |
| 22 | en | empty-intensifier | Copy it literally | Copy it as written |
| 23 | ar | manual | على مستوى التنبيه المهم عند مستوى هذه الصفحة هو أداة مختلفة بأثر متداخل | فهو على مستوى التنبيه المهم في سياق هذه الصفحة أداة مختلفة بأثر متداخل |
| 24 | ar | manual | أسبوعٌ بحمل أو حجم مخفض لمسافة ملحوظة | أسبوعٌ بحمل أو حجم مخفض خفضًا ملحوظًا |
| 25 | en | empty-intensifier | Five planning mistakes that quietly waste months | Five planning mistakes that waste months |
| 26 | ar | empty-intensifier | أخطاء تخطيط خمسة تُهدر الشهور بهدوء | خمسة أخطاء تخطيط تُهدر الشهور |
| 27 | en | negation-list | a week with no written rest day and no deload slot degrades silently | a week that leaves out the written rest day and the deload slot degrades silently |
| 28 | ar | negation-list | فالأسبوع بلا يوم راحة مكتوب وبلا خانة تفريغ ينسل بصمت إلى جلسات متخطاة وشعور خام يُلام عليه الدافع | فالأسبوع الذي يغفل يوم الراحة المكتوب وخانة التفريغ ينسل بصمت إلى جلسات متخطاة وشعور بالركود يُلام عليه الدافع |
| 29 | en | negation-list | and it needs no new equipment, no new plan, only the willingness to change one honest number per week | and it runs on the equipment and the plan you already have: it needs only the willingness to change one honest number per week |
| 30 | ar | negation-list | ولا يحتاج معدات جديدة ولا خطة جديدة، بل استعدادًا لتغيير رقم صادق واحد في الأسبوع | ويعمل بالمعدات والخطة اللتين تملكهما بالفعل: فلا يحتاج إلا استعدادًا لتغيير رقم صادق واحد في الأسبوع |
| 31 | ar | manual | وعامٌّ على الثلاثة متتبع التمارين | ومستقلٌّ عن الثلاثة متتبع التمارين |
| 32 | ar | manual | فالأسبوعان الأولان إلى الأربعة الأولى لخطة جديدة كثيرًا منها جهازٌ عصبي يتعلم المهمة | فالأسبوعان إلى الأربعة الأولى لخطة جديدة هي في معظمها جهازٌ عصبي يتعلم المهمة |
| 33 | ar | manual | فلأسابيع المتقدمين ومَن يموّلها نومًا وطعامًا | فلأسابيع المتوسطين والمتقدمين التي يموّلها نومٌ وطعامٌ كافيان |
| 34 | ar | manual | النطاق العملي الذي تهبط عنده أغلب أدبيات التدريب ... وحدُّه الأعلى يكفي للصيانة والمتوسطين | النطاق العملي الذي تستقر عنده أغلب أدبيات التدريب ... وحدُّه الأعلى يكفي للصيانة |
| 35 | ar | manual | التي يهبط عندها كل تمرين عند إضافته | التي يستقر عندها كل تمرين عند إضافته |
| 36 | ar | manual | الخطة تنطوي بالنية، والمتتبع بالواقع | الخطة تذكر النية، والمتتبع يذكر الواقع |
| 37 | ar | manual | هو كيف ينبغي لأغلب الناس أن يبدأوا | هو الطريقة التي ينبغي أن يبدأ بها أغلب الناس |
| 38 | ar | manual | وكل إضافة تهبط عند نقطة البداية | وتستقر كل إضافة عند نقطة البداية |
| 39 | ar | manual | هابطًا عند نحو اثنتي عشرة إلى ثماني عشرة مجموعة لليوم | بإجمالي نحو اثنتي عشرة إلى ثماني عشرة مجموعة لليوم |
| 40 | ar | manual | وفصله الأكبر جهاز عصبي يتعلم المهمة | وذلك في معظمه لأن الجهاز العصبي يتعلم المهمة |
| 41 | ar | manual | أما التخطيط نفسه فما كان وراء دفع يومًا ولا صار | أما التخطيط نفسه فلم يكن قط وراء دفع وليس كذلك الآن |

**`src/lib/custom-food-values.ts`** (1)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | manual | carbs: { ar: "الكارب", en: "Carbs" }, | carbs: { ar: "الكربوهيدرات", en: "Carbs" }, |

**`src/lib/data-credits-content.ts`** (14)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | manual | تحمل التزامات وفضائل — | تحمل التزامات وآدابًا يُستحسن مراعاتها — |
| 2 | ar | manual | الأطعمة الأساسية والأطعمة المعلّفة ومراجع المغذيات | الأطعمة الأساسية والأطعمة ذات العلامات التجارية ومراجع المغذيات |
| 3 | ar | manual | صفوف المنتجات المعلّفة بالكتالوج المفتوح، مع استعلام حي للمنتجات المعلّفة أثناء | صفوف المنتجات المعبأة بالكتالوج المفتوح، مع استعلام حي للمنتجات المعبأة أثناء |
| 4 | ar | manual | "يحتوي معلومات مرخّصة برخصة الحكومة المفتوحة – كندا." | "يحتوي على معلومات مرخّصة برخصة الحكومة المفتوحة – كندا." |
| 5 | en | em-dash-short-copy | attributionEn: "Per pack — see each pack's own attribution.", | attributionEn: "Per pack: see each pack's own attribution.", |
| 6 | ar | em-dash-short-copy | attributionAr: "حسب كل حزمة — لكل حزمة إسنادها الخاص.", | attributionAr: "حسب كل حزمة: لكل حزمة إسنادها الخاص.", |
| 7 | en | em-dash-short-copy | headingEn: "The Egyptian/Arab pack — authored here, released CC0", | headingEn: "The Egyptian/Arab pack: authored here, released CC0", |
| 8 | ar | em-dash-short-copy | headingAr: "حزمة الأطعمة المصرية/العربية — مؤلَّفة هنا ومُصدرة برخصة النطاق العام (CC0)", | headingAr: "حزمة الأطعمة المصرية/العربية: مؤلَّفة هنا ومُصدرة برخصة النطاق العام (CC0)", |
| 9 | ar | manual | المرخّصة بانفتاح والمُسندة | المفتوحة الترخيص والمُسندة |
| 10 | ar | dialect-weak | فكل صف تراه يبقى عارفًا من أين جاء. | فكل صف تراه يعرف من أين جاء. |
| 11 | ar | manual | المغذي الغائب غائب — ولا صفرًا يوهم بأنه مقيس. | المغذي الغائب غائب — وليس صفرًا يوهم بأنه مقيس. |
| 12 | ar | manual | المستوى معروض لتقرر بيانات القرار الذي ستسجّله. | المستوى معروض لتحكم على البيانات التي ستسجّلها. |
| 13 | ar | manual | والمدرب المسنَد له. | والمدرب المسنَد إليه. |
| 14 | ar | manual | يبقى المرجع الذي ترسم منه هذه الصفحة | يبقى المرجع الذي تعتمد عليه هذه الصفحة |

**`src/lib/diet-plan-matrix.ts`** (3)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | en | empty-intensifier | meals that resemble an actual life | meals that resemble real life |
| 2 | en | operational:ai-tell-words | a day that passes quietly | a day that passes easily |
| 3 | en | empty-intensifier | your food life genuinely works better inside it | your food life works better inside it |

**`src/lib/evo-faq.ts`** (2)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | en | contrast-reveal | to your plans dashboard as full plans you can manage, not just chat text." | to your plans dashboard as full plans you can manage." |
| 2 | ar | contrast-reveal | كخطط كاملة قابلة للإدارة، لا مجرد نص في محادثة." | كخطط كاملة قابلة للإدارة." |

**`src/lib/evo-followup.ts`** (1)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | manual | كغ) — تثبيت الوزن مرحلة وليس هدفًا نهائيًا؛ سجّل قياسك الأسبوعي ولنعدّل معًا.` | كغ) — هل الحفاظ على الوزن هو هدفك؟ سجّل قياسك الأسبوعي ولنعدّل معًا.` |

**`src/lib/faq-content.ts`** (1)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | manual | مرخّصة بانفتاح | مفتوحة الترخيص |

**`src/lib/health-metrics-i18n.ts`** (1)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | latin-in-ar | baselineTitle: "نقطة البداية vs الحالي" | baselineTitle: "نقطة البداية مقابل الحالي" |

**`src/lib/i18n.tsx`** (31)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | en | exclamation | "auth.accountCreated": "Account created! Welcome aboard." | "auth.accountCreated": "Account created. Welcome aboard." |
| 2 | ar | exclamation | "auth.accountCreated": "تم إنشاء الحساب! أهلًا بك." | "auth.accountCreated": "تم إنشاء الحساب. أهلًا بك." |
| 3 | ar | manual | "dash.errorLoad": "تعذر تحميل لوحتك. تحقق من اتصالك ثم أعد المحاولة." | "dash.errorLoad": "تعذر تحميل لوحة تحكمك. تحقق من اتصالك ثم أعد المحاولة." |
| 4 | en | manual | "q.subtitle": "Help your coach build the perfect plan for you." | "q.subtitle": "Help your coach build a plan that fits you." |
| 5 | ar | manual | "q.subtitle": "ساعد مدربك في بناء الخطة المثالية لك." | "q.subtitle": "ساعد مدربك في بناء خطة تناسبك." |
| 6 | en | exclamation | "q.submitted": "Questionnaire submitted! Your coach will review it." | "q.submitted": "Questionnaire submitted. Your coach will review it." |
| 7 | ar | exclamation | "q.submitted": "تم إرسال الاستبيان! سيراجعه المدرب." | "q.submitted": "تم إرسال الاستبيان. سيراجعه المدرب." |
| 8 | en | exclamation | "q.nutritionSaved": "Nutrition questionnaire saved! Now let's do your fitness questionnaire." | "q.nutritionSaved": "Nutrition questionnaire saved. Now complete your fitness questionnaire." |
| 9 | ar | exclamation | "q.nutritionSaved": "تم حفظ استبيان التغذية! فلنكمل باستبيان اللياقة." | "q.nutritionSaved": "تم حفظ استبيان التغذية. أكمل الآن استبيان اللياقة." |
| 10 | en | exclamation | "q.allSubmitted": "Both questionnaires submitted! Your coach will review them." | "q.allSubmitted": "Both questionnaires submitted. Your coach will review them." |
| 11 | ar | exclamation | "q.allSubmitted": "تم إرسال الاستبيانين! سيراجعهما المدرب." | "q.allSubmitted": "تم إرسال الاستبيانين. سيراجعهما المدرب." |
| 12 | en | exclamation | "prog.noEntries": "No check-ins yet. Add your first one!" | "prog.noEntries": "No check-ins yet. Add your first one." |
| 13 | ar | exclamation | "prog.noEntries": "لا توجد مراجعات بعد. أضف أول واحدة!" | "prog.noEntries": "لا توجد مراجعات بعد. أضف أول مراجعة." |
| 14 | en | exclamation | "prog.noPhotos": "No photos yet. Upload your first one!" | "prog.noPhotos": "No photos yet. Upload your first one." |
| 15 | ar | exclamation | "prog.noPhotos": "لا توجد صور بعد. ارفع أول صورة!" | "prog.noPhotos": "لا توجد صور بعد. ارفع أول صورة." |
| 16 | ar | manual | "plans.subtitle": "خطط وجباتك وتمارينك من فريق Alkemos." | "plans.subtitle": "خطط وجباتك وتمارينك من Alkemos." |
| 17 | en | exclamation | "plans.swaps.mealSwapped": "Meal swapped!" | "plans.swaps.mealSwapped": "Meal swapped." |
| 18 | ar | exclamation | "plans.swaps.mealSwapped": "تم استبدال الوجبة!" | "plans.swaps.mealSwapped": "تم استبدال الوجبة." |
| 19 | en | exclamation | "plans.swaps.exerciseSwapped": "Exercise swapped!" | "plans.swaps.exerciseSwapped": "Exercise swapped." |
| 20 | ar | exclamation | "plans.swaps.exerciseSwapped": "تم استبدال التمرين!" | "plans.swaps.exerciseSwapped": "تم استبدال التمرين." |
| 21 | en | exclamation | "admin.approvedToast": "Subscription approved and activated!" | "admin.approvedToast": "Subscription approved and activated." |
| 22 | ar | exclamation | "admin.approvedToast": "تمت الموافقة على الاشتراك وتفعيله!" | "admin.approvedToast": "تمت الموافقة على الاشتراك وتفعيله." |
| 23 | en | manual | "coach.datesAutoHint": "The dates are calculated automatically from the selected duration — manual editing is no longer needed." | "coach.datesAutoHint": "The start and end dates are calculated automatically from the selected duration, and if the client already has an ac |
| 24 | en | manual | "Every subscription includes a personalized nutrition strategy, custom workout program, continuous progress tracking, and professional coach | "Every subscription includes a personalized nutrition strategy, custom workout program, continuous progress tracking, and professional coach |
| 25 | ar | manual | "كل اشتراك يتضمن استراتيجية تغذية مخصصة، برنامج تمارين مخصص، تتبع مستمر للتقدم، وتدريبًا احترافيًا لمساعدتك في تحقيق تحوّلك." | "كل اشتراك يتضمن استراتيجية تغذية مخصصة، برنامج تمارين مخصص، تتبع مستمر للتقدم، وتدريبًا احترافيًا." |
| 26 | en | cap-vocabulary | "tier.starter.sub": "Perfect to begin your transformation journey." | "tier.starter.sub": "A personal plan, weekly reviews, and direct coach support." |
| 27 | ar | cap-vocabulary | "tier.starter.sub": "مثالي لبدء رحلة التحول." | "tier.starter.sub": "خطة مخصصة ومراجعات أسبوعية ودعم مباشر من المدرب." |
| 28 | en | em-dash-short-copy | "checkout.pay": "I've paid — activate my subscription" | "checkout.pay": "I've paid. Activate my subscription" |
| 29 | ar | em-dash-short-copy | "checkout.pay": "دفعت — فعّل اشتراكي" | "checkout.pay": "دفعت، فعّل اشتراكي" |
| 30 | en | exclamation | "checkout.activated": "Subscription activated! Welcome aboard." | "checkout.activated": "Subscription activated. Welcome aboard." |
| 31 | ar | exclamation | "checkout.activated": "تم تفعيل الاشتراك! أهلًا بك." | "checkout.activated": "تم تفعيل الاشتراك. أهلًا بك." |

**`src/lib/macro-accuracy-guide.ts`** (8)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | en | em-dash-short-copy | h1En: "Macro Tracking Accuracy — Why the Numbers Differ | h1En: "Macro Tracking Accuracy: Why the Numbers Differ |
| 2 | ar | em-dash-short-copy | h1Ar: "دقة تتبع الماكروز — لماذا تختلف الأرقام وكيف | h1Ar: "دقة تتبع الماكروز: لماذا تختلف الأرقام وكيف |
| 3 | en | operational:ai-tell-words | do the reverse and you quietly under-eat. | do the reverse and you under-eat. |
| 4 | ar | operational:ai-tell-words | تأكل أقل مما تظن بهدوء. | تأكل أقل مما تظن. |
| 5 | ar | manual | وهذا الثبات هو بالضبط الخاصية التي تعتمد عليها | وهذا الثبات هو بالضبط ما تعتمد عليه |
| 6 | ar | manual | فاستهلاكك الحقيقي عند حد التوازن | فاستهلاكك الحقيقي عند مستوى التثبيت |
| 7 | ar | manual | يعني أن استهلاكك الحقيقي عند حد التوازن | يعني أن استهلاكك الحقيقي عند مستوى التثبيت |
| 8 | ar | manual | وللأطعمة الكلية سجّل | وللأطعمة الكاملة سجّل |

**`src/lib/memberships-faq.ts`** (1)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | manual | مرخّصة بانفتاح | مفتوحة الترخيص |

**`src/lib/memberships.ts`** (2)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | em-dash-short-copy | taglineAr: "مجاني للأبد — مجموعة كاملة من الأدوات الأساسية" | taglineAr: "مجاني للأبد: مجموعة كاملة من الأدوات الأساسية" |
| 2 | en | em-dash-short-copy | taglineEn: "Free forever — a full set of essential tools" | taglineEn: "Free forever: a full set of essential tools" |

**`src/lib/notification-templates.ts`** (5)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | manual | تفضل بمراجعتها من قسم الخطط. | راجعها من قسم الخطط. |
| 2 | ar | exclamation | لا تنسَ تمارينك اليوم! الالتزام | لا تنسَ تمارينك اليوم. الالتزام |
| 3 | en | exclamation | Don't forget your workout today! Consistency | Don't forget your workout today. Consistency |
| 4 | ar | manual | تذكر متابعة نظامك الغذائي | تذكّر متابعة نظامك الغذائي |
| 5 | ar | manual | تجدد الآن للحفاظ على وصولك لكل الميزات. | جدّد الآن للحفاظ على وصولك إلى كل الميزات. |

**`src/lib/nutrition-tools-shared.ts`** (2)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | en | marketing-phrase | Everything you need to organize your nutrition and track your progress: discover foods | Organize your nutrition and track your progress: discover foods |
| 2 | ar | marketing-phrase | كل ما تحتاجه لتنظيم أكلك ومتابعة تقدمك: ابحث عن الأطعمة | نظّم أكلك وتابع تقدمك: ابحث عن الأطعمة |

**`src/lib/nutrition/weekly-card-shared.ts`** (1)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | en | cap-vocabulary | Keep logging to unlock your weekly recommendation | Keep logging to get your weekly recommendation |

**`src/lib/review-invite.ts`** (2)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | en | cap-vocabulary | a neutral place to discover the product and follow its journey." | a neutral place to discover the product and follow its launch." |
| 2 | ar | cap-vocabulary | مكان محايد لاكتشاف المنتج ومتابعة رحلته." | مكان محايد لاكتشاف المنتج ومتابعة إطلاقه." |

**`src/lib/site-content/home.ts`** (6)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | en | contrast-reveal | "You don't just count numbers — AI builds your complete plan: a weekly workout split with its exercises and sets, | "AI builds your complete plan from your numbers: a weekly workout split with its exercises and sets, |
| 2 | ar | contrast-reveal | "الأرقام وحدها لا تكفي — الذكاء الاصطناعي يبني لك الخطة كاملة: نظامًا تدريبيًا أسبوعيًا | "يبني الذكاء الاصطناعي خطتك كاملة من أرقامك: نظامًا تدريبيًا أسبوعيًا |
| 3 | en | cap-vocabulary | Memberships are completely optional, unlocking higher AI plan limits, | Memberships are completely optional; they add higher AI plan limits, |
| 4 | en | manual | a: "Absolutely. Every movement is paired with clear visual form cues | a: "Yes. Every movement is paired with clear visual form cues |
| 5 | ar | manual | a: "نعم بالتأكيد. كل تمرين مصحوب بصور توضيحية | a: "نعم. كل تمرين مصحوب بصور توضيحية |
| 6 | ar | manual | وأنشئ حسابًا مجانيًا لتحفظ خططك للأبد وتجدها على جميع أجهزتك. | وأنشئ حسابًا مجانيًا لتحفظ خططك وتجدها على جميع أجهزتك. |

**`src/lib/site-content/static-pages.ts`** (1)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | manual | وكل مقال يعرض حالة مراجعته وتواريخها بصراحة على صفحته. | وكل مقال يعرض حالة مراجعته وتواريخه على صفحته. |

**`src/lib/tool-article-links.ts`** (23)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | en | em-dash-short-copy | across the week — higher on training days | across the week: higher on training days |
| 2 | en | em-dash-short-copy | made of — the recomposition answer. | made of: the recomposition answer. |
| 3 | ar | em-dash-short-copy | مكوّنات وزنك — إجابة إعادة التشكيل. | مكوّنات وزنك: إجابة إعادة التشكيل. |
| 4 | en | em-dash-short-copy | keeps your split honest — palm, fist, thumb portions. | keeps your split honest: palm, fist, thumb portions. |
| 5 | ar | manual | الذي يحفظ عدلك صادقًا — الكف والقبضة والإبهام. | الذي يحفظ توزيعك صادقًا: الكف والقبضة والإبهام. |
| 6 | en | em-dash-short-copy | to training blocks — cutting, maintenance, building. | to training blocks: cutting, maintenance, building. |
| 7 | ar | em-dash-short-copy | كتل التدريب — تنشيف وتثبيت وبناء. | كتل التدريب: تنشيف وتثبيت وبناء. |
| 8 | en | em-dash-short-copy | week by week — and what your percentage | week by week, and what your percentage |
| 9 | en | em-dash-short-copy | per training hour — and how to replace it. | per training hour, and how to replace it. |
| 10 | en | em-dash-short-copy | raise your fluid needs — time them and drink for them. | raise your fluid needs: time them and drink for them. |
| 11 | ar | manual | من السوائل — نوّقها واشرب لأجلها. | من السوائل: وقّتها واشرب وفقًا لها. |
| 12 | en | em-dash-short-copy | a fixed macro split — the 1800-calorie template. | a fixed macro split: the 1800-calorie template. |
| 13 | ar | em-dash-short-copy | عدّ ثابت للماكرو — قالب السعرات المحدد. | عدّ ثابت للماكرو: قالب السعرات المحدد. |
| 14 | en | em-dash-short-copy | around the training window — 7 easy recipes | around the training window: 7 easy recipes |
| 15 | ar | em-dash-short-copy | حول نافذة التدريب — سبع وصفات | حول نافذة التدريب: سبع وصفات |
| 16 | en | em-dash-short-copy | into a full day — fast, high-protein | into a full day: fast, high-protein |
| 17 | ar | manual | إلى يوم كامل — سريعة وعالية البروتين بلا مطباخ طويل. | إلى يوم كامل: سريعة وعالية البروتين بلا جلسة طبخ طويلة. |
| 18 | en | em-dash-short-copy | around home sessions — and designing a diet | around home sessions, and designing a diet |
| 19 | ar | em-dash-short-copy | جلسات المنزل — وتصميم نظام | جلسات المنزل وتصميم نظام |
| 20 | en | em-dash-short-copy | splits are built from — day by day. | splits are built from, day by day. |
| 21 | ar | em-dash-short-copy | للمتوسطين — يومًا بيوم. | للمتوسطين يومًا بيوم. |
| 22 | en | em-dash-short-copy | Two ready 4-day templates — the classic | Two ready 4-day templates: the classic |
| 23 | ar | em-dash-short-copy | بأربعة أيام — الحل الوسط | بأربعة أيام: الحل الوسط |

**`src/lib/workout-programs.ts`** (9)

| # | لغة | العدسة | قبل | بعد |
|---|---|---|---|---|
| 1 | ar | cap-vocabulary | الذين يبدأون رحلتهم من المنزل. | الذين يبدأون تدريبهم من المنزل. |
| 2 | en | cap-vocabulary | Perfect for beginners starting their fitness journey at home. | Suited to beginners who are starting out at home. |
| 3 | ar | manual | ومتابعتها من أي جهازك. | ومتابعتها من أي جهاز لديك. |
| 4 | ar | manual | عضلات الجذع تستشف بين الجلسات | عضلات الجذع تستشفى بين الجلسات |
| 5 | en | manual | add 5 seconds each week all sets complete with clean position; | add 5 seconds each week in which every set completes with clean position; |
| 6 | ar | manual | هذا الخطي يعمل عند المبتدئ الحقيقي | هذا التدرج الخطي يعمل عند المبتدئ الحقيقي |
| 7 | ar | dialect-strong | لنواقص مثل السمانة وعضلات الجذع؟ | لنواقص مثل عضلات الساق والجذع؟ |
| 8 | ar | dialect-strong | أربع مجموعات سمانة نهاية يوم الأرجل | أربع مجموعات لعضلات الساق نهاية يوم الأرجل |
| 9 | en | empty-intensifier | you are at a genuinely strong place | you are at a strong place |

## 6. بنود المالك (كلها محلولة — الحسم والأدلة في §6.1)
- **A1-commercial:** Brand tagline «The smart, all-in-one fitness & nutrition platform» / «منصة اللياقة والتغذية الذكية المتكاملة» carries the all-in-one marketing phrase; it is the site-wide OG default across buckets, so it needs one owner-level decision (left as is; coaching page L509).
- **A1-commercial:** Coaching page EN says EVO has 'cross-session memory' while memberships.ts says 'persistent memory' (AR identical); left.
- **A1-commercial:** memberships-faq AR says coaching is «منفصلة تمامًا عن العضويات» although coaching is listed as a membership tier; left.
- **A1-commercial:** workout-programs.ts: dialect word inside a protected exercise-name field («عقلة (لو متاح)») and gym-slang exercise names (هايبر، هيب ثرست…) were NOT edited (content law §3.5 protects exercise names/sets/reps/order).
- **A1-commercial:** Program names and day titles with em-dashes (e.g. «Fat Loss — Home HIIT», «HIIT — Full Body», «Push — Chest + …») and SEO query-shaped anchors on /diet-plan were left as product/structure names.
- **A1-commercial:** ~120 em-dash hits in SEO metadata titles/OG texts were left per rule 6.
- **A1-commercial:** for-coaches/register EN: 'the platform records every move for all three parties' is a vague claim I could not verify; left.
- **A1-commercial:** «التدريب الأونلاين» / «أونلاين» kept as the site's established Arabic term (SEO keyword), though «عن بُعد» is purer MSA.
- **A1-commercial:** affiliate-disclosure/page.tsx L80 (trailing-pile-on) and the remaining affiliate libs/pages were not reviewed in context — see classification.
- **A2-tools-calc:** *(حُسم 2027-01-01 — §10 بند 4: وُحِّد المصطلح على «الكتلة الخالية من الدهون» في خمسة ملفات)* Lean mass has three Arabic renderings site-wide: UI 'كتلة صافية' (body-fat page, pinned by test; result-png-export; send-email; tool-chain-bridge), 'الكتلة الخالية من الدهون' (reference content, now unified there), and 'الكتلة العضلية' (health-metrics-i18n). A single term should be chosen site-wide.
- **A2-tools-calc:** Latin eponyms (Mifflin-St Jeor, Harris-Benedict, Katch-McArdle, Hodgdon/Beckett, Devine/Hamwi/Robinson, Atwater, Jackson-Pollock, Bod Pod) stay bare in AR prose: they are allow-listed (TOOL_LATIN_ALLOWLIST) and citation lines depend on them. The AR metadata already uses the house pattern 'ميفلين-سانت جيور (Mifflin-St Jeor)'; a site-wide transliteration+gloss pass is an owner call.
- **A2-tools-calc:** AR OG description in src/app/(ar)/ar/tools/layout.tsx says 'لمساعدتك في رحلتك' (journey); metadata left untouched per rule 6.
- **A2-tools-calc:** macro-accuracy-guide.ts FAQ hardcodes '148,042' (EN+AR) while the module header says counts come from CATALOG_TOTAL_ROWS; may drift. Number left untouched.
- **A2-tools-calc:** EN download button reads 'JSON' while AR reads 'تحميل JSON' on three pages (water-tracker, meal-planner, workout-planner); site-wide, left for a cross-bucket decision.
- **A2-tools-calc:** macro-calculator.ts EN paragraphs intentionally embed Arabic search queries («حساب الماكروز للتخسيس» etc.) for GEO; left.
- **A2-tools-calc:** AR tool-name variants coexist: 'حاسبة BMI' / 'حاسبة الدهون' (export card, evo, email, profile) vs H1 names 'حاسبة مؤشر كتلة الجسم' / 'حاسبة نسبة الدهون'; left.
- **A2-tools-calc:** Status toasts with ✅ ('Saved ✅', 'تم حفظ السجل ✅') are a site-wide convention (SaveResultButton); left. Only the goal badge's '!' and 🎉 were removed.
- **A2-tools-calc:** AR 'لحمل تدريب رياضي محترف' adds 'professional' where EN says 'athlete's training load'; minor parity, left.
- **A2-tools-calc:** tool-article-links anchorEn 'Lose belly fat without losing muscle — 4-week plan' mirrors the published article title; em dash left.
- **A3-tools-plan:** {"file": "src/app/(en)/workout-tracker/content.ts", "line": 81, "issue": "AR FAQ lists 'مخططا الذكاء الاصطناعي' among the 8 free tools while the same page states AI generation is a subscriber feature; the EN twin does not list the tools. Not touched."}
- **A3-tools-plan:** {"file": "src/lib/content/meal-planner.ts", "line": 59, "issue": "AR said the essentials are 'always free' (دائمًا) where EN says 'free by design'; I aligned AR to the weaker EN claim. Confirm if 'always' was an intended promise."}
- **A3-tools-plan:** {"file": "src/app/(en)/workout-tracker/page.tsx", "line": 179, "issue": "AR hero said 'a quarter hour of planning' where EN says 'one planning session'; I aligned AR to EN. Confirm if the 15-minute figure is a real measurement."}
- **A3-tools-plan:** {"file": "src/lib/content/meal-planner.ts", "line": 15, "issue": "AR uses بالغرامات for 'in grams' throughout (غرامات also reads as 'fines'). Consistent vocabulary choice, left as is."}
- **A3-tools-plan:** {"file": "src/lib/content/workout-planner.ts", "line": 40, "issue": "EN source line names Alkemos; AR source line says 'in this site' without the brand name. Left as is."}
- **A3-tools-plan:** {"file": "src/lib/content/workout-planner.ts", "line": 462, "issue": "AR FAQ added 'and intermediates' to the maintenance claim; removed to match EN. Confirm which is intended."}
- **B-member:** API route source comments quote owner directives in Egyptian dialect; they are not user-facing and were left untouched.
- **B-member:** 'أدمن' in admin/staff messages kept as the role label used across the admin UI; only 'الإيميل' was changed.
- **B-member:** Supabase (AppLayout demo banner) and PDF/CSV (SaveResultButton, DiaryView) are technical identifiers/acronyms inside Arabic and were left per the content law.
- **B-member:** PlansView L704-905 is the HTML/PDF export template (markup + Arabic report copy + medical disclaimer); left untouched as an export document, not page copy.
- **B-member:** CheckoutView AR 'الدفع عبر PayPal سريع وآمن' is a product claim about payment; left as is (flag for owner if the safety promise should be softened).
- **B-member:** Em-dashes in status lines and 'تم/يتم' status messages were left alone per the brief.
- **B-member:** DietPlanDayActions L114/L115: the 'without leaving the page / دون مغادرة الصفحة' pair was restated as what happens on both languages; the follow-on status line (L140-141, 'You'll stay on this page') still repeats the point — owner may drop one.
- **C-coach-admin:** AffiliateProgramView L901 (AR) vs L1065 (EN): EN states today's commission is paid once and automatic renewals do not exist; AR omits both — commission fact left untouched, owner to align.
- **C-coach-admin:** CoachClientView L3108 AR adds '(خطة التدريب تحفظ الماكروز)' next to EN 'nothing persists into the plan item' — likely should read التغذية; unverified, untouched.
- **C-coach-admin:** AffiliateStoreAutomationView uses 'تشغيلة' (~10x) for a run — colloquial derivation, left as the owner's term.
- **C-coach-admin:** 'Leads' is the Arabic feature name of /admin/leads (nav 'Leads الأدوات'); only casing unified (Leads/Lead) — owner may prefer an Arabic term.
- **C-coach-admin:** Em-dash 'status — detail' idiom left across admin/coach UI (~190 lens hits): terse house style, a period does not read better.
- **C-coach-admin:** Admin identifiers left inside Arabic: الـ slug, الـ schema, برومبت, كابشن, السيو, HTML/ASIN/CSV/QR.
- **C-coach-admin:** AffiliateProgramView L1114 EN 'Personal Coaching' vs AR 'اشتراك التدريب الأونلاين' — product name parity, untouched.
- **C-coach-admin:** AdminExternalPlansView L449 'no account needed, no cap' and AffiliateStoreEditorView policy negation pairs — factual/policy absences, kept.
- **C-coach-admin:** Diet option names 'تنشيف/بحري' in AdminExternalPlansView left as product names.
- **الرئيسية (`src/components/views/LandingView.tsx`):** كانت تَعِد «تُضاف وصفة جديدة كل يوم» وهذا يناقض إيقاع النشر المعتمد (زوج وصفات كل 14 يومًا، توضيح المالك 2026-12-31) — حُذف الوعد المتقادم بدل إعادة صياغة إيقاع؛ إن أراد المالك ذكر الإيقاع صراحةً فهو قراره.
- **صفحة EVO (`src/app/(en)/evo/page.tsx`):** *(حُسم 2027-01-01 — §10 بند 2: الإبقاء على العبارة بقرار المالك)* عبارة «اشتراك واحد. كل الخدمات.» ادعاء غير مقيّد بينما تختلف حدود بريميوم وبرو (4 مقابل 8 توليدات شهريًا) — تُركت كما هي؛ قرار المالك: هل تُصاغ «كل الميزات بحدود باقتك»؟
- **عناوين الإشعارات (`src/lib/notification-i18n.ts`, `src/lib/referral.ts`):** تحمل علامات تعجب ومثبّتة باختبارات (`admin-notification-i18n.test.ts`) — تُركت (نوع مختلف: عناوين إشعارات احتفالية بطبيعتها).
- **`auth.signup.subtitle` «ابدأ تحوّلك اليوم / Start your transformation today»**: عبارة تسويقية عامة لكنها صوت المالك؛ تُركت. البديل الممكن (يحتاج تأكيد المالك): ذكر ما يمنحه الحساب المجاني فعلًا.
- **`feat.maxAccountability` «أقصى درجات المساءلة»**: ادعاء غير قابل للإثبات في مقارنة الباقات — وصف ميزة من المالك، تُرك.

**بنود جولة الإغلاق (إعادة كتابة الصفحات الثلاث ومراجعة الأسئلة الشائعة) — رصدها المحررون 2027-01-01 ولم تُمسّ:**
- **water-tracker (`src/lib/content/water-tracker.ts`):** خلية الجدول «لبن كامل» أُبقيت كما هي («لبن» قد يُفهم كالزبادي في بعض الأقاليم، و«حليب كامل الدسم» أوضح — قرار المالك). حقائق لم يُتحقق منها ولم تُمسّ: نسبة الماء في العضلة (نحو 75%) وفي النسيج الدهني (10–30%)، إطراح الكلى السليمة 0.8–1.0 لتر/ساعة، تعويض 1.5 لتر لكل كيلوغرام عرق، 5–8 سعرة لكل 500 مل لتسخين الماء البارد؛ والأمثلة الزمنية («الأربعاء/الخميس عند 60%»، «الثالثة فجرًا»، «قبل السادسة مساءً») توضيحية لا بيانات. الجملة الاستعارية في سؤال البشرة («وعود بائع الماء أقل الوعود ترطيبًا») استُبدلت في اللغتين بجملة مباشرة تحمل الشك نفسه؛ يُعاد الأصل بطلب المالك.
- **meal-planner (`src/lib/content/meal-planner.ts`):** أزرار الواجهة العربية تقول «الجدول» (اسم الجدول / حفظ الجدول / تم حفظ الجدول) والمحتوى المرجعي يقول «الخطة» — التوحيد إلى «الخطة» مرغوب ويحتاج عنوانًا أطول مثل «حفظ خطة الوجبات» (قرار المالك). ادعاء «الخطط الموثقة تُتبع نحو ضعف النوايا في أبحاث تغيير السلوك» بلا مصدر مسمّى في النص — أُبقي بنفس القوة دون اختلاق مصدر؛ إضافة استشهاد قرار المالك. سؤال رمضان فُهم بمعنى الشهر كله وليس أسبوعًا بعينه؛ يُصحَّح إن كان المقصود أسبوعًا.
- **workout-planner (`src/lib/content/workout-planner.ts`):** مقدمة المثال التطبيقي خلطت أسبوعًا من ثلاثة أيام مع «كل عضلة رئيسية مرتين في أسبوع من ستة أيام» — أُعيدت صياغتها باللغتين على أن تكرار الأيام الثلاثة مرتين يعطي أسبوعًا من ستة أيام وكل عضلة رئيسية مرتين (المعنى نفسه مع توضيح الشرط؛ يُؤكَّد). سؤال «كم مجموعة لكل مجموعة عضلية أسبوعيًا» غامض في الإنجليزية («قرب الحد الأدنى للمبتدئين ويلائم الحفاظ عند الحد الأعلى») والعربية تقرأ «الحد الأعلى يكفي للحفاظ» — المعنى لم يُغيَّر؛ يُحدَّد طرف المدى المقصود للحفاظ. العناوين المحمية تحمل صياغة ذائعة ("actually drives results" / «يقود النتائج فعلًا»، "the honest role of soreness" / «الدور الصادق») — تُركت (قانون العناوين) ويمكن إعادة تثبيتها في جولة لاحقة. «الاحتراق» لـburnout — قد يفضّل المالك «الإرهاق المزمن».
- **الأسئلة الشائعة (`src/lib/faq-content.ts`):** «ما هي منصة Alkemos؟»: العربية تقول «منصة … متكاملة» بلا مقابل إنجليزي، والإنجليزية تقول "a large exercise library" بلا رقم خلف "large" وبلا مقابل عربي — قد يحذف المالك إحدى الصفتين أو يضيفها للغة الأخرى. «ما هو EVO؟»: الإنجليزية "the AI performance engine" والعربية «محرك الأداء الذكي في المنصة» — الوصفان مختلفان. «مسح الوجبات»: الإجابة تعطي مسحين يوميًا ولا توضح هل مسح صور الوجبات وقراءة ملصقات التغذية (OCR) يتقاسمان الميزانية أم لكل منهما اثنان — لم يُتحقق. وعود خدمية لم تُتحقق من الكود وتُركت: PayPal «فوري وآمن»، ومراجعة الإيصالات اليدوية «خلال 24 ساعة». أعداد الطعام 8,162 و148,042 محمية ولم تُقابل بقاعدة البيانات الحية.
- **خارج نطاق المحتوى:** نص `AGENTS.md` (القسم 8) ما زال يصف حصة الخطط المجانية بـ«free 2» والتبديلات بحصة «أسبوعية»، بينما `src/lib/memberships.ts` يعطي الحصة المجانية صفر خطط والتبديلات شهريًا — تحديث نص القانون قرار المالك.

### 6.1 حسم بنود §6 — جولة الإغلاق الثانية (2027-01-01، Africa/Cairo)
> **المنشأ:** أمر المالك 2027-01-01 «نفّذ إغلاق جميع القرارات المتبقية في §6 وفق توجيهاتي التالية» (سبعة توجيهات، التفصيل في §11). كل بند من بنود §6 أعلاه يحمل حالته هنا بدليلها؛ «لا تغيير» تعني أن البند صحيح كما هو لسبب موثّق، وليس بندًا معلّقًا.

**أ — نُفّذ في هذه الجولة (قرار المالك أو ما أثبته الكود):**

| البند | القرار | التنفيذ | الدليل |
|---|---|---|---|
| «لبن كامل» في متتبع الماء | اعتماد «حليب كامل الدسم» | خلية جدول المشروبات | `src/lib/content/water-tracker.ts` L208 |
| أزرار مخطط الوجبات «الجدول» | التوحيد على «الخطة» | «تم حفظ الخطة ✅» · «اسم الخطة (اختياري)» · «حفظ الخطة» | `src/app/(en)/meal-planner/page.tsx` L533 · L621 · L712 |
| «الاحتراق» في مخطط التمارين | اعتماد «الإرهاق المزمن» | خاتمة فقرة التقدم | `src/lib/content/workout-planner.ts` L210 |
| مثال أسبوع التمارين | اعتماد التفسير الحالي | بلا تغيير نص: تكرار الأيام الثلاثة مرتين يعطي أسبوعًا من ستة أيام | §10 بند 5 |
| طرف مدى المجموعات الكافي للحفاظ | الحد الأدنى من المدى | أُعيدت كتابة الإجابة باللغتين: الحفاظ يحتاج حجمًا أقل من البناء؛ ففي تجربة Bickel وCross وBamman (Med Sci Sports Exerc 2011، PMID 21131862) حافظ الشباب (20–35 سنة) بعد 16 أسبوعًا من التدريب على العضل الذي كسبوه حين خفّضوا حجمهم الأسبوعي إلى الثلث وإلى التسع، أما كبار السن (60–75) فلم يحتفظوا بمكاسبهم بتلك الجرعات واحتاجوا جرعة أعلى. أُضيف المصدر إلى سطر المصادر باللغتين، وأُضيف اسم Alkemos إلى السطر العربي لتكافؤ اللغتين | `src/lib/content/workout-planner.ts` L39–40 · L461–462 · الملخص مقروء من سجل PubMed |
| سؤال رمضان | المعنى المقصود في الكود والسياق | لا يوجد في الكود سلوك خاص بأسبوع بعينه (الصيام يُعالج عمومًا في قاعدة السكري بـ`src/lib/plan-clinical-safety.ts`)، والسياق كله عن شهر الصيام؛ الصياغة الحالية «وفي رمضان…» هي المقصودة — بلا تغيير | `src/lib/content/meal-planner.ts` L381 |
| ادعاء «تُتبع الخطط المكتوبة نحو ضعف ما تُتبع النوايا» | لا مصدر له → حذف | حُذف التعبير الإحصائي في اللغتين وبقيت «قيمة كتابة الخطة» | `src/lib/content/meal-planner.ts` L35–36 |
| «a large exercise library» / «منصة متكاملة» | المراجعة حسب الكود | حُذفت «large» (لا رقم يثبتها)؛ وأُضيف مقابل «متكاملة» في الإنجليزية لأنها وصف العلامة المعتمد في `src/lib/seo.ts` وتثبته جرد المسارات | `src/lib/faq-content.ts` L19 |
| وصف EVO في الأسئلة الشائعة | التوحيد مع الوصف المعتمد | الإنجليزية "the platform's intelligent performance engine" لتطابق «محرك الأداء الذكي في المنصة» | `src/lib/faq-content.ts` L20 |
| مسح صور الوجبات وقراءة ملصقات التغذية | اعتمد المالك الميزانية المشتركة 2/يوم (إجابته على استفسار الجولة) | الكود يطبّق ميزانية صور واحدة للنوعين (`MEAL_SCAN_DAILY_LIMIT = 2`)؛ النص كان يطابقها، وفُسّر بأن الميزانية «مشتركة» في اللغتين | `src/lib/meal-scan-shared.ts` · `src/app/api/ai/quota/route.ts` · `src/lib/faq-content.ts` L32 · L56 |
| نص القسم 8 من `AGENTS.md` | مطابقة العضويات الفعلية | «free 2» صارت «free 0»، وعبارة «WEEKLY quota» أُزيلت وحلّتها الحصة الشهرية الموحدة للتبديلات (free 0 · premium 8 · pro 16 · coaching 16) مع الإحالة إلى المصدر الوحيد | `AGENTS.md` L170 · L176 · ترويسة آخر تحديث |
| ذاكرة EVO في صفحة التدريب | المصدر الوحيد | "cross-session memory" صارت "persistent memory" كما في `src/lib/memberships.ts` والنسخة العربية «ذاكرة دائمة» | `src/app/(en)/coaching/page.tsx` L677 |
| «هل التدريب الأونلاين مشمول في برو؟» | المصدر الوحيد | «منفصلة تمامًا عن العضويات» تناقض إدراج التدريب كباقة؛ صارت: خطة مستقلة ليست جزءًا من برو وتشمل كل مزايا برو (وكانت الإنجليزية تفتقد هذا البند) | `src/lib/memberships-faq.ts` L41 · L95 |
| قائمة الأدوات المجانية في متتبع التمارين (العربية) | المصدر الوحيد | حُذف «مخططا الذكاء الاصطناعي» من قائمة المجاني (الباقة المجانية 0 خطط) | `src/app/(en)/workout-tracker/content.ts` L81 |
| «المنصة تسجل كل حركة لأطرافها الثلاثة» | لا يثبته الكود | «والمنصة تسجل تعبئة المحفظة وخصمها وتفعيل الاشتراك» | `src/app/(en)/for-coaches/register/page.tsx` L153–154 |
| «(خطة التدريب تحفظ الماكروز)» | يناقض الإنجليزية والسياق | «من الصنف المختار — عرض فقط، ولا يُخزَّن شيء في بند الخطة» | `src/components/views/CoachClientView.tsx` L3108 |
| زر «JSON» مقابل «تحميل JSON» | تكافؤ اللغتين | "Download JSON" في صفحتي الماء والتمارين | `src/app/(en)/tools/water-tracker/page.tsx` L548 · `src/app/(en)/workout-planner/page.tsx` L538 |
| تكرار «ستبقى في هذه الصفحة» | تحرير | حُذف التكرار في اللغتين | `src/components/diet-plan/DietPlanDayActions.tsx` L140–141 |
| «Personal Coaching» في نصوص الأفلييت | اسم الباقة في المصدر | "Coaching" في المواضع الإنجليزية الثلاثة | `src/components/views/AffiliateProgramView.tsx` · `src/lib/affiliate-faq.ts` |
| نصوص الأفلييت المخالفة للكود | المراجعة حسب الكود | «فورًا/instantly»، أول نقرة، أسماء الصرف، ادعاءات المتجر، إفصاح عملاء المدربين، لفظ الإيقاف — التفصيل في §11 | §11 |

**ب — وُجد صحيحًا فلا تغيير (السبب):**
- وصف العلامة «all-in-one / متكاملة»: وصف العلامة المعتمد في `src/lib/seo.ts`، وتثبته جرد مسارات المنصة.
- «أقصى درجات المساءلة / Maximum accountability»: وصف نسبي لباقة Elite في نظام المدربين (`src/lib/plans.ts` — أعلى باقتين)، وليس ادعاءً مطلقًا.
- وعد مراجعة الإيصال اليدوي «خلال 24 ساعة»: وعد خدمي معتمد في كل أسطح الموقع (`src/components/views/CheckoutView.tsx` · `src/app/llms-full.txt/route.ts`) — أُبقي؛ ووصف PayPal «سريع وآمن» أُبقي بتوجيه المالك.
- أعداد الطعام 8,162 و148,042: مطابقة للرقم المنشور في `src/lib/comparisons.ts` وللكاناري `src/lib/__tests__/marketing-msa-surface.test.ts`؛ لم تُقابل بقاعدة البيانات الحية في هذه الجولة. الرقم الثابت نفسه في دليل دقة الماكروز من نوعه (استيراده من ثابت واحد تقني لا تحريري).
- «free by design» بدل «always free» و«جلسة تخطيط» بدل «ربع ساعة»: الادعاء الأضعف هو المثبت — أُبقي.
- العناوين المحمية («actually / honest»)، أسماء البرامج وأيامها وشرطاتها، شرطات عناوين SEO وOG، وصف OG «رحلتك»، أسماء التمارين بلهجتها (قانون حماية أسماء التمارين): محمية بقوانين العناوين والوصف التعريفي أو بحماية أسماء التمارين.
- المصطلحات المعتمدة: «أونلاين» (مصطلح بحثي)، «بالغرامات» (توحيد لفظي)، «تشغيلة» و«Leads» و«أدمن» (مصطلحات المالك)، أسماء الأدوات القصيرة مقابل عناوينها الكاملة، معرّفات الإدارة اللاتينية، رمز ✅ في رسائل الحفظ (اصطلاح عام)، الشرطة في سطور الحالة، أسماء خيارات النظام «تنشيف/بحري»، استثناءات الخطط الخارجية «بلا حساب ولا سقف» (مثبتة: الرفع اليدوي غير المحدود)، تعليقات API باللهجة (غير موجّهة للقارئ)، قالب تصدير PDF في PlansView (مستند لا نص صفحة)، عنوان صفحة متتبع الماء مقابل عنوانها التعريفي (استهداف كلمات مفتاحية).
- «ابدأ تحوّلك اليوم»: جملة تسويقية بصوت المالك لا ادعاء وقائع؛ وعناوين الإشعارات بعلامات التعجب معتمدة سابقًا.
- وقائع متتبع الماء العلمية (نسبة الماء في العضلة، إطراح الكلى، تعويض السوائل…): وقائع علمية محمية بقانون حماية المعلومات؛ لم يُعد التحقق منها في مهمة محتوى.
- «لحمل تدريب رياضي محترف»: غير موجودة في المصدر الحالي.
- وصف OG لصفحة الأفلييت (الإنجليزية بلا «عبر رابطك»): محمي بتثبيت «scope discipline» في `src/lib/__tests__/affiliate-p0e.test.ts`.

**ج — يبقى خارج نطاق المحتوى (قرار تقني أو منتج، لا نص):**
- كتلة `ui.link` في `src/components/views/AffiliateToolkit.tsx` غير معروضة أصلًا، وملاحظتها تناقض وظيفة رابط الإحالة — كود ميت ينتظر تنظيفًا تقنيًا.
- لا يوجد مسار عربي للمتجر (/ar/affiliate-store) — قرار منتج.
- الإيقاف الفعلي للحسابات المخالفة غير منفَّذ في الكود؛ النص يقول «نحتفظ بالحق في الإيقاف» ولا يعد بأتمتة — تنفيذ تشغيلي.

## 7. مرشحو إعادة كتابة (مرحلة محتملة بأمر مالك)
**قرار المالك 2027-01-01:** أُعيدت كتابة صفحات `/tools/water-tracker` و`/meal-planner` و`/workout-planner` بالعربية والإنجليزية بجودة تحريرية (التنفيذ والأدلة في §10). لم يتبقَّ مرشح آخر لإعادة الكتابة داخل النطاق الحالي.

## 8. التحقق
- **الحراس قبل/بعد:** حراس المقارنة (تعددية الأرقام · المسارات · عدد السلاسل · وسوم JSX · مفاتيح i18n) = 0 خرق على الشجرة كاملة (862 ملفًا) وعلى كل مجموعة ملفات على حدة.
- **أداة المستودع الرسمية:** `scripts/blog-runner/style-audit.mts` نجحت 26/26 على ملفات مجموعة الرئيسية/القواميس (13 ملفًا × لغتين).
- **البطارية:** `npx tsc --noEmit` 0 أخطاء · `npx eslint .` 0 أخطاء (تحذيران سابقان موجودان قبل المهمة) · Vitest: التشغيلة الكاملة الأولى 393/399 ملفًا؛ الملفات الستة الفاشلة كانت كاناريات تُثبت نصوصًا عُدّلت: أُعيدت 4 تعديلات تجميلية (إزالة شرطة/مرادف) إلى نصها الأصلي حفاظًا على الكاناري، وأُعيد تثبيت سطرين لأن تغييرهما مقصود (`auth-phone-optional-dc` ، `catalog-browse-discovery`)، وأصبحت تاجزة 211/211 عند إعادة تشغيلها · `npx next build` exit 0.
- **النشر الحي:** يُسجّل في مدخل worklog بعد الدفع (§12.2 VERIFY-PUBLISHED).

## 9. التقدم
- 2027-01-01 03:05: الجرد الكامل والمراجعة والتحرير النقطي باللغتين على كل النطاق؛ الخطة مُنشأة والتوثيق محدَّث (worklog · STATE · docs/README · README).
- 2027-01-01 07:38: جولة الإغلاق مكتملة (§10) — القرارات المعتمدة السبعة منفَّذة، وبوابة التوثيق أُصلحت، والنشر والتحقق الحي موثَّقان بملحق التحقق (الكوميتات 049cfb43 · 6e47f09 · f7b21a6d). بنود §6 كلها محلولة الآن في §6.1 (جولة الإغلاق الثانية)، والمراحل المستقلة أدناه.
- 2027-01-01 18:30: جولة الإغلاق الثانية (§11) — توجيهات المالك السبعة منفَّذة وكل بنود §6 محلولة في §6.1؛ الأسرة المتبقية الوحيدة للمراحل المستقلة هي المحتوى التحريري للمدونة والوصفات والتمارين والأطعمة (عدا نصوص الأفلييت فيها فقد رُوجعت).
- 2027-01-01 (مساءً): أمر المالك بالمراحل الأربع المستقلة — الجرد والتنفيذ في §12: 12.1 المدونة والمؤلفون ✓ · 12.2 الوصفات ✓ · 12.3 التمارين ✓ · 12.4 الأطعمة ✓ — المراحل الأربع مكتملة تحريريًا (التحقق بعد النشر بالملحق أدناه).

## 10. جولة الإغلاق — 2027-01-01 (Africa/Cairo): القرارات المعتمدة وتنفيذها
> **المنشأ:** أمر المالك 2027-01-01 «استكمل إغلاق خطة SITE-PAGES-REWRITING-PLAN … القرارات المعتمدة — نفّذها دون طلب موافقة جديدة». البداية من `origin/main` = b8f533a9 (المرحلة 616). الكوميت اللاحق للبند 11 هو كوميت لاحق ضمن المهمة نفسها (Worklog: SITE-PAGES-REWRITING-CLOSURE-2027-01-01).

| # | قرار المالك / عائق | التنفيذ | الدليل |
|---|---|---|---|
| 1 | وتيرة الوصفات كل 14 يومًا **إجراء مؤقت** لإصلاح آثار تعديلات سابقة، وليست سياسة نشر دائمة | لم يُبدَّل أي ثابت نشر ولا أي قانون إيقاع؛ سُجِّل القرار هنا فقط. الصفحة الرئيسية لا تحمل الآن أي وعد بوتيرة (حُذف سابقًا وعد «وصفة كل يوم» المتقادم) فهي صحيحة تحت أي سياسة | §6 (بند الرئيسية) · لا تغيير كود |
| 2 | الإبقاء على عبارة EVO «اشتراك واحد. كل الخدمات.» | أُبقيت كما هي؛ سُحب البند من قائمة قرارات المالك | `src/app/(en)/evo/page.tsx` بلا تغيير في الجولة |
| 3 | اعتماد تعديل إشعارات EVO العربية لتطابق الإنجليزية دلاليًا | التعديل المطبَّق سابقًا في `src/lib/evo-followup.ts` (سطر الوزن الثابت: سؤال عما كان الحفاظ على الوزن هو الهدف بدل التقرير بأنه «مرحلة وليس هدفًا») معتمد | سجل قبل/بعد §5 (`src/lib/evo-followup.ts`) |
| 4 | توحيد الترجمات العربية الثلاث لمصطلح Lean mass | وُحِّد على «**الكتلة الخالية من الدهون**» (الترجمة الدقيقة التي يعرّفها محتوى حاسبة الدهون نفسه؛ «الكتلة العضلية» تُترك حيث يعنيها mass العضلية فعلًا) في: صفحة حاسبة الدهون · `src/lib/result-png-export.ts` · `src/app/api/send-email/route.ts` · `src/lib/tool-chain-bridge.ts` · `src/lib/health-metrics-i18n.ts` — مع إعادة تثبيت كاناري `tool-chain-bridge-p1d.test.ts` (5 أسطر) | اختبارات `tool-chain-bridge-p1d` + `health-metrics-i18n`: 35/35 |
| 5 | إعادة كتابة water-tracker وmeal-planner وworkout-planner بالعربية والإنجليزية بجودة تحريرية | أُعيدت كتابة المحتوى المرجعي والنص المضمّن للصفحات الثلاث باللغتين: **water-tracker** — عربية 38 من 69 سلسلة نثرًا فصيحًا أصيلًا بدل الترجمة الحرفية (زالت الاستعارات المنقولة حرفيًا: «اقتصاد الكلى»، «بائع الماء»…) وإنجليزية 32 من 67 (الشرطات 51→3) وتصحيح تكافؤ (مشروبات سكرية↔مشروبات حريرية)؛ **meal-planner** — عربية 45 سلسلة وإنجليزية 44 + 6 سلاسل واجهة (زر «Download JSON») وتوسيع نطاق التصدير في الإنجليزية ليطابق `memberships.ts` (بريميوم وبرو فأعلى)؛ **workout-planner** — كل سلاسل النثر العربية والإنجليزية (الشرطات 86→1 إنجليزية و85→1 عربية) + 16 سلسلة واجهة؛ حُفظت في الثلاثة كل الأرقام والوحدات والروابط والعناوين وأسئلة FAQ والبنية وأسماء التمارين وتعليماتها | حراس المقارنة: water `files=2 changed=70 violations=0` · meal `changed=95 violations=0` · workout `changed=135 violations=0`؛ `style-audit.mts` (ar+en) خروج 0 على كل ملف؛ أعداد الكلمات بعد إعادة الكتابة: water AR 2,588→3,121 · meal EN 3,123→3,663 وAR 2,473→2,874 · workout EN 4,390→4,712 وAR 3,502→3,929؛ الاختبارات المتخصصة: water 12 ملفًا/390 · meal 18/571 · workout 10/369 — كلها ناجحة |
| 6 | مراجعة `src/lib/faq-content.ts` قراءة كاملة؛ استثناء Affiliate وتأجيله مع المدونة/الوصفات/التمارين/الأطعمة | قراءة كاملة للملف باللغتين و18 تعديلًا نقطيًا في 16 إجابة (عربية 9 · إنجليزية 7): شرطات، تراكب، أخطاء نحوية («كلاهما» بعد «أو»)، صياغة مترجمة («ميزة مشتركين»)، وتكافؤ (إضافة (OCR) للعربية)؛ الأسئلة والروابط والأرقام وأسماء الباقات لم تُمسّ · Affiliate: **مؤجَّل بقرار المالك** إلى المرحلة المستقلة (المدونة · الوصفات · التمارين · الأطعمة) — لم يُوسَّع نطاق المرحلة إليه | المقارنة `files=1 changed=16 violations=0` · style-audit ar/en خروج 0 · اختبارات الوحدات المستوردة + tool-reference-content: 4 ملفات/293 ناجحة |
| 7 | إصلاح السلاسل الثلاث المتبقية | `src/components/views/BlogEditorView.tsx` L586 «تم التوليد من الطابور!» / «Generated from the queue!» أُزيلت علامتا التعجب؛ سلسلة «الاصطنائى» المبلغ عنها في `CoachClientView.tsx` غير موجودة في المصدر الحالي ولا في النسخة السابقة للمهمة (2486944e) — لا شيء لإصلاحه | `git grep` على الشجرة الحالية و2486944e |
| 8 | فشل Docs & Schema parity | السبب: `.gitignore` قاعدة `/scripts/*` كانت تبتلع `scripts/content/site-copy-audit.mts` (المرجعان في `README.md` و`docs/README.md` صحيحان والملف غير متتبع) — أُضيف استثناء `!/scripts/content/` بأسلوب استثناءات `scripts/cf/` و`scripts/gov/`؛ لم يُلمس حارس التوثيق | `git check-ignore` يكفّ عن المطابقة · `git ls-files scripts/content/` |
| 9 | إعادة تشغيل Docs & Schema parity ثم GOV-CLOSURE | أُعيد تشغيلهما آليًا بدفعة الكوميت 049cfb43 وأصبحت البوابتان خضراوين، وأغلق البوت المدخلين SITE-PAGES-REWRITING-CLOSURE-2027-01-01 وSITE-PAGES-REWRITING-PLAN-2027-01-01 بكوميته 7182c7cb (الثاني بقانون الكوميت-الأخير لأن دفعته الأولى b8f533a9 كانت حمراء التوثيق) ومزامن «آخر كوميت متحقق منه» في STATE مع 049cfb4 | GitHub Actions على head_sha 049cfb43: Anti-regression guard (تشغيلة 53092133624) · Docs & schema parity gate (53092133696) · Migration state audit (53092133699) · Quality gate tsc/eslint/vitest (53092133723) · Deploy to AWS (53092133729) · GOV-CLOSURE (53092133734) — الستة success |
| 10 | التحقق الإنتاجي (الرئيسية وEVO بالعربية والإنجليزية — النصوص الفعلية لا رمز الحالة) | build-info الإنتاجي = 049cfb4 بعد اكتمال النشر. فُحصت النصوص الفعلية في HTML المُرسَل (طلب عادي من الحافة + طلب واحد متجاوز للكاش لكل صفحة، 2027-01-01 07:15 القاهرة). **الرئيسية:** العربية — «خطة يوم كاملة منظمة: كل وجبة…» و«أطباق صحية بمكونات موزونة بالجرام…» حاضرتان، والوعد المتقادم «وصفة كل يوم» و«وليست مجرد اقتراحات وجبات» غائبان؛ الإنجليزية — "AI builds your complete plan from your numbers" و"A structured full-day plan: every meal" حاضرتان و"not just meal suggestions" غائب. **EVO:** العنوان الفرعي المحرَّر حاضر باللغتين ("An intelligent performance engine that answers from your own data." / «محرك أداء ذكي يجيب بناءً على بياناتك.») و"not just a chatbot" غائب من نص الصفحة الإنجليزية. **كشف الفحص:** وصف EVO في البيانات المنظمة في `src/lib/seo.ts` ما زال يحمل «not just a chatbot / ليس مجرد روبوت محادثة» باللغتين (ملف لم تدركه مجموعات الجولة الأولى) — عولج في البند 11. **الكاش:** نسخة الحافة لست صفحات أدوات كانت تعرض نص ما قبل الإغلاق (تخزّنت من طلبات فحص الجلسة الأولى أثناء نافذة النشر، age≈310 ثانية) بينما الأصل يعرض النص الجديد — عولج في البند 11 (ج) | `https://alkemos.com/api/build-info` · الجدول الكامل للفحص في ملحق ما بعد النشر أدناه |
| 11 | ما كشفه الفحص الحي داخل هذه الجولة | (أ) **وصف EVO في البيانات المنظمة** `src/lib/seo.ts`: حُذف كشف التباين باللغتين («— not just a chatbot» / «— ليس مجرد روبوت محادثة») وبقيت بقية الوصف كما هي؛ الجملة التالية («يقرأ بياناتك الصحية وهدفك…» / "It reads your health data and goal…") تحمل المعنى بلا نفي. (ب) **مسح احتياطي** بالعدسات نفسها لكل ملف مصدر لم تدركه مجموعات الجولة الأولى (134 ملفًا): ما وُجد فيها خارج العائلات المستثناة إما تعليمات موجَّهة لنماذج الذكاء الاصطناعي لا نصوص للقارئ، أو إنذارات كاذبة من الكواشف («ما فيها تخطيطٌ» صياغة فصيحة، و«حاجة» بمعنى الحاجة)، أو تعبير نطاق حقيقي ("not only for lunch")، أو نسق عنوان بحث مقصود (شرطة عنوان الصفحة) — لم يُمسّ شيء منها. (ج) **كاش الحافة:** النشر يطهّر جذرَي الدخول فقط بقانون المستودع (TTL الحافة 12 ساعة)، فالصفحات الداخلية المخزّنة قبل اكتمال النشر تبقى قديمة حتى انتهاء مدتها أو تطهير مستهدف | (أ) حراس المقارنة على `src/lib/seo.ts`: files=1 changed=2 violations=0 · style-audit ar/en خروج 0 (الأرقام والروابط متطابقة) · بطارية الكوميت أدناه · (ب) `bun scripts/content/site-copy-audit.mts scan` على قائمة الملفات غير المغطاة · (ج) رؤوس cf-cache-status وage للطلبات العادية مقابل المتجاوزة |

**ملحق التحقق بعد النشر — كوميت البند 11 = 6e47f09 (قيس 2027-01-01 07:36 القاهرة):**
- **CI (head_sha 6e47f09):** Docs & schema parity gate (تشغيلة 53094284906) · Anti-regression guard (53094284948) · Migration state audit (53094284865) · Quality gate tsc/eslint/vitest (53094284891) · Deploy to AWS (53094284938) · GOV-CLOSURE (53094284926) — الستة success، وبوت الإغلاق مزامن «آخر كوميت متحقق منه» في STATE بكوميته 307e199e.
- **build-info الإنتاجي** = 6e47f09.
- **كاش الحافة — ما قبل التطهير:** الصفحات الثماني `/evo` · `/ar/evo` · `/tools/water-tracker` · `/ar/tools/water-tracker` · `/meal-planner` · `/ar/meal-planner` · `/workout-planner` · `/ar/workout-planner` كانت كلها `cf-cache-status: HIT` بعمر ≈1331 ثانية وبمحتوى قديم: الطلب العادي من الحافة يخالف الطلب المتجاوز للكاش في ست صفحات أدوات (النص قبل إعادة الكتابة)، وصفحتا EVO تحملان وصف البيانات المنظمة القديم. **العلاج:** تطهير مستهدف واحد `purge_cache` بقائمة الثماني (طلب API واحد نجح، ولا تطهير كامل — قانون «مستهدف بقصد» في deploy.sh) فصارت الثماني MISS ثم جُلبت من الأصل.
- **النصوص الفعلية بعد التطهير (طلب عادي من الحافة مقابل طلب متجاوز للكاش) — متطابقة في الصفحات العشر:**

| الصفحة | الحافة | الأصل | النتيجة |
|---|---|---|---|
| `/` · `/ar` | HIT (يطهّرها النشر) | MISS | سلاسل الجولة الأولى حاضرة (EN 1/1 · AR 2/2 من السلاسل المضافة منذ 2486944e) والمحذوفات غائبة |
| `/evo` | HIT | MISS | العنوان الفرعي المحرَّر ووصف البيانات المنظمة الجديد ("EVO is an intelligent performance engine. It reads your health data and goal…") حاضران؛ "not just a chatbot" و"not static templates" غائبان |
| `/ar/evo` | HIT | MISS | «محرك أداء ذكي يجيب بناءً على بياناتك.» ووصف البيانات المنظمة الجديد («EVO هو محرك أداء ذكي. يقرأ بياناتك الصحية وهدفك…») حاضران؛ «ليس مجرد روبوت محادثة» و«لا قوالب ثابتة» غائبان |
| صفحات الأدوات الست | HIT | MISS | سلاسل النص الجديدة حاضرة في HTML المُرسَل (water EN 1/1 · AR 5/5؛ meal EN 3/5 · AR 4/5؛ workout EN 4/5 · AR 3/5) والمحذوفات غائبة (0 في الست)؛ السلاسل غير الظاهرة تُرسَم في المكوّن بعد التحميل (رسالة ترقية الباقة ونحوها) |

- **بصمة الطلبات:** طلب `purge_cache` واحد (8 عناوين)؛ نحو 70 طلب HTML و20 طلب build-info خلال جولة التحقق كلها.
- **حدود التحقق:** ما يُرسَم بعد تفاعل المستخدم (نتيجة حاسبة الدهون وعبارة «الكتلة الخالية من الدهون (تقديرية)»، نص المشاركة، نافذة الترقية) لا يظهر في HTML المُرسَل؛ تُثبَّت هذه باختبارات الكاناري في المصدر لا بالفحص الحي.

**الاختبارات المحلية للجولة:** `npx tsc --noEmit` 0 · `npx eslint .` 0 أخطاء · `npx next build` exit 0 · الاختبارات المتخصصة للجولة (أعلاه) كلها ناجحة · تشغيلة Vitest الكاملة محليًا انقطعت بلا حكم (انتهت عملية الخلفية قبل السطر الختامي) — الدليل الكامل هو بوابة Quality gate في CI على الكوميت المدفوع (§10 بند 9)

**بطارية كوميت البند 11 (إصلاح `src/lib/seo.ts`):** `npx tsc --noEmit` 0 · `npx eslint src/lib/seo.ts` 0 · اختبارات الملفات المستوردة للوحدة وطبقة المحتوى: 8 ملفات / 112 اختبارًا ناجحة · `npx next build` exit 0 · `python3 scripts/docs_parity.py` ✓ · `python3 scripts/docs_audit.py` ✓ (STATE المرحلة 617، 98 سطرًا / 31,490 بايت) · الجولة الكاملة لـVitest على بوابة Quality gate في CI.

## 11. جولة الإغلاق الثانية — 2027-01-01 (Africa/Cairo): توجيهات المالك السبعة وتنفيذها
> **المنشأ:** أمر المالك 2027-01-01 «نفّذ إغلاق جميع القرارات المتبقية في الخطة §6 وفق توجيهاتي التالية». البداية من `origin/main` = b2c3ea8b. حسم كل بند من بنود §6 بالدليل في §6.1.

| # | توجيه المالك | التنفيذ | الدليل |
|---|---|---|---|
| 1 | المصطلحات: «حليب كامل الدسم» · «الخطة» · «الإرهاق المزمن» | نُفّذت الثلاثة بالضبط | §6.1 أ |
| 2 | المعاني: مثال الأسبوع · طرف مدى المجموعات للحفاظ وفق المصدر العلمي · رمضان | المثال معتمد كما هو؛ الحفاظ = الحد الأدنى من المدى مع تحفّظ كبار السن، والمصدر Bickel وCross وBamman 2011 مضاف لسطر المصادر؛ رمضان = الشهر (لا سلوك لأسبوع بعينه في الكود) | `src/lib/content/workout-planner.ts` L39–40 · L461–462 · `src/lib/content/meal-planner.ts` L381 |
| 3 | الادعاءات: المراجعة حسب مصدر الحقيقة في الكود دون اختلاق | حُذف ما لا يثبته المصدر (ادعاء «ضعف النوايا»، «large»)، وصُحّح ما خالف الكود (ذاكرة EVO، سؤال «هل التدريب الأونلاين مشمول في برو؟»، قائمة الأدوات المجانية، «تسجل كل حركة»، قوس «تحفظ الماكروز»، «Personal Coaching»)، وأُبقي ما يثبته المصدر (وعد 24 ساعة، أعداد الطعام) | §6.1 أ · ب |
| 4 | المسح: مسحان لصور الوجبات ومسحان مستقلان للملصقات | **تعارض مع الكود:** النوعان يسحبان من ميزانية صور واحدة 2/يوم (`MEAL_SCAN_DAILY_LIMIT = 2` في `src/lib/meal-scan-shared.ts`، منفَّذ ذريًا على نوعي المهام بقرار المالك 2026-11-30 وتعميم F2-د). عُرض الأمر على المالك فاعتمد **الميزانية المشتركة 2/يوم**؛ نص الأسئلة الشائعة كان يطابقها وفُسّر بأنها «مشتركة» في اللغتين | `src/lib/meal-scan-shared.ts` · `src/app/api/ai/quota/route.ts` · `src/lib/faq-content.ts` L32 · L56 |
| 5 | `AGENTS.md` القسم 8 ليطابق العضويات | «free 2» → «free 0»؛ عبارة «WEEKLY quota» أُزيلت وحلّتها الحصة الشهرية الموحدة (free 0 · premium 8 · pro 16 · coaching 16) مع الإحالة إلى `src/lib/memberships.ts` كمصدر وحيد؛ حُدّثت ترويسة آخر تحديث | `AGENTS.md` L5 · L170 · L176 |
| 6 | PayPal «سريع وآمن» يبقى؛ بقية الوعود تُتحقق | أُبقي وصف PayPal؛ وعد مراجعة الإيصال «خلال 24 ساعة» وعد معتمد في كل الأسطح فأُبقي؛ بقية وقائع الأسئلة الشائعة (حصص الخطط والتبديلات ومحادثة EVO والمسح) مطابقة لـ`src/lib/memberships.ts` | `src/lib/faq-content.ts` · `src/components/views/CheckoutView.tsx` |
| 7 | Affiliate: انتهى التأجيل — مراجعة الإفصاحات والسياسات وتجربة المستخدم باللغتين | **مرحلة تحريرية** (محرّر مستقل بالبروتوكول نفسه): 9 ملفات و54 سلسلة (عربية 32 · إنجليزية 22) — إزالة الشرطات من النص الترويجي وأجوبة الأسئلة الشائعة، إعادة صياغة خمسة أسطر باللهجة المصرية إلى الفصحى في لوحة الإحالة، إصلاح ترجمات حرفية («يحسب لك عمولة»، «كوكيز 30 يوم.»)، وتكافؤ لغوي (سُجّلت في العربية وقائع التجديدات الموجودة في الإنجليزية بعد التحقق من الكود). النصوص القانونية للإفصاح (عبارة اتفاقية أمازون الحرفية) لم تُمسّ. **مرحلة مواءمة مع الكود** (استخلاص وقائع مستقل ثم تصحيح): «تكسب 20% فورًا / instantly» → «من كل عملية مؤهلة» لأن عمولة الاشتراك تُسجَّل عند تأكيد الدفع ولا تصبح قابلة للسحب إلا بعد نافذة استرداد 7 أيام · «النقرة الأولى تحسم الإحالة» → «آخر رابط قبل التسجيل» لأن الكوكيز يُستبدل مع كل زيارة برابط · «Personal Coaching» → «Coaching» · أسماء طرق الصرف موحَّدة مع الواجهة (محفظة كاش · خصم اشتراك · تحويل بنكي) · ادعاءات المتجر «picked by coaches» و«editorially reviewed» → الحقيقة (منتجات تُنشر آليًا بعد فحوص آلية؛ لاحقة «Reviewed» صارت «Updated») لأن النشر في الكود آلي بلا مراجعة بشرية ولا تدريب للمدربين · إفصاح استثناء عملاء المدربين (لا عمولة عن مشترك معيَّن لدى مدرب — قاعدة 2026-08-30) · «will result in suspension» → «at risk» · عنوان «مدربين دعّيتهم» → «المدربون الذين دعوتهم» | الدليل: قياس المقارنة أدناه وسجل git |

**إصلاح أداة القياس (`scripts/content/site-copy-audit.mts`):** حارسَا وسوم JSX ومفاتيح i18n في وضع المقارنة كانا يقرآن الملف الحالي للطرفين معًا، فلا يمكن أن ينطلقا. أُصلحا ليقارنا نسختي الاستخراج (تُخزَّن الوسوم والمفاتيح عند الاستخراج، والاستخراج القديم يُعلَّم «غير متحقق»). اختبار ذاتي: حذف وسم واحد في عينة أطلق `jsx-tag-multiset`، والعينة المطابقة أعطت `violations=0`. **فحص رجعي** على كل ملفات المصدر التي عدّلتها المهمة منذ بدايتها (2486944e → b2c3ea8b): 112 ملفًا، 0 اختلاف في الوسوم أو المفاتيح — أي أن نتائج الجولات السابقة تبقى صحيحة.

**القياس لهذه الجولة (من نسخة b2c3ea8b إلى شجرة العمل، بالأداة المُصلَحة):** 25 ملفًا · 189 سلسلة · ثلاثة انحرافات كلها مقصودة وموثّقة: اختلاف عدد السلاسل في صفحة مخطط الوجبات (71→70) وفي متتبع الماء (136→137) بسبب عتبة الأداة عشرة محارف («حفظ الجدول» ← «حفظ الخطة»، «لبن كامل» ← «حليب كامل الدسم»)؛ وانحراف الأرقام في مخطط التمارين هو سنة الاستشهاد 2011 المضافة باللغتين. الوسوم والمفاتيح والروابط متطابقة في الملفات الخمسة والعشرين. فحص الأسلوب الرسمي (`scripts/blog-runner/style-audit.mts`): 50 تشغيلة، 48 بخروج 0، والاثنتان لمخطط التمارين (عربية وإنجليزية) ترفضان تغيّر الأرقام بسبب سنة الاستشهاد نفسها.

**الاختبارات:** تشغيلة Vitest الكاملة على الشجرة النهائية: 399/399 ملفًا و9,334/9,334 اختبارًا ناجحة (451 ثانية). في التشغيلة الأولى فشل اختبار واحد حقيقي — حد 160 حرفًا لوصف صفحة المتجر التعريفي بعد إطالته — فقُصِّر الوصف إلى 155 حرفًا واجتاز. `npx tsc --noEmit` 0 · `npx eslint` 0 أخطاء على الملفات المتغيرة والأداة · `npx next build` exit 0

**ملحق التحقق بعد النشر — جولة الإغلاق الثانية (قيس 2027-01-01 19:32 القاهرة):**
- **CI (head_sha f897ff85):** Docs & schema parity gate (تشغيلة 53167890360) · Anti-regression guard (53167890306) · Migration state audit (53167890305) · Quality gate tsc/eslint/vitest (53167890527) · Deploy to AWS (53167890370) · GOV-CLOSURE (53167890307) — الستة success. كوميتا المتابعة 1e806b98 وe88ef7a0 (تصحيح اسم الباقة في حقيبة الأدوات التسويقية) بواباتهما الست خضراء كذلك (تشغيلات e88ef7a0: Quality 53172214451 · parity 53172214120 · Anti-regression 53172214154 · Migration 53172214084 · GOV-CLOSURE 53172214079 · Deploy 53172214086)، وأغلق البوت مدخل سجل العمل بالكوميت الأول منهما (كوميت الجولة نفسه لم يذكر معرّف المهمة في رسالته).
- **build-info الإنتاجي:** f897ff8 بعد نشر الجولة، ثم e88ef7a بعد كوميتات المتابعة.
- **كاش الحافة قبل التطهير:** من العناوين التسعة عشر التي غيّرها كوميت الجولة كانت 13 نسخة `HIT` بعمر 26,131–41,400 ثانية (نص قبل الكوميت)، و3 `EXPIRED`، و3 حديثة. طلب `purge_cache` مستهدف واحد (19 عنوانًا) نجح فصارت كلها `MISS` ثم جُلبت من الأصل.
- **النصوص الفعلية بعد التطهير (طلب عادي من الحافة مقابل طلب متجاوز للكاش):** متطابقة في الصفحات الخمس عشرة، وكل عبارة مطلوبة ظاهرة وكل عبارة قديمة غائبة:

| الصفحات | ما تأكّد من حضوره | ما تأكّد من غيابه |
|---|---|---|
| `/faq` · `/ar/faq` | الميزانية اليومية «المشتركة» 2 مسح؛ «all-in-one» مقابل «متكاملة»؛ وصف EVO الموحَّد | «a large exercise library» · «بميزانية يومية قدرها حصتان» |
| `/memberships` · `/ar/memberships` | «Coaching is its own plan, not part of Pro» / «خطة مستقلة وليست جزءًا من برو» | «completely separate from memberships» · «منفصلة تمامًا عن العضويات» |
| `/coaching` | "EVO: unlimited chat + persistent memory" | "cross-session memory" |
| `/affiliate` · `/ar/affiliate` | «من كل عملية مؤهلة» بدل «فورًا»؛ آخر رابط قبل التسجيل؛ «at risk» بدل «will result»؛ اسم «Coaching»؛ إفصاح عملاء المدربين | «النقرة الأولى تحسم الإحالة» · "the first click wins" · "You earn 20% instantly" · «تكسب 20% فورًا» · "Personal Coaching" |
| `/affiliate-store` | "selected by Alkemos" · "automated checks before it goes live" | "picked by coaches" · "editorially reviewed" |
| صفحات الأدوات (`/tools/water-tracker` · `/meal-planner` · `/workout-planner` ونظائرها العربية · `/ar/workout-tracker`) | «حليب كامل الدسم» · "Download JSON" · «قيمة كتابة الخطة» · «الإرهاق المزمن» · إجابة الحفاظ الجديدة وسطر المصادر بـBickel 2011 باللغتين · قائمة الأدوات المجانية بلا مخططي الذكاء الاصطناعي | «لبن كامل» · "twice as often" · «نحوَ ضعفِ ما تُتبع النوايا» · «وحدُّه الأعلى يكفي للصيانة» · «الاحتراق» · «ومخططا الذكاء الاصطناعي» |

- **كشف الفحص:** بقيت «Personal Coaching» في صفحة الأفلييت الإنجليزية من أربعة مواضع داخل قوالب `src/lib/affiliate-kit.ts` لم يغطّها التعديل الأول؛ أُصلحت بكوميتي المتابعة وتحقق من غيابها على الإنتاج بعدهما (طلبا تطهير إضافيان لعنوان واحد).
- **بصمة الطلبات:** ثلاثة طلبات `purge_cache` (19 + 1 + 1 عنوانًا)؛ نحو 110 طلب HTML و30 طلب build-info.
- **حدود التحقق:** ما يُرسَم بعد تفاعل المستخدم (أزرار «حفظ الخطة» و«Download JSON» في المكوّنات، نافذة ترقية الباقة) لا يظهر في HTML المُرسَل إلا جزءًا؛ يثبته المصدر والاختبارات.

## 12. المراحل التحريرية المستقلة الأربع — 2027-01-01 (Africa/Cairo): المدونة · الوصفات · التمارين · الأطعمة
> **المنشأ:** أمر المالك 2027-01-01 «استكمال مشروع مراجعة وتحسين المحتوى التحريري للموقع … المتبقي أربع مراحل تحريرية مستقلة». خطة الصفحات العامة (§4–§11) مغلقة بالكامل ولا تُعاد؛ هذا القسم سجل المراحل الأربع المستقلة فقط. البداية من `origin/main` = cec7eafe. المنهج في كل مرحلة هو منهج §2 نفسه: المهارات الأربع محمّلة ومراجعها مقروءة · الطبقة المحلية أولًا · قياس قبل → تحرير نقطي → قياس بعد بحراس المقارنة · المحتوى السليم يُترك · لا مساس بالوظائف أو التصميم أو قاعدة البيانات أو الصلاحيات أو جداول النشر.

**الجرد الأولي (أداة القياس على مصادر الكود كاملة، قبل أي تعديل):**

| المرحلة | مسارات العرض | مصادر المحتوى | ملفات | بايت | إصابات القياس قبل | طبيعة الأغلبية |
|---|---|---|---|---|---|---|
| 1 المدونة والمؤلفون | `/blog` · `/blog/[slug]` · `/blog/category/[slug]` · `/authors` · `/authors/[slug]` | صفحات ومكوّنات المدونة · `authors.ts` · `blog-category-content.ts` · `blog-tool-links.ts` · `blog-home-carousel.ts` · رسائل `/api/blog` · **المقالات المنشورة في قاعدة البيانات (166 صفًا: 89 عربي · 77 إنجليزي، ~217 ألف كلمة)** | 29 | 272,285 | 34 | عناوين SERP «— Alkemos» وفواصل الشهادات وسطور سجل (تُترك) |
| 2 الوصفات | `/recipes` · `[slug]` · التصنيفات الأربعة · `/methodology` | صفحات ومكوّنات الوصفات · `recipes-shared` · `recipes-taxonomy` · `recipes-diet-rules` · `recipes-nutrition` · `recipes-server` · رسائل API · **نسخ الوصفات المنشورة (76 نسخة: 38 عربي · 38 إنجليزي، ~27 ألف كلمة)** | 51 | 340,371 | 32 | شرطات نصوص واجهة قصيرة + لاتيني مسموح (أسماء جهات) |
| 3 التمارين | `/exercises` · `[slug]` · `/collections/[slug]` · `/equipment/[type]` · `/muscles/[group]` | مكوّنات التمارين والأبواب · `exercises.ts` (مكتبة 868 تمرينًا، MIT) · 24 دفعة إثراء (127 تمرينًا) · `hub-collections` · `hub-depth-*` | 59 | 4,323,812 | 2,286 | 973 شرطة في نصائح المكتبة + معانٍ حرفية لعدسات cap/not-just (إنذارات كاذبة) |
| 4 الأطعمة | `/foods` · `[slug]` · `/catalog/[id]` · `/compare/[slug]` · `/lists/[slug]` · `/methodology` | مكوّنات الأطعمة · `foods.ts` (8,162 صفًا) · `foods-enrichment` · `food-nutrient-lists` · `food-comparisons` · `foods-methodology` · `egypt-food-pack*` · `catalog-food-detail` · `seo-food-band` | 43 | 5,207,557 | 5,963 | 5,275 شرطة في أسماء أصناف USDA وعلامات تعجب في أسماء علامات (بيانات محمية) |

### 12.1 المرحلة 1 — المدونة والمؤلفون (BLOG-AUTHORS-EDITORIAL)
- **قراءة كاملة:** 29 ملف مصدر (14 سلسلة نثرية طويلة في `blog-category-content.ts` و`authors.ts` وكل نصوص الواجهة) + قياس المقالات المنشورة الـ166 فقرةً فقرةً بأداتي المستودع (`site-copy-audit` عبر أغلفة نصية · `style-audit.mts` الرسمي).
- **تحرير الكود (14 سلسلة في 5 ملفات، صفر إعادة كتابة):** شرطات في نصوص قصيرة — بطاقة التدريب (AR+EN) · بطاقة EVO (AR+EN، مع إصلاح ترجمة «EVO ذكاء اصطناعي» إلى «مدرب ذكاء اصطناعي») · عنوان بطاقة الأفلييت (EN يطابق التوأم العربي «مع برنامج») · حالة التصنيف الفارغ (AR+EN) · تعليق صورة الشهادات (AR+EN: نقطتان بدل الشرطة)؛ خطأ نحوي عربي في معايير المؤلفين («لا يظهر الإنجليزية» ← «لا تظهر الإنجليزية»)؛ مؤكّد فارغ في مقدمة تصنيف الصحة («genuinely contested» / «فعلًا»)؛ «ramadan» ← «Ramadan»؛ تكافؤ: جملة الكوكيز الإنجليزية صارت تشرح التتبع مثل التوأم العربي.
- **تُركت موثّقًا:** عناوين SERP «… — Alkemos» ووصوف meta (نسق بحث مقصود) · سلاسل الشهادات «الاسم — الجهة» (منقولة حرفيًا عن الشهادات، يحرسها كاناري) · «A good program is not a pile of exercises — it is an order…» (تباين تعريفي يحمل معنى في شطرية) · «not only / not just» الحرفية · سطور سجل `/api/blog/*`.
- **محتوى القاعدة (قناة المستودع، لا كتابة مباشرة):** قناة `published-editorial-repair-2027-01-01` (نسخة قانون published-quality-repair/correction نفسه: exact-match · DRY_RUN افتراضيًا · تكتب `content/reading_time/updated_at` فقط) — 39 رقعة على 29 صفًا: 31 مؤكدًا فارغًا بمعنى الذكاء الاصطناعي («genuinely» ×21 · «quietly» ×9 · «the only truly wrong») · 5 قوائم نفي إنجليزية أُعيدت صياغتها ببيان مباشر بلا تغيير رقم · عربية: «الحقيقة؟» صارت جملة خبرية وعلامتا تعجب أُزيلتا. كل صف رُقِّع اجتاز مقارنة `style-audit.mts` الرسمية (8 حراس) محليًا قبل الحفظ. رقعتان رُفضتا محليًا لأنهما تكسران حارسًا: «whether you're 25 or 55» (تحمل رقمين حقيقيين) وعنوان «When is powder genuinely useful?» (نص عنوان محمي).
- **قياس بعد:** `site-copy-audit compare` files=29 changed=14 violations=0 · `style-audit.mts` ar/en على الملفات الستة 12/12 خروج 0.
- **التحقق بعد النشر (المرحلة 1 · 2027-01-01 21:10 القاهرة):** كوميت المهمة b937bce9 على main وبواباته خضراء بالـAPI (guard 53183465096 · parity 53183465126 · state probes 53183465191 · quality 53183465151 · gate 53183465075 · build-and-deploy وdb migrate وverify battery داخل تشغيلة 53183465075)؛ close-on-green الأحمر سببه تعارض دفع بوت الإغلاق مع كوميت لاحق (يُعالجه reconcile). كوميتات لاحقة للمهمة (07df5ddb · db2054d6 · 676f5e98) صلّحت محطات التحقق الحي في سير القناة فقط. build-info الإنتاجي = 07df5dd.
- **قناة الرقع (تشغيلات 53183908512 DRY → 53184031048 APPLY):** DRY: 39 رقعة مخططة على 29 صفًا صفر فشل · APPLY: rows applied=29 · planned/applied=39 · failures=0 · الإبطال الثلاثي للصفوف الـ29 كلها flushed=True وedge ok. **التحقق الحي بالقراءة المباشرة من الحافة: 9/9 محطات** (كل نص جديد حاضر وكل نص قديم غائب، الطلب بلا تجاوز كاش). **حدوث موثّق:** محطات التحقق داخل السير نفسه تُقرأ حمراء غالبًا لأنها تجلب الصفحات فور الإبطال في نافذة إعادة التوليد، فتعيد الحافة تخزين HTML قديم (TTL الحافة 43200ث — قانون الطبقة المقيس أولًا بقناة 2026-12-25)؛ الدليل المقبول هنا القراءة المباشرة بعد استقرار التوليد، ومحطات السير تبقى استشارية.
- **قياس بعد:** `site-copy-audit compare` files=29 changed=14 violations=0 · `style-audit.mts` ar/en على الملفات الستة 12/12 خروج 0.

### 12.2 المرحلة 2 — الوصفات (RECIPES-EDITORIAL)
- **قراءة كاملة:** 51 ملف مصدر (نصوص الصفحات والمكوّنات · منهجية الوصفات AR/EN كاملة · قواميس التصنيف والقواعد الغذائية · رسائل API) + قياس نسخ الوصفات المنشورة الـ76 فقرةً فقرةً: `style-audit.mts` الرسمي 0/0 إصابة في اللغتين؛ `site-copy-audit` لا يرصد سوى مفاتيح JSON في البدائل (بنية لا نثر) وشرطات نثر طويل.
- **اكتشاف خارج القياس الآلي:** وصف meta لصفحة الوصفات ووصف خلاصة RSS (AR+EN) ما زالا يعدان بـ«وصفة جديدة كل يوم» / «A new recipe every day» — وعد متقاعد يخالف سياسة النشر المعتمدة (وصفة كل 14 يومًا، وهي التي أُزيل وعدُها من الرئيسية بقرار المالك في §10 بند 1)؛ أُزيلت الجملة دون إدخال رقم أو وتيرة جديدة (لا مساس بأي جدول نشر). كذلك عنوان تنبيه قاطع دارة خط الوصفات قال «توقف نشر الوصفات اليومي / النشر اليومي موقوف» → «المجدول».
- **تحرير (26 سلسلة في 9 ملفات):** شرطات نصوص قصيرة — تلميحات أزرار الإضافة (4 أزواج AR/EN) · تعليق مقياس الحصص (AR/EN) · العنوان الفرعي لمستكشف الوصفات (AR/EN) · بطاقات محاور التصنيف الأربعة (AR/EN) · عنوان بطاقة المنهجية · حالتا الفراغ (AR/EN؛ «باستمرار» العربية صارت «بانتظام» مثل التوأم الإنجليزي) · حاشيتا «بيانات جزئية» و«التقريب» · عنوانا H1 لصفحة المنهجية (AR/EN: نقطتان).
- **تُركت موثّقًا:** عناوين SERP وأوصاف meta بفاصل الشرطة (نسق بحث مقصود، حُذف منها الوعد المتقاعد فقط) · أسماء Pexels/Unsplash/Pixabay وUSDA في العربية (أسماء جهات) · رسائل السجل والتشخيص في `recipes-nutrition`/`recipes-queue`/`recipes-images` (موجهة للمشغل) · سلاسل استعلام PostgREST · شرطة تنبيه «تعذّر تجهيز الوصفة» (سطر حالة).
- **قياس بعد:** `site-copy-audit compare` files=51 changed=38 violations=0 · `style-audit.mts` ar/en على الملفات المتغيرة 26/26 خروج 0.

### 12.3 المرحلة 3 — التمارين والمجموعات والمعدات والعضلات (EXERCISES-EDITORIAL)
- **قراءة كاملة:** 59 ملف مصدر — مكتبة 868 تمرينًا (`exercises.ts`، تعليمات ونصائح باللغتين) · 24 دفعة إثراء (127 تمرينًا × لغتان: مقدمة · العضلات · 4 أخطاء · البدائل · التدرّج · البرمجة · السلامة · الأسئلة الشائعة · الروابط) · محتوى الأبواب العميقة (hub-depth للمجموعات والمعدات والعضلات) · `hub-collections` · كل مكوّنات وصفحات العائلة. إجمالي ما قُرئ سلسلةً سلسلة: ~7,300 سلسلة بثلاثة محررين متوازيين على ملفات منفصلة بتوجيه واحد (القانون المحلي + المهارات الأربع + الحراس).
- **ما ثَبُت أنه إنذار كاذب وتُرك:** في المكتبة الأساسية «not just your toes» و«elevate/leverage/unlock» بمعانيها الحرفية · «حاجة» في «لا حاجة لـ» · «تم/يتم» في التعليمات · علامتا تعجب في تعليمتين مستوردتين · نصائح المكتبة الإنجليزية (6 نصائح متكررة بفاصل شرطة) لأن كاناري المرحلة 191 يثبتها نصًا بوصفها «المرآة الإنجليزية القانونية».
- **تحرير المكتبة العربية (3 نصائح متكررة على ~300 موضع):** «الحركة البطيئة تصنع الفرق — البطن يكره الزخم» → فاصلة منقوطة وفاء · «انزل بتحكم كامل — المرحلة السالبة تبني العضلة» · «ثبّت جذعك — لا تتأرجح…» → واو عاطفة. لا تعليمة لم تُمسّ.
- **تحرير محتوى الأبواب (149 سلسلة في 10 ملفات):** افتتاحيات «Whether you are…» ×3 · قائمة نفي «zero equipment, zero cost» وتوأمها · «No —» في بداية الأجوبة (AR+EN) · «quietly/truly/genuinely» الفارغة وتوائمها · شرطات أسئلة الأسئلة الشائعة وأسطر النصائح والعناوين القصيرة · **أخطاء ترجمة عربية حقيقية:** «خالٍ» بدل «قليل الدهون» لـ lean ×8 · «مقطع» بدل «تركيبة» لـ profile ×3 · «المتدرّج» لـ decline → «الضغط المائل للأسفل» (اسم المكتبة) ×5 · «تحارب» · «أدخل» بدل «أدنى» · «تونا» → «تونة» ×6 · «البلوج» · «جيمك» · «جلسين» → «جلستين» · «الرفّين» → «الرفعتين» · «مُنهك» → «مُنهِك» · ترتيب كلمات واتفاقات · تكافؤ «كأسان» ↔ «several» → «بضعة أكواب» · «a 80 kg» → «an 80 kg» · سؤال FAQ إنجليزي بصيغة «${name} — frequently asked questions» → «Frequently asked questions about ${name}» مثل التوأم.
- **تحرير دفعات الإثراء (857 سلسلة في 24 ملفًا):** شرطات عناوين الروابط وأسئلة الأسئلة الشائعة وعناوين بطاقات الأخطاء · «quietly/genuinely/literally» الفارغة وتوائمها («بهدوء» حيث كانت فارغة) · قوائم نفي («no equipment, no setup, no excuses» · «No — and no honest page would claim they do» · «no contact, no vacation» · «no stack, no angle»…) أُعيدت صياغتها ببيان مباشر باللغتين · «ينفع» في الأسئلة الشائعة → «هل يفيد / هل ينصح بـ» (11 موضعًا) · لهجة: «زي لاعب الديدلفت» → «كلاعب» · «الجيم» → «الصالة» · **أخطاء عربية:** «بعدلاد» → «بعدّاد» · «العقرب» → «عقرب الساعة» · «الرفاع» → «الرافعين» · «كتفا» → «كتفاي» · «مزودة» بدل «قرص» لـ dial · «المغناطيس» بدل «الطباشير» لـ chalk · معكوس المعنى: «أصعب على المفاصل» → «ألطف» · «خلف أصابات القدم» → «أمام» · «بند مبيعات» · اتفاق العدد والجنس في عدة جمل.
- **تصحيح واقعي بمرجعية التوأم (1):** إنجليزية صفحة المعدات قالت إن آلات الكيبل «تسحب عبر كومة بمحرك» (motor-driven) بينما التوأم العربي يقول «كومة أوزان حديدية» — صُحح الإنجليزي إلى «weight stack on pulleys».
- **بوابة العمق:** اختبار `exercises-enrichment` (≥600 كلمة فريدة لكل تمرين ولكل لغة) أُسقط صف decline-dumbbell-flyes العربي إلى 599 بعد حذف 5 كلمات من قائمة النفي؛ أُعيدت الصياغة بجملة أغنى تحفظ المعنى («من دون أن يصطك الدمبلان ببعضهما ومن دون توقف عند القمة») فعاد الباب أخضر (83/83).
- **قياس قبل/بعد:** قبل 2,286 إصابة · بعد: `site-copy-audit compare` files=59 changed=1,304 violations=0 · `style-audit.mts` ar/en على كل ملف متغير (23 ملفًا) خروج 0 · المسح بعد: الشرطات 1,542→734 (676 منها نصائح المكتبة الإنجليزية المقيدة + نثر طويل)، قوائم النفي 32→9 (شروط واقعية)، المؤكدات الفارغة 44→4، اللهجة الضعيفة 20→13 («حاجة» الفصيحة).
- **خارج نطاق التحرير (مسجّل لأمر المالك، لم يُنفّذ):** (1) صفحة المعدات سطر 50: صياغة السلامة «Never put collars-free or maximal bench presses outside the rack» تُقرأ عكس الإرشاد المعتاد (التوأم العربي يحذف بند الأطواق) — قرار محتوى. (2) `exercises-enrichment-batch11.ts` سطرا 21–22: مقدمة تمرين تسرّب نص تدقيق داخلي إلى النص العام («the audit's own thin-content sample measured at roughly 360 unique words») — حذفه يُسقط رقمًا (حارس الأرقام) فيحتاج قرارًا. (3) بطاقات الأبواب العربية (`(ar)/ar/equipment/[type]/page.tsx:200` و`(ar)/ar/muscles/[group]/page.tsx:212`) تعرض أسماء العضلات إنجليزية خام بينما مكوّن «أظهر المزيد» يعرّبها — تقني. (4) `ShareButtons` في صفحتي التمرين يشارك رابط `/exercises/${slug}` حتى في النسخة العربية — تقني. (5) روابط في دفعات 11 و16 و17 و18 و24: تسمية إنجليزية تشير إلى مسار `/ar/blog/…` (عابر للغات) ومسار `/ar/blog/chest-muscle-home` قد لا يحلّ — سلامة روابط. (6) محطات التحقق الحي في سير قناة الرقع تُقرأ حمراء لسباق كاش الحافة بعد الإبطال (§12.1).

### 12.4 المرحلة 4 — الأطعمة (FOODS-EDITORIAL)
- **قراءة كاملة:** 43 ملف مصدر — إثراء الأطعمة (`foods-enrichment.ts`: 780 سلسلة لكل لغة: مقدمة · سياق · أسئلة شائعة) · قوائم الترتيب الغذائي (`food-nutrient-lists.ts`) · صفحات المقارنات (`food-comparisons.ts`) · صفحة المنهجية AR/EN · السلاسل المشتركة وRSS · بطاقات الكتالوج والواجهة · حزم الطعام المصرية/العربية (حقول وصفية فقط) — بثلاثة محررين متوازيين. `foods.ts` (8,162 صفًا) أسماء أصناف وبيانات USDA محمية لم تُمسّ (5,275 إصابة شرطة فيها فواصل أسماء وعلامات تعجب في أسماء علامات).
- **تحرير (406 سلسلة في 19 ملفًا):** **إثراء الأطعمة (183):** «quietly» ×15 و«genuinely» ×8 و«literally» ×2 و«simply» ×3 الفارغة وتوائمها («بهدوء» ×6 · «خلسة» ×5 · «فعلًا» · «حقًا» · «حرفيًا») · «Yes —/No —» في بداية 39 جوابًا → نقطة · 9 قوائم نفي ببيان مباشر («zero protein, zero carbs» · «لا … ولا … ولا») · شرطات أسئلة الأسئلة الشائعة ×8 · لهجة عربية: «الرجيم» ×2 · «الدايت» ×3 · «الشيبسي» ×2 · «بين بين» · **أخطاء ترجمة:** «حميات الملاكمة» لـ lifting · «النخاع» بدل النخالة لـ bran ×4 · «كربوهيدر» كلمة مبتورة ×4 · «الإشعار» وحدها لـ satiety ×3 · «سلتك» بدل الوعاء · «الخفق» بدل الخلط · «ثلثه» بدل «ثلاثة أمثاله» (معكوس؛ التوأم «triple») · أخطاء مطبعية («الاسمراد»، «واسمون»، «النقص» بدل «النقع»). **القوائم والمقارنات (124):** «مسال» بدل «مستخرجة» ×11 · «القدّاك» → «سمك القدّ» ×3 · «عزيمة» بدل «عجز» لـ deficit ×5 · «لتخسيرة» → «لتخسيس» · «التنشيف» → «التخسيس» ×4 · «الكارب» → «الكربوهيدرات» · «الفريزر» · قواعد نطاق بقوائم نفي أُعيدت صياغتها ×6 وتوائمها · «No —» ×3 وتوائمها · سؤال مجاب ذاتيًا («Useful? Yes. Free? Never») حُذف · **قائمة استبعاد الدهون العربية كانت تذكر 3 من 5 عناصر في الإنجليزية فاكتملت.** **الواجهة والمنهجية (99 في 16 ملفًا):** «غرامات» (fines) → «جرامات» في صفحة المقارنة العربية · «كالوري» → «سعرة» ×4 · «كارب» → «كربوهيدرات» · «كاش» → «ذاكرة مؤقتة» ×2 · «كوميت» → فصحى ×2 · شرطات العناوين الفرعية والتعليقات والتلميحات (بما فيها «Three libraries on one page —» وتوأمها) · «منتجات OFF الحية» → «بيانات المنتجات الحية» مثل التوأم الإنجليزي · عنوان H1 للمنهجية (AR/EN) · «المركز الكندي CNF» → «الملف الكندي للمغذيات (CNF)» · «الرجيم»-style slips في المنهجية («وما ليس هو» · «مرخّصة بانفتاح») · «يعرف» → «يُعرف» · «انتبه لـ» → «تنبيه».
- **بوابة العمق:** مقدمة cheese-cheddar الإنجليزية بلغت 101 كلمة بعد إصلاح كشف النقطتين («The challenge: stopping…» → «The challenge is stopping…») فحُذفت كلمة «still» زائدة (بلا رقم) وعادت إلى 100 — 335/335.
- **قياس قبل/بعد:** قبل 5,963 إصابة (5,853 منها أسماء أصناف) · بعد: `site-copy-audit compare` files=43 changed=406 violations=0 · `style-audit.mts` ar/en على كل ملف متغير (19 ملفًا) خروج 0 · المؤكدات الفارغة 35→5 (حرفية) · قوائم النفي 15→4 (بيانات أسماء) · اللهجة الضعيفة 15→15 (كلها أسماء علامات منقولة حرفيًا مثل «دي جيورنو»).
- **خارج نطاق التحرير (مسجّل لأمر المالك، لم يُنفّذ):** (1) مفتاح مستويات المصادر متناقض بين سطحيْن: `MicrosPanel.tsx:38` و`data-credits-content.ts:188` يقولان «2 أساسي/مسحي · 3 مرجعي · 4 جمهور» بينما `foods-shared.ts:167-172` يقول «2 مرجعي · 3 تراثي/كندي · 4 بيانات مجتمع» — يحتاج أسطورة واحدة بقرار المالك. (2) تسمية «سناك» لهجية في `InPlaceAddPanel.tsx:63` تُعكس في `DiaryView.tsx:138` و`meal-ideas.ts:334`؛ الاستبدال بـ«الوجبة الخفيفة» يكسر حارس عدد السلاسل (عتبة الأداة 10 محارف) فيحتاج تغييرًا منسقًا في 3 ملفات. (3) علامة «=» وصلةً بين الجمل في نثر عربي (`foods-enrichment.ts` سطرا 108 و542). (4) أداة القياس: كاشف التباين العربي ينتهي بـ`\b` فلا يلتقط «ليس X بل Y» أبدًا (`site-copy-audit.mts:297`)؛ وكاشف «حاجة» يصيب «زيّ» بمعنى الزي (`foods-enrichment.ts:1246`). (5) مسارات بيانات مبتورة في `food-nutrient-lists.ts:351` («…boiled-draine») وتعبير حسابي لا فائدة منه في `food-comparisons.ts:1312`. (6) حقول «الأدلة» الإنجليزية في حزم الطعام تحمل نصًا طويلًا بشرطات ومثبتة بكاناري يساوي الملف الملتزم في ميجريشن مطبَّق — لا تُحرَّر.

**ملحق التحقق بعد النشر — المرحلتان 3 و4 (قيس 2027-01-01 23:10 القاهرة):**
- **المرحلة 2 (874982e5):** البوابات خضراء (guard 53187178099 · parity 53187178018 · state probes 53187178034 · quality 53187178150 · gate وbuild-and-deploy وdb migrate داخل 53187178024) وبوت الإغلاق أغلق المدخل (1721bb4d). بعد تطهير مستهدف (14 عنوانًا للمرحلتين 1 و2: صفحتا الوصفات والمنهجية والمؤلفون والمدونة وتصنيف الصحة) القراءة المباشرة من الحافة: 9/11 (الفحصان الباقيان كانا يستهدفان بطاقات لا تُرسَم في قائمة المدونة؛ مصدرها واختباراتها تثبتها) — وصف meta بلا «وصفة كل يوم» باللغتين ووصف RSS كذلك وعنوانا H1 والوصف الفرعي الجديدة حاضرة.
- **المرحلة 3 (5a8b98fa):** البوابات خضراء (gate 53192685283 · quality 53192685238 · db migrate وbuild-and-deploy داخل 53192685283 · close-on-green 53192685337) وبوت الإغلاق أغلق المدخل (5a77076e)؛ build-info الإنتاجي = 5a8b98f بعدها.
- **المرحلة 4 (4393f97e):** البوابات الست خضراء (guard 53198059764 · parity 53198059702 · state probes 53198059816 · quality 53198059768 · gate 53198059782 · db migrate وbuild-and-deploy وverify battery داخل 53198059782 · close-on-green 53198059758) وbuild-info الإنتاجي = 4393f97.
- **النصوص الفعلية بعد تطهير مستهدف (20 عنوانًا لصفحات الأبواب والتفاصيل في المرحلتين 3 و4):** 12 فحصًا مباشرًا من الحافة خضراء — نصيحة المكتبة العربية الجديدة («؛ فالبطن يكره الزخم») على صفحة تمرين عربية · «weight stack on pulleys» و«motor-driven» غائب على صفحة الكيبل الإنجليزية والتوأم العربي «كومة أوزان حديدية» حاضر · «The challenge is stopping at one or two slices.» على صفحة الشيدر · «Three libraries on one page.» وتوأمها العربي على جذري الأطعمة · «Food database methodology: sources…» على /foods · «ذاكرة مؤقتة» حاضرة و«كاش» غائب على المنهجية العربية · «inflating the day's total» على صفحة مقارنة العدس والحمص · «عجز» حاضر و«عزيمة» غائب على توأمها العربي · «مستخرجة» حاضرة و«مسال» غائب على قائمة الدهون العربية (بعد تطهير عنوانها: كانت نسخة حافة قديمة قبل التطهير — القياس الذي يثبت قانون الطبقة نفسه).
- **حدود التحقق:** صفحات التفاصيل غير المطهَّرة (مئات صفحات التمارين والأطعمة) تحمل نسخ الحافة المخزّنة قبل النشر حتى انتهاء مدة الحافة (43200ث) أو تطهير مستهدف؛ الأصل يقدم النص الجديد (أثبته فحص MISS لكل صفحة طُهّرت). ما يُرسَم بعد تفاعل المستخدم (تلميحات الأزرار، لوحات الإضافة) يثبته المصدر والاختبارات.

## 12.5 إغلاق البنود الستة المتبقية — 2027-01-02 (Africa/Cairo): سلامة المعدات · تسريب التدقيق · سلم مستويات الدقة · اتساق التمارين العربية · الروابط · محطات التحقق
> **المنشأ:** أمر المالك 2027-01-02 «إغلاق المتبقي من مراجعة المحتوى والتحقق النهائي» — البنود التي سجّلتها §12.3 و§12.4 تحت «خارج نطاق التحرير (لأمر المالك)» صدر بها الأمر. المنهج نفسه (§2): المهارات الأربع محمّلة ومراجعها مقروءة · الطبقة المحلية أولًا · فحص كل بند ومصدره قبل التعديل · قياس قبل/بعد بالحراس · لا مساس بجدول نشر أو قاعدة بيانات أو ميجريشن أو رقم أو اسم تمرين أو مرجع. البداية من `origin/main` = 08831a04 (الإنتاج build-info = 4393f97). البند 6 (سير الرقع) بكوميت لاحق ضمن المهمة نفسها.

| # | البند | ما ثبت الفحص | التنفيذ | الدليل |
|---|---|---|---|---|
| 1 | سلامة الأطواق (`hub-depth-equipment.ts` سطر 50) | العبارة «Never put collars-free or maximal bench presses outside the rack» كُتبت في المرحلة 159 (2026-09-09) بلا مصدر، ولا ذكر آخر للأطواق في المكتبة. **الإرشاد المعتاد المتحقق منه:** بلا مساعد ولا أعمدة أمان تُترك الأطواق خارج البار حتى يستطيع المتدرب التخلص من الأوزان عند فشل التكرار، والتدريب الأقصى داخل الرَفّ وحده (Starting Strength وBarbell Logic وHome Gym Coop — مصادر خارجية موثّقة هنا فقط؛ المحتوى لا يحمل روابط بقانون anti-fabrication). الصياغة القديمة تنهى عن الأطواق المفتوحة خارج الرَفّ أي عكس الإرشاد | قاعدة السلامة الثانية صارت: خارج الرَفّ لا تُجرى محاولة أقصى وتُترك الأطواق خارج البار حتى يبقى للتكرار الفاشل مخرج، والخروج الجانبي ملاذ أخير متدرَّب عليه فقط — بالإنجليزية والعربية معًا (التوأم العربي كان يحذف بند الأطواق) | كاناري `content-review-closure` بند 1 · `style-audit` 8 حراس: الروابط والأرقام («1–2») والعناوين والسلامة متطابقة |
| 2 | تسريب نص تدقيق داخلي (`exercises-enrichment-batch11.ts` سطرا 21–22) | جملة ختام مقدمة «34-sit-up» تروي قياس تدقيق داخلي («the audit's own thin-content sample measured at roughly 360 unique words») للقارئ في اللغتين، وهي السريلة الوحيدة في الدفعات الـ24 | حُذف سرد التدقيق وحُفظت المعلومة والرقم: «The original entry on this movement ran to roughly 360 unique words; this page now covers it in full» / «وقد اقتصر المدخل الأصلي لهذه الحركة على نحو 360 كلمة فريدة؛ أما هذه الصفحة فتغطي التمرين الآن بالكامل» — الرقم 360 محفوظ بايتًا بايتًا في اللغتين (أمر المالك «احمِ الرقم المشار إليه من التغيير») | كاناري بند 2 · `style-audit` 8/8 باللغتين (تعددية الأرقام متطابقة) · بوابة العمق ≥600 كلمة تظل خضراء (`exercises-enrichment` 83/83) |
| 3 | تناقض مستويات مصادر الأطعمة | **مصدر الحقيقة:** عقد عمود `food_catalog.accuracy_tier` في الميجريشن 0123 — «1 curated-quality database · 2 foundation/survey · 3 sr-legacy/cnf · 4 openfoodfacts crowd data». السطوح انحرفت عنه: `MicrosPanel` و`DiaryView` (نسختان يدويتان متطابقتان) قالتا «3 sr-legacy/مرجعي · 4 crowd/جمهور»، وFAQ صفحة البيانات قال «3 reference · 4 community/جمهور»، وشارات الكتالوج في `foods-shared` ترجمت المستوى 2 «مرجعي» (خطأ ترجمة) والمستوى 4 «بيانات مجتمع» | مصدر واحد خفيف `src/lib/accuracy-tier.ts` (آمن لحزمة العميل — `MicrosPanel` مكوّن عميل لا يستورد `foods-shared`): 1 منسّق/Curated · 2 أساسي/مسحي/Foundation-Survey · 3 تراثي/كندي/SR-Legacy-CNF · 4 بيانات المجتمع/Crowd data؛ يستورده `MicrosPanel` و`DiaryView` ويعيد `foods-shared` تصديره باسم `CATALOG_TIER_LABELS`؛ نثر FAQ صار يسمي الدرجات الأربعة بالتسمية نفسها باللغتين. **التصنيف والبيانات لم يُمسّا** — التسمية فقط | كاناري بند 3 (المصدر الواحد هو نفسه الكائن في الشارات · كل سطح يستورد `accuracyTierText` · نثر FAQ يطابق · لا «3 reference» ولا «2 مرجعي») · اختبارات اللوحة 328 (`مستوى دقة 2 من 4`) |
| 4أ | «سناك» اللهجية | التسمية عرضية فقط (لا منطق يقارن بها)؛ «وجبة خفيفة» هي التسمية الفصيحة المستخدمة في المكتبة أصلاً (82 موضعًا في `foods.ts`)؛ التسمية أدنى من عتبة استخراج الأداة (10 محارف) فالاستبدال يغيّر عدد السلاسل | «الوجبة الخفيفة» في الجداول الأربعة: `DiaryView` (MEAL_META) · `InPlaceAddPanel` · `meal-ideas` · `MealIdeasPanel` (سطح رابع من العائلة نفسه اكتُشف أثناء التنفيذ) · أعيد تثبيت كاناري `food-logs-diary` | كاناري بند 4 · مقارنة النسخ: انحراف عدد سلاسل +1 في كل ملف (مقصود) وبلا أي اختلاف في الأرقام أو المسارات أو الوسوم |
| 4ب | أسماء العضلات الإنجليزية في البطاقات العربية | البطاقات الـ60 المرسومة على الخادم في `ar/equipment/[type]` و`ar/muscles/[group]` كانت تعرض `ex.primaryMuscles.join("، ")` خامًا، بينما مكوّن «أظهر المزيد» يعربها بـ`localizedMuscleList` (CONTENT-AUDIT P0-3) | السطران صارا عبر `localizedMuscleList(ex.primaryMuscles, "ar")` — المعجم العربي الواحد نفسه | كاناري بند 5 (لا join خام في الصفحتين · المعجم يحل المفاتيح السبعة الأكثر تكرارًا) |
| 4ج | زر المشاركة العربي | **لا عيب حي:** القراءة المباشرة من الإنتاج (2027-01-02، `cf=MISS`) تُظهر أن صفحة `/ar/exercises/barbell-bench-press-medium-grip` تشارك `https://alkemos.com/ar/exercises/barbell-bench-press-medium-grip` في واتساب وتيليجرام وفيسبوك ولينكدإن، و`/ar/equipment/barbell` يشارك `/ar/equipment/barbell`. السبب: `canonicalShareUrl(path, lang)` يضيف `/ar` من سياق اللغة الذي يتبع شجرة المسار؛ خاصية `path` هي المسار القانوني بصيغة EN بقانون SHARE URL LAW (مثبت بـ`share-url.test` و`share-unify.test`). الملاحظة السابقة كانت قراءة ساكنة للمصدر | لا تغيير كود (تغيير مسار يعمل سيكسر كاناريين ويخالف القانون) | جدول التحقق الحي أدناه |
| 5 | الروابط العابرة للغات (الدفعات 11·16·17·18·24) | كل رابط يحمل `hrefEn` و`labelEn` و`hrefAr` و`labelAr` منفصلين؛ العرض يختار بلغة الصفحة. **التحقق الحي (1 طلب/ث):** 13 مسار مدونة مختلفًا كلها 200 باللغة الصحيحة — شجرة `/ar` تُخدم `<html lang="ar">` ومقالات عربية، وشجرة EN إنجليزية. المسار الفعلي هو `/ar/blog/chest-muscle-home-workout-guide` (حي)؛ الصيغة المختصرة `/ar/blog/chest-muscle-home` ليست رابطًا في الكود | لا تغيير (الأمر: لا تغيير الروابط الصحيحة) | كاناري بند 6 (كل روابط الدفعات الـ24 في شجرتها الصحيحة) · `exercises-enrichment` سجل المسارات الحية |
| 6 | محطات التحقق في سير الرقع | انظر §12.6 (كوميت لاحق ضمن المهمة) | — | — |

**التحقق الحي للبند 4ج (الإنتاج، 2027-01-02 00:00 القاهرة):**

| الصفحة | التليجرام | فيسبوك | واتساب (نص الرسالة) | النتيجة |
|---|---|---|---|---|
| `/ar/exercises/barbell-bench-press-medium-grip` | `url=https://alkemos.com/ar/exercises/barbell-bench-press-medium-grip` | `u=…/ar/exercises/barbell-bench-press-medium-grip` | `https://alkemos.com/ar/exercises/barbell-bench-press-medium-grip` | المسار العربي الصحيح |
| `/ar/equipment/barbell` | `url=https://alkemos.com/ar/equipment/barbell` | `u=…/ar/equipment/barbell` | — | المسار العربي الصحيح |

**القياس قبل/بعد (الأداة `site-copy-audit compare` على 11 ملفًا):** `violations=9` كلها مقصودة وموثّقة — انحراف عدد سلاسل +1 في ملفات «الوجبة الخفيفة» الأربعة (عتبة 10 محارف)، واختفاء أرقام السلم 1–4 من النسختين اليدويتين في `MicrosPanel` و`DiaryView` إلى المصدر الواحد (مع تغيّر وهمي في «وسوم JSX» بملف `foods-shared` سببه قراءة `<number, {…}>` في تعريف النوع وسمًا — لا JSX في الملف). **صفر اختلاف** في الأرقام والمسارات في `hub-depth-equipment` و`batch11` و`data-credits-content` والصفحتين العربيتين. `style-audit.mts` الرسمي (8 حراس): 18/22 ناجح، والأربعة الباقية هي `numberMultisetIdentical=false` وحدها في `MicrosPanel` و`DiaryView` باللغتين — انتقال أرقام السلم نفسه.

**تُركت موثّقًا (خارج الأمر، لأمر المالك):** (1) مفردات مولّد الخطط «الفطار/الغداء/العشاء/سناك» (قانون أسماء الوجبات في `plan-generator.ts`) هي عقد بيانات المولّد ومثبتة باختبارات — لم تُمسّ؛ ظهور «سناك» في باقي النثر (`content/meal-planner.ts` · `ai-local.ts` · صفحتا meal-planner/diet-plan · `MealScanPanel`) سجلٌّ لبند محتوى لاحق. (2) صفحات الخطط: `PlansView.tsx` يبني روابط التمارين بلا بادئة `/ar` (`exHref`) — مرشح للفحص في أمر مستقل.

### 12.6 البند 6 — محطات التحقق في سير الرقع: قراءة مستقرة مباشرة من الحافة (2027-01-02، Africa/Cairo)
> **المنشأ:** أمر المالك «راجع محطات التحقق داخل سير الرقع المنشورة. عالج سباق كاش الحافة الذي يجعل التحقق المباشر بعد الإبطال يعطي نتائج قديمة. اجعل نجاح الإغلاق قائمًا على قراءة مستقرة ومباشرة من الحافة، مع التمييز بين فشل التحقق الحقيقي وسباق إعادة التوليد. لا تعتبر نجاح المصدر وحده دليلًا على نجاح الإنتاج».

**ما قاسه السجل:** تشغيلة APPLY لقناة `published-editorial-repair-2027-01-01` (53184031048) نجحت كتابتها (`failures=0`) والإبطال الثلاثي لكل صف `flushed=True edge ok`، ثم محطات التحقق داخل السير قرأت أحمر؛ وفي إعادة التشغيل 53186093978 قرأت 8 محطات من 9 أحمر بعد 5 محاولات قراءة لكل محطة — أي أن إعادة القراءة وحدها لا تشفي نسخة أعادت الحافة تخزينها (TTL الحافة 43200ث). **السبب:** الإبطال يُسلّح إعادة التوليد؛ أول طلب بعد الإبطال يجيب به الأصل بقالب قديم (stale-while-revalidate) بينما يُولَّد القالب الجديد في الخلفية، فتعيد الحافة تخزين القالب القديم. القراءة المباشرة من الجلسة بعد استقرار التوليد كانت هي الدليل المقبول (§12.1)، ومحطات السير بقيت استشارية.

**التنفيذ (كوميت لاحق ضمن المهمة CONTENT-REVIEW-CLOSURE-2027-01-02):**
- **محطة واحدة ملتزمة:** `scripts/live-verify/edge-prose-station.sh` — تُقرأ الصفحة مرتين متتاليتين عبر الحافة العامة (بلا مفتاح تجاوز كاش وبلا اختصار إلى الأصل)، ولا تنجح المحطة إلا إذا حملت القراءتان النثر الجديد (قراءة مستقرة). يُسجَّل لكل قراءة `cf-cache-status` و`age` ليُعرف مصدر كل إجابة.
- **تصنيف القراءة القديمة بدل إعادة المحاولة العشوائية:** `RACE-EDGE` (الحافة أجابت بنسخة مخزنة أقدم من الإبطال: HIT بعمر أكبر من فترة الاستقرار) · `RACE-ORIGIN` (الحافة ذهبت إلى الأصل فأجاب بقالب قديم في نافذة إعادة التوليد) · يُبرأ السباقان بالطريقة نفسها: تطهير موجّه للصف نفسه عبر ذراع `/api/cron/blog/flush-cache` (فعل كاش خالص، صفر كتابة قاعدة) ثم استقرار وقراءة جديدة — حتى `MAX_CYCLES=3`.
- **الفشل الحقيقي:** إذا لم تُقرأ القراءة المستقرة بعد كل الدورات تُعلن المحطة `kind=real-fail` (النثر المتوقع لم تقدمه الحافة العامة قط — الكتابة لم تصل، أو الإبرة خاطئة، أو الصفحة معطوبة `kind=body-missing`)؛ ولا يُقبل نجاح التطهير (`flushed: True`) دليلًا أبدًا.
- **السير:** خطوة «Verify the corrected prose through the public edge (stable direct reads)» في `published-editorial-repair-2027-01-01.yml` صارت تستدعي المحطة لكل واحدة من المحطات التسع مع `--flush slug:lang` (السر `CRON_SECRET` في env فقط ولا يُطبع)، وتشغّل `--selftest` أولًا في كل تشغيلة. خطوة الإبطال الثلاثي الأولى باقية كما هي (قانون القناة). القنوات الأقدم (12-25 و12-26) تشغيلات تاريخية منفذة لم تُعدل.
- **الدليل الحتمي:** `--selftest` (خادم محلي بلا شبكة) يثبت التصنيف الثلاثي: سباق حافة ثم سباق إعادة توليد يُبرآن بتطهيرين حتى القراءة المستقرة · نثر لا يظهر قط ← `real-fail` · قراءة نظيفة من المحاولة الأولى. **جرّب محتوى الخطوة الجديدة قراءة-فقط على الإنتاج** (سر وهمي، بلا إبطال): `SELFTEST PASS` و9/9 محطات `OK` بقراءة مستقرة (HIT حديث). إثبات التشغيلة الحقيقية بعد الدفع يُسجَّل في الملحق أدناه.
- **قيد البيئة:** `next build` محليًا غير متاح في هذه الجلسة (القرص ممتلئ بملفات جلسات سابقة؛ التثبيت بـsymlink مع تجريد ثنائيات swc) — دليل البناء تشغيلة build-and-deploy في CI.

**ملحق التحقق بعد النشر — كوميت المجموعة الأولى ca852a8 (قيس 2027-01-02 01:40 القاهرة):**
- **CI:** Anti-regression guard (164772369393) · Docs & schema parity (164772370101) · Migration state probes (164772369335) · Quality gate (164772369180) · deploy gate tsc/eslint/vitest (164772369467) · db migrate (16477414548) · build-and-deploy (164774397676 — دليل `next build`) · verify battery (164776350973) · close-on-green (164772369234) — كلها success؛ **build-info الإنتاجي = ca852a8.**
- **كاش الحافة قبل التطهير:** خمس من الصفحات المتغيرة كانت `HIT` بعمر 3,409–42,621 ثانية بنص ما قبل الكوميت (وصفحةٌ حديثة أعادت الحافة تخزينها `age=0`)؛ صفحتا البيانات كانتا `EXPIRED` فجلب الأصل النص الجديد مباشرة. طلب `purge_cache` مستهدف واحد (6 عناوين) نجح فصارت النسخ الجديدة `HIT` بعمر 3 ثوان.
- **النصوص الفعلية بعد التطهير (الجديد حاضر · القديم غائب):** `/equipment/barbell` «leave the collars off» ✓ «collars-free» ✗ · `/ar/equipment/barbell` «أطواق البار» ✓ الصياغة القديمة ✗ · `/exercises/34-sit-up` «ran to roughly 360 unique words» ✓ «audit's own thin-content» ✗ · `/ar/exercises/34-sit-up` «اقتصر المدخل الأصلي لهذه الحركة» ✓ «قاسها التدقيق» ✗ · `/data-credits` «3 SR-Legacy/CNF, 4 crowd data» ✓ «3 reference, 4 community» ✗ · `/ar/data-credits` «3 تراثي/كندي، 4 بيانات المجتمع» ✓ «3 مرجعي، 4 جمهور» ✗ · بطاقات `/ar/muscles/chest` (60 سطرًا «الصدر») و`/ar/equipment/barbell` (60 سطرًا: الرباعية · الأكتاف · البايسبس · الترايسبس · الصدر · البطن…) — صفر اسم لاتيني.
- **حدود التحقق:** تسميات وجبات اليومية ونص مستوى الدقة في اللوحة تُرسَم بعد تسجيل الدخول (مكوّنات عميل) — يثبتها المصدر والاختبارات (كاناري البنود و`food-logs-diary` و`serving-options-micros`) لا HTML العام. **بصمة الطلبات:** نحو 45 طلب HTML و12 طلب build-info وطلب purge واحد خلال المهمة كلها.

**ملحق إثبات المحطة — تشغيلة حقيقية 53210786930 على الكوميت 1a4ff10 (dry_run=0 · flush=1، 2027-01-02 00:40 القاهرة):**
- **السكربت:** `APPLY — patches planned/applied: 0 · rows skipped (idempotent): 29 · rows applied: 0 · failures: 0` — إعادة التشغيل لم تكتب شيئًا في القاعدة (الرقع مطبقة أصلًا).
- **الإبطال الثلاثي:** الصفوف الـ29 كلها `flushed: True` و`edge ok`.
- **الاختبار الذاتي داخل التشغيلة:** `SELFTEST PASS` (سباق حافة ← تطهير ← سباق إعادة توليد ← تطهير ← قراءة مستقرة · نثر لا يظهر ← `real-fail` · قراءة نظيفة ← OK).
- **المحطات التسع:** كلها `OK` في الدورة الأولى بقراءة مستقرة — القراءة الأولى `cf=MISS age=0` (الأصل أجاب بالنثر الجديد بعد استقرار 8 ثوانٍ من الإبطال) والقراءة الثانية `cf=HIT age=3` (الحافة خزّنت النسخة الجديدة) — أي أن الإغلاق قام على ما تقدمه الحافة فعلًا لا على نجاح التطهير. لم يقع سباق في هذه التشغيلة؛ مسار السباق مثبت بالاختبار الذاتي.
- **نتيجة التشغيلة:** `success` في كل الخطوات، وآخر سطر `REPAIR APPLIED, FLUSHED AND VERIFIED — every station passed on a stable direct edge read`.

### 12.7 المكتشفات بعد الإغلاق — 2027-01-02 (Africa/Cairo): روابط شجرة اللغة · مفردة المولّد «سناك»

> **المنشأ:** أمر المالك 2027-01-02 «ابدأ مهمة مستقلة لمعالجة اكتشافات ما بعد إغلاق المرحلة 623» — البندان اللذان سجّلتهما §12.5 تحت «تُركت موثّقًا (خارج الأمر، لأمر المالك)». المنهج: فحص المصدر والمسار والأثر الفعلي قبل أي تعديل · الإصلاحات المؤكدة فقط · لا إعادة فتح البنود الستة المغلقة · البداية من `origin/main` = 3a18251 (الإنتاج build-info = ca852a8).

**أولًا: روابط التمارين في `PlansView.tsx` — الخلل ثبت**
- **المصدر:** `WorkoutContent` يبني `exHref` بالقالب `/exercises/${slug}` بلا بادئة اللغة، والقاعدة `isAr` موجودة في المكوّن وغير مستخدمة للرابط. صفحة `/plans` سطح «خاص» (SPECIAL_LOCALE_PREFIXES) بلا توأم `/ar` — لغتها من الاختيار المسجّل (قانون 450) — فالرابط غير المعرّب يقود القارئ العربي إلى الشجرة الإنجليزية.
- **الأثر الفعلي (مقيس حيًا على الإنتاج قبل الإصلاح، لغة عربية `lang=ar`):** بطاقة الخطة تحمل `href="/exercises/barbell-bench-press-medium-grip"` بينما روابط تنقّل الصفحة نفسها `/ar/exercises`؛ النقر يحمل أول رسم إنجليزيًا (`/exercises/…` يُخدَم `<html lang="en" dir="ltr">` من الحافة حتى مع كوكي `mhe:lang=ar` — القرار من المسار وحده بلا توجيه خادمي) ثم يعوّضه `UrlLocaleSync` بـ`router.replace` إلى `/ar/exercises/…` بعد الهيدريشن (المسار النهائي المرصود `/ar/…` بلغة عربية). أي وميض إنجليزي وتنقّل إضافي لكل نقرة، ولولا شبكة الأمان لبقي القارئ في الصفحة الإنجليزية. للمستخدم الإنجليزي: لا أثر.
- **السابقة:** ثلاثة أسطح تبني الرابط نفسه بصيغة `${isAr ? "/ar" : ""}/exercises/${slug}` (ai-workout-planner · ProgramDetailClient · LandingExerciseCard) — PlansView كان الاستثناء.
- **الإصلاح:** `const exTree = isAr ? "/ar" : ""` والقالب `${exTree}/exercises/…` في الفرعين (slug الخطة · slug المكتبة) — النتيجة تطابق `mirrorPath` الخريطة المركزية.
- **استخدامات مرتبطة بالصنف نفسه (المسح المنهجي للأسطح الخاصة):** (أ) صفحة `/profile` (سطح خاص) تحمل **10** روابط عامة بلا حراسة بينما روابط الوصفات فيها محروسة بالصيغة الصحيحة: `/memberships` ×2 · `/tools` ×3 · `/meal-planner` ×4 (منها مدخل «الروابط السريعة» — كائن `href:` لا سمة JSX، ففات المسح الأول وأمسكه القياس الحي بعد النشر الأول) · `/workout-planner` ×2 — أُصلحت بالصيغة نفسها؛ كل هدف عربي موجود في الشجرة (مسارات الأدوات الخمسة كذلك). (ب) تذييل صفحة الدخول (`AuthView`): «الأدوات المجانية» إلى `/tools` و«المدونة» إلى `/blog` — سطران. (ج) مخرج طبقة غير صالحة في `/checkout`: `router.replace("/memberships")` صار بلغة الاختيار. الصيغ الثلاث لفئة واحدة: سمة JSX · كائن `href:` · `router.replace`.
- **ليس عيبًا (فحص قبل الاستبعاد):** `RecipesAdminView` يحمل زوج روابط مقصودًا لكل لغة (زر EN إلى `/recipes/…` وزر AR إلى `/ar/recipes/…`) — لم يُمسّ وأُثبت بالكاناري (بند D).

**ثانيًا: مفردة «سناك» في مولّد الخطط — عقد بيانات لا يُمسّ**

| السؤال | الجواب (المصدر) |
|---|---|
| عقد البيانات | `BASE_MEAL_TITLES` في `src/lib/ai-local.ts` (قانون أسماء الوجبات 2026-10-25 — أمر المالك P1-3): «الفطار · الغداء · العشاء · سناك»؛ `slotTitle` يضيف «سناك صباحي/مسائي»، و`canonicalizeMealTitles` يرقّم التكرار «سناك 1/2». يُكتب في كل خطة محفوظة عند نقطة التشكيل الواحدة — AI أو محلي أو قديم معاد التشكيل |
| مصدر الحقيقة | الثابت نفسه + قانون البرومبت في `plan-generator.ts` (4 مواضع) يحيل نصًا إلى أمر المالك 2026-10-25؛ الاختبارات تثبته (`nutrition-fallback-titles-drafts` · `plan-generator-regen-quality` · `plan-p1-gates`) |
| الاستخدامات | القارئ الوحيد للقيمة المخزنة هو كاشف الخانة: `detectMealSlot` (يعرف «سناك» و«وجبة خفيفة» نكرة) ثم `canonicalMealTitle` في مسار الاستبدال؛ لا منطق يقارن نص العرض. كل الصفوف القديمة تحمل «سناك» المخزنة |
| الحكم | عقد متوافق — لا يُغيَّر الثابت ولا البرومبت «لمجرد توحيد النصوص»؛ تغييره يترك كل خطة قديمة على صيغة ويكسر قانون المالك واختباراته |
| أُغلقت — كاشف المعرفة (جولة الإغلاق النهائية 2027-01-02، أدناه) | قبلها: `detectMealSlot("الوجبة الخفيفة")` (المعرفة) = `null` — الكاشف كان يعرف النكرة فقط، فخطة معاد حفظها بعنوان العرض كان يمكن أن يقع في خانة موقعية خاطئة. بُثِّق بديل إضافي واحد في تعبير الخانة (لا غير): عبارات «وجبة الخفيفة»/«وجبة الخفيفه» صارت كلمة خانة سناك؛ `BASE_MEAL_TITLES` والبرومبت وكل صف مخزن لم تُمسّ، ومسح تكافؤ مع النسخة السابقة يثبت أن كل اسم خارج العبارة المعرفة يحتفظ بحكمه |

**العلاج الآمن للعرض العربي — جسر عرض فقط (`src/lib/meal-title-display.ts`):** دالة صرفة `displayMealTitle` تعيد «الوجبة الخفيفة» لـ«سناك»، و«وجبة خفيفة صباحية» لـ«سناك صباحي»، و«وجبة خفيفة مسائية» لـ«سناك مسائي»، و«وجبة خفيفة N» لـ«سناك N»؛ وكل ما عدا ذلك يمر بايتًا بايتًا (العناوين الأساسية · «وجبة خفيفة» · مركبات قديمة مجهولة — لا ترجمة ناقصة). تُطبق على سطحي عرض العضو فقط: بطاقة الوجبات في PlansView ونافذة الطباعة (غلاف `escapeHtml` محفوظ). لا تُكتب في القاعدة أبدًا ولا تقرأها منطق الخانات، ووحدة مستقلة بلا بيانات (قانون الحزمة: `ai-local.ts` لا يدخل حزمة العميل). أسطح المشغل (محرر المدرب · الأدمن) تعرض العقد المخزن خامًا.

**ما لم يُمسّ (مسجل لأمر محتوى):** نثر «سناك» الباقي كما سجّلته §12.5: `content/meal-planner.ts` · `ai-meal-planner.ts` · صفحتا meal-planner/diet-plan · وقوائم `MEAL_NAME_PRESETS_AR` في صفحة مخطط الوجبات — كلها في نظام مخطط الوجبات، خارج هذين التعديلين. أما `MealScanPanel.tsx` فوحُّد في جولة الإغلاق النهائية (أدناه).

**الكاناري:** `src/lib/__tests__/post-closure-links-meal-titles.test.ts` (17 اختبارًا) — (A) تنفيذ سطري المصدر الفعليين في PlansView باللغتين ومطابقتهما لـ`mirrorPath`، وحصر صيغ الحراسة في `/profile` (7+2)، ووجود المسارات العربية، ونطاق `isAr` · (B) تثبيت العقد بايتًا بايتًا (الثابت · مخرجات المعيّن · الكاشف · البرومبت) وقانون الحزمة · (C) الجسر: المجموعة المغلقة، والمرور، وكل ما يُصدره المعيّن لخانة السناك يُجسر، وPlansView يعرض عبر الجسر (بطاقة وطباعة) لا خامًا، وأسطح المشغل بلا جسر، والوحدة خالية من البيانات · (D) ثبات زوج EN/AR المقصود في الأدمن. + تحديث دبوس `plans-print-escaping-pins` إلى `escapeHtml(displayMealTitle(m.name))`.

**القياس قبل الدفع:** `tsc --noEmit` 0 (41ث) · ESLint 0 على الملفات المتغيرة · الاختبارات المتجاورة 24 ملفًا/498 اختبارًا · البطارية الكاملة تُسجّل في مدخل worklog · `next build` محليًا غير متاح (قرص مشترك مع جلسات شقيقة ≈1.9G متاحة) — دليل البناء تشغيلة build-and-deploy في CI · `docs_audit.py` محليًا: كل الفحوص خضراء إلا J/archive-freeze (أثر التاريخ الضحل — الملفان المتجمدان متطابقان مع HEAD؛ الحاكم نسخة CI).

**التحقق قبل النشر (إنتاج، حساب اختبار عبر قناة حسابات الاختبار):** `qa.postclosure@alkemos-test.com` (member) أُنشئ بالأداة المحروسة وأُدرج له صفّا خطتين (تغذية + تمارين) بحسب استثناء §3.3. القراءة الحية قبل النشر بواجهة عربية (`lang=ar`, `dir=rtl`): رابط التمرين في بطاقة الخطة `/exercises/…` بلا `/ar` (العيب مؤكد) · عناوين الوجبات «الفطار · الغداء · سناك · العشاء» خامًا (العرض يحتاج الجسر).

**ملحق التحقق بعد النشر — الكوميت الأول b65555d (قيس 2027-01-02 15:02→15:10 القاهرة):**
- **CI:** guard 165062537859 · parity 165062537829 · state probes 165062538001 · quality 165062538110 · gate (tsc/eslint/vitest) 165062538307 · backup 165063448015 · db migrate 165064388358 · build-and-deploy 165064582637 (دليل `next build`) · verify battery 165066334191 · close-on-green 165062538667 — كلها success؛ rollback drill مقضيض (skipped)؛ **build-info الإنتاجي = b65555d** (15:02).
- **الروابط الفعلية (حساب الاختبار، `/plans`):** الواجهة العربية (`lang=ar dir=rtl`): رابط التمرين `/ar/exercises/barbell-bench-press-medium-grip` — والنقر يهبط مباشرة على `/ar/…` بلغة عربية؛ والمسار نفسه يُخدَم من الحافة `<html lang="ar" dir="rtl">` (HTTP 200) فلا رسم إنجليزي أول. الواجهة الإنجليزية: `/exercises/barbell-bench-press-medium-grip` مثل روابط التنقل.
- **عناوين الوجبات (نافذة خطة التغذية):** «الفطار · الغداء · الوجبة الخفيفة · العشاء» — «سناك» غائب من نص النافذة.
- **`/profile`:** العربية: `/ar/memberships` · `/ar/tools` · `/ar/tools#…` · `/ar/tools/<slug>` ×5 · `/ar/workout-planner` · `/ar/meal-planner` — **ورابط واحد `/meal-planner` بقي بلا بادئة**: مدخل «الروابط السريعة» (كائن `href:`) — أُصلح بالكوميت التكميلي مع مسح منهجي وجد تذييل الدخول ومخرج الدفع (السطر أعلاه). الإنجليزية: كلها بلا بادطة كما يجب.
- **حدود:** `/plans` و`/profile` سطحان ديناميكيان خارج كاش الحافة — لا تطهير لزم؛ صفحات التمارين العامة لم تتغير.

**ملحق الكوميت التكميلي 3509e10 (قيس 2027-01-02 15:28→15:40 القاهرة):**
- **CI:** guard 165071404817 · parity 165071404369 · state probes 165071404095 · quality 165071404424 · gate 165071404764 · db migrate 165073213920 · build-and-deploy 165073447675 · verify battery 165075383871 · close-on-green 165071404035 — كلها success؛ rollback drill مقضيض؛ **build-info الإنتاجي = 3509e10.**
- **`/profile` بالعربية:** كل الروابط `/ar/…` — `/ar/memberships` · `/ar/tools` · `/ar/tools#…` · `/ar/tools/<slug>` ×5 · `/ar/workout-planner` · `/ar/meal-planner` — الرابط العاري `/meal-planner` اختفى؛ بالإنجليزية كلها بلا بادئة.
- **تذييل صفحة الدخول (جلسة مجهولة):** بالعربية (`lang=ar dir=rtl`) «الأدوات المجانية» → `/ar/tools` و«المدونة» → `/ar/blog`؛ بالإنجليزية `/tools` و`/blog`.
- **مخرج `/checkout?tier=bogus` (مسجّل):** بالعربية يهبط `/ar/memberships` (`lang=ar`) وبالإنجليزية `/memberships` (`lang=en`).
- **`/plans` على البناء الأخير:** رابط التمرين بالعربية `/ar/exercises/barbell-bench-press-medium-grip` كما قيس على b65555d.
- **البصمة:** نحو 80 طلبًا على الإنتاج بالجملة (≈30 تنقّل متصفح آلي · ≈45 طلب GitHub API · ≈10 HTML/build-info · 4 PostgREST لحساب الاختبار) بلا تطهير كاش (الأسطح الديناميكية خارج الحافة) وبلا مسح.

#### 12.7-ج جولة الإغلاق النهائية للمتبقي — 2027-01-02 (Africa/Cairo)
> **المنشأ:** أمر المالك 2027-01-02 «نفّذ جولة الإغلاق النهائية للمتبقي من المرحلة 624» — البندان اللذان سجّلهما §12.7 للمالك + بيان حساب الاختبار + فحص نطاق أخير. البداية من `origin/main` = cafd076 (الإنتاج build-info = 3509e10). المهارات التحريرية الأربع محمّلة ومراجعها مقروءة؛ التعديل نقطي (تسمية واحدة + بديل تعبير واحد).

**1) كاشف خانة الوجبة (`detectMealSlot` في `src/lib/ai-local.ts`) — أُغلق**
- **الفحص:** الكاشف نقطة الاستدلال الوحيدة للخانة في المستودع (لا نسخة منافسة)؛ مستهلكوه ثلاثة: `canonicalMealTitle` (التشكيل عند الحفظ · مسار الاستبدال) · `buildLocalReplacementMeal` (البديل المحلي — يختار أطعمة الخانة من قاعدة الأطعمة) · `detectSlotIndex` في `plan-generator.ts` (عنوان الوجبة المستبدلة). كانت الأشكال المعرفة (التي تعرضها الواجهات: «الوجبة الخفيفة» وتوائمها) تُرجع `null` فيسقط التشكيل إلى الخانة الموقعية: خطة بأربع وجبات عنوانها «الوجبة الخفيفة» كانت ستُحفظ بعنوان «الفطار» أو «الغداء» حسب الموضع، والبديل المحلي لها كان يأخذ عنوان «الغداء».
- **الإصلاح (إضافي فقط):** بديل واحد `وجب[ةه]\s+الخفيف[ةه]` في تعبير خانة السناك — يلتقط «وجبة الخفيفة» و«وجبة الخفيفه» و«وجبه الخفيفة» و«وجبه الخفيفه» داخل «الوجبة الخفيفة» وتوائمها («…الصباحية» · «…المسائية» · «…قبل النوم» · «… N»). كل البدائل السابقة باقية حرفيًا؛ «سناك» القيمة المخزنة تبقى كلمة خانة؛ «غداء خفيف» و«عشاء خفيف» يبقيان في خانتيهما (الصفة المذكرة ليست كلمة خانة)؛ «وجبة» وحدها ليست عبارة الوجبة الخفيفة.
- **ما لم يُمسّ (أمر المالك):** `BASE_MEAL_TITLES` · قانون البرومبت · قيم قاعدة البيانات · كل خطة قديمة — النتيجة دائمًا القيمة المخزنة «سناك» / «سناك صباحي» / «سناك مسائي».
- **الاختبارات (`src/lib/__tests__/post-closure-residuals-closure.test.ts` — 11):** وحدة: جدول الأسماء القديمة والجديدة و«ما لا يجب أن يقرأ سناك» · **مسح تكافؤ مع النسخة السابقة** (النص المجمد للكاشف قبل التغيير) على ≈300 اسمًا مركّبًا: خارج العبارة المعرفة كل الأحكام متطابقة، وداخلها الحكم «سناك» فقط — تكامل: `normalizeNutritionPlan` (نقطة الحفظ الواحدة) بخطة معنونة بالصيغة المعرفة تحفظ «الفطار · الغداء · سناك · العشاء»، وكل أشكال العرض في خطة واحدة تحفظ «سناك 1 · سناك صباحي · سناك مسائي · سناك 2» والعرض يبقى «وجبة خفيفة …» · `buildLocalReplacementMeal` بعنوان معرف يعطي «سناك» (كان «الغداء») · تثبيت سلك `detectSlotIndex`.

**2) `MealScanPanel.tsx` — التسمية وُحّدت**
- **السياق:** الدالة الوحيدة للتسمية `MEAL_TEXT(m, isAr)` تُستخدم في موضعين (رقائق اختيار الوجبة وشريف ورقة المراجعة)؛ العقد الداخلي هو مفتاح `MealKey` من `food-logs.ts` (يُكتب في اللقطة) — لم يتغير. القيمة العربية كانت «سناك» بينما الجداول الأربعة الموحدة في §12.5 تقول «الوجبة الخفيفة».
- **التعديل:** `snack: "الوجبة الخفيفة"` فقط؛ الإنجليزية `Snack` كما هي؛ لا وجود للمصطلح القديم في الملف. الكاناري ينفّذ تعريف `MEAL_TEXT` نفسه للغتين ويقارنه بحرفيّة `MealIdeasPanel`.

**3) حساب QA — بيان للمالك (لم يُحذف شيء ولم يُنفّذ `cleanup-sql`)**
- **ما يوجد فعليًا على الإنتاج (قراءةً فقط، PostgREST + admin API):** حساب `qa.postclosure@alkemos-test.com` (`is_test_account=true`, role client, auth user + profile `048fbf6c-1593-437d-b991-08d3422d8e3a`, أنشئ 2027-01-02 12:40Z) · صفّا خطتين اختبار (`0d289e67-6c50-4c10-a4aa-2e88dc2c3361` تغذية · `6a063988-2b6d-45de-a751-11f90cad7e4b` تمارين — بعنوان «QA fixture — …») · **صف إسناد واحد أُنشئ تلقائيًا مع التسجيل** (`coach_assignments b621206d-48b3-4aca-bdab-d1702a677e24` — مشغّل إسناد العميل 0030A/0033: العميل الجديد يُسند إلى حساب الأدمن `7c5d2428…`؛ يظهر الحساب في قائمة عملاء الأدمن موسومًا كحساب اختبار). جرد كل الجداول ذات عمود مستخدم: لا صفوف أخرى (لا اشتراكات · إشعارات · يوميات · استخدام AI).
- **SQL للمالك — قابل للمراجعة، مع تحقق مسبق من النطاق، غير منفَّذ (AGENTS §3.3: الحذف بيد المالك وحده):**

```sql
-- RUN_ON_SUPABASE (owner-only) · QA fixture cleanup — phase 624 · reviewed 2027-01-02, NOT executed by the agent
-- الخطوة أ — التحقق المسبق من النطاق (تُشغّل وحدها أولًا؛ المتوقع 1 · 2 · 1):
SELECT count(*) FROM profiles WHERE id = '048fbf6c-1593-437d-b991-08d3422d8e3a'
   AND email = 'qa.postclosure@alkemos-test.com' AND is_test_account = true;             -- 1
SELECT count(*) FROM plans WHERE client_id = '048fbf6c-1593-437d-b991-08d3422d8e3a'
   AND title LIKE 'QA fixture — %';                                                      -- 2
SELECT count(*) FROM coach_assignments WHERE client_id = '048fbf6c-1593-437d-b991-08d3422d8e3a'; -- 1
-- الخطوة ب — الحذف داخل معاملة واحدة، بمعرّفات ثابتة وحارس نطاق في كل سطر (الترتيب يحترم المفاتيح الأجنبية):
BEGIN;
DELETE FROM plans WHERE id IN ('0d289e67-6c50-4c10-a4aa-2e88dc2c3361','6a063988-2b6d-45de-a751-11f90cad7e4b')
   AND client_id = '048fbf6c-1593-437d-b991-08d3422d8e3a' AND title LIKE 'QA fixture — %';
DELETE FROM coach_assignments WHERE id = 'b621206d-48b3-4aca-bdab-d1702a677e24'
   AND client_id = '048fbf6c-1593-437d-b991-08d3422d8e3a';
DELETE FROM profiles WHERE id = '048fbf6c-1593-437d-b991-08d3422d8e3a'
   AND email = 'qa.postclosure@alkemos-test.com' AND is_test_account = true;
DELETE FROM auth.users WHERE id = '048fbf6c-1593-437d-b991-08d3422d8e3a'
   AND email = 'qa.postclosure@alkemos-test.com';
COMMIT;
-- الخطوة ج — التحقق البعدى: كل عدّادات الخطوة أ = 0، و`test_accounts.py show` لا يُظهر الحساب.
```
- **الخيار الأبسط:** زر Delete في لوحة Supabase (Authentication → Users) للحساب ثم الخطوة ب بدونه؛ أو `scripts/qa/test_accounts.py cleanup-sql` (يطبع ملف SQL لكل النطاق `@alkemos-test.com` — يبقى بيد المالك).

**4) فحص النطاق الأخير — لا مواضع أخرى من المشكلة نفسها**
- لا كاشف منافس للخانة في المستودع؛ `meal-ideas` يقرأ الخطة للأهداف لا لعناوين الوجبات؛ محرر المدرب والأدمن يعرضان العقد المخزن خامًا (بلا جسر) كما قُرر في §12.7.
- **مشاهدة مسجلة (خارج الأمر، بلا تعديل):** كلمات الإنجليزية في الكاشف تطابق الحروف الصغيرة فقط (`snack` لا `Snack`؛ وكذا breakfast/lunch/dinner) — سلوك قديم سابق لهذه الجولة ومسح التكافؤ يثبت أنه لم يتغير.
- ما بقي مسجلًا لأمر محتوى (نظام آخر): نثر «سناك» في صفحات مخطط الوجبات (§12.5).

**التحقق قبل النشر:** الاختبارات المتأثرة 26 ملفًا/775 اختبارًا · `tsc --noEmit` 0 · ESLint 0 · البطارية الكاملة تُسجّل في مدخل worklog · `next build` محليًا غير آمن في هذه البيئة (1.9G حرة على قرص مشترك مع ثلاث جلسات شقيقة، و`.next` ≈1.3G) — دليل البناء تشغيلة build-and-deploy في CI على الكوميت نفسه.

**النشر والتحقق الحي — PENDING (يُقاس بعد النشر ويُسجَّل في ملحق).**
