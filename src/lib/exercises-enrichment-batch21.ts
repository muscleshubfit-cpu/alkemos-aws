/**
 * EXERCISES-ENRICHMENT — BATCH 21 (P2-9 tail batch — SEO-GEO-CLOSURE-VERIFY
 * 2026-12-28, batches 17-24; the proven enrichment pattern on EXISTING thin
 * pages, zero new routes).
 *
 * Back + core mobility half #1: six beginner bodyweight drills
 * (cat-stretch · chair-lower-back-stretch · dynamic-back-stretch ·
 * middle-back-stretch · one-arm-against-wall · standing-pelvic-tilt).
 * Every fact quoted about each movement (the fifteen-second cat hold, the
 * ten-second chair side bend, the 5-10 straight-arm swings, the 10-15
 * second standing twist, the bent arm on the wall, the soft knees and the
 * forward-backward pelvis rock) comes from the exercise's own library row
 * in src/lib/exercises.ts (read through the thin-exercises.json extract);
 * hold times, reps and placement are standard coaching prescription stated
 * as practice guidance.
 */

import type { ExerciseEnrichment } from "@/lib/exercises-enrichment";

export const BATCH_21: Record<string, ExerciseEnrichment> = {
  "cat-stretch": {
    intro: {
      en: "The cat stretch is the simplest way to round the back on the floor, and the library's version is three lines long: kneel on all fours, pull the belly in, and round the spine, the lower back, the shoulders and the neck while the head drops — then stay there for fifteen seconds. What sets it apart from every other back page here is the direction. Most of the back family pulls, rows or hinges; this one simply curls upward into one long dome from tailbone to skull and lets the muscles along the spine lengthen under the body's own weight. The beginner grade is no courtesy — if you can get onto your hands and knees, you can do it.",
      ar: "إطالة القطة هي أبسط طريقة لتقويس الظهر على الأرض، وصفها في المكتبة ثلاثة أسطر: ارتكز على يديك وركبتيك، واسحب بطنك إلى الداخل، ثم قوّس العمود الفقري وأسفل الظهر والكتفين والرقبة مع إسقاط الرأس، واثبت خمس عشرة ثانية. ما يميزها عن بقية صفحات الظهر أنها لا تسحب شيئًا ولا ترفعه؛ الحركة كلها تقوّسٌ صاعدٌ يصنع قبة واحدة من العجز إلى الجمجمة، فتمتد العضلات المحيطة بالعمود الفقري تحت وزن الجسم نفسه. وتصنيفها للمبتدئين صادق: من استطاع الارتكاز على يديه وركبتيه قادر على أدائها.",
    },
    sections: {
      en: {
        muscles: "The library bills the lower back as primary with the mid back and traps as seconds, and the dome shape explains the cast. As the belly draws in and the spine rounds toward the ceiling, the erector muscles running up either side of the lumbar spine lengthen; the rounding then continues through the mid back, spreading the shoulder blades apart and stretching the rhomboids and mid-traps between them. Letting the head drop — the step most people skip — carries the curve into the neck and takes the upper traps along. Pulling the belly in is what drives the whole wave: without it the lower back stays flat and only the shoulders move.",
        mistakes: [
          { error: "Rounding only the shoulders while the lower back stays flat.", fix: "Start the curl at the tailbone — tuck it under and imagine the spine lifting one link at a time until the crown of the head is the last thing to drop; the row asks for spine, lower back, shoulders and neck, in that order." },
          { error: "Holding the head up and looking forward.", fix: "The library's step ends with letting the head drop; a raised head keeps the neck out of the stretch and the upper traps shortened, so let it hang and keep the gaze on the mat." },
          { error: "Shifting the hips back toward the heels.", fix: "Keep the knees under the hips and the hands under the shoulders — once the hips travel back the pose turns into child's pose, which is a different stretch with its own page." },
          { error: "Bouncing at the top of the round or forcing the range.", fix: "Fifteen seconds is the row's hold, and stillness is the method: exhale into the round, keep the shape, and let the next breath deepen it a little rather than muscling it." },
        ],
        alternatives: "Child's pose, on its own page, is the resting cousin — the hips sit on the heels and the arms reach forward, which rounds the back passively without any balancing. The standing pelvic tilt teaches the same tuck in an upright position for anyone who cannot kneel. Superman, the library's prone lift of chest and legs, is the exact opposite direction and the natural partner: round one way, extend the other. Seated at a desk, the same curl works with the hands on the thighs and the chin tucked.",
        progression: "The library's fifteen-second hold is the entry level, and one honest round is worth more than three forced ones. Build to two or three holds, then let the last hold stretch toward thirty seconds as the back gives it up. The next rung is the two-way flow most coaches call cat-and-cow: alternate the rounded cat with a gently arched back, one breath each way. The advanced version slows the wave down — lift the spine one vertebra at a time on the way up and set it back down the same way.",
        programming: "A common prescription is two to four holds of fifteen to thirty seconds, once or twice a day — the row's own fifteen seconds is the floor. As a warm-up it belongs after a minute of walking or marching, when the back is warm enough to give, and before any pulling or hinging. As a cool-down it pairs well with a long lie on the floor. Breathe out into the round and in on the return; never hold the breath. Our home beginner program slots it into the end of its sessions.",
        safety: "The wrists and knees take the contact, so a mat or a folded towel under both is the first safety measure. Round only as far as the breath allows — this is a stretch, not a test, and forcing the top of the curve is how a calm stretch turns into a spasm. Anyone whose lower back protests when it rounds should stop at the first twinge and try the standing pelvic tilt instead.",
      },
      ar: {
        muscles: "تسجل المكتبة أسفل الظهر عضلةً أساسية ومنتصف الظهر وشبه المنحرفة مساعدين، وشكل القبة يفسر هذه القائمة. حين يُسحب البطن إلى الداخل ويتقوس العمود نحو السقف، تتمدد العضلات الباسرة التي تجري على جانبي الفقرات القطنية؛ ثم يواصل التقوس صعوده إلى منتصف الظهر فيتباعد لوحا الكتف ويتمدد ما بينهما من العضلات المعينية والألياف الوسطى لشبه المنحرفة. أما إسقاط الرأس — وهو الخطوة التي يتخطاها أغلب الناس — فيوصل التقوس إلى الرقبة ويأخذ الألياف العليا لشبه المنحرفة معه. وسحب البطن هو المحرّك: من دونه يبقى أسفل الظهر مستقيمًا وتتحرك الكتفان وحدها.",
        mistakes: [
          { error: "تقويس الكتفين فقط مع بقاء أسفل الظهر مستقيمًا.", fix: "ابدأ التقوس من العجز — أدخله تحتك وتخيل العمود يرتفع فقرةً فقرة حتى يكون الرأس آخر ما يهبط؛ فالصف يطلب تقويس العمود وأسفل الظهر والكتفين والرقبة بهذا الترتيب." },
          { error: "رفع الرأس والنظر إلى الأمام.", fix: "تنتهي خطوة المكتبة بإسقاط الرأس؛ فالرأس المرفوع يُخرج الرقبة من التمدد ويُبقي شبه المنحرفة العليا قصيرة، فدعه يتدلّ واجعل نظرك على البساط." },
          { error: "دفع الوركين إلى الخلف نحو الكعبين.", fix: "أبقِ الركبتين تحت الوركين واليدين تحت الكتفين — فبمجرد انتقال الوركين إلى الخلف تتحول الوضعية إلى وضعية الطفل، وهي إطالة مختلفة لها صفحتها." },
          { error: "الارتداد في قمة التقوس أو إجبار المدى.", fix: "خمس عشرة ثانية هي زمن التثبيت في الصف، والسكون هو الطريقة: ازفر وأنت تتقوس، وحافظ على الشكل، ودع النفس التالي يعمّقه قليلًا بدل أن تفرضه بالقوة." },
        ],
        alternatives: "وضعية الطفل، في صفحتها الخاصة، هي القرينة المريحة: يجلس الوركان على الكعبين وتمتد الذراعان أمامًا، فيتقوس الظهر سلبًا دون حاجة إلى توازن. وميل الحوض واقفًا يعلّم الإدخال نفسه في وضع قائم لمن لا يستطيع الركوع. أما سوبرمان، رفع الصدر والساقين منبطحًا في المكتبة، فهو الاتجاه المعاكس تمامًا والشريك الطبيعي: تقوّس في جهة ثم امتد في الأخرى. وعلى مكتب العمل تؤدى الإطالة نفسه واليدان على الفخذين والذقن إلى الصدر.",
        progression: "تثبيت الخمس عشرة ثانية في الصف هو المستوى الأول، وتقويس واحد صادق خير من ثلاثة مفروضة. ارتقِ إلى تثبيتين أو ثلاثة، ثم دع آخر تثبيت يطول نحو ثلاثين ثانية كلما استسلم الظهر. والدرجة التالية هي التمرين المتأرجح الذي يسميه كثير من المدربين القطة والبقرة: بدّل بين تقوس القبة وتقويس لطيف للخلف، نفسٌ في كل اتجاه. أما النسخة المتقدمة فتبطئ الموجة: ارفع العمود فقرةً فقرة في الصعود وأنزله بالطريقة نفسها.",
        programming: "وصفة شائعة تثبيتان إلى أربع مدة كل منها من خمس عشرة إلى ثلاثين ثانية، مرة أو مرتين يوميًا — وخمس عشرة ثانية في الصف هي الحد الأدنى. في الإحماء توضع بعد دقيقة من المشي أو الوقوف، حين يصبح الظهر دافئًا بما يكفي ليمنحك مداه، وقبل أي سحب أو رفع من الأرض. وفي التهدئة تتناغم مع استلقاءة طويلة على البساط. ازفر وأنت تتقوس، وخذ النفس وأنت تعود، ولا تحبس أنفاسك أبدًا. وبرنامج الجسم الكامل المنزلي للمبتدئين لدينا يضعها في ختام جلساته.",
        safety: "الرسغان والركبتان هما موضعا التلامس، فبساط أو منشفة مطوية تحتهما أول إجراء وقائي. تقوّس بقدر ما يسمح النفس — فهذه إطالة لا اختبار، وإجبار قمة القبة هو الطريقة التي تتحول بها الإطالة الهادئة إلى تشنج. ومن يحتج أسفل ظهره عند التقوس فليتوقف عند أول وخزة وجرّب ميل الحوض واقفًا بدلًا منها.",
      },
    },
    faq: {
      en: [
        { q: "How long should I hold the cat stretch?", a: "The library's row prescribes fifteen seconds, and that is a fine working number for every hold; with practice many people let the later holds drift toward thirty seconds. Two to four rounds per session is a common dose." },
        { q: "Is the cat stretch the same as cat-cow?", a: "Not quite. This page is the cat half alone — a static fifteen-second round with the belly drawn in. Cat-cow alternates that round with a gently arched back, one breath per direction, which turns the hold into a flowing warm-up." },
        { q: "Should my head stay up or drop?", a: "Drop it — the library's own step says so. A raised head keeps the neck and the upper traps out of the stretch; letting the head hang carries the curve all the way to the skull." },
      ],
      ar: [
        { q: "كم أثبت في إطالة القطة؟", a: "يحدد الصف خمس عشرة ثانية، وهي رقم عمل جيد لكل تثبيت؛ ومع الممارسة يترك كثيرون التثبيتات الأخيرة تطول نحو ثلاثين ثانية. وتثبيتان إلى أربع في الجلسة جرعة شائعة." },
        { q: "هل إطالة القطة هي نفسها تمرين القطة والبقرة؟", a: "ليست هي. هذه الصفحة نصف القطة وحده — تقويس ثابت خمس عشرة ثانية مع سحب البطن. أما القطة والبقرة فتبدل بين هذا التقوس وتقويس لطيف للخلف، نفسٌ لكل اتجاه، فيحول التثبيت إلى إحماء متدفق." },
        { q: "أأبقي رأسي مرفوعًا أم أُسقطه؟", a: "أوقعطه — خطوة المكتبة نفسها تقول ذلك. فالرأس المرفوع يُبقي الرقبة وشبه المنحرفة العليا خارج التمدد، أما تدلية الرأس فتحمل التقوس إلى الجمجمة." },
      ],
    },
    links: [
      { hrefEn: "/exercises/childs-pose", hrefAr: "/ar/exercises/childs-pose", labelEn: "Child's pose — the resting cousin", labelAr: "وضعية الطفل — القرينة المريحة" },
      { hrefEn: "/exercises/superman", hrefAr: "/ar/exercises/superman", labelEn: "Superman — the opposite direction", labelAr: "سوبرمان — الاتجاه المعاكس" },
      { hrefEn: "/blog/warm-up-before-lifting-5min-routine", hrefAr: "/ar/blog/best-dynamic-stretching-before-gym", labelEn: "The five-minute warm-up routine", labelAr: "الإطالات الديناميكية قبل التمرين" },
    ],
  },

  "chair-lower-back-stretch": {
    intro: {
      en: "A chair, ten seconds and one arm overhead: that is the whole of the library's seated side bend. Sit upright, reach one arm over the head, lean to the opposite side, and let the free hand hold the seat so the hips stay put — then change sides. Although the page is named for the lower back, the library bills the latissimus as the primary muscle, and the position earns it: reaching overhead takes the lat to its longest line before the bend adds the final length. It is the lat stretch that needs no floor, no wall and no mat, which is why it fits a desk as well as a gym.",
      ar: "كرسي وعشر ثوانٍ وذراع فوق الرأس: هذا كل ما تحتاجه إطالة أسفل الظهر بالكرسي. اجلس منتصبًا، ومدّ ذراعًا فوق رأسك، وانحنِ إلى الجانب المقابل، ودع اليد الحرة تمسك المقعد كي يبقى الحوض مكانه — ثم بدّل الجانبين. ومع أن الصفحة تحمل اسم أسفل الظهر، فإن المكتبة تسجل الظهرية العريضة عضلةً أساسية، والوضع يبرر ذلك: رفع الذراع فوق الرأس يمدد الظهرية إلى أطول خط لها قبل أن يضيف الانحناء الطول الأخير. وهي إطالة الظهرية التي لا تحتاج أرضًا ولا جدارًا ولا بساطًا، ولهذا تصلح لمكتب العمل بقدر ما تصلح للصالة.",
    },
    sections: {
      en: {
        muscles: "The lats take the primary billing: the latissimus runs from the upper arm, down across the side of the ribcage, to the lower back and the top of the pelvis, so an arm reaching overhead already lengthens its upper end. Bending away from that arm stretches the rest of the line along the ribs and the waist — the side of the body you are bending away from. The lower back, listed as the secondary, joins on that same side: the erectors beside the lumbar spine lengthen as the waist folds, while the muscles of the side you bend toward soften and compress. Holding the seat with the free hand keeps the hips level so the stretch stays in the side of the trunk instead of leaking into the hips.",
        mistakes: [
          { error: "Folding forward toward the thighs instead of bending sideways.", fix: "Keep both sitting bones on the seat and think armpit-toward-the-ceiling — the bend travels left or right, never toward the knees, or the lat stops stretching and the hips take over." },
          { error: "Letting the hip on the stretching side lift off the chair.", fix: "Grip the edge of the seat with the free hand — the row allows it for exactly this reason — so the pelvis stays pinned while the ribcage tilts away from it." },
          { error: "Reaching the arm in front of the face rather than beside the ear.", fix: "Keep the upper arm close to the ear; an arm that drifts forward moves the stretch into the shoulder joint and leaves the side of the ribs untouched." },
          { error: "Straining for range on the first attempt.", fix: "Exhale as you lean, settle for the ten seconds the row prescribes, and let each repeat find a little more; a side bend grows with breathing, not with pulling." },
        ],
        alternatives: "The standing lateral stretch is the same bend on your feet, with a longer line through the lat and no chair to hold. The one-arm-against-wall page fixes a bent arm on a wall and leans the body toward it — the lat stretch for anyone without a seat. On the floor, the seated overhead stretch lengthens the same side with the legs crossed. When the shoulder refuses to go overhead, rest the same-side hand on the head instead and bend; the side of the waist still lengthens.",
        progression: "Begin with the row's ten seconds per side and a single repeat. Add a second and third repeat before adding time, then let the holds grow toward twenty or thirty seconds once the position feels familiar. The next rung is reaching the overhead arm slightly across the head toward the opposite side, which shifts the stretch a little further along the ribs. Beyond that, the standing version with the free hand sliding down the thigh is the longer-lever progression.",
        programming: "Ten seconds a side is the library's own prescription; a common working dose is two or three holds per side, starting at ten seconds and growing toward thirty, repeated once or twice a day. It sits well at the end of a pulling session, when the lats have been working, and equally well in a lunch break after a morning of sitting. Breathe out into the lean and in on the return, and always give both sides the same count. Our home beginner program uses it at the close of its sessions.",
        safety: "Keep the lean slow and the hips level; the stretch should be felt along the side of the ribs and the waist, not in the shoulder joint or the lower back on the bent side. Anyone whose shoulder pinches overhead should take the hand-on-head version. Stop at any sharp pain in the low back, and never bounce at the bottom of the lean — a side bend rewards patience, not force.",
      },
      ar: {
        muscles: "الظهرية العريضة تأخذ الفاتورة الأساسية: فهي تجري من أعلى الذراع، عبر جانب القفص الصدري، إلى أسفل الظهر وقمة الحوض، فالذراع المرفوعة فوق الرأس تمدد طرفها العلوي أصلًا. والانحناء بعيدًا عن تلك الذراع يمدد بقية الخط على طول الأضلاع والخصر، أي الجانب الذي تنحني بعيدًا عنه. وأسفل الظهر، المسجل مساعدًا، ينضم إلى الجانب نفسه: تتمدد العضلات الباسرة بمحاذاة الفقرات القطنية حين ينطوي الخصر، بينما ترتخي عضلات الجانب الذي تنحني نحوه وتنضغط. والتمسك بالمقعد باليد الحرة يحفظ تساوي الوركين، فيبقى التمدد في جانب الجذع بدل أن يتسرب إلى الوركين.",
        mistakes: [
          { error: "الانحناء أمامًا نحو الفخذين بدل الانحناء جانبيًا.", fix: "أبقِ عظمتَي الجلوس على المقعد وفكر إبطٌ نحو السقف — فالانحناء يسير يمينًا أو يسارًا ولا يذهب إلى الركبتين، وإلا توقفت الظهرية عن التمدد وتسلم الوركان العمل." },
          { error: "ارتفاع ورك الجانب المتمدد عن الكرسي.", fix: "أمسك حافة المقعد باليد الحرة — والصف يسمح بذلك لهذا السبب تحديدًا — فيبقى الحوض مثبتًا بينما يميل القفص الصدري مبتعدًا عنه." },
          { error: "مدّ الذراع أمام الوجه لا بجانب الأذن.", fix: "أبقِ أعلى الذراع لصيق الأذن؛ فالذراع التي تنزلق إلى الأمام تنقل التمدد إلى مفصل الكتف وتترك جانب الأضلاع دون عمل." },
          { error: "إجهاد النفس للوصول إلى المدى من أول محاولة.", fix: "ازفر وأنت تميل، واقنع بالعشر ثوانٍ التي يصفها الصف، ودع كل تكرار يجد قليلًا أكثر؛ فالانحناء الجانبي ينمو بالتنفس لا بالشد." },
        ],
        alternatives: "الإطالة الجانبية واقفًا هي الانحناء نفسه على قدميك، بخط أطول عبر الظهرية العريضة ودون كرسي تتمسك به. وصفحة إطالة بذراع واحدة على الحائط تثبت ذراعًا مثنية على جدار وتميل الجسم نحوه — إطالة الظهرية لمن لا يجد مقعدًا. وعلى الأرض تمدد إطالة فوق الرأس جالسًا الجانب نفسه والساقان متقاطعتان. وحين يرفض الكتف الارتفاع فوق الرأس، ضع اليد من الجانب نفسه على الرأس وانحنِ؛ فجانب الخصر يتمدد على أي حال.",
        progression: "ابدأ بعشر ثوانٍ لكل جانب وتكرار واحد. أضف تكرارًا ثانيًا وثالثًا قبل أن تضيف وقتًا، ثم دع التثبيت يطول نحو عشرين أو ثلاثين ثانية حين يصبح الوضع مألوفًا. والدرجة التالية أن تمدّ الذراع المرفوعة قليلًا عبر الرأس نحو الجانب المقابل، فينتقل التمدد أكثر على طول الأضلاع. وبعد ذلك تأتي النسخة الواقفة واليد الحرة تنزلق على الفخذ، وهي التقدم برافعة أطول.",
        programming: "عشر ثوانٍ لكل جانب هي وصفة المكتبة نفسها؛ والجرعة العملية الشائعة تثبيتان أو ثلاثة لكل جانب تبدأ بعشر ثوانٍ وتطول نحو الثلاثين، وتُكرر مرة أو مرتين في اليوم. تليق بنهاية جلسة سحب بعد أن تكون الظهرية العريضة قد عملت، وتليق أيضًا باستراحة ظهرية بعد صباح من الجلوس. ازفر وأنت تميل وخذ النفس وأنت تعود، وأدِ الجانبين دائمًا بالعدد نفسه. وبرنامج الجسم الكامل المنزلي للمبتدئين لدينا يستعملها في ختام جلساته.",
        safety: "اجعل الانحناء بطيئًا والوركين متساويين؛ ويُحسّ التمدد على جانب الأضلاع والخصر لا في مفصل الكتف ولا في أسفل الظهر على الجانب المنحني. ومن يقرصه كتفه فوق الرأس فليأخذ نسخة اليد على الرأس. توقف عند أي ألم حاد في أسفل الظهر، ولا ترتد في قاع الانحناء أبدًا — فالانحناء الجانبي يكافئ الصبر لا القوة.",
      },
    },
    faq: {
      en: [
        { q: "Which side am I stretching in the chair lower back stretch?", a: "The side of the raised arm. Reach the right arm overhead and bend to the left, and the right lat and the right side of the waist lengthen; the free hand on the seat keeps the hips from following." },
        { q: "Why call it a lower back stretch when the lats are the primary muscle?", a: "Because the lat attaches along the lower back and the top of the pelvis, the stretch reaches that region even though the muscle being lengthened is mostly the lat. The library lists the lower back as the secondary." },
        { q: "Can I do it on an office chair with wheels?", a: "Yes, provided the chair will not roll or spin while you lean on its edge. Lock the castors or wedge it against a wall first; a stable seat is what lets the free hand pin the hips." },
      ],
      ar: [
        { q: "أي جانب أمدده في إطالة أسفل الظهر بالكرسي؟", a: "جانب الذراع المرفوعة. ارفع الذراع اليمنى فوق رأسك وانحنِ يسارًا، فتتمدد الظهرية اليمنى والجانب الأيمن من الخصر؛ واليد الحرة على المقعد تمنع الوركين من اتباعك." },
        { q: "لماذا سُميت إطالة أسفل الظهر والظهرية العريضة هي العضلة الأساسية؟", a: "لأن الظهرية ترتبط على طول أسفل الظهر وقمة الحوض، فيصل التمدد إلى تلك المنطقة مع أن العضلة الممدودة هي الظهرية غالبًا. والمكتبة تسجل أسفل الظهر مساعدًا." },
        { q: "هل أؤديها على كرسي مكتب بعجلات؟", a: "نعم بشرط ألا يتدحرج أو يدور وأنت متكئ على حافته. أوقف العجلات أو سدّد الكرسي إلى جدار أولًا؛ فالمقعد المستقر هو ما يمكّن اليد الحرة من تثبيت الوركين. وتجنب الكراسي الهزازة وذات المساند المرنة لأنها تتبع حركة الجسم بدل أن تقاومها." },
      ],
    },
    links: [
      { hrefEn: "/exercises/standing-lateral-stretch", hrefAr: "/ar/exercises/standing-lateral-stretch", labelEn: "Standing lateral stretch — the same bend on your feet", labelAr: "الإطالة الجانبية واقفًا — الانحناء نفسه على القدمين" },
      { hrefEn: "/exercises/chair-upper-body-stretch", hrefAr: "/ar/exercises/chair-upper-body-stretch", labelEn: "Chair upper body stretch — the seated companion", labelAr: "إطالة الجزء العلوي بالكرسي — القرينة الجالسة" },
      { hrefEn: "/programs/home-beginner-fullbody", hrefAr: "/ar/programs/home-beginner-fullbody", labelEn: "Home beginner full-body program", labelAr: "برنامج الجسم الكامل المنزلي للمبتدئين" },
    ],
  },

  "dynamic-back-stretch": {
    intro: {
      en: "Five to ten straight-arm swings that grow taller with every pass, until the hands finish above the head — that is the library's dynamic back stretch in one sentence. Stand with the feet shoulder width apart, keep the arms long, and swing them straight up in front of you, adding range each time. There is no hold anywhere in it. Where the static pages on this site ask you to settle into a position, this one asks you to move through it, which is what a back wants before a pulling session: the lat lengthened repeatedly at the speed of the session to come. The library grades it beginner and bills the lats alone — one muscle, one line, no equipment.",
      ar: "من خمس إلى عشر تأرجحات بذراعين مستقيمتين تكبر في كل مرة حتى تنتهي اليدان فوق الرأس — هذه هي الإطالة الديناميكية للظهر في جملة واحدة. قف بقدميك بعرض الكتفين، وأبقِ الذراعين طويلتين، وأرجّحهما إلى أعلى أمامك مباشرة، وزد المدى في كل مرة. لا يوجد في التمرين أي تثبيت. فحيث تطلب الصفحات الثابتة في هذا الموقع أن تستقر في وضع، يطلب هذا أن تتحرك عبره، وهو ما يريده الظهر قبل جلسة سحب: تمدد الظهرية العريضة مرارًا بسرعة تشبه سرعة الجلسة المقبلة. وتصنفها المكتبة للمبتدئين وتسجل الظهرية وحدها — عضلة واحدة وخط واحد ولا عتاد.",
    },
    sections: {
      en: {
        muscles: "The lats are the only muscle the library lists, and the straight-arm rule exists for them. The latissimus attaches the upper arm to the back, so every time the arms travel from the thighs to overhead the lat is taken from a shortened position to its longest one and back; bending the elbows would shorten the lever and let the shoulders do the travelling instead. Because the swing is repeated five to ten times with growing range, the muscle is lengthened in gradual steps rather than pulled to a sudden stop — the difference between coaxing a muscle awake and surprising it. The torso stays tall throughout so that the stretch arrives through the arms rather than through an arch in the lower back.",
        mistakes: [
          { error: "Bending the elbows to get the hands higher.", fix: "Keep the arms straight as the row insists — soft elbows make the hands travel further but take the lats out of the line; a lower straight swing is worth more than a higher bent one." },
          { error: "Starting with full-range swings on the first rep.", fix: "The library's own method is to increase the range with every swing; begin with the hands at chest height and let the arc grow until the arms pass the head on the last few passes." },
          { error: "Swinging the arms out to the sides in circles.", fix: "The row says straight up in front — trace one vertical line in front of the body, palms together at the top if that helps, so the lat rather than the shoulder gets the length." },
          { error: "Leaning back or arching the lower back to add height.", fix: "Keep the ribs stacked over the pelvis and let the arms do the moving; an arch in the back is a stretch of a different kind and it steals the work from the lats." },
        ],
        alternatives: "Arm circles and shoulder circles, both on their own pages, move the same region in a rounder pattern and make a good first drill before this one. The upward stretch is the static counterpart — reach overhead and stay — for the end of a session once the swings have done their job. On the floor, the cat stretch rounds the back instead of lengthening it from the arms, and the two make a useful pair. Anyone who cannot stand for long can perform the same swings seated on the edge of a chair with the feet flat.",
        progression: "Count is the first dial: five swings is the row's floor and ten its ceiling, so grow from one to the other before changing anything else. The second dial is the pause — the last three swings can each hesitate a second with the arms overhead before coming down. From there the step is to the static upward stretch, holding the top position for fifteen or twenty seconds. Advanced trainees sometimes add a slight sideways reach at the top of the final swing to find the outer edge of the lat.",
        programming: "Five to ten swings, once or twice through, is the standard dose, and it belongs at the start of a session — before rows, pull-ups, deadlifts or any pressing, while the shoulders are still cold. Keep the rhythm even and breathe with it: a breath in as the arms rise, out as they fall. Because it is a momentum drill it has no place in a cool-down, where the slow holds do the work. Our warm-up guide places it among its five-minute drills, and the workout tracker can log it as a mobility line.",
        safety: "Swing under control — the arms should feel heavy at the top, never as if they are being thrown. Stop the range where the shoulders say so; a pinch at the front of the shoulder means the swing is going too high or too fast, not that the back needs more. Keep the feet planted and the knees soft throughout.",
      },
      ar: {
        muscles: "الظهرية العريضة هي العضلة الوحيدة التي تسجلها المكتبة، وقاعدة استقامة الذراعين موجودة من أجلها. فالظهرية تربط أعلى الذراع بالظهر، لذا كلما انتقلت الذراعان من الفخذين إلى فوق الرأس انتقلت الظهرية من وضع قصير إلى أطول وضع ثم عادت؛ أما ثني المرفقين فيقصّر الرافعة ويدع الكتفين يقومان بالحركة بدلًا منها. ولأن التأرجح يتكرر من خمس إلى عشر مرات بمدى متزايد، تُمدد العضلة على خطوات متدرجة لا بشدّ يوقفها فجأة — وهو الفرق بين استدعاء العضلة بهدوء ومفاجأتها. ويبقى الجذع طويلًا طوال الوقت حتى يصل التمدد من الذراعين لا من تقويس في أسفل الظهر.",
        mistakes: [
          { error: "ثني المرفقين لرفع اليدين أعلى.", fix: "أبقِ الذراعين مستقيمتين كما يصرّ الصف — فالمرفقان المرنان يجعلان اليدين تصلان أبعد لكنهما يخرجان الظهرية من الخط؛ فتأرجحة مستقيمة أخفض خير من تأرجحة مثنية أعلى." },
          { error: "بدء التأرجحات بالمدى الكامل من أول تكرار.", fix: "طريقة المكتبة نفسها زيادة المدى مع كل تأرجحة؛ ابدأ واليدان عند ارتفاع الصدر ودع القوس يكبر حتى تتجاوز الذراعان الرأس في آخر تأرجحات." },
          { error: "تأرجح الذراعين إلى الجانبين على شكل دوائر.", fix: "يقول الصف إلى أعلى مباشرة أمامك — ارسم خطًا رأسيًا واحدًا أمام الجسم، واجمع الكفين في الأعلى إن أفادك ذلك، حتى تأخذ الظهرية لا الكتف الطول." },
          { error: "الميل إلى الخلف أو تقويس أسفل الظهر لإضافة ارتفاع.", fix: "أبقِ الأضلاع فوق الحوض ودع الذراعين تتحركان؛ فالتقويس في الظهر إطالة من نوع آخر ويسلب الظهرية عملها." },
        ],
        alternatives: "دوائر الذراعين ودوائر الكتفين، ولكل منهما صفحته، تحركان المنطقة نفسها بنمط دائري وتصلحان تمرينًا أولًا قبل هذا. وإطالة فوق الرأس هي القرينة الثابتة — امدد فوق الرأس واثبت — لنهاية الجلسة بعد أن تؤدي التأرجحات عملها. وعلى الأرض تقوّس إطالة القطة الظهر بدلًا من تمديده من الذراعين، ويصنع الاثنان ثنائيًا مفيدًا. ومن لا يقدر على الوقوف طويلًا يؤدي التأرجحات نفسها جالسًا على حافة كرسي والقدمان على الأرض.",
        progression: "العدّ هو المزودة الأولى: خمس تأرجحات حدّ الصف الأدنى وعشر حدّه الأعلى، فارجع من الواحدة إلى الأخرى قبل أن تغير أي شيء آخر. والمزودة الثانية هي التوقف — يمكن لآخر ثلاث تأرجحات أن تتمهل كل منها ثانية والذراعان فوق الرأس قبل الهبوط. ومن هناك تنتقل إلى إطالة فوق الرأس الثابتة بتثبيت الوضع الأعلى خمس عشرة أو عشرين ثانية. ويضيف المتقدمون أحيانًا مدًّا جانبيًا خفيفًا في قمة آخر تأرجحة للوصول إلى الحافة الخارجية للظهرية.",
        programming: "من خمس إلى عشر تأرجحات، مرة أو مرتين، هي الجرعة المعيارية، ومكانها بداية الجلسة — قبل السحب أو الرفع من الأرض أو أي دفع، ما دامت الكتفان باردتين. حافظ على إيقاع منتظم ونفس معه: شهيق مع صعود الذراعين وزفير مع هبوطهما. ولأنه تمرين زخم فلا مكان له في التهدئة حيث تقوم التثبيتات البطيئة بالعمل. ودليل الإحماء لدينا يضعه بين تمارين الدقائق الخمس، ويمكن لمتتبع التمارين تسجيله سطرًا للمرونة. ويمكن تكرار التأرجحات بين المجموعات الأولى من السحب إن شعرت بأن كتفيك ما زالا باردتين.",
        safety: "أرجّح بتحكم — ينبغي أن تشعر بثقل الذراعين في الأعلى لا أنهما تُقذفان. أوقف المدى حيث يقول الكتفان؛ فالقرصة أمام الكتف معناها أن التأرجحة تعلو أو تسرع أكثر من اللازم، لا أن الظهر يحتاج المزيد. أبقِ القدمين ثابتتين والركبتين مرنتين طوال التمرين.",
      },
    },
    faq: {
      en: [
        { q: "Is a dynamic stretch better than holding a stretch?", a: "They do different jobs. This page's swings suit a warm-up because the muscle is lengthened repeatedly while it moves; the static pages on this site suit a cool-down. Most sessions make room for both." },
        { q: "How many swings should I do?", a: "The library's row says five to ten, growing the range each time. One or two rounds is plenty before training; more than that tires the shoulders without adding range." },
        { q: "Why do my arms have to stay straight?", a: "A straight arm makes the longest lever from the hand to the lat, so the muscle lengthens with every swing; bent elbows hand the movement to the shoulders and the lats barely notice it." },
      ],
      ar: [
        { q: "هل الإطالة الديناميكية أفضل من تثبيت الإطالة؟", a: "لكل منهما وظيفة. تأرجحات هذه الصفحة تليق بالإحماء لأن العضلة تتمدد مرارًا وهي تتحرك، أما الصفحات الثابتة فتليق بالتهدئة. وأغلب الجلسات تتسع لكل منهما." },
        { q: "كم تأرجحة أؤدي؟", a: "يقول الصف من خمس إلى عشر مع زيادة المدى في كل مرة. وجولة أو جولتان تكفيان قبل التمرين؛ وما فوق ذلك يُتعب الكتفين دون أن يضيف مدى." },
        { q: "لماذا يجب أن تبقى ذراعاي مستقيمتين؟", a: "الذراع المستقيمة تصنع أطول رافعة من اليد إلى الظهرية، فتتمدد العضلة مع كل تأرجحة؛ أما المرفقان المثنيان فيسلّمان الحركة للكتفين وبالكاد تشعر الظهرية بها." },
      ],
    },
    links: [
      { hrefEn: "/exercises/shoulder-circles", hrefAr: "/ar/exercises/shoulder-circles", labelEn: "Shoulder circles — the rounder warm-up", labelAr: "دوائر الكتفين — إحماء أدور" },
      { hrefEn: "/exercises/upward-stretch", hrefAr: "/ar/exercises/upward-stretch", labelEn: "Upward stretch — the static counterpart", labelAr: "إطالة صاعدة — القرينة الثابتة" },
      { hrefEn: "/blog/warm-up-before-lifting-5min-routine", hrefAr: "/ar/blog/best-dynamic-stretching-exercises-athletes-injury-prevention", labelEn: "The five-minute warm-up routine", labelAr: "الإطالات الديناميكية للرياضيين" },
    ],
  },

  "middle-back-stretch": {
    intro: {
      en: "Hands on the hips, feet shoulder width, turn at the waist until the stretch arrives, hold ten to fifteen seconds, then turn the other way. The library's middle back stretch is a standing twist with nothing in the hands and nowhere to hide: the feet stay planted, so every degree of the turn has to come from the spine and the waist above them. Its angle is the area between and below the shoulder blades — the part of the back that rows and pull-ups strengthen but rarely lengthen sideways. Ten to fifteen seconds a side is all the row asks, and the beginner grade means the only skill required is patience.",
      ar: "يدان على الوركين، وقدمان بعرض الكتفين، ثم لفّ عند الخصر حتى يظهر التمدد، وتثبيت من عشر إلى خمس عشرة ثانية، ثم اللف إلى الجانب الآخر. إطالة منتصف الظهر في المكتبة لفٌّ واقفٌ لا شيء في اليدين ولا مكان للاختباء فيه: القدم ثابتة، فكل درجة من اللف يجب أن تأتي من العمود الفقري والخصر فوقها. وزاويتها هي المنطقة بين لوحي الكتف وتحتهما — الجزء من الظهر الذي تقوّيه السحب على العارضة لكنه نادرًا ما يتمدد جانبيًا. وعشر إلى خمس عشرة ثانية لكل جانب كل ما يطلبه الصف، وتصنيف المبتدئين يعني أن المهارة الوحيدة المطلوبة هي الصبر.",
    },
    sections: {
      en: {
        muscles: "The mid back takes the primary billing: as the shoulders turn, the shoulder blades glide around the sides of the ribcage and the rhomboids and mid-traps between them are pulled lengthwise. The library's seconds describe the rest of the turn. The abs — chiefly the obliques at the sides of the waist — shorten on the side turned toward and lengthen on the side turned away; the lats on the turning side stretch as the ribcage rotates over the pelvis; and the lower back's erectors work to keep the spine tall while it rotates rather than letting it crumple. The feet staying planted is what shares the stretch across all three regions instead of letting the hips take the movement.",
        mistakes: [
          { error: "Letting the hips, knees and feet swivel along with the torso.", fix: "Keep the feet flat and pointed forward and the knees soft — if the foot rolls or the knee turns first, the legs are doing the twisting and the mid back gets nothing." },
          { error: "Bouncing at the end of the turn to reach further.", fix: "The row says hold ten to fifteen seconds; settle at the first clear stretch, breathe, and let the second or third hold find the extra range." },
          { error: "Rounding forward while twisting.", fix: "Grow tall through the crown of the head before you turn — a twisted, rounded spine compresses the front of the trunk and loses the stretch between the shoulder blades." },
          { error: "Jerking into the twist.", fix: "Turn on an exhale at the speed of the breath, and come back to the centre the same way; the twist is a slow movement in both directions." },
        ],
        alternatives: "Knee across the body, on its own page, is the lying version — one knee drawn over the other leg with the shoulders on the floor, which suits anyone who would rather not stand. Torso rotation is the dynamic counterpart, with an exercise ball held at arm's length and ten to twenty repetitions instead of a hold. For a loaded version, the seated barbell twist turns the same region with weight. At a desk the twist works on a chair with the hands on the backrest.",
        progression: "Ten seconds is the start of the row's range and fifteen the end; build from one hold to two or three a side before pushing time further. The next step uses a hand for leverage: rest the outside hand on the outside of the opposite thigh or on a wall and let it steady the end position rather than pull it. Longer holds of twenty to thirty seconds come next, and the dynamic torso rotation adds the moving version once the static one feels comfortable.",
        programming: "Hold each side for ten to fifteen seconds, two or three times, once or twice a day — the library's own range. It works in a warm-up after the pulse is raised, as the last drill before a pulling session, and again in a cool-down once the back has finished working. Exhale into the turn, inhale at the centre, and give both directions the same total time. The gym beginner program on this site keeps it in the cool-down slot.",
        safety: "The twist should be felt through the mid back and the sides of the waist, never as a sharp line in the lower back or a pinch deep in the hip. Keep the knees soft and the feet planted so the turn cannot travel into the joints below the waist. If the lower back complains, keep the range small and stop at the first sharp sensation; a gentle stretch that arrives slowly is the whole aim.",
      },
      ar: {
        muscles: "منتصف الظهر يأخذ الفاتورة الأساسية: فمع دوران الكتفين تنزلق لوحتا الكتف حول جانبي القفص الصدري، وتُشد العضلات المعينية والألياف الوسطى لشبه المنحرفة بينهما طوليًا. أما مساعدو المكتبة فيصفون بقية اللف. عضلات البطن — وعلى رأسها المائلة عند جانبي الخصر — تقصر على الجانب الذي تلتف نحوه وتتمدد على الجانب المبتعد؛ والظهرية العريضة تتمدد على الجانب الدائر مع دوران القفص الصدري فوق الحوض؛ والعضلات الباسرة في أسفل الظهر تعمل على إبقاء العمود طويلًا أثناء دورانه بدل أن ينكمش. وثبات القدمين هو ما يوزع التمدد على المناطق الثلاث جميعها بدل أن يأخذ الوركان الحركة.",
        mistakes: [
          { error: "دوران الوركين والركبتين والقدمين مع الجذع.", fix: "أبقِ القدمين مسطحتين وموجهتين أمامًا والركبتين مرنتين — فإن تدحرجت القدم أو دارت الركبة أولًا فالساقان تقومان باللف ولا ينال منتصف الظهر شيئًا." },
          { error: "الارتداد في نهاية اللف للوصول إلى أبعد.", fix: "يقول الصف ثبّت من عشر إلى خمس عشرة ثانية؛ استقر عند أول تمدد واضح، وتنفّس، ودع التثبيت الثاني أو الثالث يجد المدى الزائد." },
          { error: "التقوس أمامًا أثناء اللف.", fix: "اطولُ من قمة الرأس قبل أن تلتف — فالعمود الملتوي المقوس يضغط مقدمة الجذع ويفقد التمدد بين لوحي الكتف." },
          { error: "الاندفاع في اللف.", fix: "اللف على زفير بسرعة النفس، وارجع إلى المنتصف بالطريقة نفسها؛ فالحركة بطيئة في الاتجاهين." },
        ],
        alternatives: "الركبة عبر الجسم، في صفحتها، هي النسخة المستلقية — ركبة تُسحب فوق الساق الأخرى والكتفان على الأرض، وتناسب من لا يريد الوقوف. وتدوير الجذع هو القرين الديناميكي بكرة رياضية في الذراعين مددًا ومن عشر إلى عشرين تكرارًا بدل تثبيت. وللنسخة المحملة يدير لف بالبار جالسًا المنطقة نفسها بوزن. وعلى المكتب يؤدى اللف على كرسي واليدان على ظهر الكرسي.",
        progression: "عشر ثوانٍ بداية مدى الصف وخمس عشرة نهايته؛ ارتقِ من تثبيت واحد إلى اثنين أو ثلاثة لكل جانب قبل أن تدفع الوقت أكثر. والخطوة التالية تستعمل يدًا للرافعة: ضع اليد الخارجية على خارج الفخذ المقابل أو على الجدار ودعها تثبت الوضع النهائي بدل أن تشده. ثم تأتي تثبيتات أطول من عشرين إلى ثلاثين ثانية، ويضيف تدوير الجذع النسخة المتحركة حين تصبح الثابتة مريحة. وليس المطلوب بلوغ زاوية محددة؛ المطلوب أن يظهر التمدد في المكان الصحيح.",
        programming: "ثبّت كل جانب من عشر إلى خمس عشرة ثانية، مرتين أو ثلاثًا، مرة أو مرتين يوميًا — وهي المدى الذي يحدده الصف. تنفع في الإحماء بعد رفع النبض، كآخر تمرين قبل جلسة سحب، ثم مرة أخرى في التهدئة بعد أن ينتهي الظهر من العمل. ازفر في اللف، وخذ النفس في المنتصف، وأعطِ الاتجاهين الوقت نفسه إجمالًا. وبرنامج الصالة للمبتدئين على هذا الموقع يبقيها في خانة التهدئة. ومن يجلس ساعات طويلة يمكنه أداء اللف الواقف كل ساعة تقريبًا لتحريك المنطقة التي تتيبس بين لوحي الكتف.",
        safety: "ينبغي أن يُحسّ اللف عبر منتصف الظهر وجانبي الخصر، لا كخط حاد في أسفل الظهر ولا كقرصة عميقة في الورك. أبقِ الركبتين مرنتين والقدمين ثابتتين حتى لا تنتقل الحركة إلى المفاصل تحت الخصر. وإن اشتكى أسفل الظهر فأبقِ المدى صغيرًا وتوقف عند أول إحساس حاد؛ فالتمدد اللطيف الذي يأتي ببطء هو الهدف كله.",
      },
    },
    faq: {
      en: [
        { q: "Where should I feel the middle back stretch?", a: "Between and below the shoulder blades, spreading into the sides of the waist. If you feel it only in the hips or the knees, the legs are turning with the torso — plant the feet and turn from higher up." },
        { q: "How is it different from torso rotation?", a: "This page is a held twist with the hands on the hips, ten to fifteen seconds a side. Torso rotation holds an exercise ball at arm's length and turns repeatedly for ten to twenty repetitions, which makes it a moving warm-up rather than a hold." },
        { q: "Can I do it sitting down?", a: "Yes — sit tall on a chair with the feet flat, hands on the backrest, and turn from the waist. The seat pins the hips, which makes it easier to keep the twist in the upper body." },
      ],
      ar: [
        { q: "أين أشعر بإطالة منتصف الظهر؟", a: "بين لوحي الكتف وتحتهما، ويمتد إلى جانبي الخصر. فإن أحسست بها في الوركين أو الركبتين وحدهما فالساقان تدوران مع الجذع — ثبّت القدمين والف من أعلى." },
        { q: "كيف تختلف عن تدوير الجذع؟", a: "هذه الصفحة لفّ مثبت واليدان على الوركين، من عشر إلى خمس عشرة ثانية لكل جانب. أما تدوير الجذع فيمسك كرة رياضية مدّة الذراعين ويلتف مرارًا من عشر إلى عشرين تكرارًا، فيصبح إحماءً متحركًا لا تثبيتًا." },
        { q: "هل أؤديها جالسًا؟", a: "نعم — اجلس منتصبًا على كرسي والقدمان على الأرض واليدان على ظهر الكرسي، والف من الخصر. فالمقعد يثبت الوركين، وهذا يسهّل إبقاء اللف في أعلى الجسم." },
      ],
    },
    links: [
      { hrefEn: "/exercises/knee-across-the-body", hrefAr: "/ar/exercises/knee-across-the-body", labelEn: "Knee across the body — the lying twist", labelAr: "الركبة عبر الجسم — اللف مستلقًا" },
      { hrefEn: "/exercises/seated-barbell-twist", hrefAr: "/ar/exercises/seated-barbell-twist", labelEn: "Seated barbell twist — the loaded version", labelAr: "لف بالبار جالسًا — النسخة المحملة" },
      { hrefEn: "/programs/gym-beginner-fullbody", hrefAr: "/ar/programs/gym-beginner-fullbody", labelEn: "Gym beginner full-body program", labelAr: "برنامج الجسم الكامل في الصالة للمبتدئين" },
    ],
  },

  "one-arm-against-wall": {
    intro: {
      en: "One bent arm on a wall and a slow lean: the library's one-arm lat stretch has the fewest moving parts of any back page here. From standing, place a bent arm against a wall or a doorway, then lean toward the arm until the lat stretches. The wall does the holding that a partner or a strap would otherwise do, so the body is the only thing that moves. Its angle is the lean itself — instead of reaching the arm overhead as the chair and dynamic versions do, you fix the arm low and bent and bring the torso to it, which makes this the easiest lat stretch to control with the feet. Nothing is held for time in the row; the lean is the stretch.",
      ar: "ذراع مثنية على جدار وانحناء بطيء: لإطالة بذراع واحدة على الحائط في المكتبة أقل عدد من الأجزاء المتحركة بين صفحات الظهر هنا. من الوقوف ضع ذراعًا مثنية على جدار أو إطار باب، ثم انحنِ نحو الذراع حتى تتمدد الظهرية. فالجدار يقوم بالتثبيت الذي يقوم به شريك أو حزام لولا وجوده، فيصبح الجسم الشيء الوحيد الذي يتحرك. وزاويتها هي الانحناء نفسه — فبدل أن ترفع الذراع فوق رأسك كما تفعل نسختا الكرسي والديناميكية، تثبت الذراع منخفضة ومثنية وتحضر الجذع إليها، وهذا يجعلها أسهل إطالة للظهرية يمكن ضبطها بالقدمين. ولا يثبت الصف أي زمن؛ فالانحناء هو الإطالة.",
    },
    sections: {
      en: {
        muscles: "Only one muscle appears on the library's list for this stretch — the latissimus — and the bent arm is what keeps the stretch aimed at it. The lat runs from the upper arm along the side of the ribs down to the lower back, so setting the bent elbow on the wall — most people place it near shoulder height — and then leaning the torso toward it lengthens the muscle along the ribs from the armpit down, without dragging the shoulder joint into an overhead position it may not want. Because the body does the moving, the stretch grows by a few centimetres of lean rather than by pulling harder on an arm. The side of the waist on the stretching side lengthens with it, which is why the row says to lean until you feel the stretch in the lats rather than in the shoulder.",
        mistakes: [
          { error: "Straightening the arm against the wall.", fix: "Keep the elbow bent — a straight arm turns the drill into a shoulder or chest stretch and the lat stops lengthening; the row's bent arm is the whole point." },
          { error: "Leaning away from the wall or twisting the torso.", fix: "Lean toward the arm, not away from it, and keep the hips facing the wall; a twist moves the stretch into the spine instead of the side of the ribs." },
          { error: "Letting the shoulder on the wall side creep up toward the ear.", fix: "Slide that shoulder down and away from the ear before you lean; a lifted shoulder shortens the top of the lat and puts the joint in the line of the stretch." },
          { error: "Stepping in quickly and bouncing at the bottom.", fix: "The row says lean slowly — move a few centimetres at a time, pause, breathe, and let the lean grow from one breath to the next." },
        ],
        alternatives: "The chair lower back stretch reaches the same lat from a seat, with the arm overhead and the body bent sideways. The dynamic back stretch swings the arms overhead standing, for the start of a session. On the floor, the seated overhead stretch is the long-lever version with the legs crossed. Calf stretch elbows against wall uses the same stance for a different muscle, and the two pair neatly when a wall is all the equipment you have.",
        progression: "The row gives no hold time, so the first progression is simply learning where the stretch should sit: the side of the ribs, not the shoulder. Once that is reliable, grow the lean a few centimetres at a time and let the holds build from twenty to thirty seconds. Moving the contact point on the wall slightly higher or lower changes where along the lat the stretch lands — the usual practice is to try each and keep the one that reaches the tightest line. Advanced trainees add a slight bend of the knee on the same side to sink a little deeper into the lean.",
        programming: "With no hold in the row, a common working dose is twenty to thirty seconds a side, two or three times, before pulling work or at the end of a session. It also earns its keep between sets of rows or pull-ups, when the lats are warm and the stretch is easiest to find. Breathe out as the lean deepens and in as you come back up, and keep the feet planted so the lean comes from the hips and the ankles rather than the lower back. Both sides get the same time.",
        safety: "The lean should be slow and small — the wall is a fixed object, and the body has to respect it. A stretch felt deep in the shoulder joint rather than along the side of the ribs means the arm is too high or the shoulder is lifted; lower the contact point and set the shoulder down before leaning again. Stop at any sharp pain, and never bounce against the wall.",
      },
      ar: {
        muscles: "لا تظهر على قائمة المكتبة لهذه الإطالة عضلة واحدة سوى الظهرية العريضة، والذراع المثنية هي ما يبقي الإطالة موجهة إليها. فالظهرية تجري من أعلى الذراع أسفل جانب القفص الصدري إلى أسفل الظهر، لذا فتثبيت المرفق المثني على الجدار — عند نحو ارتفاع الكتف لدى أغلب الناس — ثم إمالة الجذع نحوه يمدد العضلة على طول الأضلاع من الإبط نزولًا، دون سحب مفصل الكتف إلى وضع فوق الرأس قد لا يريده. ولأن الجسم هو الذي يتحرك، ينمو التمدد بسنتيمترات قليلة من الانحناء بدلًا من شدّ الذراع أكثر. وجانب الخصر على الجهة المتمدة يطول معها، ولهذا يقول الصف انحنِ حتى تشعر بالتمدد في الظهرية لا في الكتف.",
        mistakes: [
          { error: "مدّ الذراع على الجدار.", fix: "أبقِ المرفق مثنيًا — فالذراع المستقيمة تحول التمرين إلى إطالة كتف أو صدر وتتوقف الظهرية عن التمدد؛ والذراع المثنية في الصف هي جوهر الأمر." },
          { error: "الانحناء بعيدًا عن الجدار أو لفّ الجذع.", fix: "انحنِ نحو الذراع لا بعيدًا عنها، وأبقِ الوركين مواجهين للجدار؛ فاللف ينقل التمدد إلى العمود الفقري بدل جانب الأضلاع." },
          { error: "ارتفاع الكتف من جهة الجدار نحو الأذن.", fix: "أنزل ذلك الكتف بعيدًا عن الأذن قبل أن تنحني؛ فالكتف المرفوع يقصر أعلى الظهرية ويضع المفصل في خط التمدد." },
          { error: "الاقتراب بسرعة والارتداد في القاع.", fix: "يقول الصف انحنِ ببطء — تحرك سنتيمترات قليلة في كل مرة، وتوقف، وتنفّس، ودع الانحناء ينمو من نفس إلى آخر." },
        ],
        alternatives: "إطالة أسفل الظهر بالكرسي تصل إلى الظهرية نفسها من مقعد، والذراع فوق الرأس والجسم منحنٍ جانبيًا. والإطالة الديناميكية للظهر تأرجح الذراعين فوق الرأس واقفًا، لبداية الجلسة. وعلى الأرض تمثل إطالة فوق الرأس جالسًا نسخة الرافعة الطويلة والساقان متقاطعتان. وتستعمل إطالة السمانة بالمرفقين على الحائط وقفة الجدار نفسها لعضلة مختلفة، ويتناغم الاثنان حسنًا حين لا يكون لديك من العتاد سوى جدار.",
        progression: "لا يعطي الصف زمن تثبيت، لذا فإن أول تقدم هو تعلّم أين ينبغي أن يوضع التمدد: جانب الأضلاع لا الكتف. وحين يصبح ذلك مضمونًا، زد الانحناء سنتيمترات قليلة في كل مرة ودع التثبيت يطول من عشرين إلى ثلاثين ثانية. ونقل نقطة التلامس على الجدار قليلًا إلى أعلى أو أسفل يغير موضع التمدد على طول الظهرية — والمعتاد أن تجرب كلًّا منهما وتحتفظ بالذي يصل إلى أشد خط توترًا. وبعد ذلك يضيف المتقدمون ثني الركبة من الجهة نفسها قليلًا للغوص أعمق في الانحناء.",
        programming: "بما أن الصف لا يحدد تثبيتًا، فالجرعة العملية الشائعة من عشرين إلى ثلاثين ثانية لكل جانب، مرتين أو ثلاثًا، قبل عمل السحب أو في نهاية الجلسة. وتفيد أيضًا بين مجموعات السحب على العارضة، حين تكون الظهرية دافئة ويكون التمدد أسهل ما يُوجد. ازفر مع تعميق الانحناء وخذ النفس وأنت تعود، وأبقِ القدمين ثابتتين حتى يأتي الانحناء من الورك والكاحل لا من أسفل الظهر. ويحصل الجانبان على الوقت نفسه.",
        safety: "ينبغي أن يكون الانحناء بطيئًا وصغيرًا — فالجدار جسم ثابت، وعلى الجسم أن يحترمه. وإذا أحسست بالتمدد عميقًا في مفصل الكتف لا على جانب الأضلاع، فمعناه أن الذراع عالية جدًا أو أن الكتف مرفوع؛ أخفض نقطة التلامس وأنزل الكتف قبل أن تنحني ثانية. توقف عند أي ألم حاد، ولا ترتد على الجدار أبدًا.",
      },
    },
    faq: {
      en: [
        { q: "How long do I hold the one-arm lat stretch?", a: "The library's row gives no time — only the slow lean. In practice most people hold twenty to thirty seconds a side and repeat two or three times; let the stretch arrive before you start counting." },
        { q: "Should my arm be straight on the wall?", a: "No. The row specifies a bent arm; the bent elbow keeps the lat in the stretch and the shoulder joint out of it. A straight arm on a wall is a different stretch." },
        { q: "What is the difference between the wall and the chair version?", a: "The chair stretch reaches the arm overhead and bends the body sideways; this one fixes the arm low and bent and leans the torso toward it. Both lengthen the lat — the wall version is easier to control because the feet set the lean." },
      ],
      ar: [
        { q: "كم أثبت في إطالة الظهرية بذراع واحدة؟", a: "لا يعطي الصف زمنًا — الانحناء البطيء فقط. وفي الممارسة يثبت أغلب الناس من عشرين إلى ثلاثين ثانية لكل جانب ويعيدون مرتين أو ثلاثًا؛ دع التمدد يصل قبل أن تبدأ العد." },
        { q: "هل تكون ذراعي مستقيمة على الجدار؟", a: "لا. يحدد الصف ذراعًا مثنية؛ فالمرفق المثني يبقي الظهرية في التمدد ومفصل الكتف خارجه. والذراع المستقيمة على الجدار إطالة مختلفة." },
        { q: "ما الفرق بين نسخة الجدار ونسخة الكرسي؟", a: "نسخة الكرسي ترفع الذراع فوق الرأس وتثني الجسم جانبيًا؛ وهذه تثبت الذراع منخفضة ومثنية وتميل الجذع نحوها. كلتاهما تمدد الظهرية — ونسخة الجدار أسهل ضبطًا لأن القدمين هما التي تحدد الانحناء." },
      ],
    },
    links: [
      { hrefEn: "/exercises/chair-lower-back-stretch", hrefAr: "/ar/exercises/chair-lower-back-stretch", labelEn: "Chair lower back stretch — the seated lat stretch", labelAr: "إطالة أسفل الظهر بالكرسي — إطالة الظهرية جالسًا" },
      { hrefEn: "/exercises/calf-stretch-elbows-against-wall", hrefAr: "/ar/exercises/calf-stretch-elbows-against-wall", labelEn: "Calf stretch elbows against wall — same stance, other muscle", labelAr: "إطالة السمانة بالمرفقين على الحائط — الوقفة نفسها وعضلة أخرى" },
      { hrefEn: "/programs/gym-ppl-intermediate", hrefAr: "/ar/programs/gym-ppl-intermediate", labelEn: "Intermediate PPL program", labelAr: "برنامج الدفع/السحب/الأرجل المتوسط" },
    ],
  },

  "standing-pelvic-tilt": {
    intro: {
      en: "The standing pelvic tilt is the smallest movement on this page list and probably the most useful: rock the pelvis forward and backward a few times, then hold with the tailbone forward. The library's three steps set it up — feet hip-distance apart, knees bent slightly so they stay soft and springy, then the rock before the hold. Nothing else in the back family teaches the difference between an arched and a tucked pelvis so plainly, and that difference is what a neutral lower back is built on. It is graded beginner, needs no equipment, and can be done in the time it takes to read this paragraph.",
      ar: "ميل الحوض واقفًا هو أصغر حركة في هذه القائمة وربما أكثرها نفعًا: حرّك الحوض للأمام والخلف مرات قليلة، ثم اثبت والذيل للأمام. وخطوات المكتبة الثلاث تقيمه — القدمان على مسافة الوركين، والركبتان مثنيتان قليلًا لتبقيا ناعمتين مطاطتين، ثم التأرجح قبل التثبيت. ولا شيء آخر في عائلة الظهر يعلّم الفرق بين حوض مقوّس وحوض مُدخل بهذا الوضوح، وهذا الفرق هو ما يُبنى عليه الظهر السفلي المحايد. وتصنفه المكتبة للمبتدئين، ولا تحتاج إلى عتاد، ويمكن أداؤه في زمن قراءة هذه الفقرة.",
    },
    sections: {
      en: {
        muscles: "The library bills the lower back primary with the glutes as the secondary, and the tilt explains why they belong together. Rolling the pelvis forward and back takes the lumbar spine from a gentle arch to a flat, tucked position; holding the tailbone forward keeps the erectors beside the lumbar spine at their longest, which is the stretch the page is named for. The glutes do the tucking — they roll the pelvis under — and stay lightly contracted for the hold. The soft, springy knees the row asks for keep the hamstrings from pulling the pelvis back into its arch, which is why locked knees make the tilt almost impossible.",
        mistakes: [
          { error: "Doing the tilt on locked, straight knees.", fix: "Soften the knees as the row says — with the legs straight the back of the thigh holds the pelvis in its arched position and the tuck has nowhere to go." },
          { error: "Leaning the upper body back and forth instead of moving the pelvis.", fix: "Rest a hand on each hip bone and watch them tilt — the ribs stay stacked over the pelvis and only the bowl of the pelvis rolls." },
          { error: "Skipping the rock and jumping straight to the hold.", fix: "The row suggests moving the pelvis forward and backward a few times first; the rock teaches both ends of the range so the hold lands in the right place." },
          { error: "Clenching the glutes hard and holding the breath.", fix: "The hold is gentle — a light tuck with steady breathing is the stretch; a hard squeeze turns a mobility drill into a cramp." },
        ],
        alternatives: "Cat stretch is the floor version of the same tuck — on all fours the belly pulls in and the spine rounds, which takes the lower back further than the standing tilt can. Pelvic tilt into bridge adds the hip lift on top of the tuck for the next stage. Lying on the back with the knees bent is the classic way to learn the tilt, and a chair works too: sit tall and roll the pelvis under against the seat.",
        progression: "The rock comes first: eight to ten slow repetitions forward and back until both ends of the range feel familiar. Then hold the tailbone-forward position for five seconds and release, repeating until the position is easy to find without looking down. Longer holds of ten to fifteen seconds follow, and the final step is carrying the tuck into other positions — a bridge, a squat, or the setup of any lift — wherever a neutral lower back is wanted.",
        programming: "The row prescribes no count, so a common practice is eight to ten rocks followed by two or three holds of five to ten seconds, once or twice a day. It belongs at the very start of a warm-up, before any lifting, and is equally useful after long sitting. Breathe steadily throughout — out as the tailbone tucks, in as it releases. Our home core program uses it as the first drill of its sessions.",
        safety: "This is a control drill with a small range, not a stretch to push through. Keep the tuck gentle and the knees soft; if the lower back pinches at either end of the rock, shorten the range rather than forcing it. Anyone who feels tingling or numbness in the legs while holding should release at once and stand up straight.",
      },
      ar: {
        muscles: "تسجل المكتبة أسفل الظهر عضلةً أساسية والألويات مساعدة، والميل يفسر سبب انتمائهما معًا. فتحريك الحوض للأمام والخلف ينقل الفقرات القطنية من تقويس خفيف إلى وضع مسطح مُدخل؛ وتثبيت الذيل للأمام يبقي العضلات الباسرة بمحاذاة الفقرات القطنية في أطول وضع لها، وهو التمدد الذي تحمل الصفحة اسمه. والألويات تقوم بالإدخال — فهي تدير الحوض تحت الجسم — وتبقى منقبضة انقباضًا خفيفًا أثناء التثبيت. والركبتان الناعمتان المطاطتان التي يطلبهما الصف تمنعان عضلات مؤخرة الفخذ من سحب الحوض إلى تقويسه، ولهذا تجعل الركبتان المقفلتان الميل شبه مستحيل. ووقوف القدمان على مسافة الوركين يمنح قاعدة ثابتة يتحرك فوقها وعاء الحوض دون أن يضطر الجسم إلى التمايل.",
        mistakes: [
          { error: "أداء الميل على ركبتين مقفلتين مستقيمتين.", fix: "ليّن الركبتين كما يقول الصف — فمع ساقين مستقيمتين يمسك مؤخرة الفخذ الحوض في وضعه المقوّس ولا يجد الإدخال مكانًا يذهب إليه." },
          { error: "إمالة أعلى الجسم أمامًا وخلفًا بدل تحريك الحوض.", fix: "ضع يدًا على كل عظم ورك وراقبهما يميلان — تبقى الأضلاع فوق الحوض ويدور وعاء الحوض وحده." },
          { error: "تخطي التأرجح والقفز إلى التثبيت مباشرة.", fix: "يقترح الصف تحريك الحوض للأمام والخلف مرات قليلة أولًا؛ فالتأرجح يعلّم طرفي المدى كليهما حتى يقع التثبيت في المكان الصحيح." },
          { error: "عصر الألويات بقوة وحبس النفس.", fix: "التثبيت لطيف — إدخال خفيف مع تنفس منتظم هو الإطالة؛ والعصر القوي يحول تمرين المرونة إلى تشنج." },
        ],
        alternatives: "إطالة القطة هي نسخة الأرض للإدخال نفسه — ففي الارتكاز الرباعي يُسحب البطن ويتقوس العمود، وهذا يأخذ أسفل الظهر إلى أبعد مما يستطيعه الميل الواقف. وميل الحوض إلى الجسر يضيف رفع الورك فوق الإدخال للمرحلة التالية. والاستلقاء على الظهر والركبتان مثنيتان هو الطريقة الكلاسيكية لتعلم الميل، وينفع الكرسي أيضًا: اجلس منتصبًا وأدخل الحوض تحتك على المقعد.",
        progression: "التأرجح أولًا: من ثمان إلى عشر تكرارات بطيئة أمامًا وخلفًا حتى يصبح طرفا المدى مألوفين. ثم ثبّت وضع الذيل للأمام خمس ثوانٍ وأطلق، وكرر حتى يصبح العثور على الوضع سهلًا دون النظر إلى الأسفل. وبعد ذلك تأتي تثبيتات أطول من عشر إلى خمس عشرة ثانية، والخطوة الأخيرة حمل الإدخال إلى أوضاع أخرى — الجسر، أو القرفصاء، أو الاستعداد لأي رفعة — حيثما كان الظهر السفلي المحايد مطلوبًا.",
        programming: "لا يحدد الصف عددًا، لذا فالممارسة الشائعة من ثمان إلى عشر تأرجحات يعقبها تثبيتان أو ثلاثة مدة كل منها من خمس إلى عشر ثوانٍ، مرة أو مرتين يوميًا. ومكانه بداية الإحماء قبل أي رفع، وهو نافع كذلك بعد جلوس طويل. وتنفّس بانتظام طوال الوقت — زفير مع إدخال الذيل وشهيق مع إطلاقه. وبرنامج تخصص الجذع المنزلي لدينا يستعمله تمرينًا أولًا في جلساته. وأمام المرآة يسهل في أول جلسات التعلم رؤية الفرق بين التقوس والإدخال، ثم يُستغنى عنها حين يصبح الإحساس بالوضع داخليًا.",
        safety: "هذا تمرين تحكم بمدى صغير، لا إطالة تُدفع بالقوة. أبقِ الإدخال لطيفًا والركبتين مرنتين؛ وإن قرص أسفل الظهر عند أي طرف من التأرجح فقصّر المدى بدل أن تفرضه. ومن يشعر بوخزة أو تنميل في الساقين أثناء التثبيت فليطلق فورًا وليقف منتصبًا. وتجنب القفز بين طرفي المدى؛ فالحركة المتأنية هي التي تعلّم الجسم الفرق بين الوضعين.",
      },
    },
    faq: {
      en: [
        { q: "What does the standing pelvic tilt actually stretch?", a: "The muscles of the lower back, which lengthen as the tailbone tucks under and the lumbar arch flattens; the glutes contract to make that happen. The library lists both for exactly that reason." },
        { q: "How is it different from the cat stretch?", a: "The cat stretch rounds the whole spine on all fours and holds for fifteen seconds; the standing tilt moves only the pelvis, in a small range, and is done upright. The tilt is the learning drill; the cat is the deeper stretch." },
        { q: "Should I do it before or after training?", a: "Before — it is a control drill that sets a neutral pelvis, which is useful at the start of a session. It also helps after long periods of sitting, at any time of day." },
        { q: "Why are my knees slightly bent?", a: "Straight knees pull the hamstrings taut, which drags the pelvis into its arch and stops it from tucking under; the soft, springy bend the row asks for frees the pelvis to move." },
      ],
      ar: [
        { q: "ما الذي تمدده فعليًا إطالة ميل الحوض واقفًا؟", a: "عضلات أسفل الظهر، وهي تطول مع إدخال الذيل وتسطيح التقوس القطني؛ والألويات تنقبض لتحقيق ذلك. ولهذا تسجلهما المكتبة معًا." },
        { q: "كيف تختلف عن إطالة القطة؟", a: "إطالة القطة تقوّس العمود كله في الارتكاز الرباعي وتثبت خمس عشرة ثانية؛ أما الميل الواقف فيحرك الحوض وحده بمدى صغير وفي وضع قائم. فالميل تمرين التعلم، والقطة الإطالة الأعمق." },
        { q: "هل أؤديها قبل التمرين أم بعده؟", a: "قبله — فهو تمرين تحكم يضبط حوضًا محايدًا، وهذا نافع في بداية الجلسة. وينفع أيضًا بعد فترات طويلة من الجلوس، في أي وقت من اليوم." },
        { q: "لماذا تكون ركبتيّ مثنيتين قليلًا؟", a: "لأن الركبتين المستقيمتين تشدّان مؤخرة الفخذ، فيُسحب الحوض إلى التقوس ولا يستطيع أن يدخل تحت الجسم؛ والتليين الذي يطلبه الصف يحرر الحوض ليتحرك." },
      ],
    },
    links: [
      { hrefEn: "/exercises/pelvic-tilt-into-bridge", hrefAr: "/ar/exercises/pelvic-tilt-into-bridge", labelEn: "Pelvic tilt into bridge — the next stage", labelAr: "ميل الحوض إلى الجسر — المرحلة التالية" },
      { hrefEn: "/exercises/cat-stretch", hrefAr: "/ar/exercises/cat-stretch", labelEn: "Cat stretch — the floor version of the tuck", labelAr: "إطالة القطة — نسخة الأرض للإدخال" },
      { hrefEn: "/programs/home-core-specialization", hrefAr: "/ar/programs/home-core-specialization", labelEn: "Home core specialization program", labelAr: "برنامج تخصص الجذع المنزلي" },
    ],
  },
};
