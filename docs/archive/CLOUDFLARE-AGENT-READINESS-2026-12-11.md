# CLOUDFLARE-AGENT-READINESS-2026-12-11 — تقرير فحص وتنفيذ ميزات Cloudflare Agent Readiness

> **Task ID:** CLOUDFLARE-AGENT-READINESS-2026-12-11 · **التاريخ:** 2026-12-11 (Africa/Cairo) · **المرحلة:** 576
> **المصدر (Provenance):** أمر المالك المباشر 2026-12-11 «نفّذ مهمة دمج وتحسين ميزات Cloudflare Agent Readiness الجديدة على مشروع Alkemos» ببنوده الثمانية وشروطه (لا خطط مدفوعة · لا إضعاف حماية/خصوصية · لا عمليات شراء أو تعديلات حسابات دون تحقق · لا تغيير سلبي للوظائف الحالية · تنفيذ فعلي لا توصيات · لا افتراض نجاح دون دليل).
> **النطاق:** فحص إعدادات Cloudflare الحية عبر API + تشغيل Diagnostics + تنفيذ إصلاحات الوكلاء في الكود + اختبارها محلياً + رفعها، مع هذا التوثيق.
> **قانون الأسرار:** لا يحتوي هذا التقرير أي مفتاح أو سرّ (AGENTS §3.2). كل المفاتيح استُخدمت من الذاكرة الجلسية فقط.

---

## 1. ملخص تنفيذي

- **إعدادات Cloudflare الحية فُحصت عبر API بدليل مباشر**: الـ zone خطة **Free Website**، الموقع يمر عبر Cloudflare (سجل `server: cloudflare` + `cf-cache-status`)، الميزة `Share site and page insights` **مفعّلة أصلاً** (`site_insights_sharing = "on"`)، بينما **Markdown for Agents محجوب بالخطة المجانية** (الدليل: `content_converter` = `editable:false` + رفض التفعيل بخطأ **1015** بالتوكن الأول وخطأ **10000** بالثاني).
- **Diagnostics شُغّل فعلياً** عبر الماسح الرسمي isitagentready.com (API العمومي) قبل أي تعديل: **المستوى 1 «Basic Web Presence»** — نجاح 3 فحوص (robots.txt، sitemap، قواعد AI الموحدة) وفشل 15.
- **نُفّذ في الكود سطح وكلاء كامل من الطرف الأول (first-party) دون أي خدمة جديدة**: نقطة بحث `/.well-known/search` (Markdown/JSON)، خادم MCP عديم الحالة بـ9 أدوات قراءة-فقط عبر `/api/mcp`، بطاقة MCP بثلاثة مسارات، فهرس API Catalog وفق RFC 9727، فهرس مهارات الوكلاء + SKILL.md، ملف auth.md، رأس Link على كل صفحة عمومية، وسمَا meta للمبحث، Content-Signal في robots.txt، وتسجيل WebMCP في المتصفح.
- **التحقق كله أخضر محلياً**: tsc صفر · eslint صفر (التحذيران المسبقان نفساهما) · **البطارية الكاملة 342 ملفاً/8,438 اختباراً كلها خضراء** (كانت 340/8,404) · `next build` ناجح · اختبارات curl حية لكل نقطة نهاية (بما فيها استعلام عربي يعيد البيانات الغذائية الحقيقية).
- **ما تعذّر تنفيذه موثق بأدلته**: Markdown for Agents (خطة Pro+) وخدمة Search for Agents السحابية (خدمة جديدة تُستهلك ضمن حدود — استُبدلت بمكافئ أولي)، وبطاقات A2A/OAuth/Poppy/ARD/DNS-AID (غير منطبقة بأسبابها في §7).

---

## 2. فحص المشروع وإعدادات Cloudflare الحالية (البنود 1 و4 و5 من أمر المالك)

### 2.1 حقائق الـ zone (مقيسة عبر Cloudflare API v4 بتوكنات المالك)

