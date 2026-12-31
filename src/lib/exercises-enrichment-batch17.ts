/**
 * EXERCISES-ENRICHMENT — BATCH 17 (P2-9 tail batches 17-24 —
 * SEO-GEO-CLOSURE-VERIFY 2026-12-28; same laws, same canary, same gates
 * as batches 1-16, zero new routes).
 *
 * Legs — stretch/mobility half #1: calf-stretch-elbows-against-wall ·
 * standing-soleus-and-achilles-stretch · peroneals-stretch ·
 * posterior-tibialis-stretch · the-straddle · standing-toe-touches.
 * Every fact quoted about each movement (the forearms on the wall and
 * the distance dial, the bent-knee heel-down stance, the belt-looped
 * inversion and eversion, the seated V, the hanging fold) comes from the
 * exercise's own row in src/lib/exercises.ts (fact copy:
 * work/thin-exercises.json). Hold-times the row omits, rounds, and
 * placement in the session are standard coaching prescription stated as
 * practice guidance.
 */

import type { ExerciseEnrichment } from "@/lib/exercises-enrichment";

export const BATCH_17: Record<string, ExerciseEnrichment> = {
  "calf-stretch-elbows-against-wall": {
    intro: {
      en: "A wall and your own forearms are the entire station for this stretch. The library's steps are short: stand facing the wall from a couple of feet away, lean in until the forearms carry your weight, then try to keep both heels on the floor and hold for ten to twenty seconds. What sets this page apart from its hands-on-the-wall sibling is where the weight lands — on the forearms rather than the palms — and the dial that comes with it: stepping further from the wall makes the lean harder, stepping closer makes it easier. Nothing else is required, which is why the move sits on the beginner shelf with the calves as its only listed muscle.",
      ar: "جدار وساعدان هما كل محطة هذه الإطالة. خطوات المكتبة قصيرة: قف مواجهًا للجدار على بعد قدمين، ثم انحنِ حتى يحمل ساعداك وزنك، وحاول أن تُبقي عقبيك على الأرض عشرًا إلى عشرين ثانية. ما يميز نسخة هذه الصفحة عن شقيقتها التي تستعمل اليدين هو موضع الثقل: الساعدان لا الراحتان، ومعهما مقبض الضبط؛ فالوقوف أبعد عن الجدار يزيد ميل الجسم ويجعل الإطالة أشد، والاقتراب منه يخففها. لا حاجة لشيء آخر، ولهذا تقف الحركة على رف المبتدئين والسمانة عضلتها الوحيدة المذكورة.",
    },
    sections: {
      en: {
        muscles: "The calves take the whole bill — the library lists no secondary muscle — and within the calf the lean reaches the gastrocnemius first, the surface head that crosses the back of the knee and the ankle at once. Keeping the heel down while the shin travels forward over the foot is what lengthens it; the soleus, the deeper head underneath, is a lesser partner here and has its own page with the knees bent. The Achilles tendon, the band that ties the calf to the heel bone, takes the same pull and is the reason the hold is slow and still rather than bouncy.",
        mistakes: [
          { error: "Rising onto the toes or letting a heel lift as you lean.", fix: "The row's own instruction is to attempt to keep the heels down — if a heel climbs, step closer to the wall; the distance is the dial, and a pinned heel at a shallow angle beats a lifted one at a steep one." },
          { error: "Pressing through the palms instead of resting on the forearms.", fix: "Lay the forearms flat against the wall with the elbows bent — the palms-only setup belongs to the sibling page; here the forearms let the body lean further without loading the wrists." },
          { error: "Bouncing at the bottom of the lean to chase more range.", fix: "Find the angle, settle, and hold the ten-to-twenty count the row prescribes — a bounce turns a stretch into a tug-of-war the tendon wins every time." },
          { error: "Letting the knees cave inward or flare outward as the lean deepens.", fix: "Point the knees over the toes and keep them there — the library's leg cue holds for a stretch too; a knee that wanders unloads the calf and loads the inner arch instead." },
        ],
        alternatives: "The calf family on this site offers a version for every stance. Calf stretch hands against wall is the lighter entry, with one foot staggered forward and the palms on the wall; standing soleus and Achilles stretch bends both knees to move the pull to the deeper head; seated calf stretch does a similar job from the floor with a band around the toes. When the lower legs are simply stiff after a long day, calves SMR on a roller is the soft-tissue route. Our blog's warm-up routine is the natural home for this move before a lower session.",
        progression: "The dial is distance from the wall, exactly as the row describes: further away for more lean, closer for less. Beginners start near enough that both heels stay planted without strain and hold for the low end, ten seconds; as the heels stay down comfortably, take a small step back and build toward the twenty-second end. The next rungs are a longer hold at the same angle, then the staggered one-leg version the hands-on-wall page teaches, which lets each calf be stretched on its own.",
        programming: "One to three holds of ten to twenty seconds, once or twice a day or at the end of a leg session, is a common prescription — the wall version is gentle enough for daily use and simple enough to do in a doorway while the kettle boils. Breathe into the lean rather than holding the air in: an exhale as you settle lets the calf give a little more without any extra force. Before lifting, use it as a short primer — one hold, no chasing depth; after lifting, take the longer holds while the muscle is warm.",
        safety: "The Achilles is the structure to respect: the lean loads it at length, so keep the heel flat and the pull mild — a sharp sting at the back of the heel is a signal to step closer, not to lean harder. Knees that hyperextend when the heel is pinned should keep a soft bend; the goal is a long calf, not a locked joint.",
      },
      ar: {
        muscles: "السمانة تدفع الفاتورة كاملة — فالمكتبة لا تذكر عضلة مساعدة — وداخلها يصل الميل أولًا إلى التوأمية، الرأس السطحي الذي يعبر مؤخرة الركبة والكاحل معًا. إبقاء العقب على الأرض بينما يتقدم الساق فوق القدم هو ما يطيلها؛ أما النعلية، الرأس الأعمق تحتها، فشريك أصغر هنا ولها صفحتها الخاصة بالركبتين مثنيتين. ووتر أخيل، الشريط الذي يربط السمانة بعظم العقب، يتلقى الشد نفسه، ولهذا يكون التثبيت هادئًا بلا نطط.",
        mistakes: [
          { error: "الارتفاع على الأصابع أو ارتفاع أحد العقبين أثناء الميل.", fix: "تعليمة الصف نفسها تحث على محاولة إبقاء العقبين على الأرض — فإن صعد عقب، اقترب خطوة من الجدار؛ فالمسافة هي مقبض الضبط، وعقب مثبت بزاوية خفيفة أفضل من عقب مرتفع بزاوية عميقة." },
          { error: "الضغط بالراحتين بدل الاتكاء على الساعدين.", fix: "ألصق الساعدين بالجدار والمرفقان مثنيان — فوضعية اليدين للصفحة الشقيقة؛ والساعدان هنا يسمحان بميل أعمق دون تحميل المعصمين." },
          { error: "النطط في عمق الميل طلبًا لمدى أكبر.", fix: "اعثر على الزاوية واستقرّ واثبت عشرًا إلى عشرين ثانية كما تصف الصفحة — فالنطّ يحوّل الإطالة إلى شدّ ينتصر فيه الوتر دائمًا." },
          { error: "انحراف الركبتين للداخل أو للخارج كلما تعمق الميل.", fix: "وجّه الركبتين فوق أصابع القدمين وأبقهما هناك — فإشارة المكتبة للساقين تسري في الإطالة أيضًا؛ والركبة الشاردة تفرغ السمانة وتحمل قوس القدم الداخلي بدلًا منها." },
        ],
        alternatives: "عائلة السمانة في هذا الموقع تقدم نسخة لكل وقفة. إطالة السمانة باليدين على الحائط هي المدخل الأخف، بقدم متقدمة والراحتين على الجدار؛ وإطالة النعلية ووتر أخيل واقفًا تثني الركبتين لنقل الشد إلى الرأس الأعمق؛ وإطالة السمانة جالسًا تؤدي عملًا مشابهًا من الأرض بشريط حول أصابع القدم. وإذا كانت الساقان السفليتان متيبستين بعد يوم طويل، ففوم رولر للسمانة هو طريق الأنسجة الرخوة. وروتين الإحماء في مدونتنا هو الموضع الطبيعي لهذه الحركة قبل جلسة سفلية.",
        progression: "المقبض هو البعد عن الجدار كما تصفه الصفحة تمامًا: أبعد لميل أشد، وأقرب لميل أخف. يبدأ المبتدئ قريبًا بما يكفي ليبقى العقبان مثبتين بلا إجهاد، ويثبت عشر ثوانٍ؛ وحين يبقيان مرتاحين، خطوة صغيرة إلى الخلف ثم البناء نحو العشرين. والدرجات التالية تثبيت أطول بالزاوية نفسها، ثم نسخة القدم المتدرجة التي تعلمها صفحة اليدين على الحائط، فتُطال كل سمانة على حدة.",
        programming: "تثبيت واحد إلى ثلاثة من عشر إلى عشرين ثانية، مرة أو مرتين يوميًا أو في نهاية جلسة أرجل، وصفة شائعة — فنسخة الجدار رقيقة بما يكفي للاستعمال اليومي وسهلة بما يكفي لأدائها في إطار الباب بينما يغلي الماء. تنفّس داخل الميل لا تحبس الهواء: فزفير مع كل استقرار يمنح السمانة قليلًا من المدى دون أي قوة إضافية. وقبل الرفع اجعلها مقدمة قصيرة — تثبيت واحد بلا سعي للعمق؛ وبعده خذ التثبيتات الأطول والعضلة دافئة.",
        safety: "وتر أخيل هو البنية التي تستحق الاحترام: الميل يحمّله وهو ممدود، فأبقِ العقب لاصقًا بالأرض والشد خفيفًا — فالوخز الحاد خلف العقب إشارة للاقتراب من الجدار لا للميل أكثر. ومن تفرط ركبتاه في الاستقامة حين يثبت العقب فليبقِ فيهما ثنية لطيفة؛ فالمقصود سمانة طويلة لا مفصلًا مقفولًا.",
      },
    },
    faq: {
      en: [
        { q: "How far from the wall should I stand?", a: "The row's own answer: a couple of feet to start, then adjust — standing further away makes the stretch harder and standing closer makes it easier. The right distance is the one where both heels stay on the floor for the whole hold." },
        { q: "Elbows against the wall versus hands — what changes?", a: "The forearms carry the weight here, which lowers the shoulders and lets the lean deepen without straining the wrists; the hands-on-wall version keeps you more upright and works one leg at a time. Both lengthen the calf; pick by comfort and by how much lean you want." },
        { q: "Should my knees be straight or bent in this one?", a: "Kept long is this page's version — the lean reaches the surface head of the calf. The bent-knee version is a different stretch with its own page, and the two pair well: one after the other covers both heads." },
        { q: "How long and how often should I hold it?", a: "The row prescribes ten to twenty seconds per hold; one to three holds, daily or after leg work, is a common routine. Consistency beats intensity here — a modest daily lean outperforms a weekly battle with the wall." },
      ],
      ar: [
        { q: "كم أبعد عن الجدار؟", a: "جواب الصف نفسها: قدمان للبداية ثم التعديل — فالوقوف أبعد يجعل الإطالة أصعب والاقتراب يجعلها أسهل. والمسافة الصحيحة هي التي يبقى فيها العقبان على الأرض طوال التثبيت." },
        { q: "ما الفرق بين اتكاء المرفقين واتكاء اليدين؟", a: "الساعدان يحملان الوزن هنا، فينخفض الكتفان ويتعمق الميل دون إجهاد المعصمين؛ أما نسخة اليدين فتبقي الجسم أكثر انتصابًا وتعمل على ساق واحدة في كل مرة. كلتاهما تطيل السمانة؛ اختر حسب الراحة وحسب مقدار الميل الذي تريده." },
        { q: "هل أترك ركبتيّ مستقيمتين أم مثنيتين؟", a: "ممدودتان هما نسخة هذه الصفحة، فتصل الإطالة إلى الرأس السطحي. النسخة المثنية إطالة أخرى لها صفحتها، والاثنتان تكمّل بعضهما: واحدة بعد الأخرى تغطي الرأسين معًا." },
        { q: "كم أثبت وكم مرة؟", a: "تصف الصفحة عشرًا إلى عشرين ثانية لكل تثبيت؛ وتثبيت إلى ثلاثة يوميًا أو بعد تمارين الأرجل روتين شائع. الانتظام أهم من الشدة — فميل يومي معتدل يتفوق على معركة أسبوعية مع الجدار." },
      ],
    },
    links: [
      { hrefEn: "/exercises/calf-stretch-hands-against-wall", hrefAr: "/ar/exercises/calf-stretch-hands-against-wall", labelEn: "Calf stretch hands against wall — the staggered sibling", labelAr: "إطالة السمانة باليدين على الحائط — الشقيقة المتدرجة" },
      { hrefEn: "/exercises/standing-soleus-and-achilles-stretch", hrefAr: "/ar/exercises/standing-soleus-and-achilles-stretch", labelEn: "Standing soleus and Achilles stretch — the bent-knee pair", labelAr: "إطالة النعلية ووتر أخيل واقفًا — قرينة الركبة المثنية" },
      { hrefEn: "/blog/warm-up-before-lifting-5min-routine", hrefAr: "/ar/blog/best-dynamic-stretching-before-gym", labelEn: "Warm up before lifting — the five-minute routine", labelAr: "الإحماء قبل التمرين — الدليل الكامل" },
    ],
  },

  "standing-soleus-and-achilles-stretch": {
    intro: {
      en: "Bending the knees is the whole trick here. The library's two steps are spare: stand with the feet hip-distance apart and one foot a little ahead of the other, then bend both knees while keeping the back heel on the floor — and switch sides. That single change, the bent knee, moves the pull from the surface calf to the soleus underneath and to the Achilles tendon that anchors both, which is why this page sits next to its straight-leg wall cousin. It is a beginner move with the calves as the only listed muscle, and it asks for nothing beyond a floor.",
      ar: "ثني الركبتين هو الحيلة كلها هنا. خطوتان عاريتان في المكتبة: قف بقدمين على بعد مسافة الوركين وإحداهما أمام الأخرى قليلًا، ثم اثنِ الركبتين مع بقاء العقب الخلفي على الأرض، وبدّل الجانب. هذا التغيير وحده — الركبة المثنية — ينقل الشد من السمانة السطحية إلى النعلية تحتها وإلى وتر أخيل الذي يرسّيهما معًا، ولهذا وُجدت هذه الصفحة بجوار قريبتها ذات الساق الممدودة على الجدار. حركة للمبتدئين، والسمانة عضلتها الوحيدة المذكورة، ولا تطلب شيئًا غير أرض.",
    },
    sections: {
      en: {
        muscles: "The soleus is the target. It sits under the gastrocnemius and, because it crosses only the ankle and not the knee, a bent knee takes the surface head out of the picture and lets the deeper muscle take the stretch — exactly what the second step sets up. The Achilles tendon, the anchor both heads share on the heel, lengthens along with it as the back heel stays pinned while the shin travels forward. The library lists no secondary muscle; the front leg is a prop, and the back leg is where the work lives.",
        mistakes: [
          { error: "Lifting the back heel as the knees bend.", fix: "The heel stays glued to the floor — that is the one rule of the second step; if it peels up, shorten the stance or bend less. Without the pinned heel there is no soleus stretch, only a shallow squat." },
          { error: "Keeping the knees straight and calling it the same stretch.", fix: "Bend both knees on purpose — a straight-leg lean reaches the surface calf instead; this page is the bent-knee version and the bend is not optional." },
          { error: "Letting the back knee roll inward as it bends.", fix: "Track the knee over the toes as the library's leg cue asks — a knee that dives inside twists the stretch away from the calf and strains the inner arch." },
          { error: "Switching sides before the muscle has let go.", fix: "Give the back leg a slow count before you change legs — the soleus releases late, and a two-second visit teaches it nothing." },
        ],
        alternatives: "Seated calf stretch reaches the same deeper head from the floor, with a band or towel around the toes; calf stretch elbows against wall is the straight-knee counterpart that reaches the surface head first. When the tendon rather than the muscle feels like the tight part, calves SMR on a roller works the tissue from outside. The five-minute warm-up on our blog is where this move belongs before a lower session.",
        progression: "Depth is the dial: a small knee bend with the heel down is the entry, and the bend deepens by degrees as the tendon adapts, always with the heel as the judge. Next comes a longer hold at the same depth, then an extra round per side. The higher rung is seated calf stretch, which uses a band to draw the toes further back; anyone who finds the deep bend easy from day one should hold longer rather than bend further.",
        programming: "Because the row gives no count, borrow the family's habit: ten to twenty seconds per side is a common starting hold, built toward thirty as the tendon eases. Two to three rounds per side after leg work, or one round in the warm-up before squats, keeps the ankles bending without turning the session into a yoga class. Breathe through the bend — an exhale as the knees drop lets the heel stay down more easily. Our workout tracker can log holds as seconds per side so slow progress becomes visible.",
        safety: "The back knee and the Achilles share the watch. Keep the bend modest if the knee complains when it is loaded deeply, and stop if the heel cord stings sharply rather than pulls — a tendon under stretch should feel a steady lengthening, never a pinch. Anyone with a current calf strain should let it settle before bending into this position.",
      },
      ar: {
        muscles: "النعلية هي الهدف. تستقر تحت التوأمية، ولأنها تعبر الكاحل وحده لا الركبة، فإن الركبة المثنية تُخرج الرأس السطحي من الصورة وتترك للعضلة الأعمق أن تأخذ الإطالة — وهذا بالضبط ما ترتبه الخطوة الثانية. ووتر أخيل، المرساة التي تشترك فيها الرأسان على العقب، يطول معها ما دام العقب الخلفي مثبتًا والساق يتقدم أمامه. لا تذكر المكتبة عضلة مساعدة؛ فالساق الأمامية دعامة، والساق الخلفية هي مسرح العمل.",
        mistakes: [
          { error: "ارتفاع العقب الخلفي مع ثني الركبتين.", fix: "العقب يبقى لاصقًا بالأرض — هذه هي القاعدة الوحيدة في الخطوة الثانية؛ فإن انفصل، قصّر الوقفة أو اثنِ أقل. بلا عقب مثبت لا توجد إطالة نعلية، بل قرفصاء سطحية." },
          { error: "إبقاء الركبتين مستقيمتين وتسمية ذلك بالإطالة نفسها.", fix: "اثنِ الركبتين عمدًا — فالميل بالساق المستقيمة يصل إلى السمانة السطحية بدلًا منها؛ هذه الصفحة هي النسخة المثنية والثني ليس اختياريًا." },
          { error: "انزلاق الركبة الخلفية للداخل أثناء الثني.", fix: "وجه الركبة فوق أصابع القدم كما تطلب إشارة المكتبة — فالركبة المنغرفة للداخل تلتوي بالإطالة بعيدًا عن السمانة وتجهد قوس القدم." },
          { error: "تبديل الجانب قبل أن تستسلم العضلة.", fix: "امنح الساق الخلفية عدًّا بطيئًا قبل تبديل الساقين — فالنعلية تتخلى عن توترها متأخرة، وزيارة ثانيتين لا تعلمها شيئًا." },
        ],
        alternatives: "إطالة السمانة جالسًا تصل إلى الرأس الأعمق نفسه من الأرض بشريط أو منشفة حول أصابع القدم، وإطالة السمانة بالمرفقين على الحائط هي المقابلة ذات الركبة المستقيمة التي تصل إلى الرأس السطحي أولًا. وإذا كان الوتر لا العضلة هو الجزء المشدود، ففوم رولر للسمانة يعمل على النسيج من خارجه. وقبل أي جلسة سفلية، يجد هذا الموضع مكانه داخل روتين الإحماء القصير الذي تنشره مدونتنا، فالترتيب هنا ليس تفصيلًا: الإطالة بالركبة المثنية أولًا تفتح مدى الكاحل، ثم يأتي الحمل الثقيل ليجد المفصل مستعدًا لانثناء أعمق تحت القرفصاء.",
        progression: "العمق هو المقبض: ثنية صغيرة في الركبتين والعقب على الأرض هي المدخل، وتتعمق الثنية بالتدريج ما دام الوتر يتأقلم، والعقب هو الحكم دائمًا. يليها تثبيت أطول بالعمق نفسه، ثم جولة إضافية لكل جانب. والدرجة الأعلى هي إطالة السمانة جالسًا التي تستعمل شريطًا لشد أصابع القدم إلى الخلف أكثر؛ أما من يجد الثنية العميقة سهلة منذ اليوم الأول فليثبت أطول لا أن يثني أعمق.",
        programming: "لأن الصفحة لا تذكر عدًّا، استعِر عادة العائلة: عشر إلى عشرين ثانية لكل جانب هي بداية شائعة، تُبنى نحو الثلاثين كلما لان الوتر. جولتان إلى ثلاث لكل جانب بعد تمارين الأرجل، أو جولة واحدة في الإحماء قبل القرفصاء، تحافظ على انثناء الكاحلين دون أن تتحول الجلسة إلى حصة يوغا. تنفّس خلال الثني — فالزفير مع هبوط الركبتين يسهل بقاء العقب على الأرض. ويمكن تسجيل التثبيتات بالثواني لكل جانب في متتبع التمارين حتى يصبح التقدم البطيء مرئيًا.",
        safety: "الركبة الخلفية ووتر أخيل يشتركان في المراقبة. أبقِ الثنية معتدلة إن شكت الركبة حين تُحمَّل بعمق، وتوقف إن وخز الوتر وخزًا حادًا لا شدًّا — فالوتر تحت الإطالة يُحس كاستطالة مطردة لا كقرصة. ومن لديه تمزق حديث في السمانة فلينتظر أن يهدأ قبل أن يثني إلى هذه الوضعية.",
      },
    },
    faq: {
      en: [
        { q: "What is the difference between this and the wall calf stretch?", a: "The knee. The wall version keeps the leg long and reaches the surface head; this one bends both knees with the heel down, so the pull moves to the soleus and the tendon below it. Doing both covers the whole calf." },
        { q: "Why does my back heel keep lifting?", a: "Usually the stance is too long or the bend too deep for the tendon's current range — the heel is the honest gauge. Shorten the step between the feet and bend less; range returns with practice, not with force." },
        { q: "How long should I hold it?", a: "The row leaves the count to you. A common start is ten to twenty seconds per side, working toward thirty as the ease improves; two or three rounds per side after training is plenty." },
        { q: "Is this the same as a squat stretch?", a: "No — a squat spreads the load across both legs and the hips; this keeps one heel pinned and bends into it so the calf's deeper head and the Achilles take the stretch on their own." },
      ],
      ar: [
        { q: "ما الفرق بين هذه الإطالة وإطالة الجدار؟", a: "الركبة. نسخة الجدار تُبقي الساق ممدودة فتصل إلى الرأس السطحي؛ وهذه تثني الركبتين والعقب على الأرض، فينتقل الشد إلى النعلية والوتر تحتها. وأداء الاثنتين يغطي السمانة كلها." },
        { q: "لماذا يرتفع عقبي الخلفي؟", a: "غالبًا الوقفة أطول من اللازم أو الثنية أعمق من مدى الوتر الحالي — فالعقب هو الميزان الأمين. قصّر المسافة بين القدمين واثنِ أقل؛ فالمدى يعود بالممارسة لا بالقوة." },
        { q: "كم أثبت في هذه الوضعية؟", a: "تترك الصفحة العدّ لك. البداية الشائعة عشر إلى عشرين ثانية لكل جانب، وتُبنى نحو الثلاثين مع تحسن الراحة؛ وجولتان أو ثلاث لكل جانب بعد التمرين كافية." },
        { q: "هل هي نفسها إطالة القرفصاء؟", a: "لا — فالقرفصاء توزع الحمل على الساقين والوركين؛ وهذه تثبت عقبًا واحدًا وتثني عليه لتأخذ النعلية ووتر أخيل الإطالة وحدهما." },
      ],
    },
    links: [
      { hrefEn: "/exercises/calf-stretch-elbows-against-wall", hrefAr: "/ar/exercises/calf-stretch-elbows-against-wall", labelEn: "Calf stretch elbows against wall — the straight-knee pair", labelAr: "إطالة السمانة بالمرفقين على الحائط — قرينة الركبة المستقيمة" },
      { hrefEn: "/exercises/seated-calf-stretch", hrefAr: "/ar/exercises/seated-calf-stretch", labelEn: "Seated calf stretch — the floor version", labelAr: "إطالة السمانة جالسًا — نسخة الأرض" },
      { hrefEn: "/workout-tracker", hrefAr: "/ar/workout-tracker", labelEn: "Log your holds in the free tracker", labelAr: "سجّل تثبيتاتك في المتتبع المجاني" },
    ],
  },

  "peroneals-stretch": {
    intro: {
      en: "The peroneals are the muscles that run down the outside of the shin and turn the sole of the foot outward, and almost no stretching routine gives them a second thought. This page does. The library's method is seated and plain: loop a belt, rope, or band around one foot, extend that leg with the heel off the ground, then pull so the foot inverts — the inside edge of the foot drawn toward you — and hold for ten to twenty seconds before switching sides. The level is intermediate, not because the position is hard to reach but because the muscles are small and easy to overshoot.",
      ar: "الشظوية عضلات تجري على السطح الخارجي للساق وتدير باطن القدم للخارج، ونادرًا ما يفكر فيها أحد عند الإطالة. هذه الصفحة تفكر فيها. طريقة المكتبة جالسة وبسيطة: أحط حزامًا أو حبلًا أو شريطة حول قدم واحدة، وابسط تلك الساق مع رفع الكعب عن الأرض، ثم اسحب حتى تنعكس القدم — الحافة الداخلية للقدم تُسحب نحوك — وثبّت عشرًا إلى عشرين ثانية قبل تبديل الجانب. المستوى متوسط لا لأن الوضعية صعبة المنال، بل لأن العضلات صغيرة وسهل تجاوز حدّها.",
    },
    sections: {
      en: {
        muscles: "The library files this under the calves, and the peroneals do sit in that compartment — three muscles anchored on the outer shin bone, passing behind the outer ankle bone and ending under the foot. Their everyday job is eversion, lifting the outer edge of the sole, with a small share in pointing the foot down. Inverting the foot, as the second step asks, rolls that outer edge down and lengthens them along their whole line. No secondary muscle is listed; the pull should be felt on the outside of the lower leg, above the outer ankle, not in the calf's belly.",
        mistakes: [
          { error: "Pulling the belt so hard the stretch turns into a cramp.", fix: "These are thin muscles; a gentle tug that produces a mild pull along the outer shin is the full dose. If the outer leg seizes up, release the belt, let the foot settle, and take the hold again with less force." },
          { error: "Letting the knee drift open or the leg roll as you pull.", fix: "Keep the extended leg still with the kneecap pointing up — the inversion should come from the ankle alone; a leg that rolls outward fakes the stretch with the hip." },
          { error: "Confusing inversion with eversion and pulling the wrong edge.", fix: "For the peroneals the inside edge of the foot comes toward you and the sole turns inward; if the outer edge is the one being drawn back, the stretch has migrated to the inner shin — that is the posterior tibialis page." },
          { error: "Bouncing the pull or letting the hold drop under ten seconds.", fix: "Set the inversion, keep the belt tension steady, and count the ten to twenty seconds the row prescribes — short, rhythmic tugs never give the tissue time to yield." },
        ],
        alternatives: "The mirror move is posterior tibialis stretch, which everts the foot and reaches the inner shin instead; doing the pair back to back keeps both sides of the lower leg even. Peroneals SMR rolls the same muscles from the outside with a foam roller when a belt is not at hand. Ankle circles — another page in this library — sweep the joint through its full range as a lighter warm-up before this hold. Between them, the two belt stretches take under two minutes and need nothing but a strap and a seat.",
        progression: "Progress here is finer than with a big muscle: the belt lets you grade the pull by the centimetre, so the first rung is a longer hold at the same angle, the second a slightly deeper inversion, and the third two holds per side. Many coaches then add a brief active phase — press the outer edge of the foot against the belt for a few seconds, relax, and take the stretch again — as a standard contract-then-relax pattern; the row does not require it, and the plain hold is enough for most people.",
        programming: "Two or three holds of ten to twenty seconds per foot, most days of the week or once the leg work is done, is a common dose. Because the position is seated, it slots into the cool-down or a rest day better than into a pre-lift warm-up; if used before training, one gentle hold per side after the ankles are warm is enough. Keep the breathing slow and the pull constant, and give the second foot the same count as the first — the outer shins are rarely even.",
        safety: "The outer ankle is the watch point: the peroneal tendons curve behind the lateral ankle bone, and a pull that is too strong or too sudden can irritate them where they turn. Keep the force mild, and if you feel a click or a sharp point behind the outer ankle rather than a broad pull up the shin, release and reduce the inversion. Anyone with a recent ankle sprain should let the outer ligaments settle before drawing the foot inward.",
      },
      ar: {
        muscles: "تضع المكتبة هذه الإطالة تحت السمانة، والشظوية فعلًا تسكن هذه المنطقة: ثلاث عضلات ترتكز على عظم الساق الخارجي، وتمر خلف عظم الكاحل الخارجي وتنتهي تحت القدم. عملها اليومي هو القلب للخارج — رفع الحافة الخارجية لباطن القدم — مع نصيب صغير في توجيه القدم أسفل. أما انعكاس القدم كما تطلب الخطوة الثانية فيدحرج الحافة الخارجية نحو الأرض ويطيل العضلات على طول خطها. لا تُذكر عضلة مساعدة؛ وينبغي أن يُحس الشد على السطح الخارجي للساق السفلية فوق الكاحل الخارجي، لا في بطن السمانة.",
        mistakes: [
          { error: "شد الحزام بعنف حتى تتحول الإطالة إلى تقلص.", fix: "هذه عضلات رقيقة؛ فالجذب اللطيف الذي يولد شدًّا خفيفًا على طول الساق الخارجية هو الجرعة كاملة. فإن تجمدت الساق الخارجية، أفلت الحزام ودع القدم تستقر، ثم خذ التثبيت بقوة أقل." },
          { error: "انفراج الركبة أو تدحرج الساق أثناء الشد.", fix: "أبقِ الساق المبسطة ساكنة ورضافتها تشير إلى الأعلى — فالانعكاس يجب أن يأتي من الكاحل وحده؛ والساق التي تتدحرج للخارج تزيّف الإطالة بالورك." },
          { error: "الخلط بين انعكاس القدم وقلبها للخارج وسحب الحافة الخطأ.", fix: "في الشظوية تأتي الحافة الداخلية للقدم نحوك ويستدير الباطن للداخل؛ فإن كانت الحافة الخارجية هي التي تُسحب إلى الخلف، فقد انتقلت الإطالة إلى الساق الداخلية — وهذه صفحة الظنبوبية الخلفية." },
          { error: "نطط الشد أو إنزال التثبيت تحت عشر ثوانٍ.", fix: "اضبط الانعكاس وأبقِ شد الحزام ثابتًا وعدّ العشر إلى العشرين ثانية التي تصفها الصفحة — فالشدات القصيرة الإيقاعية لا تمنح النسيج وقتًا ليستسلم." },
        ],
        alternatives: "الحركة المقابلة كالمرآة هي إطالة الظنبوبية الخلفية التي تقلب القدم للخارج وتصل إلى الساق الداخلية؛ وأداء الاثنتين متتاليتين يحفظ توازن جانبي الساق السفلية. وفوم رولر للشظوية يدلك العضلات نفسها من الخارج عندما لا يكون الحزام في المتناول. ودوائر الكاحلين — صفحة أخرى في هذه المكتبة — تجتاح المفصل في مداه كله كإحماء أخف قبل هذا التثبيت. والإطالتان بالحزام معًا تستغرقان أقل من دقيقتين ولا تحتاجان غير شريط ومقعد.",
        progression: "التدرج هنا أدق منه مع العضلات الكبيرة: فالحزام يتيح ضبط الشد سنتيمترًا سنتيمترًا، والدرجة الأولى تثبيت أطول بالزاوية نفسها، والثانية انعكاس أعمق قليلًا، والثالثة تثبيتان لكل قدم. ثم يضيف كثير من المدربين مرحلة نشطة قصيرة — اضغط الحافة الخارجية للقدم ضد الحزام بضع ثوانٍ، واسترخِ، ثم خذ الإطالة من جديد — كنمط عقد ثم استرخاء معتاد؛ والصفحة لا تشترطه، والتثبيت البسيط يكفي أغلب الناس.",
        programming: "تثبيتان أو ثلاثة من عشر إلى عشرين ثانية لكل قدم، معظم أيام الأسبوع أو في نهاية جلسة أرجل، جرعة شائعة. ولأن الوضعية جالسة، فإنها تتسع في التهدئة أو في يوم الراحة أكثر من الإحماء قبل الرفع؛ وإن استُعملت قبل التمرين، فتثبيت لطيف واحد لكل جانب بعد تسخين الكاحلين يكفي. أبقِ التنفس بطيئًا والشد ثابتًا، وامنح القدم الثانية العدّ نفسه الذي أخذته الأولى — فالساقان الخارجيتان نادرًا ما تتساويان.",
        safety: "الكاحل الخارجي هو نقطة المراقبة: فأوتار الشظوية تلتف خلف عظم الكاحل الخارجي، والشد الشديد أو المفاجئ قد يزعجها عند منعطفها. أبقِ القوة خفيفة، وإن شعرت بنقرة أو وخز حاد خلف الكاحل الخارجي لا بشد عريض في الساق، فأفلت وقلّل الانعكاس. ومن أصيب حديثًا بالتواء في الكاحل فليترك الأربطة الخارجية تهدأ قبل أن يسحب القدم للداخل.",
      },
    },
    faq: {
      en: [
        { q: "Where should I feel the peroneals stretch?", a: "Along the outside of the lower leg, from just below the knee to the outer ankle bone — a broad, mild pull. A sharp point behind the ankle bone, or a feeling in the sole of the foot, means the pull is too strong or the foot is being twisted rather than inverted." },
        { q: "Do I need a belt, or can I use my hands?", a: "The row lists a belt, rope, or band, and a strap is the easier tool because it keeps the leg extended with the heel off the ground. Flexible people can reach the foot by hand, but the hand tends to twist the forefoot; the strap gives a cleaner inversion." },
        { q: "What is the difference between inversion and eversion?", a: "Inversion turns the sole inward, toward the other foot — this page's pull. Eversion turns it outward, and that one stretches the inner shin instead; the posterior tibialis page teaches it." },
        { q: "How is this different from the calf stretches?", a: "Those lengthen the big muscles at the back of the calf with the foot pointed or flexed. This one barely flexes the foot; it rolls the foot onto its inner edge to reach the small muscles on the outside of the shin that the calf stretches never touch." },
      ],
      ar: [
        { q: "أين ينبغي أن أشعر بإطالة الشظوية؟", a: "على السطح الخارجي للساق السفلية، من تحت الركبة قليلًا إلى عظم الكاحل الخارجي — شد عريض خفيف. أما الوخز الحاد خلف عظم الكاحل أو الإحساس في باطن القدم فيعني أن الشد أقوى من اللازم أو أن القدم تُلتوى ولا تنعكس." },
        { q: "هل أحتاج حزامًا أم تكفي يداي؟", a: "تذكر الصفحة حزامًا أو حبلًا أو شريطة، والشريط أيسر الأدوات لأنه يبقي الساق مبسطة والكعب مرفوعًا عن الأرض. ومن كانت مفاصله مرنة يستطيع بلوغ قدمه بيده، لكن اليد كثيرًا ما تلتوي مقدمة القدم؛ والحزام يمنح انعكاسًا أنظف." },
        { q: "ما الفرق بين انعكاس القدم وقلبها للخارج؟", a: "الانعكاس يستدير بباطن القدم نحو الداخل، نحو القدم الأخرى — وهذا شد هذه الصفحة. والقلب للخارج يستدير به نحو الخارج ويطيل الساق الداخلية بدلًا من الخارجية؛ وتعلمه صفحة الظنبوبية الخلفية." },
        { q: "كيف تختلف عن إطالات السمانة؟", a: "تلك تطيل العضلات الكبيرة في مؤخرة الساق والقدم ممدودة أو مثنية. وهذه بالكاد تثني القدم؛ بل تدحرجها على حافتها الداخلية لتصل إلى العضلات الصغيرة على السطح الخارجي للساق التي لا تمسها إطالات السمانة أبدًا." },
      ],
    },
    links: [
      { hrefEn: "/exercises/posterior-tibialis-stretch", hrefAr: "/ar/exercises/posterior-tibialis-stretch", labelEn: "Posterior tibialis stretch — the inner-shin mirror", labelAr: "إطالة الظنبوبية الخلفية — مرآة الساق الداخلية" },
      { hrefEn: "/exercises/peroneals-smr", hrefAr: "/ar/exercises/peroneals-smr", labelEn: "Peroneals foam rolling — the outer-lane release", labelAr: "فوم رولر للشظوية — تحرير الحافة الخارجية" },
      { hrefEn: "/blog/warm-up-before-lifting-5min-routine", hrefAr: "/ar/blog/best-dynamic-stretching-exercises-athletes-injury-prevention", labelEn: "Warm up before lifting — the five-minute routine", labelAr: "تمارين الإطالة الديناميكية للمتدربين — الدليل الكامل" },
    ],
  },

  "posterior-tibialis-stretch": {
    intro: {
      en: "Turn the foot the other way and you reach the posterior tibialis, the muscle that travels down the inner side of the shin behind the shin bone and draws the sole inward. Its stretch mirrors the peroneals page: from a seat, a belt loops around one foot, the leg extends with the heel lifted, and the pull rolls the foot into eversion — the outside edge of the foot coming toward you — for a hold of ten to twenty seconds before the switch. The library rates it intermediate, and the calf compartment is where it files the muscle.",
      ar: "أدر القدم في الاتجاه المضاد فتصل إلى الظنبوبية الخلفية، العضلة التي تجري على السطح الداخلي للساق خلف عظم الظنبوب وتجذب باطن القدم للداخل. إطالتها مرآة لصفحة الشظوية: من الجلوس يُحاط حزام حول قدم واحدة، وتُبسط الساق مع رفع الكعب، ثم يدحرج الشد القدم قليلًا للخارج — الحافة الخارجية للقدم تأتي نحوك — بتثبيت عشر إلى عشرين ثانية قبل التبديل. تصنفها المكتبة متوسطة، ومكان العضلة عندها منطقة السمانة.",
    },
    sections: {
      en: {
        muscles: "Tibialis posterior is the deepest of the calf muscles: it starts on the back of the two shin bones, wraps behind the inner ankle bone, and spreads under the arch of the foot. Where the peroneals lift the outer edge of the foot, this one lifts the inner edge and helps support the arch with every step. Eversion — the pull the row describes — lowers that inner edge and lengthens the muscle along the inner shin and behind the inner ankle. No secondary muscle is listed; a correct pull is felt as a thin line on the inside of the lower leg, not in the calf's bulk.",
        mistakes: [
          { error: "Yanking the belt so the inner ankle pinches.", fix: "The tendon turns sharply behind the inner ankle bone; a slow, light pull that gives a mild line of stretch along the inner shin is the right force. Ease off at once if the pinch localizes behind the bone." },
          { error: "Letting the leg roll outward so the knee falls to the side.", fix: "Keep the kneecap facing the ceiling and the thigh still — the eversion must come from the ankle; a thigh that rolls out pretends to stretch the inner shin when it is really lengthening the hip." },
          { error: "Drawing the inside edge back instead of the outside.", fix: "For this muscle the outside edge of the foot travels toward you and the sole turns outward. Pulling the inner edge back belongs to the peroneals, and the two pulls feel nothing alike." },
          { error: "Crumpling the toes or flexing the whole foot hard.", fix: "Keep the toes relaxed and aim the pull at rolling the foot, not pointing it — a clenched forefoot steals the tension before it reaches the inner shin." },
        ],
        alternatives: "Peroneals stretch is the mirror version for the outer shin, and the two belong together in one sitting. Anterior tibialis SMR works the front of the shin with a roller between belt sessions, keeping the whole lower leg balanced. Seated calf stretch, with its band around the toes, reaches the large calf heads that sit beside this muscle. The home beginner full-body program on this site is a sensible weekly frame around which to keep a short daily lower-leg routine like this one.",
        progression: "The first rung is a mild eversion held for the row's full ten seconds with the leg quiet; the second is the full twenty; the third is a slightly deeper roll toward the outside. Because the tendon curves behind the inner ankle, depth should grow by millimetres per week rather than per session. A second hold per foot, or a slow release and re-entry within the same hold, is plenty of progress for a muscle this size.",
        programming: "A pair of ten-to-twenty-second holds on each foot, daily or after a lower session, is the usual dose — the seated setup makes it easy to add to a cool-down while the legs are still warm, and people who spend the day on their feet tend to like it in the evening. Pair it with the peroneals hold so both sides of the shin get the same count, and breathe out as the foot rolls outward — the exhale lets the inner ankle release a little more each round. Our workout tracker can carry both holds as one lower-leg entry.",
        safety: "The inner ankle and its tendon are the structure to protect. The posterior tibial tendon passes directly behind the inner ankle bone, and forceful eversion can aggravate it there; keep the pull light and build range over weeks. Stop if pain sits behind the inner bone rather than along the muscle, and anyone recovering from an inner-ankle injury should get professional guidance before adding this stretch.",
      },
      ar: {
        muscles: "الظنبوبية الخلفية أعمق عضلات السمانة: تبدأ على ظهر عظمي الساق، وتلتف خلف عظم الكاحل الداخلي، وتمتد تحت قوس القدم. وحيث ترفع الشظوية الحافة الخارجية للقدم، ترفع هذه الحافة الداخلية وتسند القوس مع كل خطوة. والقلب للخارج — الشد الذي تصفه الصفحة — يخفض تلك الحافة الداخلية ويطيل العضلة على طول الساق الداخلية وخلف الكاحل الداخلي. لا تُذكر عضلة مساعدة؛ والشد الصحيح يُحس كخط رفيع على السطح الداخلي للساق السفلية لا في كتلة السمانة.",
        mistakes: [
          { error: "خبط الحزام حتى تقرص منطقة الكاحل الداخلي.", fix: "يلتف الوتر بمنعطف حاد خلف عظم الكاحل الداخلي؛ فالشد البطيء الخفيف الذي يمنح خط إطالة معتدلًا على طول الساق الداخلية هو القوة الصحيحة. خفف فورًا إن تركزت القرصة خلف العظم." },
          { error: "تدحرج الساق للخارج فتهبط الركبة إلى الجانب.", fix: "أبقِ رضافة الركبة تشير إلى السقف والفخذ ساكنًا — فالقلب للخارج يجب أن يأتي من الكاحل؛ والفخذ الذي يتدحرج للخارج يوهم بإطالة الساق الداخلية وهو في الحقيقة يطيل الورك." },
          { error: "سحب الحافة الداخلية إلى الخلف بدل الخارجية.", fix: "لهذه العضلة تسافر الحافة الخارجية للقدم نحوك ويستدير الباطن للخارج. أما جذب الحافة الداخلية فهو من نصيب الشظوية، ولا يتشابه الإحساسان." },
          { error: "قبض الأصابع أو ثني القدم كلها بعنف.", fix: "أبقِ الأصابع مسترخية ووجّه الشد إلى تدحرج القدم لا إلى توجيهها أسفل — فمقدمة القدم المقضوضة تسرق التوتر قبل وصوله إلى الساق الداخلية." },
        ],
        alternatives: "إطالة الشظوية هي النسخة المقابلة للساق الخارجية، والاثنتان مكانهما جلسة واحدة. وفوم رولر للظنبوبية الأمامية يعمل على مقدمة الساق بالمدد بين جلسات الحزام، فيحفظ توازن الساق السفلية كلها. وإطالة السمانة جالسًا، بشريطها حول أصابع القدم، تصل إلى الرأسين الكبيرين للسمانة المجاورين لهذه العضلة. وبرنامج الجسم الكامل المنزلي للمبتدئين على هذا الموقع إطار أسبوعي معقول تدور حوله روتين يومي قصير للساق السفلية كهذا.",
        progression: "الدرجة الأولى قلب خفيف للخارج يثبت عشر ثوانٍ كاملة والساق ساكنة؛ والثانية العشرون كاملة؛ والثالثة تدحرج أعمق قليلًا نحو الخارج. ولأن الوتر ينعطف خلف الكاحل الداخلي، ينبغي أن ينمو العمق مليمترات في الأسبوع لا في الجلسة. وتثبيت ثانٍ لكل قدم، أو خروج وإعادة دخول ببطء داخل التثبيت نفسه، تقدم كافٍ لعضلة بهذا الحجم.",
        programming: "تثبيتان من عشر إلى عشرين ثانية لكل قدم، يوميًا أو في نهاية جلسة سفلية، هما الجرعة المعتادة — فالجلوس يجعل إضافتها إلى التهدئة سهلة والساقان ما زالتا دافئتين، ومن يقضي يومه واقفًا يميل إليها في المساء. اقرنها بتثبيت الشظوية ليأخذ جانبا الساق العدّ نفسه، وأزفر مع تدحرج القدم للخارج — فالزفير يتيح للكاحل الداخلي أن يستسلم قليلًا كل جولة. ويمكن للمتتبع أن يحمل التثبيتين في سجل واحد للساق السفلية.",
        safety: "الكاحل الداخلي ووتره هما البنية المحمية. يمر وتر الظنبوبية الخلفية مباشرة خلف عظم الكاحل الداخلي، والقلب القوي للخارج قد يهيّجه هناك؛ فأبقِ الشد خفيفًا وابنِ المدى على أسابيع. وتوقف إن استقر الألم خلف العظم الداخلي لا على العضلة، ومن يتعافى من إصابة في الكاحل الداخلي فليستشر مختصًا قبل أن يضيف هذه الإطالة.",
      },
    },
    faq: {
      en: [
        { q: "Where should I feel the posterior tibialis stretch?", a: "As a thin, even line along the inside of the shin and just behind the inner ankle bone. A localized pinch behind the bone itself, or cramping in the arch, is a sign that the pull is too strong or that the toes are clenched." },
        { q: "Why is this stretch rated intermediate?", a: "Because the muscle is deep and the tendon turns a sharp corner behind the inner ankle — it takes a light, well-aimed pull to stretch the muscle without aggravating the tendon. The position itself is easy to get into." },
        { q: "Should I do it together with the peroneals stretch?", a: "Yes — they are mirror images, one rolling the foot inward and the other outward. Doing both keeps the two sides of the lower leg even in range, which is the sensible way to treat any pair of opposing muscles." },
        { q: "Can I do this standing instead of seated?", a: "The row describes the seated version with the leg extended and the heel off the ground, and that setup is what keeps the leg still while the ankle does the work. Standing versions exist, but they tend to mix balance into the job; learn it seated first." },
      ],
      ar: [
        { q: "أين أشعر بإطالة الظنبوبية الخلفية؟", a: "كخط رفيع منتظم على السطح الداخلي للساق وخلف عظم الكاحل الداخلي مباشرة. أما القرصة الموضعية خلف العظم أو التقلص في قوس القدم فمعناهما أن الشد أعلى من اللازم أو أن الأصابع مقضوضة." },
        { q: "لماذا صنفت هذه الإطالة متوسطة؟", a: "لأن العضلة عميقة والوتر ينعطف منعطفًا حادًا خلف الكاحل الداخلي — فيلزم شد خفيف موجه جيدًا لإطالة العضلة دون تهييج الوتر. أما الوضعية نفسها فسهلة الأداء." },
        { q: "هل أؤديها مع إطالة الشظوية؟", a: "نعم — فهما صورتان متقابلتان، إحداهما تدحرج القدم للداخل والأخرى للخارج. وأداء الاثنتين يحفظ تساوي المدى في جانبي الساق السفلية، وهذا هو التصرف المعقول مع كل زوج من العضلات المتضادة." },
        { q: "هل أستطيع أداءها واقفًا بدل الجلوس؟", a: "تصف الصفحة النسخة الجالسة بالساق المبسطة والكعب مرفوعًا عن الأرض، وهذا الوضع هو ما يبقي الساق ساكنة بينما يعمل الكاحل. توجد نسخ واقفة، لكنها كثيرًا ما تخلط التوازن بالموضوع؛ فتعلّمها جالسًا أولًا." },
      ],
    },
    links: [
      { hrefEn: "/exercises/peroneals-stretch", hrefAr: "/ar/exercises/peroneals-stretch", labelEn: "Peroneals stretch — the outer-shin mirror", labelAr: "إطالة الشظوية — مرآة الساق الخارجية" },
      { hrefEn: "/exercises/anterior-tibialis-smr", hrefAr: "/ar/exercises/anterior-tibialis-smr", labelEn: "Anterior tibialis foam rolling — the front of the shin", labelAr: "فوم رولر للظنبوبية الأمامية — مقدمة الساق" },
      { hrefEn: "/programs/home-beginner-fullbody", hrefAr: "/ar/programs/home-beginner-fullbody", labelEn: "Home beginner full-body program", labelAr: "برنامج الجسم الكامل المنزلي للمبتدئين" },
    ],
  },

  "the-straddle": {
    intro: {
      en: "Two legs spread into a V and a forward lean — that is the whole of the straddle, and it is one of the oldest seated stretches in existence. The library's two steps set the shape: sit upright with the legs extended in front of you in a V, then place the hands on the floor and lean forward as far as you can, holding for ten to twenty seconds. The hamstrings lead, with the adductors and calves listed behind them, which makes this the wide-angle counterpart to the narrow standing fold. Its beginner rating is honest about the position; it says nothing about how far forward you will go, because that depends entirely on the hips you brought with you.",
      ar: "ساقان متباعدتان على شكل حرف الڤي وحركة ميل أمامية — هذا كل وضع الفرجلة، وهي من أقدم الإطالات الجالسة. تضع خطوتا المكتبة الشكل: اجلس منتصبًا وساقاك ممدودتان أمامك على هيئة الحرف، ثم ضع يديك على الأرض واملُ أمامك قدر ما تستطيع، واثبت عشرًا إلى عشرين ثانية. تقود العضلات الخلفية للفخذ، وتأتي خلفها المقربات والسمانة، وهذا ما يجعل الوضع النظير الواسع للانحناء الواقف الضيق. وتصنيفه للمبتدئين صادق في الوضعية، لكنه لا يقول شيئًا عن مقدار ما ستصل إليه أمامًا، لأن ذلك يعتمد كله على الوركين اللذين أحضرتهما.",
    },
    sections: {
      en: {
        muscles: "Both hamstrings take the stretch at once, one along each leg, and each is pulled from the sitting bones under the pelvis down to the back of the knee — the sit bones are the anchor the row's upright start protects. The adductors, the inner-thigh muscles, earn their secondary billing from the V itself: the wider the angle, the more the inner thighs lengthen as the torso folds. The calves are listed because the gastrocnemius crosses the back of the knee, so a long leg with the toes up stretches it alongside the hamstring. Nothing is loaded; the floor's job is to catch the hands, not to push them.",
        mistakes: [
          { error: "Rounding the lower back to reach the floor.", fix: "Hinge from the hips with the chest leading — the row's upright start is the posture to keep as you fold; a rounded spine may touch the floor sooner, but it takes the stretch out of the hamstrings and dumps it into the back." },
          { error: "Letting the knees bend so the hands travel further.", fix: "Keep the legs long; if the knees pop up, you have folded past the hamstrings' current range — back off until they settle, then hold there. Bent knees reach the floor without stretching anything." },
          { error: "Bouncing the torso toward the floor.", fix: "Lower on an exhale, rest the hands where they land, and stay still for the full ten-to-twenty count — the stretch deepens on its own with each breath, and a bounce only puts the muscles on guard." },
          { error: "Widening the V beyond what the inner thighs allow.", fix: "Choose a V you can sit in with the knees long and the back upright; forcing the angle rolls the hips backward and turns the stretch into a pull on the inner thighs alone." },
        ],
        alternatives: "Standing toe touches are the narrow version, folding from the feet with the legs together; seated floor hamstring stretch closes the angle to one leg at a time with the other foot against the inner thigh. Runner's stretch adds a hip-flexor stretch for the back leg from a low lunge. When the floor is too far away, a belt looped around each foot lets the arms do the reaching while the spine stays long. A light pass through this fold fits at the end of the warm-up our blog describes, once the legs are moving freely.",
        progression: "Measure progress by where the hands land, not by how the stretch feels: fingertips, then knuckles, then palms flat on the floor in front of you. The next rungs are a wider V with the same hand position, then forearms on the floor. Many coaches add a slow lean toward each foot in turn to find the tighter side, then return to the centre fold before sitting up.",
        programming: "Two or three holds inside the row's ten-to-twenty-second range, after training or on a rest day, is a typical dose for a static stretch this broad. Because it lengthens several muscles at once, most coaches place it at the end of a session and keep the warm-up for moving stretches. Breathe slowly into the fold, and finish by sitting tall before standing up. Our workout tracker records the hold length so the slow gain in reach stays visible.",
        safety: "The lower back and the inner thighs are the two places a straddle can go wrong. Fold from the hips with a long spine and stop at the first sign of the back rounding; a pull felt along the inner thigh bone rather than in the muscle means the V is too wide for today. Stand up slowly afterwards — the legs have been still and low for a while, and a quick rise can make the room swim.",
      },
      ar: {
        muscles: "تأخذ العضلات الخلفية للفخذ الإطالة كلتاهما معًا، واحدة على كل ساق، وكل منهما تُشد من عظام الجلوس تحت الحوض إلى مؤخرة الركبة — وعظام الجلوس هي المرساة التي يحميها البدء المنتصب في الصفحة. أما المقربات، عضلات الفخذ الداخلية، فتكسب مكانها الثاني من الحرف نفسه: فكلما اتسعت الزاوية ازداد ما تطلعه العضلات الداخلية مع انحناء الجذع. ووُضعت السمانة لأن التوأمية تعبر مؤخرة الركبة، فالساق الممدودة والأصابع للأعلى تطيلها مع الخلفية فوقها. لا شيء محمّل هنا؛ ومهمة الأرض أن تستقبل اليدين لا أن تدفعهما.",
        mistakes: [
          { error: "تقوّس أسفل الظهر للوصول إلى الأرض.", fix: "انحنِ من الوركين والصدر يقود — فالوضع المنتصب الذي تبدأ به الصفحة هو ما تحفظه وأنت تنحني؛ والظهر المقوّس قد يلمس الأرض أسرع، لكنه يخرج الإطالة من الخلفية ويلقيها في الظهر." },
          { error: "ثني الركبتين لتسافر اليدان أبعد.", fix: "أبقِ الساقين ممدودتين؛ فإن نهضت الركبتان فقد تجاوزت مدى الخلفية الحالي — ارجع حتى تستقرا، ثم اثبت هناك. والركبتان المثنيتان تصلان إلى الأرض دون أن تطيلا شيئًا." },
          { error: "النطط بالجذع نحو الأرض.", fix: "انزل مع الزفير، واستقر باليدين حيث هبطتا، وابقَ ساكنًا العدّ الكامل من عشر إلى عشرين — فالإطالة تتعمق وحدها مع كل نَفَس، والنطّ يجعل العضلات في حالة استنفار فقط." },
          { error: "توسيع الحرف فوق ما تسمح به الفوخذ الداخلية.", fix: "اختر زاوية تستطيع الجلوس فيها والركبتان ممدودتان والظهر منتصب؛ ففرض الزاوية يدحرج الحوض للخلف ويحول الإطالة إلى شد على الفوخذ الداخلية وحدها." },
        ],
        alternatives: "لمس أطراف القدم واقفًا هو النسخة الضيقة، ينحني من الوقفة والساقان متجاورتان؛ وإطالة الخلفية جالسًا على الأرض تغلق الزاوية على ساق واحدة كل مرة مع وضع القدم الأخرى على الفخذ الداخلي. وإطالة العدّاء تضيف إطالة لقابضات الورك في الساق الخلفية من وضعية اندفاع منخفضة. وحين تكون الأرض بعيدة المنال، يتيح حزام حول كل قدم للذراعين أن تصل والعمود الفقري طويل. وتناسب هذه الحركة نهاية الإحماء الذي تصفه مدونتنا بعد أن تتحرك الساقان بحرية.",
        progression: "قِس التقدم بموضع اليدين لا بالإحساس: أطراف الأصابع، ثم المفاصل، ثم الراحتان مسطحتان على الأرض أمامك. والدرجات التالية حرف أوسع بموضع اليدين نفسه، ثم الساعدان على الأرض. ويضيف كثير من المدربين ميلًا بطيئًا نحو كل قدم بالتناوب لمعرفة الجانب الأكثر تيبسًا، ثم يعودون إلى الميل الأوسط قبل الجلوس منتصبًا.",
        programming: "تثبيتان أو ثلاثة داخل مدى العشر إلى العشرين ثانية، بعد التمرين أو في يوم راحة، جرعة معتادة لإطالة ثابتة بهذا الاتساع. ولأنها تطيل عدة عضلات معًا، يضعها أغلب المدربين في نهاية الجلسة ويتركون الإحماء للإطالات المتحركة. تنفّس ببطء داخل الانحناء، واجلس منتصبًا قبل أن تنهض. ويسجل متتبع التمارين مدة التثبيت حتى يبقى مكسب المدى البطيء مرئيًا.",
        safety: "أسفل الظهر والفوخذ الداخلية هما الموضعان اللذان قد يخطئ فيهما وضع الفرجلة. انحنِ من الوركين وعمودك الفقري طويل، وتوقف عند أول إشارة إلى تقوّس الظهر؛ والشد الذي يُحس على عظم الفخذ الداخلي لا في العضلة معناه أن الحرف أوسع من اللازم اليوم. وانهض ببطء بعد الانتهاء — فالساقان كانتا ساكنتين منخفضتين مدة، والنهوض السريع قد يجعل الغرفة تدور.",
      },
    },
    faq: {
      en: [
        { q: "How wide should the V be?", a: "Wide enough that you feel the inner thighs when you fold, narrow enough that both knees stay long and your back stays upright at the start. The row only asks for a V; the width is yours to choose and it can grow over weeks." },
        { q: "Should my hands reach the floor?", a: "Not necessarily. The row says hands on the floor, but the real instruction is to lean as far as possible; fingertips on the floor in front of you is the same stretch with a shorter lever. Reach is a result, not a requirement." },
        { q: "Is the straddle better than standing toe touches?", a: "They are different tools: the seated V spreads the stretch between the hamstrings and inner thighs and takes balance out of the equation; the standing fold is quick, needs no floor time, and lets gravity do the pulling. Most people benefit from both across a week." },
        { q: "Why are the calves listed for a seated stretch?", a: "Because the gastrocnemius, the surface calf muscle, crosses the back of the knee. When the leg is long and the toes point up, that muscle is lengthened along with the hamstring above it — which is why some people feel a seated fold right down into the calf." },
      ],
      ar: [
        { q: "ما عرض حرف الڤي المناسب؟", a: "واسع بحيث تشعر بالفوخذ الداخلية عند الانحناء، وضيق بحيث تبقى الركبتان ممدودتين والظهر منتصبًا في البداية. لا تطلب الصفحة أكثر من حرف؛ والعرض اختيارك ويمكن أن ينمو على أسابيع." },
        { q: "هل يجب أن تصل يداي إلى الأرض؟", a: "ليس بالضرورة. تقول الصفحة يدان على الأرض، لكن التعليمة الحقيقية هي الميل قدر الإمكان؛ وأطراف الأصابع على الأرض أمامك هي الإطالة نفسها برافعة أقصر. فالوصول نتيجة لا شرط." },
        { q: "هل الفرجلة أفضل من لمس أطراف القدم واقفًا؟", a: "أداتان مختلفتان: فحرف الڤي الجالس يوزع الإطالة بين الخلفية والفوخذ الداخلية ويخرج التوازن من المعادلة؛ والانحناء الواقف سريع ولا يحتاج جلسًا على الأرض ويترك للجاذبية مهمة الشد. ويستفيد أغلب الناس من الاثنين عبر الأسبوع." },
        { q: "لماذا ذُكرت السمانة في إطالة جالسة؟", a: "لأن التوأمية، عضلة السمانة السطحية، تعبر مؤخرة الركبة. وحين تكون الساق ممدودة والأصابع للأعلى، تُطال تلك العضلة مع الخلفية فوقها — ولهذا يشعر بعض الناس بإطالة جالسة تصل إلى السمانة نفسها." },
      ],
    },
    links: [
      { hrefEn: "/exercises/standing-toe-touches", hrefAr: "/ar/exercises/standing-toe-touches", labelEn: "Standing toe touches — the narrow hinge", labelAr: "لمس أطراف القدم واقفًا — الانحناء الضيق" },
      { hrefEn: "/exercises/seated-floor-hamstring-stretch", hrefAr: "/ar/exercises/seated-floor-hamstring-stretch", labelEn: "Seated floor hamstring stretch — one leg at a time", labelAr: "إطالة الخلفية جالسًا على الأرض — ساق واحدة كل مرة" },
      { hrefEn: "/blog/warm-up-before-lifting-5min-routine", hrefAr: "/ar/blog/best-dynamic-stretching-before-gym", labelEn: "Warm up before lifting — the five-minute routine", labelAr: "الإحماء قبل التمرين — الدليل الكامل" },
    ],
  },

  "standing-toe-touches": {
    intro: {
      en: "This is the fold everyone remembers from school gym class, done the way the library actually describes it: stand with some space in front and behind you, bend at the waist with the legs straight, and then — the part most people skip — relax and let the upper body hang, arms and hands loose, for ten to twenty seconds. The hang is the exercise. Reaching for the toes is not the instruction; letting the torso dangle is, and the hamstrings take the stretch from a long, passive pull with the calves listed just behind them.",
      ar: "هذا الانحناء الذي يتذكره الجميع من حصة الرياضة في المدرسة، مؤدًّى كما تصفه المكتبة فعلًا: قف بمساحة أمامك وخلفك، وانحنِ من الخصر والساقان مستقيمتان، ثم — وهو الجزء الذي يتخطاه أغلب الناس — استرخِ ودع الجزء الأعلى من جسمك يتدلى أمامك، والذراعان واليدان مرتخيتان، عشرًا إلى عشرين ثانية. التدلي هو التمرين. فالوصول إلى أطراف القدم ليس التعليمة؛ بل ترك الجذع معلقًا هو التعليمة، والعضلات الخلفية للفخذ تأخذ الإطالة من شد طويل سلبي، والسمانة خلفها مباشرة في القائمة.",
    },
    sections: {
      en: {
        muscles: "The hamstrings run the show: anchored on the pelvis and crossing the back of the knee, they are lengthened from both ends at once when the legs stay straight and the pelvis tips forward. The calves earn their secondary listing through the gastrocnemius, which also crosses the back of the knee and is pulled whenever the hamstring is. The back muscles work in reverse — they lengthen along the spine as it curves gently under gravity — and the arms do nothing, which is exactly the point of letting them dangle.",
        mistakes: [
          { error: "Straining to grab the toes.", fix: "The row asks for a hang, not a grab; let the hands fall wherever they fall and stay there for the count. Reaching pulls the shoulders and neck into a stretch they have no part in." },
          { error: "Bending the knees to get the hands lower.", fix: "Keep the legs straight as the second step says; a bent knee releases the very muscle you are trying to lengthen. Hands higher with straight legs is the right stretch; hands lower with bent legs is a squat." },
          { error: "Holding the breath while hanging.", fix: "Breathe slowly and let each exhale drop the torso a little further — the hang deepens with the breath, not with effort. A held breath turns the fold into a strain." },
          { error: "Bouncing at the bottom.", fix: "Stay still; the stretch is passive by design. Bouncing makes the hamstrings guard themselves and gives the lower back the jolt instead." },
        ],
        alternatives: "The straddle is the wide-angle version, seated with the legs in a V; seated floor hamstring stretch takes a single leg while the other stays tucked in. Hamstring stretch, lying on the back with a belt around the foot, gives the same pull with the back supported on the floor — the choice for anyone whose lower back dislikes hanging. Standing hamstring and calf stretch adds a belt to draw the toes up and reaches both muscles at once. Anyone who trains at home will find this family needs no equipment beyond a floor and, for some versions, a belt.",
        progression: "Progress shows in how close to the legs the torso settles, not in where the hands reach: a small gap behind the knees at first, then the fingertips past the knees, then the palms at the shins. Each stage is earned by relaxing into the hang rather than pulling. Later steps include holding longer without going deeper, a second hang after half a minute of standing, and then the straddle to bring the inner thighs in as well.",
        programming: "One to three hangs of ten to twenty seconds at the end of a session, or in the evening after a day of sitting, is the usual dose. Many coaches keep a static hold like this for the cool-down and rely on leg swings and walking in the warm-up. Rise out of the hang slowly, one vertebra at a time, and let the head come up last; rolling up quickly is what makes some people light-headed. Our workout tracker counts the seconds so the hold can be lengthened honestly over the weeks.",
        safety: "The lower back is the structure on duty: hanging with straight legs tips the pelvis and loads the spine in flexion, so anyone with a back that objects to bending should use the lying hamstring stretch instead, where the floor supports the spine. Straight means extended, not forced backward into a lock; rise slowly, and stop if the pull is sharp behind the knee rather than broad along the thigh.",
      },
      ar: {
        muscles: "الخلفية تدير المشهد: مرتكزة على الحوض وعابرة لمؤخرة الركبة، تُطال من الطرفين معًا حين تبقى الساقان مستقيمتين ويميل الحوض أمامًا. والسمانة تكسب ذكرها الثاني عبر التوأمية التي تعبر مؤخرة الركبة أيضًا وتُشد كلما شدّت الخلفية. وعضلات الظهر تعمل بالعكس — فهي تطول على طول العمود الفقري وهو ينحني برفق تحت الجاذبية — والذراعان لا تفعلان شيئًا، وهذا بالضبط مقصود تركهما تتدليان.",
        mistakes: [
          { error: "الإجهاد للإمساك بأطراف القدم.", fix: "تطلب الصفحة تدليًا لا إمساكًا؛ دع اليدين تسقطان حيث تسقطان وابقَ هناك حتى نهاية العدّ. فالمحاولة تسحب الكتفين والرقبة إلى إطالة ليس لهما فيها نصيب." },
          { error: "ثني الركبتين لإنزال اليدين.", fix: "أبقِ الساقين مستقيمتين كما في الخطوة الثانية؛ فالركبة المثنية تفرغ العضلة التي تحاول إطالتها. يدان أعلى وساقان مستقيمتان هي الإطالة الصحيحة؛ ويدان أسفل وركبتان مثنيتان قرفصاء." },
          { error: "حبس النفس أثناء التدلي.", fix: "تنفّس ببطء ودع كل زفير ينزل الجذع قليلًا — فالتدلي يتعمق بالتنفس لا بالجهد. والنَفَس المحبوس يحوّل الانحناء إلى مجاهدة." },
          { error: "النطط في القاع.", fix: "ابقَ ساكنًا؛ فالإطالة سلبية بتصميمها. والنطط يجعل الخلفية تحتمي ويلقي بالصدمة إلى أسفل الظهر بدلًا منها." },
        ],
        alternatives: "الفرجلة هي النسخة الواسعة، جالسة والساقان على هيئة حرف؛ وإطالة الخلفية جالسًا على الأرض تعمل على ساق واحدة كل مرة والأخرى مدسورة. وإطالة الخلفية مستلقيًا على الظهر بحزام حول القدم تمنح الشد نفسه والظهر مسنود بالأرض — وهي الخيار لمن لا يحب ظهره التدلي. وإطالة الخلفية والسمانة واقفًا تضيف حزامًا لرفع الأصابع وتصل إلى العضلتين معًا. ومن يتمرن في المنزل يجد أن عائلة إطالة الخلفية لا تحتاج شيئًا غير أرض، وحزامًا في بعض نسخها.",
        progression: "يُقاس التقدم بقرب الجذع من الساقين لا بموضع اليدين: فرق صغير خلف الركبتين أولًا، ثم أطراف الأصابع تتجاوز الركبتين، ثم الراحتان عند الساقين. وكل مرحلة تُكتسب بالاسترخاء في التدلي لا بالشد. والدرجات التالية تثبيت أطول بالعمق نفسه، ثم تدلٍ ثانٍ بعد نصف دقيقة من الوقوف، ثم الفرجلة لتطال الفوخذ الداخلية أيضًا.",
        programming: "تدلٍ واحد إلى ثلاثة، كل منها بين عشر وعشرين ثانية، في نهاية الجلسة، أو في المساء بعد يوم من الجلوس، هو الجرعة المعتادة. والجلوس الطويل يبقي الركبتين مثنيتين والخلفية في وضع قصير، وهذا ما يجعل التدلي المساء إحساسًا مريحًا أكثر من كونه واجبًا. ويترك كثير من المدربين التثبيت الثابت كهذا للتهدئة ويعتمدون في الإحماء على أرجحة الساقين والمشي. اخرج من التدلي ببطء، فقرة فقرة، ودع الرأس يأتي أخيرًا؛ فالنهوض السريع هو ما يجعل بعض الناس يشعرون بدوار. ويعدّ متتبع التمارين الثواني حتى تُطال مدة التثبيت بأمانة على مدى أسابيع.",
        safety: "أسفل الظهر هو البنية المسؤولة: فالتدلي بساقين مستقيمتين يدير الحوض ويحمّل العمود الفقري في الانثناء، ومن يعترض ظهره على الانحناء فليستعمل إطالة الخلفية مستلقيًا حيث تسنده الأرض. والاستقامة تعني المدّ لا الدفع إلى الخلف حتى القفل؛ وانهض ببطء، وتوقف إن كان الشد حادًا خلف الركبة لا عريضًا على طول الفخذ.",
      },
    },
    faq: {
      en: [
        { q: "I cannot touch my toes — is that a problem?", a: "No. The row's instruction is to bend at the waist and hang, not to touch the toes; where the hands end up is a measurement, not a pass mark. Hang where the hamstrings pull, and the reach grows on its own." },
        { q: "Is it bad for my back to hang like this?", a: "For a healthy back, a relaxed hang with the knees straight is a normal stretch, and the library lists only hamstrings and calves. If bending forward aggravates your lower back, swap to the lying version, which keeps the spine on the floor." },
        { q: "Should I do this before or after exercise?", a: "After, as a rule. A long passive hold is the kind of stretch most coaches keep for the cool-down; before training, use moving leg swings or a short, lighter fold that does not sit at the end of the range." },
        { q: "Why do my calves stretch when I fold forward?", a: "One head of the calf attaches above the knee at the back, alongside the hamstring, so whenever the leg is straight and the torso folds, both are lengthened — which is why the library lists the calves as the secondary muscle." },
      ],
      ar: [
        { q: "لا أستطيع لمس أطراف قدمي — هل هذه مشكلة؟", a: "لا. تعليمة الصفحة هي الانحناء من الخصر والتدلي، لا لمس الأطراف؛ وموضع اليدين قياس لا علامة نجاح. تدلَّ حيث تشد الخلفية، وينمو الوصول وحده." },
        { q: "هل التدلي هكذا مؤذٍ لظهري؟", a: "للظهر السليم، التدلي المسترخي بالركبتين المستقيمتين إطالة عادية، والمكتبة لا تذكر سوى الخلفية والسمانة. وإن كان الانحناء أمامًا يزيد ألم أسفل ظهرك فانتقل إلى النسخة المستلقية التي تبقي العمود الفقري على الأرض." },
        { q: "هل أؤديها قبل التمرين أم بعده؟", a: "بعده قاعدةً. فالتثبيت السلبي الطويل هو نوع الإطالة الذي يتركه أغلب المدربين للتهدئة؛ وقبل التمرين استعمل أرجحة الساقين أو انحناءً خفيفًا قصيرًا لا يجلس في نهاية المدى." },
        { q: "لماذا تمتد سمانتي حين أنحني أمامًا؟", a: "لأن عضلة السمانة السطحية تعبر مؤخرة الركبة مع الخلفية، فكلما استقامت الساق وانحنى الجذع طالت كلتاهما — ولهذا تذكر المكتبة السمانة عضلة مساعدة." },
      ],
    },
    links: [
      { hrefEn: "/exercises/the-straddle", hrefAr: "/ar/exercises/the-straddle", labelEn: "The straddle — the wide hinge", labelAr: "وضع الفرجلة — الانحناء الواسع" },
      { hrefEn: "/exercises/hamstring-stretch", hrefAr: "/ar/exercises/hamstring-stretch", labelEn: "Hamstring stretch — the lying version", labelAr: "إطالة الخلفية — النسخة المستلقية" },
      { hrefEn: "/workout-tracker", hrefAr: "/ar/workout-tracker", labelEn: "Time your holds in the free tracker", labelAr: "احسب زمن تثبيتاتك في المتتبع المجاني" },
    ],
  },
};
