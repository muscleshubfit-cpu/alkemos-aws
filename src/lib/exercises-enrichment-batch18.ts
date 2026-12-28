/**
 * EXERCISES-ENRICHMENT — BATCH 18 (P2-9 tail batches 17-24 —
 * SEO-GEO-CLOSURE-VERIFY 2026-12-28; same laws, same canary, same gates
 * as batches 1-16, zero new routes).
 *
 * Legs — stretch/mobility half #2: intermediate-groin-stretch ·
 * groin-and-back-stretch · knee-circles · ankle-on-the-knee ·
 * looking-at-ceiling · downward-facing-balance.
 * Every fact quoted about each movement (the belt-looped leg swung to the
 * side, the ten-to-twenty curl with elbows to the inner thighs, the
 * circling knees with the hands at the waist, the ankle crossed on the
 * opposite knee, the heels held and the gaze at the ceiling, the walk-out
 * on the exercise ball) comes from the exercise's own row in
 * src/lib/exercises.ts (fact copy: work/thin-exercises.json). Durations
 * the row omits, rounds, and placement in the session are standard
 * coaching prescription stated as practice guidance.
 */

import type { ExerciseEnrichment } from "@/lib/exercises-enrichment";

export const BATCH_18: Record<string, ExerciseEnrichment> = {
  "intermediate-groin-stretch": {
    intro: {
      en: "Lie down, loop a belt around one foot, and let the leg fall out to the side — that is the shape of the intermediate groin stretch, and the floor is what makes it work. The library's steps are precise about the setup: on your back with both legs extended, swing the belted leg as far to the side as it will go, then pull gently on the belt until you feel tension in the groin and the hamstring, hold for ten to twenty seconds, and repeat on the other side. The library files the movement under the hamstrings; its own cue names the groin too, and the intermediate rating reflects a leg that has to travel sideways from a pinned pelvis.",
      ar: "استلقِ، وأحط حزامًا حول قدم واحدة، ودع الساق تهبط إلى الجانب — هذا شكل إطالة الأربية المتوسطة، والأرض هي ما يجعلها تعمل. خطوات المكتبة دقيقة في الإعداد: على ظهرك والساقان ممدودتان، حرّك الساق ذات الحزام نحو الجانب أقصى ما تستطيع، ثم اسحب الحزام بلطف حتى تشعر بتوتر في الأربية والعضلة الخلفية للفخذ، واثبت عشرًا إلى عشرين ثانية، وكرر على الجانب الآخر. تسجل المكتبة الحركة تحت الخلفية، وإشارتها نفسها تذكر الأربية أيضًا، وتصنيفها المتوسط يعكس ساقًا عليها أن تسافر جانبيًا من حوض مثبت.",
    },
    sections: {
      en: {
        muscles: "Two muscle groups share the pull. The adductors — the inner-thigh muscles that run from the pubic bone down toward the knee — lengthen as the leg travels away from the midline; the floor keeps the other leg and the pelvis from following it, which is what gives the stretch its leverage. The hamstrings, listed as the primary muscle, are lengthened along the back of the moving thigh because the leg stays long. The belt is not a muscle, but it decides how far the leg travels and how long the arm can stay relaxed while it does.",
        mistakes: [
          { error: "Letting the pelvis roll toward the stretching leg.", fix: "Keep the opposite hip heavy on the floor — if it lifts, the leg has gone further than the inner thigh allows and the stretch has leaked into the lower back. Bring the leg back a few centimetres until the hip settles." },
          { error: "Bending the knee of the moving leg to get it further down.", fix: "The row swings the leg out with the belt on the foot, and a straight leg is what keeps the hamstring in the stretch; a bent knee drops the foot to the floor without lengthening anything." },
          { error: "Yanking the belt to force the leg to the floor.", fix: "The instruction is a gentle pull that creates tension, not a leg that touches the ground. The floor is a direction, not a target — stop where the pull is clear and hold there." },
          { error: "Holding the breath and tensing the shoulders.", fix: "Let the shoulders and the free leg stay heavy, and breathe out as the leg lowers — a body that holds its breath holds its adductors too." },
        ],
        alternatives: "Groin and back stretch sits upright with the feet together and curls the elbows toward the inner thighs, adding the back to the inner-thigh work. Side lying groin stretch turns the same idea onto the side and lets the knee bend for an easier entry. Lying bent leg groin is the partner-assisted version for anyone with a helper. When no belt is nearby, a towel or a resistance band takes its place without changing the stretch. A short warm-up from our blog is a fair thing to run before the first side of this one on a cold day.",
        progression: "The first rung is the leg's honest sideways range with the knee long and the other hip pinned; the second is the full twenty-second hold at that range; the third is a few more degrees of travel as the inner thigh gives way over weeks. A second hold on the tighter side is a standard way to even out a left-right difference. Keep the belt's pull gentle throughout — in this stretch, range is earned by relaxing, not by leaning on the strap.",
        programming: "One or two holds of ten to twenty seconds per leg, daily or at the end of a session, is a common dose. The lying position makes it a natural cool-down or evening stretch, and it fits well after lower-body training when the legs are warm. Keep the free leg straight and relaxed on the floor, switch sides with the same count, and finish by drawing both knees to the chest for a breath before standing. Our workout tracker can hold the seconds per side so the two legs can be compared honestly.",
        safety: "The inner thigh and its attachment at the pubic bone are the watch points: the adductors anchor right there, and a leg forced to the floor can pull hard on that anchor. A stretch felt deep in the groin crease rather than along the inner thigh points to a pull that is too strong or a leg that has travelled too far out. Anyone with a recent groin strain should let it heal fully before lying back into this one.",
      },
      ar: {
        muscles: "مجموعتان عضليتان تتقاسمان الشد. المقربات — عضلات الفخذ الداخلية الممتدة من عظم العانة نحو الركبة — تطول مع ابتعاد الساق عن خط الوسط؛ والأرض تمنع الساق الأخرى والحوض من ملاحقتها، وهذا ما يمنح الإطالة رافعتها. والخلفية، المسجلة عضلة أساسية، تطول على طول مؤخرة الفخذ المتحرك لأن الساق تبقى ممدودة. والحزام ليس عضلة، لكنه يقرر مقدار ما تسافره الساق ومدى استطاعة الذراع البقاء مرتخية وهي تسحب.",
        mistakes: [
          { error: "تدحرج الحوض نحو الساق المُطالة.", fix: "أبقِ الورك المقابل ثقيلًا على الأرض — فإن ارتفع، فقد ذهبت الساق أبعد مما تسمح به الفوخذ الداخلية وتسربت الإطالة إلى أسفل الظهر. أعِد الساق سنتيمترات قليلة حتى يستقر الورك." },
          { error: "ثني ركبة الساق المتحركة لإنزالها أكثر.", fix: "تحرّك الصفحة الساق جانبيًا والحزام على القدم، والساق المستقيمة هي ما يبقي الخلفية في الإطالة؛ والركبة المثنية تُنزل القدم إلى الأرض دون أن تطيل شيئًا." },
          { error: "خبط الحزام لإجبار الساق على الأرض.", fix: "التعليمة شد لطيف يولد توترًا، لا ساق تلامس الأرض. فالأرض اتجاه لا هدف — توقف حيث يصبح الشد واضحًا واثبت هناك." },
          { error: "حبس النفس وتوتر الكتفين.", fix: "دع الكتفين والساق الحرة ثقيلين، وأزفر مع هبوط الساق — فالجسم الذي يحبس نَفَسه يحبس مقرباته أيضًا." },
        ],
        alternatives: "إطالة الأربية والظهر تجلس منتصبة والقدمان متجمعتان وتُنزل المرفقين نحو داخل الفخذين، فتضيف الظهر إلى عمل الفخذ الداخلية. وإطالة الأربية على الجانب تقلب الفكرة نفسها على الجنب وتتيح ثني الركبة مدخلًا أسهل. وإطالة الأربية مستلقيًا بركبة مثنية نسخة بمساعدة شريك لمن لديه من يعاونه. وحين لا يكون الحزام قريبًا، تحل المنشفة أو شريطة المقاومة محله دون تغيير الإطالة. ويمكن أن يسبق الجانب الأول منها إحماء قصير من روتين الإحماء عندنا في المدونة في اليوم البارد.",
        progression: "الدرجة الأولى مدى الساق الصادق جانبيًا والركبة ممدودة والورك الآخر مثبت؛ والثانية التثبيت الكامل عشرين ثانية عند ذلك المدى؛ والثالثة درجات إضافية مع استسلام الفخذ الداخلية على مدى أسابيع. وتثبيت ثانٍ للجانب الأكثر تيبسًا طريقة معتادة لتسوية الفرق بين اليمين واليسار. وأبقِ شد الحزام لطيفًا طوال الوقت — فالمدى هنا يُكتسب بالاسترخاء لا بالاتكاء على الشريط.",
        programming: "تثبيت أو اثنان من عشر إلى عشرين ثانية لكل ساق، يوميًا أو في نهاية الجلسة، جرعة شائعة. ووضعية الاستلقاء تجعلها تهدئة طبيعية أو إطالة مسائية، وتلائم ما بعد تمارين الجزء السفلي والساقان دافئتان. أبقِ الساق الحرة ممدودة مرتخية على الأرض، وبدّل الجانبين بالعدّ نفسه، وأنهِ بضم الركبتين إلى الصدر نَفَسًا واحدًا قبل النهوض. ويستطيع متتبع التمارين حمل الثواني لكل جانب لمقارنة الساقين بأمانة.",
        safety: "الفخذ الداخلية وارتكازها عند عظم العانة هما نقطتا المراقبة: فالمقربات ترتكز هناك مباشرة، والساق المُجبرة على الأرض قد تشد ذلك الارتكاز بقوة. والإطالة التي تُحس في عمق ثنية الأربية لا على طول الفخذ الداخلية معناها أن الشد أقوى من اللازم أو الساق أبعد من اللازم. ومن أصيب حديثًا بتمزق في الأربية فليتركه يلتئم تمامًا قبل أن يستلقي إلى هذه الوضعية.",
      },
    },
    faq: {
      en: [
        { q: "Why is this called intermediate when the position looks easy?", a: "Because the leg has to travel sideways from a pelvis the floor has pinned in place — the stretch cannot cheat by rolling the hip. Most people's inner thighs are tighter than they expect when the back is not allowed to help." },
        { q: "Is this a groin stretch or a hamstring stretch?", a: "Both, as the row's own cue says: tension in the groin and the hamstring. The library files it under the hamstrings as the primary muscle; the name highlights the inner thigh. The leg stays straight, so the back of the thigh is always in the stretch." },
        { q: "Do I have to use a belt?", a: "A belt, rope, or band is what the row calls for, and a strap keeps the leg long while the arms stay relaxed. A towel works the same way; reaching by hand tends to bend the knee and lift the head." },
        { q: "How far down should the leg go?", a: "As far as it travels while the opposite hip stays on the floor. Touching the floor is not required and for most people is not available at first; the stretch is in the tension, and the floor is only a direction." },
      ],
      ar: [
        { q: "لماذا صنفت متوسطة والوضعية تبدو سهلة؟", a: "لأن الساق عليها أن تسافر جانبيًا من حوض ثبّته الأرض — فلا تستطيع الإطالة الغش بتدحرج الورك. وفوخذ أغلب الناس الداخلية أشد تيبسًا مما يتوقعون حين لا يُسمح للظهر بالمشاركة." },
        { q: "هل هي إطالة أربية أم إطالة خلفية؟", a: "كلتاهما، كما تقول إشارة الصفحة: توتر في الأربية والعضلة الخلفية. والمكتبة تسجلها تحت الخلفية عضلة أساسية، والاسم يبرز الفخذ الداخلية. والساق تبقى مستقيمة، فمؤخرة الفخذ في الإطالة دائمًا." },
        { q: "هل يجب أن أستعمل حزامًا؟", a: "حزام أو حبل أو شريطة هي أدوات الصفحة، والشريط يبقي الساق ممدودة والذراعان مرتخيتان. والمنشفة تؤدي الغرض نفسه؛ أما البلوغ باليد فيميل إلى ثني الركبة ورفع الرأس." },
        { q: "كم تنزل الساق؟", a: "بقدر ما تسافره والورك المقابل على الأرض. ملامسة الأرض ليست مطلوبة، وهي ليست متاحة لأغلب الناس في البداية؛ فالإطالة في التوتر، والأرض اتجاه فقط." },
      ],
    },
    links: [
      { hrefEn: "/exercises/groin-and-back-stretch", hrefAr: "/ar/exercises/groin-and-back-stretch", labelEn: "Groin and back stretch — the seated, moving version", labelAr: "إطالة الأربية والظهر — النسخة الجالسة المتحركة" },
      { hrefEn: "/exercises/side-lying-groin-stretch", hrefAr: "/ar/exercises/side-lying-groin-stretch", labelEn: "Side lying groin stretch — the easier entry", labelAr: "إطالة الأربية على الجانب — المدخل الأسهل" },
      { hrefEn: "/programs/home-beginner-fullbody", hrefAr: "/ar/programs/home-beginner-fullbody", labelEn: "Home beginner full-body program", labelAr: "برنامج الجسم الكامل المنزلي للمبتدئين" },
    ],
  },

  "groin-and-back-stretch": {
    intro: {
      en: "Not every stretch is a hold. This one is a rhythm: sit with the knees bent and the soles of the feet together, lace the fingers behind the head, curl the elbows toward the inner thighs, pause, and sit back up with the head high and the back straight — ten to twenty times, as the row prescribes. The adductors take the primary billing, but the library's own return cue — head up, back straight — makes the back a full partner. It is the one page in this stretch family that trains a movement rather than a position, and the intermediate rating reflects the balance and control the curl asks for.",
      ar: "ليست كل إطالة تثبيتًا. هذه إيقاع: اجلس والركبتان مثنيتان وباطنا القدمين متلاصقان، وشبّك أصابعك خلف رأسك، وأنزل المرفقين نحو داخل الفخذين، وتوقف قليلًا، ثم اعدل جلستك والرأس عالٍ والظهر مستقيم — عشرًا إلى عشرين مرة كما تصف الصفحة. تأخذ المقربات الدور الأساسي، لكن إشارة العودة في المكتبة نفسها — الرأس عالٍ والظهر مستقيم — تجعل الظهر شريكًا كاملًا. وهي الصفحة الوحيدة في هذه العائلة التي تدرّب حركة لا وضعية، وتصنيفها المتوسط يعكس التوازن والضبط اللذين تطلبهما الانحناءة.",
    },
    sections: {
      en: {
        muscles: "The adductors run from the pubic bone along the inner thigh toward the back of the knee, and the curl lengthens them by folding the torso over feet that stay pressed together — the closer the heels sit to the body, the more they are asked to give. The lower back and the muscles along the spine work on the way back up: the return to an upright, straight-backed seat is a slow extension that follows the forward fold. With the hands behind the head, the upper back is held long rather than allowed to slump, so the chest stays open through the whole rep. No secondary muscle is listed; the back's share is in the movement, not in the holding.",
        mistakes: [
          { error: "Letting the feet drift apart as the elbows come down.", fix: "Keep the soles pressed together for the whole set — the pair of feet is the anchor the inner thighs pull against; once they separate, the adductors switch off and the curl becomes a plain forward slump." },
          { error: "Pulling on the neck with the laced fingers.", fix: "The hands rest behind the head as a position, not a lever; the elbows lead the curl and the neck stays long. If the hands start tugging the head forward, the neck is doing the work the torso should." },
          { error: "Rushing the reps and skipping the pause.", fix: "Each curl carries a brief pause by the row's design — take it. The pause is where the inner thighs actually lengthen, and without it the set is rocking, not stretching." },
          { error: "Slumping back up with a rounded back.", fix: "Return the way the row describes — head up and back straight — as if each vertebra stacked on the last. Sitting up tall between reps is what keeps the lower back a partner instead of a victim." },
        ],
        alternatives: "Intermediate groin stretch takes the inner thighs lying down, one leg at a time with a belt. Side lying groin stretch works one thigh from the side. With a helper, lying bent leg groin applies the same idea with a partner's hands. When the back is the part that wants attention, the library's cat stretch rounds and extends the spine from all fours. Our home core-specialization program is a natural partner for this move, since both train control of the trunk.",
        progression: "The first dial is the feet's distance from the body: closer means a deeper fold and more adductor work; further means an easier curl. Build the count from ten toward twenty over a few sessions before moving the feet, and add a longer pause at the bottom — two slow breaths instead of one — before adding depth. Advanced trainees can lower to the elbows' full reach and hold the bottom for three breaths; the row's brief pause becomes the exercise's centre.",
        programming: "Ten to twenty slow repetitions, daily or to close a session, is the row's own prescription; it pairs well with a held adductor stretch afterwards, when the muscles are warm from the movement. The curl is also a fair warm-up for the inner thighs before squats or lunges because it moves the joints rather than holding them. Breathe out on the way down, in on the way up, and stop the set when the back starts rounding instead of folding. Our workout tracker logs reps, which is what this page needs.",
        safety: "The knees and the lower back share the watch. The paired-feet position places a mild outward pressure on the inner knees, so anyone with a knee complaint should support the knees with cushions rather than let them hang. Keep the neck long and the hands light behind the head, and if the lower back aches during the curl, reduce the depth rather than the count.",
      },
      ar: {
        muscles: "تمتد المقربات من عظم العانة على طول الفخذ الداخلية نحو مؤخرة الركبة، والانحناءة تطولها بطي الجذع فوق قدمين تبقيان متلاصقتين — وكلما اقترب الكعبان من الجسم زاد المطلوب منهما. ويعمل أسفل الظهر وعضلات على طول العمود الفقري في طريق العودة: فالعودة إلى جلوس منتصب بالظهر المستقيم فردٌ بطيء يتبع الطي الأمامي. ووجود اليدين خلف الرأس يبقي الظهر العلوي طويلًا لا منهارًا، فيبقى الصدر مفتوحًا طوال التكرار. لا تُذكر عضلة مساعدة؛ ونصيب الظهر في الحركة لا في التثبيت.",
        mistakes: [
          { error: "ابتعاد القدمين مع نزول المرفقين.", fix: "أبقِ باطني القدمين متلاصقين طوال المجموعة — فالقدمان المتلاصقتان هما المرساة التي تشد عليها الفوخذ الداخلية؛ وبمجرد أن تنفصلا تنطفئ المقربات ويصبح الانحناء انهيارًا أماميًا عاديًا." },
          { error: "شد الرقبة بالأصابع المتشابكة.", fix: "اليدان تستريحان خلف الرأس وضعًا لا رافعة؛ المرفقان يقودان الانحناءة والرقبة تبقى طويلة. فإن بدأت اليدان تسحبان الرأس أمامًا، فالرقبة تؤدي عملًا يجب أن يؤديه الجذع." },
          { error: "استعجال التكرارات وتخطي التوقف.", fix: "تبني الصفحة توقفًا قصيرًا في كل انحناءة؛ خذه. فالتوقف هو حيث تُطال الفوخذ الداخلية فعلًا، وبدونه تكون المجموعة تمايلًا لا إطالة." },
          { error: "النهوض بظهر مقوّس.", fix: "عُد كما تصف الصفحة — الرأس عالٍ والظهر مستقيم — كأن كل فقرة تتراص فوق سابقتها. فالجلوس المنتصب بين التكرارات هو ما يبقي أسفل الظهر شريكًا لا ضحية." },
        ],
        alternatives: "إطالة الأربية المتوسطة تأخذ الفوخذ الداخلية وهي مستلقية، ساقًا واحدة كل مرة بحزام. وإطالة الأربية على الجانب تعمل على فخذ واحد من الجنب. وإطالة الأربية مستلقيًا بركبة مثنية هي النسخة بمساعدة شريك. وحين يكون الظهر هو الجزء الذي يطلب الانتباه، تُقوّس إطالة القطة في المكتبة العمود الفقري وتبسطه من وضعية الأربع. وبرنامج تخصص الجذع المنزلي شريك طبيعي لهذه الحركة لأن كليهما يدرّب ضبط الجذع.",
        progression: "المقبض الأول مسافة القدمين من الجسم: فالأقرب تعني انحناءة أعمق وعملًا أكبر للمقربات، والأبعد تعني انحناءة أسهل. ابنِ العدد من عشرة نحو عشرين على مدى بضع جلسات قبل تحريك القدمين، وأضف توقفًا أطول في القاع — نَفَسان بطيئان بدل واحد — قبل إضافة العمق. والمتدرب المتقدم ينزل إلى مدى المرفقين الكامل ويثبت القاع ثلاثة أنفاس؛ فيصبح التوقف القصير في الصفحة مركز التمرين.",
        programming: "عشرة إلى عشرين تكرارًا بطيئًا، مرة يوميًا أو في نهاية الجلسة، هي وصفة الصفحة نفسها؛ وتتلائم مع إطالة مقربة مثبتة بعدها حين تكون العضلات دافئة من الحركة. والانحناءة أيضًا إحماء مناسب للفوخذ الداخلية قبل القرفصاء أو الاندفاع لأنها تحرك المفاصل ولا تثبتها. أزفر في النزول، وخذ نَفَسًا في الصعود، وأوقف المجموعة حين يبدأ الظهر بالتقوّس بدل الانحناء. ويسجل متتبع التمارين التكرارات، وهذا ما تحتاجه هذه الصفحة بالضبط.",
        safety: "الركبتان وأسفل الظهر يتقاسمان المراقبة. فوضعية القدمين المتلاصقتين تفرض ضغطًا خفيفًا للخارج على داخل الركبتين، ومن يشكو ركبته فليسندها بوسائد بدل أن يتركها معلقة. أبقِ الرقبة طويلة واليدين خفيفتين خلف الرأس، وإن وجع أسفل الظهر أثناء الانحناءة فقلّل العمق لا العدد.",
      },
    },
    faq: {
      en: [
        { q: "Why repetitions instead of a hold?", a: "Because the row prescribes it that way: ten to twenty curls with a brief pause. The movement warms the inner thighs and the back together, and the pause at the bottom gives the stretch; a held version is a different page, the intermediate groin stretch." },
        { q: "Why are the hands behind the head?", a: "The position keeps the chest open and the upper back long through the curl, so the fold happens at the hips rather than through a slump in the shoulders. The hands are not there to pull the head." },
        { q: "How close should my feet be to my body?", a: "Near enough for the inner thighs to speak up when the elbows arrive, far enough that you can sit tall at the top with a straight back. Moving the feet inward over the weeks is the simplest progression." },
        { q: "Can I press my knees down with my elbows?", a: "The row only asks the elbows to travel to the inside of the thighs; a light touch is enough. Forcing the knees toward the floor loads the inner knee joints and is the most common way to turn this into a complaint." },
      ],
      ar: [
        { q: "لماذا تكرارات لا تثبيتًا؟", a: "لأن الصفحة تصفها هكذا: عشر إلى عشرين انحناءة بتوقف قصير. فالحركة تسخن الفوخذ الداخلية والظهر معًا، والتوقف في القاع يمنح الإطالة؛ أما النسخة المثبتة فهي صفحة أخرى، إطالة الأربية المتوسطة." },
        { q: "لماذا اليدان خلف الرأس؟", a: "تبقي الوضعية الصدر مفتوحًا والظهر العلوي طويلًا أثناء الانحناءة، فيحدث الطي في الوركين لا في انهيار الكتفين. واليدان ليستا هناك لسحب الرأس." },
        { q: "كم تقترب قدماي من جسمي؟", a: "قريبتان بما يكفي لتشعر بالفوخذ الداخلية حين يصل المرفقان، وبعيدتان بما يكفي لتجلس منتصبًا في الأعلى بظهر مستقيم. وتحريك القدمين إلى الداخل على مدى أسابيع هو أبسط تدرج." },
        { q: "هل أضغط ركبتيّ بالمرفقين؟", a: "لا تطلب الصفحة أكثر من أن يصل المرفقان إلى داخل الفخذين؛ ولمسة خفيفة تكفي. فدفع الركبتين نحو الأرض يحمل داخل مفصلي الركبة، وهو أشهر طريق لتحويل هذه الإطالة إلى شكوى." },
      ],
    },
    links: [
      { hrefEn: "/exercises/intermediate-groin-stretch", hrefAr: "/ar/exercises/intermediate-groin-stretch", labelEn: "Intermediate groin stretch — the lying, held version", labelAr: "إطالة الأربية المتوسطة — النسخة المستلقية المثبتة" },
      { hrefEn: "/programs/home-core-specialization", hrefAr: "/ar/programs/home-core-specialization", labelEn: "Home core specialization program", labelAr: "برنامج تخصص الجذع المنزلي" },
      { hrefEn: "/blog/warm-up-before-lifting-5min-routine", hrefAr: "/ar/blog/best-dynamic-stretching-before-gym", labelEn: "Warm up before lifting — the five-minute routine", labelAr: "الإحماء قبل التمرين — الدليل الكامل" },
    ],
  },

  "knee-circles": {
    intro: {
      en: "A warm-up drill rather than a stretch, knee circles take the knee joint through its full sweep before any load arrives. The library's three steps are over in a sentence: stand with the legs together and the hands at the waist, move the knees in a circular motion while breathing normally, and repeat for the chosen number of repetitions. Nothing is held and nothing is pulled. The calves are listed as the primary muscle with the hamstrings and quads as seconds, which is an honest account of a drill whose real job is to warm the joint and wake the muscles that cross it.",
      ar: "تمرين إحماء لا إطالة، تمرر دوائر الركبتين بالمفصل في مداه كله قبل وصول أي حمل. خطوات المكتبة الثلاث تُقال في جملة: قف والساقان متلاصقتان واليدان عند الخصر، وحرك الركبتين في مسار دائري وأنت تتنفس طبيعيًا، وكرر العدد المختار من المرات. لا شيء يُثبت ولا شيء يُشد. والسمانة هي العضلة الأساسية المذكورة، والخلفية والرباعية خلفها، وهذا حساب أمين لتمرين وظيفته الحقيقية تسخين المفصل وإيقاظ العضلات التي تعبره.",
    },
    sections: {
      en: {
        muscles: "The muscles listed are the ones that surround and move the knee. The quads at the front and the hamstrings at the back cross the joint and work to keep it steady as it travels around the circle; the calves, listed first, cross behind the knee and run along the shin to the foot that stays planted. The hands at the waist are a balance cue: with the upper body quiet, the work stays low. No muscle is loaded heavily; the circle is a prompt that warms the joint and switches on the muscles around it, more than a strength task.",
        mistakes: [
          { error: "Lifting the feet or heels as the knees circle.", fix: "Keep both feet flat and planted — the circle happens above the ankles; heels that rock up turn the drill into a calf raise and lose the knee's sweep." },
          { error: "Circling from the hips or the ankles instead of the knees.", fix: "The library says move the knees; keep the torso still and let the kneecaps draw the circle as they travel forward, outward, back and inward." },
          { error: "Holding the breath or breathing fast.", fix: "The row's cue is to breathe normally; slow, quiet breaths through the set keep the drill relaxed, which is the whole point of a warm-up circle." },
          { error: "Making the circles so small they are a shuffle.", fix: "Draw the biggest circle the knees allow with the feet down — a sweep the size of a dinner plate in each direction is a fair target; a tiny wiggle moves nothing." },
        ],
        alternatives: "Ankle circles — another page in this library — take the lower joint through the same sweep, one foot lifted; standing hip circles draw the circle with a raised knee instead. The balance board shakes the same standing base and trains the ankles and calves at once. When the knees want warming before squats, the bodyweight squat page does the job with load-free repetitions. Our five-minute warm-up routine on the blog is where a few circles belong before any of them.",
        progression: "The drill has no load to add, so progression lives in the sweep: start with small circles, eight to ten in each direction, and widen them as the knees warm. Next, slow the circle down so each direction takes a full two seconds, which asks more of the balance and of the muscles holding the joint steady. Advanced trainees close the eyes for a few circles to challenge balance, or pair the drill with ankle and hip circles for a full lower-body sweep.",
        programming: "Eight to ten circles per direction, once or twice before lower-body training or on any day the knees feel stiff, is a common dose — the row leaves the count open and says only to repeat for the recommended number. Place it first in the warm-up, before a single loaded rep, and follow it with the dynamic stretches from our blog's warm-up routine. Because it takes under a minute, it fits into the corner of any session; our workout tracker can log it as a warm-up entry.",
        safety: "The knee is happiest circling with the feet planted and the movement pain-free; stop if any circle catches, clicks painfully, or grinds. Anyone with a swollen or recently injured knee should leave the drill out until the swelling is gone, and everyone should keep the circles small for the first few rounds of every session.",
      },
      ar: {
        muscles: "العضلات المذكورة هي التي تحيط بالركبة وتحركها. الرباعية في المقدمة والخلفية في المؤخرة تعبران المفصل وتعملان على تثبيته وهو يدور في الدائرة؛ والسمانة، المذكورة أولًا، تعبر خلف الركبة وتجري على طول الساق إلى القدم الثابتة على الأرض. واليدان عند الخصر إشارة توازن: فمع سكون أعلى الجسم يبقى العمل في الأسفل. لا عضلة تُحمّل بثقل؛ فالدائرة تنبّه المفصل وتشغّل العضلات حوله أكثر مما تكون مهمة قوة. وبعد بضع دوائر يشعر المتدرب عادة بدفء خفيف حول الركبة، وهذا الدفء هو الإشارة إلى أن الإحماء يحقق غرضه.",
        mistakes: [
          { error: "رفع القدمين أو العقبين أثناء الدوران.", fix: "أبقِ القدمين مسطحتين على الأرض — فالدائرة تحدث فوق الكاحلين؛ والعقبان المتذبذبان يحولان التمرين إلى رفع سمانة ويفقدان الركبة مداها." },
          { error: "الدوران من الوركين أو الكاحلين لا من الركبتين.", fix: "تقول المكتبة حرّك الركبتين؛ فأبقِ الجذع ساكنًا ودع رضافتَي الركبة ترسمان الدائرة وهما تسافران أمامًا، ثم للخارج، ثم للخلف، ثم للداخل." },
          { error: "حبس النفس أو التنفس السريع.", fix: "إشارة الصفحة أن تتنفس طبيعيًا؛ فأنفاس بطيئة هادئة خلال التمرين تُبقيه مسترخيًا، وهذا مقصود دائرة الإحماء كلها." },
          { error: "دوائر صغيرة حتى صارت تمايلًا.", fix: "ارسم أكبر دائرة تسمح بها الركبتان والقدمان على الأرض — فمدى حجم طبق العشاء في كل اتجاه هدف معقول؛ فالهزة الصغيرة لا تحرك شيئًا." },
        ],
        alternatives: "دوائر الكاحلين — صفحة أخرى في هذه المكتبة — تمرر المفصل الأسفل في المدى نفسه، بقدم مرفوعة؛ ودوائر الورك واقفًا ترسم الدائرة بركبة مرفوعة. ولوح التوازن يهز القاعدة الواقفة نفسها ويدرّب الكاحلين والسمانة معًا. وحين تريد الركبتان تسخينًا قبل القرفصاء، تقوم صفحة القرفصاء بوزن الجسم بالعمل نفسه بتكرارات بلا حمل. ومن يجلس ساعات طويلة يجد أن الدوائر تعيد إلى الركبتين سهولة الحركة قبل النهوض للمشي. وروتين الإحماء القصير في مدونتنا مكان بضع دوائر قبل أي منها.",
        progression: "لا حمل يُضاف إلى التمرين، فالتدرج في المدى: ابدأ بدوائر صغيرة، ثماني إلى عشر في كل اتجاه، ووسّعها مع تسخين الركبتين. ومن يجد التوازن معيقًا في البداية فليضع يديه على حافة ثابتة بدل الخصر حتى تتعود الركبتان على المسار، ثم يعود إلى الوضعية الموصوفة. ثم أبطئ الدائرة حتى يأخذ كل اتجاه ثانيتين كاملتين، وهذا يطلب أكثر من التوازن ومن العضلات المثبتة للمفصل. والمتدرب المتقدم يغلق عينيه بضع دوائر ليتحدى توازنه، أو يقرن التمرين بدوائر الكاحل والورك لمدى كامل للجزء السفلي.",
        programming: "ثماني إلى عشر دوائر في كل اتجاه، مرة أو مرتين قبل تمارين الجزء السفلي أو في أي يوم تشعر فيه الركبتان بالتيبس، جرعة شائعة — فالصفحة تترك العدد مفتوحًا ولا تقول سوى كرر العدد الموصى به. ضعه أول الإحماء قبل أي تكرار محمّل، وأتبعه بالإطالات الديناميكية من روتين الإحماء عندنا في المدونة. ولأنه يستغرق أقل من دقيقة، يتسع في ركن أي جلسة؛ ويمكن لمتتبع التمارين تسجيله ضمن سجلات الإحماء. وإن كان يومك خاليًا من التمرين، فبضع دوائر صباحًا تكفي لتحريك المفصل بعد ليلة من السكون.",
        safety: "الركبة أسعد ما تكون وهي تدور والقدمان على الأرض والحركة بلا ألم؛ توقف إن علقت أي دائرة أو نقرت بألم أو صرّت. وأدِّ التمرين على سطح غير زلق، فالثبات بالقدمين جزء منه. ومن لديه ركبة متورمة أو مصابة حديثًا فليترك التمرين حتى يزول التورم، وليبقِ الجميع الدوائر صغيرة في الجولات الأولى من كل جلسة.",
      },
    },
    faq: {
      en: [
        { q: "Do I keep my feet on the floor?", a: "Yes — the row stands you with the legs together and moves the knees; the feet are the base. Keep them flat so the circle comes from the knee and not from rolling onto the toes." },
        { q: "How many circles should I do?", a: "The row leaves the number to you. Eight to ten in each direction is a common warm-up count; more is fine when the knees feel stiff, and fewer when they already feel warm." },
        { q: "Which direction should I circle first?", a: "Either — do both. Outward and inward are the two halves of the sweep, and most people find one direction smoother than the other at first; give the stiffer direction a couple of extra circles." },
        { q: "Is this a stretch or a warm-up?", a: "A warm-up. Nothing is held and no muscle is lengthened for any length of time; the circle moves the joint and the muscles around it so they are ready for the work that follows." },
      ],
      ar: [
        { q: "هل أبقي قدميّ على الأرض؟", a: "نعم — فالصفحة تجعلك واقفًا والساقان متلاصقتان وتحرك الركبتين؛ والقدمان هما القاعدة. أبقهما مسطحتين حتى تأتي الدائرة من الركبة لا من التدحرج على الأصابع." },
        { q: "كم دائرة أؤدي؟", a: "تترك الصفحة العدد لك. وثماني إلى عشر في كل اتجاه عدد شائع للإحماء؛ ويزداد حين تشعر الركبتان بالتيبس، ويقل حين تكونان دافئتين." },
        { q: "بأي اتجاه أبدأ؟", a: "بأيهما — وأدِ الاثنين. فالخارج والداخل نصفا المدى، ويجد أغلب الناس اتجاهًا أيسر من الآخر في البداية؛ فامنح الاتجاه الأكثر تيبسًا دائرتين إضافيتين." },
        { q: "هل هذا إطالة أم إحماء؟", a: "إحماء. لا شيء يُثبت ولا تُطال أي عضلة مدة؛ فالدائرة تحرك المفصل والعضلات حوله ليكونا مستعدين للعمل الذي يليه." },
      ],
    },
    links: [
      { hrefEn: "/exercises/ankle-circles", hrefAr: "/ar/exercises/ankle-circles", labelEn: "Ankle circles — the lower-joint sweep", labelAr: "دوائر الكاحلين — مدى المفصل الأسفل" },
      { hrefEn: "/exercises/standing-hip-circles", hrefAr: "/ar/exercises/standing-hip-circles", labelEn: "Standing hip circles — the upper-joint sweep", labelAr: "دوائر الورك واقفًا — مدى المفصل الأعلى" },
      { hrefEn: "/blog/warm-up-before-lifting-5min-routine", hrefAr: "/ar/blog/best-dynamic-stretching-exercises-athletes-injury-prevention", labelEn: "Warm up before lifting — the five-minute routine", labelAr: "تمارين الإطالة الديناميكية للمتدربين — الدليل الكامل" },
    ],
  },

  "ankle-on-the-knee": {
    intro: {
      en: "One ankle crossed onto the opposite knee, both legs drawn in toward the chest — the shape is a figure four, and lying on the floor makes it the gentlest glute stretch in the library. The row's steps run: from lying with the knees bent and the feet on the floor, place one ankle on the other knee, take hold of the thigh or knee of the bottom leg and pull both legs toward the chest, relax the neck and shoulders, hold for ten to twenty seconds, then switch. The glutes are the only muscle listed, and the beginner rating is fair: the floor carries the whole upper body, so the only effort is the gentle pull.",
      ar: "كاحل واحد متقاطع فوق الركبة المقابلة، والساقان مسحوبتان نحو الصدر — الشكل رقم أربعة، والاستلقاء على الأرض يجعله ألطف إطالة ألوية في المكتبة. خطوات الصفحة: من الاستلقاء والركبتان مثنيتان والقدمان على الأرض، ضع كاحلًا على الركبة الأخرى، وأمسك فخذ الساق السفلية أو ركبتها واسحب الساقين إلى صدرك، واسترخِ بعنقك وكتفك، واثبت عشرًا إلى عشرين ثانية، ثم بدّل الجانب. الألوية هي العضلة الوحيدة المذكورة، وتصنيف المبتدئين عادل: فالأرض تحمل أعلى الجسم كله، والجهد الوحيد هو الشد اللطيف.",
    },
    sections: {
      en: {
        muscles: "The gluteus maximus of the crossed leg is the target. Crossing the ankle over the opposite knee flexes the hip and rotates the thigh outward at the same time, which is the position that lengthens the glute from its attachments on the pelvis toward the femur; the pull toward the chest deepens the hip flexion. The bottom leg does the pulling, not the stretching: its hamstrings hold the thigh as the arms draw it in, and its own hip simply carries the weight. The row's cue to relax the neck and shoulders matters because a tense upper body tilts the pelvis and steals length from the hip that needs it.",
        mistakes: [
          { error: "Pulling on the crossed knee to force it down.", fix: "The row takes hold of the bottom leg's thigh or knee, not the crossed one; drawing the bottom leg in is what lengthens the glute safely. Pushing the crossed knee down twists the knee joint itself." },
          { error: "Lifting the head and shoulders off the floor.", fix: "The instruction says to relax the neck and shoulders; rest the head down and let the arms do the pulling. A lifted head is a sign the arms are doing too little." },
          { error: "Letting the pelvis curl up as the legs come in.", fix: "Keep the tailbone close to the floor — the stretch should be in the buttock, not in the lower back. If the hips roll up, ease the pull until the pelvis settles." },
          { error: "Forgetting to switch sides.", fix: "Give each side the same ten-to-twenty-second count; glutes are almost never equally tight, and the second side often needs the full hold more than the first." },
        ],
        alternatives: "Knee across the body takes the same crossed-leg shape and rolls it onto the side to add the lower back. Lying glute brings a partner's hands into the same position. Piriformis SMR rolls the deep buttock on a foam roller from a seated, crossed-leg position. When a floor is not available, the same figure four can be done seated on a chair with the ankle on the opposite thigh — a standard office version — and a few such holds fit well inside the stretching routine our blog publishes for the walk into the gym.",
        progression: "The pull is the dial: a light draw on the bottom thigh that gives a mild stretch deep in the buttock is the start; a firmer draw and the full twenty seconds come next. Angling the pull slightly toward the opposite shoulder shifts the stretch toward the outer edge of the buttock, and holding the stiffer hip a second time is a fair way to bring the two sides level. Depth is built with the breath, not with force: each exhale draws the legs a little closer.",
        programming: "A single hold, or a pair, inside the ten-to-twenty-second range on each side, daily or after a session that loaded the hips, is a common dose. Because it is lying down, it suits the end of the day as well as the end of a workout. Keep the breathing slow, switch sides without rushing, and finish with both feet flat on the floor and a slow rock of the knees side to side before getting up. The seconds for each side can be kept in our workout tracker.",
        safety: "The crossed knee is the watch point: the ankle-on-knee position places the bent knee in rotation, and any force applied to it can strain the joint. Pull only on the bottom leg, keep the crossed foot relaxed, and come out of the position if the knee aches rather than the buttock. Anyone with a recent knee injury should cross the ankle at the thigh rather than the knee, or skip the stretch until the knee is comfortable.",
      },
      ar: {
        muscles: "العضلة الألوية الكبرى في الساق المتقاطعة هي الهدف. فتقاطع الكاحل فوق الركبة المقابلة يثني الورك ويدير الفخذ للخارج في الوقت نفسه، وهذا هو الوضع الذي يطيل الألوية من ارتكازها على الحوض نحو عظم الفخذ؛ والسحب نحو الصدر يعمق ثني الورك. والساق السفلية تسحب ولا تُطال: فخلفيتها تمسك الفخذ والذراعان تجذبانه، ووركها يحمل الوزن فحسب. وإشارة الصفحة إلى الاسترخاء بالعنق والكتفين مهمة لأن أعلى الجسم المشدود يميل الحوض ويسلب الورك المحتاج بعض مداه.",
        mistakes: [
          { error: "شد الركبة المتقاطعة لإنزالها.", fix: "تمسك الصفحة فخذ الساق السفلية أو ركبتها، لا المتقاطعة؛ وسحب الساق السفلية هو ما يطيل الألوية بأمان. فدفع الركبة المتقاطعة نحو الأسفل يلتوي مفصل الركبة نفسه." },
          { error: "رفع الرأس والكتفين عن الأرض.", fix: "تقول التعليمة استرخِ بعنقك وكتفك؛ فأرح رأسك ودع الذراعين تسحبان. والرأس المرفوع علامة على أن الذراعين تبذلان قليلًا جدًا." },
          { error: "تدحرج الحوض مع اقتراب الساقين.", fix: "أبقِ العصعص قريبًا من الأرض — فالإطالة ينبغي أن تكون في الألية لا في أسفل الظهر. وإن تدحرج الوركان، خفف الشد حتى يستقر الحوض." },
          { error: "نسيان تبديل الجانبين.", fix: "امنح كل جانب العدّ نفسه من عشر إلى عشرين ثانية؛ فالألويتان نادرًا ما تتساويان في التيبس، والجانب الثاني كثيرًا ما يحتاج التثبيت الكامل أكثر من الأول." },
        ],
        alternatives: "الركبة عبر الجسم تأخذ الشكل المتقاطع نفسه وتقلبه على الجنب ليضيف أسفل الظهر. وإطالة الألوية مستلقيًا نسخة بمساعدة شريك لمن لديه من يعاونه. وفوم رولر للكمثرية يدلك الألية العميقة على أسطوانة من وضعية جلوس متقاطعة. وحين لا تتوفر أرض، يمكن أداء الرقم أربعة نفسه جالسًا على كرسي بوضع الكاحل على الفخذ المقابل — نسخة مكتبية معتادة — وتتسع بضع تثبيتات كهذه داخل روتين الإطالة الذي تنشره مدونتنا قبل الدخول إلى الصالة.",
        progression: "الشد هو المقبض: جذب خفيف على فخذ الساق السفلية يولد إطالة معتدلة في عمق الألية هو البداية؛ ويليه جذب أوضح والعشرون ثانية كاملة. وتوجيه الشد قليلًا نحو الكتف المقابل ينقل الإحساس إلى الحافة الخارجية للألية، وتكرار التثبيت على الورك الأكثر تيبسًا وسيلة عادلة لتسوية الجانبين. والعمق يُبنى بالتنفس لا بالقوة: فكل زفير يقرب الساقين قليلًا.",
        programming: "تثبيت واحد أو زوج منه داخل مدى العشر إلى العشرين ثانية على كل جانب، يوميًا أو بعد جلسة حمّلت الوركين، جرعة شائعة. ولأنها مستلقية، تلائم نهاية اليوم كما تلائم نهاية التمرين. أبقِ التنفس بطيئًا، وبدّل الجانبين دون استعجال، وأنهِ بوضع القدمين مسطحتين وتدحرج الركبتين جانبيًا ببطء قبل النهوض. ويمكن حفظ ثواني كل جانب في متتبع التمارين لدينا.",
        safety: "الركبة المتقاطعة هي نقطة المراقبة: فوضع الكاحل فوق الركبة يضع الركبة المثنية في دوران، وأي قوة عليها قد تجهد المفصل. اسحب من الساق السفلية فقط، وأبقِ القدم المتقاطعة مسترخية، واخرج من الوضعية إن وجعت الركبة لا الألية. ومن أصيب حديثًا في ركبته فليضع الكاحل على الفخذ لا على الركبة، أو يتخطَّ الإطالة حتى ترتاح الركبة.",
      },
    },
    faq: {
      en: [
        { q: "Should I hold the thigh or the knee of the bottom leg?", a: "The row allows either. The thigh is the safer hold — it keeps the pull away from the kneecap and lets you draw the leg in with the whole arm; the knee gives a little more leverage for people who cannot reach the thigh." },
        { q: "Where should I feel this stretch?", a: "Deep in the buttock of the crossed leg — the glute on that side. A feeling in the front of the hip of the bottom leg is normal too; a feeling in the crossed knee itself means the pull is on the wrong leg or the knee is twisting." },
        { q: "I cannot reach my thigh — what now?", a: "Loop a towel or belt around the back of the bottom thigh and pull on that instead; the stretch is identical and the shoulders stay relaxed. Or start with the ankle crossed just below the knee, which reduces the rotation." },
        { q: "Is this the same as the pigeon stretch?", a: "The idea is the same — a crossed leg that rotates the hip and lengthens the glute — but this version lies on the back with the floor supporting the spine, while the pigeon sits upright with the front leg folded on the floor. This one is the gentler entry." },
      ],
      ar: [
        { q: "هل أمسك فخذ الساق السفلية أم ركبتها؟", a: "تجيز الصفحة الاثنين. الفخذ أمسك أسلم — فهو يبعد الشد عن رضافة الركبة ويتيح جذب الساق بالذراع كلها؛ والركبة تمنح رافعة أكبر لمن لا يصل إلى الفخذ." },
        { q: "أين أشعر بهذه الإطالة؟", a: "في عمق ألية الساق المتقاطعة — الألوية في ذلك الجانب. والإحساس في مقدمة ورك الساق السفلية طبيعي أيضًا؛ أما الإحساس في الركبة المتقاطعة نفسها فيعني أن الشد على الساق الخطأ أو أن الركبة تلتوي." },
        { q: "لا أصل إلى فخذي — ما الحل؟", a: "أحط منشفة أو حزامًا حول مؤخرة فخذ الساق السفلية واسحب منه؛ الإطالة نفسها والكتفان مسترخيتان. أو ابدأ بالكاحل متقاطعًا تحت الركبة بقليل، وهذا يقلل الدوران." },
        { q: "هل هي نفسها إطالة الحمامة؟", a: "الفكرة نفسها — ساق متقاطعة تدير الورك وتطيل الألوية — لكن هذه النسخة تستلقي والأرض تسند العمود الفقري، أما الحمامة فتجلس منتصبة والساق الأمامية مطوية على الأرض. وهذه هي المدخل الألطف." },
      ],
    },
    links: [
      { hrefEn: "/exercises/knee-across-the-body", hrefAr: "/ar/exercises/knee-across-the-body", labelEn: "Knee across the body — the side-lying cousin", labelAr: "الركبة عبر الجسم — القريبة على الجنب" },
      { hrefEn: "/exercises/piriformis-smr", hrefAr: "/ar/exercises/piriformis-smr", labelEn: "Piriformis foam rolling — the deep buttock", labelAr: "فوم رولر للكمثرية — الألية العميقة" },
      { hrefEn: "/workout-tracker", hrefAr: "/ar/workout-tracker", labelEn: "Log each side in the free tracker", labelAr: "سجّل كل جانب في المتتبع المجاني" },
    ],
  },

  "looking-at-ceiling": {
    intro: {
      en: "Kneel, take hold of both heels, then lift the hips up and forward while the head tips back to find the ceiling — that is the whole of this pose, and the ceiling is not decoration: looking up is what produces the arch in the back that the row asks for. The library files it under the quads with no secondary muscle, rates it for beginners on technique alone, and gives no count to hold, which leaves the duration to the reader. It is one of the few stretches in the legs family that reaches the front of the thigh and the front of the body at the same time, and it deserves more care than its beginner label suggests.",
      ar: "اركع، وأمسك عقبيك بكلتي يديك، ثم ارفع وركيك للأعلى وللأمام ورأسك يميل إلى الخلف ليبحث عن السقف — هذا هو الوضع كله، والسقف ليس زينة: فالنظر إلى الأعلى هو ما ينتج تقوّس الظهر الذي تطلبه الصفحة. تسجل المكتبة الوضع تحت الرباعية بلا عضلة مساعدة، وتصنفه للمبتدئين من حيث التقنية وحدها، ولا تعطي عددًا للتثبيت، فتترك المدة للقارئ. وهو من الإطالات القليلة في عائلة الأرجل التي تصل إلى مقدمة الفخذ ومقدمة الجسم في الوقت نفسه، ويستحق عناية أكثر مما يوحي به تصنيفه.",
    },
    sections: {
      en: {
        muscles: "The quadriceps are the primary target: kneeling with the hips pushed forward folds the knee to its limit and extends the hip at the same time, so the muscle is lengthened from both ends — the only stretch in this group that does both. The rectus femoris is the only head of the quad that spans the hip as well as the knee, so it gets the extra share because the hips travel forward rather than staying stacked over the knees. The back extension belongs to the pose as well: the muscles along the spine contract as the chest lifts and the gaze rises, while the abdominals lengthen across the front of the torso. The arms simply hold the heels and keep the body balanced.",
        mistakes: [
          { error: "Letting go of the heels to push the hips further.", fix: "The hands stay on the heels for the whole pose — the grip is what keeps the knees fully folded and the balance honest. Releasing the hands to chase depth turns the stretch into a backbend without support." },
          { error: "Collapsing forward at the hips instead of lifting them.", fix: "The row says up and forward: squeeze the glutes and drive the pelvis toward the ceiling before the hands, so the thighs take the stretch rather than the lower back." },
          { error: "Craning the neck back to force the gaze higher.", fix: "Let the eyes find the ceiling because the upper back has lifted, not because the neck has been folded; if the gaze stops short, that is today's range." },
          { error: "Holding the pose at the first attempt for as long as possible.", fix: "Ease in with a few short visits — a breath or two each — before holding longer; the front of the thigh and the spine both need a few gentle rounds before a long hold." },
        ],
        alternatives: "Quad stretch, lying on the side with a belt around the foot, reaches the same muscle with the spine supported and no backbend. All fours quad stretch keeps one hand on the floor for balance while the other holds the foot. On-your-back quad stretch uses a bench to extend the hip safely. When the kneeling position itself is uncomfortable, a folded blanket under the knees lets this page's version stay in the routine. A few minutes of daily thigh stretching sit well inside the week laid out by our home beginner full-body program.",
        progression: "Because the row gives no count, the first rung is a short visit: rise into the arch, hold for two slow breaths, and sit back on the heels. Build to five breaths, then to a second visit. The depth grows on its own as the thighs loosen — the hips travel further forward and the arch deepens without any extra effort. Advanced trainees hold for up to thirty seconds and add a slow return, vertebra by vertebra, which trains control on the way out of the backbend.",
        programming: "Two or three short holds of a few breaths each, up to thirty seconds, each day or to close a leg session, is a common way to dose a pose the row leaves open. Place it after training rather than before: the knees are fully folded and the thighs are warm, which is the state the pose wants. Breathe slowly into the stretch and come out as carefully as you went in. Our workout tracker can record the hold time so the pose can be lengthened gradually.",
        safety: "This is the one stretch in this batch with a real list of cautions. The knees are folded to their limit under body weight, so a folded blanket or mat under the shins is sensible, and anyone with a knee complaint should keep the hips over the knees rather than drive them forward. The back arch loads the lumbar spine in extension; stop if the lower back pinches, and anyone with a back that objects to arching — or with a recent back or knee injury — should choose the lying quad stretch instead.",
      },
      ar: {
        muscles: "الرباعية هي الهدف الأساسي: فالركوع مع دفع الوركين أمامًا يثني الركبة إلى أقصاها ويبسط الورك في الوقت نفسه، فتُطال العضلة من طرفيها — وهي الإطالة الوحيدة في هذه المجموعة التي تفعل الاثنين. والفخذية المستقيمة، رأس الرباعية الذي يعبر مفصل الورك، تأخذ النصيب الأكبر لأن الوركين يسافران أمامًا لا يبقيان فوق الركبتين. وبسط الظهر جزء من الوضع أيضًا: فالعضلات على طول العمود الفقري تنقبض مع ارتفاع الصدر وارتفاع النظر، بينما تُطال البطن على مقدمة الجذع. والذراعان تمسكان العقبين وتحفظان توازن الجسم فحسب.",
        mistakes: [
          { error: "إفلات العقبين لدفع الوركين أكثر.", fix: "تبقى اليدان على العقبين طوال الوضع — فالمسك هو ما يبقي الركبتين مطويتين تمامًا والتوازن صادقًا. وإفلات اليدين طلبًا للعمق يحول الإطالة إلى انحناء خلفي بلا سند." },
          { error: "الانهيار أمامًا عند الوركين بدل رفعهما.", fix: "تقول الصفحة أعلى وأمام: اعصر الألويتين وادفع الحوض نحو السقف قبل اليدين، لتأخذ الفوخذ الإطالة لا أسفل الظهر." },
          { error: "ثني الرقبة إلى الخلف لإجبار النظر على الارتفاع.", fix: "دع العينين تجدان السقف لأن الظهر العلوي ارتفع، لا لأن الرقبة طُويت؛ فإن توقف النظر قبل ذلك فهذا هو مداك اليوم." },
          { error: "تثبيت الوضع في المحاولة الأولى أطول ما يمكن.", fix: "ادخل إليه بزيارات قصيرة — نَفَس أو نَفَسان لكل منها — قبل التثبيت الأطول؛ فمقدمة الفخذ والعمود الفقري كلاهما يحتاج بضع جولات لطيفة قبل التثبيت الطويل." },
        ],
        alternatives: "إطالة الرباعية، مستلقية على الجنب بحزام حول القدم، تصل إلى العضلة نفسها والعمود الفقري مسند وبلا انحناء خلفي. وإطالة الرباعية على الأربع تُبقي يدًا على الأرض للتوازن بينما تمسك الأخرى القدم. وإطالة الرباعية على الظهر تستعمل مقعدًا لتبسيط الورك بأمان. وحين يكون الركوع نفسه غير مريح، تتيح بطانية مطوية تحت الركبتين لبقاء نسخة هذه الصفحة في الروتين. ودقائق يومية من إطالة الفخذ تجد مكانها داخل الأسبوع الذي يرسمه برنامج الجسم الكامل المنزلي للمبتدئين.",
        progression: "لأن الصفحة لا تعطي عددًا، فالدرجة الأولى زيارة قصيرة: ارتفع إلى التقوّس، واثبت نَفَسين بطيئين، واجلس على عقبيك. ابنِ حتى خمسة أنفاس، ثم إلى زيارة ثانية. وينمو العمق وحده مع لين الفوخذ — فيسافر الوركان أكثر أمامًا ويتعمق التقوّس دون جهد إضافي. والمتدرب المتقدم يثبت حتى ثلاثين ثانية ويضيف عودة بطيئة، فقرة فقرة، تدرّب الضبط في الخروج من الانحناء الخلفي.",
        programming: "تثبيتان أو ثلاثة قصيرة، بضعة أنفاس لكل منها حتى ثلاثين ثانية، مرة يوميًا أو في نهاية جلسة أرجل، طريقة شائعة لجرعة وضعٍ تتركه الصفحة مفتوحًا. ضعه بعد التمرين لا قبله: فالركبتان مطويتان تمامًا والفوخذ دافئة، وهذا هو الحال الذي يريده الوضع. تنفّس ببطء داخل الإطالة واخرج منه بعناية دخولك إليه. ويستطيع متتبع التمارين تسجيل زمن التثبيت ليمدد الوضع تدريجيًا.",
        safety: "هذه الإطالة الوحيدة في هذه المجموعة التي لها قائمة تحذيرات حقيقية. فالركبتان مطويتتان إلى أقصاهما تحت وزن الجسم، فالبطانية أو الحصيرة المطوية تحت الساقين معقولة، ومن يشكو ركبته فليبقِ وركيه فوق ركبتيه لا أن يدفعهما أمامًا. وتقوّس الظهر يحمّل الفقرات القطنية في البسط؛ توقف إن قرص أسفل الظهر، ومن يعترض ظهره على التقوّس — أو أصيب حديثًا في ظهره أو ركبته — فليختر إطالة الرباعية المستلقية بدلًا منها.",
      },
    },
    faq: {
      en: [
        { q: "How long should I hold the pose?", a: "The row gives no count. Start with two slow breaths and build toward thirty seconds over a few weeks; shorter repeated holds are safer and just as useful as one long one when you are learning the shape." },
        { q: "Why look at the ceiling?", a: "Because the gaze leads the arch. Tipping the head back lifts the chest and produces the curve in the back that the row describes; without it, the pose collapses into a plain kneeling quad stretch with the chin down." },
        { q: "Is it normal for my thighs to shake?", a: "A trembling front of the thigh is common the first few times — the muscle is at full length and working to hold the pose. Keep the holds short, breathe, and the shaking eases as the thighs adapt." },
        { q: "Can I do this if kneeling hurts?", a: "Put a folded blanket under the knees and shins, keep the hips stacked rather than pushed forward, and hold for a breath only. If kneeling still hurts, the lying quad stretch reaches the same muscle with the knees unloaded." },
      ],
      ar: [
        { q: "كم أثبت في الوضع؟", a: "لا تعطي الصفحة عددًا. ابدأ بنَفَسين بطيئين وابنِ نحو ثلاثين ثانية على بضع أسابيع؛ فالتثبيتات القصيرة المتكررة أسلم ومفيدة مثل التثبيت الطويل وأنت تتعلم الشكل." },
        { q: "لماذا أنظر إلى السقف؟", a: "لأن النظر يقود التقوّس. فإمالة الرأس إلى الخلف ترفع الصدر وتنتج انحناء الظهر الذي تصفه الصفحة؛ وبدونه ينهار الوضع إلى إطالة رباعية ركوعة عادية والذقن منخفض." },
        { q: "هل من الطبيعي أن ترتجف فخذاي؟", a: "ارتعاش مقدمة الفخذ شائع في المرات الأولى — فالعضلة في أقصى طولها وتعمل على تثبيت الوضع. أبقِ التثبيتات قصيرة، وتنفس، ويهدأ الارتعاش مع تكيف الفوخذ." },
        { q: "هل أستطيع أداءه إن كان الركوع مؤلمًا؟", a: "ضع بطانية مطوية تحت الركبتين والساقين، وأبقِ الوركين متراصين لا مدفوعين أمامًا، واثبت نَفَسًا واحدًا. وإن بقي الركوع مؤلمًا، فإطالة الرباعية المستلقية تصل إلى العضلة نفسها والركبتان بلا حمل." },
      ],
    },
    links: [
      { hrefEn: "/exercises/quad-stretch", hrefAr: "/ar/exercises/quad-stretch", labelEn: "Quad stretch — the side-lying version", labelAr: "إطالة الرباعية — النسخة على الجنب" },
      { hrefEn: "/exercises/on-your-back-quad-stretch", hrefAr: "/ar/exercises/on-your-back-quad-stretch", labelEn: "On-your-back quad stretch — the supported version", labelAr: "إطالة الرباعية على الظهر — النسخة المسندة" },
      { hrefEn: "/programs/home-beginner-fullbody", hrefAr: "/ar/programs/home-beginner-fullbody", labelEn: "Home beginner full-body program", labelAr: "برنامج الجسم الكامل المنزلي للمبتدئين" },
    ],
  },

  "downward-facing-balance": {
    intro: {
      en: "Start face down on an exercise ball and end up as a straight line with only your hands on the floor — that is the journey of the downward facing balance. The library's two steps are compact: lie face down on top of the ball, then, resting on the stomach, walk the hands forward along the floor and lift the legs until the elbows and knees are straight. The glutes are listed first with the abs and hamstrings as seconds, which describes the hold precisely: the back of the body keeps the legs up while the front of the body keeps the trunk from sagging. It is rated intermediate, and the ball is the reason.",
      ar: "ابدأ مستلقيًا على وجهك على كرة التمارين، وانتهِ خطًا مستقيمًا لا يلمس الأرض غير يديك — هذه رحلة توازن الوجه للأسفل. خطوتا المكتبة مختصرتان: استلقِ على بطنك على سطح الكرة، ثم وأنت مستقر على بطنك عليها، امشِ بيديك أمامًا على الأرض وارفع ساقيك حتى يستقيم المرفقان والركبتان. وتُذكر الألوية أولًا والبطن والخلفية خلفها، وهذا وصف دقيق للتثبيت: فمؤخرة الجسم تحفظ الساقين مرفوعتين بينما مقدمة الجسم تمنع الجذع من التدلي. وتصنف متوسطة، والكرة هي السبب.",
    },
    sections: {
      en: {
        muscles: "The glutes and hamstrings hold the legs in the air behind you — hip extension against gravity, sustained for as long as the position lasts. The abs brace the trunk from underneath: with the ball under the hips and nothing else supporting the middle, the abdominals work continuously to stop the lower back from sagging toward the floor. The shoulders and arms are not listed, but the walk-out and the hold ask them to carry the upper body's weight with the elbows locked straight. Every muscle in the position is working isometrically — nothing moves once the line is found — and the ball adds a small, constant wobble that keeps them all honest.",
        mistakes: [
          { error: "Letting the hips drop toward the floor once the legs lift.", fix: "Squeeze the glutes and keep the body in one line from shoulders to ankles; a sagging middle hands the lower back the load the abs should be carrying." },
          { error: "Walking the hands out too far and rolling over the ball.", fix: "Move one hand at a time in small steps and stop as soon as the elbows and knees can straighten; the ball should sit under the hips or upper thighs, not under the knees." },
          { error: "Bending the elbows or knees to make the hold easier.", fix: "The row asks for both to be extended; a bent joint shortens the lever and moves the work from the trunk to the arms or the hip flexors." },
          { error: "Holding the breath while balancing.", fix: "Breathe steadily through the hold — the ball amplifies every movement, and a held breath followed by a gasp is enough to rock the body off balance." },
        ],
        alternatives: "Physioball hip bridge keeps the ball but turns the movement into repeated hip extensions with the feet on the floor. The balance board trains the same standing stability on a rocking base. One half locust lifts the legs and chest from the floor with no equipment at all, reaching the same glutes and hamstrings. When a ball is not available, a plain plank on the floor builds the trunk strength the walk-out depends on. The gym beginner full-body program is a reasonable place to schedule a weekly stability block.",
        progression: "The first rung is the walk-out itself: walk forward and back several times without lifting the legs, learning how far the hands can travel. Next, hold the straight-line position for a few seconds, then build to twenty and thirty. After that, small movements on the ball — a slow forward roll and back, or lifting one leg a little higher than the other — add difficulty without changing the shape. Advanced trainees add a pause with the eyes closed, which removes the visual anchor the balance relies on.",
        programming: "Because the row gives no count, a common start is three holds of ten to twenty seconds with a minute of rest between them, once or twice a week after the main lifting. The position is demanding on the trunk and shoulders, so it belongs at the end of a session rather than in the warm-up, and it should be dropped to one or two holds on days when the shoulders are already tired. Keep the breath steady and step back onto the ball rather than collapsing out of the hold. Our workout tracker can log hold times per round.",
        safety: "The ball is the hazard and the point. Use a ball that is properly inflated and place it on a non-slip surface, away from sharp corners; have a wall nearby if you are new to the walk-out. Keep the hands wide and the fingers spread to protect the wrists, and stop the set when the lower back starts to sag. Anyone with a shoulder or wrist injury, or who is new to exercising on a ball, should learn the walk-out with the legs on the floor first.",
      },
      ar: {
        muscles: "الألوية والخلفية تحفظان الساقين في الهواء خلفك — بسط للورك ضد الجاذبية، مستمر ما دام الوضع قائمًا. والبطن تشدّد الجذع من أسفل: فمع الكرة تحت الوركين ولا شيء آخر يسند الوسط، تعمل عضلات البطن بلا انقطاع لمنع أسفل الظهر من التدلي نحو الأرض. والكتفان والذراعان غير مذكورين، لكن المشي باليدين أمامًا والتثبيت يطلبان منهما حمل وزن أعلى الجسم والمرفقان مقفولان على الاستقامة. وكل عضلة في الوضع تعمل ثابتة — لا شيء يتحرك بعد إيجاد الخط — والكرة تضيف تذبذبًا صغيرًا دائمًا يُبقيها كلها صادقة.",
        mistakes: [
          { error: "هبوط الوركين نحو الأرض بعد رفع الساقين.", fix: "اعصر الألويتين وأبقِ الجسم في خط واحد من الكتفين إلى الكاحلين؛ فالوسط الهابط يسلّم أسفل الظهر الحمل الذي ينبغي أن تحمله البطن." },
          { error: "المشي باليدين بعيدًا جدًا والتدحرج فوق الكرة.", fix: "حرّك يدًا واحدة كل مرة بخطوات صغيرة وتوقف بمجرد استقامة المرفقين والركبتين؛ وينبغي أن تجلس الكرة تحت الوركين أو أعلى الفخذين لا تحت الركبتين." },
          { error: "ثني المرفقين أو الركبتين لتسهيل التثبيت.", fix: "تطلب الصفحة بسط الاثنين؛ فالمفصل المثني يقصر الرافعة وينقل العمل من الجذع إلى الذراعين أو قابضات الورك." },
          { error: "حبس النفس أثناء التوازن.", fix: "تنفّس بانتظام خلال التثبيت — فالكرة تضخّم كل حركة، والنَفَس المحبوس يتبعه شهيق مفاجئ يكفي ليدحرج الجسم عن توازنه." },
        ],
        alternatives: "جسر الورك على الكرة يحتفظ بالكرة ويحول الحركة إلى بسطات ورك متكررة والقدمان على الأرض. ولوح التوازن يدرّب الاستقرار الواقف نفسه على قاعدة متأرجحة. ونصف الجرادة يرفع الساقين والصدر عن الأرض بلا أي عتاد، ويصل إلى الألوية والخلفية نفسهما. وحين لا تتوفر كرة، فإن البلانك العادي على الأرض يبني قوة الجذع التي يعتمد عليها المشي باليدين أمامًا. وبرنامج الجسم الكامل بالصالة للمبتدئين مكان معقول لجدولة كتلة استقرار أسبوعية.",
        progression: "الدرجة الأولى هي خطوات المشي باليدين أمامًا نفسها: امشِ أمامًا وخلفًا بضع مرات دون رفع الساقين، وتعلم مقدار ما تستطيع اليدين السفر. ثم ثبّت وضع الخط المستقيم بضع ثوانٍ، وابنِ حتى العشرين والثلاثين. وبعد ذلك تضيف حركات صغيرة على الكرة — تدحرج بطيء أمامًا وعودة، أو رفع ساق أعلى قليلًا من الأخرى — صعوبة دون تغيير الشكل. والمتدرب المتقدم يضيف توقفًا والعينان مغمضتان، فيزيل السند البصري الذي يعتمد عليه التوازن.",
        programming: "لأن الصفحة لا تعطي عددًا، فالبداية الشائعة ثلاثة تثبيتات من عشر إلى عشرين ثانية بينها دقيقة راحة، مرة أو مرتين أسبوعيًا بعد الرفع الرئيسي. والوضع متطلب للجذع والكتفين، فمكانه نهاية الجلسة لا الإحماء، وينبغي إنزاله إلى تثبيت أو اثنين في الأيام التي يكون فيها الكتفان متعبين. أبقِ النَفَس منتظمًا وارجع خطوة إلى الكرة بدل الانهيار خارج التثبيت. ويستطيع متتبع التمارين تسجيل زمن كل جولة.",
        safety: "الكرة هي الخطر والهدف معًا. استعمل كرة منفوخة جيدًا وضعها على سطح غير زلق بعيدًا عن الزوايا الحادة؛ واجعل جدارًا قريبًا إن كنت جديدًا على المشي باليدين أمامًا. أبقِ اليدين واسعتين والأصابع مبسوطة لحماية المعصمين، وأوقف المجموعة حين يبدأ أسفل الظهر في الهبوط. ومن لديه إصابة في الكتف أو المعصم، أو من هو جديد على التمرين على الكرة، فليتعلم المشي باليدين أمامًا والساقان على الأرض أولًا.",
      },
    },
    faq: {
      en: [
        { q: "How far should I walk my hands forward?", a: "Only as far as it takes to straighten the elbows and knees with the ball under the hips or upper thighs. Going further rolls the ball toward the knees and makes the position unstable rather than harder." },
        { q: "What size ball do I need?", a: "The row simply says an exercise ball. A size that lets you sit on it with the knees bent at about a right angle is the usual starting point; a softer, less inflated ball is steadier while learning." },
        { q: "How long should the balance be held?", a: "The row gives no duration. Three holds of ten to twenty seconds is a common start, built up to thirty as the trunk adapts; shorter holds with clean form are worth more than one long, shaky one." },
        { q: "Is this a strength exercise or a balance drill?", a: "Both. The glutes and hamstrings work hard to keep the legs lifted, and the abs work to hold the line, so it trains endurance in those muscles — but the ball makes balance the limiting factor for most people, which is why the library rates it intermediate." },
      ],
      ar: [
        { q: "كم أمشي بيديّ أمامًا؟", a: "بقدر ما يلزم لاستقامة المرفقين والركبتين والكرة تحت الوركين أو أعلى الفخذين. فالسير أكثر يدحرج الكرة نحو الركبتين ويجعل الوضع غير مستقر لا أصعب." },
        { q: "ما حجم الكرة المناسب؟", a: "تقول الصفحة كرة التمارين فحسب. والحجم الذي يتيح الجلوس عليها والركبتان مثنيتان بزاوية قائمة تقريبًا هو نقطة البداية المعتادة؛ والكرة الأطرى الأقل نفخًا أثبت أثناء التعلم." },
        { q: "كم أثبت في هذه الوضعية؟", a: "لا تعطي الصفحة مدة. وثلاثة تثبيتات من عشر إلى عشرين ثانية بداية شائعة، تُبنى إلى الثلاثين مع تكيف الجذع؛ والتثبيتات القصيرة بأداء نظيف أفضل من تثبيت طويل مرتجف." },
        { q: "هل هذا تمرين قوة أم تدريب توازن؟", a: "كلاهما. فالألوية والخلفية تعملان بجد للحفاظ على الساقين مرفوعتين، والبطن تعمل لحفظ الخط، فيدرّب التحمل في هذه العضلات — لكن الكرة تجعل التوازن العامل المحدد لأغلب الناس، ولهذا تصنفه المكتبة متوسطًا." },
      ],
    },
    links: [
      { hrefEn: "/exercises/physioball-hip-bridge", hrefAr: "/ar/exercises/physioball-hip-bridge", labelEn: "Physioball hip bridge — the same ball, feet down", labelAr: "جسر الورك على الكرة — الكرة نفسها والقدمان على الأرض" },
      { hrefEn: "/exercises/balance-board", hrefAr: "/ar/exercises/balance-board", labelEn: "Balance board — standing stability", labelAr: "لوح التوازن — الاستقرار واقفًا" },
      { hrefEn: "/programs/gym-beginner-fullbody", hrefAr: "/ar/programs/gym-beginner-fullbody", labelEn: "Gym beginner full-body program", labelAr: "برنامج الجسم الكامل بالصالة للمبتدئين" },
    ],
  },
};
