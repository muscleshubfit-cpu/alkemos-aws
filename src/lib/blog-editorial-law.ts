/**
 * src/lib/blog-editorial-law.ts — THE single source of the article
 * editorial constitution (AUDIT_REPORT.md §9-المرحلة 1, item 2 —
 * «دستور prompts موحّد (single source)», owner order 2026-09-29).
 *
 * WHY THIS FILE EXISTS (audit C5/F8 — «نظاما توليد متوازيان بمواصفات
 * متضاربة»): the writing laws (ANSWER-FIRST / E-E-A-T / FACT GUARD)
 * lived as inline string constants inside the MAIN pipeline's P2
 * (blog-pipeline.ts) while the single-shot fallback generator
 * (ai-job-processors.ts) carried its own PARAPHRASED copies — same
 * intent, different bytes, drifting apart with every edit (the exact
 * fork pattern AR_MSA_EDITOR_LAW killed in Phase 175). This module is
 * the generalization of that precedent: ONE exported block per law,
 * imported byte-exact by every prompt builder — P1 outline, P2 content,
 * P4 review, and the coach-path fallback generator — with canary tests
 * proving no surface forks the text (blog-editorial-law.test.ts).
 *
 * LAWS OF THIS FILE:
 *   - Blocks are extracted BYTE-EXACT from blog-pipeline.ts (P2/P4) —
 *     the P2/P4 prompts compose to the exact pre-Phase-1 strings, so
 *     live model behavior is untouched (QUALITY-FIRST: no lowering).
 *   - The fallback generator's paraphrases are REPLACED by these
 *     canonical blocks (a raise, not a neutral swap — audit F8).
 *   - AR_MSA_EDITOR_LAW stays in blog-msa.ts (its own single source,
 *     consumer set, and test family) — this file generalizes the
 *     PATTERN, it does not absorb that law.
 *   - Anything here is BINDING on generation surfaces; the audit's
 *     docs-parity philosophy applies — change the law here and every
 *     surface changes with it in the same commit.
 */

export type EditorialLang = "en" | "ar";

// ─────────────────────────────────────────────────────────────────
// LANG — the language law (byte-exact LANG_RULE, blog-pipeline.ts
// Phase 173/176 lineage). Used by P1, P2, P4.
// ─────────────────────────────────────────────────────────────────
export const EDITORIAL_LANG_RULE: Record<EditorialLang, string> = {
  en: "Write in ENGLISH for an international fitness audience.",
  ar: "اكتب باللغة العربية الفصحى الحديثة السهلة والواضحة — عربية سليمة طبيعية يفهمها كل قارئ عربي من أي بلد (Pan-Arab Modern Standard Arabic)، بنبرة ودية عملية. ممنوع منعًا باتًا: أي لهجة محلية (مصرية أو خليجية أو غيرها)، والتعبيرات العامية التي لا يفهمها إلا أهل بلد معين (مثل: عشان، مش، ازاي، بتاع، كده، ده، دي، خلاص، حاجة بمعنى «شيء»)، والترجمة الحرفية عن الإنجليزية، والتراكيب الركيكة، وأخطاء النحو والإملاء. صُغ العناوين والأسئلة صياغة عربية سليمة طبيعية بحسب السياق (مثل: «كم من الماء أحتاج يوميًا؟» لا «كم ماء احتاج»). ليست لغة أدبية ثقيلة بل فصحى حديثة سهلة. كل المحتوى بالعربية بالكامل (بما في ذلك العناوين والروابط النصية). ممنوع أيضًا خلط كلمات إنجليزية/لاتينية سائبة داخل الجمل العربية (PHASE 176 — دليل حي: «يُ marketed»، «لا توجد evidences»، «shake مصل اللبن»): كل مصطلح يُكتب بالعربية أو يُعرَّب صوتيًا (الليوسين، الكازين، مشروب البروتين، ألكالين، الأدلة، البساطة، «مقابل» بدل vs)، والاستثناء الوحيد إشارة لاتينية بين قوسين بعد المصطلح العربي (مثل: «مصل اللبن (Whey)») أو أسماء العلامات (Alkemos).",
};

