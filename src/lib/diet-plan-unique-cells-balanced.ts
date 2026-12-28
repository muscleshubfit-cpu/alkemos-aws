/**
 * DIET-PLAN UNIQUE CELLS — BALANCED system, batches 1-4 (D-1/P0-A ladder,
 * SEO-GEO-CLOSURE-VERIFY 2026-12-28). Complements batch 0 (EN 2500/balanced,
 * AR 2500/balanced + 3000/balanced) with the remaining nine cells.
 *
 * Laws followed (work/BRIEF-matrix-cells.md):
 *   - every number is the ENGINE's solve for the cell (dayKcal · meals[].kcal
 *     · item grams/kcal · targets = the split table · dayMacros = what the
 *     weighed foods sum to); the protein overshoot vs the split table is
 *     stated honestly at every level, as batch 0 does;
 *   - one angle per cell (1200 smallest budget · 1500 working zone · 1800 the
 *     exact-landing middle · 2000 the reference template · 3000 volume);
 *   - 5 cell-specific FAQs, one medical-safety Q&A each, no question reused
 *     within a language;
 *   - pure MSA, zero Latin letters on the AR surface; AR is origin prose,
 *     not a translation of EN.
 * Gate: npx tsx ../work/verify-cells.mts ../work/cells-balanced.ts
 */
import type { UniqueCellContent } from "@/lib/diet-plan-unique-cells";

