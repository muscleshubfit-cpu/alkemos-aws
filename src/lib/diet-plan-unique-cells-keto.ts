/**
 * DIET-PLAN UNIQUE CELLS — the KETO system (split 25/5/70), the cells not
 * covered by batch 0: EN 1200 / 1500 / 1800 / 2000 / 3000 and AR 1200 /
 * 1500 / 1800 / 2000 / 2500 / 3000 (batch 0 already holds EN 2500/keto).
 *
 * Laws followed (work/BRIEF-matrix-cells.md):
 *   - every number is the engine's printed solve for the cell
 *     (work/matrix-engine.json — dayKcal, meals[].kcal, items, targets,
 *     dayMacros, targetsKcal); no invented rates, studies or percentages;
 *   - the target-vs-plate distance (real-food protein above the split line,
 *     fat below it) is stated honestly on every cell;
 *   - one medical-safety FAQ per cell with distinct wording — always
 *     "general planning for healthy adults; bring the printed numbers to
 *     your physician", never advice;
 *   - MSA Arabic with zero Latin letters; AR cells are origin-language
 *     prose, not translations of the EN cells;
 *   - a distinct angle per cell; no sentence or FAQ reused from batch 0.
 *
 * Shape: UniqueCellContent (src/lib/diet-plan-unique-cells.ts). The link
 * texts are rendered by the page templates; this module carries only the
 * prose around the injection points.
 */

import type { UniqueCellContent } from "@/lib/diet-plan-unique-cells";

