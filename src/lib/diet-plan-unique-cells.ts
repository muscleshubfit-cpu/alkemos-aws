/**
 * DIET-PLAN UNIQUE CELLS — the D-1/P0-A uniqueness substitution layer.
 *
 * THE LADDER IS COMPLETE (SEO-GEO-CLOSURE-VERIFY 2026-12-28, owner order
 * 2026-12-28 «نفّذ مصفوفة خلايا الخطط… الـ44 بندًا المتبقية على دفعات مع
 * اختبارات جودة فعلية»): all 48 cells of the matrix (6 levels × 4 systems
 * × 2 languages) now carry unique editorial content. Batch 0 (the four
 * owner-reviewed drafts of 03-CONTENT-DRAFTS.md) stays inline below; batches
 * 1-4 (the remaining 44 cells) live in the four per-system modules imported
 * and spread at the bottom of each map:
 *   diet-plan-unique-cells-balanced.ts      (EN 5 + AR 4 — batch 0 holds the rest)
 *   diet-plan-unique-cells-high-protein.ts  (EN 6 + AR 6)
 *   diet-plan-unique-cells-keto.ts          (EN 5 + AR 6)
 *   diet-plan-unique-cells-vegetarian.ts    (EN 6 + AR 6)
 *
 * WHAT THIS IS: the five shared blocks that made the matrix 70–79%
 * textually identical (the measured CNI root cause — docs/archive/
 * SEO-CNI-SELECTION-ANATOMY-2026-11-10.md §5) replaced per cell: level
 * guide (both signatures) · system guide (both signatures) · the numbers
 * paragraph · the 5 FAQs · the customization card text. Measured on the
 * cell body text (the P0-A 5-gram containment method, no site chrome):
 * worst pair 0.033 EN / 0.032 AR against the ladder's 0.21 cap — the
 * legacy matrix measured 0.27–0.42 on the same metric.
 *
 * LAWS (guarded by src/lib/__tests__/diet-plan-unique-cells.test.ts):
 *   - Keys are `${level}/${system-slug}` per language surface; the legacy
 *     fallback in uniqueCellFor stays as armor only — no cell reaches it.
 *   - The links and their anchors inside the customization card and the
 *     macros label are STRUCTURAL (rendered by the page templates —
 *     never duplicated here); this module carries only the surrounding
 *     prose, split around the injection points.
 *   - MSA Arabic on the AR surface / natural English on the EN surface —
 *     the cells are origin-language prose, NOT translations (the
 *     §12.19 «لا ترجمة مباشرة» law); zero bare Latin letters on the AR side.
 *   - Every number is the ENGINE's printed solve or macro target for the
 *     cell (solveDayPlan / macroTargets) — no invented numbers.
 */

export interface UniqueCellFaq {
  q: string;
  a: string;
}

export interface UniqueCellContent {
  /** Replaces LEVEL_GUIDANCE in BOTH its signatures (intro para 1 + the
   *  "Why {level} calories?" section). */
  levelGuide: string;
  /** Replaces SYSTEM_GUIDANCE in BOTH its signatures (intro para 2 + the
   *  "About the {system}" section). */
  systemGuide: string;
  /** Replaces the computed intro's third paragraph. */
  numbersPara: string;
  /** The 5 cell-specific FAQs (exact count — the P5-adjacent quality bar). */
  faqs: UniqueCellFaq[];
  /** Customization card paragraph 1, split around the two tool links:
   *  [card1Pre] plan-your-meals-with-AI [card1Mid] meal-planner [card1Post]. */
  card1Pre: string;
  card1Mid: string;
  card1Post: string;
  /** Customization card paragraph 2, split around the calculator link:
   *  [card2Pre] calorie-calculator [card2Post]. */
  card2Pre: string;
  card2Post: string;
  /** The macros-label sentence, split around the macro-calculator link:
   *  [macrosPre] macro-calculator [macrosPost]. */
  macrosPre: string;
  macrosPost: string;
  /** The closing note after the printed day total. */
  closingNote: string;
}

// ═════════════════════════════════════════════════════════════════
// EN — batch 0: 2500/balanced + 2500/keto
// ═════════════════════════════════════════════════════════════════

