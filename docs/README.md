# docs/ — Documentation Lifecycle Registry

> **Provenance:** created Phase 236 (2026-09-19) by the owner-approved Documentation & Context
> Architecture Migration Plan §7 — the sanctioned exception to AGENTS.md §12.5's no-new-docs law.
> **Rebuilt compact 2026-11-25 (owner-ordered knowledge-base restructure):** the registry had
> grown to 361KB of per-row content summaries — a map must not duplicate its territory. Rows are
> now one line each; per-report metadata lives in `docs/archive/README.md` (the archive index).
> **Law:** any new documentation file lands WITH its row here (top-level `docs/*.md`) or its
> index entry (`docs/archive/`) in the SAME commit (§3.8 parity); a status that stops being true
> is a bug — check M re-verifies this table on every push.
> **Agent session reading budget (§3.6):**
> `STATE.md` (~30s) → `AGENTS.md` §1–§4 + §12 (the session read; §5–§11 on-demand law)
> → top-3 `worklog.md` entries → everything else ON DEMAND via STATE's source-of-truth map
> or the rows below. Do not read this file top-to-bottom in a normal session.

## Registry — core context sphere (repo root)

| File | Role | Status |
|---|---|---|
| `STATE.md` | Living status — FIRST file of every session | LIVE |
| `AGENTS.md` | Binding law for every agent (§1–§12.10) | LIVE |
| `worklog.md` | Task log — live window ≤12 entries/≤128KB (check H5), newest on top | LIVE |
| `README.md` | Front door + feature law surface (number-free by law) | LIVE |
| `DEVELOPER_GUIDE.md` | Onboarding + architecture (number-free by law) | LIVE |
| `SECURITY.md` | Security policy | LIVE |
| `DESIGN.md` | Design system — THE binding design law | LIVE |
| `CONTRIBUTING.md` | Contribution policy (static) | LIVE |
| `CHANGELOG.md` | Pointer to per-phase tracking (STATE/worklog) | LIVE |
| `AUDIT_REPORT.md` | 2026-09-29 AI-article-generation audit — §9 skeleton preserved (workflow WHY-references); stages 0/1/2 executed | LIVE (بأفعال مالك متبقية) |

## Registry — docs/ top-level (active reference only; Ph 291 born-archived law)

