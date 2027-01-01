import type { ToolReference } from "./tool-reference";

/**
 * Workout Planner reference — SEO-GEO-PHASE2 (SEO_GEO_AUDIT_2026-12, P1-6,
 * 2026-12-28): /workout-planner shipped as an interactive tool with no
 * reference layer (513 visible words, zero H2); this module gives it the
 * calculator.net-standard depth every standalone tool page carries
 * (§12.19 P1-6 — ≥3,000 EN / ≥2,400 AR words, visible FAQ, no FAQPage
 * schema).
 *
 * ACCURACY-TO-CODE — every number in this copy matches the
 * implementation: the 868-exercise library, the push/pull/legs day
 * presets, the 3×8-12 neutral starting point every add lands at, the
 * tier caps (free 3 days / 1 saved plan · premium 6 / 10 · pro and
 * coaching 8 / 50), the premium-and-above JSON export, and the
 * separate scopes of /ai-workout-planner (generation) and
 * /workout-tracker (session logging) — pinned by
 * src/lib/__tests__/tool-reference-content.test.ts.
 */

export const WORKOUT_PLANNER_CONTENT: ToolReference = {
  slug: "workout-planner",
  intro: {
    en: "A single workout is an event; the plan is what makes the events add up to a result. This planner handles the structure side of training. You build your week one day at a time, search the 868-exercise library for the movements you will really do, set the number of sets and reps for each exercise, and watch the daily and weekly totals update as you go. You do not need to maintain a spreadsheet or a PDF template built around somebody else's anatomy. Below the tool is the complete method that goes with it: how to pick a split that fits the schedule you really have, how to read and write a sets-and-reps prescription, how progression produces results, a fully worked example week you can copy, how to choose exercises when the library offers 868 of them, and direct answers to the questions everyone who writes a plan asks sooner or later.",
    ar: "التمرين الواحد جلسة عابرة، أما الخطة فهي ما يجعل الجلسات تتراكم فتعطي نتيجة. يتولى هذا المخطط الجانب التنظيمي من التدريب: تبني أسبوعك يومًا بعد يوم، وتبحث في مكتبة التمارين (868 تمرينًا) عن الحركات التي ستؤديها حقًا، وتحدد لكل تمرين عدد مجموعاته وتكراراته، وترى إجماليات اليوم والأسبوع تُحدَّث أثناء العمل. لا جداول بيانات تتابعها، ولا قوالب PDF مبنية على تشريح جسم شخص آخر. وتحت الأداة تجد المنهج كاملًا: كيف تختار تقسيمًا يناسب جدولك الحقيقي، وكيف تقرأ وصفة المجموعات والتكرارات وتكتبها، وكيف يحقق التدرج النتائج، وأسبوع مثال كامل محلول يمكنك نسخه، وكيف تختار التمارين حين تعرض المكتبة 868 منها، وإجابات مباشرة عن الأسئلة التي يطرحها كل من يضع خطة عاجلًا أو آجلًا.",
  },
  // ORGANIC-GROWTH-P1-A pattern (09-§3.1): the mother question of the
  // training-planning surface, answered in 40-60 words.
  geo: {
    q: {
      en: "How do I create my own workout plan?",
      ar: "كيف أضع خطة تمارين بنفسي؟",
    },
    a: {
      en: "Pick a weekly split your schedule can hold (three to six days), give every major muscle two sessions and roughly 10-20 hard sets a week, and start every exercise at a moderate 3×8-12 you fully control. Build it day by day in the planner below. In most weeks that you repeat the plan, add one rep or a small jump in weight.",
      ar: "اختر تقسيمًا أسبوعيًا يستوعبه جدولك (من ثلاثة إلى ستة أيام)، ودرّب كل عضلة رئيسية جلستين أسبوعيًا بنحو 10-20 مجموعة شاقة، وأضف كل تمرين عند 3×8-12 بوزن معتدل تتحكم فيه تمامًا. ابنِ الخطة يومًا بعد يوم في المخطط أدناه، وفي معظم الأسابيع التي تعيد فيها الخطة أضف تكرارًا واحدًا أو زد الوزن زيادة صغيرة.",
    },
    sources: {
      en: "Sources: Alkemos 868-exercise library · ACSM guidance of 2-3 weekly sessions per muscle · 10-20 weekly sets per muscle (training-science consensus) · Bickel, Cross and Bamman 2011 on keeping muscle with a reduced training volume.",
      ar: "المصادر: مكتبة تمارين Alkemos (868 تمرينًا) · توصيات الكلية الأمريكية لطب الرياضة بتدريب كل عضلة جلستين إلى ثلاث في الأسبوع · 10-20 مجموعة أسبوعية لكل عضلة (إجماع علم التدريب) · بيكل وكروس وبامان 2011 عن الحفاظ على العضل بحجم تدريب مخفّض.",
    },
  },
  sections: [
    {
      id: "why-plan",
      heading: {
        en: "Why a written plan beats training by instinct",
        ar: "لماذا تتفوق الخطة المكتوبة على التدريب بالغريزة",
      },
      blocks: [
        {
          kind: "p",
          text: {
            en: "Walk into most gyms and you will see people training on instinct: the same chest exercises as last week, in the same order, at the same weight, resting for as long as the conversation stays interesting. The cause is rarely laziness. It is the fatigue of deciding: every choice made in the middle of a workout is made by a tired brain, and a tired brain picks what is familiar. Studies of training programs keep arriving at the same finding from different directions. Results follow the program people stick to, and people stick to the program that was written down before they walked in.",
            ar: "ادخل أغلب الصالات الرياضية وسترى الناس يتدربون على الهوى: تمارين الصدر نفسها كالأسبوع الماضي، وبالترتيب نفسه، وبالوزن نفسه، وبفترة راحة يتحدد طولها بمدى إمتاع الحديث. وقلّما يكون السبب الكسل؛ السبب هو التعب من كثرة اتخاذ القرارات. فكل اختيار يتخذه المتدرب في منتصف الجلسة يتخذه ذهن متعب، والذهن المتعب يختار ما ألفه. وأبحاث التدريب تصل من اتجاهات مختلفة إلى النتيجة نفسها: النتائج تتبع البرنامج الذي يلتزم به الناس، والناس يلتزمون بالبرنامج المكتوب قبل دخولهم الصالة.",
          },
        },
        {
          kind: "p",
          text: {
            en: "A written plan gives you three things you can measure. The first is balance: the page shows chest at four exercises and hamstrings at zero, and you can correct that before it turns into a posture problem. The second is progression. The number you lifted last week is the only reliable way to judge whether this week should be heavier, and only a written number is still there next week. The third is recovery. Hard work spread across the week lets muscles adapt; hard work piled into the two days you felt motivated leaves them aching. The planner below makes all three concrete with day cards, a prescription for each exercise, and running totals.",
            ar: "تجني من الخطة المكتوبة ثلاثة أمور يمكن قياسها. أولها التوازن: ترى في الصفحة أربعة تمارين للصدر وصفرًا للعضلات المأبضية، فتصلح الخلل قبل أن يتحول إلى مشكلة في القوام. وثانيها التدرج: الوزن الذي رفعته الأسبوع الماضي هو المقياس الوحيد الموثوق لمعرفة هل ينبغي أن يكون هذا الأسبوع أثقل، ولا يبقى هذا المقياس حتى الأسبوع القادم إلا إذا كان مكتوبًا. وثالثها الاستشفاء: توزيع العمل الشاق على أيام الأسبوع يتيح للعضلات التكيف، أما تكديسه في اليومين اللذين شعرت فيهما بالحماس فلا يترك لها سوى الألم. وفي المخطط أدناه تتجسد الأمور الثلاثة: بطاقات للأيام، ووصفة لكل تمرين، وإجماليات تُحدَّث أولًا بأول.",
          },
        },
        {
          kind: "p",
          text: {
            en: "One limit should be said plainly: a plan does not replace effort, and it cannot bargain with consistency. A mediocre program followed for six months beats a perfect program followed for eleven days, replaced, and then restarted, which is the documented pattern behind most stalled training years. What the planner can do is make those six months easy to administer. The plan is kept as you build it, the totals update as you edit, and next week's version is a copy of this week's with one number changed.",
            ar: "وهناك حدٌّ ينبغي بيانه بوضوح: الخطة لا تغني عن الجهد، ولا يمكنها المساومة على المواظبة. فبرنامج متوسط يُتَّبع ستة أشهر أفضل من برنامج مثالي يُتَّبع أحد عشر يومًا ثم يُستبدل ثم يُعاد من جديد، وهذا هو النمط الموثق وراء تعثر أغلب سنوات التدريب. وما يستطيع المخطط فعله هو تسهيل الالتزام بتلك الأشهر الستة: تُحفظ الخطة أثناء بنائها، وتتحدث الإجماليات أثناء التحرير، ونسخة الأسبوع القادم ليست إلا نسخة من هذا الأسبوع بتغيير رقم واحد.",
          },
        },
      ],
    },
    {
      id: "how-planner-works",
      heading: {
        en: "How this planner works: in ninety seconds",
        ar: "كيف يعمل هذا المخطط: في تسعين ثانية",
      },
      blocks: [
        {
          kind: "p",
          text: {
            en: "The mechanics are plain on purpose. You start with one day card and add more as your week grows. The Add day button names them after the push/pull/legs rhythm (Day 1 Push, Day 2 Pull, Day 3 Legs, then a second round, then Rest) because that is the split most people are building when they search for a planner, and every name can be edited. Inside a day, search the 868-exercise library by the name you know, in Arabic or English, and add the movements you have equipment for. Each exercise is added at a neutral 3×8-12, meaning three sets of eight to twelve repetitions. Treat it as a starting point to change, because the library does not issue prescriptions.",
            ar: "طريقة العمل بسيطة عن قصد. تبدأ ببطاقة يوم واحدة وتضيف بطاقات أخرى كلما اتسع أسبوعك. ويسمّي زر «يوم جديد» الأيام وفق إيقاع الدفع/السحب/الأرجل (اليوم 1 دفع، اليوم 2 سحب، اليوم 3 أرجل، ثم جولة ثانية، ثم راحة) لأن هذا هو التقسيم الذي يبنيه أغلب من يبحثون عن مخطط، ويمكنك تعديل أي اسم. وداخل اليوم، ابحث في مكتبة التمارين (868 تمرينًا) بالاسم الذي تعرفه، بالعربية أو الإنجليزية، وأضف الحركات التي تملك معداتها. ويُضاف كل تمرين عند 3×8-12 بوصفها نقطة بداية محايدة، أي ثلاث مجموعات من ثمانية إلى اثني عشر تكرارًا. تعامل معها كنقطة انطلاق تقوم بتغييرها، فالمكتبة لا تصف لك جرعات.",
          },
        },
        {
          kind: "p",
          text: {
            en: "You edit sets and reps directly on each row. The prescription belongs entirely to you, and that is by design: the exercise library documents form and safety, and leaves dosing to the member. The day card counts exercises and sets as you build, and the black totals panel adds up the whole week, so you can see a 22-set Tuesday before you train it. The plan saves itself while you work, and your draft survives a closed tab. If you are logged in, you can also save named plans to your profile next to your meal plans: free accounts keep one saved plan of three days, premium accounts six days and ten saved plans, and pro or coaching accounts eight days and fifty saved plans. Exporting a plan as a JSON file is a premium feature and above. Planning itself, including search, building, and totals, is free and needs no account.",
            ar: "تستطيع تحرير المجموعات والتكرارات مباشرة في كل صف، فالوصفة ملكك بالكامل، وهذا مقصود: مكتبة التمارين توثق طريقة الأداء والسلامة، وتترك تحديد الجرعات للعضو. وتحسب بطاقة اليوم عدد التمارين والمجموعات أثناء البناء، وتجمع لوحة الإجماليات السوداء الأسبوع كله، فترى ثلاثاءً من 22 مجموعة قبل أن تصل إليه. وتحفظ الصفحة خطتك تلقائيًا أثناء عملك، وتبقى مسودتك حتى لو أغلقت التبويب. وبعد تسجيل الدخول يمكنك أيضًا حفظ خطط مسماة في ملفك الشخصي بجانب خطط وجباتك: يبقى في الحساب المجاني خطة واحدة محفوظة من ثلاثة أيام، وفي حساب بريميوم ستة أيام وعشر خطط محفوظة، وفي حسابي برو والتدريب الأونلاين ثمانية أيام وخمسون خطة محفوظة. وتصدير الخطة بصيغة JSON ميزة تبدأ من باقة بريميوم فصاعدًا. أما التخطيط نفسه، من بحث وبناء وإجماليات، فهو مجاني ولا يحتاج إلى حساب.",
          },
        },
        {
          kind: "p",
          text: {
            en: "There are two other ways into the same plan. In the exercise library, the add-to-plan button on any exercise card brings that exercise into this planner through a link that is used once; you arrive with the exercise already in your first day. From the ready-made programs page, a single click loads a whole structured week into the draft for you to edit to match your equipment. Both routes end in the same place: a day-by-day plan you understand, because you assembled every line of it or at least reviewed it.",
            ar: "وهناك طريقتان أخريان تؤديان إلى الخطة نفسها. من مكتبة التمارين، ينقل زر «أضِف إلى خطة التمرين» على أي بطاقة تمرين ذلك التمرين إلى هذا المخطط عبر رابط يُستخدم مرة واحدة، فتصل إلى الصفحة والتمرين موجود بالفعل في يومك الأول. ومن صفحة البرامج الجاهزة، تحمّل نقرة واحدة أسبوعًا كاملًا منظمًا إلى المسودة لتعدله بما يناسب معداتك. وتنتهي كلتا الطريقتين إلى النتيجة نفسها: خطة يومًا بعد يوم تفهمها، لأنك جمعت كل سطر فيها بنفسك أو راجعته على الأقل.",
          },
        },
      ],
    },
    {
      id: "structuring-week",
      heading: {
        en: "Structuring the week: pick the split that fits your real schedule",
        ar: "هيكلة الأسبوع: اختر التقسيم الذي يناسب جدولك الحقيقي",
      },
      blocks: [
        {
          kind: "p",
          text: {
            en: "The split, meaning how you divide the body across the week, is the first structural decision, and the right basis for choosing it is the days you have available, not your ambition. The planner's day presets follow the push/pull/legs rhythm because it is the most searched and the easiest to teach: push (chest, shoulders, triceps), pull (back, biceps), legs (quads, hamstrings, glutes, calves). Run it through once a week on three days for the classic beginner schedule, or twice on six days when you are an intermediate lifter who wants more volume. The presets cycle Push, Pull, Legs, Push, Pull, Legs, Rest so that a six-day week is ready without any adjustment.",
            ar: "التقسيم، أي كيف توزع تدريب أجزاء الجسم على أيام الأسبوع، أول قرار بنيوي تتخذه، والمعيار الصحيح لاختياره هو أيامك المتاحة لا طموحك. وتتبع التسميات الجاهزة للأيام في المخطط إيقاع الدفع/السحب/الأرجل لأنه الأكثر بحثًا والأسهل تعليمًا: الدفع (الصدر والكتفان والعضلة ثلاثية الرؤوس)، والسحب (الظهر والعضلة ذات الرأسين)، والأرجل (العضلات الرباعية الفخذية والمأبضية والألوية وعضلات السمانة). يمكنك تنفيذ الدورة مرة واحدة في الأسبوع على ثلاثة أيام، وهو الجدول الكلاسيكي للمبتدئ، أو مرتين على ستة أيام إذا كنت متوسط المستوى وتريد حجمًا تدريبيًا أكبر. وتتناوب التسميات على هذا النحو: دفع، سحب، أرجل، دفع، سحب، أرجل، راحة، حتى يكون أسبوع الستة أيام جاهزًا من دون أي تعديل.",
          },
        },
        {
          kind: "p",
          text: {
            en: "Three established alternatives cover the rest of the calendar. Upper/lower alternates an upper-body day with a lower-body day and repeats the pair, which gives a four-day week with every muscle trained twice; it is the practical favorite of people who train on Monday, Tuesday, Thursday and Friday. Full-body trains every major muscle in each session, two or three sessions a week, and is the option with the strongest evidence for beginners and for anyone whose week holds two or three days. Each muscle is trained often, the total time is low, and each session is small enough to recover from. Whichever structure you choose, the physiological target is the same: each major muscle trained about twice a week, with at least a day between hard sessions for the same muscle.",
            ar: "وتغطي ثلاثة بدائل راسخة بقية التقويم. تقسيم أعلى الجسم وأسفله يناوب بين يوم للجزء العلوي ويوم للجزء السفلي ثم يكرر الاثنين، فينتج أسبوع من أربعة أيام تُدرَّب فيه كل عضلة مرتين، وهو الخيار العملي المفضل لمن يتدربون يوم الاثنين والثلاثاء والخميس والجمعة. أما تقسيم الجسم بالكامل، وفيه تُدرَّب كل عضلة رئيسية في كل جلسة بجلستين أو ثلاث أسبوعيًا، فهو أقوى الخيارات دعمًا بالأدلة للمبتدئين ولمن لا يتجاوز أسبوعهم يومين أو ثلاثة: فكل عضلة تُدرَّب مرات كثيرة، والوقت الكلي قليل، وكل جلسة قصيرة بما يسمح بالتعافي منها. وأيًّا كان التقسيم الذي تختاره يبقى الهدف الفسيولوجي واحدًا: تدريب كل عضلة رئيسية نحو مرتين أسبوعيًا، مع فارق يوم واحد على الأقل بين جلستين شاقتين للعضلة نفسها.",
          },
        },
        {
          kind: "table",
          table: {
            caption: {
              en: "The four working splits and who each one suits",
              ar: "التقسيمات الأربعة الفعالة ومن يناسب كل منها",
            },
            columns: [
              { en: "Split", ar: "التقسيم" },
              { en: "Days / week", ar: "أيام / أسبوع" },
              { en: "Muscle frequency", ar: "تردد العضلة" },
              { en: "Best suited", ar: "الفئة المناسبة" },
            ],
            rows: [
              { en: ["Push / Pull / Legs", "3 or 6", "1-2×", "The most common starting choice; scales from beginner to advanced"], ar: ["دفع / سحب / أرجل", "3 أو 6", "1-2×", "الخيار الأكثر شيوعًا للبداية؛ يصلح للمبتدئ ويتدرج به حتى المتقدم"] },
              { en: ["Upper / Lower", "4", "2×", "People who train Monday, Tuesday, Thursday and Friday"], ar: ["أعلى الجسم / أسفله", "4", "2×", "من يتدربون يوم الاثنين والثلاثاء والخميس والجمعة"] },
              { en: ["Full body", "2-3", "2-3×", "Beginners and short weeks"], ar: ["جسم كامل", "2-3", "2-3×", "المبتدئون والأسابيع القصيرة"] },
              { en: ["Custom / hybrid", "3-5", "varies", "People who give one day to another sport, and home gyms with limited machines"], ar: ["مخصص / مختلط", "3-5", "متغاير", "من يخصصون يومًا لرياضة أخرى، وأصحاب الصالات المنزلية محدودة الأجهزة"] },
            ],
          },
        },
        {
          kind: "p",
          text: {
            en: "A word about the seventh day. The presets end with Rest because rest is part of training: muscle is built between sessions, not during them. A rest day on the plan is doing work. It is the line that keeps the other six from dissolving into soreness and skipped sessions. Plan it the way you plan a workout, whether that means a walk, some easy stretching, or nothing at all, and write it down so the week has a shape.",
            ar: "وكلمة عن اليوم السابع: تنتهي التسميات الجاهزة عند «راحة» لأن الراحة جزء من التدريب؛ فالعضلة تُبنى في الفترات بين الجلسات لا أثناءها. ويوم الراحة المكتوب في الخطة ليس خانة فارغة، بل هو ما يحمي الأيام الستة الأخرى من أن تتحول إلى ألم عضلي وجلسات متخلًّى عنها. خطط له كما تخطط لأي جلسة: مشي، أو إطالات خفيفة، أو لا شيء، واكتبه حتى يكون لأسبوعك شكل واضح.",
          },
        },
      ],
    },
    {
      id: "sets-reps-load",
      heading: {
        en: "Sets, reps, and load: reading the prescription",
        ar: "المجموعات والتكرارات والحمل: قراءة الوصفة",
      },
      blocks: [
        {
          kind: "p",
          text: {
            en: "Every row in the planner is one prescription: a number of sets, a number of reps, and a load. The planner's 3×8-12 means three sets of eight to twelve repetitions: you perform the movement eight to twelve times, rest, and repeat the effort twice more. The rep range determines what kind of training effect you get. Very low ranges (one to five, with heavy loads) develop strength and the nervous system's ability to express it. Middle ranges (six to twelve) are the general zone for building muscle, where most muscle gain happens for most people. High ranges (twelve and above) build endurance in the muscle and the connective tissue, and they are where beginners should learn most movements, because light loads are a cheap way to practice positions.",
            ar: "كل صف في المخطط وصفة واحدة: عدد من المجموعات وعدد من التكرارات ووزن محدد. والرمز 3×8-12 في المخطط يعني ثلاث مجموعات من ثمانية إلى اثني عشر تكرارًا: تؤدي الحركة من ثماني إلى اثنتي عشرة مرة، ثم تستريح، ثم تعيد الجهد مرتين أخريين. ونطاق التكرارات هو ما يحدد نوع الأثر التدريبي. فالنطاقات المنخفضة جدًا (من واحد إلى خمسة، بأوزان ثقيلة) تنمي القوة وقدرة الجهاز العصبي على التعبير عنها. والنطاقات الوسطى (من ستة إلى اثني عشر) هي المجال العام لبناء العضلة، وفيه يحدث أغلب النمو العضلي عند أغلب الناس. والنطاقات العالية (اثنا عشر فأكثر) تبني تحمل العضلة والنسيج الضام، وينبغي أن يتعلم فيها المبتدئون أغلب الحركات، لأن الأوزان الخفيفة وسيلة ميسّرة للتدريب على الأوضاع الصحيحة.",
          },
        },
        {
          kind: "p",
          text: {
            en: "You judge the load by control, not by a percentage table. The rule: a load is right when you complete the last planned repetition with acceptable form, and would fail, or lose form noticeably, one or two repetitions later. Within the 8-12 band, pick a weight that makes the twelfth repetition a real effort. If you reach twelve without feeling it, the load has become a warm-up. That is why the planner never guesses weights for you. Only you, in the room, can feel how close the third-to-last rep is to breaking down, and the load has to match the sets and reps you have written.",
            ar: "يُقاس الوزن بالتحكم فيه لا بجدول نسب مئوية. والقاعدة العملية: الوزن مناسب حين تؤدي آخر تكرار مخطط بأداء مقبول، ويتعثر أداؤك أو يفقد شكله بعد تكرار أو اثنين إضافيين. وداخل نطاق 8-12 اختر وزنًا يكون التكرار الثاني عشر معه جهدًا حقيقيًا؛ فإذا بلغت الثاني عشر دون أن تشعر بشيء فقد تحول الوزن إلى مجرد إحماء. ولهذا لا يخمن المخطط الأوزان عنك أبدًا: أنت وحدك، في الصالة، تشعر بمدى قرب التكرار الثالث من الأخير من الانهيار، والوزن يجب أن يتناسب مع المجموعات والتكرارات التي كتبتها.",
          },
        },
        {
          kind: "p",
          text: {
            en: "Set counts and rest complete the prescription. The practical consensus is ten to twenty hard sets per muscle per week. A beginner does well near the bottom of that range, and beyond twenty sets the limiting factor for most people becomes recovery rather than stimulus. Rest between sets depends on the demand: roughly two to three minutes around heavy compound work, because the nervous system needs that time to recover, and sixty to ninety seconds around lighter isolation work. The planner shows per-day set totals so you can see when a day has stopped being productive and has merely become long. A day card with more than about twenty sets in total is usually a day that produces fatigue instead of adaptation.",
            ar: "يكمل عدد المجموعات والراحة بينها الوصفة. والإجماع العملي هو عشر إلى عشرين مجموعة شاقة لكل عضلة أسبوعيًا؛ ويجيد المبتدئ العمل قرب الحد الأدنى لهذا النطاق، وما تجاوز العشرين مجموعة يصبح العامل المحدد لأغلب الناس هو الاستشفاء لا التنبيه. والراحة بين المجموعات تتوقف على حجم الجهد: نحو دقيقتين إلى ثلاث دقائق حول التمارين المركبة الثقيلة، لأن الجهاز العصبي يحتاج هذا الوقت ليتعافى، ونحو ستين إلى تسعين ثانية حول تمارين العزل الأخف. ويعرض المخطط إجمالي مجموعات كل يوم لترى متى يتوقف اليوم عن كونه منتجًا ويصبح طويلًا فحسب؛ فبطاقة يوم يتجاوز مجموع مجموعاتها نحو العشرين غالبًا ما تنتج تعبًا لا تكيفًا.",
          },
        },
      ],
    },
    {
      id: "progressive-overload",
      heading: {
        en: "Progressive overload: the number that actually drives results",
        ar: "الحمل التدرجي: الرقم الذي يقود النتائج فعلًا",
      },
      blocks: [
        {
          kind: "p",
          text: {
            en: "A muscle adapts to what it is asked to do, and it is only asked to do more when the demand increases. That is progressive overload, and it is the mechanism at the center of everything on this page; splits, rep bands and exercise selection all serve it. The sets and reps you write for each exercise are there to be exceeded. The same prescription next week with one more repetition, or the same repetitions with a slightly heavier load, is a new demand and produces a new adaptation. Overload depends on a written number. The feeling of effort on its own does not produce it, because the body does not adapt to feelings.",
            ar: "تتكيف العضلة مع ما يُطلب منها، ولا يُطلب منها المزيد إلا حين يزداد المطلب. هذا هو الحمل التدرجي، وهو الآلية التي تدور حولها بقية عناصر هذه الصفحة؛ فالتقسيمات ونطاقات التكرارات واختيار التمارين كلها تخدمه. والمجموعات والتكرارات التي تكتبها لكل تمرين موجودة لتتجاوزها لاحقًا: الوصفة نفسها في الأسبوع القادم بتكرار إضافي، أو بالتكرارات نفسها بوزن أثقل قليلًا، مطلب جديد يُنتج تكيفًا جديدًا. ومن دون رقم مكتوب لا يوجد تدرج؛ لا يوجد سوى الإحساس بالجهد، والجسم لا يتكيف مع الأحاسيس.",
          },
        },
        {
          kind: "p",
          text: {
            en: "For most lifters the practical method is double progression. Inside a rep band, 8-12 for example, you add repetitions week by week until you reach the top of the band with full control. Then you raise the load by the smallest step your equipment allows (2.5 kg or the nearest equivalent on dumbbells, one small plate per side on a barbell) and go back to the bottom of the band. Keeping a record matters as much as the arithmetic, and that is the job of the separate workout tracker page: it records what each set really was, so that next week's plan is an edit based on facts rather than a guess.",
            ar: "الطريقة العملية التي تناسب أغلب المتدربين هي التدرج المزدوج. داخل نطاق تكرارات، مثل 8-12، تضيف تكرارًا أو أكثر كل أسبوع حتى تبلغ أعلى النطاق وأنت مكتمل التحكم في كل التكرارات. ثم ترفع الوزن بأصغر زيادة تسمح بها معداتك (2.5 كجم أو ما يعادلها في الدمبل، وقرص صغير واحد على كل جهة في البار)، وتعود إلى أدنى النطاق. وحفظ السجل لا يقل أهمية عن الحساب، وهذه مهمة صفحة متتبع التمارين المنفصلة: تسجل ما كان عليه كل مجموعة فعلًا، فتكون خطة الأسبوع القادم تعديلًا مبنيًا على وقائع لا تخمينًا.",
          },
        },
        {
          kind: "p",
          text: {
            en: "Progress does not follow a straight line, and the plan should reflect that. Adding a repetition every week for months on end is a fantasy of the calendar. Real progress comes in steps: a run of weekly gains, then a flat stretch, then a jump once the flat stretch has been given its due rather than forced. When a lift stalls at the same numbers for two or three weeks of genuine effort, repeat the week with slightly lighter loads (a deload; see the recovery section), or keep the load and rebuild the volume across the band. Forcing the load up through a stall is the fastest documented route to the two outcomes lifters fear most, injury and burnout.",
            ar: "التقدم لا يسير في خط مستقيم، والخطة الجيدة تعترف بذلك. فإضافة تكرار كل أسبوع على مدى شهور متوالية حلم بعيد المنال؛ أما التقدم الحقيقي فيأتي على شكل درجات: فترة من المكاسب الأسبوعية، ثم فترة ثبات، ثم قفزة بعد أن تُترك فترة الثبات وقتها دون فرض. وإذا توقف تمرين عند الأرقام نفسها أسبوعين أو ثلاثة رغم الجهد الحقيقي، فأعد الأسبوع نفسه بأوزان أخف قليلًا (وهو أسبوع تفريغ الحمل، انظر قسم الاستشفاء)، أو أبقِ الوزن وأعد بناء الحجم التدريبي عبر النطاق. ورفع الوزن بالقوة خلال فترة التوقف هو أسرع طريق موثق إلى ما يخشاه المتدربون أكثر من غيره: الإصابة والإرهاق المزمن.",
          },
        },
      ],
    },
    {
      id: "worked-example",
      heading: {
        en: "A worked example week: numbers you can copy",
        ar: "مثال أسبوع مشروح: أرقام يمكنك نسخها",
      },
      blocks: [
        {
          kind: "p",
          text: {
            en: "Below is one complete three-day Push/Pull/Legs week at the volume a healthy beginner or early-intermediate lifter can handle: fifteen to seventeen sets per session. Run the three days twice and you have a six-day week in which every major muscle is worked twice, with the pressing shared across both push days. Each line of the tables is one row in a day card. Copy the week as written, or use it as a worked example of the section above and swap in movements from the library as your equipment requires.",
            ar: "أدناه أسبوع كامل من ثلاثة أيام على نظام الدفع/السحب/الأرجل، بحجم يستطيع تحمله المبتدئ المعافى أو متوسط المستوى المبكر: من خمس عشرة إلى سبع عشرة مجموعة في الجلسة. وإذا نفّذت الأيام الثلاثة مرتين حصلت على أسبوع من ستة أيام تُدرَّب فيه كل عضلة رئيسية مرتين، مع توزيع تمارين الدفع على يومي الدفع. وكل سطر في الجداول صف واحد في بطاقة اليوم. انسخ الأسبوع كما هو، أو استعن به كمثال تطبيقي على القسم السابق وبدّل الحركات من المكتبة على حسب معداتك.",
          },
        },
        {
          kind: "table",
          table: {
            caption: {
              en: "Day 1: Push (16 sets)",
              ar: "اليوم 1: دفع (16 مجموعة)",
            },
            columns: [
              { en: "Exercise", ar: "التمرين" },
              { en: "Sets × reps", ar: "مجموعات × تكرارات" },
              { en: "Role in the day", ar: "دوره في اليوم" },
            ],
            rows: [
              { en: ["Barbell bench press", "4 × 6-8", "Main press, strength focus"], ar: ["ضغط الصدر بالبار", "4 × 6-8", "الضغط الرئيسي، بتركيز على القوة"] },
              { en: ["Incline dumbbell press", "3 × 8-10", "Upper-chest volume"], ar: ["ضغط مائل بالدمبل", "3 × 8-10", "حجم الصدر العلوي"] },
              { en: ["Seated shoulder press", "3 × 8-12", "Vertical press"], ar: ["ضغط الأكتاف جالسًا", "3 × 8-12", "الضغط الرأسي"] },
              { en: ["Cable lateral raise", "3 × 12-15", "Side-delt isolation"], ar: ["رفرفة جانبية بالكيبل", "3 × 12-15", "عزل الدالية الجانبية"] },
              { en: ["Overhead triceps extension", "3 × 10-12", "Triceps finisher"], ar: ["تمديد الترايسبس فوق الرأس", "3 × 10-12", "التمرين الأخير للترايسبس"] },
            ],
          },
        },
        {
          kind: "table",
          table: {
            caption: {
              en: "Day 2: Pull (16 sets)",
              ar: "اليوم 2: سحب (16 مجموعة)",
            },
            columns: [
              { en: "Exercise", ar: "التمرين" },
              { en: "Sets × reps", ar: "مجموعات × تكرارات" },
              { en: "Role in the day", ar: "دوره في اليوم" },
            ],
            rows: [
              { en: ["Lat pulldown (or pull-up)", "4 × 6-10", "Primary vertical pull"], ar: ["سحب أمامي بالكيبل (أو عقلة)", "4 × 6-10", "السحب الرأسي الرئيسي"] },
              { en: ["One-arm dumbbell row", "3 × 8-12", "Horizontal pull, one side at a time"], ar: ["تجديف بالدمبل بذراع واحدة", "3 × 8-12", "سحب أفقي، جانب واحد في كل مرة"] },
              { en: ["Seated cable row", "3 × 8-12", "Mid-back thickness"], ar: ["تجديف جالس بالكيبل", "3 × 8-12", "كثافة منتصف الظهر"] },
              { en: ["Face pull", "3 × 12-15", "Rear delts and shoulder health"], ar: ["سحب الوجه", "3 × 12-15", "الدلية الخلفية وصحة الكتف"] },
              { en: ["Dumbbell curl", "3 × 10-12", "Biceps, light and controlled"], ar: ["ثني الذراع بالدمبل", "3 × 10-12", "البايسبس، خفيف ومضبوط"] },
            ],
          },
        },
        {
          kind: "table",
          table: {
            caption: {
              en: "Day 3: Legs (17 sets)",
              ar: "اليوم 3: أرجل (17 مجموعة)",
            },
            columns: [
              { en: "Exercise", ar: "التمرين" },
              { en: "Sets × reps", ar: "مجموعات × تكرارات" },
              { en: "Role in the day", ar: "دوره في اليوم" },
            ],
            rows: [
              { en: ["Barbell squat", "4 × 5-8", "Main, strength-focused"], ar: ["سكوات بالبار", "4 × 5-8", "التمرين الرئيسي، بتركيز على القوة"] },
              { en: ["Romanian deadlift", "3 × 8-10", "Hamstrings and glutes"], ar: ["الرفعة الميتة الرومانية", "3 × 8-10", "المأبضان والمقعدة"] },
              { en: ["Leg press", "3 × 10-12", "Quad volume, safe on the machine"], ar: ["دفع الأرجل", "3 × 10-12", "حجم الفخذ الأمامية، آمن بالجهاز"] },
              { en: ["Leg curl", "3 × 10-12", "Hamstring isolation"], ar: ["ثني الأرجل", "3 × 10-12", "عزل المأبضين"] },
              { en: ["Standing calf raise", "3 × 12-15", "Calves, full stretch"], ar: ["رفعة السمانة وقوفًا", "3 × 12-15", "السمانة، بمد كامل"] },
              { en: ["Hanging knee raise", "2 × 10-15", "Core, end of session"], ar: ["رفع الركبتين أثناء التعليق", "2 × 10-15", "الجذع، آخر الجلسة"] },
            ],
          },
        },
        {
          kind: "p",
          text: {
            en: "Look at the structure of those three days rather than the individual exercises: one heavy main compound at four sets of five to eight, one or two supporting compounds at three sets of eight to twelve, and isolation work to fill the rest. Across the week, the pressing, pulling and squatting movements each add up to roughly ten to twenty sets. The same structure can be rebuilt with any equipment: replace the barbell bench press with a machine chest press, the pull-up with a pulldown, and the barbell squat with a goblet squat, and the pattern stays intact. Build it once in the planner, then change one number a week. That is all the administration involved in getting bigger and stronger.",
            ar: "انظر إلى بنية الأيام الثلاثة لا إلى تمارينها بعينها: تمرين مركب رئيسي ثقيل بأربع مجموعات من خمسة إلى ثمانية تكرارات، وتمرين مركب مساند أو اثنان بثلاث مجموعات من ثمانية إلى اثني عشر، ثم تمارين عزل لتكملة الباقي. وعلى مدار الأسبوع يبلغ مجموع كل من حركات الدفع والسحب والسكوات نحو عشر إلى عشرين مجموعة. ويمكن إعادة بناء البنية نفسها بأي معدات: استبدل ضغط الصدر بالبار بضغط الصدر على الجهاز، والعقلة بالسحب الأمامي، وسكوات البار بسكوات الكأس، وتبقى البنية كما هي. ابنِ الأسبوع مرة واحدة في المخطط، ثم غيّر رقمًا واحدًا كل أسبوع؛ هذا كل الجهد التنظيمي الذي يتطلبه أن تصبح أكبر وأقوى.",
          },
        },
      ],
    },
    {
      id: "choosing-exercises",
      heading: {
        en: "Choosing exercises: compound first, isolation to finish",
        ar: "اختيار التمارين: المركّب أولًا والعزل للختام",
      },
      blocks: [
        {
          kind: "p",
          text: {
            en: "With 868 exercises in the library, choosing is a genuine problem, and the filter is simple: compound movements before isolation movements. A compound movement (squat, deadlift, press, row, pull-up) trains several muscles across two joints at once, so each set produces more adaptation per minute of training and per unit of recovery. An isolation movement devotes the set to a single muscle. The practical order within a day is to do the hardest compound that demands the most skill while you are fresh, then the supporting compounds, then the isolation work at the end, when precision matters more than force. The planner does not rank exercises for you. It leaves that judgment to the muscle-group level, where browsing the library by muscle and equipment already answers it.",
            ar: "مع وجود 868 تمرينًا في المكتبة يصبح الاختيار مشكلة حقيقية، والمرشح الذي يحسمها بسيط: التمارين المركبة قبل تمارين العزل. فالحركة المركبة (مثل السكوات والرفعة الميتة والضغط والتجديف والعقلة) تدرب عدة عضلات عبر مفصلين في آن واحد، فتُنتج كل مجموعة تكيفًا أكبر في دقيقة التدريب وفي وحدة الاستشفاء. أما حركة العزل فتكرس المجموعة لعضلة واحدة. والترتيب العملي داخل اليوم أن تؤدي أصعب تمرين مركب وأكثرها طلبًا للمهارة وأنت في كامل نشاطك، ثم التمارين المركبة المساندة، ثم تمارين العزل في النهاية حين تصبح الدقة أهم من القدرة. ولا يرتب المخطط التمارين نيابة عنك، بل يترك هذا الحكم لمستوى المجموعات العضلية، حيث يجيب عنه تصفح المكتبة بحسب العضلة والمعدة.",
          },
        },
        {
          kind: "p",
          text: {
            en: "The question of machines versus free weights is already settled, even if it is still argued. With a barbell or dumbbell the body has to control the path of the weight, which trains coordination and the stabilizing muscles, and this is why the library's classic barbell exercises have their reputation. A machine controls the path for you, which concentrates the effort on the target muscle, is easier on tired or recovering joints, and is often the only practical option in a home gym. A leg press is not a lesser squat. At the level of stimulus that matters on this page, it is a different tool with overlapping effects. Choose according to the equipment you have and the comfort of your joints, keep progressing the numbers on whichever you chose, and the plan will work.",
            ar: "مسألة الأجهزة مقابل الأوزان الحرة محسومة وإن ظلت موضع جدل. فالعمل بالبار والدمبل يفرض على الجسم ضبط مسار الوزن، وهذا يدرب التناسق والعضلات المثبتة، ولهذا تحتفظ تمارين البار الكلاسيكية في المكتبة بمكانتها. أما الجهاز فيضبط المسار نيابة عنك، فيركز الجهد على العضلة المستهدفة، ويكون ألطف بالمفاصل المتعبة أو التي في مرحلة التعافي، وكثيرًا ما يكون الخيار العملي الوحيد في الصالة المنزلية. ودفع الأرجل ليس سكواتًا ناقصًا؛ فهو عند مستوى التنبيه المهم في هذه الصفحة أداة مختلفة آثارها متداخلة مع آثار السكوات. اختر بحسب المعدات المتاحة وارتياح مفاصلك، واستمر في تدرج الأرقام على أيهما اخترت، وستؤدي الخطة غرضها.",
          },
        },
        {
          kind: "p",
          text: {
            en: "Two selection rules keep a week productive. One movement per pattern per day is enough at beginner and intermediate volumes; two horizontal pushes on the same day split recovery between overlapping muscles and usually leave both at half strength. And if you are unsure about a movement you have never performed, start it in the high rep range (twelve to fifteen) with a load you could lift twenty times. The first sessions with a new movement are for learning the skill, not for loading, and the quickest way to get hurt in a library of 868 exercises is to treat the first week of a new movement like the fiftieth week of a familiar one.",
            ar: "قاعدتان للاختيار يحفظان لأسبوعك فاعليته. حركة واحدة لكل نمط في اليوم تكفي عند أحجام المبتدئين والمتوسطين؛ فدفعان أفقيان في اليوم نفسه يقسمان الاستشفاء بين عضلات متداخلة ويتركانهما معًا في نصف قوتهما غالبًا. وإذا لم تكن متأكدًا من حركة لم تؤدِّها من قبل، فابدأها في النطاق العالي من التكرارات (اثنا عشر إلى خمسة عشر) بوزن يمكنك رفعه عشرين مرة. فالجلستان الأوليان في حركة جديدة مخصصتان لتعلم الأداء لا للتحميل، وأسرع طريق إلى الإصابة في مكتبة تضم 868 تمرينًا هو أن تعامل الأسبوع الأول لحركة جديدة كأنه الأسبوع الخمسون لحركة مألوفة.",
          },
        },
      ],
    },
    {
      id: "rest-and-recovery",
      heading: {
        en: "Rest, recovery, and the honest role of soreness",
        ar: "الراحة والاستشفاء والدور الصادق للألم العضلي",
      },
      blocks: [
        {
          kind: "p",
          text: {
            en: "Training creates the demand for adaptation, and recovery is when the adaptation happens. The factors you can control are sleep, food, and spacing. Sleep carries most of the adaptation process, and the practical minimum for a training week is a genuine attempt at seven hours. Food should match the training, and the food and macro pages on this site cover that side. As for spacing, leave at least one full day between hard sessions for the same muscle, which is exactly what the splits above arrange. A plan that trains the same muscles hard on consecutive days is not intense; it is inefficient, because the second session breaks down again what the first session had not yet finished rebuilding.",
            ar: "التدريب يخلق الحاجة إلى التكيف، والاستشفاء هو الوقت الذي يحدث فيه التكيف. والعوامل التي يمكنك التحكم فيها ثلاثة: النوم، والطعام، والتباعد. فالنوم يقع عليه معظم عملية التكيف، والحد العملي الأدنى لأسبوع تدريبي هو سبع ساعات يحاول المتدرب النومها فعلًا. والطعام ينبغي أن يوافق التدريب، وتتولى صفحات الأطعمة والعناصر الغذائية الكبرى في هذا الموقع هذا الجانب. أما التباعد فاترك فيه يومًا كاملًا على الأقل بين جلستين شاقتين للعضلة نفسها، وهو بالضبط ما ترتبه التقسيمات السابقة. والخطة التي تجدول تدريب العضلات نفسها بشدة في يومين متتاليين ليست مكثفة بل غير كفؤة، لأن الجلسة الثانية تكسر من جديد ما لم تكن الأولى قد فرغت من إعادة بنائه.",
          },
        },
        {
          kind: "p",
          text: {
            en: "Soreness needs to be read correctly. Delayed soreness after a session means the tissue was asked to do something new, whether a movement, a load or a volume; it does not mean the session was productive. The two coincide often enough that gyms have mixed them up for as long as gyms have existed. A session can be exactly right and cause almost no soreness, and an unproductive battering can cause a week of it. Judge sessions by the numbers on the page: was the prescription completed, did anything go up? Treat severe soreness as what it usually is, a sign that the jump was too large and should be repeated at a smaller step.",
            ar: "الألم العضلي يحتاج إلى قراءة صحيحة. فالألم المتأخر بعد الجلسة يعني أن النسيج طُلب منه شيء جديد، حركة أو وزنًا أو حجمًا تدريبيًا، ولا يعني أن الجلسة كانت منتجة. والاثنان يتزامنان كثيرًا إلى درجة أن الصالات الرياضية ظلت تخلط بينهما منذ زمن طويل. فالجلسة قد تكون صحيحة تمامًا ولا تكاد تسبب ألمًا، وقد تأتي جلسة عشوائية غير منتجة بألم يستمر أسبوعًا. احكم على الجلسات بالأرقام المكتوبة في الصفحة: هل أتممت الوصفة؟ وهل ارتفع أي رقم؟ وعامل الألم الشديد على أنه ما يكون عليه عادة: إشارة إلى أن القفزة كانت كبيرة جدًا، وينبغي إعادتها بخطوة أصغر.",
          },
        },
        {
          kind: "p",
          text: {
            en: "A planned lighter week, called a deload, is a regular part of recovery rather than an emergency measure. After every four to eight weeks of hard training, take a week at a noticeably reduced load or volume; roughly half the normal work is a workable default. This lets the accumulated fatigue you cannot feel disperse, and the weeks that follow are usually when the progress table jumps. The planner makes this a simple matter of housekeeping: copy the plan, halve the numbers or remove one set from each exercise, and give the copy its real name, a deload week, so that the calendar keeps an accurate record.",
            ar: "الأسبوع الأخف المخطط له، ويسمى أسبوع تفريغ الحمل، جزء منتظم من الاستشفاء وليس إجراء طارئًا. بعد كل أربعة إلى ثمانية أسابيع من التدريب الشاق، خذ أسبوعًا بوزن أو حجم أقل بوضوح (نحو نصف العمل المعتاد قدر معقول للبداية). يتيح ذلك للتعب المتراكم الذي لا تشعر به أن يتبدد، وتكون الأسابيع التالية عادةً موضع القفزة في جدول التقدم. ويجعل المخطط هذه الخطوة إدارية بسيطة: انسخ الخطة، وانصّف الأرقام أو احذف مجموعة من كل تمرين، وسمِّ النسخة باسمها الحقيقي، أسبوع تفريغ الحمل، حتى يبقى التقويم مسجلاً ما تفعله حقًا.",
          },
        },
      ],
    },
    {
      id: "common-mistakes",
      heading: {
        en: "Five planning mistakes that waste months",
        ar: "خمسة أخطاء تخطيط تُهدر الشهور",
      },
      blocks: [
        {
          kind: "list",
          items: [
            {
              en: "Junk volume: adding exercises beyond the productive ten to twenty weekly sets per muscle. More lines on the day card feel like more growth, but what they mostly add is fatigue. The planner's running set totals are there to make that pile visible.",
              ar: "الحجم عديم الفائدة: إضافة تمارين تتجاوز العشر إلى العشرين مجموعة المنتجة أسبوعيًا لكل عضلة. فكل سطر إضافي في بطاقة اليوم يوحي بنمو أكبر، لكنه في الغالب يضيف تعبًا؛ وإجماليات المجموعات المتحدثة باستمرار في المخطط موجودة لكي يظهر لك هذا التراكم.",
            },
            {
              en: "Program hopping: swapping the plan for a newer one every two or three weeks. Overload needs the same numbers repeated over several weeks before they can climb. A plan replaced before it has been repeated is never tested, and you keep starting again from the beginning.",
              ar: "التنقل بين البرامج: استبدال الخطة بأخرى أحدث كل أسبوعين أو ثلاثة. فالتدرج يحتاج إلى تكرار الأرقام نفسها على مدى أسابيع قبل أن ترتفع؛ والخطة تُستبدل قبل أن تتكرر لا تُختبر أبدًا، وتبدأ أنت من النقطة الأولى مرة بعد مرة.",
            },
            {
              en: "Ego loading: choosing the load by the number on the bar instead of by your control over the last repetitions. A rep range only delivers what it promises when the final repetition is performed properly. A weight you could lift sixteen times, used for sets of eight, is a warm-up that still carries a risk of injury.",
              ar: "الرفع إرضاءً للكبرياء: اختيار الوزن بحسب الرقم المكتوب على البار لا بحسب تحكمك في التكرارات الأخيرة. فنطاق التكرارات لا يحقق ما وُعد به إلا إذا أُدِّيت التكرارات الأخيرة بأداء سليم؛ والوزن الذي يمكنك رفعه ست عشرة مرة إذا استخدمته لمجموعات من ثمانية فهو إحماء لا يخلو من خطر الإصابة.",
            },
            {
              en: "Copying an advanced lifter's split without matching their recovery. Six-day double-split weeks depend on sleep, food and years of adaptation. Copy the structure, halve the volume, and work up to the full version later.",
              ar: "نسخ تقسيم متدرب متقدم دون الاستشفاء الذي يمتلكه. فالأسابيع المبنية على تقسيم مزدوج من ستة أيام تعتمد على النوم والطعام وسنوات من التكيف. انسخ البنية، وانصّف الحجم، وتدرّج حتى تصل إلى النسخة الكاملة لاحقًا.",
            },
            {
              en: "Planning workouts but not rest. A week that leaves out the written rest day and the deload slot slides gradually into skipped sessions and a stale feeling that gets blamed on motivation. Rest written on the plan is still part of training.",
              ar: "تخطيط التمارين دون تخطيط الراحة. فالأسبوع الذي يهمل يوم الراحة المكتوب وموعد التفريغ ينزلق تدريجيًا إلى جلسات متخلًّى عنها وشعور بالركود يُنسب خطأً إلى ضعف الدافع. والراحة المكتوبة في الخطة جزء من التدريب.",
            },
          ],
        },
        {
          kind: "p",
          text: {
            en: "The same pattern lies behind all five: the plan stopped telling the truth about volume, repetition, load and recovery, and kept up an appearance of intensity instead. A one-page plan whose numbers get met beats a beautiful program that deceives you. That is why the planner's bare design (a grid, editable numbers, running totals, no opinions) is the point rather than a limitation.",
            ar: "النمط نفسه وراء الأخطاء الخمسة: أن الخطة توقفت عن قول الحقيقة بشأن الحجم والتكرار والوزن والاستشفاء، وظلت تُظهر شدة غير حقيقية. فخطة من صفحة واحدة تُستوفى أرقامها أفضل من برنامج أنيق يخدعك. ولهذا فإن بساطة المخطط المقصودة (شبكة، وأرقام قابلة للتحرير، وإجماليات متحدثة، بلا آراء) هي جوهره وليست قيدًا.",
          },
        },
      ],
    },
    {
      id: "from-plan-to-progress",
      heading: {
        en: "From plan to progress: tracking, programs, and the AI shortcut",
        ar: "من الخطة إلى التقدم: التتبع والبرامج واختصار الذكاء الاصطناعي",
      },
      blocks: [
        {
          kind: "p",
          text: {
            en: "This planner sits between two other tools, and knowing what each one is for saves confusion. On one side is the ready-made programs page: complete structured weeks and whole programs built around goals and levels, which you can load into your draft with one click when you would rather edit a plan than design one. On the other side is the AI workout planner: you describe your goal, level, days and equipment, and a full weekly split is generated in seconds and handed to you as a starting draft to edit. It is a feature for subscribers. The workout tracker works alongside all three. It is the page you use on training days, where the planned numbers meet what really happened, set by set. Plan here, log there, and compare the two.",
            ar: "يقع هذا المخطط بين أداتين أخريين، ومعرفة مهمة كل منهما يجنبك الالتباس. فمن جهة، صفحة البرامج الجاهزة: أسابيع كاملة منظمة، وبرامج بأكملها مبنية حول الأهداف والمستويات، يمكنك تحميلها إلى مسودتك بنقرة واحدة حين تفضل تعديل خطة على تصميمها من الصفر. ومن جهة أخرى، مخطط التمارين بالذكاء الاصطناعي: تصف هدفك ومستواك وأيامك ومعداتك، فتُولَّد خطة أسبوعية كاملة في ثوانٍ وتُسلَّم إليك مسودةً أولى للتحرير، وهي ميزة للمشتركين. ويعمل متتبع التمارين إلى جانب الأدوات الثلاث جميعًا، فهو الصفحة التي تستخدمها في أيام التدريب، حيث تُقارن الأرقام المخططة بما حدث فعلًا، مجموعة بمجموعة. خطط هنا، وسجّل هناك، وقارن بين الاثنين.",
          },
        },
        {
          kind: "p",
          text: {
            en: "The sensible sequence for a beginner is to start from a ready-made program or the example week above, run it as written for two or three weeks while you learn the movements, and then begin making small edits: one repetition here, one exercise swap there. Eventually the plan on the page is yours in practice, not only in name. Moving from carrying out someone else's plan to editing your own is the real milestone of the first training year, and it requires nothing beyond the equipment and the plan you already have. You need only the willingness to change one real number a week and to keep showing up on the days the page says.",
            ar: "التسلسل المنطقي للمبتدئ أن يبدأ من برنامج جاهز أو من أسبوع المثال السابق، وينفذه كما هو مكتوب أسبوعين أو ثلاثة أثناء تعلمه الحركات، ثم يبدأ التعديلات الصغيرة: تكرار إضافي هنا، واستبدال تمرين هناك، حتى تصبح الخطة المكتوبة في الصفحة خطته فعلًا لا اسمًا. والانتقال من تنفيذ خطة شخص آخر إلى تعديل خطة خاصة بك هو الإنجاز الحقيقي في سنة التدريب الأولى، ولا يحتاج إلى أكثر من المعدات والخطة اللتين تملكهما بالفعل: يكفي أن تكون مستعدًا لتغيير رقم حقيقي واحد كل أسبوع، وأن تواظب على الحضور في الأيام المحددة في الصفحة.",
          },
        },
        {
          kind: "p",
          text: {
            en: "As for the timeline, here it is without embellishment. Strength improves first. The first two to four weeks of a new plan consist largely of the nervous system learning the task, which is why weights that felt heavy soon feel manageable. Visible change in shape takes months; for most consistent beginners, a difference you can see in a photograph is typically a project of a quarter of a year, not a fortnight. The plan cannot promise a shorter horizon or hurry it along. What it can do is make the weeks between now and then readable, so that you can look back at numbers that went up.",
            ar: "وأما الخط الزمني فهذا دون تجميل. تتحسن القوة أولًا؛ فالأسبوعين إلى الأربعة الأولى من خطة جديدة يقضي فيها الجهاز العصبي معظم الوقت في تعلم الأداء، ولهذا سرعان ما تصبح الأوزان التي كانت ثقيلة قابلة للإدارة. أما التغير المرئي في شكل الجسم فيحتاج إلى شهور؛ فالفرق الذي يظهر في الصور يكون لأغلب المبتدئين المواظبين مشروعًا يستغرق ربع سنة عادةً، لا أسبوعين. ولا تستطيع الخطة أن توعدك بمدة أقصر ولا أن تستعجل هذه الآفاق؛ كل ما في وسعها أن يجعل الأسابيع بين الآن وحينئذ واضحة، بحيث تنظر إلى الوراء فترى أرقامًا ارتفعت.",
          },
        },
      ],
    },
  ],
  faqs: [
    {
      q: {
        en: "Is the workout planner free to use?",
        ar: "هل مخطط التمارين مجاني؟",
      },
      a: {
        en: "Yes. Building, editing and totaling plans is free and needs no account: search the 868-exercise library, add days, and set your sets and reps. The limits only concern account features: free accounts save one plan of three days, premium accounts ten plans of six days, and pro or coaching accounts fifty plans of eight days. Exporting a plan as a JSON file is also a premium feature and above.",
        ar: "نعم. بناء الخطط وتحريرها وحساب إجمالياتها مجاني ولا يحتاج إلى حساب: ابحث في مكتبة التمارين (868 تمرينًا)، وأضف أيامًا، وحدد مجموعاتك وتكراراتك. أما الحدود فتخص ميزات الحساب: يحفظ الحساب المجاني خطة واحدة من ثلاثة أيام، ويحفظ حساب بريميوم عشر خطط من ستة أيام، ويحفظ حساب برو والتدريب الأونلاين خمسين خطة من ثمانية أيام؛ وتصدير الخطة بصيغة JSON أيضًا ميزة تبدأ من باقة بريميوم فصاعدًا.",
      },
    },
    {
      q: {
        en: "How many days a week should a beginner plan?",
        ar: "كم يومًا في الأسبوع ينبغي أن يخطط مبتدئ؟",
      },
      a: {
        en: "Two to three full-body days, or three push/pull/legs days. Both give every major muscle about two sessions a week, which is the frequency that general training guidance supports, while keeping each session short enough to recover from. Six-day versions of the splits belong to intermediate and advanced lifters whose sleep and food can support them.",
        ar: "يومان إلى ثلاثة أيام على تقسيم الجسم بالكامل، أو ثلاثة أيام على تقسيم الدفع/السحب/الأرجل. كلا الخيارين يدرب كل عضلة رئيسية نحو جلستين أسبوعيًا، وهو التكرار الذي تدعمه التوصيات العامة للتدريب، مع إبقاء كل جلسة قصيرة بما يسمح بالتعافي منها. أما التقسيمات المؤداة على ستة أيام فمناسبة للمتوسطين والمتقدمين ممن يوفر نومهم وطعامهم ما يحتاجون إليه.",
      },
    },
    {
      q: {
        en: "How many sets per muscle group per week are enough?",
        ar: "كم مجموعة لكل مجموعة عضلية في الأسبوع كافية؟",
      },
      a: {
        en: "The practical range most training literature settles on is ten to twenty hard sets per muscle per week. Beginners do well near the bottom of that range. Maintenance takes less volume than building: in one trial, young adults who had trained for sixteen weeks kept the muscle they had gained when they cut their weekly volume to a third, and even to a ninth, of what they had been doing. The older adults in the same trial did not keep their gains on those reduced doses and needed a higher weekly dose, so past middle age it is wiser not to cut volume as far. Beyond twenty sets, recovery rather than stimulus usually becomes the bottleneck for most people. The planner's per-day set totals let you see where each muscle's week really sits.",
        ar: "النطاق العملي الذي تستقر عنده أغلب أدبيات التدريب هو عشر إلى عشرين مجموعة شاقة لكل عضلة أسبوعيًا. يكفي المبتدئون بقرب الحد الأدنى من هذا النطاق. أما الحفاظ على العضلات فيحتاج حجمًا أقل من بنائها: ففي إحدى التجارب، حافظ الشباب الذين تدرّبوا ستة عشر أسبوعًا على العضل الذي كسبوه حين خفّضوا حجمهم الأسبوعي إلى ثلث ما كانوا يفعلون، بل وإلى تُسعه. أما كبار السن في التجربة نفسها فلم يحتفظوا بمكاسبهم بتلك الجرعات المخفّضة واحتاجوا جرعة أسبوعية أعلى، فمن تجاوز منتصف العمر يُستحب ألا يخفّض حجمه بالقدر نفسه. وما تجاوز العشرين مجموعة يصبح العائق عند أغلب الناس هو الاستشفاء لا التنبيه. وإجماليات المجموعات لكل يوم في المخطط تريك أين يقع أسبوع كل عضلة بالضبط.",
      },
    },
    {
      q: {
        en: "What does 3×8-12 mean, and can I change it?",
        ar: "ماذا تعني 3×8-12، وهل يمكنني تغييرها؟",
      },
      a: {
        en: "It means three sets of eight to twelve repetitions, and it is the neutral starting point every exercise is given when it is added. It is meant to be edited, not followed as an order. Sets and reps can be edited directly on every row of every day; the library documents form and safety and does not prescribe doses. The numbers are yours.",
        ar: "تعني ثلاث مجموعات من ثمانية إلى اثني عشر تكرارًا، وهي نقطة البداية المحايدة التي يُضاف عليها كل تمرين جديد. والمقصود أن تعدلها لا أن تلتزم بها كما هي. ويمكنك تحرير المجموعات والتكرارات مباشرة في كل صف من صفوف كل يوم؛ فالمكتبة توثق طريقة الأداء والسلامة، ولا تفرض أي جرعات. والأرقام قرارك.",
      },
    },
    {
      q: {
        en: "What is the difference between this and the AI workout planner?",
        ar: "ما الفرق بين هذا ومخطط التمارين بالذكاء الاصطناعي؟",
      },
      a: {
        en: "This planner is manual and free: you assemble the week yourself from the 868-exercise library, so you understand every line. The AI workout planner generates a complete weekly split from your goal, level, days and equipment in seconds. It is a subscriber feature for when you want a considered draft to edit instead of a blank page. Both end in an editable day-by-day plan; the AI version arrives already filled in.",
        ar: "هذا المخطط يدوي ومجاني: تجمع الأسبوع بنفسك من مكتبة التمارين (868 تمرينًا)، فتفهم كل سطر فيه. أما مخطط التمارين بالذكاء الاصطناعي فيولّد تقسيمًا أسبوعيًا كاملًا من هدفك ومستواك وأيامك ومعداتك في ثوانٍ، وهو ميزة للمشتركين حين تريد مسودة مدروسة تعدلها بدل صفحة فارغة. وينتهي كلاهما إلى خطة يومًا بعد يوم قابلة للتعديل، إلا أن نسخة الذكاء الاصطناعي تصل وقد مُلئت مسبقًا.",
      },
    },
    {
      q: {
        en: "Do I log my sessions here too?",
        ar: "هل أسجل جلساتي هنا أيضًا؟",
      },
      a: {
        en: "No. Planning and logging are separate pages by design. This page holds the plan, meaning what each day is meant to include. The workout tracker holds the log, meaning what each set really was on the day you trained. Keeping them apart keeps both accurate: the plan records your intent, the tracker records what happened, and progress shows in the difference between the two.",
        ar: "لا. التخطيط والتسجيل صفحتان منفصلتان بحكم التصميم. هذه الصفحة للخطة، أي ما تقصد تدريبه في كل يوم. ومتتبع التمارين للسجل، أي ما كانت عليه كل مجموعة فعلًا في يوم التدريب. وفصل الصفحتين يحفظ دقة كلتيهما: الخطة تسجل القصد، والمتتبع يسجل الواقع، ويظهر التقدم في الفرق بينهما.",
      },
    },
    {
      q: {
        en: "Can I start from a ready-made program instead?",
        ar: "هل يمكنني البدء من برنامج جاهز بدلًا؟",
      },
      a: {
        en: "Yes. The ready-made programs page holds complete structured weeks built around goals and levels, and one click loads a whole program into your planner draft as a starting point, which you then edit to fit your equipment and schedule. Turning someone else's sound plan into your own is how most people should start. Designing a plan from a blank page is the advanced version.",
        ar: "نعم. تحتوي صفحة البرامج الجاهزة على أسابيع كاملة منظمة مبنية حول الأهداف والمستويات، وتحمّل نقرة واحدة برنامجًا كاملًا إلى مسودة مخططك نقطة انطلاق، ثم تعدله ليناسب معداتك وجدولك. وتحويل خطة سليمة وضعها شخص آخر إلى خطة خاصة بك هو الطريقة التي ينبغي أن يبدأ بها أغلب الناس، أما تصميم الخطة من صفحة فارغة فهو مستوى المتقدمين.",
      },
    },
    {
      q: {
        en: "How do I add an exercise from the library?",
        ar: "كيف أضيف تمرينًا من المكتبة؟",
      },
      a: {
        en: "Three routes lead to the same draft. The add-to-plan button on any exercise card in the library brings the exercise here through a link used once. The search inside each day card finds any of the 868 exercises by name, in Arabic or English. And the programs page loads whole days at once. Every exercise you add is given the same editable starting point of 3×8-12.",
        ar: "ثلاثة طرق تؤدي إلى المسودة نفسها. زر «أضِف إلى خطة التمرين» على أي بطاقة تمرين في المكتبة ينقل التمرين إلى هنا عبر رابط يُستخدم مرة واحدة. والبحث داخل بطاقة كل يوم يجد أيًّا من تمارين المكتبة (868 تمرينًا) بالاسم، بالعربية أو الإنجليزية. وتحمّل صفحة البرامج أيامًا كاملة دفعة واحدة. ويُضاف كل تمرين عند نقطة البداية نفسها القابلة للتعديل 3×8-12.",
      },
    },
    {
      q: {
        en: "How many exercises should one day have?",
        ar: "كم تمرينًا ينبغي أن يحمل يوم واحد؟",
      },
      a: {
        en: "For most splits the working range is four to six exercises: one main compound, one or two supporting compounds, and one to three isolation movements, which adds up to roughly twelve to eighteen sets for the day. With fewer than three exercises a day feels like a warm-up. Past six or seven, the usual result is fatigue that will be felt by the muscles you plan to train tomorrow.",
        ar: "النطاق العملي لأغلب التقسيمات من أربعة إلى ستة تمارين: تمرين مركب رئيسي، وتمرين مركب مساند أو اثنان، ومن حركة إلى ثلاث حركات عزل، بمجموع نحو اثنتي عشرة إلى ثماني عشرة مجموعة في اليوم. وأقل من ثلاثة تمارين يجعل اليوم أشبه بإحماء. وما تجاوز ستة أو سبعة يؤدي عادةً إلى تعب ستدفعه ثمنه العضلات التي تنوي تدريبها غدًا.",
      },
    },
    {
      q: {
        en: "How long until I see results?",
        ar: "كم من الوقت قبل أن أرى نتائج؟",
      },
      a: {
        en: "Strength comes first. Within two to four weeks the same weights feel more manageable, mostly because the nervous system is learning the task. Changes in shape take months; for a consistent beginner, a difference visible in a photograph is typically a quarter-year project. The plan's job is to make those weeks readable, so that the verdict comes from the numbers and not from the mirror on a tired morning.",
        ar: "القوة أولًا. خلال أسبوعين إلى أربعة تصبح الأوزان نفسها أسهل تعاملًا، وذلك في معظمه لأن الجهاز العصبي يتعلم الأداء. أما تغير شكل الجسم فيحتاج إلى شهور؛ فالفرق الذي يظهر في الصورة يكون لمبتدئ مواظب مشروعًا يستغرق ربع سنة عادةً. ومهمة الخطة أن تجعل تلك الأسابيع واضحة، ليكون الحكم للأرقام لا للمرآة في صباح تشعر فيه بالتعب.",
      },
    },
    {
      q: {
        en: "Can I export or share my plan?",
        ar: "هل يمكنني تصدير خطتي أو مشاركتها؟",
      },
      a: {
        en: "Sharing is free: the share buttons on the page publish the planner with your plan's public link. Exporting the plan as a JSON file, which is machine-readable for use in your own tools, is a premium feature and above. Planning itself has never been behind a paywall and is not now.",
        ar: "المشاركة مجانية: تنشر أزرار المشاركة في الصفحة المخطط عبر رابط عام لخطتك. أما تصدير الخطة بصيغة JSON، وهي صيغة تقرأها الأجهزة لتستخدمها في أدواتك، فهو ميزة تبدأ من باقة بريميوم فصاعدًا. ولم يكن التخطيط نفسه خلف جدار دفع في أي وقت، وليس كذلك الآن.",
      },
    },
    {
      q: {
        en: "What about cardio — does the plan include it?",
        ar: "وماذا عن الكارديو — هل تتضمنه الخطة؟",
      },
      a: {
        en: "This planner is designed for strength training. Cardio is scheduled around it rather than inside it. The working pattern for fat-loss goals is two to three easy cardio sessions of twenty to forty minutes, on non-lifting days or after lifting, kept easy enough to recover from. The planner's day cards accept any name you give a day, including a cardio day, so the whole shape of the week can be kept on one page.",
        ar: "صُمم هذا المخطط لتدريب القوة، ويُجدول الكارديو حوله لا داخله. والنمط العملي لأهداف خسارة الدهون جلستان إلى ثلاث جلسات كارديو خفيفة مدة كل منها من عشرين إلى أربعين دقيقة، في أيام لا ترفع فيها الأثقال أو بعد الرفع، وبشدة خفيفة تسمح بالتعافي منها. وتقبل بطاقات الأيام في المخطط أي اسم تختاره لليوم، بما في ذلك يوم كارديو، فيمكن إبقاء شكل الأسبوع كاملًا على صفحة واحدة.",
      },
    },
  ],
};
