/**
 * DIET-PLAN UNIQUE CELLS — batch 1 candidate: THE VEGETARIAN SYSTEM
 * (25/50/25) · six levels × two languages (SEO-GEO-CLOSURE-VERIFY 2026-12-28,
 * D-1/P0-A ladder batches 1-4). Shape and tone follow the batch-0 cells in
 * src/lib/diet-plan-unique-cells.ts; every integer below is taken from the
 * engine row of its own cell (work/matrix-engine.json: dayKcal · meals[].kcal
 * · item grams/kcal · targets · dayMacros) or is a generic coaching constant.
 *
 * THE HONEST HEADER LAW (owner instruction for this system): the 25/50/25
 * split table is the page's HEADER; the printed day is what real foods land
 * on. In every vegetarian cell the real-food protein lands BELOW the split's
 * target while the carbohydrates run ABOVE it (3000: target P188 / foods P166;
 * C375 / C433) — each cell prints both figures instead of pretending they
 * match. The iron / vitamin B12 sentence is the library's documented note on
 * the system (diet-plan-matrix.ts SYSTEM_GUIDANCE), echoed as such — never a
 * medical claim.
 *
 * The lead integrates these maps into diet-plan-unique-cells.ts.
 */
import type { UniqueCellContent } from "@/lib/diet-plan-unique-cells";

