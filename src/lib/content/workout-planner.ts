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
    en: "A workout is an event; a plan is the reason the event works. This planner gives you the structure side of training: build your week day by day, search the 868-exercise library for the movements you will actually perform, set sets and reps per exercise, and see the per-day and weekly totals build as you go — no spreadsheet or PDF template built on someone else's anatomy. Below the tool is the complete method around it: how to pick a split that fits your real schedule, how to read and write the sets-reps prescription, how progression actually drives results, a fully worked example week you can copy, how to choose exercises when the library offers 868 of them, and the honest answers to the questions every planner asks sooner or later.",
    ar: "التمرين حدثٌ؛ والخطة هي سبب نجاح الحدث. يمنحك هذا المخطط جانب البنية في التدريب: ابنِ أسبوعك يومًا بيوم، وابحث في مكتبة الـ868 تمرينًا عن الحركات التي ستؤديها فعلًا، وحدد المجموعات والتكرارات لكل تمرين، وشاهد إجماليات اليوم والأسبوع تتجمع أمامك — بلا جداول بيانات أو قوالب جاهزة مصممة على تشريح شخص آخر. وتحت الأداة المنهجُ الكامل حولها: كيف تختار تقسيمًا يناسب جدولك الحقيقي، وكيف تقرأ وصفة المجموعات والتكرارات وتكتبها، وكيف يقود التدرجُ التقدمَ فعلًا، ومثال أسبوع كامل يمكنك نسخه، وكيف تختار التمارين حين تعرض المكتبة 868 منها، وإجابات صادقة عن الأسئلة التي يطرحها كل مخطط عاجلًا أم آجلًا.",
  },
  // ORGANIC-GROWTH-P1-A pattern (09-§3.1): the mother question of the
  // training-planning surface, answered in 40-60 words.
  geo: {
    q: {
      en: "How do I create my own workout plan?",
      ar: "كيف أضع خطة تمارين بنفسي؟",
    },
    a: {
      en: "Pick a weekly split your schedule can hold (three to six days), give every major muscle two sessions and roughly 10-20 hard sets a week, and start every exercise at a moderate 3×8-12 you fully control. Build it day by day in the planner below — then add one rep, or a small jump in weight, most weeks you repeat the plan.",
      ar: "اختر تقسيمًا أسبوعيًا يستطيع جدولك استيعابه (ثلاثة إلى ستة أيام)، وامنح كل عضلة رئيسية جلستين ونحو 10-20 مجموعة شاقة في الأسبوع، وابدأ كل تمرين عند 3×8-12 معتدلة تتحكم فيها كليًا. ابنِ الخطة يومًا بيوم في المخطط أدناه — ثم أضف تكرارًا أو زيادة صغيرة في الوزن في معظم الأسابيع التي تكرر فيها الخطة.",
    },
    sources: {
      en: "Sources: Alkemos 868-exercise library · ACSM guidance of 2-3 weekly sessions per muscle · 10-20 weekly sets per muscle (training-science consensus).",
      ar: "المصادر: مكتبة التمارين (868) في هذا الموقع · توصيات الطب الرياضي بجلستين إلى ثلاث أسبوعيًا لكل عضلة · 10-20 مجموعة أسبوعية لكل عضلة (إجماع علم التدريب).",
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
            en: "Walk into most gyms and you will see instinct in action: the same chest exercises as last week, in the same order, at the same weight, with a rest length decided by how interesting the conversation is. It is not laziness — it is decision fatigue. Every choice made mid-workout is made by a tired brain that prefers the familiar. Training research keeps landing on the same finding from different directions: results track the program people actually follow, and people actually follow the program that is written down before they arrive.",
            ar: "ادخل أغلب الصالات وسترى الغريزة في العمل: تمارين الصدر نفسها كالأسبوع الماضي، بالترتيب نفسه، بالوزن نفسه، وبفترة راحة يحددها مدى إمتاع الحديث الدائر. ليس هذا كسلًا — بل إجهاد قرار. كل اختيار يُتخذ في منتصف التمرين يتخذه دماغ متعب يفضل المألوف. وأبحاث التدريب تتوصل إلى النتيجة نفسها من اتجاهات مختلفة: النتائج تتبع البرنامج الذي يتبعه الناس فعلًا، والناس يتبعون فعلًا البرنامج المكتوب قبل وصولهم.",
          },
        },
        {
          kind: "p",
          text: {
            en: "A written plan buys three measurable things. Balance — the page shows chest at four exercises and hamstrings at zero, and you can fix it before it becomes a posture problem. Progression — a number from last week is the only honest judge of whether this week should be heavier, and only a written number survives until next week. Recovery — spreading hard work across the week, instead of stacking it into the two days you felt motivated, is what lets muscles adapt instead of just ache. The planner below is where those three things become concrete: day cards, per-exercise prescriptions, live totals.",
            ar: "الخطة المكتوبة تشتري لك ثلاثة أمور قابلة للقياس. التوازن — فالصفحة تُظهر الصدر عند أربعة تمارين والمأبضين عند صفر، ويمكنك إصلاح ذلك قبل أن يصبح مشكلة قوام. والتدرج — رقم الأسبوع الماضي هو القاضي الوحيد الصادق على ما إذا كان ينبغي لهذا الأسبوع أن يكون أثقل، ورقم مكتوب وحده يبقى إلى الأسبوع القادم. والاستشفاء — توزيع العمل الشاق عبر الأسبوع، بدل تكديسه في اليومين اللذين شعرت فيهما بالحماس، هو ما يسمح للعضلات بالتكيف بدل مجرد الألم. المخطط أدناه هو المكان الذي تصبح فيه الأمور الثلاثة ملموسة: بطاقات أيام، ووصفات لكل تمرين، وإجماليات حية.",
          },
        },
        {
          kind: "p",
          text: {
            en: "One boundary worth stating plainly: a plan does not replace effort, and it does not negotiate with consistency. A mediocre program followed for six months beats a perfect program followed for eleven days, then replaced, then restarted — the documented pattern behind most stalled gym years. The planner's job is to make the six months administratively easy: the plan persists as you build it, the totals update as you edit, and next week's version is a copy with one number changed, not a fresh decision.",
            ar: "حدٌّ يستحق الذكر بوضوح: الخطة لا تحل محل الجهد ولا تساوم على المواظبة. برنامج متوسط اتُّبع ستة أشهر يتفوق على برنامج مثالي اتبع أحد عشر يومًا ثم استُبدل ثم أُعيد تشغيله — النمط الموثق وراء أغلب سنوات الصالات المتعثرة. ومهمة المخطط جعلُ الأشهر الستة سهلة إداريًا: الخطة تُحفظ أثناء بنائها، والإجماليات تتحدث أثناء التحرير، ونسخة الأسبوع القادم هي النسخة نفسها برقم واحد معدل، لا قرار جديد من الصفر.",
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
            en: "The mechanics are deliberately plain. You start with one day card and add more as your week grows — the new-day button names them on the push/pull/legs rhythm (Day 1 Push, Day 2 Pull, Day 3 Legs, then a second lap, then Rest) because that is the split most searchers are building, and every name is editable anyway. Inside a day, search the 868-exercise library by the exercise name you know — in Arabic or English — and add the movements you have equipment for. Each item lands at a neutral 3×8-12: three sets of eight to twelve repetitions, a starting point you are meant to change, not a prescription handed down by the library.",
            ar: "الآليات بسيطة عمدًا. تبدأ ببطاقة يوم واحدة وتضيف أخرى مع نمو أسبوعك — وزر اليوم الجديد يسميها على إيقاع الدفع/السحب/الأرجل (اليوم 1 دفع، اليوم 2 سحب، اليوم 3 أرجل، ثم لفة ثانية، ثم راحة) لأنه التقسيم الذي يبنيه أغلب الباحثين، وكل اسم قابل للتحرير على أي حال. وداخل اليوم، ابحث في مكتبة الـ868 تمرينًا بالاسم الذي تعرفه — بالعربية أو الإنجليزية — وأضف الحركات التي تملك معدتها. يستقر كل بند عند 3×8-12 محايدة: ثلاث مجموعات من ثمانية إلى اثني عشر تكرارًا، نقطة بداية يُنتظر منك تغييرها لا وصفة تفرضها المكتبة.",
          },
        },
        {
          kind: "p",
          text: {
            en: "Sets and reps are edited inline on every row — the member owns the prescription entirely, which is the honest design: the exercise library documents proper form and safety, not dosing. The day card totals exercises and sets as you build, and the black totals panel adds the week together so a 22-set Tuesday is visible before it happens. The plan saves itself as you work (your draft survives a closed tab), and a logged-in save stores named plans in your profile next to your meal plans — free accounts keep a three-day plan with one saved copy, premium six days and ten saved plans, and pro or coaching accounts eight days and fifty saved plans. Exporting a plan as a JSON file is a premium-and-above convenience; the planning itself — searching, building, totals — costs nothing and needs no account.",
            ar: "المجموعات والتكرارات تُحرر مباشرة على كل صف — فالعضو يملك الوصفة كليًا، وهذا تصميم صادق: مكتبة التمارين توثّق الأداء الصحيح والسلامة لا الجرعات. وتجمع بطاقة اليوم التمارين والمجموعات أثناء البناء، ولوحة الإجماليات السوداء تجمع الأسبوع معًا، فيصبح ثلاثاء من 22 مجموعة منظورًا قبل حدوثه. وتحفظ الخطة نفسها أثناء عملك (مسودتك تنجو من تبويب مغلق)، والحفظ بعد تسجيل الدخول يخزن خططًا مسماة في ملفك بجانب خطط وجباتك — فالحساب المجاني يحتفظ بخطة ثلاثية الأيام بنسخة محفوظة واحدة، وبريميوم بستة أيام وعشر خطط، وبرو والتدريب الأونلاين بثمانية أيام وخمسين خطة. وتصدير الخطة ملف JSON يسيرٌ لبريميوم فأعلى؛ أما التخطيط نفسه — البحث والبناء والإجماليات — فلا يكلف شيئًا ولا يحتاج حسابًا.",
          },
        },
        {
          kind: "p",
          text: {
            en: "Two doors into the same plan are worth knowing. From the exercise library, the add-to-plan button on any exercise card drops that exercise into this planner through a one-shot link — you land with the exercise already sitting in your first day. From the ready-made programs hub, one press loads a whole structured week into the draft for you to edit down to your equipment. Either door ends in the same place: a day-by-day plan you understand, because you assembled or at least inspected every line of it.",
            ar: "بابان إلى الخطة نفسها يستحقان المعرفة. من مكتبة التمارين، زر «أضِف إلى خطة التمرين» على أي بطاقة تمرين يُسقط ذلك التمرين إلى هذا المخطط عبر رابط أحادي — تصل والتمرين جالس فعلًا في يومك الأول. ومن مركز البرامج الجاهزة، ضغطة واحدة تحمل أسبوعًا كاملًا مهيكلًا إلى المسودة لتحرره على قدر معدتك. وكلا البابين ينتهي عند المكان نفسه: خطة يومًا-بيوم تفهمها، لأنك جمعت كل سطر فيها أو راجعته على الأقل.",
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
            en: "The split — how you slice the body across the week — is the first structural decision, and the honest selector is your available days, not your ambition. The planner's day presets follow the push/pull/legs rhythm because it is the most searched and the most teachable: push (chest, shoulders, triceps), pull (back, biceps), legs (quads, hamstrings, glutes, calves). Run it once through the week on three days for the classic beginner frequency, or twice through on six days for the volume-hungry intermediate — the presets cycle Push, Pull, Legs, Push, Pull, Legs, Rest precisely so a six-day week falls out of the box.",
            ar: "التقسيم — كيف تقطع الجسم عبر الأسبوع — أول قرار بنيوي، والمحدد الصادق هو أيامك المتاحة لا طموحك. وتسميات أيام المخطط تتبع إيقاع الدفع/السحب/الأرجل لأنه الأكثر بحثًا والأسهل شرحًا: الدفع (صدر، أكتاف، ثلاثية الرؤوس)، والسحب (ظهر، ذات الرأسين)، والأرجل (الفخذ الأمامية، والمأبضان، والمقعدة، والسمانة). شغّله مرة عبر الأسبوع في ثلاثة أيام للتردد الكلاسيكي للمبتدئين، أو مرتين في ستة أيام للمتوسط الجائع للحجم — التسميات تدور دفعًا فسحبًا فأرجلًا ثم تكرارًا ثم راحة، على وجه التعيين ليكون أسبوع الستة أيام جاهزًا بلا أي تعديل.",
          },
        },
        {
          kind: "p",
          text: {
            en: "Three established alternatives cover the rest of the calendar. Upper/lower — two days, upper body then lower body, repeated — runs a four-day week at an every-muscle-twice frequency, and is the pragmatic favorite of people who train Monday, Tuesday, Thursday, Friday. Full-body — every major muscle every session, two or three sessions a week — is the strongest evidence-backed option for beginners and for anyone whose week is two or three days: high frequency per muscle, low total time, and each session small enough to recover from. Whatever the container, the physiology target is the same: each major muscle trained about twice a week, with at least a day of gap between hard sessions for the same muscle.",
            ar: "ثلاثة بدائل راسخة تغطي بقية التقويم. أعلى/أسفل — يومان، الجزء العلوي ثم السفلي، بتكرار — يشغل أسبوعًا رباعيًا بتردد مرتين لكل عضلة، وهو المفضل العملي لمن يتدرب الاثنين والثلاثاء والخميس والجمعة. والجسم كامل — كل عضلة رئيسية في كل جلسة، جلستان أو ثلاث أسبوعيًا — أقوى الخيارات المدعومة بالأدلة للمبتدئين ولمن أسبوعه يومان أو ثلاثة: تردد عالٍ لكل عضلة، وزمن كلي قليل، وكل جلسة صغيرة بما يكفي للتعافي منها. أيًّا كان الوعاء، فالهدف الفسيولوجي واحد: كل عضلة رئيسية نحو مرتين أسبوعيًا، بفاصل يوم على الأقل بين جلستين شاقتين للعضلة نفسها.",
          },
        },
        {
          kind: "table",
          table: {
            caption: {
              en: "The four working splits and who each one honestly fits",
              ar: "التقسيمات الأربعة العاملة ومن يناسبه كلٌّ منها بصدق",
            },
            columns: [
              { en: "Split", ar: "التقسيم" },
              { en: "Days / week", ar: "أيام / أسبوع" },
              { en: "Muscle frequency", ar: "تردد العضلة" },
              { en: "Honestly fits", ar: "يناسب بصدق" },
            ],
            rows: [
              { en: ["Push / Pull / Legs", "3 or 6", "1-2×", "The searcher default; scales from beginner to advanced"], ar: ["دفع / سحب / أرجل", "3 أو 6", "1-2×", "الافتراضي الأشهر؛ يتدرج من المبتدئ إلى المتقدم"] },
              { en: ["Upper / Lower", "4", "2×", "The Mon-Tue-Thu-Fri weekday crowd"], ar: ["أعلى / أسفل", "4", "2×", "جمهور أيام الأسبوع الاثنين-الثلاثاء-الخميس-الجمعة"] },
              { en: ["Full body", "2-3", "2-3×", "Beginners and short weeks"], ar: ["جسم كامل", "2-3", "2-3×", "المبتدئون والأسابيع القصيرة"] },
              { en: ["Custom / hybrid", "3-5", "varies", "Athletes with one sport day, machine-limited home gyms"], ar: ["مخصص / هجين", "3-5", "متغاير", "رياضيون بيوم رياضي واحد، أو صالات منزلية بمعدات محدودة"] },
            ],
          },
        },
        {
          kind: "p",
          text: {
            en: "A note on the seventh day: the presets end at Rest, and rest is a training day — muscle is built between sessions, not during them. A rest day on the plan is not an empty card; it is the line that keeps the other six from eroding into soreness and skipped sessions. Plan it the way you plan training: a walk, easy stretching, or nothing, written down so the week has a shape.",
            ar: "كلمة عن اليوم السابع: تنتهي التسميات عند الراحة، والراحة يوم تدريبي — فالعضلة تُبنى بين الجلسات لا خلالها. ويوم الراحة في الخطة ليس بطاقة فارغة؛ إنه السطر الذي يحمي الأيام الستة الأخرى من التآكل إلى ألم وجلسات متخطاة. خططه كما تخطط التدريب: مشي، أو إطالات خفيفة، أو لا شيء، مكتوبًا ليكون للأسبوع شكل.",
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
            en: "Every row in the planner is one prescription: sets × reps at a load. Three sets of eight — the planner's 3×8-12 — means you perform the movement eight to twelve times, rest, and repeat the effort twice more. The rep band is the part that carries the training effect's flavor: very low rep ranges (one to five, heavy) emphasize strength and the nervous system's ability to express it; middle ranges (six to twelve) are the general building zone where most muscle gain across most people happens; high ranges (twelve and beyond) build endurance of the muscle and connective tissue, and are where beginners should meet most movements first, because light loads teach positions cheaply.",
            ar: "كل صف في المخطط وصفة واحدة: مجموعات × تكرارات عند حمل. ثلاث مجموعات من ثمانية — 3×8-12 في المخطط — تعني أداء الحركة ثماني إلى اثنتي عشرة مرة، ثم راحة، ثم تكرار الجهد مرتين أُخريين. نطاق التكرارات هو الجزء الحامل لنكهة الأثر التدريبي: النطاقات المنخفضة جدًا (واحد إلى خمسة، ثقيلة) تُبرز القوة وقدرة الجهاز العصبي على إظهارها؛ والوسطى (ستة إلى اثنتي عشرة) منطقة البناء العامة حيث يقع أغلب مكسب العضلة لدى أغلب الناس؛ والعالية (اثنا عشر فما فوق) تبني تحمل العضلة والنسيج الضام، وهي حيث ينبغي أن يلتقي المبتدئون بأغلب الحركات أولًا، لأن الأحمال الخفيفة تعلم الأوضاع بكلفة زهيدة.",
          },
        },
        {
          kind: "p",
          text: {
            en: "Load is read through control, not through a percentage table. The working rule: a load is right when the last planned repetition is completed with acceptable form — and would fail, or degrade visibly, one or two repetitions beyond. Inside the 8-12 band, choosing the weight so that twelve is a genuine struggle makes the whole band honest; sailing to twelve and feeling nothing means the load has become a warm-up. This is why the planner never guesses weights for you: only you, in the room, can feel where the third-to-last rep sits on the control spectrum, and the sets × reps you write is a commitment the load must then honor.",
            ar: "يُقرأ الحمل عبر التحكم لا عبر جدول نسب. والقاعدة العاملة: الحمل صحيح حين يُؤدى آخر تكرار مخطط بشكل مقبول — ويفشل أو يتدهور مرئيًا عند تكرار أو اثنين بعده. وداخل نطاق 8-12، اختيارُ وزن تجعل الثانية عشرة عنده نضالًا حقيقيًا يجعل النطاق كله صادقًا؛ أما الإبحار إلى الثانية عشرة بلا إحساس فيعني أن الحمل صار تدفئة. لهذا لا يخمن المخطط الأوزان عنك أبدًا: أنت وحدك، في القاعة، من يستطيع الإحساس بموقع التكرار الثالث من الأخير على طيف التحكم، والمجموعات × التكرارات التي تكتبها التزامٌ يجب أن يكرمه الحمل بعد ذلك.",
          },
        },
        {
          kind: "p",
          text: {
            en: "Set counts and rest complete the prescription. Ten to twenty hard sets per muscle per week is the practical consensus range — a beginner is healthy near the bottom of it, and beyond twenty sets recovery, not stimulus, becomes the bottleneck for most people. Rest between sets is dose-dependent: roughly two to three minutes around heavy compound work (the load needs its nervous-system budget back), sixty to ninety seconds around lighter isolation work. The planner's per-day set totals exist so you can see when a day is drifting from productive to just long — a day card past twenty-odd total sets is usually a day carrying fatigue home instead of adaptation.",
            ar: "عدد المجموعات والراحة يكملان الوصفة. عشر إلى عشرين مجموعة شاقة لكل عضلة أسبوعيًا هو نطاق الإجماع العملي — المبتدئ معافى قرب حده الأدنى، وما بعد العشرين تصبح عقبة الاستشفاء لا التنبيه هي عنق الزجاجة لأغلب الناس. والراحة بين المجموعات تعتمد على الجرعة: نحو دقيقتين إلى ثلاث حول العمل المركّب الثقيل (الحمل يحتاج ميزانية جهازه العصبي مستردة)، وستون إلى تسعين ثانية حول عمل العزل الأخف. وإجماليات المجموعات لكل يوم في المخطط موجودة لترى اليوم ينزلق من مُنتِج إلى مجرد طويل — فبطاقة يوم تتجاوز نحو عشرين مجموعة غالبًا يومٌ يحمل الإجهاد إلى البيت بدل التكيف.",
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
            en: "A muscle adapts to what it is asked to do, and it is only asked to do more when the ask grows. That is progressive overload, and it is the mechanism — everything else in this page (splits, rep bands, exercise selection) is scaffolding around it. The planner's per-exercise sets × reps exists to be beaten: the same prescription, next week, with one more repetition, or the same repetitions with a slightly heavier load, is a different request and gets a different adaptation. Without the written number there is no overload — there is only the feeling of effort, which the body happily discounts.",
            ar: "العضلة تتكيف مع ما تُطلب فعله، ولا تُطلب أكثر إلا حين يكبر الطلب. هذا هو الحمل التدرجي، وهو الآلية — كل ما عدا ذلك في هذه الصفحة (التقسيمات ونطاقات التكرارات واختيار التمارين) سقالةٌ حوله. والمجموعات × التكرارات لكل تمرين في المخطط موجودة لكي تُهزم: الوصفة نفسها، الأسبوع القادم، بتكرار واحد زائد، أو التكرارات نفسها بحمل أثقل قليلًا، طلبٌ مختلف يستجيب بتكيف مختلف. من دون الرقم المكتوب لا يوجد تدرج — يوجد شعورُ الجهد فقط، والجسم يخصمه بسخاء.",
          },
        },
        {
          kind: "p",
          text: {
            en: "The workable form for most lifters is double progression. Inside a rep band — say 8-12 — you add repetitions week over week until the top of the band is reached with control everywhere; then you raise the load by the smallest step your equipment allows (2.5 kg or the nearest equivalent on dumbbells, one small plate per side on a bar) and drop back to the bottom of the band. The log-keeping matters as much as the arithmetic: this is what the separate workout tracker surface is for — recording what each set actually was, so next week's plan is a fact-based edit rather than a guess.",
            ar: "الصورة القابلة للعمل لأغلب المتدربين هي التدرج المزدوج. داخل نطاق تكرارات — 8-12 مثلًا — تضيف تكرارات أسبوعًا فوق أسبوع حتى تبلغ قمة النطاق بتحكم تام في كل المواضع؛ ثم ترفع الحمل أصغر خطوة تسمح بها معداتك (2.5 كجم أو أقرب ما يعادلها بالدمبل، وطبق صغير واحد لكل جانب بالبار) وتهبط إلى قاع النطاق. وحفظ السجل يهم بقدر الحساب نفسه: هذا ما وُجد له سطح متتبع التمارين المنفصل — تسجيل ما كانت كل مجموعة فعلًا، فتصبح خطة الأسبوع القادم تحريرًا مبنيًا على وقائع لا تخمينًا.",
          },
        },
        {
          kind: "p",
          text: {
            en: "Progress is not a straight line, and the plan should say so. A repetition added every week for months on end is a calendar fantasy; real progress runs in staircases — a run of weekly gains, a flat patch, then a jump after the flat patch was respected rather than forced. When a lift stalls for two or three honest weeks at the same numbers, the first tool is not heroics: repeat the week at slightly lighter loads (a deload — see the recovery section), or hold the load and rebuild volume through the band. Forcing loads upward through a stall is the fastest documented route to the two things lifters fear most: injury and burnout.",
            ar: "التقدم ليس خطًا مستقيمًا، والخطة يجب أن تقول ذلك. تكرارٌ مضاف كل أسبوع لشهور متوالية خيالٌ تقويمي؛ فالتقدم الحقيقي يسير على شكل درج: سلسلة مكاسب أسبوعية، ثم هضبة مسطحة، ثم قفزة بعد احترام الهضبة لا فرضها. وحين يتعثر رفعٌ أسبوعين أو ثلاثة بصدق عند الأرقام نفسها، فالأداة الأولى ليست البطولة: أعد الأسبوع بأحمال أخف قليلًا (تفريغ حمل — انظر قسم الاستشفاء)، أو ثبّت الحمل وأعد بناء الحجم عبر النطاق. أما فرض الأحمال صعودًا عبر الهضبة فهو أسرع طريق موثق إلى ما يخافه المتدربون أكثر: الإصابة والاحتراق.",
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
            en: "Below is one full three-day Push/Pull/Legs week at the volume a healthy beginner-to-early-intermediate can run — fifteen to seventeen sets per session, every major muscle touched twice across the week through the overlap of pressing in both push days of a six-day run. The numbers are the planner's own language: each line is one row in a day card. Copy it as written, or read it as a worked demonstration of the section above and swap movements from the library as your equipment dictates.",
            ar: "أدناه أسبوع كامل ثلاثي الأيام دفع/سحب/أرجل عند الحجم الذي يستطيع مبتدئ معافى إلى متوسط مبكر تشغيله — خمس عشرة إلى سبع عشرة مجموعة لكل جلسة، وكل عضلة رئيسية تُلمس مرتين عبر الأسبوع من تداخل الدفع في يومي الدفع عند تشغيل ستة أيام. والأرقام هي لغة المخطط نفسها: كل سطر صف واحد في بطاقة يوم. انسخه حرفيًا، أو اقرأه عرضًا مشروحًا للقسم أعلاه وبدّل الحركات من المكتبة كما تمليك معداتك.",
          },
        },
        {
          kind: "table",
          table: {
            caption: {
              en: "Day 1 — Push (16 sets)",
              ar: "اليوم 1 — دفع (16 مجموعة)",
            },
            columns: [
              { en: "Exercise", ar: "التمرين" },
              { en: "Sets × reps", ar: "مجموعات × تكرارات" },
              { en: "Role in the day", ar: "دوره في اليوم" },
            ],
            rows: [
              { en: ["Barbell bench press", "4 × 6-8", "Primary press, strength-flavored"], ar: ["ضغط الصدر بالبار", "4 × 6-8", "الضغط الرئيسي، بنكهة قوة"] },
              { en: ["Incline dumbbell press", "3 × 8-10", "Upper-chest volume"], ar: ["ضغط مائل بالدمبل", "3 × 8-10", "حجم الصدر العلوي"] },
              { en: ["Seated shoulder press", "3 × 8-12", "Vertical press"], ar: ["ضغط الأكتاف جالسًا", "3 × 8-12", "الضغط الرأسي"] },
              { en: ["Cable lateral raise", "3 × 12-15", "Side-delt isolation"], ar: ["رفرفة جانبية بالكيبل", "3 × 12-15", "عزل الدالية الجانبية"] },
              { en: ["Overhead triceps extension", "3 × 10-12", "Triceps finisher"], ar: ["تمديد الترايسبس فوق الرأس", "3 × 10-12", "خاتمة الترايسبس"] },
            ],
          },
        },
        {
          kind: "table",
          table: {
            caption: {
              en: "Day 2 — Pull (16 sets)",
              ar: "اليوم 2 — سحب (16 مجموعة)",
            },
            columns: [
              { en: "Exercise", ar: "التمرين" },
              { en: "Sets × reps", ar: "مجموعات × تكرارات" },
              { en: "Role in the day", ar: "دوره في اليوم" },
            ],
            rows: [
              { en: ["Lat pulldown (or pull-up)", "4 × 6-10", "Primary vertical pull"], ar: ["سحب أمامي بالكيبل (أو عقلة)", "4 × 6-10", "السحب الرأسي الرئيسي"] },
              { en: ["One-arm dumbbell row", "3 × 8-12", "Horizontal pull, per-side"], ar: ["تجديف بالدمبل بذراع واحدة", "3 × 8-12", "سحب أفقي، لكل جانب"] },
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
              en: "Day 3 — Legs (17 sets)",
              ar: "اليوم 3 — أرجل (17 مجموعة)",
            },
            columns: [
              { en: "Exercise", ar: "التمرين" },
              { en: "Sets × reps", ar: "مجموعات × تكرارات" },
              { en: "Role in the day", ar: "دوره في اليوم" },
            ],
            rows: [
              { en: ["Barbell squat", "4 × 5-8", "Primary, strength-flavored"], ar: ["سكوات بالبار", "4 × 5-8", "الرئيسي، بنكهة قوة"] },
              { en: ["Romanian deadlift", "3 × 8-10", "Hamstrings and glutes"], ar: ["رفعة رومانية", "3 × 8-10", "المأبضان والمقعدة"] },
              { en: ["Leg press", "3 × 10-12", "Quad volume, machine-safe"], ar: ["دفع الأرجل", "3 × 10-12", "حجم الفخذ الأمامية، آمن بالجهاز"] },
              { en: ["Leg curl", "3 × 10-12", "Hamstring isolation"], ar: ["ثني الأرجل", "3 × 10-12", "عزل المأبضين"] },
              { en: ["Standing calf raise", "3 × 12-15", "Calves, full stretch"], ar: ["رفعة السمانة وقوفًا", "3 × 12-15", "السمانة، بمد كامل"] },
              { en: ["Hanging knee raise", "2 × 10-15", "Core, end of session"], ar: ["رفع الركبتين تعليقًا", "2 × 10-15", "الجذع، آخر الجلسة"] },
            ],
          },
        },
        {
          kind: "p",
          text: {
            en: "Read the shape of those three days rather than the specific lines: one primary heavy compound at four sets of five to eight, one or two supporting compounds at three sets of eight to twelve, isolation filling the rest — and the pressing, pulling, and squatting families each carrying roughly ten to twenty weekly sets across the week. The same shape rebuilds the week on any equipment: swap the barbell bench for a machine chest press, the pull-up for a pulldown, the barbell squat for a goblet squat while the pattern survives intact. Build it once in the planner, then edit one number a week — that is the entire administrative overhead of getting bigger and stronger.",
            ar: "اقرأ شكل الأيام الثلاثة لا السطور المعينة: مركّب رئيسي ثقيل واحد عند أربع مجموعات من خمسة إلى ثمانية، ومركّب مساند أو اثنان عند ثلاث مجموعات من ثمانية إلى اثنتي عشرة، والعزل يملأ الباقي — وعائلات الدفع والسحب والسكوات تحمل كلٌّ منها نحو عشر إلى عشرين مجموعة أسبوعيًا عبر الأسبوع. الشكل نفسه يعيد بناء الأسبوع على أي معدات: بدّل ضغط الصدر بالبار بضغط صدر بالجهاز، والعقلة بسحب أمامي، والسكوات بالبار بسكوات الكأس، ويبقى النمط سالمًا. ابنِه مرة في المخطط ثم حرر رقمًا واحدًا في الأسبوع — تلك كلفة الإدارة الكلية للكبر والقوة.",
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
            en: "With 868 exercises in the library the choice problem is real, and the filter is mechanical: compound before isolation. A compound movement — squat, deadlift, press, row, pull-up — trains several muscles across two joints at once, so each set buys more adaptation per minute and per recovery unit; an isolation movement dedicates the set to one muscle. The practical ordering inside a day: the hardest, most skill-demanding compound while you are freshest, supporting compounds next, isolation last when precision matters more than power. The planner does not rank exercises for you — it deliberately leaves that judgment at the muscle-group level, where the library's muscle and equipment browsing already answers it.",
            ar: "مع 868 تمرينًا في المكتبة تكون مشكلة الاختيار حقيقية، والمرشِّح آلي: المركّب قبل العزل. فالحركة المركّبة — السكوات والرفعة الميتة والضغط والتجديف والعقلة — تدرّب عدة عضلات عبر مفصلين دفعة واحدة، فتشتري كل مجموعة تكيفًا أكثر لكل دقيقة ولكل وحدة استشفاء؛ والحركة العزل تخصص المجموعة لعضلة واحدة. والترتيب العملي داخل اليوم: المركّب الأصعب الأكثر طلبًا للمهارة وأنت أنضر، ثم المركّبات المساندة، ثم العزل أخيرًا حين تصبح الدقة أهم من القدرة. المخطط لا يرتب التمارين عنك — بل يترك ذلك الحكم عمدًا عند مستوى مجموعات العضلات، حيث يجيب تصفح المكتبة بالعضلة والمعدة عنه أصلًا.",
          },
        },
        {
          kind: "p",
          text: {
            en: "Machines versus free weights is a solved argument dressed as a live one. Barbell and dumbbell work asks the body to control the path, which trains coordination and stabilizers and is why the library's classic barbell exercises carry their reputation; machines control the path for you, which concentrates effort on the target muscle, is friendlier to fatigued or recovering joints, and is frequently the only honest option in a home gym. A leg press is not a compromise squat — on the stimulus that matters at this page's level it is a different tool with overlapping effects. Choose by equipment availability and joint comfort; progress the numbers on whatever you chose and the plan works.",
            ar: "الجهاز مقابل الأوزان الحرة حجةٌ محسومة تتنكر في هيئة حية. فالعمل بالبار والدمبل يطلب من الجسم ضبط المسار، فيدرب التناسق والمثبتات، ولهذا تحمل تمارين البار الكلاسيكية في المكتبة سمعتها؛ والأجهزة تضبط المسار عنك، فتُركّز الجهد على العضلة المستهدفة، وتكون ألطف بالمفاصل المتعبة أو المستشفية، وكثيرًا ما تكون الخيار الصادق الوحيد في صالة منزلية. ودفع الأرجل ليس سكواتًا منقوصًا — فهو على مستوى التنبيه المهم في سياق هذه الصفحة أداة مختلفة بأثر متداخل. اختر بتوافر المعدات وارتياح المفصل؛ وتدرج بالأرقام على ما اخترت فتعمل الخطة.",
          },
        },
        {
          kind: "p",
          text: {
            en: "Two selection rules keep weeks honest. One movement per pattern per day is plenty at beginner and intermediate volumes — two horizontal pushes on the same day splits recovery across overlapping targets and usually just halves both. And when in doubt about a movement you have never performed, start it in the high rep band (twelve to fifteen) at a load you could use for twenty: the first sessions of a new movement are motor learning, not loading, and the fastest way to hurt yourself in a library of 868 exercises is to treat week one of a new pattern as week fifty of an old one.",
            ar: "قاعدتا اختيار تحفظان صدق الأسابيع. حركة واحدة لكل نمط في اليوم كافية عند أحجام المبتدئ والمتوسط — فدفعان أفقيان في اليوم نفسه يقسمان الاستشفاء بين هدفين متداخلين وغالبًا يضعفان كليهما. وعند الشك في حركة لم تؤدِّها قط، ابدأها في النطاق العالي (اثنا عشر إلى خمسة عشر) بحملٍ كنت لتستخدمه لعشرين: فالجلستان الأوليان لحركة جديدة تعلّمٌ حركي لا تحميل، وأسرع طريق لإيذاء نفسك في مكتبة من 868 تمرينًا هو معاملة الأسبوع الأول لنمط جديد كالأسبوع الخمسين لنمط عتيق.",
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
            en: "Training writes the request for adaptation; recovery is when it is granted. The visible levers are sleep — most of the adaptation machinery runs on it, and the practical floor for a training week is seven hours of honest attempt — food matching the training (the food and macro surfaces on this site handle that side), and spacing: at least one full day between hard sessions for the same muscle, which is exactly what the splits above engineer. A plan that schedules the same muscles hard on consecutive days is not intense, it is inefficient: the second session spends its budget re-breaking what the first session had not yet finished rebuilding.",
            ar: "التدريب يكتب طلب التكيف؛ والاستشفاء هو حين يُمنح. والرافعات المرئية: النوم — فأغلب آلة التكيف تعمل عليه، والأرضية العملية لأسبوع تدريبي سبعُ ساعات من محاولة صادقة — والطعام الموافق للتدريب (أسطح الأطعمة والماكروز في هذا الموقع تتكفل بذلك الجانب)، والتباعد: يوم كامل على الأقل بين جلستين شاقتين للعضلة نفسها، وهو بالضبط ما تصممه التقسيمات أعلاه. فالخطة التي تجدول العضلات نفسها بشدة في أيام متتالية ليست مكثفة بل غير كفؤة: الجلسة الثانية تنفق ميزانيتها في إعادة كسر ما لم تنهِ الأولى إعادة بنائه.",
          },
        },
        {
          kind: "p",
          text: {
            en: "Soreness deserves its honesty audit. Delayed soreness after a session means the tissue was asked something new — a movement, a load, a volume — not that the session was productive; the two overlap often enough that the gym has confused them forever. A session can be precisely right and produce barely any soreness, and a random unproductive beating can produce a week of it. Judge sessions by the numbers on the page — did the prescription get met, did anything rise — and treat severe soreness as what it mostly is: a signal that the jump was too large, to be repeated smaller.",
            ar: "الألم العضلي يستحق تدقيق صدقه. فالألم المتأخر بعد جلسة يعني أن النسيج طُلب منه شيء جديد — حركة أو حملًا أو حجمًا — لا أن الجلسة كانت منتجة؛ والاثنان يتداخلان بما يكفي لكي تخلط بينهما الصالات منذ الأبد. فالجلسة قد تكون دقيقة الصواب وتكاد لا تنتج ألمًا، وقد تنتج ضربًا عشوائيًا غير منتج ألمَ أسبوع. احكم على الجلسات بأرقام الصفحة — هل استُوفت الوصفة، هل ارتفع شيء — وعامل الألم الحاد بوصفه ما هو غالبًا: إشارة أن القفزة كانت كبيرة جدًا، تُعاد أصغر.",
          },
        },
        {
          kind: "p",
          text: {
            en: "The planned lighter week — a deload — is recovery's standing appointment, not an emergency brake. Every four to eight weeks of hard training, a week at noticeably reduced load or volume (roughly half the normal work is a workable default) lets the accumulated fatigue that you cannot feel drain out, and the weeks after it are usually where the progress table jumps. The planner handles it administratively: copy the plan, halve the numbers or strip a set from each exercise, and name the copy what it is — a deload week, written down, so the calendar keeps telling the truth.",
            ar: "الأسبوع الأخف المخطط — تفريغ الحمل — موعدٌ قائم للاستشفاء لا مكابح طوارئ. فكل أربعة إلى ثمانية أسابيع من التدريب الشاق، أسبوعٌ بحمل أو حجم مخفض خفضًا ملحوظًا (نحو نصف العمل المعتاد افتراضًا قابلًا للعمل) يصرّف الإجهاد المتراكم الذي لا تستطيع الإحساس به، وتكون الأسابيع بعده عادةً حيث يقفز جدول التقدم. والمخطط يتكفل به إداريًا: انسخ الخطة، وانصّف الأرقام أو انزع مجموعة من كل تمرين، وسمِّ النسخة ما هي — أسبوع تفريغ، مكتوبًا، ليبقى التقويم صادقًا.",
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
              en: "Junk volume — stacking exercises past the productive ten-to-twenty weekly sets per muscle. More lines on the day card feel like more growth and mostly purchase fatigue; the planner's live set totals exist precisely to make the stack visible.",
              ar: "الحجم الفضولي — تكديس التمارين فوق العشر إلى العشرين مجموعة الأسبوعية المنتجة لكل عضلة. فزيادة السطور في بطاقة اليوم تبدو زيادة نمو وتشتري غالبًا إجهادًا؛ وإجماليات المجموعات الحية في المخطط موجودة بعينها لترى التكديس.",
            },
            {
              en: "Program hopping — replacing a plan every two or three weeks for a newer one. Overload needs the same numbers repeated across weeks to climb; a plan replaced before it repeats never gets tested, and the climber restarts at base camp indefinitely.",
              ar: "تقافز البرامج — استبدال الخطة كل أسبوعين أو ثلاثة بأحدث منها. فالتدرج يحتاج الأرقام نفسها متكررة عبر أسابيع لتتسلق؛ والخطة المستبدلة قبل أن تتكرر لا تُختبر قط، ويستأنف المتسلق من قاعدة المعسكر إلى الأبد.",
            },
            {
              en: "Ego loading — choosing the load by the number on the bar instead of the control over the last repetitions. The rep band only trains what it promises when the top repetition is honest; a sixteen-rep weight used for sets of eight is a warm-up with a risk profile.",
              ar: "حمل الأنا — اختيار الحمل برقم البار بدل التحكم في التكرارات الأخيرة. فنطاق التكرارات لا يدرّب ما يَعِد به إلا حين تكون قمة التكرارات صادقة؛ ووزن الستة عشر مستخدمًا لمجموعات الثمانية تدفئةٌ ذات ملف مخاطر.",
            },
            {
              en: "Copying an advanced lifter's split without their recovery — six-day double-split weeks run on sleep, food, and years of adaptation. Copy the shape, halve the volume, and earn the full version later.",
              ar: "نسخ تقسيم متقدم بلا استشفائه — فأسابيع التقسيم السداسي المزدوج تعمل على نوم وطعام وسنين تكيف. انسخ الشكل، وانصّف الحجم، واكسب النسخة الكاملة لاحقًا.",
            },
            {
              en: "Planning workouts but not rest — a week that leaves out the written rest day and the deload slot degrades silently into skipped sessions and a stale feeling that gets blamed on motivation. Rest written on the plan is still training content.",
              ar: "تخطيط التمارين بلا راحة — فالأسبوع الذي يغفل يوم الراحة المكتوب وخانة التفريغ ينسل بصمت إلى جلسات متخطاة وشعور بالركود يُلام عليه الدافع. والراحة المكتوبة في الخطة محتوى تدريبي ما زال.",
            },
          ],
        },
        {
          kind: "p",
          text: {
            en: "The pattern behind all five: the plan stopped telling the truth — about volume, about repetition, about load, about recovery — and kept performing intensity instead. A one-page plan with numbers that get met beats a beautiful program that lies; this is why the planner's honest minimalism (a grid, editable numbers, live totals, no opinions) is not a limitation but the point.",
            ar: "النمط وراء الخمسة: توقفت الخطة عن قول الصدق — عن الحجم والتكرار والحمل والاستشفاء — وأخذت تؤدي الشدة بدلًا. فخطة بصفحة واحدة تُستوفى أرقامها تتفوق على برنامج جميل يكذب؛ ولهذا فالبساطة الصادقة للمخطط (شبكة، وأرقام قابلة للتحرير، وإجماليات حية، بلا آراء) ليست قيدًا بل هي بيت القصيد.",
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
            en: "This planner is the middle floor of a three-floor house, and knowing the other floors saves confusion. Below it, the ready-made programs hub: complete structured weeks — whole programs built around goals and levels — loadable into your draft in one press when you would rather edit than architect. Above it, the AI workout planner: describe your goal, level, days, and equipment and a full weekly split is generated in seconds and handed to you as a starting draft to edit — a subscriber convenience. And orthogonal to all three, the workout tracker: the session-day surface where planned numbers meet what actually happened, set by set. Plan here, log there, and let the two files argue.",
            ar: "هذا المخطط وسطُ بيتٍ من ثلاثة أدوار، ومعرفة الدورين الآخرين توفر الالتباس. دونه مركز البرامج الجاهزة: أسابيع كاملة مهيكلة — برامج بأكملها مبنية حول أهداف ومستويات — قابلة للتحميل إلى مسودتك بضغطة واحدة حين تفضل التحرير على الهندسة. وفوقه مخطط التمارين بالذكاء الاصطناعي: صف هدفك ومستواك وأيامك ومعداتك فتولد خطة أسبوعية كاملة في ثوان وتُسلَّم لك مسودةً بداية للتحرير — يسيرٌ للمشتركين. ومستقلٌّ عن الثلاثة متتبع التمارين: سطح يوم الجلسة حيث تلتقي الأرقام المخططة بما حدث فعلًا، مجموعة بمجموعة. خطط هنا وسجّل هناك، ودع الملفين يتجادلان.",
          },
        },
        {
          kind: "p",
          text: {
            en: "The honest sequencing for a beginner: start from a ready program or this example week, run it as written for two or three weeks while you learn the movements, then start the small edits — one repetition here, one exercise swap there — until the plan on the page is yours in fact rather than in name. That transition — from executing someone's plan to editing your own — is the actual graduation of the first training year, and it runs on the equipment and the plan you already have: it needs only the willingness to change one honest number per week and to keep showing up on the days the page says.",
            ar: "التسلسل الصادق للمبتدئ: ابدأ من برنامج جاهز أو من أسبوع المثال هذا، وشغّله كما كُتب أسبوعين أو ثلاثة وأنت تتعلم الحركات، ثم ابدأ التحريرات الصغيرة — تكرار هنا وتبديل تمرين هناك — حتى تكون الخطة على الصفحة لك فعلًا لا اسمًا. ذاك الانتقال — من تنفيذ خطة شخص إلى تحرير خطتك — هو التخرج الفعلي للسنة التدريبية الأولى، ويعمل بالمعدات والخطة اللتين تملكهما بالفعل: فلا يحتاج إلا استعدادًا لتغيير رقم صادق واحد في الأسبوع وللمواظبة على الحضور في الأيام التي تقولها الصفحة.",
          },
        },
        {
          kind: "p",
          text: {
            en: "And the timeline, stated without romance: strength moves first — the first two to four weeks of a new plan are largely the nervous system learning the task, which is why weights that felt heavy feel manageable almost immediately. Visible shape change runs on months; a visible, photographable difference is typically a quarter-year project for most consistent beginners, not a fortnight. The plan's job is neither to promise nor to rush those horizons — it is to make the weeks between here and there legible, so the version of you at the far end can look back at numbers that rose.",
            ar: "والخط الزمني، مذكورًا بلا رومانسية: القوة تتحرك أولًا — فالأسبوعان إلى الأربعة الأولى لخطة جديدة هي في معظمها جهازٌ عصبي يتعلم المهمة، ولهذا تبدو الأوزان الثقيلة قابلة للإدارة فورًا تقريبًا. والتغيير المرئي في الشكل يجري على شهور؛ ففرق مرئي قابل للتصوير مشروع ربع سنة نمطيًا لأغلب المبتدئين المواظبين لا أسبوعين. ومهمة الخطة لا الوعد بتلك الآفاق ولا استعجالها — بل جعل الأسابيع بين هنا وهناك مقروءة، بحيث تستطيع نسختك في الطرف البعيد أن تنظر خلفها إلى أرقام ارتفعت.",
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
        en: "Yes — building, editing, and totaling plans is free and needs no account: search the 868-exercise library, add days, set your sets and reps. The limits are account conveniences: free saves one plan of three days, premium ten plans of six days, and pro or coaching fifty plans of eight days; exporting a plan as a JSON file is also premium-and-above.",
        ar: "نعم — البناء والتحرير والجمع مجانية ولا تحتاج حسابًا: ابحث في مكتبة الـ868 تمرينًا، وأضف أيامًا، وحدد مجموعاتك وتكراراتك. فالحدود يسائر حسابية: المجاني يحفظ خطة واحدة من ثلاثة أيام، وبريميوم عشر خطط من ستة أيام، وبرو والتدريب الأونلاين خمسين خطة من ثمانية أيام؛ وتصدير الخطة ملف JSON أيضًا لبريميوم فأعلى.",
      },
    },
    {
      q: {
        en: "How many days a week should a beginner plan?",
        ar: "كم يومًا في الأسبوع ينبغي أن يخطط مبتدئ؟",
      },
      a: {
        en: "Two to three full-body days, or three push/pull/legs days. Both give every major muscle about two sessions a week — the frequency that general training guidance supports — while keeping each session short enough to recover from. The six-day versions of splits belong to intermediate and advanced weeks with the sleep and food to fund them.",
        ar: "يومان إلى ثلاثة أيام جسم كامل، أو ثلاثة أيام دفع/سحب/أرجل. كلاهما يعطي كل عضلة رئيسية نحو جلستين أسبوعيًا — التردد الذي تدعمه التوصيات العامة للتدريب — مع إبقاء كل جلسة قصيرة بما يكفي للتعافي منها. أما نسخ الستة أيام من التقسيمات فلأسابيع المتوسطين والمتقدمين التي يموّلها نومٌ وطعامٌ كافيان.",
      },
    },
    {
      q: {
        en: "How many sets per muscle group per week are enough?",
        ar: "كم مجموعة لكل مجموعة عضلية في الأسبوع كافية؟",
      },
      a: {
        en: "The practical range most training literature lands on is ten to twenty hard sets per muscle per week: near the bottom works for beginners and works for maintenance at the top of it; beyond twenty, recovery rather than stimulus usually becomes the bottleneck for most people. The planner's per-day set totals let you see where each muscle's week actually sits.",
        ar: "النطاق العملي الذي تستقر عنده أغلب أدبيات التدريب عشر إلى عشرين مجموعة شاقة لكل عضلة أسبوعيًا: قرب الحد الأدنى يعمل للمبتدئين، وحدُّه الأعلى يكفي للصيانة؛ وما بعد العشرين تصبح عقبة الاستشفاء لا التنبيه عنق الزجاجة عادةً لأغلب الناس. وإجماليات المجموعات لكل يوم في المخطط تريك أين يقع أسبوع كل عضلة فعلًا.",
      },
    },
    {
      q: {
        en: "What does 3×8-12 mean, and can I change it?",
        ar: "ماذا تعني 3×8-12، وهل يمكنني تغييرها؟",
      },
      a: {
        en: "It reads three sets of eight to twelve repetitions — and it is the neutral starting point every exercise lands at when added, meant to be edited, not obeyed. Sets and reps are editable inline on every row of every day: the library documents form and safety, and deliberately prescribes nothing. Your numbers are yours.",
        ar: "تُقرأ ثلاث مجموعات من ثمانية إلى اثني عشر تكرارًا — وهي نقطة البداية المحايدة التي يستقر عندها كل تمرين عند إضافته، يُنتظر تحريرها لا إطاعتها. فالمجموعات والتكرارات قابلة للتحرير مباشرة على كل صف من كل يوم: المكتبة توثق الأداء والسلامة ولا تفرض جرعات عمدًا. أرقامك لك.",
      },
    },
    {
      q: {
        en: "What is the difference between this and the AI workout planner?",
        ar: "ما الفرق بين هذا ومخطط التمارين بالذكاء الاصطناعي؟",
      },
      a: {
        en: "This one is manual and free: you assemble the week yourself from the 868-exercise library, so you understand every line. The AI workout planner generates a complete weekly split from your goal, level, days, and equipment in seconds — a subscriber convenience for when you want a considered draft to edit rather than a blank page. Both end in an editable day-by-day plan; the AI one arrives pre-filled.",
        ar: "هذا يدوي ومجاني: تجمع الأسبوع بنفسك من مكتبة الـ868 تمرينًا، فتفهم كل سطر. ومخطط التمارين بالذكاء الاصطناعي يولّد تقسيمًا أسبوعيًا كاملًا من هدفك ومستواك وأيامك ومعداتك في ثوان — يسيرٌ للمشتركين حين تريد مسودة مدروسة للتحرير لا صفحة فارغة. وكلاهما ينتهي بخطة يوم-بيوم قابلة للتحرير؛ نسخة الذكاء تصل مسبقة التعبئة.",
      },
    },
    {
      q: {
        en: "Do I log my sessions here too?",
        ar: "هل أسجل جلساتي هنا أيضًا؟",
      },
      a: {
        en: "No — planning and logging are separate surfaces by design. This page is the plan: what each day intends. The workout tracker is the log: what each set actually was, on the day you trained. Keeping them apart keeps both honest — the plan states intent, the tracker states fact, and progress lives in the difference between the two files.",
        ar: "لا — التخطيط والتسجيل سطحان منفصلان بالتصميم. هذه الصفحة هي الخطة: ما ينويه كل يوم. ومتتبع التمارين هو السجل: ما كانت كل مجموعة فعلًا، في يوم تدريبك. وفصلُهما يبقيهما صادقين — الخطة تذكر النية، والمتتبع يذكر الواقع، ويعيش التقدم في الفرق بين الملفين.",
      },
    },
    {
      q: {
        en: "Can I start from a ready-made program instead?",
        ar: "هل يمكنني البدء من برنامج جاهز بدلًا؟",
      },
      a: {
        en: "Yes — the ready programs hub holds complete structured weeks built around goals and levels, and one press loads a whole program into your planner draft as a starting point to edit down to your equipment and schedule. Editing someone's competent plan into your own is how most people should start; architecting from a blank page is the graduate version.",
        ar: "نعم — مركز البرامج الجاهزة يضم أسابيع كاملة مهيكلة مبنية حول أهداف ومستويات، وضغطة واحدة تحمل برنامجًا كاملًا إلى مسودة مخططك نقطةَ بداية للتحرير على قدر معداتك وجدولك. وتحرير خطة شخص كفء إلى خطتك هو الطريقة التي ينبغي أن يبدأ بها أغلب الناس؛ والهندسة من صفحة فارغة هي نسخة الخريجين.",
      },
    },
    {
      q: {
        en: "How do I add an exercise from the library?",
        ar: "كيف أضيف تمرينًا من المكتبة؟",
      },
      a: {
        en: "Three ways converge on the same draft: the add-to-plan button on any exercise card in the library drops it here through a one-shot link; the search inside each day card finds any of the 868 exercises by name in Arabic or English; and the programs hub loads whole days at once. Every add lands at the same editable 3×8-12 starting point.",
        ar: "ثلاثة طرق تنتهي عند المسودة نفسها: زر «أضِف إلى خطة التمرين» على أي بطاقة تمرين في المكتبة يُسقطه هنا برابط أحادي؛ والبحث داخل بطاقة اليوم يجد أيًّا من الـ868 تمرينًا بالاسم عربيًا أو إنجليزيًا؛ ومركز البرامج يحمّل أيامًا كاملة دفعة. وتستقر كل إضافة عند نقطة البداية القابلة للتحرير نفسها 3×8-12.",
      },
    },
    {
      q: {
        en: "How many exercises should one day have?",
        ar: "كم تمرينًا ينبغي أن يحمل يوم واحد؟",
      },
      a: {
        en: "Four to six is the working range for most splits — one primary compound, one or two supporting compounds, and one to three isolation movements, landing at roughly twelve to eighteen total sets for the day. Fewer than three exercises makes a day feel like a warm-up; past six or seven, you are usually buying fatigue that belongs to tomorrow's muscles.",
        ar: "أربعة إلى ستة هو النطاق العامل لأغلب التقسيمات — مركّب رئيسي واحد، ومركّب مساند أو اثنان، وحركة إلى ثلاث عزل، بإجمالي نحو اثنتي عشرة إلى ثماني عشرة مجموعة لليوم. وأقل من ثلاثة تمارين يجعل اليوم يشبه التدفئة؛ وبعد ستة أو سبعة تشتري غالبًا إجهادًا يخص عضلات الغد.",
      },
    },
    {
      q: {
        en: "How long until I see results?",
        ar: "كم من الوقت قبل أن أرى نتائج؟",
      },
      a: {
        en: "Strength first: within two to four weeks the same weights feel more manageable, largely the nervous system learning the task. Shape runs on months — a visible, photographable difference is typically a quarter-year project for a consistent beginner. The plan's job is to make those weeks legible so the numbers, not the mirror on a tired morning, carry the verdict.",
        ar: "القوة أولًا: خلال أسبوعين إلى أربعة تصبح الأوزان نفسها أكثر إدارة، وذلك في معظمه لأن الجهاز العصبي يتعلم المهمة. والشكل يجري على شهور — ففرق مرئي قابل للتصوير مشروع ربع سنة نمطيًا لمبتدئ مواظب. ومهمة الخطة جعل تلك الأسابيع مقروءة، ليحمل الأرقامُ الحكمَ لا مرآة صباح متعب.",
      },
    },
    {
      q: {
        en: "Can I export or share my plan?",
        ar: "هل يمكنني تصدير خطتي أو مشاركتها؟",
      },
      a: {
        en: "Sharing is free: the share buttons on the page publish the planner with your plan's public link. Exporting the plan as a JSON file — machine-readable for your own tooling — is a premium-and-above convenience; the planning itself never was and is not paywalled.",
        ar: "المشاركة مجانية: أزرار المشاركة في الصفحة تنشر المخطط برابط عمومي لخطتك. وتصدير الخطة ملف JSON — مقروء آليًا لأدواتك — يسيرٌ لبريميوم فأعلى؛ أما التخطيط نفسه فلم يكن قط وراء دفع وليس كذلك الآن.",
      },
    },
    {
      q: {
        en: "What about cardio — does the plan include it?",
        ar: "وماذا عن الكارديو — هل تتضمنه الخطة؟",
      },
      a: {
        en: "This planner is strength-domain by design; cardio is scheduled around it, not inside it. The working pattern for fat-loss goals: two to three easy cardio sessions of twenty to forty minutes on non-lifting days or after lifting, kept easy enough to recover from. The planner's day cards accept any name you give a day — including a cardio day — so the week's full shape lives on one page.",
        ar: "هذا المخطط في نطاق القوة بالتصميم؛ والكارديو يُجدول حوله لا داخله. فالنمط العامل لأهداف خسارة الشحم: جلستان إلى ثلاث كارديو سهلة من عشرين إلى أربعين دقيقة في أيام لا رفع فيها أو بعده، سهلة بما يكفي للتعافي منها. وبطاقات أيام المخطط تقبل أي اسم تمنحه ليوم — بما فيه يوم كارديو — فيعيش شكل الأسبوع كاملًا على صفحة واحدة.",
      },
    },
  ],
};