// ─────────────────────────────────────────────────────────────────
// ANSWER-FIRST — the GEO quotable-answer law (P2 + fallback).
// ─────────────────────────────────────────────────────────────────
export const EDITORIAL_ANSWER_FIRST: Record<EditorialLang, string> = {
  en: `ANSWER-FIRST (mandatory): the first or second paragraph must DIRECTLY answer the core search intent behind the title — a specific, quotable, practical answer (2-4 sentences) — before the article expands into detail. FORBIDDEN: generic scene-setting intros, filler, restating the title, or a long warm-up story before the answer.`,
  ar: `الإجابة أولًا (قانون إلزامي): الفقرة الأولى أو الثانية يجب أن تجيب مباشرة عن نية البحث الأساسية التي يطرحها العنوان — إجابة محددة عملية قابلة للاقتباس (٢-٤ جمل)، ثم يتوسع المقال في التفاصيل. ممنوع: مقدمات عامة، أو حشو، أو إعادة صياغة العنوان، أو مشهد تمهيدي طويل قبل الإجابة.`,
};

// ─────────────────────────────────────────────────────────────────
// E-E-A-T — expertise without fabrication (P2 + P4 + fallback).
// ─────────────────────────────────────────────────────────────────
export const EDITORIAL_EEAT: Record<EditorialLang, string> = {
  en: `E-E-A-T WITHOUT FABRICATION: expert reasoning and a practical coaching perspective are welcome; FABRICATING client stories, client results, testimonials, personal experiences, coaching cases, credentials, or experiments is strictly FORBIDDEN. Do not repeat the coach's name inside the body as an authority filler — attribution lives in the byline, not the prose.`,
  ar: `خبرة بلا اختلاق (E-E-A-T): يُسمح بمنظور تدريبي عملي واستنتاجات خبير، لكن ممنوع منعًا باتًّا اختلاق قصص عملاء أو نتائجهم أو شهادات أو تجارب شخصية أو مؤهلات أو تجارب تدريبية لم تحدث. لا تكرر اسم الكابتن أحمد زكي داخل النص كحشو لإظهار السلطة — الإسناد موجود في توقيع المقال نفسه.`,
};

// ─────────────────────────────────────────────────────────────────
// FACT GUARD — no invented studies/statistics/clinical claims
// (P2 + P4 + fallback). YMYL health content law.
//
// AUDIT_REPORT §9-المرحلة 2, item 2 (2026-09-29) — the HONEST
// CITATION amendment (option أ): evidence may now be cited as LINKS
// to the whitelisted authority domains (EDITORIAL_AUTHORITY_
// DOMAINS — WHO/NIH/CDC/Mayo plus the sport-science bodies ACSM/
// ISSN/NSCA/NASM/ACE/health.gov/eatright, audit-2 owner order
// 2026-09-29: the blog is NOT all medical — training/gear/nutrition
// articles need their own authorities, else the G4 floor has no
// natural citation target for them) — better for GEO than the old
// blanket ban. What stays ABSOLUTE: fabricating studies, authors, paper
// titles, statistics, or URLs. The deterministic enforcement behind
// this law: the P5 authority-link floor (blog-quality-gates G4) + the
// HEAD-verification gate (blog-link-verify.ts — dead citations are
// removed before the battery).
// ─────────────────────────────────────────────────────────────────
export const EDITORIAL_FACT_GUARD: Record<EditorialLang, string> = {
  en: `FACT GUARD (health/supplements/training/recovery/weight-loss/muscle-gain): present timing, dosage, numbers, and outcomes as commonly recommended ranges that depend on individual context — never as absolute rules. FABRICATING studies, authors, paper titles, URLs, statistics, or clinical claims is strictly FORBIDDEN. Citing evidence is allowed ONLY as markdown links to well-known authority domains (who.int, ncbi.nlm.nih.gov, pubmed.ncbi.nlm.nih.gov, ods.od.nih.gov, nccih.nih.gov, cdc.gov, mayoclinic.org, acsm.org, issn-online.org, nsca.com, health.gov, nasm.org, acefitness.org, eatright.org) — health AND sport-science/training/nutrition authorities — e.g. [WHO guidance on protein intake](https://www.who.int/...) or [CDC physical-activity guidance](https://www.cdc.gov/physical-activity/index.html) — where the link directly supports its sentence; every cited URL must be a page you are CERTAIN exists. Generic phrasing ("research suggests...", "evidence supports...") is the alternative when no certain authority link fits.`,
  ar: `حراسة الحقائق (صحة/مكملات/تدريب): قدّم التوقيتات والجرعات والأرقام والنتائج كتوصيات شائعة تعتمد على السياق الفردي (نطاقات، «يختلف حسب...»)، لا كقواعد مطلقة. ممنوع اختلاق دراسات أو باحثين أو عناوين أوراق أو روابط أو إحصاءات أو ادعاءات سريرية. الاستشهاد بالأدلة مسموح فقط كروابط markdown إلى نطاقات سلطات موثوقة معروفة (who.int, ncbi.nlm.nih.gov, pubmed.ncbi.nlm.nih.gov, ods.od.nih.gov, nccih.nih.gov, cdc.gov, mayoclinic.org, acsm.org, issn-online.org, nsca.com, health.gov, nasm.org, acefitness.org, eatright.org) — جهات صحية وجهات علوم الرياضة والتدريب والتغذية معًا — مثل [إرشادات منظمة الصحة العالمية عن البروتين](https://www.who.int/...) أو [إرشادات النشاط البدني من CDC](https://www.cdc.gov/physical-activity/index.html) — بشرط أن يدعم الرابط جملته مباشرة وأن تكون متأكدًا من وجود الصفحة. وعند غياب رابط سلطة متأكد منه: صياغة عامة فقط مثل «تشير الأدلة إلى...».`,
};