export const CELLS_EN: Record<string, UniqueCellContent> = {
  "1200/balanced": {
    levelGuide:
      "1200 calories balanced is the smallest day this matrix prints, and it is built the way anything small has to be built: with nothing in it that does not work. The total is 1199 kcal, divided into a 299 kcal breakfast, a 406 kcal lunch, a 376 kcal dinner, and a snack of 118 kcal. At this size the plate has no room for decoration. The baladi bread is a 17 g piece worth 47 kcal, the olive oil is held to 5 g at each of the three cooked meals, and the apple at the snack is weighed at 90 g rather than taken at whatever the fruit weighed on the shelf. Every gram printed below had to justify itself to stay in the plan, and reading a day with that eye is the skill this level teaches.",
    systemGuide:
      "The split table beside the plan reads 30/40/30 as 90 g of protein, 120 g of carbohydrate, and 40 g of fat — 360, 480, and 360 kcal. Weighed food tells a slightly different story, and you should hear it before you shop: the plate itself sums to 108 g of protein, 106 g of carbohydrate, and 36 g of fat. The extra protein is not an error. Chicken breast, tilapia, boiled egg, yogurt, and cottage cheese are portioned to carry their meals, and because these are lean sources they bring more protein per calorie than a 30% line expects, so carbohydrate and fat settle a little under their targets instead. Nothing is missing from the day; a small budget was simply spent where it protects muscle.",
    numbersPara:
      "Follow the arithmetic down the day and it shows where the budget went. Lunch is the largest meal at 406 kcal because it carries the biggest protein portion — 110 g of chicken breast for 182 kcal — beside 120 g of cooked rice. Dinner follows at 376 kcal, built on 120 g of tilapia and a baked potato of the same weight. Breakfast (299 kcal) leans on 90 g of boiled egg and 60 g of cottage cheese, with cucumber adding crunch for 9 kcal. A snack of 120 g of fat-free Greek yogurt and a 90 g apple finishes at 118 kcal. Against a 1200 target the plan stops at 1199 — the scale's honesty, not a gap to chase.",
    faqs: [
      {
        q: "The bread at breakfast weighs only 17 grams — why keep such a small piece?",
        a: "Because the balanced system keeps a starch on the plate at every main meal, and at breakfast that starch is the baladi bread. Here it has shrunk to 17 g and 47 kcal, yet taking it out would pull the day below 1199 kcal and leave breakfast with egg, cheese, and cucumber and no starch. If you would rather spend those calories on rice or potato later in the day, trade the bread for another starch, weigh it, and let the meal planner recount the day.",
      },
      {
        q: "Will I be hungry between meals on 1199 calories?",
        a: "Possibly, and that is information rather than failure. The volume on this plate lives in its cheapest items: 60 g of cucumber for 9 kcal, 120 g of green salad for 24 kcal, and 120 g of cooked mixed vegetables for 66 kcal. Weigh those honestly and eat them first. If real hunger lasts for days, do not endure it — run the calorie calculator again and check that 1200 is genuinely your figure, because for many bodies it is too low to live on.",
      },
      {
        q: "Why does the plate carry 108 grams of protein when the table says 90?",
        a: "Because the table prints the 30% line and the plate prints food. Reaching 1199 kcal with chicken, tilapia, egg, yogurt, and cottage cheese in the day means those portions deliver more than 90 g — 108 g once the smaller contributions from rice, potato, bread, and vegetables are counted. The adjustment shows in the other two columns: 106 g of carbohydrate against a 120 g target, and 36 g of fat against 40 g. Matching the table exactly would mean shrinking the chicken and tilapia and adding rice or oil in 5 g steps; keeping the protein where it is is the simpler choice.",
      },
      {
        q: "What does the plan leave out that could quietly break the day?",
        a: "Everything that is not weighed: drinks that carry calories, sugar in tea, sauces, a second piece of bread at the table, and oil that goes into the pan by eye. The plan measures olive oil to 5 g at each cooked meal — 44 kcal per measure — and counts nothing it has not printed. On a 2000 kcal day a casual addition is a rounding error; on 1199 it is a visible share of the budget, which is why the scale stays on the counter for every meal here, not only for lunch.",
      },
      {
        q: "I take medication for diabetes or blood pressure — can I start this day on my own?",
        a: "Not without a conversation first. What you have here is a general plan for healthy adults, and the smaller the day the less room it has for error, so a medication that lowers glucose or blood pressure deserves a physician's eyes on the numbers before you begin: 1199 kcal, a carbohydrate target of 120 g, and 106 g of carbohydrate on the actual plate. Print the day, bring those figures, and let your physician decide. Nothing on this page is a prescription.",
      },
    ],
    card1Pre:
      "At the smallest level in the matrix, customize with the scale already on the counter: the day's 1199 kcal and the plate's 108 g of protein are the two figures to protect, and there is little room to move. The quickest way to rebuild the day is ",
    card1Mid:
      " — it writes a fresh day in grams from your calorie figure, your chosen system, and the foods you accept (AI generation is reserved for paid subscribers, Premium and above). When you would rather move one item at a time and pay nothing, open the ",
    card1Post:
      " — visitors use it without an account — and type this day's foods (the 110 g of chicken, the 17 g of bread, each 5 g measure of oil) at your own weights while the running totals show where the day lands.",
    card2Pre: "If 1200 is a guess rather than a measured figure, the ",
    card2Post:
      " settles it before you weigh a single item: enter your real age, weight, height, and weekly activity, and if the result points to a higher level, the matrix already has that page built.",
    macrosPre:
      "Read the table beside the plan as the split on paper and the plate as the split in practice — 90 g of protein on paper, 108 g on the plate. To see how the percentages shift at your own calorie figure, the ",
    macrosPost: " returns every variant in grams you can copy straight into the planner.",
    closingNote:
      "All weights are serving weights: cooked, or ready to eat as sold. Weigh the egg after boiling, the rice and potato after cooking, and the oil by the spoon onto the scale rather than by eye.",
  },

  "1500/balanced": {
    levelGuide:
      "A fat-loss effort usually does its longest stretch of work somewhere near this number, and the 1500 calorie balanced day is written for that stretch: a deficit that can be lived with because the meals still look like meals. The page prints 1501 kcal — 357 at breakfast, 536 at lunch, 459 at dinner, and 149 as a snack — a shape with one clear summit in the middle of the day and two quieter meals on either side of it. It is also the lowest level at which any meal gets a second 5 g measure of olive oil: lunch takes 10 g while breakfast and dinner hold to 5 g.",
    systemGuide:
      "On paper, the three ratios of this system (30/40/30) at 1500 calories give 113 g of protein, 150 g of carbohydrate, and 50 g of fat — 450, 600, and 450 kcal. The weighed day comes out at 136 g, 132 g, and 47 g, and the pattern deserves to be named because it repeats at every level of this system: protein lands above its line, and the other two settle under theirs. The reason sits on the plate. Chicken, tilapia, eggs, yogurt, and cottage cheese are what make a 1500 calorie day feel like a meal, and portioned to do that they deliver more protein than 113 g. The plan does not pad the carbohydrate foods to even the table out; it lets the paper and the plate disagree and tells you so.",
    numbersPara:
      "The 536 kcal lunch is the hinge of the day. Most of it is 135 g of grilled chicken breast (223 kcal) and 150 g of cooked rice (195 kcal), with 150 g of green salad for 30 kcal and 10 g of olive oil for 88 kcal. Dinner takes 459 kcal through 150 g each of tilapia, baked potato, and cooked mixed vegetables. Breakfast opens at 357 kcal with 115 g of boiled egg, 75 g of cottage cheese, an 18 g piece of baladi bread, and 5 g of oil. The snack of 150 g of fat-free Greek yogurt and a 115 g apple closes the day at 149 kcal, leaving the total one calorie above its headline: 1501.",
    faqs: [
      {
        q: "Why is lunch the only meal with a 10 gram measure of olive oil?",
        a: "The lunch recipe at this level carries a 10 g measure while breakfast and dinner hold to 5 g, and the 88 kcal it adds is what lifts lunch to its 536 kcal peak — double the 44 kcal of each of the other two pours. That makes lunch the most calorie-dense plate of the day and the one to weigh with the most care: an extra splash here costs more than the same splash anywhere else. If the oil is where you want to trim, take it in 5 g steps and watch the day total respond.",
      },
      {
        q: "Can I swap the apple at the snack for another fruit?",
        a: "Yes, as long as the swap is weighed rather than guessed. The snack on this page is 150 g of fat-free Greek yogurt (89 kcal) with a 115 g apple (60 kcal), 149 kcal together. A banana at the same weight brings more calories, so the day will move; enter the new fruit in the meal planner at its real weight and read the new total. If it has drifted from 1501, bring it back through the rice, the potato, or the oil rather than by shaving protein.",
      },
      {
        q: "Do I need to push my carbohydrate up to the 150 gram line?",
        a: "No. The split table prints 150 g of carbohydrate because that is 40% of 1500 kcal; the weighed plate delivers 132 g, carried by the rice, the potato, the small piece of bread, the apple, and the vegetables. The gap exists because protein took the room. Eating extra rice or bread purely to match a printed line would add calories the day never budgeted for. Read 150 g as what the split allows and 132 g as what this menu serves, and let the plate be the honest figure.",
      },
      {
        q: "How long can I stay at 1500 calories before something should change?",
        a: "No fixed duration applies to everyone, and a page that gave you one would be inventing it. What the plan offers is a fixed reference: the same 1501 kcal and 136 g of protein on the plate every time you cook it. Weigh yourself under the same conditions, compare one week's average with the next, and let that trend — together with how you sleep and feel — tell you when the figure needs revisiting. When it does, the calorie calculator supplies the next number and this same system rebuilds around it.",
      },
      {
        q: "I am pregnant or breastfeeding — can I follow this day?",
        a: "This page was not written for that stage. It offers general planning intended for healthy adults, and pregnancy and breastfeeding change calorie and protein needs in ways a printed 1501 kcal day cannot anticipate. If you are pregnant, nursing, or trying to conceive, take the plan to your physician or midwife as a sample of how the system is structured — the foods, the four-meal shape, the measured fats — and let them set the numbers.",
      },
    ],
    card1Pre:
      "Customizing a day in the working zone means protecting what makes it workable: the 1501 kcal total and the 136 g of protein on the plate. Keep those two and the rest of the day can be rearranged around them. To regenerate the whole day quickly, use ",
    card1Mid:
      " — it produces a new day in grams from your calorie figure, your system, and the foods you accept, and its AI generation sits behind a paid subscription (Premium or higher). If you prefer to adjust by hand at no cost, the ",
    card1Post:
      " is the free route, open to visitors with no account: enter this menu's foods (the 135 g of chicken, the 150 g of rice, the 10 g of oil at lunch) at your own weights and watch the totals update as you type.",
    card2Pre: "Unsure whether 1500 is your figure or simply a number you picked? The ",
    card2Post:
      " answers that from your real age, weight, height, and activity before you commit to a level — and if the answer sits higher or lower, the neighbouring pages are already written.",
    macrosPre:
      "The split table and the weighed plate disagree here on purpose — 113 g of protein against 136 g — and both figures are true. To move the percentages themselves, at 1500 calories or at any other figure, the ",
    macrosPost: " converts your chosen split into grams ready to copy.",
    closingNote:
      "Every weight is the weight of the food as served: the chicken and tilapia are weighed cooked, the rice after it has absorbed its water, the potato after baking, and the oil on a spoon set on the scale.",
  },
  "1800/balanced": {
    levelGuide:
      "The 1800 calorie balanced day stands in the middle of its column, and it has a property only the very top of the column shares with it: it lands on its own number. Where most levels finish a calorie to one side or the other, this one totals exactly 1800 kcal, divided into 462 at breakfast, 622 at lunch, 540 at dinner, and a 176 kcal snack. The real news at this level is that all three main meals sit in a band from 462 to 622 kcal — the point at which the system starts to read as a menu rather than a set of limits — and the baladi bread at breakfast, 39 g and 107 kcal, is finally a piece you can taste rather than a token.",
    systemGuide:
      "Read as grams, 30/40/30 at 1800 calories is a split table of 135 g protein, 180 g carbohydrate, and 60 g fat — 540, 720, and 540 kcal. The weighed day delivers 165 g, 164 g, and 54 g, and the direction of each gap is the same as everywhere in this system: the protein sources overshoot, the carbohydrate foods and the measured oil undershoot. What changes in the middle of the column is how comfortably that happens. A 160 g chicken breast and a 180 g tilapia fillet are portions that sit like a proper meal, and they carry the protein past its target without anyone having to add a powder.",
    numbersPara:
      "Lunch is the day's peak at 622 kcal: 160 g of grilled chicken breast (264 kcal), 180 g of cooked rice (234 kcal), 180 g of green salad, and 10 g of olive oil (88 kcal). Dinner is close behind at 540 kcal — 180 g of tilapia, a baked potato of the same weight, 180 g of cooked mixed vegetables, and 5 g of oil. Breakfast takes 462 kcal through 135 g of boiled egg, 39 g of baladi bread, 90 g of cottage cheese, and 5 g of oil. The snack of 180 g of fat-free Greek yogurt with a 135 g apple adds 176. Four meals, one exact total.",
    faqs: [
      {
        q: "The day totals exactly 1800 — does that make it more precise than the other levels?",
        a: "No, and it would be a mistake to read it that way. Food weighed in 5 g steps will not land on an arbitrary total to the calorie; the engine accepts a day that finishes within about 10 kcal of its target. At this level that happened to be the exact number; elsewhere it is one calorie over or under. Your own precision comes from the scale in your kitchen, not from the figure printed here — a 5 g miss on the oil is worth more than the rounding gap on any page.",
      },
      {
        q: "I never feel like eating early — can I move part of breakfast to the evening?",
        a: "Yes. The engine holds the day's total and its four-meal structure, not the clock. Breakfast here is 462 kcal, and its portable parts are the 39 g of baladi bread (107 kcal) and the 90 g of cottage cheese (88 kcal). Move both and breakfast is left as eggs, cucumber, and oil — a thin opening meal — so the cleaner move is to shift the bread alone, keep the protein where it is, and check the new meal totals in the meal planner. However you rearrange it, the day should still finish at 1800.",
      },
      {
        q: "Do I have to eat the cooked mixed vegetables at dinner?",
        a: "You need a vegetable portion of that size at dinner, but not necessarily that one. In this system the mixed vegetables are dinner's flex item — the part the plan leans on to close the day — and here they weigh 180 g for 99 kcal. Swapping them for green beans, zucchini, or another non-starchy vegetable keeps the meal's structure; swapping in a starch would not. Whichever you choose, weigh 180 g of it in the meal planner and confirm that dinner still reads close to 540 kcal.",
      },
      {
        q: "Where should training sit in relation to this day?",
        a: "Where it lets the 622 kcal lunch do its job. That meal carries the day's largest carbohydrate serving — 180 g of cooked rice — so a session in the afternoon, a few hours after eating, uses the fuel where it was placed. If you train in the morning, swap the sizes of lunch and dinner in the meal planner, or move part of the rice to breakfast. The engine holds the daily total at 1800 kcal and the protein on the plate at 165 g; the timing around them is yours to set.",
      },
      {
        q: "I take blood-pressure medication — is the sodium on this day a concern?",
        a: "The plan prints no added salt; the sodium in the day comes from the foods themselves — bread and cottage cheese foremost — and from whatever you add at the table. What matters for anyone on blood-pressure medication is that second part: salt, pickles, processed cheese, and stock cubes are not in these grams. This content is written for healthy adults as general planning, so bring the printed day — 1800 kcal, 180 g of carbohydrate on the split table, 164 g on the plate — to your physician, and make the seasoning part of that conversation.",
      },
    ],
    card1Pre:
      "The middle level is the easiest to adapt because there is room in it. Hold the day at 1800 kcal and keep the plate's 165 g of protein, then change whatever else you like. To have the whole day rebuilt for you, turn to ",
    card1Mid:
      " — it generates a complete day in grams around your calorie figure, your system, and your food preferences, with AI generation limited to paying members (Premium and above). For a free, item-by-item approach, open the ",
    card1Post:
      " in any browser without signing in, enter this day's foods (the 160 g of chicken, the 180 g of tilapia, the 39 g of bread) at your weights, and read the meal totals as they update.",
    card2Pre: "If 1800 is an estimate rather than a number you have verified, let the ",
    card2Post:
      " check it against your age, weight, height, and real activity level first — a level on either side of the answer is already built into the matrix.",
    macrosPre:
      "On paper the split here reads 135 g of protein, 180 g of carbohydrate, and 60 g of fat; on the plate it reads 165, 164, and 54. Both belong to the same day. To recompute the split at a different calorie figure or ratio, the ",
    macrosPost: " prints it in grams you can carry across.",
    closingNote:
      "Weights refer to food as it reaches the plate: the eggs are weighed boiled, the chicken and tilapia after grilling, the rice and mixed vegetables after cooking, the potato after baking, and the cucumber and apple as bought.",
  },

  "2000/balanced": {
    levelGuide:
      "Every other balanced page in this matrix is this day, resized. The base meals were written at 2000 calories and then scaled up and down the column, which is why the numbers below look the way they do: 200 g of rice, 200 g of tilapia, a 200 g potato, 200 g of mixed vegetables, 200 g of salad, 200 g of yogurt. The day totals 1999 kcal — 522 at breakfast, 685 at lunch, 596 at dinner, 196 as a snack — a single calorie under its headline. For a moderately active adult this is the number the whole column is organized around, and the page to read if you want to see the system in its plainest form.",
    systemGuide:
      "At the reference level the 30/40/30 split is easy to hold in your head: 150 g of protein (600 kcal), 200 g of carbohydrate (800 kcal), and 67 g of fat (600 kcal). The weighed foods come to 181 g, 187 g, and 56 g. That protein figure, 31 g over the line, is the honest signature of this system: the portions of chicken breast (180 g), tilapia (200 g), boiled egg (150 g), yogurt (200 g), and cottage cheese (100 g) that make up the meals bring their protein with them, and the engine does not cut them to fit a percentage. Carbohydrate and fat land under their lines as the trade.",
    numbersPara:
      "The grams on this page are deliberately round, and reading them in meal order shows the system's template. Breakfast (522 kcal): 150 g of boiled egg, 48 g of baladi bread, 100 g of cottage cheese, 100 g of cucumber, 5 g of olive oil. Lunch (685 kcal): 180 g of grilled chicken breast, 200 g of cooked rice, 200 g of green salad, 10 g of olive oil. Dinner (596 kcal): 200 g of tilapia, a 200 g baked potato, 200 g of cooked mixed vegetables, 5 g of olive oil. The snack (196 kcal) is 200 g of fat-free Greek yogurt with a 150 g apple. Nothing on the list needs a fraction to be cooked.",
    faqs: [
      {
        q: "Why do so many items on this page weigh exactly 200 grams?",
        a: "Because 2000 calories is where the base meals were written. When the engine resizes the day for another level it scales each portion in step — the 200 g of rice here becomes a larger or smaller serving on the neighbouring pages — and only the flex items and the measured oils are fine-tuned to make each total land. Reading this page is therefore the shortest way to learn the system's shape: once you know this day, you know every balanced day.",
      },
      {
        q: "The split table shows 67 g of fat but the foods sum to 56 g — where did the fat go?",
        a: "Nowhere, because it was never added. The 67 g on the table is 30% of 2000 kcal on paper; the 56 g on the plate is what the menu carries once the three oil measures (5 g, 10 g, and 5 g) and the yolk of the boiled egg are counted. The gap exists because protein overshoots and something had to give way. To bring the plate closer to the table, add oil in 5 g steps at the meal of your choice and watch the day total in the meal planner; it will climb above 1999 as you do.",
      },
      {
        q: "Is 2000 calories a fat-loss day or a maintenance day?",
        a: "That depends on the person standing on the scale, and the page cannot know who that is. For a large or very active adult, 2000 kcal can sit below what they burn; for a smaller, sedentary adult it can be maintenance or above it. The split changes none of that arithmetic — it only decides how the calories are arranged. Run the calorie calculator with honest inputs and let the answer, not the roundness of the number, decide whether this is your page.",
      },
      {
        q: "Can I drop the snack and eat a bigger dinner instead?",
        a: "You can, but you give up more than 196 kcal by doing it. The snack is the day's only fruit and its second dairy serving: 200 g of fat-free Greek yogurt (118 kcal) and a 150 g apple (78 kcal). Folded into dinner, the meal becomes a larger sitting with the same nutrients, which suits some people and not others. If timing is the real issue, move the snack to wherever the afternoon slump hits; the day's total and the plate's 181 g of protein stay where they are either way.",
      },
      {
        q: "I have type 2 diabetes — how should I read the carbohydrate figures on this page?",
        a: "As figures to take to your physician, not to act on alone. The split table allows 200 g of carbohydrate; the weighed plate serves 187 g, spread as 56 g in the rice, 42 g in the potato, 26 g in the bread, and 21 g in the apple, with the vegetables and yogurt making up the rest. How that load fits your medication and your glucose targets is a clinical question. This page is a general reference for healthy adults; print it, bring the numbers, and let the plan open that conversation.",
      },
    ],
    card1Pre:
      "Because this is the template day, it is also the best one to learn on. Two anchors define it — 1999 kcal and the 181 g of protein the foods provide — and everything else can move around them. To generate your own version, start with ",
    card1Mid:
      " and give it your calorie figure, your system, and the foods you accept; it returns a full day in grams (AI generation is for paid subscribers only — Premium and above). To edit this exact day instead, the ",
    card1Post:
      " lets any visitor work without an account: enter the foods as printed (200 g of rice, 180 g of chicken, 5 g or 10 g of oil per meal) and change the weights until the totals read your day.",
    card2Pre: "Before treating 2000 as your number, confirm it with the ",
    card2Post:
      " — honest age, weight, height, and activity in, a verified figure out; the matrix holds a built page for whichever level it names.",
    macrosPre:
      "Paper and plate sit apart on this page by design: 150 g of protein against 181 g, 200 g of carbohydrate against 187 g, 67 g of fat against 56 g. To see the paper version recalculated at your own calories or with a different ratio, the ",
    macrosPost: " produces the gram figures to copy.",
    closingNote:
      "The weights are serving weights. Boiled egg, cooked rice, grilled chicken and tilapia, baked potato, and cooked mixed vegetables are all weighed after cooking; bread, cucumber, cheese, yogurt, apple, and oil are weighed as they are eaten.",
  },

  "3000/balanced": {
    levelGuide:
      "At 3000 calories balanced the hard part is not what to leave out — it is finishing. The day prints 3000 kcal across four meals, none of them small: 761 at breakfast, 1029 at lunch, 916 at dinner, and 294 as a snack. The foods are the ones that fill every page in this column; the portions are simply larger — 300 g of rice, a 300 g potato, 300 g of tilapia, 270 g of chicken breast — and a plate of that size has to be approached as steadily as a training session. The plan's answer to the volume problem is calorie density where it costs nothing: a 15 g measure of olive oil at lunch and a 225 g portion of boiled egg at breakfast carry calories without adding bulk.",
    systemGuide:
      "Thirty, forty, thirty at the top of the column is a split table of 225 g protein, 300 g carbohydrate, and 100 g fat — 900, 1200, and 900 kcal. The weighed day sums to 272 g, 272 g, and 90 g. Note what that means for anyone arriving here from a smaller page: protein does not stay at 225 g. The larger chicken, tilapia, egg, yogurt, and cheese portions push it to 272 g, while carbohydrate and fat settle under their lines at 272 g and 90 g. The extra protein is not a problem to fix; it is what the portions of this day are made of.",
    numbersPara:
      "Lunch alone is 1029 kcal, and its four lines explain it: 270 g of grilled chicken breast (446 kcal), 300 g of cooked rice (390 kcal), 300 g of green salad (60 kcal), and 15 g of olive oil (133 kcal). Dinner follows at 916 kcal with 300 g of tilapia, a 300 g baked potato, 300 g of cooked mixed vegetables, and 10 g of oil. Breakfast opens at 761 kcal on 225 g of boiled egg, 56 g of baladi bread, 150 g of cottage cheese, and 10 g of oil. The snack — 300 g of fat-free Greek yogurt and a 225 g apple — closes at 294 kcal. Nothing else is added; the volume is the food.",
    faqs: [
      {
        q: "I feel full long before the day is finished — how do I get through 3000 calories?",
        a: "By letting the measured fats do the carrying. The three oil measures on this page — 10 g at breakfast, 15 g at lunch, 10 g at dinner — add calories without adding a bite of volume, which is why they are weighed rather than splashed. The snack works the same way: 300 g of yogurt and a 225 g apple fit in a glass and a hand. Eat the 1029 kcal lunch when your appetite is at its strongest rather than saving it for late, and if you are still falling short, add through the flex items — not through desserts.",
      },
      {
        q: "Where do the 1029 calories in lunch actually come from?",
        a: "From four weighed lines. The 270 g of grilled chicken breast contributes 446 kcal, the 300 g of cooked rice 390 kcal, the 300 g of green salad 60 kcal, and the 15 g measure of olive oil 133 kcal. Chicken and rice together carry most of the meal, and the salad is there so the plate is not only protein and starch. If lunch ever needs to shrink or grow on a given day, the rice is the line the system adjusts first; keep the chicken where it is and the protein anchor survives.",
      },
      {
        q: "Will eating 3000 calories make me gain fat?",
        a: "It will make you gain weight if 3000 kcal is more than you burn, and how much of that weight is muscle depends on training, on the protein that comes with this day (272 g on the plate), and on how fast the scale climbs. The plan controls what it can: four structured meals, a high protein load, nothing liquid. Your weekly weight average, taken under the same conditions each time, tells you whether the figure is right; if it climbs faster than you want, step down a level rather than trimming meals at random.",
      },
      {
        q: "Can I split the day into five or six smaller meals?",
        a: "Yes, as a matter of timing. The plan is solved for four meals, and the 1029 kcal lunch is the one most people need to divide; eating the chicken and rice at midday and the salad later changes nothing in the day's totals, provided the oil is measured once and not once per sitting. What the page does not support is dropping a meal and doubling another: the gram weights assume four separate occasions to eat, and consolidating them tends to leave people too full to finish.",
      },
      {
        q: "I am on prescription medication — does a day this size need a physician's sign-off first?",
        a: "For medication that affects blood pressure or glucose, yes. This is general-purpose planning for healthy adults; a 3000 kcal day carrying 272 g of carbohydrate on the plate is a substantial load, and a day this size belongs in front of a physician before it belongs on your plate. The foods as printed contain no added salt, so the sodium question is about your seasoning, stock cubes, and any processed additions. Bring the printed grams, not a description of them, to that conversation.",
      },
    ],
    card1Pre:
      "A day this size is the one most worth customizing, because finishing it depends on foods you actually like. Keep the 3000 kcal total and the plate's 272 g of protein as the frame, then fill it with what you will eat. The fastest rebuild is ",
    card1Mid:
      " — it assembles a complete day in grams from your calorie figure, your system, and your preferred foods, and the AI generator is included with paid plans from Premium upward. If you would rather adjust this menu line by line for free, open the ",
    card1Post:
      " — visitors need no account — and enter the 270 g of chicken, the 300 g of rice, and the 15 g of oil at your own weights, watching each meal total as it builds.",
    card2Pre: "If 3000 came from an estimate rather than a measurement, the ",
    card2Post:
      " should come first: your real age, weight, height, and activity may point to a different level, and every level in the matrix is already written.",
    macrosPre:
      "At the top of the column the split table reads 225 g of protein, 300 g of carbohydrate, and 100 g of fat, while the plate reads 272, 272, and 90. To see either version at your own calories, the ",
    macrosPost: " converts the percentages into grams you can copy.",
    closingNote:
      "All weights are cooked or as served: the 225 g of boiled egg is weighed after boiling, the rice, potato, and mixed vegetables after cooking, and the chicken and tilapia after grilling. Large portions are easier to weigh accurately than small ones — use that advantage.",
  },
};

