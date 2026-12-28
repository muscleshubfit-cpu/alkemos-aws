/**
 * DIET-PLAN UNIQUE CELLS — HIGH-PROTEIN system (45/35/20), all six levels,
 * EN + AR (D-1/P0-A ladder batches 1-4 — SEO-GEO-CLOSURE-VERIFY 2026-12-28).
 *
 * Every number below is the engine's printed solve for the cell
 * (work/matrix-engine.json: dayKcal, meals[].kcal, item grams/kcal, the
 * split's `targets`, and `dayMacros` = what the real foods sum to).
 *
 * HONESTY NOTE on this system: the real-food carbohydrate lands FAR below
 * the split's carb line (e.g. 2000: target 175 g, foods 94 g) and fat lands
 * above its line, because the fixed food template is protein-dense and the
 * solver closes the calorie gap through the densest flex item (the beef).
 * Each cell says so plainly: the split table is the header; the printed day
 * is what the foods deliver.
 */
import type { UniqueCellContent } from "@/lib/diet-plan-unique-cells";

export const CELLS_EN: Record<string, UniqueCellContent> = {
  "1200/high-protein": {
    levelGuide:
      "Twelve hundred calories is the smallest budget in this matrix, and the high-protein build of it spends that budget with unusual care: 129 g of protein arrive inside 1200 kcal, which means most of what you see on the plate is there to deliver protein and very little is there for anything else. The four meals are small and evenly spread — 306 at breakfast, 407 at lunch, 361 at dinner, 126 as the snack — and the smallest items tell the story: a 15 g slice of whole-wheat bread, a 10 g portion of almonds. Run the calorie calculator before you commit to this level; it belongs to a very light or almost sedentary adult, not to everyone who wants a faster result.",
    systemGuide:
      "Read the 45/35/20 header as arithmetic first: 135 g of protein (540 kcal), 105 g of carbs (420 kcal) and 27 g of fat (240 kcal). Then read what the weighed foods actually sum to — 129 g of protein, 54 g of carbs, 49 g of fat — and you have the honest picture of this system at this level. Protein lands almost on its line; carbohydrate stops near half of its 105 g because the only starches are that 15 g of bread and a 115 g baked potato; and fat sits above its line because egg yolks, lean beef and almonds carry their own. The table is the split; the plan is the plate.",
    numbersPara:
      "Protein density is the whole game at 1200 kcal: the chicken breast (145 g, 45 g of protein) is the single largest protein serving, the eggs and egg whites together add 21 g at breakfast, and the cottage cheese, tuna, beef and yogurt fill in the rest so that no meal is protein-free. Carbohydrate is modest by design — 54 g across the entire day, carried by the potato, the bread, the vegetables and the yogurt — and the two 5 g pours of olive oil (44 kcal each) are the only added fat.",
    faqs: [
      {
        q: "How does 129 g of protein fit inside 1200 calories?",
        a: "By choosing the leanest version of every protein: egg whites beside whole eggs, fat-free Greek yogurt, cottage cheese, chicken breast, water-packed tuna and lean beef. Each is the leaner form of its food, so the grams add up with far less fat than the regular versions would bring. Nothing is powder; the density comes from the food choices, and the scale keeps it honest.",
      },
      {
        q: "Why is the bread only 15 grams?",
        a: "Because the budget is spent on protein first. Bread is the breakfast flex item — the one the plan resizes when the day needs to move — and at this level it needs almost nothing, so the slice stays small. If you want more bread at breakfast, take its grams from another item rather than adding them on top of the total.",
      },
      {
        q: "Does the 126-calorie snack matter at all?",
        a: "Yes: it is 14 g of protein for 126 kcal — 115 g of yogurt plus 10 g of almonds — which makes it the most protein-dense part of the day. Place it between lunch and dinner, or after dinner, wherever your day needs a protein serving, and keep its printed weight; at this level every gram has a job.",
      },
      {
        q: "Will I be hungry on four plates this small?",
        a: "The plan builds the smallest budget as large as it can: 55 g of cucumber and 85 g of salad are volume without calories, the protein at every meal is its most filling part, and the mixed vegetables at dinner (115 g) add bulk. Hunger is still a real possibility at this number; if it persists, treat that as a reason to revisit the calorie level with the calculator rather than to trim the printed grams further.",
      },
      {
        q: "I am pregnant or breastfeeding — can I follow this 1200-calorie day?",
        a: "Written as general planning for healthy adults, this page is not a pregnancy plan. Bring the printed day — 1200 kcal and 129 g of protein — to your physician and let them set the calorie level and the protein target for this stage; the plan is a discussion piece here, not a decision.",
      },
    ],
    card1Pre:
      "Hold two numbers when you rebuild this day: 1200 kcal and the 129 g protein anchor — at this level there is no slack for drift. The quickest way is ",
    card1Mid:
      " — it regenerates the whole day in grams from your own number and food preferences (the AI generator requires a paid membership, Premium or above). For gram-by-gram control that costs nothing, open the ",
    card1Post:
      " — visitors use it without an account, three meals on the free tier — and type in the 145 g of chicken, the 115 g of yogurt and the two 5 g pours of oil at your own weights until the live total settles on target.",
    card2Pre: "If 1200 is a guess rather than a verified number, the ",
    card2Post:
      " settles it first — honest weight, height, age and activity; a result one level up would point you to the neighbouring page in this library.",
    macrosPre:
      "The table above is the split's arithmetic and the day is what the foods deliver; to see how a different split plays out at 1200 calories, the ",
    macrosPost: " prints any variant in copyable grams.",
    closingNote:
      "Every weight is as served — the eggs boiled, the chicken and beef cooked, the potato baked — so weigh the food on the plate, not raw in the pan.",
  },

  "1500/high-protein": {
    levelGuide:
      "A 1500-calorie day is where much of the real work of fat loss happens, and the high-protein build of it keeps one promise: 165 g of protein inside 1499 kcal, which is the point of this system when calories come down. The shape is almost symmetrical — lunch at 497 kcal and dinner at 468 kcal are twin plates, breakfast opens at 390 and the snack closes at 144 — so this is a day you can eat at the same two tables every day of the week. Check that 1500 is genuinely your number before you start; the structure only pays off at the right level.",
    systemGuide:
      "The 45/35/20 header for this level reads 169 g of protein (675 kcal), 131 g of carbs (525 kcal) and 33 g of fat (300 kcal). Set the weighed foods beside it and the gap is visible: they total 165 g of protein, 69 g of carbs and 60 g of fat. Protein is within a few grams of its line; carbohydrate stops at roughly half, because the starch on the plate is one 20 g piece of bread and a 145 g baked potato; and fat runs past its line because egg yolks, the beef and the olive oil bring their own. Both sets of numbers are true — one describes the split, the other describes the food.",
    numbersPara:
      "Two main meals carry this day almost equally: lunch brings 497 kcal through 180 g of chicken breast (56 g of protein), the potato and a 5 g pour of olive oil, while dinner answers with 468 kcal from 105 g of lean beef, 70 g of tuna and the cooked mixed vegetables. Breakfast (390 kcal) is the smaller plate with three protein sources — eggs, egg whites and cottage cheese — and the 144-kcal snack of yogurt and 10 g of almonds is the smallest. The beef is the item the engine uses to close the day on 1499.",
    faqs: [
      {
        q: "Why are lunch and dinner almost the same size here?",
        a: "Because the engine scales one food template to the level and then closes the calorie gap through a single item, the beef. At 1500 that leaves lunch at 497 kcal and dinner at 468 — two equally sized plates — which suits a schedule where your two main meals are meant to match and you would rather not face one huge sitting.",
      },
      {
        q: "The carb target says 131 g but the plan only reaches 69 g — which do I count?",
        a: "Count what you eat: 69 g is what the printed foods deliver. The 131 g is the 35% line of the split, and this food list does not reach it because its starches are small. If you want the day closer to the header, add weighed potato or bread and remove the same calories from the beef; if a lower-carbohydrate day suits you, the plan already prints it.",
      },
      {
        q: "Can I swap the canned tuna for fresh fish?",
        a: "Yes, as long as you keep the role: a lean protein of similar density, weighed cooked. 70 g of water-packed tuna brings 81 kcal and 18 g of protein; a fish of your choice should land near those two figures or the day total moves. Keep the mixed vegetables and the 5 g of oil as printed and re-weigh the protein.",
      },
      {
        q: "Is 10 g of almonds a real serving?",
        a: "It is 58 kcal, deliberately small at this level because nuts are the most calorie-dense part of the snack. The yogurt does the protein work (15 g); the almonds add crunch and a little fat. Weigh them instead of pouring: in a 1499-kcal day, a doubled portion costs 58 kcal you have not budgeted.",
      },
      {
        q: "I take medication for type 2 diabetes — is this day safe to start?",
        a: "The day is a planning reference for healthy adults, not a prescription. With glucose-lowering medication the relevant figures are the 69 g of carbohydrates spread over four meals and the 165 g of protein; put both in front of your physician before the first breakfast, and let the plan follow their decision rather than the other way round.",
      },
    ],
    card1Pre:
      "Rebuilding this day means protecting the 165 g protein line while keeping the total at 1499 kcal. The shortest path is ",
    card1Mid:
      " — it produces a fresh day in grams from your calorie number, system and food preferences (the AI generator is a paid feature, Premium and above). If you would rather move single items, the ",
    card1Post:
      " is free for every visitor with no account — the free tier holds three meals — and it totals the 180 g of chicken, the 105 g of beef and the oils live as you type your own grams.",
    card2Pre: "Not sure 1500 is your level? The ",
    card2Post:
      " answers that before any weighing — enter honest age, height, weight and activity, and if the figure lands a level lower or higher, the library carries this system there too.",
    macrosPre:
      "One table gives the split, the other gives the food; when you want to test a different percentage split at 1500 calories, the ",
    macrosPost: " returns the grams for any variant you set.",
    closingNote:
      "All weights are as the food reaches the plate — boiled, grilled or baked — so the beef and chicken are weighed cooked and the bread as sliced.",
  },

  "1800/high-protein": {
    levelGuide:
      "Eighteen hundred calories is the middle rung of this matrix, and at the high-protein setting it is the smallest level where the day stops feeling like a restriction: 196 g of protein arrive in 1798 kcal, lunch (583) and dinner (562) are near equals, breakfast opens at 466 and the snack has grown to 187 kcal with 15 g of almonds. The foods are the same as on the lower levels — eggs, chicken, beef, tuna, dairy — simply in larger portions. For many adults this is a level that can be lived with rather than endured; confirm it against the calorie calculator and let your weekly trend confirm it again.",
    systemGuide:
      "At this level the 45/35/20 split multiplies out to 203 g of protein (810 kcal), 158 g of carbs (630 kcal) and 40 g of fat (360 kcal). The weighed day lands at 196 g, 84 g and 73 g respectively. Read that honestly: protein is a few grams short of its header, carbohydrate sits well under its line because a 25 g slice of bread and a 170 g potato are the only real starches, and fat is close to double its header because the yolks, the beef, the almonds and two pours of olive oil bring fat the split did not budget. The header describes the system; the plan describes what these foods do.",
    numbersPara:
      "Lunch is the largest meal at 583 kcal: 215 g of grilled chicken breast contribute 67 g of protein on their own, with the baked potato (158 kcal) and a 5 g pour of olive oil completing the plate. Dinner follows at 562 kcal with 130 g of lean beef (325 kcal), 85 g of tuna and 170 g of mixed vegetables. Breakfast's 466 kcal come from 170 g of eggs, 85 g of egg whites, cottage cheese, bread and cucumber, and the 187-kcal snack pairs 170 g of yogurt with 15 g of almonds (87 kcal).",
    faqs: [
      {
        q: "Which item does the engine adjust to hit 1798 kcal?",
        a: "Every meal has a designated flex item — bread at breakfast, the potato at lunch, the beef at dinner and the yogurt at the snack — and the solver routes the remaining calorie gap through the densest of them, which is the beef. When you adjust the day by hand, the beef is the natural place to add or remove grams, exactly as the engine does.",
      },
      {
        q: "Do I need a protein shake to reach 196 g?",
        a: "No — the whole day is food: eggs and whites, cottage cheese, yogurt, chicken, tuna and beef carry all 196 g, spread so that every meal brings a share (breakfast 44 g, lunch 72 g, dinner 60 g, snack 20 g).",
      },
      {
        q: "Why does fat come to 73 g when the split says 40 g?",
        a: "Because the split is a percentage of calories, not a recipe: once protein is supplied by whole foods — yolks, beef, almonds — their fat arrives with them, and the olive oil adds 88 kcal more across lunch and dinner. If a lower fat number matters to you, the levers are the oil pours and the almond portion; each change moves the day total, so re-weigh afterwards.",
      },
      {
        q: "Is the 170 g baked potato at lunch enough carbohydrate for training?",
        a: "It brings 36 g of carbohydrate, and the whole day delivers 84 g — reasonable for light sessions, lean for heavy leg days. The plan's own answer is the potato: it is lunch's flex item, so adding it in weighed 5 g steps is the intended adjustment, with the beef giving back the calories if the day must stay at 1798.",
      },
      {
        q: "I am on blood-pressure medication — what should I review before eating this day?",
        a: "Treat this page as a template for healthy adults rather than advice. With blood-pressure medication the items worth reviewing are the canned tuna (water-packed, but canned), the cottage cheese and the two measured pours of olive oil, together with the 196 g of protein — put the printed day in front of your physician and let the seasoning and the level follow their guidance.",
      },
    ],
    card1Pre:
      "Keep the protein near 196 g and the day near 1798 kcal and the rest of this plan can move around your week. The direct route is ",
    card1Mid:
      " — it rebuilds the full day in grams from your own calorie level, system and preferences (AI generation is reserved for paid members, Premium and above). To adjust one item at a time at no cost, use the ",
    card1Post:
      " — open to every visitor, no account, three meals on the free tier — entering the 215 g of chicken, the 130 g of beef, the 15 g of almonds at your own weights while the totals update live.",
    card2Pre: "When 1800 is an estimate rather than a measured need, let the ",
    card2Post:
      " check it first: honest inputs on age, height, weight and activity, and a result a level either side sends you to the neighbouring page of this system.",
    macrosPre:
      "The split table and the weighed day tell the same story from two sides; to try other percentages at 1800 calories, the ",
    macrosPost: " converts any split into grams you can copy.",
    closingNote:
      "Weights are for food as served: eggs boiled, chicken and beef cooked, potato baked, vegetables cooked — a raw weight will not match the plan.",
  },

  "2000/high-protein": {
    levelGuide:
      "Two thousand calories is the level the rest of this matrix was scaled from, and the high-protein version of it has a clear front-runner: lunch at 690 kcal, the first point where the midday pour of olive oil doubles to 10 g (88 kcal) and the chicken breast reaches 240 g. Breakfast (525), dinner (587) and the 199-kcal snack sit behind it, and the day closes at 2001 kcal with 216 g of protein. It is a day for an adult with a verified 2000-calorie need who wants most of it spent on protein; if your number is only a guess, verify it first.",
    systemGuide:
      "Multiplying the 45/35/20 split across 2000 calories gives the header you see beside the plan: 225 g of protein (900 kcal), 175 g of carbs (700 kcal) and 44 g of fat (400 kcal). The foods themselves total 216 g, 94 g and 81 g. So the honest reading of this page is two numbers per macro: protein lands a little under its header, carbohydrate lands barely past half of its 175 g because the starch is a single 30 g slice of bread plus a 190 g potato, and fat lands well over its header because yolk, beef, almonds and olive oil all bring fat of their own.",
    numbersPara:
      "Read the day from its largest plate outward. Lunch carries 690 kcal: the 240 g grilled chicken breast (74 g of protein), the 190 g baked potato (177 kcal), green salad and that 10 g pour of oil. Dinner's 587 kcal rest on 131 g of lean beef and 95 g of tuna beside 190 g of mixed vegetables with a 5 g pour. Breakfast (525 kcal) brings eggs at 190 g plus 95 g of whites, cottage cheese and bread, and the snack (199 kcal) is 190 g of yogurt plus 15 g of almonds. Only the beef is printed in single grams — it is the engine's closing item.",
    faqs: [
      {
        q: "Why does lunch jump to 690 kcal at this level?",
        a: "Two things change at once: the midday olive oil doubles from 5 g to 10 g (44 to 88 kcal), and the chicken reaches 240 g. Lunch therefore carries the most protein (74 g from the chicken alone) and the most energy, placed at midday. If your training is in the evening, swap the oil pours between lunch and dinner rather than adding either.",
      },
      {
        q: "The header says 175 g of carbs but the plan totals 94 g — what should I do?",
        a: "Know which number you are tracking. The 175 g is the split's arithmetic; the 94 g is what bread, potato, vegetables, yogurt and almonds actually deliver. If you want the day nearer the header, the potato and the bread are the flex items that add carbohydrate — weighed out in 5 g increments — and the beef gives the calories back so the day stays at 2001.",
      },
      {
        q: "Is 216 g of protein too much for one day?",
        a: "The plan prints it as the 45% figure for a healthy adult at 2000 kcal, spread across four meals rather than loaded into one, with lunch carrying the largest share and the snack the smallest. Whether it is right for you is not this page's call — the meal planner lets you lower it while holding the day's calories if a different figure is what you have agreed with your physician.",
      },
      {
        q: "Can I move the snack to before a workout?",
        a: "The snack is 199 kcal — 190 g of fat-free Greek yogurt and 15 g of almonds — and its position in the day is yours to set. Eaten before training it works as a light protein serving; eaten later it keeps protein present at the end of the day. Keep its grams as printed and keep the four-meal count.",
      },
      {
        q: "I have a kidney diagnosis — can I follow a 216 g protein day?",
        a: "Not on this page's authority. It is a reference day for healthy adults, and a kidney diagnosis makes the protein line the first number to discuss with your physician — 216 g from food, spread over four meals — together with the 2001 kcal total. Bring the printed plan to that conversation and let the protein level be set there.",
      },
    ],
    card1Pre:
      "Two anchors hold this page together: 2001 kcal and 216 g of protein. Keep them and the day can be reshaped around your schedule, starting with ",
    card1Mid:
      " — it generates a whole new day in weighed grams from your calorie number, chosen system and food preferences (AI generation is part of the paid tiers, Premium and above). For precise manual edits that stay free, the ",
    card1Post:
      " works for any visitor without an account — three meals in the free tier — so you can enter the 240 g of chicken, the 131 g of beef and the 10 g of oil from lunch at your own weights and watch the day re-total.",
    card2Pre: "If 2000 is a round number you picked rather than one you calculated, the ",
    card2Post:
      " replaces the guess: honest age, weight, height and activity in, and a different result points you to the next page in this system.",
    macrosPre:
      "The header above is the split as arithmetic; the day plan is the split as food. To test any other split at 2000 calories, the ",
    macrosPost: " turns it into gram figures ready to paste into the planner.",
    closingNote:
      "Scale readings are for cooked or ready-to-eat food: the eggs after boiling, the chicken and beef after cooking, the potato after baking — weigh what you serve.",
  },

  "2500/high-protein": {
    levelGuide:
      "Twenty-five hundred calories with 45% of them from protein is a day built by the forkful: 274 g of protein arrive in 2501 kcal from whole food alone — 240 g of boiled eggs at breakfast, 300 g of grilled chicken breast at lunch, 172 g of lean beef and 120 g of tuna at dinner. The three main meals are all large — 656, 842 and 745 kcal — and the snack reaches 258 kcal with 20 g of almonds. This is the level for active adults whose calorie calculator result actually says 2500; the protein is the point, and the volume is the price.",
    systemGuide:
      "At 2500 calories the 45/35/20 header reads 281 g of protein (1125 kcal), 219 g of carbs (875 kcal) and 56 g of fat (500 kcal). The weighed day delivers 274 g, 118 g and 97 g. Protein lands a few grams under its line; the carbohydrate stops at just over half of 219 g because a 35 g slice of bread and one 240 g potato are the day's only substantial starch; and fat runs well above its 56 g line because yolks, beef, almonds and the olive oil arrive with fat built in. The header tells you what the split intends; the plan tells you what this food delivers.",
    numbersPara:
      "Lunch is the day's summit at 842 kcal: 300 g of chicken breast alone bring 93 g of protein and 495 kcal, with the 240 g baked potato (223 kcal), salad and a 10 g pour of oil making up the rest. Dinner follows at 745 kcal on 172 g of beef (430 kcal) and 120 g of tuna. Breakfast (656 kcal) pairs 240 g of eggs with 120 g of whites and 120 g of cottage cheese, and the 258-kcal snack is 240 g of yogurt with 20 g of almonds (116 kcal).",
    faqs: [
      {
        q: "How do I physically eat 274 g of protein in a day?",
        a: "The plan spreads it across four meals and uses the densest lean sources: the lunch chicken alone brings 93 g, the beef and tuna at dinner carry the next largest share, and breakfast and the snack cover the rest. Eat the protein portion of each plate first, then the starch and vegetables, and keep the snack between meals rather than stacking it after dinner.",
      },
      {
        q: "Is it a problem that carbs reach only 118 g of the 219 g target?",
        a: "It is a fact of this food list, not an error: the starches are one slice of bread and one potato, and the rest of the carbohydrate comes from vegetables, yogurt and almonds. If you train hard and want the day closer to the header, add potato or bread in 5 g steps at a time and trim the beef to hold 2501 kcal; otherwise track the 118 g the plan actually provides.",
      },
      {
        q: "Why are eggs 240 g at breakfast — is that not a lot of yolk?",
        a: "Breakfast pairs whole eggs with 120 g of boiled egg whites so the protein rises faster than the fat; the yolks still bring most of the meal's fat, which is one reason the day's fat (97 g) sits above the split's 56 g. If you prefer fewer yolks, move grams from eggs to whites and re-weigh — the breakfast flex item is the bread, so hold that as printed unless the day total must move.",
      },
      {
        q: "Do I need supplements to reach this protein?",
        a: "No supplement is printed or needed: 274 g come from eggs, dairy, chicken, tuna and beef, and the meal planner totals them live. A shake can stand in for a serving on a busy day — match the protein it replaces and count its calories inside the 2501 — but it is a convenience, never a requirement of the system.",
      },
      {
        q: "With type 1 or type 2 diabetes, what should I review in this day?",
        a: "Treat the page as planning for healthy adults and take the figures to your physician: 118 g of carbohydrates spread across four meals, the 20 g of almonds in a fruit-free snack, and the timing of the 300 g chicken lunch against your medication schedule. The plan can be reshaped; the decision about it belongs to you and your physician.",
      },
    ],
    card1Pre:
      "At this level the protein anchor is 274 g inside 2501 kcal, and holding it is the only rule for customizing. The fastest way to rebuild around it is ",
    card1Mid:
      " — it builds the entire day again, item by item in grams, from your own calorie number, system and preferences (the AI generator is for paid subscribers, Premium and above). For manual gram-level control at no charge, the ",
    card1Post:
      " serves every visitor without an account — three meals free — and takes this plan's items (the 300 g of chicken, the 172 g of beef, the measured oils) at whatever grams you enter, re-totalling as you type.",
    card2Pre: "Should 2500 turn out to be more than your verified number, the ",
    card2Post:
      " is where to see that — your true age, weight, height and activity — and a lower result moves you one page down in this same system.",
    macrosPre:
      "The header and the weighed day answer different questions: the split's intent and the food's delivery. For any other split at 2500 calories, the ",
    macrosPost: " gives you the gram targets to copy.",
    closingNote:
      "Serving-weight rule for this plan: eggs weighed boiled, chicken and beef weighed cooked, potato weighed baked, yogurt and cottage cheese as sold — raw weights differ and do not match the print.",
  },

  "3000/high-protein": {
    levelGuide:
      "Three thousand calories on a 45% protein split is the largest day in this matrix, and its difficulty is volume, not appetite: 333 g of protein land inside 3000 kcal from food alone, and the portions prove it — 355 g of chicken breast, grilled, at lunch and 229 g of lean beef at dinner are the biggest servings of either food on any of these pages. Lunch (982 kcal) and dinner (942) are near twins, breakfast opens at 792 and the snack closes at 284. If your calorie calculator result is genuinely 3000, the plan is honest about what it asks of your plate.",
    systemGuide:
      "The 45/35/20 header at this level is 338 g of protein (1350 kcal), 263 g of carbs (1050 kcal) and 67 g of fat (600 kcal). The weighed foods total 333 g, 141 g and 114 g. Protein lands almost on its line; carbohydrate reaches little more than half of 263 g, since the starch is one 45 g slice of bread beside a 285 g potato; and fat is far above its line because 285 g of eggs, the beef, the almonds and the oil pours all bring fat with them. Read the header as the system's arithmetic and the plan as the real-food day — they are not meant to be identical.",
    numbersPara:
      "Breakfast alone carries 792 kcal — 285 g of boiled eggs (442 kcal) with 145 g of egg whites, 145 g of cottage cheese, the 45 g slice of bread and cucumber. Lunch reaches 982 kcal on 355 g of chicken breast (110 g of protein, 586 kcal), a 285 g baked potato and 10 g of olive oil. Dinner's 942 kcal rest on the 229 g beef portion (573 kcal), 145 g of tuna, 285 g of mixed vegetables and 5 g of oil, and the 284-kcal snack is 285 g of yogurt and 20 g of almonds.",
    faqs: [
      {
        q: "How do I get through 355 g of chicken and 229 g of beef in one day?",
        a: "Split the volume rather than shrinking it: the plan already spreads the protein over four meals, so the lunch chicken can be eaten in two sittings or moved partly to the snack slot, as long as its 355 g and the day's 3000 kcal are kept. Eat the protein first while you are hungry, drink with the meal, and let the vegetables and potato follow.",
      },
      {
        q: "Why is dinner 942 kcal when the beef is the flex item?",
        a: "The beef is the densest flex item in the day, so the solver uses it to close the calorie gap — which is why it is printed at 229 g rather than a round number. At 3000 that gap is large, and the beef absorbs it: 573 kcal from one item. If you trim anything by hand, trim here first, in grams, and watch the day total.",
      },
      {
        q: "The carb target is 263 g but the plan gives 141 g — should I add rice?",
        a: "Only if you want the day to match the header. The 141 g come from bread, potato, vegetables, yogurt and almonds, and the plan prints no rice. Adding a starch in 5 g weighed increments is a legitimate adjustment; keep the day at 3000 kcal by reducing the beef to pay for its calories, or accept the lower-carbohydrate day as printed.",
      },
      {
        q: "Will I gain fat on 3000 calories with this much protein?",
        a: "The level is meant for someone whose verified need is 3000 kcal — a large or very active adult — and the split does not change energy arithmetic. Weigh yourself weekly under the same conditions and read the trend; if it climbs faster than you intend over a few weeks, step down to the next level of this system rather than trimming protein.",
      },
      {
        q: "I take blood-pressure pills — is this a day to review first?",
        a: "Review it. The page is a reference day for healthy adults, and the figures that matter with blood-pressure medication are the sodium that arrives with canned tuna and cottage cheese, the 3000 kcal total and the 333 g of protein. Bring the printed plan to your physician; the seasoning, the level and the protein are theirs to confirm.",
      },
    ],
    card1Pre:
      "Customizing the largest day in the matrix starts from its two anchors — 3000 kcal and 333 g of protein — because everything else is negotiable. The quickest rebuild is ",
    card1Mid:
      " — it writes a full day in grams from your calorie number, system and food preferences (AI generation requires a paid plan, Premium and above). To edit the printed day by hand for free, open the ",
    card1Post:
      " — usable by any visitor without an account, with three meals on the free tier — and set the 355 g of chicken, the 229 g of beef and the 285 g of yogurt to your own weights while the totals build.",
    card2Pre: "A 3000-calorie target should be calculated, not assumed; if yours is an assumption, the ",
    card2Post:
      " corrects it — your real age, weight, height and activity — and a smaller figure points you to the next page down in this system.",
    macrosPre:
      "Two descriptions of one day sit on this page: the split as a header and the split as weighed food. To calculate a different split at 3000 calories, the ",
    macrosPost: " provides the gram figures.",
    closingNote:
      "The grams are serving weights — eggs boiled, meats cooked, potato baked — and at portion sizes this large a careless weighing costs more calories than it would on a smaller day.",
  },
};