// ─────────────────────────────────────────────────────────────────
// DEPTH OVER LENGTH — anti-filler writing law (P2).
// ─────────────────────────────────────────────────────────────────
export const EDITORIAL_DEPTH_OVER_LENGTH: Record<EditorialLang, string> = {
  en: `DEPTH OVER LENGTH: no filler to hit a word count, no repeating the same advice in multiple sections, no generic motivational paragraphs, no keyword stuffing that deforms the language — if a point is simple, state it simply. Use a keyword verbatim ONLY when the sentence stays natural; otherwise rephrase naturally and closely. Write clean, quotable, information-dense prose (direct answers, clear definitions, concise factual statements, useful bullet lists, tables or clear comparisons only when they genuinely help).`,
  ar: `العمق لا الطول: لا حشو لبلوغ عدد كلمات، لا تكرار النصيحة نفسها في أكثر من قسم، لا فقرات تحفيزية عامة، لا حشو كلمات مفتاحية يفسد اللغة — إن كانت المعلومة بسيطة أجب عنها ببساطة. استخدم الكلمة المفتاحية بصيغتها الحرفية فقط إذا بقيت الجملة طبيعية، وإلا فصياغة طبيعية قريبة منها. العربيّة يجب أن تكون عربية طبيعية مستقلة تحريريًا (جمهور عربي، أمثلة تناسب الثقافة) — ليست ترجمة حرفية عن مقال إنجليزي.`,
};

// ─────────────────────────────────────────────────────────────────
// WORD TARGET — the generation-length law (P2's requirement 1 + P4's
// TARGET LENGTH line).
//
// SITE-REVIEW M2-3 (owner order 2026-12-18 «نفّذ البند التالي غير
// المنفّذ», defect E-02's «article too short» class): the P2 length
// instruction used to be the BARE BAND «1500-2500 words TOTAL» — but
// the publish floor (P5, kept at 1000 by the plan's law) measures BODY
// PROSE with the FAQ section EXCLUDED (the ART-4 split), and models
// systematically undershoot their length instruction (live-measured
// 736-939-word bodies vs the band, review 2026-12-15) — so a draft
// carrying a 150-300-word FAQ inside could clear P2's FAQ-inclusive
// floor and still die at P5's body-only floor at the most expensive
// point. The law now states the MEASURED SURFACE (body prose, FAQ
// excluded), the UNCHANGED hard floor (1000), and the GENERATION
// TARGET — 1200+ body-prose words: floor + 200, the SAME safety margin
// the P4 length-repair re-call already targets
// (Math.max(BLOG_EXECUTION_WORD_FLOOR + 200, draftWords)). The band
// stays the writing ask; the target is the writer's minimum deliverable
// — the plan's law: «إصلاح المولّد لا إضعاف البوابة» (both floors and
// every gate are untouched; the fix is generator-side only).
// ─────────────────────────────────────────────────────────────────
export const EDITORIAL_WORD_TARGET: Record<EditorialLang, string> = {
  en: `The publish floor is 1000 words of BODY PROSE — prose words of the body, the FAQ section EXCLUDED — and the article is REJECTED below it. Write 1500-2500 words TOTAL (do NOT stop before 1500; do NOT pad past usefulness), and treat 1200+ body-prose words (FAQ excluded) as your MINIMUM deliverable: length is checked on the body the reader actually gets, models routinely deliver less than asked, and the review pass may trim — the 200-word margin above the floor is what keeps the article publishable.`,
  ar: `أرضية النشر ١٠٠٠ كلمة من نثر متن المقال — كلمات نثر المتن، مع استثناء قسم الأسئلة الشائعة — وأي مقال دونها يُرفض. اكتب ١٥٠٠-٢٥٠٠ كلمة إجمالًا (لا تتوقف قبل ١٥٠٠؛ ولا تحشو فوق الجدوى)، واعتبر ١٢٠٠+ كلمة نثر للمتن (باستثناء قسم الأسئلة الشائعة) حدك الأدنى المسلَّم: فالطول يُقاس على المتن الذي يحصل عليه القارئ فعلًا، والنماذج تسلّم عادة أقل مما يُطلب منها، ومرحلة المراجعة قد تقتطع — هامش الـ٢٠٠ كلمة فوق الأرضية هو ما يُبقي المقال قابلًا للنشر.`,
};

