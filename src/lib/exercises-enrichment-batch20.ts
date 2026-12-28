/**
 * EXERCISES-ENRICHMENT — BATCH 20 (P2-9 tail batch — SEO-GEO-CLOSURE-VERIFY
 * 2026-12-28; growth-plan Phase 3 — owner order 2026-11-06 «حسّن صفحات
 * التمارين والأطعمة الموجودة بالفعل، وفق احتياجات الجودة والبحث والفهرسة»
 * — the proven 430 pattern on EXISTING thin pages, zero new routes).
 *
 * Legs loaded/SMR tail + one shoulders mobility drill: monster-walk ·
 * rocket-jump · sled-push · leverage-deadlift · anterior-tibialis-smr ·
 * elbow-circles. Every fact quoted about each movement (the two bands at
 * ankle and knee, the half squat and overhead reach, the arms fully
 * extended on the sled handles, the bottom handles and pins of the lever
 * machine, the 10-30 second holds along the shin, the exhale-inhale circle)
 * comes from the exercise's own row in src/lib/exercises.ts; programming
 * numbers are standard coaching prescription stated as practice guidance.
 */

import type { ExerciseEnrichment } from "@/lib/exercises-enrichment";

export const BATCH_20: Record<string, ExerciseEnrichment> = {
  "monster-walk": {
    intro: {
      en: "Two bands, one above the other — around the ankles and around the knees — and a walk short enough to look like nothing. The row sets the tension rule: the bands should already be tight when the feet are at shoulder width, so the muscles work from the first step rather than the tenth. From there the steps are small ones forward, left foot and right foot alternating, and after several steps the walk reverses back to the start. The library names the abductors alone as the working muscle, and that is accurate: every step is a fight against two bands trying to drag the knees together.",
      ar: "شريطان فوق بعضهما، أحدهما حول الكاحلين والآخر حول الركبتين، ومشية قصيرة تبدو كأنها لا شيء. يضع السطر قانون الشد: ينبغي أن يكون الشريطان مشدودين والقدمان بعرض الكتفين، حتى تعمل العضلات من أول خطوة لا من العاشرة. ومن هناك تأتي خطوات صغيرة إلى الأمام، بالقدم اليسرى واليمنى بالتناوب، وبعد خطوات عدة تنعكس المشية إلى نقطة البداية. وتسمي المكتبة العضلات المباعدة وحدها العاملة، وهذا دقيق: فكل خطوة معركة ضد شريطين يحاولان جر الركبتين إلى بعضهما.",
    },
    sections: {
      en: {
        muscles: "The abductors — the glute muscles on the outside of the hip — are what the page is built around. Each time a foot lifts, the band around that ankle pulls the leg inward and the band around the knees tries to collapse the stance leg; the abductors on both sides contract to hold the knees apart and the hips level, twice per step. Walking forward and back rather than shuffling sideways means the abductors work in a stabilizing role instead of moving the leg, which is why the row lists nothing else: the quads and hamstrings obviously work to walk, but they are not what the bands are resisting.",
        mistakes: [
          { error: "Letting the knees cave inward as the bands tighten.", fix: "Push the knees out against the upper band for the whole walk; if the knees drift together, the step is too long or the band is too strong for today." },
          { error: "Taking long strides that stretch the bands to their limit.", fix: "The row asks for short steps; a long stride turns the walk into a lunge and loses the constant tension the two bands exist to provide." },
          { error: "Starting with the feet too close together.", fix: "Set the feet at shoulder width before the first step, as the row's tension rule requires — standing narrow slackens the bands and lets the first steps be free." },
          { error: "Leaning forward or bobbing up and down.", fix: "Stay tall with the chest over the hips and the eyes forward; a bobbing walk is the torso helping the legs, which defeats the purpose." },
        ],
        alternatives: "The band family in this library covers the hip from every angle. Side leg raises lift the leg against gravity standing or lying down; the thigh-abductor machine trains the same muscles seated and supported; the standing-hip-flexors page stretches the opposite group that often sits tight alongside lazy abductors. Without bands, short steps in a shallow squat keep the stance but lose the inward pull, and most of the training effect goes with it. Our beginner home program places the walk in the warm-up on leg days.",
        progression: "The band is the dial, not the distance. Begin with a light pair and steps of a few centimetres until twenty steps out and twenty back feel controlled with the knees still wide; then shorten the rest, then move to a stiffer band. Holding a steady height — a quarter-squat kept for the whole walk — is a later rung many coaches add for runners and team-sport athletes, because it asks the abductors to work with the hips already loaded. Distance beyond about fifteen metres each way adds fatigue without adding quality.",
        programming: "Ten to fifteen steps forward and the same back makes one set; two or three sets with about forty-five seconds of rest is a typical prescription. Most coaches place the walk in the warm-up, before squats or lunges, so the abductors are switched on before the main lifts; as a finisher it works when the goal is the burn rather than the activation. Breathe steadily throughout and reset the bands at the top of every set — they creep down the calves, and a band that has slipped changes the exercise. Daily use is reasonable because the load is small, provided the knees stay wide on every step.",
        safety: "The knees are the watch point. The walk exists to teach them to stay out, so any step where they collapse is a step to redo with a lighter band or a shorter stride, not to push through. Keep the floor clear — the bands make the feet drag slightly, and a trip while banded is awkward to catch. A sharp pain on the outside of the hip, rather than the working burn of the muscle, means the band is too strong or the stance too wide for the current level.",
      },
      ar: {
        muscles: "المباعدات — عضلات الألوية على الجانب الخارجي للورك — هي محور الصفحة. فكلما ارتفعت قدم شدّ الشريط الملفوف حول الكاحل تلك الساق إلى الداخل، وحاول الشريط الآخر أن يطوي ركبة الساق المساندة؛ فتنقبض المباعدات على الجانبين لتبقي الركبتين منفرجتين والوركين مستويين، في كل خطوة مرتين. والسير إلى الأمام والخلف بدل التزحزح الجانبي يجعل المباعدات تعمل في دور التثبيت لا في دور تحريك الساق، ولهذا لا يذكر السطر شيئًا غيرها: فالرباعية والأوتار تعمل ظاهرًا في المشي، لكنها ليست ما تقاومه الشريطان.",
        mistakes: [
          { error: "انهيار الركبتين إلى الداخل مع اشتداد الشريطين.", fix: "ادفع الركبتين إلى الخارج ضد الشريط الأعلى طوال المشي؛ فإن اقتربت الركبتان فالخطوة طويلة جدًا أو الشريط أقوى من مستوى اليوم." },
          { error: "خطوات طويلة تمدّ الشريطين إلى أقصاهما.", fix: "يطلب السطر خطوات قصيرة؛ فالخطوة الطويلة تحول المشي إلى طعن وتفقد الشد المستمر الذي وُجد الشريطان من أجله." },
          { error: "البدء بقدمين متقاربتين أكثر من اللازم.", fix: "ضع القدمين بعرض الكتفين قبل أول خطوة كما يقتضي قانون الشد في السطر؛ فالوقوف الضيق يرخي الشريطين ويجعل الخطوات الأولى بلا عمل." },
          { error: "الميل إلى الأمام أو التذبذب صعودًا وهبوطًا بالجذع.", fix: "ابقَ منتصبًا والصدر فوق الوركين والعينان إلى الأمام؛ فالمشي المتذبذب هو الجذع يساعد الساقين، وهذا يبطل الغرض." },
        ],
        alternatives: "تغطي عائلة الشريط في هذه المكتبة الورك من كل زاوية. رفع الرجل جانبيًا يرفع الساق ضد الجاذبية واقفًا أو مستلقيًا، وجهاز تبعيد الفخذ يدرب العضلات نفسها جالسًا بمساندة، وصفحة قابضات الورك واقفًا تمدد المجموعة المقابلة التي كثيرًا ما تكون مشدودة إلى جانب مباعدات خاملة. وبلا شريطين تحتفظ الخطوات القصيرة في قرفصاء خفيفة بالوقفة لكنها تفقد الشد إلى الداخل، فيذهب معه معظم أثر التدريب. ويضع برنامج المبتدئين المنزلي لدينا المشية في إحماء أيام الأرجل.",
        progression: "الشريط هو المفتاح لا المسافة. ابدأ بزوج خفيف وخطوات من سنتيمترات قليلة حتى تشعر بالتحكم في عشرين خطوة إلى الأمام وعشرين إلى الخلف والركبتان ما تزالان منفرجتين؛ ثم قلّل الراحة، ثم انتقل إلى شريط أكثر صلابة. والحفاظ على ارتفاع ثابت، أي البقاء في ربع قرفصاء طوال المشي، درجة متأخرة يضيفها كثير من المدربين للعدائين ولاعبي الرياضات الجماعية، لأنها تطلب من المباعدات العمل والوركان محملان أصلًا. والمسافة فوق نحو خمسة عشر مترًا في كل اتجاه تضيف تعبًا بلا جودة.",
        programming: "من عشر إلى خمس عشرة خطوة إلى الأمام ومثلها إلى الخلف تكون مجموعة واحدة؛ ومجموعتان أو ثلاث براحة نحو خمس وأربعين ثانية وصفة معتادة. ويضع أغلب المدربين المشية في الإحماء قبل السكوات أو الطعن لتكون المباعدات مشغولة قبل الرفعات الرئيسة؛ وكختام تصلح حين يكون الهدف الحرق لا التشغيل. وتنفّس بانتظام وأعد ضبط الشريطين في بداية كل مجموعة، فهما ينزلقان إلى أسفل الساقين، والشريط المنزلق يغير التمرين. والاستعمال اليومي معقول لأن الحمل صغير ما دامت الركبتان منفرجتين في كل خطوة.",
        safety: "الركبتان هما نقطة المراقبة. وُجدت المشية لتعليمهما البقاء في الخارج، فكل خطوة تنهار فيها الركبتان تُعاد بشريط أخف أو بخطوة أقصر ولا تُكمل. وأخلِ الأرض من العوائق؛ فالشريطان يجعلان القدمين تجرّان قليلًا، والتعثر بهما يصعب تداركه. والألم الحاد على الجانب الخارجي للورك، بدل حرقان العضلة العاملة، معناه أن الشريط أقوى أو الوقفة أوسع من مستوى اليوم.",
      },
    },
    faq: {
      en: [
        { q: "Why two bands instead of one?", a: "The row places one around the ankles and one around the knees so the pull comes from two points: the lower band drags the stepping leg inward and the upper band tries to collapse the stance knee. Together they keep the abductors working through the whole step." },
        { q: "How far should I walk?", a: "Several short steps forward, then back to the start, as the row describes — usually ten to fifteen steps each way. Tension and control matter more than distance." },
        { q: "Can I do monster walks without bands?", a: "The walk pattern needs the inward pull to train the abductors; without bands it is only walking. Side leg raises, or a shallow-squat walk with a band around the knees, are the usual substitutes when a single band is all that is available." },
        { q: "Monster walk or lateral band walk?", a: "They train the same muscles in different directions: the lateral walk steps sideways against one band, while this page's version walks forward and back against two. Many programs alternate them across the week." },
      ],
      ar: [
        { q: "لماذا شريطان بدل شريط واحد؟", a: "يضع السطر شريطًا حول الكاحلين وآخر حول الركبتين ليأتي الشد من نقطتين: الأسفل يجذب الساق التي تخطو إلى الداخل والأعلى يحاول طي ركبة الساق المساندة. ومعًا يُبقيان المباعدات عاملة طوال الخطوة." },
        { q: "كم أمشي في مشية الوحش؟", a: "خطوات قصيرة عدة إلى الأمام ثم العودة إلى نقطة البداية كما يصف السطر، وعادة من عشر إلى خمس عشرة خطوة في كل اتجاه. الشد والضبط أهم من المسافة." },
        { q: "هل أستطيع أداءها دون شريطين؟", a: "يحتاج نمط المشي إلى الشد الداخلي ليدرب المباعدات؛ وبدون الشريط هو مجرد مشي. رفع الرجل جانبيًا أو المشية في قرفصاء خفيفة بشريط حول الركبتين هما البديلان المعتادان حين يتوفر شريط واحد." },
        { q: "مشية الوحش أم المشية الجانبية بالشريط؟", a: "تدربان العضلات نفسها في اتجاهين مختلفين: الجانبية تخطو جانبًا ضد شريط واحد، ونسخة هذه الصفحة تمشي إلى الأمام والخلف ضد شريطين. وتبادل كثير من البرامج بينهما عبر الأسبوع." },
      ],
    },
    links: [
      { hrefEn: "/exercises/thigh-abductor", hrefAr: "/ar/exercises/thigh-abductor", labelEn: "Thigh abductor machine — the seated version", labelAr: "جهاز تبعيد الفخذ — النسخة الجالسة" },
      { hrefEn: "/blog/warm-up-before-lifting-5min-routine", hrefAr: "/ar/blog/best-dynamic-stretching-before-gym", labelEn: "A five-minute warm-up before lifting", labelAr: "إحماء ديناميكي قبل الجيم" },
      { hrefEn: "/programs/home-beginner-fullbody", hrefAr: "/ar/programs/home-beginner-fullbody", labelEn: "Beginner home full-body program", labelAr: "برنامج الجسم الكامل المنزلي للمبتدئين" },
    ],
  },

  "rocket-jump": {
    intro: {
      en: "Feet shoulder-width apart, arms close to the body, a half squat, then an explosion upward until the whole body is stretched tall and the hands reach overhead — that is the rocket jump in the row's three steps, finished with the instruction to absorb the landing through the legs. The library names the quads as primary with the calves and hamstrings as seconds, and grades it for beginners because no equipment and no skill beyond a squat is needed. The reach is what makes it a rocket rather than a plain squat jump: the arms finishing overhead turn the jump into a full-length stretch of the body at the top.",
      ar: "القدمان بعرض الكتفين، والذراعان قريبتان من الجسم، ثم قرفصاء نصفية، ثم انفجار إلى أعلى حتى يمتد الجسم كله طويلًا وتبلغ اليدان فوق الرأس؛ هذه هي قفزة الصاروخ في خطوات السطر الثلاث، وتُختم بتعليمة امتصاص الهبوط بالساقين. وتسمي المكتبة الرباعية أساسية والسمانة والأوتار مساعدة، وتضعها في مستوى المبتدئين لأنها لا تحتاج عتادًا ولا مهارة تتجاوز السكوات. والمدّ هو ما يجعلها صاروخًا لا قفزة سكوات عادية: فامتداد الذراعين فوق الرأس يحول القفزة إلى تمدد كامل للجسم في القمة.",
    },
    sections: {
      en: {
        muscles: "The quads supply the take-off: the half squat the row prescribes pre-loads them, and they extend the knee to drive the floor away. The calves add the final push at the ankle, and the hamstrings help the hip extend as the body rises — the two seconds the library lists. On landing everything reverses: the quads and hamstrings absorb the body's weight as the knees bend, which is the portion the row calls absorbing through the legs. The reach overhead also stretches the front of the body and the shoulders at the exact moment the legs reach full extension.",
        mistakes: [
          { error: "Dropping into a deep squat before jumping.", fix: "The row says halfway; a deep squat slows the take-off, turns a jump into a leg press, and makes the landing harder to absorb." },
          { error: "Landing with straight legs or on the heels.", fix: "Land softly on the balls of the feet with the knees bent, as the absorb-through-the-legs step directs; a straight-legged landing sends the impact into the lower back." },
          { error: "Leaving the arms behind.", fix: "Reach overhead as far as possible on every jump — the arms are half the rocket, and a jump with the hands at the hips is a different exercise." },
          { error: "Letting the knees collapse inward on the landing.", fix: "Track the knees over the toes, as the library's tip for the legs asks; an inward collapse under landing forces is where most jump injuries begin." },
        ],
        alternatives: "The jump family in this library climbs by difficulty. The star jump adds the arm-and-leg spread; the bodyweight squat jump keeps the hands in place for a simpler landing; the box jump pages teach landing on a raised surface. For anyone not yet ready for impact, a bodyweight squat rising onto the toes gives the same full-extension reach without leaving the ground. Our home muscle-building program uses bodyweight jumps as the power primer on leg days.",
        progression: "Height is the measure. Begin with jumps that clear the ground by a few centimetres, concentrating on the full reach and a silent landing, and let the height grow as long as the landing stays quiet. The next rungs are more jumps per set, then a pause in the half squat before take-off to remove the bounce, then continuous jumps with no pause at all. Advanced trainees reach with a light medicine ball held in both hands — only after twenty clean bodyweight jumps in a row.",
        programming: "Three or four sets of five to eight jumps, with a minute or more of rest so each jump stays maximal, is a typical prescription; as a warm-up primer, two sets of five before the main lift is plenty. Place the jumps before the strength work, while the legs are fresh, or in a conditioning circuit where the goal is effort rather than height. Because every jump is a landing, limit the total to roughly twenty to thirty in a session when new, and choose a forgiving surface — a sprung floor, a rubber mat or firm grass is kinder than concrete. End the set when the landings lose their quiet.",
        safety: "The landing is where the risk lives. Bend the knees on touch-down and keep them over the toes, and choose a surface with some give. Anyone new to jumping should earn a quiet bodyweight squat and a stable single-leg stand before adding impact, and anyone with a knee, hip or ankle injury still being treated should leave jumping out until the treating practitioner clears it. Sharp joint pain during a jump, as opposed to the effort of the muscles, ends the set.",
      },
      ar: {
        muscles: "الرباعية تغذي الانطلاق: فالقرفصاء النصفية التي يصفها السطر تحملها مسبقًا، وهي تمدّ الركبة لتدفع الأرض بعيدًا. وتضيف السمانة الدفعة الأخيرة عند الكاحل، وتساعد الأوتار على مدّ الورك مع ارتفاع الجسم، وهما المساعدان اللذان تذكرهما المكتبة. وعند الهبوط ينعكس كل شيء: تمتص الرباعية والأوتار وزن الجسم مع ثني الركبتين، وهذا هو الجزء الذي يسميه السطر امتصاص الهبوط بالساقين. والمدّ فوق الرأس يمدد مقدمة الجسم والكتفين في اللحظة نفسها التي تبلغ فيها الساقان امتدادها الكامل.",
        mistakes: [
          { error: "النزول إلى قرفصاء عميقة قبل القفز.", fix: "يقول السطر نصف قرفصاء؛ فالقرفصاء العميقة تبطئ الانطلاق، وتحول القفزة إلى ضغط بالرجلين، وتجعل الهبوط أصعب امتصاصًا." },
          { error: "الهبوط بساقين مستقيمتين أو على الكعبين.", fix: "اهبط بهدوء على أمشاط القدمين والركبتان مثنيتان كما توجه خطوة الامتصاص بالساقين؛ فالهبوط بساقين مستقيمتين يرسل الصدمة إلى أسفل الظهر." },
          { error: "ترك الذراعين خلف الجسم.", fix: "مدّ الذراعين فوق الرأس إلى أبعد حد في كل قفزة؛ فالذراعان نصف الصاروخ، والقفزة واليدان على الوركين تمرين آخر." },
          { error: "انهيار الركبتين إلى الداخل عند الهبوط.", fix: "أبقِ الركبتين فوق أصابع القدمين كما تنصح نصيحة المكتبة للأرجل؛ فالانهيار إلى الداخل تحت قوى الهبوط هو حيث تبدأ معظم إصابات القفز." },
        ],
        alternatives: "تتدرج عائلة القفز في هذه المكتبة بالصعوبة. قفزة النجمة تضيف فتح الذراعين والساقين، وسكوات القفز بوزن الجسم يبقي اليدين مكانهما لهبوط أبسط، وصفحات القفز على الصندوق تعلم الهبوط على سطح مرتفع. ومن لم يبلغ بعد مستوى الصدمة فسكوات بوزن الجسم مع الصعود على أطراف الأصابع تمنحه المدّ الكامل نفسه دون مغادرة الأرض. ويستعمل برنامج بناء العضلات المنزلي لدينا القفز بوزن الجسم تشغيلًا للقدرة في أيام الأرجل.",
        progression: "الارتفاع هو المقياس. ابدأ بقفزات تفارق الأرض بضعة سنتيمترات مع التركيز على المدّ الكامل والهبوط الصامت، ودع الارتفاع ينمو ما بقي الهبوط هادئًا. والدرجات التالية زيادة عدد القفزات في المجموعة، ثم توقف في القرفصاء النصفية قبل الانطلاق لإزالة الارتداد، ثم قفزات متواصلة بلا توقف على الإطلاق. ويضيف المتدربون المتقدمون مدًّا بكرة طبية خفيفة ممسكة باليدين، بعد عشرين قفزة نظيفة بوزن الجسم متتالية فقط.",
        programming: "ثلاث أو أربع مجموعات من خمس إلى ثماني قفزات، براحة دقيقة أو أكثر لتبقى كل قفزة بأقصى جهد، وصفة معتادة؛ وكتشغيل في الإحماء تكفي مجموعتان من خمس قبل الرفعة الرئيسة. ضع القفزات قبل عمل القوة والساقان طازجتان، أو في دائرة لياقة يكون الهدف فيها الجهد لا الارتفاع. ولأن كل قفزة هبوط، حدّد الإجمالي بنحو عشرين إلى ثلاثين في الجلسة وأنت جديد، واختر سطحًا متسامحًا؛ فالأرض المرنة أو الحصيرة المطاطية أو العشب الصلب ألطف من الخرسانة. وأنهِ المجموعة حين تفقد الهبوطات هدوءها.",
        safety: "المخاطر تسكن في الهبوط. اثنِ الركبتين عند الملامسة وأبقِهما فوق أصابع القدمين، واختر سطحًا فيه مرونة. ومن هو جديد على القفز فليكسب أولًا سكوات بوزن الجسم هادئة ووقوفًا ثابتًا على ساق واحدة قبل أن يضيف الصدمة، ومن لديه إصابة في الركبة أو الورك أو الكاحل ما تزال قيد العلاج فليترك القفز حتى يأذن له من يعالجه. والألم الحاد في المفصل أثناء القفز، خلاف جهد العضلات، ينهي المجموعة.",
      },
    },
    faq: {
      en: [
        { q: "What is a rocket jump?", a: "A vertical jump from a half squat with the arms reaching overhead at the top, landed softly through bent legs. The library lists it for beginners with the quads as the primary muscle and the calves and hamstrings as seconds." },
        { q: "How is it different from a squat jump?", a: "The depth and the reach. The rocket jump starts from a half squat and finishes with the hands as high as possible; a squat jump usually drops lower and leaves the arms where they are. The reach makes the rocket jump a full-body stretch at the top." },
        { q: "Does it burn fat or build muscle?", a: "Neither on its own — it is a power and conditioning drill that raises the heart rate quickly and teaches the legs to produce force fast. Pair it with strength work and a sensible diet for body-composition goals." },
        { q: "How many should I do?", a: "Five to eight per set for three or four sets with full rest is plenty when new. Quality matters more than count: every jump should reach full extension and every landing should be quiet." },
      ],
      ar: [
        { q: "ما قفزة الصاروخ؟", a: "قفزة رأسية من قرفصاء نصفية مع مدّ الذراعين فوق الرأس في القمة، وتهبط بهدوء عبر ساقين مثنيتين. وتضعها المكتبة للمبتدئين والرباعية عضلتها الأساسية والسمانة والأوتار مساعدة." },
        { q: "كيف تختلف عن سكوات القفز؟", a: "بالعمق والمدّ. تبدأ قفزة الصاروخ من قرفصاء نصفية وتنتهي واليدان في أعلى ما يمكن؛ وسكوات القفز ينزل عادة أعمق ويترك الذراعين في مكانهما. والمدّ يجعل قفزة الصاروخ تمددًا كاملًا للجسم في القمة." },
        { q: "هل تحرق الدهون أم تبني العضلات؟", a: "لا هذا ولا ذاك وحدها؛ فهي تمرين قدرة ولياقة يرفع النبض سريعًا ويعلم الساقين إنتاج القوة بسرعة. فأقرنها بعمل قوة ونظام غذائي معتدل لأهداف تكوين الجسم." },
        { q: "كم قفزة أؤدي؟", a: "من خمس إلى ثماني في المجموعة، في ثلاث أو أربع مجموعات براحة كاملة، وهذا كافٍ وأنت جديد. الجودة أهم من العدد: فكل قفزة تصل إلى المدّ الكامل وكل هبوط يكون هادئًا." },
      ],
    },
    links: [
      { hrefEn: "/exercises/freehand-jump-squat", hrefAr: "/ar/exercises/freehand-jump-squat", labelEn: "Bodyweight squat jump — the lower-start cousin", labelAr: "سكوات القفز بوزن الجسم — القريب ذو الانطلاقة الأعمق" },
      { hrefEn: "/blog/home-muscle-building-no-equipment-guide", hrefAr: "/ar/blog/home-muscle-building-guide-no-equipment", labelEn: "Building muscle at home with no equipment", labelAr: "بناء العضلات في المنزل بلا عتاد" },
      { hrefEn: "/programs/home-fat-loss-hiit", hrefAr: "/ar/programs/home-fat-loss-hiit", labelEn: "Home fat-loss program with jump work", labelAr: "برنامج إنقاص الدهون المنزلي بتمارين القفز" },
    ],
  },

  "sled-push": {
    intro: {
      en: "Load the sled, plant both hands on the handles with the arms straight, lean in, and drive it forward as fast as the legs will go — that is the sled push, and the row says nearly all of it in two steps. What makes the page more than a quad exercise is the posture: because the body leans into the sled with the arms fully extended, the chest and triceps hold the pushing frame while the hips and knees extend stride after stride, which is why the library lists five secondary muscles — calves, chest, glutes, hamstrings and triceps — behind the quads. It is graded beginner-level, yet a loaded sled humbles almost everyone within twenty metres.",
      ar: "حمّل الزحافة، وثبّت اليدين على المقبضين والذراعان مستقيمتان، وامضِ في ميل نحوها، وادفعها إلى الأمام بأسرع ما تسمح به الساقان؛ هذا هو دفع الزحافة، ويقول السطر كل ذلك تقريبًا في خطوتين. وما يجعل الصفحة أكثر من تمرين رباعية هو الوضعية: فلأن الجسم يميل نحو الزحافة والذراعان ممدودتان تمامًا، يحمل الصدر والترايسبس هيكل الدفع بينما يمدّ الوركان والركبتان خطوة بعد خطوة، ولهذا تسجل المكتبة خمس عضلات مساعدة خلف الرباعية: السمانة والصدر والألويات والأوتار والترايسبس. وهي مصنفة للمبتدئين، ومع ذلك تُذلّ الزحافة المحملة أغلب الناس في أقل من عشرين مترًا.",
    },
    sections: {
      en: {
        muscles: "The quads extend the knee on every stride and carry the primary billing. The glutes and hamstrings extend the hip behind each step — the row points at exactly this when it speaks of extending the hips and knees to strengthen the posterior chain — and the calves add the last of each push through the toes. The upper body is not passive: the chest and triceps keep the arms locked out and the body leaning, so the force from the legs travels into the sled rather than being lost in a bent elbow. Nothing moves quickly except the legs, and even they move in short, rapid steps rather than long ones.",
        mistakes: [
          { error: "Bending the elbows and letting the chest drop onto the handles.", fix: "Keep the arms fully extended, as the row directs; bent elbows turn a sled push into a standing bench press and drop the torso into a crouch." },
          { error: "Standing too tall behind the sled.", fix: "Take the athletic, leaning posture the row describes — a low drive angle lets the legs push horizontally instead of lifting the sled upward." },
          { error: "Taking long lunging strides.", fix: "Push with short, quick steps, driving through the whole foot each time, as the library's leg tip asks; long strides stall the sled between efforts." },
          { error: "Loading the sled for strength instead of speed.", fix: "The row says to push as fast as possible; choose a load that keeps the stride quick, and add plates only when the same distance gets faster rather than slower." },
        ],
        alternatives: "Sled work has several faces in this library. The prowler sprint is the same push at a run; the backward drag reverses direction so the quads lead with the body leaning back; the harness version drags the sled from straps worn over the shoulders; the bear-crawl version crawls low between loads. Without a sled, the power-stairs drill or the bodyweight walking lunge gives a similar leg drive, and the leg press trains the extension pattern heavy and supported. Our guide to scheduling cardio explains where conditioning like this fits around lifting.",
        progression: "Build distance before load, and load before speed. Start with a modest weight for trips of about twenty metres until the posture and the short stride hold for the whole trip; then add plates in small jumps at the same distance; then shorten the rest or lengthen the lane. Advanced lifters alternate heavy slow pushes with light fast ones across the week — the heavy trip trains strength, the light trip trains speed, and the row's instruction to push as fast as possible applies to both at their own load.",
        programming: "Three to five trips, each between fifteen and thirty metres, with two to three minutes between them, is a typical conditioning dose; for a strength finisher, fewer trips at a heavier load with full rest. Sled pushes fit after the day's leg work or on a separate conditioning day; because there is no lowering phase to control, many coaches favour them on days when the legs are already sore. Record the time per trip so progress shows up as a number rather than a feeling.",
        safety: "Clear the lane and know the turn-around point before the first loaded trip. Keep the arms straight and the neck in line with the torso rather than craning up or dropping the head. The load should never be so heavy that the heels lift and the back rounds — that is a strength session wearing a conditioning costume, and it is how the lower back gets involved in a movement that otherwise leaves it alone. Stop a trip early rather than letting the posture collapse in the last five metres.",
      },
      ar: {
        muscles: "تمدّ الرباعية الركبة في كل خطوة وتحمل الفاتورة الأساسية. وتمدّ الألويات والأوتار الورك خلف كل خطوة، وهذا ما يشير إليه السطر تمامًا حين يتحدث عن مدّ الوركين والركبتين لتقوية السلسلة الخلفية، وتنهي السمانة كل دفعة عند الأصابع. وليس أعلى الجسم سلبيًا: فالصدر والترايسبس يبقيان الذراعين ممدودتين والجسم مائلًا، فتنتقل قوة الساقين إلى الزحافة بدل أن تضيع في مرفق مثني. لا شيء يتحرك بسرعة سوى الساقين، وحتى هما تتحركان بخطوات قصيرة سريعة لا طويلة.",
        mistakes: [
          { error: "ثني المرفقين وإسقاط الصدر على المقبضين.", fix: "أبقِ الذراعين ممدودتين تمامًا كما يوجه السطر؛ فالمرفقان المثنيان يحولان دفع الزحافة إلى ضغط بنش واقفًا ويسقطان الجذع في قرفصاء." },
          { error: "الوقوف منتصبًا أكثر من اللازم خلف الزحافة.", fix: "اتخذ الوضع الرياضي المائل الذي يصفه السطر؛ فزاوية الدفع المنخفضة تدع الساقين تدفعان أفقيًا بدل أن ترفعا الزحافة." },
          { error: "خطوات طويلة متهادية.", fix: "ادفع بخطوات قصيرة سريعة، وبالقدم كلها في كل مرة كما تنصح نصيحة المكتبة للأرجل؛ فالخطوات الطويلة توقف الزحافة بين المحاولات." },
          { error: "تحميل الزحافة للقوة بدل السرعة.", fix: "يقول السطر ادفع بأسرع ما يمكن؛ اختر حملًا يبقي الخطوة سريعة، ولا تضف الأقراص إلا حين تصبح المسافة نفسها أسرع لا أبطأ." },
        ],
        alternatives: "لعمل الزحافة عدة أوجه في هذه المكتبة. العدو بالبرويلر، أي الزحافة، هو الدفع نفسه لكن بسرعة عدو، والجر للخلف يعكس الاتجاه فتقود الرباعية والجسم مائل إلى الخلف، والنسخة بالحزام تسحب الزحافة من أحزمة تُلبس فوق الكتفين، ونسخة زحف الدب تزحف منخفضة بين الحمولات. وبلا زحافة يعطي تمرين درج القدرة أو الطعن المتحرك بوزن الجسم دفعًا مشابهًا للساقين، ويدرب الضغط بالرجلين نمط المدّ بحمل كبير ومساندة. ويشرح دليل جدولة الكارديو لدينا أين يجلس عمل اللياقة كهذا حول رفع الأثقال.",
        progression: "ابنِ المسافة قبل الحمل، والحمل قبل السرعة. ابدأ بوزن معتدل لرحلات من نحو عشرين مترًا حتى تثبت الوضعية والخطوة القصيرة طوال الرحلة؛ ثم أضف الأقراص بقفزات صغيرة والمسافة نفسها؛ ثم قلّل الراحة أو أطل الممر. ويبدل المتقدمون بين دفعات ثقيلة بطيئة وخفيفة سريعة عبر الأسبوع: فالرحلة الثقيلة تدرب القوة والخفيفة تدرب السرعة، وتعليمة السطر بالدفع بأسرع ما يمكن تسري على كلتيهما بحملها الخاص.",
        programming: "ثلاث إلى خمس رحلات، تتراوح كل منها بين خمسة عشر وثلاثين مترًا، ويفصل بينها دقيقتان إلى ثلاث، جرعة لياقة معتادة؛ ومن أراد ختامًا للقوة فأقل رحلات بحمل أثقل وراحة كاملة. ويجلس دفع الزحافة في نهاية جلسة أرجل أو في يوم لياقة منفصل؛ ولأنه لا توجد مرحلة إنزال يتحكم بها الجسم يفضله كثير من المدربين في الأيام التي تكون فيها الساقان متألمة أصلًا. وسجّل زمن كل رحلة ليظهر التقدم رقمًا لا إحساسًا.",
        safety: "أخلِ الممر واعرف نقطة الالتفات قبل أول رحلة محملة. وأبقِ الذراعين مستقيمتين والرقبة على خط الجذع بدل رفعها أو إسقاطها. ولا ينبغي أن يكون الحمل أثقل من أن ترتفع الكعبان وينحني الظهر؛ فتلك جلسة قوة بزي لياقة، وهكذا يتدخل أسفل الظهر في حركة تتركه بطبيعتها وشأنه. وأوقف الرحلة مبكرًا بدل أن تنهار الوضعية في آخر خمسة أمتار.",
      },
    },
    faq: {
      en: [
        { q: "What muscles does the sled push work?", a: "The quads lead, with the calves, chest, glutes, hamstrings and triceps listed as seconds. The glutes and hamstrings extend the hips with each stride, and the chest and triceps hold the arms extended so the legs' push reaches the sled." },
        { q: "How heavy should the sled be?", a: "Heavy enough to feel resistance, light enough to move as fast as possible — the row's own instruction. Most beginners start with one or two plates on turf and adjust from how the first trip feels." },
        { q: "Is the sled push good for fat loss?", a: "It is hard conditioning: a loaded sled raises the heart rate quickly because the whole body works. It fits well inside interval sessions, which our fat-loss programs schedule alongside strength training." },
        { q: "Why should my arms stay straight?", a: "The row asks for the arms fully extended so the chest and triceps hold the pushing frame; bent elbows absorb force that should be travelling from the legs into the sled." },
      ],
      ar: [
        { q: "ما العضلات التي يعملها دفع الزحافة؟", a: "تقود الرباعية، والسمانة والصدر والألويات والأوتار والترايسبس مساعدة. فالألويات والأوتار تمدّ الوركين مع كل خطوة، والصدر والترايسبس يبقيان الذراعين ممدودتين ليصل دفع الساقين إلى الزحافة." },
        { q: "كم يجب أن يكون وزن الزحافة؟", a: "ثقيلًا بما تشعر بالمقاومة، وخفيفًا بما تتحرك بأسرع ما يمكن، وهذه تعليمة السطر نفسها. يبدأ أغلب المبتدئين بقرص أو قرصين على أرض عشبية ويعدلون وفق إحساس أول رحلة." },
        { q: "هل ينفع دفع الزحافة لإنقاص الدهون؟", a: "هو عمل لياقة شاق: فالزحافة المحملة ترفع النبض سريعًا لأن الجسم كله يعمل. وهو يصلح داخل جلسات الفترات، وهي ما تجدوله برامج إنقاص الدهون لدينا بجانب تمرين القوة." },
        { q: "لماذا ينبغي أن تبقى ذراعاي مستقيمتين؟", a: "يطلب السطر ذراعين ممدودتين تمامًا ليحمل الصدر والترايسبس هيكل الدفع؛ فالمرفقان المثنيان يمتصان قوة كان ينبغي أن تنتقل من الساقين إلى الزحافة." },
      ],
    },
    links: [
      { hrefEn: "/exercises/sled-drag-harness", hrefAr: "/ar/exercises/sled-drag-harness", labelEn: "Harness sled drag — pulling instead of pushing", labelAr: "جر الزحافة بالحزام — السحب بدل الدفع" },
      { hrefEn: "/blog/schedule-cardio-muscle-gain-guide", hrefAr: "/ar/blog/cardio-scheduling-muscle-gain-guide", labelEn: "Scheduling cardio around your lifting", labelAr: "جدولة تمارين اللياقة القلبية حول رفع الأثقال" },
      { hrefEn: "/programs/home-fat-loss-hiit", hrefAr: "/ar/programs/home-fat-loss-hiit", labelEn: "Fat-loss program with interval conditioning", labelAr: "برنامج إنقاص الدهون بلياقة الفترات" },
    ],
  },

  "leverage-deadlift": {
    intro: {
      en: "Step between the handles of a leverage machine, take the bottom handles in a comfortable grip, sink the hips as you breathe in, look forward with the chest up — that is the setup the row describes, and it is all a lifter needs: the lever arm and its pins do the rest, loading a fixed path that the body drives rather than steers. The library bills the quads as primary with the glutes and hamstrings as seconds and grades the movement for beginners, which is the point of the machine: it teaches the hip-and-knee drive of a deadlift without asking the hands, the grip or the balance to keep a bar on a straight line. It is a hinge, not a squat — but one where the knees share the work with the hips.",
      ar: "قف بين مقابض جهاز الرافعة، وأمسك المقابض السفلية بقبضة مريحة، واخفض الوركين وأنت تأخذ شهيقًا، وانظر إلى الأمام والصدر مرفوع؛ هذا هو الإعداد الذي يصفه السطر، وهو كل ما يحتاجه الرافع: فذراع الرافعة ودبابيسها تتولى الباقي، وتحمل مسارًا ثابتًا يدفعه الجسم لا يقوده. وتجعل المكتبة الرباعية أساسية والألويات والأوتار مساعدة، وتصنف الحركة للمبتدئين، وهذا هو غرض الجهاز: فهو يعلّم دفع الورك والركبة في الديدلفت دون أن يطلب من اليدين أو القبضة أو التوازن إبقاء بار على خط مستقيم. إنها مفصلة لا سكوات، لكنها مفصلة يتقاسم فيها الركبتان العمل مع الوركين.",
    },
    sections: {
      en: {
        muscles: "The quads take the primary role because the handles sit at the sides of the body rather than in front: the torso stays upright, the knees stay bent for longer, and the thighs extend the knee as the weight rises. The glutes and hamstrings — the library's seconds — extend the hips to bring the torso upright at the top and work hardest in the second half of the lift. The machine's lever keeps the load on a fixed path, so the muscles do not also have to balance it; the effort goes into the drive, which is why a beginner can learn the pattern here before touching a bar.",
        mistakes: [
          { error: "Starting with the hips high and the chest dropped.", fix: "Lower the hips as you take your breath, as the row directs, and keep the chest up — high hips turn the lift into a stiff-legged pull the lower back has to finish." },
          { error: "Jerking the weight off the pins.", fix: "Take the slack out of the handles first, then drive; a jerk at the start loses the chest-up position before the lift has begun." },
          { error: "Pulling with the arms instead of driving with the legs.", fix: "Think of the hands as hooks on the handles and the feet as the engine; if the elbows bend, the arms are doing work the glutes and quads should own." },
          { error: "Letting the lever arm crash down between reps.", fix: "Return the weight to the starting position under control, as the row's last step says; a dropped arm teaches nothing and punishes the pins." },
        ],
        alternatives: "The hinge family in this library spans free-weight and machine versions. The Romanian deadlift trains the glutes and hamstrings with the bar close to the legs; the trap-bar deadlift puts the lifter between the handles just as this machine does, with a barbell's balance demand added; the cable deadlift uses a low pulley for a lighter, smoother load. For anyone without a leverage machine, the straight-legged dumbbell deadlift or the good-morning off pins covers the same drive. Our beginner gym program teaches the hinge pattern in its first weeks.",
        progression: "The pins make progression simple: add the smallest increment the machine offers once the top of the lift stays clean on every rep of every set. Before adding weight, though, earn the start — hips down, chest up, eyes forward, breath in — so that the position is identical on rep one and rep ten. Advanced trainees add a pause with the weight just off the pins or a slow three-count return; the lever's fixed path makes those variations easier to explore than on a free bar.",
        programming: "Three or four sets of eight to twelve repetitions with about two minutes of rest is a typical prescription; because the machine removes the balance demand, the reps can be stricter and the load steadier than with a bar. Place it as the main hinge of a lower-body day for beginners, or as a secondary movement after squats for experienced lifters who want the hinge pattern without the balance demands of a free bar. Breathe in at the bottom, as the row describes, and let the breath out steadily as the lever rises rather than holding it through the whole rep.",
        safety: "The pins and the lever arm are the machine's safety, but only if they are used: set the weight before stepping between the handles, and never adjust a pin while the arm is loaded. The lower back is the structure to watch — keep the chest up and the hips down from the first pull, and end the set when either position starts to slide. Anyone with a lower-back complaint being treated should have the hinge pattern cleared by the treating practitioner before loading it.",
      },
      ar: {
        muscles: "الرباعية تتولى الدور الأساسي لأن المقابض تجلس على جانبي الجسم لا أمامه: فيبقى الجذع منتصبًا، وتبقى الركبتان مثنيتين وقتًا أطول، وتمدّ الفوخذ الركبة مع ارتفاع الوزن. والألويات والأوتار، مساعدا المكتبة، تمدّ الوركين ليعود الجذع منتصبًا في القمة وتعملان أشد ما تعملان في النصف الأخير من الرفعة. وذراع الجهاز يثبت مسار الحمل، فلا يتعين على العضلات أن توازنه أيضًا؛ ويذهب الجهد كله إلى الدفع، ولهذا يستطيع المبتدئ تعلم النمط هنا قبل أن يمس بارًا.",
        mistakes: [
          { error: "البدء بوركين مرتفعين وصدر ساقط.", fix: "اخفض الوركين وأنت تأخذ شهيقًا كما يوجه السطر، وأبقِ الصدر مرفوعًا؛ فالوركان المرتفعان يحولان الرفعة إلى شدّ بساقين مستقيمتين يتعين على أسفل الظهر إنهاؤه." },
          { error: "خطف الوزن عن الدبابيس.", fix: "اشدد القبضة على المقابض أولًا ثم ادفع؛ فالخطف في البداية يفقدك وضعية الصدر المرفوع قبل أن تبدأ الرفعة." },
          { error: "السحب بالذراعين بدل الدفع بالساقين.", fix: "اعتبر اليدين خطاطيف على المقبضين والقدمين محرك؛ فإذا انثنى المرفقان فالذراعان تقومان بعمل ينبغي أن تملكه الألويات والرباعية." },
          { error: "ترك ذراع الجهاز يهبط بارتطام بين التكرارات.", fix: "أعد الوزن إلى وضع البداية بضبط كما تقول خطوة السطر الأخيرة؛ فالذراع المُسقَط لا يعلّم شيئًا ويؤذي الدبابيس." },
        ],
        alternatives: "تمتد عائلة المفصلة في هذه المكتبة من الأوزان الحرة إلى الأجهزة. الديدلفت الروماني يدرب الألويات والأوتار والبار لصق الساقين، وديدلفت التراب بار يضع الرافع بين المقابض تمامًا كما يفعل هذا الجهاز مع إضافة توازن البار، والديدلفت بالكيبل يستعمل بكرة منخفضة لحمل أخف وأسلس. ومن لا يجد جهاز رافعة فنسخة الدمبل بساقين مستقيمتين أو جود مورنينج من الدبابيس تغطيان الدفع نفسه. ويعلم برنامج المبتدئين في الصالة لدينا نمط المفصلة في أسابيعه الأولى.",
        progression: "تجعل الدبابيس التقدم بسيطًا: أضف أصغر زيادة يوفرها الجهاز متى بقيت قمة الرفعة نظيفة في كل تكرار من كل مجموعة. وقبل إضافة الوزن اكسب البداية، وركان منخفضان وصدر مرفوع وعينان إلى الأمام وشهيق داخل، بحيث تكون الوضعية واحدة في التكرار الأول والعاشر. ويضيف المتدربون المتقدمون توقفًا والوزن خارج الدبابيس بقليل، أو عودة بثلاث عدّات بطيئة؛ فمسار الذراع الثابت يجعل استكشاف هذه الاختلافات أسهل منه مع بار حر.",
        programming: "ثلاث أو أربع مجموعات من ثماني إلى اثني عشر تكرارًا براحة نحو دقيقتين وصفة معتادة؛ ولأن الجهاز يزيل طلب التوازن تكون التكرارات أصزم والحمل أثبت منهما مع البار. ضعه مفصلة رئيسة في يوم أرجل للمبتدئ، أو حركة ثانوية بعد السكوات لمن يريدون نمط المفصلة دون طلبات التوازن التي يفرضها البار الحر. وخذ شهيقًا في القاع كما يصف السطر، وأخرج النفس بانتظام مع ارتفاع الذراع بدل حبسه طوال التكرار. ومن وجد التكرار الأخير يفقد الصدر المرفوع فليكتفِ بآخر تكرار نظيف ويؤجل الزيادة إلى الجلسة التالية؛ فالجهاز يعلّم الوضعية، والوضعية هي التي تُختبر لا الوزن.",
        safety: "الدبابيس وذراع الجهاز هما أمان الجهاز، بشرط استعمالهما: اضبط الوزن قبل أن تقف بين المقابض، ولا تغيّر دبوسًا والذراع محملة. وأسفل الظهر هو البنية المراقبة؛ فأبقِ الصدر مرفوعًا والوركين منخفضين من أول سحب، وأنهِ المجموعة متى بدأت إحدى الوضعيتين بالانزلاق. ومن يعالج شكوى في أسفل الظهر فليستأذن من يعالجه قبل أن يحمل نمط المفصلة.",
      },
    },
    faq: {
      en: [
        { q: "Is the leverage deadlift the same as a barbell deadlift?", a: "It uses the same hip-and-knee drive, but the lever machine fixes the path and puts the handles at your sides. The library bills the quads as primary with the glutes and hamstrings as seconds, which reflects a more upright torso than a barbell in front of the legs allows." },
        { q: "Which handles should I hold?", a: "The bottom ones, with a comfortable grip, as the row specifies. Standing directly between the handles keeps the load centred so neither side of the body has to fight a tilt." },
        { q: "How do I breathe during the lift?", a: "The row says to lower the hips as you take a breath — inhale in the starting position, then exhale steadily as you drive the weight up rather than holding the breath through the rep." },
        { q: "Is it good for beginners?", a: "Yes — the library grades it beginner-level. The fixed path removes the balance and technique demands of a free bar, so a new lifter can learn the hinge with the chest up and the hips down before progressing to a barbell." },
      ],
      ar: [
        { q: "هل الديدلفت بالجهاز مثل الديدلفت بالبار؟", a: "يستعمل دفع الورك والركبة نفسه، لكن جهاز الرافعة يثبت المسار ويضع المقابض على جانبيك. وتجعل المكتبة الرباعية أساسية والألويات والأوتار مساعدة، وهذا يعكس جذعًا أكثر انتصابًا مما يكون مع بار أمام الساقين." },
        { q: "أي مقابض أمسك؟", a: "السفلية، بقبضة مريحة كما يحدد السطر. والوقوف مباشرة بين المقابض يبقي الحمل في المنتصف فلا يضطر أي من جانبي الجسم إلى مقاومة ميل." },
        { q: "كيف أتنفس أثناء الرفعة؟", a: "يقول السطر اخفض الوركين وأنت تأخذ شهيقًا، فخذ النفس في وضع البداية ثم أخرجه بانتظام وأنت تدفع الوزن إلى أعلى بدل حبسه طوال التكرار." },
        { q: "هل ينفع للمبتدئين؟", a: "نعم؛ فالمكتبة تصنفه في مستوى المبتدئين. والمسار الثابت يزيل طلبات التوازن والتقنية التي يفرضها البار الحر، فيتعلم الرافع الجديد المفصلة والصدر مرفوع والوركان منخفضان قبل أن ينتقل إلى البار." },
      ],
    },
    links: [
      { hrefEn: "/exercises/trap-bar-deadlift", hrefAr: "/ar/exercises/trap-bar-deadlift", labelEn: "Trap-bar deadlift — between the handles with a bar", labelAr: "ديدلفت التراب بار — بين المقابض ببار" },
      { hrefEn: "/programs/gym-beginner-fullbody", hrefAr: "/ar/programs/gym-beginner-fullbody", labelEn: "Beginner gym full-body program", labelAr: "برنامج الجسم الكامل في الصالة للمبتدئين" },
      { hrefEn: "/blog/12-week-progressive-overload-intermediate", hrefAr: "/ar/blog/12-week-progressive-overload-intermediate-guide", labelEn: "Progressive overload over twelve weeks", labelAr: "الزيادة التدريجية على مدى اثني عشر أسبوعًا" },
    ],
  },

  "anterior-tibialis-smr": {
    intro: {
      en: "Sit on the floor with the knees bent and the feet flat, take a muscle roller or even a kitchen rolling pin, and press it along the muscles on the outside of the shin from just below the knee to just above the ankle, stopping on any tender point for ten to thirty seconds — that is the whole method in the row's two steps. The library files the movement under calves, because the muscle being worked sits on the shin's outer edge rather than on the calf's bulge at the back, and grades it intermediate: nothing about the technique is hard, but the spot itself is bony and sensitive, which takes some care. This is self-massage, not stretching and not strengthening; its job is to loosen a muscle that walking, running and cycling all use on every stride.",
      ar: "اجلس على الأرض والركبتان مثنيتان والقدمان مسطحتان، وخذ أسطوانة تدليك العضلات أو حتى شوبك عجين، واضغط بها على عضلات الجانب الخارجي للساق من أسفل الركبة قليلًا إلى فوق الكاحل، وتوقف عند أي نقطة متألمة من عشر إلى ثلاثين ثانية؛ هذه هي الطريقة كلها في خطوتي السطر. وتضع المكتبة الحركة تحت السمانة، لأن العضلة العاملة تجلس على الحافة الخارجية للساق لا على انتفاخ السمانة في المؤخرة، وتصنفها متوسطة: فلا شيء في التقنية صعب، لكن الموضع نفسه عظمي وحساس ويحتاج بعض الحذر. هذا تدليك ذاتي لا تمدد ولا تقوية؛ ومهمته تليين عضلة يستعملها المشي والجري وركوب الدراجة في كل خطوة.",
    },
    sections: {
      en: {
        muscles: "The muscle under the roller is the tibialis anterior — the band that runs down the outer edge of the shin bone and lifts the foot toward the shin. The row calls the territory the outside of the shins, which is exactly where this muscle sits, and the library's calf billing is a filing decision rather than an anatomical one. Every time the foot clears the ground in a stride this muscle contracts, so runners, walkers and cyclists — whose toes drop on every up-stroke — feel it after a long session. Rolling addresses the muscle belly and the tissue around it; the shin bone itself has no muscle over its sharp front edge and is never a target.",
        mistakes: [
          { error: "Rolling straight over the shin bone.", fix: "Shift the roller to the outer edge of the shin, where the muscle lives, as the row directs; the bone's front crest has no padding, and rolling it only bruises." },
          { error: "Pressing hard enough to make the leg flinch.", fix: "Use a pressure you can breathe through — enough to feel the tissue, light enough that the muscle does not guard against you; the row's ten to thirty second holds work only if the muscle can relax." },
          { error: "Sweeping quickly up and down without pausing.", fix: "Work from just below the knee to above the ankle in short sections and pause on tender points for ten to thirty seconds, as the row prescribes; speed skips the spots that need the time." },
          { error: "Rolling a shin that is already painful to walk on.", fix: "Pain when walking or at rest is not a trigger point; it is a reason to stop and have the leg assessed before rolling anything." },
        ],
        alternatives: "Self-release for the lower leg comes in several pages here. The calves release works the back of the lower leg from the same seated position; the peroneals release targets the muscles on the outer side of the shin beside this one; the posterior tibialis stretch lengthens the deep muscle on the inside. A full-size foam roller is often too wide for this narrow strip, which is why the row itself suggests a muscle roller or a rolling pin; a frozen water bottle wrapped in a towel serves the same narrow shape. Our beginner full-body program places release work at the end of the session.",
        progression: "Release work progresses by sensitivity, not by load. Start with light pressure and short holds of ten seconds, and let the holds lengthen toward the row's thirty-second ceiling as the tender points quiet down. Then move the roller in small circles on one spot, or flex and extend the ankle slowly while holding pressure — movement under pressure is a common next step in self-release practice. A shin that no longer has tender spots needs only occasional maintenance; there is nothing to gain by pressing harder than the first session required.",
        programming: "One to two minutes per shin, once a day or after each session that worked the lower legs, is a common dose; the row's ten to thirty second pauses mean a single pass over three or four spots takes about a minute. Place it after training, on a rest day, or at the end of a warm-up once the legs are already warm. Breathe slowly through the nose during each hold and let the exhale lengthen; a hold ends when the tenderness eases or thirty seconds pass, whichever comes first. Both legs get the same attention even when only one is sore.",
        safety: "Do not roll the bone, the knee or the ankle bones — only the strip of muscle along the shin's outer edge. Skip any area that is bruised, swollen, warm to the touch or painful at rest, and never roll a shin that hurts to walk on; those are reasons for assessment, not massage. Sharp, shooting or tingling sensations during a hold mean the roller is on a nerve or a bone edge; move it a centimetre outward. Anyone with a diagnosed shin injury should follow the advice of the practitioner treating it before adding self-release.",
      },
      ar: {
        muscles: "العضلة تحت الأسطوانة هي الظنبوبية الأمامية، الشريط الذي يمتد على الحافة الخارجية لعظمة الساق ويرفع القدم نحو الساق. ويسمي السطر المنطقة الجانب الخارجي للساق، وهو بالضبط حيث تجلس هذه العضلة، وإدراج المكتبة لها تحت السمانة قرار تصنيف لا تشريح. وكلما ارتفعت القدم عن الأرض في خطوة انقبضت هذه العضلة، لذلك يشعر بها المشاة والعداؤون وراكبو الدراجات، الذين تهبط أطراف أصابعهم مع كل دورة صاعدة، بعد جلسة طويلة. والتدحرج يعالج جسم العضلة والنسيج حوله؛ أما عظمة الساق نفسها فلا عضلة فوق حافتها الأمامية الحادة وليست هدفًا أبدًا.",
        mistakes: [
          { error: "التدحرج مباشرة على عظمة الساق.", fix: "انقل الأسطوانة إلى الحافة الخارجية للساق حيث تسكن العضلة كما يوجه السطر؛ فالحافة الأمامية للعظم بلا وسادة، والتدحرج عليها لا يسبب سوى كدمات." },
          { error: "الضغط بقوة تجعل الساق ترتجف.", fix: "استعمل ضغطًا تستطيع التنفس خلاله، بما يكفي لتشعر بالنسيج وخفيفًا بما لا تقاومك العضلة؛ فتثبيتات العشر إلى الثلاثين ثانية لا تنجح إلا إذا استطاعت العضلة الاسترخاء." },
          { error: "المسح السريع صعودًا وهبوطًا بلا توقف.", fix: "اعمل من أسفل الركبة قليلًا إلى فوق الكاحل في مقاطع قصيرة وتوقف عند النقاط المتألمة من عشر إلى ثلاثين ثانية كما يصف السطر؛ فالسرعة تتخطى البقع التي تحتاج الوقت." },
          { error: "تدليك ساق يؤلمك المشي عليها أصلًا.", fix: "الألم أثناء المشي أو في الراحة ليس نقطة شد؛ بل سبب للتوقف وفحص الساق قبل تدليك أي شيء." },
        ],
        alternatives: "يأتي التحرير الذاتي لأسفل الساق في صفحات عدة هنا. تحرير السمانة يعمل على مؤخرة الساق السفلية من الوضع الجالس نفسه، وتحرير الشظوية يستهدف العضلات على الجانب الخارجي بجوار هذه العضلة، وإطالة الظنبوبية الخلفية تمدد العضلة العميقة على الجانب الداخلي. والأسطوانة الإسفنجية الكاملة العرض كثيرًا ما تكون أعرض من أن تنال هذا الشريط الضيق، ولهذا يقترح السطر نفسه أسطوانة تدليك العضلات أو شوبك العجين؛ وزجاجة ماء مثلجة ملفوفة بمنشفة تعطي الشكل الضيق نفسه. ويضع برنامج المبتدئين المنزلي لدينا عمل التحرير في نهاية الجلسة.",
        progression: "يتقدم عمل التحرير بالحساسية لا بالحمل. ابدأ بضغط خفيف وتثبيتات قصيرة من عشر ثوانٍ، ودع التثبيتات تطول نحو سقف الثلاثين ثانية الذي يذكره السطر كلما هدأت النقاط المتألمة. ثم حرّك الأسطوانة في دوائر صغيرة على البقعة نفسها، أو اثنِ القدم ومدّدها ببطء وأنت ضاغط؛ فالحركة تحت الضغط خطوة تالية شائعة في الممارسة الذاتية. والساق التي لم تعد فيها بقع متألمة تحتاج صيانة عرضية فقط؛ ولا شيء يُكسب بالضغط بأقوى مما تطلبه الجلسة الأولى.",
        programming: "من دقيقة إلى دقيقتين لكل ساق، مرة يوميًا أو بعد كل جلسة عملت فيها الساقان السفليتان، جرعة شائعة؛ وتثبيتات العشر إلى الثلاثين ثانية في السطر تعني أن تمريرة واحدة على ثلاث أو أربع بقع تستغرق نحو دقيقة. ضعه بعد التدريب أو في يوم راحة، أو في نهاية الإحماء بعد أن تسخن الساقان. وتنفّس ببطء من الأنف خلال كل تثبيت وأطل الزفير؛ وينتهي التثبيت حين يخف الألم أو تمر ثلاثون ثانية، أيهما أقرب. ولتعطَ الساقان الاهتمام نفسه حتى حين تؤلم واحدة منهما فقط.",
        safety: "لا تدحرج على العظم ولا على الركبة ولا على عظام الكاحل؛ فقط على شريط العضلة عند الحافة الخارجية للساق. وتخطَّ أي منطقة كدمية أو متورمة أو دافئة اللمس أو مؤلمة في الراحة، ولا تدلك ساقًا يؤلمك المشي عليها أبدًا؛ فتلك أسباب للفحص لا للتدليك. والإحساس الحاد أو النافذ أو التنميل خلال التثبيت معناه أن الأسطوانة على عصب أو حافة عظم؛ فانقلها سنتيمترًا إلى الخارج. ومن لديه إصابة مشخصة في الساق فليتبع نصيحة من يعالجه قبل أن يضيف التدليك الذاتي.",
      },
    },
    faq: {
      en: [
        { q: "What is the muscle on the outside of the shin?", a: "The tibialis anterior, a band of muscle along the outer edge of the shin bone that lifts the foot toward the shin with every step. The library files it under calves because it shares the lower leg, but it sits at the front, not the back." },
        { q: "How long should I hold each spot?", a: "Ten to thirty seconds per tender point, as the row prescribes, with about a minute per shin in total. Ease the pressure if the leg tenses against the roller." },
        { q: "Can I use a foam roller for this?", a: "The row suggests a muscle roller or a rolling pin — something narrow enough to sit on the outer shin strip. A full-size foam roller is often too wide to reach the muscle without rolling the bone." },
        { q: "Should it hurt?", a: "It should feel tender, not painful. A sensation you can breathe through is about right; a sharp or shooting feeling means the roller is on bone or a nerve and should be moved." },
      ],
      ar: [
        { q: "ما العضلة الموجودة على الجانب الخارجي للساق؟", a: "الظنبوبية الأمامية، شريط عضلي على الحافة الخارجية لعظمة الساق يرفع القدم نحو الساق في كل خطوة. وتضعها المكتبة تحت السمانة لأنها تتشارك أسفل الساق، لكنها تجلس في المقدمة لا في المؤخرة." },
        { q: "كم أثبت على كل نقطة؟", a: "من عشر إلى ثلاثين ثانية لكل نقطة متألمة كما يصف السطر، بنحو دقيقة لكل ساق إجمالًا. وخفف الضغط إن شدّت الساق نفسها ضد الأسطوانة." },
        { q: "هل أستطيع استعمال الأسطوانة الإسفنجية لهذا؟", a: "يقترح السطر أسطوانة تدليك العضلات أو شوبك العجين، أي شيء ضيق بما يكفي ليجلس على شريط الساق الخارجي. والأسطوانة الإسفنجية الكاملة العرض كثيرًا ما تكون أعرض من أن تبلغ العضلة دون تدحرج العظم." },
        { q: "هل ينبغي أن يكون مؤلمًا؟", a: "ينبغي أن يكون إحساسًا بالألم الخفيف لا ألمًا حادًا. والإحساس الذي تستطيع التنفس خلاله هو المطلوب تقريبًا؛ والإحساس الحاد أو النافذ معناه أن الأسطوانة على عظم أو عصب ينبغي نقلها." },
      ],
    },
    links: [
      { hrefEn: "/exercises/calves-smr", hrefAr: "/ar/exercises/calves-smr", labelEn: "Calves self-release — the back of the lower leg", labelAr: "تدليك السمانة الذاتي — مؤخرة الساق السفلية" },
      { hrefEn: "/programs/home-beginner-fullbody", hrefAr: "/ar/programs/home-beginner-fullbody", labelEn: "Beginner home full-body program", labelAr: "برنامج الجسم الكامل المنزلي للمبتدئين" },
      { hrefEn: "/blog/warm-up-before-lifting-5min-routine", hrefAr: "/ar/blog/best-dynamic-stretching-before-gym", labelEn: "The five-minute warm-up routine", labelAr: "روتين الإحماء قبل التمرين" },
    ],
  },

  "elbow-circles": {
    intro: {
      en: "Fingertips on the shoulders, elbows lifted to shoulder height and pointing out, then a slow circle drawn by the elbows — that is the whole drill, and the row adds a breathing rhythm to it: breathe out as the circle begins and in as it closes. Sitting or standing both work, with the feet slightly apart. The library bills the shoulders as primary with the traps as the only secondary, which is precise: the ball of the upper arm rotates in its socket while the muscles of the shoulder blades hold the girdle still. It is graded beginner, needs no equipment and takes under a minute — the kind of mobility work that gets skipped because it is easy, and matters precisely because the shoulder is the most mobile joint in the body.",
      ar: "أطراف الأصابع على الكتفين، والمرفقان مرفوعان إلى مستوى الكتف ومتجهان للخارج، ثم دائرة بطيئة يرسمها المرفقان؛ هذا هو التمرين كله، ويضيف السطر إليه إيقاعًا للتنفس: ازفر مع بدء الدائرة وخذ شهيقًا مع إتمامها. والجلوس والوقوف كلاهما يصلح، مع تباعد القدمين قليلًا. وتجعل المكتبة الكتفين أساسيين والترابيس مساعدًا وحيدًا، وهذا دقيق: فرأس عظمة العضد يدور في تجويف الكتف بينما تمسك عضلات لوحي الكتف بالحزام ثابتًا. وهو مصنف للمبتدئين، لا يحتاج عتادًا، ولا يستغرق دقيقة؛ إنه عمل المرونة الذي يُتخطى لأنه سهل، ويهم تحديدًا لأن الكتف أكثر مفاصل الجسم مرونة.",
    },
    sections: {
      en: {
        muscles: "The shoulder does the moving: with the hands parked on the shoulders, the upper arm bones swing in circles at the joint, taking the capsule and the muscles around it through their full range in both directions. The traps — the library's secondary — work to keep the shoulder blades from riding up or winging as the elbows travel, so the circle happens at the shoulder rather than at the neck or the upper back. Because the hands rest on the shoulders, the front delts and the chest get a gentle stretch at the bottom of each circle, and the rotator cuff works to keep the ball of the joint centred.",
        mistakes: [
          { error: "Racing through fast, tiny circles.", fix: "The row says slowly; draw the largest circle the shoulders allow at a pace you can breathe around, so the joint — not momentum — does the work, as the library's shoulder tip insists." },
          { error: "Letting the hands slip off the shoulders.", fix: "Keep the fingertips resting on the shoulders throughout, as the row sets up; hands drifting forward shrink the circle and hand the movement to the elbows alone." },
          { error: "Leaning back or arching to help the elbows reach.", fix: "Brace the torso so the lower back stays neutral, as the library's tip says; a stable trunk forces the shoulder to find its own range." },
          { error: "Holding the breath through each circle.", fix: "Follow the row's pattern — out as the circle starts, in as it completes — so the ribs move with the arms instead of staying locked." },
        ],
        alternatives: "Shoulder mobility in this library comes in circles of every size. Arm circles draw the same pattern with the arms straight and the hands away from the shoulders; shoulder circles move the whole girdle with a shrug and no arm swing; the round-the-world shoulder stretch takes the arms on a slow full arc for range. Sitting on a chair, as the row allows, removes the balance demand for anyone who prefers it; standing adds a little work for the trunk. Our warm-up guide places circles at the start of upper-body sessions.",
        progression: "Size and control are the two dials. Begin with circles that feel easy in each direction and grow the diameter over the weeks until the elbows describe the largest circle the shoulders allow without the back moving. Then slow the tempo further, or add a pause at the top and the bottom of each circle. Advanced trainees perform the circles standing on one foot to add a balance demand; on this page the progression is range, never load.",
        programming: "Five to ten circles per direction, one or two rounds, is the usual dose; the row's breathing pattern sets the tempo, so a round of ten circles takes roughly half a minute. Place the circles at the start of a warm-up before pressing, pulling or any upper-body lifting, and again between desk hours when the shoulders have been still. They also serve as a gentle check-in on rest days. Direction matters: do the same number backwards as forwards so the shoulder keeps a balanced range.",
        safety: "Pain, not effort, is the stop signal. A click without pain is something many shoulders do during circles; a sharp pinch at the top or the back of the circle means the circle is too large for today and should shrink. Anyone with a recent shoulder injury or a diagnosed labrum or rotator-cuff problem should have the drill cleared by the practitioner treating it. Keep the neck long and the shoulders down away from the ears — the traps are there to stabilise, not to shrug.",
      },
      ar: {
        muscles: "الكتف هو الذي يتحرك: واليدان مستقرتان على الكتفين، تتأرجح عظام العضد في دوائر عند المفصل، فتمر الكبسولة والعضلات حولها في مداها الكامل في الاتجاهين. والترابيس، مساعد المكتبة، يعمل ليردّ لوحي الكتف عن الارتفاع أو البروز مع حركة المرفقين، فتحدث الدائرة في الكتف لا في الرقبة ولا في أعلى الظهر. ولأن اليدين تستقران على الكتفين تنال الدالية الأمامية والصدر تمددًا لطيفًا في قاع كل دائرة، وتعمل الكفة المدورة على إبقاء رأس المفصل في مركزه.",
        mistakes: [
          { error: "الإسراع في دوائر صغيرة سريعة.", fix: "يقول السطر ببطء؛ ارسم أكبر دائرة تسمح بها الكتفان بإيقاع تستطيع التنفس خلاله، ليقوم المفصل بالعمل لا الزخم، كما تصرّ نصيحة المكتبة للكتف." },
          { error: "انزلاق اليدين عن الكتفين.", fix: "أبقِ أطراف الأصابع مستقرة على الكتفين طوال الوقت كما يرسم السطر الإعداد؛ فاليدان المنزلقتان إلى الأمام تصغّران الدائرة وتسلّمان الحركة للمرفقين وحدهما." },
          { error: "الميل إلى الخلف أو التقوس لمساعدة المرفقين على البلاغ.", fix: "اشدد الجذع ليبقى أسفل الظهر محايدًا كما تنصح نصيحة المكتبة؛ فالجذع الثابت يرغم الكتف على إيجاد مداه الخاص." },
          { error: "حبس النفس خلال كل دائرة.", fix: "اتبع إيقاع السطر، زفير مع بدء الدائرة وشهيق مع إتمامها، فتتحرك الأضلاع مع الذراعين بدل أن تبقى مقفولة." },
        ],
        alternatives: "تأتي مرونة الكتف في هذه المكتبة بدوائر بكل الأحجام. دوائر الذراعين ترسم النمط نفسه والذراعان مستقيمتان واليدان بعيدتان عن الكتفين، ودوائر الكتفين تحرّك الحزام كله بهزّ من دون تأرجح الذراع، وإطالة الكتف الدائرية تأخذ الذراعين في قوس كامل بطيء للمدى. والجلوس على كرسي، كما يجيز السطر، يزيل طلب التوازن لمن يفضله؛ والوقوف يضيف عملًا خفيفًا للجذع. ومن وجد رقبته تتصلب أثناء الدوائر فليخفض الذقن قليلًا ويُبعِد الكتفين عن الأذنين قبل أن يكمل، فالصلبة في الرقبة تسرق الحركة من الكتف. ويضع دليل الإحماء لدينا الدوائر في بداية جلسات أعلى الجسم.",
        progression: "الحجم والضبط هما المفتاحان. ابدأ بدوائر تشعر أنها سهلة في كل اتجاه، وكبّر القطر مع الأسابيع حتى يرسم المرفقان أكبر دائرة تسمح بها الكتفان دون أن يتحرك الظهر. ثم أبطئ الإيقاع أكثر، أو أضف توقفًا في أعلى الدائرة وفي أسفلها. ويؤدي المتدربون المتقدمون الدوائر واقفين على قدم واحدة لإضافة طلب التوازن؛ وفي هذه الصفحة يكون التقدم بالمدى لا بالحمل أبدًا.",
        programming: "من خمس إلى عشر دوائر في كل اتجاه، في جولة أو جولتين، هي الجرعة المعتادة؛ وإيقاع التنفس في السطر يحدد السرعة، فالجولة من عشر دوائر تستغرق نحو نصف دقيقة. ضع الدوائر في بداية الإحماء قبل الضغط أو السحب أو أي رفع لأعلى الجسم، ومرة أخرى بين ساعات المكتب حين تظل الكتفان ساكنتين. وتصلح كذلك تدقيقًا لطيفًا في أيام الراحة. والاتجاه مهم: أدِ العدد نفسه إلى الخلف كما إلى الأمام ليبقى مدى الكتف متوازنًا.",
        safety: "الألم لا الجهد هو إشارة التوقف. فالطقطقة بلا ألم أمر تفعله كثير من الأكتاف أثناء الدوائر؛ والقرصة الحادة في أعلى الدائرة أو في مؤخرتها معناها أن الدائرة أكبر من اللازم اليوم ويجب تصغيرها. ومن لديه إصابة كتف حديثة أو مشكلة مشخصة في الشفا الحلقي أو الكفة المدورة فليستأذن من يعالجه قبل أداء التمرين. وأبقِ الرقبة طويلة والكتفين منخفضين بعيدًا عن الأذنين؛ فالترابيس هنا للتثبيت لا للهزّ.",
      },
    },
    faq: {
      en: [
        { q: "What do elbow circles do?", a: "They move the shoulder joint through its full circular range while the hands rest on the shoulders, with the shoulder-blade muscles holding the girdle steady. The library lists shoulders as primary and traps as secondary." },
        { q: "How many should I do?", a: "Five to ten in each direction, breathing out as each circle starts and in as it completes, as the row describes. One or two rounds before upper-body training is enough." },
        { q: "Should I sit or stand?", a: "Either — the row allows both. Sitting removes the balance demand and makes it easier to keep the lower back neutral; standing adds light work for the trunk. Choose the one that lets you move slowly." },
        { q: "Why do my shoulders click during circles?", a: "Clicks and pops without pain are something many shoulders do during circles; slowing down and shrinking the circle often quiets them. A click with pain is a reason to stop and have the shoulder assessed." },
      ],
      ar: [
        { q: "ما فائدة دوائر المرفقين؟", a: "تحرك مفصل الكتف في مداه الدائري الكامل واليدان مستقرتان على الكتفين، بينما تمسك عضلات لوح الكتف بالحزام ثابتًا. وتجعل المكتبة الكتفين أساسيين والترابيس مساعدًا." },
        { q: "كم دائرة أؤدي؟", a: "من خمس إلى عشر في كل اتجاه، مع الزفير عند بدء كل دائرة والشهيق عند إتمامها كما يصف السطر. وجولة أو جولتان قبل تدريب أعلى الجسم تكفيان." },
        { q: "أجلس أم أقف؟", a: "أي منهما؛ فالسطر يجيز الاثنين. الجلوس يزيل طلب التوازن ويسهل إبقاء أسفل الظهر محايدًا، والوقوف يضيف عملًا خفيفًا للجذع. اختر ما يتيح لك الحركة ببطء." },
        { q: "لماذا تصدر كتفي طقطقة أثناء الدوائر؟", a: "الطقطقة والفرقعة بلا ألم أمر تفعله كثير من الأكتاف أثناء الدوائر؛ وإبطاء الحركة وتصغير الدائرة كثيرًا ما يهدئانها. والطقطقة مع الألم سبب للتوقف وفحص الكتف." },
      ],
    },
    links: [
      { hrefEn: "/exercises/arm-circles", hrefAr: "/ar/exercises/arm-circles", labelEn: "Arm circles — the straight-arm version", labelAr: "دوائر الذراعين — النسخة بالذراعين المستقيمتين" },
      { hrefEn: "/blog/warm-up-before-lifting-5min-routine", hrefAr: "/ar/blog/best-dynamic-stretching-before-gym", labelEn: "Warm up before lifting in five minutes", labelAr: "الإحماء قبل رفع الأثقال في خمس دقائق" },
      { hrefEn: "/programs/gym-beginner-fullbody", hrefAr: "/ar/programs/gym-beginner-fullbody", labelEn: "Beginner gym full-body program", labelAr: "برنامج الجسم الكامل في الصالة للمبتدئين" },
    ],
  },
};