export const CELLS_EN: Record<string, UniqueCellContent> = {
  // ═════════════════════════════════════════════════════════════════
  // EN 1200/keto — keto inside the smallest budget: the fat ceiling is
  // the whole discipline (93 g allowed, 84 g on the plate, 1197 kcal).
  // ═════════════════════════════════════════════════════════════════
  "1200/keto": {
    levelGuide:
      "Keto at 1200 calories is the smallest day in this matrix, and the discipline it asks for is almost entirely about fat: the split allows 93 g, the weighed plate carries 84 g, and the whole day closes at 1197 kcal — 411 at breakfast, 371 at lunch, 290 at dinner and 125 as the snack. The shape is front-loaded. Breakfast is the largest of the four meals and the one richest in fat; dinner, with 110 g of salmon, is the smallest hot meal; and the snack is lighter than the salmon fillet on its own.",
    systemGuide:
      "Written as a split, this day is 75 g of protein, 15 g of carbs and 93 g of fat; written as food, it is 89 / 22 / 84. The second line is the honest one. Eggs, chicken, salmon and cheddar carry protein and fat in fixed proportions, and at this budget there is no fourth fat source large enough to lift the plate to the 70% line, so protein arrives above its target and fat below it. Read the table as the direction the day was aimed and the gram column as where it actually landed.",
    numbersPara:
      "Breakfast (411 kcal) is four small items that each do a job: 110 g of boiled eggs, 10 g of butter, 20 g of cheddar and 55 g of avocado — the avocado being the only thing on the plate that resembles fruit. Lunch (371 kcal) is 110 g of chicken with 110 g of broccoli, 85 g of green salad and a 15 g pour of olive oil worth 133 kcal, more than twice what the two vegetables bring. Dinner (290 kcal) adds only a 5 g scrape of butter (36 kcal) to the salmon and spinach, which shows where the engine stopped spending.",
    faqs: [
      {
        q: "The fat target is 93 g but the food adds up to 84 g — which number governs?",
        a: "The weighed plate governs what you eat; the table explains what the split intended. The plan approaches 70% fat from whole foods, in steps of 5 g, and at 1197 kcal it settles under the line. Do not patch the gap with extra butter: another 10 g at breakfast would add 72 kcal to a day that has no spare ones. If the percentage matters more to you than the foods, regenerate the day and let the engine choose different ones.",
      },
      {
        q: "Is 1197 calories a reasonable amount for a keto day?",
        a: "It is the lowest budget this matrix prints, and it is a reference rather than a recommendation. Keto changes what fuels the day, not how energy is counted, so the calorie calculator decides whether 1200 is your number at all. Where it is, the four printed meals show the shape that fits; where it is not, pick the level the calculator gives you instead of trimming this one further.",
      },
      {
        q: "Why is dinner's butter only 5 g?",
        a: "Because dinner is where the engine stopped spending. Salmon (14 g of fat in 110 g) already brings most of the meal's fat, and the 5 g scrape is the flex item left after the day closed at 1197 kcal. Weigh it anyway: at this size a doubled scrape is 36 kcal you did not plan, and the dinner butter is the easiest item on the page to over-serve.",
      },
      {
        q: "Can I move the snack to the evening if I get hungry late?",
        a: "Yes — the snack is the most movable part of the day. The 10 g of walnuts and 15 g of cheddar total 125 kcal, and moving them does not change the day's total; what would change it is adding something unprinted on top. If late hunger is a regular feature rather than an occasional one, that is a reason to re-check your calorie figure, not a reason to stretch the snack.",
      },
      {
        q: "I use insulin for diabetes — is it safe to start this day on my own?",
        a: "Not on your own. The page offers general planning for healthy adults — nothing more — and a day with 15 g of carbohydrate on paper (22 g on the plate) and 1197 kcal in total is a substantial change for anyone whose insulin dose was set against a different way of eating. Bring the printed numbers to your physician; whether the plan and your medication can fit together, and how, is their decision to make with you.",
      },
    ],
    card1Pre:
      "Rebuilding this day at your own figure keeps one rule: the 1197 kcal total and the 93 g fat ceiling travel together. The shortest route is ",
    card1Mid:
      " — it writes a fresh keto day, in grams, once you give it your calorie number and food preferences (generation is reserved for paid subscribers, Premium and above). If you would rather move the grams by hand, open the ",
    card1Post:
      " — open to every visitor with no account — and type in the four meals as printed (the 110 g of eggs, the 15 g of oil, the 5 g scrape of dinner butter), then watch the running total settle on your figure.",
    card2Pre:
      "And if 1200 is a guess rather than a measured number, the ",
    card2Post:
      " settles it in a minute: your real age, weight, height and weekly activity, with no level pre-chosen for you.",
    macrosPre:
      "The split table and the weighed meals above are two views of one day — 75 / 15 / 93 as targets, 89 / 22 / 84 as food. To re-cut the split at other calories or in another system, the ",
    macrosPost:
      " returns every variant in grams you can copy straight into the planner.",
    closingNote:
      "Every weight is a cooked or ready-to-eat weight: the eggs after boiling, the salmon and spinach after cooking — and the butter and oil are weighed, never estimated by eye.",
  },

  // ═════════════════════════════════════════════════════════════════
  // EN 1500/keto — the common fat-loss keto zone; the lunch oil pour is
  // 12 g, the smallest on any keto page (1502 kcal; 94/19/117 vs 113/29/106).
  // ═════════════════════════════════════════════════════════════════
  "1500/keto": {
    levelGuide:
      "The 1500-calorie keto page is the one many readers will open first — the level the matrix itself treats as the everyday fat-loss budget — and the keto version of it has a signature: the lunch pour of olive oil is 12 g, the smallest on any keto page here. The day closes at 1502 kcal — 522 at breakfast, 407 at lunch, 395 at dinner, 178 as the snack — and when the engine trimmed this day to size, it trimmed the oil first.",
    systemGuide:
      "Target and plate sit apart on this page, and both are printed: the 25/5/70 split works out to 94 g of protein, 19 g of carbs and 117 g of fat, while the weighed foods total 113 / 29 / 106. The gap has one cause — the foods that bring protein here are also the foods that bring fat, and the portions are fixed in 5-gram steps — and one consequence: treat the fat figure as the upper rail of the day and the protein figure as a floor the foods clear on their own, not a quota to chase with powder.",
    numbersPara:
      "Breakfast is the day's anchor at 522 kcal: 140 g of eggs with 10 g of butter, 30 g of cheddar and 70 g of avocado, the largest fat serving of the four meals. Lunch is 140 g of chicken with broccoli (140 g), salad (105 g) and that 12 g pour (106 kcal); dinner is 140 g of salmon, 140 g of spinach and 10 g of butter; the snack pairs 15 g of walnuts with 20 g of cheddar for 178 kcal.",
    faqs: [
      {
        q: "Protein reaches 113 g but the split says 94 g — has something been miscalculated?",
        a: "Nothing has been miscalculated — it is what whole foods do at this level. Chicken, eggs, salmon and cheddar deliver protein and fat together, so a day built from them clears the protein line while landing under the fat one. Nothing powdered was added to reach 113 g, and nothing was stripped out to hold the percentage. If you want the two lines closer together, swap within a role and re-total: the figures move together, because the foods carry both.",
      },
      {
        q: "Why is the olive oil at lunch only 12 g?",
        a: "Because the 1500-calorie budget closed without it. The engine scales the whole day and then lets the densest flex item absorb the remainder; at this level the remainder was negative, so the oil came down to 12 g (106 kcal) and the day landed at 1502 kcal. Dress the salad with all of it, weigh it rather than glug it, and resist topping it up: any extra pour lifts the total above the level.",
      },
      {
        q: "Do I have to eat the avocado every morning?",
        a: "The avocado (70 g) carries 6 g of the day's 29 g of carbohydrate and 112 kcal; nothing else on the page resembles fruit. If you cannot find one, replace it by weight rather than by eye and expect the carbohydrate total to move when you do; the eggs, butter and cheddar can stay exactly as printed.",
      },
      {
        q: "Is the 178 kcal snack compulsory?",
        a: "No, but the day is printed with it, so dropping it leaves you 178 kcal under the level. The snack — 15 g of walnuts and 20 g of cheddar — is the easiest meal to move: take it to the afternoon, split it in two, or fold it into dinner. What the plan never endorses is replacing it with something the page never printed.",
      },
      {
        q: "I take blood-pressure medication each morning — what should I raise with my doctor before trying this?",
        a: "Consider it general planning for healthy adults, not a plan written around any medication. The figures that belong in front of your physician are these: the daily carbohydrate (19 g as a target, 29 g on the plate), the fat total of 117 g the split aims for, and the fact that the engine does not count sodium at all — the chicken and salmon are printed without seasoning. How the day fits your prescription is a conversation for the two of you.",
      },
    ],
    card1Pre:
      "Holding a 1500-calorie keto day together means holding two figures: the 1502 kcal total and the 117 g fat line the split draws. To rebuild it around your own number, start with ",
    card1Mid:
      " — it builds the whole day in grams once you give it your calorie figure, your system and your food preferences (generating with AI is reserved for paid tiers, Premium and above). To steer the grams yourself at no cost, the ",
    card1Post:
      " — usable by any visitor, no login — takes this plan's items at your own grams (the 140 g of chicken, the 12 g pour, the 10 g of dinner butter) and totals each meal as you type.",
    card2Pre:
      "If 1500 is still an estimate rather than your measured number, the ",
    card2Post:
      " should come first — enter your actual age, weight, height and activity and let it choose the level, not the other way round.",
    macrosPre:
      "Above you have the same day twice: once as the split's targets (94 / 19 / 117) and once as weighed food (113 / 29 / 106). For this ratio at a different calorie level, or a different ratio altogether, the ",
    macrosPost:
      " prints the gram amounts for any combination you enter.",
    closingNote:
      "Every weight is cooked or ready-to-eat: the eggs are weighed boiled, the salmon and spinach cooked, and the broccoli too — the oil is the only item measured cold and liquid.",
  },

  // ═════════════════════════════════════════════════════════════════
  // EN 1800/keto — the level where keto stops rationing: three protein
  // foods at 170 g each, 1803 kcal, 113/23/140 vs 138/35/126.
  // ═════════════════════════════════════════════════════════════════
  "1800/keto": {
    levelGuide:
      "At 1800 calories the keto day stops feeling like rationing. Each of the three protein foods — eggs, chicken, salmon — is printed at 170 g, the meals fall to 649 / 490 / 465 / 199, and the total is 1803 kcal. Breakfast is the heavyweight by a clear margin: 15 g of butter, 35 g of cheddar and 85 g of avocado sit beside the eggs, and that one plate alone is 649 kcal.",
    systemGuide:
      "The split sets 113 g of protein, 23 g of carbs and 140 g of fat for 1800 calories, and the plate delivers 138 / 35 / 126. That is the pattern of every keto page here, and at this level it is easy to see why: the eggs, chicken and salmon are weighed in the same 170 g portions, and each brings its own fat along with its protein, so the foods overshoot the protein line and undershoot the fat line without any item being wrong.",
    numbersPara:
      "Fat is front-loaded: breakfast carries butter (15 g), cheddar (35 g) and avocado (85 g) alongside 170 g of eggs; lunch keeps its 14 g pour of olive oil (124 kcal) over 170 g of chicken, 170 g of broccoli and 125 g of salad; dinner is 170 g of salmon with 170 g of spinach and 10 g of butter; the snack is 15 g of walnuts and 25 g of cheddar. The carbohydrate total of 35 g is spread across the four meals and comes almost entirely from the avocado, broccoli, salad and spinach.",
    faqs: [
      {
        q: "Why is breakfast so much larger than dinner on this page?",
        a: "Because the fat that keto requires travels most easily with eggs: butter, cheddar and avocado belong to the first meal, and 170 g of eggs can carry them. Dinner's salmon brings its own fat, so it needs only 10 g of butter and lands at 465 kcal. If your day runs the other way — a small appetite early, a long evening — you may shift the avocado to dinner, but move it weighed, and keep the day's totals where they are printed.",
      },
      {
        q: "I train in the evening — should the salmon move?",
        a: "The plan prints dinner at 465 kcal with 170 g of salmon and 34 g of protein, and you can move that meal to wherever your training sits without changing the day. What should not move is the measuring: the 10 g of butter and the 14 g of lunch oil are the two items that decide whether the day stays at 1803 kcal or drifts above it.",
      },
      {
        q: "The 14 g of olive oil looks lost on a 125 g salad — can I use more?",
        a: "Not without taking the day over its level. The oil is lunch's flex item, the gram count the engine used to close the day at 1803 kcal, and 14 g already contributes 124 kcal. If the salad feels dry, the honest fix is to spread the same 14 g across the broccoli as well, not to add a second pour — the food gets the fat either way, and the total does not move.",
      },
      {
        q: "Is 138 g of protein too much for a keto day?",
        a: "The split's own line is 113 g, and the plate clears it by the width of the whole foods themselves: chicken at 53 g of protein in 170 g, salmon at 34 g, eggs at 22 g. The engine does not add powder and does not cut a food to protect a percentage. If you would rather sit nearer 113 g, swap within the same role and weigh the result; the fat figure will move with it.",
      },
      {
        q: "I'm pregnant — can I follow this day?",
        a: "It is a page of general planning for healthy adults; pregnancy and breastfeeding are outside what it covers. A day that restricts carbohydrate to 23 g by the split and 35 g on the plate, with 126 g of fat, is a pattern you should not adopt or continue in pregnancy on the strength of a web page. Bring the printed numbers to your physician or midwife and let them set the plan for this stage.",
      },
    ],
    card1Pre:
      "Take this 1800-calorie keto day to your own number with its two anchors intact: the 1803 kcal total and the 138 g of protein the foods deliver. The quick way is ",
    card1Mid:
      " — it rebuilds the full day, in grams, once it has your calories, system and food preferences (open to paid subscribers from Premium upward). For hands-on control at no cost, turn to the ",
    card1Post:
      " — free for all visitors, account or not — and log this plan's items (170 g of eggs, chicken and salmon, the 15 g and 10 g of butter, the 14 g pour) at whatever grams you choose.",
    card2Pre:
      "Should 1800 be an assumption you have never checked, the ",
    card2Post:
      " comes before any gram: give it honest figures for age, weight, height and activity and accept the level it returns, even if that is not this one.",
    macrosPre:
      "Two rows above tell one story: 113 / 23 / 140 is the split at 1800 calories, 138 / 35 / 126 is what the kitchen produced. To see how the split re-cuts at your own calories, the ",
    macrosPost:
      " converts any figure into protein, carb and fat grams.",
    closingNote:
      "Portions are weighed as served — cooked eggs, cooked chicken, cooked salmon, cooked spinach and broccoli — with butter and olive oil measured by scale rather than spoon.",
  },

  // ═════════════════════════════════════════════════════════════════
  // EN 2000/keto — the reference level: the system in its plainest form
  // (four meals, eleven foods, every protein at 185 g; 1997 kcal;
  // 125/25/156 vs 150/40/140).
  // ═════════════════════════════════════════════════════════════════
  "2000/keto": {
    levelGuide:
      "Two thousand calories is the level the rest of this matrix is measured against, and its keto page shows the system in its plainest form: four meals, eleven foods, every protein source weighed at 185 g. The day totals 1997 kcal — 688 at breakfast, 557 at lunch, 500 at dinner, 252 as the snack — and no single item dominates it. The largest is the 185 g salmon at 385 kcal; the smallest measured fat is the 10 g of dinner butter at 72 kcal; between them sit two pours, 15 g of butter in the morning and 18 g of olive oil at noon.",
    systemGuide:
      "For this level the 25/5/70 split converts to 125 g of protein, 25 g of carbs and 156 g of fat, while the real foods add up to 150 / 40 / 140. The two lines disagree in the same direction at every keto level, and here you can read why without straining: 185 g of chicken, 185 g of salmon and 185 g of eggs are not pure protein, and the vegetables that make the day edible are not zero-carb. The table states the ratio; the gram column states the day.",
    numbersPara:
      "Breakfast (688 kcal) pairs 185 g of eggs with 15 g of butter, 35 g of cheddar and 95 g of avocado — the avocado alone being 9 g of the day's 40 g of carbohydrate. Lunch (557 kcal) is the largest pour on the page: 18 g of olive oil, 159 kcal, over 185 g of chicken with 185 g of broccoli and 140 g of salad. Dinner (500 kcal) is 185 g of salmon, 185 g of spinach and the 10 g of butter; the snack (252 kcal) is 20 g of walnuts with 30 g of cheddar.",
    faqs: [
      {
        q: "The foods total 40 g of carbs but the target is 25 g — is this day off plan?",
        a: "It is the plan as the engine prints it. The 25 g figure is 5% of 2000 calories; the 40 g figure is what the avocado, broccoli, salad, spinach, eggs and walnuts actually contain once they are weighed. The engine will not strip vegetables out to defend a percentage. Both numbers are on the page so you can see the distance, and the distance is the cost of eating whole foods rather than assembled ones.",
      },
      {
        q: "Which item closes the day at 1997 instead of 2000?",
        a: "The flex items: the 18 g of olive oil at lunch is the densest of them and absorbs whatever gap remains after the whole day is scaled in 5-gram steps. The last 3 kcal are rounding, not a missing food. If you want to see the mechanism, change one gram of anything in the meal planner and watch which total moves first.",
      },
      {
        q: "Can I swap the chicken at lunch for another protein?",
        a: "Yes, if you keep its role: a lean protein in place of a lean protein, weighed at 185 g or re-weighed to match its own calories, with the broccoli, salad and 18 g of oil unchanged. What you should avoid is replacing it with a fattier cut and keeping the oil pour as printed — the day would close well above 1997 kcal while still looking low-carb.",
      },
      {
        q: "How is this page different from the keto pages above and below it?",
        a: "Only the gram column. Every keto level in the matrix prints the same eleven foods in the same four meals; what changes from one page to the next is the weight of each item — the eggs, chicken and salmon rise and fall together — and the oil pour that absorbs the difference. Choosing between levels is therefore a question about your calorie number, not about which menu you prefer.",
      },
      {
        q: "My diabetes medication is being adjusted right now — should I wait before switching to this day?",
        a: "That is a question for the physician doing the adjusting, and the honest answer from this page is: do not change both at once on your own. What you eat and how your medication is tuned are set together, and a day with 25 g of carbohydrate by the split (40 g on the plate) is a very different intake from a mixed diet. Treat it as general planning for healthy adults. Take the printed day to your physician, and let them sequence the two changes.",
      },
    ],
    card1Pre:
      "The 2000-calorie keto day holds two numbers you should carry into any customization: 1997 kcal and the 125 g protein line of the split. To rebuild it around yours, ",
    card1Mid:
      " produces a full day, weighed in grams, starting from your calorie figure, your chosen system and the foods you like (generating with AI is available to paid subscribers from Premium upward). For exact control that costs nothing, use the ",
    card1Post:
      " — free and open to visitors with no account — and enter the eleven foods at your own weights, keeping the 18 g pour and the two butters in view as the totals build.",
    card2Pre:
      "Before any of that, make sure 2000 is a number you measured rather than assumed; the ",
    card2Post:
      " turns your age, weight, height and weekly activity into a figure, and that figure — not habit — picks the level.",
    macrosPre:
      "The macro table and the meal list describe one and the same 1997 kcal: 125 / 25 / 156 by the split, 150 / 40 / 140 on the plate. For the split at your own calorie level, the ",
    macrosPost:
      " gives you the three gram figures for any number you enter.",
    closingNote:
      "Weights are as served: eggs boiled, chicken and salmon cooked, broccoli and spinach cooked, avocado ripe and ready to eat; the butter and olive oil are the only items weighed cold.",
  },

  // ═════════════════════════════════════════════════════════════════
  // EN 3000/keto — keto at building volume: the fat gram total is the
  // obstacle (233 g by the split, 209 g on the plate, 3000 kcal).
  // ═════════════════════════════════════════════════════════════════
  "3000/keto": {
    levelGuide:
      "Keto at 3000 calories is the system at building volume, and the obstacle is not appetite for protein but the sheer mass of fat the split asks for: 233 g, which is 2100 kcal before a single gram of protein or carbohydrate is counted. The day closes at exactly 3000 kcal — 1022 at breakfast, 867 at lunch, 754 at dinner, 357 as the snack — and even at this size the weighed foods reach only 209 g of fat. That shortfall is the defining fact of the page.",
    systemGuide:
      "Set the 25/5/70 split against 3000 calories and it yields 188 g of protein, 38 g of carbs and those 233 g of fat; weigh the foods and you get 228 / 60 / 209. Protein overshoots its line by more here than on any smaller keto page, because the portions of eggs, chicken, salmon and cheddar that make the day big enough are the same portions that bring the protein. The page does not pretend the plate is 70% fat; it prints both lines and lets you read them.",
    numbersPara:
      "Breakfast alone is 1022 kcal: 280 g of eggs, 20 g of butter, 55 g of cheddar and 140 g of avocado. Lunch is the second largest meal at 867 kcal and holds the page's biggest pour, 30 g of olive oil worth 265 kcal — more than the avocado (224) or the cheddar at breakfast (221) — over 280 g of chicken, 280 g of broccoli and 210 g of salad. Dinner (754 kcal) is 280 g of salmon with 280 g of spinach and a 15 g pat of butter; the snack (357 kcal) is 30 g of walnuts and 40 g of cheddar.",
    faqs: [
      {
        q: "How do I get through 280 g of eggs at breakfast?",
        a: "Slowly, and with the rest of the morning free of food if that helps. Breakfast is the largest meal the matrix prints at 1022 kcal, and it is large because eggs, butter, cheddar and avocado are the foods keto relies on. If the plate is too much in one sitting, the avocado (140 g, 224 kcal) can move to the snack as long as it is moved weighed and the day's total stays at 3000 kcal.",
      },
      {
        q: "Should I add oil or butter to reach the 233 g fat target?",
        a: "Not by pouring. The day already closes at 3000 kcal, so any added fat pushes the total over the level while changing the ratio only slightly. If the gap between 233 g and 209 g matters to you, the cleaner route is to regenerate the day with foods that carry less protein per gram of fat, or to accept the printed day for what it is: a keto-shaped 3000 calories built from whole foods.",
      },
      {
        q: "Where does the 30 g of olive oil actually go?",
        a: "Wherever you want it on the lunch plate, so long as all 30 g end up there. The oil is the lunch flex item and the densest item on the page per gram; spreading it over both the broccoli and the salad is fine. What matters to the engine is the weighed amount, because at 265 kcal this single pour is the largest measured fat in the matrix's keto column.",
      },
      {
        q: "Do I need a protein shake to reach 228 g of protein?",
        a: "No — every gram is already on the plate. The chicken (87 g), salmon (56 g), eggs (36 g), the two cheddar portions (14 g and 10 g) and the walnuts (5 g) do most of it, and the vegetables add the rest, with no powder involved. A shake would be a convenience on a busy day, not a requirement of the plan, and if you use one it replaces a printed portion rather than joining it.",
      },
      {
        q: "I take medication for blood pressure and for blood sugar — what should a review of this day cover?",
        a: "Nothing here is a prescription: the page is a general plan for healthy adults. The figures to put in front of your physician are larger here than on any other keto page — 60 g of carbohydrate and 209 g of fat on the plate, 3000 kcal in total — and the carbohydrate figure is the one that concerns glucose-lowering medication, while the change of eating pattern as a whole is what matters for blood-pressure treatment. Which adjustments, if any, are needed is their call, not this page's.",
      },
    ],
    card1Pre:
      "Customizing a 3000-calorie keto day means watching the fat column above all: the 3000 kcal total depends on 30 g of oil and the two butters (20 g and 15 g) being weighed, not guessed. To rebuild the day around your own number, ",
    card1Mid:
      " assembles a complete keto day in grams from your calories, system and preferences (generation is a paid feature — Premium and above). To keep control by hand at no charge, open the ",
    card1Post:
      " — free to every visitor, with or without an account — and enter the day's items (the 280 g portions, the 30 g pour, the 20 g of breakfast butter) at your own grams until the totals reach your target.",
    card2Pre:
      "And if 3000 is a target you have set yourself rather than one you have verified, the ",
    card2Post:
      " is the first stop: your age, weight, height and activity produce the figure, and the keto pages at every other level are there if the figure is not this one.",
    macrosPre:
      "At this level the split is a budget of 750 kcal from protein, 150 from carbs and 2100 from fat; the plate spends it differently, at 228 / 60 / 209. To calculate the split for your own calories, the ",
    macrosPost:
      " returns protein, carbs and fat in grams for any level or system.",
    closingNote:
      "Portions are weighed cooked or ready-to-eat — eggs boiled, the chicken, salmon, broccoli and spinach cooked, the avocado ripe — and with portions this large weighing matters more, not less: the gap between 30 g of oil and an unweighed pour is the single largest error available on this page.",
  },
};