// ─────────────────────────────────────────────────────────────────
// FAQ CONTRACT — the article-specific FAQ section law (P2's markdown
// section format; P4's review of it; the count/intent core also binds
// the fallback generator's JSON faq field).
//
// SITE-REVIEW M2-2 (owner order 2026-12-18 «نفّذ البند التالي غير
// المنفّذ», defect E-02's DOMINANT failure class): the contract now
// carries the REWRITE-ON-TOPIC generation instruction up front —
// «أعد كتابة أسئلة FAQ الأربعة–السبعة على موضوع المقال نفسه». The
// measured root cause (review 2026-12-15, 32/40 failed rows): models
// copied the niche-generic researched questions into the FAQ section;
// P5's deterministic filterFaqsByRelevance (≥2 shared meaningful words
// with title+focus keyword — UNCHANGED by M2-2, kept exactly as is per
// the plan) dropped them at publish, the count fell under 4, and G3
// killed the whole generated chain at its most expensive point. The
// same guidance existed ONLY as a post-hoc repairDiagnostics note
// (B1/RC3); it is now an explicit GENERATION law in P2 (this block,
// composed byte-exact) and P4 (instruction 6) — generation aligns with
// the filter instead of discovering it at publish.
// ─────────────────────────────────────────────────────────────────
export const EDITORIAL_FAQ_CONTRACT: Record<EditorialLang, string> = {
  en: `FAQ SECTION (mandatory, at the END of the article): 4-7 questions serving THIS article's actual search intent — questions a real searcher of THIS topic would ask, not generic fitness questions. REWRITE each question to be about THIS article's own topic: phrase it around the article's title subject so the question itself clearly names the topic — at publish, any question that does not share at least 2 meaningful words with the article's title/focus keyword is dropped by the deterministic relevance filter, and the section then falls below the 4-7 count and the article is rejected. Never copy the researched questions list into the FAQ section verbatim — rewrite the ones you keep so they sit on THIS article's topic. Do NOT pad with side questions the article doesn't need. EXACT format: the heading "## Frequently Asked Questions", then for each question one line "**The question?**" followed by a plain-text answer paragraph (no links, no tables inside answers).`,
  ar: `قسم الأسئلة الشائعة (إلزامي في نهاية المقال): ٤-٧ أسئلة تخدم نية البحث الفعلية لهذا المقال تحديدًا — أسئلة يسألها باحث حقيقي عن هذا الموضوع، لا أسئلة عامة عن اللياقة. أعد كتابة كل سؤال ليكون عن موضوع هذا المقال نفسه: صُغه حول موضوع العنوان بحيث يذكر السؤالُ نفسُه موضوع المقال بوضوح — فعند النشر يُسقط الفحص الحتمي للملاءمة أي سؤال لا يشترك بكلمتين ذواتَي معنى على الأقل مع عنوان المقال/كلمته المفتاحية، فيهبط عدد الأسئلة دون نطاق ٤-٧ ويُرفض المقال. ممنوع نسخ قائمة الأسئلة البحثية داخل قسم الأسئلة الشائعة كما هي — أعد كتابة ما تبقيه ليكون عن موضوع هذا المقال تحديدًا. ممنوع إضافة أسئلة جانبية عن مواضيع لا يحتاجها المقال. الصيغة الحرفية: عنوان القسم «## الأسئلة الشائعة» ثم لكل سؤال سطر «**السؤال؟»» يليه فقرة الإجابة (إجابة نصية مباشرة بلا روابط وبلا جداول).`,
};