export const CELLS_EN: Record<string, UniqueCellContent> = {
  // ═══════════════════════════ 1200 — legume portions inside a tiny budget
  "1200/vegetarian": {
    levelGuide:
      "A vegetarian day at 1200 calories is the smallest page in this matrix, and the first thing to notice is what survived the cut: a legume on every main plate. The whole day totals 1199 kcal — 272 at breakfast, 425 at lunch, 332 at dinner, 170 as a snack — and inside that budget sit 115 g of fava beans, 145 g of lentils, 145 g of firm tofu and 60 g of chickpeas. Everything else was trimmed until the day closed; the legumes were not.",
    systemGuide:
      "Read the 25/50/25 split as a header rather than a description of this plate. Its table asks for 75 g of protein, 150 g of carbohydrates and 33 g of fat; the foods printed here actually add up to 68 g, 171 g and 29 g. That gap is what a vegetarian day looks like on a small budget: fava beans, bread, lentils, rice and oats carry most of their calories as carbohydrate, so the carbohydrate line arrives in full while the protein line lands short. Both figures are printed so you can see the aim and the result side by side.",
    numbersPara:
      "The four meals read as a sequence of legume portions. Breakfast opens at 272 kcal with 115 g of fava beans and 33 g of baladi bread; lunch is the largest plate at 425 kcal because it pairs 145 g of lentils with 115 g of rice; dinner's 332 kcal lean on 145 g of tofu and a small 60 g of chickpeas; and the 170-kcal snack — 115 g of yogurt, 15 g of oats and an 85 g apple — is the only part of the day without a legume. Each main meal also carries a 5 g pour of olive oil, worth 44 kcal, measured rather than drizzled.",
    faqs: [
      {
        q: "How does anyone stay full on a 1200-calorie vegetarian day?",
        a: "Mostly through the legumes themselves. Fava beans, lentils, chickpeas and tofu bring their carbohydrates packaged with fibre and water, so 145 g of lentils fills a plate in a way that 168 kcal of bread never would. Weigh the portions exactly as printed instead of shaving them to save calories — trimming the legumes is how this day turns hungry. And if the day is genuinely too small for you, that is a reason to revisit your calorie figure, not to empty the plate further.",
      },
      {
        q: "Why does the macro table say 75 g of protein when the day delivers 68 g?",
        a: "Because the table holds the split's target and the menu holds real food. Fava beans, lentils, rice and oats are carbohydrate-first foods; gram for gram they carry less protein than the eggs, chicken or fish that other systems in this matrix use, so the total settles at 68 g. At this budget the cheapest way to nudge it upward is to protect every printed gram of tofu and yogurt rather than to trade the snack for more fruit.",
      },
      {
        q: "Is the 170-kcal snack worth eating, or should I skip it?",
        a: "Eat it. The 115 g of Greek yogurt brings 12 g of protein — as much as the tofu at dinner — and the oats and apple make the afternoon break feel like a meal instead of a pause. Dropping it removes 170 kcal from a day that is already the smallest in the library, and the missing break usually returns late at night as a bite that was never counted.",
      },
      {
        q: "What is the hardest habit to keep at this level?",
        a: "The oil. Three meals each carry 5 g of olive oil — 44 kcal a pour — and a casual drizzle can double any one of them without changing how the plate looks. At 1199 kcal there is no slack for that drift, so spoon the oil and weigh it. When you adjust the day, the items to trim or add are the plan's flex items: the bread at breakfast, the rice at lunch, the vegetables at dinner and the yogurt at the snack.",
      },
      {
        q: "I take medication for diabetes or blood pressure — can I start this day?",
        a: "This page plans for healthy adults in general, and 1200 calories is a level to discuss with your physician before you begin, whatever you take. Bring the printed figures to that conversation — 150 g of carbohydrate in the split, 171 g in the actual day, 33 g of fat — especially with glucose-lowering or blood-pressure medication, and let the day be the subject of the review rather than a decision you have already made.",
      },
    ],
    card1Pre:
      "When you rebuild this day, lock the legume grams first: the fava, lentils, tofu and chickpeas are what carry its protein, and at 1199 kcal there is nothing to spare. The quickest way to see your own version is ",
    card1Mid:
      " — it rebuilds the vegetarian day in grams from your calorie figure and the foods you accept (AI generation needs a paid subscription — Premium and above). For gram-by-gram control at no cost, open the ",
    card1Post:
      " — it works without an account — and enter the items above (the 115 g of fava, the 145 g of lentils, each 5 g pour of oil) at your own weights, watching the day total climb to your figure.",
    card2Pre: "And if 1200 is a guess rather than a verified number, the ",
    card2Post:
      " should come first: your age, weight, height and activity, answered honestly. A smaller or less active person may land here; many who pick this level out of habit belong a step higher, and the library holds that step in this same system.",
    macrosPre:
      "The table above is the 25/50/25 header; the day you have just read is what real foods did with it. To see how another split would look at your own calories, the ",
    macrosPost: " converts it into grams you can copy.",
    closingNote:
      "Every weight here is a cooked or ready-to-eat weight: the fava beans, lentils, rice and chickpeas are weighed after cooking and the oats dry, so a raw weight will not match what the plan prints.",
  },

  // ═══════════════════════════ 1500 — the legume-and-grain pairing
  "1500/vegetarian": {
    levelGuide:
      "Most people who choose a vegetarian plan for fat loss will land somewhere close to 1500 calories, and this page shows what that day looks like when it is built from the kitchen's own legumes rather than from substitutes. The total is 1501 kcal: 363 at breakfast, 522 at lunch, 395 at dinner and 221 as a snack. Lunch leads because it sets the day's two heaviest carbohydrate portions side by side — 180 g of cooked lentils and 145 g of rice — while the 53 g of baladi bread at breakfast is a serving sized for a meal, not a garnish.",
    systemGuide:
      "Beside this plan, a 25/50/25 split reads as 94 g of protein, 188 g of carbohydrates and 42 g of fat. Weigh the foods and they land elsewhere: 84 g, 221 g and 33 g. That is the honest signature of the system. Fava beans with bread at breakfast and lentils with rice at lunch each pair a legume with a grain; dinner pairs two legumes — tofu and chickpeas — instead; and those pairings are what cover the range of essential amino acids the library describes for this system, but they arrive carbohydrate-heavy. Treat the table as the target the day was aimed at and the plan as the place it struck.",
    numbersPara:
      "The day's calories are spread with a clear leader: lunch takes 522 kcal, dinner 395, breakfast 363 and the snack 221. Inside those totals the carbohydrate foods do most of the work — 146 kcal from the bread, 209 from the lentils, 189 from the rice and 115 from the chickpeas — while the three 5 g pours of olive oil contribute 44 kcal each, and the 180 g of lentils also bring 16 g of protein, the largest single protein portion on the page.",
    faqs: [
      {
        q: "Do I need a protein powder on top of this plan?",
        a: "The page is built without one. Lentils (16 g), Greek yogurt (15 g), tofu (14 g) and fava beans (11 g) supply most of the 84 g the day delivers, and the split's 94 g is a header, not a quota the foods must meet. If you want the day nearer the header, a scoop counted in grams is one route; the food-first route is to enlarge the tofu and yogurt servings, which add the least carbohydrate for each gram of protein they bring.",
      },
      {
        q: "Why is lunch so much larger than dinner on this page?",
        a: "Lunch is where the system places its biggest legume-and-grain pairing: 180 g of lentils and 145 g of rice come to 522 kcal once the vegetables and oil join them. Dinner swaps the grain for tofu and chickpeas, which are denser per bite and lighter in calories. If your day runs the other way — an early shift and a big evening appetite — the two meals can be traded whole; keep the gram totals and the day still closes at 1501 kcal.",
      },
      {
        q: "What can I swap for the apple in the snack?",
        a: "The 110 g apple is the day's only fruit and its least structured item; replacing it with a similar piece of fruit changes the day very little. The parts worth protecting are the 145 g of yogurt and the 20 g of oats, which together carry 18 g of protein. Treat the snack as the day's flex break: the yogurt is the item the plan adjusts when it needs a few calories in one direction or the other, so that is where your own adjustment belongs too.",
      },
      {
        q: "I am hungry by mid-afternoon — what should I adjust first?",
        a: "Check the oil before the food. Each main meal carries its 5 g of oil, and a second pour at lunch and again at dinner adds calories the plan never counted while both plates still look identical to the printed ones. Weigh the pours, then look at whether the snack was actually eaten or merely skipped. If both are honest and the hunger persists for a week, the calorie figure itself deserves a second look.",
      },
      {
        q: "I am pregnant — can I follow this 1500-calorie vegetarian day?",
        a: "No page in this matrix is written for pregnancy. What you are reading is a general plan for healthy adults; pregnancy changes calorie and protein needs and deserves guidance specific to you. The useful thing to bring to your physician or midwife is the printed structure — the legume-and-grain meals, the 84 g of protein the day actually provides, the yogurt and tofu portions — so the conversation is about real foods rather than about a number on its own.",
      },
    ],
    card1Pre:
      "In rebuilding this day, keep the pairings and adjust the portions: lentils with rice and fava with bread are what make it a vegetarian day rather than a low-protein one. To generate your own version, ",
    card1Mid:
      " — enter your calorie number and the foods you eat and it returns a full day in grams (AI generation is reserved for paid subscribers — Premium and above). If you would rather move the grams yourself, the ",
    card1Post:
      " is free for every visitor: add the 180 g of lentils, the 145 g of rice, the tofu and the three oil pours at your own weights and watch the day total settle.",
    card2Pre: "Unsure whether 1501 calories is your number? Run the ",
    card2Post:
      " first — honest inputs on weight, height, age and your actual week — because the right system at the wrong calorie level is still the wrong plan; this matrix holds the vegetarian system at every level it publishes.",
    macrosPre:
      "Protein at 94 g, carbohydrates at 188 g and fat at 42 g describe the split this page was aimed at; 84 g, 221 g and 33 g describe where the food landed. To work out a different split from your own calorie number, the ",
    macrosPost: " prints the grams.",
    closingNote:
      "All weights are as served: lentils, rice and chickpeas cooked, the fava beans hot from their pot, the tofu drained and the oats dry. Weigh after cooking — raw lentils weigh far less for the same calories, so a raw weight will not match the plan's numbers.",
  },

  // ═══════════════════════════ 1800 — the evening plate takes the 10 g pour
  "1800/vegetarian": {
    levelGuide:
      "At 1800 calories a vegetarian day stops feeling rationed and starts feeling arranged. The plan on this page totals 1799 kcal — 425 at breakfast, 617 at lunch, 508 at dinner and 249 as a snack — and its distinctive move happens in the evening: dinner is the one main meal whose olive oil rises to 10 g (88 kcal), while breakfast and lunch keep their 5 g pours. The plan scales every portion of its base day to the calorie level and rounds each to the nearest 5 g; at this level that rounding lifts the dinner pour and leaves the others where they were.",
    systemGuide:
      "The split printed beside this plan — a quarter of calories from protein, half from carbohydrate, a quarter from fat — translates to 113 g, 225 g and 50 g. Weigh the foods exactly as printed and the result is 99 g of protein, 262 g of carbohydrate and 40 g of fat. Neither column is wrong; the ingredients simply are what they are. Fava beans, bread, lentils, rice, chickpeas, oats and an apple are all carbohydrate-first, and the yogurt (175 g) and the tofu (215 g) are the only two servings that bring protein without much carbohydrate attached. So the carbohydrate line overshoots its target and the protein line undershoots — here, and at every level of this system.",
    numbersPara:
      "Dinner shows the logic most clearly: 215 g of firm tofu (163 kcal and 17 g of protein), 85 g of chickpeas (139 kcal), 215 g of cooked mixed vegetables (118 kcal) and the 10 g pour of olive oil (88 kcal) come to 508 kcal — the second-largest meal of the day and the one carrying the most fat. Lunch is bigger at 617 kcal because 215 g of lentils and 175 g of rice take up real volume on the plate, yet its oil stays at 5 g.",
    faqs: [
      {
        q: "Why does dinner get 10 g of olive oil when the other meals get 5 g?",
        a: "Because the plan scales its base day to your calorie level and rounds every portion to the nearest 5 g; at 1800 calories that rounding lands the dinner pour on 10 g and leaves the breakfast and lunch pours at 5 g. It is a small difference with a visible result: dinner carries 88 kcal of oil instead of 44, which makes the tofu and vegetables easier to eat and helps the day close at 1799 kcal. Keep it at 10 g — the plate was balanced with that pour in place.",
      },
      {
        q: "Is tofu at dinner enough protein on its own?",
        a: "It is the anchor, not the whole answer. The 215 g of firm tofu brings 17 g of protein, the 85 g of chickpeas add 8 g more, and the yogurt at the snack contributes 18 g — nearly half of the day's 99 g between the three of them. What the dinner plate does not do is reach the split's 113 g on its own; that figure is the target the whole day was aimed at, and real vegetarian foods land a little under it at every level.",
      },
      {
        q: "Can I move the big lunch to after a workout?",
        a: "Yes, and at this level it makes sense to. Lunch's 617 kcal arrive mostly as carbohydrate — 215 g of lentils and 175 g of rice — which is the fuel a training session spends. Keeping the meal within a couple of hours of training is a timing choice the plan tolerates well; what it does not tolerate is eating the lunch twice, once before the session and once after.",
      },
      {
        q: "What should I watch if I have eaten vegetarian for years?",
        a: "The library's own note on this system points to two nutrients, iron and vitamin B12, as the ones worth periodic attention for long-term vegetarians, and its practical answer is a blood test at intervals rather than guesswork. This page adds nothing to that note: it prints food in grams. If your last assessment was long ago, the printed day is a reasonable thing to bring along to the appointment.",
      },
      {
        q: "I have high blood pressure — should a physician see this day before I start?",
        a: "The food on this page is ordinary, but it is a plan written for healthy adults in general, not one written around medication. What is worth raising with your physician: the 262 g of carbohydrate the foods actually provide, and the sodium that arrives with the ful medames, the bread and any table salt you add — the plan's olive oil is the only seasoning it counts. Bring the printed grams to that conversation and let the review shape the plan.",
      },
    ],
    card1Pre:
      "Rebuilding this day is mostly a matter of protecting the evening plate: the 215 g of tofu and the 10 g pour are what make dinner work at 508 kcal. From there, ",
    card1Mid:
      " generates a fresh vegetarian day in grams from your calorie figure and food preferences (the AI step is a paid subscriber feature — Premium and above); or, to keep your own hand on every gram, open the ",
    card1Post:
      " — free for visitors, no account required — and enter this day's items at your weights, starting with the tofu, chickpeas and rice.",
    card2Pre: "If 1799 calories is an estimate rather than a figure you have checked, the ",
    card2Post:
      " settles it first: age, weight, height and the activity you actually do in a week. A number that is off by a few hundred calories is the most common reason a well-built day stalls.",
    macrosPre:
      "The split's 113 g of protein, 225 g of carbohydrate and 50 g of fat sit above a day that landed on 99 g, 262 g and 40 g. To see the same split at a different calorie figure, the ",
    macrosPost: " gives you the grams.",
    closingNote:
      "Cooked weights throughout: the lentils, rice and chickpeas were weighed after cooking, the fava beans ready to eat, the tofu drained and the oats dry. Weighing raw lentils to these numbers would give you far more food energy than the plan intends.",
  },

  // ═══════════════════════════ 2000 — how the plan closes itself (bread 39 g)
  "2000/vegetarian": {
    levelGuide:
      "Two thousand calories is a maintenance figure for many moderately active adults, and the vegetarian version of it is the clearest place to watch how the plan closes itself. The day totals 1999 kcal — 427 at breakfast, 727 at lunch, 558 at dinner, 287 as a snack — and breakfast carries the tell: its olive oil rounded up to 10 g (88 kcal), so its baladi bread, the densest of the plan's flex items and the one the engine uses to absorb whatever gap remains, was trimmed to 39 g to pay for it.",
    systemGuide:
      "A quarter protein, half carbohydrate, a quarter fat: at this level the split's table shows 125 g, 250 g and 56 g. The weighed day beneath it shows 109 g, 280 g and 53 g. The pattern is the same one you will find on every vegetarian page in the matrix — the real foods overshoot on carbohydrate and fall short on protein — and the reason is visible in the item list: most of the day's foods are legumes, grains or fruit, and only the yogurt and the tofu bring protein without a large carbohydrate load beside it.",
    numbersPara:
      "Lunch is the giant of the day at 727 kcal: 240 g of lentils, 195 g of rice, 195 g of mixed vegetables and 10 g of oil. Dinner follows at 558 kcal with 240 g of tofu, 95 g of chickpeas and 240 g of vegetables, and the 287-kcal snack rests on 195 g of yogurt, 25 g of oats and a 145 g apple. Breakfast, at 427 kcal, is the smallest of the three main meals.",
    faqs: [
      {
        q: "Why is the bread at breakfast only 39 g on a 2000-calorie day?",
        a: "Because the bread is the item the engine uses to close the day. Every portion of the base day is scaled to the calorie level and rounded to 5 g; at this level the breakfast oil rounded up to 10 g, and the bread — the densest flex item, so the one that absorbs the leftover gap fastest — was cut back to 39 g to keep the total at 1999 kcal. If you want more bread at breakfast, take it from the rice at lunch rather than adding it on top.",
      },
      {
        q: "Is 280 g of carbohydrate a day too much for a vegetarian plan?",
        a: "It is more than the split's 250 g, and it is what the printed foods add up to. The carbohydrate arrives as lentils, rice, bread, fava beans, chickpeas, oats and an apple — foods that bring fibre and protein alongside — rather than as sugar. If you want the day nearer the 250 g header, the lever is the rice and bread; the legumes are worth keeping for the protein they carry.",
      },
      {
        q: "Which meal should sit closest to my training?",
        a: "Lunch. Its 727 kcal and its two carbohydrate portions — 240 g of lentils and 195 g of rice — are the largest fuel reserve in the day, and the 22 g of protein in the lentils give the meal some staying power. If you train in the evening instead, lunch and dinner can be swapped whole; the totals do not change, only the clock.",
      },
      {
        q: "Do I need to soak or cook anything specially for this plan?",
        a: "Only what you would do anyway. The lentils and chickpeas are listed cooked, so boil them plain and weigh them after; the fava beans are the same dish as a ful medames breakfast, measured before the oil goes on. The tofu is firm and needs nothing more than draining and a hot pan. Nothing on the page depends on a special product.",
      },
      {
        q: "I have type 2 diabetes — does this day need medical review?",
        a: "Yes, a brief review is sensible, and this page offers general planning for a healthy adult, not a prescription. The figures to bring: 280 g of carbohydrate and 53 g of fat in the day as eaten, plus the fact that the plan counts no salt — the bread, the ful medames and the table are where sodium will be decided. Let the review decide whether this level and this system are the right ones for you.",
      },
    ],
    card1Pre:
      "The two figures that hold this page together are the 1999-kcal total and the 109 g of protein the foods actually provide; keep those in view and rearrange the rest. To regenerate it around your own number, ",
    card1Mid:
      " builds a fresh vegetarian day in grams from your calorie level, your system and the foods you eat (generating with AI is a paid feature — Premium and above). For a version you control gram by gram, open the ",
    card1Post:
      " — it works for visitors without an account — and enter the lentils, rice, tofu and oils above at your own weights until the running total matches your figure.",
    card2Pre: "And when 2000 is only an assumption, the ",
    card2Post:
      " comes before the first gram: honest age, weight, height and weekly activity. If it sends you to a neighbouring level, this system is printed there as well.",
    macrosPre:
      "Above this paragraph the split reads 125 g of protein, 250 g of carbohydrate and 56 g of fat; the day you have just read landed on 109 g, 280 g and 53 g. To hold the same proportions at another calorie level, the ",
    macrosPost: " works them out in copyable grams.",
    closingNote:
      "The weights are for food as it reaches the plate: lentils, rice and chickpeas cooked and drained, fava beans ready to eat, tofu drained, oats dry, the apple whole. Weighing these foods raw will not reproduce the plan.",
  },

  // ═══════════════════════════ 2500 — lunch as the engine room (880 kcal)
  "2500/vegetarian": {
    levelGuide:
      "Twenty-five hundred calories is active-adult territory, and a vegetarian day here has to earn its size honestly. The plan totals exactly 2500 kcal — 589 at breakfast, 880 at lunch, 678 at dinner, 353 as a snack — and lunch is its engine room: 300 g of cooked lentils and 240 g of rice, the largest legume-and-grain pairing in the system. This is also the level where the split's protein target, 156 g, sits visibly above what the foods deliver, 138 g, and the page says so rather than hiding it.",
    systemGuide:
      "Set against the day, 25/50/25 means 625 kcal from protein, 1250 from carbohydrate and 625 from fat — 156 g, 313 g and 69 g in the table. The weighed foods deliver 138 g of protein, 362 g of carbohydrate and 57 g of fat. The protein shortfall is the price of building the day from lentils, rice, fava beans and bread, which carry far more carbohydrate than protein by weight; the carbohydrate surplus is the same fact seen from the other side. Neither is a flaw in the arithmetic. Both are the plan being honest about its ingredients.",
    numbersPara:
      "Lunch carries 880 of the day's 2500 kcal on its own: the lentils bring 348 kcal and 27 g of protein, the rice 312 kcal, the mixed vegetables 132 kcal and the 10 g pour of olive oil 88 kcal. Breakfast follows the same shape at a smaller scale — 240 g of fava beans with 78 g of bread — and dinner, at 678 kcal, places 300 g of firm tofu with 24 g of protein beside 120 g of chickpeas.",
    faqs: [
      {
        q: "Can I train hard on a day built this way?",
        a: "The fuel is there: 362 g of carbohydrate from lentils, rice, bread, oats, an apple and the fava beans at breakfast is a generous reservoir for a working muscle, and placing the 880-kcal lunch within a few hours of the session puts the largest part of it where it is spent. The protein, 138 g, is lower than the split's 156 g; if your training block is a heavy one, that gap is the first thing to discuss with whoever coaches you, and the tofu and yogurt servings are the natural place to add.",
      },
      {
        q: "Why is the protein target 156 g when the plan delivers 138 g?",
        a: "The target is arithmetic — a quarter of 2500 calories divided by four calories per gram — and the menu is food. Lentils, fava beans and chickpeas carry somewhere between a third and a half as much protein as carbohydrate by weight, and rice and bread carry far less still; no reasonable portion of them reaches 156 g without pushing the day far past its calories. The plan chose to stay inside the calorie budget and print the shortfall. If you want the two figures closer, the yogurt (240 g) and tofu (300 g) are the servings to enlarge first.",
      },
      {
        q: "Is an 880-kcal lunch too much food to get through?",
        a: "It is a full plate — 300 g of lentils and 240 g of cooked rice is a serious bowl — and at this level that is the point: the day is sized for someone whose appetite matches their output. If the bowl beats you, eat the lentils and rice first and leave the vegetables and oil for last; or split the meal, taking the rice before training and the rest after. What you should not do is thin the meal down and then top the day up with something less counted.",
      },
      {
        q: "What are the best swaps inside this day?",
        a: "Keep the role and change the food. The rice at lunch can become another cooked grain at the same weight; the bread at breakfast can become another bread, weighed the same; the mixed vegetables at dinner can be any vegetable mix, since they are the meal's flex item and low enough in calories to absorb small adjustments. The tofu and yogurt are harder to replace at these gram weights without changing the day's protein, so treat them as fixed.",
      },
      {
        q: "I take blood-pressure medication — is this day safe to start?",
        a: "A day of ordinary food is not something to fear, but this page is written for healthy adults in general and you are on regular medication, so a short review comes first. The figures to bring: 362 g of carbohydrate on the plate, and the fact that the plan's only counted seasoning is olive oil — the sodium in the ful medames, the bread and the salt shaker is yours to measure. Let your physician see the printed day before you commit to it.",
      },
    ],
    card1Pre:
      "At this size the day has one job: deliver 2500 kcal without letting the protein fall further than it already has. Hold the tofu, yogurt and lentils at their printed weights and work around them. To see the result as a full day, ",
    card1Mid:
      " — enter your calorie level and the foods you keep in your kitchen and it returns every meal in grams (AI generation requires a paid plan — Premium and above). Meanwhile the ",
    card1Post:
      " — free for every visitor, no account — lets you type this day's items (the 300 g of lentils, the 240 g of rice, each measured pour of oil) at your own grams and watch the totals build.",
    card2Pre: "Before you commit to a day this size, check that the number is yours: the ",
    card2Post:
      " takes your age, weight, height and real weekly activity and returns a figure you can trust more than a habit.",
    macrosPre:
      "Protein 156 g, carbohydrate 313 g, fat 69 g: that is the header, and the day beneath it landed on 138 g, 362 g and 57 g. To see the same proportions at a different calorie level, the ",
    macrosPost: " does the arithmetic.",
    closingNote:
      "Lentils, rice and chickpeas are weighed cooked; fava beans as served; tofu drained; and the oats dry. The three main meals each carry a 10 g pour of olive oil, so an unmeasured drizzle at all of them can move the day by a noticeable margin — the scale, not the eye, closes this plan.",
  },

  // ═══════════════════════════ 3000 — carbohydrate volume (lentils, rice, tofu)
  "3000/vegetarian": {
    levelGuide:
      "Three thousand vegetarian calories is a volume problem before it is a nutrition problem. The day on this page totals 2999 kcal — 694 at breakfast, 1043 at lunch, 843 at dinner and 419 as a snack — and it reaches that total with carbohydrate food: 360 g of lentils and 290 g of rice at lunch, 360 g of tofu and 360 g of mixed vegetables at dinner, 290 g of fava beans with 95 g of bread to open the morning. Anyone who has eaten a 1043-kcal lunch of legumes knows the day has to be paced, not rushed.",
    systemGuide:
      "The 25/50/25 header at this level reads 188 g of protein, 375 g of carbohydrate and 83 g of fat — 750, 1500 and 750 kcal. The weighed day lands on 166 g, 433 g and 66 g. Nowhere in the matrix is the gap between header and plate wider than here, and the direction is the same as on every vegetarian page: the legumes, grains and fruit overshoot the carbohydrate line and leave the protein line short. That is the cost of reaching 3000 kcal with these foods, and it is printed so you can decide what to do about it.",
    numbersPara:
      "Lunch is the largest meal any page in this matrix prints: 1043 kcal, built from 360 g of lentils (418 kcal), 290 g of rice (377 kcal), 290 g of mixed vegetables (160 kcal) and a 10 g pour of olive oil. Dinner follows at 843 kcal, and it is the one meal where the oil rises to 15 g (133 kcal). Breakfast takes 694 kcal to place 290 g of fava beans and 95 g of bread in front of you, and the 419-kcal snack — 290 g of yogurt, 35 g of oats and a 215 g apple — is a meal in its own right.",
    faqs: [
      {
        q: "How do I physically eat 360 g of lentils plus 290 g of rice at one sitting?",
        a: "Most people cannot, and do not need to. The 1043-kcal lunch is printed as one meal for simplicity, not as a rule about timing; split it into two sittings a couple of hours apart and the day is unchanged. The same applies to dinner's 360 g of tofu and 360 g of vegetables. What matters is that the food is eaten, not that it is eaten quickly.",
      },
      {
        q: "Why does the day carry 433 g of carbohydrate when the target is 375 g?",
        a: "Because the foods that fill a 3000-calorie vegetarian day are carbohydrate foods. Lentils, rice, fava beans and bread carry most of their weight as starch, and reaching 2999 kcal with them lands the carbohydrate at 433 g. The alternative — replacing some of them with fat — would push the fat line above its 83 g header instead. The plan keeps the familiar foods and prints the overshoot.",
      },
      {
        q: "Should I add a protein supplement to close the gap to 188 g?",
        a: "That is one legitimate choice at this level, and the page leaves it to you. The foods provide 166 g; the header asks for 188 g. A supplement counted in grams can bridge that distance without adding much volume to a day that is already large. If you would rather stay with food, the 290 g of yogurt and the 360 g of tofu are the two servings with the most protein for the least carbohydrate, and both scale upward without changing the character of the day.",
      },
      {
        q: "Will the fibre in this day cause digestive trouble?",
        a: "A day with this much legume food — lentils, fava beans and chickpeas at three separate meals — is a lot of fibre for anyone whose gut is not used to it, and the honest advice is to arrive here gradually: keep the gram weights but let your body meet them over a week or two rather than in one day. Persistent discomfort is a reason to speak to a physician, not to push through.",
      },
      {
        q: "I am on medication for a chronic condition — is a day this size safe?",
        a: "The size of the day is not itself a medical question, but its content can be. This page plans in general terms for healthy adults, and a day carrying 433 g of carbohydrate is one your physician should see before you commit to it, particularly with diabetes or any condition managed through diet. Bring the printed gram table to the appointment; the plan is a document to discuss, not a decision already taken.",
      },
    ],
    card1Pre:
      "A day of 2999 kcal is a commitment, and the part worth protecting is the protein: 166 g from food is already below the header's 188 g. Keep the tofu, yogurt and lentils where they are and adjust around them with ",
    card1Mid:
      " — it rebuilds a vegetarian day at your calorie level in grams, with the foods you allow (AI generation is reserved for paid subscribers — Premium and above). To enter this day by hand, open the ",
    card1Post:
      " — it works without an account — and add the items above (the 360 g of lentils, the 290 g of rice, the 15 g pour at dinner) at your own grams until the total reads your number.",
    card2Pre: "And if 3000 is an ambition rather than a measured figure, let the ",
    card2Post:
      " settle it — honest age, weight, height and the activity you truly do — before you start eating for a number you have not verified.",
    macrosPre:
      "The header above shows 188 g of protein, 375 g of carbohydrate and 83 g of fat; the day beneath it delivered 166 g, 433 g and 66 g. To see how the proportions shift at a different calorie level, the ",
    macrosPost: " gives you the figures in grams.",
    closingNote:
      "Cooked and drained is how the lentils, rice and chickpeas were weighed; the fava beans are counted as served, the tofu drained and the oats dry. At portion sizes like these a 5 g rounding is small; the 15 g pour at dinner is the one measurement worth doing carefully.",
  },
};