export const CELLS_AR: Record<string, UniqueCellContent> = {
  "1200/balanced": {
    levelGuide:
      "الـ1200 سعرة المتوازنة هي أصغر يوم تطبعه هذه المصفوفة، وقد بُني كما يُبنى كل شيء صغير: بلا أي زيادة. الإجمالي 1199 سعرة، منها 299 للفطور و406 للغداء و376 للعشاء و118 للوجبة الخفيفة. وعند هذا الحجم لا مكان على الطبق لصنف زينة؛ فالخبز البلدي قطعة من 17 جم قيمتها 47 سعرة، وزيت الزيتون محدود بـ5 جم في كل وجبة من الوجبات الثلاث الرئيسية، والتفاحة في الوجبة الخفيفة موزونة بـ90 جم لا مأخوذة بالحجم الذي وجدته في السوق. كل غرام مطبوع أدناه اضطر إلى تبرير وجوده ليبقى في الخطة، وقراءة اليوم بهذه النظرة هي المهارة التي يعلمها هذا المستوى.",
    systemGuide:
      "جدول التوزيع الملاصق للخطة يقرأ نسب 30/40/30 عند هذا المستوى هكذا: ‏90 جم بروتين (360 سعرة) و120 جم كربوهيدرات (480 سعرة) و40 جم دهون (360 سعرة). أما الطعام بعد وزنه فيحكي حكاية أخرى ينبغي سماعها قبل التسوق: ‏108 جم بروتين و106 جم كربوهيدرات و36 جم دهون. والزيادة في البروتين ليست خطأ في الحساب؛ فصدر الدجاج والبلطي والبيض المسلوق والزبادي والجبنة القريش مقسومة على الوجبات لتؤدي دورها، وقلة الدهن فيها تعني أنها تجلب بروتينًا أكثر مما يطلبه سطر الـ30%، فيهبط الكربوهيدرات والدهون قليلًا تحت هدفيهما بدلًا من ذلك. لا نقص في اليوم؛ الميزانية الصغيرة أُنفقت حيث تحمي العضل.",
    numbersPara:
      "تتبَّع الأرقام عبر اليوم تعرف أين ذهبت الميزانية. الغداء هو الوجبة الأكبر بـ406 سعرات لأنه يحمل أكبر حصة بروتين منفردة — ‏110 جم من صدر الدجاج المشوي بقيمة 182 سعرة — بجانب 120 جم من الأرز المطبوخ. ويأتي العشاء بعده بـ376 سعرة، قائمًا على 120 جم من البلطي وبطاطس مشوية بالوزن نفسه. ويستند الفطور (‏299 سعرة) إلى 90 جم من البيض المسلوق و60 جم من الجبنة القريشة، مع خيار يضيف قرمشة بـ9 سعرات فقط. وتُنهي الوجبة الخفيفة اليوم عند 118 سعرة: ‏120 جم زبادي يوناني خالي الدسم مع تفاحة 90 جم. والهدف 1200 سعرة، لكن الخطة تتوقف عند 1199 — وهذا صدق الميزان لا فجوة يجب اللحاق بها.",
    faqs: [
      {
        q: "هل يجوز حذف مقياس الزيت من إحدى الوجبات لتخفيف اليوم؟",
        a: "الأفضل ألا تفعل إلا إذا أعدت إغلاق اليوم بعدها. زيت الزيتون في هذه الخطة ثلاثة مقاييس من 5 جم، كل مقياس 44 سعرة، وهي 15 جم من أصل 36 جم من الدهن على الطبق. حذف مقياس واحد يعني يومًا يقل بـ44 سعرة عن هدفه ودهنًا يبتعد أكثر عن سطره في الجدول. فإن أردت تقليل الدهن فعلًا فافعل ذلك داخل مخطط الوجبات وزِن الأرز أو البطاطس من جديد حتى يقترب الإجمالي من 1199 سعرة مرة أخرى.",
      },
      {
        q: "الخبز في الفطور 17 جم فقط — أهو خطأ في الطباعة؟",
        a: "لا؛ إنه أصغر صنف في هذا اليوم عن قصد. النظام المتوازن يُبقي نشوية في كل وجبة رئيسية، وخبز الفطور هو الصنف المرن الذي يُقلَّص أو يُمدَّد ليهبط اليوم على هدفه. وعند 1200 سعرة لا يوجد له سوى 17 جم و47 سعرة، لكن حذفه يُنزل اليوم عن 1199 ويترك الفطور بلا نشوية. فإن لم تشتهِ الخبز فبدّله بنشوية أخرى وزِنها، ودَع مخطط الوجبات يعيد حساب اليوم حتى يعود الإجمالي إلى مكانه.",
      },
      {
        q: "لمن كُتب هذا المستوى، وهل يكفي لمن يتدرب بانتظام؟",
        a: "كُتب لجسم صغير أو لشخص قليل الحركة جدًا احتاج إلى إنزال رقمه إلى أدنى حد. ومن يتدرب بانتظام أو يعمل عملًا بدنيًا فكثيرًا ما تكون 1200 سعرة أقل مما يحتاجه، والجوع الدائم ليس تحديًا يُنتصر عليه بل إشارة إلى أن الرقم يحتاج إلى مراجعة. ابدأ بحاسبة السعرات بأرقام صادقة، فإن قالت إن رقمك أعلى فهذه المصفوفة فيها صفحات بُنيت لذلك الرقم.",
      },
      {
        q: "ما الذي لا تحسبه الخطة وقد يفسد اليوم من حيث لا أدري؟",
        a: "كل ما لا يُوزن: المشروبات ذات السعرات، والسكر في الشاي، والصلصات، وقطعة الخبز الثانية على الطاولة، والزيت الذي يُصب في المقلاة بالتخمين. الخطة تحسب 5 جم زيت زيتون في كل وجبة رئيسية ولا تحسب شيئًا لم يُطبع. في يوم قوامه 2000 سعرة قد يكون مثل هذا الخطأ هامشًا، أما في يوم قوامه 1199 سعرة فالحصة الصغيرة غير المحسوبة تُرى في الميزانية؛ ولذلك يبقى الميزان على الطاولة في كل وجبة هنا، لا في الغداء وحده.",
      },
      {
        q: "أتناول أدوية للسكري أو لضغط الدم — هل أبدأ هذا اليوم من تلقاء نفسي؟",
        a: "لا قبل محادثة. ما هنا خطة عامة لشخص بالغ سليم، وكلما صغر اليوم ضاقت هامشاته، فالدواء الذي يخفض السكر أو ضغط الدم يستحق أن يرى الطبيب الأرقام قبلك: ‏1199 سعرة، وسطر كربوهيدرات في الجدول قيمته 120 جم، و106 جم على الطبق فعلًا. اطبع الجدول وخذ هذه الأرقام معك، ودَع طبيبك يقرر؛ لا شيء في هذه الصفحة وصفة.",
      },
    ],
    card1Pre:
      "عند تخصيص أصغر يوم في المصفوفة ابدأ والميزان أمامك: إجمالي اليوم 1199 سعرة وبروتين الطبق 108 جم هما الرقمان اللذان يجب أن يبقيا، والمساحة للمناورة ضيقة. وأسرع طريقة لإعادة بناء اليوم: ",
    card1Mid:
      " — يكتب لك يومًا جديدًا بالغرامات من رقمك ونظامك والأطعمة التي تقبلها (التوليد بالذكاء الاصطناعي ميزة للمشتركين المدفوعين — بريميوم فما فوق). فإن أحببت أن تعدّل صنفًا صنفًا بلا مقابل فافتح ",
    card1Post:
      " — يعمل للزائر من غير حساب — وأدخل أطعمة هذا اليوم (‏110 جم دجاجًا، و17 جم خبزًا، وكل مقياس زيت 5 جم) بأوزانك أنت، وراقب الإجماليات وهي تتحدث حتى تعرف أين يهبط اليوم.",
    card2Pre: "وإن كان 1200 تخمينًا لا رقمًا قستَه ف",
    card2Post:
      " يحسمه قبل أن تزن صنفًا واحدًا: أدخل عمرك ووزنك وطولك ونشاطك الأسبوعي الحقيقي، فإن أشار الناتج إلى مستوى أعلى فالمصفوفة فيها صفحته جاهزة.",
    macrosPre:
      "اقرأ الجدول بجانب الخطة على أنه التوزيع على الورق، والطبق على أنه التوزيع في الواقع: ‏90 جم بروتين على الورق و108 جم على الطبق. وإن أردت أن ترى كيف تتغير النسب عند سعراتك أنت ف",
    macrosPost: " يعطيك كل توزيع بالغرامات جاهزًا للنقل إلى المخطط.",
    closingNote:
      "كل الأوزان أوزان التقديم: مطبوخة، أو جاهزة للأكل كما تُباع. زِن البيض بعد سلقه، والأرز والبطاطس بعد طهيهما، والزيت بملعقة فوق الميزان لا بالعين.",
  },

  "1500/balanced": {
    levelGuide:
      "غالبًا ما تقضي رحلة إنقاص الدهن أطول مراحلها عند هذا الرقم، واليوم المتوازن على 1500 سعرة مكتوب لتلك المرحلة تحديدًا: عجز يمكن الاحتمال به لأن الوجبات تظل تشبه الوجبات. تطبع الصفحة 1501 سعرة — ‏357 فطورًا و536 غداءً و459 عشاءً و149 وجبةً خفيفة — وهو شكل له قمة واحدة واضحة في منتصف النهار ووجبتان أهدأ على جانبيها. وفيه أيضًا أدنى مستوى تحصل فيه وجبة على مقياس ثانٍ من الزيت: ‏الغداء يأخذ 10 جم بينما يلتزم الفطور والعشاء بـ5 جم.",
    systemGuide:
      "على الورق، تعطي نسب النظام المتوازن الثلاث (30/40/30) عند 1500 سعرة: ‏113 جم بروتين و150 جم كربوهيدرات و50 جم دهون، أي 450 و600 و450 سعرة. واليوم الموزون يخرج بـ136 جم و132 جم و47 جم، وهذا النمط يستحق أن يُسمّى لأنه يتكرر عند كل مستوى من مستويات هذا النظام: البروتين يعلو سطره، والاثنان الآخران يهبطان تحتهما. والسبب على الطبق؛ فالدجاج والبلطي والبيض والزبادي والقريش هي ما يجعل يوم الـ1500 يشبه وجبة حقيقية، وحصصها التي تؤدي هذا الدور تجلب بروتينًا يتجاوز 113 جم. والخطة لا تضيف نشويات لتسوية الجدول، بل تترك الورق والطبق على خلاف ويخبرك به.",
    numbersPara:
      "الغداء هو مفصل اليوم بـ536 سعرة. معظمه 135 جم من صدر الدجاج المشوي (223 سعرة) و150 جم من الأرز المطبوخ (195 سعرة)، ومعهما 150 جم من السلطة الخضراء (30 سعرة) ومقياس زيت زيتون 10 جم (88 سعرة). ويأخذ العشاء 459 سعرة من 150 جم بلطي وبطاطس مشوية 150 جم و150 جم من الخضار المشكلة المطبوخة. ويفتح الفطور اليوم بـ357 سعرة: ‏115 جم بيض مسلوق و75 جم جبنة قريش و75 جم خيار وقطعة خبز بلدي 18 جم و5 جم زيت. وتُغلق الوجبة الخفيفة اليوم عند 149 سعرة بـ150 جم زبادي يوناني خالي الدسم وتفاحة 115 جم. ويهبط الإجمالي فوق عنوانه بسعرة واحدة: ‏1501.",
    faqs: [
      {
        q: "لماذا يحمل الغداء مقياس زيت 10 جم والوجبتان الأخريان 5 جم؟",
        a: "لأن وصفة الغداء في هذا المستوى تحمل مقياسًا 10 جم بينما يلتزم الفطور والعشاء بـ5 جم، والـ88 سعرة التي يضيفها هي ما يرفع الغداء إلى قمته البالغة 536 سعرة — ضعف الـ44 سعرة التي يضيفها كل من المقياسين الآخرين. وهذا يجعل الغداء الطبق الأكثف سعريًا في اليوم والذي يستحق أكثر عناية في الوزن؛ فرشة زيت زائدة هنا أغلى من مثلها في أي مكان آخر. وإن كان الزيت موضع التقليم الذي تريده فخُذه بخطوات 5 جم وراقب استجابة إجمالي اليوم.",
      },
      {
        q: "هل أستبدل التفاحة في الوجبة الخفيفة بفاكهة أخرى؟",
        a: "نعم، بشرط الوزن لا التخمين. الوجبة الخفيفة هنا 150 جم زبادي يوناني خالي الدسم (89 سعرة) مع تفاحة 115 جم (60 سعرة)، أي 149 سعرة معًا. والموز بالوزن نفسه يجلب سعرات أكثر، لذا سيتحرك اليوم؛ أدخل الفاكهة الجديدة في مخطط الوجبات بوزنها الحقيقي واقرأ الإجمالي الجديد. فإن ابتعد عن 1501 فأعِده بالأرز أو البطاطس أو الزيت، لا بقصّ البروتين.",
      },
      {
        q: "هل يجب أن أرفع الكربوهيدرات إلى سطر الـ150 جم؟",
        a: "لا. جدول التوزيع يطبع 150 جم كربوهيدرات لأنها 40% من 1500 سعرة؛ أما الطبق الموزون فيقدم 132 جم يحملها الأرز والبطاطس وقطعة الخبز والتفاحة والخضار. والفارق قائم لأن البروتين أخذ الغرفة. وأكل أرز أو خبز إضافي لمجرد مطابقة سطر مطبوع يضيف سعرات لم تُدرج في ميزانية اليوم. فاقرأ 150 جم على أنها ما يسمح به التوزيع، و132 جم على أنها ما تقدمه هذه القائمة، ولتكن القائمة هي الرقم الصادق.",
      },
      {
        q: "هل أعيد هذا اليوم نفسه كل يوم أم أبدّل بين أيام مختلفة؟",
        a: "إعادته لا تفسده؛ فالقائمة نفسها يومًا بعد يوم تعطيك المرجع نفسه — ‏1501 سعرة و136 جم بروتين في كل مرة تطبخها. والتنوع مطلوب داخل الأدوار لا خارجها: بدّل مصدر البروتين بآخر قليل الدهن، والنشوية بنشوية، والخضار بخضار، ثم أعد الوزن في مخطط الوجبات. ما يحفظ التزامك على المدى الطويل هو معرفة شكل اليوم، لا حفظ أصنافه.",
      },
      {
        q: "أنا حامل أو أُرضع — هل يصلح لي هذا اليوم؟",
        a: "هذه الصفحة لم تُكتب لتلك المرحلة. ما فيها تخطيط عامًا للبالغين الأصحاء، والحمل والرضاعة تغيّران حاجة الجسم إلى السعرات والبروتين بطريقة لا يستطيع يوم مطبوع قوامه 1501 سعرة أن يستبقها. فإن كنت حاملًا أو مرضعًا أو تخططين للحمل فخذ الخطة إلى طبيبك أو قابلتك كنموذج على بنية النظام — الأطعمة، وشكل الوجبات الأربع، والدهون المقاسة — ودَعهم يحددون الأرقام.",
      },
    ],
    card1Pre:
      "تخصيص يوم في منطقة العمل معناه حماية ما يجعله ممكنًا: إجمالي 1501 سعرة وبروتين 136 جم على الطبق. احفظ الرقمين وأعد ترتيب بقية اليوم كما شئت. ولتوليد اليوم كاملًا بسرعة استخدم ",
    card1Mid:
      " — يخرج لك بيومًا جديدًا بالغرامات من رقمك ونظامك والأطعمة التي تقبلها، والتوليد بالذكاء الاصطناعي فيه ميزة مدفوعة (للمشتركين من مستوى بريميوم صعودًا). وإن أحببت الضبط بيدك وبلا مقابل ف",
    card1Post:
      " هو الطريق المجاني المفتوح للزائر بلا حساب: أدخل أطعمة هذه القائمة (‏135 جم دجاجًا، و150 جم أرزًا، و10 جم زيت في الغداء) بأوزانك أنت وراقب الإجماليات وهي تتحدث وأنت تكتب.",
    card2Pre: "لا تعرف إن كان 1500 رقمك أم رقمًا اخترتَه؟ ف",
    card2Post:
      " يجيب عن ذلك من عمرك ووزنك وطولك ونشاطك الحقيقي قبل أن تلتزم بمستوى — وإن كان الجواب أعلى أو أدنى فالصفحات المجاورة مكتوبة بالفعل.",
    macrosPre:
      "جدول التوزيع والطبق الموزون يختلفان هنا عن قصد — ‏113 جم بروتين في الجدول مقابل 136 جم على الطبق — وكلا الرقمين صحيح. وإن أردت تحريك النسب نفسها، عند 1500 سعرة أو عند أي رقم آخر، ف",
    macrosPost: " يحوّل التوزيع الذي تختاره إلى غرامات جاهزة للنسخ.",
    closingNote:
      "كل وزن هنا هو وزن الطعام كما يُقدَّم: الدجاج والبلطي يُوزنان مطبوخين، والأرز بعد أن يشرب ماءه، والبطاطس بعد الشوي، والزيت بملعقة على الميزان.",
  },

  "1800/balanced": {
    levelGuide:
      "في عمود النظام المتوازن كله لا يهبط على رقمه بالضبط إلا هذا المستوى وأعلى المستويات؛ فيوم الـ1800 سعرة يطابق رقمه مطابقة تامة: ‏1800 سعرة، منها 462 فطورًا و622 غداءً و540 عشاءً و176 وجبةً خفيفة. والخبر الحقيقي عند هذا الرقم أن الوجبات الرئيسية الثلاث تقع كلها في نطاق يمتد من 462 إلى 622 سعرة، أي أن اليوم يخرج من منطق التقليل إلى منطق القائمة. ويظهر الخبز البلدي في الفطور قطعةً حقيقية — ‏39 جم و107 سعرة — لا مجرد إشارة إلى الخبز.",
    systemGuide:
      "بالغرامات، يعني توزيع 30/40/30 على 1800 سعرة في الجدول: ‏135 جم بروتين (540 سعرة) و180 جم كربوهيدرات (720 سعرة) و60 جم دهون (540 سعرة). واليوم الموزون يقدم 165 جم و164 جم و54 جم على هذا الترتيب، واتجاه الفارق هو ذاته في كل صفحات هذا النظام: مصادر البروتين تتجاوز سطرها، والأرز والبطاطس والزيت المقاس تقصر عنه. وما يتغير في منتصف العمود هو أن ذلك يحدث بارتياح؛ فصدر دجاج 160 جم وسمكة بلطي 180 جم حصتان تشبهان وجبة كاملة، وتجلبان البروتين فوق هدفه من غير مسحوق يُضاف إلى اليوم.",
    numbersPara:
      "الغداء قمة اليوم بـ622 سعرة: ‏160 جم صدر دجاج مشوي (264 سعرة) و180 جم أرز مطبوخ (234 سعرة) و180 جم سلطة خضراء (36 سعرة) و10 جم زيت زيتون (88 سعرة). ويقترب العشاء منه بـ540 سعرة: ‏180 جم بلطي، وبطاطس مشوية 180 جم، و180 جم خضار مشكلة مطبوخة، و5 جم زيت. ويأخذ الفطور 462 سعرة من 135 جم بيض مسلوق و39 جم خبز بلدي و90 جم جبنة قريش و90 جم خيار و5 جم زيت. وتضيف الوجبة الخفيفة — ‏180 جم زبادي يوناني وتفاحة 135 جم — ‏176 سعرة. أربع وجبات، وإجمالي واحد بلا كسور.",
    faqs: [
      {
        q: "اليوم يطابق 1800 سعرة بالضبط — هل هو إذن أدق من المستويات الأخرى؟",
        a: "لا، ومن الخطأ قراءته هكذا. طعام يُوزن بخطوات 5 جم لن يهبط على رقم اعتباطي بالسعرة، والمحرك يقبل اليوم الذي ينتهي على بعد نحو 10 سعرات من هدفه؛ وعند هذا المستوى صادف أن الانتهاء كان على الرقم نفسه، وعند غيره يكون بسعرة فوق أو تحت. ودقتك الحقيقية تأتي من ميزان مطبخك لا من الرقم المطبوع هنا؛ فخطأ 5 جم في الزيت يساوي أكثر من فارق التقريب في أي صفحة.",
      },
      {
        q: "لا أرغب في الأكل مبكرًا — هل أنقل جزءًا من الفطور إلى المساء؟",
        a: "نعم؛ فالمحرك يحرس إجمالي اليوم وبنيته من أربع وجبات، لا الساعة. الفطور هنا 462 سعرة، والجزء السهل نقله هو الخبز (‏39 جم، ‏107 سعرة) والجبنة القريشة (‏90 جم، ‏88 سعرة). فإن نقلت كلتيهما بقي الفطور بيضًا وخيارًا وزيتًا — وجبة افتتاح ضئيلة — فالأنظف أن تنقل الخبز وحده وتبقي البروتين مكانه، ثم ترى إجماليات الوجبات الجديدة في مخطط الوجبات. وأيًّا ما رتبت فليُغلق اليوم عند 1800.",
      },
      {
        q: "هل هذا المستوى للخسارة أم للتثبيت؟",
        a: "بحسب من يقف على الميزان، والصفحة لا تعرف من هو. الرجل الكبير أو كثير النشاط يجد في 1800 سعرة عجزًا هادئًا، والمرأة النشطة قد تجدها تثبيتًا مريحًا، والجسم الأصغر قد يجد فيها زيادة. والنظام لا يغيّر هذه الحساب، بل يرتب السعرات فقط. شغّل حاسبة السعرات بأرقام صادقة، ودَع الناتج لا استدارة الرقم هو الذي يقرر إن كانت هذه صفحتك.",
      },
      {
        q: "أين أضع التدريب في هذا اليوم؟",
        a: "حيث يستفيد من غداء الـ622 سعرة. تلك الوجبة تحمل أكبر حصة نشوية في اليوم — ‏180 جم أرز مطبوخ — فالتدريب بعد الظهر، بعد الغداء بساعات، يصرف الوقود حيث وُضع. ومن يتدرب صباحًا فبوسعه أن يبدّل حجمي الغداء والعشاء في مخطط الوجبات أو ينقل جزءًا من الأرز إلى الفطور. والمحرك يثبت الإجمالي عند 1800 سعرة والبروتين عند 165 جم على الطبق؛ أما التوقيت حولهما فاختيارك.",
      },
      {
        q: "لديّ مرض في الكلى — هل البروتين في هذا اليوم مناسب لي؟",
        a: "هذه الصفحة لم تُكتب لمن لديه مرض كلوي. ما فيها تخطيط عام للبالغين الأصحاء، والبروتين على هذا الطبق — ‏165 جم — رقم يستحق أن يراه طبيبك قبل أن تبدأ لا بعده. اطبع الجدول وخذه معك، ودَع القرار لطبيبك؛ ما هنا مادة نقاش لا وصفة.",
      },
    ],
    card1Pre:
      "المستوى الأوسط أسهل ما يُعدَّل لأن فيه مساحة؛ أثبت اليوم على 1800 سعرة واحفظ بروتين الطبق عند 165 جم، ثم غيّر ما شئت بعدهما. وإن أردت أن يُبنى اليوم لك كاملًا فاتجه إلى ",
    card1Mid:
      " — يولّد يومًا كاملًا بالغرامات حول رقمك ونظامك وما تفضله من طعام، والتوليد بالذكاء الاصطناعي فيه للمشتركين المدفوعين (بريميوم وأعلى). وللضبط المجاني صنفًا صنفًا افتح ",
    card1Post:
      " من أي متصفح ومن غير تسجيل دخول، وأدخل أطعمة هذا اليوم (‏160 جم دجاجًا، و180 جم بلطيًا، و39 جم خبزًا) بأوزانك، واقرأ إجماليات الوجبات وهي تتحدث.",
    card2Pre: "وإن كان 1800 تقديرًا لا رقمًا تحققتَ منه فدَع ",
    card2Post:
      " يمتحنه أولًا بعمرك ووزنك وطولك ونشاطك الحقيقي — والمستوى الذي يجاور الناتج مبني جاهز في المصفوفة.",
    macrosPre:
      "على الورق يقرأ التوزيع هنا 135 جم بروتين و180 جم كربوهيدرات و60 جم دهون؛ وعلى الطبق يقرأ 165 و164 و54. وكلاهما ليوم واحد. وإن أردت إعادة حساب التوزيع عند سعرات أخرى أو بنسب أخرى ف",
    macrosPost: " يطبعها لك بالغرامات لتنقلها كما هي.",
    closingNote:
      "الأوزان هي أوزان الطعام عند وصوله إلى الطبق: البيض يُوزن مسلوقًا، والدجاج والبلطي بعد الشوي، والأرز والخضار المشكلة بعد الطبخ، والبطاطس بعد الشوي؛ والخيار والتفاحة يُوزنان كما اشتريتَهما.",
  },

  "2000/balanced": {
    levelGuide:
      "كل صفحة أخرى في عمود النظام المتوازن هي هذا اليوم بعد تحجيمه؛ فالوجبات الأساسية كُتبت على 2000 سعرة ثم كُبِّرت وصُغِّرت على امتداد العمود، ولهذا تبدو الأرقام أدناه بهذا الشكل: ‏200 جم أرز، و200 جم بلطي، وبطاطس 200 جم، و200 جم خضار مشكلة، و200 جم سلطة، و200 جم زبادي. ويبلغ الإجمالي 1999 سعرة — ‏522 فطورًا و685 غداءً و596 عشاءً و196 وجبةً خفيفة — أي أقل من عنوانها بسعرة واحدة. ومن كان نشاطه متوسطًا فهذا هو الرقم الذي يُنظَّم حوله العمود كله، والصفحة التي تُقرأ لمن أراد رؤية النظام في أبسط صوره.",
    systemGuide:
      "عند المستوى المرجعي يكون توزيع 30/40/30 سهل التذكر: ‏150 جم بروتين (600 سعرة) و200 جم كربوهيدرات (800 سعرة) و67 جم دهون (600 سعرة). أما الأطعمة الموزونة فتجمع 181 جم و187 جم و56 جم. ورقم البروتين — ‏31 جم فوق السطر — هو توقيع هذا النظام الصادق: حصص الدجاج (‏180 جم) والبلطي (‏200 جم) والبيض المسلوق (‏150 جم) والزبادي (‏200 جم) والقريش (‏100 جم) تجلب بروتينها معها، والمحرك لا يقصها لتلائم نسبة. وفي مقابل ذلك تهبط الكربوهيدرات والدهون تحت سطريهما.",
    numbersPara:
      "الغرامات على هذه الصفحة مستديرة عن قصد، وقراءتها بترتيب الوجبات تُظهر قالب النظام. الفطور (‏522 سعرة): ‏150 جم بيض مسلوق، و48 جم خبز بلدي، و100 جم جبنة قريش، و100 جم خيار، و5 جم زيت زيتون. الغداء (‏685 سعرة): ‏180 جم صدر دجاج مشوي، و200 جم أرز مطبوخ، و200 جم سلطة خضراء، و10 جم زيت زيتون. العشاء (‏596 سعرة): ‏200 جم بلطي، وبطاطس مشوية 200 جم، و200 جم خضار مشكلة مطبوخة، و5 جم زيت زيتون. والوجبة الخفيفة (‏196 سعرة): ‏200 جم زبادي يوناني خالي الدسم مع تفاحة 150 جم. ولا يحتاج صنف في القائمة إلى كسور ليُطبخ.",
    faqs: [
      {
        q: "لماذا يزن كثير من الأصناف على هذه الصفحة 200 جم بالضبط؟",
        a: "لأن الـ2000 سعرة هي المستوى الذي كُتبت عليه الوجبات الأساسية. وحين يعيد المحرك تحجيم اليوم لمستوى آخر يمدّ كل حصة بمقدار مترابط — فالأرز 200 جم هنا يصير حصة أكبر أو أصغر في الصفحات المجاورة — ولا يُضبط على حدة إلا الأصناف المرنة والزيوت المقاسة ليهبط كل إجمالي على هدفه. لذلك تُعدّ قراءة هذه الصفحة أقصر طريق لتعلّم شكل النظام: من عرف هذا اليوم عرف كل يوم متوازن.",
      },
      {
        q: "الجدول يقول 67 جم دهون والأطعمة تجمع 56 جم — أين ذهب الدهن؟",
        a: "لم يذهب إلى مكان؛ لأنه لم يُضف أصلًا. الرقم 67 جم هو 30% من 2000 سعرة على الورق، أما 56 جم فهو ما تحمله القائمة بعد حساب مقاييس الزيت الثلاثة (‏5 و10 و5 جم) ودهن صفار البيض المسلوق. والفارق قائم لأن البروتين تجاوز سطره ولا بد أن يتراجع شيء. وإن أردت تقريب الطبق من الجدول فزدِ الزيت بخطوات 5 جم في الوجبة التي تختارها وراقب إجمالي اليوم في مخطط الوجبات؛ سيرتفع فوق 1999 وأنت تفعل.",
      },
      {
        q: "هل الوجبة الخفيفة البالغة 196 سعرة ضرورية أم يمكن حذفها؟",
        a: "حذفها ممكن، لكنك تخسر بها أكثر من 196 سعرة. فالوجبة الخفيفة هي الفاكهة الوحيدة في اليوم ومصدر الألبان الثاني فيه: ‏200 جم زبادي يوناني خالي الدسم (118 سعرة) وتفاحة 150 جم (78 سعرة). فإن ضممتها إلى العشاء صار العشاء جلسة أكبر بالعناصر نفسها، وقد يناسب هذا بعض الناس دون بعض. وإن كان التوقيت هو المشكلة فانقلها إلى ساعة الخمود بعد الظهر؛ إجمالي اليوم وبروتين الطبق عند 181 جم يبقيان في الحالين.",
      },
      {
        q: "هل يصلح هذا اليوم للمرأة والرجل على السواء؟",
        a: "الغرامات المطبوعة واحدة لكل من تحقق له رقم 2000 سعرة، ولا تفرّق الصفحة بين من يقرأها. والاختلاف يُحسم قبل الوصول إلى هنا: فالوزن والطول ومقدار النشاط هي ما يحدد في حاسبة السعرات إن كانت 2000 سعرة عجزًا لجسم كبير أو كثير الحركة، أو تثبيتًا لجسم أقل حركة. وأما النظام فيرتب السعرات بعد أن يُعرف رقمها، ولا يغيّر في الحساب شيئًا.",
      },
      {
        q: "لديّ سكري من النوع الثاني — كيف أقرأ أرقام الكربوهيدرات هنا؟",
        a: "أرقامًا تُعرض على الطبيب لا يُعمل بها منفردة. جدول التوزيع يسمح بـ200 جم كربوهيدرات؛ والطبق الموزون يقدم 187 جم موزعة هكذا: ‏56 جم في الأرز، و42 جم في البطاطس، و26 جم في الخبز، و21 جم في التفاحة، والباقي في الخضار والزبادي. وأما كيف تلائم هذه الحصة دواءك وأهداف سكرك فسؤال طبي. وهذه الصفحة مرجع عام للبالغين الأصحاء؛ اطبعها وخذ أرقامها إلى طبيبك، ولتكن الخطة بداية تلك المحادثة لا نهايتها.",
      },
    ],
    card1Pre:
      "لأن هذا اليوم هو القالب، فهو أيضًا أفضل يوم يُتعلَّم عليه. ومرساتان تحدّدانه: إجمالي 1999 سعرة وبروتين 181 جم تقدمه الأطعمة؛ وكل ما عداهما يتحرك حولهما. ولتوليد نسختك استخدم ",
    card1Mid:
      " وأعطه رقمك ونظامك والأطعمة التي تقبلها، فيعيد لك يومًا كاملًا بالغرامات (التوليد بالذكاء الاصطناعي لأصحاب الاشتراكات المدفوعة ابتداءً من بريميوم). وإن أردت تعديل هذا اليوم نفسه ف",
    card1Post:
      " يتيح لكل زائر العمل من غير حساب: أدخل الأطعمة كما طُبعت (‏200 جم أرزًا، و180 جم دجاجًا، و5 جم أو 10 جم زيتًا في الوجبة) وغيّر الأوزان حتى تقرأ الإجماليات يومك أنت.",
    card2Pre: "قبل أن تعدّ الـ2000 رقمك تحقق منه بـ",
    card2Post:
      ": عمرك الصادق ووزنك وطولك وقياس نشاطك تُدخل، فيخرج لك رقم متحقق؛ والمصفوفة فيها صفحة مبنية لأي مستوى يسميه.",
    macrosPre:
      "الورق والطبق يبتعدان بعضهما عن بعض على هذه الصفحة عن قصد: ‏150 جم بروتين مقابل 181، و200 جم كربوهيدرات مقابل 187، و67 جم دهون مقابل 56. وإن أردت رؤية نسخة الورق محسوبة عند سعراتك أو بنسبة أخرى ف",
    macrosPost: " ينتج الغرامات التي تنقلها.",
    closingNote:
      "الأوزان أوزان التقديم: البيض المسلوق والأرز المطبوخ والدجاج والبلطي المشويان والبطاطس المشوية والخضار المشكلة المطبوخة تُوزن كلها بعد الطبخ؛ والخبز والخيار والجبنة والزبادي والتفاحة والزيت تُوزن كما تُؤكل.",
  },
};