/** The numeric FAQ count law (owner range, shared by the P5 publish
 * gate, the P4 review instruction, and the fallback generator's faq
 * field — one number, no drift). */
export const EDITORIAL_FAQ_COUNT_RANGE = { min: 4, max: 7 } as const;

// ─────────────────────────────────────────────────────────────────
// POINT-EDITING — the D-2 summarized editing block (CONTENT-QUALITY-
// SKILLS decision D-2, owner order 2026-12-20 «نفّذ القرار D-2 …
// إلى تعليمات مرحلة مراجعة المقالات P4 فقط»).
//
// WHAT THIS IS: the high-value editing rules distilled from the four
// live skills (.agents/skills/ — humanizer §12, humanizer-ar-msa
// pattern 2, copy-editing's AI-tells table, copywriting's point-edit
// mode), scoped to EXACTLY the three P1/P2-measured high-precision
// operational families (plan §13/§15/§18: doc-narration AR/EN ·
// dramatic fragment AR · AI tell-word «quietly» EN) plus the boiler-
// plate-opening/filler class the skills rank highest — nothing else.
// Each language block carries ONLY its measured families (the EN
// «quietly» rule never rides the AR block; the AR families never ride
// the EN block — plan §5.6: rules per language, never translated).
//
// WHERE IT COMPOSES: P4 reviewAndEnhance ONLY (blog-pipeline.ts) —
// never P1/P2, never the coach-path fallback generator, never the
// recipes pipeline (the D-2 order's hard boundary; the canary
// blog-p4-point-editing-d2.test.ts proves reach + byte-exactness).
//
// BUDGET: ~250-400 tokens per language on the repo's tokens_est
// basis (chars/4 — the ai-usage-meter fallback), pinned by test; NO
// new model call, NO new phase, NO other prompt grows.
//
// NOT A GATE: this is advisory editing craft inside the one P4 call
// the pipeline already makes — the style detectors stay read-only
// measurement (AGENTS §8 law) and no publish gate reads this block.
// ─────────────────────────────────────────────────────────────────
export const EDITORIAL_POINT_EDITING: Record<EditorialLang, string> = {
  en: `POINT-EDITING PASS (advisory editing craft — surgical POINT EDITS only; never rewrite a sound sentence for taste; what breaks no rule below stays untouched):
- Document-narration openings: an opening that announces the document ("In this guide you'll learn…", "This guide covers…", "This article explains…") is replaced by the substance itself — the direct promise, result, or first real claim — keeping every promised item's meaning (a "you will learn" map becomes working content, not an announcement).
- Self-answered rhetorical questions: delete the question ("The truth?", "The result?") and keep its answer.
- AI tell-word "quietly": delete it where it is an empty intensifier ("quietly sabotages" → "sabotages"); keep it only when it literally means without noise.
- Boilerplate openings and filler: delete hedges or throat-clearing that could introduce any article unchanged ("In today's fast-paced world…"); every deletion keeps the sentence's full meaning.
PROTECTED — never change: facts, numbers, doses, calories, percentages, dates, links, direct quotes, exercise instructions (sets/reps/rest), the writer's voice, and the exact Markdown/HTML structure (headings, tables, lists, links). Never add information, sources, or citations that are not already in the draft. These rules are editing guidance inside this review — NOT a rejection gate: fix the sentence at its cause; never pad, never invent.`,
  ar: `جولة التحرير النقطي (إرشاد تحريري — تعديلات موضعية جراحية فقط؛ لا تُعاد كتابة جملة سليمة لمجرد الأسلوب؛ وما لا يخالف قاعدة أدناه يبقى كما هو):
- افتتاحية إعلان المستند: الافتتاحية التي تعلن عن الوثيقة («في هذا الدليل ستتعلم…»، «هذا الدليل يغطي/يشرح…») تُستبدل بجوهر المضمون — الوعد أو النتيجة أو أول معلومة حقيقية — مع حفظ معنى كل بند موعود (خريطة «ما ستتعلمه» تصبح محتوى عاملًا لا إعلانًا).
- السؤال البلاغي المسؤول ذاتيًا: يُحذف السؤال («الحقيقة؟»، «النتيجة؟») ويبقى جوابه.
- الافتتاحيات الجاهزة والحشو: تُحذف عبارات التمهيد التي تصلح مقدمًا لأي مقال دون تغيير («في ظل التطورات…») وما لا يضيف معنى؛ كل حذف يحفظ معنى الجملة كاملًا.
- المحميّ الذي لا يتغير أبدًا: الحقائق والأرقام والجرعات والسعرات والنسب والتواريخ والروابط والاقتباسات الحرفية وتعليمات التمارين (المجموعات/التكرارات/فترات الراحة) وصوت الكاتب وبنية Markdown/HTML كما هي بالضبط (العناوين والجداول والقوائم). لا تُضاف معلومات أو مصادر أو استشهادات غير موجودة في المسودة. هذه القواعد إرشاد تحريري داخل هذه المراجعة وليست بوابة رفض: عالج الجملة عند سببها، بلا حشو وبلا اختلاق.`,
};