import { CELLS_EN as BALANCED_EN, CELLS_AR as BALANCED_AR } from "@/lib/diet-plan-unique-cells-balanced";
import { CELLS_EN as HIGH_PROTEIN_EN, CELLS_AR as HIGH_PROTEIN_AR } from "@/lib/diet-plan-unique-cells-high-protein";
import { CELLS_EN as KETO_EN, CELLS_AR as KETO_AR } from "@/lib/diet-plan-unique-cells-keto";
import { CELLS_EN as VEGETARIAN_EN, CELLS_AR as VEGETARIAN_AR } from "@/lib/diet-plan-unique-cells-vegetarian";

export const UNIQUE_CELLS_EN: Record<string, UniqueCellContent> = {
  "2500/balanced": {
    levelGuide:
      "Within this matrix, 2500 calories balanced is the working day of someone who trains four times a week or earns a living with his body. The day on this page lands at 2499 kcal — 594 at breakfast, 879 at lunch, 779 at dinner, 247 as a snack — and the shape matters as much as the total: the two large meals bracket the busiest hours, while bread (41 g) closes breakfast and rice (250 g) closes lunch as the plan's flex items. If your weekly trend disagrees with the number, move it; the structure travels with you.",
    systemGuide:
      "Here is what a 30/40/30 split looks like when it is food, not arithmetic: 188 g of protein arrive as boiled eggs, chicken breast, tilapia, cottage cheese, and yogurt — five sources, none of them powder; 250 g of carbs ride on baladi bread, white rice, baked potato, and an apple; and the 83 g of fat are mostly poured olive oil plus what the whole foods themselves carry. That is the entire trick of this system at this level: familiar meals, measurable grams, nothing exotic to sustain.",
    numbersPara:
      "Read the macro split against the day above rather than as a separate theory: lunch carries 879 kcal because it fronts the largest carbohydrate serving (250 g of rice), dinner's 779 kcal lean on 250 g of potato, and the snack exists to hold protein and fruit without disturbing the two main meals. Protein at 188 g (750 kcal), carbs at 250 g (1000 kcal), and fat at 83 g (750 kcal) are targets the real foods land close to — inside the tolerance of honest rounding.",
    faqs: [
      {
        q: "Why does lunch carry the largest share of calories in this plan?",
        a: "Because it sits at the center of the active day this level assumes: 879 kcal with 250 g of rice places the biggest carbohydrate serving where training, walking, and work actually spend it. If your schedule peaks in the evening instead, moving part of lunch's rice into dinner is a legitimate adjustment — the engine only asks that the day re-land near 2499 kcal and protein stays near 188 g.",
      },
      {
        q: "What do the flex items actually do?",
        a: "Each meal has one item the plan adjusts to close the calorie gap: bread at breakfast, rice at lunch, mixed vegetables at dinner, and yogurt at the snack. When the engine trims or adds grams it starts there — which tells you exactly where to adjust too. Swap a food, keep its role (a starch for a starch, a lean protein for a lean protein), then re-total the day.",
      },
      {
        q: "The day totals 2499 calories, not 2500 — is that a mistake?",
        a: "No. Real foods in 5-gram steps cannot hit an arbitrary target to the calorie, so the engine closes every day within a tolerance of roughly 10 kcal. Across a week a 1-kcal daily gap is invisible; weighing the food is what keeps the real error small, not chasing the last calorie on paper.",
      },
      {
        q: "Can I use this same day on training-rest days?",
        a: "The day is printed for the training context this level assumes, and it stays the reference: weigh its flex items as printed, and let your weekly weight trend — not a ready formula — tell you whether quiet days need a different shape. When they do, regenerate the day at your verified target: the AI planner rebuilds the same system in grams, and the meal planner lets you hold protein and vegetables while you adjust the starches by hand. What the plan does not reward is eating the training day twice: once for the work and once from habit.",
      },
      {
        q: "I manage a chronic condition with medication — does this day need a review first?",
        a: "This page is general planning for healthy adults, and the day itself is ordinary food. The numbers worth bringing to your physician are the daily carbohydrates (250 g) and wherever your sodium sits once seasoning is added — especially with diabetes or hypertension. Treat the plan as a concrete, gram-level discussion piece with your professional, not as a prescription written around your labs.",
      },
    ],
    card1Pre:
      "Two numbers carry this page when you customize it: the day total of 2499 kcal and the protein anchor of 188 g — hold those two and rearrange the rest of the day freely. The fastest route is ",
    card1Mid:
      " — it regenerates a complete day in grams from your number, system, and preferences (AI generation is a paid subscriber feature — Premium and above). For exact manual control that stays free, open the ",
    card1Post:
      " — it works for visitors without an account — and enter this plan's items (the 250 g of rice, the tilapia, the measured oils) at your own grams, watching the totals build live until your day lands on target.",
    card2Pre: "And if 2500 is not yet a verified number for you, the ",
    card2Post:
      " comes first: honest age, weight, height, and activity — and if your figure lands at a neighboring level, 2000 or 3000, the library already holds that level too.",
    macrosPre:
      "The table above and the day plan tell the same story twice — once as targets, once as weighed food. To tune the split itself (more protein, fewer carbs), the ",
    macrosPost: " computes any variant from your calories in copyable grams.",
    closingNote:
      "Weights are cooked or ready-to-eat; the eggs are counted after boiling and the rice after cooking, which is why the same food weighs differently raw — weigh it the way the plan prints it.",
  },

  "2500/keto": {
    levelGuide:
      "At 2500 calories, keto is not a beginner's experiment — it is the version of the system for larger or very active people who already know how to run on fat. This page's day totals 2501 kcal, and its shape differs from every balanced page: breakfast is the fattiest meal at 837 kcal, the four meals sit in a flatter band (837 / 708 / 651 / 305), and 15 g of butter or 23 g of olive oil do the closing work that bread and rice do elsewhere in the matrix.",
    systemGuide:
      "Read against this day, the 25/5/70 split stops being percentages and becomes 156 g of protein, 31 g of carbs, and 194 g of fat. The 31 g deserve a closer look: they arrive inside avocado (115 g), broccoli (235 g), spinach (235 g), and green salad — fibrous foods that carry their carbohydrates with structure, not sugars that arrive alone. Protein is deliberately moderate: the system spends its calorie budget on fat, and pushing protein up while holding 70% fat means pushing something real out of the day.",
    numbersPara:
      "Nearly three quarters of this day — 1750 of 2501 kcal — rides on 194 g of fat, which is why the measured fats (butter at breakfast and dinner, olive oil at lunch, walnuts and cheddar at the snack) are the plan's real levers: one unmeasured pour can move the day by more than 100 kcal. Protein at 156 g (625 kcal) and carbs at 31 g (125 kcal) are ceilings to respect, not quotas to force.",
    faqs: [
      {
        q: "Where do the 31 grams of carbs in this day actually come from?",
        a: "From the plate, not the pantry: avocado, broccoli, cooked spinach, and green salad carry them inside fiber and water. No bread, rice, potato, or fruit appears anywhere in the plan. In practice, staying under the carb ceiling at 2500 calories is rarely about the printed foods — it is about what gets added on top: sauces, milk in coffee, drinks, and a casual taste of the excluded foods.",
      },
      {
        q: "Is 2500 calories too high for keto fat loss?",
        a: "For a heavy, highly active man 2500 kcal can be a genuine deficit; for a smaller, sedentary person it can be maintenance or a surplus. The system does not change energy arithmetic — it only changes what fuels it. Run the calorie calculator, take your own number seriously, and let this page serve whoever's number actually is 2500.",
      },
      {
        q: "What do the adaptation weeks feel like at this fuel level?",
        a: "The familiar one-to-two-week dip in training output and general crispness still happens, but abundant fuel takes the edge off it compared with running keto at an aggressive deficit. The plan's own lever during those weeks is honest measurement: keep the printed grams and read the weekly trend instead of improvising fixes. If the dip drags past three weeks or feels worse than a rough patch, take it to your physician — a lingering adaptation dip is a review matter, not a grams problem.",
      },
      {
        q: "Why is butter measured in grams instead of as needed?",
        a: "Because the measured fats are what close this day to 2501 kcal. Free-pouring butter and oil is the classic way keto days drift several hundred calories upward while everything still looks low-carb. Weigh them like every other item; if you want more fat at breakfast, add it in grams and watch where the day lands.",
      },
      {
        q: "Does this day need medical sign-off before I start?",
        a: "More than any other page in this matrix, yes if you take glucose-lowering or blood-pressure medication: a day with 31 g of carbohydrates changes the variables those medications assume. This page is general planning for healthy adults; bring the printed day — 156 g protein, 31 g carbs, 194 g fat — to your physician and let it be the discussion piece, not the prescription.",
      },
    ],
    card1Pre:
      "Customizing a keto day has one rule this page makes visible: protect the fat architecture first — the measured butters and oils are what hold the day at 2501 kcal. Adjust from there: ",
    card1Mid:
      " regenerates the day from your number and preferences in seconds (a paid subscriber feature — Premium and above); or open the ",
    card1Post:
      " — free for every visitor, no account needed — and enter this day's items (the avocado, the weighed butter, the walnuts) at your own grams, keeping an eye on the fat total as it builds live.",
    card2Pre:
      "And if 2500 is not your verified number, run the ",
    card2Post:
      " before touching a gram — keto at the wrong calorie level is the most expensive way to learn it; the library holds this system at every level from 1200 to 3000.",
    macrosPre:
      "At 70% fat the table above is the whole game: protein at 156 g and carbs at 31 g barely move, while fat carries 1750 kcal. To see this split at a different calorie level, the ",
    macrosPost: " computes it from your calories in copyable grams.",
    closingNote:
      "Weights are cooked or ready-to-eat; the salmon and spinach reach the plate cooked and the butter is weighed cold — a 5-gram miss on butter is about 36 kcal, so the scale does the real work here.",
  },

  // ── batches 1-4 (the remaining 44 cells) ──────────────────────────
  ...BALANCED_EN,
  ...HIGH_PROTEIN_EN,
  ...KETO_EN,
  ...VEGETARIAN_EN,
};

