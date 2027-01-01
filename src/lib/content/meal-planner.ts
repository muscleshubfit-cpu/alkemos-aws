import type { ToolReference } from "./tool-reference";

/**
 * Meal Planner reference — Phase SEO-GEO-6.5 (§12.19 P1-6).
 * The planner builds meals from a searchable food database with
 * per-100g macros, scales items by grams, and totals calories and
 * protein per meal and per day, saving drafts locally for free users
 * without registration (tier limits raise with membership).
 */

export const MEAL_PLANNER_CONTENT: ToolReference = {
  slug: "meal-planner",
  intro: {
    en: "A calorie target is a number. A meal plan is the breakfast you will actually eat on Tuesday. This planner connects the two: add as many meals as you like, search the food database for what is on your table, set each portion in grams, and watch the calories and protein add up per meal and per day as you work. There is no spreadsheet to maintain, and you can start immediately. The guide below covers the whole method around the tool: why planning works better than eating on instinct, how to arrange a day of meals around your training, a worked example day with every number, how to turn the plan into a grocery list, and what to do when real life, from restaurants and travel to Ramadan and family dinners, gets in the way of the plan.",
    ar: "هدف السعرات رقمٌ، أما خطة الوجبات فهي الفطور الذي ستأكله فعلًا صبيحة الثلاثاء. يصل هذا المخطط بين الأمرين: أضف ما تشاء من الوجبات، وابحث في قاعدة الأطعمة عمّا على مائدتك، وحدّد كل حصة بالغرامات، وشاهد السعرات والبروتين يتجمعان لكل وجبة ولكل يوم أثناء عملك. لا جداول بيانات تُديرها، وتبدأ فورًا. والمرجع أدناه يشرح المنهج كاملًا حول الأداة: لماذا ينجح التخطيط حيث يفشل الأكل بالغريزة، وكيف تنظم يومًا من الوجبات حول تدريبك، ومثال يوم كامل بالأرقام، وكيف تحوّل الخطة إلى قائمة مشتريات، وماذا تفعل حين تعترض الحياةُ الواقعيةُ الخطةَ، من مطاعم وسفر ورمضان وعزائم.",
  },
  sections: [
    {
      id: "why-plan",
      heading: {
        en: "Why meal planning beats eating on instinct",
        ar: "لماذا يتفوق تخطيط الوجبات على الأكل بالغريزة",
      },
      blocks: [
        {
          kind: "p",
          text: {
            en: "Human instinct is a fuel gauge that evolved for a world of scarcity, and it copes badly with a world of cheap, engineered, highly palatable food. Studies in the laboratory and in daily life point the same way: when people are told to \"eat sensibly\" with no structure to follow, their intake creeps up, they misremember portion sizes by wide margins, and discipline disappears altogether when they are tired or stressed. Decision fatigue is what wears it down. Planning moves the decision to an earlier moment, when you are calm and have the information in front of you. The plan is made once; eating becomes a matter of carrying it out rather than judging each meal afresh, and the evening version of you inherits a decision that the morning version, who still had energy, has already made.",
            ar: "الغريزة عند الإنسان مقياسُ وقود تطوّر لعالمٍ يندر فيه الطعام، وهي لا تصلح لعالمٍ يغرق فيه الغذاء اللذيذ المصنوع ورخيصُ الثمن. وتتفق الدراسات المخبرية ودراسات الحياة اليومية على نتيجة واحدة: من طُلب إليهم أن «يأكلوا بعقلانية» من دون بنيةٍ يسيرون عليها يزداد استهلاكهم شيئًا فشيئًا، ويتذكرون حصصهم بهوامش خطأ واسعة، وينهار انضباطهم كليًا عند التعب أو التوتر. والذي يلتهم الانضباط هو إجهادُ القرار. والتخطيط يُقدّم القرار إلى وقتٍ أبكر، حين تكون هادئًا والمعلومات أمامك. تُتخذ الخطة مرةً واحدة، فيصبح الأكل تنفيذًا لها لا حكمًا جديدًا على كل وجبة، وترث نسختك المسائية قرارًا اتخذته نسختك الصباحية التي كانت ما تزال تملك الطاقة.",
          },
        },
        {
          kind: "p",
          text: {
            en: "The benefits show up in ways you can measure. Portions become accurate, because the planner works in grams while memory works in \"a bowl\". Protein gets spread across the day, and the planner makes a lopsided day obvious at a glance. Shopping becomes precise: you buy what the plan contains and waste less. There is also a psychological benefit to having the plan in writing; in behavior-change research, written plans are followed roughly twice as often as intentions. None of this depends on perfection. It depends on the plan existing before the meal does.",
            ar: "وتظهر فائدة التخطيط في أشياء يمكن قياسها. فالحصص تصبح أدق، لأن المخطط يتعامل بالغرامات بينما تتعامل الذاكرة بـ«طبق». والبروتين يتوزع على اليوم، ويُظهر المخطط اليومَ المائل إلى جهةٍ بنظرة واحدة. ويصبح التسوق أدق، إذ تشتري ما تحتويه الخطة وتهدر أقل. وهناك أيضًا فائدة نفسية في أن تكون الخطة مكتوبة؛ ففي أبحاث تغيير السلوك يُتبَع المكتوبُ منها نحوَ ضعفِ ما تُتبع النوايا. ولا شيء من هذا يحتاج إلى الكمال؛ كل ما يحتاجه أن توجد الخطة قبل الوجبة.",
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
            en: "The planner works the way nutrition software usually does, with the awkward steps removed. Add a meal and name it breakfast, lunch, dinner or anything you like. Search the food database for what is actually on your plate, whether that is a staple such as rice, chicken or lentils or a branded product, and add it to the meal. Then set the portion in grams. The planner takes each food's per-100-gram nutrition data, scales it to your portion, and keeps running totals per meal and per day. Rename meals as you go and nudge the grams up or down until the daily total lands on your calorie target. The protein column then shows whether you have spent the budget on food that holds the day together or on filler.",
            ar: "يعمل المخطط بالطريقة نفسها التي تعمل بها برمجيات التغذية عادةً، بعد إزالة الخطوات المتعبة. أضف وجبةً وسمِّها فطورًا أو غداءً أو عشاءً أو أي اسم تختاره. ثم ابحث في قاعدة الأطعمة عمّا هو على طبقك فعلًا، سواء كان من الأساسيات كالأرز والدجاج والعدس أو من المنتجات التجارية، وأضفه إلى الوجبة. بعد ذلك حدّد الحصة بالغرامات. يأخذ المخطط بيانات التغذية لكل صنف لكل 100 غرام، ويضربها بحصتك، ويواصل جمع الإجماليات لكل وجبة ولكل يوم. أعِد تسمية الوجبات كما تشاء، وزد الغرامات أو انقصها حتى يستقر الإجمالي اليومي على هدفك من السعرات. عندها يُظهر عمود البروتين هل أنفقت الميزانية على طعام يقوم عليه بناء اليوم أم على حشو.",
          },
        },
        {
          kind: "p",
          text: {
            en: "Your draft saves itself while you work, so the plan survives a closed tab and is there when you come back. The essentials are free by design. Members get extra convenience, such as more saved plans and a longer history, but planning a full day with live macro totals stays free on purpose: nothing should stand between a visitor and a working plan.",
            ar: "تُحفظ المسودة تلقائيًا أثناء عملك، فلا تضيع خطتك بإغلاق تبويب، وتجدها في مكانها عند عودتك. والأساسيات مجانية بحكم التصميم. ويحصل الأعضاء على مزيد من التيسير، كخطط محفوظة أكثر وسجلٍ أطول، لكن تخطيط يوم كامل بإجماليات ماكروز تتحدث لحظة بلحظة يبقى مجانيًا عن قصد: فلا ينبغي أن يقف شيء بين الزائر وخطة جاهزة للعمل.",
          },
        },
      ],
    },
    {
      id: "structuring-a-day",
      heading: {
        en: "Structuring a day: meals around training, protein around the day",
        ar: "تنظيم اليوم: الوجبات حول التدريب، والبروتين حول اليوم",
      },
      blocks: [
        {
          kind: "p",
          text: {
            en: "Two rules are enough to produce a well-structured day. The first is to anchor each meal with protein. Spread your daily protein target across three to five meals, at roughly 0.3–0.4 g per kg of body weight in each one; for a 75 kg person that means about 25–30 g per meal. The reason is that muscle protein synthesis responds to how much protein is available at each meal, and not only to the daily total. The second rule is to put carbohydrate where it does the most for you: around training, to fuel performance and recovery, or at the meal you most enjoy in company. Fat then fills the remaining calories and does two jobs at once, serving as the cooking medium and as what keeps you full.",
            ar: "قاعدتان تكفيان لبناء يوم جيد التنظيم. الأولى أن تجعل البروتين مرتكزًا لكل وجبة. وزّع هدفك اليومي من البروتين على ثلاث إلى خمس وجبات، بنحو 0.3–0.4 غ لكل كيلوغرام من وزن الجسم في كل واحدة، وهو لشخص وزنه 75 كجم نحو 25–30 غ في الوجبة. والسبب أن بناء البروتين في العضلة يستجيب لكمية البروتين المتاحة في كل وجبة، لا للإجمالي اليومي وحده. والقاعدة الثانية أن تضع الكربوهيدرات حيث تنفعك أكثر: حول التدريب لتغذية الأداء والاستشفاء، أو في الوجبة التي تفرح بها أكثر حين تكون مع الآخرين. ثم تشغل الدهون ما تبقى من السعرات، وتؤدي دورين معًا: وسيطًا للطهي، وما يبقيك شبعان.",
          },
        },
        {
          kind: "p",
          text: {
            en: "For someone who trains in the morning, the day looks like this: a light carbohydrate snack before training (dates and coffee is a time-tested combination in the region), a breakfast built around recovery, the largest carbohydrate meal at lunch, and a lighter dinner with protein at its center. If you train in the evening, move most of the carbohydrate to the dinner after training. People who practice intermittent fasting fit the same design into two larger meals. The arithmetic stays the same; only the shape of the day changes.",
            ar: "ومن يتدرب صباحًا يكون يومه على هذا النحو: كربوهيدرات خفيفة قبل التدريب (والتمر والقهوة مزيج مجرَّب في المنطقة منذ القدم)، وفطور قائم على الاستشفاء، وأكبر وجبة كربوهيدرات في الغداء، وعشاء أخف يغلب عليه البروتين. ومن يتدرب مساءً فليُنقل معظم الكربوهيدرات إلى العشاء الذي يلي التدريب. أما ممارسو الصيام المتقطع فيُدخلون التصميم نفسه في وجبتين أكبر. تظل الحسابات كما هي، ويتغير شكل اليوم وحده.",
          },
        },
        {
          kind: "p",
          text: {
            en: "On skipping breakfast: there is folklore on both sides, but controlled trials show that breakfast's role is mostly a matter of calorie accounting. If leaving it out makes the rest of the day easier to control, leave it out. If it sends you to the vending machine at 4 p.m., eat it. The planner takes no side. Two meals or five, what counts is the day's total and how the protein is distributed.",
            ar: "أما تخطي الفطور فللاجتهاد فيه طرفان، لكن التجارب المضبوطة تُظهر أن دور الفطور يكاد يكون محاسبةً سعرية فحسب. فإن كان تركه يجعل بقية يومك أسهل في الضبط فاتركه، وإن كان يوقعك في دوامة آلة البيع عند الرابعة عصرًا فكُله. والمخطط لا ينحاز إلى طرف: وجبتان أو خمس، المهم هو إجمالي اليوم وكيف يتوزع فيه البروتين.",
          },
        },
      ],
    },
    {
      id: "worked-example",
      heading: {
        en: "A worked example day: numbers you can copy",
        ar: "مثال يوم مشروح: أرقام يمكنك نسخها",
      },
      blocks: [
        {
          kind: "p",
          text: {
            en: "Here is a complete day for a balanced 2,000-kcal target, with roughly 150 g protein, 200 g carbohydrate and 67 g fat, built from ordinary foods. It is the kind of day the planner adds up for you once you enter the items. All portions are cooked weights.",
            ar: "هذا يوم كامل لهدف متوازن قدره 2000 سعرة، بنحو 150 غ بروتين و200 غ كربوهيدرات و67 غ دهون، مبني من أطعمة عادية. وهو النوع من الأيام التي يجمعها لك المخطط حسابًا حين تدخل الأصناف. جميع الحصص أوزان بعد الطبخ.",
          },
        },
        {
          kind: "table",
          table: {
            caption: {
              en: "Example day at 2,000 kcal (cooked weights, approximate)",
              ar: "يوم مثال عند 2000 سعرة (أوزان مطبوخة، تقريبية)",
            },
            columns: [
              { en: "Meal", ar: "الوجبة" },
              { en: "Items (g)", ar: "الأصناف (غ)" },
              { en: "kcal", ar: "سعرة" },
              { en: "Protein (g)", ar: "بروتين (غ)" },
            ],
            rows: [
              { en: ["Breakfast", "3 eggs (150) + fava beans (150) + 1 pita (60) + olive oil (5)", "560", "35"], ar: ["الفطور", "3 بيضات (150) + فول (150) + رغيف (60) + زيت زيتون (5)", "560", "35"] },
              { en: ["Lunch", "chicken breast (180) + white rice (220) + salad (200) + olive oil (10)", "660", "60"], ar: ["الغداء", "صدر دجاج (180) + أرز أبيض (220) + سلطة (200) + زيت زيتون (10)", "660", "60"] },
              { en: ["Snack", "Greek yogurt (200) + banana (120) + almonds (15)", "390", "22"], ar: ["سناك", "زبادي يوناني (200) + موزة (120) + لوز (15)", "390", "22"] },
              { en: ["Dinner", "lentils (250) + vegetables (150) + olive oil (8)", "390", "26"], ar: ["العشاء", "عدس (250) + خضروات (150) + زيت زيتون (8)", "390", "26"] },
              { en: ["Total", "—", "2,000", "143"], ar: ["الإجمالي", "—", "2000", "143"] },
            ],
          },
        },
        {
          kind: "p",
          text: {
            en: "Look at the structure as well as the numbers. Every meal carries protein (35 / 60 / 22 / 26). Carbohydrate sits at lunch and in the evening snack. Fat comes in as olive oil three times. The whole day is built from twelve cheap, familiar items. That is the planner's approach in one table: ordinary food, weighed in honest grams, with totals that add up.",
            ar: "انظر إلى بنية اليوم لا إلى أرقامه وحدها. فكل وجبة تحمل نصيبًا من البروتين (35 / 60 / 22 / 26)، والكربوهيدرات تتمركز في الغداء وفي سناك المساء، والدهون تدخل في صورة زيت زيتون ثلاث مرات، واليوم كله مبني من اثني عشر صنفًا رخيصًا مألوفًا. هكذا يفكر المخطط، وهذا الجدول يلخصه: طعام عادي، وغرامات صادقة، وإجماليات تصح.",
          },
        },
      ],
    },
    {
      id: "grocery-list",
      heading: {
        en: "From plan to grocery list",
        ar: "من الخطة إلى قائمة المشتريات",
      },
      blocks: [
        {
          kind: "p",
          text: {
            en: "Turning the plan into a shopping cart is simple arithmetic, and it is worth doing every week. Add up each food's grams across the week's plans, allow about 20% extra for waste and appetite, buy the staples (rice, lentils, oil, spices, frozen protein) in one trip, and buy fresh produce twice a week. This one habit prevents two common failures: ordering takeout because there is \"nothing in the house\", and buying more vegetables than you can eat out of guilt, only to let them rot in the drawer. A household of two can plan five dinners from one bulk purchase of protein and turn the leftovers into lunches on purpose. The planner on this page does the arithmetic for you. The shopping-list tool, directly below your plan totals, gathers every item across your meals, scales it to the number of days you choose, adds the buffer, and gives you a list you can copy.",
            ar: "تحويل الخطة إلى سلة مشتريات حسابٌ بسيط، ويستحق أن تعمله كل أسبوع. اجمع غرامات كل صنف في خطط الأسبوع، وأضف نحو 20% احتياطًا للهدر والشهية، واشترِ الأساسيات (الأرز والعدس والزيت والتوابل والبروتين المجمد) في جولة واحدة، واشترِ الخضروات والفواكه الطازجة مرتين في الأسبوع. هذه العادة وحدها تقيك من نوعين شائعين من التعثر: طلب الطعام الجاهز لأن «لا يوجد شيء في البيت»، وشراء خضروات أكثر مما تأكل بدافع الشعور بالذنب ثم تركها تتعفن في الدرج. ويمكن لبيت من شخصين أن يخطط لعشاءات خمسة من عملية شراء واحدة للبروتين بالجملة، وأن يقصد تدوير البقايا إلى وجبات الغداء. والمخطط في هذه الصفحة يجرى الحساب عنك: فأداة قائمة التسوق، وهي أسفل إجماليات خطتك مباشرةً، تجمع كل صنف من وجباتك، وتضبطه على عدد الأيام الذي تختاره، وتضيف الاحتياط، وتعطيك قائمة يمكنك نسخها.",
          },
        },
        {
          kind: "p",
          text: {
            en: "Two rules keep the plan honest once you are in the store. The first is to shop from the list; anything not on it was decided by a marketing department, not by your plan. The second is to read the per-100-gram column on labels instead of the per-serving figure. That is the only column you can compare across products, and it is the one the planner uses: your totals come from scaling these per-100 g values to the exact grams you enter.",
            ar: "قاعدتان تحفظان للخطة صدقها داخل المتجر. الأولى أن تتسوق من القائمة، فما ليس فيها قد قررته إدارة تسويق لا خطتك. والثانية أن تقرأ عمود «لكل 100 غرام» على الملصق بدل رقم الحصة الواحدة، فهو العمود الوحيد الذي يمكنك المقارنة به بين المنتجات، وهو الذي يستعمله المخطط: فإجمالياتك تأتي من ضرب قيم كل 100 غرام هذه في الكمية التي تدخلها بالغرام.",
          },
        },
      ],
    },
    {
      id: "real-life",
      heading: {
        en: "When real life collides with the plan",
        ar: "حين تصطدم الحياة الواقعية بالخطة",
      },
      blocks: [
        {
          kind: "p",
          text: {
            en: "At restaurants, break the dish down into its parts (grilled protein + starch + vegetables + oil) and log the closest equivalents. Accept the ±20% margin of error and keep such meals in the minority of your week. When traveling, fall back on the protein-plus-vegetables combination wherever you are, from airport cafés to hotel breakfasts, and get your protein in early in the day, because the evening meal is the hardest to control. Family occasions and hospitality are not failures of the plan. Log them honestly, take 100–200 kcal out of the neighboring days, and do not punish yourself the next morning with an empty plate.",
            ar: "في المطاعم، فكك الطبق إلى أجزائه (بروتين مشوي + نشويات + خضروات + زيت) وسجّل أقرب ما يعادلها. واقبل هامش الخطأ البالغ ±20%، واجعل مثل هذه الوجبات أقلية في أسبوعك. وفي السفر، عُد إلى تركيبة البروتين مع الخضروات أينما كنت، من مقاهي المطارات إلى فطور الفنادق، واحرص على أخذ نصيبك من البروتين مبكرًا في اليوم، لأن وجبة المساء هي أصعب ما يمكن ضبطه. أما المناسبات العائلية والضيافة فليست إخفاقًا في الخطة: سجّلها بصدق، وخصم 100–200 سعرة من الأيام المجاورة، ولا تعاقب نفسك صباح اليوم التالي بطبق فارغ.",
          },
        },
        {
          kind: "p",
          text: {
            en: "Ramadan deserves its own paragraph, given the region this site serves. The fasting day turns the usual structure upside down: protein and fluids have to fit into the window between iftar and suhoor. A frame that works has three parts. Break the fast with dates and water, which is traditional and also sound from a metabolic point of view, since it supplies quick carbohydrate and rehydration. Then serve a balanced main plate at iftar, built like any other dinner. Suhoor should emphasize slow carbohydrates (oats, whole grains), protein and fluids, because hydration and fullness are what limit you most during the fast. The best training slots are after iftar or before suhoor, and the planner's day simply becomes weighted toward the evening. Once again, the arithmetic does not change.",
            ar: "ويستحق رمضان فقرة خاصة به، نظرًا إلى المنطقة التي يخدمها هذا الموقع. فنهار الصيام يقلب البنية المعتادة رأسًا على عقب: إذ يجب أن يتسع البروتين والسوائل للنافذة ما بين الإفطار والسحور. وهناك إطار عملي من ثلاثة أجزاء. أفطر بالتمر والماء، فهو تقليد متوارث، وهو سليم أيضًا من ناحية الأيض لأنه يوفر كربوهيدرات سريعة ويعيد ترطيب الجسم. ثم قدم طبقًا رئيسًا متوازنًا في الإفطار، مبنيًا كأي عشاء. أما السحور فينبغي أن يركز على الكربوهيدرات البطيئة (الشوفان والحبوب الكاملة) والبروتين والسوائل، لأن الإماهة والشبع هما ما يحدان من صبرك على الصوم. وأفضل مواعيد التدريب بعد الإفطار أو قبل السحور، ويصبح يوم المخطط ببساطة مائلًا إلى المساء. ومرة أخرى لا تتغير الحسابات.",
          },
        },
      ],
    },
    {
      id: "adjusting-plan",
      heading: {
        en: "Reviewing and adjusting the plan weekly",
        ar: "مراجعة الخطة وتعديلها أسبوعيًا",
      },
      blocks: [
        {
          kind: "p",
          text: {
            en: "Think of the plan as a hypothesis that your body will mark. Once a week, compare the week's weight trend with what you planned to eat. If your weight is moving as intended and you have the energy to train, change nothing. If it is drifting up or down against your intention, adjust portion sizes by 100–200 kcal in the direction the data points, then hold for another week. The common beginner error is adjusting daily, which reacts to fluctuations that are only water; the common error at the intermediate stage is never adjusting, which turns a good plan into one that is slowly becoming wrong. Reviewing weekly is what separates the signal from the noise.",
            ar: "اعتبر الخطة فرضية سيقيمها جسمك. ويومًا واحدًا في الأسبوع، قارن اتجاه وزنك بما خططت لتناوله. فإن كان الوزن يتحرك كما أردت وكانت عندك طاقة للتدريب فلا تغير شيئًا. وإن كان ينحرف صعودًا أو هبوطًا خلاف قصدك، فعدّل أحجام الحصص بمقدار 100–200 سعرة في الاتجاه الذي تشير إليه البيانات، ثم اثبت أسبوعًا آخر. والخطأ الشائع عند المبتدئين هو التعديل اليومي، وهو رد فعل على تقلبات الماء لا أكثر، والخطأ الشائع في المرحلة المتوسطة هو عدم التعديل إطلاقًا، وهو ما يحول الخطة الجيدة إلى خطة تخطئ ببطء. فالمراجعة الأسبوعية هي ما يفصل الإشارة عن الضجيج.",
          },
        },
        {
          kind: "p",
          text: {
            en: "One last point of view: the planner is scaffolding around a skill, not something you will depend on forever. After a few months of weighing honestly, your eye becomes calibrated. You learn what a palm of protein or a fist of rice looks like, and part of the plan moves into your head, where it is quickest to carry out. Use the tool while it teaches you. Keep it for the weeks that call for precision, such as cuts, competition prep or new goals, and trust the eye it trained for the rest of the time.",
            ar: "وبقيت كلمة أخيرة في المنظور: المخطط سقالةٌ تقوم عليها مهارة، وليس اعتمادًا دائمًا. فبعد بضعة أشهر من الوزن الصادق تصبح عينك معايَرة، وتعرف كم تساوي كفٌّ من البروتين أو قبضةٌ من الأرز، وينتقل جزء من الخطة إلى رأسك، حيث تنفيذه أسرع. استعمل الأداة ما دامت تعلمك، واحتفظ بها للأسابيع التي تطلب الدقة، كتخفيض الدهون والاستعداد للمنافسات والأهداف الجديدة، وثق بالعين التي درّبتها في بقية الوقت.",
          },
        },
      ],
    },
    {
      id: "weekly-grocery-table",
      heading: {
        en: "A starter grocery list for the example week",
        ar: "قائمة مشتريات انطلاق لأسبوع المثال",
      },
      blocks: [
        {
          kind: "p",
          text: {
            en: "Here is what shopping looks like for the structure in the worked example: two rotating day-templates repeated across one person's week, plus the 20% buffer. The quantities are deliberately ordinary. Real planning groceries are staples bought in bulk plus produce bought in small fresh batches, and the whole basket costs less than a week of delivery.",
            ar: "وهذه صورة التسوق لبنية المثال المشروح: قالبا يوم متناوبان يتكرران عبر أسبوع شخص واحد، مضافًا إليهما احتياط 20%. الكميات عادية عن قصد، فمشتريات التخطيط الحقيقية أساسيات تُشترى بالجملة، ومنتجات طازجة تُشترى بكميات صغيرة، وتكلفة السلة كاملة أقل من تكلفة أسبوع من توصيل الطعام.",
          },
        },
        {
          kind: "table",
          table: {
            caption: {
              en: "Starter basket — one person, one week (approximate)",
              ar: "سلة الانطلاق — شخص واحد، أسبوع واحد (تقريبية)",
            },
            columns: [
              { en: "Item", ar: "الصنف" },
              { en: "Quantity", ar: "الكمية" },
              { en: "Covers", ar: "يغطي" },
            ],
            rows: [
              { en: ["Chicken breast (fresh or frozen)", "1.5 kg", "Lunch protein, ~5 days"], ar: ["صدر دجاج (طازج أو مجمد)", "1.5 كجم", "بروتين الغداء، نحو 5 أيام"] },
              { en: ["Eggs", "18", "Breakfasts, ~6 days"], ar: ["بيض", "18", "الفطورات، نحو 6 أيام"] },
              { en: ["Fava beans / lentils", "1 kg dry", "Breakfasts + dinners"], ar: ["فول / عدس", "1 كجم جاف", "الفطورات + العشاءات"] },
              { en: ["Rice", "1 kg dry", "Lunch starch, full week"], ar: ["أرز", "1 كجم جاف", "نشويات الغداء، الأسبوع كامل"] },
              { en: ["Pita / whole bread", "6–8 loaves", "Breakfasts, freeze extras"], ar: ["خبز بلدي / أسمر", "6–8 أرغفة", "الفطورات، جمّد الزائد"] },
              { en: ["Greek yogurt", "1.4 kg tub", "Snacks, full week"], ar: ["زبادي يوناني", "عبوة 1.4 كجم", "السناكات، الأسبوع كامل"] },
              { en: ["Olive oil", "250 ml", "Cooking + salads"], ar: ["زيت زيتون", "250 مل", "الطهي + السلطات"] },
              { en: ["Salad vegetables + greens", "2 batches (twice weekly)", "Lunches and dinners"], ar: ["خضار سلطة + ورقيات", "دفعتان (مرتان أسبوعيًا)", "الأغدية والعشاءات"] },
              { en: ["Bananas + seasonal fruit", "1.5 kg", "Snacks"], ar: ["موز + فاكهة موسمية", "1.5 كجم", "السناكات"] },
              { en: ["Almonds", "100 g", "Snack topping"], ar: ["لوز", "100 غ", "إكمال السناك"] },
            ],
          },
        },
        {
          kind: "p",
          text: {
            en: "Adapt the basket, not the principle. Swap chicken for fish or beef according to price and preference. Rotate the legume between ful, lentils and chickpeas. Let the produce follow the season. The underlying structure, a protein anchor plus a starch plus produce, works in every cuisine and on every budget.",
            ar: "كيّف السلة ولا تغيّر المبدأ. بدّل الدجاج بسمك أو لحم بحسب السعر والتفضيل، ودوّر البقول بين الفول والعدس والحمص، ودع الخضروات والفواكه تتبع الموسم. فالبنية الأساسية، مرتكز من البروتين مع نشويات وخضروات، تصلح في كل المطابخ وعلى كل ميزانية.",
          },
        },
      ],
    },
    {
      id: "common-mistakes",
      heading: {
        en: "Ten planning mistakes and their one-line repairs",
        ar: "عشرة أخطاء تخطيط وإصلاحاتها في سطر واحد",
      },
      blocks: [
        {
          kind: "list",
          ordered: true,
          items: [
            {
              en: "Planning perfect weeks that nobody can actually live with. The repair: plan at 80% effort and keep two flexible slots.",
              ar: "تخطيط أسابيع مثالية لا يقدر أحد على العيش بها. الإصلاح: خطّط على 80% من الجهد، واترك فترتين مرنتين.",
            },
            {
              en: "Never repeating a day. A new menu every day turns cooking into a part-time job. The repair: rotate two or three day-templates.",
              ar: "ألا يتكرر أي يوم. فقائمة جديدة كل يوم تجعل الطبخ وظيفة إضافية. الإصلاح: دوّر قالبين أو ثلاثة من قوالب اليوم.",
            },
            {
              en: "Saving all the protein for dinner. The repair: spread it through the day; the planner shows the imbalance meal by meal.",
              ar: "تأخير البروتين كله إلى العشاء. الإصلاح: وزّعه على اليوم، فالمخطط يُظهر الاختلال وجبةً بوجبة.",
            },
            {
              en: "Cooking everything from scratch every day. The repair: batch-cook proteins and starches twice a week.",
              ar: "الطبخ من الصفر كل يوم. الإصلاح: اطبخ البروتينات والنشويات على دفعات مرتين في الأسبوع.",
            },
            {
              en: "Shopping without the plan. The repair: the grocery list above, generated from the plan.",
              ar: "التسوق من دون خطة. الإصلاح: قائمة المشتريات أعلاه، وهي مولدة من الخطة.",
            },
            {
              en: "Ignoring vegetables until dinner. The repair: build a vegetable portion into lunch in the template.",
              ar: "إهمال الخضروات إلى حين العشاء. الإصلاح: اجعل حصة من الخضروات جزءًا ثابتًا من الغداء في القالب.",
            },
            {
              en: "Treating one missed day as if the whole plan were broken. The repair: resume at the next meal, not the next Monday.",
              ar: "اعتبار يومٍ فات دليلًا على أن الخطة كلها انكسرت. الإصلاح: استأنف من الوجبة التالية لا من الاثنين التالي.",
            },
            {
              en: "Planning for the body you had five years ago. The repair: recalculate your targets every 4–5 kg of change.",
              ar: "التخطيط لجسم كان لك قبل خمس سنوات. الإصلاح: أعد حساب أهدافك كلما تغير وزنك 4–5 كجم.",
            },
            {
              en: "Chasing new recipes every week instead of mastering ten. The repair: a rotation of ten recipes serves you better than a hundred pinned tabs.",
              ar: "مطاردة وصفات جديدة كل أسبوع بدل إتقان عشر منها. الإصلاح: تناوب عشر وصفات أنفع من مئة تبويب مثبت.",
            },
            {
              en: "Planning food you do not actually like. The repair: build the plan from the healthy foods you already enjoy.",
              ar: "تخطيط طعام لا تحبه فعلًا. الإصلاح: ابنِ خطتك من الأطعمة الصحية التي تحبها أصلًا.",
            },
          ],
        },
      ],
    },
  ],
  faqs: [
    {
      q: {
        en: "Do I have to weigh food forever?",
        ar: "هل يجب أن أزن الطعام للأبد؟",
      },
      a: {
        en: "No. Weighing is a training period, not a way of life. Six to eight weeks of logging in grams is enough to calibrate your eyes and hands. After that, check one meal a week to stay calibrated and rely on the planner for totals on the days that matter. The skill lasts long after the scale has gone back in the drawer.",
        ar: "لا. وزن الطعام مرحلة تعلّم لا أسلوب حياة. فستة إلى ثمانية أسابيع من التسجيل بالغرامات تكفي لمعايرة عينيك ويديك. وبعدها افحص وجبة واحدة في الأسبوع لتُبقي المعايرة، واعتمد على المخطط في الإجماليات في الأيام المهمة. وتبقى المهارة طويلًا بعد أن يعود الميزان إلى درجه.",
      },
    },
    {
      q: {
        en: "How many meals should my plan have?",
        ar: "كم وجبة ينبغي أن تحويها خطتي؟",
      },
      a: {
        en: "The evidence supports three to five, and the choice should follow your lifestyle rather than your metabolism. In controlled comparisons, how often you eat barely changes total daily energy expenditure or fat loss, but it has a strong effect on satiety, on when you can train, and on whether the plan fits your social life. Choose the number that makes your day easy, spread protein across however many meals you have, and let the planner check the total.",
        ar: "تدعم الأدلة ثلاثًا إلى خمس وجبات، والاختيار ينبغي أن يتبع نمط حياتك لا أيضك. ففي المقارنات المضبوطة بالكاد يغيّر عدد الوجبات الإنفاقَ اليومي الكلي للطاقة أو فقدان الدهون، لكنه يؤثر بقوة في الشبع، وفي وقت تدريبك، وفي مدى ملاءمة الخطة لحياتك الاجتماعية. اختر العدد الذي يجعل يومك سهلًا، ووزّع البروتين على الوجبات أيًّا كان عددها، ودع المخطط يتحقق من الإجمالي.",
      },
    },
    {
      q: {
        en: "Can I plan for a whole week, not just a day?",
        ar: "هل أخطط لأسبوع كامل لا يوم فحسب؟",
      },
      a: {
        en: "Yes, and this is where planning pays off most. Build two or three rotating day-templates (a weekday, a training day, a lighter day), repeat them through the week, and vary dinner on purpose. The plan is then stable enough to shop for and varied enough to live with. Weekly totals also absorb social meals well: a heavy Friday averages out with a lighter Sunday, and no single day feels like punishment.",
        ar: "نعم، وهنا يظهر أكبر مردود للتخطيط. أعدّ قالبين أو ثلاثة من قوالب اليوم (يوم عمل، ويوم تدريب، ويوم أخف)، وكررها عبر الأسبوع، ونوّع العشاء عن قصد. تصبح الخطة عندها ثابتة بما يكفي للتسوق عليها، ومتنوعة بما يكفي للاستمرار عليها. والإجماليات الأسبوعية تستوعب الوجبات الاجتماعية بسلاسة: فجمعة ثقيلة تتعادل في المتوسط مع أحد أخف، ولا يشعر أي يوم بأنه عقاب.",
      },
    },
    {
      q: {
        en: "What if the food I ate is not in the database?",
        ar: "ماذا لو لم يكن طعامي في قاعدة البيانات؟",
      },
      a: {
        en: "Break it down into its parts. Almost every dish is a combination of a protein source, a starch, a vegetable and a fat. A home-cooked mahshi is rice + tomato sauce + oil; a fried snack is its base food plus the oil it absorbs. Log the components with your best estimate of the grams, note in your own mind that the entry is an estimate, and move on. An honest estimate within 20% is far better than a meal left unlogged, which is 100% error.",
        ar: "فككه إلى مكوناته. فكل طبق تقريبًا مزيج من مصدر بروتين ونشويات وخضروات ودهون. فالملفوف المحشي المطبوخ في المنزل أرز + صلصة طماطم + زيت؛ والسمبوسك المقلي طعامه الأساس مضافًا إليه الزيت الذي امتصه. سجّل المكونات بأحسن تقدير لديك للغرامات، واذكر في نفسك أن هذا المدخل تقديري، ثم واصل. فالتقدير الصادق في حدود 20% أفضل بكثير من وجبة تُترك بلا تسجيل، أي بخطأ 100%.",
      },
    },
    {
      q: {
        en: "Should my plan change on rest days?",
        ar: "هل تتغير خطتي في أيام الراحة؟",
      },
      a: {
        en: "Only slightly, if at all. Carbohydrate can drop a little on rest days and rise on training days while calories stay equal, which mainly helps with appetite and with fueling your training. Protein and calories, the parts that really matter, stay nearly the same. If managing two templates is more trouble than it is worth, use one template every day and simply move the timing of your meals around the session on training days.",
        ar: "قليلًا فقط، إن تغيرت أصلًا. يمكن أن تنخفض الكربوهيدرات قليلًا في أيام الراحة وترتفع في أيام التدريب مع بقاء السعرات متساوية، وهذا يساعد أساسًا في ضبط الشهية وفي تغذية التدريب. أما البروتين والسعرات، وهما ما يهم فعلًا، فيبقيان شبه ثابتين. وإن كانت إدارة قالبين أكثر إزعاجًا مما تستحق، فاستعمل قالبًا واحدًا كل يوم، واكتفِ بتحريك مواعيد وجباتك حول الجلسة في يوم التدريب.",
      },
    },
    {
      q: {
        en: "Is a meal plan the same as a diet?",
        ar: "هل خطة الوجبات حمية بعينها؟",
      },
      a: {
        en: "A diet is a set of restrictions. A meal plan is a schedule of what you will actually eat, inside whatever approach you follow, whether that is balanced, low-carb, vegetarian or none in particular. The planner does not take sides: it computes grams and totals, and the presets in the macro calculator tell you which totals to aim for within the approach you have chosen.",
        ar: "الحمية مجموعة من القيود، أما خطة الوجبات فهي جدول لما ستأكله فعلًا، داخل أي منهج تتبعه، متوازنًا كان أو قليل الكربوهيدرات أو نباتيًا أو بلا منهج محدد. والمخطط لا ينحاز إلى منهج دون آخر: يحسب الغرامات والإجماليات، وتخبرك الأنماط الجاهزة في حاسبة الماكروز بالإجماليات التي ينبغي أن تستهدفها داخل المنهج الذي اخترته.",
      },
    },
    {
      q: {
        en: "How do I handle Iftar and Suhoor in the planner?",
        ar: "كيف أتعامل مع الإفطار والسحور في المخطط؟",
      },
      a: {
        en: "Set the fasting day up as two meals plus a snack. Iftar is a full meal structured like dinner, there is a light snack in the middle of the evening, and suhoor is the strategic meal: oats or whole grains, a protein source and plenty of fluids. Keep the day's calorie and protein targets the same as on a normal day; only the shape that holds them changes. Training fits best between iftar and suhoor, and during Ramadan you do better to expect less variety in exchange for consistency.",
        ar: "أعدّ يوم الصيام في المخطط وجبتين زائد سناك. فالإفطار وجبة كاملة مبنية كالعشاء، ويأتي بعدها سناك خفيف في منتصف المساء، والسحور هو الوجبة الاستراتيجية: شوفان أو حبوب كاملة، ومصدر بروتين، وسوائل وافرة. أبقِ هدف اليوم من السعرات والبروتين كما هو في اليوم العادي، فما يتغير هو الإطار الذي يحتويهما فقط. ويستقر التدريب أفضل ما يستقر بين الإفطار والسحور، وفي رمضان يكون خيرًا لك أن تتوقع تنوعًا أقل مقابل الانتظام.",
      },
    },
    {
      q: {
        en: "Why does my total not match my calorie target exactly?",
        ar: "لماذا لا يطابق إجماليّ هدفَ سعراتي بدقة؟",
      },
      a: {
        en: "Because of rounding, and because real food does not come in neat portions. Values for each item are rounded to whole numbers, and gram adjustments move in steps, so a plan that lands within about ±2% of the target (40 kcal on 2,000) is finished. Chasing the last ten calories costs more attention than it is worth to your body. Get close, hold for the week, and let the weekly weight trend decide whether the number needs to move.",
        ar: "السبب التقريب وطبيعة الطعام الحقيقي. فقيم كل صنف تُقرَّب إلى أعداد صحيحة، وتعديلات الغرامات تسير خطوات، ولذلك تُعد الخطة منتهية إذا وقعت ضمن نحو ±2% من الهدف (40 سعرة على 2000). ومطاردة آخر عشر سعرات تستهلك من انتباهك أكثر مما تعود به على جسمك من فائدة. اقترب من الهدف، واثبت أسبوعًا، ودع اتجاه الوزن الأسبوعي يقرر هل ينبغي تحريك الرقم.",
      },
    },
    {
      q: {
        en: "Do I need to plan if I eat the same thing every day?",
        ar: "هل أحتاج التخطيط إن كنت آكل الشيء نفسه كل يوم؟",
      },
      a: {
        en: "You need it even more. A day you repeat is already a plan; entering it once into the planner confirms that it meets your targets before you settle into it for good. The risk with eating the same foods is a gradual nutritional shortfall: the same seven foods can supply too little fiber, too few minerals or too narrow a range of protein sources without you noticing. One session with the planner will either confirm that your routine is sound or show you the two items to swap.",
        ar: "تحتاجه من باب أولى. فاليوم الذي تكرره هو خطة قائمة بالفعل، وإدخاله مرة واحدة في المخطط يتحقق من مطابقته أهدافك قبل أن تلتزم به مدةً طويلة. وخطر تناول الأطعمة نفسها هو نقصٌ غذائي يدب تدريجيًا: فالأطعمة السبعة نفسها قد تعطيك أليافًا أقل من حاجتك، أو معادن أقل، أو تنوعًا ضيقًا في مصادر البروتين من دون أن تنتبه. وجلسة واحدة في المخطط إما أن تؤكد لك أن روتينك سليم، وإما أن تريك الصنفين اللذين ينبغي استبدالهما.",
      },
    },
    {
      q: {
        en: "What about cheat days?",
        ar: "وماذا عن يوم الغش؟",
      },
      a: {
        en: "Think of it as flexibility within a budget rather than a scheduled collapse. A restaurant meal that you planned, logged and enjoyed inside your weekly budget is simply a meal. An unlogged \"day off\" that adds an average of +2,000 kcal wipes out four disciplined days and, more importantly, builds the habit of thinking that the rules reset every week. Log everything and give the pleasures a place in the budget, and the idea of cheating disappears. There is nothing to cheat on when the plan already includes what you love.",
        ar: "الأنسب أن تنظر إليه كمرونة داخل ميزانية لا كانهيار مجدول. فوجبة في مطعم خططت لها وسجلتها واستمتعت بها داخل ميزانيتك الأسبوعية هي مجرد وجبة. أما «يوم الراحة» غير المسجل الذي يضيف بمتوسط +2000 سعرة فيمحو أربعة أيام منضبطة، والأهم أنه يرسخ عادةَ أن القواعد تُصفَّر كل أسبوع. سجّل كل شيء، وخصص للملذات نصيبًا في الميزانية، فيختفي مفهوم الغش؛ فلا يبقى ما تغشّ فيه حين تشتمل الخطة أصلًا على ما تحب.",
      },
    },
    {
      q: {
        en: "How do I use the planner for a whole family?",
        ar: "كيف أستخدم المخطط لأسرة كاملة؟",
      },
      a: {
        en: "Cook one meal and plan the portions for each person. Family meals work best when the shared dish can be divided: a tray of protein, a pot of rice, a bowl of salad and a sauce let everyone assemble a plate at the table. The adult who trains takes 200 g of chicken and 220 g of rice, the child takes a third of that, and the parent who is cutting takes double salad and half the rice. Enter the components once in the planner, multiply the grocery list by the number of people, and let each plate differ while the kitchen stays manageable.",
        ar: "اطبخ وجبة واحدة، وخطط الحصص لكل فرد على حدة. تنجح وجبات الأسرة حين يمكن تقسيم الطبق المشترك: صينية بروتين، وقِدر أرز، ووعاء سلطة، وصلصة، يجمع منها كل فرد طبقه على المائدة. فالبالغ المتدرب يأخذ 200 غ من الدجاج و220 غ من الأرز، والطفل يأخذ ثلث ذلك، والوالد الذي يخفض وزنه يضاعف السلطة ويأخذ نصف الأرز. أدخل المكونات مرة واحدة في المخطط، واضرب قائمة المشتريات في عدد الأفراد، ودع طبق كل فرد يختلف عن الآخر ويبقى المطبخ تحت السيطرة.",
      },
    },
    {
      q: {
        en: "I work shifts — how do I structure the plan?",
        ar: "أعمل بنظام الورديات — كيف أبني الخطة؟",
      },
      a: {
        en: "Anchor the plan to the hours you are awake, not to the clock. Your \"breakfast\" is the first meal after your main sleep, whatever hour that happens to be, and protein should be spread across your waking hours in the same way it is for someone who works days. Night shifts add two practical points. Keep the heaviest meal at the start of the shift rather than the end, because your sleep quality will repay it. And drink most of your fluids early, since hydration tends to collapse in the second half of a night shift under the pressure of coffee and workload.",
        ar: "اربط الخطة بساعات يقظتك لا بالساعة. فـ«فطورك» هو أول وجبة بعد نومك الرئيس، أيًّا كانت الساعة، وينبغي أن يتوزع البروتين على ساعات يقظتك توزعَه نفسَها عند من يعمل نهارًا. وتضيف الورديات الليلية نقطتين عمليتين: اجعل أثقل وجبة في بداية الوردية لا في نهايتها، لأن جودة نومك ستكافئك على ذلك؛ واشرب معظم سوائلك مبكرًا، لأن الترطيب ينهار عادةً في النصف الثاني من الوردية الليلية بفعل القهوة وحجم العمل.",
      },
    },
    {
      q: {
        en: "Do I need to log spices and herbs?",
        ar: "هل أحتاج تسجيل التوابل والأعشاب؟",
      },
      a: {
        en: "No. At the scale of a teaspoon, spices are nutritionally invisible: a tablespoon of mixed spices carries single-digit calories. What does matter is what carries the flavor. The oil you toast the spices in, the tahini or yogurt in the sauce and the sugar in a marinade are the amounts worth logging. Season generously, and measure the carriers rather than what they carry.",
        ar: "لا. فعلى مقياس ملعقة صغيرة تكون التوابل منعدمة الوزن التغذوي تقريبًا: فملعقة كبيرة من البهارات المختلطة تحمل سعراتٍ من خانة واحدة. وما يهم فعلًا هو ما يحمل النكهة: الزيت الذي تحمّص فيه التوابل، والطحينة أو الزبادي في الصلصة، والسكر في التتبيلة، فهذه هي الكميات التي تستحق التسجيل. تبّل بسخاء، وقِس ما يحمل النكهة لا النكهة نفسها.",
      },
    },
    {
      q: {
        en: "Can I use the planner to gain weight?",
        ar: "هل أستطيع استخدام المخطط لزيادة الوزن؟",
      },
      a: {
        en: "Yes. It is the same tool pointed in the other direction. Set a surplus target with the calorie calculator, then let the planner solve the real problem of gaining weight, which is volume. A 3,200-kcal day made up of plain chicken and rice is miserable to get through. The same budget becomes comfortable once you raise its calorie density: pour the olive oil instead of sprinkling it, make granola and nuts the basis of your snacks, and drink a glass of milk with meals instead of water. Track your weekly weight, add 200 kcal whenever the scale stalls for two weeks, and let the planner show you where those calories can come from.",
        ar: "نعم. فهي الأداة نفسها موجَّهة في الاتجاه الآخر. اضبط هدفًا بفائض سعرات بحاسبة السعرات، ثم دع المخطط يحل مشكلة الزيادة الحقيقية، وهي الحجم. فيوم بـ3200 سعرة من الدجاج والأرز وحدهما مريرٌ لا يكاد يُنهى. والميزانية نفسها تصبح مريحة حين ترفع كثافتها السعرية: اسكب زيت الزيتون بدل أن ترشه، واجعل الغرانولا والمكسرات أساس سناكك، واشرب كأسًا من اللبن مع الوجبات بدل الماء. تتبع وزنك أسبوعيًا، وأضف 200 سعرة كلما توقف الميزان عن الحركة أسبوعين، ودع المخطط يريك من أين يمكن أن تأتي تلك السعرات.",
      },
    },
    {
      q: {
        en: "What is the single biggest planning mistake?",
        ar: "ما أكبر خطأ تخطيط منفرد؟",
      },
      a: {
        en: "Planning food for someone who does not exist. The plans that last are built from meals you already eat and enjoy, trimmed and rebalanced, not from a screenshot of somebody else's perfect day. Look honestly at what your week looks like, find the two or three meals you would be happy to eat indefinitely, and plan from there. The planner's job is arithmetic, and the arithmetic only works with ingredients your life already contains.",
        ar: "أن تخطط طعامًا لشخص لا وجود له. فالخطط التي تدوم مبنية من وجبات تأكلها أصلًا وتستمتع بها، بعد تقليلها وإعادة موازنتها، لا من لقطة شاشة ليوم مثالي لشخص آخر. انظر بصدق إلى شكل أسبوعك، واعثر على الوجبتين أو الثلاث التي تفرح بأكلها بلا حدود، وخطط انطلاقًا منها. فمهمة المخطط هي الحساب، والحساب لا ينجح إلا بمكونات تحتويها حياتك أصلًا.",
      },
    },
    {
      q: {
        en: "Do I need a food scale to use the planner?",
        ar: "هل أحتاج ميزان طعام لاستخدام المخطط؟",
      },
      a: {
        en: "You need one for about two weeks; after that you need your hands. A basic digital scale accurate to the gram costs less than a pizza, and it is the only honest bridge between the planner's gram fields and your plate. Its real product, though, is calibration rather than dependence. After a fortnight of weighing, your palm knows what a 150 g portion of chicken looks like and your cup knows 200 g of cooked rice. Keep the scale in the drawer for spot checks and for times when precision matters, and plan ordinary weeks with the eye it trained.",
        ar: "تحتاجه نحو أسبوعين، ثم تحتاج يديك. فالميزان الرقمي البسيط الدقيق إلى الغرام أرخص من بيتزا، وهو الجسر الصادق الوحيد بين حقول الغرامات في المخطط وطبقك. غير أن فائدته الحقيقية هي المعايرة لا الاعتماد عليه. فبعد أسبوعين من الوزن تعرف كفُّك شكل حصة قدرها 150 غرامًا من الدجاج، ويعرف كوبك 200 غرام من الأرز المطبوخ. أبقِ الميزان في الدرج للفحص العرضي وللأوقات التي تهم فيها الدقة، وخطط الأسابيع العادية بالعين التي درّبتها.",
      },
    },
  ],
};
