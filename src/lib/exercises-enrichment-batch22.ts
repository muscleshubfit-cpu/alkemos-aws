/**
 * EXERCISES-ENRICHMENT — BATCH 22 (P2-9 tail batch — SEO-GEO-CLOSURE-VERIFY
 * 2026-12-28, batches 17-24; the proven enrichment pattern on EXISTING thin
 * pages, zero new routes).
 *
 * Mobility half #2: one back reach, four core/neck drills and one chest
 * opener (upper-back-stretch · chin-to-chest-stretch · lower-back-curl ·
 * side-neck-stretch · torso-rotation · elbows-back). Every fact quoted about
 * each movement (the thumbs-down clasp and forward reach, the interlocked
 * hands behind the head with the 20-30 second hold, the prone chest lift
 * with no pushing from the arms, the gentle pull on the side of the head,
 * the ball held at arm's length with the eyes on it, the fingers pointing
 * down on the lower back) comes from the exercise's own library row in
 * src/lib/exercises.ts (read through the thin-exercises.json extract);
 * hold times, reps and placement are standard coaching prescription stated
 * as practice guidance.
 */

import type { ExerciseEnrichment } from "@/lib/exercises-enrichment";

export const BATCH_22: Record<string, ExerciseEnrichment> = {
  "upper-back-stretch": {
    intro: {
      en: "Clasp the fingers, point the thumbs down, reach the hands forward and let the shoulders round: that single step, with no position prescribed, is the library's entire upper back stretch, and it works wherever you are. Its subject is the strip of back between the shoulder blades — the part that long hours at a desk pull into a hunch without ever lengthening. The library files it under the mid back and lists the mid back twice, once as primary and once as secondary; the duplication is honest, because the muscles that spread apart when the hands push forward are both the target and the only group involved. No hold time is given; the reach itself is the stretch.",
      ar: "شبّك الأصابع، وجّه الإبهامين إلى الأسفل، ومدّ اليدين أمامًا ودع الكتفين يتقوسان: هذا كل ما في إطالة أعلى الظهر عند المكتبة، خطوة واحدة بلا وضع محدد، فهي تؤدى أينما كنت. وموضوعها الشريط من الظهر بين لوحي الكتف — الجزء الذي تسحبه ساعات المكتب الطويلة إلى انحناءٍ دون أن تمدده أبدًا. وتضعها المكتبة تحت منتصف الظهر، وتسجل منتصف الظهر مرتين، مرة أساسيًا ومرة مساعدًا؛ والتكرار صادق، لأن العضلات التي تتباعد حين تُدفع اليدان أمامًا هي الهدف والمجموعة الوحيدة المعنية في الوقت نفسه. ولا تعطي زمن تثبيت؛ فالمدّ نفسه هو الإطالة.",
    },
    sections: {
      en: {
        muscles: "The mid back owns this stretch in both of the library's columns. When the hands clasp and push forward at chest height, the shoulder blades slide apart around the ribcage, and the rhomboids — the muscles that normally pull the blades toward the spine — are drawn out to their longest position; the mid-traps between the blades lengthen with them. The thumbs-down grip the row specifies rolls the upper arms inward as the hands reach, which is the standard way to keep the stretch between the shoulder blades rather than across the chest. Rounding the shoulders as the hands travel forward is the second half: without the round the blades stay close together and the mid back feels nothing.",
        mistakes: [
          { error: "Pushing the clasped hands down instead of forward.", fix: "Reach out at chest height, away from the body, as the row says; hands that drop toward the waist turn the reach into a shoulder press and the blades stop spreading." },
          { error: "Reaching forward with the chest held proud and the shoulders back.", fix: "Let the upper back round as the hands travel — the row pairs the reach with rounded shoulders, and without the round the shoulder blades never separate." },
          { error: "Pointing the thumbs up or clasping the palms.", fix: "Interlace the fingers and turn the thumbs toward the floor as the library describes; the thumbs-down grip is what aims the stretch between the blades rather than at the chest." },
          { error: "Shrugging the shoulders up toward the ears as you reach.", fix: "Let the shoulders slide down the back while the hands push forward; a shrug shortens the very muscles the stretch is trying to lengthen." },
        ],
        alternatives: "The cat stretch takes the same round onto the floor and carries it down the whole spine, which reaches further than the seated reach can. Elbows back is the counter-move: the hands rest on the lower back and the elbows draw together behind the body to open the chest after it has been closed. Round-the-world shoulder stretch moves the same area in a slow circle. At a desk the reach works against the edge of a table, with the hands pressing lightly into it.",
        progression: "With no hold in the row, the first step is simply finding the stretch between the shoulder blades and holding the reach for ten seconds. Build to twenty or thirty seconds, then add a second and third round. The next rung is reaching the clasped hands slightly toward one side and then the other, which moves the stretch along the mid back. From there the floor-based cat stretch gives a longer round, and elbows-back supplies the opposite movement to finish.",
        programming: "A common practice is two or three holds of ten to thirty seconds, as often as the day allows — this is one of the few stretches that fits a coffee break, a lift ride or the pause between two sets of rows. In a session it sits well after pulling work, when the mid back has been holding the blades together and is ready to spread them. Exhale as the hands reach forward, inhale on the return. The beginner full-body program on this site schedules it after its rowing work.",
        safety: "Keep the reach gentle and the neck long — let the head follow the round slightly but do not jam the chin toward the chest. The stretch should sit between the shoulder blades and across the back of the shoulders; a sharp pinch inside the shoulder joint means the hands are reaching too high or too far. Never bounce the reach, and stop at the first sharp sensation.",
      },
      ar: {
        muscles: "منتصف الظهر يملك هذه الإطالة في عمودَي المكتبة معًا. فحين يتشابك الأصابع وتُدفع اليدان أمامًا عند ارتفاع الصدر، تنزلق لوحتا الكتف بعيدًا عن بعضهما حول جانبي القفص الصدري، وتُسحب العضلات المعينية — التي تجذب اللوحتين نحو العمود عادةً — إلى أطول وضع لها؛ وتتمدد معها الألياف الوسطى لشبه المنحرفة بين اللوحتين. والقبضة بالإبهامين إلى الأسفل التي يحددها الصف تدير أعلى الذراعين إلى الداخل مع المدّ، وهي الطريقة المعتادة لإبقاء التمدد بين لوحي الكتف بدل انتقاله إلى الصدر. وتقويس الكتفين مع تقدم اليدين هو النصف الثاني: فبدون التقوس تبقى اللوحتان متقاربتين ولا يشعر منتصف الظهر بشيء.",
        mistakes: [
          { error: "دفع اليدين المتشابكتين إلى الأسفل بدلًا من الأمام.", fix: "مدّ عند ارتفاع الصدر مبتعدًا عن الجسم كما يقول الصف؛ فاليدان اللتان تنزلان نحو الخصر تحولان المدّ إلى ضغطة كتف وتتوقفان عن التباعد." },
          { error: "المدّ أمامًا والصدر مرفوع والكتفان إلى الخلف.", fix: "دع أعلى الظهر يتقوس مع تقدم اليدين — فالصف يقرن المدّ بتقويس الكتفين، ومن دون التقوس لا تنفصل لوحتا الكتف." },
          { error: "توجيه الإبهامين إلى الأعلى أو شبك الكفين.", fix: "تشابك الأصابع وتوجيه الإبهامين نحو الأرض كما تصف المكتبة؛ فقبضة الإبهامين إلى الأسفل هي ما يوجه الإطالة بين اللوحتين لا إلى الصدر." },
          { error: "هزّ الكتفين إلى الأعلى نحو الأذنين أثناء المدّ.", fix: "دع الكتفين ينزلقان على الظهر بينما تدفع اليدان أمامًا؛ فالهزّ يقصر العضلات التي تحاول الإطالة تمديدها." },
        ],
        alternatives: "إطالة القطة تنقل التقوس نفسه إلى الأرض وتحمله على طول العمود كله، فتصل إلى أبعد مما يصل إليه المدّ جالسًا. والمرفقان للخلف حركة معاكسة: تستريح اليدان على أسفل الظهر ويتقارب المرفقان خلف الجسم لفتح الصدر بعد إغلاقه. وإطالة الكتف الدائرية تحرك المنطقة نفسها في دائرة بطيئة. وعلى المكتب ينفع المدّ على حافة الطاولة، واليدان تضغطان عليها ضغطًا خفيفًا.",
        progression: "بما أن الصف لا يعطي تثبيتًا، فأول خطوة هي العثور على التمدد بين لوحي الكتف وتثبيت المدّ عشر ثوانٍ. ارتقِ إلى عشرين أو ثلاثين ثانية، ثم أضف جولة ثانية وثالثة. والدرجة التالية أن تمدّ اليدين المتشابكتين قليلًا نحو أحد الجانبين ثم الآخر، فينتقل التمدد على طول منتصف الظهر. ومن هناك تعطي إطالة القطة على الأرض تقوسًا أطول، ويؤدي المرفقان للخلف الحركة المعاكسة للختام.",
        programming: "الممارسة الشائعة تثبيتان أو ثلاثة مدة كل منها من عشر إلى ثلاثين ثانية، بقدر ما يسمح اليوم — فهذه من الإطالات القليلة التي تتسع لها استاحة قهوة أو مصعد أو الوقفة بين مجموعتين من السحب. وفي الجلسة توضع بعد عمل السحب، حين يكون منتصف الظهر قد أمسك اللوحتين متقاربتين وصار مستعدًا لتباعدهما. ازفر مع مدّ اليدين أمامًا وخذ النفس عند العودة. وبرنامج الجسم الكامل المنزلي للمبتدئين يجدولها بعد عمل السحب فيه. وبما أن الجلوس الطويل يعيد الكتفين إلى التقارب، فلا بأس من أدائها مرات عدة في اليوم الواحد.",
        safety: "اجعل المدّ لطيفًا والرقبة طويلة — دع الرأس يتبع التقوس قليلًا لكن لا تدفع الذقن نحو الصدر بقوة. وينبغي أن يوضع التمدد بين لوحي الكتف وعلى خلف الكتفين؛ والقرصة الحادة داخل مفصل الكتف معناها أن اليدين تصلان إلى أعلى أو أبعد من اللازم. لا ترتد في المدّ أبدًا، وتوقف عند أول إحساس حاد. وابدأ بمدّ قصير إذا كانت كتفاك متيبستين، ثم زده تدريجيًا.",
      },
    },
    faq: {
      en: [
        { q: "Where should I feel the upper back stretch?", a: "Between the shoulder blades and across the back of the shoulders. If you feel it only in the front of the chest, the thumbs are probably pointing up — turn them down and round the upper back as the hands reach." },
        { q: "How long should I hold it?", a: "The library's step gives no time. Ten to thirty seconds per hold, two or three times, is a common working dose; because it needs no equipment you can repeat it several times a day." },
        { q: "Can I do it sitting at a desk?", a: "Yes — it is designed for exactly that. Sit toward the front of the chair, clasp the fingers with the thumbs down, reach forward and let the shoulders round; the backrest is not needed and the hips can stay still." },
      ],
      ar: [
        { q: "أين أشعر بإطالة أعلى الظهر؟", a: "بين لوحي الكتف وعلى خلف الكتفين. فإن أحسست بها في مقدمة الصدر وحدها فالأرجح أن الإبهامين متجهان إلى الأعلى — وجّههما إلى الأسفل وقوّس أعلى الظهر مع مدّ اليدين." },
        { q: "كم أثبت فيها؟", a: "لا تعطي خطوة المكتبة زمنًا. ومن عشر إلى ثلاثين ثانية لكل تثبيت، مرتين أو ثلاثًا، جرعة عمل شائعة؛ ولأنها لا تحتاج عتادًا يمكنك تكرارها مرات عدة في اليوم." },
        { q: "هل أؤديها جالسًا على مكتب؟", a: "نعم — فهي مصممة لذلك تحديدًا. اجلس إلى مقدمة الكرسي، وشبّك الأصابع بالإبهامين إلى الأسفل، ومدّ أمامًا ودع الكتفين يتقوسان؛ ولا حاجة إلى ظهر الكرسي ويمكن للوركين أن يبقيا ساكنين." },
      ],
    },
    links: [
      { hrefEn: "/exercises/elbows-back", hrefAr: "/ar/exercises/elbows-back", labelEn: "Elbows back — the chest-opening counter-move", labelAr: "المرفقان للخلف — الحركة المعاكسة لفتح الصدر" },
      { hrefEn: "/exercises/round-the-world-shoulder-stretch", hrefAr: "/ar/exercises/round-the-world-shoulder-stretch", labelEn: "Round-the-world shoulder stretch", labelAr: "إطالة الكتف الدائرية" },
      { hrefEn: "/programs/home-beginner-fullbody", hrefAr: "/ar/programs/home-beginner-fullbody", labelEn: "Home beginner full-body program", labelAr: "برنامج الجسم الكامل المنزلي للمبتدئين" },
    ],
  },

  "chin-to-chest-stretch": {
    intro: {
      en: "Sit on the floor, cradle the back of your head in both hands, and let the weight of the arms carry the chin toward the chest: that is the library's chin-to-chest stretch, held for twenty to thirty seconds. It is the forward of the two neck stretches in this library — its sibling, the side neck stretch, tilts the head sideways instead — and it reaches the line that runs from the base of the skull down the back of the neck and into the shoulders. The hand position is written out precisely: fingers interlocked, thumbs pointing down, elbows pointing straight ahead. The grade is beginner, but the coaching matters more here than anywhere else on these pages, because the neck gives its warnings early and should always be listened to.",
      ar: "اجلس على الأرض، واحتضن مؤخرة رأسك بكلتا اليدين، ودع وزن الذراعين يحمل الذقن نحو الصدر: هذه إطالة الذقن إلى الصدر في المكتبة، وتثبت من عشرين إلى ثلاثين ثانية. وهي الإطالة الأمامية من بين إطالتي الرقبة في هذه المكتبة — أما قرينتها، إطالة الرقبة الجانبية، فتميل الرأس جانبيًا — وتصل إلى الخط الذي يجري من قاعدة الجمجمة أسفل مؤخرة الرقبة إلى الكتفين. ووضع اليدين مكتوب بدقة: أصابع متشابكة، وإبهامان إلى الأسفل، ومرفقان موجهان إلى الأمام مباشرة. والتصنيف للمبتدئين، لكن التوجيه هنا أهم منه في أي صفحة أخرى من هذه الصفحات، لأن الرقبة تحذر مبكرًا وينبغي أن تُسمع دائمًا.",
    },
    sections: {
      en: {
        muscles: "The neck is the library's primary muscle and the traps the secondary, and the two meet at the back of the skull. As the head tips forward, the muscles that hold the head upright at the back of the neck — the extensors running from the skull down to the upper spine — lengthen along their whole line; the upper fibres of the trapezius, which climb from the shoulder blade to the skull, stretch with them. The interlocked fingers form a cradle rather than a handle: the arms' own weight is meant to do most of the pulling, and the elbows pointing forward keep the arms over the head instead of flaring wide. Keeping the back tall makes sure the stretch lands in the neck rather than being shared with a rounded upper back.",
        mistakes: [
          { error: "Yanking the head down with the hands.", fix: "Let the hands cradle the skull and the weight of the arms do the work; the row says pull slowly, and a hard pull takes the stretch past what the neck is ready to give." },
          { error: "Rounding the whole back to get the chin closer.", fix: "Sit tall and let only the head move; a collapsed chest steals the stretch into the upper back and the neck gets less, not more." },
          { error: "Lifting the shoulders toward the ears as the hands settle.", fix: "Draw the shoulder blades down before you tip the head — lifted shoulders shorten the upper traps and cancel half the stretch." },
          { error: "Holding the breath or bouncing at the bottom.", fix: "Breathe out as the chin travels down, hold still for the row's twenty to thirty seconds, and release slowly; bouncing is the one thing a neck stretch never forgives." },
        ],
        alternatives: "The side neck stretch is the other direction — ear toward shoulder while a hand rests lightly on the side of the head — and the two are usually done together. Sitting on a chair instead of the floor makes no difference to the neck and is easier for anyone who cannot get down comfortably. Neck SMR uses a roller or a ball on the same muscles, and the isometric neck exercise for front and back strengthens them after they have been stretched. A hands-free version, simply letting the chin drop under its own weight, is the gentlest place to start.",
        progression: "The row's range is twenty to thirty seconds, so start at twenty and build to thirty before adding a second or third hold. With the hands-free version as the base, the cradled version adds the weight of the arms; from there a slight extra pressure from the little fingers — never a pull — deepens the stretch a little more. Beyond thirty seconds the better step is variety: alternate the forward stretch with the side neck stretch so the whole neck is covered.",
        programming: "Two or three holds of twenty to thirty seconds, repeated once or twice a day, follow the row's own numbers. It belongs in a cool-down, after training or after a long spell at a screen, when the neck is warm; as a warm-up it should be the hands-free version only. Breathe out into the stretch and keep the shoulders down throughout. Pair it with the side neck stretch so both directions get equal time.",
        safety: "The neck is the one area where force is never appropriate. Pull slowly, as the row says, and let the hands cradle rather than haul. Stop at the first sign of tingling, numbness or dizziness, and come out of the stretch slowly and fully before moving the head again. Do not bounce, and do not push through pain — a neck stretch that hurts is either being done wrong or is not wanted today. Anyone with a diagnosed neck condition should ask a qualified professional before stretching the neck at all.",
      },
      ar: {
        muscles: "الرقبة هي العضلة الأساسية في المكتبة وشبه المنحرفة مساعد، والاثنان يلتقيان عند مؤخرة الجمجمة. فمع ميل الرأس أمامًا تتمدد العضلات التي ترفع الرأس في مؤخرة الرقبة — الباسرات التي تجري من الجمجمة إلى أعلى العمود — على طول خطها كله؛ وتمتد معها الألياف العليا لشبه المنحرفة الصاعدة من لوح الكتف إلى الجمجمة. والأصابع المتشابكة تصنع مهدًا لا مقبضًا: وزن الذراعين هو المفترض أن يقوم بأغلب السحب، وتوجيه المرفقين أمامًا يبقي الذراعين فوق الرأس بدل تفتيحهما. وإبقاء الظهر طويلًا يضمن أن تهبط الإطالة في الرقبة لا أن تتقاطع مع أعلى ظهر مقوّس.",
        mistakes: [
          { error: "شدّ الرأس إلى الأسفل باليدين بعنف.", fix: "دع اليدين يحتضنان الجمجمة ووزن الذراعين يقوم بالعمل؛ فالصف يقول اسحب ببطء، والشد القوي يأخذ الإطالة إلى أبعد مما تستعد الرقبة لمنحه." },
          { error: "تقويس الظهر كله لتقريب الذقن أكثر.", fix: "اجلس طويلًا ودع الرأس وحده يتحرك؛ فالصدر المنهار يسرق الإطالة إلى أعلى الظهر فتحصل الرقبة على أقل لا أكثر." },
          { error: "رفع الكتفين نحو الأذنين مع استقرار اليدين.", fix: "أنزل لوحي الكتف قبل أن تميل الرأس — فالكتفان المرفوعان يقصران شبه المنحرفة العليا ويلغيان نصف الإطالة." },
          { error: "حبس النفس أو الارتداد في القاع.", fix: "ازفر مع نزول الذقن، واثبت ساكنًا مدة العشرين إلى الثلاثين ثانية التي يحددها الصف، وأطلق ببطء؛ فالارتداد الشيء الوحيد الذي لا تسامح فيه إطالة الرقبة." },
        ],
        alternatives: "إطالة الرقبة الجانبية هي الاتجاه الآخر — الأذن نحو الكتف مع سحب لطيف على جانب الرأس — ويؤدى الاثنان عادة معًا. والجلوس على كرسي بدل الأرض لا يغير شيئًا في الرقبة وأيسر لمن لا يستطيع النزول بارتياح. ويستعمل فوم رولر للرقبة أسطوانة أو كرة على العضلات نفسها، وتمرين رقبة ثابت أمامًا وخلفًا يقويها بعد إطالتها. والنسخة بلا يدين، بترك الذقن يهبط تحت وزنه فقط، هي ألطف نقطة بداية. ومن يجد الأرض صلبة يجلس على وسادة مطوية كي يبقى الظهر طويلًا بلا جهد إضافي.",
        progression: "مدى الصف من عشرين إلى ثلاثين ثانية، فابدأ بالعشرين وارتقِ إلى الثلاثين قبل أن تضيف تثبيتًا ثانيًا أو ثالثًا. ومع النسخة بلا يدين أساسًا، تضيف النسخة المحتضنة وزن الذراعين؛ ومن هناك تضيف ضغطة خفيفة من الخنصرين — لا شدّ — تعمّق الإطالة قليلًا. وما بعد الثلاثين ثانية الخطوة الأفضل هي التنوع: بدّل بين الإطالة الأمامية وإطالة الرقبة الجانبية حتى تغطى الرقبة كلها.",
        programming: "تثبيتان أو ثلاثة مدة كل منها من عشرين إلى ثلاثين ثانية، بجلسة أو جلستين يوميًا — وهي أرقام الصف نفسها. ومكانها التهدئة، بعد التمرين أو بعد وقت طويل أمام الشاشة، حين تكون الرقبة دافئة؛ أما في الإحماء فتكون النسخة بلا يدين فقط. ازفر وأنت تمدد وأبقِ الكتفين منزلين طوال الوقت، وزوّجها بإطالة الرقبة الجانبية حتى ينال كل اتجاه نصيبه.",
        safety: "الرقبة هي المنطقة الوحيدة التي لا تناسبها القوة أبدًا. اسحب ببطء كما يقول الصف، ودع اليدين يحتضنان لا تشدّان. توقف عند أول علامة على تنميل أو خدر أو دوار، واخرج من الإطالة ببطء وتمامًا قبل تحريك الرأس ثانية. لا ترتدّ، ولا تتجاوز الألم — فإطالة الرقبة المؤلمة تؤدى خطأً أو غير مرغوبة اليوم. ومن لديه تشخيص طبي في الرقبة فليسأل مختصًا مؤهلًا قبل إطالتها على الإطلاق.",
      },
    },
    faq: {
      en: [
        { q: "How far down should my chin go?", a: "Only as far as it travels with the weight of the arms and a slow, gentle pull — the row gives no target. The stretch should be felt at the back of the neck and into the shoulders, never as pain." },
        { q: "Should I use my hands to pull?", a: "Gently. The library's hand position — fingers interlocked at the back of the head, thumbs down, elbows forward — is a cradle that adds the weight of the arms; the hands guide rather than haul." },
        { q: "What is the difference between this and the side neck stretch?", a: "Direction. This one tips the head forward and stretches the back of the neck and the upper traps; the side neck stretch tilts the head toward a shoulder and stretches the side of the neck. Doing both covers the neck evenly." },
      ],
      ar: [
        { q: "كم ينزل ذقني؟", a: "بقدر ما يهبط تحت وزن الذراعين وسحب بطيء لطيف — ولا يحدد الصف هدفًا. ويُحسّ التمدد في مؤخرة الرقبة وامتدادًا إلى الكتفين، لا كألم." },
        { q: "هل أستعمل يديّ في الشد؟", a: "بلطف. وضع اليدين في المكتبة — أصابع متشابكة خلف الرأس، الإبهامان إلى الأسفل، المرفقان أمامًا — مهد يضيف وزن الذراعين؛ فاليدان توجّهان لا تشدّان." },
        { q: "ما الفرق بينها وبين إطالة الرقبة الجانبية؟", a: "الاتجاه. هذه تميل الرأس أمامًا وتشد مؤخرة الرقبة وشبه المنحرفة العليا؛ وإطالة الرقبة الجانبية تميل الرأس نحو كتف وتشد جانب الرقبة. وأداء الاثنتين يغطي الرقبة بالتساوي. والبدء بالأمامية ثم الجانبية ترتيب مريح لكثير من الناس." },
      ],
    },
    links: [
      { hrefEn: "/exercises/side-neck-stretch", hrefAr: "/ar/exercises/side-neck-stretch", labelEn: "Side neck stretch — the sideways direction", labelAr: "إطالة الرقبة الجانبية — الاتجاه الجانبي" },
      { hrefEn: "/exercises/isometric-neck-exercise-front-and-back", hrefAr: "/ar/exercises/isometric-neck-exercise-front-and-back", labelEn: "Isometric neck exercise — front and back", labelAr: "تمرين رقبة ثابت أمامًا وخلفًا" },
      { hrefEn: "/blog/warm-up-before-lifting-5min-routine", hrefAr: "/ar/blog/best-dynamic-stretching-before-gym", labelEn: "The five-minute warm-up routine", labelAr: "الإطالات الديناميكية قبل التمرين" },
    ],
  },

  "lower-back-curl": {
    intro: {
      en: "Lie face down with the arms out to the sides, lift the chest off the floor with the muscles of the lower back, keep the head up, and repeat ten to twenty times: that is the library's lower back curl. It is the only movement on these pages that strengthens rather than stretches the lower back, and the only one that forbids the arms from helping. The library files it under the core with the abs as the primary muscle, while the step itself names the lower-back muscles as the engine — both are true at once, and this page explains how. Ten to twenty slow reps, no equipment, and a range that stays small on purpose: it is a strength drill for the back's most neglected region.",
      ar: "استلقِ على بطنك والذراعان إلى الجانبين، وارفع صدرك عن الأرض بعضلات أسفل الظهر، وأبقِ رأسك مرفوعًا، وكرر من عشر إلى عشرين مرة: هذا هو كرانش أسفل الظهر عند المكتبة. وهو الحركة الوحيدة في هذه الصفحات التي تقوّي أسفل الظهر بدل أن تمدده، والوحيدة التي تمنع الذراعين من المساعدة. وتضعها المكتبة تحت مسمى البطن والبطن عضلة أساسية، بينما تسمّي الخطوة نفسها عضلات أسفل الظهر محرّكًا — وكلاهما صادق في الوقت نفسه، وهذه الصفحة تشرح كيف. ومن عشر إلى عشرين تكرارًا بطيئًا، بلا عتاد، وبمدى يبقى صغيرًا عن قصد: فهو تمرين قوة للمنطقة الأكثر إهمالًا في الظهر.",
    },
    sections: {
      en: {
        muscles: "The step says it plainly: using the lower back muscles, extend the spine. The erectors that run up either side of the lumbar spine contract to lift the ribcage off the floor, working against gravity in a movement the body rarely performs outside training. The library's primary billing goes to the abs, and the front of the trunk earns it in a supporting way — the abdominal wall stays braced against the floor so the pelvis does not tip and the lift comes from the spine rather than from a push. The arms are deliberately taken out of the job; with them out to the sides and idle, the lower back cannot hide behind a press. Keeping the head up, as the row insists, keeps the neck long and in line with the upper back rather than letting it hang.",
        mistakes: [
          { error: "Pushing the chest up with the hands.", fix: "The row forbids it — turn the palms up or lift the hands a centimetre off the floor so the arms cannot help; if the chest rises only with the hands pressing, the lower back is doing nothing." },
          { error: "Jerking the chest up with momentum.", fix: "Lift on a two-count, pause a breath at the top, and lower on a two-count; a fast snap uses elasticity, not muscle, and the lower back gets a fraction of the work." },
          { error: "Letting the head hang or craning the neck back.", fix: "Keep the head up as the library says, with the gaze on the floor a hand's length ahead so the neck stays long rather than folded or kinked." },
          { error: "Holding the breath during the lift.", fix: "Exhale as the chest rises and inhale on the way down; a held breath turns a gentle drill into a strain." },
        ],
        alternatives: "Superman, on its own page, is the bigger version — arms and legs lift with the chest, and the library gives it a two-second hold — for when twenty curls stop being enough. Hyperextensions move the same lift onto a bench with the feet anchored. Cat stretch is the counter-move: after the back has been extended repeatedly, a round in the other direction brings it back to neutral. Anyone who cannot lie on the floor can do a standing version, lifting the chest with the hands resting on the lower back.",
        progression: "The row's range is ten to twenty repetitions, and the first progression is simply travelling from one end to the other with clean form. Then add a pause of two or three seconds at the top of each lift before lowering. The next rung is superman, where the arms and legs join the lift and the load on the lower back grows. Advanced trainees slow the descent to a three-count or move to the bench hyperextension for a longer range.",
        programming: "Ten to twenty repetitions, one or two sets, is the library's prescription. It works as activation at the start of a session, before a hinge or a row, to switch on the muscles that will hold the spine; it also works at the end, paired with the cat stretch so extension and flexion cancel out. Keep every rep slow and stop the set when the range starts to shrink — a short clean set is worth more than a long tired one. It fits naturally at the start of any of the beginner programs on this site, before the hinge work begins.",
        safety: "Keep the range small and the lift slow — the chest only needs to clear the floor by a few centimetres for the lower back to work. Never bounce at the top, never push with the hands, and stop the set at the first sharp pain, tingling or numbness in the back or legs. If the lower back feels compressed rather than worked, the lift is too high or too fast. Finish with the cat stretch to bring the spine back to neutral.",
      },
      ar: {
        muscles: "تقول الخطوة بوضوح: باستخدام عضلات أسفل الظهر، مدّ العمود الفقري. فالعضلات الباسرة التي تجري على جانبي الفقرات القطنية تنقبض لترفع القفص الصدري عن الأرض، وتعمل ضد الجذب في حركة نادرًا ما يؤديها الجسم خارج التمرين. وتذهب الفاتورة الأساسية في المكتبة إلى البطن، ومقدمة الجذع تكسبها بطريقة مساندة — فجدار البطن يبقى مشدودًا إلى الأرض كي لا يميل الحوض، ويأتي الرفع من العمود لا من دفعة. والذراعان خارجتا العمل عمدًا؛ فمع وجودهما إلى الجانبين خاملتين لا يستطيع أسفل الظهر الاختباء خلف ضغطة. وإبقاء الرأس مرفوعًا، كما يصرّ الصف، يبقي الرقبة طويلة على خط أعلى الظهر بدل تركها متدلية.",
        mistakes: [
          { error: "دفع الصدر للأعلى باليدين.", fix: "ينهى الصف عن ذلك — اقلب الكفين إلى الأعلى أو ارفع اليدين سنتيمترًا عن الأرض كي لا تستطيع الذراعان المساعدة؛ فإن ارتفع الصدر بالضغط على اليدين وحده فأسفل الظهر لا يعمل شيئًا." },
          { error: "اندفاع الصدر للأعلى بالزخم.", fix: "ارفع على عدّتين، وتوقف نفسًا في الأعلى، وأنزل على عدّتين؛ فالاندفاع السريع يستعمل المرونة لا العضلة، ولا ينال أسفل الظهر إلا جزءًا من العمل." },
          { error: "إسقاط الرأس أو ثني الرقبة إلى الخلف.", fix: "أبقِ رأسك مرفوعًا كما تقول المكتبة، والنظر إلى الأرض على بعد طول كف أمامك، لتبقى الرقبة طويلة لا مطوية ولا مكسورة." },
          { error: "حبس النفس أثناء الرفع.", fix: "ازفر مع ارتفاع الصدر وخذ النفس في النزول؛ فالنفس المحبوس يحول تمرينًا لطيفًا إلى إجهاد." },
        ],
        alternatives: "سوبرمان، في صفحته، النسخة الأكبر — ترتفع الذراعان والساقان مع الصدر، وتعطيه المكتبة تثبيتًا لثانيتين — لحين لا يكفي فيها عشرون تكرارًا. وهايبر إكستنشن تنقل الرفع نفسه إلى مقعد والقدمان مثبتتان. وإطالة القطة حركة معاكسة: فبعد مدّ الظهر مرارًا يعيده تقويس في الاتجاه الآخر إلى الحياد. ومن لا يستطيع الاستلقاء على الأرض يؤدي نسخة واقفة، يرفع فيها الصدر واليدان تستريحان على أسفل الظهر.",
        progression: "مدى الصف من عشر إلى عشرين تكرارًا، وأول تقدم هو ببساطة السير من طرف إلى الآخر بأداء نظيف. ثم أضف توقفًا من ثانيتين أو ثلاث في قمة كل رفعة قبل النزول. والدرجة التالية سوبرمان، حيث تنضم الذراعان والساقان إلى الرفع فيزداد الحمل على أسفل الظهر. ويبطئ المتقدمون النزول إلى ثلاث عدّات أو ينتقلون إلى هايبر إكستنشن على المقعد لمدى أطول.",
        programming: "من عشر إلى عشرين تكرارًا، في مجموعة أو مجموعتين، هي وصفة المكتبة. ينفع كتنشيط في بداية الجلسة، قبل رفعة من الأرض أو سحب، لإيقاظ العضلات التي ستحفظ العمود؛ وينفع أيضًا في النهاية مقترنًا بإطالة القطة حتى يلغي المدّ والانثناء بعضهما بعضًا. أبقِ كل تكرار بطيئًا وأوقف المجموعة حين يبدأ المدى في الانكماش — فالمجموعة القصيرة النظيفة خير من الطويلة المتعبة. وهو ينسجم طبيعيًا في بداية أي من برامج المبتدئين على هذا الموقع قبل عمل الرفع من الأرض.",
        safety: "أبقِ المدى صغيرًا والرفع بطيئًا — فالصدر لا يحتاج إلى الارتفاع عن الأرض أكثر من سنتيمترات قليلة حتى يعمل أسفل الظهر. لا ترتد في الأعلى أبدًا، ولا تدفع بيديك، وأوقف المجموعة عند أول ألم حاد أو وخزة أو تنميل في الظهر أو الساقين. وإن شعرت في أسفل الظهر بانضغاط لا بعمل، فالرفع أعلى أو أسرع من اللازم. وأنهِ بإطالة القطة لإعادة العمود إلى الحياد.",
      },
    },
    faq: {
      en: [
        { q: "Is the lower back curl a stretch or a strength exercise?", a: "A strength exercise. The row asks for ten to twenty repetitions of lifting the chest with the lower-back muscles, with no hold — the opposite of a stretch. The cat stretch is the flexibility partner and makes a good follow-up." },
        { q: "Why are my arms out to the sides?", a: "So they cannot help. The library says not to push with the arms; placing them out to the sides makes the lower back do all the lifting. Turning the palms up is a useful reminder." },
        { q: "How high should my chest come off the floor?", a: "Only a few centimetres — enough to feel the lower back working. Height is not the goal; a slow, controlled lift with the head up is. If the lift becomes a big arch, lower the range." },
      ],
      ar: [
        { q: "هل كرانش أسفل الظهر إطالة أم تمرين قوة؟", a: "تمرين قوة. يطلب الصف من عشر إلى عشرين تكرارًا من رفع الصدر بعضلات أسفل الظهر بلا تثبيت — وهذا نقيض الإطالة. وإطالة القطة قرينة المرونة وتليق بأن تؤدى بعده." },
        { q: "لماذا تكون ذراعاي إلى الجانبين؟", a: "كي لا تستطيعا المساعدة. تقول المكتبة لا تستخدم الذراعين للدفع؛ ووضعهما إلى الجانبين يجعل أسفل الظهر يقوم بالرفع كله. وقلب الكفين إلى الأعلى تذكير نافع." },
        { q: "كم يرتفع صدري عن الأرض؟", a: "سنتيمترات قليلة فقط — بما يكفي لتشعر بعمل أسفل الظهر. الارتفاع ليس الهدف؛ فالهدف رفع بطيء مضبوط والرأس مرفوع. فإن تحول الرفع إلى تقويس كبير فقلّل المدى." },
      ],
    },
    links: [
      { hrefEn: "/exercises/superman", hrefAr: "/ar/exercises/superman", labelEn: "Superman — the bigger lift", labelAr: "سوبرمان — الرفعة الأكبر" },
      { hrefEn: "/exercises/cat-stretch", hrefAr: "/ar/exercises/cat-stretch", labelEn: "Cat stretch — the counter-move", labelAr: "إطالة القطة — الحركة المعاكسة" },
      { hrefEn: "/programs/home-beginner-fullbody", hrefAr: "/ar/programs/home-beginner-fullbody", labelEn: "Home beginner full-body program", labelAr: "برنامج الجسم الكامل المنزلي للمبتدئين" },
    ],
  },

  "side-neck-stretch": {
    intro: {
      en: "Drop the shoulders, tip one ear toward the shoulder on the same side, and rest a hand on the side of the head to add a gentle pull: the library's side neck stretch is two steps and no equipment. Where the chin-to-chest stretch lengthens the back of the neck, this one lengthens its side — the line from behind the ear down to the collarbone and the top of the shoulder blade. The row gives no hold time and no number of repetitions, which is honest: the neck decides how long a stretch lasts, and the hand only ever assists. The library bills the neck alone, with no secondary muscles, and grades the movement beginner.",
      ar: "أنزل الكتفين، واملُ أذنًا نحو الكتف من الجهة نفسها، وضع يدًا على جانب الرأس لتضيف سحبًا لطيفًا: إطالة الرقبة الجانبية في المكتبة خطوتان ولا عتاد لها. فحيث تمدد إطالة الذقن إلى الصدر مؤخرة الرقبة، تمدد هذه جانبها — الخط من خلف الأذن نزولًا إلى الترقوة وقمة لوح الكتف. ولا يعطي الصف زمن تثبيت ولا عدد تكرارات، وهذا صادق: فالرقبة هي التي تقرر كم تدوم الإطالة، واليد لا تزيد على المساعدة. وتسجل المكتبة الرقبة وحدها بلا عضلات مساعدة، وتصنف الحركة للمبتدئين. وفي كلتا الخطوتين لا يُرفع الكتف ولا يُدار الرأس؛ فالإطالة كلها في الميل.",
    },
    sections: {
      en: {
        muscles: "The neck is the only muscle group the library lists, and the sideways tilt explains why: tilting the head toward one shoulder lengthens the muscles on the opposite side of the neck — those running from behind the ear and the side of the skull down to the collarbone and the upper shoulder blade — while the muscles on the tilted side slacken. The relaxed shoulders the row starts with matter as much as the tilt: a lifted shoulder on the stretching side shortens the very muscles the head is trying to lengthen, so the stretch arrives only when that shoulder stays down. The gentle pull on the side of the head adds a little weight to the tilt; it should never be the thing doing the stretching.",
        mistakes: [
          { error: "Pulling hard on the head to deepen the stretch.", fix: "The row says a gentle pull — the hand adds the weight of an arm and nothing more; let the tilt and the relaxed shoulder do the stretching." },
          { error: "Letting the shoulder on the stretching side rise toward the ear.", fix: "Reach that hand toward the floor or sit on it before you tilt; a shoulder that climbs meets the ear halfway and cancels the stretch." },
          { error: "Turning the face toward the armpit or away from it.", fix: "Keep the nose pointing straight forward so the tilt stays a pure sideways movement; turning the head moves the stretch to a different part of the neck." },
          { error: "Bouncing at the end of the tilt or holding the breath.", fix: "Tilt slowly, hold still for twenty to thirty seconds while breathing evenly, and return the head upright before changing sides." },
        ],
        alternatives: "Chin-to-chest stretch covers the back of the neck and pairs naturally before or after this one. The isometric neck exercise for sides strengthens the same muscles by pressing the hand against the head without movement. Neck SMR works the area with a roller or a ball. Done sitting on a chair, with the free hand holding the seat to keep the shoulder down, the stretch is easier to control than standing.",
        progression: "With no hold in the row, the starting point is the hands-free tilt: ear toward shoulder, shoulders down, held for ten seconds. Add the gentle pull of the hand and let the holds grow toward thirty seconds. After that the next step is variety rather than depth — a slightly different angle, with the chin dropped a little, changes where along the side of the neck the stretch sits. Advanced trainees simply hold longer and keep the shoulder lower; there is no further load to add to a neck stretch and none should be tried.",
        programming: "A common practice is twenty to thirty seconds per side, repeated two or three times in one or two daily sessions. It sits in the cool-down after training, and equally well at the end of a long stretch at a desk. Always do both sides for the same time, and move the head slowly between them. Breathe out as the head tilts and keep the jaw relaxed. In a program, keep it in the cool-down slot, after the work rather than before it.",
        safety: "Be gentle: the hand on the side of the head is an aid, never a lever. Stop at the first tingling, numbness or dizziness, and bring the head back to neutral slowly before trying the other side. Never bounce, and never work through pain. Anyone who has been given a neck diagnosis should check with a qualified professional before stretching it at all; for everyone else the rule is simple — a stretch that hurts is not being done right.",
      },
      ar: {
        muscles: "الرقبة هي مجموعة العضلات الوحيدة التي تسجلها المكتبة، والميل الجانبي يفسر ذلك: فإمالة الرأس نحو كتف تمدد العضلات على الجهة المقابلة من الرقبة — التي تجري من خلف الأذن وجانب الجمجمة نزولًا إلى الترقوة وأعلى لوح الكتف — بينما ترتخي عضلات الجهة المائلة. والكتفان المسترخيان اللذان يبدأ بهما الصف لا يقلان أهمية عن الميل: فالكتف المرفوع على الجهة المتمدة يقصر العضلات نفسها التي يحاول الرأس تمديدها، فلا تصل الإطالة إلا إذا بقي ذلك الكتف منزلًا. والسحب اللطيف على جانب الرأس يضيف وزن ذراع إلى الميل؛ ولا ينبغي أن يكون هو الشيء الذي يقوم بالتمديد أبدًا.",
        mistakes: [
          { error: "الشد على الرأس بقوة لتعميق الإطالة.", fix: "يقول الصف سحب لطيف — فاليد تضيف وزن ذراع لا أكثر؛ دع الميل والكتف المسترخي يقومان بالتمديد." },
          { error: "ارتفاع الكتف من الجهة المتمدة نحو الأذن.", fix: "املُ تلك اليد نحو الأرض أو اجلس عليها قبل أن تميل؛ فالكتف الذي يصعد يلتقي الأذن في منتصف الطريق ويلغي الإطالة." },
          { error: "تدوير الوجه نحو الإبط أو بعيدًا عنه.", fix: "أبقِ الأنف متجهًا إلى الأمام مباشرة كي يبقى الميل حركة جانبية خالصة؛ فتدوير الرأس ينقل التمدد إلى جزء آخر من الرقبة." },
          { error: "الارتداد في نهاية الميل أو حبس النفس.", fix: "املُ ببطء، واثبت ساكنًا من عشرين إلى ثلاثين ثانية وتنفّس بانتظام، وأعد الرأس إلى الاعتدال قبل تبديل الجانبين." },
        ],
        alternatives: "إطالة الذقن إلى الصدر تغطي مؤخرة الرقبة وتتناغم قبل هذه أو بعدها. وتمرين رقبة ثابت جانبيًا يقوي العضلات نفسها بالضغط باليد على الرأس دون حركة. ويؤدي فوم رولر للرقبة عمله بالأسطوانة أو الكرة. وعند أدائها جالسًا على كرسي، واليد الحرة تمسك المقعد لإبقاء الكتف منزلًا، تصبح الإطالة أسهل ضبطًا من الوقوف. والنسخة بلا يد تصلح أيضًا في بداية الجلسة حين تكون الرقبة ما زالت باردة، وتُحفظ النسخة باليد للتهدئة.",
        progression: "بما أن الصف لا يعطي تثبيتًا، فنقطة البداية هي الميل بلا يد: الأذن نحو الكتف والكتفان منزلان، عشر ثوانٍ. أضف السحب اللطيف باليد ودع التثبيت يطول نحو ثلاثين ثانية. وبعد ذلك تكون الخطوة التالية تنوعًا لا عمقًا — فزاوية مختلفة قليلًا، مع إسقاط الذقن قليلًا، تغير موضع التمدد على جانب الرقبة. أما المتقدمون فيطيلون التثبيت ويبقون الكتف أخفض فقط؛ فلا حمل يُضاف إلى إطالة الرقبة ولا ينبغي تجربة أي حمل.",
        programming: "الممارسة الشائعة تثبيت كل جانب من عشرين إلى ثلاثين ثانية، مرتين أو ثلاثًا في الجلسة، بجلسة أو جلستين في اليوم. ومكانها التهدئة بعد التمرين، وكذلك نهاية وقت طويل على المكتب. وأدِ الجانبين دائمًا بالوقت نفسه، وحرّك الرأس بينهما ببطء. ازفر مع ميل الرأس وأبقِ الفك مسترخيًا. وفي أي برنامج اجعلها في خانة التهدئة، بعد العمل لا قبله. ومن يعمل طويلًا أمام شاشة يمكنه أداؤها كل ساعتين أو ثلاث لتذكير الرقبة بمداها الجانبي.",
        safety: "كن لطيفًا: فاليد على جانب الرأس مساعدة لا رافعة. توقف عند أول وخزة أو تنميل أو دوار، وأعد الرأس إلى الحياد ببطء قبل تجربة الجانب الآخر. تجنّب الارتداد تمامًا، وتجنّب تجاوز الألم. ومن سبق أن شُخّصت رقبته بحالة طبية فليستشر مختصًا مؤهلًا قبل أن يمدّدها على الإطلاق؛ ولغيره القاعدة بسيطة — الإطالة المؤلمة لا تؤدى على نحو صحيح.",
      },
    },
    faq: {
      en: [
        { q: "Where should I feel the side neck stretch?", a: "Along the side of the neck on the side opposite the tilt — from behind the ear down toward the collarbone and the top of the shoulder. If you feel it only at the front of the throat, you are turning the head instead of tilting it." },
        { q: "Should I pull with my hand?", a: "Only gently, as the row says. The hand rests on the side of the head and adds a little weight; the tilt and the lowered shoulder do the real work. A hard pull is never appropriate for the neck." },
        { q: "How does it differ from the chin-to-chest stretch?", a: "It works the side of the neck rather than the back. The chin-to-chest stretch tips the head forward with interlocked hands and holds twenty to thirty seconds; this one tilts the head sideways with one hand and lets the neck decide the hold." },
      ],
      ar: [
        { q: "أين أشعر بإطالة الرقبة الجانبية؟", a: "على جانب الرقبة من الجهة المقابلة للميل — من خلف الأذن نزولًا نحو الترقوة وقمة الكتف. فإن أحسست بها في مقدمة الحلق وحدها فأنت تدير رأسك بدل أن تميله." },
        { q: "هل أشدّ بيدي؟", a: "بلطف فقط، كما يقول الصف. تستريح اليد على جانب الرأس وتضيف وزنًا خفيفًا؛ فالميل والكتف المنزل يقومان بالعمل الحقيقي. والشد القوي لا يناسب الرقبة أبدًا." },
        { q: "كيف تختلف عن إطالة الذقن إلى الصدر؟", a: "تعمل على جانب الرقبة لا على مؤخرته. فإطالة الذقن إلى الصدر تميل الرأس أمامًا بيدين متشابكتين وتثبت من عشرين إلى ثلاثين ثانية؛ وهذه تميل الرأس جانبيًا بيد واحدة وتترك للرقبة تحديد التثبيت." },
      ],
    },
    links: [
      { hrefEn: "/exercises/chin-to-chest-stretch", hrefAr: "/ar/exercises/chin-to-chest-stretch", labelEn: "Chin-to-chest stretch — the forward direction", labelAr: "إطالة الذقن إلى الصدر — الاتجاه الأمامي" },
      { hrefEn: "/exercises/isometric-neck-exercise-sides", hrefAr: "/ar/exercises/isometric-neck-exercise-sides", labelEn: "Isometric neck exercise — sides", labelAr: "تمرين رقبة ثابت جانبيًا" },
      { hrefEn: "/programs/home-core-specialization", hrefAr: "/ar/programs/home-core-specialization", labelEn: "Home core specialization program", labelAr: "برنامج تخصص الجذع المنزلي" },
    ],
  },

  "torso-rotation": {
    intro: {
      en: "Stand tall with an exercise ball in both hands, stretch the arms out so the ball sits straight in front of you, then turn the torso left and right while your eyes stay on the ball: that is the library's torso rotation, repeated ten to twenty times. It is the moving counterpart to the middle back stretch — a held twist becomes a flowing one — and the ball gives the turn two things a bare twist lacks: a long lever that makes the abs work harder, and a moving point for the eyes that keeps the head turning with the ribcage. The library bills the abs as the only muscle, and the feet never leave the floor, so every degree of rotation is the waist's work. The equipment line says bodyweight; the steps use a ball, and any light object held the same way will do.",
      ar: "قف منتصبًا وكرة رياضية في كلتا يديك، ومدّ الذراعين حتى تصبح الكرة أمامك مباشرة، ثم أدر الجذع يمينًا ويسارًا وعيناك على الكرة: هذا تدوير الجذع في المكتبة، ويكرر من عشر إلى عشرين مرة. وهو القرين المتحرك لإطالة منتصف الظهر — فاللف المثبت يصبح لفًّا متدفقًا — وتمنح الكرة اللفّ شيئين يفتقر إليهما اللفّ الأجرد: رافعة طويلة تجعل البطن يعمل أكثر، ونقطة متحركة للعينين تُبقي الرأس يدور مع القفص الصدري. وتسجل المكتبة البطن وحده، والقدمان لا تفارقان الأرض، فكل درجة من الدوران هي عمل الخصر. وسطر العتاد يقول وزن الجسم؛ أما الخطوات فتستعمل كرة، وأي جسم خفيف يُمسك بالطريقة نفسها يؤدي الغرض.",
    },
    sections: {
      en: {
        muscles: "The abs own the rotation. The obliques — the diagonal muscles at the sides of the waist — take turns: the side you turn toward shortens to pull the ribcage around, while the opposite side lengthens and then brakes the turn so it does not swing past the range; the rectus abdominis at the front braces the whole trunk so the spine rotates as one column instead of folding. Holding the ball at arm's length makes the lever much longer than the torso alone, which raises the demand on those muscles without adding weight. Keeping the eyes on the ball, as the row instructs, turns the head and neck with the ribcage and stops the shoulders from running ahead of the waist. Planted feet keep the hips still so the rotation happens above them.",
        mistakes: [
          { error: "Letting the hips and feet swivel with the ball.", fix: "Keep both feet flat and the knees soft — if the heels peel or the knees turn first, the legs are doing the rotating and the abs are coasting." },
          { error: "Bending the elbows and pulling the ball toward the chest.", fix: "Hold the ball at arm's length for the whole set, as the row says; a bent arm shortens the lever and the exercise becomes an easy twist." },
          { error: "Looking forward while the ball travels to the side.", fix: "Keep the eyes on the ball through the whole turn, as the library instructs — the gaze leads the head, the head leads the shoulders, and the turn stays connected." },
          { error: "Swinging fast and jerky from side to side.", fix: "Turn at an even speed and pause a beat at each end; momentum does the work when speed takes over, and the pause hands it back to the waist." },
        ],
        alternatives: "Without a ball, hold any light object — a cushion, a water bottle, or nothing at all — in the same two-handed grip and the drill loses very little. The middle back stretch is the static version: hands on the hips, a held twist of ten to fifteen seconds each way. The Russian twist takes the rotation to the floor with the feet lifted, and the seated barbell twist loads it. For anyone not steady on their feet, the same turn works sitting tall on a chair.",
        progression: "Ten repetitions is the floor of the row's range and twenty the ceiling; travel between them with clean, even turns before changing anything else. Then add a one-second pause at each end of the turn so the waist has to hold the position rather than swing through it. Slower turns — a three-count each way — come next. Beyond that a heavier ball or a longer lever, with the arms raised a little higher, is the only load this drill needs.",
        programming: "Ten to twenty turns, one or two sets, is the row's prescription; count a turn to each side as one repetition or count each turn, but keep the sides even. It belongs in the warm-up, after the pulse is up and before any lifting, because it takes the waist through its range at the speed training demands. Breathe steadily throughout — never hold the breath on the turn. In a cool-down the slower, held middle back stretch is the better choice. On core days it opens the session; on other days it simply readies the waist for the lifting to come.",
        safety: "Turn within the range the waist offers without strain — the ball should travel to where the arms point to the side, not further. Plant the feet and leave the knees soft so the twist cannot travel down into the knees or the lower back. Stop at any sharp pinch in the lower back or hips, and slow down rather than pushing through. No bouncing at the end of the turn.",
      },
      ar: {
        muscles: "البطن يملك الدوران. فالعضلات المائلة — الجدران المائلة عند جانبي الخصر — تتبادل العمل: الجهة التي تدور نحوه تقصر لجرّ القفص الصدري حول المحور، بينما تتمدد الجهة المقابلة ثم تكبح الدوران كي لا يتأرجح إلى ما بعد المدى؛ وتشد العضلة المستقيمة البطنية في المقدمة الجذع كله كي يدور العمود كعمود واحد لا كشيء ينطوي. ومسك الكرة مدّة الذراع يجعل الرافعة أطول بكثير من الجذع وحده، فيرفع الطلب على تلك العضلات دون إضافة وزن. وإبقاء العينين على الكرة، كما يوجّه الصف، يدير الرأس والرقبة مع القفص الصدري ويمنع الكتفين من السبق على الخصر. والقدمان الثابتتان يبقيان الوركين ساكنين حتى يحدث الدوران فوقهما.",
        mistakes: [
          { error: "دوران الوركين والقدمين مع الكرة.", fix: "أبقِ القدمين مسطحتين والركبتين مرنتين — فإن ارتفعت العقبان أو دارت الركبتان أولًا فالساقان تقومان بالدوران والبطن مرتاحة." },
          { error: "ثني المرفقين وسحب الكرة نحو الصدر.", fix: "أمسك الكرة مدّة الذراع طوال المجموعة كما يقول الصف؛ فالذراع المثنية تقصر الرافعة ويتحول التمرين إلى لفّ سهل." },
          { error: "النظر إلى الأمام بينما تنتقل الكرة إلى الجانب.", fix: "أبقِ عينيك على الكرة طوال الدوران كما توجّه المكتبة — فالنظر يقود الرأس، والرأس يقود الكتفين، ويبقى الدوران متصلًا." },
          { error: "التأرجح السريع المندفع بين الجانبين.", fix: "أدر بسرعة منتظمة وتوقف لحظة عند كل طرف؛ فالزخم يقوم بالعمل حين تتولى السرعة، والتوقف يعيده إلى الخصر." },
        ],
        alternatives: "دون كرة، أمسك أي جسم خفيف — وسادة أو قارورة ماء أو لا شيء — بالقبضة نفسها باليدين ولا يفقد التمرين الكثير. وإطالة منتصف الظهر هي النسخة الثابتة: اليدان على الوركين ولفّ مثبت من عشر إلى خمس عشرة ثانية في كل اتجاه. واللف الروسي ينقل الدوران إلى الأرض والقدمان مرفوعتان، ولف بالبار جالسًا يحمله بوزن. ومن لا يستقر على قدميه يؤدي الدوران نفسه جالسًا منتصبًا على كرسي.",
        progression: "عشرة تكرارات حدّ الصف الأدنى وعشرون حدّه الأعلى؛ انتقل بينهما بدورات نظيفة منتظمة قبل أن تغير أي شيء آخر. ثم أضف توقفًا لثانية عند كل طرف من الدوران كي يضطر الخصر إلى تثبيت الوضع بدل التأرجح عبره. وبعد ذلك تأتي دورات أبطأ — ثلاث عدّات في كل اتجاه. وما بعد ذلك لا يحتاج التمرين إلا كرة أثقل أو رافعة أطول مع رفع الذراعين قليلًا إلى أعلى.",
        programming: "من عشر إلى عشرين دورة، في مجموعة أو مجموعتين، هي وصفة الصف؛ واعتبر الدورة إلى كل جانب تكرارًا واحدًا أو اعبر كل دورة على حدة، لكن حافظ على تساوي الجانبين. ومكانه الإحماء بعد ارتفاع النبض وقبل أي رفع، لأنه يأخذ الخصر في مداه بسرعة تشبه سرعة التمرين. وتنفّس بانتظام طوال الوقت — ولا تحبس النفس في الدوران أبدًا. وفي التهدئة تكون إطالة منتصف الظهر الأبطأ المثبتة خيارًا أفضل. وفي أيام الجذع يفتح الجلسة، وفي غيرها يهيئ الخصر للرفع المقبل ببساطة.",
        safety: "أدر ضمن المدى الذي يمنحه الخصر دون إجهاد — ينبغي أن تصل الكرة إلى حيث تشير الذراعان إلى الجانب لا أبعد. أبقِ الركبتين مرنتين والقدمين ثابتتين حتى لا ينزل اللفّ إلى الركبتين أو أسفل الظهر. توقف عند أي قرصة حادة في أسفل الظهر أو الوركين، وأبطئ بدل أن تتجاوز الألم. ولا ترتد في نهاية الدوران.",
      },
    },
    faq: {
      en: [
        { q: "Do I need an exercise ball for torso rotations?", a: "No. The library's steps hold an exercise ball, but the drill works with any light object held in both hands at arm's length, or with empty hands. The lever, not the weight, is what makes the abs work." },
        { q: "How many rotations should I do?", a: "The row prescribes ten to twenty repetitions. One set before training is the usual dose; a second set is fine if the first felt easy and the range stayed clean." },
        { q: "Why keep my eyes on the ball?", a: "It is the library's own cue. Following the ball turns the head with the ribcage so the whole upper body rotates as one, instead of the shoulders turning first and the waist being left behind." },
      ],
      ar: [
        { q: "هل أحتاج إلى كرة رياضية لتدوير الجذع؟", a: "لا. تمسك خطوات المكتبة كرة رياضية، لكن التمرين ينفع بأي جسم خفيف يمسك بكلتا اليدين مدّة الذراع، أو باليدين فارغتين. فالرافعة لا الوزن هي ما تجعل البطن يعمل." },
        { q: "كم دورة أؤدي؟", a: "يصف الصف من عشر إلى عشرين تكرارًا. ومجموعة واحدة قبل التمرين هي الجرعة المعتادة؛ ومجموعة ثانية لا بأس بها إن كانت الأولى سهلة وبقي المدى نظيفًا." },
        { q: "لماذا أبقي عينيّ على الكرة؟", a: "لأنه توجيه المكتبة نفسه. فمتابعة الكرة تدير الرأس مع القفص الصدري حتى يدور أعلى الجسم كله كوحدة واحدة، بدل أن تدور الكتفان أولًا ويُترك الخصر خلفها." },
      ],
    },
    links: [
      { hrefEn: "/exercises/middle-back-stretch", hrefAr: "/ar/exercises/middle-back-stretch", labelEn: "Middle back stretch — the held version", labelAr: "إطالة منتصف الظهر — النسخة المثبتة" },
      { hrefEn: "/exercises/russian-twist", hrefAr: "/ar/exercises/russian-twist", labelEn: "Russian twist — the floor rotation", labelAr: "اللف الروسي — الدوران على الأرض" },
      { hrefEn: "/blog/warm-up-before-lifting-5min-routine", hrefAr: "/ar/blog/best-dynamic-stretching-exercises-athletes-injury-prevention", labelEn: "The five-minute warm-up routine", labelAr: "الإطالات الديناميكية للرياضيين" },
    ],
  },

  "elbows-back": {
    intro: {
      en: "Stand up straight, rest both hands on the small of your back with the fingers pointing down and the elbows wide, then draw the elbows back and toward each other as if to make them touch: that is the library's elbows-back stretch, a chest opener that needs nothing but a tall stance. Most chest stretches raise an arm against a wall or a door frame; this one keeps the hands low and uses the elbows as the handles, so the chest opens across its whole width while the shoulders stay down. The library bills the chest as primary with the shoulders as seconds, and its own tip — squeeze the chest — describes the moment the stretch arrives. There is no hold time and no repetition count in the row; the squeeze is the exercise.",
      ar: "قف منتصبًا، وضع كفيك على أسفل ظهرك والأصابع متجهة إلى الأسفل والمرفقان إلى الخارج، ثم اسحب المرفقين إلى الخلف نحو بعضهما كأنك تريد أن يلتقيا: هذا المرفقان للخلف في المكتبة، فاتح صدر لا يحتاج إلى أكثر من وقفة منتصبة. فأغلب إطالات الصدر ترفع ذراعًا على جدار أو إطار باب؛ أما هذه فتبقي اليدين منخفضتين وتتخذ المرفقين مقبضين، فينفتح الصدر على عرضه كله والكتفان منزلان. وتسجل المكتبة الصدر أساسيًا والكتفين مساعدين، وتلميحها الخاص — اعصر صدرك — يصف اللحظة التي يصل فيها التمدد. ولا زمن تثبيت ولا عدد تكرارات في الصف؛ فالعصرة هي التمرين.",
    },
    sections: {
      en: {
        muscles: "The pectorals are the primary muscle, and they lengthen as the shoulders roll back and the elbows travel toward each other behind the body: the fibres that run from the breastbone to the upper arm are drawn out across the front of the chest, and the squeeze the library's tip asks for is simply the feeling of those fibres at full length. The shoulders join as the secondary: the front of the deltoid stretches with the chest, while the muscles at the back of the shoulder and between the shoulder blades contract to hold the arms where they are. Keeping the hands on the lower back matters — it gives the arms a fixed point to pull against, so the chest opens without the shoulders having to lift.",
        mistakes: [
          { error: "Arching the lower back to push the elbows further.", fix: "Stay tall with the tailbone neutral and let the chest open rather than the back arch; if the hips push forward, the elbows are travelling on a tilt instead of a stretch." },
          { error: "Hiking the shoulders up toward the ears while the elbows travel back.", fix: "Slide the shoulders down the back before you start and keep them there; a shrug closes the very line the stretch is trying to open." },
          { error: "Bouncing the elbows or forcing them to touch.", fix: "The row says gently — aim the elbows toward each other and hold where the chest clearly stretches, even if they are far apart; the distance between them is not the measure." },
          { error: "Letting the hands slide around to the sides or the fingers point up.", fix: "Reset the hands on the lower back with the fingers pointing down, as the library describes; that grip is what keeps the elbows wide and the stretch across the chest." },
        ],
        alternatives: "Chest and front of shoulder stretch, on its own page, raises the arms to open the same line from a different angle. Behind head chest stretch uses the hands clasped behind the neck. Dynamic chest stretch swings the arms for a warm-up version, and chest stretch on a stability ball adds a backward lean for a deeper reach. Anyone who cannot reach the lower back can hold a towel or a strap between the hands behind the back and draw it gently upward.",
        progression: "The first step is finding the stretch across the chest with the elbows only part of the way back and holding for ten seconds. Grow the hold to twenty or thirty seconds, then repeat it twice more. From there, lifting the chest an inch higher as the elbows come back deepens the stretch without any extra force. The advanced version moves the hands a little higher up the back, which changes the line of the pull across the chest; the opposite movement, the upper back stretch, makes a good partner.",
        programming: "Most people hold for fifteen to thirty seconds, two or three times, either as a static hold or as a slow squeeze-and-release for ten repetitions. It fits anywhere in the day — after a set of pressing, between desk sessions, or in a cool-down once the chest has finished working. Because it needs no equipment and no floor, it is the chest stretch most often repeated, and repeating it matters more than holding it longer. On a chest day it belongs after the pressing, when the chest is warm and the front of the shoulder has been working in the opposite direction.",
        safety: "Keep the neck long and the shoulders down — a stretch felt in the front of the shoulder joint rather than across the chest means the elbows are being forced. Never bounce, and never push through a pinch; the elbows are aiming toward each other, not required to meet. Stop at any sharp pain in the shoulder, and keep the lower back out of the movement.",
      },
      ar: {
        muscles: "الصدرية العضلة الأساسية، وهي تتمدد مع تدحرج الكتفين إلى الخلف وانتقال المرفقين نحو بعضهما خلف الجسم: فالألياف التي تجري من عظم القص إلى أعلى الذراع تُسحب عبر مقدمة الصدر، والعصرة التي يطلبها تلميح المكتبة ليست إلا إحساس تلك الألياف في أطول وضع لها. وينضم الكتفان كمساعدين: تتمدد مقدمة الدالية مع الصدر، بينما تنقبض عضلات مؤخرة الكتف وما بين لوحي الكتف لتمسك الذراعين حيث هما. ووضع اليدين على أسفل الظهر مهم — فهو يعطي الذراعين نقطة ثابتة تُسحب ضدها، فينفتح الصدر دون أن تضطر الكتفان إلى الارتفاع.",
        mistakes: [
          { error: "تقويس أسفل الظهر لدفع المرفقين إلى أبعد.", fix: "ابق منتصبًا والذيل محايدًا ودع الصدر ينفتح بدل أن يتقوس الظهر؛ فإن اندفع الوركان إلى الأمام فالمرفقان يتحركان على ميل لا على تمدد." },
          { error: "هزّ الكتفين نحو الأذنين مع سحب المرفقين إلى الخلف.", fix: "أنزل الكتفين على ظهرك قبل أن تبدأ وأبقهما هناك؛ فالهزّ يغلق الخط نفسه الذي تحاول الإطالة فتحه." },
          { error: "ارتداد المرفقين أو إجبارهما على التلامس.", fix: "يقول الصف بلطف — وجّه المرفقين نحو بعضهما واثبت حيث يتمدد الصدر بوضوح، ولو كانا بعيدين؛ فالمسافة بينهما ليست المقياس." },
          { error: "انزلاق اليدين إلى الجانبين أو توجيه الأصابع إلى الأعلى.", fix: "أعد اليدين إلى أسفل الظهر والأصابع إلى الأسفل كما تصف المكتبة؛ فتلك القبضة هي ما يبقي المرفقين إلى الخارج والتمدد على الصدر." },
        ],
        alternatives: "إطالة الصدر وأمام الكتف، في صفحتها، ترفع الذراعين لفتح الخط نفسه من زاوية أخرى. وإطالة الصدر خلف الرأس تستعمل اليدين المتشابكتين خلف الرقبة. وتأرجح الإطالة الديناميكية للصدر الذراعين في نسخة للإحماء، وتضيف إطالة الصدر على الكرة ميلًا إلى الخلف لوصول أعمق. ومن لا يستطيع الوصول إلى أسفل الظهر يمسك منشفة أو حزامًا بين اليدين خلف الظهر ويسحبها بلطف إلى الأعلى. وفي العمل يمكن أداؤها واقفًا خلف المقعد أو في الممر، فهي لا تحتاج مساحة ولا بساطًا.",
        progression: "أول خطوة هي العثور على التمدد على الصدر والمرفقان في طريقهما إلى الخلف جزئيًا فقط، والتثبيت عشر ثوانٍ. اطلُ التثبيت إلى عشرين أو ثلاثين ثانية، ثم كرره مرتين أخريين. ومن هناك يرفع رفعُ الصدر بوصة إلى أعلى مع عودة المرفقين عمقَ التمدد دون أي قوة إضافية. والنسخة المتقدمة تنقل اليدين قليلًا إلى أعلى الظهر، وهذا يغير خط السحب على الصدر؛ والحركة المعاكسة، إطالة أعلى الظهر، قرينة جيدة.",
        programming: "يثبت أغلب الناس من خمس عشرة إلى ثلاثين ثانية، مرتين أو ثلاثًا، إما تثبيتًا ساكنًا وإما عصرًا وإطلاقًا بطيئًا لعشرة تكرارات. وتلائم أي وقت في اليوم — بعد مجموعة دفع، أو بين جلسات المكتب، أو في التهدئة بعد أن ينتهي الصدر من العمل. ولأنها لا تحتاج عتادًا ولا أرضًا فهي أكثر إطالات الصدر تكرارًا، وتكرارها أهم من إطالة تثبيتها. وفي يوم الصدر توضع بعد الدفع، حين يكون الصدر دافئًا ومقدمة الكتف قد عملت في الاتجاه المعاكس. ولمن يدفع الأثقال بانتظام، اجعلها آخر ما تؤديه في يوم الصدر وأول ما تؤديه بعد ساعة من الكتابة.",
        safety: "أبقِ الرقبة طويلة والكتفين منزلين — فالتمدد الذي يُحسّ في مقدمة مفصل الكتف لا على الصدر معناه أن المرفقين يُجبران. لا ترتدّ أبدًا، ولا تتجاوز القرصة؛ فالمرفقان يتجهان نحو بعضهما ولا يُطلب منهما الالتقاء. توقف عند أي ألم حاد في الكتف، وأبقِ أسفل الظهر خارج الحركة. وتذبذب الوركين أو المرفقين علامة على أنك تستعمل القوة لا المدّ.",
      },
    },
    faq: {
      en: [
        { q: "Where should I feel the elbows-back stretch?", a: "Across the front of the chest, from the breastbone out toward the shoulders. If you feel it mainly in the front of the shoulder joint, ease the elbows back a little and lower the shoulders." },
        { q: "Do my elbows have to touch?", a: "No. The library says to aim for them to touch, gently; the distance between the elbows depends on the shoulders, and the stretch arrives well before they meet." },
        { q: "Is this a stretch or an exercise?", a: "A stretch, held or repeated slowly. It uses no load and the library grades it beginner; its purpose is to lengthen the chest and open the shoulders after pressing or after long sitting." },
      ],
      ar: [
        { q: "أين أشعر بإطالة المرفقين للخلف؟", a: "على مقدمة الصدر، من عظم القص نحو الكتفين. فإن أحسست بها أساسًا في مقدمة مفصل الكتف فأرجع المرفقين قليلًا وأنزل الكتفين." },
        { q: "هل يجب أن يتلامس المرفقان؟", a: "لا. تقول المكتبة اسحبهما بلطف باتجاه الالتقاء؛ والمسافة بين المرفقين تتوقف على الكتفين، ويصل التمدد قبل أن يلتقيا بكثير." },
        { q: "هل هذه إطالة أم تمرين؟", a: "إطالة، تثبت أو تكرر ببطء. لا تستعمل حملًا وتصنفها المكتبة للمبتدئين؛ وغرضها مدّ الصدر وفتح الكتفين بعد الدفع أو بعد جلوس طويل." },
      ],
    },
    links: [
      { hrefEn: "/exercises/chest-and-front-of-shoulder-stretch", hrefAr: "/ar/exercises/chest-and-front-of-shoulder-stretch", labelEn: "Chest and front of shoulder stretch — the raised-arm version", labelAr: "إطالة الصدر وأمام الكتف — نسخة الذراع المرفوعة" },
      { hrefEn: "/exercises/dynamic-chest-stretch", hrefAr: "/ar/exercises/dynamic-chest-stretch", labelEn: "Dynamic chest stretch — the warm-up version", labelAr: "إطالة ديناميكية للصدر — نسخة الإحماء" },
      { hrefEn: "/blog/chest-muscle-bodyweight-home-guide", hrefAr: "/ar/blog/chest-muscle-home-workout-guide", labelEn: "Chest training at home — the full guide", labelAr: "تدريب الصدر في المنزل — الدليل الكامل" },
    ],
  },
};