// ═════════════════════════════════════════════════════════════════
// AR — batch 0: 2500/balanced + 3000/balanced
// ═════════════════════════════════════════════════════════════════

export const UNIQUE_CELLS_AR: Record<string, UniqueCellContent> = {
  "2500/balanced": {
    levelGuide:
      "في هذه المصفوفة، الـ2500 سعرة بالنظام المتوازن هي يوم العمل لمن يتدرب أربع مرات في الأسبوع أو يعيش على جسده في عمله. يوم هذه الصفحة يهبط على 2499 سعرة موزعة 594 فطورًا و879 غداءً و779 عشاءً و247 وجبة خفيفة — والشكل هنا مهم كالإجمالي: الوجبتان الكبيرتان تحيطان بساعات النشاط، والخبز (41 جم) يغلق الفطور والأرز (250 جم) يغلق الغداء بوصفهما الصنفين المرنين في الخطة. وإذا خالفتك موازين أسبوعك في الرقم فحرّكه — البنية تنتقل معك.",
    systemGuide:
      "على طعام هذه الصفحة يتوقف كون 30/40/30 نسبًا ويصير أرقامًا محسوسة: ‏188 جم بروتين تأتي من بيض مسلوق وصدر دجاج وسمك بلطي وجبنة قريش وزبادي — خمسة مصادر بلا مسحوق واحد؛ و250 جم كربوهيدرات يحملها خبز بلدي وأرز أبيض وبطاطس مشوية وتفاحة؛ و83 جم دهن غالبها زيت زيتون مقيس وما تحمله الأطعمة نفسها. هذا كل سر النظام عند هذا المستوى: وجبات مألوفة، غرامات قابلة للوزن، ولا شيء غريبًا يُطلب منك الاستمرار عليه.",
    numbersPara:
      "اقرأ توزيع الماكروز على اليوم أعلاه لا بوصفه نظرية منفصلة: الغداء يحمل 879 سعرة لأنه يقدّم أكبر حصة كربوهيدرات (250 جم أرز)، و779 سعرة العشاء تستند إلى 250 جم بطاطس، والوجبة الخفيفة موجودة لتحفظ البروتين والفاكهة دون أن تمس الوجبتين الرئيسيتين. بروتين 188 جم (750 سعرة) وكربوهيدرات 250 جم (1000 سعرة) ودهون 83 جم (750 سعرة) أهداف يقترب منها الطعام الحقيقي بهامش التقريب الصادق.",
    faqs: [
      {
        q: "لماذا يحمل الغداء أكبر حصة من سعرات هذه الخطة؟",
        a: "لأنه يجلس في قلب اليوم النشط الذي يفترضه هذا المستوى: ‏879 سعرة مع 250 جم أرز تضع أكبر حصة كربوهيدرات حيث يُصرف الجهد فعلًا في التدريب والعمل والحركة. فإن كان ذروة يومك مسائيًا فمن الشرعي أن تنقل شطرًا من أرز الغداء إلى العشاء — المحرك لا يطلب إلا أن يعود اليوم قريبًا من 2499 سعرة ويبقى البروتين قريبًا من 188 جم.",
      },
      {
        q: "ماذا تفعل الأصناف المرنة في الخطة؟",
        a: "لكل وجبة صنف واحد تعدّل به الخطة إجماليها: الخبز في الفطور، والأرز في الغداء، والخضار المطبوخة في العشاء، والزبادي في الوجبة الخفيفة. حين يزيد المحرك الغرامات أو يقلصها فإنه يبدأ من هنا — وهذا يخبرك أنت أيضًا أين تعدّل. بدّل صنفًا مع حفظ دوره (نشوية مكان نشوية، وبروتين قليل الدهن مكان نظيره) ثم أعد حساب اليوم.",
      },
      {
        q: "اليوم يبلغ 2499 سعرة لا 2500 بالضبط — أهذا خطأ؟",
        a: "لا. الأطعمة الحقيقية بخطوات 5 جم لا تصيب هدفًا اعتباطيًا بالسعرة، لذا يغلق المحرك كل يوم بهامش نحو 10 سعرات. وفي ميزان أسبوع كامل لا يُرى فارق سعرة واحدة يوميًا؛ ما يصغر الخطأ فعليًا هو وزن الطعام لا ملاحقة آخر سعرة على الورق.",
      },
      {
        q: "هل أستخدم اليوم نفسه في أيام الراحة من التدريب؟",
        a: "اليوم مطبوع لسياق التدريب الذي يفترضه هذا المستوى، ويبقى هو المرجع: وزِن أصنافه المرنة كما طُبع، ودَع اتجاه وزنك الأسبوعي — لا معادلة جاهزة — هو من يخبرك إن كانت للأيام الهادئة شكل آخر. وإذا احتاجت فأعد توليد اليوم عند رقمك المتحقق: المخطط بالذكاء الاصطناعي يبني النظام نفسه بالغرامات، ومخطط الوجبات يتركك تحفظ البروتين والخضار وتضبط النشويات بيدك. ما لا تكافئه الخطة هو أكل يوم التدريب مرتين: مرة مقابل الجهد ومرة من العادة.",
      },
      {
        q: "أعالج حالة مزمنة بأدوية — هل يحتاج هذا اليوم مراجعة أولًا؟",
        a: "هذه الصفحة تخطيط عام لبالغين أصحاء، واليوم نفسه طعام عادي. الأرقام التي تستحق أن تصل إلى طبيبك هي الكربوهيدرات اليومية (250 جم) وموضع الصوديوم بعد التوابل والإضافات، خصوصًا مع السكري أو ضغط الدم. اجعل الخطة مادة نقاش بالغرامات مع مختصك، لا وصفة صادرة باسمك.",
      },
    ],
    card1Pre:
      "رقمان يحملان هذه الصفحة عند التخصيص: إجمالي اليوم 2499 سعرة ومرساة البروتين 188 جم — احفظهما وأعد ترتيب بقية اليوم بحرية. أسرع طريق: ",
    card1Mid:
      " — يعيد توليد يوم كامل بالغرامات من رقمك ونظامك وتفضيلاتك في ثوانٍ (التوليد بالذكاء الاصطناعي ميزة مشتركة مدفوعة — بريميوم وأعلى). وللتحكم اليدوي الدقيق الذي يظل مجانيًا افتح ",
    card1Post:
      " — يعمل للزوار بلا حساب — وأدخل أصناف هذا اليوم (250 جم أرز، وسمك البلطي، والزيوت المقاسة) بغراماتك أنت، وراقب الإجماليات تُبنى لحظيًا حتى يهبط يومك على هدفك.",
    card2Pre: "وإن لم يكن 2500 رقمًا متحققًا لديك بعد ف",
    card2Post:
      " أولًا: عمر ووزن وطول ونشاط صادق — وإن هبط رقمك في مستوى مجاور كـ2000 أو 3000 فالمكتبة تضم ذلك المستوى أيضًا.",
    macrosPre:
      "الجدول أعلاه وخطة اليوم يقولان الحكاية نفسها مرتين: مرة أهدافًا ومرة طعامًا موزونًا. وإن أردت تغيير التوزيع نفسه — بروتينًا أكثر أو كربوهيدرات أقل — ف",
    macrosPost: " تحسبه لك من سعراتك بغرامات قابلة للنسخ.",
    closingNote:
      "الأوزان مطبوخة أو جاهزة للأكل؛ البيض يُوزن بعد السلق والأرز بعد الطبخ، ولهذا يختلف وزن الطعام نفسه نيئًا ومطبوخًا — زِنه بالطريقة المطبوعة نفسها.",
  },

  "3000/balanced": {
    levelGuide:
      "الـ3000 سعرة المتوازنة هنا ليست إغراقًا بالطعام بل يوم بناء محسوب: ‏3000 سعرة موزعة 761 فطورًا و1029 غداءً و916 عشاءً و294 وجبة خفيفة. المشكلة العملية عند هذا المستوى ليست المنع بل الحجم — 300 جم أرز في الغداء و300 جم بطاطس في العشاء كمية يواجهها فم حقيقي — ولهذا بُني اليوم على الدهن المقاس (زيت الزيتون في كل وجبة) ووجبة خفيفة مضغوطة تحمل 294 سعرة في حجم صغير. من يصعد إلى هذا المستوى من 2500 لن يجد طعامًا جديدًا؛ سيجد الحصص نفسها أكبر بمقياس واضح.",
    systemGuide:
      "عند 3000 سعرة تتحول نسب 30/40/30 إلى: ‏225 جم بروتين (900 سعرة) و300 جم كربوهيدرات (1200 سعرة) و100 جم دهن (900 سعرة). البنية نفسها التي عند 2500 — بيض وخبز وقريش فطورًا، ودجاج وأرز غداءً، وبلطي وبطاطس عشاءً — لكن المقياس تغيّر: ‏+35 جم بيض في الفطور، و+50 جم أرز في الغداء، و+50 جم بطاطس في العشاء. هذا هو أسلوب النظام في الزيادة: تمديد الحصص المألوفة بدل إدخال أطعمة جديدة يحتمل أن جهازك الهضمي لا يعرفها.",
    numbersPara:
      "ميزانية هذا اليوم تُقرأ من طاولة واحدة: الغداء وحده 1029 سعرة لأنه يجمع أكبر بروتين (270 جم دجاج) مع أكبر نشوية (300 جم أرز)، والعشاء 916 سعرة يقاربه ببطاطس 300 جم، والفطور 761 يفتح اليوم ببيض أكثر من أي مستوى أدنى. بروتين 225 جم وكربوهيدرات 300 جم ودهون 100 جم ليست شعارات — كل رقم منها ظاهر في جدول الغرامات أعلاه موزعًا على الوجبات الأربع.",
    faqs: [
      {
        q: "كيف آكل 3000 سعرة والشبع يوقفني؟",
        a: "بالسعرات الرخيصة حجمًا لا بالأطباق الإضافية: زيت الزيتون المقيس (10–15 جم لكل وجبة) يضيف 88–133 سعرة بلا حجم يُذكر، والخبز البلدي كثيف سعريًا مقارنة بالخضار، والزبادي مع التفاحة يجعلان وجبة الخفيفة 294 سعرة في كوب. ابدأ بالطبق الرئيسي كما طُبع، وإن توقف جوعك قبل إغلاق اليوم فالمرجع أولًا هو الأصناف المرنة — لا الحشو بالدهون العشوائية ولا الحلويات.",
      },
      {
        q: "أين تذهب الزيادة عن 2500 في هذه الخطة؟",
        a: "في مقياس الحصص لا في نوع الطعام: بيض الفطور يصعد 190 إلى 225 جم، وخبزها 41 إلى 56 جم، وأرز الغداء 250 إلى 300 جم، وبطاطس العشاء 250 إلى 300 جم، والعشاء كله يرتفع من 779 إلى 916 سعرة. أي أن الفارق كله نحو 500 سعرة موزع على أصناف تعرفها بالفعل — ولهذا يُبنى البناء على هذا القالب بدل وجبات جديدة كل أسبوع.",
      },
      {
        q: "كم يصعد الوزن الصحيح على هذه الخطة أسبوعيًا؟",
        a: "باتجاه الأسبوع لا بقراءة يوم: زِن نفسك بالظروف نفسها وقارن متوسط الأسبوع بالأسبوع، ودَع إيقاع صعودك يستقيم على رقمك المتحقق لا على معدل عام مقتبس. الخطة تقدم بنية الغرامات لهدفها المعلوم (3000 سعرة)، وأما سرعة الوزن المناسبة فتحددها أهدافك ومراجعتك مع مختصك — وإن ظل المتوسط أسبوعين بلا حركة مع التزام صادق فالمراجعة أولًا قبل أي تمديد لليوم من عندك.",
      },
      {
        q: "هل أحتاج مخفوقات أو مكملات لتغطية هذا اليوم؟",
        a: "لا — هذا اليوم يُغلق من المطبخ لا من العلبة: البيض والدجاج والبلطي والقريش تحمل 225 جم بروتين، والأرز والبطاطس والخبز تحمل 300 جم كربوهيدرات، وزيت الزيتون المقيس يوصل الدهون إلى 100 جم. المخفوق خيار راحة في أيام الانشغال لا شرط للبناء، وأي إضافة عليه تُحسب ضمن اليوم لا فوقه.",
      },
      {
        q: "مع السكري أو ضغط الدم — ما الذي يستحق المراجعة في يوم 3000 سعرة؟",
        a: "الكربوهيدرات هنا 300 جم يوميًا موزعة على خبز وأرز وبطاطس وتفاح — رقم يستهدف مراجعة صريحة مع الطبيب عند السكري قبل الاعتماد، ومع أدوية الضغط يبقى موضع الصوديوم والتوابل هو البند الأول. الصفحة تخطيط عام لبالغين أصحاء؛ اجعلها لوحة أرقام محسوسة تناقشها مع مختصك لا بديلًا عن متابعته.",
      },
    ],
    card1Pre:
      "عند البناء رقم واحد يحكم التخصيص: إجمالي اليوم 3000 سعرة — والبروتين 225 جم خط الحماية فوقه. أسرع طريق للحفاظ عليهما: ",
    card1Mid:
      " — يبني يومًا كاملًا بالغرامات من رقمك ونظامك في ثوانٍ (التوليد بالذكاء الاصطناعي ميزة مشتركة مدفوعة — بريميوم وأعلى). ولمَن يريد التحكم اليدوي المجاني ف",
    card1Post:
      " — يعمل للزوار بلا حساب — يستقبل أصناف هذا اليوم (الـ300 جم أرز، والـ270 جم دجاج، وزيت الزيتون المقاس) بغراماتك أنت وتُبنى الإجماليات لحظيًا لكل وجبة حتى تنطبق ميزانية اليوم على هدفك.",
    card2Pre: "وإن كان 3000 تقديرًا أوليًا لا رقمًا متحققًا ف",
    card2Post:
      " تحسمه أولًا — البناء على رقم خاطئ أغلى طريق لاكتساب دهن لا عضل، والمكتبة تضم كل المستويات من 1200 إلى 3000 إن احتاج رقمك مستوى آخر.",
    macrosPre:
      "الجدول أعلاه ليس نِسَبًا معلقة بل ميزانية: ‏900 سعرة بروتين و1200 كربوهيدرات و900 دهون. وإن أردت اختبار توزيع آخر عند سعراتك ف",
    macrosPost: " تحسبه لك من سعراتك بغرامات قابلة للنسخ.",
    closingNote:
      "الأوزان مطبوخة أو جاهزة للأكل؛ وحين تكون الحصص كبيرة كهذه فإن تقريب 5 جم على الأرز يهز الإجمالي بنحو 7 سعرات فقط — وزن الحصص الكبيرة أسهل تقريبًا من الصغيرة.",
  },
  // ── batches 1-4 (the remaining 44 cells) ──────────────────────────
  ...BALANCED_AR,
  ...HIGH_PROTEIN_AR,
  ...KETO_AR,
  ...VEGETARIAN_AR,
};

/** The unique-cell content for a surface, or null when the cell is not
 *  (yet) on the uniqueness ladder — the caller renders the LEGACY shared
 *  blocks verbatim. */
export function uniqueCellFor(
  lang: "en" | "ar",
  level: number,
  systemSlug: string,
): UniqueCellContent | null {
  const map = lang === "en" ? UNIQUE_CELLS_EN : UNIQUE_CELLS_AR;
  return map[`${level}/${systemSlug}`] ?? null;
}