// ─────────────────────────────────────────────────────────────────
// CONSTRUCTION MANDATE — the S1 content-construction law
// (CONTENT-QUALITY-PIPELINE-REDESIGN, owner order 2026-12-25).
//
// MEASURED DEFECT THIS LAW KILLS (the task's audit, 2026-12-25): the
// 2026-12-24 AR body-recomposition pair — the P2 draft itself arrived
// with ZERO absolute calorie numbers, ZERO worked examples, ZERO
// tables and ZERO citations (queue row 00ee0332, read-only: draft
// 1115 words / 0 pubmed / 0 authority links), while the 2026-11-02
// predecessor article on the SAME topic carried 14 absolute-calorie
// mentions, 2 tables, 2 worked examples and 6 PubMed citations. The
// review stage then did construction work by prompt («expand thin
// sections…»), which is exactly the inversion this redesign fixes:
// DEPTH IS BUILT AT P2 (and the coach fallback), and the review is a
// polish layer only.
//
// WHY THE PIPELINE WENT SILENT ON CITATIONS (root cause, measured):
// P0's live research returns random web sources (fitness shops,
// YouTube, regional portals — row 00ee0332's source list carries
// ZERO authority domains), and FACT GUARD correctly forbids citing
// them or inventing URLs — so a model that obeys the law ships ZERO
// citations. The deterministic cure is the VERIFIED SEED pages (the
// BLOG-RECOVERY-3 verified-200 list): the construction law NAMES
// them so the writer always has certain-to-exist citation targets.
//
// WHERE IT COMPOSES: P2 (generateFullArticle) AND the coach-path
// fallback generator (ai-job-processors runArticleGenerate) — the
// UNIFIED EDITORIAL CONSTITUTION's no-fork law (one law, every
// surface). NEVER P1 (the outline shapes structure, P2 carries the
// mandate), never P4 (the review is polish-only — see
// EDITORIAL_POLISH_ONLY), never the recipes pipeline.
// ─────────────────────────────────────────────────────────────────
export const EDITORIAL_CONSTRUCTION_MANDATE: Record<EditorialLang, string> = {
  en: `CONSTRUCTION MANDATE (this draft is the ARTICLE ITSELF — the review stage will only polish language, never rebuild content): the article is COMPLETE here, with its depth built in from the start:
- WORKED EXAMPLE: include at least ONE fully worked example with real numbers (e.g. a trainee profile: body weight → estimated maintenance calories → the deficit applied → the resulting macro targets in grams), computed consistently so the numbers add up.
- CONCRETE NUMBERS: calorie and macro targets appear as RANGES plus at least one worked instance in absolute numbers — never percentages alone.
- STRUCTURE: use a comparison table or a step-by-step calculation block wherever it genuinely helps the reader copy the plan (not decoration).
- CITATIONS: cite at least 1-2 evidence claims as markdown links to authority domains. When the research context carries no authority-domain link, use one of these VERIFIED pages (they exist — link each only where it directly supports its sentence): https://www.who.int/news-room/fact-sheets/detail/healthy-diet · https://www.who.int/news-room/fact-sheets/detail/physical-activity · https://www.cdc.gov/physical-activity-basics/ · https://www.ncbi.nlm.nih.gov/books/NBK537084/ — never invent any other URL.
- RESEARCH FIDELITY: keep every specific number, dose, and range the research materials actually provided; answer every MUST-ANSWER question of this topic explicitly inside the relevant section.
Depth here is cheaper than depth at review: a specific, well-worked draft survives polishing intact.`,
  ar: `عقد البناء (هذه المسودة هي المقال نفسه — مرحلة المراجعة اللاحقة تصقل اللغة فقط ولن تعيد بناء المحتوى): المقال يكتمل هنا بعمقه من البداية:
- مثال محلول: اشتمل على مثال واحد محلول كامل بأرقام حقيقية (مثلًا: ملف متدرب — وزن الجسم ← تقدير سعرات الثبات ← العجز المطبق ← الماكروز الناتجة بالغرامات)، محسوبًا بشكل متسق تصحّ أرقامه معًا.
- أرقام ملموسة: تظهر أهداف السعرات والماكروز نطاقات مع مثال محلول واحد على الأقل بأرقام مطلقة — لا نسبًا مئوية فقط أبدًا.
- البنية: استخدم جدول مقارنة أو كتلة حساب خطوة بخطوة أينما يفيد القارئ فعلًا في نسخ الخطة (لا للزخرفة).
- الاستشهاد: استشهد على ادعاء أو ادعاءين على الأقل بروابط markdown إلى نطاقات سلطات موثوقة. إذا كان سياق البحث خاليًا من روابط نطاقات السلطات فاستخدم إحدى هذه الصفحات الموثقة (موجودة فعلًا — لا تربط إلا حيث تدعم جملتها مباشرة): https://www.who.int/news-room/fact-sheets/detail/healthy-diet · https://www.who.int/news-room/fact-sheets/detail/physical-activity · https://www.cdc.gov/physical-activity-basics/ · https://www.ncbi.nlm.nih.gov/books/NBK537084/ — ولا تختلق أي رابط آخر أبدًا.
- أمانة البحث: حافظ على كل رقم وجرعة ونطاق قدّمتها مواد البحث فعلًا، وأجب صراحة عن كل سؤال إلزامي من أسئلة هذا الموضوع داخل القسم المعني.
بناء العمق هنا أوفر بكثير من استدراكه عند المراجعة: المسودة المحددة المحلولة تتجاوز التلميع سليمة.`,
};