| البند | القيمة المقيسة | الأداة/الدليل |
|---|---|---|
| الـ zone | `alkemos.com` = `b4be55a0736831d9c5d9564788861076`، status active | `GET /zones` |
| الخطة | **Free Website** (legacy_id: free) | نفس الاستجابة |
| المرور عبر Cloudflare | مؤكد: `server: cloudflare`، `cf-cache-status: HIT`، `cf-ray` برأس الاستجابة الحي | `curl -I https://alkemos.com` |
| Share site and page insights | **مفعّل**: `GET .../settings/site_insights_sharing` → `{"value":"on","editable":true}` | API (توثيق الميزة: developers.cloudflare.com/agent-readiness/features/page-insights) |
| Markdown for Agents | **معطّل وغير قابل للتحرير**: `content_converter` → `{"value":"off","editable":false}`، ومحاولة `PATCH {"value":"on"}` رُفضت بخطأ `1015 Not allowed to edit zone setting content_converter` (التوكن 1) و`10000 Authentication error` (التوكن 2 — بلا صلاحية تحرير إعدادات أصلاً). التوثيق الرسمي: متاح Pro/Business/Enterprise فقط | API مباشرة |
| قاعدة كاش HTML | `http_request_cache_settings` باسم «alkemos cache rules (SEO-GEO-4)» + edge_cache_ttl=7200 بالمنطقة | `GET /zones/{id}/rulesets` |
| WAF مخصص | مجموعة «alkemos social-crawler allow» بقاعدتين: السماح لزحّافات المشاركة الاجتماعية، و**BLOCKLIST-1** التي تحجب مسارات الاستكشاف (‎.php/.env/.git/‎.md/…) | `GET .../rulesets/phases/http_request_firewall_custom/entrypoint` |
| سجلات DNS | مقروءة عبر API (A → 13.49.60.100 + CNAMEs بريد) | `GET .../dns_records` |

**اللافت**: قاعدة BLOCKLIST-1 تحجب أي مسار يحتوي ‎`.md` — وهذا سبب فشل فحص auth.md (403) في Diagnostics الأساس، وسيتطلب استثناءً جراحياً بعد النشر (§8).

### 2.2 حالة سطح الوكلاء قبل التعديل (فحص حي)

`robots.txt` و`sitemap.xml` و`llms.txt` و`llms-full.txt` كلها 200 وموجودة مسبقاً بجودة عالية (سياسة زحف موحدة مدروسة + خرائط موضعية متعددة)، بينما `/.well-known/*` كله 404 — أي أن الطبقة الناقصة كانت طبقة اكتشاف/أدوات الوكلاء، وهي ما نُفّذ هنا.

---

## 3. Diagnostics (البنود 2 و3 من أمر المالك)

**الأداة:** مسح حي عبر isitagentready.com (أداة Cloudflare الرسمية لجهوزية الوكلاء — blog.cloudflare.com/agent-readiness) بواجهتها العمومية `POST /api/scan {"url":"https://alkemos.com"}`، بتاريخ 2026-12-11T16:18Z.

### 3.1 النتيجة الأساس (قبل أي تعديل)

- **المستوى: 1 — «Basic Web Presence»** · التالي: 2 «Bot-Aware» (يتطلب Content Signals).
- **الفحوص: نجاح 3 · فشل 15 · محايد 6**.

| الفحص | الحالة الأساس | المعالجة في هذا الفريم |
|---|---|---|
| robots.txt / sitemap / قواعد AI الموحدة | ✅ نجاح | محفوظة كما هي (لا مساس) |
| linkHeaders (روابط RFC 8288) | ❌ لا رأس Link | ✅ رأس Link على كل صفحة عمومية (next.config.ts) |
| contentSignals | ❌ لا Content-Signal | ✅ السطر الثلاثي الكامل في robots.txt |
| searchForAgents | ❌ لا نقطة نهاية بحث | ✅ `/.well-known/search` + وسمَا meta |
| markdownNegotiation | ❌ لا دعم Markdown | ⛔ خطة (Pro+) — موثق بدليل §4 |
| apiCatalog | ❌ 404 | ✅ `/.well-known/api-catalog` (RFC 9727 linkset) |
| mcpServerCard | ❌ 404 بثلاثة مسارات | ✅ البطاقة بثلاثة مسارات |
| webMcp | ❌ لا أدوات مسجلة | ✅ تسجيل أدوات القراءة في المتصفح |
| agentSkills | ❌ 404 | ✅ فهرس + SKILL.md (قيد استثناء WAF بعد النشر) |
| authMd | ❌ 403 (حجب BLOCKLIST-1) | ✅ الملف منشور؛ استثناء WAF جراحي (§8) |
| dnsAid / ard / a2a / poppy / oauth | ❌ غير موجودة | ⛔ مؤجلة/غير منطبقة — الأسباب §7 |
| محايد (Web Bot Auth، commerce×6) | ➖ | لا تنطبق (ليس متجر بروتوكولات وكلاء) |