export const CELLS_AR: Record<string, UniqueCellContent> = {
  // ═════════════════════════════════════════════════════════════════
  // AR 1200/keto — أصغر يوم كيتو: سقف الدهن هو الانضباط كله.
  // ═════════════════════════════════════════════════════════════════
  "1200/keto": {
    levelGuide:
      "أصغر يوم كيتو في هذه المصفوفة يبدأ من ملاحظة واحدة: على 1200 سعرة تساوي نسبة الدهن السبعون في المئة 93 جمًا فقط، وكل غرام منها محسوب. اليوم الموزون يبلغ 1197 سعرة موزعة 411 فطورًا و371 غداءً و290 عشاءً و125 وجبة خفيفة، ولا يحمل طبقه سوى 84 جم دهن؛ أي أن الصفحة تعمل تحت سقفها لا فوقه. ومن هنا يأتي شكل اليوم: فطور يحمل أغنى مصادر الدهن، وغداء بحصة دجاج صغيرة، وعشاء خفيف، ووجبة خفيفة من 10 جم جوز و15 جم جبن.",
    systemGuide:
      "اكتب التوزيع أرقامًا تحصل على 75 جم بروتين و15 جم كربوهيدرات و93 جم دهن؛ زِن الطعام تحصل على 89 و22 و84 جمًا على الترتيب. والفارق بين السطرين ليس خطأً في الحساب بل طبيعة الأطعمة: البيض والدجاج والسلمون والجبن تحمل البروتين والدهن معًا بنسب ثابتة، ولا يوجد في ميزانية بهذا الحجم مصدر دهن رابع يرفع الطعام إلى خط السبعين في المئة. لذلك يعلو البروتين هدفه ويقصر الدهن عنه، والصفحة تطبع السطرين لتقرأ الفارق بعينك.",
    numbersPara:
      "الفطور 411 سعرة من أربعة أصناف صغيرة لكل منها وظيفة: 110 جم بيض مسلوق، و10 جم زبدة، و20 جم جبن تشيدر، و55 جم أفوكادو — وهو الصنف الوحيد في اليوم الذي يشبه الفاكهة. والغداء 371 سعرة: 110 جم صدر دجاج مشوي مع 110 جم بروكلي و85 جم سلطة خضراء و15 جم زيت زيتون قيمتها 133 سعرة، أي أكثر من ضعف ما تحمله خضار الوجبة كلها. والعشاء 290 سعرة لا يزيد على 110 جم سلمون و110 جم سبانخ و5 جم زبدة (36 سعرة)، وهذه الكمية الصغيرة هي ما تبقى للوجبة بعد أن أغلق المحرك اليوم عند 1197 سعرة.",
    faqs: [
      {
        q: "لماذا يحمل الفطور أكبر حصة من سعرات هذا اليوم؟",
        a: "لأن الدهن الذي يقوم عليه النظام يسافر مع البيض أسهل مما يسافر مع غيره: الزبدة والجبن والأفوكادو أصناف فطور بطبعها، و110 جم بيض تحملها. أما العشاء فالسلمون يأتي بدهنه الخاص (14 جم)، فلا يحتاج أكثر من 5 جم زبدة ويهبط إلى 290 سعرة. فإن كان طبق الفطور أكبر من شهيتك صباحًا فاقسمه، لكن زِن القسمين؛ ما لا تحتمله الميزانية هو اللقمة غير الموزونة.",
      },
      {
        q: "الوجبة الخفيفة 125 سعرة فقط — هل يمكن نقلها إلى العشاء؟",
        a: "نعم؛ الوجبة الخفيفة — 10 جم جوز و15 جم جبن تشيدر — هي أصغر الوجبات وأكثرها قابلية للنقل، ونقلها إلى العشاء أو إلى العصر لا يغيّر إجمالي اليوم شيئًا. ما يغيّره هو إضافة صنف غير مطبوع فوقها. فإن تكرر الجوع المتأخر ليلًا فذلك إشارة إلى مراجعة رقم السعرات لا إلى توسيع الوجبة الخفيفة من عندك.",
      },
      {
        q: "البروتين في الطبق 89 جم والهدف 75 جم — أهذا خطأ في الحساب؟",
        a: "لا؛ إنه منطق الأطعمة الكاملة عند أصغر ميزانية. صدر الدجاج وحده يجلب 34 جم بروتين في 110 جم، والسلمون 22 جم، والبيض 14 جم، ولا يضيف المحرك مسحوقًا ليصل إلى 89 جم كما لا يقصّ طعامًا ليحرس نسبة. وإن أردت تقريب السطرين إلى بعضهما فالسبيل تبديل صنف بدوره وإعادة وزن اليوم، لا البحث عن نسبة على الورق.",
      },
      {
        q: "ماذا أفعل إذا جعت بين الغداء والعشاء؟",
        a: "اليوم مطبوع بأربع وجبات وإجمالي 1197 سعرة، ولا توجد فيه حصة احتياطية. فالجوع المتكرر على هذا المستوى معلومة مهمة: تأكد أولًا أن الزيت والزبدة موزونان كما طُبقا، ثم راجع رقمك في حاسبة السعرات؛ وإن كان رقمك أعلى فالمستوى الأعلى في المكتبة هو موضعك الطبيعي، لا لقمة إضافية خارج الخطة.",
      },
      {
        q: "أتناول دواءً لضغط الدم — هل يحتاج يوم الكيتو هذا مراجعة قبل البدء؟",
        a: "ما هنا تخطيط عام لبالغين أصحاء، ولم تُكتب الصفحة حول أي دواء. والأرقام التي تستحق أن تعرضها على طبيبك هي الكربوهيدرات اليومية (15 جم هدفًا و22 جم على الطبق)، وإجمالي 1197 سعرة، وكون المحرك لا يحسب الصوديوم أصلًا — فالدجاج والسلمون مطبوعان بلا توابل. وأما كيف ينسجم اليوم مع دوائك فقرار يخصك أنت وطبيبك.",
      },
    ],
    card1Pre:
      "إعادة بناء هذا اليوم على رقمك تحفظ قاعدة واحدة: إجمالي 1197 سعرة وسقف 93 جم دهن ينتقلان معًا. أقصر طريق: ",
    card1Mid:
      " — يكتب يوم كيتو جديدًا بالغرامات من عدد سعراتك وتفضيلاتك في الطعام (التوليد ميزة للمشتركين المدفوعين من بريميوم فأعلى). فإن أحببت تحريك الغرامات بيدك فافتح ",
    card1Post:
      " — مفتوح لكل زائر بلا حساب — وأدخل الوجبات الأربع كما طُبعت (110 جم بيض، و15 جم زيت، و5 جم زبدة العشاء)، وراقب الإجمالي المتجدد حتى يستقر على رقمك.",
    card2Pre: "وإن كان 1200 تخمينًا لا رقمًا مقيسًا ف",
    card2Post:
      " تحسمه في دقيقة: عمر ووزن وطول ونشاط أسبوعي صادق، بلا مستوى محدد سلفًا.",
    macrosPre:
      "جدول التوزيع والوجبات الموزونة أعلاه نظرتان إلى يوم واحد: 75 و15 و93 أهدافًا، و89 و22 و84 طعامًا. وإن أردت إعادة قصّ التوزيع على سعرات أخرى أو في نظام آخر ف",
    macrosPost: " يعيد كل صيغة بغرامات تنسخها إلى المخطط مباشرة.",
    closingNote:
      "كل الأوزان مطبوخة أو جاهزة للأكل — البيض بعد السلق، والسلمون والسبانخ بعد الطبخ — والزبدة والزيت يوزنان بالميزان لا بالتخمين.",
  },

  // ═════════════════════════════════════════════════════════════════
  // AR 1500/keto — منطقة خسارة الدهن الشائعة؛ صبّة زيت الغداء 12 جم.
  // ═════════════════════════════════════════════════════════════════
  "1500/keto": {
    levelGuide:
      "منطقة العمل الشائعة في نظام الكيتو هي هذه الصفحة: 1500 سعرة تكون عجزًا لمن وزنه خفيف أو نشاطه قليل، وتثبيتًا لغيرهم. ويبلغ اليوم 1502 سعرة — 522 فطورًا و407 غداءً و395 عشاءً و178 وجبة خفيفة — وأبرز ما فيه أن صبّة زيت الغداء 12 جم فقط، وهي الأصغر في عمود الكيتو كله؛ فحين قلّص المحرك اليوم إلى حجمه بدأ من الزيت.",
    systemGuide:
      "على 1500 سعرة يصير التوزيع 25/5/70 هو 94 جم بروتين و19 جم كربوهيدرات و117 جم دهن، بينما يجمع الطعام الموزون 113 و29 و106 جمًا. والسبب واحد: الأصناف التي تجلب البروتين في هذا اليوم هي نفسها التي تجلب الدهن، والحصص مثبتة على خطوات 5 جم. والنتيجة العملية أن تعامل رقم الدهن بوصفه السقف الأعلى لليوم، ورقم البروتين بوصفه أرضية يتجاوزها الطعام من تلقاء نفسه، لا حصة تلاحقها بمسحوق.",
    numbersPara:
      "الفطور هو مرساة اليوم بـ522 سعرة: 140 جم بيض مع 10 جم زبدة و30 جم جبن تشيدر و70 جم أفوكادو، وهو أكبر حصة دهن في الوجبات الأربع. والغداء 407 سعرة: 140 جم دجاج مع 140 جم بروكلي و105 جم سلطة و12 جم زيت (106 سعرة). والعشاء 395 سعرة من 140 جم سلمون و140 جم سبانخ و10 جم زبدة، والوجبة الخفيفة 178 سعرة من 15 جم جوز و20 جم جبن.",
    faqs: [
      {
        q: "لماذا زيت الغداء 12 جم فقط في هذه الخطة؟",
        a: "لأن ميزانية 1500 سعرة أُغلقت دونه. المحرك يحجّم اليوم كله ثم يترك الصنف المرن الأكثف يمتص الفارق، وهنا كان الفارق بالسلب فنزل الزيت إلى 12 جم واستقر اليوم على 1502 سعرة. وزّع الزيت كله على السلطة، وزِنه بدل أن تصبه على عجل، ولا تزد عليه: أي زيادة ترفع الإجمالي فوق المستوى.",
      },
      {
        q: "هل يجب أن آكل الأفوكادو كل صباح؟",
        a: "الأفوكادو (70 جم) يحمل 6 جم من كربوهيدرات اليوم الـ29 و112 سعرة، ولا يوجد في الصفحة صنف آخر يشبه الفاكهة. فإن لم تجده فاستبدله بالوزن لا بالتخمين، وتوقع أن يتحرك إجمالي الكربوهيدرات حين تفعل؛ أما البيض والزبدة والجبن فيبقون كما طُبعوا حرفيًا.",
      },
      {
        q: "هل يمكن تبديل صدر الدجاج بسمك أو لحم آخر؟",
        a: "نعم إن حفظت دوره: بروتين قليل الدهن مكان بروتين قليل الدهن، موزونًا 140 جم أو معادًا وزنًا ليطابق سعراته، مع إبقاء البروكلي والسلطة والزيت كما هي. وما ينبغي تجنبه هو وضع قطعة أكثر دهنًا في محله مع إبقاء صبّة الزيت كما طُبعت؛ فاليوم يرتفع فوق 1502 سعرة ويظل في الظاهر قليل الكربوهيدرات.",
      },
      {
        q: "الهدف 117 جم دهنًا والطبق 106 جم — أيهما المعتمد؟",
        a: "المعتمد ما تأكله: الطبق الموزون. أما الجدول فيشرح ما قصده التوزيع. والخطة تقترب من نسبة السبعين في المئة من أطعمة كاملة بخطوات 5 جم، وعند 1502 سعرة تستقر تحت الخط قليلًا. ولا تسدّ الفارق بزبدة زائدة؛ فـ10 جم إضافية تعني 72 سعرة في يوم لا فائض فيه. وإن كانت النسبة أهم لديك من الأصناف فأعد توليد اليوم ودع المحرك يختار غيرها.",
      },
      {
        q: "أنا حامل — هل يناسبني هذا اليوم؟",
        a: "تخطيط عام لبالغين أصحاء هو ما تجده هنا، وهو لا يغطي الحمل ولا الإرضاع. ويوم يقيد الكربوهيدرات إلى 19 جم بالتوزيع و29 جم على الطبق ويحمل 106 جم دهن ليس نمطًا ينبغي أن تبدئه أو تستمر عليه في الحمل استنادًا إلى صفحة على الشبكة. اعرض الأرقام المطبوعة على طبيبك، ودعه هو من يضع خطة هذه المرحلة.",
      },
    ],
    card1Pre:
      "الحفاظ على يوم كيتو بـ1500 سعرة يعني التمسك برقمين: إجمالي 1502 سعرة وخط الدهن 117 جم الذي يرسمه التوزيع. ولبنائه من جديد حول رقمك ابدأ بـ",
    card1Mid:
      " — يولّد يومًا كاملًا بالغرامات من سعراتك ونظامك وتفضيلاتك (التوليد بالذكاء الاصطناعي ميزة مدفوعة — بريميوم وأعلى). ومن أراد التحكم اليدوي المجاني فاتجه إلى ",
    card1Post:
      " — يستخدمه أي زائر بلا تسجيل — وأدخل أصناف هذه الخطة بغراماتك (140 جم دجاج، وصبّة 12 جم، و10 جم زبدة عشاء)، وسيجمع لك كل وجبة أثناء الكتابة.",
    card2Pre: "وإن كان 1500 ما يزال تقديرًا لا رقمًا قسته بنفسك ف",
    card2Post:
      " أولًا: أدخل عمرك ووزنك وطولك ونشاطك الحقيقية، ودعه هو يختار المستوى لا العكس.",
    macrosPre:
      "أعلاه اليوم نفسه مرتين: مرة أهدافًا للتوزيع (94 و19 و117)، ومرة طعامًا موزونًا (113 و29 و106). وإن أردت هذه النسبة على مستوى سعرات آخر، أو نسبة أخرى كليًا، ف",
    macrosPost: " يطبع الكميات بالغرامات لأي تركيبة تدخلها.",
    closingNote:
      "كل وزن مطبوخ أو جاهز للأكل: البيض يوزن مسلوقًا، والسلمون والسبانخ والبروكلي مطبوخة، والزيت هو الصنف الوحيد الذي يقاس باردًا سائلًا.",
  },

  // ═════════════════════════════════════════════════════════════════
  // AR 1800/keto — منتصف عمود الكيتو: ثلاث حصص 170 جم و35 جم كربوهيدرات
  // موزعة على الوجبات.
  // ═════════════════════════════════════════════════════════════════
  "1800/keto": {
    levelGuide:
      "يوم 1800 سعرة في نظام الكيتو هو منتصف العمود تقريبًا، وفيه تتسع الوجبات لطعام يُؤكل على مهل. الغداء هنا 490 سعرة من 170 جم صدر دجاج مشوي مع 170 جم بروكلي و125 جم سلطة خضراء و14 جم زيت زيتون؛ والفطور يعلوه بـ649 سعرة، والعشاء 465، والوجبة الخفيفة 199؛ فيكون الإجمالي 1803 سعرة. وثلاثة أصناف دهنية مقاسة — 15 جم زبدة فطورًا، و14 جم زيتًا غداءً، و10 جم زبدة عشاءً — هي مفاتيح اليوم.",
    systemGuide:
      "لـ1800 سعرة يضع التوزيع 113 جم بروتين و23 جم كربوهيدرات و140 جم دهن، ويسلّم الطعام 138 و35 و126 جمًا. وهذا نمط كل صفحات الكيتو، وسببه ظاهر هنا: البيض والدجاج والسلمون موزونة بالوزن نفسه 170 جم، وكل منها يجلب دهنه مع بروتينه، فيتجاوز الطعام خط البروتين ويقصر عن خط الدهن دون أن يكون أي صنف خطأً.",
    numbersPara:
      "الكربوهيدرات الـ35 جم موزعة على الوجبات الأربع وتأتي من الأفوكادو والبروكلي والسلطة والسبانخ تقريبًا جميعها. والفطور 649 سعرة: 170 جم بيض و15 جم زبدة و35 جم تشيدر و85 جم أفوكادو. والعشاء 465 سعرة: 170 جم سلمون مطبوخ و170 جم سبانخ و10 جم زبدة. والوجبة الخفيفة 199 سعرة من 15 جم جوز و25 جم جبن تشيدر.",
    faqs: [
      {
        q: "من أين تأتي 35 جم كربوهيدرات في يوم بلا خبز ولا فاكهة؟",
        a: "من الخضار والأفوكادو: البروكلي وحده يحمل 12 جم، والأفوكادو 8، والسبانخ 6، والسلطة 5، ويأتي الباقي من البيض والجوز. والمحرك لا يسلب الخضار دفاعًا عن نسبة؛ فالطبق الذي يسهل أكله يحمل كربوهيدرات معه. وإن أردت رقمًا أدنى فالسبيل تقليل حصة الخضار موزونةً وإعادة جمع اليوم، لا حذفها.",
      },
      {
        q: "هل يمكن عكس ترتيب الفطور والعشاء؟",
        a: "يمكن نقل الأفوكادو من الفطور إلى العشاء إن كان مساؤك أطول من صباحك، بشرط أن يُنقل موزونًا وأن تبقى إجماليات اليوم كما طُبعت. أما الزبدتان — 15 جم صباحًا و10 جم مساءً — فالأفضل أن تبقيا في موضعهما؛ فهما الأصنفان اللذان يقرران هل يستقر اليوم على 1803 سعرة أم ينجرف فوقها.",
      },
      {
        q: "أتدرب مساءً — هل أنقل وجبة السلمون؟",
        a: "العشاء المطبوع 465 سعرة فيه 170 جم سلمون و34 جم بروتين، ويمكن نقله إلى موضع تدريبك دون أن يتغير اليوم. ما لا ينبغي أن يتحرك هو الوزن: 10 جم زبدة العشاء و14 جم زيت الغداء هما الصنفان اللذان يقرران بقاء الإجمالي على 1803 سعرة.",
      },
      {
        q: "الجوز 15 جم في الوجبة الخفيفة — ماذا لو لم يتوفر؟",
        a: "الجوز هو الصنف المرن للوجبة الخفيفة (98 سعرة)، ومعه 25 جم جبن تشيدر (101 سعرة) تتكوّن الوجبة. فإن لم تجده فاستبدله بدهن مقاس آخر بالوزن — لا بمقبض خفيف اليد — وأعد جمع الوجبة؛ فالكربوهيدرات ستنخفض قليلًا دون الجوز، والإجمالي يتحرك بقدر ما أضفت.",
      },
      {
        q: "طبيبي يعدّل دواء السكري لديّ هذه الأيام — هل أؤجل البدء بهذا اليوم؟",
        a: "هذا سؤال للطبيب الذي يعدّل الدواء، وجواب الصفحة الصادق: لا تغيّر الأمرين معًا من تلقاء نفسك. فطعامك وضبط دوائك يُضبطان سويًا، ويوم كربوهيدراته 23 جم بالتوزيع و35 جم على الطبق وارد مختلف جدًا عن نظام مختلط. وهو تخطيط عام لبالغين أصحاء؛ اعرض اليوم المطبوع على طبيبك ودعه هو يرتب التوقيت.",
      },
    ],
    card1Pre:
      "خذ يوم الكيتو ذا الـ1800 سعرة إلى رقمك أنت بمرساتين محفوظتين: إجمالي 1803 سعرة والـ138 جم بروتينًا التي يجلبها الطعام. الطريق السريع: ",
    card1Mid:
      " — يعيد بناء اليوم كله بالغرامات من سعراتك ونظامك وتفضيلاتك (ميزة للمشتركين المدفوعين — بريميوم وأعلى). ولمن يريد التحكم اليدوي بلا تكلفة فليفتح ",
    card1Post:
      " — مجاني لكل الزوار بحساب أو بلا حساب — ويدخل أصناف الخطة (170 جم من البيض والدجاج والسلمون، و15 جم و10 جم زبدة، وصبّة 14 جم) بالغرامات التي يختارها.",
    card2Pre: "وإن كان 1800 افتراضًا لم تتحقق منه قط ف",
    card2Post:
      " يسبق أي غرام: أعطه عمرك ووزنك وطولك ونشاطك الحقيقية، واقبل المستوى الذي يعيده وإن لم يكن هذا.",
    macrosPre:
      "سطران أعلاه يحكيان حكاية واحدة: 113 و23 و140 هو التوزيع على 1800 سعرة، و138 و35 و126 هو ما خرج من المطبخ. ولمعرفة كيف يعاد قصّ التوزيع على سعراتك ف",
    macrosPost: " يحوّل أي رقم إلى غرامات بروتين وكربوهيدرات ودهن.",
    closingNote:
      "الحصص توزن كما تُقدم: بيض مسلوق، ودجاج وسلمون مطبوخان، وسبانخ وبروكلي مطبوخان، والزبدة وزيت الزيتون يقاسان بالميزان لا بالملعقة.",
  },

  // ═════════════════════════════════════════════════════════════════
  // AR 2000/keto — المستوى المرجعي: أحد عشر صنفًا وكل بروتين 185 جم
  // (1997 سعرة؛ 125/25/156 مقابل 150/40/140).
  // ═════════════════════════════════════════════════════════════════
  "2000/keto": {
    levelGuide:
      "مستوى 2000 سعرة هو المرجع الذي تقاس به بقية المصفوفة، وصفحة الكيتو فيه تعرض النظام في أبسط صوره: أربع وجبات، وأحد عشر صنفًا، وكل مصدر بروتين موزون 185 جم. ويبلغ اليوم 1997 سعرة — 688 فطورًا و557 غداءً و500 عشاءً و252 وجبة خفيفة — ولا يهيمن عليه صنف واحد: أكبرها 185 جم سلمون بـ385 سعرة، وأصغر دهن مقاس 10 جم زبدة عشاء بـ72 سعرة، وبينهما صبّتان: 15 جم زبدة صباحًا و18 جم زيتًا ظهرًا.",
    systemGuide:
      "التوزيع على 2000 سعرة يعني 125 جم بروتين و25 جم كربوهيدرات و156 جم دهن، والمطبخ يسلم 150 و40 و140. والفارق في الدهن لا تسدّه الصفحة بدهن مضاف، لأن اليوم مغلق بالفعل عند 1997 سعرة؛ إنما تطبعه لتعرف أن نسبة السبعين في المئة هدف يُقترب لا رقم يُصاب بطعام موزون بخطوات 5 جم. والبروتين أعلى من خطه للأسباب نفسها التي ترفع الكربوهيدرات: الأصناف تحمل مغذياتها معًا.",
    numbersPara:
      "الفطور 688 سعرة: 185 جم بيض و15 جم زبدة و35 جم تشيدر و95 جم أفوكادو، والأفوكادو وحده 9 جم من كربوهيدرات اليوم الـ40. والغداء 557 سعرة وفيه أكبر صبّة في الصفحة: 18 جم زيت زيتون بـ159 سعرة على 185 جم دجاج و185 جم بروكلي و140 جم سلطة. والعشاء 500 سعرة من 185 جم سلمون و185 جم سبانخ و10 جم زبدة، والوجبة الخفيفة 252 سعرة من 20 جم جوز و30 جم تشيدر.",
    faqs: [
      {
        q: "لماذا يزن البيض والدجاج والسلمون 185 جم جميعًا؟",
        a: "لأن المحرك يحجّم اليوم كله بعامل واحد ثم يقرب إلى خطوات 5 جم، فتسقط الأصناف الثلاثة على الوزن نفسه عند هذا المستوى. وهذا ليس شرطًا في النظام بل نتيجة حسابية؛ فإن استبدلت صنفًا فعُد وزنه ليطابق دوره، ولا تشعر أن عليك إبقاء الثلاثة متساوية.",
      },
      {
        q: "الطبق يجمع 40 جم كربوهيدرات والهدف 25 — أيهما المعتمد؟",
        a: "المعتمد أن الاثنين مطبوعان وأن اليوم ليس خارج الخطة. فرقم 25 هو 5% من 2000 سعرة حسابًا، ورقم 40 هو ما تحمله الأفوكادو والبروكلي والسلطة والسبانخ والبيض والجوز حين توزن. والمحرك لا يحرم الطبق خضاره حفاظًا على نسبة؛ اقرأ الفارق على أنه كلفة الأطعمة الكاملة.",
      },
      {
        q: "ما الفرق بين هذه الصفحة وصفحات الكيتو الأخرى؟",
        a: "عمود الغرامات فقط. كل مستويات الكيتو تطبع الأصناف الأحد عشر نفسها في الوجبات الأربع نفسها؛ وما يتغير من صفحة إلى أخرى هو وزن كل صنف — والبيض والدجاج والسلمون ترتفع وتنخفض معًا — وصبّة الزيت التي تمتص الفارق. فاختيار المستوى سؤال عن رقم سعراتك لا عن قائمة تعجبك أكثر.",
      },
      {
        q: "هل يمكن استبدال السلمون بسمك أرخص؟",
        a: "نعم إن حفظت دوره: سمك دهني مكان سمك دهني، موزونًا 185 جم أو معادًا وزنًا ليطابق سعراته ودهنه. والأهم أن تبقى 10 جم زبدة العشاء و185 جم السبانخ كما طُبعتا، وأن تعيد جمع اليوم بعد التبديل؛ فالسلمون هنا 385 سعرة و24 جم دهنًا، وأي بديل يخالفهما يحرك الإجمالي.",
      },
      {
        q: "أستخدم حقن الأنسولين — ما الأرقام التي ينبغي أن أعرضها على الطبيب؟",
        a: "الموجود هنا تخطيط عام لبالغين أصحاء، واليوم الذي تطبعه — 25 جم كربوهيدرات بالتوزيع و40 جم على الطبق و1997 سعرة — تغيير كبير لمن ضُبطت جرعته على نمط أكل آخر. اعرض الأرقام المطبوعة على طبيبك؛ وأما هل تتناسب الخطة مع الأنسولين وكيف، فقراره هو معك لا قرار الصفحة.",
      },
    ],
    card1Pre:
      "يحمل يوم الكيتو ذا الـ2000 سعرة رقمين ينبغي نقلهما إلى أي تخصيص: 1997 سعرة وخط البروتين 125 جم في التوزيع. ولبنائه من جديد حول رقمك: ",
    card1Mid:
      " — ينتج يومًا كاملًا بالغرامات من عدد سعراتك والنظام الذي تختاره وتفضيلاتك (التوليد بالذكاء الاصطناعي متاح للمشتركين المدفوعين من بريميوم فصاعدًا). وللتحكم الدقيق بلا تكلفة استخدم ",
    card1Post:
      " — مجاني ومفتوح للزوار بلا حساب — وأدخل الأصناف الأحد عشر بأوزانك أنت، مع إبقاء صبّة 18 جم والزبدتين في مرأى الإجماليات وهي تتكون.",
    card2Pre: "قبل ذلك كله تأكد أن 2000 رقم قسته لا افترضته؛ ف",
    card2Post:
      " يحول عمرك ووزنك وطولك ونشاطك إلى رقم، وذلك الرقم — لا العادة — هو من يختار المستوى.",
    macrosPre:
      "الجدول أعلاه وخطة اليوم يصفان اليوم نفسه بـ1997 سعرة: 125 و25 و156 بالتوزيع، و150 و40 و140 على الطبق. ولمعرفة التوزيع على مستوى سعراتك ف",
    macrosPost: " يعطيك أرقام الغرامات الثلاثة لأي رقم تدخله.",
    closingNote:
      "الأوزان كما تصل إلى الطبق: البيض مسلوق، والدجاج والسلمون والبروكلي والسبانخ مطبوخة، والأفوكادو ناضج جاهز للأكل؛ والزبدة وزيت الزيتون هما الصنفان الوحيدان اللذان يوزنان باردين.",
  },

  // ═════════════════════════════════════════════════════════════════
  // AR 2500/keto — أعلى مستوى قبل البناء: الفطور الأدسم في العمود
  // (837 سعرة) وصبّة زيت 23 جم (2501 سعرة؛ 156/31/194 مقابل 192/49/174).
  // ═════════════════════════════════════════════════════════════════
  "2500/keto": {
    levelGuide:
      "عند 2500 سعرة يدخل الكيتو أرض البالغين النشطين: من يتدرب أربع مرات أسبوعيًا أو يعمل عملًا بدنيًا. اليوم هنا 2501 سعرة — 837 فطورًا و708 غداءً و651 عشاءً و305 وجبة خفيفة — وهو مستوى تتجاوز فيه وجبة الفطور ثمانمئة سعرة، وتتساوى فيه حصص البروتين الثلاث عند 235 جم. وصبّة زيت الغداء تبلغ 23 جم، وهي أكبر ما يجلبه اليوم من دهن مقاس في وجبة واحدة.",
    systemGuide:
      "احسب التوزيع على 2500 سعرة يخرج 156 جم بروتين و31 جم كربوهيدرات و194 جم دهن؛ اجمع الطعام الموزون يخرج 192 و49 و174. والفارق يكبر مع كل مستوى يصعد إليه، وسببه واحد لا يتغير: حصص البيض والدجاج والسلمون تكبر لتكبير اليوم، وكل منها يجلب بروتينه ودهنه معًا، والخضار تجلب كربوهيدراتها. فالجدول هدف والطبق نتيجة، والصفحة لا تخلط بينهما.",
    numbersPara:
      "الفطور 837 سعرة وهو الأعلى دهنًا في اليوم كله: 235 جم بيض و15 جم زبدة و45 جم تشيدر و115 جم أفوكادو. والغداء 708 سعرة: 235 جم دجاج مشوي مع 235 جم بروكلي و175 جم سلطة و23 جم زيت (203 سعرة). والعشاء 651 سعرة من 235 جم سلمون و235 جم سبانخ و15 جم زبدة، والوجبة الخفيفة 305 سعرة من 25 جم جوز و35 جم تشيدر.",
    faqs: [
      {
        q: "هل يحتاج من يتدرب أربع مرات أسبوعيًا إلى تعديل هذا اليوم في أيام الراحة؟",
        a: "اليوم مطبوع على 2501 سعرة وهو المرجع الذي تعود إليه، ووزن الأصناف المرنة كما طُبع هو ما يبقيه ثابتًا. أما الأيام الهادئة فلا تُدخل في الخطة تلقائيًا: راقب اتجاه وزنك الأسبوعي، وإن استمر ثابتًا فلا سبب لتغيير اليوم، وإن مال في اتجاه لا تريده فأعد توليد اليوم على رقمك المتحقق بدل أن تقصّ منه من عندك.",
      },
      {
        q: "لماذا تعدّل الدهون المقاسة قبل أي صنف آخر عند التخصيص؟",
        a: "لأنها الأكثف: 23 جم زيت تعني 203 سعرة، و15 جم زبدة تعني 108 سعرة، وهما أكبر حركتين ممكنتين في اليوم بخطوة واحدة. وحين يغلق المحرك اليوم على 2501 سعرة فإنه يعتمد على هذه الأوزان، فأي تغيير فيها يحرك الإجمالي كله قبل أن يظهر أثره في أي موضع آخر. زِنها أولًا وعدّلها أولًا.",
      },
      {
        q: "البروتين في الطبق 192 جم — هل أحتاج إلى مسحوق بروتين مع هذا اليوم؟",
        a: "لا؛ الأرقام تأتي من الطعام وحده: الدجاج 73 جم في 235 جم، والسلمون 47 جم، والبيض 31 جم، والجبن في موضعهين، والجوز، وتضيف الخضار الباقي. ولا يوجد في اليوم مسحوق ولا مكمل. فإن استخدمت مخفوقًا في يوم انشغال فليكن بدلًا من حصة مطبوعة لا فوقها.",
      },
      {
        q: "هل يجوز حذف الوجبة الخفيفة وإضافة الجوز إلى الفطور؟",
        a: "الوجبة الخفيفة 305 سعرة (25 جم جوز و35 جم تشيدر) وهي أصغر الوجبات، ونقل الجوز إلى الفطور لا يغيّر إجمالي اليوم، لكنه يجعل الوجبة الكبرى أكبر والفترة بين الغداء والعشاء أطول بلا طعام. فإن فعلت فانقل الغرامات كما هي، وأبقِ الجبن في موضعه أو انقله معه موزونًا.",
      },
      {
        q: "أعاني من ارتفاع ضغط الدم وأتناول أدويته — ما الذي أعرضه على الطبيب في هذا اليوم؟",
        a: "ما تجده هنا تخطيط عام لبالغين أصحاء، وليس خطة مكتوبة حول دواء. اعرض على طبيبك الأرقام المطبوعة: 31 جم كربوهيدرات بالتوزيع و49 جم على الطبق، و194 جم دهنًا هدفًا، وكون المحرك لا يحسب الصوديوم أصلًا فالتوابل خارج الحساب. وأما مواءمة اليوم مع دواء الضغط فقرار الطبيب معك لا قرار الصفحة.",
      },
    ],
    card1Pre:
      "يوم الكيتو ذو الـ2500 سعرة يوم تدريب في أساسه، وتخصيصه يبدأ من سؤال واحد: هل 2501 سعرة هي رقمك فعلًا؟ فإن كانت كذلك فثبّت الزبدتين وصبّة الزيت كما طُبعتا، وحرّك ما حولهما: ",
    card1Mid:
      " يعيد بناء اليوم بالغرامات من رقمك ونظامك وملاحظاتك (التوليد ميزة مدفوعة للمشتركين — بريميوم وأعلى)؛ أو افتح ",
    card1Post:
      " — مجاني لكل زائر بلا حساب — وأدخل وجبات اليوم الأربع بغراماتك أنت، وراقب إجمالي الدهن في كل وجبة وهو يتكون لحظيًا.",
    card2Pre: "وإن لم يكن 2500 رقمك المتحقق ف",
    card2Post:
      " أولًا: ابتداء الكيتو من رقم لم تقسه خطأ يكلف التزامك، وصفحات هذا النظام موجودة على بقية المستويات إن لم يكن رقمك هنا.",
    macrosPre:
      "في هذا المستوى يدور الحساب كله حول الدهن: 194 جم هدفًا و174 جم على الطبق، وهدفه في الميزانية 1750 سعرة. وإن أردت رؤية هذا التوزيع على سعرات أخرى ف",
    macrosPost: " يحسب التوزيع على سعراتك، والنتيجة غرامات تنسخها كما هي.",
    closingNote:
      "كل وزن هنا مطبوخ أو جاهز للأكل؛ السلمون والسبانخ يصلان إلى الطبق مطبوخين، والزبدة توزن باردة — فـ15 جم زبدة تعني 108 سعرة، وتخمينها بالعين يحرك اليوم أكثر من أي صنف آخر.",
  },

  // ═════════════════════════════════════════════════════════════════
  // AR 3000/keto — الكيتو عند حجم البناء: كتلة الدهن هي العقبة
  // (233 جم هدفًا، 209 جم على الطبق، 3000 سعرة).
  // ═════════════════════════════════════════════════════════════════
  "3000/keto": {
    levelGuide:
      "الكيتو على 3000 سعرة هو النظام عند حجم البناء، والعقبة فيه ليست الشهية للبروتين بل كتلة الدهن التي يطلبها التوزيع: 233 جم، أي 2100 سعرة قبل أن يُحسب غرام بروتين أو كربوهيدرات واحد. ويُغلق اليوم عند 3000 سعرة بالضبط — 1022 فطورًا و867 غداءً و754 عشاءً و357 وجبة خفيفة — ومع هذا الحجم لا يبلغ الطعام الموزون سوى 209 جم دهن؛ وهذا النقص هو الحقيقة الأولى في الصفحة.",
    systemGuide:
      "قابل التوزيع 25/5/70 مع 3000 سعرة تحصل على 188 جم بروتين و38 جم كربوهيدرات و233 جم دهن؛ وزِن الطعام تحصل على 228 و60 و209. والبروتين يتجاوز خطه هنا أكثر من أي صفحة كيتو أصغر، لأن حصص البيض والدجاج والسلمون والجبن التي تكبّر اليوم إلى حجمه هي نفسها التي تجلب البروتين. والصفحة لا تدّعي أن الطبق نسبته سبعون في المئة؛ إنها تطبع السطرين.",
    numbersPara:
      "مصادر الدهن في هذا اليوم خمسة أصناف دهنية وثلاثة داخل الطعام: 20 جم زبدة فطورًا، و30 جم زيتًا غداءً، و15 جم زبدة عشاءً، و30 جم جوزًا، و140 جم أفوكادو؛ والبيض (280 جم) والدجاج (280 جم) والسلمون (280 جم) والجبن (55 جم و40 جم) تجلب الباقي مع البروتين. والوجبات: 1022 فطورًا و867 غداءً و754 عشاءً و357 وجبة خفيفة.",
    faqs: [
      {
        q: "كيف أنهي 280 جم بيضًا في وجبة الفطور؟",
        a: "على مهل، وبأقصى ما تحتمله شهيتك في الجلسة الواحدة. الفطور هنا أكبر وجبة تطبعها المصفوفة (1022 سعرة)، وهو كبير لأن البيض والزبدة والجبن والأفوكادو هي أطعمة الكيتو نفسها. فإن كان الطبق أكبر من وسعك فانقل الأفوكادو (140 جم، 224 سعرة) إلى الوجبة الخفيفة موزونًا، على أن يبقى إجمالي اليوم 3000 سعرة.",
      },
      {
        q: "هل أضيف زيتًا أو زبدة لأصل إلى هدف 233 جم دهنًا؟",
        a: "لا بالصب. اليوم مغلق عند 3000 سعرة بالفعل، فأي دهن مضاف يرفع الإجمالي فوق المستوى ويغيّر النسبة تغييرًا يسيرًا. وإن كان الفارق بين 233 و209 جم مهمًا لديك فالطريق الأنظف أن تعيد توليد اليوم بأصناف تحمل بروتينًا أقل لكل غرام دهن، أو أن تقبل اليوم المطبوع على ما هو: ثلاثة آلاف سعرة بشكل كيتو من أطعمة كاملة.",
      },
      {
        q: "أين تذهب 265 سعرة من زيت الغداء؟",
        a: "إلى طبق الغداء كله كما تشاء، بشرط أن تكتمل الـ30 جم عليه. الزيت هو الصنف المرن للغداء وأكثف أصناف الصفحة لكل غرام؛ وتوزيعه على البروكلي والسلطة معًا مقبول. والمهم عند المحرك هو الوزن، لأن هذه الصبّة وحدها أكبر حصة دهن مقاسة في عمود الكيتو.",
      },
      {
        q: "الوجبة الخفيفة 357 سعرة — هل يمكن تقسيمها على اليوم؟",
        a: "نعم؛ 30 جم جوز و40 جم تشيدر لا يشترط أن يؤكلا في جلسة واحدة. اقسمهما بين العصر وما بعد العشاء كما يناسب يومك، دون أن تضيف صنفًا ثالثًا غير مطبوع؛ فالوجبة مرساة صغيرة تمنع اليوم الكبير من الانتهاء بلقمة خارج الحساب.",
      },
      {
        q: "أخضع لمتابعة طبية لمرض مزمن وأتناول أدوية منتظمة — هل يكفي أن أعرض الكربوهيدرات فقط؟",
        a: "لا يكفي. المطبوع هنا تخطيط عام لبالغين أصحاء ولم يُكتب حول أي وصفة طبية. اعرض على طبيبك اليوم المطبوع كله: 60 جم كربوهيدرات على الطبق (وهدفها 38)، و209 جم دهن، و3000 سعرة إجمالًا؛ فالرقم الأول يهم من يتناول أدوية تخفض السكر، وتغير نمط الأكل كله يهم متابعة ضغط الدم. وأما التعديلات إن لزمت فقرار الطبيب لا الصفحة.",
      },
    ],
    card1Pre:
      "تخصيص يوم كيتو بـ3000 سعرة يعني مراقبة عمود الدهن قبل كل شيء: إجمالي 3000 سعرة يقوم على وزن 30 جم زيت والزبدتين (20 جم و15 جم) لا على تخمينها. ولبناء اليوم حول رقمك: ",
    card1Mid:
      " — يركّب يوم كيتو كاملًا بالغرامات من سعراتك ونظامك وتفضيلاتك (التوليد ميزة مدفوعة — بريميوم وأعلى). وللحفاظ على التحكم اليدوي بلا رسوم افتح ",
    card1Post:
      " — مجاني لكل زائر بحساب أو بدونه — وأدخل أصناف اليوم (حصص 280 جم، وصبّة 30 جم، و20 جم زبدة الفطور) بغراماتك حتى تبلغ الإجماليات هدفك.",
    card2Pre: "وإن كان 3000 هدفًا وضعته لنفسك لا رقمًا تحققت منه ف",
    card2Post:
      " هي المحطة الأولى: عمرك ووزنك وطولك ونشاطك تنتج الرقم، وصفحات الكيتو على المستويات الأخرى موجودة إن لم يكن الرقم هذا.",
    macrosPre:
      "عند هذا المستوى التوزيع ميزانية: 750 سعرة من البروتين و150 من الكربوهيدرات و2100 من الدهن؛ والطبق يصرفها على نحو آخر: 228 و60 و209. ولحساب التوزيع على سعراتك ف",
    macrosPost: " يعيد بروتين الكربوهيدرات والدهن بالغرامات لأي مستوى أو نظام.",
    closingNote:
      "الأوزان مطبوخة أو جاهزة للأكل — البيض مسلوق، والدجاج والسلمون والبروكلي والسبانخ مطبوخة، والأفوكادو ناضج — ومع حصص بهذا الحجم يكون الوزن أهم لا أقل؛ فالفارق بين 30 جم زيت وصبّة غير موزونة هو أكبر خطأ متاح في الصفحة.",
  },
};