// ─────────────────────────────────────────────────────────────────
// POLISH-ONLY — the S3 final-polish law (CONTENT-QUALITY-PIPELINE-
// REDESIGN, owner order 2026-12-25).
//
// WHAT THIS IS: the review stage's CONTRACT OF SCOPE — it exists to
// stop the measured inversion where the review pass rebuilt, trimmed
// and de-cited articles the construction stage should have carried
// (the same audit as CONSTRUCTION MANDATE above; the two laws are the
// two halves of the redesign — build at P2, polish at P4).
//
// WHAT IT ALLOWS: language-level edits ONLY — naturalness, clarity,
// flow, transitions, de-duplication, cutting filler that adds no
// meaning. The skills layer (.agents/skills — humanizer,
// humanizer-ar-msa, copy-editing, copywriting) rides exactly this
// contract: the EDITORIAL_POINT_EDITING block below is its distilled
// form and its rules are the boundary of what may change.
//
// WHAT IT FORBIDS (each line is a measured loss class from the audit):
// deleting scientific information / worked examples / calculations /
// tables / citations · abbreviating to reduce length · changing a
// number, dose, formula or scientific meaning · replacing a specific
// professional explanation with a generic simplification · imposing
// one style across the AR/EN pair (each language keeps its own voice
// — plan §5.6's per-language law).
//
// WHERE IT COMPOSES: P4 reviewAndEnhance ONLY (blog-p4-review-
// contract.ts) — never P1/P2, never the coach-path fallback, never
// recipes. The net-length guard (≤15% net loss, floor intact) is
// enforced deterministically at the post-edit gate (S4) and P5 —
// this text is the prompt-side statement of it.
// ─────────────────────────────────────────────────────────────────
export const EDITORIAL_POLISH_ONLY: Record<EditorialLang, string> = {
  en: `POLISH-ONLY CONTRACT: construction happened upstream — you add none of it here. Your edits are language-level only: naturalness, clarity, flow, transitions, merging duplicated advice, cutting filler that carries no meaning. NEVER: delete scientific information, worked examples, calculations, tables or citations; shorten a section to reduce length; change any number, dose, formula or scientific meaning; swap a specific professional explanation for a generic simplification; or flatten the article's own voice toward a house template. If a sentence reads badly, rephrase it — do not remove it. If a fact is wrong, correct the number or wording and name the fix in factCheckNotes — never delete the fact.`,
  ar: `عقد التلميع فقط: البناء حدث قبل هذه الجولة فلا تضيف منه شيئًا — تعديلاتك لغوية فقط: السلاسة والوضوح والانسيابية والانتقالات، ودمج النصيحة المكررة، وحذف الحشو الذي لا يحمل معنى. ممنوع قطعًا: حذف معلومة علمية أو مثال محلول أو حساب أو جدول أو استشهاد؛ أو اختصار قسم لإنقاص الطول؛ أو تغيير أي رقم أو جرعة أو معادلة أو معنى علمي؛ أو استبدال شرح مهني محدد بصياغة عامة مبسطة؛ أو تسوية صوت المقال إلى قالب واحد موحد. إن ساءت صياغة جملة فأعد صياغتها — لا تحذفها. وإن كان ثمة خطأ فصحّح الرقم أو اللفظ وسمِّه في factCheckNotes — ولا تحذف الحقيقة أبدًا.`,
};