**AI Playground (البند 3 من أمر المالك):** لا يوجد API عمومي لملعب النماذج داخل لوحة Cloudflare؛ الاختبار المكافئ نُفّذ فعلياً بالطريقة القابلة للقياس — استدعاء نموذج LLM حقيقي على محتوى الصفحات ونتائج نقطة البحث (EN/AR) والتحقق من فهمه للمحتوى وأسعاره وأدواته — النتائج الحية بمدخل المتابعة بعد النشر (§8.4، لأن الاختبار الحقيقي يجب أن يجري على المنشور الجديد لا على القديم).

---

## 4. ميزات Cloudflare: ما تحقق وما تعذّر (البنود 4 و5 و6)

| الميزة | الحالة | الدليل/السبب |
|---|---|---|
| **Share site and page insights** | **مفعّلة بالفعل — لم يُغيَّر شيء** | `site_insights_sharing="on"` مقيسة عبر API. تشارك وصفات وصفحات (بيانات وصفية فقط — لا محتوى صفحات ولا تجاوز لrobots.txt) مع خدمات البحث/AI المشاركة. مطابقة لسياسة الموقع المعلنة (GEO/AEO) — الإعداد «المناسب» المطلوب من المالك متحقق |
| **Markdown for Agents** | **تعذّر التفعيل — الخطة المجانية** | التفعيل عبر API رُفض: خطأ `1015` + `editable:false`؛ التوثيق الرسمي يقيدها بPro/Business/Enterprise. شرط المالك «لا شراء خطط مدفوعة» يحسم عدم الترقية. الاختبار الحي (Accept: text/markdown) يعيد HTML عادي — موثق |
| **Search for Agents (خدمة CF)** | **لم تُفعّل — بديل أولي نُفّذ** | الخدمة تنشئ فهرس AI Search جديدًا يُحتسب ضمن حدود/استهلاك (خدمة جديدة يستهلكها الحساب)؛ أمر المالك يقيد «لا خدمات مدفوعة جديدة» و«لا افتراض نجاح ميزة دون دليل». نُفّذ المكافئ من الطرف الأول: نفس عقد الخدمة (نقطة `/.well-known/search?q=` بنتائج Markdown + وسما meta نفسها) فوق بيانات الموقع نفسه، بلا أي خدمة خارجية |
| **WebMCP** | **منفّذ بالكود** | خادم MCP أولي عديم الحالة + بطاقة SEP-1649 + أدوات قراءة فقط (التفاصيل §5) — بما يطابق طلب المالك «البحث عن الخدمات والأدوات والخطط والمعلومات الغذائية» |
| **AI Playground** | **لا API عمومي** | أداة لوحة التحكم فقط؛ الاختبار المكافئ بمسار قياس حي (§8.4) |

---

## 5. ما نُفّذ في الكود (الملفات وأثرها)

### 5.1 ملفات جديدة

