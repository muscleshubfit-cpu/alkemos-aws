/**
 * EXERCISES-ENRICHMENT — BATCH 19 (P2-9 tail batch — SEO-GEO-CLOSURE-VERIFY
 * 2026-12-28; growth-plan Phase 3 — owner order 2026-11-06 «حسّن صفحات
 * التمارين والأطعمة الموجودة بالفعل، وفق احتياجات الجودة والبحث والفهرسة»
 * — the proven 430 pattern on EXISTING thin pages, zero new routes).
 *
 * Legs dynamic/loaded half: bicycling · backward-drag · balance-board ·
 * front-leg-raises · groiners · hip-flexion-with-band. Every fact quoted
 * about each movement (the seat set to your height, the rope-or-straps sled
 * load, the chair-supported straight-leg swing and its 5-10 count, the
 * feet-next-to-hands landing and its 10-20 count, the knee raised to 90
 * degrees against the band) comes from the exercise's own row in
 * src/lib/exercises.ts; programming numbers are standard coaching
 * prescription stated as practice guidance.
 */

import type { ExerciseEnrichment } from "@/lib/exercises-enrichment";

export const BATCH_19: Record<string, ExerciseEnrichment> = {
  "bicycling": {
    intro: {
      en: "Few pages in this library ask less of the reader and return more. The row for bicycling is a single line — sit on the bike and set the seat to your height — and that brevity is the point: once the saddle is right, the work is pedaling, repeated for as long as the session allows. The library bills the quads as the engine, with the calves, glutes and hamstrings sharing the drive, and grades the movement at beginner level for a reason — almost anyone can start today. What separates a ride that trains from one that merely passes time is not the price of the bike but three habits the row itself implies: pushing through the whole foot, keeping each knee travelling in line with its toes, and choosing an honest pedal circle over a gear too heavy to turn.",
      ar: "سطر واحد يصف ركوب الدراجة في هذه المكتبة: اجلس عليها واضبط المقعد على مقاس طولك. وهذا الإيجاز المقصود تذكير بأن التمرينة كلها تتوقف على إعدادٍ واحد قبل أن تدور البدالة أول دورة. وتسجل المكتبة الرباعية محركًا أساسيًا، وتشاركها السمانة والألويات والأوتار، وتضع الحركة في مستوى المبتدئين لأنها في متناول كل من يستطيع الجلوس على مقعد. وبين ركوبة تنفع وأخرى تمر بلا أثر ثلاث عادات يلمح إليها السطر نفسه: دفع البدالة بكل القدم، ومسار الركبة فوق أصابع القدم، ودورة كاملة صادقة بدل مقاومة أثقل من أن تُدار.",
    },
    sections: {
      en: {
        muscles: "The quads do the bulk of the pushing, straightening the knee from the top of the pedal stroke through the point where the crank feels heaviest. The glutes and hamstrings join at the hip as the leg drives down and around, and the calves steady the ankle so the force reaches the pedal axle instead of leaking into a wobble. Nothing in the row promises a strength stimulus — this is endurance work for those muscles, and the thigh soreness a new rider feels a day or two later is ordinary post-exercise soreness from repeated contractions, not a sign that anything went wrong.",
        mistakes: [
          { error: "Riding with the seat set too low or too high.", fix: "Turn the row's first step into a test: with the ball of one foot on the pedal at the very bottom, the knee should keep a slight bend. Hips that rock side to side mean the saddle is too high; a knee that climbs toward the chest means it is too low." },
          { error: "Pushing through the toes with the heel dropped.", fix: "The library's tip is whole-foot pressure: keep the ball of the foot over the pedal axle and let the heel stay level, so the calf shares the work instead of cramping alone." },
          { error: "Knees drifting inward or bowing outward on the downstroke.", fix: "Watch each knee track over its toes on every revolution, as the row asks. A knee that wanders is usually a saddle set too low or a foot angle that needs a small adjustment." },
          { error: "Grinding a gear too heavy to spin.", fix: "The row's third tip says an honest range of motion beats a heavier load — on a bike that means a resistance you can turn through a full circle at a brisk rhythm. If the pedals slow to a push-up pace, shift down." },
        ],
        alternatives: "The library keeps several cycling pages side by side. The stationary-bike version is the same movement without traffic or weather and lets resistance be dialed in precisely; the recumbent bike moves the rider to a reclined seat with a backrest, a friendlier setup for anyone whose lower back or balance dislikes an upright saddle. Off the bike, the quad-led pattern survives in the leg press and the bodyweight squat, while the jogging and rowing pages cover the conditioning slot when no bike is available. Our home fat-loss program schedules cardio rides next to strength days with the weekly layout already written.",
        progression: "Progress here is measured in minutes and frequency before intensity. A beginner can start with rides of ten to twenty minutes at an easy resistance, two or three times in the week, and add five minutes per ride as the sessions feel comfortable; many coaches then hold the duration and raise the resistance in small steps, or alternate one hard minute with two easy ones. Riders who want a strength flavour can climb out of the saddle on a stationary bike for short intervals — standing on the pedals is ordinary bike handling, not an invention of this page.",
        programming: "Twenty to forty-five minutes at a moderate effort, two or three sessions a week, is a common prescription for general conditioning; riders chasing fat loss often extend toward the upper end or add intervals. Cadence — how fast the pedals turn — is the dial coaches talk about most: somewhere around eighty to one hundred revolutions per minute is a smooth, sustainable rhythm for most adults on a stationary bike, and a cadence far below that usually means the gear is too heavy. Placement matters as much as dose: when riding and leg strength fall on the same day, the lifting comes first so squats are not performed on pre-tired quads, and easy rides fit well on rest days.",
        safety: "The two watch-outs are the saddle and the first week. A seat height checked before every ride prevents the knee-tracking faults the row warns about, and a saddle that is clearly wrong should be fixed rather than endured. New riders build volume gradually — the library grades this as beginner work, but beginner work done for two hours on day one still leaves the thighs unable to climb stairs on day two. Sharp knee pain during pedaling means stop and recheck the seat before the next ride.",
      },
      ar: {
        muscles: "الرباعية تتولى معظم الدفع، تمدّ الركبة من أعلى الدورة إلى الموضع الذي يبلغ فيه الذراع أثقل ما يكون. وتنضم الألويات والأوتار من جهة الورك مع نزول الساق ودورانها، وتثبت السمانة الكاحل فتصل القوة إلى محور البدالة بدل أن تتسرب إلى اهتزاز. وليس في السطر ما يعد بمثير قوة؛ فهذا عمل تحمّل لهذه العضلات، وألم الفخذ الذي يشعر به الراكب الجديد بعد يومين وجعٌ اعتيادي يصاحب التكرار، لا علامة على أن خطأ حدث.",
        mistakes: [
          { error: "الركوب والمقعد منخفض أكثر من اللازم أو مرتفع أكثر منه.", fix: "اجعل خطوة المكتبة الأولى اختبارًا: ضع كرة القدم على البدالة في أدنى نقطة، وينبغي أن تبقى الركبة منثنية انثناءً خفيفًا. فإن تمايل الوركان فالمقعد مرتفع، وإن صعدت الركبة نحو الصدر فهو منخفض." },
          { error: "الدفع بأطراف الأصابع والكعب ساقط.", fix: "نصيحة المكتبة هي القدم كلها: أبقِ كرة القدم فوق محور البدالة والكعب في مستواها، فتقاسم السمانة الحمل بدل أن تتشنج وحدها." },
          { error: "انحراف الركبتين إلى الداخل أو إلى الخارج أثناء الدفع.", fix: "راقب كل ركبة تتبع أصابع قدمها في كل دورة كما يطلب السطر. والركبة التي تجول غالبًا سببها مقعد منخفض أو زاوية قدم تحتاج تعديلًا صغيرًا." },
          { error: "الإصرار على مقاومة أثقل من أن تُدار بسرعة.", fix: "تقول النصيحة الثالثة إن مدى الحركة الصادق أهم من الحمل الثقيل، ومعناها على الدراجة مقاومة تستطيع تدويرها دورة كاملة بإيقاع نشط؛ فإن تباطأت البدالات حتى صار الدفع أشبه بدفع ثقل فخفف المقابض أو انقل السرعة." },
        ],
        alternatives: "تحتفظ المكتبة بعدة صفحات للدراجة جنبًا إلى جنب. النسخة الثابتة هي الحركة نفسها بلا مرور ولا طقس، وتتيح ضبط المقاومة بدقة، والدراجة المستلقية تنقل الراكب إلى مقعد مائل مسند للظهر، وهو وضع ألطف لمن يتذمر أسفل ظهره أو توازنه على المقعد المستقيم. وخارج الدراجة يحيا نمط الرباعية نفسه في الضغط بالرجلين والسكوات بوزن الجسم، وتبقى صفحتا الجري والتجديف بدائل للمكان الذي يشغله الركوب في الأسبوع. وبرنامج إنقاص الدهون المنزلي لدينا يكتب مواعيد الركوب بجانب أيام القوة مسبقًا.",
        progression: "التقدم هنا يُقاس بالدقائق وعدد المرات قبل أن يُقاس بالشدة. يستطيع المبتدئ البدء بركوب من عشر إلى عشرين دقيقة بمقاومة خفيفة، مرتين أو ثلاثًا في الأسبوع، ثم يضيف خمس دقائق متى صار ذلك مريحًا. ويكتف كثير من المدربين بعدها بالمدة ويرفعون المقاومة خطوة خطوة، أو يبدلون دقيقة صعبة بدقيقتين سهلتين. ومن أراد نكهة قوة فبإمكانه الوقوف على البدالات في صعود قصير على دراجة ثابتة، وهو أسلوب ركوب معروف لا اختراع هذه الصفحة.",
        programming: "من عشرين إلى خمس وأربعين دقيقة بجهد متوسط، في جلستين أو ثلاث أسبوعيًا، جرعة شائعة للياقة العامة، ومن يستهدف إنقاص الدهون كثيرًا ما يطيل نحو الحد الأعلى أو يضيف فترات سريعة. وإيقاع الدوران — أي سرعة دوران البدالات — هو المفتاح الذي يتفق عليه المدربون عادة: نحو ثمانين إلى مئة دورة في الدقيقة إيقاع سلس يتحمله أغلب البالغين على دراجة ثابتة، وما دونه بكثير يعني غالبًا أن المقابض أثقل من اللازم. وموضع الركوب لا يقل أهمية عن جرعته: حين يجتمع الركوب وتمرين الأرجل في يوم واحد، يأتي رفع الأثقال أولًا كي لا تتدرب السكوات على رباعية مرهقة، وتسقط الركوبات الخفيفة في أيام الراحة.",
        safety: "نقطتان تستحقان الانتباه: المقعد والأسبوع الأول. فحص ارتفاع المقعد قبل كل ركوبة يمنع أخطاء مسار الركبة التي يحذر منها السطر، والمقعد الخاطئ بوضوح يُصلح ولا يُحتمل. وعلى الراكب الجديد أن يبني المدة تدريجيًا؛ فتصنيف المكتبة للحركة بين تمارين المبتدئين لا يعني أن ساعتين في اليوم الأول تمر بلا ثمن. وأي ألم حاد في الركبة أثناء الدفع إشارة إلى التوقف وإعادة فحص المقعد.",
      },
    },
    faq: {
      en: [
        { q: "What cadence should I aim for on a bike?", a: "A comfortable range for most adults is roughly eighty to one hundred revolutions per minute. If you cannot hold that, lower the resistance rather than forcing the pedals; a slow, grinding gear is the bike version of the heavy load the row's tip warns against." },
        { q: "How do I know the seat is at the right height?", a: "Sit on the saddle with the ball of one foot on the pedal at the bottom of its circle; the knee should be almost straight with a slight bend. If your hips rock side to side, lower the seat; if the knee stays sharply bent, raise it." },
        { q: "Does bicycling build leg muscle?", a: "It trains muscular endurance more than maximal strength: the quads, glutes, hamstrings and calves all work, but against a resistance they can repeat for many minutes. Pair rides with the squat or leg-press pages when strength and size are the goals." },
        { q: "Should I ride before or after lifting weights?", a: "After, or on a separate day. Riding first tires the quads and tends to reduce what you can lift; the common coaching order is strength first, then an easy ride, with longer rides saved for days away from heavy leg training." },
      ],
      ar: [
        { q: "ما إيقاع الدوران المناسب على الدراجة؟", a: "المدى المريح لأغلب البالغين نحو ثمانين إلى مئة دورة في الدقيقة. فإن لم تستطع الحفاظ عليه فخفف المقاومة بدل أن تضغط على البدالات؛ فالمقابض البطيئة الثقيلة هي نسخة الدراجة من الحمل الذي تحذر منه نصيحة الصفحة." },
        { q: "كيف أعرف أن ارتفاع المقعد صحيح؟", a: "اجلس وضع كرة القدم على البدالة في أدنى الدورة؛ ينبغي أن تكون الساق شبه مستقيمة بثنية ركبة خفيفة. فإن تمايل الوركان فانزل بالمقعد، وإن بقيت الركبة منثنية بشدة فارفعه." },
        { q: "هل يبني ركوب الدراجة عضلات الأرجل؟", a: "يدرب التحمل أكثر مما يدرب القوة القصوى؛ فالرباعية والألويات والأوتار والسمانة كلها تعمل، لكن ضد مقاومة تستطيع تكرارها دقائق طويلة. فأقرن الركوب بصفحتي السكوات والضغط بالرجلين حين يكون الهدف قوة وحجمًا." },
        { q: "أأركب قبل رفع الأثقال أم بعده؟", a: "بعده، أو في يوم منفصل. فالركوب أولًا يُرهق الرباعية ويقلل عادة ما تستطيع رفعه؛ والترتيب الشائع عند المدربين القوة أولًا ثم ركوبة خفيفة، وتُدخر الركوبات الطويلة لأيام بعيدة عن تدريب الأرجل الثقيل." },
      ],
    },
    links: [
      { hrefEn: "/exercises/bicycling-stationary", hrefAr: "/ar/exercises/bicycling-stationary", labelEn: "Stationary bicycling — the indoor version", labelAr: "الدراجة الثابتة — النسخة المنزلية" },
      { hrefEn: "/blog/schedule-cardio-muscle-gain-guide", hrefAr: "/ar/blog/cardio-scheduling-muscle-gain-guide", labelEn: "How to schedule cardio around muscle gain", labelAr: "كيف تجدول تمارين اللياقة القلبية مع بناء العضلات" },
      { hrefEn: "/programs/home-fat-loss-hiit", hrefAr: "/ar/programs/home-fat-loss-hiit", labelEn: "Home fat-loss program with weekly cardio", labelAr: "برنامج إنقاص الدهون المنزلي بلياقة قلبية أسبوعية" },
    ],
  },

  "backward-drag": {
    intro: {
      en: "Sled work runs in two directions, and the backward drag is the one that hands the front of the thigh the lead. The library's steps are short: load a sled to the weight you want, knot a rope or a pair of straps to it that you can hold, then walk backwards over a set distance — body leaning back, legs extending in short, quick steps, moving as fast as the load allows. Where the forward push tips the torso into the sled and calls on the chest and triceps to help, pulling in reverse leans the body the other way, so the quads take charge with the calves, glutes, hamstrings, lower back and forearms all listed as helpers.",
      ar: "لعمل الزحافة اتجاهان، والجر للخلف هو الاتجاه الذي يضع مقدمة الفخذ في القيادة. خطوات المكتبة قصيرة: حمّل عربة الأوزان بالوزن المطلوب وأربط بها حبلًا أو أحزمة تمسكها، ثم تحرك إلى الخلف لمسافة محددة، مائلًا بجذعك إلى الخلف، شادًا ساقيك بخطوات قصيرة سريعة بأقصى سرعة يسمح بها الحمل. وحيث يميل الجسم في الدفع للأمام نحو الزحافة ويستعين بالصدر والترايسبس، يرجح الجر العكسي الجسم إلى الخلف فتتولى الرباعية القيادة، مع السمانة والألويات والأوتار وأسفل الظهر والساعدين مساعدين كما يسجل السطر.",
    },
    sections: {
      en: {
        muscles: "The quads own the drag because every backward step is a knee extension performed with the torso tipped back: the leg reaches behind, plants, and straightens to shove the sled along, exactly the pattern the row's extend-through-the-legs instruction describes. The glutes and hamstrings assist that extension from the hip, and the calves finish each push at the toes. The secondary list is unusually honest about the upper body's share — the forearms squeeze the rope or straps for the whole trip, and the lower back works statically to hold the leaning-back posture against the sled's pull. Nothing moves quickly above the waist; it simply has to refuse to let go.",
        mistakes: [
          { error: "Letting the rope out to arm's length and sitting into a deep squat.", fix: "Hold the handles close with the arms long but not slack, and stay tall enough that the legs — not a crouch — do the extending; the row wants short steps, not a seated drag." },
          { error: "Twisting around to check the path mid-trip.", fix: "Choose a clear lane before the first trip and look over the same shoulder each time, or ask a partner to watch the far end; a twisted lower back under sled load is the fastest way to end the session." },
          { error: "Taking long lunging strides to cover the ground faster.", fix: "Short, quick steps are the row's own instruction — long strides stall the sled between pushes and turn the drag into a lunge the knees did not sign up for." },
          { error: "Loading the sled so heavily that the steps crawl.", fix: "The row asks you to move as quickly as possible; pick a weight that keeps the stride brisk, and only then add plates. A drag that becomes a slow grind has stopped training what the page promises." },
        ],
        alternatives: "The sled pages in this library split by direction and by harness. The forward sled push loads the quads with the torso leaning in; the harness drag pulls with straps across the shoulders; the bear-crawl sled drag adds a low, four-point crawl between loads. Away from a sled, the bodyweight walking lunge gives the quads the same feel of extending under load, and the leg press trains the pattern supported and heavy. Our intermediate gym program places sled work as the conditioning finisher on lower days.",
        progression: "Distance, then load, then speed — in that order. Begin with an empty or lightly loaded sled for trips of about twenty metres, concentrating on the lean and the short stride; when ten trips feel controlled, add a plate. Once the load is honest, the next dial is speed: covering the same ground in fewer strides, or resting less between trips. Advanced lifters can pair a forward push with a backward drag over the same lane so each direction rests the muscles the other leads with, or stretch the distance to forty metres for a longer effort.",
        programming: "Four to six trips of twenty to forty metres, with two to three minutes of rest between trips, is a common conditioning dose; as a strength accessory the same trips go heavier with fuller rest. Backward dragging fits at the end of a lower-body session, when the quads have already been trained and a slow fatigue will not steal from the next day's squats, or on a dedicated conditioning day alongside the forward push. Because the row asks for speed, keep each trip honest — a stopwatch on the lane is the simplest way to see whether the load is helping or merely heavy.",
        safety: "Walking backwards is the part to respect. Clear the lane of plates and people, and walk it once forward before the first loaded trip so the surface and the turn-around point are known. The lean-back posture also asks the lower back to hold steady for the whole trip; if it starts to round, or the hands can no longer keep their grip, the load is too heavy for the forearms and the spine alike. Finish the session before the grip fails — a sled dropped in the middle of a lane is a trip hazard for everyone behind you.",
      },
      ar: {
        muscles: "الرباعية تملك الجر لأن كل خطوة إلى الخلف هي مدّ للركبة والجذع مائل إلى الوراء: تمتد الساق خلفك وتثبت ثم تستقيم لتدفع العربة، وهو النمط نفسه الذي تصفه خطوة مدّ الساقين. وتساعد الألويات والأوتار ذلك المدّ من جهة الورك، وتنهي السمانة كل دفعة عند الأصابع. وقائمة المساعدة صريحة بشكل غير معتاد فيما يخص أعلى الجسم: فالساعدان يضغطان الحبل أو الأحزمة طوال الرحلة، وأسفل الظهر يعمل بلا حركة ليحافظ على ميل الجذع ضد شدّ العربة. لا شيء يتحرك بسرعة فوق الوسط؛ مهمته فقط أن يرفض التخلي عن القبضة.",
        mistakes: [
          { error: "إطالة الحبل حتى تمدد الذراعين والجلوس في قرفصاء عميقة.", fix: "أمسك المقبضين قريبين والذراعان طويلتان بلا ارتخاء، وابقَ منتصبًا بالقدر الذي يجعل الساقين لا القرفصاء هما من تمدّان؛ فالسطر يطلب خطوات قصيرة لا جرًّا جالسًا." },
          { error: "الالتفات لتفقد الطريق في منتصف الرحلة.", fix: "اختر ممرًا خاليًا قبل أول رحلة والتفت دائمًا فوق الكتف نفسه، أو اطلب من شريك أن يراقب النهاية البعيدة؛ فأسفل ظهر ملتوٍ تحت حمل العربة أسرع طريق لإنهاء الجلسة." },
          { error: "خطوات طويلة متهادية لتقطع المسافة أسرع.", fix: "الخطوات القصيرة السريعة هي تعليمات السطر نفسه؛ فالخطوات الطويلة توقف العربة بين الدفعات وتحول الجر إلى طعن لم توافق عليه الركبتان." },
          { error: "تحميل العربة حتى تزحف الخطوات.", fix: "يطلب السطر التحرك بأسرع ما يمكن؛ اختر وزنًا يبقي الخطوة نشيطة ثم أضف الأقراص. والجر الذي يتحول إلى طحن بطيء يتوقف عن تدريب ما تعد به الصفحة." },
        ],
        alternatives: "تنقسم صفحات الزحافة في هذه المكتبة بالاتجاه وبطريقة السحب: الدفع للأمام يحمل الرباعية والجذع مائل إلى الأمام، وجر الزحافة بالحزام يشدّ بالأحزمة على الكتفين، وجر الزحافة بزحف الدب يجعل الجسم منخفضًا على أربع بين الحمولات. وبعيدًا عن الزحافة يمنح الطعن المتحرك بوزن الجسم الرباعية الإحساس نفسه بالمدّ تحت الحمل، ويدرب الضغط بالرجلين النمط نفسه بمساندة ووزن أكبر. وبرنامج الصالة المتوسط لدينا يجعل عمل الزحافة ختامًا للياقة في أيام الأرجل.",
        progression: "المسافة، ثم الحمل، ثم السرعة، بهذا الترتيب. ابدأ بعربة فارغة أو خفيفة لمسافة نحو عشرين مترًا، وركّز على الميل والخطوة القصيرة؛ فإذا أحسست بالتحكم في عشر رحلات أضف قرصًا. وحين يصبح الحمل صادقًا يأتي دور السرعة: قطع المسافة نفسها بخطوات أقل، أو تقليل الراحة بين الرحلات. ويستطيع المتقدم أن يجمع بين دفعة أمامية وجرّ خلفي في الممر نفسه، فيرتاح ما يقود في كل اتجاه بينما يعمل الآخر، أو أن يطيل المسافة إلى أربعين مترًا لمجهود أطول.",
        programming: "من أربع إلى ست رحلات، كل رحلة من عشرين إلى أربعين مترًا، براحة دقيقتين إلى ثلاث بينها، جرعة لياقة شائعة؛ وكتمرين قوة مساند تذهب الرحلات نفسها بحمل أثقل وراحة أكمل. ويجلس الجر للخلف في نهاية جلسة أرجل، بعد أن تتدرب الرباعية، حتى لا يسرق التعب البطيء من سكوات الغد، أو في يوم لياقة مخصص بجانب الدفع الأمامي. ولأن السطر يطلب السرعة، أبقِ كل رحلة أمينة؛ فساعة على الممر أبسط وسيلة لمعرفة هل يساعد الحمل أم أنه ثقيل فقط.",
        safety: "المشي إلى الخلف هو الجزء الذي يستحق الاحترام. أخلِ الممر من الأقراص والناس، وامشِ فيه مرة إلى الأمام قبل أول رحلة محملة لتعرف الأرض ونقطة الالتفات. وميل الجذع إلى الخلف يطلب من أسفل الظهر الثبات طوال الرحلة؛ فإن بدأ ينحني أو عجزت اليدان عن القبضة، فالحمل أثقل من أن يحمله الساعدان والعمود الفقري معًا. وأنهِ الجلسة قبل أن تفشل القبضة؛ فالعربة المتروكة في منتصف الممر عقبة لمن خلفك.",
      },
    },
    faq: {
      en: [
        { q: "How does the backward drag differ from the sled push in the muscles it uses?", a: "Both list the quads as primary with the calves, glutes and hamstrings as seconds. The push adds the chest and triceps because you lean into the handles; the drag adds the forearms and lower back because you lean back and hold on." },
        { q: "How heavy should the sled be for backward drags?", a: "Heavy enough to feel the pull, light enough to keep short quick steps — the row's instruction is to move as fast as possible. Most beginners start with the sled alone or a single plate and build from there." },
        { q: "Is the backward drag easy on the knees?", a: "Many coaches use backward sled work in conditioning blocks because the stepping pattern has no impact, but anyone with knee pain should lighten the load and shorten the stride before stopping altogether. Sharp pain is the signal to end the session." },
        { q: "Can I do the backward drag without a sled?", a: "The movement needs something that slides — a sled on turf or a rubber floor. Without one, the bodyweight walking lunge or the leg press covers the quad-led extension pattern, though neither reproduces the lean-back hold." },
      ],
      ar: [
        { q: "كيف يختلف الجر للخلف عن دفع الزحافة في العضلات التي يستعملها؟", a: "كلاهما يجعل الرباعية أساسية والسمانة والألويات والأوتار مساعدة. الدفع يضيف الصدر والترايسبس لأنك تميل نحو المقبضين، والجر يضيف الساعدين وأسفل الظهر لأنك تميل إلى الخلف وتمسك." },
        { q: "كم يجب أن يكون وزن العربة في الجر للخلف؟", a: "ثقيلًا بما تشعر بالشد، وخفيفًا بما تحافظ على خطوات قصيرة سريعة؛ فتعليمات السطر تطلب التحرك بأسرع ما يمكن. يبدأ أغلب المبتدئين بالعربة وحدها أو بقرص واحد ثم يبنون من هناك." },
        { q: "هل الجر للخلف لطيف على الركبتين؟", a: "يستعمل كثير من المدربين عمل الزحافة إلى الخلف في كتل اللياقة لأن نمط الخطوات بلا صدمة، لكن من يشعر بألم في الركبة ينبغي أن يخفف الحمل ويقصر الخطوة قبل أن يتوقف تمامًا. والألم الحاد إشارة إلى إنهاء الجلسة." },
        { q: "هل أستطيع أداء الجر للخلف دون زحافة؟", a: "تحتاج الحركة إلى شيء ينزلق، كعربة على أرض عشبية أو مطاطية. وبدونها يغطي الطعن المتحرك أو الضغط بالرجلين نمط المدّ الذي تقوده الرباعية، وإن لم يعيد أي منهما ثباتة الميل إلى الخلف." },
      ],
    },
    links: [
      { hrefEn: "/exercises/prowler-sprint", hrefAr: "/ar/exercises/prowler-sprint", labelEn: "Prowler sprint — the fast forward push", labelAr: "العدو بالبرويلر — الدفع الأمامي السريع" },
      { hrefEn: "/programs/gym-ppl-intermediate", hrefAr: "/ar/programs/gym-ppl-intermediate", labelEn: "Intermediate gym PPL program", labelAr: "برنامج الدفع والسحب والأرجل للصالة" },
      { hrefEn: "/blog/combine-hiit-strength-fat-loss-guide", hrefAr: "/ar/blog/hiit-strength-training-fat-loss-guide", labelEn: "Combining HIIT with strength training", labelAr: "الجمع بين التمرين عالي الكثافة وتمرين القوة" },
    ],
  },

  "balance-board": {
    intro: {
      en: "Three steps are all the row gives, and they describe the whole drill: set a balance board on the floor, step onto it, and stay there as long as you choose. No count, no load, no distance — the timer is the exercise. The library puts the calves in charge, with the quads and hamstrings as seconds, and grades it beginner-level because anyone can stand on a board; what takes practice is standing on one without the ankles wobbling, the knees stiffening or the arms windmilling. This is the page that turns standing still into training.",
      ar: "ثلاث خطوات هي كل ما يمنحه السطر، وهي تصف التمرين كاملًا: ضع لوح التوازن على الأرض، قف عليه، وابقَ ما شئت. لا عدّ ولا حملًا ولا مسافة؛ المؤقت هو التمرين. وتجعل المكتبة السمانة قائدة، والرباعية والأوتار مساعدة، وتضع الحركة في مستوى المبتدئين لأن الوقوف على لوح في وسع أي أحد؛ أما الوقوف عليه دون أن ترتجف الكواحل أو تتصلب الركبتان أو تلوّح الذراعان فذلك ما يحتاج تمرينًا. هذه هي الصفحة التي تحول الوقوف الساكن إلى تدريب.",
    },
    sections: {
      en: {
        muscles: "The calves are the first responders: the muscles on both sides of the shin and the calf itself tighten and release in tiny bursts to keep the board level, which is why the row lists them as primary. The quads and hamstrings share the knee's job — they keep the leg slightly sprung so the joint can absorb each tilt instead of locking against it. Higher up, the hip stabilizers and the trunk work without billing; nobody listed them, but after thirty seconds on a wobbly board the glutes and the abs make themselves known. Nothing here builds size; what builds is the speed and precision of the small corrections.",
        mistakes: [
          { error: "Gripping the floor with the toes and holding the breath.", fix: "Spread the weight across the whole foot and breathe steadily — clawed toes and a held breath turn a balance drill into a whole-body tension exercise." },
          { error: "Looking down at the board.", fix: "Fix the gaze on a point at eye level on the wall; the eyes feed the balance system far better when they are level and still." },
          { error: "Locking the knees straight to stop the wobble.", fix: "Keep a soft bend in the knees, as the quads and hamstrings on the secondary list suggest; locked legs turn the board's tilt directly into an ankle rock." },
          { error: "Holding on to the wall for the whole set.", fix: "Use a finger on a wall or chair to get started, then lift it for the last ten seconds; the balance only improves when the body is allowed to correct itself." },
        ],
        alternatives: "Balance work scales by surface. Standing on one foot on the floor is the entry rung; a folded towel or a firm cushion gives a softer, slower wobble than a board; a half-foam pad or a disc cushion falls between the two in difficulty. For the ankle itself, the ankle-circles page moves the joint through its range, and the single-leg glute bridge trains hip stability lying down. Our beginner full-body program uses single-leg standing as its cool-down balance drill.",
        progression: "Time is the first ladder: from a ten-second hold to twenty, thirty and finally a minute without the board touching down. Then narrow the base — feet closer together, then one foot, then arms folded across the chest instead of out for balance. Eyes closed is the hardest rung and belongs next to a wall. Advanced trainees add a slow squat on the board or pass a ball between the hands, which forces the ankles to correct a moving target.",
        programming: "Because the row lets the hold run as long as desired, a common structure is three to five holds of twenty to forty-five seconds, with equal rest, on most days of the week — balance is a skill and responds to frequent short practice more than to rare long sessions. It fits at the start of a session as a nervous-system wake-up before lower-body lifting, or at the end as a calm finisher. Keep each hold honest: the moment the ankles stop correcting and the body starts leaning, the drill has become standing.",
        safety: "The board can move out from under you. Place it on a non-slip surface, clear the area of anything that would hurt to fall against, and keep a wall or a sturdy chair within reach for the first sessions. Sharp ankle pain, or a pain that stays after stepping off, means the drill is not for that ankle today; anyone with a recent ankle injury should have balance work cleared by the practitioner treating it before standing on a wobbling surface.",
      },
      ar: {
        muscles: "السمانة أول المستجيبين: تنقبض عضلات جانبي الساق والسمانة نفسها وتنبسط في نبضات صغيرة متلاحقة ليظل اللوح مستويًا، ولهذا تجعلها المكتبة أساسية. وتتقاسم الرباعية والأوتار عمل الركبة؛ فهما تُبقيان الساق منبثقة قليلًا ليتمكن المفصل من امتصاص كل ميل بدل أن ينقفل ضده. وفي الأعلى يعمل مثبتو الورك والجذع دون أن يُذكرا في القائمة؛ فبعد ثلاثين ثانية على لوح متزعزع يشعر المرء بالألويات والبطن بلا إنذار. لا شيء هنا يبني الحجم؛ ما يُبنى هو سرعة التصحيحات الصغيرة ودقتها.",
        mistakes: [
          { error: "القبض على الأرض بالأصابع وحبس النفس.", fix: "وزّع الوزن على القدم كلها وتنفّس بانتظام؛ فالأصابع المقوسة والنفس المحبوس يحولان تمرين توازن إلى تمرين شد لكل الجسم." },
          { error: "النظر إلى اللوح.", fix: "ثبّت النظر على نقطة في مستوى العين على الحائط؛ فالعين تخدم جهاز التوازن بكفاءة أكبر حين تكون مستوية وساكنة." },
          { error: "قفل الركبتين لإيقاف الاهتزاز.", fix: "أبقِ في الركبتين ثنية خفيفة كما توحي القائمة الثانوية للرباعية والأوتار؛ فالساقان المقفلتان تحوّلان ميل اللوح مباشرة إلى اهتزاز في الكاحل." },
          { error: "التعلق بالحائط طوال المجموعة.", fix: "استعمل إصبعًا على حائط أو كرسي للبداية ثم ارفعه في الثواني العشر الأخيرة؛ فالتوازن لا يتحسن إلا إذا تُرك للجسم أن يصحح نفسه." },
        ],
        alternatives: "يتدرج عمل التوازن بسطح الوقوف. الوقوف على قدم واحدة على الأرض هو الدرجة الأولى، ومنشفة مطوية أو وسادة صلبة تتزعزع ألطف وأبطأ من لوح، ووسادة نصف إسفنجية أو قرص مطاطي يجلس بينهما. وللكاحل نفسه تحرك صفحة دوائر الكاحلين المفصل في مداه الكامل، ويدرب جسر الألوية بساق واحدة ثبات الورك مستلقيًا. ويستعمل برنامج المبتدئين المنزلي لدينا الوقوف على ساق واحدة تمرينًا للتوازن في التهدئة.",
        progression: "الوقت أول السلم: من تثبيت عشر ثوانٍ إلى عشرين ثم ثلاثين ثم دقيقة كاملة دون أن يلمس اللوح الأرض. ثم ضيّق القاعدة: القدمان أقرب إلى بعضهما، ثم قدم واحدة، ثم الذراعان مطويتان على الصدر بدل أن تمتدا للتوازن. وإغماض العينين أصعب درجة ولا تُجرَّب إلا بجانب حائط. ويضيف المتدربون المتقدمون سكواتًا بطيئًا على اللوح أو تمرير كرة بين اليدين، فيُجبر الكاحل على تصحيح هدف متحرك. وبعد إتقان الوقوف المتوازي جرّب وضع إحدى القدمين أمام الأخرى قليلًا؛ فالوقفة المائلة تغير العضلات التي تصحح الميل وتشبه وقفات الحياة اليومية أكثر من الوقوف المتوازي.",
        programming: "لأن السطر يترك التثبيت طويلًا كما تشاء، فبنية شائعة أن تكون ثلاث إلى خمس تثبيتات من عشرين إلى خمس وأربعين ثانية براحة مساوية، في أغلب أيام الأسبوع؛ فالتوازن مهارة تستجيب للتكرار القصير المتواتر أكثر من الجلسات الطويلة النادرة. ويصلح في بداية الجلسة إيقاظًا للجهاز العصبي قبل رفع الأرجل، أو في نهايتها ختامًا هادئًا. وأبقِ كل تثبيت أمينًا: فبمجرد أن تتوقف الكواحل عن التصحيح ويميل الجسم، يصبح التمرين وقوفًا لا غير.",
        safety: "قد ينزلق اللوح من تحتك. ضعه على سطح غير زلق، وأخلِ ما حولك مما يؤذي السقوط عليه، وأبقِ حائطًا أو كرسيًا متينًا في متناول يدك في الجلسات الأولى. وألم الكاحل الحاد أو الألم الذي يبقى بعد النزول عن اللوح معناه أن هذا التمرين ليس لكاحلك اليوم؛ ومن أصيب كاحله حديثًا عليه أن يستأذن من يعالجه قبل أن يقف على سطح يتزعزع.",
      },
    },
    faq: {
      en: [
        { q: "How long should I stand on a balance board?", a: "The row leaves it to you: hold as long as desired. Most beginners manage ten to twenty seconds at first; building to three or four holds of thirty seconds on each stance is a solid early target." },
        { q: "Does a balance board build calf muscle?", a: "It works the calves constantly but in small corrections, so the effect is endurance and reaction speed rather than size. Pair it with the standing calf-raise page when growth is the goal." },
        { q: "Should I look at the board or straight ahead?", a: "Straight ahead, at a point at eye level. Looking down makes the balance system depend on what the feet feel, which is harder; that is why balancing with the eyes closed is the hardest version." },
        { q: "Is it normal to wobble a lot at first?", a: "Yes — the wobble is the training. Corrections at the ankle and hip are exactly what the row's hold is asking for, and they get smaller and faster with practice." },
      ],
      ar: [
        { q: "كم أقف على لوح التوازن؟", a: "يترك لك السطر القرار: حافظ على التوازن ما شئت. يقف أغلب المبتدئين عشرًا إلى عشرين ثانية في البداية؛ والوصول إلى ثلاث أو أربع تثبيتات من ثلاثين ثانية على كل وقفة هدف أولي جيد." },
        { q: "هل يبني لوح التوازن عضلة السمانة؟", a: "يشغل السمانة باستمرار لكن بتصحيحات صغيرة، فأثره في التحمل وسرعة رد الفعل لا في الحجم. فأقرنه بصفحة رفع السمانة واقفًا حين يكون الهدف النمو." },
        { q: "أنظر إلى اللوح أم إلى الأمام؟", a: "إلى الأمام، إلى نقطة في مستوى العين. فالنظر إلى الأسفل يجعل جهاز التوازن يعتمد على ما تشعر به القدمان، وهذا أصعب؛ ولهذا كان التوازن مع إغماض العينين أصعب نسخة." },
        { q: "هل الاهتزاز الكثير في البداية طبيعي؟", a: "نعم؛ فالاهتزاز هو التدريب. التصحيحات في الكاحل والورك هي بالضبط ما يطلبه تثبيت السطر، وهي تصغر وتسرع مع التمرين." },
      ],
    },
    links: [
      { hrefEn: "/exercises/ankle-circles", hrefAr: "/ar/exercises/ankle-circles", labelEn: "Ankle circles — mobility for the joint underneath", labelAr: "دوائر الكاحلين — مرونة للمفصل الذي تحته" },
      { hrefEn: "/programs/home-beginner-fullbody", hrefAr: "/ar/programs/home-beginner-fullbody", labelEn: "Beginner home full-body program", labelAr: "برنامج الجسم الكامل المنزلي للمبتدئين" },
      { hrefEn: "/workout-tracker", hrefAr: "/ar/workout-tracker", labelEn: "Log your balance holds in the free tracker", labelAr: "سجّل تثبيتات التوازن في المتتبع المجاني" },
    ],
  },

  "front-leg-raises": {
    intro: {
      en: "A chair, one hand and a swinging leg — that is the entire apparatus. The row stages it: stand beside a chair or other support holding on with one hand, swing the leg forward with the knee straight, let the swing carry down and back as far as flexibility allows, repeat five to ten times and change legs. The word to notice is swing: this is a dynamic hamstring movement, not a held stretch, and the library bills the hamstrings as primary with no secondary at all. The count is low on purpose — the legs are being woken and warmed, not worn out.",
      ar: "كرسي ويد واحدة وساق تتأرجح؛ هذه كل الأدوات. ترسم المكتبة المشهد: قف بجانب كرسي أو دعم آخر ممسكًا بيد واحدة، واهز الساق إلى الأمام وهي مستقيمة، ودع الأرجحة تكمل نزولًا إلى الخلف في حدود ما تسمح به مرونتك، وكرر خمس إلى عشر مرات ثم بدّل الساقين. والكلمة التي تستحق التوقف هي «اهتز»: فهذه حركة ديناميكية للأوتار لا تمدد مثبت، وتجعلها المكتبة أساسية بلا أي عضلة مساعدة. والعدد قليل عمدًا؛ فالساقان تُوقظان ويُحميان لا يُرهقان.",
    },
    sections: {
      en: {
        muscles: "The hamstrings run the show: as the straight leg rises in front, they lengthen across the back of the thigh until the pull is felt, then release as the leg drops; the backward half of the swing lets the hip open while the hamstrings shorten again. Because the knee stays locked, the stretch reaches the whole muscle group rather than being absorbed at the joint. Nothing else is billed, but the standing leg's hip and the torso work quietly to keep the body from tipping with each swing — which is exactly what the hand on the chair is there to prevent.",
        mistakes: [
          { error: "Bending the knee as the leg rises.", fix: "Keep the leg straight, as the row insists; a bent knee shortens the hamstring and removes the stretch, which is the entire reason for the drill." },
          { error: "Leaning back or twisting the torso to lift the leg higher.", fix: "Stay tall over the standing hip and let the leg rise only as high as it can with the body still — height earned by leaning is height the hamstring never felt." },
          { error: "Forcing the backward swing past what flexibility allows.", fix: "The row sets the limit at your own flexibility. Let the leg swing back on its own momentum and stop short of the point where the lower back arches." },
          { error: "Rushing through twenty bouncy reps.", fix: "Stick to the five to ten swings per leg the row prescribes and make each one a full, controlled arc; doubling the count with half the range warms nothing." },
        ],
        alternatives: "The same hamstring family spreads across several pages here. The side-leg-raise version swings the leg out to the side for the abductors; the rear-leg raise lifts the leg behind for the glutes; the standing hamstring-and-calf stretch holds the position this page swings through. Anyone without a chair can rest a hand on a wall instead, and the seated floor hamstring stretch gives the same muscle a longer, calmer hold after training. Our beginner gym program places dynamic swings at the start of lower-body days.",
        progression: "Range grows with practice, not with effort. Start with swings that reach waist height and let the arc lengthen over the weeks until the foot arrives at head height without the torso leaning. Once ten smooth swings per leg feel easy, add a second round, or slow the swing so the leg pauses for a beat at the front — control, not height, is the next rung. Light ankle weights are a late addition many coaches reserve for dancers and martial artists; for a gym warm-up they are unnecessary.",
        programming: "Five to ten swings per leg, one or two rounds, is the dose the row itself writes. Place it in the warm-up, after a few minutes of easy movement and before the first squat or hinge, so the hamstrings meet their working range under control rather than under load; it also works well before a run. Breathe normally throughout — exhale as the leg rises, inhale as it drops — rather than holding the breath against the stretch. On rest days the same movement serves as a gentle way to loosen stiff hamstrings with nothing more than a chair.",
        safety: "The lower back is the part to guard. Every error that buys height — leaning back, twisting, forcing the backward swing — pays for it with an arched lumbar spine, so the supporting hand stays honest and the torso tall. The standing leg's knee should also stay soft rather than locked. A sharp pain at the back of the thigh, rather than a stretching feeling, means the range is too ambitious for today; ease the height before ending the set.",
      },
      ar: {
        muscles: "الأوتار تدير العرض: مع ارتفاع الساق المستقيمة إلى الأمام تطول عبر مؤخرة الفخذ حتى يُحس بالشد، ثم تنبسط مع هبوط الساق؛ ونصف الأرجحة الخلفي يفتح الورك بينما تقصر الأوتار من جديد. ولأن الركبة تبقى ممدودة يبلغ التمدد المجموعة العضلية كلها بدل أن يمتصه المفصل. ولا تُذكر أي عضلة أخرى، لكن ورك الساق الواقفة والجذع يعملان بصمت ليردّا الجسم عن الميل مع كل أرجحة، وهذا بالضبط سبب وجود اليد على الكرسي.",
        mistakes: [
          { error: "ثني الركبة مع ارتفاع الساق.", fix: "أبقِ الساق مستقيمة كما يصرّ السطر؛ فالركبة المنثنية تقصر الوتر وتلغي التمدد، وهو سبب التمرين كله." },
          { error: "الميل إلى الخلف أو لفّ الجذع لرفع الساق أعلى.", fix: "ابقَ منتصبًا فوق ورك الساق الواقفة ودع الساق ترتفع فقط إلى الحد الذي يبقى فيه الجسم ساكنًا؛ فالارتفاع المشترى بالميل ارتفاع لم تشعر به الأوتار." },
          { error: "إجبار الأرجحة الخلفية على ما يتجاوز المرونة.", fix: "يحدد السطر الحد بمرونتك أنت. دع الساق تتأرجح إلى الخلف بزخمها وتوقف قبل النقطة التي يتقوس عندها أسفل الظهر." },
          { error: "العجلة في عشرين تكرارًا مرتدًّا.", fix: "التزم بخمس إلى عشر أرجحات لكل ساق كما يصف السطر واجعل كل واحدة قوسًا كاملًا مضبوطًا؛ فمضاعفة العدد بمدى نصفه لا يحمي شيئًا." },
        ],
        alternatives: "تمتد عائلة الأوتار نفسها على صفحات عدة هنا. رفع الرجل جانبيًا يهز الساق إلى الخارج لمباعدات الورك، ورفع الرجل للخلف يرفعها إلى الخلف للألويات، وإطالة الخلفية والسمانة واقفًا تثبت الوضع الذي تهزه هذه الصفحة. ومن لا يجد كرسيًا يستند إلى حائط، وتعطي إطالة الخلفية جالسًا على الأرض العضلة نفسها تثبيتًا أطول وأهدأ بعد التدريب. ويضع برنامج المبتدئين في الصالة لدينا الأرجحات الديناميكية في بداية أيام الأرجل.",
        progression: "المدى ينمو بالتمرين لا بالجهد. ابدأ بأرجحات تبلغ مستوى الخصر ودع القوس يطول مع الأسابيع حتى تصل القدم إلى مستوى الرأس دون أن يميل الجذع. فإذا صارت عشر أرجحات منتظمة لكل ساق سهلة فأضف جولة ثانية، أو أبطئ الأرجحة بحيث تتوقف الساق لحظة في الأمام؛ فالضبط لا الارتفاع هو الدرجة التالية. وأثقال الكاحل الخفيفة إضافة متأخرة يتركها كثير من المدربين لراقصي الباليه ولاعبي الفنون القتالية؛ وهي غير لازمة في إحماء صالة.",
        programming: "من خمس إلى عشر أرجحات لكل ساق، في جولة أو جولتين، هي الجرعة التي يكتبها السطر بنفسه. ضعها في الإحماء، بعد دقائق من الحركة الخفيفة وقبل أول سكوات أو مفصلة، لتقابل الأوتار مداها العامل تحت الضبط لا تحت الحمل؛ وتصلح كذلك قبل الجري. وتنفّس طبيعيًا طوال الوقت، زفير مع ارتفاع الساق وشهيق مع هبوطها، بدل أن تحبس النفس ضد التمدد. وفي أيام الراحة تؤدي الحركة نفسها دورًا لطيفًا في تليين الأوتار المتصلبة بلا عتاد يتجاوز كرسيًا، وتصلح كذلك في منتصف يوم عمل طويل أمام المكتب لتحريك مؤخرة الفخذ دون تغيير ملابس ولا انتقال إلى الصالة.",
        safety: "أسفل الظهر هو الجزء المحروس. كل خطأ يشتري الارتفاع، بالميل إلى الخلف أو اللفّ أو إجبار الأرجحة الخلفية، يدفع ثمنه بتقوس قطني، فلتكن يد الاستناد أمينة والجذع منتصبًا. وركبة الساق الواقفة ينبغي أن تبقى لينة لا مقفلة. والألم الحاد في مؤخرة الفخذ، بدل الإحساس بالتمدد، معناه أن المدى أكبر من اللازم اليوم؛ خفف الارتفاع قبل أن تنهي المجموعة.",
      },
    },
    faq: {
      en: [
        { q: "Is this a stretch or a strength exercise?", a: "A dynamic stretch: the leg swings with controlled momentum and never holds, which makes it a warm-up movement. The library lists only the hamstrings because they are the tissue being lengthened with each arc." },
        { q: "How high should the leg go?", a: "Only as high as it reaches with the knee straight and the torso still. Height grows with regular practice; forcing it with a lean teaches the lower back to take the load instead." },
        { q: "Can I do front leg raises without a chair?", a: "Yes — a wall, a rail or a door frame does the same job. The support exists so the torso can stay upright while the leg swings; without it most people lean and lose the hamstring stretch." },
        { q: "When should I do them in a workout?", a: "Before lower-body training or running, once the body is warm. Five to ten swings per leg, as the row prescribes, is enough; save long static hamstring holds for after the session." },
      ],
      ar: [
        { q: "هل هذا تمدد أم تمرين قوة؟", a: "تمدد ديناميكي: تتأرجح الساق بزخم مضبوط ولا يُثبت الوضع، ولهذا فهو حركة إحماء. ولا تذكر المكتبة الأوتار وحدها إلا لأنها النسيج الذي يطول مع كل قوس." },
        { q: "إلى أي ارتفاع تصل الساق؟", a: "فقط إلى الحد الذي تبلغه والركبة ممدودة والجذع ساكن. الارتفاع ينمو بالتمرين المنتظم؛ وإجباره بالميل يعلّم أسفل الظهر أن يحمل بدل الأوتار." },
        { q: "هل أستطيع أداء رفع الساق الأمامية دون كرسي؟", a: "نعم؛ فحائط أو قضيب أو إطار باب يؤدي الوظيفة نفسها. الاستناد موجود ليبقى الجذع منتصبًا أثناء أرجحة الساق؛ وبدونه يميل أغلب الناس فيفقدون تمدد الأوتار." },
        { q: "متى أؤديها في التمرين؟", a: "قبل تدريب الأرجل أو الجري، بعد أن يسخن الجسم. خمس إلى عشر أرجحات لكل ساق كما يصف السطر تكفي؛ ودع التثبيت الطويل للأوتار إلى ما بعد الجلسة." },
      ],
    },
    links: [
      { hrefEn: "/exercises/side-leg-raises", hrefAr: "/ar/exercises/side-leg-raises", labelEn: "Side leg raises — the outward swing", labelAr: "رفع الرجل جانبيًا — الأرجحة إلى الخارج" },
      { hrefEn: "/blog/warm-up-before-lifting-5min-routine", hrefAr: "/ar/blog/best-dynamic-stretching-exercises-athletes-injury-prevention", labelEn: "Dynamic stretches before lifting", labelAr: "أفضل تمارين التمدد الديناميكي للرياضيين" },
      { hrefEn: "/programs/gym-beginner-fullbody", hrefAr: "/ar/programs/gym-beginner-fullbody", labelEn: "Beginner gym full-body program", labelAr: "برنامج الجسم الكامل في الصالة للمبتدئين" },
    ],
  },

  "groiners": {
    intro: {
      en: "Start in a push-up position, jump both feet forward so they land beside the hands, and jump straight back — that is the groiner, in the row's own three steps, repeated for ten to twenty reps with the head kept up throughout. The library names the adductors as the only muscle, which tells you what the landing is for: with the feet outside the hands and the knees dropped wide, the inner thighs are opened under the body's own weight, then released. Unlike the slow adductor stretches elsewhere in the library, this one moves; it is graded intermediate because it asks for a jump on every rep.",
      ar: "ابدأ في وضع الضغط، اقفز بالقدمين معًا إلى الأمام لتهبطا بجانب اليدين، ثم اقفز إلى الخلف؛ هذا هو تمرين الجروينر في خطوات السطر الثلاث نفسها، ويُكرر من عشرة إلى عشرين مرة والرأس مرفوع طوال الوقت. وتسمي المكتبة العضلات الضامة العضلة الوحيدة، وهذا يخبرك لماذا الهبوط: فمع القدمين خارج اليدين والركبتين متدليتين على اتساعهما تنفتح الفوخذ الداخلية تحت وزن الجسم نفسه ثم تنبسط. وخلافًا لتمارين تمدد الضامة البطيئة الأخرى في المكتبة، هذه الحركة تتحرك؛ وقد صُنفت متوسطة لأنها تطلب قفزة في كل تكرار.",
    },
    sections: {
      en: {
        muscles: "The adductors — the inner-thigh muscles that pull the legs toward each other — are stretched each time the feet land wide of the hands and the hips sink between them, and they work each time the legs spring back to the push-up position. The landing also loads them eccentrically: the body drops into the wide position and the inner thighs catch it, which is the part that leaves beginners sore the next day. Nothing else is billed, but the shoulders, chest and arms hold the top of the push-up position throughout, and the core keeps the hips from sagging between jumps.",
        mistakes: [
          { error: "Landing the feet on top of the hands.", fix: "The row says beside the hands: plant the feet just outside the little fingers with the heels down, so the adductors get the stretch instead of the wrists getting landed on." },
          { error: "Letting the head drop toward the floor.", fix: "Keep the head up, as the step insists — looking forward keeps the chest open and the back long in a position that otherwise rounds the spine." },
          { error: "Hips high and knees together on landing.", fix: "Sink the hips and let the knees fall wide; a high, narrow landing is just a jumping jack with poor posture and stretches nothing." },
          { error: "Bouncing off stiff, straight legs.", fix: "Bend the knees on landing and absorb the jump through the legs before springing back; stiff landings jar the ankles and lower back." },
        ],
        alternatives: "The library carries several adductor pages at different speeds. The side-lying groin stretch and the lying bent-leg groin stretch hold the same opening statically; the world's greatest stretch folds the groiner position into a lunge with a slow reach. When jumping is off the menu, step one foot at a time up beside the hands, hold a few seconds, and step back — the same stretch with none of the impact. Our home fat-loss program uses bodyweight drills like this inside conditioning rounds.",
        progression: "The regression comes first: a stepping groiner, one foot at a time with a two-second hold in the wide position, teaches the landing before any jump. The full version follows, and then the dial is control rather than speed — pausing at the bottom for a beat each rep, or landing more quietly. Advanced trainees add depth: rocking the hips forward and down on each landing so the inner thighs open further. Adding reps beyond twenty changes little; adding depth changes the stretch.",
        programming: "Ten to twenty repetitions, as the row prescribes, for two or three rounds with about a minute between rounds, is the usual dose. The movement sits naturally in a warm-up before squats, lunges or any lower-body session that needs open hips, performed after a general pulse-raiser so the adductors are warm before a jump loads them; it also works as a station in a bodyweight circuit. Because every rep is a landing, the surface matters — a rubber floor or firm grass beats concrete. Stop the set when the landing stops being quiet.",
        safety: "This is a jump, and the row's intermediate grade reflects that. Warm up thoroughly first, since cold adductors are unforgiving when stretched under body weight in mid-air, and leave the movement out entirely in the days after an inner-thigh strain. Anyone with wrist trouble should limit the range or skip the drill, since the hands carry the body's weight at the bottom of every rep. A sharp pull in the groin, as opposed to a stretching feeling, means the feet landed too wide for today.",
      },
      ar: {
        muscles: "العضلات الضامة — عضلات الفخذ الداخلية التي تجذب الساقين إلى بعضهما — تتمدد كلما هبطت القدمان بعيدًا عن اليدين وغاص الوركان بينهما، وتعمل كلما ارتدت الساقان إلى وضع الضغط. والهبوط يحملها أيضًا في المرحلة السالبة: يهبط الجسم إلى الوضع الواسع وتلتقطه الفوخذ الداخلية، وهذا هو الجزء الذي يترك وجعًا لدى المبتدئين في اليوم التالي. ولا تُذكر عضلة أخرى، لكن الكتفين والصدر والذراعين يحملان أعلى وضع الضغط طوال الوقت، والجذع يمنع الوركين من السقوط بين القفزات.",
        mistakes: [
          { error: "هبوط القدمين فوق اليدين.", fix: "يقول السطر بجانب اليدين: ثبت القدمين خارج الخنصرين قليلًا والكعبان إلى الأرض، فتنال الضامة التمدد بدل أن ينال المعصمان الهبوط." },
          { error: "إسقاط الرأس نحو الأرض.", fix: "أبقِ الرأس مرفوعًا كما تصرّ الخطوة؛ فالنظر إلى الأمام يبقي الصدر مفتوحًا والظهر طويلًا في وضع يقوّس العمود الفقري لولا ذلك." },
          { error: "وركان مرتفعان وركبتان متلاصقتان عند الهبوط.", fix: "اغص بالوركين ودع الركبتين تنفتحان على اتساعهما؛ فالهبوط المرتفع الضيق مجرد تمرين نط بوضع سيئ ولا يمدد شيئًا." },
          { error: "الارتداد عن ساقين صلبتين مستقيمتين.", fix: "اثنِ الركبتين عند الهبوط وامتص القفزة بالساقين قبل أن ترتد إلى الخلف؛ فالهبوط المتصلب يهز الكاحلين وأسفل الظهر." },
        ],
        alternatives: "تحمل المكتبة صفحات عدة للضامة بسرعات مختلفة. إطالة الأربية على الجانب وإطالة الأربية مستلقيًا بركبة مثنية يثبتان الانفتاح نفسه بلا حركة، وأعظم إطالة في العالم تطوي وضع الجروينر في طعنة مع مدٍ بطيء. وحين تكون القفزة ممنوعة، اخطُ بقدم واحدة في كل مرة بجانب اليدين، وثبّت ثوانٍ، وارجع؛ فهو التمدد نفسه بلا أي صدمة. ويستعمل برنامج إنقاص الدهون المنزلي لدينا حركات بوزن الجسم كهذه داخل جولات اللياقة.",
        progression: "الدرجة الأسهل أولًا: جروينر بالخطو، قدم واحدة في كل مرة مع تثبيت ثانيتين في الوضع الواسع، يعلّم الهبوط قبل أي قفزة. ثم يأتي النسخ الكاملة، وبعدها يكون المفتاح الضبط لا السرعة، بتوقف لحظة في القاع في كل تكرار أو بهبوط أكثر هدوءًا. ويضيف المتدربون المتقدمون العمق: إرجاحة الوركين إلى الأمام وإلى الأسفل في كل هبوط لتفتح الفوخذ الداخلية أكثر. وزيادة العدد عن عشرين تغير قليلًا؛ وزيادة العمق تغير التمدد. ومن أراد علامة تقدم يراقبها فليلاحظ هل يقترب الكعبان من الأرض في الوضع الواسع؛ فاقترابهما دليل على أن الضامة قبلت المدى كاملًا لا جزءًا منه.",
        programming: "من عشرة إلى عشرين تكرارًا كما يصف السطر، في جولتين أو ثلاث براحة نحو دقيقة بينها، هي الجرعة المعتادة. وتجلس الحركة طبيعيًا في الإحماء قبل السكوات أو الطعن أو أي جلسة أرجل تحتاج وركين مفتوحين، وتؤدى بعد رفع عام لنبض القلب حتى تسخن الضامة قبل أن تحملها قفزة؛ وتصلح كذلك محطة في دائرة بوزن الجسم. ولأن كل تكرار هبوط، فالسطح مهم: أرض مطاطية أو عشب صلب أفضل من الخرسانة. وأوقف المجموعة حين يكف الهبوط عن الهدوء.",
        safety: "هذه قفزة، وتصنيف السطر لها متوسط يعكس ذلك. أحمِ جيدًا أولًا، فالضامة الباردة لا تسامح حين تُمدد تحت وزن الجسم في الهواء، واترك الحركة كليًا في الأيام التي تلي شدّ الفخذ الداخلي. ومن يعاني رسغيه فليحدد المدى أو ليتخطَّ التمرين، لأن اليدين تحملان وزن الجسم في قاع كل تكرار. والشد الحاد في الأربية، بدل الإحساس بالتمدد، معناه أن القدمين هبطتا أوسع من اللازم اليوم.",
      },
    },
    faq: {
      en: [
        { q: "What is a groiner, exactly?", a: "A jumping adductor stretch: from a push-up position both feet hop forward to land beside the hands with the knees wide, then hop back. The library counts ten to twenty repetitions and keeps the head up throughout." },
        { q: "Is it a stretch or a workout?", a: "Both, which is why it is graded intermediate. Each landing opens the inner thighs under body weight and each take-off loads the legs, so it raises the heart rate while it improves range of motion." },
        { q: "Can I do groiners without jumping?", a: "Yes — step one foot up beside the hand at a time, hold the wide position for a breath, and step back. You lose the conditioning effect but keep the adductor stretch." },
        { q: "Why do my wrists hurt during groiners?", a: "Because they carry much of your weight at the bottom of each rep. Spread the fingers, stack the shoulder over the wrist, and keep the head up so the chest does not collapse onto the hands." },
      ],
      ar: [
        { q: "ما تمرين الجروينر بالضبط؟", a: "تمدد للضامة بقفزة: من وضع الضغط تقفز القدمان معًا إلى الأمام لتهبطا بجانب اليدين والركبتان مفتوحتان، ثم تقفزان إلى الخلف. وتعدّ المكتبة من عشرة إلى عشرين تكرارًا والرأس مرفوع طوال الوقت." },
        { q: "هل هو تمدد أم تمرين؟", a: "كلاهما، ولهذا صُنف متوسطًا. كل هبوط يفتح الفوخذ الداخلية تحت وزن الجسم وكل قفزة تحمل الساقين، فيرفع النبض ويحسن المدى معًا." },
        { q: "هل أستطيع أداء الجروينر دون قفز؟", a: "نعم؛ اخطُ بقدم واحدة بجانب اليد في كل مرة، وثبّت الوضع الواسع نفسه لمدة نفس واحد، وارجع. تفقد أثر اللياقة وتحتفظ بتمدد الضامة." },
        { q: "لماذا تؤلمني رسغاي أثناء الجروينر؟", a: "لأنهما يحملان معظم وزنك في قاع كل تكرار. بسّط الأصابع، وأبقِ الكتف فوق الرسغ، وارفع الرأس حتى لا ينهار الصدر على اليدين." },
      ],
    },
    links: [
      { hrefEn: "/exercises/inchworm", hrefAr: "/ar/exercises/inchworm", labelEn: "Inchworm — the slow walk to the same position", labelAr: "حركة الدودة — المشي البطيء إلى الوضع نفسه" },
      { hrefEn: "/blog/hiit-home-fat-burning-workout", hrefAr: "/ar/blog/hiit-home-workout-guide", labelEn: "Home HIIT workouts with bodyweight drills", labelAr: "تمارين منزلية عالية الكثافة بوزن الجسم" },
      { hrefEn: "/programs/home-fat-loss-hiit", hrefAr: "/ar/programs/home-fat-loss-hiit", labelEn: "Home fat-loss program", labelAr: "برنامج إنقاص الدهون المنزلي" },
    ],
  },

  "hip-flexion-with-band": {
    intro: {
      en: "A band, a low post and one working leg: the row sets the whole thing up in four steps. Loop one end of the band around the bottom of a post and the other around an ankle, turn your back to the anchor, then — head and chest up — raise the knee to ninety degrees, pause, and lower the leg back. The library lists the quads as primary with nothing behind them, which surprises people until they consider which quad muscle crosses the hip: the one at the front of the thigh pulls the knee up as well as straightening it, and a banded knee raise trains it at the hip end. Beginner level, a pause at the top, and a resistance that fights the whole way up and the whole way down.",
      ar: "شريط مطاطي وعمود منخفض وساق عاملة: بهذه الأجزاء يرسم السطر الإعداد كله في أربع خطوات. ثبّت طرف الشريط أسفل العمود والطرف الآخر حول كاحل، واستدر بظهرك إلى نقطة التثبيت، ثم ارفع الركبة إلى تسعين درجة والرأس والصدر مرتفعان، وتوقف لحظة، وأعد الساق. وتجعل المكتبة الرباعية أساسية بلا أي عضلة مساعدة، وقد يفاجئ هذا بعض الناس حتى يفكروا في أي عضلة رباعية تعبر الورك: فالتي في مقدمة الفخذ ترفع الركبة كما تمدّها، ورفع الركبة بالشريط يدربها من جهة الورك. مستوى المبتدئين، وتوقف في الأعلى، ومقاومة تحارب الصعود والنزول معًا.",
    },
    sections: {
      en: {
        muscles: "With the ankle attached and the knee bent, the pull comes from the front of the thigh and the hip: the rectus femoris — the one quad head that crosses both the hip and the knee — contracts to lift the knee against the band, and the other three quad heads steady the knee as it rises. Because the band is anchored low, the resistance grows as the leg lifts, so the top of the movement, where the pause happens, is the hardest part. The standing leg's hip and calf work without credit to keep the body from tipping back against the pull, which is why the row insists on head and chest up.",
        mistakes: [
          { error: "Anchoring the band at chest height.", fix: "The row specifies the lower portion of a post; a high anchor turns the knee raise into a pull across the body and changes which muscles do the work." },
          { error: "Leaning back to help the knee rise.", fix: "Keep the head and chest up, as the step directs; the lean steals work from the thigh and hands it to the lower back." },
          { error: "Letting the band ride up over the shoe or slip off.", fix: "Loop it around the ankle itself, as the row says, and check it before every set — a band that slips mid-rep yanks the foot without warning." },
          { error: "Swinging the knee up and skipping the pause.", fix: "The row builds a pause into the top of every rep; without it momentum does the lifting and the muscle does almost none." },
        ],
        alternatives: "The banded hip family in this library covers every direction: hip extension with bands faces the anchor and pulls the leg back, hip lift with band raises the leg to the side, and band hip adductions pull it across the body. Without a band, a plain standing knee raise with a hold trains the same pattern lightly, and the sprint-drill pages use high knees at speed for runners. Our beginner home program includes band work as the activation block before the leg exercises.",
        progression: "The band is the ladder. Start with the lightest band that gives a clear pull at the top and build from ten slow reps per leg to fifteen; then lengthen the pause from a beat to a full two seconds. The next rung is a heavier band or a step back from the post to stretch it further. Advanced trainees perform the raise with the standing foot on a soft pad to add balance, but only after the paused raise is clean.",
        programming: "Two or three sets of twelve to fifteen raises per leg, with the pause held on each rep and about forty-five seconds between sides, is a common prescription. Because the load is light, the drill usually goes early — in the warm-up as activation before squats or lunges, or as the first exercise of a beginner's lower-body session — rather than later as a strength builder. On rest days it works as a stand-alone mobility break. Alternate legs set by set rather than finishing one leg first, so the standing leg's balance work stays even.",
        safety: "Check the anchor before the first rep: a band that slips off a post snaps back toward the body, so loop it around something fixed and give it a test tug. Keep the standing knee soft and the torso tall throughout — the pull tries to tip the body backwards, and a locked support leg turns that into a lower-back arch. A pinching feeling at the front of the hip during the raise usually means the knee is being pulled higher than the hip allows; lower the target and keep the pause.",
      },
      ar: {
        muscles: "مع تثبيت الشريط حول الكاحل وانثناء الركبة يأتي الشد من مقدمة الفخذ والورك: تنقبض العضلة الفخذية المستقيمة، وهي وحدها من الرؤوس الرباعية التي تعبر الورك والركبة معًا، لترفع الركبة ضد الشريط، وتثبت الرؤوس الثلاث الأخرى الركبة وهي ترتفع. ولأن الشريط مثبت في الأسفل فإن المقاومة تزداد مع ارتفاع الساق، فأعلى الحركة، حيث يقع التوقف، هو أصعب أجزائها. وورك الساق الواقفة وسمانتها يعملان بلا ذكر في القائمة ليردّا الجسم عن الميل إلى الخلف ضد الشد، ولهذا يصرّ السطر على رفع الرأس والصدر.",
        mistakes: [
          { error: "تثبيت الشريط على ارتفاع الصدر.", fix: "يحدد السطر الجزء الأسفل من العمود؛ فالتثبيت العالي يحول رفع الركبة إلى شد عبر الجسم ويغير العضلات العاملة." },
          { error: "الميل إلى الخلف لمساعدة الركبة على الارتفاع.", fix: "أبقِ الرأس والصدر مرتفعين كما توجه الخطوة؛ فالميل يسرق العمل من الفخذ ويسلمه لأسفل الظهر." },
          { error: "انزلاق الشريط فوق الحذاء أو سقوطه.", fix: "لُفّه حول الكاحل نفسه كما يقول السطر، وافحصه قبل كل مجموعة؛ فالشريط الذي ينزلق في منتصف التكرار يشدّ القدم بلا إنذار." },
          { error: "قذف الركبة إلى أعلى وتخطي التوقف.", fix: "يبني السطر توقفًا في قمة كل تكرار؛ وبدونه يقوم الزخم بالرفع ولا تقوم العضلة بشيء تقريبًا." },
        ],
        alternatives: "تغطي عائلة الورك بالشريط في هذه المكتبة كل اتجاه: مد الورك بمطاط المقاومة يواجه نقطة التثبيت ويشد الساق إلى الخلف، ورفع الورك بمطاط المقاومة يرفع الساق إلى الجانب، وتقريب الورك بمطاط المقاومة يشدّها عبر الجسم. وبلا شريط يدرب رفع الركبة واقفًا مع تثبيت النمط نفسه بخفة، وتستعمل صفحات تدريبات العدو ركبًا عالية بسرعة للعدائين. ويتضمن برنامج المبتدئين المنزلي لدينا عمل الشريط كتلة تشغيل قبل تمارين الأرجل.",
        progression: "الشريط هو السلم. ابدأ بأخف شريط يعطي شدًّا واضحًا في الأعلى وارتقِ من عشر تكرارات بطيئة لكل ساق إلى خمس عشرة؛ ثم أطول التوقف من لحظة إلى ثانيتين كاملتين. والدرجة التالية شريط أثقل أو خطوة إلى الوراء عن العمود لتمديده أكثر. ويؤدي المتقدمون التمرين والقدم الواقفة على وسادة ناعمة لإضافة التوازن، ولا يُجاز ذلك إلا بعد أن يصبح الرفع الموقف نظيفًا.",
        programming: "مجموعتان أو ثلاث من اثني عشر إلى خمسة عشر رفعًا لكل ساق، مع التوقف في كل تكرار ونحو خمس وأربعين ثانية بين الجانبين، وصفة شائعة. ولأن الحمل خفيف يوضع التمرين عادة في وقت مبكر: في الإحماء تشغيلًا قبل السكوات أو الطعن، أو كأول تمرين في جلسة أرجل لمبتدئ، لا كبناء قوة في وقت لاحق. وفي أيام الراحة يعمل استراحة مرونة قائمة بذاتها. وبادل بين الساقين مجموعة بعد مجموعة بدل إنهاء ساق أولًا، فيبقى عمل التوازن على الساق الواقفة متساويًا.",
        safety: "افحص نقطة التثبيت قبل أول تكرار؛ فالشريط الذي ينزلق عن العمود يرتد نحو الجسم، فلفّه حول شيء ثابت واشدّه شدة تجربة. وأبقِ ركبة الساق الواقفة لينة والجذع منتصبًا طوال الوقت؛ فالشد يحاول قلب الجسم إلى الخلف، والساق المساندة المقفلة تحول ذلك إلى تقوس قطني. والإحساس بالقرصة أمام الورك أثناء الرفع معناه غالبًا أن الركبة تُشد أعلى مما يسمح الورك؛ فاخفض الهدف وأبقِ التوقف.",
      },
    },
    faq: {
      en: [
        { q: "Why does the library call this a quad exercise when it looks like a hip-flexor drill?", a: "Because the muscle lifting the knee is the rectus femoris, the quad head that crosses the hip. It raises the knee at the hip end and straightens the leg at the knee end, so a banded knee raise trains it directly." },
        { q: "Where should I attach the band?", a: "Around the lower portion of a post, as the row specifies, and around your ankle. Stand facing away from the anchor so the band pulls the leg back as you raise it." },
        { q: "How high should the knee go?", a: "To ninety degrees — thigh level with the floor — with a pause at the top. Higher is not the goal on this page; the pause and the controlled lowering are." },
        { q: "Can I do this without a band?", a: "Yes, as a plain standing knee raise with a two-second hold. It is lighter, but the pattern and the posture cues — head and chest up — stay the same." },
      ],
      ar: [
        { q: "لماذا تسمي المكتبة هذا تمرينًا للرباعية وهو يبدو تمرينًا لقابضات الورك؟", a: "لأن العضلة التي ترفع الركبة هي العضلة الفخذية المستقيمة، وهي الرأس الرباعي الذي يعبر الورك. فهي ترفع الركبة من جهة الورك وتمدّ الساق من جهة الركبة، ورفع الركبة بالشريط يدربها مباشرة." },
        { q: "أين أثبت الشريط؟", a: "حول الجزء الأسفل من عمود كما يحدد السطر، وحول كاحلك. قف وظهرك إلى نقطة التثبيت حتى يشدّ الشريط الساق إلى الخلف وأنت ترفعها." },
        { q: "إلى أي ارتفاع تصل الركبة؟", a: "إلى تسعين درجة، أي يوازي الفخذ الأرض، مع توقف في الأعلى. الارتفاع الأعلى ليس هدف هذه الصفحة؛ الهدف هو التوقف والإنزال المضبوط." },
        { q: "هل أستطيع أداءه دون شريط؟", a: "نعم، كرفع ركبة واقفًا عادي مع تثبيت ثانيتين. وهو أخف، لكن النمط وتلميحات الوضع، رفع الرأس والصدر، تبقى كما هي." },
      ],
    },
    links: [
      { hrefEn: "/exercises/hip-extension-with-bands", hrefAr: "/ar/exercises/hip-extension-with-bands", labelEn: "Hip extension with bands — the opposite pull", labelAr: "مد الورك بمطاط المقاومة — الشد المعاكس" },
      { hrefEn: "/blog/12-week-dumbbell-band-muscle-plan", hrefAr: "/ar/blog/home-muscle-building-guide-simple-weights", labelEn: "12-week dumbbell and band muscle plan", labelAr: "دليل بناء العضلات في المنزل بأوزان بسيطة" },
      { hrefEn: "/programs/home-beginner-fullbody", hrefAr: "/ar/programs/home-beginner-fullbody", labelEn: "Beginner home full-body program", labelAr: "برنامج الجسم الكامل المنزلي للمبتدئين" },
    ],
  },
};