// ─────────────────────────────────────────────────────────────────
// LINKING — external authority whitelist (P4 instruction 9 + the P5
// authority-link gate) and the anchor grammar law (P4 instruction 7 +
// the P5 anchor gate). Audit F6/F7: 62/97 articles carried ZERO
// external links and ~124 anchors were raw keyword lists — these two
// constants are the LAW text; blog-quality-gates.ts enforces them
// deterministically at publish.
// ─────────────────────────────────────────────────────────────────

/** The ONLY external domains a generated article may cite as evidence
 * links. The first nine are the original P4 medical-science whitelist;
 * the five appended domains (audit-2, owner order 2026-09-29) are the
 * SPORT-SCIENCE/training/nutrition authorities: NSCA (strength &
 * conditioning), health.gov (ODPHP — the US Physical Activity
 * Guidelines), NASM + ACE (fitness-training certifying bodies — the
 * same anchors already trusted for the coach's own credentials), and
 * eatright.org (Academy of Nutrition and Dietetics). The blog's corpus
 * is training/nutrition-heavy, not purely medical — without these the
 * G4 authority-link floor has no natural citation target for sports
 * articles (the owner's audit-2 finding). Byte-order: P4-composable. */

/**
 * BLOG-RECOVERY-3 round-3 (2026-10-21, live run 39632881785): VERIFIED
 * seed authority links — every URL here answered HTTP 200 at commit time
 * (measured 2026-10-21 16:40 UTC with a plain GET). They ride the G4
 * repair directive so the review model never INVENTS authority URLs
 * (the measured failure: an invented ODS path 404ed at publish
 * verification, the link was removed, and the gate failed again — the
 * loop could not converge while every cycle fabricated a different dead
 * path). The link-verify publish step still removes any seed that later
 * dies — the seeds buy convergence, not immortality.
 */
export const EDITORIAL_SEED_AUTHORITY_LINKS: readonly string[] = [
  "https://www.who.int/news-room/fact-sheets/detail/healthy-diet",
  "https://www.who.int/news-room/fact-sheets/detail/physical-activity",
  "https://www.cdc.gov/physical-activity-basics/",
  "https://www.ncbi.nlm.nih.gov/books/NBK537084/",
];

export const EDITORIAL_AUTHORITY_DOMAINS: readonly string[] = [
  "who.int",
  "ncbi.nlm.nih.gov",
  "pubmed.ncbi.nlm.nih.gov",
  "ods.od.nih.gov",
  "nccih.nih.gov",
  "cdc.gov",
  "mayoclinic.org",
  "acsm.org",
  "issn-online.org",
  "nsca.com",
  "health.gov",
  "nasm.org",
  "acefitness.org",
  "eatright.org",
];

/** The anchor grammar law (content-audit §1.3, 2026-09-28) — the core
 * sentence byte-exact from the P4 instruction; the P5 anchor gate is
 * its deterministic enforcement. */
export const EDITORIAL_ANCHOR_GRAMMAR_LAW =
  'ANCHOR GRAMMAR LAW (content-audit §1.3, 2026-09-28): every anchor text MUST be a short natural phrase that reads grammatically inside its sentence — either the article\'s exact title or a 2-5 word phrase with normal articles/prepositions. NEVER use a raw keyword list ("training adjustments menstrual cycle female lifters"), never stack long-tail keywords as anchor text, and never add a sentence whose only purpose is to host the link (if the sentence doesn\'t serve the reader without the link, delete the sentence, not just the link).';