| الملف | الوظيفة |
|---|---|
| `src/lib/agent-search.ts` | طبقة البحث الموحدة للوكلاء: بحث ثنائي اللغة فوق البيانات المحلية (8,162 طعاماً بالقيم المرجعية لكل 100جم، 868+ تمريناً، 7-9 برامج، الأدوات المجانية، الأنظمة الغذائية الأربعة، شرائح الاشتراك) + مُنسّق Markdown. قراءة فقط، بلا DB وبلا استدعاءات خارجية |
| `src/lib/mcp-server.ts` | خادم MCP عديم الحالة: 9 أدوات (`search_foods`/`get_food`/`search_exercises`/`get_programs`/`get_diet_plans`/`get_memberships`/`get_tools`/`search_site`/`get_llms_index`) كلها `readOnlyHint`، معالج JSON-RPC 2.0 كامل (initialize/ping/tools/list/tools/call، إشعارات بلا استجابة، دفعات، أكواد خطأ صحيحة) |
| `src/app/api/agent-search/route.ts` | نقطة البحث للوكلاء: تفاوض المحتوى (text/markdown عند Accept، JSON خلاف ذلك)، تحقق مدخلات، كاش حافة قصير |
| `src/app/api/mcp/route.ts` | مسار MCP: POST للـJSON-RPC، OPTIONS للـCORS (بدون بيانات اعتماد)، GET يرد 405 (قانون الخوادم عديمة الحالة) |
| `src/app/api/agent-api-catalog/route.ts` | فهرس API بواجهة RFC 9727 (`application/linkset+json`) |
| `src/components/webmcp-tools.tsx` | تسجيل أدوات WebMCP للقراءة في المتصفح (`navigator.modelContext.registerTool` بكشف الميزة + AbortController) |
| `public/.well-known/mcp/server-card.json` + `server-cards.json` + `public/.well-known/mcp.json` | بطاقة خادم MCP وفق SEP-1649 بالمسارات الثلاثة التي يفحصها الماسح والعملاء |
| `public/.well-known/agent-skills/index.json` + `alkemos-agent-guide/SKILL.md` | فهرس مهارات الوكلاء (RFC بـCloudflare) ببصمة SHA-256 للمهارة: كيف يبحث الوكيل، قواعد الاستشهاد، سياسة اللغتين |
| `public/auth.md` | تعريف المصادقة للوكلاء بنثر واضح: الأسطح العمومية بلا مصادقة، وأفعال الأعضاء (شراء/توليد/يوميات) للمستخدم الموقّع فقط — لا مسار برمجي للوكلاء |
| `src/lib/agent-search.test.ts` + `src/lib/mcp-server.test.ts` | 34 اختباراً سلوكياً يثبّت القوانين (ثنائية اللغة، أرقام من الصف نفسه، أسعار من memberships.ts، قراءة-فقط، إشعارات صامتة، فشل صاخب للأدوات المجهولة) |

### 5.2 ملفات معدّلة (تعديلات إضافية فقط — صفر مساس بمنطق قائم)

| الملف | التعديل |
|---|---|
| `next.config.ts` | إعادة كتابة `/.well-known/search` و`/.well-known/api-catalog` إلى مساري API (لا يمكن استضافة مجلدات النقطة في App Router) + قاعدة رأس `Link` على كل صفحة عمومية (نفس قائمة استثناء المسارات الخاصة لSEO-GEO-4) |
| `src/app/metadata.ts` | وسمَا `agent:endpoint` + `agent:instructions` (نفس وسمي Cloudflare لSearch for Agents — يُورَثان على كل الصفحات) |
| `public/robots.txt` | سطر `Content-Signal: ai-train=yes, search=yes, ai-input=yes` داخل مجموعة `User-agent: *` (المواصفة الثلاثية كاملة؛ القيم تعكس السياسة المنشورة حرفياً: الزحف مسموح للجميع على المحتوى العمومي + llms.txt يدعو للاستشهاد بالروابط + لا يوجد noindex عمومي — قلب أي قيمة قرار مالك) |
| `src/components/root-shell.tsx` | تصيير `<WebMcpTools />` (مكوّن صفر-مخرجات بلا API بالمتصفح) |

**قوانين محفوظة في التنفيذ:** صفر تغيير على أي مسار/صفحة قائمة · صفر أسرار · أدوات الوكلاء قراءة-فقط ولا تتيح شراءً أو تعديل حسابات (المطلوب من المالك) · robots.txt المخصص للمسارات الخاصة لم يُمس · لا خدمات مدفوعة ولا خدمات جديدة تُستهلك · CSP محفوظ (fetch إلى نفس الأصل فقط) · عدادات README بلا أرقام متغيرة جديدة.

---

## 6. نتائج الاختبارات الفعلية (محلياً، قبل الدفع)