export const CELLS_AR: Record<string, UniqueCellContent> = {
  // ═══════════════════════════ 1200 — حصص البقوليات في ميزانية ضيقة
  "1200/vegetarian": {
    levelGuide:
      "اليوم النباتي على 1200 سعرة هو أصغر صفحات هذه المصفوفة، وأول ما يلفت فيها ليس ما حُذف بل ما بقي: بقولية في كل طبق رئيسي. يبلغ مجموع اليوم 1199 سعرة — 272 فطورًا و425 غداءً و332 عشاءً و170 وجبة خفيفة — وضمن هذا الرقم الضيق تجد 115 جم من الفول المدمس و145 جم من العدس و145 جم من التوفو المتماسك و60 جم من الحمص. جُزّ كل شيء آخر حتى أُغلق اليوم؛ أما البقوليات فلم تُمس.",
    systemGuide:
      "اقرأ توزيع 25/50/25 بوصفه ترويسة لا وصفًا لهذا الطبق. فجدول الخطة يطلب 75 جم بروتين و150 جم كربوهيدرات و33 جم دهون، أما الأطعمة المطبوعة هنا فمجموعها الفعلي 68 جم و171 جم و29 جم على الترتيب. وهذا الفارق هو صورة اليوم النباتي حين تكون الميزانية صغيرة: الفول والخبز والعدس والأرز والشوفان تحمل معظم سعراتها في صورة كربوهيدرات، فيصل خط الكربوهيدرات كاملًا ويقصر خط البروتين. وطُبع الرقمان كلاهما لترى الهدف والنتيجة جنبًا إلى جنب.",
    numbersPara:
      "تُقرأ الوجبات الأربع كسلسلة من حصص البقوليات: يفتح الفطور اليوم بـ272 سعرة فيها 115 جم فول مدمس و33 جم خبز بلدي؛ والغداء أكبر طبق بـ425 سعرة لأنه يجمع 145 جم عدس مطبوخ مع 115 جم أرز؛ والعشاء بـ332 سعرة يستند إلى 145 جم توفو وحصة صغيرة من الحمص قدرها 60 جم؛ والوجبة الخفيفة (170 سعرة) المكوّنة من 115 جم زبادي و15 جم شوفان وتفاحة وزنها 85 جم هي الموضع الوحيد في اليوم بلا بقوليات. وتحمل كل وجبة رئيسية مقدارًا من زيت الزيتون قدره 5 جم يساوي 44 سعرة، موزونًا لا مصبوبًا جزافًا.",
    faqs: [
      {
        q: "هل يمكنني الاستغناء عن الفول المدمس في الفطور؟",
        a: "يمكن، بشرط أن يحل محله طعام يقوم بدوره: بقولية مطبوخة أخرى بوزن مقارب تحمل كربوهيدراتها مع بروتينها، لا مزيدًا من الخبز وحده. فالفول (115 جم و126 سعرة و9 جم بروتين) هو ما يجعل الفطور وجبة بقولية لا خبزًا بزيت، ويوم صغير كهذا لا يحتمل أن يفقد هذا الدور. زِن البديل بعد الطبخ بالوزن نفسه وأعد حساب الوجبة.",
      },
      {
        q: "لماذا يقود الغداء يومًا صغيرًا إلى هذا الحد؟",
        a: "لأن أكبر حصص البروتين النباتي تحتاج حجمًا. فالغداء (425 سعرة) يضع 145 جم عدس مع 115 جم أرز، وهما حصتان لا تُصغَّران كثيرًا دون أن يفقد اليوم بروتينه ووقوده، لأن العدس أغنى صنف في الصفحة بالبروتين (13 جم). أما الفطور (272 سعرة) فيكفيه الفول والخبز، والعشاء (332 سعرة) يقوم على التوفو. فإن أردت وجبات متقاربة الحجم فاقسم الغداء على جلستين، لكن لا تلغِه، فهو عمود اليوم.",
      },
      {
        q: "جدول الماكروز يطلب 75 جم بروتينًا واليوم يعطي 68 جم — فهل الخطة ناقصة؟",
        a: "لا، لكنها صادقة. فالترويسة هدف حسابي والقائمة طعام حقيقي؛ والفول والعدس والأرز والشوفان أطعمة تقودها الكربوهيدرات فتحمل بروتينًا أقل مما يحمله البيض أو الدجاج في أنظمة أخرى من المصفوفة. وعند 1199 سعرة يكون أيسر طريق لرفع الرقم قليلًا هو حفظ كل غرام مطبوع من التوفو والزبادي (12 جم بروتين لكل منهما) بدل استبدال الوجبة الخفيفة بمزيد من الفاكهة.",
      },
      {
        q: "ما الذي يُفسد هذا اليوم أسرع من غيره؟",
        a: "الزيت. يحمل كل طبق رئيسي 5 جم زيت زيتون أي 44 سعرة، والصبة غير المحسوبة قد تضاعف أيًّا منها دون أن يتغير شكل الطبق. وعند 1199 سعرة لا مجال لهذا الانحراف، فخذ الزيت بملعقة وزِنه. وحين تعدّل اليوم فالأصناف التي تزيد بها أو تنقص هي أصناف المرونة: الخبز في الفطور، والأرز في الغداء، والخضار في العشاء، والزبادي في الوجبة الخفيفة.",
      },
      {
        q: "أتناول دواءً للسكري أو لضغط الدم — هل أبدأ هذا اليوم مباشرة؟",
        a: "هذه الصفحة تخطيط للبالغين الأصحاء على وجه العموم، ومستوى 1200 سعرة يُناقش مع الطبيب قبل البدء به أياً كان دواؤك. احمل إلى تلك الجلسة الأرقام المطبوعة — 150 جم كربوهيدرات في الترويسة، و171 جم في اليوم الفعلي، و33 جم دهون — خصوصًا مع أدوية تخفض السكر أو ضغط الدم، واجعل اليوم موضوع المراجعة لا قرارًا اتُّخذ سلفًا.",
      },
    ],
    card1Pre:
      "حين تعيد بناء هذا اليوم فثبّت أولًا غرامات البقوليات: الفول والعدس والتوفو والحمص هي ما يحمل بروتينه، وعند 1199 سعرة لا يوجد ما يُبذر. ولرؤية نسختك ",
    card1Mid:
      " — يعيد بناء اليوم النباتي بالغرامات من رقم سعراتك والأطعمة التي تقبلها (التوليد بالذكاء الاصطناعي ميزة للمشتركين المدفوعين — بريميوم وأعلى). وللتحكم في كل غرام مع بقاء الأداة مجانية افتح ",
    card1Post:
      " — يعمل بلا حساب — وأدخل الأصناف أعلاه (115 جم فول، و145 جم عدس، وكل صبة زيت قدرها 5 جم) بأوزانك أنت، وراقب إجمالي اليوم يرتفع إلى رقمك.",
    card2Pre: "وإن كان 1200 تخمينًا لا رقمًا تحققت منه ف",
    card2Post:
      " تأتي أولًا: عمر ووزن وطول ونشاط صادقون. فقد يهبط هنا من بنيته أصغر أو نشاطه أقل؛ وكثيرون يختارون هذا المستوى من العادة وموضعهم درجة أعلى، والمكتبة تضم تلك الدرجة في النظام نفسه.",
    macrosPre:
      "الجدول أعلاه هو ترويسة 25/50/25؛ واليوم الذي قرأته للتو هو ما فعله الطعام الحقيقي بها. ولمعرفة كيف يبدو توزيع آخر عند سعراتك أنت ف",
    macrosPost: " يحوّله إلى غرامات يمكنك نسخها.",
    closingNote:
      "كل وزن هنا وزن طعام مطبوخ أو جاهز للأكل: الفول والعدس والأرز والحمص تُوزن بعد الطبخ والشوفان جافًا، ولهذا لن يطابق الوزن النيء ما تطبعه الخطة.",
  },

  // ═══════════════════════════ 1500 — اقتران البقول بالحبة
  "1500/vegetarian": {
    levelGuide:
      "معظم من يختار نظامًا نباتيًا لإنقاص الدهون يجد نفسه قريبًا من 1500 سعرة، وتُظهر هذه الصفحة شكل ذلك اليوم حين يُبنى من بقوليات المطبخ نفسه لا من البدائل. المجموع 1501 سعرة: 363 فطورًا و522 غداءً و395 عشاءً و221 وجبة خفيفة. والغداء هو المتقدم لأنه يضع أكبر حصتين من الكربوهيدرات في وجبة واحدة — 180 جم عدس مطبوخ و145 جم أرز — بينما خبز الفطور (53 جم) حصة وجبة لا إضافة شكلية.",
    systemGuide:
      "بجانب هذه الخطة يُقرأ توزيع 25/50/25 على أنه 94 جم بروتين و188 جم كربوهيدرات و42 جم دهون. زِن الأطعمة تجدها تحط مكانًا آخر: 84 جم و221 جم و33 جم. وهذه هي البصمة الصادقة للنظام: الفول مع الخبز فطورًا والعدس مع الأرز غداءً يقرن كل منهما بقولية بحبة، والعشاء يقرن بقوليتين — التوفو والحمص — بدلًا من الحبة، وهذه القرائن هي ما يغطي مدى الأحماض الأمينية الأساسية كما تصفه المكتبة لهذا النظام، لكنها تصل مثقلة بالكربوهيدرات. فاعتبر الجدول الهدف الذي صوب إليه اليوم، والخطة الموضع الذي أصابه.",
    numbersPara:
      "تتوزع سعرات اليوم بقيادة واضحة: الغداء يأخذ 522 سعرة، والعشاء 395، والفطور 363، والوجبة الخفيفة 221. وداخل هذه الإجماليات يقوم طعام الكربوهيدرات بمعظم العمل — 146 سعرة من الخبز، و209 من العدس، و189 من الأرز، و115 من الحمص — بينما تضيف ثلاث صبّات زيت زيتون قدر كل منها 5 جم نحو 44 سعرة لكل وجبة، ويحمل العدس (180 جم) 16 جم بروتين، وهي أغنى حصة بروتين منفردة في الصفحة.",
    faqs: [
      {
        q: "كيف أوزّع وجبات هذا اليوم على يوم عمل؟",
        a: "على إيقاع الثلاث الكبيرات: الفطور (363 سعرة) قبل الخروج، والغداء (522 سعرة) في منتصف النهار حيث يكون الجوع في أشده، والعشاء (395 سعرة) عند العودة. والوجبة الخفيفة (221 سعرة) هي المرونة: خذها في منتصف العصر إن كان عشاؤك متأخرًا، أو بعده إن كان مبكرًا. ما لا يتغير هو الإجمالي: 1501 سعرة في كلتا الحالتين.",
      },
      {
        q: "هل التفاحة في الوجبة الخفيفة ضرورية؟",
        a: "التفاحة (110 جم و57 سعرة) هي فاكهة اليوم الوحيدة، واستبدالها بقطعة فاكهة مماثلة الوزن يغيّر اليوم قليلًا جدًا. أما ما يستحق الحماية فهو 145 جم زبادي و20 جم شوفان، وهما يحملان معًا 18 جم بروتين. والزبادي تحديدًا هو صنف المرونة في الوجبة، أي الصنف الذي تعدّل به الخطة بضع سعرات في اتجاه أو آخر، فهنالك يكون تعديلك أنت أيضًا.",
      },
      {
        q: "لماذا لا يصل البروتين إلى الترويسة (94 جم)؟",
        a: "لأن الترويسة حساب والقائمة طعام. فالبقوليات والحبوب تحمل بروتينًا أقل من كربوهيدراتها وزنًا، فيستقر مجموع اليوم عند 84 جم. وإن أردت الرقمين أقرب فالطريق بالطعام أولًا: كبّر حصتي التوفو (180 جم) والزبادي (145 جم) فهما تضيفان أقل كربوهيدرات مقابل كل غرام بروتين، وإن اخترت مسحوق بروتين فاحسبه بالغرامات داخل اليوم لا فوقه.",
      },
      {
        q: "هل أستبدل الزبادي الخالي من الدسم بنوع كامل الدسم؟",
        a: "يمكن، لكن عليك أن تعيد حساب الوجبة. فالخطة تحتسب الزبادي خالي الدسم (145 جم و86 سعرة)، والنوع الكامل الدسم يحمل دهنًا أكثر في الوزن نفسه، وستتحول الوجبة الخفيفة من 221 سعرة إلى رقم أكبر. وعند 1501 سعرة يوجد متسع لذلك إن كان طعمك يفضله، بشرط أن تُحسب الزيادة: زِن النوع الذي تختار واقرأ على ملصقه سعراته ودهونه، ثم عدّل أرز الغداء ليعود اليوم إلى مكانه.",
      },
      {
        q: "أنا حامل — هل أتبع هذا اليوم النباتي (1500 سعرة)؟",
        a: "لا صفحة في هذه المصفوفة كُتبت للحمل. ما تقرئينه خطة عامة للبالغين الأصحاء؛ والحمل يغيّر احتياج السعرات والبروتين ويستحق إرشادًا خاصًا بك. وأنفع ما تحملينه إلى طبيبك أو قابلة التوليد هو البنية المطبوعة — وجبات البقول مع الحبة، و84 جم بروتين التي يوفرها اليوم فعلًا، وحصتا الزبادي والتوفو — ليكون الحديث عن طعام حقيقي لا عن رقم مجرد.",
      },
    ],
    card1Pre:
      "حين تعيد بناء هذا اليوم احفظ القرائن وعدّل الحصص: العدس مع الأرز والفول مع الخبز هما ما يجعلانه يومًا نباتيًا لا يومًا قليل البروتين. وإن أردت نسخة خاصة بك ف",
    card1Mid:
      " — أدخل رقم سعراتك والأطعمة التي تأكلها فتعود إليك بخطة يوم كاملة بالغرامات (التوليد بالذكاء الاصطناعي يتطلب اشتراكًا مدفوعًا — بريميوم وما فوقها). وإن أحببت أن تحرك الغرامات بيدك فاستعمل ",
    card1Post:
      " — مجانيًا لكل زائر — وأضف 180 جم عدس و145 جم أرز والتوفو وصبّات الزيت الثلاث بأوزانك وراقب إجمالي اليوم يستقر.",
    card2Pre: "لست متأكدًا أن 1501 سعرة رقمك؟ ابدأ من ",
    card2Post:
      " — مدخلات صادقة عن الوزن والطول والعمر وأسبوعك الفعلي — لأن النظام الصحيح عند مستوى السعرات الخطأ يبقى خطة خاطئة؛ وهذه المصفوفة تطبع النظام النباتي عند كل مستوى تنشره.",
    macrosPre:
      "بروتين 94 جم وكربوهيدرات 188 جم ودهون 42 جم تصف التوزيع الذي صوب إليه هذا اليوم؛ و84 جم و221 جم و33 جم تصف الموضع الذي حط عليه الطعام. وإن أردت توزيعًا آخر عند سعراتك ف",
    macrosPost: " يطبع الغرامات.",
    closingNote:
      "كل الأوزان كما يُقدَّم الطعام: العدس والأرز والحمص مطبوخة، والفول ساخن من قدره، والتوفو مصفًى، والشوفان جاف. زِن بعد الطبخ — فالعدس النيء يزن أقل بكثير في السعرات نفسها، ولن يطابق وزنه النيء أرقام الخطة.",
  },

  // ═══════════════════════════ 1800 — طبق المساء يأخذ صبة الـ10 جم
  "1800/vegetarian": {
    levelGuide:
      "عند 1800 سعرة يتوقف اليوم النباتي عن أن يكون مقادير مقتصدة ويصبح ترتيبًا مدروسًا. تبلغ خطة هذه الصفحة 1799 سعرة — 425 فطورًا و617 غداءً و508 عشاءً و249 وجبة خفيفة — وحركتها المميزة تقع مساءً: العشاء هو الطبق الرئيسي الوحيد الذي يصعد فيه زيت الزيتون إلى 10 جم (88 سعرة)، بينما يبقى الفطور والغداء على صبة الـ5 جم. والخطة تكبّر حصص يومها الأساسي إلى مستوى السعرات وتقرّبها إلى أقرب 5 جم، وهذا التقريب هو ما رفع صبة العشاء وأبقى غيرها.",
    systemGuide:
      "التوزيع المطبوع بجانب هذه الخطة — ربع السعرات بروتينًا ونصفها كربوهيدرات وربعها دهونًا — يساوي 113 جم و225 جم و50 جم. زِن الأطعمة كما طُبعت تمامًا تحصل على 99 جم بروتين و262 جم كربوهيدرات و40 جم دهون. لا يخطئ أي العمودين؛ فالمكونات هي هي. الفول والخبز والعدس والأرز والحمص والشوفان والتفاحة كلها أطعمة تقودها الكربوهيدرات، والزبادي (175 جم) والتوفو (215 جم) هما الحصتان الوحيدتان التي تجلبان بروتينًا بلا كربوهيدرات كثيرة معه. فيتجاوز خط الكربوهيدرات هدفه ويقصر خط البروتين — هنا وعند كل مستوى من هذا النظام.",
    numbersPara:
      "يُظهر العشاء المنطق في أوضح صوره: 215 جم توفو متماسك (163 سعرة و17 جم بروتين) مع 85 جم حمص (139 سعرة) و215 جم خضار مشكلة مطبوخة (118 سعرة) وصبة زيت زيتون 10 جم (88 سعرة) تبلغ 508 سعرة — ثاني أكبر وجبة في اليوم وأكثرها دهنًا. والغداء أكبر منها بـ617 سعرة لأن 215 جم عدس و175 جم أرز يشغلان حجمًا حقيقيًا في الطبق، ومع ذلك تبقى صبة زيته 5 جم.",
    faqs: [
      {
        q: "لماذا يأخذ العشاء 10 جم زيت زيتون بينما تأخذ الوجبات الأخرى 5 جم؟",
        a: "لأن الخطة تكبّر يومها الأساسي إلى مستوى سعراتك وتقرّب كل حصة إلى أقرب 5 جم؛ وعند 1800 سعرة يُوقع هذا التقريب صبة العشاء على 10 جم ويترك صبتي الفطور والغداء على 5 جم. وهو فرق صغير ذو نتيجة مرئية: يحمل العشاء 88 سعرة من الزيت بدل 44، وهذا يجعل التوفو والخضار أيسر أكلًا ويساعد اليوم على الإغلاق عند 1799 سعرة. فأبقه على 10 جم، فالطبق وُازن وتلك الصبة في مكانها.",
      },
      {
        q: "التوفو طعام جديد عليّ — كيف أقدمه في هذا العشاء؟",
        a: "أبسط ما يكون: صفّي 215 جم من التوفو المتماسك، قطّعها، واقلبها في مقلاة ساخنة مع صبة الزيت الـ10 جم المخصصة للوجبة، ثم أضف الخضار المشكلة (215 جم) والحمص (85 جم). والتوفو نفسه خفيف النكهة فيأخذ ما حوله من توابل، لكن احسب أي صلصة تضيفها فوق اليوم لا داخله. والخطة لا تطلب منتجًا خاصًا؛ فتوفو متماسك من أي محل يفي بالدور.",
      },
      {
        q: "هل هذا اليوم للتثبيت أم للخسارة؟",
        a: "هذا يتحدد برقمك أنت لا بالصفحة. فمن كانت سعرات حفظه أقل من 1800 وجد فيه عجزًا هادئًا، ومن كانت مساوية لها وجد فيه تثبيتًا. والخطة تتيح لك بنية اليوم بالغرامات: 617 سعرة غداءً و508 عشاءً و99 جم بروتين، واتجاه وزنك الأسبوعي هو الذي يخبرك في أي الفريقين أنت. وإن لم يتحرك المتوسط أسبوعين مع التزام صادق فراجع الرقم لا البنية.",
      },
      {
        q: "ما الذي أراقبه إن كنت نباتيًا منذ سنين؟",
        a: "ملاحظة المكتبة عن هذا النظام تشير إلى عنصرين يستحقان انتباهًا دوريًا من يداوم على النباتية: الحديد وفيتامين ب12، وجوابها العملي تحليل دم على فترات لا التخمين. ولا تضيف هذه الصفحة شيئًا إلى تلك الملاحظة؛ فهي تطبع طعامًا بالغرامات. فإن كان آخر تقييم لك بعيدًا فاليوم المطبوع شيء معقول أن تحمله معك إلى الموعد.",
      },
      {
        q: "عندي ضغط دم مرتفع — هل أراجع هذا اليوم مع الطبيب قبل البدء؟",
        a: "اليوم نفسه طعام عادي، لكنه خطة كُتبت لمن هم أصحاء من البالغين، لا حول دواء. وما يستحق أن تطرحه على طبيبك: الـ262 جم كربوهيدرات التي يوفرها الطعام فعلًا، والصوديوم الذي يأتي مع الفول المدمس والخبز وأي ملح مائدة تضيفه — فزيت الزيتون في الخطة هو الإضافة الوحيدة التي تُحسب. احمل الغرامات المطبوعة إلى ذلك الحوار ودَع المراجعة هي التي تشكّل الخطة.",
      },
    ],
    card1Pre:
      "إعادة بناء هذا اليوم مسألة حماية طبق المساء قبل كل شيء: 215 جم توفو وصبة الـ10 جم هما ما يجعل العشاء يعمل عند 508 سعرة. ومن هنا ",
    card1Mid:
      " ينتج يومًا نباتيًا جديدًا بالغرامات من رقم سعراتك وتفضيلاتك في الطعام (خطوة الذكاء الاصطناعي تحتاج اشتراكًا مدفوعًا — بريميوم فأعلى)؛ أو، وليبقى كل غرام في يدك، افتح ",
    card1Post:
      " — مجانًا للزوار من غير حساب — واكتب أصناف هذا اليوم بأوزانك بدءًا من التوفو والحمص والأرز.",
    card2Pre: "إن كان رقم 1799 سعرة تقديرًا لا رقمًا تحققت منه ف",
    card2Post:
      " تحسمه أولًا: العمر والوزن والطول والنشاط الذي تبذله فعلًا في الأسبوع. والرقم الذي يخطئ ببضع مئات من السعرات هو أشيع سبب لتوقف يوم بُني جيدًا.",
    macrosPre:
      "هدف التوزيع 113 جم بروتين و225 جم كربوهيدرات و50 جم دهون يعلو يومًا حط على 99 جم و262 جم و40 جم. وإن أردت التوزيع نفسه عند رقم سعرات آخر ف",
    macrosPost: " يعطيك الغرامات.",
    closingNote:
      "الأوزان مطبوخة كلها: وزن العدس والأرز والحمص بعد الطبخ، والفول جاهزًا للأكل، والتوفو مصفًى، والشوفان جاف. ومن يزن عدسًا نيئًا على هذه الأرقام سيحصل من الطاقة على أكثر مما تقصده الخطة بكثير.",
  },

  // ═══════════════════════════ 2000 — كيف تغلق الخطة نفسها (الخبز 39 جم)
  "2000/vegetarian": {
    levelGuide:
      "الـ2000 سعرة رقم تثبيت لكثير من البالغين متوسطي النشاط، والنسخة النباتية منه أوضح موضع ترى فيه كيف تُغلق الخطة نفسها. يبلغ مجموع اليوم 1999 سعرة — 427 فطورًا و727 غداءً و558 عشاءً و287 وجبة خفيفة — ويحمل الفطور الدليل: قُرّب زيت زيتونه إلى 10 جم (88 سعرة)، فخُفض خبزه البلدي إلى 39 جم ليدفع الثمن. والخبز هو أكثف أصناف المرونة في الخطة، ولذلك هو الصنف الذي يمتص أي فارق متبقٍّ في اليوم.",
    systemGuide:
      "ربع بروتين ونصف كربوهيدرات وربع دهون: عند هذا المستوى يُظهر جدول التوزيع 125 جم و250 جم و56 جم. أما اليوم الموزون تحته فيُظهر 109 جم و280 جم و53 جم. والنمط هو نفسه في كل صفحة نباتية من المصفوفة — الطعام الحقيقي يتجاوز في الكربوهيدرات ويقصر في البروتين — وسببه ظاهر في قائمة الأصناف: معظم أطعمة اليوم بقوليات أو حبوب أو فاكهة، ولا يجلب البروتين بلا حمولة كربوهيدرات كبيرة معه إلا الزبادي والتوفو.",
    numbersPara:
      "الغداء عملاق اليوم بـ727 سعرة: 240 جم عدس و195 جم أرز و195 جم خضار مشكلة وصبة زيت 10 جم. ويتبعه العشاء بـ558 سعرة فيها 240 جم توفو و95 جم حمص و240 جم خضار، وترتكز الوجبة الخفيفة (287 سعرة) على 195 جم زبادي و25 جم شوفان وتفاحة وزنها 145 جم. أما الفطور (427 سعرة) فهو أصغر الوجبات الرئيسية الثلاث.",
    faqs: [
      {
        q: "لماذا خبز الفطور 39 جم فقط في يوم قدره 2000 سعرة؟",
        a: "لأن الخبز هو الصنف الذي تغلق به الخطة اليوم. تُكبَّر كل حصة من اليوم الأساسي إلى مستوى السعرات وتُقرَّب إلى أقرب 5 جم؛ وعند هذا المستوى قُرّب زيت الفطور إلى 10 جم، وخُفض الخبز — أكثف أصناف المرونة وأسرعها امتصاصًا للفارق المتبقي — إلى 39 جم ليبقى الإجمالي عند 1999 سعرة. فإن أردت خبزًا أكثر فطورًا فخذه من أرز الغداء لا فوق اليوم.",
      },
      {
        q: "لا آكل التوفو — بماذا أستبدله في العشاء؟",
        a: "بما يقوم بدوره: طعام بروتيني نباتي متماسك بوزن مقارب (240 جم). والشرط أن تعيد وزن الوجبة، لأن البديل النادر ما يطابق التوفو في سعراته (182 سعرة) وبروتينه (19 جم). فإن كان بدلك من البيض أو الجبن فأنت ما زلت داخل النظام النباتي لكنك غيّرت شكل العشاء ودهونه؛ فأعد حساب الوجبة كلها، لا الصنف وحده.",
      },
      {
        q: "أين أضع التمرين في هذا اليوم؟",
        a: "بعد الغداء. فسعراته الـ727 وحصتاه الكربوهيدراتيتان — 240 جم عدس و195 جم أرز — أكبر مخزون وقود في اليوم، و22 جم بروتين في العدس تمنح الوجبة بعض الثبات. فإن كان تمرينك مسائيًا فبدّل الغداء والعشاء كاملين؛ لا تتغير الإجماليات، إنما تتغير الساعة.",
      },
      {
        q: "هل أستطيع حذف الوجبة الخفيفة (287 سعرة) وأكلها عشاءً؟",
        a: "يمكن دمجها مع العشاء إن كان جدولك كذلك، لكن لا تحذفها. فالزبادي (195 جم و20 جم بروتين) هو ثاني أغنى صنف بروتيني في الصفحة بعد العدس، وحذفه يُنزل بروتين اليوم من 109 جم إلى رقم أدنى والترويسة فوقه أصلًا. وإن ضاق وقت العصر بك فخذ التفاحة والشوفان معك وأبقِ الزبادي للعشاء؛ المهم أن تدخل الثلاثة في اليوم.",
      },
      {
        q: "عندي سكري من النوع الثاني — هل يحتاج هذا اليوم مراجعة طبية؟",
        a: "نعم، مراجعة قصيرة معقولة، وهذه الصفحة تخطيط عام لمن هو سليم من البالغين لا وصفة طبية. والأرقام التي تحملها معك: 280 جم كربوهيدرات و53 جم دهون في اليوم كما يُؤكل، مع أن الخطة لا تحسب أي ملح — فالخبز والفول والمائدة هي الموضع الذي يُحسم فيه الصوديوم. ودَع المراجعة تحدد هل هذا المستوى وهذا النظام هما الأنسب لك.",
      },
    ],
    card1Pre:
      "الرقمان اللذان يمسكان هذه الصفحة هما إجمالي الـ1999 سعرة و109 جم بروتين التي يوفرها الطعام فعلًا؛ أبقهما في عينك وأعد ترتيب الباقي. ولتوليد اليوم من جديد حول رقمك ",
    card1Mid:
      " — يبني يومًا نباتيًا جديدًا بالغرامات من مستوى سعراتك ونظامك والأطعمة التي تقبلها (التوليد بالذكاء الاصطناعي ميزة مدفوعة — بريميوم وأعلى). وللنسخة التي تتحكم فيها غرامًا غرامًا افتح ",
    card1Post:
      " — متاح للزوار من غير حساب — وأدخل العدس والأرز والتوفو والزيوت أعلاه بأوزانك حتى يطابق الإجمالي المتجدد رقمك.",
    card2Pre: "وحين يكون الـ2000 افتراضًا فقط ف",
    card2Post:
      " يسبق أول غرام: عمر ووزن وطول ونشاط أسبوعي صادق. فإن أرسلك إلى مستوى مجاور فهذا النظام مطبوع هناك أيضًا.",
    macrosPre:
      "فوق هذه الفقرة يُقرأ التوزيع 125 جم بروتين و250 جم كربوهيدرات و56 جم دهون؛ واليوم الذي مررت به للتو حط على 109 جم و280 جم و53 جم. ولتثبيت النسب نفسها عند مستوى سعرات آخر ف",
    macrosPost: " يحسبها لك بغرامات قابلة للنسخ.",
    closingNote:
      "الأوزان للطعام كما يصل إلى الطبق: العدس والأرز والحمص مطبوخة ومصفاة، والفول جاهز للأكل، والتوفو مصفًى، والشوفان جاف، والتفاحة كاملة. وزن هذه الأطعمة نيئة لن يعيد إنتاج الخطة.",
  },

  // ═══════════════════════════ 2500 — الغداء غرفة المحرك (880 سعرة)
  "2500/vegetarian": {
    levelGuide:
      "الـ2500 سعرة أرض البالغين النشيطين، وعلى النظام النباتي يجب أن يكسب اليوم حجمه بصدق. تبلغ الخطة 2500 سعرة بالضبط — 589 فطورًا و880 غداءً و678 عشاءً و353 وجبة خفيفة — والغداء هو غرفة محركها: 300 جم عدس مطبوخ مع 240 جم أرز، أكبر اقتران بين بقولية وحبة في النظام. وعند هذا المستوى يجلس هدف البروتين في الترويسة (156 جم) فوق ما تعطيه الأطعمة (138 جم) بوضوح، والصفحة تقول ذلك لا تخفيه.",
    systemGuide:
      "على هذا اليوم يعني 25/50/25 أن 625 سعرة من البروتين و1250 من الكربوهيدرات و625 من الدهون — 156 جم و313 جم و69 جم في الجدول. أما الطعام الموزون فيعطي 138 جم بروتين و362 جم كربوهيدرات و57 جم دهون. وقصور البروتين هو ثمن بناء اليوم من العدس والأرز والفول والخبز، وهي تحمل كربوهيدرات أكثر بكثير من بروتينها وزنًا؛ وفائض الكربوهيدرات هو الحقيقة نفسها من الجهة الأخرى. ولا هذا ولا ذاك خطأ في الحساب؛ كلاهما الخطة تصدق في وصف مكوناتها.",
    numbersPara:
      "يحمل الغداء 880 من الـ2500 سعرة وحده: العدس يجلب 348 سعرة و27 جم بروتين، والأرز 312 سعرة، والخضار المشكلة 132 سعرة، وصبة زيت الزيتون 10 جم تساوي 88 سعرة. ويتبع الفطور الشكل نفسه على نطاق أصغر — 240 جم فول مدمس مع 78 جم خبز — أما العشاء (678 سعرة) فيضع 300 جم توفو متماسك تحمل 24 جم بروتين إلى جوار 120 جم حمص.",
    faqs: [
      {
        q: "هل أحتاج مكمل بروتين عند هذا المستوى؟",
        a: "ليست ضرورة، لكنه خيار مفهوم. فالطعام يعطي 138 جم والترويسة تطلب 156 جم، والفارق يعود إلى طبيعة البقوليات والحبوب لا إلى نقص في الخطة. فإن كان تدريبك في مرحلة ثقيلة وتريد الرقمين أقرب فمسحوق يُحسب بالغرامات يسد المسافة دون أن يضيف حجمًا كثيرًا إلى يوم كبير أصلًا، وإن فضلت الطعام فكبّر حصتي التوفو (300 جم) والزبادي (240 جم) أولًا.",
      },
      {
        q: "غداء بـ880 سعرة — هل أقسمه على جلستين؟",
        a: "اقسمه إن احتجت. فالطبق ممتلئ — 300 جم عدس مع 240 جم أرز مطبوخ وعاء جاد — والخطة تطبعه وجبة واحدة لتبسيط الطباعة لا قاعدةً في التوقيت. خذ الأرز قبل التمرين والعدس والخضار بعده، أو كل نصفين يفصل بينهما ساعتان؛ الإجمالي واحد. وما لا ينبغي أن تفعله أن تخفف الوجبة ثم تُكمل اليوم بشيء أقل انضباطًا في الحساب.",
      },
      {
        q: "لماذا لا يصل البروتين إلى الترويسة مهما كبرت الحصص؟",
        a: "لأن تكبير الحصص يكبر الكربوهيدرات أسرع. فالعدس يحمل من البروتين بين الثلث والنصف بقدر ما يحمله من الكربوهيدرات وزنًا، والأرز والخبز أقل من ذلك بكثير؛ ولا توجد حصة معقولة منها تبلغ 156 جم بروتين دون أن تدفع اليوم بعيدًا عن سعراته. اختارت الخطة أن تبقى داخل ميزانية الـ2500 سعرة وأن تطبع القصور، وهذا هو التصرف الصحيح.",
      },
      {
        q: "هل تكفي الوجبة الخفيفة (353 سعرة) بعد التمرين؟",
        a: "إنها وجبة جيدة بعد جلسة شاقة بشرط أن تكون جزءًا من اليوم لا إضافة عليه. فالزبادي (240 جم و24 جم بروتين) والشوفان (30 جم) والتفاحة (180 جم) تجمع بروتينًا وكربوهيدرات في صورة سهلة الهضم بعد الجهد. فإن كان تمرينك مسائيًا وأردت هذه الوجبة بعده فخذها، وانقل العشاء إلى وقت أبعد قليلًا. المهم ألا تتناول الـ353 سعرة مرتين.",
      },
      {
        q: "أتناول دواءً لضغط الدم — هل هذا اليوم آمن للبدء؟",
        a: "يوم من طعام عادي ليس ما يُخاف منه، لكن هذه الصفحة تخطيط عام لا يُكتب حول دواء، وأنت على دواء منتظم، فالمراجعة القصيرة أولًا. والأرقام التي تحملها: 362 جم كربوهيدرات في اليوم كما يُؤكل، وأن الخطة لا تحسب من التوابل إلا زيت الزيتون — فصوديوم الفول المدمس والخبز وملح المائدة هو ما عليك أنت قياسه. دَع طبيبك يرى اليوم المطبوع قبل أن تلتزم به.",
      },
    ],
    card1Pre:
      "عند هذا الحجم لليوم مهمة واحدة: أن يوصل 2500 سعرة دون أن يدع البروتين يهبط أكثر مما هبط. أبقِ التوفو والزبادي والعدس على أوزانها المطبوعة وعمل حولها؛ ولرؤية النتيجة يومًا كاملًا ",
    card1Mid:
      " — أدخل مستوى سعراتك والأطعمة التي تقبلها فتعود إليك بكل وجبة بالغرامات (التوليد بالذكاء الاصطناعي يتطلب خطة مدفوعة — بريميوم وأعلى)، بينما يتيح لك ",
    card1Post:
      " — مجانيًا لكل زائر بلا حساب — أن تدخل أصناف هذا اليوم (300 جم عدس، و240 جم أرز، وكل صبة زيت مقاسة) بغراماتك وتراقب الإجماليات تُبنى.",
    card2Pre: "قبل أن تلتزم بيوم بهذا الحجم تحقق أن الرقم رقمك: ف",
    card2Post:
      " يأخذ عمرك ووزنك وطولك ونشاطك الأسبوعي الحقيقي ويعود برقم تثق به أكثر من العادة.",
    macrosPre:
      "بروتين 156 جم وكربوهيدرات 313 جم ودهون 69 جم: هذه هي الترويسة، واليوم تحتها حط على 138 جم و362 جم و57 جم. ولرؤية التوزيع نفسه عند رقم آخر من السعرات ف",
    macrosPost: " يقوم بالحساب.",
    closingNote:
      "يوزن العدس والأرز والحمص مطبوخة، والفول جاهزًا للأكل، والتوفو مصفًى، والشوفان جاف. وتحمل الوجبات الرئيسية الثلاث كل واحدة صبة زيت زيتون 10 جم، فالصبة غير المقاسة في كل منها قد تحرك اليوم بفارق محسوس — الميزان لا العين هو ما يغلق هذه الخطة.",
  },

  // ═══════════════════════════ 3000 — حجم الكربوهيدرات (عدس، أرز، توفو)
  "3000/vegetarian": {
    levelGuide:
      "ثلاثة آلاف سعرة نباتية مشكلة حجم قبل أن تكون مشكلة تغذية. يبلغ يوم هذه الصفحة 2999 سعرة — 694 فطورًا و1043 غداءً و843 عشاءً و419 وجبة خفيفة — ويصل إلى هذا المجموع بطعام الكربوهيدرات: 360 جم عدس و290 جم أرز في الغداء، و360 جم توفو و360 جم خضار مشكلة في العشاء، و290 جم فول مدمس مع 95 جم خبز لفتح الصباح. ومن أكل غداءً من البقوليات بـ1043 سعرة يعرف أن هذا اليوم يُؤكل على مهل لا على عجل.",
    systemGuide:
      "ترويسة 25/50/25 عند هذا المستوى تُقرأ 188 جم بروتين و375 جم كربوهيدرات و83 جم دهون — 750 و1500 و750 سعرة. أما اليوم الموزون فيحط على 166 جم و433 جم و66 جم. ولا يوجد في المصفوفة موضع يكون فيه الفارق بين الترويسة والطبق أوسع من هنا، واتجاهه هو نفسه في كل صفحة نباتية: البقوليات والحبوب والفاكهة تتجاوز خط الكربوهيدرات وتترك خط البروتين قصيرًا. وهذا هو ثمن بلوغ 3000 سعرة بهذه الأطعمة، وطُبع لتقرر أنت ما تفعل به.",
    numbersPara:
      "الغداء أكبر وجبة تطبعها أي صفحة في هذه المصفوفة: 1043 سعرة مبنية من 360 جم عدس (418 سعرة) و290 جم أرز (377 سعرة) و290 جم خضار مشكلة (160 سعرة) وصبة زيت زيتون 10 جم. ويتبعه العشاء بـ843 سعرة، وهو الوجبة الوحيدة التي يصعد فيها الزيت إلى 15 جم (133 سعرة). ويأخذ الفطور 694 سعرة ليضع أمامك 290 جم فول و95 جم خبز، والوجبة الخفيفة (419 سعرة) — 290 جم زبادي و35 جم شوفان وتفاحة وزنها 215 جم — وجبة قائمة بذاتها.",
    faqs: [
      {
        q: "كيف أوزّع يومًا بهذا الحجم على ساعات اليقظة؟",
        a: "على خمس محطات بدل أربع. فالغداء المطبوع (1043 سعرة) وعاء لا ينهيه معظم الناس في جلسة، والأفضل تقسيمه: أرزه (290 جم) في منتصف النهار، وعدسه وخضاره بعده بساعتين. والوجبة الخفيفة (419 سعرة) محطة مستقلة بين الغداء والعشاء. والمهم أن يُؤكل الطعام كله لا أن يُؤكل بسرعة؛ الإجمالي واحد في الحالين.",
      },
      {
        q: "هل يمكنني بناء العضلة على هذا اليوم أم أن البروتين قليل؟",
        a: "البروتين هنا 166 جم من الطعام، وهي كمية محترمة، لكنها أدنى من ترويسة الـ188 جم — وهو أوسع فارق بين الترويسة والطبق في المصفوفة كلها. فإن كنت في مرحلة بناء جادة فذلك الفارق أول ما تناقشه مع مدربك: مسحوق بروتين يُحسب بالغرامات خيار مشروع عند هذا المستوى، وتكبير حصتي الزبادي (290 جم) والتوفو (360 جم) — أكثر حصتين بروتينًا وأقلهما كربوهيدرات — خيار بالطعام. والصفحة تترك القرار لك.",
      },
      {
        q: "العدس والفول والحمص في يوم واحد — ماذا عن الهضم؟",
        a: "يوم يحمل هذا القدر من البقوليات في ثلاث وجبات منفصلة كثير الألياف على من لم يعتده جهازه الهضمي، والنصيحة الصادحة أن تصل إليه تدريجيًا: حافظ على الأوزان المطبوعة لكن دع جسمك يلاقيها على مدى أسبوع أو اثنين لا في يوم واحد، واشرب الماء بمقدار كافٍ. والانزعاج الدائم سبب لمراجعة الطبيب لا للتجاوز.",
      },
      {
        q: "لماذا يصعد زيت العشاء إلى 15 جم هنا؟",
        a: "لأن الخطة تكبّر كل حصة من يومها الأساسي مع ارتفاع مستوى السعرات ثم تقرّبها إلى أقرب 5 جم؛ وعند 2999 سعرة استقرت صبة العشاء على 15 جم (133 سعرة) بينما بقيت صبّات الفطور والغداء على 10 جم. وهي الوحيدة من هذا الوزن في اليوم، وأثرها في الإجمالي أكبر من أي صبة أخرى، فزِنها بأكثر عناية. وإن خففتها إلى 10 جم فقد حرّكت اليوم بمقدار صبة الـ5 جم الفارقة، وهو مقدار ينبغي أن يُحسب لا أن يُهمَل.",
      },
      {
        q: "أتناول دواءً لحالة مزمنة — هل يوم بهذا الحجم آمن؟",
        a: "حجم اليوم ليس بحد ذاته سؤالًا طبيًا، لكن مضمونه قد يكون. هذه الصفحة تخطيط عام للبالغين الأصحاء لا غير، ويوم يحمل 433 جم كربوهيدرات يستحق أن يراه طبيبك قبل أن تلتزم به، خصوصًا مع السكري أو أي حالة تُدار بالغذاء. احمل جدول الغرامات المطبوع إلى الموعد؛ فالخطة وثيقة للنقاش لا قرار اتُّخذ.",
      },
    ],
    card1Pre:
      "يوم بـ2999 سعرة التزام، والجزء الذي يستحق الحماية هو البروتين: 166 جم من الطعام أدنى أصلًا من ترويسة الـ188 جم. أبقِ التوفو والزبادي والعدس أين هي وعدّل حولها؛ فإن أردت نسخة معاد بناؤها ف",
    card1Mid:
      " — يعيد بناء يوم نباتي عند مستوى سعراتك بالغرامات وبالأطعمة التي تقبلها (التوليد بالذكاء الاصطناعي للمشتركين المدفوعين فقط — بريميوم وأعلى). ولتدخل هذا اليوم بيدك فافتح ",
    card1Post:
      " — يعمل بلا حساب — وأضف الأصناف أعلاه (360 جم عدس، و290 جم أرز، وصبة الـ15 جم في العشاء) بغراماتك حتى يقرأ الإجمالي رقمك.",
    card2Pre: "وإن كان الـ3000 طموحًا لا رقمًا مقيسًا فدَع ",
    card2Post:
      " تحسمه — عمر ووزن وطول ونشاط تبذله فعلًا — قبل أن تبدأ الأكل من أجل رقم لم تتحقق منه.",
    macrosPre:
      "الترويسة أعلاه تُظهر 188 جم بروتين و375 جم كربوهيدرات و83 جم دهون؛ واليوم تحتها أعطى 166 جم و433 جم و66 جم. ولمعرفة كيف تتغير النسب عند مستوى سعرات آخر ف",
    macrosPost: " يعطيك الأرقام بالغرامات.",
    closingNote:
      "وُزن العدس والأرز والحمص مطبوخة ومصفاة؛ والفول يُحسب كما يُقدَّم، والتوفو مصفًى، والشوفان جاف. وعند أحجام حصص كهذه لا يترك تقريب 5 جم أثرًا كبيرًا؛ وصبة الـ15 جم في العشاء هي القياس الوحيد الذي يستحق عناية خاصة.",
  },
};
