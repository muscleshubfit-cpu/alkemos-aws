/**
 * EXERCISES-ENRICHMENT — BATCH 24 (P2-9 tail — SEO-GEO-CLOSURE-VERIFY
 * 2026-12-28; growth-plan Phase 3 — owner order 2026-11-06 «حسّن صفحات
 * التمارين والأطعمة الموجودة بالفعل، وفق احتياجات الجودة والبحث
 * والفهرسة» — the proven enrichment pattern on EXISTING thin pages,
 * zero new routes).
 *
 * Arms and overhead tail: upward-stretch (shoulders) · brachialis-smr ·
 * kneeling-forearm-stretch · standing-biceps-stretch (biceps) ·
 * tricep-side-stretch · triceps-stretch (triceps). Every fact quoted
 * about each movement (the touching palms pushed up and back with a
 * straight back, the side-lying roller under the outer bicep with its
 * ten-to-thirty-second hold, the kneeling palms with fingers pointed
 * back toward the knees and the twenty-to-thirty-second hold, the
 * clasped hands rotated palms-down behind the back, the arm carried
 * over the opposite shoulder, the hand behind the head with the elbow
 * held for ten to twenty seconds) comes from the exercise's own row in
 * src/lib/exercises.ts (excerpted in the thin-exercises fact source);
 * hold times, sets and placement are standard coaching prescription
 * stated as practice guidance.
 */

import type { ExerciseEnrichment } from "@/lib/exercises-enrichment";