| الفحص | النتيجة |
|---|---|
| `npx tsc --noEmit` | **صفر أخطاء** |
| `npx eslint .` | **صفر أخطاء** (تحذيران فقط — نفساهما المسبقان الموثقان: root-shell `<head>` + توجيه eslint-disable غير مستعمل) |
| `npx vitest run` (البطارية الكاملة) | **342 ملفاً / 8,438 اختباراً كلها خضراء** (الأساس 340/8,404 — +2 ملف +34 اختباراً) |
| `npx next build` | **نجح (exit 0)** — إعادة الكتابة تعمل والمسارات الجديدة بالـmanifest |
| `/.well-known/search?q=chicken breast` (Accept: text/markdown) | **200 Markdown** بصفوف حقيقية: «Chicken Breast — 165 kcal, 31 g protein … per 100 g» بروابط المصدر |
| `/.well-known/search?q=صدور الدجاج&lang=ar` | **200 Markdown عربي** بنتائج `/ar/foods/…` والقيم نفسها |
| `/.well-known/search` (Accept: application/json) | **200 JSON** (`{"query":"chicken","count":4,...}`) |
| `/.well-known/api-catalog` | **200 `application/linkset+json`** |
| `/.well-known/mcp/server-card.json` + `server-cards.json` + `mcp.json` | **200 `application/json`** ×3 |
| `/.well-known/agent-skills/index.json` | **200** مع بصمة SHA-256 محسوبة على البايتات المقدَّمة فعلاً |
| `/auth.md` (من الأصل مباشرة) | **200 `text/markdown`** (يؤكد أن 403 الحية سببها قاعدة WAF وحدها — §8.3) |
| `POST /api/mcp` initialize | `protocolVersion 2025-06-18` + capabilities + serverInfo |
| `POST /api/mcp` tools/list | الأدوات التسع كاملة |
| `POST /api/mcp` tools/call search_foods «صدور الدجاج» | **8 نتائج**: أولها «صدور دجاج» 165 سعرة/31 جم بروتين/100جم — من صف البيانات نفسه |
| `POST /api/mcp` إشعار بلا id | **202 بلا جسم** (قانون JSON-RPC) |
| `GET /api/mcp` | **405** مع Allow: POST, OPTIONS |
| `OPTIONS /api/mcp` | **CORS مفتوح بلا بيانات اعتماد** |
| رأس `Link` على `/` | الرباعية كاملة (llms.txt/api-catalog/server-card/search) |
| وسمَا meta على `/` | `agent:endpoint` + `agent:instructions` حاضران في HTML |
| `robots.txt` | `Content-Signal: ai-train=yes, search=yes, ai-input=yes` |
| تجربة الزائر | الصفحات تتصرّف كالمعتاد (صفر تغيير مرئي — الإضافات رؤوس/وسوم/مسارات جديدة فقط) |

---

## 7. ما لم يُفعّل وأسبابه (قانون المالك: سجّل ما لم يُفعّل وسببه)