| File | Role | Status |
|---|---|---|
| `docs/README.md` | هذا الفهرس — خريطة التوثيق | LIVE |
| `docs/TECH_REFERENCE.md` | المرجع التقني التفصيلي (Supabase/RLS/مكونات/SQL/كاش/§8) | LIVE |
| `docs/SITE-PAGES-REWRITING-PLAN.md` | الخطة الدائمة لمراجعة وتحسين محتوى صفحات الموقع AR/EN: الجرد الكامل (111 مسارًا) وحالة كل صفحة وقرارات التحرير وسجل قبل/بعد كامل والتحقق — أداة القياس `scripts/content/site-copy-audit.mts` | LIVE (المراحل 616–618 حتى 2027-01-01؛ كل بنود المالك محلولة في §6.1 وسجل الجولات في §10–§11) |
| `docs/CI_GATES.md` | سرد البوابات: كل سير عمل وما يشتقه ولماذا | LIVE |
| `docs/UTC-TIME-LAW-2026-11-21.md` | قانون التوقيت الموحد UTC (طابع git هو المرجع) | LIVE |
| `docs/CAIRO-TIME-LAW-2026-12-07.md` | قانون توقيت القاهرة لتواريخ التوثيق (طوابع الآلة ISO-8601 UTC كما هي) | LIVE |
| `docs/CLOUDFLARE-IP-WATCH.md` | آلية متابعة تحديث عناوين Cloudflare لقفل الأصل (مجانية بالكامل — بلا اشتراكات ولا خدمات مدفوعة) | LIVE (سياسة) |
| `docs/FOODS-IN-PLACE-ADD-2026-12-10.md` | إصلاح تجربة إضافة الأطعمة من المكتبة (الإضافة المضمّنة + جذور تمدد موبايل اليومية الثلاثة المقيسة 703→390px) | LIVE |
| `docs/FOODS-UNIFY-INPLACE-ADD-2026-12-11.md` | توحيد الإضافة المضمّنة على كل أسطح الأطعمة: المكتبة الأصلية + صفحتا التفاصيل عبر النوع الموحد InPlaceAddRow والمخطط الواحد لكل مصدر | LIVE |
| `docs/QA-TEST-ACCOUNTS-2026-10-26.md` | قناة حسابات الاختبار الدائمة (قانون AGENTS §6) | LIVE (سياسة) |
| `docs/AI-QUOTAS-POLICY-2026-11-14.md` | سياسة حصص AI المعتمدة | LIVE (سياسة) |
| `docs/DB-MIGRATION-PIPELINE-2026-10-27.md` | قانون خط ميجريشنز الإنتاج (التطبيق الآلي والبوابات) | LIVE (سياسة) |
| `docs/MIGRATION-GATE-ISSUE3-RESOLUTION-2026-11-10.md` | قانون عدم تحرير الميجريشن المطبق (migration_edit_guard) | LIVE (سياسة) |
| `docs/MIGRATION-PROBE-0102-ISOLATION-2026-11-24.md` | فحص 0102 المعزول زمنيًا (سقوط إنذار #8 الكاذب) | LIVE |
| `docs/ACCOUNTS-ORPHAN-AUDIT-2026-11-25.md` | تدقيق يتيمة الحسابات اليومي (CLEAN حيًا) | LIVE |
| `docs/ACCOUNTS-ORPHAN-AUDIT-PAGINATION-COMPLETENESS-2026-11-25.md` | قانون اكتمال التقسيم للتدقيق (exit 3 = محجوب) | LIVE |
| `docs/SEO-GEO-MASTER-PLAN.md` | خطة SEO/GEO الحية | LIVE |
| `docs/SEO-EEAT-FRAMEWORK.md` | إطار E-E-A-T (مرجع ثابت) | LIVE (مرجع) |
| `docs/SEO-SCHEMA-REFERENCE.md` | مرجع Schema.org للموقع | LIVE (مرجع) |
| `docs/SEO-CWV-THRESHOLDS.md` | عتبات Core Web Vitals المعتمدة | LIVE (مرجع) |
| `docs/EVO-MASTER-PLAN.md` | خطة EVO (EVO-6 محذوف؛ القرارات §7) | LIVE |
| `docs/CONTENT-QUALITY-PIPELINE-REDESIGN-2026-12-25.md` | إعادة تصميم خط إنتاج ومراجعة المحتوى رباعي المراحل (S1 بناء بعقد البناء والأسئلة الإلزامية · S2 مراجعة علمية حتمية حسابات/وحدات/استشهادات/أقسام · S3 تلميع أخير بقانون POLISH_ONLY وعقد الجوهر · S4 بوابات ما بعد التحرير حفظ معلومات/اختصار مفرط/كثافة أرقام + تناظر AR/EN) — التدقيق المقيس (المقال الأحدث وُلد بصفر استشهادات وأرقام في P2 نفسها وأخطاء المقال الأقدم الحسابية الأربعة صارت fixtures) · تجربة A/B/C على مدخلات حقيقية بالكود الفعلي (B حقيقية نموذجيًا · A وC وكيليًا بحد صدق معلن: 44/45/65 من 80) · قياس توكنز (+137 على P4 و+~290 على P2 وصفر لS2/S4) · البطارية 8,917/8,917 | LIVE (منفّذة ومغلقة 2026-12-25 — مقترحات تصحيح المقالتين في وثيقة التصحيحات المنفصلة بانتظار المالك) |
| `docs/CASE-STUDY-CORRECTIONS-2026-12-25.md` | مقترحات التصحيح المنفصلة للمالك للمقالتين-دراستي الحالة (الأقدم: 4 أخطاء حسابية مرقمة بمواضعها وتصحيحاتها · الأحدث: فقدان العمق ببنود تعويضه) — المقالتان لم تُمسّا وقتها ولم تتغير حالة نشرهما؛ أي تنفيذ قرار مالك | LIVE (قرار المالك صدر 2026-12-25 وأُمر بالتنفيذ — التنفيذ الفعلي موثق بوثيقة `docs/PUBLISHED-ARTICLES-QUALITY-REPAIR-2026-12-25.md` §3) |
| `docs/PUBLISHED-ARTICLES-QUALITY-REPAIR-2026-12-25.md` | تنفيذ إصلاح جودة المقالات المنشورة الضعيفة (أمر المالك): تدقيق الأحدث عربيًا/إنجليزيًا (10 مقالات مفحوصة حية) + قناتان رسميتان للتنفيذ (26 رقعة exact-match على 8 صفوف + إعادة بناء المقال السطحي كاملة عبر article-treatment) — الأخطاء الحسابية الأربعة وتوأمها الإنجليزي · تناقض رقمي داخلي · 3 استشهادات خارج الموضوع استُبدلت بمراجع حقيقية متحقق منها · 17 لحامًا لغويًا مثبتًا · وعد المثال والجدول والاستشهادات للمقال السطحي — العناوين/الروابط/البيانات محفوظة | LIVE (قيد التنفيذ 2026-12-25 — سير DRY→APPLY→التحقق الحي في §4) |
| `docs/CONTENT-QUALITY-REPAIR-FIRST-2026-12-25.md` | الإصلاح قبل الرفض ومنع الانحدار: تدقيق مستقل (خطأ اقتباس بروتين يوم الراحة 124→136 مع إعادة حساب كل أمثلة وثيقة التصحيحات) · S1 تدقيق بناء حتمي حسب وعد الموضوع (لا فرض على كل موضوع) بنتائجه توجيهًا لإعادة بناء الأقسام · S2 مواضع الأقسام في كل انتهاك + تصنيف مثبت/فجوة مصدر (لا اختراع) · S3 استثناء محدود لإعادة البناء الموجه في عقد الجوهر · S4 الاحتفاظ بأفضل نسخة مصقولة عند الرفض (polishAttempts/bestPolish في الحزمة) · P5 إعادة فحص البناء على النهائي · قناتا توجيه منفصلتان (B1 الحرفية + ملاحظات حتمية بمقدمة صادقة) · اختبارات الانحدار السبعة (24 اختبارًا جديدًا) · صفر استدعاءات نموذج جديدة ونافذة T4 ثابتة 11.3k | LIVE (منفّذة 2026-12-25 — أول تشغيلة إنتاجية للنظام المكتمل: جدولة EN/AR القادمة بعد الدفع، معاييرها موثقة §7) |
| `docs/content-strategy.md` | استراتيجية محتوى غير-المدونة (مصدر الحقيقة التحريري) | LIVE |
| `docs/GSC-CONNECTION-STATUS-2026-09-30.md` | ملاحظة قائمة: اتصال GSC حي ومتحقق | LIVE (ملاحظة) |
| `docs/GSC-RE-AUDIT-2026-11-12.md` | إعادة تدقيق GSC الإلزامية + نافذة فتح التنفيذ (من 2026-11-30 بأمر) | LIVE (نافذة) |
| `docs/LOCAL-PAYMENT-EGP-PRICES-2026-11-05.md` | أسعار القناتين اليدويتين EGP + سعر الصرف (مصدر حقيقة مع الكود) | LIVE (سياسة) |
| `docs/DUAL-CURRENCY-DISPLAY-2026-11-13.md` | قانون العرض الثنائي العملة (مصدر حقيقة مع الكود) | LIVE (سياسة) |
| `docs/CONTENT-QUALITY-SKILLS-INTEGRATION-PLAN-2026-12-19.md` | خطة دمج مهارات الكتابة/التحرير مفتوحة المصدر: المهارات المختارة وتراخيصها · خريطة منظومة التوليد الفعلية · المشكلات والفرص · مقارنة خيارات الدمج بالتوكنز والكلفة · التصميم المقترح · مراحل P0→P5 · اختبارات AR/EN قبل/بعد · قياس P1 (§13) · نتائج تنفيذ D-1 (§15) · نتائج إتمام الدمج: البروتوكول + السطح التشغيلي + الاختبارات العملية قبل/بعد (§16) · جولة R2 النهائية: تحصين الحراس الأربعة (تسلسل العناوين + لا تدهور سلامة) + اختبارات سلبية متعمدة + جولة عملية معاد قياسها على 10 مقالات حقيقية قراءة-فقط (§17) · قياس الأساس الثاني المستقل على عينة 20 مقالة مثبتة الاستقلال (§18) · نتائج تنفيذ D-2: كتلة التحرير النقطي في موجّه P4 فقط بكاناري بايت-بايت و20 اختبارًا (§19) · جولة الاستكمال: الطبقة المحلية + حارسا مفاتيح JSON ووسوم HTML/JSX + اختبار عملي للمسارات الأربعة بمحتوى حقيقي + حسم ملاحظة gpt-oss-120b (§20) · جولة بنية Markdown: حارسا بنية الجداول والقوائم النصية بإغلاق فجوة المراجعة المستقلة (§21) · مراقبة الأثر والتراجع P5: القراءة الأولى بعد نشر D-2 — القياسات الفعلية والنافذة المعلقة (§22) · جولة تصحيح 2026-12-24: حساب التوكنز لكل مقال موحدًا بفصل بحث الزوج المشترك + معنى AI_METER=0 عزل قياس لا تراجع (§22.7) · جولة الإغلاق 2026-12-24: تشغيلتا إنتاج فعلية (أول مقال AR منشور بعد D-2 + بوابة عقد المستدعي مثبتة حية + EN مرفوضة ببوابة تكرار العنوان بصدق) + قياس أزواج مسودة←P4 باللغتين بانعكاس اتجاه التحرير + قرار الإغلاق الصريح وما يبقى أتمتة/بشرًا (§23) · القرارات D-1..D-3 (D-1 منفّذ ومستكمل · D-2 منفّذ ونُشر · D-3 مقترح الرفض) | LIVE (خطة — P1 وD-1 وإتمام الدمج/§16 وجولة R2/§17 وقياس الأساس الثاني/§18 وتنفيذ D-2/§19 وجولة الاستكمال/§20 وجولة بنية Markdown/§21 [الحراس ثمانية] منفّذة؛ **المهمة مكتملة ومغلقة 2026-12-24 §23** — مراقبة P5 حُسمت بالتشغيلات الفعلية: أول مقال AR منشور بعد D-2 + لا تجاوز +10% + البوابات ثابتة + أثر التحرير مقيس بانعكاس الاتجاه؛ المتبقي أتمتة مجدولة قائمة (ROI 12-26 · توكنز 12-27 · أسبوعان 01-02 · M2-5 حتى 01-15) والتقييم البشري بند مالك؛ D-3 مقترح الرفض) |
| `docs/FULL-STACK-AUDIT-AND-REMEDIATION-PLAN-2026-10-02.md` | خطة معالجة الفحص الشامل (W2→W3 متبقية بأوامر مالك) | LIVE (تنفيذ جارٍ) |
| `docs/BACKUP-STRATEGY-2026-10-03.md` | استراتيجية النسخ الموحدة | LIVE (تشغيلية) |
| `docs/SUPABASE-FULL-RECOVERY-RUNBOOK.md` | دليل استعادة فقدان Supabase الكامل | LIVE (تشغيلية) |
| `docs/RECOVERY-SECRETS-SOURCES.md` | سجل مصادر كل متغير بيئة إنتاجي | LIVE (تشغيلية) |
| `docs/RECOVERY-MIRROR-SETUP.md` | دليل إعداد المرآة الخارجية (بانتظار المالك) | LIVE (تشغيلية) |
| `docs/EMERGENCY-RECOVERY-AUDIT-2026-09-20.md` | تدقيق الاستعادة الطارئة (مرجع النتائج) | LIVE (تشغيلية) |
| `docs/EMERGENCY-RECOVERY-HARDENING-PLAN-2026-09-20.md` | خطة تحصين الاستعادة (W0–W4 منفذة) | LIVE (تشغيلية) |
| `docs/Alkemos_SEO_Audit_Report.docx` | تقرير الـSEO الخارجي المعتمد (مصدر خطة SEO-GEO) | LIVE (مصدر معتمد) |

## Registry — governing plan/report folders

| Folder | Role | Status |
|---|---|---|
| `docs/opencalory-integration-review-2026-11-28/` | مراجعة قدرات المصدر وخطة تطوير التغذية المرحلية (535 + تحديثات 536-550): فحص بالأدلة + مقارنة 16 ميزة + سجل قرارات القبول/الرفض (البوابات الأربعمقررة) + الخطة F1-F5×موجات 0-5 + المخاطر وتراخيص ODbL + ترتيب التنفيذ بقيمة المشترك — **الموجة 1 مكتملة (F3-أ 538+539 · F3-ب 540 · F1-أ 541 · F1-ج 542) والموجة 2 مكتملة (F2-أ اليومية 543 · F1-ب خيارات التقديم والمغذيات 544 · F3-د دمج المكتبة 545: خريطة aliases بميجريشن 0136 + انحدار تأريض كامل)** — **الموجة 3 مكتملة (F2-ب الباركود 546 · F2-ج مسح صور الوجبات 548 · F4-أ تأريض v2 550: المحرك المدمج v1+فهرس الكتالوج المُحمّى + جسر إثراء 0136 — تقرير الإغلاق docs/archive/GROUNDING-V2-F4A-2026-11-29.md)** — بقية الموجات 4-5 تفتح بندًا بندًا بأوامر مالك مستقلة | ACTIVE (تقارير الإغلاق بdocs/archive/؛ التالي بأمر مالك: الموجة 4 — F2-د OCR الملصق ثم F2-هـ أفكار الوجبات ثم F3-ج الحزمة المصرية) |
| `docs/feature-discovery-repair-2026-12-05/` | تقرير إصلاح عرض أدوات التغذية والأعداد والاكتشاف (تسع بطاقات مستقلة + تصحيح توزيع مصادر الكتالوج) — أعداد الكتالوج به **قياسات تاريخية مؤرخة 2026-12-05** بقانون القياس التاريخي؛ الحالي في `src/lib/foods-shared.ts` | EXECUTED (منفذ 2026-12-05)
| `docs/repository-comprehensive-audit-2026-11-24/` | التدقيق الشامل الأخير — القائمة الموحدة للأعمال المتبقية (U-1..U-15) | ACTIVE (U-1+U-2 منفذان) |
| `docs/store/` | الوثائق الحية لمتجر منتجات الأفلييت (Alkemos Product Store × Amazon Associates US — EN فقط): التصنيف الهرمي الموسع v2 (معتمد ومزروع) · الإفصاحات المثبتة · سياسة الصور v2 (المنع المطلق محروس) · جدول العمولات الموثق (داخلي حصرًا — الحارس التاسع) · إطار غربلة المكملات/الأغذية · نطاق المرحلة 1 المنفّذة (القانون الحاكم المعتمد: التقرير المصحح بالأرشيف) | ACTIVE (المرحلة 1 منفّذة — المرحلة 523: التنفيذ الكامل بتقريره المُؤرشف؛ المتبقي فعل مالك: مراجعة ونشر دفعة الـ27 من /admin/store) |
| `docs/organic-growth-system-2026-11-18/` | منظومة النمو العضوي: الخطة 00-12 + تقارير التنفيذ 13-30 + الحالة | ACTIVE (P2 بأوامر مالك + نوافذ زمنية) |
| `docs/organic-growth-system-2026-11-18/gsc-ar-weekly-monitoring-log.md` | سجل رصد GSC الأسبوعي الموحد (عائلتا AR+EN جنبًا إلى جنب) — يُكتب آليًا من سير العمل `.github/workflows/gsc-ar-weekly-monitor.yml`؛ القراءات من 2026-11-30 | LIVE (أوتوماتيكي — نافذة 2026-11-30) |
| `docs/seo-collapse-investigation-2026-11-18/` | تحقيق انهيار الفهرسة (آلية مؤكدة؛ قرار A1 أولًا) | ACTIVE (بانتظار مالك) |
| `docs/diet-plan-uniqueness-p0a/` | تجربة تفرد خلايا الخطط (P0-A) — بانتظار مراجعة المالك | ACTIVE (بانتظار مالك) |
| `docs/guest-arabic/README.md` | مسودات مقالات الضيف العربي الثلاث الجاهزة للإرسال (MSA، رابط سياقي واحد لكل مقال إلى صفحة عربية قائمة، بلا ادعاءات طبية) + خطوات الإرسال (فعل مالك) — تتمة إطار `docs/archive/GUEST-ARABIC-OPPORTUNITIES-2026-12-28.md` §2 | ACTIVE (الإرسال/النشر فعل مالك) |
| `docs/seo-growth-audit-2026-11-18/` | تدقيق وصول Google-Agent (صفر حجب/صفر زيارات) | DELIVERED (مغلق) |
| `docs/seo-indexing-audit-2026-11-11/` | تدقيق الفهرسة: التقارير 13-19 (الإغلاق 18 + القرارات 19) | CLOSED (بنود مالك بـ19) |
| `docs/seo-growth-audit-2026-11-05/` | تدقيق النمو (المحاور 01-07 + سجل التنفيذ 08 المضغوط) | CLOSED (تصحيح الاتجاه ساري) |
| `docs/healthy-recipes-platform/` | منصة الوصفات: التدقيق + الخطة (منفذة P1→P9 — مضغوطتان) + تدقيق جودة المحتوى ثنائي اللغة 2026-12-23 (CONTENT-BILINGUAL-AUDIT — منفذ بميجريشن 0150: 27 وصفة مصححة، السلغات محفوظة، بنود قرار المالك §6 · متابعة إبطال كاش الحافة §7-م) | EXECUTED |
| `docs/ai-operational-tests-2026-11-16/` | سجل فجوات التجارب التشغيلية (gap-register حي؛ مخرجات t0-t5 بتاريخ git) | CLOSED (T5 جزئي موثق) |
| `docs/ai/` | التقارير التلقائية: استهلاك Gemini الأسبوعي + قراءة عائد طابور المدونة الأسبوعية (`docs/ai/blog-queue-weekly-roi.md` — SITE-REVIEW M2-5) | LIVE |
| `docs/investor/` | المرجع التقني للمستثمرين (مرحلة لاحقة) | FUTURE |
| `docs/research/` | مراجع بحثية | LIVE (مرجع) |
| `docs/archive/` | **الأرشيف التاريخي** — كل تقرير آمن منفذ/مغلق + سجل تنفيذ SEO-GEO — الفهرس: `docs/archive/README.md` | ARCHIVE |

## Registry — code-side pointers

| File | Role | Status |
|---|---|---|
| `.agents/README.md` | فهرس مهارات الكتابة/التحرير المرجعية (`.agents/skills/`: copywriting · copy-editing · humanizer · humanizer-ar-msa — كلها MIT مع PROVENANCE) — مرجع قرائي للوكلاء، لا يعتمد عليه البناء ولا مسارات التوليد | LIVE (مرجع) |
| `src/docs/DESIGN_SYSTEM.md` | Pointer إلى DESIGN.md (توحيد المصدر الواحد Ph 292) | LIVE (pointer-only) |
| `src/styles/design-tokens.ts` | سجل التوكنات المطبوع — بلا مستوردين (Ph 292) | LIVE (pointer-only) |

## How to keep this registry true

1. **New LIVE doc lands → new row in the same commit** (name it in the commit body too). Point-in-time reports (audits/plans/execution logs) are **BORN ARCHIVED** — they land directly in `docs/archive/` WITH their index entry in `docs/archive/README.md` (Ph 291 law, compacted 2026-11-25: the index carries the per-report row; this registry stays one-line-per-live-doc).
2. **Point-in-time docs get their status flipped** (here for folders, in the archive index for reports) when their findings land, with the closing phase numbers.
3. **Dates are NOT hand-maintained** (Ph 289): git is the single source — `scripts/docs_audit.py` check M verifies this table bidirectionally on every push (top-level `docs/*.md` all registered · every row path exists) and its report derives each file's last-commit date.
4. A doc that stops being cited anywhere and describes nothing live is FROZEN-to-archive material (§3.8) — move it, don't delete history; when an archived report's bulk outlives its value, distill it to outcome+decisions and let git hold the full text (the 2026-11-25 restructure precedent).