export const CELLS_AR: Record<string, UniqueCellContent> = {
  "1200/high-protein": {
    levelGuide:
      "الـ1200 سعرة هي أصغر ميزانية في هذه المصفوفة، والنسخة عالية البروتين منها تنفقها بحذر شديد: ‏129 جم بروتين داخل 1200 سعرة، أي أن معظم ما في الطبق موجود ليقدّم بروتين لا لشيء آخر. الوجبات أربع صغيرة متقاربة — ‏306 سعرة فطورًا، و407 غداءً، و361 عشاءً، و126 وجبةً خفيفة — وأصغر الأصناف هي التي تكشف منطق اليوم: شريحة خبز أسمر وزنها 15 جم، وحصة لوز 10 جم فقط. قبل أن تلتزم بهذا المستوى تحقق من رقمك بحاسبة السعرات؛ فهو لمن وزنه خفيف جدًا أو نشاطه قريب من الصفر، وليس لكل من يريد نتيجة أسرع.",
    systemGuide:
      "اقرأ ترويسة 45/35/20 بوصفها حسابًا أولًا: ‏135 جم بروتين (540 سعرة)، و105 جم كربوهيدرات (420 سعرة)، و27 جم دهون (240 سعرة). ثم قارن بها ما تجمعه الأطعمة الموزونة فعلًا — ‏129 جم بروتين و54 جم كربوهيدرات و49 جم دهون — لتظهر لك الصورة الصادقة لهذا النظام عند هذا المستوى: البروتين يهبط قريبًا من هدفه، والكربوهيدرات لا تبلغ نصف سطرها لأن النشويات كلها شريحة خبز 15 جم وبطاطس مشوية 115 جم، والدهون تتجاوز سطرها لأن صفار البيض واللحم القليل الدهن واللوز تحمل دهنًا معها. الجدول يصف التوزيع، والخطة تصف الطبق.",
    numbersPara:
      "كثافة البروتين هي لعبة هذا اليوم بأكمله: صدر الدجاج المشوي (145 جم، 45 جم بروتين) هو أكبر حصة بروتين فيه، والبيض مع بياضه يضيفان 21 جم في الفطور، والجبنة القريش والتونة واللحم والزبادي تكمل الباقي حتى لا تخلوا وجبة من بروتين. الكربوهيدرات متواضعة عن قصد — ‏54 جم في اليوم كله تحملها البطاطس والخبز والخضار والزبادي — ودهون اليوم المضافة لا تتجاوز 5 جم زيت زيتون في الغداء ومثلها في العشاء (44 سعرة لكل منهما).",
    faqs: [
      {
        q: "كيف يتسع 129 جم بروتين داخل 1200 سعرة؟",
        a: "باختيار أقلّ مصادر البروتين دهنًا: بياض البيض إلى جانب البيض الكامل، وزبادي يوناني خالي من الدسم، وجبنة قريش، وصدر دجاج مشوي، وتونة معلبة بالماء، ولحم بقري قليل الدهن. كل صنف منها هو الصورة الأقل دهنًا في طعامه، فتتراكم الغرامات بدهن أقل بكثير مما تجلبه الصور العادية. لا مسحوق في الخطة؛ الكثافة تأتي من اختيار الطعام، والميزان هو من يحفظها.",
      },
      {
        q: "لماذا الخبز 15 جمًا فقط؟",
        a: "لأن الميزانية تُنفَق على البروتين أولًا. الخبز هو الصنف المرن في الفطور — أي الذي تعيد الخطة وزنه إن احتاج اليوم إلى الحركة — وعند هذا المستوى لا يحتاج أكثر من ذلك. فإن كان الفطور بلا خبز أكثر ثقيلًا عليك فخُذ غراماته من مكان آخر في اليوم بدل إضافتها فوق الإجمالي.",
      },
      {
        q: "هل للوجبة الخفيفة (126 سعرة) قيمة فعلية؟",
        a: "نعم؛ فهي 14 جم بروتين في 126 سعرة — ‏115 جم زبادي و10 جم لوز — وهي بذلك أكثف جزء في اليوم بروتينًا. اجعلها بين الغداء والعشاء أو بعده بحسب ما يحتاجه يومك، وحافظ على وزنها المطبوع؛ فبهذا المستوى لكل غرام وظيفة.",
      },
      {
        q: "ألن أشعر بالجوع على أطباق بهذا الصغر؟",
        a: "الخطة تبني أصغر ميزانية بأكبر حجم ممكن: 55 جم خيار و85 جم سلطة خضراء حجم بلا سعرات تقريبًا، والبروتين في كل وجبة أكثر ما يشبع فيها، وخضار العشاء (115 جم) تزيد الامتلاء. يبقى الجوع احتمالًا حقيقيًا عند هذا الرقم؛ فإن استمر فالإشارة إلى إعادة النظر في المستوى نفسه بحاسبة السعرات، لا إلى تقليل الغرامات المطبوعة.",
      },
      {
        q: "أنا حامل أو مرضع — هل لي اتباع يوم الـ1200 سعرة؟",
        a: "هذه الصفحة تخطيط عام لبالغين أصحاء وليست خطة حمل. خذي اليوم المطبوع — ‏1200 سعرة و129 جم بروتين — إلى طبيبك ودعيه يحدد مستوى السعرات وهدف البروتين لهذه المرحلة؛ فالخطة هنا مادة نقاش لا قرار.",
      },
    ],
    card1Pre:
      "احفظ رقمين عند إعادة بناء هذا اليوم: ‏1200 سعرة ومرساة البروتين 129 جم — فلا مجال هنا للانزلاق. أقرب طريق: ",
    card1Mid:
      " — يعيد بناء اليوم كله بالغرامات من رقمك وتفضيلاتك الطعامية (التوليد بالذكاء الاصطناعي يتطلب اشتراكًا مدفوعًا — بريميوم فأعلى). ولمن يريد التحكم غرامًا غرامًا بلا مقابل فليفتح ",
    card1Post:
      " — يستخدمه كل زائر بلا حساب، وثلاث وجبات في المستوى المجاني — ليُدخل 145 جم دجاج و115 جم زبادي وغرامات الزيت عنده هو حتى يستقر الإجمالي الحيّ على الهدف.",
    card2Pre: "وإن كان 1200 تخمينًا لا رقمًا متحققًا فإن ",
    card2Post:
      " تحسمه أولًا: وزن وطول وعمر ونشاط بصدق؛ وإن جاء الرقم أعلى بمستوى فالصفحة المجاورة في المكتبة نفسها هي موضعك.",
    macrosPre:
      "الجدول أعلاه حساب التوزيع، واليوم المطبوع ما تقدمه الأطعمة فعلًا؛ وإن أردت رؤية توزيع آخر عند 1200 سعرة فإن ",
    macrosPost: " تطبع أي نسخة بغرامات قابلة للنسخ.",
    closingNote:
      "كل وزن هنا وزن الطعام كما يُقدَّم: البيض مسلوق، والدجاج واللحم مطبوخان، والبطاطس مشوية — فزِن الطعام في الطبق لا نيئًا في المقلاة.",
  },

  "1500/high-protein": {
    levelGuide:
      "يوم الـ1500 سعرة عالي البروتين هو منطقة العمل الشائعة لمن يفقد الدهن: عجز معتدل يُبقي 165 جم بروتين داخل 1499 سعرة، وهذا بيت القصيد في النظام حين تنزل السعرات. وشكل اليوم شبه متناظر: ‏الغداء 497 سعرة والعشاء 468 طبقان متوأمان، والفطور يفتتح بـ390 والوجبة الخفيفة تغلق بـ144، فيمكن أكل هذا اليوم على المائدة نفسها كل أيام الأسبوع. تأكد أولًا أن 1500 رقمك فعلًا؛ فالبنية لا تؤتي ثمارها إلا عند المستوى الصحيح.",
    systemGuide:
      "ترويسة 45/35/20 عند هذا المستوى: ‏169 جم بروتين (675 سعرة) و131 جم كربوهيدرات (525 سعرة) و33 جم دهون (300 سعرة). وإن وضعت بجانبها ما تجمعه الأطعمة الموزونة — ‏165 جم بروتين و69 جم كربوهيدرات و60 جم دهون — ظهر الفارق: البروتين يبتعد عن سطره بغرامات قليلة، والكربوهيدرات تقف قرب نصف هدفها لأن النشويات على الطبق شريحة خبز 20 جم وبطاطس مشوية 145 جم، والدهون تتجاوز حدودها لأن دهن الصفار واللحم وزيت الزيتون يأتي معها. الرقمان صادقان معًا: الأول يصف التوزيع والثاني يصف الطعام.",
    numbersPara:
      "وجبتان رئيسيتان تحملان هذا اليوم بالتساوي تقريبًا: الغداء 497 سعرة من 180 جم صدر دجاج مشوي (56 جم بروتين) وبطاطس مشوية و5 جم زيت زيتون، والعشاء 468 سعرة من 105 جم لحم بقري قليل الدهن و70 جم تونة وخضار مشكلة مطبوخة. الفطور (390 سعرة) هو الطبق الأصغر وفيه ثلاثة مصادر بروتين: البيض وبياضه والجبنة القريش؛ والوجبة الخفيفة (144 سعرة) زبادي و10 جم لوز. والمحرك يغلق حساب اليوم على 1499 سعرة عبر اللحم وحده.",
    faqs: [
      {
        q: "لماذا يتقارب الغداء والعشاء في هذه الخطة؟",
        a: "لأن المحرك يحجّم قالب الطعام نفسه على المستوى ثم يسدّ فارق السعرات عبر صنف واحد هو اللحم؛ فيأتي الغداء 497 سعرة والعشاء 468، طبقان متساويان تقريبًا يناسبان من يريد وجبتيه الرئيسيتين بحجم واحد ولا يرغب في جلسة طعام واحدة ضخمة.",
      },
      {
        q: "هدف الكربوهيدرات 131 جم والخطة لا تتجاوز 69 جم — أيّهما أحسب؟",
        a: "احسب ما تأكله: ‏69 جم هي ما تقدمه الأطعمة المطبوعة. أما 131 جم فهي سطر الـ35% في التوزيع، وقائمة الطعام هذه لا تبلغه لأن حصص النشويات فيها صغيرة. إن أردت اليوم أقرب إلى الترويسة فزد البطاطس أو الخبز بالوزن وخصم سعراتها من اللحم؛ وإن كان يوم الكربوهيدرات الأقل يناسبك فالخطة تطبعه لك أصلًا.",
      },
      {
        q: "هل أستبدل التونة المعلبة بسمك طازج؟",
        a: "نعم مع حفظ الدور: بروتين قليل الدهن بكثافة قريبة، يُوزن مطبوخًا. سبعون جرامًا من التونة بالماء تقدم 81 سعرة و18 جم بروتين؛ وليكن البديل قريبًا من الرقمين وإلا تحرك إجمالي اليوم. أبقِ الخضار المشكلة و5 جم زيت كما طُبعا وأعد وزن البروتين.",
      },
      {
        q: "هل 10 جم لوز حصة حقيقية؟",
        a: "هي 58 سعرة، وصغيرة عن قصد عند هذا المستوى لأن المكسرات أكثر جزء في الوجبة الخفيفة كثافةً سعرية. الزبادي يقوم بعمل البروتين (15 جم) واللوز يضيف قرمشة وقليلًا من الدهن. زِنه ولا تفرغه يدويًا؛ فحصة مضاعفة تعني 58 سعرة غير محسوبة في يوم إجماليه 1499 سعرة.",
      },
      {
        q: "أتناول أدوية للسكري من النوع الثاني — هل أبدأ هذا اليوم مباشرة؟",
        a: "اليوم مرجع تخطيط لبالغين أصحاء لا وصفة. ومع أدوية خفض السكر فإن الرقمين المهمين هما 69 جم كربوهيدرات موزعة على أربع وجبات و165 جم بروتين؛ ضعهما أمام طبيبك قبل الفطور الأول، ودع الخطة تتبع قراره لا العكس.",
      },
    ],
    card1Pre:
      "إعادة بناء هذا اليوم تعني حماية خط البروتين 165 جم مع بقاء الإجمالي 1499 سعرة. أقصر طريق: ",
    card1Mid:
      " — يولّد يومًا جديدًا بالغرامات من رقم سعراتك ونظامك وتفضيلاتك (مولّد الذكاء الاصطناعي ميزة مدفوعة — بريميوم فأعلى). ومن فضّل تحريك الأصناف واحدًا واحدًا فـ ",
    card1Post:
      " مجاني لكل زائر بلا حساب — ثلاث وجبات مجانًا — ويجمع لك 180 جم دجاج و105 جم لحم والزيوت عندما تدخل غراماتك أنت.",
    card2Pre: "غير متأكد أن 1500 مستواك؟ إن ",
    card2Post:
      " تجيب قبل أي وزن: أدخل العمر والطول والوزن والنشاط بصدق، وإن جاء الرقم في مستوى مجاور فالمكتبة تحمل هذا النظام هناك أيضًا.",
    macrosPre:
      "جدول يصف التوزيع وآخر يصف الطعام؛ وإذا أردت اختبار نسب مختلفة عند 1500 سعرة فإن ",
    macrosPost: " تعيد الغرامات لأي نسخة تحددها.",
    closingNote:
      "كل الأوزان كما يصل الطعام إلى الطبق — مسلوقًا أو مشويًا أو مخبوزًا — فاللحم والدجاج يوزنان مطبوخين والخبز كما يُقطَّع.",
  },

  "1800/high-protein": {
    levelGuide:
      "الـ1800 سعرة هي الدرجة الوسطى في المصفوفة، وعند ضبط النظام على البروتين العالي تكون أدنى مستوى يتوقف فيه اليوم عن الإحساس بالحرمان: ‏196 جم بروتين داخل 1798 سعرة، وغداء (583) وعشاء (562) متقاربان، وفطور يفتتح بـ466 ووجبة خفيفة كبرت إلى 187 سعرة مع 15 جم لوز. الأطعمة نفسها في المستويات الأدنى — بيض ودجاج ولحم وتونة وألبان — لكن الحصص أكبر. لكثير من البالغين هذا مستوى يُعاش معه لا يُحتمل؛ تحقق منه بحاسبة السعرات ثم دع اتجاه وزنك الأسبوعي يؤكده.",
    systemGuide:
      "عند هذا المستوى تتحول نسب 45/35/20 إلى: ‏203 جم بروتين (810 سعرة) و158 جم كربوهيدرات (630 سعرة) و40 جم دهون (360 سعرة). واليوم الموزون يهبط على 196 و84 و73 جم على الترتيب. اقرأ ذلك بصدق: البروتين أقل من ترويسته ببضع غرامات، والكربوهيدرات دون سطرها بكثير لأن النشويات الحقيقية شريحة خبز 25 جم وبطاطس 170 جم فقط، والدهون تقارب ضعف ترويستها لأن صفار البيض واللحم واللوز وغرامات زيت الزيتون تحمل دهنًا لم يخصصه التوزيع. الترويسة تصف النظام، والخطة تصف ما تفعله هذه الأطعمة.",
    numbersPara:
      "الغداء أكبر وجبة بـ583 سعرة: ‏215 جم صدر دجاج مشوي تقدم وحدها 67 جم بروتين، ومعها البطاطس المشوية (158 سعرة) و5 جم زيت زيتون. ويتبعه العشاء بـ562 سعرة من 130 جم لحم بقري قليل الدهن (325 سعرة) و85 جم تونة و170 جم خضار مشكلة. وفطور الـ466 سعرة يجمع 170 جم بيض و85 جم بياض والجبنة القريش والخبز والخيار، والوجبة الخفيفة (187 سعرة) زبادي 170 جم مع 15 جم لوز (87 سعرة).",
    faqs: [
      {
        q: "أي صنف يعدّله المحرك ليصيب 1798 سعرة؟",
        a: "لكل وجبة صنف مرن معيّن — الخبز في الفطور والبطاطس في الغداء واللحم في العشاء والزبادي في الوجبة الخفيفة — والمحرك يوجّه فارق السعرات المتبقي إلى أكثفها، وهو اللحم. فإذا عدّلت اليوم بيدك فاللحم هو الموضع الطبيعي للزيادة والنقصان، كما يفعل المحرك تمامًا.",
      },
      {
        q: "هل أحتاج مخفوق بروتين للوصول إلى 196 جم؟",
        a: "لا؛ اليوم كله طعام: البيض وبياضه والجبنة القريش والزبادي والدجاج والتونة واللحم تحمل الـ196 جم موزعة بحيث تشارك كل وجبة بسهم (44 جم فطورًا و72 غداءً و60 عشاءً و20 في الوجبة الخفيفة).",
      },
      {
        q: "لماذا تبلغ الدهون 73 جم والتوزيع يقول 40 جم؟",
        a: "لأن النسب حساب على السعرات لا وصفة طبخ: ما إن يأتي البروتين من طعام كامل — صفار البيض واللحم واللوز — حتى يصحبه دهنه، ثم يضيف زيت الزيتون 88 سعرة أخرى بين الغداء والعشاء. فإن كان رقم دهون أدنى مهمًا لك فأدواتك غرامات الزيت وحصة اللوز؛ وكل تغيير منهما يحرك إجمالي اليوم فأعد الوزن بعده.",
      },
      {
        q: "هل تكفي بطاطس الغداء (170 جم) كربوهيدرات للتدريب؟",
        a: "تقدم 36 جم كربوهيدرات، واليوم كله 84 جم — تكفي لجلسات خفيفة وتبدو قليلة لأيام الأرجل الثقيلة. جواب الخطة هو البطاطس نفسها: فهي الصنف المرن في الغداء، فزيادتها بخطوات 5 جم موزونة هي التعديل المقصود، ويدفع اللحم السعرات من جديد إن وجب أن يبقى اليوم على 1798 سعرة.",
      },
      {
        q: "أتناول أدوية لضغط الدم — ما الذي أراجعه قبل هذا اليوم؟",
        a: "تعامل مع الصفحة قالبًا لبالغين أصحاء لا نصيحة. ومع أدوية الضغط فإن ما يستحق المراجعة هو التونة المعلبة (بالماء لكنها معلبة) والجبنة القريش وغرامات زيت الزيتون المقاسة، إلى جانب 196 جم بروتين؛ ضع اليوم المطبوع أمام طبيبك ودع التوابل والمستوى يتبعان توجيهه.",
      },
    ],
    card1Pre:
      "حافظ على البروتين قريبًا من 196 جم واليوم قريبًا من 1798 سعرة، ويمكن لبقية الخطة أن تدور حول أسبوعك. الطريق المباشر: ",
    card1Mid:
      " — يعيد بناء اليوم كاملًا بالغرامات من مستوى سعراتك ونظامك وتفضيلاتك (التوليد بالذكاء الاصطناعي قصر على المشتركين المدفوعين — بريميوم فأعلى). ولتعديل صنف واحد في كل مرة بلا تكلفة استخدم ",
    card1Post:
      " — مفتوح لكل زائر بلا حساب وثلاث وجبات له في الإصدار المجاني — فأدخل 215 جم دجاج و130 جم لحم و15 جم لوز بأوزانك أنت بينما تتحدث الإجماليات لحظيًا.",
    card2Pre: "إذا كان 1800 تقديرًا لا حاجة مقيسة فدع ",
    card2Post:
      " تتحقق منه أولًا: مدخلات صادقة في العمر والطول والوزن والنشاط، ونتيجة مختلفة توجهك إلى الصفحة المجاورة في هذا النظام.",
    macrosPre:
      "جدول التوزيع واليوم الموزون يحكيان الحكاية من جهتين؛ ولتجربة نسب أخرى عند 1800 سعرة فإن ",
    macrosPost: " تحوّل أي توزيع إلى غرامات تنسخها.",
    closingNote:
      "الأوزان للطعام كما يُقدَّم: البيض بعد سلقته، والدجاج واللحم بعد طبخهما، والبطاطس بعد شويها، والخضار بعد طهيها — والوزن النيء لا يطابق المطبوع.",
  },

  "2000/high-protein": {
    levelGuide:
      "الـ2000 سعرة هي المستوى الذي حُجّمت منه بقية المصفوفة، وفي نسخته عالية البروتين تظهر وجبة متقدمة بوضوح: ‏الغداء 690 سعرة، وهو أول مستوى يتضاعف فيه زيت الغداء إلى 10 جم (88 سعرة) ويبلغ فيه صدر الدجاج 240 جم. خلفه الفطور (525) والعشاء (587) والوجبة الخفيفة (199)، ويغلق اليوم على 2001 سعرة بها 216 جم بروتين. إن كان رقمك المتحقق 2000 وأردت أن يذهب معظمها إلى البروتين فهذا يومك؛ وإن كان رقمك تخمينًا فتحقق منه أولًا.",
    systemGuide:
      "بضرب نسب 45/35/20 في 2000 سعرة تحصل على الترويسة المجاورة للخطة: ‏225 جم بروتين (900 سعرة) و175 جم كربوهيدرات (700 سعرة) و44 جم دهون (400 سعرة). أما الأطعمة نفسها فتجمع 216 و94 و81 جم. فالقراءة الصادقة لهذه الصفحة رقمان لكل مغذٍّ: بروتين يهبط قليلًا تحت ترويسته، وكربوهيدرات لا تتجاوز نصف سطرها الـ175 جم لأن النشويات شريحة خبز 30 جم وبطاطس 190 جم، ودهون تتجاوز ترويستها بكثير لأن الصفار واللحم واللوز وزيت الزيتون تحمل دهنها معها.",
    numbersPara:
      "اقرأ اليوم من أكبر طبق فيه إلى الخارج. الغداء 690 سعرة: ‏240 جم صدر دجاج مشوي (74 جم بروتين) وبطاطس مشوية 190 جم (177 سعرة) وسلطة خضراء و10 جم زيت. والعشاء 587 سعرة يقوم على 131 جم من اللحم البقري قليل الدهن و95 جم تونة إلى جانب 190 جم خضار مشكلة و5 جم زيت. والفطور (525 سعرة) فيه 190 جم بيض و95 جم بياض والجبنة القريش والخبز؛ والوجبة الخفيفة (199 سعرة) 190 جم زبادي و15 جم لوز. اللحم وحده المطبوع بغرامات مفردة لأنه الصنف الذي يسدّ به المحرك فارق السعرات.",
    faqs: [
      {
        q: "لماذا يقفز الغداء إلى 690 سعرة عند هذا المستوى؟",
        a: "لأن أمرين يتغيران معًا: زيت الغداء يتضاعف من 5 جم إلى 10 جم (من 44 إلى 88 سعرة)، وصدر الدجاج يبلغ 240 جم. فيحمل الغداء أعلى بروتين (74 جم من الدجاج وحده) وأعلى طاقة في منتصف النهار. فإن كان تدريبك مسائيًا فبدّل غرامات الزيت بين الغداء والعشاء بدل زيادة أي منهما.",
      },
      {
        q: "الترويسة تقول 175 جم كربوهيدرات والخطة 94 جم — ماذا أفعل؟",
        a: "اعرف أي رقم تتعقبه. الـ175 جم حساب التوزيع، والـ94 جم ما تقدمه الخبز والبطاطس والخضار والزبادي واللوز فعلًا. وإن أردت اليوم أقرب إلى الترويسة فالبطاطس والخبز هما الصنفان المرنان اللذان يضيفان الكربوهيدرات بزيادات 5 جم تُوزن كل منها، ويدفع اللحم السعرات ليبقى اليوم على 2001 سعرة.",
      },
      {
        q: "هل 216 جم بروتين كثيرة ليوم واحد؟",
        a: "الخطة تطبعها بوصفها رقم الـ45% لبالغ صحي عند 2000 سعرة، وتوزعها على أربع وجبات لا على وجبة واحدة، فيحمل الغداء النصيب الأكبر والوجبة الخفيفة الأصغر. وأما ملاءمتها لك فليست من شأن الصفحة: يتيح لك مخطط الوجبات خفضها مع تثبيت سعرات اليوم إن كان الرقم الأقل هو ما اتفقت عليه مع طبيبك.",
      },
      {
        q: "هل أنقل الوجبة الخفيفة إلى ما قبل التدريب؟",
        a: "الوجبة الخفيفة 199 سعرة — ‏190 جم زبادي يوناني خالي الدسم و15 جم لوز — وموضعها في اليوم قرارك. أكلتها قبل التدريب كانت حصة بروتين خفيفة، وأكلتها متأخرة أبقت بروتينًا في آخر اليوم. حافظ على غراماتها كما طُبعت وعلى عدد الوجبات الأربع.",
      },
      {
        q: "لديّ تشخيص في الكلى — هل أتبع يومًا بـ216 جم بروتين؟",
        a: "لا استنادًا إلى هذه الصفحة. اليوم مرجع لبالغين أصحاء، وتشخيص الكلى يجعل سطر البروتين أول رقم تناقشه مع طبيبك — ‏216 جم من الطعام على الوجبات الأربع — مع إجمالي 2001 سعرة. خذ الخطة المطبوعة إلى ذلك الحوار ودع مستوى البروتين يُحدَّد هناك.",
      },
    ],
    card1Pre:
      "مرساتان تمسكان هذه الصفحة: ‏2001 سعرة و216 جم بروتين. احفظهما ويمكن تشكيل اليوم حول جدولك؛ أسرع بداية: ",
    card1Mid:
      " — يولّد يومًا كاملًا بالغرامات من رقم سعراتك ونظامك المختار وتفضيلاتك في الطعام (التوليد بالذكاء الاصطناعي ضمن المستويات المدفوعة — بريميوم فأعلى). وللتحرير اليدوي الدقيق المجاني فإن ",
    card1Post:
      " يعمل لكل زائر بلا حساب — ويشمل الاستخدام المجاني ثلاث وجبات — فتدخل 240 جم دجاج و131 جم لحم و10 جم زيت الغداء بأوزانك وتراقب اليوم يُجمع من جديد.",
    card2Pre: "إن كان 2000 رقمًا دائريًا اخترته لا رقمًا حسبته فإن ",
    card2Post:
      " تستبدل التخمين: عمر ووزن وطول ونشاط بصدق، ونتيجة مغايرة توجهك إلى الصفحة التالية في هذا النظام.",
    macrosPre:
      "الترويسة أعلاه هي التوزيع حسابًا، وخطة اليوم هي التوزيع طعامًا. ولتجربة توزيع آخر عند 2000 سعرة فإن ",
    macrosPost: " تحوّله إلى غرامات تنسخها مباشرة إلى المخطط.",
    closingNote:
      "قراءات الميزان للطعام المطبوخ أو الجاهز للأكل: البيض بعد السلق، والدجاج واللحم مطبوخين، والبطاطس بعد الشوي — فزِن ما تقدمه.",
  },

  "2500/high-protein": {
    levelGuide:
      "الـ2500 سعرة مع 45% منها بروتين يومٌ يُبنى بالشوكة: ‏274 جم بروتين داخل 2501 سعرة من طعام كامل وحده — ‏240 جم بيض مسلوق فطورًا، و300 جم صدر دجاج مشوي غداءً، و172 جم من اللحم قليل الدهن و120 جم تونة عشاءً. الوجبات الرئيسية الثلاث كبيرة كلها (656 و842 و745 سعرة)، والوجبة الخفيفة تبلغ 258 سعرة مع 20 جم لوز. هذا مستوى من تعطيه حاسبة السعرات 2500 بصدق؛ البروتين هو الغاية والحجم هو الثمن.",
    systemGuide:
      "عند 2500 سعرة تُقرأ ترويسة 45/35/20 هكذا: ‏281 جم بروتين (1125 سعرة) و219 جم كربوهيدرات (875 سعرة) و56 جم دهون (500 سعرة). واليوم الموزون يقدم 274 و118 و97 جم. فالبروتين يبتعد عن سطره بغرامات قليلة، والكربوهيدرات تقف على نحو نصف الـ219 جم لأن النشويات الجوهرية شريحة خبز 35 جم وبطاطس 240 جم فقط، والدهون تتجاوز سطرها الـ56 جم بكثير لأن الصفار واللحم واللوز والزيت كلها تأتي بدهن مدمج فيها. الترويسة تقول ما يقصده التوزيع، والخطة تقول ما يقدمه هذا الطعام.",
    numbersPara:
      "الغداء قمة اليوم بـ842 سعرة: ‏300 جم صدر دجاج مشوي تجلب وحدها 93 جم بروتين و495 سعرة، ومعها بطاطس مشوية 240 جم (223 سعرة) وسلطة خضراء و10 جم من الزيت. ويتبعه العشاء بـ745 سعرة من 172 جم لحم (430 سعرة) و120 جم تونة. والفطور (656 سعرة) فيه 240 جم بيض و120 جم بياض و120 جم جبنة قريش؛ والوجبة الخفيفة (258 سعرة) 240 جم زبادي و20 جم لوز (116 سعرة).",
    faqs: [
      {
        q: "كيف آكل 274 جم بروتين في يوم واحد عمليًا؟",
        a: "الخطة توزعها على أربع وجبات وتختار أكثف المصادر قليلة الدهن: دجاج الغداء وحده 93 جم، ولحم العشاء وتونته النصيب الأكبر التالي، والفطور والوجبة الخفيفة يغطيان الباقي. ابدأ كل طبق بجزء البروتين ثم تناول النشويات والخضار، واجعل الوجبة الخفيفة بين الوجبات لا مكدسة بعد العشاء.",
      },
      {
        q: "هل مشكلة ألا تتجاوز الكربوهيدرات 118 جم من هدف 219 جم؟",
        a: "هي حقيقة قائمة الطعام هذه لا خطأ فيها: النشويات شريحة خبز واحدة وبطاطس واحدة، وبقية الكربوهيدرات تأتي من الخضار والزبادي واللوز. فإن كنت تتدرب بقوة وأردت اليوم أقرب إلى ترويسته فزد البطاطس أو الخبز بمقدار 5 جم في كل مرة وقلّص اللحم ليبقى اليوم 2501 سعرة؛ وإلا فتعقّب الـ118 جم التي تقدمها الخطة فعلًا.",
      },
      {
        q: "البيض 240 جم في الفطور — أليس في ذلك صفار كثير؟",
        a: "يجمع الفطور بين البيض الكامل و120 جم بياض مسلوق كي يرتفع البروتين أسرع من الدهن؛ ومع ذلك يأتي معظم دهن الوجبة من الصفار، وهو أحد أسباب وقوع دهون اليوم (97 جم) فوق سطر التوزيع الـ56 جم. فإن فضّلت صفارًا أقل فانقل غرامات من البيض إلى البياض وأعد الوزن — والصنف المرن في الفطور هو الخبز فأبقه كما طُبع إلا إذا لزم تحريك إجمالي اليوم.",
      },
      {
        q: "هل أحتاج مكملات للوصول إلى هذا البروتين؟",
        a: "لا مكمل في الخطة ولا حاجة إليه: ‏274 جم تأتي من البيض والألبان والدجاج والتونة واللحم، ومخطط الوجبات يجمعها لك لحظيًا. المخفوق قد يحل محل حصة في يوم انشغال — طابق بروتين الحصة التي يستبدلها واحسب سعراته داخل الـ2501 — لكنه تسهيل لا شرط في النظام.",
      },
      {
        q: "مع السكري من النوع الأول أو الثاني — ما الذي أراجعه في هذا اليوم؟",
        a: "تعامل مع الصفحة تخطيطًا عامًّا لبالغين أصحاء وخذ أرقامها إلى طبيبك: ‏118 جم كربوهيدرات موزعة بين أربع وجبات، و20 جم لوز في وجبة خفيفة بلا فاكهة، وتوقيت غداء الـ300 جم دجاج بالنسبة إلى مواعيد أدويتك. يمكن تشكيل الخطة من جديد؛ أما القرار عليها فبينك وبين طبيبك.",
      },
    ],
    card1Pre:
      "عند هذا المستوى مرساة البروتين 274 جم داخل 2501 سعرة، وحفظها القاعدة الوحيدة للتخصيص. أسرع إعادة بناء حولها: ",
    card1Mid:
      " — يعيد حل يوم كامل بالغرامات من رقمك ونظامك وتفضيلاتك (ميزة التوليد بالذكاء الاصطناعي للمشتركين المدفوعين — بريميوم فأعلى). وللتحكم اليدوي بالغرامات بلا مقابل فإن ",
    card1Post:
      " يخدم كل زائر بلا حساب — وثلاث وجبات من دون دفع — ويستقبل أصناف هذه الخطة (300 جم دجاج و172 جم لحم والزيوت المقاسة) بالغرامات التي تدخلها أنت ويجمعها من جديد أثناء الكتابة.",
    card2Pre: "وإن تبيّن أن 2500 أكثر من رقمك المتحقق ف ",
    card2Post:
      " موضع معرفة ذلك: عمر ووزن وطول ونشاط بصدق؛ ونتيجة أدنى تنقلك صفحة واحدة إلى أسفل في النظام نفسه.",
    macrosPre:
      "الترويسة واليوم الموزون يجيبان عن سؤالين مختلفين: قصد التوزيع وما يقدمه الطعام. ولتوزيع آخر عند 2500 سعرة فإن ",
    macrosPost: " تعطيك غرامات الهدف لتنسخها.",
    closingNote:
      "قاعدة وزن التقديم في هذه الخطة: البيض يوزن مسلوقًا، والدجاج واللحم مطبوخين، والبطاطس مشوية، والزبادي والجبنة القريش كما يُباعان — الأوزان النيئة تختلف ولا تطابق المطبوع.",
  },

  "3000/high-protein": {
    levelGuide:
      "الـ3000 سعرة على توزيع بروتينه 45% هي أكبر يوم في هذه المصفوفة، وصعوبتها الحجم لا الشهية: ‏333 جم بروتين داخل 3000 سعرة من الطعام وحده، والحصص تشهد بذلك — ‏355 جم صدر دجاج مشوي غداءً و229 جم من لحم البقر قليل الدهن عشاءً هما أكبر حصتين لهما في هذه الصفحات كلها. الغداء (982 سعرة) والعشاء (942) متقاربان، والفطور يفتتح بـ792 والوجبة الخفيفة تغلق بـ284. إن كانت حاسبة السعرات تعطيك 3000 بصدق فالخطة صريحة فيما تطلبه من طبقك.",
    systemGuide:
      "ترويسة 45/35/20 عند هذا المستوى: ‏338 جم بروتين (1350 سعرة) و263 جم كربوهيدرات (1050 سعرة) و67 جم دهون (600 سعرة). والأطعمة الموزونة تجمع 333 و141 و114 جم. فالبروتين يهبط على سطره تقريبًا، والكربوهيدرات لا تتجاوز نحو نصف الـ263 جم لأن النشويات شريحة خبز 45 جم وبطاطس 285 جم، والدهون تعلو سطرها كثيرًا لأن 285 جم بيض واللحم واللوز وزيت الزيتون كلها تأتي بدهنها. اقرأ الترويسة حسابًا للنظام والخطة يومًا من طعام حقيقي؛ وليس مقصودًا أن يتطابقا.",
    numbersPara:
      "الفطور وحده يحمل 792 سعرة — ‏285 جم بيض مسلوق (442 سعرة) مع 145 جم بياض و145 جم جبنة قريش وشريحة الخبز 45 جم والخيار. والغداء يبلغ 982 سعرة من 355 جم صدر دجاج مشوي (110 جم بروتين، 586 سعرة) وبطاطس مشوية 285 جم و10 جم زيت زيتون. والعشاء 942 سعرة يقوم على حصة اللحم 229 جم (573 سعرة) و145 جم تونة و285 جم خضار مشكلة و5 جم زيت، والوجبة الخفيفة (284 سعرة) 285 جم زبادي و20 جم لوز.",
    faqs: [
      {
        q: "كيف أتجاوز 355 جم دجاج و229 جم لحم في يوم واحد؟",
        a: "قسّم الحجم ولا تقلّصه: الخطة توزع البروتين على أربع وجبات أصلًا، فيمكن أكل دجاج الغداء على جلستين أو نقل بعضه إلى موضع الوجبة الخفيفة ما دامت الـ355 جم وإجمالي الـ3000 سعرة محفوظين. ابدأ بالبروتين وأنت جائع، واشرب مع الوجبة، ودع الخضار والبطاطس تأتي بعده.",
      },
      {
        q: "لماذا العشاء 942 سعرة واللحم هو الصنف المرن؟",
        a: "اللحم أكثف الأصناف المرنة في اليوم، لذلك يستخدمه المحرك لسدّ فارق السعرات — ولهذا طُبع على 229 جم لا على رقم مدوّر. وعند 3000 يكون الفارق كبيرًا فيمتصه اللحم: ‏573 سعرة من صنف واحد. فإن قلّصت شيئًا بيدك فابدأ من هنا بالغرامات وراقب إجمالي اليوم.",
      },
      {
        q: "هدف الكربوهيدرات 263 جم والخطة تقدم 141 جم — هل أضيف أرزًا؟",
        a: "فقط إن أردت أن يطابق اليوم ترويسته. الـ141 جم تأتي من الخبز والبطاطس والخضار والزبادي واللوز، ولا أرز في الخطة. إضافة نشوية على دفعات من 5 جم تعديل مشروع؛ وحافظ على 3000 سعرة بإنقاص اللحم بما يعادل سعراتها، أو اقبل يوم الكربوهيدرات الأقل كما طُبع.",
      },
      {
        q: "هل أزيد دهنًا على 3000 سعرة بهذا القدر من البروتين؟",
        a: "المستوى مقصود لمن حاجته المتحققة 3000 سعرة — بالغ كبير أو شديد النشاط — والتوزيع لا يغير حساب الطاقة. زِن نفسك أسبوعيًا في الظروف نفسها واقرأ الاتجاه؛ فإن صعد أسرع مما تريد على مدى أسابيع فانزل إلى المستوى التالي في هذا النظام بدل تقليل البروتين.",
      },
      {
        q: "أتناول أدوية ضغط الدم — هل هذا يوم يحتاج مراجعة أولًا؟",
        a: "راجعه. الصفحة يوم مرجعي لبالغين أصحاء، والأرقام المهمة مع أدوية الضغط هي الصوديوم الذي يأتي مع التونة المعلبة والجبنة القريش، وإجمالي 3000 سعرة، والـ333 جم بروتين. خذ الخطة المطبوعة إلى طبيبك؛ فالتوابل والمستوى والبروتين من اختصاصه.",
      },
    ],
    card1Pre:
      "تخصيص أكبر يوم في المصفوفة يبدأ من مرساتيه — ‏3000 سعرة و333 جم بروتين — لأن كل ما عداه قابل للتفاوض. أقرب سبيل إلى ذلك: ",
    card1Mid:
      " — يكتب يومًا كاملًا بالغرامات من سعراتك أنت ونظامك ومن أصناف الطعام التي تحبها (التوليد بالذكاء الاصطناعي يستلزم اشتراكًا مدفوعًا — بريميوم فأعلى). ولتحرير اليوم المطبوع يدويًا مجانًا افتح ",
    card1Post:
      " — متاح لكل زائر من دون تسجيل، بثلاث وجبات مجانية — فاضبط 355 جم دجاج و229 جم لحم و285 جم زبادي على أوزانك أنت بينما تُبنى الإجماليات.",
    card2Pre: "هدف الـ3000 سعرة ينبغي أن يُحسب لا أن يُفترض؛ وإن كان افتراضًا فإن ",
    card2Post:
      " تصححه — وزنك وطولك وعمرك ونشاطك بصدق — ورقم أدنى منه يدلك على الصفحة التالية إلى أسفل في هذا النظام.",
    macrosPre:
      "وصفان ليوم واحد في هذه الصفحة: التوزيع ترويسةً والتوزيع طعامًا موزونًا. ولحساب توزيع آخر عند 3000 سعرة فإن ",
    macrosPost: " تقدم أرقام الغرامات.",
    closingNote:
      "الغرامات أوزان تقديم — البيض مسلوق واللحوم مطبوخة والبطاطس مشوية — وفي حصص بهذا الحجم يكون الوزن المتهاون أغلى سعرات مما يكون في يوم أصغر.",
  },
};