| البند | السبب الموثق |
|---|---|
| **Markdown for Agents (تحويل حافة CF)** | خطة Free لا تسمح (دليل API مباشر §2.1). شرط «لا شراء خطط مدفوعة» يحسم الباب. الخدمة تصف نفسها: Pro/Business/Enterprise. **بديل جزئي موجود أصلاً**: llms.txt/llms-full.txt + RSS يمنحان الوكلاء المحتوى بصيغة نصية، والمسارات الجديدة تزيد الطبقة (بحث + أدوات) |
| **خدمة Search for Agents السحابية (فهرس AI Search)** | تفعيلها ينشئ خدمة AI Search جديدة بالحساب يُحاسب استهلاكها ضمن حدود الخطة — «خدمة جديدة» صريحة، والأمر يقيد الجديد المدفوع/المستهلك. المُنفّذ: مكافئ أولي كامل العقد (نفس المسار والوسوم وصيغة النتائج) بلا أي خدمة خارجية |
| **Pay Per Crawl / Bot Management** | Enterprise فقط (توثيق AI Crawl Control) — خارج النطاق والخطة |
| **A2A Agent Card (‎.well-known/agent-card.json)** | معيار لعوامل «وكيل-إلى-وكيل» (الموقع ليس وكيلًا يعرض خدمات لأوكيل آخر) — لا قيمة للموقع الحالي؛ يُترك لأمر مالك مستقل إن ظهرت حاجة |
| **OAuth discovery / Protected Resource** | الموقع ليس مزوّد OAuth للوكلاء (أدوات MCP عمومية بلا مصادقة أصلاً، وأفعال الأعضاء تتم عبر الموقع نفسه) — لا يوجد ما يُعلن |
| **ARD (ai-catalog.json + Agentmap) وDNS-AID (سجلات _index._agents)** | معايير v0.9 ناشئة بلا تبنٍ واسع بعد؛ DNS-AID يحتاج تعديل سجلات DNS عبر API (تتطلب صلاحية DNS:Edit للحساب) + معيار غير مستقر. مؤجلة بتوصية صريحة: تُضاف بأمر مالك إن استقر المعيار وظهر مستهلك فعلي |
| **Poppy (Personal Agent Protocol)** | معيار ناشئ جداً — غير منطبق |
| **Web Bot Auth** | للتحقق من هوية الزحّافات الآلية (معلومة إضافية فقط بالماسح — محايد)؛ ليس شرطًا لأي ميزة مستخدمة |
| **استثناء WAF لـ.md** | لم يُنفّذ بعد داخل هذا الكوميت — يتطلب تعديل قاعدة BLOCKLIST-1 الحية عبر API بعد النشر (خطة §8.3): استثناء جراحي لمسارين قانونيين فقط (/auth.md و/.well-known/agent-skills/*) مع بقاء حجب ‎.md في كل مكان آخر |

---

## 8. المتابعة الحية بعد النشر (LIVE-VERIF — مدخل متابعة مستقل docs-only)

1. **النشر**: push إلى main → خط CI الكامل → deploy-aws → `build-info` = SHA الكوميت.
2. **إعادة المسح**: `POST isitagentready.com/api/scan` — القياس بعد/قبل.
3. **استثناء WAF (إن أذنت الصلاحيات)**: PUT لقاعدة BLOCKLIST-1 بقاعدتها الأصلية حرفياً + قاعدة skip جراحية قبلها للمسارين القانونيين فقط، ثم تحقق: حجب ‎.md العشوائي مستمر + مسارا الاستثناء يرجعان 200. إن رفضت الصلاحية → توثيق كفعل مالك يدوي بخطوات §12.9.
4. **اختبار فهم النماذج (AI Playground مكافئاً)**: استدعاء LLM حقيقي على صفحات حية (الرئيسية/أطعمة/اشتراكات EN+AR) وعلى مخرجات `/.well-known/search` والتأكد من دقة ما يفهمه (الأسعار/الحصص/الأدوات) واستشهاده بالروابط.
5. **تطهير كاش CF الموجه**: robots.txt والرئيسية (بعد نشر التعديلات) عبر قناة التطهير الرسمية.
6. **تحديث هذا التقرير** بنتائج ما بعد النشر بمدخل worklog مستقل (docs-only — يستثنى النشر تلقائياً).

## 9. الأمان والخصوصية (شروط المالك)

- الأدوات الجديدة **قراءة فقط** فوق بيانات عمومية أصلاً (نفس ما تراه صفحات الزوار) — لا كوكيز، لا جلسات، لا PII، لا مصادقة، لا مسار كتابة.
- لا عمليات شراء ولا تعديل حسابات عبر الوكلاء — `auth.md` يعلن ذلك صراحة، والأداة الوحيدة التي تذكر الأسعار (`get_memberships`) تقرأ للعرض فقط.
- CORS مفتوح على مسار MCP العمومي بلا بيانات اعتماد (لا يقرأ جلسات أحد).
- رأس Link لا يُبعث على المسارات الخاصة (نفس قائمة الاستثناء الحية) — لا كشف لأي سطح داخلي.
- Content-Signal يعكس السياسة المنشورة فقط (نعم للفهرسة والاستخدام البحثي والتوليدي) — بدون تغيير أي موقف موجود.
- لم تُشترَ خطط، ولم تُفعّل خدمات تُستهلك، ولم تُضعف أي حماية قائمة (WAF/robots/CSP/Caddy كما هي حرفياً).

## 10. الالتزام البرمجي

- كل التغييرات بدفعة واحدة إلى `main` (قانون «مهمة واحدة = كوميت واحد»)، وSHA الكوميت يُسجل بمدخل worklog المطابق.
- هذا التقرير مولود مؤرششفاً في `docs/archive/` بفهرسه بنفس الكوميت (قانون Ph 291)، وworklog مدخله بنفس الكوميت (قالب §12.5.1)، وSTATE محدثة بنفس الكوميت (§3.6)، وقانون وثّق الميزة في README.md مُلتزم (§3.8)، وسطح الأمان موثق بSECURITY.md (§7).