export const BATCH_24: Record<string, ExerciseEnrichment> = {
  "upward-stretch": {
    intro: {
      en: "Palms together, both hands straight overhead, and a slow push upward and backward with the back held straight — those two lines from the library are the entire upward stretch. What the simple setup produces is a long line of lengthening from the armpits down the sides of the torso and across the chest, which is why the library bills the shoulders primary with the chest and lats as seconds. It is the reach you do instinctively after a long sit, done properly: deliberately, with the ribs kept down, and held long enough for the tissues to actually give. No equipment, beginner level, and it travels anywhere your arms do.",
      ar: "راحتان متلامستان، ويدان مستقيمتان فوق الرأس، ودفع بطيء إلى الأعلى وإلى الخلف والظهر مستقيم — هذان السطران من الدليل هما الإطالة الصاعدة كاملة. وما ينتجه هذا الإعداد البسيط خط طويل من التمدد من الإبطين على جانبي الجذع وعبر الصدر، ولهذا يصنف الدليل الكتفين أساسًا والصدر وعضلة أوسع الظهر مساعدين. إنها المدّ الذي تؤديه غريزيًا بعد جلوس طويل، لكن بأداء سليم: عن قصد، والأضلاع مسحوبة إلى الأسفل، وتثبيت طويل بما يكفي لاستجابة الأنسجة فعلًا. بلا عتاد، وبمستوى مبتدئ، وتذهب حيث تذهب ذراعاك.",
    },
    sections: {
      en: {
        muscles: "The shoulders do the reaching: the deltoid and the rotator cuff hold the arm bones overhead while the upper trapezius and the muscles around the shoulder blade rotate the blade upward so the arm can travel past the ear. The lats — one of the library's seconds — are the long muscle that gets the deepest pull: they run from the armpit to the lower back, and reaching up with the arms slightly back lengthens them along their whole course. The chest, the other second, opens as the arms move behind the head. The back is kept straight so the stretch stays in these muscles and is not faked by an arch in the lumbar spine.",
        mistakes: [
          { error: "Arching the lower back to reach higher.", fix: "Keep the back straight as the library instructs and the ribs pulled down; the extra height from an arch comes from the spine, not the shoulders, and moves the stretch somewhere it does not belong." },
          { error: "Bending the elbows as the hands go up.", fix: "Straighten the arms fully with the palms touching — bent elbows shorten the line through the armpit and take the lats out of the stretch." },
          { error: "Pushing so far back that the neck cranes forward.", fix: "The push is up and slightly back; keep the neck long and the chin level so the hands finish above the head, not behind it." },
          { error: "Holding the breath.", fix: "Breathe slowly — each exhale lets the ribs settle and the reach grow a little; a held breath turns a stretch into a strain." },
        ],
        alternatives: "The overhead reach comes in several versions in this library. The overhead stretch laces the fingers and opens the palms to the ceiling for a full-torso version; the seated overhead stretch leans the torso to one side for the lats along one flank; the behind-head chest stretch uses a partner's hands on the elbows to open the chest alone. Away from a partner, the chair upper body stretch opens the same front-of-shoulder line while seated. People who cannot reach overhead comfortably can start with the standing biceps stretch, which opens the line with the arms behind the body.",
        progression: "Progress comes from hold time and from position, not from force. Start with a twenty-to-thirty-second hold and a modest backward push; add time until a forty-five-second hold is comfortable, then try the stretch seated on the floor with the legs crossed, where the hips are fixed and the reach has to come entirely from the shoulders. A gentle lean to one side — one arm reaching over the head while the other hand rests on the hip — shifts the stretch into the lat along that side and is the natural next step. Those who cannot get the palms together can hold a small towel between the hands.",
        programming: "Two or three holds of twenty to thirty seconds, breathing slowly through each, is a common prescription. In a warm-up it belongs before overhead pressing, after a few minutes of general movement, with shorter holds; in a cooldown and at the end of a desk session the holds can be longer. It is also a natural first stretch of the morning, before the shoulders have settled into their day. Finish by lowering the arms slowly rather than letting them drop.",
        safety: "The lower back and the shoulders share the watch. If the back starts to arch, the push has gone too far — bring the hands forward until the spine is straight again. Shoulders that pinch with the arms overhead should reduce the backward part of the push and keep the hands in front of the ears; a stretch that produces dizziness or tingling in the hands is a signal to lower the arms and breathe.",
      },
      ar: {
        muscles: "الكتفان هما اللتان تمدّان: الدالية والكفة المدورة تمسكان عظام الذراع فوق الرأس بينما تدير شبه المنحرفة العليا والعضلات المحيطة بلوح الكتف اللوحَ صعودًا لتتجاوز الذراع الأذن. وعضلة أوسع الظهر — إحدى المساعدات في الدليل — هي العضلة الطويلة التي تنال أعمق شد: تمتد من الإبط إلى أسفل الظهر، والوصول إلى الأعلى والذراعان قليلًا إلى الخلف يمددها على طول مسارها كله. والصدر، المساعد الآخر، ينفتح مع انتقال الذراعين خلف الرأس. ويُحفظ الظهر مستقيمًا كي يبقى التمدد في هذه العضلات ولا يُزيّف بتقوّس في القطني.",
        mistakes: [
          { error: "تقويس أسفل الظهر للوصول إلى أعلى.", fix: "أبقِ الظهر مستقيمًا كما يوجه الدليل واسحب الأضلاع إلى الأسفل؛ فالارتفاع الإضافي من التقوّس يأتي من العمود الفقري لا من الكتفين، وينقل التمدد إلى موضع لا ينتمي إليه." },
          { error: "ثني المرفقين مع صعود اليدين.", fix: "مدّ الذراعين كاملتين والراحتان متلامستان — فالمرفقان المثنيان يقصران الخط عبر الإبط ويخرجان أوسع الظهر من التمدد." },
          { error: "الدفع إلى الخلف حتى تتقدم الرقبة.", fix: "الدفع إلى الأعلى وإلى الخلف قليلًا؛ أبقِ الرقبة ممتدة والذقن مستويًا كي تنتهي اليدان فوق الرأس لا خلفه." },
          { error: "حبس النفس أثناء التمدد.", fix: "تنفس ببطء — كل زفير يُسكن الأضلاع وينمّي المدّ قليلًا؛ والنَفَس المحبوس يحوّل الإطالة إلى إجهاد." },
        ],
        alternatives: "للمدّ فوق الرأس عدة نسخ في هذا الدليل. الإطالة فوق الرأس تشابك الأصابع وتفتح الراحتين للسقف لنسخة الجذع كاملًا، والإطالة فوق الرأس جالسًا تميل الجذع إلى جانب لأوسع الظهر على تلك الخاصرة، وإطالة الصدر خلف الرأس تستعين بشريك يمسك المرفقين لفتح الصدر وحده. وبلا شريك تفتح إطالة الجزء العلوي بالكرسي الخط نفسه في مقدمة الكتف وأنت جالس. ومن لا يستطيع المدّ فوق الرأس بارتياح يبدأ بإطالة البايسبس واقفًا التي تفتح الخط والذراعان خلف الجسم.",
        progression: "يأتي التقدم من زمن التثبيت ومن الوضع لا من القوة. ابدأ بتثبيت عشرين إلى ثلاثين ثانية ودفع خلفي معتدل؛ وأضف الوقت حتى يصبح التثبيت خمس وأربعين ثانية مريحًا، ثم جرّب الإطالة جالسًا على الأرض والساقان متقاطعتان حيث يكون الوركان ثابتين ويأتي المدّ من الكتفين وحدهما. وميل لطيف إلى جانب — ذراع تمتد فوق الرأس واليد الأخرى على الورك — ينقل التمدد إلى أوسع الظهر على ذلك الجانب وهو الخطوة التالية الطبيعية. ومن لا يستطيع تلامس الراحتين يمسك منشفة صغيرة بين اليدين.",
        programming: "تثبيتان أو ثلاثة من عشرين إلى ثلاثين ثانية، والتنفس بطيء في كل منها، وصفة شائعة. وفي الإحماء توضع قبل البرس فوق الرأس وبعد دقائق من الحركة العامة بتثبيتات أقصر؛ وفي التهدئة وفي نهاية يوم على المكتب تطول التثبيتات. وهي أيضًا إطالة الصباح الأولى الطبيعية قبل أن تستقر الكتفان في يومها. وأنهِ بإنزال الذراعين ببطء بدل إسقاطهما.",
        safety: "أسفل الظهر والكتفان يتقاسمان المراقبة. فإن بدأ الظهر يتقوّس فقد ذهب الدفع أبعد من اللازم — أعِد اليدين إلى الأمام حتى يستقيم العمود الفقري من جديد. والكتفان اللذان يقرصان والذراعان فوق الرأس يقللان الجزء الخلفي من الدفع ويبقيان اليدين أمام الأذنين؛ والإطالة التي تُحدث دوارًا أو تنميلًا في اليدين إشارة لإنزال الذراعين والتنفس.",
      },
    },
    faq: {
      en: [
        { q: "Where should I feel the upward stretch?", a: "Along the sides of the torso from armpit to waist — the lats — and across the chest, with a reaching sensation in the shoulders. A feeling in the lower back means the back is arching rather than the arms reaching." },
        { q: "Should my palms touch?", a: "Yes, as the library sets up: hands straight overhead with the palms touching. The contact keeps the arms symmetrical and stops one shoulder from doing the work alone." },
        { q: "Is this a warm-up or a cooldown stretch?", a: "Both work. Short holds before overhead pressing warm the shoulders; longer holds afterwards or at the end of the day help the front of the body open up after sitting." },
      ],
      ar: [
        { q: "أين أشعر بالإطالة الصاعدة؟", a: "على جانبي الجذع من الإبط إلى الخصر — عضلة أوسع الظهر — وعبر الصدر، مع إحساس بالمدّ في الكتفين. والإحساس في أسفل الظهر يعني أن الظهر يتقوّس بدل أن تمدّ الذراعان." },
        { q: "هل تتلامس راحتاي؟", a: "نعم كما يضع الدليل: يدان مستقيمتان فوق الرأس والراحتان متلامستان. فالتلامس يحفظ الذراعين متناظرتين ويمنع كتفًا واحدًا من أداء العمل وحده." },
        { q: "هل هي إطالة إحماء أم تهدئة؟", a: "كلاهما يصلح. فالتثبيتات القصيرة قبل البرس فوق الرأس تدفئ الكتفين؛ والتثبيتات الأطول بعده أو في نهاية اليوم تساعد مقدمة الجسم على الانفتاح بعد الجلوس." },
        { q: "هل أستطيع أداءها جالسًا؟", a: "نعم — اجلس منتصبًا على كرسي ثابت بلا مسند أو على الأرض وثبت القدمين، ثم اتبع الخطوات نفسها: راحتان متلامستان فوق الرأس ودفع بطيء إلى الأعلى وإلى الخلف. والجلوس يلغي أي مساعدة من الساقين، فيظهر التمدد في أوسع الظهر والصدر بوضوح أكبر، وهو خيار مناسب لمن لا يستطيع الوقوف طويلًا." },
      ],
    },
    links: [
      { hrefEn: "/exercises/overhead-stretch", hrefAr: "/ar/exercises/overhead-stretch", labelEn: "Overhead stretch: the full-torso version", labelAr: "الإطالة فوق الرأس: نسخة الجذع الكامل" },
      { hrefEn: "/exercises/chair-upper-body-stretch", hrefAr: "/ar/exercises/chair-upper-body-stretch", labelEn: "Chair upper body stretch: the seated opening", labelAr: "إطالة الجزء العلوي بالكرسي: الانفتاح وأنت جالس" },
      { hrefEn: "/blog/warm-up-before-lifting-5min-routine", hrefAr: "/ar/blog/best-dynamic-stretching-before-gym", labelEn: "The five-minute warm-up routine", labelAr: "الإحماء الديناميكي قبل الصالة" },
    ],
  },

  "brachialis-smr": {
    intro: {
      en: "The brachialis is the muscle that sits underneath the biceps and pushes it up — the thickness of the arm seen from the side — and the foam roller is how this library reaches it. The steps are precise about placement: lie on your side with the upper arm on the roller, the arm aligned more or less with the body, the outside of the bicep pressed against the foam. Then lift the hips so the weight rests on the arm and the feet, hold for ten to thirty seconds, and change sides. Nothing rolls unless you want it to; the library's instruction is a held pressure, body weight doing what a massage would otherwise do. It is graded intermediate because supporting the body on one arm takes more control than it looks.",
      ar: "العضدية هي العضلة التي تستقر تحت ذات الرأسين وتدفعها إلى الأعلى — وهي سماكة الذراع عند النظر من الجانب — وأسطوانة الفوم هي وسيلة هذا الدليل للوصول إليها. الخطوات دقيقة في الموضع: استلقِ على جانبك والذراع العليا على الأسطوانة، والذراع محاذاة تقريبًا مع الجسم، والجزء الخارجي من ذات الرأسين مضغوط على الفوم. ثم ارفع الوركين كي يستقر الوزن على الذراع والقدمين، وثبت عشرًا إلى ثلاثين ثانية، وبدّل الجانب. لا شيء يتدحرج إلا إذا شئت؛ فتعليم الدليل ضغط مثبت، ووزن الجسم يؤدي ما يؤديه التدليك لولا ذلك. وصُنف متوسطًا لأن إسناد الجسم على ذراع واحدة يحتاج تحكمًا أكثر مما يبدو.",
    },
    sections: {
      en: {
        muscles: "The library bills the biceps alone, and what lies under the roller is the outer part of the upper arm — the brachialis and the outer edge of the biceps — which the arm's alignment with the body keeps in contact with the foam. The pressure is set by how high the hips rise: a small lift rests a little weight on the arm, a full lift puts most of it there. The supporting arm does no pushing; it is simply the surface the body leans on, and the legs carry the rest of the weight. Because the muscle is held still under pressure rather than moved, the tissues get a steady local pressure instead of a stretch.",
        mistakes: [
          { error: "Placing the roller on the elbow or the shoulder.", fix: "Set it on the outer upper arm, between the elbow and the shoulder, with the outside of the bicep on the foam as the library describes — bone and joint do not soften under a roller, they bruise." },
          { error: "Reaching the arm forward instead of keeping it in line with the body.", fix: "Align the upper arm with the torso; an arm that reaches ahead shifts the pressure to the front of the shoulder and away from the muscle you came for." },
          { error: "Letting the hips sag to the floor.", fix: "Keep the hips lifted so the weight is supported on the arm and the feet, as the steps require — on the floor the pressure disappears and the exercise becomes lying down." },
          { error: "Squirming along the roller instead of holding.", fix: "The library's instruction is a ten-to-thirty-second hold; stay on one spot, breathe, and let the pressure settle before you move — fast squirming gives the muscle nothing to adapt to." },
        ],
        alternatives: "Other tools reach the same spot when a roller does not. A tennis ball or a small massage ball between the outer upper arm and a wall lets you control the pressure with your legs, and many coaches prefer it for the upper arm because the roller is wide. For the lengthening side of the same tissue, the kneeling forearm stretch and the standing biceps stretch on this site open the front of the arm without any pressure at all. The same foam-roller method appears across the library — hamstrings, calves, lower back — so one roller covers the whole body.",
        progression: "Pressure is the dial. Begin with the knees bent and the hips barely lifted so only a little weight reaches the arm; progress to straight legs and a full hip lift, then to a longer hold within the library's thirty-second ceiling, then to several holds on the same arm. The free hand can press down on the rolling arm to add pressure, and small, slow shifts an inch toward the elbow and back explore the length of the muscle. Anyone who bruises easily should stay at the lower end and progress by time rather than by weight.",
        programming: "Ten to thirty seconds per side, as the library prescribes, for one to three holds on each arm, is the usual dose. The best slot is after arm training or on a rest day, when the muscle is warm or already worked; many coaches keep heavy rolling away from the minutes before maximal lifting so the arm is not sore under load. Breathe slowly through each hold and change sides without rushing — the second arm often needs the same time to settle.",
        safety: "Never roll over the elbow joint itself or the point of the shoulder, and stop at any sharp, nervy sensation rather than the dull ache of pressure — the outer upper arm is close to nerves that do not like being pressed. Bruising means the hips were too high or the hold too long; ease off rather than pushing through. Anyone with a bruise, a strain, or a recent injury in the arm should let it heal before rolling it, and anyone uncertain should ask a clinician.",
      },
      ar: {
        muscles: "يصنف الدليل ذات الرأسين وحدها، وما يستقر تحت الأسطوانة هو الجزء الخارجي من أعلى الذراع — العضدية والحافة الخارجية لذات الرأسين — وهو ما يبقيه محاذاةُ الذراع مع الجسم على تماس مع الفوم. ويحدد ارتفاع الوركين مقدار الضغط: فالرفع الصغير يُجلس وزنًا قليلًا على الذراع، والرفع الكامل يضع أكثره هناك. والذراع الداعمة لا تدفع شيئًا؛ هي ببساطة السطح الذي يتكئ عليه الجسم، والساقان تحملان بقية الوزن. ولأن العضلة تُمسك ثابتة تحت الضغط بدل أن تتحرك، تحصل الأنسجة على ضغط موضعي ثابت بدل تمدد.",
        mistakes: [
          { error: "وضع الأسطوانة على المرفق أو الكتف.", fix: "ضعها على أعلى الذراع الخارجي، بين المرفق والكتف، والجزء الخارجي من ذات الرأسين على الفوم كما يصف الدليل — فالعظم والمفصل لا يلينان تحت الأسطوانة بل يتكدمان." },
          { error: "مدّ الذراع إلى الأمام بدل إبقائها في خط الجسم.", fix: "حاذِ أعلى الذراع مع الجذع؛ فالذراع المتقدمة تنقل الضغط إلى مقدمة الكتف بعيدًا عن العضلة التي أجأت من أجلها." },
          { error: "إسقاط الوركين إلى الأرض.", fix: "أبقِ الوركين مرفوعين كي يستقر الوزن على الذراع والقدمين كما تطلب الخطوات — فعلى الأرض يختفي الضغط ويصبح التمرين استلقاءً." },
          { error: "التلوّي على طول الأسطوانة بدل التثبيت.", fix: "تعليم الدليل تثبيت عشر إلى ثلاثين ثانية؛ ابقَ على نقطة واحدة، وتنفس، ودع الضغط يستقر قبل أن تتحرك — فالتلوّي السريع لا يعطي العضلة ما تتكيف معه." },
        ],
        alternatives: "أدوات أخرى تصل إلى الموضع نفسه حين لا توجد أسطوانة. كرة تنس أو كرة تدليك صغيرة بين أعلى الذراع الخارجي وجدار تتيح لك التحكم في الضغط بساقيك، ويفضلها كثير من المدربين لأعلى الذراع لأن الأسطوانة عريضة. وللجانب الممدد من النسيج نفسه تفتح إطالة الساعد راكعًا وإطالة البايسبس واقفًا في هذا الموقع مقدمة الذراع دون أي ضغط. وتظهر طريقة الأسطوانة نفسها في أنحاء الدليل — الخلفية والسمانة وأسفل الظهر — فأسطوانة واحدة تكفي الجسم كله.",
        progression: "الضغط هو مقبض الضبط. ابدأ والركبتان مثنيتان والوركان مرفوعان بالكاد كي يصل وزن قليل فقط إلى الذراع؛ وتقدم إلى ساقين مستقيمتين ورفع كامل للوركين، ثم إلى تثبيت أطول داخل سقف الثلاثين ثانية عند الدليل، ثم إلى تثبيتات عدة على الذراع نفسها. وتستطيع اليد الحرة الضغط على الذراع المضغوطة لإضافة ضغط، والتحولات الصغيرة البطيئة بوصة نحو المرفق وعودة تستكشف طول العضلة. ومن يتكدم بسهولة يبقَ عند الطرف الأدنى ويتقدم بالزمن لا بالوزن.",
        programming: "عشر إلى ثلاثون ثانية لكل جانب، كما يصف الدليل، في تثبيت إلى ثلاثة لكل ذراع، هي الجرعة المعتادة. وأفضل موضع بعد تدريب الذراعين أو في يوم راحة، حين تكون العضلة دافئة أو مستهلكة أصلًا؛ وكثير من المدربين يبقون التدحرج الثقيل بعيدًا عن الدقائق التي تسبق الرفع الأقصى كي لا تكون الذراع مؤلمة تحت الحمل. وتنفس ببطء في كل تثبيت وبدّل الجانبين دون استعجال — فالذراع الثانية تحتاج غالبًا الزمن نفسه لتستقر.",
        safety: "لا تدحرج على مفصل المرفق نفسه أو على رأس الكتف أبدًا، وتوقف عند أي إحساس حاد عصبي بدل الألم الخفيف للضغط — فأعلى الذراع الخارجي قريب من أعصاب لا تحب أن تُضغط. والتكدم يعني أن الوركين كانا أعلى من اللازم أو التثبيت أطول؛ فخفف بدل أن تشق طريقك. ومن لديه كدمة أو شد أو إصابة حديثة في الذراع عليه أن ينتظر شفاءها قبل تدحرجها، ومن كان غير متأكد يسأل مختصًا.",
      },
    },
    faq: {
      en: [
        { q: "What is the brachialis and why roll it?", a: "It is the muscle beneath the biceps that lifts the forearm regardless of grip; rolling the outer upper arm targets it and the biceps' outer edge with body-weight pressure when the area feels tight after training." },
        { q: "Should I roll back and forth or hold still?", a: "The library's instruction is a hold of ten to thirty seconds on one spot. Small slow shifts along the muscle are a common addition once the spot has settled; fast back-and-forth rolling is not what this page teaches." },
        { q: "Does the foam roller replace stretching?", a: "No. Pressure and lengthening are different jobs. Pair this page with the kneeling forearm stretch or the standing biceps stretch so the same muscle is both pressed and lengthened." },
      ],
      ar: [
        { q: "ما العضدية ولماذا أدحرجها؟", a: "هي العضلة تحت ذات الرأسين التي ترفع الساعد أيا كانت القبضة؛ وتدحرج أعلى الذراع الخارجي يستهدفها والحافة الخارجية لذات الرأسين بضغط وزن الجسم حين تشعر المنطقة بالتيبس بعد التدريب." },
        { q: "هل أدحرج ذهابًا وإيابًا أم أثبت؟", a: "تعليم الدليل تثبيت عشر إلى ثلاثين ثانية على نقطة واحدة. والتحولات الصغيرة البطيئة على طول العضلة إضافة شائعة بعد أن تستقر النقطة؛ أما التدحرج السريع ذهابًا وإيابًا فليس ما تعلمه هذه الصفحة." },
        { q: "هل تعوض الأسطوانة الإطالة؟", a: "لا، فالضغط والتمديد وظيفتان مختلفتان. اقترن هذه الصفحة بإطالة الساعد راكعًا أو إطالة البايسبس واقفًا لتُضغط العضلة نفسها وتُمدّ معًا." },
      ],
    },
    links: [
      { hrefEn: "/exercises/kneeling-forearm-stretch", hrefAr: "/ar/exercises/kneeling-forearm-stretch", labelEn: "Kneeling forearm stretch: lengthen the same line", labelAr: "إطالة الساعد راكعًا: مدّ الخط نفسه" },
      { hrefEn: "/exercises/alternate-hammer-curl", hrefAr: "/ar/exercises/alternate-hammer-curl", labelEn: "Hammer curl: the loaded brachialis builder", labelAr: "كيرل المطرقة: بنّاء العضدية المثقل" },
      { hrefEn: "/blog/foam-roller-recovery-4-week-guide", hrefAr: "/ar/blog/deload-week-guide", labelEn: "Foam roller recovery: the four-week guide", labelAr: "أسبوع التفريغ: راحة العضلات" },
    ],
  },
  "kneeling-forearm-stretch": {
    intro: {
      en: "Most kneeling positions put the fingers forward; this one turns them around. The library's setup is a kneel on a mat with the palms flat and the fingers pointing back toward the knees, followed by a slow lean back that keeps the palms on the floor until a stretch arrives in the wrists and forearms — held for twenty to thirty seconds. That reversed hand position is the whole trick: it takes the muscles that close the hand and flex the wrist — the ones every curl, row, and deadlift grips with — and lengthens them in a way almost nothing else in training does. It is graded beginner and needs only a floor and something soft under the knees.",
      ar: "أكثر الأوضاع راكعًا تضع الأصابع للأمام؛ وهذه تديرها إلى الخلف. إعداد الدليل الجلوس على الركبتين على بساط والراحتان مسطحتان والأصابع موجهة نحو الركبتين، ثم ميل بطيء إلى الخلف يحفظ الراحتين على الأرض حتى يظهر تمدد في الرسغين والساعدين — ويُثبت عشرين إلى ثلاثين ثانية. وضعية اليد المعكوسة هذه هي الحيلة كلها: فهي تأخذ العضلات التي تقبض اليد وتثني الرسغ — التي تقبض بها كل كيرل وكل سحب وكل رفعة ميتة — وتمدها بطريقة لا يفعلها شيء آخر تقريبًا في التدريب. مصنفة مبتدئة ولا تحتاج إلا أرضية وشيئًا لينًا تحت الركبتين.",
    },
    sections: {
      en: {
        muscles: "The library bills the forearms alone, and the stretch runs across the side of the forearm that faces the floor in this position: the flexors that travel from the inner elbow to the wrist and fingers, and the tissues of the palm. With the fingers pointing back, those flexors are at their longest when the arms are straight and the torso leans away; the flat palms keep the wrist at the angle that does the lengthening. The chest and shoulders are not listed, and they should not be doing much — the lean comes from the hips, and the arms are simply the brace.",
        mistakes: [
          { error: "Pointing the fingers forward as in a normal kneel.", fix: "Turn the hands so the fingers aim back toward the knees, as the library sets up; forward fingers stretch nothing in the forearms and turn the exercise into a resting kneel." },
          { error: "Letting the palms lift or curl at the edges as you lean.", fix: "Keep the palms flat on the floor — the stretch lives in the wrist angle, and a palm that peels at the heel or the fingers gives that angle away." },
          { error: "Leaning back quickly or in a bounce.", fix: "The library says slowly: travel back a few degrees at a time and settle; the forearm flexors are dense and respond to a steady lean, not to a lunge." },
          { error: "Kneeling on a hard floor without a mat.", fix: "Use a mat or a folded blanket under the knees, as the instruction specifies — discomfort in the knees will shorten the hold long before the forearms have had their due." },
        ],
        alternatives: "The wrist and forearm can be opened from other positions. Wrist circles run the joint through its range instead of holding it; the standing biceps stretch opens the front of the arm from a standing position; and for anyone who cannot kneel, the same stretch works standing at a wall with the backs of the hands on the wall and the fingers down — a gentler angle that is easy to adjust. A lighter version of this page is simply kneeling upright with the fingers back and no lean at all, which lets the wrists adapt before any weight goes through them.",
        progression: "Lean is the dial, and it is fine to use very little. Begin kneeling upright with the hands in position and no lean at all; when that is comfortable, travel back a few centimetres and hold the library's twenty to thirty seconds. Progress by leaning further until the hips approach the heels, by holding longer within about forty-five seconds, or by pressing the palms down more firmly without letting them lift. The goal is not to sit on the heels; it is a clean, even stretch across both forearms that leaves the wrists feeling looser, not sore.",
        programming: "Two or three holds of twenty to thirty seconds, per the library's instruction, is a common dose. The two best slots are after a gripping-heavy session — deadlifts, rows, curls — when the forearms are pumped, and in a cooldown after pressing or wrist work. Before training, use a shorter, gentler lean of ten to fifteen seconds as a warm-up for the wrists. Breathe evenly and come out of the lean slowly; standing up fast from a deep lean leaves the wrists tingling.",
        safety: "The wrist is a small joint taking a large share of body weight here, so respect it: a stretch across the forearm is the aim, and pain in the wrist itself or the palm of the hand is not. Keep the elbows soft rather than locked, and stop leaning at the first sign of tingling in the fingers — that means the angle is too much for today. Anyone with a wrist injury or tingling in the hands should get a clinician's opinion before loading the bent wrist.",
      },
      ar: {
        muscles: "يصنف الدليل الساعدين وحدهما، ويمر التمدد عبر الجانب من الساعد المواجه للأرض في هذه الوضعية: القابضات التي تمتد من باطن المرفق إلى الرسغ والأصابع وأنسجة الراحة. وبتوجيه الأصابع إلى الخلف تكون هذه القابضات في أطول حالاتها والذراعان مستقيمتان والجذع مائل بعيدًا؛ والراحتان المسطحتان تحفظان للرسغ الزاوية التي تُحدث التمدد. والصدر والكتفان غير مذكورين، ولا ينبغي أن يعملا كثيرًا — فالميل يأتي من الوركين، والذراعان مجرد سند.",
        mistakes: [
          { error: "توجيه الأصابع للأمام كما في الجلوس العادي على الركبتين.", fix: "أدر اليدين كي تتجه الأصابع إلى الخلف نحو الركبتين كما يضع الدليل؛ فالأصابع الأمامية لا تمدد شيئًا في الساعدين وتحول التمرين إلى استراحة راكعة." },
          { error: "رفع الراحتين أو انثناء حافتيهما أثناء الميل.", fix: "أبقِ الراحتين مسطحتين على الأرض — فالتمدد يعيش في زاوية الرسغ، والراحة التي تنبعج عند كعب اليد أو الأصابع تضيع تلك الزاوية." },
          { error: "الميل إلى الخلف بسرعة أو بارتداد.", fix: "يقول الدليل ببطء: ارجع بضع درجات في المرة واستقر؛ فقابضات الساعد كثيفة وتستجيب لميل ثابت لا لوثبة." },
          { error: "الجلوس على الركبتين على أرض صلبة بلا بساط.", fix: "استعمل بساطًا أو بطانية مطوية تحت الركبتين كما يحدد التعليم — فألم الركبتين سيقصّر التثبيت قبل أن تأخذ الساعدان نصيبهما." },
        ],
        alternatives: "يمكن فتح الرسغ والساعد من أوضاع أخرى. دوائر الرسغين تدير المفصل في مداه بدل تثبيته، وإطالة البايسبس واقفًا تفتح مقدمة الذراع من وقوف، ومن لا يستطيع الجلوس على ركبتيه يؤدي الإطالة نفسها واقفًا إلى جدار وظهر اليدين على الجدار والأصابع إلى الأسفل — زاوية ألطف يسهل ضبطها. ونسخة أخف من هذه الصفحة هي الجلوس منتصبًا على الركبتين والأصابع إلى الخلف دون أي ميل، وفيها تتأقلم الرسغان قبل أن يمر فيهما أي وزن.",
        progression: "الميل هو مقبض الضبط، ولا بأس أن يكون قليلًا جدًا. ابدأ منتصبًا على الركبتين واليدان في الوضعية دون ميل؛ وحين يصبح ذلك مريحًا ارجع بضعة سنتيمترات وثبت عشرين إلى ثلاثين ثانية كما عند الدليل. وتقدم بميل أبعد حتى يقترب الوركان من الكعبين، أو بتثبيت أطول حتى نحو خمس وأربعين ثانية، أو بالضغط على الراحتين بثبات أكبر دون رفعهما. والهدف ليس الجلوس على الكعبين؛ بل تمدد نظيف متساوٍ في الساعدين يترك الرسغين أكثر مرونة لا أكثر ألمًا.",
        programming: "تثبيتان أو ثلاثة من عشرين إلى ثلاثين ثانية، وفق تعليم الدليل، جرعة شائعة. وأفضل موضعين بعد جلسة ثقيلة القبضة — الرفعة الميتة والسحب والكيرل — حين يكون الساعدان ممتلئين، وفي التهدئة بعد الضغط أو تمارين الرسغ. وقبل التدريب استعمل ميلًا أقصر وألطف من عشر إلى خمس عشرة ثانية إحماءً للرسغين. وتنفس بانتظام واخرج من الميل ببطء؛ فالنهوض سريعًا من ميل عميق يترك الرسغين متنميلين.",
        safety: "الرسغ مفصل صغير يتحمل نصيبًا كبيرًا من وزن الجسم هنا، فاحترمه: المقصود تمدد عبر الساعد، أما الألم في مفصل الرسغ نفسه أو في راحة اليد فليس كذلك. وأبقِ المرفقين لينين لا مقفولين، وتوقف عن الميل عند أول تنميل في الأصابع — فهذا يعني أن الزاوية أكبر من وسع اليوم. ومن لديه إصابة رسغ أو تنميل في اليدين عليه أن يأخذ رأي مختص قبل أن يحمّل الرسغ المثني.",
      },
    },
    faq: {
      en: [
        { q: "Where should I feel the kneeling forearm stretch?", a: "Across the palms and the forearm flexors on the side that faces the floor — the inner forearm from the elbow to the wrist. Pain in the wrist joint itself means the lean is too deep or the hands are too far from the knees." },
        { q: "Why do the fingers point backward?", a: "Reversing the hands puts the wrist flexors on stretch the moment the palms flatten; the lean back then adds length through the forearms. With the fingers forward, the same position is just a kneeling rest." },
        { q: "Is it safe for sore wrists?", a: "Only gently. Start with the hands close to the knees and no lean, progress by millimetres, and stop at tingling. Soreness that persists should be looked at by a clinician before you load the wrists again." },
      ],
      ar: [
        { q: "أين أشعر بإطالة الساعد راكعًا؟", a: "في الراحتين وقابضات الساعد على الجانب المواجه للأرض — الساعد الداخلي من المرفق إلى الرسغ. والألم في مفصل الرسغ نفسه يعني أن الميل عميق جدًا أو أن اليدين أبعد من اللازم عن الركبتين." },
        { q: "لماذا تتجه الأصابع إلى الخلف؟", a: "عكس اليدين يضع قابضات الرسغ في تمدد لحظة تسطيح الراحتين؛ ثم يضيف الميل إلى الخلف طولًا عبر الساعدين. وبالأصابع إلى الأمام يكون الوضع نفسه مجرد استراحة على الركبتين." },
        { q: "هل هي آمنة للرسغين المتألمين؟", a: "بلطف فقط. ابدأ واليدان قريبتان من الركبتين ودون ميل، وتقدم بالملليمترات، وتوقف عند التنميل. والألم المستمر يجب أن يفحصه مختص قبل أن تحمل الرسغين من جديد." },
        { q: "هل يلزم أن تكون الأصابع عند الوركين؟", a: "في البداية لا، ضع اليدين أمام الركبتين بمقدار شبر أو أكثر والأصابع ما زالت متجهة إليهما، فتكون زاوية الرسغ ألطف عند الميل نفسه. وكلما اقتربت الأصابع من الوركين مع الأسابيع ازدادت الزاوية، وهذا هو سلم التقدم الطبيعي لهذه الإطالة." },
      ],
    },
    links: [
      { hrefEn: "/exercises/wrist-circles", hrefAr: "/ar/exercises/wrist-circles", labelEn: "Wrist circles: mobility instead of a hold", labelAr: "دوائر الرسغين: مرونة بدل التثبيت" },
      { hrefEn: "/exercises/standing-biceps-stretch", hrefAr: "/ar/exercises/standing-biceps-stretch", labelEn: "Standing biceps stretch: the front of the arm, standing", labelAr: "إطالة البايسبس واقفًا: مقدمة الذراع من وقوف" },
      { hrefEn: "/blog/warm-up-before-lifting-5min-routine", hrefAr: "/ar/blog/best-dynamic-stretching-before-gym", labelEn: "The five-minute warm-up routine", labelAr: "الإحماء الديناميكي قبل الصالة" },
    ],
  },

  "standing-biceps-stretch": {
    intro: {
      en: "Clasp the hands behind the back with the palms together, straighten the arms, turn them so the palms face down, then lift the arms and hold until the biceps stretch — that is the library's entire recipe, and the order matters. Palms together before the lift keeps the wrists honest; the turn to palms-down is what aims the stretch at the front of the arm rather than the chest alone; and the lift, done with straight arms, takes the biceps from its top end at the shoulder. The library bills the biceps primary with the chest and shoulders as seconds, which describes exactly where a patient hold will be felt. It needs nothing beyond the space you stand in, and it works in a queue as well as in a gym.",
      ar: "ضم يديك خلف ظهرك والراحتان معًا، ومدّ ذراعيك، ثم أدرهما حتى تواجه الراحتان الأسفل، وارفع ذراعيك وثبت حتى تتمدد ذات الرأسين — هذه وصفة الدليل كاملة، والترتيب مهم. فالتقاء الراحتين قبل الرفع يحفظ للرسغين أمانته؛ والتدوير إلى الأسفل هو ما يوجه التمدد إلى مقدمة الذراع بدل الصدر وحده؛ والرفع بذراعين مستقيمتين يمدّ ذات الرأسين من طرفها العلوي عند الكتف. ويصنف الدليل ذات الرأسين أساسًا والصدر والكتفين مساعدين، وهو وصف دقيق لموضع الشد في تثبيت صبور. لا تحتاج شيئًا غير المكان الذي تقف فيه، وتصلح في طابور كما في صالة.",
    },
    sections: {
      en: {
        muscles: "The biceps is the target, and it is stretched from the top rather than the bottom. The long head of the muscle crosses the front of the shoulder joint before attaching above the socket, so reaching the arms up behind the body lengthens it at the shoulder end — a lengthening no curl ever asks for. With the palms turned down, the forearm rotation adds a little more to the line. The chest, the library's first second, opens as the arms lift behind the back, and the front of the shoulders, the other second, lengthens with it. Everything above the waist is opening at once; the legs and trunk only hold the posture.",
        mistakes: [
          { error: "Bending the elbows to raise the hands higher.", fix: "Keep the arms straight as the library instructs — the height comes from the shoulders rotating, not from the elbows folding, and a bent elbow removes the biceps from the stretch." },
          { error: "Skipping the palms-down turn.", fix: "The sequence is palms together, then rotated to face down; without the turn the stretch drifts into the chest and the biceps gets less of it." },
          { error: "Hunching forward or leaning from the waist to help the lift.", fix: "Stand tall with the chest lifted and the neck long; leaning forward uses gravity to fake the lift and collapses the very posture the stretch is trying to open." },
          { error: "Rushing the lift and dropping the arms when the hold ends.", fix: "Raise slowly, hold for a steady twenty to thirty seconds, and lower slowly — a quick drop gives the front of the shoulder no time to adapt." },
        ],
        alternatives: "The same line opens from several angles in this library. The seated biceps stretch — the library's seated version with a partner holding the wrists — lengthens the muscle with the arms straight behind the body on the floor; the chair upper body stretch does the same job alone from a chair; the upward stretch moves the arms overhead instead. For a massage rather than a stretch of the same muscle, the brachialis foam-roller page presses the outer upper arm. People who cannot clasp the hands can hold a towel between them and walk the hands closer over time.",
        progression: "Height and time are the two dials. Start with the hands clasped, the lift small, and a hold of twenty to thirty seconds; progress by lifting the arms a few centimetres higher each week until the stretch is clear along the front of the arms, and by extending the hold toward forty-five seconds. People who want more can stand behind a low rail or a counter with the hands resting on it and step forward, or move to the seated partner version for a longer range. Anyone whose shoulders will not tolerate the position can begin with the chair stretch, where the chair sets the height.",
        programming: "Two or three holds of twenty to thirty seconds per session is a common prescription — the library's line sets no time. The most useful slot is after arm training, when the biceps is pumped and the front of the shoulder is warm; it also works before pressing or curling as a shorter, gentler hold of ten to fifteen seconds. At a desk it doubles as a chest opener — a single hold every couple of hours reverses the reaching-forward posture. Breathe into the stretch; each exhale lets the arms rise a little higher.",
        safety: "The front of the shoulder is the structure to respect. Lift only to the point of a stretch along the biceps; a pinch at the front of the shoulder means the arms are too high or the palms-down turn is too aggressive — reduce the lift before reducing the hold. Keep the neck long and the ribs down rather than arching the back to help the arms. Anyone with a shoulder injury, especially at the front of the joint, should clear this stretch with a clinician first.",
      },
      ar: {
        muscles: "ذات الرأسين هي الهدف، وتمتد من الأعلى لا من الأسفل. فالرأس الطويل للعضلة يعبر مقدمة مفصل الكتف قبل أن يرتكز فوق التجويف، فرفع الذراعين خلف الجسم يمدّها من طرفها عند الكتف — تمدد لا يطلبه أي كيرل. ومع تدوير الراحتين إلى الأسفل يضيف دوران الساعد قليلًا إلى الخط. والصدر، أول المساعدين، ينفتح مع ارتفاع الذراعين خلف الظهر، ومقدمة الكتفين، المساعد الآخر، تتمدد معه. كل ما فوق الخصر ينفتح دفعة واحدة؛ والساقان والجذع يحفظان الوضعية فقط.",
        mistakes: [
          { error: "ثني المرفقين لرفع اليدين أعلى.", fix: "أبقِ الذراعين مستقيمتين كما يوجه الدليل — فالارتفاع يأتي من دوران الكتفين لا من طي المرفقين، والمرفق المثني يخرج ذات الرأسين من التمدد." },
          { error: "إسقاط تدوير الراحتين إلى الأسفل.", fix: "التسلسل راحتان معًا ثم تُداران لتواجه الأسفل؛ ودون التدوير ينزلق التمدد إلى الصدر وتأخذ ذات الرأسين نصيبًا أقل." },
          { error: "التحدب للأمام أو الانحناء من الخصر لمساعدة الرفع.", fix: "قف منتصبًا والصدر مرفوع والرقبة ممتدة؛ فالانحناء للأمام يستعين بالجاذبية لتزييف الرفع ويهدم الوضعية التي تحاول الإطالة فتحها." },
          { error: "الاستعجال في الرفع وإسقاط الذراعين نهاية التثبيت.", fix: "ارفع ببطء، وثبت عشرين إلى ثلاثين ثانية بهدوء، وأنزل ببطء — فالإسقاط السريع لا يتيح لمقدمة الكتف وقتًا للتأقلم." },
        ],
        alternatives: "الخط نفسه يُفتح من عدة زوايا في هذا الدليل. إطالة البايسبس جالسًا — نسخة الدليل الجالسة مع شريك يمسك الرسغين — تمدد العضلة والذراعان مستقيمتان خلف الجسم على الأرض؛ وإطالة الجزء العلوي بالكرسي تؤدي الوظيفة نفسها وحدها من كرسي؛ والإطالة الصاعدة تنقل الذراعين فوق الرأس بدلًا من ذلك. ولتدليك العضلة نفسها بدل تمديدها تضغط صفحة العضدية بالأسطوانة على أعلى الذراع الخارجي. ومن لا يستطيع ضم يديه يمسك منشفة بينهما ويقرّب اليدين مع الوقت.",
        progression: "الارتفاع والزمن هما مقبضا الضبط. ابدأ واليدان متضممتان والرفع صغيرًا والتثبيت عشرين إلى ثلاثين ثانية؛ وتقدم برفع الذراعين بضعة سنتيمترات كل أسبوع حتى يصبح التمدد واضحًا على طول مقدمة الذراعين، وبإطالة التثبيت نحو خمس وأربعين ثانية. ومن يريد أكثر يقف خلف درابزين منخفض أو رخامة ويستريح اليدين عليها ويخطو إلى الأمام، أو ينتقل إلى النسخة الجالسة مع شريك لمدى أطول. ومن لا تحتمل كتفاه الوضعية يبدأ بإطالة الكرسي حيث يحدد الكرسي الارتفاع.",
        programming: "تثبيتان أو ثلاثة من عشرين إلى ثلاثين ثانية في الجلسة وصفة شائعة — فسطر الدليل لا يحدد زمنًا. وأفضل موضع بعد تدريب الذراعين حين تكون ذات الرأسين ممتلئة ومقدمة الكتف دافئة؛ ويفيد أيضًا قبل الضغط أو الكيرل بتثبيت أقصر وألطف من عشر إلى خمس عشرة ثانية. وعلى المكتب يضاعف نفسه فاتحًا للصدر — تثبيت واحد كل ساعتين يعكس وضعية الانحناء إلى الأمام. وتنفس في الإطالة؛ كل زفير يتيح للذراعين الارتفاع أعلى قليلًا.",
        safety: "مقدمة الكتف هي البنية التي يجب احترامها. ارفع فقط إلى حد تمدد على طول ذات الرأسين؛ والقرصة في مقدمة الكتف تعني أن الذراعين أعلى من اللازم أو أن تدوير الراحتين إلى الأسفل أشد من اللازم — قلل الرفع قبل أن تقلل التثبيت. وأبقِ الرقبة ممتدة والأضلاع مسحوبة إلى الأسفل بدل تقويس الظهر لمساعدة الذراعين. ومن لديه إصابة كتف، خصوصًا في مقدمة المفصل، عليه أن يستأذن مختصًا أولًا. وإن شعرت بتنميل في اليدين فأنزل الذراعين فورًا — فالتنميل إشارة إلى أن الارتفاع أو تدوير الراحتين أكبر من وسع الكتف اليوم، وليس جزءًا من التمدد.",
      },
    },
    faq: {
      en: [
        { q: "Where should I feel the standing biceps stretch?", a: "Along the front of the upper arms and across the chest, with a reaching sensation at the front of the shoulders. A feeling in the elbows or wrists means the arms are bending or the hands are not clasped correctly." },
        { q: "Why do the palms face down?", a: "The turn positions the forearms so the stretch lands on the biceps rather than spreading only through the chest; it is part of the library's sequence — palms together, then rotated down, then lifted." },
        { q: "I cannot clasp my hands behind my back. What now?", a: "Hold a towel or a strap between the hands instead; it widens the grip until the shoulders adapt. Over weeks the hands walk closer together along the towel until the palms meet." },
      ],
      ar: [
        { q: "أين أشعر بإطالة البايسبس واقفًا؟", a: "على طول مقدمة أعلى الذراعين وعبر الصدر، مع إحساس بالمدّ في مقدمة الكتفين. والإحساس في المرفقين أو الرسغين يعني أن الذراعين تنثنيان أو أن اليدين غير مضبوطتين." },
        { q: "لماذا تواجه الراحتان الأسفل؟", a: "التدوير يضع الساعدين في وضع يجعل التمدد يحط على ذات الرأسين بدل أن ينتشر في الصدر وحده؛ وهو جزء من تسلسل الدليل — راحتان معًا، ثم تدوير إلى الأسفل، ثم رفع." },
        { q: "لا أستطيع ضم يديّ خلف ظهري. ما الحل؟", a: "أمسك منشفة أو حزامًا بين اليدين؛ فهو يوسع القبضة حتى تتأقلم الكتفان. وعلى مدى أسابيع تتقارب اليدان على المنشفة حتى تلتقيا الراحتان." },
      ],
    },
    links: [
      { hrefEn: "/exercises/seated-biceps", hrefAr: "/ar/exercises/seated-biceps", labelEn: "Seated biceps stretch: the partner version", labelAr: "إطالة البايسبس جالسًا: نسخة الشريك" },
      { hrefEn: "/exercises/brachialis-smr", hrefAr: "/ar/exercises/brachialis-smr", labelEn: "Brachialis foam rolling: press the same muscle", labelAr: "تدحرج العضدية بالأسطوانة: اضغط العضلة نفسها" },
      { hrefEn: "/programs/home-dumbbell-ppl", hrefAr: "/ar/programs/home-dumbbell-ppl", labelEn: "Home dumbbell push-pull-legs program", labelAr: "برنامج الدفع والسحب والأرجل المنزلي بالدمبل" },
    ],
  },
  "tricep-side-stretch": {
    intro: {
      en: "Reach one arm across the body and over the opposite shoulder, take hold of its elbow with the other hand, and wait for the stretch in the tricep — then repeat with the other arm. The library compresses the whole exercise into one sentence, and that sentence contains the two things that distinguish it from the simpler cross-body shoulder stretch: the arm goes over the shoulder rather than across the chest, which carries the pull from the back of the shoulder into the back of the upper arm, and the free hand holds the elbow so the angle can be set precisely. Shoulders are the library's secondary; triceps the primary. Beginner level, nothing required but a floor to stand on.",
      ar: "مدّ ذراعًا عبر جسمك وفوق الكتف المقابل، وأمسك مرفقها باليد الأخرى، وانتظر تمدد الترايسبس — ثم كرر بالذراع الأخرى. يضغط الدليل التمرين كله في جملة واحدة، وتحمل تلك الجملة ما يميزه عن إطالة الكتف البسيطة عبر الجسم: الذراع تذهب فوق الكتف لا عبر الصدر، فينتقل الشد من مؤخرة الكتف إلى مؤخرة أعلى الذراع، واليد الحرة تمسك المرفق كي تُضبط الزاوية بدقة. الكتفان مساعدان في الدليل، والترايسبس أساسي. مستوى مبتدئ، ولا يلزم إلا أرض تقف عليها.",
    },
    sections: {
      en: {
        muscles: "The triceps is the target and the part that lengthens most is the long head, the portion that crosses the shoulder as well as the elbow because it attaches just below the shoulder socket. Carrying the arm across and over the opposite shoulder places the upper arm in a position the long head rarely visits, and the gentle pull on the elbow sets the angle. The shoulder — the library's secondary — is both the route and the anchor: the hand that holds the elbow keeps the shoulder blade steady so the stretch stays in the arm. Keeping the wrist neutral, as the library's tips advise, stops the pull from leaking into the forearm.",
        mistakes: [
          { error: "Pulling hard on the elbow.", fix: "The library says until you feel a stretch, not until you feel pain; draw the elbow gently across and let time do the rest — the triceps responds to a patient hold." },
          { error: "Letting the arm slide down to chest height.", fix: "Keep the hand over the opposite shoulder, as the instruction places it; at chest height the exercise becomes the plain cross-body shoulder stretch and the triceps stops feeling it." },
          { error: "Pushing on the elbow with the heel of the hand.", fix: "Cup the elbow with the fingers rather than pressing the point of the joint — the goal is to move the arm, not to press the bone." },
          { error: "Dropping the head or turning the face toward the arm.", fix: "Keep the head upright and the neck long; a dropped head rounds the upper back and lets the shoulder roll forward, which loosens the stretch." },
        ],
        alternatives: "The other library pages for the same muscle come from different directions. The triceps stretch reaches the hand behind the head and pulls the elbow — the overhead version; the overhead triceps page uses a partner for an isometric version; the standing towel triceps extension works the same muscle overhead with a partner supplying the resistance through a towel. For the simpler cross-body version that stops at the back of the shoulder, the shoulder stretch keeps the arm at chest height. Any of them works at a desk, in a warm-up, or between pressing sets.",
        progression: "Angle is the dial, and it moves in small steps. Begin with the hand resting on the shoulder and the free hand lightly on the elbow; hold twenty to thirty seconds and breathe. Progress by walking the fingers a little further over the shoulder toward the back, by drawing the elbow a few centimetres further across, or by holding longer — up to about forty-five seconds. People who cannot reach the shoulder can hold a towel between the hands and pull gently; people who want the deeper overhead line can move to the triceps stretch page.",
        programming: "Hold twenty to thirty seconds per arm — a common prescription, since the library sets no time — and repeat two or three times on each side, matching the sides. Before pressing or pushdowns, a shorter hold of ten to fifteen seconds prepares the long head; after an arm session, longer holds help the muscle settle. It is a sensible between-set stretch on a push day, done while the other arm rests. Always do both arms, even when only one feels tight.",
        safety: "The elbow is the structure to respect: hold it without pressing on the point, and never force it across — the stretch should be felt in the back of the upper arm, not in the joint or the front of the shoulder. Stop at tingling in the hand or a sharp pinch; both mean the angle is too aggressive. Anyone with an elbow or shoulder injury should get a clinician's clearance before pulling across the body.",
      },
      ar: {
        muscles: "الترايسبس هو الهدف، والجزء الأكثر تمددًا هو الرأس الطويل، وهو الجزء الذي يعبر الكتف والمرفق معًا لأنه يرتكز أسفل تجويف الكتف مباشرة. ونقل الذراع عبر الجسم وفوق الكتف المقابل يضع أعلى الذراع في وضع نادرًا ما يزوره الرأس الطويل، والجذب اللطيف على المرفق يضبط الزاوية. والكتف — مساعد الدليل — هو الطريق والمرساة معًا: فاليد التي تمسك المرفق تحفظ لوح الكتف ثابتًا كي يبقى التمدد في الذراع. وإبقاء الرسغ محايدًا، كما تنصح نصائح الدليل، يمنع تسرب الشد إلى الساعد.",
        mistakes: [
          { error: "الجذب بقوة على المرفق.", fix: "يقول الدليل حتى تشعر بالتمدد لا حتى تشعر بالألم؛ اجذب المرفق بلطف إلى الداخل ودع الزمن يفعل الباقي — فالترايسبس يستجيب لتثبيت صبور." },
          { error: "انزلاق الذراع إلى ارتفاع الصدر.", fix: "أبقِ اليد فوق الكتف المقابل كما يضعها التعليم؛ فعند ارتفاع الصدر يصبح التمرين إطالة الكتف العادية عبر الجسم ويتوقف الترايسبس عن الشعور به." },
          { error: "دفع المرفق بكعب اليد.", fix: "احتضن المرفق بأصابعك بدل الضغط على رأس المفصل — فالهدف تحريك الذراع لا عصر العظم." },
          { error: "إسقاط الرأس أو الالتفات نحو الذراع.", fix: "أبقِ الرأس منتصبًا والرقبة ممتدة؛ فالرأس المتدلي يقوّس أعلى الظهر ويترك الكتف يتدحرج للأمام فيرخي التمدد." },
        ],
        alternatives: "صفحات الدليل الأخرى للعضلة نفسها تأتي من اتجاهات مختلفة. إطالة الترايسبس تصل اليد خلف الرأس وتجذب المرفق — النسخة فوق الرأس؛ وصفحة الترايسبس فوق الرأس تستعين بشريك لنسخة ثابتة؛ ومد الترايسبس بالمنشفة واقفًا يعمل العضلة نفسها فوق الرأس بمقاومة يبذلها شريك عبر منشفة. وللنسخة الأبسط عبر الجسم التي تتوقف عند مؤخرة الكتف تبقي إطالة الكتف الذراع عند ارتفاع الصدر. وكلها تصلح على المكتب وفي الإحماء وبين مجموعات الضغط.",
        progression: "الزاوية هي مقبض الضبط، وتتحرك بخطوات صغيرة. ابدأ واليد مستريحة على الكتف واليد الحرة خفيفة على المرفق؛ وثبت عشرين إلى ثلاثين ثانية وتنفس. وتقدم بمشي الأصابع أبعد قليلًا فوق الكتف نحو الخلف، أو بجذب المرفق بضعة سنتيمترات أبعد إلى الداخل، أو بإطالة التثبيت حتى نحو خمس وأربعين ثانية. ومن لا يصل إلى الكتف يمسك منشفة بين اليدين ويجذب بلطف؛ ومن يريد الخط الأعمق فوق الرأس ينتقل إلى صفحة إطالة الترايسبس.",
        programming: "ثبت عشرين إلى ثلاثين ثانية لكل ذراع — وصفة شائعة لأن الدليل لا يحدد زمنًا — وكرر مرتين أو ثلاثًا لكل جانب مع تكافؤ الجانبين. وقبل الضغط أو الدفع للأسفل يهيئ تثبيت أقصر من عشر إلى خمس عشرة ثانية الرأس الطويل؛ وبعد جلسة ذراعين تساعد التثبيتات الأطول العضلة على الاستقرار. وهو تمدد معقول بين المجموعات في يوم الدفع تؤديه والذراع الأخرى ترتاح. وأدِ الذراعين معًا دائمًا حتى لو كانت واحدة فقط متيبسة.",
        safety: "المرفق هو البنية التي يجب احترامها: أمسكه دون ضغط على رأسه، ولا تفرض عليه العبور أبدًا — فالتمدد يُحس في مؤخرة أعلى الذراع لا في المفصل أو مقدمة الكتف. وتوقف عند تنميل اليد أو قرصة حادة؛ وكلاهما يعني أن الزاوية أشد من اللازم. ومن لديه إصابة مرفق أو كتف عليه أن يحصل على موافقة مختص قبل الجذب عبر الجسم.",
      },
    },
    faq: {
      en: [
        { q: "Where should I feel the tricep side stretch?", a: "Along the back of the upper arm — the long head of the triceps — on the arm that reaches over the shoulder. A stretch only at the back of the shoulder means the arm is at chest height rather than over the shoulder." },
        { q: "How is it different from the triceps stretch behind the head?", a: "Direction of reach. Here the arm travels across and over the opposite shoulder; the overhead version reaches the hand straight behind the head. Both lengthen the long head; the overhead one tends to reach it more." },
        { q: "Should I pull the elbow with force?", a: "No. The library says to hold the elbow until you feel a stretch; the pull is light and the hold is patient. Force produces a guarded muscle, not a longer one." },
      ],
      ar: [
        { q: "أين أشعر بإطالة الترايسبس الجانبية؟", a: "على طول مؤخرة أعلى الذراع — الرأس الطويل للترايسبس — في الذراع التي تمتد فوق الكتف. والتمدد في مؤخرة الكتف وحده يعني أن الذراع عند ارتفاع الصدر لا فوق الكتف." },
        { q: "ما الفرق بينها وبين إطالة الترايسبس خلف الرأس؟", a: "اتجاه الوصول. هنا تنتقل الذراع عبر الجسم وفوق الكتف المقابل؛ والنسخة فوق الرأس تصل اليد مباشرة خلف الرأس. وكلتاهما تمدد الرأس الطويل؛ وفوق الرأس تصل إليه أكثر غالبًا." },
        { q: "هل أجذب المرفق بقوة؟", a: "لا. يقول الدليل أمسك المرفق حتى تشعر بالتمدد؛ فالجذب خفيف والتثبيت صبور. والقوة تنتج عضلة متحفظة لا أطول." },
        { q: "متى تكون هذه النسخة أفضل من النسخة خلف الرأس؟", a: "حين يرفض الكتف الوضع فوق الرأس أو يشعر بقرصة فيه؛ فمسار الذراع عبر الصدر وفوق الكتف المقابل يبقي المفصل بعيدًا عن أقصى مدى فوق الرأس مع الحفاظ على تمدد الرأس الطويل. وكثير ممن يقضون يومهم على المكاتب يجدونها مدخلًا أسهل قبل الانتقال إلى النسخة الكاملة." },
      ],
    },
    links: [
      { hrefEn: "/exercises/triceps-stretch", hrefAr: "/ar/exercises/triceps-stretch", labelEn: "Triceps stretch: the overhead version", labelAr: "إطالة الترايسبس: النسخة فوق الرأس" },
      { hrefEn: "/exercises/shoulder-stretch", hrefAr: "/ar/exercises/shoulder-stretch", labelEn: "Shoulder stretch: the chest-height cross-body reach", labelAr: "إطالة الكتف: الوصول عبر الجسم عند ارتفاع الصدر" },
      { hrefEn: "/blog/warm-up-before-lifting-5min-routine", hrefAr: "/ar/blog/best-dynamic-stretching-before-gym", labelEn: "The five-minute warm-up routine", labelAr: "الإحماء الديناميكي قبل الصالة" },
    ],
  },

  "triceps-stretch": {
    intro: {
      en: "Hand behind the head, other hand on the elbow, a gentle pull, ten to twenty seconds, then switch — the library's single sentence is the classic overhead triceps stretch, and it is short because the movement needs nothing more. Reaching the hand down the back places the long head of the triceps on stretch from the shoulder end while the pull on the elbow adds length from the elbow end; the lats, the library's secondary, lengthen along with it because they share the line up the back of the armpit. It is the stretch to reach for after push-ups and pressing, before overhead work, and at any desk where the elbows have spent the day bent.",
      ar: "اليد خلف الرأس، واليد الأخرى على المرفق، وجذب لطيف، عشر إلى عشرين ثانية، ثم تبديل الجانب — جملة الدليل الوحيدة هي إطالة الترايسبس الكلاسيكية فوق الرأس، وهي قصيرة لأن الحركة لا تحتاج أكثر. فوصول اليد إلى أسفل الظهر يضع الرأس الطويل للترايسبس في تمدد من طرفه عند الكتف، بينما يضيف الجذب على المرفق طولًا من طرفه عند المرفق؛ وعضلة أوسع الظهر، مساعدة الدليل، تتمدد معه لأنها تشترك في الخط الصاعد خلف الإبط. وهي الإطالة التي تؤديها بعد الضغط والبرس، وقبل العمل فوق الرأس، وعلى أي مكتب قضى المرفقان فيه اليوم منثنيين.",
    },
    sections: {
      en: {
        muscles: "The triceps' long head is the part that makes this stretch worth doing: it attaches just below the shoulder socket as well as to the elbow, so it can only be fully lengthened when the arm is overhead — which is exactly what the hand-behind-the-head position arranges. The lateral and medial heads, which cross only the elbow, lengthen as the elbow bends fully. The lats, listed as the secondary, run from the upper arm to the lower back and are drawn taut when the arm is lifted overhead, which is why a tall, upright posture changes where the stretch is felt. The free hand does nothing but set the angle.",
        mistakes: [
          { error: "Yanking the elbow to speed things up.", fix: "The library says gently pull; ease the elbow back until a stretch appears and let the ten-to-twenty-second hold do the work — a yank makes the muscle guard." },
          { error: "Letting the elbow point forward instead of up.", fix: "Keep the elbow aimed at the ceiling so the arm stays in the overhead plane; an elbow that drifts forward takes the long head off stretch." },
          { error: "Arching the back or leaning sideways to reach further.", fix: "Stay tall with the ribs down and the hips square; the lats are part of this stretch, and a side-lean pulls them on one side only while moving the stretch out of the arm." },
          { error: "Dropping the chin and pushing the head forward.", fix: "Keep the head up and the neck long; the hand is behind the head, not the head in front of the hand." },
        ],
        alternatives: "The overhead family has several doors. The tricep side stretch takes the arm across and over the opposite shoulder instead of straight behind the head, a version for shoulders that dislike the overhead position; the standing towel triceps extension works the same muscle overhead with a partner resisting through a towel; the overhead triceps page uses a partner for an isometric version. Loaded options for the same muscle — the standing dumbbell triceps extension and the pushdown — are the strength side of the family. The shoulder stretch covers the back of the shoulder if that is where the tightness sits.",
        progression: "Start wherever the arm reaches today — the hand may only reach the ear — and hold for the library's ten to twenty seconds. Progress by walking the hand lower down the back a finger-width at a time, by extending the hold toward thirty seconds, and then by adding the towel assist: drape a towel over the shoulder, grip it with the lower hand behind the back, and pull gently with the upper hand. People who cannot reach behind the head can begin with the tricep side stretch, where the arm travels across the chest instead.",
        programming: "The library's own dose — ten to twenty seconds, then switch sides — repeated two or three times per arm is the starting prescription, and longer holds of up to thirty seconds are a common progression. Place it after pressing and pushdowns in a cooldown, before overhead lifting as a short warm-up hold, and at the desk between long sessions of typing. Match the two arms in time and depth; the tighter arm can take an extra hold. Breathe out as the elbow eases back.",
        safety: "The pull is meant to be gentle — the library's word — and the stretch should sit along the back of the upper arm. A sharp sensation at the inner elbow or the front of the shoulder means the pull is too strong or the elbow has drifted; ease off before extending the hold. Anyone with an elbow that locks or clicks painfully, or a shoulder that will not go overhead, should get a clinician's opinion before working on the range.",
      },
      ar: {
        muscles: "الرأس الطويل للترايسبس هو الجزء الذي يجعل هذه الإطالة تستحق الأداء: فهو يرتكز أسفل تجويف الكتف مباشرة كما يرتكز على المرفق، فلا يتمدد كاملًا إلا والذراع فوق الرأس — وهذا بالضبط ما ترتبه وضعية اليد خلف الرأس. والرأسان الوحشي والإنسي، اللذان يعبران المرفق وحده، يتمددان مع ثني المرفق كاملًا. وعضلة أوسع الظهر، المساعدة المذكورة، تمتد من أعلى الذراع إلى أسفل الظهر وتشتد مع رفع الذراع فوق الرأس، ولهذا يغيّر الوقوف المنتصب موضع الشعور بالتمدد. واليد الحرة لا تفعل شيئًا سوى ضبط الزاوية.",
        mistakes: [
          { error: "خطف المرفق لتسريع النتيجة.", fix: "يقول الدليل اسحب بلطف؛ أعِد المرفق إلى الخلف حتى يظهر التمدد ودع تثبيت العشر إلى العشرين ثانية يقوم بالعمل — فالخطف يجعل العضلة تتحفظ." },
          { error: "توجيه المرفق إلى الأمام بدل الأعلى.", fix: "أبقِ المرفق متجهًا إلى السقف كي تبقى الذراع في المستوى فوق الرأس؛ فالمرفق المتقدم إلى الأمام يخرج الرأس الطويل من التمدد." },
          { error: "تقويس الظهر أو الميل جانبًا للوصول إلى أبعد.", fix: "ابقَ منتصبًا والأضلاع إلى الأسفل والوركان مستويان؛ فأوسع الظهر جزء من هذه الإطالة، والميل الجانبي يشدّها في جانب واحد فقط وينقل التمدد خارج الذراع." },
          { error: "إسقاط الذقن ودفع الرأس للأمام.", fix: "أبقِ الرأس مرفوعًا والرقبة ممتدة؛ فاليد هي التي خلف الرأس لا الرأس أمام اليد." },
        ],
        alternatives: "لعائلة ما فوق الرأس عدة أبواب. إطالة الترايسبس الجانبية تنقل الذراع عبر الجسم وفوق الكتف المقابل بدل أن تصل مباشرة خلف الرأس، وهي نسخة لمن لا يحبذ كتفاه الوضع فوق الرأس؛ ومد الترايسبس بالمنشفة واقفًا يعمل العضلة نفسها فوق الرأس بمقاومة شريك عبر منشفة؛ وصفحة الترايسبس فوق الرأس تستعين بشريك لنسخة ثابتة. والخيارات المثقلة للعضلة نفسها — مد الترايسبس بالدمبل واقفًا والدفع للأسفل بالكيبل — هي وجه القوة في العائلة. وتغطي إطالة الكتف مؤخرة الكتف إن كان التيبس هناك.",
        progression: "ابدأ حيث تصل الذراع اليوم — فقد لا تصل اليد إلا إلى الأذن — وثبت عشر إلى عشرين ثانية كما عند الدليل. وتقدم بمشي اليد إلى أسفل الظهر عرض إصبع في المرة، وبإطالة التثبيت نحو ثلاثين ثانية، ثم بإضافة المنشفة: ألقِ منشفة على الكتف، وأمسك طرفها باليد العليا، أوصِل طرفها الآخر خلف الظهر باليد السفلى، واسحب بلطف. ومن لا يستطيع الوصول خلف الرأس يبدأ بإطالة الترايسبس الجانبية حيث تنتقل الذراع عبر الصدر بدلًا من ذلك.",
        programming: "جرعة الدليل نفسها — عشر إلى عشرين ثانية ثم تبديل الجانبين — مكررة مرتين أو ثلاثًا لكل ذراع هي الوصفة الأولى، والتثبيتات الأطول حتى ثلاثين ثانية تقدم شائع. ضعها بعد الضغط والدفع للأسفل في التهدئة، وقبل الرفع فوق الرأس كتثبيت إحماء قصير، وعلى المكتب بين ساعات الكتابة الطويلة. طابق الذراعين في الزمن والعمق؛ ويمكن للذراع الأكثر تيبسًا أن تأخذ تثبيتًا إضافيًا. وازفر مع عودة المرفق إلى الخلف.",
        safety: "الجذب يُفترض أن يكون لطيفًا — كلمة الدليل — والتمدد ينبغي أن يجلس على طول مؤخرة أعلى الذراع. والإحساس الحاد في باطن المرفق أو مقدمة الكتف يعني أن الجذب أقوى من اللازم أو أن المرفق انحرف؛ فخفف قبل أن تطيل التثبيت. ومن لديه مرفق ينغلق أو يُطلق طقطقة مؤلمة أو كتف لا يرتفع فوق الرأس عليه أن يأخذ رأي مختص قبل أن يتمرن على هذا المدى.",
      },
    },
    faq: {
      en: [
        { q: "Where should I feel the triceps stretch?", a: "Along the back of the upper arm, often high toward the armpit where the long head attaches. A feeling in the shoulder joint itself or the neck usually means the elbow has drifted forward or the head has dropped." },
        { q: "My hand cannot reach behind my head. What can I do?", a: "Use a towel: drape it over the shoulder, hold one end with the upper hand and reach the other end behind the back with the lower hand, then pull gently. Over weeks the hands close the gap." },
        { q: "How long and how often?", a: "The library prescribes ten to twenty seconds per side; repeat two or three times, daily if the arms are tight, and extend the hold toward thirty seconds as the range improves." },
        { q: "Does it stretch the lats too?", a: "Yes — the lats are the library's secondary here; with the arm overhead and the posture tall, the stretch often runs from the armpit down the side of the ribs." },
      ],
      ar: [
        { q: "أين أشعر بإطالة الترايسبس؟", a: "على طول مؤخرة أعلى الذراع، وغالبًا في الأعلى نحو الإبط حيث يرتكز الرأس الطويل. والإحساس في مفصل الكتف نفسه أو الرقبة يعني غالبًا أن المرفق تقدم إلى الأمام أو أن الرأس هبط." },
        { q: "لا تصل يدي خلف رأسي. ماذا أفعل؟", a: "استعمل منشفة: ألقِها على الكتف، وأمسك طرفًا باليد العليا وأوصِل الطرف الآخر خلف الظهر باليد السفلى، ثم اسحب بلطف. وعلى مدى أسابيع تُغلق اليدان المسافة." },
        { q: "كم أثبت وكم مرة؟", a: "يصف الدليل عشرًا إلى عشرين ثانية لكل جانب؛ كرر مرتين أو ثلاثًا، ويوميًا إن كانت الذراعان متيبستين، وأطِل التثبيت نحو ثلاثين ثانية مع تحسن المدى." },
        { q: "هل تمدد أوسع الظهر أيضًا؟", a: "نعم — فأوسع الظهر هي مساعدة الدليل هنا؛ ومع الذراع فوق الرأس والوقفة المنتصبة يجري التمدد غالبًا من الإبط على جانب الأضلاع." },
      ],
    },
    links: [
      { hrefEn: "/exercises/tricep-side-stretch", hrefAr: "/ar/exercises/tricep-side-stretch", labelEn: "Tricep side stretch: the across-the-shoulder version", labelAr: "إطالة الترايسبس الجانبية: نسخة فوق الكتف" },
      { hrefEn: "/exercises/standing-towel-triceps-extension", hrefAr: "/ar/exercises/standing-towel-triceps-extension", labelEn: "Standing towel triceps extension: partner-resisted overhead version", labelAr: "مد الترايسبس بالمنشفة واقفًا: النسخة فوق الرأس بمقاومة شريك" },
      { hrefEn: "/programs/gym-ppl-intermediate", hrefAr: "/ar/programs/gym-ppl-intermediate", labelEn: "Intermediate push-pull-legs program", labelAr: "برنامج الدفع والسحب والأرجل للمتوسطين" },
    ],
  },
};
