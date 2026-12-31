/**
 * EXERCISES-ENRICHMENT — BATCH 23 (P2-9 tail — SEO-GEO-CLOSURE-VERIFY
 * 2026-12-28; growth-plan Phase 3 — owner order 2026-11-06 «حسّن صفحات
 * التمارين والأطعمة الموجودة بالفعل، وفق احتياجات الجودة والبحث
 * والفهرسة» — the proven enrichment pattern on EXISTING thin pages,
 * zero new routes).
 *
 * Shoulders slice: chair-upper-body-stretch · kettlebell-seated-press ·
 * kettlebell-seesaw-press · shoulder-circles · shoulder-raise ·
 * shoulder-stretch. Every fact quoted about each movement (the chair-back
 * grip and its twenty-to-thirty-second hold, the floor seat with the legs
 * spread and the up-and-out lockout, the two-bell see-saw with equal reps
 * per side, the forward-up-back-down roll, the ears-to-shoulders raise,
 * the straight arm reached across the body) comes from the exercise's own
 * row in src/lib/exercises.ts (excerpted in the thin-exercises fact
 * source); hold times, sets, reps and placement are standard coaching
 * prescription stated as practice guidance.
 */

import type { ExerciseEnrichment } from "@/lib/exercises-enrichment";

export const BATCH_23: Record<string, ExerciseEnrichment> = {
  "chair-upper-body-stretch": {
    intro: {
      en: "Few stretches ask so little and give the front of the body so much room. The library stages the whole thing on a chair: sit on the edge, take hold of the chair's back with both hands, straighten the arms, and let the upper body travel forward — back kept straight — until the pull arrives across the chest and the front of the shoulders. Twenty to thirty seconds is the prescribed hold. Because the hands sit behind the torso while the chest moves ahead of them, the shoulders are carried into a position a desk rarely allows, and the biceps — a muscle that crosses the front of the shoulder — is lengthened along with the chest the library lists among its seconds. No floor, no mat, no flexibility prerequisite: a kitchen chair is the entire equipment list.",
      ar: "قلّة من التمارين تطلب هذا القدر الضئيل من العتاد وتمنح مقدمة الجسم هذا القدر من الاتساع. يضع دليل التمارين الحركة كلها على كرسي: اجلس على الحافة، وأمسك ظهر الكرسي بيديك، ومدّ ذراعيك، ودع نصفك العلوي ينزلق إلى الأمام — والظهر مستقيم — حتى يظهر الشدّ عبر الصدر وأمام الكتفين. مدة التثبيت المذكورة عشرون إلى ثلاثون ثانية. ولأن اليدين خلف الجذع والصدر يتقدم عليهما، يصل الكتفان إلى وضع نادرًا ما تسمح به ساعات المكتب، وتتمدد العضلة ذات الرأسين — وهي عضلة تعبر مقدمة مفصل الكتف — مع الصدر الذي يذكره الدليل ضمن العضلات المساعدة. لا أرضية ولا بساط ولا شرط مرونة سابق: كرسي المطبخ هو قائمة العتاد كاملة.",
    },
    sections: {
      en: {
        muscles: "The shoulders take the primary billing, and what they are doing here is the opposite of their desk job: instead of rolling forward and inward, they are drawn back and opened while the torso leans ahead of the arms. The pectorals — the chest the library names among the seconds — spread across the collarbones as the arms extend behind the body. The biceps, the other second, is not bending anything; its long tendon crosses the front of the shoulder joint, so when the arm reaches behind the torso the muscle lengthens from its top end. Nothing is contracting hard; the work is a patient lengthening, which is why the length of the hold matters more than the amount of effort.",
        mistakes: [
          { error: "Rounding the spine to get a bigger lean.", fix: "The library's cue is a straight back — hinge from the hips and lift the chest so the pull lands in the shoulders and chest rather than the lower back; depth that costs the spine its shape is not depth." },
          { error: "Bending the elbows and pulling with the hands.", fix: "Keep the arms straight and let the chair back hold them in place — the stretch comes from the torso moving forward past the hands, and a bent elbow removes the chest and biceps from the line." },
          { error: "Letting the head hang toward the floor.", fix: "Keep the neck long and the gaze forward; a dropped head rounds the upper back and quietly shortens the stretch across the collarbones." },
          { error: "Shrugging the shoulders up toward the ears.", fix: "Let the shoulders slide down and away from the ears as you lean — lifting them guards the very joint being opened and turns the hold into a tension contest." },
        ],
        alternatives: "The same front-of-the-shoulder opening can be had in several other postures this library carries. The chest and front of shoulder stretch runs a broomstick up and behind the head; the round-the-world shoulder stretch lifts a stick from behind the hips to behind the head; the behind-head chest stretch borrows a partner's hands on the elbows. Away from a chair, the upward stretch and the standing biceps stretch open the same line with no prop at all. And for the opposite side of the body, the chair lower back stretch borrows the same seat.",
        progression: "A stretch progresses by hold and by angle, never by force. Start with a modest lean and the library's twenty-to-thirty-second hold; when the position feels unremarkable, sit a little further forward on the edge so the arms reach further back, or lower the grip on the chair's back so the chest takes more of the pull. The next rungs are a second and third hold, a longer count, then moving to the standing biceps stretch where the hands, not a chair, set the depth. Anyone whose shoulders refuse the position can begin with the upward stretch, which opens the same line with the arms overhead.",
        programming: "Use the library's hold — twenty to thirty seconds — for two or three rounds, breathing slowly through the nose so each exhale lets the chest settle a little further forward. Inside a warm-up it belongs after a few minutes of general movement and before pressing, held briefly and gently; in a cooldown the holds can be longer and the lean deeper. It also works as a desk-day reset: a single hold every hour or two counters the forward-shoulder posture the chair encouraged in the first place, which is the quiet irony of the exercise — the same piece of furniture that tightens you can loosen you.",
        safety: "Stability first: a chair with wheels or a flexing back can slide or tip as the torso leans, so lock the casters or choose a four-legged seat, and check that the back is solid before loading it. Keep the lower back in its neutral curve — the library's own tip — and stop the lean the moment the front of the shoulder pinches rather than pulls. A pull across the chest and the front of the arm is the goal; a sharp point inside the joint is not.",
      },
      ar: {
        muscles: "الكتفان هما العضلة الأساسية هنا، ووظيفتهما عكس وظيفتهما اليومية: بدل أن ينحنيا إلى الأمام وينطويا للداخل، يُسحبان إلى الخلف وينفتحان بينما يتقدم الجذع على الذراعين. وتنفرج الصدرية — ثانية الأسماء في القائمة — عبر عظمتي الترقوة مع امتداد الذراعين خلف الجسم. والعضلة ذات الرأسين لا تثني شيئًا هنا؛ وترها الطويل يعبر مقدمة مفصل الكتف، فحين تصل الذراع خلف الجذع تتمدد العضلة من طرفها العلوي. لا انقباض عنيف في أي شيء؛ العمل كله تمدد صبور، ولهذا فإن طول التثبيت أهم من مقدار القوة.",
        mistakes: [
          { error: "تقويس العمود الفقري للحصول على ميل أكبر.", fix: "إشارة الدليل ظهر مستقيم — انحنِ من الوركين وارفع الصدر كي يقع الشد في الكتفين والصدر لا في أسفل الظهر؛ فالعمق الذي يكلف العمود الفقري شكله ليس عمقًا." },
          { error: "ثني المرفقين والسحب باليدين.", fix: "أبقِ الذراعين ممدودتين ودع ظهر الكرسي يمسكهما — فالتمدد يأتي من تقدم الجذع على اليدين، والمرفق المثني يخرج الصدر والعضلة ذات الرأسين من الخط." },
          { error: "إسقاط الرأس نحو الأرض.", fix: "أبقِ الرقبة ممتدة والنظر إلى الأمام؛ فالرأس المتدلي يقوّس أعلى الظهر ويقصّر بصمت التمدد عبر الترقوتين." },
          { error: "رفع الكتفين نحو الأذنين.", fix: "دع الكتفين ينزلقان مبتعدين عن الأذنين أثناء الميل — فرفعهما يحمي المفصل الذي تفتحه أصلًا ويحوّل التثبيت إلى صراع توتر." },
        ],
        alternatives: "يمكن الوصول إلى الانفتاح نفسه في مقدمة الكتف بأوضاع أخرى يحملها هذا الدليل. إطالة الصدر وأمام الكتف ترفع عصا فوق الرأس وخلفه، وإطالة الكتف الدائرية ترفع العصا من خلف الوركين إلى خلف الرأس، وإطالة الصدر خلف الرأس تستعين بشريك يمسك المرفقين. وبعيدًا عن الكرسي، تفتح الإطالة الصاعدة وإطالة البايسبس واقفًا الخط نفسه دون أي أداة. وللجهة المقابلة من الجسم، تستعير إطالة أسفل الظهر بالكرسي المقعد نفسه.",
        progression: "تتقدم الإطالة بطول التثبيت وبالزاوية، لا بالقوة. ابدأ بميل معتدل وتثبيت عشرين إلى ثلاثين ثانية كما يذكر الدليل؛ وحين يصبح الوضع مألوفًا، اجلس أبعد قليلًا على الحافة كي تصل الذراعان إلى خلف أبعد، أو اخفض القبضة على ظهر الكرسي ليأخذ الصدر نصيبًا أكبر من الشد. والدرجات التالية تثبيت ثانٍ وثالث، ثم عدّ أطول، ثم الانتقال إلى إطالة البايسبس واقفًا حيث تحدد اليدان لا الكرسي مقدار العمق. ومن يرفض كتفاه هذا الوضع يستطيع البدء بالإطالة الصاعدة التي تفتح الخط نفسه والذراعان فوق الرأس.",
        programming: "استعمل مدة الدليل — عشرين إلى ثلاثين ثانية — لجولتين أو ثلاث، وتنفس ببطء من الأنف كي يهبط الصدر مع كل زفير قليلًا إلى الأمام. وفي الإحماء يوضع التمرين بعد دقائق من الحركة العامة وقبل الضغط، بتثبيت قصير لطيف؛ وفي التهدئة يطول التثبيت ويزداد الميل. وينفع أيضًا كتصحيح بين ساعات المكتب: تثبيت واحد كل ساعة أو ساعتين يعادل انحناء الكتفين الأمامي الذي شجّعه الكرسي أصلًا — وهي المفارقة اللطيفة في هذا التمرين: القطعة نفسها من الأثاث التي تشدّك تستطيع أن تفكّك.",
        safety: "الثبات أولًا: الكرسي ذو العجلات أو الظهر المرن قد ينزلق أو يميل مع تقدم الجذع، فأقفل العجلات أو اختر مقعدًا بأربع أرجل، وتأكد أن الظهر صلب قبل الاعتماد عليه. وحافظ على انحناء أسفل الظهر الطبيعي — كما تنصح نصيحة الدليل — وأوقف الميل فور أن يقرص مقدمة الكتف بدل أن يتمدد. الشد عبر الصدر ومقدمة الذراع هو الهدف؛ أما الألم الحاد داخل المفصل فليس كذلك.",
      },
    },
    faq: {
      en: [
        { q: "Which muscles does the chair upper body stretch target?", a: "The library lists the shoulders as the primary and the chest and biceps as the seconds — the three tissues on the front of the body that lengthen when the arms go behind the torso and the chest travels forward." },
        { q: "How long should I hold the stretch?", a: "Twenty to thirty seconds per the library's own instruction, repeated two or three times. Breathe through the hold; if you have to hold your breath to stay in position, the lean is too deep." },
        { q: "Can I use an office chair?", a: "Yes, if it is stable — lock the wheels or push the chair against a wall so it cannot roll as you lean. Grip the solid back frame, not a mesh or fabric panel that will flex under your weight." },
      ],
      ar: [
        { q: "ما العضلات التي تستهدفها إطالة الجزء العلوي بالكرسي؟", a: "يذكر الدليل الكتفين عضلة أساسية والصدر والعضلة ذات الرأسين مساعدين — وهي الأنسجة الثلاثة في مقدمة الجسم التي تتمدد حين تذهب الذراعان خلف الجذع ويتقدم الصدر." },
        { q: "كم أثبت في الإطالة؟", a: "عشرين إلى ثلاثين ثانية وفق تعليمات الدليل نفسها، وتكرر مرتين أو ثلاثًا. تنفس أثناء التثبيت؛ فإن احتجت إلى حبس أنفاسك للبقاء في الوضع فالميل عميق أكثر من اللازم." },
        { q: "هل أستطيع استعمال كرسي المكتب؟", a: "نعم إن كان ثابتًا — أقفل العجلات أو ادفع الكرسي إلى جدار حتى لا ينزلق أثناء الميل. ولتكن القبضة على هيكل الظهر الصلب لا على قماش أو شبكة تنثني تحت وزنك." },
      ],
    },
    links: [
      { hrefEn: "/exercises/chair-lower-back-stretch", hrefAr: "/ar/exercises/chair-lower-back-stretch", labelEn: "Chair lower back stretch — the same seat, the other half", labelAr: "إطالة أسفل الظهر بالكرسي — المقعد نفسه للنصف الآخر" },
      { hrefEn: "/blog/warm-up-before-lifting-5min-routine", hrefAr: "/ar/blog/best-dynamic-stretching-before-gym", labelEn: "The five-minute warm-up routine", labelAr: "الإحماء الديناميكي قبل الصالة" },
      { hrefEn: "/programs/home-beginner-fullbody", hrefAr: "/ar/programs/home-beginner-fullbody", labelEn: "Home beginner full-body program", labelAr: "برنامج الجسم الكامل المنزلي للمبتدئين" },
    ],
  },

  "kettlebell-seated-press": {
    intro: {
      en: "Sitting on the floor changes what a press is. The library's version has you seated with the legs spread out comfortably, one bell cleaned to the shoulder, then pressed up and out to a full lockout overhead before it travels back down. No bench back, no foot drive, no heel to push from: everything the standing press quietly borrows from the legs and hips is unavailable here, which leaves the shoulder and the trunk to earn every centimetre on their own. The library grades the movement intermediate for that reason — not because the technique is exotic, but because there is nowhere to hide.",
      ar: "الجلوس على الأرض يغيّر طبيعة البرس. في نسخة الدليل تجلس والساقان مفرودتان بارتياح، وجرس واحد يُرفع إلى الكتف، ثم يُدفع لأعلى وللخارج حتى القفل الكامل فوق الرأس قبل أن يعود إلى الأسفل. لا ظهر بنش تستند إليه، ولا دفع من القدمين، ولا كعب تضغط منه: كل ما يستعيره البرس واقفًا من الساقين والوركين بصمت غير متاح هنا، فتبقى الكتف والجذع وحدهما تكسبان كل سنتيمتر. ولهذا يصنف الدليل التمرين متوسطًا — لا لأن تقنيته غريبة، بل لأنه لا يوجد مكان للاختباء.",
    },
    sections: {
      en: {
        muscles: "The deltoid does the pressing and the library's billing is spare: shoulders primary, triceps the lone second. What the floor adds is a cast the row does not name. The trunk must hold the spine tall with nothing behind it, so the muscles running the length of the spine and the sides of the waist work isometrically from clean to lockout. Because the legs are spread, the hips sit low and the pelvis tends to tilt back under load; the abs keep the ribs over the pelvis so the shoulder presses from a level base. The triceps finish the rep, straightening the elbow while the bell settles overhead.",
        mistakes: [
          { error: "Leaning back and arching the lower back to start the press.", fix: "Brace the torso so the lower back keeps its neutral curve — the library's first tip — and think ribs-down; on the floor there is no backrest to catch a lean, so the spine takes it instead." },
          { error: "Letting the bell crash back to the shoulder after lockout.", fix: "Lower with the same control you pressed with, as the library's own cue asks; the descent is half the rep and the shoulder's small stabilizers do most of their work on the way down." },
          { error: "Flaring the elbow wide so the forearm tilts away from the bell.", fix: "Keep the elbow slightly forward and the forearm under the handle, wrist straight — a bell hanging outside the forearm loads the wrist and steals the lockout from the triceps." },
          { error: "Twisting the torso toward the pressing arm.", fix: "Face forward with the hips square; the trunk may incline a touch away from the bell as it travels out, but a rotation turns a shoulder press into an oblique heave." },
        ],
        alternatives: "Kettlebell pressing on this site splits by stance and by bell count. The seesaw press cleans two bells and alternates them without a rest at the rack; the two-arm military press sends both bells overhead together; the alternating kettlebell press runs a one-at-a-time pattern from its own page. Away from kettlebells, the seated dumbbell shoulder press keeps the floor's strictness with a backrest added, and the standing military press brings the legs back into the lift. In a strength session the strict press belongs early, while the shoulders are fresh.",
        progression: "Start with a bell you can press for eight strict repetitions on each side with the trunk quiet; if the spine rounds or the lean-back reflex appears, the bell is ahead of the technique. Add load only while the floor position stays proud — a heavier bell that costs the posture is a lighter bell's job waiting to happen. Intermediate rungs are a two-second pause at the lockout, a three-count descent, or a second set on the weaker side to even the arms. The advanced branch hands the strict base over to the seesaw press, then to the two-arm military press, where the trunk meets twice the load.",
        programming: "Three or four sets of six to ten presses per arm is the common prescription, with the weaker side setting the count and both sides matching it. Rest ninety seconds to two minutes between sets; the strict press tires the trunk before it tires the shoulder, and shorter rests show that as a rounding back rather than a failing arm. Place it as the main press of a shoulder session or as the strict accessory after a heavier standing press; inside a push day it follows the bench. Light, near-daily practice for sets of five is a well-known approach for grooving the floor position.",
        safety: "The lower back is the structure on the line: with no support behind it, fatigue arrives as a rounding spine, and that is the signal to end the set regardless of the count. Protect the wrist by keeping the handle on the forearm with the wrist straight, not bent back under the bell's weight. Shoulders that pinch at the top can reduce the 'out' of the up-and-out path or park the bell a few degrees forward of vertical; a press that hurts is not a press.",
      },
      ar: {
        muscles: "الدالية هي التي تدفع، وقائمة الدليل موجزة: الكتف أساسي والترايسبس مساعد وحيد. وما تضيفه الأرضة هو طاقم لا يذكره السطر. فعلى الجذع أن يمسك العمود الفقري منتصبًا ولا شيء خلفه، فتعمل عضلات طول الظهر وجوانب الخصر عملًا ثابتًا من الرفع إلى القفل. ولأن الساقين مفرودتان، ينخفض الورك ويميل الحوض إلى الارتداد للخلف تحت الحمل؛ فتحفظ البطن الأضلاع فوق الحوض ليضغط الكتف من قاعدة مستوية. والترايسبس ينهي التكرار بمدّ المرفق بينما يستقر الجرس فوق الرأس.",
        mistakes: [
          { error: "الاستلقاء للخلف وتقويس أسفل الظهر لبدء الدفع.", fix: "اشدد الجذع كي يحافظ أسفل الظهر على انحنائه الطبيعي — أول نصيحة في الدليل — وفكر «الأضلاع للأسفل»؛ على الأرض لا يوجد ظهر بنش يلتفت لك فالعمود الفقري هو من يدفع الثمن." },
          { error: "ترك الجرس يسقط إلى الكتف بعد القفل.", fix: "أنزله بالضبط نفسه الذي دفعت به، كما تطلب نصيحة الدليل؛ فالنزول نصف التكرار، ومثبتات الكتف الصغيرة تعمل معظم عملها في الطريق إلى الأسفل." },
          { error: "تفتيح المرفق جانبًا حتى يميل الساعد بعيدًا عن الجرس.", fix: "أبقِ المرفق قليلًا للأمام والساعد تحت المقبض والرسغ مستقيمًا — فالجرس المعلق خارج الساعد يحمل الرسغ ويسلب القفل من الترايسبس." },
          { error: "لف الجذع نحو الذراع التي تدفع.", fix: "واجه الأمام والوركان مستويان؛ يحق للجذع أن يميل قليلًا بعيدًا عن الجرس وهو يخرج، أما الدوران فيحوّل برس الكتف إلى دفع مائل بالخصر." },
        ],
        alternatives: "تتفرع برسات الكيتل في هذا الموقع حسب الوقفة وعدد الجرسان. برس الأرجوحة يرفع جرسين ويتناوب عليهما دون راحة عند الكتف، وبرس العسكري بالذراعين يرسل الجرسين معًا فوق الرأس، وبرس الكيتل بالتبادل يجري نمط الواحد-بعد-الآخر من صفحته. وبعيدًا عن الكيتل، يحفظ برس الكتف بالدمبل جالسًا صرامة الأرضة مع ظهر يستند إليه، ويعيد البرس العسكري واقفًا الساقين إلى الحركة. وفي جلسة القوة ينتمي البرس الصارم إلى مكانه — في المقدمة ما دامت الكتفان مرتاحتين.",
        progression: "ابدأ بجرس تستطيع دفعه ثماني مرات صارمة على كل جانب والجذع ساكن؛ فإن تقوّس العمود الفقري أو ظهر ميل الارتداد فالجرس متقدم على التقنية. ولا تضف الحمل إلا ما دامت وضعية الأرض باقية بكبريائها — فالجرس الأثقل الذي يكلف الوضعية هو جرعة جرٌس أخف تنتظر وقتها. والدرجات المتوسطة توقف ثانيتين عند القفل، أو نزول بثلاث عدّات، أو مجموعة إضافية على الجانب الأضعف ليتكافأ الذراعان. والفرع المتقدم يسلم القاعدة الصارمة إلى برس الأرجوحة ثم إلى البرس العسكري بالذراعين حيث يواجه الجذع ضعف الحمل.",
        programming: "ثلاث أو أربع مجموعات من ستة إلى عشر دفعات لكل ذراع هي الوصفة الشائعة، والجانب الأضعف هو من يحدد العدد ويطابقه الآخر. راحة تسعين ثانية إلى دقيقتين بين المجموعات؛ فالبرس الصارم يُتعب الجذع قبل الكتف، والراحات القصيرة تُظهر ذلك تقوّسًا لا عجز ذراع. ضعه كبرس رئيس في جلسة كتف أو كتمرين صارم بعد برس أثقل واقفًا؛ وفي يوم الدفع يأتي بعد البنش. والممارسة الخفيفة شبه اليومية في مجموعات من خمس طريقة معروفة لترسيخ وضعية الأرض.",
        safety: "أسفل الظهر هو البنية المعرّضة للخطر: بلا أي دعم يصل التعب على هيئة عمود فقري يتقوّس، وهذه هي الإشارة لإنهاء المجموعة مهما قال العدّاد. واحمِ الرسغ بإبقاء المقبض على الساعد والرسغ مستقيمًا لا مثنيًا للخلف تحت وزن الجرس. والكتف الذي يقرص في الأعلى يستطيع تقليل «الخارج» من مسار الأعلى-والخارج أو إيقاف الجرس بضع درجات أمام الخط العمودي؛ والبرس الذي يؤلم ليس برسًا.",
      },
    },
    faq: {
      en: [
        { q: "Is the kettlebell seated press done one arm at a time?", a: "The library's steps clean one bell to the shoulder and press it, so the page describes a single-arm press; do the same number of presses with each arm and let the weaker side set the count." },
        { q: "Why sit on the floor instead of a bench?", a: "The floor removes every assistance at once — no backrest to lean on, no feet to drive from — so the press measures the shoulder and the trunk together. A bench adds support and lets you load heavier; the floor keeps the movement strict." },
        { q: "What size kettlebell should I start with?", a: "One you can press for about eight controlled repetitions per arm without the trunk moving; the common practice is to master the floor position at that weight before adding load, since a bell that forces a lean-back teaches the wrong press." },
      ],
      ar: [
        { q: "هل يُؤدى برس الكيتل جالسًا بذراع واحدة في كل مرة؟", a: "خطوات الدليل ترفع جرسًا واحدًا إلى الكتف وتدفعه، فالصفحة تصف برسًا بذراع واحدة؛ أدِ العدد نفسه من الدفعات بكل ذراع ودع الجانب الأضعف يحدد العدد." },
        { q: "لماذا أجلس على الأرض بدل البنش؟", a: "الأرض تسلب كل المساعدة دفعة واحدة — لا ظهرًا للاتكاء ولا قدمين للدفع — فيقيس البرس الكتف والجذع معًا. والبنش يضيف دعمًا ويحمل أثقل؛ والأرض تحفظ صرامة الحركة." },
        { q: "بأي وزن كيتل أبدأ؟", a: "بجرس تدفعه نحو ثماني مرات مضبوطة لكل ذراع دون أن يتحرك الجذع؛ والعادة الشائعة إتقان وضعية الأرض بهذا الوزن قبل زيادة الحمل، فالجرس الذي يفرض ميل الارتداد يعلّم البرس الخطأ." },
      ],
    },
    links: [
      { hrefEn: "/exercises/kettlebell-seesaw-press", hrefAr: "/ar/exercises/kettlebell-seesaw-press", labelEn: "Kettlebell seesaw press — the two-bell alternation", labelAr: "برس الأرجوحة بالكيتل — التناوب بجرسين" },
      { hrefEn: "/exercises/two-arm-kettlebell-military-press", hrefAr: "/ar/exercises/two-arm-kettlebell-military-press", labelEn: "Two-arm kettlebell military press — both bells together", labelAr: "برس العسكري بالكيتل بالذراعين — الجرسان معًا" },
      { hrefEn: "/programs/gym-strength-5x5", hrefAr: "/ar/programs/gym-strength-5x5", labelEn: "Gym strength 5×5 program", labelAr: "برنامج القوة بالصالة 5×5" },
    ],
  },
  "kettlebell-seesaw-press": {
    intro: {
      en: "The name says it: two bells cleaned to the shoulders, one pressed, and the moment it starts coming down the other one goes up — a see-saw where the load never settles. The library's steps are three lines long and the third carries the law: lower one kettlebell and immediately press the other, and make sure both sides get the same number of repetitions. Nothing in the movement is exotic; what sets it apart from pressing one bell at a time is the continuity. One arm is always under a bell, the waiting position at the shoulder is never empty, and the trunk carries a counterweight through every rep.",
      ar: "الاسم يقول كل شيء: جرسان مرفوعان إلى الكتفين، يدفع أحدهما، وفي اللحظة التي يبدأ فيها بالنزول يصعد الآخر — أرجوحة لا يستقر عليها الحمل أبدًا. خطوات الدليل ثلاثة سطور، والثالث يحمل القانون: اخفض جرسًا وادفع الآخر فورًا، وتأكد أن الجانبين يحصلان على العدد نفسه من التكرارات. لا شيء غريب في الحركة؛ ما يميزها عن دفع جرس واحد كل مرة هو الاستمرارية. ذراع واحدة دائمًا تحت جرس، ووضع الاستعداد عند الكتف لا يفرغ أبدًا، والجذع يحمل ثقلًا مضادًا طوال كل تكرار.",
    },
    sections: {
      en: {
        muscles: "Shoulders primary, triceps secondary — the same billing as the single-bell page — but the see-saw distributes the work differently. The pressing deltoid drives its bell up and out; the triceps locks the elbow; and while that happens the other arm holds its bell at the shoulder, which keeps that side's shoulder and upper back working isometrically instead of resting. Because the two bells sit at different heights for most of the set, the obliques and the deep trunk muscles fight a constant sideways pull to keep the chest facing forward. The result is a press that also trains the trunk's ability to stay square under an uneven load.",
        mistakes: [
          { error: "Pausing with both bells parked at the shoulders between presses.", fix: "The library says immediately: begin the second press as the first bell descends — a rest at the shoulder turns the see-saw into ordinary alternating single presses and gives away the continuity that defines it." },
          { error: "Letting the strong side sneak extra repetitions.", fix: "Count per arm, not per set — the library's own rule is the same number on both sides, and the honest method is to start every set on the weaker arm and stop when it stops." },
          { error: "Twisting the chest toward the bell being pressed.", fix: "Keep the hips and ribs facing forward; the bell travels up and out while the torso inclines slightly the other way — a rotation moves the work from the shoulder into the obliques." },
          { error: "Letting the waiting bell slide down the forearm.", fix: "Keep the resting bell high on the forearm with the elbow tucked — a bell that slips toward the wrist drags the shoulder forward and rounds the back before the next press even starts." },
        ],
        alternatives: "Options from the press family surround it. The one-bell seated press on this site is the strict floor version — same bell, no alternation, no second bell to hold. The alternating kettlebell press cleans two bells and presses one while holding the other, and the two-arm military press sends both up together. Lifters with only one bell can run the see-saw pattern one side at a time; lifters with dumbbells have the see-saw press with dumbbells, which borrows the same name and rhythm. On a push day the see-saw fits after the main press, as the secondary overhead lift.",
        progression: "Earn the see-saw with the single-bell floor press first: a bell you can press strictly for eight repetitions per arm is the entry weight for two of them. From there, load climbs in small jumps while the alternation stays unbroken — when the pause at the shoulder returns, the bells have outrun the technique. Later rungs are a one-second hold at each lockout, a slower descent to lengthen the time under the bells, or a finishing set of doubles (both bells pressed together) after the see-saw. Advanced lifters rotate it with the two-arm military press for load and the push press for speed.",
        programming: "Count each press as one repetition and give each arm six to ten per set, for three or four sets; a set that ends on an uneven number has broken the library's rule. Rest ninety seconds to two minutes — the see-saw is denser than it looks, because one arm is always working. It fits best as the main press on a shoulder or push day when the goal is trunk-backed pressing strength, or as a higher-repetition hypertrophy press with lighter bells where the constant tension does the work. In a strength block it serves as the strict press; in a conditioning block it pairs with swings or carries.",
        safety: "Two bells overhead means two objects to track: clear the space above and around you before the first clean, and never try to catch a bell you have lost — step away and let it land. The waiting bell is a counterweight on the forearm, so keep the wrist straight and the elbow close; a slipping hold is the most common way this press strains a shoulder. Stop the set when the lower back starts to round under the uneven load — that is the library's neutral-spine tip doing its job.",
      },
      ar: {
        muscles: "الكتف أساسي والترايسبس مساعد — التصنيف نفسه في صفحة الجرس الواحد — لكن الأرجوحة توزّع العمل بطريقة أخرى. فالدالة الضاربة تدفع جرسها لأعلى وللخارج، والترايسبس يقفل المرفق، وفي أثناء ذلك تحمل الذراع الأخرى جرسها عند الكتف، فيبقى كتف ذلك الجانب وأعلى ظهره يعملان عملًا ثابتًا بدل أن يريحا. ولأن الجرسين على ارتفاعين مختلفين معظم المجموعة، تقاوم العضلات المائلة وعضلات الجذع العميقة جذبًا جانبيًا دائمًا كي يبقى الصدر مواجهًا للأمام. والنتيجة برس يدرّب أيضًا قدرة الجذع على البقاء مستويًا تحت حمل غير متوازن.",
        mistakes: [
          { error: "التوقف والجرسان معًا عند الكتفين بين الدفعات.", fix: "يقول الدليل «فورًا»: ابدأ الدفعة الثانية والجرس الأول نازل — فالراحة عند الكتف تحوّل الأرجوحة إلى دفعات فردية متناوبة عادية وتضيع الاستمرارية التي تعرّفها." },
          { error: "تسلل تكرارات إضافية للجانب القوي.", fix: "عُدّ لكل ذراع لا للمجموعة — قاعدة الدليل نفسها هي العدد نفسه للجانبين، والطريقة الأمينة أن تبدأ كل مجموعة بالذراع الأضعف وتتوقف حين تتوقف." },
          { error: "لف الصدر نحو الجرس المدفوع.", fix: "أبقِ الوركين والأضلاع مواجهة للأمام؛ فالجرس يصعد وللخارج بينما يميل الجذع قليلًا في الاتجاه المضاد — أما الدوران فينقل العمل من الكتف إلى العضلات المائلة." },
          { error: "انزلاق الجرس المنتظر نحو الساعد.", fix: "أبقِ الجرس الراضي عاليًا على الساعد والمرفق لصيقًا — فالجرس الذي ينزلق نحو الرسغ يجذب الكتف للأمام ويقوّس الظهر قبل أن تبدأ الدفعة التالية." },
        ],
        alternatives: "خيارات من عائلة البرس تحيط به. البرس بجرس واحد جالسًا في هذا الموقع هو النسخة الصارمة على الأرض — الجرس نفسه بلا تناوب ولا جرس ثانٍ يُمسك. وبرس الكيتل بالتبادل يرفع جرسين ويدفع أحدهما ويمسك الآخر، وبرس العسكري بالذراعين يرسلهما معًا. ومن يملك جرسًا واحدًا يستطيع أداء نمط الأرجوحة جانبًا بعد جانب؛ ومن يملك الدمبلات فأمامه برس الأرجوحة بالدمبل الذي يستعير الاسم والإيقاع نفسهما. وفي يوم الدفع تناسب الأرجوحة بعد البرس الرئيس رفعة علوية ثانوية.",
        progression: "اكسب الأرجوحة أولًا ببرس الجرس الواحد على الأرض: الجرس الذي تدفعه بصرامة ثماني مرات لكل ذراع هو وزن الدخول لجرسين منه. ومن هناك ينمو الحمل بقفزات صغيرة ما دام التناوب متصلًا — وحين تعود الوقفة عند الكتف يكون الجرسان قد سبقا التقنية. والدرجات اللاحقة تثبيت ثانية عند كل قفل، أو نزول أبطأ يطيل زمن الجرسين فوقك، أو مجموعة ختامية بالجرسين معًا بعد الأرجوحة. ويدور المتقدمون بينها وبين البرس العسكري بالذراعين للحمل والدفع بدفعة الساقين للسرعة.",
        programming: "احسب كل دفعة تكرارًا وامنح كل ذراع ستة إلى عشرة في المجموعة، في ثلاث أو أربع مجموعات؛ والمجموعة التي تنتهي على عدد غير متساوٍ تكون قد كسرت قاعدة الدليل. راحة تسعين ثانية إلى دقيقتين — فالأرجوحة أكثف مما تبدو لأن ذراعًا تعمل دائمًا. وتلائم أكثر أن تكون البرس الرئيس في يوم كتف أو يوم دفع حين الهدف قوة دفع مدعومة بالجذع، أو برس تضخم بتكرارات أعلى وجرسين أخف حيث يقوم الشد الدائم بالعمل. وفي كتلة القوة هي البرس الصارم؛ وفي كتلة اللياقة تقترن بالأرجحات أو المشي بالأثقال.",
        safety: "جرسان فوق الرأس يعني شيئين يجب مراقبتهما: أخلِ المساحة فوقك وحولك قبل أول رفع، ولا تحاول أبدًا إمساك جرس فقدته — ابتعد ودعه يهبط. والجرس المنتظر عند الكتف ثقل مضاد على الساعد، فأبقِ الرسغ مستقيمًا والمرفق قريبًا؛ فانزلاقه هو أشيع سبب يجهد هذا البرس كتفًا. وأنهِ المجموعة حين يبدأ أسفل الظهر بالتقوّس تحت الحمل غير المتوازن — فتلك نصيحة الدليل في إبقاء العمود الفقري محايدًا تؤدي وظيفتها.",
      },
    },
    faq: {
      en: [
        { q: "How do I count repetitions in the seesaw press?", a: "One press equals one repetition, counted per arm. If a set calls for eight, each bell travels overhead eight times; the library insists on matching the two sides." },
        { q: "Is the see-saw press the same as the alternating kettlebell press?", a: "Close cousins. Both clean two bells and press one while the other waits at the shoulder; the see-saw page's distinguishing instruction is the word immediately — the second press begins as the first bell descends, with no pause in between." },
        { q: "Can I do the see-saw seated on the floor?", a: "The library stages it from a two-bell hold at the shoulders without fixing the stance, and standing is the common practice because the hips help absorb the counterweight. The floor version on the seated press page is the stricter single-bell option." },
      ],
      ar: [
        { q: "كيف أحسب التكرارات في برس الأرجوحة؟", a: "الدفعة الواحدة تكرار واحد، يُحسب لكل ذراع. وإن طلبت المجموعة ثمانية فكل جرس يصعد فوق الرأس ثماني مرات؛ والدليل يشدد على تكافؤ الجانبين." },
        { q: "هل برس الأرجوحة هو نفسه برس الكيتل بالتبادل؟", a: "قريبان. كلاهما يرفع جرسين ويدفع أحدهما بينما ينتظر الآخر عند الكتف؛ وتميز صفحة الأرجوحة كلمة «فورًا» — تبدأ الدفعة الثانية والجرس الأول نازل دون توقف بينهما." },
        { q: "هل أستطيع أداء الأرجوحة جالسًا على الأرض؟", a: "يبدأها الدليل من جرسين عند الكتفين دون تثبيت الوقفة، والوقوف هو الشائع لأن الوركين يساعدان في امتصاص الثقل المضاد. ونسخة الأرض في صفحة البرس جالسًا هي الخيار الأصرم بجرس واحد." },
      ],
    },
    links: [
      { hrefEn: "/exercises/kettlebell-seated-press", hrefAr: "/ar/exercises/kettlebell-seated-press", labelEn: "Kettlebell seated press — the strict one-bell floor version", labelAr: "برس الكيتل جالسًا — النسخة الصارمة بجرس واحد على الأرض" },
      { hrefEn: "/exercises/alternating-kettlebell-press", hrefAr: "/ar/exercises/alternating-kettlebell-press", labelEn: "Alternating kettlebell press — the close cousin", labelAr: "برس الكيتل بالتبادل — القريب المباشر" },
      { hrefEn: "/programs/gym-ppl-intermediate", hrefAr: "/ar/programs/gym-ppl-intermediate", labelEn: "Intermediate push-pull-legs program", labelAr: "برنامج الدفع والسحب والأرجل للمتوسطين" },
    ],
  },

  "shoulder-circles": {
    intro: {
      en: "It is the first thing many coaches teach and the last thing most lifters do properly: a slow roll of the shoulders through four stops — forward, up, back, and down — with the arms hanging loose at the sides or resting in the lap. The library keeps its instructions to those four words plus two permissions: reverse the direction whenever you like, and roll one shoulder at a time or both together. Nothing is lifted and nothing is held; the shoulder blades are simply taken around their full path a few times so the joints that press, pull, and carry are awake before any of that begins.",
      ar: "أول ما يعلمه كثير من المدربين وآخر ما يتقنه معظم الرافعين: لفّ بطيء للكتفين عبر أربع محطات — الأمام، ثم الأعلى، ثم الخلف، ثم الأسفل — والذراعان متدليتان بارتياح إلى الجانبين أو مستريحتان على الفخذين. تكتفي تعليمات الدليل بهذه الكلمات الأربع مع إذنين: اعكس الاتجاه متى شئت، ولفّ كتفًا واحدًا في المرة أو الكتفين معًا. لا شيء يُرفع ولا شيء يُثبت؛ تُدار لوحا الكتف ببساطة في مسارهما الكامل بضع مرات كي تستيقظ المفاصل التي ستدفع وتجذب وتحمل قبل أن يبدأ أي من ذلك.",
    },
    sections: {
      en: {
        muscles: "The shoulders carry the primary billing and the trapezius — the library's secondary — is the muscle you will feel most. The lower and middle fibres of the traps squeeze the blades together on the back stop, the upper fibres lift them toward the ears on the up stop, and the serratus and rotator cuff steer the head of the joint through each quarter-turn. Because the arms hang dead, the movement comes almost entirely from the shoulder girdle rather than from the arm — which is the point: the small muscles that stabilise every press get a tour of their range before they have to carry weight.",
        mistakes: [
          { error: "Making tiny, fast twitches instead of full circles.", fix: "Slow the roll to about one circle per four counts and make it big: up to the ears, back until the blades meet, down until they slide away from the ears. A small twitch warms nothing." },
          { error: "Skipping the back stop.", fix: "Most people roll up and forward and call it a circle; exaggerate the backward half — squeezing the blades together is the part that counteracts a day of reaching forward." },
          { error: "Swinging the arms to create the motion.", fix: "Let the arms hang loose or rest in the lap, as the library sets up; if the hands are moving, the shoulders are not doing the work." },
          { error: "Tensing the neck and holding the breath.", fix: "Keep the neck long and breathe steadily through each direction — a braced torso and a quiet neck let the blades travel their full path instead of being cut short by tension." },
        ],
        alternatives: "The mobility family around it scales by size. Arm circles take the same idea to the whole arm — straight arms out to the sides tracing circles about a foot across, as that page describes; elbow circles sit between the two, with the hands on the shoulders and the elbows drawing the ring. For a loaded version of the back stop, the band pull-apart and the face pull squeeze the blades against resistance. Anyone who cannot stand can run every one of them seated; the library allows it for this exercise and it holds for the rest.",
        progression: "A mobility drill progresses by control, not load. Begin with both shoulders together, slowly, for five circles each way, and check that the four stops are distinct rather than blurred. From there: one shoulder at a time to find a side that lags, a one-second pause at each stop to teach the path, or a slower count — one circle per eight counts — that exposes every hitch. The loaded rungs are the barbell shrug for the up-and-down part and the face pull for the back-and-down part; the circles themselves stay in the warm-up for life.",
        programming: "Five to ten circles per direction, one or two rounds, is a typical dose. Put it at the very top of the warm-up — before any raising, pressing, or pulling — and again in the cooldown if the shoulders feel heavy. Seated at a desk it works as an any-time reset, and because it is unloaded it can be done daily at no cost. Breathing: exhale on the way back, inhale on the way forward, or simply breathe evenly and let the rhythm follow.",
        safety: "The neck is the structure to protect: keep it long rather than letting the shoulders creep up to meet it, and stop any circle that produces a pinch rather than a stretch. A circle that clicks or catches sharply is a circle that is too large — shrink the range and rebuild it slowly rather than pushing through. Anyone with a recent shoulder injury should get clearance from a clinician before taking the joint through its full path.",
      },
      ar: {
        muscles: "الكتفان هما الأساس، والعضلة شبه المنحرفة — مساعدة الدليل — هي التي ستشعر بها أكثر من غيرها. فأليافها السفلية والوسطى تضمان اللوحين معًا عند محطة الخلف، وأليافها العليا ترفعانهما نحو الأذنين عند محطة الأعلى، والعضلة المنشارية والكفة المدورة توجّهان رأس المفصل في كل ربع دورة. ولأن الذراعين معلقتان بلا حركة، تأتي الحركة من حزام الكتف وحده لا من الذراع — وهذا هو المقصود: فالعضلات الصغيرة التي تثبت كل دفعة تجول في مداها قبل أن تضطر إلى حمل وزن.",
        mistakes: [
          { error: "حركات صغيرة سريعة بدل دوائر كاملة.", fix: "أبطئ اللفّ إلى دائرة واحدة كل أربع عدّات واجعلها كبيرة: إلى الأذنين، وإلى الخلف حتى يلتقي اللوحان، وإلى الأسفل حتى يبتعدا عن الأذنين. فالحركة الصغيرة لا تُحمي شيئًا." },
          { error: "إسقاط محطة الخلف.", fix: "أكثر الناس يلفّون إلى الأعلى وإلى الأمام ويسمّون ذلك دائرة؛ فبالغ في النصف الخلفي — فضمّ اللوحين معًا هو الجزء الذي يعاكس يومًا كاملًا من الانحناء إلى الأمام." },
          { error: "تأرجح الذراعين لتوليد الحركة.", fix: "دع الذراعين معلقتين بارتياح أو على الفخذين كما يضع الدليل؛ فإن كانت اليدان تتحركان فالكتفان لا تعملان." },
          { error: "توتر الرقبة وحبس النفس.", fix: "أبقِ الرقبة ممتدة وتنفس بانتظام في كل اتجاه — فالجذع المشدود والرقبة الهادئة يتيحان للوحين قطع مسارهما كاملًا بدل أن يقصّره التوتر." },
        ],
        alternatives: "تتدرج عائلة الحركة حول هذا التمرين بالحجم. دوائر الذراعين تنقل الفكرة إلى الذراع كاملة — ذراعان مستقيمتان إلى الجانبين ترسمان دوائر قطرها نحو قدم كما تصف صفحته — ودوائر المرفقين تجلس بينهما واليدان على الكتفين والمرفقان يرسمان الحلقة. وللنسخة المثقلة من محطة الخلف يضغط فتح المطاط للجانبين وسحب الوجه اللوحين بمقاومة. ومن لا يستطيع الوقوف يؤديها كلها جالسًا؛ فقد أجاز الدليل الجلوس في هذا التمرين وهو جائز في البقية.",
        progression: "يتقدم تمرين المرونة بالتحكم لا بالحمل. ابدأ بالكتفين معًا ببطء خمس دوائر في كل اتجاه، وتأكد أن المحطات الأربع منفصلة لا متداخلة. ومن هناك: كتف واحد في المرة لاكتشاف الجانب المتأخر، أو توقف ثانية عند كل محطة لتعليم المسار، أو عدّ أبطأ — دائرة كل ثماني عدّات — يكشف كل تعثر. والدرجات المثقلة هي هزّ الكتفين بالبار لجزء الأعلى والأسفل، وسحب الوجه لجزء الخلف والأسفل؛ أما الدوائر فتبقى في الإحماء مدى الحياة.",
        programming: "خمس إلى عشر دوائر في كل اتجاه، في جولة أو جولتين، جرعة معتادة. ضعها في مقدمة الإحماء — قبل أي رفع أو دفع أو سحب — وكررها في التهدئة إن شعرت الكتفان بالثقل. وجالسًا على مكتب تعمل تصحيحًا في أي وقت، ولأنها بلا حمل يمكن أداؤها يوميًا بلا كلفة. والتنفس: ازفر في الطريق إلى الخلف، واستنشق في الطريق إلى الأمام، أو تنفس بانتظام ودع الإيقاع يتبع.",
        safety: "الرقبة هي البنية التي يجب حمايتها: أبقها ممتدة بدل أن تزحف الكتفان صعودًا لتلتقيها، وأوقف أي دائرة تُحدث قرصة بدل التمدد. والدائرة التي تُطلق طقطقة أو تعلق بشكل حاد دائرة أكبر من اللازم — فصغّر المدى وأعد بناءه ببطء بدل أن تشق طريقك بالقوة. ومن أصيب كتفه حديثًا عليه أن يحصل على موافقة مختص قبل أن يدير المفصل في مساره الكامل.",
      },
    },
    faq: {
      en: [
        { q: "Should I do shoulder circles before or after lifting?", a: "Before — the drill wakes the joint up, and that is what a warm-up is for. A second round in the cooldown is fine when the shoulders feel heavy from pressing." },
        { q: "One shoulder at a time or both together?", a: "Either, as the library allows. Both together is the quicker warm-up; one at a time exposes a side that lags and lets you give it extra circles." },
        { q: "How many circles should I do?", a: "A common starting dose is five to ten in each direction, done slowly enough that the four stops — forward, up, back, down — are each distinct. Add a round if the shoulders still feel stiff afterwards." },
        { q: "Are shoulder circles the same as arm circles?", a: "No. Here the arms hang loose and the shoulder blades do the moving; arm circles extend the arms straight out to the sides and trace circles with the whole arm, which also loads the shoulders' endurance." },
      ],
      ar: [
        { q: "هل أؤدي دوائر الكتفين قبل رفع الأثقال أم بعده؟", a: "قبل — فالتمرين يوقظ المفصل، وهذا هو الغرض من الإحماء. وجولة ثانية في التهدئة لا بأس بها إذا شعرت الكتفان بثقل من الضغط." },
        { q: "كتف واحد في المرة أم الكتفان معًا؟", a: "أيهما شئت كما يجيز الدليل. الكتفان معًا إحماء أسرع؛ وواحد في المرة يكشف الجانب المتأخر ويتيح لك منحه دوائر إضافية." },
        { q: "كم دائرة أؤدي؟", a: "جرعة البداية الشائعة خمس إلى عشر دوائر في كل اتجاه، ببطء يجعل المحطات الأربع — الأمام والأعلى والخلف والأسفل — منفصلة كل منها. وأضف جولة إن بقيت الكتفان متيبسة بعدها." },
        { q: "هل دوائر الكتفين هي دوائر الذراعين؟", a: "لا. هنا تتدلى الذراعان ولوحا الكتف هما من يتحرك؛ ودوائر الذراعين تمد الذراعين مستقيمتين إلى الجانبين وترسمان الدوائر بالذراع كاملة، فتدرّب أيضًا تحمّل الكتفين." },
      ],
    },
    links: [
      { hrefEn: "/exercises/arm-circles", hrefAr: "/ar/exercises/arm-circles", labelEn: "Arm circles — the whole-arm version", labelAr: "دوائر الذراعين — نسخة الذراع الكاملة" },
      { hrefEn: "/exercises/elbow-circles", hrefAr: "/ar/exercises/elbow-circles", labelEn: "Elbow circles — the middle size", labelAr: "دوائر المرفقين — الحجم الأوسط" },
      { hrefEn: "/blog/warm-up-before-lifting-5min-routine", hrefAr: "/ar/blog/best-dynamic-stretching-exercises-athletes-injury-prevention", labelEn: "The five-minute warm-up routine", labelAr: "الإطالات الديناميكية للرياضيين" },
    ],
  },
  "shoulder-raise": {
    intro: {
      en: "One sentence in the library describes it: let the arms hang at the sides, lift the shoulders up toward the ears, then bring them back down. That is the whole movement, and the whole point — the raise is a shrug with no bar, so nothing distracts from the two things a shrug is actually for: lifting the shoulder blades as high as they will travel and lowering them again without dropping them. The library pairs the shoulders with the lats as its secondary, a billing that makes sense once you notice that the lowering half is where the back muscles pull the blades back down. Beginner level, no equipment, and useful at a desk, in a warm-up, or at the end of a long day.",
      ar: "جملة واحدة في الدليل تصفه: رخّ الذراعين إلى الجانبين، وارفع الكتفين نحو الأذنين، ثم أعدهما إلى الأسفل. هذه هي الحركة كلها، وهي المقصود كله — فالرفع هزّ للكتفين بلا بار، فلا يشتت انتباهك شيء عن الغرضين الحقيقيين للهزّ: رفع لوحي الكتف إلى أقصى ارتفاع لهما، ثم إنزالهما من جديد دون إسقاطهما. ويقرن الدليل الكتفين بعضلة أوسع الظهر مساعدة، وهو تصنيف منطقي حين تلاحظ أن نصف النزول هو حيث تسحب عضلات الظهر اللوحين إلى الأسفل من جديد. مستوى مبتدئ، بلا عتاد، ومفيد على المكتب وفي الإحماء وفي نهاية يوم طويل.",
    },
    sections: {
      en: {
        muscles: "The shoulders carry the primary billing, and in a shrug the work falls mostly on the upper trapezius — the muscle that caps the shoulder and pulls the outer end of the shoulder blade upward toward the ear. The lats, the listed secondary, are the counterweight: they connect the arm to the lower back and draw the shoulder girdle down when they tighten, so the descent becomes a controlled lowering rather than a collapse. Between the two, the levator scapula at the side of the neck assists the lift, which is why the neck must stay long and relaxed instead of helping. With the arms loose at the sides, nothing in the arms is working — the exercise is pure shoulder-girdle movement.",
        mistakes: [
          { error: "Bouncing up and down with no pause at the top.", fix: "Lift to the ears, stay there for a full second, then lower — the pause is what separates a raise from a shiver, and it is where the muscle does its work." },
          { error: "Bending the elbows or lifting the arms to help.", fix: "The library's setup has the arms relaxed at the sides; if the hands rise, the shoulders have stopped doing the lifting." },
          { error: "Letting the shoulders drop on the way down.", fix: "Lower as slowly as you lifted; the lats listed as the secondary work on the descent, and a dropped shoulder gives that half of the movement away." },
          { error: "Tilting the head toward the lifting shoulder to fake height.", fix: "Keep the neck long and the head level — tilting the head toward the shoulder shortens the distance instead of raising the shoulder, and strains the neck in the process." },
        ],
        alternatives: "The shrug family scales by load. The barbell shrug and the dumbbell shrug put weight in the hands; the farmer's walk turns the hold into a long isometric shrug while you walk; the cable shrug keeps tension on the descent. For a different bodyweight drill for the same shoulder girdle, shoulder circles take the blades around their full path instead of straight up and down, and the face pull trains the opposite, backward movement. Those who sit all day can run the raise with no equipment at any hour.",
        progression: "Strictness first: ten slow raises with a one-second pause at the top and a controlled descent, with the neck quiet, is the standard. Progress by extending the pause to two or three seconds, by slowing the descent to a three-count, or by lifting one shoulder at a time to find and fix a weaker side. The loaded rungs come next — a light pair of dumbbells in the hands, then the barbell shrug — and the carry rung is the farmer's walk, where the shrug has to be held for the length of the walk instead of a count.",
        programming: "Ten to fifteen slow raises per set, one to three sets, is a common dose. In a warm-up it sits before pressing or pulling, after the shoulder circles; in a strength session it is a short primer for heavier shrugs. At a desk, a set of ten every hour or two keeps the upper back from settling into a slump. Breathe in on the lift and out on the lowering — or simply breathe steadily — and finish each set with the shoulders deliberately down and back.",
        safety: "The neck is the watch item. Keep it long and the head level throughout; a shoulder raise should never involve the head dropping or turning, and any tingling down the arms is a signal to stop and check the position. Those with a current neck complaint should get a clinician's view before taking the shoulders to the ears repeatedly.",
      },
      ar: {
        muscles: "الكتفان هما الأساس في القائمة، وفي الهزّ يقع العمل غالبًا على العضلة شبه المنحرفة العليا، وهي العضلة التي تتوج الكتف وتسحب الطرف الخارجي للوح الكتف صعودًا نحو الأذن. وعضلة أوسع الظهر، المساعدة المذكورة، هي الثقل المضاد: فهي تصل الذراع بأسفل الظهر وتسحب حزام الكتف إلى الأسفل حين تشتد، فيكون النزول إنزالًا مضبوطًا لا انهدامًا. وبين الاثنتين تساعد العضلة الرافعة للوح الكتف عند جانب الرقبة في الرفع، ولهذا يجب أن تبقى الرقبة ممتدة مسترخية بدل أن تساعد. والذراعان معلقتان بارتياح، فلا شيء فيهما يعمل — الحركة كلها لحزام الكتف.",
        mistakes: [
          { error: "الارتداد صعودًا وهبوطًا بلا توقف في الأعلى.", fix: "ارفع إلى الأذنين، واثبت هناك ثانية كاملة، ثم أنزل — فالتوقف هو ما يفرق بين رفع وارتعاش، وهو حيث تؤدي العضلة عملها." },
          { error: "ثني المرفقين أو رفع الذراعين للمساعدة.", fix: "وضع الدليل يترك الذراعين مسترخيتين إلى الجانبين؛ فإن ارتفعت اليدان توقف الكتفان عن الرفع." },
          { error: "إسقاط الكتفين في طريق النزول.", fix: "أنزل بالبطء نفسه الذي رفعت به؛ فالعضلة أوسع الظهر المساعدة تعمل في النزول، والكتف المُسقط يضيع نصف الحركة." },
          { error: "إمالة الرقبة نحو الكتف لتزييف الارتفاع.", fix: "أبقِ الرقبة ممتدة والرأس مستويًا — فإمالة الرأس نحو الكتف تقصّر المسافة بدل أن ترفع الكتف، وتجهد الرقبة في السبيل." },
        ],
        alternatives: "تتدرج عائلة الهزّ بالحمل. هزّ الكتفين بالبار وبالدمبل يضعان وزنًا في اليدين، ومشيّة المزارع تحول التثبيت إلى هزّ ثابت طويل وأنت تمشي، وهزّ الكتف بالكيبل يحفظ الشد في النزول. ولتدريب مختلف بالوزن نفسه لحزام الكتف تأخذ دوائر الكتفين اللوحين في مسارهما الكامل بدل الأعلى والأسفل فقط، ويدرب سحب الوجه الحركة المضادة إلى الخلف. ومن يجلس ساعات طويلة يؤدي الرفع بلا عتاد في أي ساعة.",
        progression: "الصرامة أولًا: عشر رفعات بطيئة بتوقف ثانية في الأعلى ونزول مضبوط والرقبة هادئة هي المعيار. تقدم بإطالة التوقف إلى ثانيتين أو ثلاث، أو بإبطاء النزول إلى ثلاث عدّات، أو برفع كتف واحد في المرة لاكتشاف الجانب الأضعف وإصلاحه. ثم تأتي الدرجات المثقلة — دمبلان خفيفان في اليدين، ثم هزّ الكتفين بالبار — ودرجة الحمل هي مشيّة المزارع حيث يجب إبقاء الهزّ طول المشي لا طول عدّة.",
        programming: "عشر إلى خمس عشرة رفعات بطيئة في المجموعة، في مجموعة إلى ثلاث، جرعة شائعة. وفي الإحماء يجلس قبل الدفع أو السحب وبعد دوائر الكتفين؛ وفي جلسة القوة تمهيد قصير لهزّ أثقل. وعلى المكتب تحفظ مجموعة من عشر رفعات كل ساعة أو ساعتين أعلى الظهر من الاستقرار في الانحناء. واستنشق في الرفع وازفر في الإنزال — أو تنفس بانتظام — وأنهِ كل مجموعة والكتفان نازلان إلى الخلف بتعمد.",
        safety: "الرقبة هي بند المراقبة. أبقها ممتدة والرأس مستويًا من البداية إلى النهاية؛ فرفع الكتفين لا ينبغي أن يشمل إسقاط الرأس أو تدويره، وأي تنميل في الذراعين إشارة للتوقف وفحص الوضع. ومن لديه شكوى رقبة قائمة عليه أن يستشير مختصًا قبل أن يرفع كتفيه إلى الأذنين مرات متكررة.",
      },
    },
    faq: {
      en: [
        { q: "Is the shoulder raise just a shrug without weights?", a: "Yes in shape — the shoulder blades travel up toward the ears and back down — but with no load it is best used as a warm-up and a posture drill rather than a muscle-builder. For size, add weight with the barbell or dumbbell shrug." },
        { q: "Why are the lats listed for a shoulder exercise?", a: "Because they are the lowering half. The lats draw the shoulder girdle down from the ears, which is why the descent should be controlled — the back muscles are working even while the shoulders are going down." },
        { q: "Can I hold the top position?", a: "Yes — a one- to three-second hold at the top is the standard progression, and many coaches teach it from the start so the raise does not turn into a quick bounce." },
      ],
      ar: [
        { q: "هل رفع الكتف مجرد هزّ بلا أوزان؟", a: "نعم في الشكل — يصعد لوحا الكتف نحو الأذنين وينزلان — لكن بلا حمل يُستخدم أفضل ما يستخدم إحماءً وتمرينًا للوضعية لا بنّاءً للعضلة. وللحجم أضف وزنًا بهزّ البار أو الدمبل." },
        { q: "لماذا تذكر عضلة أوسع الظهر في تمرين للكتف؟", a: "لأنها نصف النزول. تسحب العضلة حزام الكتف من الأذنين إلى الأسفل، ولهذا ينبغي أن يكون النزول مضبوطًا — فعضلات الظهر تعمل والكتفان تهبطان." },
        { q: "هل أستطيع التثبيت في الأعلى؟", a: "نعم — تثبيت ثانية إلى ثلاث في الأعلى هو التقدم المعياري، وكثير من المدربين يعلمونه من البداية كي لا يتحول الرفع إلى ارتداد سريع." },
        { q: "هل ينفع رفع الكتف لمن يجلس ساعات طويلة؟", a: "نعم، وهو أحد أفضل استخداماته: فمجموعة قصيرة كل ساعة تذكّر أعلى الظهر بموضعه، وتعلم صاحبها الفرق بين الكتف المرفوع بوعي والكتف المرتفع بالتوتر — فرق يلاحظه الجسم قبل أن يلاحظه العقل. وأضف مجموعة بطيئة في نهاية يوم الذراع لتفريغ ما تركته تمارين السحب في أعلى الكتف." },
      ],
    },
    links: [
      { hrefEn: "/exercises/barbell-shrug", hrefAr: "/ar/exercises/barbell-shrug", labelEn: "Barbell shrug — the loaded version", labelAr: "هزّ الكتفين بالبار — النسخة المثقلة" },
      { hrefEn: "/exercises/shoulder-circles", hrefAr: "/ar/exercises/shoulder-circles", labelEn: "Shoulder circles — the blades' full path", labelAr: "دوائر الكتفين — مسار اللوحين الكامل" },
      { hrefEn: "/programs/gym-beginner-fullbody", hrefAr: "/ar/programs/gym-beginner-fullbody", labelEn: "Gym beginner full-body program", labelAr: "برنامج الجسم الكامل للمبتدئين بالصالة" },
    ],
  },

  "shoulder-stretch": {
    intro: {
      en: "A single line in the library holds the whole exercise: reach the left arm across the body and keep it straight. Everything else on this page is the coaching that has grown around that line — where the free hand goes, how long to stay, and what the shoulder being stretched should be doing while its arm travels across the chest. The stretch lands on the back of the shoulder, the part that pressing and desk-sitting rarely reach, and it needs no equipment, no floor, and no flexibility to start. Switching arms is the only other instruction the movement will ever ask of you.",
      ar: "سطر واحد في الدليل يحمل التمرين كله: مدّ ذراعك اليسرى عبر جسمك وحافظ عليها مستقيمة. كل ما في هذه الصفحة بعد ذلك هو التدريب الذي نما حول ذلك السطر — أين تضع اليد الحرة، وكم تبقى، وماذا يفعل الكتف المتمدد بينما تنتقل ذراعه عبر الصدر. يحط التمدد على مؤخرة الكتف، وهي المنطقة التي يقل ما يصلها الضغط والجلوس إلى المكتب، ولا يحتاج عتادًا ولا أرضية ولا مرونة سابقة للبدء. وتبديل الذراعين هو التعليم الآخر الوحيد الذي يطلبه منك التمرين.",
    },
    sections: {
      en: {
        muscles: "The library bills the shoulders alone, and the part of the shoulder doing the lengthening here is its back half: the posterior deltoid and the muscles and capsule behind the joint, which tighten when the arm is carried across the chest. The stretching arm stays straight, so the biceps is not involved and the pull cannot be faked by bending the elbow. On the other side, the hand that draws the arm inward works only lightly, and the shoulder blade of the stretched arm is held steady by the muscles around it — if it travels forward with the arm, the stretch leaks out of the shoulder and into the blade.",
        mistakes: [
          { error: "Pulling on the hand or the wrist.", fix: "Place the free hand above the elbow, on the upper arm, and draw it gently toward the chest — pulling the forearm bends the elbow and removes the stretch from the shoulder." },
          { error: "Letting the stretched shoulder ride up toward the ear.", fix: "Keep that shoulder down and away from the ear as the arm crosses; a lifted shoulder is a guarded one, and guarding is the opposite of stretching." },
          { error: "Twisting the torso toward the stretching arm to reach further.", fix: "Hips and shoulders stay square to the front; the arm comes across the body, not the body around the arm — rotating the trunk only pretends to add range." },
          { error: "Bouncing the arm in and out of the position.", fix: "Hold still. A stretch across the back of the shoulder responds to time, not to rhythm — bounce and the muscle tightens to protect itself." },
        ],
        alternatives: "Several library pages open the same corner from other angles. The tricep side stretch carries the arm higher, over the opposite shoulder, so the pull runs along the back of the arm; the round-the-world shoulder stretch uses a broomstick to travel the arms from behind the hips to behind the head; the face pull loads the same back-of-shoulder muscles instead of stretching them. A light band held in the free hand and looped around the stretching arm gives people with a limited reach a handle to pull with.",
        progression: "Depth here is modest on purpose. Begin with the arm at chest height and a hold of twenty to thirty seconds, breathing evenly; progress by moving the arm a few centimetres higher across the chest — not past the opposite shoulder, which hands the stretch to the triceps — or by holding longer, up to about forty-five seconds. People who cannot reach across comfortably can loop a towel around the upper arm and pull the ends with the free hand, which shortens the distance the hand has to travel. The stretch does not need to get harder; it needs to get easier, which is what regular practice delivers.",
        programming: "Hold twenty to thirty seconds per side — a common prescription, since the library's line sets no time — and repeat two or three times on each arm. Before pressing, use shorter holds of ten to fifteen seconds so the shoulder is warm rather than sleepy; after training, the longer holds belong in the cooldown. It also fits into the workday as a one-minute reset between tasks. Always match the two sides in time, and let the tighter side set the depth for both.",
        safety: "Gentleness is the whole safety note. Pull with the free hand only until a stretch is felt — never to the point of a sharp pinch at the front or the top of the shoulder, which means the arm is too high or the pull too strong. Keep the elbow of the stretching arm soft rather than locked hard, and stop if the fingers tingle. Anyone recovering from a shoulder injury should clear this movement with a clinician before pulling across the body.",
      },
      ar: {
        muscles: "يصنف الدليل الكتفين وحدهما، والجزء الذي يتمدد من الكتف هنا هو نصفه الخلفي: الدالية الخلفية والعضلات والمحفظة خلف المفصل، وهي التي تشتد حين تُنقل الذراع عبر الصدر. وذراع التمدد تبقى مستقيمة، فلا تدخل للعضلة ذات الرأسين ولا يمكن تزييف الشد بثني المرفق. وعلى الجانب الآخر تعمل اليد التي تجذب الذراع إلى الداخل عملًا خفيفًا، ويُمسك لوح كتف الذراع المتمدة ثابتًا بالعضلات المحيطة به — فإن تحرك مع الذراع تسرّب التمدد من الكتف إلى اللوح.",
        mistakes: [
          { error: "السحب على اليد أو الرسغ.", fix: "ضع اليد الحرة فوق المرفق على أعلى الذراع واجذبها بلطف نحو الصدر — فسحب الساعد يثني المرفق ويخرج التمدد من الكتف." },
          { error: "ترك الكتف المتمدد يصعد نحو الأذن.", fix: "أبقِ ذلك الكتف نازلًا بعيدًا عن الأذن والذراع تعبر؛ فالكتف المرفوع كتف متحفظ، والتحفظ نقيض التمدد." },
          { error: "لف الجذع نحو الذراع للوصول إلى أبعد.", fix: "الوركان والكتفان مواجهان للأمام؛ الذراع هي التي تأتي عبر الجسم لا الجسم حول الذراع — ودوران الجذع لا يزيد المدى إلا في الظاهر." },
          { error: "ارتداد الذراع داخل الوضع وخارجه.", fix: "اثبت. فالتمدد عبر مؤخرة الكتف يستجيب للزمن لا للإيقاع — وارتد فتشدد العضلة لتحمي نفسها." },
        ],
        alternatives: "عدة صفحات في الدليل تفتح الزاوية نفسها من اتجاهات أخرى. إطالة الترايسبس الجانبية تحمل الذراع أعلى، فوق الكتف المقابل، فيجري الشد على طول مؤخرة الذراع؛ وإطالة الكتف الدائرية تستعمل عصا لتنقل الذراعين من خلف الوركين إلى خلف الرأس؛ وسحب الوجه يحمل عضلات مؤخرة الكتف نفسها بدل تمديدها. ومطاط خفيف في اليد الحرة يلتف حول الذراع المتمدة يمنح من يحدّ مده مقبضًا يجذب منه.",
        progression: "العمق هنا معتدل عن قصد. ابدأ والذراع عند ارتفاع الصدر وتثبيت عشرين إلى ثلاثين ثانية والتنفس منتظم؛ وتقدم بتحريك الذراع بضعة سنتيمترات أعلى عبر الصدر — لا تتجاوز الكتف المقابل فتنتقل الإطالة إلى الترايسبس — أو بإطالة التثبيت إلى نحو خمس وأربعين ثانية. ومن لا يستطيع الوصول عبر الجسم بارتياح يلتف منشفة حول أعلى الذراع ويسحب طرفيها باليد الحرة، فيقصر المسافة التي تقطعها اليد. لا يحتاج التمدد أن يصعب؛ يحتاج أن يسهل، وهذا ما يمنحه التدريب المنتظم.",
        programming: "ثبت عشرين إلى ثلاثين ثانية لكل جانب — وصفة شائعة لأن سطر الدليل لا يحدد زمنًا — وكرر مرتين أو ثلاثًا لكل ذراع. وقبل الضغط استعمل تثبيتات أقصر من عشر إلى خمس عشرة ثانية كي يكون الكتف دافئًا لا ناعسًا؛ وبعد التدريب تنتمي التثبيتات الأطول إلى التهدئة. ويلائم أيضًا يوم العمل تصحيحًا لدقيقة بين المهام. وطابق الجانبين في الزمن دائمًا، ودع الجانب الأكثر تيبسًا يحدد العمق لكليهما.",
        safety: "اللطف هو ملاحظة السلامة كلها. اسحب باليد الحرة حتى تشعر بالتمدد فقط — لا إلى حد قرصة حادة في مقدمة الكتف أو أعلاه، فتلك تعني أن الذراع أعلى من اللازم أو السحب أقوى منه. وأبقِ مرفق الذراع المتمدة لينًا لا مقفولًا بقوة، وتوقف إذا تنميلت الأصابع. ومن يتعافى من إصابة كتف عليه أن يستأذن مختصًا قبل الجذب عبر الجسم.",
      },
    },
    faq: {
      en: [
        { q: "Where should I feel the shoulder stretch?", a: "Across the back of the shoulder — the rear deltoid and the tissues behind the joint — on the side of the arm that crosses the chest. A pull in the front of the shoulder or the neck means the arm is too high or the shoulder is being lifted." },
        { q: "Do I use the other hand to pull?", a: "Most coaches add it: the free hand rests above the elbow and draws the arm gently toward the chest. The library's instruction is simply to hold the arm straight across the body, so the pull is optional and should always be light." },
        { q: "How is this different from the tricep side stretch?", a: "Height. Here the arm crosses at chest level and the stretch lands on the back of the shoulder; in the tricep version the arm goes over the opposite shoulder so the pull runs into the back of the upper arm." },
      ],
      ar: [
        { q: "أين أشعر بإطالة الكتف؟", a: "عبر مؤخرة الكتف — الدالية الخلفية والأنسجة خلف المفصل — في جانب الذراع التي تعبر الصدر. والشد في مقدمة الكتف أو الرقبة يعني أن الذراع أعلى من اللازم أو أن الكتف يُرفع." },
        { q: "هل أستعمل اليد الأخرى في السحب؟", a: "يضيفها أكثر المدربين: تستريح اليد الحرة فوق المرفق وتجذب الذراع بلطف نحو الصدر. وتعليم الدليل هو ببساطة إبقاء الذراع مستقيمة عبر الجسم، فالسحب اختياري ويجب أن يكون خفيفًا دائمًا." },
        { q: "ما الفرق بينها وبين إطالة الترايسبس الجانبية؟", a: "الارتفاع. هنا تعبر الذراع عند مستوى الصدر ويحط التمدد على مؤخرة الكتف؛ وفي نسخة الترايسبس تذهب الذراع فوق الكتف المقابل فيجري الشد إلى مؤخرة أعلى الذراع." },
        { q: "كم مرة في الأسبوع أؤديها؟", a: "بقدر ما تحتاج، فهي بلا حمل ولا تُتعب العضلة؛ والمعتاد أداؤها في أيام الضغط قبل التمرين وبعده، وفي أي يوم يشعر فيه الكتف بالتيبس. والانتظام أهم من الطول — تثبيتان قصيران يوميًا أفضل من ساعة واحدة في الأسبوع." },
      ],
    },
    links: [
      { hrefEn: "/exercises/tricep-side-stretch", hrefAr: "/ar/exercises/tricep-side-stretch", labelEn: "Tricep side stretch — the higher cross-body reach", labelAr: "إطالة الترايسبس الجانبية — الوصول الأعلى عبر الجسم" },
      { hrefEn: "/exercises/round-the-world-shoulder-stretch", hrefAr: "/ar/exercises/round-the-world-shoulder-stretch", labelEn: "Round-the-world shoulder stretch — with a stick", labelAr: "إطالة الكتف الدائرية — بالعصا" },
      { hrefEn: "/blog/warm-up-before-lifting-5min-routine", hrefAr: "/ar/blog/best-dynamic-stretching-before-gym", labelEn: "The five-minute warm-up routine", labelAr: "الإحماء الديناميكي قبل الصالة" },
    ],
  },
};
