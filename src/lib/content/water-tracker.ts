import type { ToolReference } from "./tool-reference";

/**
 * Water Tracker reference — Phase SEO-GEO-6.5 (§12.19 P1-6).
 * The tracker computes a recommended goal of 35 ml × body weight (kg),
 * clamped between 2,000 and 4,500 ml, and logs cups/custom amounts
 * per day with a 7-day history. Canaries pin 35 and the clamps.
 */

export const WATER_TRACKER_CONTENT: ToolReference = {
  slug: "water-tracker",
  intro: {
    en: "Every process in your body runs in water: it carries nutrients, lubricates joints, regulates temperature, removes waste, and maintains the electrical environment your nervous system needs. Losing just 2% of body water measurably degrades endurance, attention, and mood, and thirst arrives late, after the deficit has already started to cost you. This tracker sets a daily hydration goal scaled to your body weight (35 ml per kilogram, clamped to a safe 2–4.5 liter range), lets you log cups or custom amounts with one tap, keeps a seven-day history, and works entirely in your browser. Below the tool is the complete reference: how the 35 ml/kg rule compares with the official intake guidelines, what adjusts your personal number (heat, training, caffeine, altitude), how to recognize real dehydration and the rarer danger of overhydration, and which foods supply a large share of the water you take in.",
    ar: "لا تكتمل أي عملية في جسمك دون الماء: فهو ينقل المغذيات، ويُزيّت المفاصل، وينظّم حرارة الجسم، ويطرد الفضلات، ويحفظ البيئة الكهربائية التي يعمل بها الجهاز العصبي. وفقدان 2% فقط من ماء الجسم يُضعف التحمّل والانتباه والمزاج ضعفًا يمكن قياسه، ولا يظهر العطش إلا متأخرًا، بعد أن يكون هذا النقص قد بدأ يؤثر فيك. تحدّد هذه الأداة هدفًا يوميًا للترطيب وفق وزن جسمك (35 مل لكل كيلوغرام، ضمن نطاق آمن هو 2–4.5 لتر)، وتتيح لك تسجيل الأكواب أو مقادير تختارها بلمسة واحدة، وتحتفظ بسجل سبعة أيام، وتعمل بالكامل داخل متصفحك. وتجد تحت الأداة المرجع الكامل: كيف تُقارن قاعدة 35 مل/كجم بالإرشادات الرسمية لمقدار الماء، وما الذي يغيّر رقمك الشخصي (الحرارة، والتدريب، والكافيين، والارتفاع)، وكيف تتعرف إلى الجفاف الحقيقي وإلى خطر أقل شيوعًا هو الإفراط في الترطيب، وأي الأطعمة تمنحك قدرًا كبيرًا من الماء الذي تحتاجه.",
  },
  // ORGANIC-GROWTH-P1-A (09-§3.1): the GEO direct-answer block — the
  // water tool's mother question «كم ماء أحتاج يوميًا؟» with the
  // tracker's own rule: 35 ml × kg (70 kg → 2,450 ml — inside the
  // 2,000–4,500 clamp), all matching water-tracker's computeGoal.
  // Sources line: 06-§4.3.
  geo: {
    q: {
      en: "How much water do I need per day?",
      ar: "كم ماء أحتاج يوميًا؟",
    },
    a: {
      en: "Drink about 35 milliliters of water per kilogram of body weight each day. A 70 kg adult needs roughly 2,450 milliliters, about two and a half liters, before exercise, heat, or dry air raise that figure. This tracker calculates the goal from the same 35 ml/kg rule, clamped to a safe 2,000–4,500 ml range, and then logs every cup.",
      ar: "اشرب نحو 35 مليلترًا من الماء لكل كيلوغرام من وزن جسمك يوميًا، فالبالغ الذي يزن 70 كجم يحتاج تقريبًا إلى 2,450 مليلترًا، أي نحو لترين ونصف، قبل أن يرفع التمرين أو الحرارة أو الهواء الجاف هذا الرقم. وتحسب هذه الأداة الهدف اليومي بالقاعدة نفسها (35 مل/كجم)، ضمن نطاق آمن هو 2,000–4,500 مل، ثم تسجل كل كوب.",
    },
    sources: {
      en: "Sources: 35 ml/kg body-weight rule · safe clamp 2,000–4,500 ml.",
      ar: "المصادر: قاعدة 35 مل لكل كجم من وزن الجسم · الحصر الآمن 2,000–4,500 مل.",
    },
  },
  sections: [
    {
      id: "why-hydration",
      heading: {
        en: "What water actually does in the body",
        ar: "ما يفعله الماء فعلًا في الجسم",
      },
      blocks: [
        {
          kind: "p",
          text: {
            en: "An adult body is roughly 50–65% water by weight. Muscle holds about 75% water and fat tissue about 10–30%, which adds up to about 35–40 liters for a 70 kg man and slightly less for women, whose average composition carries more fat. About two-thirds of that water sits inside cells, where it is the medium every cell works in; the remaining third is extracellular, made up of blood plasma, the fluid between cells, and the connective tissue matrix. Even at rest you lose roughly 2–3 liters a day through urine, breath, and skin evaporation, and exercise in heat multiplies the skin losses several-fold.",
            ar: "يشكّل الماء نحو 50–65% من وزن جسم البالغ؛ فالعضلة تحتوي على نحو 75% ماء، والنسيج الدهني على نحو 10–30%، ويبلغ مجموع ذلك نحو 35–40 لترًا لدى رجل وزنه 70 كجم، وأقل قليلًا لدى النساء لأن نسبة الدهون في أجسامهن أعلى في المتوسط. ونحو ثلثي هذا الماء داخل الخلايا، وهو الوسط الذي تعمل فيه كل خلية، والثلث الباقي خارجها: بلازما الدم، والسائل بين الخلايا، ومصفوفة النسيج الضام. وحتى في وقت الراحة تفقد نحو 2–3 لترات يوميًا عبر البول والنفس وتبخر الجلد، ويتضاعف الفقد عبر الجلد مرات عدة عند التمرين في الجو الحار.",
          },
        },
        {
          kind: "p",
          text: {
            en: "Hydration affects things you notice day to day. Mentally, even mild dehydration (1–2% of body mass) measurably degrades concentration, working memory, and mood in controlled studies, and shows up as fatigue and headache long before you connect it to water. Physically, blood volume shrinks when you are dehydrated, so the heart has to pump a smaller stroke volume faster to deliver the same oxygen; the same run feels harder at a higher heart rate. For the kidneys, staying well hydrated makes concentrating urine easy, and chronically low intake over years is associated with a higher risk of kidney stones and recurrent urinary tract infections.",
            ar: "يظهر أثر الترطيب في جوانب تهمك من حياتك اليومية. ذهنيًا، حتى الجفاف الخفيف (1–2% من كتلة الجسم) يُضعف التركيز والذاكرة العاملة والمزاج ضعفًا يمكن قياسه في الدراسات المضبوطة، ويظهر على هيئة تعب وصداع قبل أن تخطر لك علاقته بالماء بوقت طويل. بدنيًا، ينخفض حجم الدم عند نقص الماء، فيضطر القلب إلى ضخ كمية أقل في كل نبضة وبمعدل أسرع ليوصّل الأكسجين نفسه، فيبدو الجري نفسه أصعب ومعدل قلبك أعلى. أما الكلى، فإن ترطيب الجسم ييسّر عليها تركيز البول، ويرتبط نقص شرب الماء المزمن على مدى سنوات بارتفاع خطر حصوات الكلى وتكرار التهابات المسالك البولية.",
          },
        },
      ],
    },
    {
      id: "how-much",
      heading: {
        en: "How much water: the rule, the guidelines, and the tracker's math",
        ar: "كم من الماء: القاعدة والإرشادات وحساب الأداة",
      },
      blocks: [
        {
          kind: "p",
          text: {
            en: "The tracker's rule is 35 ml per kilogram of body weight, which puts a 70 kg person at 2,450 ml per day. That single multiplier sits deliberately between the two major official frameworks. The European Food Safety Authority sets adequate total water intake at 2.5 L/day for men and 2.0 L/day for women, where \"total water\" includes the water inside food (roughly 20% of intake on a typical diet). The US Institute of Medicine sets 3.7 L/day for men and 2.7 L/day for women as total water, with about 3.0 L and 2.2 L respectively coming from drinks. The weight-scaled rule applies the same science to the individual: it rises for heavier bodies and falls for lighter ones instead of prescribing one number to every adult.",
            ar: "تعتمد الأداة قاعدة بسيطة: 35 مل من الماء لكل كيلوغرام من وزن الجسم، فيكون هدف شخص وزنه 70 كجم هو 2450 مل يوميًا. وقد اختير هذا المعامل ليقع عن قصد بين الإطارين الرسميين الرئيسيين. فالهيئة الأوروبية لسلامة الغذاء تحدد المدخول الكافي من الماء الكلي بمقدار 2.5 لتر يوميًا للرجال و2.0 لتر يوميًا للنساء، ويشمل «الماء الكلي» ما في الطعام من ماء (نحو 20% من المدخول في النظام الغذائي المعتاد). أما معهد الطب الأمريكي فيحدده بمقدار 3.7 لتر يوميًا للرجال و2.7 لتر يوميًا للنساء كماء كلي، يأتي منها نحو 3.0 لتر و2.2 لتر على التوالي من المشروبات. وقاعدة الوزن تطبّق الأساس العلمي نفسه على كل شخص: ترتفع للأجسام الأثقل وتنخفض للأخف، بدل أن تفرض رقمًا واحدًا على كل بالغ.",
          },
        },
        {
          kind: "p",
          text: {
            en: "The tracker clamps the rule between 2,000 ml and 4,500 ml. The floor is there because even small, sedentary bodies need a workable daily minimum. The ceiling is there because the rule is a drinking target, not a challenge: pushing far beyond it carries risks of its own, covered in the overhydration section below. Between the two limits the number scales linearly: 55 kg → 1,925 clamped to 2,000 ml; 80 kg → 2,800 ml; 120 kg → 4,200 ml.",
            ar: "تقيّد الأداة نتيجة القاعدة بحدّ أدنى قدره 2000 مل وحدّ أقصى قدره 4500 مل. الحد الأدنى موجود لأن الأجسام الصغيرة قليلة الحركة تحتاج أيضًا إلى مقدار يومي أدنى يمكن العمل به؛ والحد الأقصى موجود لأن القاعدة هدف للشرب لا تحدٍّ، فتجاوزها بكثير يحمل مخاطر خاصة به، وهي موضحة في قسم الإفراط في الترطيب أدناه. وبين الحدّين يتناسب الرقم خطيًا: 55 كجم ← 1925 مل، وترتفع إلى الحد الأدنى 2000 مل؛ و80 كجم ← 2800 مل؛ و120 كجم ← 4200 مل.",
          },
        },
        {
          kind: "table",
          table: {
            caption: {
              en: "Reference intakes compared (adults)",
              ar: "مقارنة المدخول المرجعي (للبالغين)",
            },
            columns: [
              { en: "Framework", ar: "الإطار" },
              { en: "Men", ar: "الرجال" },
              { en: "Women", ar: "النساء" },
            ],
            rows: [
              { en: ["This tracker (35 ml/kg, 70 kg body)", "2,450 ml", "2,450 ml"], ar: ["هذه الأداة (35 مل/كجم، لشخص وزنه 70 كجم)", "2450 مل", "2450 مل"] },
              { en: ["EFSA — total water incl. food", "2.5 L", "2.0 L"], ar: ["الهيئة الأوروبية لسلامة الغذاء — الماء الكلي شاملًا الطعام", "2.5 لتر", "2.0 لتر"] },
              { en: ["US IOM — total water incl. food", "3.7 L", "2.7 L"], ar: ["معهد الطب الأمريكي — الماء الكلي شاملًا الطعام", "3.7 لتر", "2.7 لتر"] },
              { en: ["US IOM — from beverages alone", "3.0 L", "2.2 L"], ar: ["معهد الطب الأمريكي — من المشروبات وحدها", "3.0 لتر", "2.2 لتر"] },
            ],
          },
        },
      ],
    },
    {
      id: "adjustments",
      heading: {
        en: "What moves your personal number",
        ar: "ما الذي يحرك رقمك الشخصي",
      },
      blocks: [
        {
          kind: "p",
          text: {
            en: "Heat and sweat: add roughly 400–800 ml per hour of sweaty exercise, and more in real heat or if you sweat heavily. A practical rule from sports medicine is to weigh yourself before and after a hard session. Each kilogram lost is about a liter of sweat, and the classic replacement guidance is to drink about 1.5 liters per kilogram lost over the hours that follow. Altitude above roughly 2,500 m increases water losses through breath and urine. Fever, vomiting, and diarrhea all add losses that need deliberate replacement, and the dry air from air conditioning evaporates water from your skin all day without your noticing.",
            ar: "الحرارة والعرق: أضف نحو 400–800 مل لكل ساعة من التمرين المثير للعرق، وأكثر من ذلك في الجو الحار فعلًا أو عند غزارة العرق. ومن طب الرياضة قاعدة عملية: زِن نفسك قبل جلسة شاقة وبعدها؛ فكل كيلوغرام تخسره يعادل نحو لتر من العرق، والإرشاد المعتاد للتعويض هو شرب نحو 1.5 لتر لكل كيلوغرام فُقد على مدى الساعات التالية. وعلى ارتفاع يزيد على نحو 2500 متر يزداد فقد الماء عبر النفس والبول. والحمى والقيء والإسهال تزيد الفقد أيضًا وتستدعي تعويضًا مقصودًا، كما أن هواء المكيفات الجاف يبخّر ماء الجلد طوال اليوم دون أن تشعر.",
          },
        },
        {
          kind: "p",
          text: {
            en: "Caffeine has a weaker dehydrating effect than folklore claims. Up to about 400 mg per day (roughly four cups of coffee) does not dehydrate habitual drinkers: the water in the cup vastly outweighs the mild diuretic effect, and tolerance develops within days. Alcohol is different. It suppresses the antidiuretic hormone and increases urine output, so on an evening of drinking you should deliberately drink water alongside. Pregnancy and breastfeeding raise needs substantially (breastfeeding adds roughly 600–700 ml/day), and guidance for those stages belongs to the treating clinician rather than any generic calculator.",
            ar: "تأثير الكافيين المدرّ للبول أضعف مما تشيعه الحكايات: فحتى نحو 400 ملغ يوميًا (نحو أربعة أكواب من القهوة) لا تُجفّف من اعتادوا شربه، لأن ماء الكوب يفوق بمراحل الأثر المدرّ الخفيف، ولأن الجسم يبني تحمّلًا له خلال أيام. أما الكحول فأمره مختلف: فهو يثبط الهرمون المضاد للإدرار ويزيد إفراز البول، لذا ينبغي أن ترافق مشروباتك في أمسية الشرب بالماء عن قصد. ويرفع الحمل والإرضاع الاحتياج بقدر كبير (ويضيف الإرضاع نحو 600–700 مل يوميًا)، وإرشادات هاتين المرحلة من اختصاص الطبيب المعالج، لا من حاسبة عامة.",
          },
        },
      ],
    },
    {
      id: "dehydration-signs",
      heading: {
        en: "Recognizing real dehydration",
        ar: "التعرف على الجفاف الحقيقي",
      },
      blocks: [
        {
          kind: "p",
          text: {
            en: "Urine is a more reliable guide than how you feel. A pale straw color means you are fine; dark amber means drink now. Volume matters too: urinating roughly every 3–4 hours with a reasonable stream is the normal rhythm, and going only twice a day means you are running low. By the time you feel clearly thirsty, the fluid deficit has usually already passed 1% of body mass. Headaches, unusual fatigue, difficulty concentrating, and constipation all appear in the mild-dehydration range before anything more dramatic. Dry lips and mouth are early local signs and do not reliably reflect your overall hydration.",
            ar: "البول أدقّ مؤشر من الإحساس: فاللون القشّي الباهت يدل على أنك بخير، واللون الكهرماني الداكن يدل على أن وقت الشرب قد حان. وكمية البول مهمة أيضًا؛ فالتبول كل 3–4 ساعات تقريبًا بتيار طبيعي هو الإيقاع المعتاد، أما التبول مرتين فقط في اليوم فيعني أن الماء في جسمك قارب على النفاد. وعندما تشعر بالعطش بوضوح، يكون نقص السوائل عادةً قد تجاوز 1% من كتلة الجسم. وتظهر الصداع والتعب غير المعتاد وصعوبة التركيز والإمساك كلها في مرحلة الجفاف الخفيف، قبل أي أعراض أشد. وجفاف الشفتين والفم علامتان مبكرتان موضعيتان، لكنهما لا تدلان بثقة على حالة الجسم كلها.",
          },
        },
        {
          kind: "p",
          text: {
            en: "Mild dehydration becomes urgent in two situations. The first is heavy exercise in heat, where sweat losses can reach 1–2 liters per hour and thirst lags far behind the deficit. The second is illness in infants and older adults, whose thirst signals and kidney concentration ability are weaker. Dizziness on standing, confusion, stopping sweating in heat, or urine output falling to near zero are signs to stop and seek medical care; they are beyond what a hydration app can handle.",
            ar: "هناك موقفان يتحول فيهما الجفاف الخفيف إلى حالة طارئة. الأول التمرين الشاق في الجو الحار، حيث قد يبلغ فقد العرق 1–2 لتر في الساعة ويتأخر العطش كثيرًا عن النقص الفعلي. والثاني المرض عند الرضع وكبار السن، فإشارات العطش لديهم أضعف، وكذلك قدرة كليهم على تركيز البول. أما الدوخة عند القيام، والتشوش، وتوقف التعرق في الحر، وانخفاض إفراز البول إلى قرب الصفر، فهي علامات تستدعي التوقف وطلب الرعاية الطبية، ولا تكفي فيها أداة لمتابعة الشرب.",
          },
        },
      ],
    },
    {
      id: "overhydration",
      heading: {
        en: "The opposite error: overhydration and hyponatremia",
        ar: "الخطأ المعاكس: الإفراط في الترطيب ونقص الصوديوم",
      },
      blocks: [
        {
          kind: "p",
          text: {
            en: "Drinking far beyond need dilutes the sodium in your blood, a condition called hyponatremia. It is a real emergency and occasionally fatal, seen in marathon and ultramarathon runners who drink plain water for hours and in people persuaded that heroic gallon-per-day targets are healthy. The symptoms (nausea, headache, confusion, swelling) resemble those of dehydration, which leads sufferers to drink more, exactly the wrong response. Protection is built into this tracker's design: the 35 ml/kg rule with its 4.5-liter ceiling is nowhere near the danger zone for healthy kidneys. During very long, sweaty events, replace a meaningful share of your losses with drinks that contain electrolytes rather than plain water alone.",
            ar: "الشرب بكميات تفوق الحاجة بكثير يخفّف تركيز الصوديوم في الدم، وهي حالة تُعرف بنقص الصوديوم. وهي حالة طارئة حقيقية وقد تكون قاتلة أحيانًا؛ تُرى لدى عدّائي الماراثون وسباقات التحمّل الأطول الذين يفرطون في شرب الماء لساعات، ولدى من اقتنعوا بأن شرب غالون يوميًا هدف بطولي صحي. وأعراضها (غثيان وصداع وتشوش وتورم) تشبه أعراض الجفاف، فيزيد المصاب من الشرب، وهذا تصرف خاطئ. وقد روعي الحماية من ذلك في تصميم هذه الأداة: فقاعدة 35 مل/كجم بسقفها 4.5 لتر بعيدة جدًا عن منطقة الخطر بالنسبة إلى كلى سليمة. وأثناء المسابقات الطويلة التي يستثير فيها العرق الغزير، عوّض جزءًا معتبرًا مما تفقده بمشروبات تحتوي على إلكتروليتات، لا بالماء وحده.",
          },
        },
        {
          kind: "p",
          text: {
            en: "Healthy kidneys can excrete about 0.8–1.0 liter per hour, so steady sipping across the day is effectively risk-free. The danger pattern is rapid, forced intake of several liters in a short window. Medical conditions that cause water retention (heart failure, cirrhosis, SIADH) follow fluid limits prescribed by physicians, not weight-scaled rules; if any of those apply to you, treat this tool's number as a starting point for a conversation with your doctor, not as a prescription.",
            ar: "تستطيع الكلى السليمة طرد نحو 0.8–1.0 لتر في الساعة، لذا فالشرب على دفعات صغيرة منتظمة طوال اليوم خالٍ من الخطر عمليًا؛ أما نمط الخطر فهو شرب عدة لترات بسرعة وخلال وقت قصير. والأمراض التي تؤدي إلى احتباس السوائل، مثل قصور القلب وتليف الكبد ومتلازمة إفراز الهرمون المضاد للإدرار غير الملائم، تُدار بحدود للسوائل يحددها الطبيب، لا بقواعد مبنية على الوزن؛ فإن كنت مصابًا بأحد هذه الأمراض، فاعتبر رقم هذه الأداة بداية لحديث مع طبيبك، لا وصفة طبية.",
          },
        },
      ],
    },
    {
      id: "water-in-food",
      heading: {
        en: "The water you eat",
        ar: "الماء الذي تأكله",
      },
      blocks: [
        {
          kind: "p",
          text: {
            en: "On a typical mixed diet, roughly 20% of total water arrives inside food, and more on a diet heavy in fruits and vegetables. Logging drinks alone therefore undercounts your true intake. That is fine for a drinking target, since the tracker's number is water to drink, matching how EFSA and IOM separate their figures, but it is worth understanding. The table shows why a summer day of cucumber and watermelon goes a long way toward hydration on its own.",
            ar: "في النظام الغذائي المختلط المعتاد يأتي نحو 20% من الماء الكلي من داخل الطعام، وتزيد النسبة في الأنظمة الغنية بالخضروات والفواكه. لذلك فإن تسجيل المشروبات وحدها يجعل حسابك أقل من مقدار ما تأخذه فعلًا. وهذا مقبول بالنسبة إلى هدف الشرب، لأن رقم الأداة يمثل الماء الذي تشربه، على غرار الطريقة التي تفصل بها الهيئة الأوروبية ومعهد الطب أرقامهما، لكن من المفيد فهم ذلك. ويوضح الجدول لماذا يغطّي يوم صيفي مليء بالخيار والبطيخ جانبًا كبيرًا من احتياجك إلى الماء.",
          },
        },
        {
          kind: "table",
          table: {
            caption: {
              en: "Water content of common foods (per 100 g)",
              ar: "محتوى الماء في أطعمة شائعة (لكل 100 غرام)",
            },
            columns: [
              { en: "Food", ar: "الطعام" },
              { en: "Water", ar: "الماء" },
            ],
            rows: [
              { en: ["Cucumber", "95%"], ar: ["خيار", "95%"] },
              { en: ["Watermelon", "92%"], ar: ["بطيخ", "92%"] },
              { en: ["Strawberries", "91%"], ar: ["فراولة", "91%"] },
              { en: ["Tomato", "94%"], ar: ["طماطم", "94%"] },
              { en: ["Lettuce", "96%"], ar: ["خس", "96%"] },
              { en: ["Orange", "87%"], ar: ["برتقال", "87%"] },
              { en: ["Apple", "86%"], ar: ["تفاح", "86%"] },
              { en: ["Banana", "75%"], ar: ["موز", "75%"] },
              { en: ["Boiled potato", "77%"], ar: ["بطاطس مسلوقة", "77%"] },
              { en: ["Cooked rice", "69%"], ar: ["أرز مطبوخ", "69%"] },
              { en: ["Greek yogurt", "85%"], ar: ["زبادي يوناني", "85%"] },
              { en: ["Whole milk", "88%"], ar: ["حليب كامل الدسم", "88%"] },
            ],
          },
        },
        {
          kind: "p",
          text: {
            en: "A 300 g portion of watermelon alone provides about 275 ml of water, more than a small glass, plus electrolytes. Every cuisine has traditions of soup, stew, and porridge, partly because cooking water into food is a way of hydrating that cultures have kept up. The cuisines of hot regions, where people sweat and lose salt, pair these dishes with pickles and teas to supply the electrolytes as well.",
            ar: "حصة قدرها 300 غرام من البطيخ وحدها تزودك بنحو 275 مل من الماء، أي أكثر من كوب صغير، إضافة إلى إلكتروليتات. ولكل مطبخ تقاليده في الشوربة واليخنة والعصيدة، وذلك جزئيًا لأن طهي الطعام بالماء وسيلة للترطيب حافظت عليها الثقافات جيلًا بعد جيل؛ وتقرن مطابخ المناطق الحارة، حيث يفقد الناس الأملاح مع العرق، هذه الأطباق بالمخللات والشاي لتعويض الإلكتروليتات أيضًا.",
          },
        },
      ],
    },
    {
      id: "tracker-features",
      heading: {
        en: "How this tracker works: features and privacy",
        ar: "كيف تعمل هذه الأداة: الخصائص والخصوصية",
      },
      blocks: [
        {
          kind: "p",
          text: {
            en: "The workflow takes three seconds a day. Enter your weight once and the goal is computed at 35 ml/kg within the safe clamps. Then tap the cup button through the day (a standard 250 ml glass per tap) or log a custom amount such as a bottle, a kettle, or a restaurant glass. The progress ring fills toward your goal, the remaining number tells you exactly what is left, and a seven-day bar history shows your actual weekly rhythm. The pattern matters more than any single day, so a Thursday at 60% is a nudge, not a failure. You can reset any day, undo a mis-tap, and adjust the goal manually whenever your judgment says the rule is wrong for you.",
            ar: "لا يستغرق الأمر سوى ثلاث ثوانٍ يوميًا: أدخل وزنك مرة واحدة، فيُحسب الهدف بمعدل 35 مل/كجم ضمن الحدّين الآمنين؛ ثم انقر زر الكوب على مدار اليوم (كل نقرة تعادل كوبًا قياسيًا حجمه 250 مل) أو سجّل مقدارًا تختاره، كقارورة أو غلاية أو كوب في مطعم. تمتلئ حلقة التقدم كلما اقتربت من هدفك، ويبيّن الرقم المتبقي ما ينقصك بدقة، ويعرض سجل الأعمدة الخاص بسبعة أيام إيقاعك الأسبوعي الفعلي. والنمط أهم من أي يوم بمفرده، فإذا بلغت في يوم خميس ما 60% من هدفك فذلك تذكير لا فشل. يمكنك تصفير أي يوم، والتراجع عن نقرة خاطئة، وتعديل الهدف يدويًا متى رأيت أن القاعدة لا تناسبك.",
          },
        },
        {
          kind: "p",
          text: {
            en: "Everything stays on your device. The log and settings live in your browser's local storage, no account is required, and nothing about your water habits leaves the page unless you later choose to save results with an account. That also means the log is bound to this browser: clearing site data resets the history, and switching devices starts fresh. The habit you build matters more than the record itself.",
            ar: "يبقى كل شيء على جهازك: يُخزَّن السجل والإعدادات في التخزين المحلي لمتصفحك، ولا يتطلب الأمر أي حساب، ولا يغادر شيء عن عاداتك في الشرب هذه الصفحة ما لم تختر لاحقًا حفظ النتائج عبر حساب. ويعني ذلك أيضًا أن السجل مرتبط بهذا المتصفح؛ فمحو بيانات الموقع يعيد السجل إلى الصفر، والانتقال إلى جهاز آخر يبدأ بسجل جديد. والأهم هو العادة التي تبنيها، لا السجل نفسه.",
          },
        },
        {
          kind: "p",
          text: {
            en: "Do not chase perfect numbers. Hydration is a rhythm, not a religion. The tracker's goal is a well-reasoned default derived from your body weight and the official frameworks; urine color and how you feel remain the ground truth. Aim to finish most days between 80% and 120% of the goal, adjust upward on hot days, training days, and days when you drink caffeine or alcohol, and let the seven-day picture, rather than the daily verdict, drive small changes.",
            ar: "لا تطارد الأرقام المثالية؛ فالترطيب إيقاع لا طقوس صارمة. هدف الأداة قيمة افتراضية مدروسة مستمدة من وزنك ومن الأطر الرسمية، أما لون البول وشعورك فهما المرجع النهائي. اجعل هدفك أن تنتهي في معظم الأيام بين 80% و120% من الهدف، وزد المقدار في الأيام الحارة وأيام التدريب والأيام التي تشرب فيها الكافيين أو الكحول، ودع صورة الأيام السبعة، لا حكم يوم واحد، هي التي تقود التعديلات الصغيرة.",
          },
        },
      ],
    },
    {
      id: "electrolytes",
      heading: {
        en: "Electrolytes: water's silent partner",
        ar: "الإلكتروليتات: الشريك الصامت للماء",
      },
      blocks: [
        {
          kind: "p",
          text: {
            en: "Water never travels alone. Sodium, potassium, magnesium, and chloride move with it and maintain the electrical gradients that nerves, muscles, and kidneys depend on. Hydration trouble usually involves both parts of this pair: too little water, or too much water without enough electrolytes (the hyponatremia mechanism above). On ordinary days, ordinary meals handle the pairing automatically, since salt in food covers sodium and produce covers potassium. The situations that upset this balance are the ones that need deliberate repair: heavy sweating (salt leaves in sweat), long endurance events, illness with vomiting or diarrhea, very low-carbohydrate diets (which flush sodium faster in the first weeks), and scorching climates.",
            ar: "لا يمر الماء في الجسم وحده؛ فالصوديوم والبوتاسيوم والمغنيسيوم والكلوريد تتحرك معه وتحافظ على التدرجات الكهربائية التي تعتمد عليها الأعصاب والعضلات والكلى. ولذلك تنشأ مشكلات الترطيب غالبًا من اختلال طرفي هذه الثنائية: إما ماء أقل من اللازم، وإما ماء كثير مع إلكتروليتات لا تكفي (وهو آلية نقص الصوديوم المذكورة أعلاه). وفي الأيام العادية تتكفل الوجبات المعتادة بهذا التوازن تلقائيًا، فملح الطعام يوفر الصوديوم، والخضروات والفواكه توفر البوتاسيوم. أما الحالات التي تخل بهذا التوازن فهي التي تحتاج إلى تعويض مقصود: التعرق الغزير (فالملح يخرج مع العرق)، وسباقات التحمّل الطويلة، والمرض المصحوب بقيء أو إسهال، والأنظمة الغذائية منخفضة الكربوهيدرات جدًا (لأنها تطرد الصوديوم أسرع في الأسابيع الأولى)، والأجواء الحارة جدًا.",
          },
        },
        {
          kind: "p",
          text: {
            en: "The practical repairs range from the kitchen to the pharmacy shelf. For training sessions, water with a pinch of salt and a splash of citrus works as a homemade sports drink. For long events, commercial electrolyte mixes matter mainly for their sodium content, so check the label for sodium and ignore the marketing words around it. For illness, the most evidence-backed rehydration recipe in the world is the humble oral rehydration solution: water, salt, and a carbohydrate source in the ratios medicine has used for decades to save lives. On ordinary days none of this is necessary. Eat food, drink water, and let your kidneys do the job they are built for.",
            ar: "الحلول العملية تبدأ من المطبخ وتنتهي عند رف الصيدلية. في جلسات التدريب، يصلح ماء فيه رشّة ملح وقليل من عصير الحمضيات بديلًا لمشروب رياضي تحضّره في المنزل. وفي الأحداث الطويلة، تُختار خلطات الإلكتروليت التجارية لما تحتويه من صوديوم قبل كل شيء، فاقرأ الملصق بحثًا عن الصوديوم وتجاهل عبارات التسويق حوله. وعند المرض، أكثر وصفات تعويض السوائل دعمًا بالأدلة هو محلول معالجة الجفاف الفموي المتواضع: ماء وملح ومصدر للكربوهيدرات بنسب استخدمها الطب عقودًا لإنقاذ الأرواح. أما في الأيام العادية فلا ضرورة لشيء من ذلك: كل الطعام، واشرب الماء، ودع كليك تقوم بالمهمة التي خُلقتا لها.",
          },
        },
        {
          kind: "table",
          table: {
            caption: {
              en: "Where the main electrolytes live (approximate per 100 g)",
              ar: "مصادر الإلكتروليتات الرئيسية (تقريبي لكل 100 غرام)",
            },
            columns: [
              { en: "Electrolyte", ar: "الإلكتروليت" },
              { en: "Good everyday sources", ar: "مصادر يومية جيدة" },
            ],
            rows: [
              { en: ["Sodium", "Table salt (39% sodium), bread, cheeses, pickles"], ar: ["الصوديوم", "ملح الطعام (39% صوديوم)، الخبز، الأجبان، المخللات"] },
              { en: ["Potassium", "Bananas (358 mg), potatoes, dates, leafy greens, beans"], ar: ["البوتاسيوم", "الموز (358 ملغ)، البطاطس، التمر، الورقيات، البقول"] },
              { en: ["Magnesium", "Almonds (270 mg), pumpkin seeds, whole grains, dark chocolate"], ar: ["المغنيسيوم", "اللوز (270 ملغ)، بذر اليقطين، الحبوب الكاملة، الشوكولاتة الداكنة"] },
              { en: ["Chloride", "Salt again (60% chloride), olives, seaweed"], ar: ["الكلوريد", "الملح نفسه (60% كلوريد)، الزيتون، الطحالب البحرية"] },
            ],
          },
        },
      ],
    },
  ],
  faqs: [
    {
      q: {
        en: "Is coffee dehydrating me?",
        ar: "هل القهوة تجففني؟",
      },
      a: {
        en: "Not in the way folklore says. Caffeine is a mild diuretic, but habitual drinkers develop tolerance within days, and the water in the cup far outweighs the extra urine it triggers, so net hydration stays clearly positive up to about 400 mg of caffeine a day, roughly four cups. There are two exceptions worth knowing. A first-time double espresso on an empty stomach produces a measurable short-term diuretic effect, and caffeine late in the day costs you sleep, which matters more than any water accounting.",
        ar: "ليس بالطريقة التي تُروى في الحكايات الشائعة. صحيح أن الكافيين مدرّ خفيف للبول، لكن من يعتادون شربه يكوّنون تحمّلًا له خلال أيام، والماء الموجود في الكوب يفوق بكثير كمية البول الإضافية التي يحفّزها، فيبقى أثره الصافي في الترطيب إيجابيًا بوضوح حتى نحو 400 ملغ من الكافيين يوميًا، أي نحو أربعة أكواب. ويُستثنى من ذلك أمران: إسبريسو مزدوج يتناوله الشخص لأول مرة على معدة فارغة يُحدث تأثيرًا مدرًّا مؤقتًا يمكن قياسه، وتناول الكافيين في وقت متأخر من اليوم يضرّ بنومك، وهذا ضرر أكبر من أي حساب للماء.",
      },
    },
    {
      q: {
        en: "Does tea, juice, or soup count toward the goal?",
        ar: "هل يُحسب الشاي أو العصير أو الشوربة في الهدف؟",
      },
      a: {
        en: "Yes, all of them. The tracker's number is plain water to drink, and official frameworks (EFSA, IOM) count all beverages toward total water. Tea and coffee hydrate net (see above), milk is nearly 90% water plus electrolytes, juice is water with sugar added, and soup is water with a meal in it. A practical habit: log sugary drinks in the tracker's custom entry but keep them to a minority of your daily fluids. Hydrating with soda is allowed, but it is expensive in calories.",
        ar: "نعم، كلها محسوبة. رقم الأداة يمثل الماء الصافي الذي تشربه، أما الأطر الرسمية (الهيئة الأوروبية لسلامة الغذاء ومعهد الطب) فتحسب جميع المشروبات ضمن الماء الكلي. فالشاي والقهوة يسهمان في الترطيب صافيًا (انظر أعلاه)، والحليب يقارب 90% من وزنه ماء مع إلكتروليتات، والعصير ماء أضيف إليه سكر، والشوربة ماء مع وجبة. ومن العادات العملية أن تسجّل المشروبات السكرية في خانة الإدخال المخصص بالأداة، لكن تجعلها نسبة صغيرة من سوائل يومك؛ فالترطيب بالمشروبات الغازية جائز، لكنه مكلف من حيث السعرات.",
      },
    },
    {
      q: {
        en: "How do I know if I am drinking too much water?",
        ar: "كيف أعرف إن كنت أشرب ماءً أكثر من اللازم؟",
      },
      a: {
        en: "The healthy-kidney ceiling for steady sipping is far above any sensible target, so routine over-drinking mostly shows up as constant clear urination and frequent trips to the bathroom at night. That is an annoyance, not a danger. The dangerous pattern is rapid forced intake of multiple liters in a short window, which dilutes blood sodium (hyponatremia) and is seen in long endurance events. This tracker's ceiling of 4.5 L and its gradual daily rhythm keep you far from that territory. If you ever feel nauseated, headachy, or confused while drinking heavily, stop and seek medical advice rather than drinking more.",
        ar: "الحد الذي تستطيع الكلى السليمة التعامل معه عند الشرب المنتظم على دفعات صغيرة أعلى بكثير من أي هدف معقول، لذلك يظهر الإفراط الاعتيادي في الشرب غالبًا في صورة تبول متواصل بلون صافٍ وكثرة الاستيقاظ ليلًا للذهاب إلى الحمام، وهو أمر مزعج لا خطر. أما النمط الخطير فهو شرب عدة لترات بسرعة وخلال وقت قصير، فيخفّف ذلك صوديوم الدم (نقص الصوديوم)، كما يحدث في سباقات التحمّل الطويلة. وسقف هذه الأداة البالغ 4.5 لتر وإيقاعها اليومي التدريجي يبقيانك بعيدًا عن هذه المنطقة؛ وإذا شعرت في أي وقت بغثيان أو صداع أو تشوش أثناء شربك كمية كبيرة، فتوقف واطلب المشورة الطبية بدل أن تشرب أكثر.",
      },
    },
    {
      q: {
        en: "Why 35 ml per kilogram and not 30 or 40?",
        ar: "لماذا 35 مل لكل كيلوغرام لا 30 أو 40؟",
      },
      a: {
        en: "Because it sits in the middle of the range the evidence supports. Weight-scaled recommendations in the nutrition literature cluster roughly between 30 and 40 ml/kg. At 35, a 70 kg adult lands at 2,450 ml, between EFSA's 2.0–2.5 L and the IOM's higher beverage figures, and comfortably inside both when the ~20% of water that arrives in food is counted. The number is a defensible default, not a law: the tracker lets you override it, and urine color remains the final referee.",
        ar: "لأنه يقع في منتصف المدى الذي تدعمه الأدلة. فالتوصيات المبنية على الوزن في أدبيات التغذية تتركز تقريبًا بين 30 و40 مل/كجم؛ وبمعدل 35 يبلغ هدف البالغ الذي وزنه 70 كجم 2450 مل، وهو رقم يقع بين 2.0–2.5 لتر التي تحددها الهيئة الأوروبية والأرقام الأعلى للمشروبات لدى معهد الطب، ويبقى داخل النطاقين معًا باطمئنان إذا أضيف إليه نحو 20% من الماء الذي يأتي من الطعام. وهذا الرقم قيمة افتراضية يمكن الدفاع عنها، وليس قانونًا: يمكنك تجاوزها في الأداة، ويبقى لون البول هو الحكم النهائي.",
      },
    },
    {
      q: {
        en: "Do I need 8 glasses a day like everyone says?",
        ar: "هل أحتاج 8 أكواب يوميًا كما يقول الجميع؟",
      },
      a: {
        en: "The \"8×8\" rule (eight 8-oz glasses) is a durable piece of folklore whose exact origin no one has pinned down. It was never an evidence-based recommendation, and it ignores body size entirely: it prescribes 1.9 liters to a 50 kg woman and a 110 kg man alike. Your water need scales with your mass, your climate, and your training, which is precisely why this tracker anchors to body weight instead of a fixed glass count. If you are 60 kg and sedentary in a cool office, eight glasses overshoot; if you are 95 kg and training in summer, they undershoot by a lot.",
        ar: "قاعدة «8×8» (ثمانية أكواب سعة كل منها ثمانية أونصات) من المعتقدات الشائعة الراسخة التي لم يحدد أحد أصلها بدقة، ولم تكن يومًا توصية قائمة على أدلة، وهي تتجاهل حجم الجسم كليًا، إذ تفرض 1.9 لتر على المرأة التي وزنها 50 كجم كما تفرضها على الرجل الذي وزنه 110 كجم. واحتياجك إلى الماء يتناسب مع كتلة جسمك ومناخك وتدريبك، ولهذا تحديدًا تعتمد هذه الأداة على وزن الجسم بدل عدد ثابت من الأكواب. فإن كان وزنك 60 كجم وكنت قليل الحركة في مكتب بارد، فثمانية أكواب أكثر من حاجتك؛ وإن كان وزنك 95 كجم وكنت تتدرب في الصيف، فهي أقل من حاجتك بكثير.",
      },
    },
    {
      q: {
        en: "Does drinking more water help weight loss?",
        ar: "هل شرب ماء أكثر يساعد على خسارة الوزن؟",
      },
      a: {
        en: "A little, through plain mechanisms rather than magic. Water drunk before meals adds gastric fullness and slightly reduces intake in some studies; the effect is real but modest. Replacing caloric drinks with water removes liquid calories, which for a soda habit is the single largest easy win available. Water also supports training quality, and dehydration is routinely mistaken for hunger or cravings. What water does not do is burn fat, \"flush toxins\" as popularly imagined, or substitute for an energy deficit. Drink enough to perform and think, and create the deficit at the table.",
        ar: "قليلًا، ولكن بوسائل مفهومة لا بالسحر. فشرب الماء قبل الوجبات يزيد الشعور بالامتلاء في المعدة ويقلل كمية الطعام قليلًا في بعض الدراسات، والأثر حقيقي لكنه متواضع. واستبدال المشروبات ذات السعرات بالماء يلغي سعرات سائلة، وهو أكبر مكسب سهل متاح لمن اعتاد المشروبات الغازية. ويساعد الماء أيضًا على جودة التدريب، وكثيرًا ما يخطئ الناس فيظنون الجفاف جوعًا أو اشتهاءً لطعام. أما ما لا يفعله الماء فهو حرق الدهون، أو «غسل السموم» كما يتصور الناس، أو التعويض عن نقص الطاقة في الطعام. اشرب ما يكفي لأدائك وتركيزك، واجعل النقص في السعرات يأتي من الطعام.",
      },
    },
    {
      q: {
        en: "Should I drink during workouts, and how much?",
        ar: "هل أشرب أثناء التمارين وكم؟",
      },
      a: {
        en: "Yes, matched to your sweat rate. Practical guidance for sessions up to about an hour is 400–800 ml per hour of activity, sipped in portions, enough to finish having lost no more than about 2% of body mass. For long, very sweaty sessions (over 90 minutes, heat, heavy sweaters), include electrolytes, sodium especially, because replacing liters of sweat with plain water alone is exactly the dilution path toward hyponatremia. The weigh-before-and-after method gives your personal sweat rate in one session.",
        ar: "نعم، وبقدر يعادل ما تفقده من عرق. الإرشاد العملي للجلسات التي تستمر ساعة تقريبًا أو أقل هو شرب 400–800 مل لكل ساعة من النشاط، على دفعات صغيرة، بحيث تنهي الجلسة وقد فقدت ما لا يزيد على نحو 2% من كتلة جسمك. وفي الجلسات الطويلة التي يشتد فيها التعرق (أكثر من 90 دقيقة، أو الجو الحار، أو من يعرقون كثيرًا) أضف الإلكتروليتات، وخاصة الصوديوم، لأن تعويض لترات العرق بالماء وحده هو السبيل الذي يخفّف صوديوم الدم ويؤدي إلى نقص الصوديوم. وطريقة الوزن قبل الجلسة وبعدها تكشف معدل تعرقك الشخصي في جلسة واحدة.",
      },
    },
    {
      q: {
        en: "Does drinking water clear skin and acne?",
        ar: "هل شرب الماء يصفّي البشرة وحب الشباب؟",
      },
      a: {
        en: "Hydration supports normal skin function, and severe dehydration makes skin look duller, but the leap from \"drink more\" to \"clear skin\" outruns the evidence. Acne is driven by hormones, genetics, follicular biology, and specific dietary triggers, and no controlled trial shows extra water clearing it. Drink enough for general health and leave the skin-specific work to topical treatments and dermatological care. Promises that water alone will clear your skin do not hold up.",
        ar: "الترطيب يدعم الوظيفة الطبيعية للجلد، والجفاف الشديد يجعل البشرة أكثر بهتانًا، لكن الاستنتاج بأن «الشرب الزائد» يمنح «بشرة صافية» يتجاوز ما تثبته الأدلة؛ فحب الشباب تسببه الهرمونات والوراثة وطبائع الجُريبات الشعرية ومحفزات غذائية بعينها، ولم تُظهر أي تجربة مضبوطة أن شرب ماء إضافيًا يزيله. اشرب ما يكفي لصحة الجسم عمومًا، ودع العلاجات الموضعية والرعاية الجلدية تتولى ما يخص البشرة. أما الوعود بأن الماء وحده يصفّي البشرة فلا تصمد أمام الدليل.",
      },
    },
    {
      q: {
        en: "Why do I wake up thirsty every night?",
        ar: "لماذا أستيقظ عطشانًا كل ليلة؟",
      },
      a: {
        en: "The usual cause lies in the day before: a dinner heavy in salt, alcohol in the evening (its rebound diuresis leaves you dry at 3 a.m.), afternoon caffeine, mouth breathing or nasal congestion drying the airway, and winter heating drying the bedroom air. Address these first by drinking more of your water earlier (most of it before 6 p.m.), eating a dinner with less salt, and using a humidifier in dry rooms, before concluding that your thirst is a medical problem. Persistent excessive thirst together with excessive urination, however, is a classic early sign of diabetes and deserves a medical check, not a bigger bottle.",
        ar: "السبب المعتاد يعود إلى اليوم السابق: عشاء غني بالملح، أو شرب الكحول مساءً (فإن إدرار البول الارتدادي الذي يسببه يتركك جافًا في الثالثة فجرًا)، أو كافيين بعد الظهر، أو التنفس من الفم أو احتقان الأنف الذي يجفف مجرى الهواء، أو تدفئة الشتاء التي تجفف هواء الغرفة. عالج هذه الأسباب أولًا، بأن تشرب معظم مائك في وقت مبكر (أكبر جزء منه قبل السادسة مساءً)، وأن تجعل العشاء أقل ملحًا، وأن تستخدم مرطبًا في الغرف الجافة، قبل أن تستنتج أن عطشك مرضي. لكن العطش المفرط المستمر مع كثرة التبول من العلامات المبكرة المعروفة للسكري، ويستحق فحصًا طبيًا لا قارورة أكبر.",
      },
    },
    {
      q: {
        en: "Is sparkling water as hydrating as still water?",
        ar: "هل الماء الفوار مرطب كالماء العادي؟",
      },
      a: {
        en: "Yes. Carbonation does not change hydration: the water is absorbed the same way, and controlled comparisons show flat and sparkling water hydrate equivalently. The bubbles matter only for comfort (some people feel full faster, which for a hydration goal is a minor behavioral note) and for teeth if the water carries citric acid or sugar; plain carbonated water's mild acidity is negligible for dental health in normal consumption. Choose flat or sparkling by preference and drink whichever you will actually finish.",
        ar: "نعم؛ فإضافة الغاز لا تغيّر قيمة الماء في الترطيب، لأنه يُمتص بالطريقة نفسها، وقد أظهرت المقارنات المضبوطة أن الماء العادي والماء الفوار يرطبان الجسم بالقدر نفسه. ولا يُحدث الفرق إلا في أمرين: الراحة، إذ يشعر بعض الناس بالامتلاء أسرع مع الماء الفوار، وهو أثر سلوكي طفيف بالنسبة إلى هدف الترطيب؛ والأسنان، إذا كان الماء يحتوي على حمض الستريك أو السكر، أما حموضة الماء الفوار الخفيف فلا تأثير يُذكر لها على صحة الأسنان عند الاستهلاك المعتاد. اختر العادي أو الفوار حسب ما تفضله، واشرب منه ما ستكمله فعلًا.",
      },
    },
    {
      q: {
        en: "Does cold water burn more calories, or hot water digest better?",
        ar: "هل الماء البارد يحرق سعرات أكثر، أم الساخن يحسن الهضم؟",
      },
      a: {
        en: "Both claims are technically true and practically meaningless. Warming a cold glass to body temperature costs a handful of calories, roughly 5–8 kcal per 500 ml, so a full day of ice water burns the equivalent of about a minute of brisk walking. Hot water neither aids nor harms digestion at ordinary temperatures. Comfort is the only real difference, and it is a legitimate reason to choose either. What matters for hydration is the volume and the rhythm, not the temperature.",
        ar: "الادعاءان صحيحان من الناحية النظرية ولا أهمية عملية لهما. فتسخين كوب من الماء البارد إلى حرارة الجسم يستهلك قدرًا ضئيلًا من السعرات، نحو 5–8 سعرة لكل 500 مل، وعليه فإن شرب الماء المثلج طوال اليوم لا يحرق إلا ما يعادل دقيقة واحدة من المشي السريع. والماء الساخن لا يفيد الهضم ولا يضره في درجات الحرارة المعتادة؛ والفرق الحقيقي الوحيد هو الشعور بالراحة، وهي سبب كافٍ لاختيار أي منهما. ما يهم في الترطيب هو كمية الماء وانتظامه، لا درجة حرارته.",
      },
    },
    {
      q: {
        en: "Is mineral or bottled water better than tap water?",
        ar: "هل المعدني أو المعبأ أفضل من ماء الصنبور؟",
      },
      a: {
        en: "For hydration, all of them are simply water. The minerals in mineral water are real but trivial next to food (a banana outperforms most bottles for potassium), and regulated tap water in cities with sound standards hydrates identically. Choose by taste, the safety of your local supply, and convenience. A water you enjoy drinking is a better choice than one with impressive mineral claims on the label, because the water you will actually finish is the one that hydrates you.",
        ar: "من حيث الترطيب، كلها ماء. نعم، المعادن الموجودة في الماء المعدني حقيقية، لكنها قليلة الأثر مقارنة بما يوفره الطعام (فموزة واحدة تمنحك من البوتاسيوم أكثر مما يمنحه معظم أنواع الماء المعدني المعبأ)، كما أن ماء الصنبور الخاضع للرقابة في المدن ذات المعايير الصحية السليمة يرطب الجسم بالقدر نفسه. فاختر بحسب المذاق وسلامة المصدر المحلي ويسر الحصول عليه، فالماء الذي تستلذ بشربه خير من ماء تحمل قارورته ادعاءات باهرة عن معادنه، لأن الماء الذي تشربه فعليًا حتى النهاية هو ما يرطبك.",
      },
    },
    {
      q: {
        en: "Does adding lemon or fruit make water healthier?",
        ar: "هل إضافة الليمون أو الفاكهة تجعل الماء أصح؟",
      },
      a: {
        en: "It makes water more pleasant to drink, and that is its real value: people who dislike plain water drink meaningfully more of a version they enjoy, while the vitamin content of a squeezed slice is nutritionally negligible. So flavor your water freely if that raises your daily number (the tracker has a custom entry for exactly these homemade mixes), and ignore the detox vocabulary that usually surrounds the practice. What changes is your intake, not your blood.",
        ar: "تجعل الماء أطيب، وهذا هو فضلها الحقيقي: فمن لا يحبون الماء الصافي يشربون منه قدرًا أكبر بوضوح عندما ينكّهونه بطريقة يحبونها، أما ما تضيفه شريحة ليمون معصورة من فيتامينات فأثره التغذوي لا يُذكر. لذلك أضف النكهة إلى مائك كما تشاء إذا كان ذلك يرفع رقمك اليومي، فللأداة خانة إدخال مخصصة لهذه الخلطات المنزلية، وتجاهل ما يحيط بهذه العادة عادةً من كلام عن «إزالة السموم»؛ فما يتغير هو مقدار ما تشربه، لا دمك.",
      },
    },
  ],
};
