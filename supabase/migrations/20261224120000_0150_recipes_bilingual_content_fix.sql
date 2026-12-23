-- 0150 — RECIPES-BILINGUAL-CONTENT-FIX (2026-12-24, Africa/Cairo)
--
-- Full bilingual (AR+EN) audit of ALL 33 published recipe pairs
-- (2026-12-23 read-only production snapshot via PostgREST). This
-- migration fixes every CONFIRMED error class the audit found:
--
--   A. Dish/fish naming: a surface naming a fish/dish the recipe
--      does not contain —
--        1. seared-scallops-…: AR title/meta «أسقلوب» → جمبري.
--        2. oven-baked-grouper-…: «خضار البهارات» → «تتبيلة البهارات العربية».
--        3. grilled-sea-bass-…: EN «Sea Bass» → Cod (the actual fish).
--        4. grilled-sea-bream-…: EN «Sea Bream»/AR «بوري» → Tilapia/بلطي.
--        5. quinoa-spaghetti-…: «سباغيتي/spaghetti» dropped — no pasta
--           in the recipe (quinoa grains + shrimp).
--        6. levantine-bulgur-tabbouleh: AR «البقوليات» → «البرغل».
--        7. chicken-thighs-…: AR «صفيحة» (pastry) → «أوراك دجاج».
--   B. Embedded step numbering — 199 step texts carry «N.»/emoji
--      prefixes duplicating the page's own ordered-list numbers
--      (29 step arrays across 24 recipes, both languages).
--   C. Five legacy AR image alts embedding raw English names.
--   D. Misleading EN meta («Turkish-inspired» shakshuka).
--   E. meal_types classification: salmon salad tagged drink and
--      ginger soup tagged healthy-dessert → both dinner.
--   F. Language quality: «الفوطة»→«الشوفان»؛ «البلح المكسرات»→«البلح والمكسرات»؛
--      «ذب»→«أذب»؛ «سُمّيت»→«استمتع بـ»؛ «تمتاز القوام»→«يتميز بقوام»؛
--      «العسل نحل»→«عسل النحل»؛ «زيت دوار الشمس عباد الشمس»→«زيت دوار الشمس»؛
--      «التوافو»→«التوفو».
--   G. Ingredient display names: the three «(بديل …)»/«(substitute …)»
--      parentheticals removed — the wrong fish stops appearing on
--      cards/details/SEO; substitution guidance stays in the subs blocks.
--
-- SLUGS ARE NOT TOUCHED (owner directive): the five slug↔content
-- mismatches are recorded with SEO impact in
-- docs/healthy-recipes-platform/CONTENT-BILINGUAL-AUDIT-2026-12-24.md.
--
-- Idempotent by construction: every UPDATE is guarded on the row id
-- AND the exact pre-fix value, so a re-run (or content re-authored
-- later) is a no-op. Data only — no schema, no RLS, no customer data.
BEGIN;

UPDATE recipe_versions SET
  excerpt = $txt$تجمع وصفة أوراك الدجاج بالزعتر وزيت الزيتون بين نكهات البحر الأبيض المتوسط وتوازن غذائي مميز. 4 حصص، تحضير 15 دقيقة، طهي 40 دقيقة. كل حصة تحتوي على 466 سعرة، 43.7 جم بروتين، 36.9 جم كربوهيدرات، 16.4 جم دهون، و4.8 جم ألياف.$txt$, meta_description = $txt$أوراك دجاج مع بطاطس، زعتر، زيت زيتون وعصير ليمون، سهلة التحضير، مثالية للوجبة الخفيفة. 4 حصص، 466 سعرة.$txt$, meta_title = $txt$أوراك دجاج بالزعتر وزيت الزيتون – وجبة خفيفة متوسطية$txt$, storage_info = $txt$احفظ الطبق في حاوية محكمة الإغلاق في الثلاجة لمدة يومين. لإعادة التسخين، يُفضَّل استخدام الفرن لتجنب فقدان القرمشة.$txt$, title = $txt$أوراك دجاج بالزعتر وزيت الزيتون$txt$, updated_at = now()
WHERE id = 'fed17729-611a-4e0d-beb2-35edf8328794' AND excerpt = $txt$تجمع صفيحة الدجاج بالزعتر وزيت الزيتون بين نكهات البحر الأبيض المتوسط وتوازن غذائي مميز. 4 حصص، تحضير 15 دقيقة، طهي 40 دقيقة. كل حصة تحتوي على 466 سعرة، 43.7 جم بروتين، 36.9 جم كربوهيدرات، 16.4 جم دهون، و4.8 جم ألياف.$txt$ AND meta_description = $txt$صفيحة دجاج مع بطاطس، زعتر، زيت زيتون وعصير ليمون، سهلة التحضير، مثالية للوجبة الخفيفة. 4 حصص، 466 سعرة.$txt$ AND meta_title = $txt$صفيحة دجاج بالزعتر وزيت الزيتون – وجبة خفيفة متوسطية$txt$ AND storage_info = $txt$احفظ الصفيحة في حاوية محكمة الإغلاق في الثلاجة لمدة يومين. لإعادة التسخين، يُفضَّل استخدام الفرن لتجنب فقدان القرمشة.$txt$ AND title = $txt$صفيحة دجاج بالزعتر وزيت الزيتون$txt$;

UPDATE recipe_versions SET
  meta_title = $txt$Grilled Cod with Freekeh & Okra – Easy Dinner$txt$, title = $txt$Grilled Cod with Freekeh and Okra$txt$, updated_at = now()
WHERE id = '9c5bbbfb-df9f-4cc0-b1b9-4e7383ad17da' AND meta_title = $txt$Grilled Sea Bass with Freekeh & Okra – Easy Dinner$txt$ AND title = $txt$Grilled Sea Bass with Freekeh and Okra$txt$;

UPDATE recipe_versions SET
  excerpt = $txt$وصفة صحية ومتوازنة بعد التمرين: سمك بلطي مشوي مع تبولة الكينوا، 456 سعرة · بروتين 39.1 جم · كربوهيدرات 41 جم · دهون 16 جم · ألياف 5.9 جم. حصص: 2، تحضير 15 دقيقة، طهي 20 دقيقة.$txt$, meta_description = $txt$استمتع بوجبة صحية بعد التمرين: سمك بلطي مشوي مع تبولة الكينوا الغنية بالبروتين والألياف، تحضير سريع ومغذي لحصتين.$txt$, meta_title = $txt$سمك بلطي مشوي مع تبولة الكينوا - وصفة متوازنة بعد التمرين$txt$, title = $txt$سمك بلطي مشوي مع تبولة الكينوا$txt$, updated_at = now()
WHERE id = 'cf9be14e-4dff-427d-a4b2-f1dba7483ca8' AND excerpt = $txt$وصفة صحية ومتوازنة بعد التمرين: سمك بوري مشوي مع تبولة الكينوا، 456 سعرة · بروتين 39.1 جم · كربوهيدرات 41 جم · دهون 16 جم · ألياف 5.9 جم. حصص: 2، تحضير 15 دقيقة، طهي 20 دقيقة.$txt$ AND meta_description = $txt$استمتع بوجبة صحية بعد التمرين: سمك بوري مشوي مع تبولة الكينوا الغنية بالبروتين والألياف، تحضير سريع ومغذي لحصتين.$txt$ AND meta_title = $txt$سمك بوري مشوي مع تبولة الكينوا - وصفة متوازنة بعد التمرين$txt$ AND title = $txt$سمك بوري مشوي مع تبولة الكينوا$txt$;

UPDATE recipe_versions SET
  excerpt = $txt$A fast, protein‑rich Mediterranean dish that pairs smoky grilled tilapia with a fresh quinoa tabbouleh. Ready in 35 minutes, it delivers 456 kcal · protein 39.1 g · carbs 41 g · fat 16 g · fiber 5.9 g per serving – perfect for refueling after a workout.$txt$, meta_description = $txt$A quick, protein‑packed Mediterranean grill: tilapia, fluffy quinoa tabbouleh, and bright herbs. Ready in 35 minutes, perfect for post‑workout recovery.$txt$, meta_title = $txt$Grilled Tilapia with Quinoa Tabbouleh – Post‑Workout Meal$txt$, title = $txt$Grilled Tilapia with Quinoa Tabbouleh – Post‑Workout Power Meal$txt$, updated_at = now()
WHERE id = 'f9f8db55-2dd3-450f-b0ba-4fa61ee620c5' AND excerpt = $txt$A fast, protein‑rich Mediterranean dish that pairs smoky grilled sea bream with a fresh quinoa tabbouleh. Ready in 35 minutes, it delivers 456 kcal · protein 39.1 g · carbs 41 g · fat 16 g · fiber 5.9 g per serving – perfect for refueling after a workout.$txt$ AND meta_description = $txt$A quick, protein‑packed Mediterranean grill: sea bream, fluffy quinoa tabbouleh, and bright herbs. Ready in 35 minutes, perfect for post‑workout recovery.$txt$ AND meta_title = $txt$Grilled Sea Bream with Quinoa Tabbouleh – Post‑Workout Meal$txt$ AND title = $txt$Grilled Sea Bream with Quinoa Tabbouleh – Post‑Workout Power Meal$txt$;

UPDATE recipe_versions SET
  excerpt = $txt$وصفة خفيفة ومغذية لتشيز كيك ياباني يعتمد على التوفو (الجبنة القريش) والزبادي اليوناني، تُقدَّم في 4 حصص فقط. تستغرق التحضير 20 دقيقة والطهي 30 دقيقة، وتوفر كل حصة 414 سعرة حرارية، 13.9 غ بروتين، 15.2 غ كربوهيدرات، 34.2 غ دهون، و1.9 غ ألياف. يتميز بقوام ناعم ونكهة متوازنة بين الحموضة الخفيفة للليمون والقرفة الدافئة.$txt$, meta_description = $txt$وصفة تشيز كيك ياباني خفيف بالتوفو والزبادي، 414 سعرة للحصة، جاهز في 50 دقيقة.$txt$, updated_at = now()
WHERE id = 'bdd46476-ba6e-4311-8370-ad5e84c9db6e' AND excerpt = $txt$وصفة خفيفة ومغذية لتشيز كيك ياباني يعتمد على التوفو (الجبنة القريش) والزبادي اليوناني، تُقدَّم في 4 حصص فقط. تستغرق التحضير 20 دقيقة والطهي 30 دقيقة، وتوفر كل حصة 414 سعرة حرارية، 13.9 غ بروتين، 15.2 غ كربوهيدرات، 34.2 غ دهون، و1.9 غ ألياف. تمتاز القوام الناعم والنكهة المتوازنة بين الحموضة الخفيفة للليمون والقرفة الدافئة.$txt$ AND meta_description = $txt$وصفة تشيز كيك ياباني خفيف بالتوافو والزبادي، 414 سعرة للحصة، جاهز في 50 دقيقة.$txt$;

UPDATE recipe_versions SET
  meta_title = $txt$تبولة البرغل الشامية | وصفة صحية$txt$, title = $txt$تبولة البرغل الشامية: طبق صحي غني بالنكهات$txt$, updated_at = now()
WHERE id = '967dde25-2909-4616-a767-8716dc6b6349' AND meta_title = $txt$تبولة البقوليات الكاملة | وصفة صحية$txt$ AND title = $txt$تبولة البقوليات الكاملة: طبق صحي غني بالنكهات$txt$;

UPDATE recipe_versions SET
  meta_description = $txt$استمتع بسموثي المانجو والكركم بالبروتين بطعم الفواكه الاستوائية مع لمسة من الكركم، غني بالبروتين والألياف، مثالي للإفطار أو ما بعد التمرين.$txt$, updated_at = now()
WHERE id = '6e4d903f-0aa9-46f0-9d94-7987951f35b4' AND meta_description = $txt$سُمّيت سموثي المانجو والكركم بالبروتين بطعم فواكه استوائية مع لمسة من الكركم، غني بالبروتين والألياف، مثالي للإفطار أو ما بعد التمرين.$txt$;

UPDATE recipe_versions SET
  excerpt = $txt$حصة 2 · التحضير 5 دقائق · الطهي 10 دقائق. شوفان بالحليب مع البلح والمكسرات يقدّم 721 سعرة · بروتين 25 جم · كربوهيدرات 75.8 جم · دهون 39.4 جم · ألياف 13.1 جم.$txt$, storage_info = $txt$احفظ الشوفان المتبقي في وعاء محكم الإغلاق داخل الثلاجة لمدة يومين كحد أقصى. لإعادة التسخين، سخّنه على نار هادئة مع القليل من الحليب لتعيد القوام الكريمي.$txt$, updated_at = now()
WHERE id = '1dc436ed-5058-4e18-acda-2a1079f83796' AND excerpt = $txt$حصة 2 · التحضير 5 دقائق · الطهي 10 دقائق. شوفان بالحليب مع البلح المكسرات يقدّم 721 سعرة · بروتين 25 جم · كربوهيدرات 75.8 جم · دهون 39.4 جم · ألياف 13.1 جم.$txt$ AND storage_info = $txt$احفظ الفوطة المتبقية في وعاء محكم الإغلاق داخل الثلاجة لمدة يومين كحد أقصى. لإعادة التسخين، سخّنها على نار هادئة مع القليل من الحليب لتعيد القوام الكريمي.$txt$;

UPDATE recipe_versions SET
  meta_title = $txt$سمك القد بالفرن مع تتبيلة البهارات العربية – وصفة صحية وسهلة$txt$, title = $txt$سمك القد بالفرن مع تتبيلة البهارات العربية$txt$, updated_at = now()
WHERE id = 'bc0470c8-3733-4092-b53a-c51272dbe0e2' AND meta_title = $txt$سمك القد بالفرن مع خضار البهارات – وصفة صحية وسهلة$txt$ AND title = $txt$سمك القد بالفرن مع خضار البهارات$txt$;

UPDATE recipe_versions SET
  excerpt = $txt$وصفة غنية بالبروتين والكربوهيدرات المعقدة، مثالية كوجبة قبل التمرين، تجمع بين طعم الكينوا النظيف ونكهة الروبيان الغنية بالتوابل الشرقية.$txt$, meta_description = $txt$وصفة الكينوا بالروبيان والتوابل الشرقية: وجبة قبل التمرين غنية بالبروتين (36.3 جم) والكربوهيدرات، سهلة التحضير ومليئة بالنكهات.$txt$, meta_title = $txt$وصفة الكينوا بالروبيان والتوابل الشرقية$txt$, title = $txt$الكينوا بالروبيان والتوابل الشرقية$txt$, updated_at = now()
WHERE id = '955b2fd6-01c6-4fba-94d1-e28c17ef04a8' AND excerpt = $txt$وصفة غنية بالبروتين والكربوهيدرات المعقدة، مثالية كوجبة قبل التمرين، تجمع بين طعم الكينوا النظيف ونكهات الروبيان المدخنة بالتوابل الشرقية.$txt$ AND meta_description = $txt$وصفة سباغيتي الكينوا بالروبيان والتوابل الشرقية: وجبة قبل التمرين غنية بالبروتين (36.3 جم) والكربوهيدرات، سهلة التحضير ومليئة بالنكهات.$txt$ AND meta_title = $txt$وصفة سباغيتي الكينوا بالروبيان والتوابل الشرقية$txt$ AND title = $txt$سباغيتي الكينوا بالروبيان والتوابل الشرقية$txt$;

UPDATE recipe_versions SET
  title = $txt$Egyptian-Style Quinoa with Shrimp & Eastern Spices$txt$, updated_at = now()
WHERE id = '90ae3048-c66a-48d2-a40e-7c1304baf9d5' AND title = $txt$Egyptian-Style Quinoa Spaghetti with Shrimp & Eastern Spices$txt$;

UPDATE recipe_versions SET
  meta_title = $txt$جمبري مشوي مع أرز قرنبيط وصلصة ليمون وأعشاب$txt$, title = $txt$جمبري مشوي مع أرز قرنبيط وصلصة ليمون وأعشاب$txt$, updated_at = now()
WHERE id = '1f86331e-25ae-4953-a0b4-81cff67b0495' AND meta_title = $txt$أسقلوب مشوي مع أرز قرنبيط وصلصة ليمون وأعشاب$txt$ AND title = $txt$أسقلوب مشوي مع أرز قرنبيط وصلصة ليمون وأعشاب$txt$;

UPDATE recipe_versions SET
  meta_description = $txt$Enjoy a protein-packed shakshuka with turkey, spinach, and eggs. Ready in 40 minutes, 315 kcal per serving.$txt$, updated_at = now()
WHERE id = 'f68e36b9-b5d1-4260-8b8a-b1543ad2dd89' AND meta_description = $txt$Enjoy a protein-packed Turkish-inspired shakshuka with turkey, spinach, and eggs. Ready in 40 minutes, 315 kcal per serving.$txt$;

UPDATE recipe_versions SET
  steps = $txt$[{"text": "Rinse the brown rice, soak for 15 minutes, then drain.", "position": 1}, {"text": "In a pot, bring the chicken broth to a gentle simmer, add the chicken breast, half the table salt and half the black pepper, and poach for 20 minutes until cooked through; remove, dice, and set the broth aside.", "position": 2}, {"text": "Heat the olive oil in a separate pot over medium heat and sauté the chopped onion until translucent.", "position": 3}, {"text": "Add the minced garlic, ground coriander seed, and ground cumin; stir for about 1 minute until fragrant.", "position": 4}, {"text": "Toss in the chopped molokhia and stir until the leaves wilt.", "position": 5}, {"text": "Return the reserved broth to the pot, add the diced chicken, and simmer for 10 minutes to meld flavors.", "position": 6}, {"text": "Meanwhile, cook the soaked brown rice in salted water for 30–35 minutes until tender; drain any excess liquid.", "position": 7}, {"text": "Finish the molokhia with a squeeze of fresh lemon juice, adjust seasoning if needed, and serve over the brown rice.", "position": 8}]$txt$::jsonb,
  updated_at = now()
WHERE id = '8ab85cda-e8e8-419a-ab8a-51df5856b496' AND steps->0->>'text' = $txt$1. Rinse the brown rice, soak for 15 minutes, then drain.$txt$;

UPDATE recipe_versions SET
  steps = $txt$[{"text": "اغسل الخضار (البروكلي، الجزر، الفلفل الأخضر، البصل) وقطّعها إلى شرائح رفيعة.", "position": 1}, {"text": "سخّن زيت الزيتون في مقلاة الووك على حرارة عالية وأضف ورك الدجاج النيء (250 جم)، قلّبه حتى يتحمر نصف النضج.", "position": 2}, {"text": "أضف الثوم المفروم (10 جم)، الزنجبيل المطحون (2 جم)، والبصل المقطّع، استمر في التقليب دقيقة واحدة.", "position": 3}, {"text": "أضف البروكلي (150 جم)، الجزر (100 جم)، والفلفل الأخضر (100 جم)، قلّب 3-4 دقائق حتى تبقى الخضار مقرمشة.", "position": 4}, {"text": "أضف صوص الصويا (30 جم)، الملح (3 جم)، والفلفل الأسود (2 جم)، واخلط جيداً لتغليف المكونات.", "position": 5}, {"text": "في قدر منفصل، اسلق أرز البسمتي (150 جم) حتى ينضج.", "position": 6}, {"text": "قدّم خليط الدجاج والخضار فوق الأرز، وزيّن بالكزبرة الخضراء (10 جم).", "position": 7}]$txt$::jsonb,
  updated_at = now()
WHERE id = 'f1c7c35d-4d56-409d-8890-89d18835ee79' AND steps->0->>'text' = $txt$1. اغسل الخضار (البروكلي، الجزر، الفلفل الأخضر، البصل) وقطّعها إلى شرائح رفيعة.$txt$;

UPDATE recipe_versions SET
  steps = $txt$[{"text": "Heat olive oil in a wok over high heat, add the chicken thigh pieces, and stir‑fry until lightly browned.", "position": 1}, {"text": "Add garlic, ground ginger, and onion; stir for about a minute until fragrant.", "position": 2}, {"text": "Add broccoli, carrot, and green bell pepper; stir‑fry for 3–4 minutes until crisp‑tender.", "position": 3}, {"text": "Pour in soy sauce, table salt, and black pepper; toss to coat everything evenly.", "position": 4}, {"text": "Meanwhile, cook the basmati rice according to package instructions.", "position": 5}, {"text": "Divide the rice onto plates, top with the chicken‑vegetable mixture, and garnish with fresh cilantro.", "position": 6}, {"text": "Serve immediately and enjoy the balanced flavors.", "position": 7}]$txt$::jsonb,
  updated_at = now()
WHERE id = '939e4c0a-b01b-4b15-b48e-4b8800295f81' AND steps->0->>'text' = $txt$1. Heat olive oil in a wok over high heat, add the chicken thigh pieces, and stir‑fry until lightly browned.$txt$;

UPDATE recipe_versions SET
  steps = $txt$[{"text": "سخّن الفرن على 200 درجة مئوية.", "position": 1}, {"text": "قطّع البطاطس إلى مكعبات متوسطة.", "position": 2}, {"text": "قطّع أوراك الدجاج إلى قطع متوسطة.", "position": 3}, {"text": "في وعاء كبير، اخلط قطع الدجاج والبطاطس مع زيت الزيتون، الأوريجانو المجفف، الملح، الفلفل الأسود، الثوم المفروم، وعصير الليمون.", "position": 4}, {"text": "رصّ الخليط في صينية فرن بطبقة واحدة لضمان تحمير متساوٍ.", "position": 5}, {"text": "اخبز في الفرن لمدة 35-40 دقيقة حتى ينضج الدجاج وتتحمر البطاطس.", "position": 6}, {"text": "قدّم الطبق ساخنة مع رشة خفيفة من الملح إذا رغبت.", "position": 7}]$txt$::jsonb,
  updated_at = now()
WHERE id = 'fed17729-611a-4e0d-beb2-35edf8328794' AND steps->0->>'text' = $txt$1. سخّن الفرن على 200 درجة مئوية.$txt$;

UPDATE recipe_versions SET
  steps = $txt$[{"text": "ضع التمر المجدول (60 جم) في وعاء الخلاط.", "position": 1}, {"text": "أضف الحليب قليل الدسم 1% (250 جم) والزبادي اليوناني خالي الدسم (100 جم).", "position": 2}, {"text": "نثر الهيل المطحون (1 جم) والقرفة المطحونة (1 جم) والملح (0.5 جم) فوق المكونات.", "position": 3}, {"text": "شغّل الخلاط على سرعة عالية لمدة 30-45 ثانية حتى يصبح المزيج ناعمًا ومتجانسًا.", "position": 4}, {"text": "تيقن من قوام المشروب، وإذا كان كثيفًا أضف رشة من الحليب لضبط الكثافة.", "position": 5}, {"text": "اسكب المشروب في كوب وقدمه فورًا بارداً أو في درجة حرارة الغرفة.", "position": 6}]$txt$::jsonb,
  updated_at = now()
WHERE id = 'b65c1a91-d372-4150-b430-7b0a5e617bcf' AND steps->0->>'text' = $txt$1. ضع التمر المجدول (60 جم) في وعاء الخلاط.$txt$;

UPDATE recipe_versions SET
  steps = $txt$[{"text": "Place the 60 g Medjool dates into a high‑speed blender.", "position": 1}, {"text": "Add 250 g low‑fat 1% milk, 100 g nonfat Greek yogurt, 1 g ground cardamom, 1 g ground cinnamon, and 0.5 g salt.", "position": 2}, {"text": "Blend on high for 30–45 seconds until the mixture is completely smooth and homogeneous.", "position": 3}, {"text": "Taste and, if desired, blend a few more seconds for a thinner consistency.", "position": 4}, {"text": "Pour the shake into a glass and enjoy immediately.", "position": 5}]$txt$::jsonb,
  updated_at = now()
WHERE id = '1daef8be-d5f9-478c-af12-a1c8c2bbaba0' AND steps->0->>'text' = $txt$1. Place the 60 g Medjool dates into a high‑speed blender.$txt$;

UPDATE recipe_versions SET
  steps = $txt$[{"text": "Soak dry fava beans in water for 8 hours or overnight.", "position": 1}, {"text": "Drain beans and transfer to a large pot with fresh water.", "position": 2}, {"text": "Simmer beans on low heat for 45‑60 minutes until fully tender.", "position": 3}, {"text": "Partially mash beans with a fork, keeping some whole.", "position": 4}, {"text": "Add minced garlic, ground cumin, salt, and lemon juice; stir.", "position": 5}, {"text": "Boil eggs in water for 10 minutes for hard‑boiled.", "position": 6}, {"text": "Peel eggs and cut into halves or quarters.", "position": 7}, {"text": "Dice tomato, onion, and green chili pepper.", "position": 8}, {"text": "Divide ful into serving bowls and top with eggs.", "position": 9}, {"text": "Garnish with chopped parsley and diced vegetables.", "position": 10}, {"text": "Drizzle olive oil on top and serve with baladi bread.", "position": 11}]$txt$::jsonb,
  updated_at = now()
WHERE id = 'e1bef115-ad8b-413e-a7eb-6250f74794b7' AND steps->0->>'text' = $txt$1. Soak dry fava beans in water for 8 hours or overnight.$txt$;

UPDATE recipe_versions SET
  steps = $txt$[{"text": "Heat the olive oil in a large pot over medium heat.", "position": 1}, {"text": "Add the onion, garlic, ground ginger, carrot, and celery; sauté for about 5 minutes until the vegetables soften.", "position": 2}, {"text": "Drop in the raw chicken breast, pour in the chicken broth, and bring the mixture to a boil before lowering to a gentle simmer.", "position": 3}, {"text": "Stir in the dry pasta and cook until al dente, roughly 8–10 minutes.", "position": 4}, {"text": "Season with table salt and black pepper, then finish with a splash of lemon juice and a handful of fresh mint leaves just before serving.", "position": 5}]$txt$::jsonb,
  updated_at = now()
WHERE id = '5e6eb1ba-b071-44d8-82aa-cb0de6796759' AND steps->0->>'text' = $txt$1. Heat the olive oil in a large pot over medium heat.$txt$;

UPDATE recipe_versions SET
  steps = $txt$[{"text": "انقع قطع فخذ الدجاج مع نصف كمية التوابل (الهيل، القرفة، الكمون، الكسبرة الناشفة، الكركم، الفلفل الأسود، الملح) وعصير الليمون وزيت الزيتون لمدة 15 دقيقة.", "position": 1}, {"text": "سخن مقلاة شواء أو فرن على حرارة متوسطة، ثم اشوِ الدجاج حتى ينضج تماماً ويكتسب لوناً ذهبياً، ثم ارفعه جانباً.", "position": 2}, {"text": "اغسل الأرز البسمتي جيداً، ثم انقعه في ماء بارد لمدة 20 دقيقة، ثم صفيه واتركه جانباً.", "position": 3}, {"text": "في قدر واسع، أذب السمنة على نار متوسطة، ثم أضف البصل المفروم وقلّبه حتى يذبل ويصبح ذهبي اللون.", "position": 4}, {"text": "أضف الثوم المهروس والطماطم المقطعة، وقلب حتى تتحلل الطماطم وتختلط بالنكهات.", "position": 5}, {"text": "أضف باقي التوابل (الهيل، القرفة، الكمون، الكسبرة الناشفة، الكركم، الفلفل الأسود، الملح) وقلب لمدة دقيقة لتفتح رائحتها.", "position": 6}, {"text": "أضف الأرز المصفى وقلّبه برفق ليتغطى بالتوابل والبصل.", "position": 7}, {"text": "اسكب الماء المغلي بنسبة 1.5 كوب ماء لكل كوب أرز، أغلق القدر واتركه يطهى على نار هادئة لمدة 15 دقيقة.", "position": 8}, {"text": "بعد نضج الأرز، رتب قطع الدجاج المشوي فوق الأرز، غطِ القدر واتركه على بخار هادئ لمدة 10 دقائق لتمتزج النكهات.", "position": 9}, {"text": "زين الوجه بالكسبرة الخضراء المفرومة واللوز المحمص، وقدم المجبوس ساخناً.", "position": 10}]$txt$::jsonb,
  updated_at = now()
WHERE id = '8e0a6385-62dc-4d3b-94bb-687f855bba41' AND steps->0->>'text' = $txt$انقع قطع فخذ الدجاج مع نصف كمية التوابل (الهيل، القرفة، الكمون، الكسبرة الناشفة، الكركم، الفلفل الأسود، الملح) وعصير الليمون وزيت الزيتون لمدة 15 دقيقة.$txt$;

UPDATE recipe_versions SET
  steps = $txt$[{"text": "Marinate the chicken thighs with half the spice blend, lemon juice, and olive oil; let sit for 15 minutes.", "position": 1}, {"text": "Grill the chicken over medium heat until fully cooked and golden brown, then set aside.", "position": 2}, {"text": "Rinse the basmati rice and soak in cold water for 20 minutes; drain well.", "position": 3}, {"text": "Heat ghee in a wide pot and sauté the onion until softened and lightly caramelized.", "position": 4}, {"text": "Add minced garlic and diced tomato, cooking until the tomato breaks down into a thick sauce.", "position": 5}, {"text": "Stir in the remaining spices—cardamom, ground cinnamon, cumin, coriander, turmeric, black pepper, and salt—and toast for 1 minute.", "position": 6}, {"text": "Add the drained rice, gently tossing to coat each grain with the fragrant spice mixture.", "position": 7}, {"text": "Pour boiling water over the rice at a 1.5:1 water‑to‑rice ratio, cover, and simmer on low heat for 15 minutes.", "position": 8}, {"text": "Arrange the grilled chicken pieces on top of the rice, re‑cover, and let steam together for another 10 minutes.", "position": 9}, {"text": "Garnish with chopped cilantro and toasted almonds, then serve hot.", "position": 10}]$txt$::jsonb,
  updated_at = now()
WHERE id = '3414dec6-6e29-409e-a677-aa1c2bd627de' AND steps->0->>'text' = $txt$1. Marinate the chicken thighs with half the spice blend, lemon juice, and olive oil; let sit for 15 minutes.$txt$;

UPDATE recipe_versions SET
  steps = $txt$[{"text": "In a bowl, whisk together lemon juice, 15 g olive oil, salt, black pepper, 3 g ground cumin, 3 g ground coriander, cardamom, turmeric, cinnamon, and paprika to form a fragrant Gulf spice marinade.", "position": 1}, {"text": "Add the 400 g raw chicken breasts to the marinade, toss to coat evenly, and let rest for 15–30 minutes.", "position": 2}, {"text": "Preheat a grill or grill pan over medium‑high heat and grill the chicken 6–7 minutes per side, or until fully cooked through.", "position": 3}, {"text": "While the chicken rests, rinse the 300 g brown rice, then place it in a pot with 5 g olive oil for rice, 2 g ground cumin for rice, and enough water to cover; bring to a boil and simmer until tender.", "position": 4}, {"text": "Fluff the rice, plate it, and slice the grilled chicken over the top.", "position": 5}, {"text": "Garnish with 5 g fresh cilantro leaves and serve immediately.", "position": 6}]$txt$::jsonb,
  updated_at = now()
WHERE id = 'a7270406-2a71-4395-9eaf-bd9a01d9abbe' AND steps->0->>'text' = $txt$1. In a bowl, whisk together lemon juice, 15 g olive oil, salt, black pepper, 3 g ground cumin, 3 g ground coriander, cardamom, turmeric, cinnamon, and paprika to form a fragrant Gulf spice marinade.$txt$;

UPDATE recipe_versions SET
  steps = $txt$[{"text": "Cut halloumi into 2 cm cubes.", "position": 1}, {"text": "Thread halloumi cubes and cherry tomatoes onto skewers alternately.", "position": 2}, {"text": "Brush the assembled skewers with olive oil on all sides.", "position": 3}, {"text": "Sprinkle with salt, black pepper, and dried oregano.", "position": 4}, {"text": "Preheat a grill or grill pan over medium‑high heat.", "position": 5}, {"text": "Grill the skewers 3‑4 minutes per side until the halloumi turns golden and the tomatoes blister.", "position": 6}, {"text": "Remove from heat and drizzle with fresh lemon juice.", "position": 7}, {"text": "Serve immediately while hot and enjoy the smoky, tangy bite.", "position": 8}]$txt$::jsonb,
  updated_at = now()
WHERE id = 'fb3fb363-e860-4827-ba18-8ca315942961' AND steps->0->>'text' = $txt$1. Cut halloumi into 2 cm cubes.$txt$;

UPDATE recipe_versions SET
  steps = $txt$[{"text": "In a large bowl, combine the ground beef, finely grated onion, minced garlic, ground cumin, ground coriander, black pepper, salt, and lemon juice. Mix thoroughly with your hands until the mixture becomes sticky and cohesive.", "position": 1}, {"text": "Fold in the chopped parsley and cilantro, distributing the herbs evenly throughout the meat.", "position": 2}, {"text": "Divide the mixture into 4 equal portions and shape each around a metal skewer (or form into 2‑inch patties if skewers aren’t available).", "position": 3}, {"text": "Cut the zucchini, eggplant, green bell pepper, and tomato into 1‑inch chunks. Toss the vegetables with olive oil, a pinch of salt, and the paprika.", "position": 4}, {"text": "Preheat a grill pan or outdoor grill over medium‑high heat. Lightly oil the grates, then place the kofta and vegetables on the hot surface.", "position": 5}, {"text": "Grill the kofta for 8‑10 minutes, turning occasionally, until browned on all sides and cooked through (internal temperature 160 °F / 71 °C). Grill the vegetables for 6‑8 minutes, turning once, until tender and lightly charred.", "position": 6}, {"text": "Transfer everything to a serving platter, sprinkle with a final pinch of paprika if desired, and serve immediately with warm flatbread or a simple yogurt sauce.", "position": 7}]$txt$::jsonb,
  updated_at = now()
WHERE id = '9c13cfbb-84a5-4cab-881d-5b66022cbe60' AND steps->0->>'text' = $txt$1. In a large bowl, combine the ground beef, finely grated onion, minced garlic, ground cumin, ground coriander, black pepper, salt, and lemon juice. Mix thoroughly with your hands until the mixture becomes sticky and cohesive.$txt$;

UPDATE recipe_versions SET
  steps = $txt$[{"text": "قطّع لحم الضأن إلى مكعبات بحجم 3 سم.", "position": 1}, {"text": "افرم البصل والثوم ناعماً.", "position": 2}, {"text": "اخلط مكعبات اللحم مع البصل المفروم، الثوم، نصف كمية زيت الزيتون، الكمون، البابريكا، الملح، الفلفل الأسود وعصير الليمون.", "position": 3}, {"text": "شكّل الخليط على أسياخ واتركها ترتاح لمدة 10 دقائق.", "position": 4}, {"text": "قطّع البطاطا الحلوة إلى مكعبات بحجم 2 سم.", "position": 5}, {"text": "قلّب مكعبات البطاطا مع الزعتر البلدي، باقي زيت الزيتون ورشة ملح.", "position": 6}, {"text": "اشوِ الأسياخ على نار عالية لمدة 8-10 دقائق مع التقليب المستمر حتى تنضج وتكتسب لوناً ذهبياً.", "position": 7}, {"text": "اخبز البطاطا في فرن مسخن مسبقاً إلى 220 درجة مئوية لمدة 12-15 دقيقة حتى تصبح طرية ومقرمشة.", "position": 8}, {"text": "زيّن الكباب والبطاطا بالبقدونس المفروم وقدمهما ساخنين.", "position": 9}]$txt$::jsonb,
  updated_at = now()
WHERE id = '29169768-fe85-4119-86a8-4e2a55ce3a68' AND steps->0->>'text' = $txt$1. قطّع لحم الضأن إلى مكعبات بحجم 3 سم.$txt$;

UPDATE recipe_versions SET
  steps = $txt$[{"text": "Cut lamb leg into 3 cm cubes.", "position": 1}, {"text": "Finely mince onion and garlic.", "position": 2}, {"text": "In a bowl, combine lamb cubes with minced onion, garlic, half the olive oil, cumin, paprika, table salt, black pepper, and lemon juice; toss to coat.", "position": 3}, {"text": "Thread seasoned lamb onto skewers and let rest 10 minutes.", "position": 4}, {"text": "Cut sweet potato into 2 cm cubes.", "position": 5}, {"text": "Toss sweet potato cubes with za'atar blend, remaining olive oil, and a pinch of table salt.", "position": 6}, {"text": "Preheat grill to high heat; grill lamb skewers 8–10 minutes, turning occasionally, until charred and cooked through.", "position": 7}, {"text": "Meanwhile, roast sweet potato cubes on a baking sheet at 220°C for 12–15 minutes until tender and crisp.", "position": 8}, {"text": "Sprinkle chopped parsley over both lamb and sweet potato; serve hot with a final squeeze of lemon juice.", "position": 9}]$txt$::jsonb,
  updated_at = now()
WHERE id = 'c18a048b-6601-47cf-8648-da490dc54fe5' AND steps->0->>'text' = $txt$1. Cut lamb leg into 3 cm cubes.$txt$;

UPDATE recipe_versions SET
  steps = $txt$[{"text": "Rinse the freekeh, soak for 15 minutes, then simmer in salted water until tender, about 15 minutes; drain and set aside.", "position": 1}, {"text": "Dice the onion, mince the garlic, and chop the tomato into small pieces.", "position": 2}, {"text": "Heat 15 g of olive oil in a skillet over medium heat; sauté the onion and garlic until translucent.", "position": 3}, {"text": "Stir in the tomato, 4 g salt, 2 g black pepper, 2 g cumin, 2 g coriander, and 1 g paprika; cook until the mixture thickens into a rustic sauce.", "position": 4}, {"text": "Add the raw okra (300 g) to the pan, cover, and let it steam for 10 minutes, stirring once.", "position": 5}, {"text": "Toss the 600 g cod (sea bass substitute) with the remaining 15 g olive oil, 30 g lemon juice, a pinch of salt and pepper, and the same spice blend; let it rest briefly.", "position": 6}, {"text": "Grill the seasoned cod on a hot grill or grill pan, 4–5 minutes per side, until the flesh flakes easily.", "position": 7}, {"text": "Fold the cooked freekeh into the okra‑tomato mixture, mixing gently to combine.", "position": 8}, {"text": "Plate the freekeh‑okra bed, lay the grilled cod on top, and scatter fresh parsley (10 g) for color and freshness.", "position": 9}]$txt$::jsonb,
  updated_at = now()
WHERE id = '9c5bbbfb-df9f-4cc0-b1b9-4e7383ad17da' AND steps->0->>'text' = $txt$1. Rinse the freekeh, soak for 15 minutes, then simmer in salted water until tender, about 15 minutes; drain and set aside.$txt$;

UPDATE recipe_versions SET
  steps = $txt$[{"text": "تسخين الشواية أو المقلاة على حرارة متوسطة، ثم دهن سمك البلطي (300 جم) بزيت الزيتون (10 جم) والملح (3 جم) والفلفل الأسود (2 جم).", "position": 1}, {"text": "وضع السمك على الشواية وشويه 4-5 دقائق لكل جانب حتى ينضج ويتحمر.", "position": 2}, {"text": "غسل الكينوا (100 جم) جيدًا، ثم سلقها في ماء مغلي لمدة 12 دقيقة حتى تنضج، ثم تصفيها وتترك لتبرد.", "position": 3}, {"text": "تقشير وتقطيع الخيار (80 جم) والطماطم (80 جم) والبصل (40 جم) إلى مكعبات صغيرة.", "position": 4}, {"text": "فرم الثوم (5 جم) والبقدونس (30 جم) والنعناع الطازج (15 جم) ناعماً.", "position": 5}, {"text": "في وعاء كبير، خلط الكينوا الباردة مع الخضار المقطعة، الثوم، البقدونس، والنعناع.", "position": 6}, {"text": "إضافة عصير الليمون (15 جم) وزيت الزيتون المتبقي (10 جم) إلى خليط الكينوا، ثم تتبيل بالملح المتبقي إذا لزم والفلفل الأسود حسب الذوق.", "position": 7}, {"text": "تقديم السمك المشوي إلى جانب تبولة الكينوا، مع رشة إضافية من النعناع الطازج إذا رغبت.", "position": 8}]$txt$::jsonb,
  updated_at = now()
WHERE id = 'cf9be14e-4dff-427d-a4b2-f1dba7483ca8' AND steps->0->>'text' = $txt$1. تسخين الشواية أو المقلاة على حرارة متوسطة، ثم دهن سمك البلطي (300 جم) بزيت الزيتون (10 جم) والملح (3 جم) والفلفل الأسود (2 جم).$txt$;

UPDATE recipe_versions SET
  steps = $txt$[{"text": "Preheat a grill or skillet over medium heat. Brush the 300 g tilapia (sea bream substitute) with 10 g olive oil, then season with 2 g salt and 2 g black pepper.", "position": 1}, {"text": "Grill the fish 4‑5 minutes per side until opaque and lightly charred. Transfer to a plate and let rest while you finish the sides.", "position": 2}, {"text": "Rinse 100 g quinoa under cold water, then boil in water for about 12 minutes until tender. Drain, return to the bowl, drizzle with the remaining 10 g olive oil, and allow it to cool.", "position": 3}, {"text": "Dice 80 g cucumber, 80 g tomato, and 40 g onion. Mince 5 g garlic, 30 g parsley, and 15 g fresh mint. Toss the vegetables with the cooled quinoa, add 15 g lemon juice, the remaining 1 g salt, and a pinch of black pepper.", "position": 4}, {"text": "Plate the grilled tilapia beside the quinoa tabbouleh, drizzle any extra lemon juice if desired, and relish the balanced 456 kcal · protein 39.1 g · carbs 41 g · fat 16 g · fiber 5.9 g per serving.", "position": 5}]$txt$::jsonb,
  updated_at = now()
WHERE id = 'f9f8db55-2dd3-450f-b0ba-4fa61ee620c5' AND steps->0->>'text' = $txt$1️⃣ Preheat a grill or skillet over medium heat. Brush the 300 g tilapia (sea bream substitute) with 10 g olive oil, then season with 2 g salt and 2 g black pepper.$txt$;

UPDATE recipe_versions SET
  steps = $txt$[{"text": "Soak the dry chickpeas in cold water for 8–12 hours, then drain and pat dry.", "position": 1}, {"text": "Preheat the oven to 200 °C (392 °F).", "position": 2}, {"text": "In a large bowl, combine the chickpeas with olive oil, minced garlic, ground cumin, ground turmeric, chili flakes, ground coriander, black pepper, and table salt; toss until evenly coated.", "position": 3}, {"text": "Spread the seasoned chickpeas on a parchment‑lined baking sheet in a single layer and roast for 20 minutes, shaking the pan halfway through, until crisp and golden.", "position": 4}, {"text": "Remove from the oven, let cool slightly, and serve as a high‑protein snack.", "position": 5}]$txt$::jsonb,
  updated_at = now()
WHERE id = 'b7a87069-d87b-4d4c-945d-cb1e302cd009' AND steps->0->>'text' = $txt$1. Soak the dry chickpeas in cold water for 8–12 hours, then drain and pat dry.$txt$;

UPDATE recipe_versions SET
  steps = $txt$[{"text": "Soak bulgur in hot water for 15 minutes, then drain and squeeze well.", "position": 1}, {"text": "Finely chop parsley, mint, and scallions.", "position": 2}, {"text": "Dice tomatoes into small cubes.", "position": 3}, {"text": "Combine parsley, mint, scallions, and tomatoes in a large bowl.", "position": 4}, {"text": "Add drained bulgur to the vegetable mixture.", "position": 5}, {"text": "Whisk lemon juice, olive oil, and salt in a small bowl.", "position": 6}, {"text": "Pour dressing over salad and toss gently to combine.", "position": 7}, {"text": "Serve tabbouleh immediately or chill briefly before serving.", "position": 8}]$txt$::jsonb,
  updated_at = now()
WHERE id = 'f975f1bb-5e73-40f1-a217-8f7dbb1c6af9' AND steps->0->>'text' = $txt$1. Soak bulgur in hot water for 15 minutes, then drain and squeeze well.$txt$;

UPDATE recipe_versions SET
  steps = $txt$[{"text": "قشر المانجو وقطّعه إلى مكعبات.", "position": 1}, {"text": "قشر الموز وقطّعه إلى شرائح.", "position": 2}, {"text": "ضع المانجو، الموز، الزبادي اليوناني كامل الدسم، حليب جوز الهند، بذور الشيا، الكركم، والعسل في الخلاط.", "position": 3}, {"text": "أضف رشة ملح ثم اخلط حتى يصبح المزيج ناعماً.", "position": 4}, {"text": "صب السموثي في كوب وقدّمه فوراً.", "position": 5}]$txt$::jsonb,
  updated_at = now()
WHERE id = '6e4d903f-0aa9-46f0-9d94-7987951f35b4' AND steps->0->>'text' = $txt$1. قشر المانجو وقطّعه إلى مكعبات.$txt$;

UPDATE recipe_versions SET
  steps = $txt$[{"text": "Peel and chop the mango into cubes.", "position": 1}, {"text": "Peel and slice the banana.", "position": 2}, {"text": "Add mango, banana, Greek yogurt, coconut milk, chia seeds, turmeric, and honey to a blender.", "position": 3}, {"text": "Blend until smooth.", "position": 4}, {"text": "Serve in a glass, optionally sprinkle a pinch of salt.", "position": 5}]$txt$::jsonb,
  updated_at = now()
WHERE id = 'b643b6bf-27c0-4c08-9b90-16e30c8cc1c2' AND steps->0->>'text' = $txt$1. Peel and chop the mango into cubes.$txt$;

UPDATE recipe_versions SET
  steps = $txt$[{"text": "Place low‑fat milk, nonfat Greek yogurt, egg white, honey, fresh spinach, and fresh mint into a blender.", "position": 1}, {"text": "Blend on high until the mixture is smooth and homogeneous.", "position": 2}, {"text": "Pour the vibrant latte into a serving glass.", "position": 3}, {"text": "Garnish with a few extra fresh mint leaves for aroma and color.", "position": 4}, {"text": "Serve immediately and enjoy the refreshing boost.", "position": 5}]$txt$::jsonb,
  updated_at = now()
WHERE id = '4117090b-9960-43f2-8e70-bacb40b3819d' AND steps->0->>'text' = $txt$1. Place low‑fat milk, nonfat Greek yogurt, egg white, honey, fresh spinach, and fresh mint into a blender.$txt$;

UPDATE recipe_versions SET
  steps = $txt$[{"text": "اغسل أرز بني جيدًا ثم انقعه لمدة 15 دقيقة، بعدها اسلقه في ماء مملح حتى ينضج.", "position": 1}, {"text": "سخّن زيت الزيتون في مقلاة على نار متوسطة، ثم أضف البصل المقطع والثوم المهروس، قلّب حتى يذبلا.", "position": 2}, {"text": "أضف السبانخ إلى المقلاة واطبخها حتى تذبل تمامًا.", "position": 3}, {"text": "في وعاء، اخفق بياض البيض مع صويا صوص، الملح، والفلفل الأسود، ثم صب الخليط على الخضار في المقلاة، واطبخه حتى يتماسك كخليط مخفوق.", "position": 4}, {"text": "قدّم الخليط فوق الأرز البني المسلوق، ورش بذور السمسم فوقه حسب الرغبة.", "position": 5}]$txt$::jsonb,
  updated_at = now()
WHERE id = '327b3a34-ad93-4361-84d6-d28eb26a7c69' AND steps->0->>'text' = $txt$1. اغسل أرز بني جيدًا ثم انقعه لمدة 15 دقيقة، بعدها اسلقه في ماء مملح حتى ينضج.$txt$;

UPDATE recipe_versions SET
  steps = $txt$[{"text": "Rinse the 100 g of brown rice, then cook it in water until tender (about 15 min).", "position": 1}, {"text": "Heat 10 g olive oil in a skillet over medium heat, add 50 g diced onion and 5 g minced garlic, sauté until softened and fragrant.", "position": 2}, {"text": "Toss in 60 g raw spinach and stir until wilted, about 2 minutes.", "position": 3}, {"text": "In a bowl, whisk 100 g egg white with 15 g soy sauce, 2 g salt, and 2 g black pepper; pour the mixture over the vegetables and scramble until just set.", "position": 4}, {"text": "Plate the scramble atop the cooked brown rice and finish with a sprinkle of 5 g sesame seeds.", "position": 5}]$txt$::jsonb,
  updated_at = now()
WHERE id = '2bcd9d5a-c0dc-409b-b6d6-f3f4ebc70faf' AND steps->0->>'text' = $txt$1. Rinse the 100 g of brown rice, then cook it in water until tender (about 15 min).$txt$;

UPDATE recipe_versions SET
  steps = $txt$[{"text": "اغسل الشوفان والتمر ثم قطّع المكسرات (اللوز، عين الجمل، الفستق) إلى قطع متوسطة.", "position": 1}, {"text": "ضع حليب كامل الدسم (400 جم) مع الزبدة (4 جم) في قدر على نار متوسطة، أضف الملح (2 جم) والقرفة المطحونة (2 جم)، ثم حرّك حتى يذوب الزبدة.", "position": 2}, {"text": "أضف الشوفان (100 جم) إلى الحليب، حرّك باستمرار حتى يبدأ الغليان.", "position": 3}, {"text": "خفّض الحرارة واترك الشوفان يطهى 5‑7 دقائق حتى يصبح القوام كثيفًا.", "position": 4}, {"text": "أدمج البلح دجلة نور (60 جم) المفروم مع المكسرات المقطعة (لوز 40 جم، عين جمل 40 جم، فستق 20 جم)، حرّك جيدًا وقدّم الطبق ساخنًا.", "position": 5}]$txt$::jsonb,
  updated_at = now()
WHERE id = '1dc436ed-5058-4e18-acda-2a1079f83796' AND steps->0->>'text' = $txt$1. اغسل الشوفان والتمر ثم قطّع المكسرات (اللوز، عين الجمل، الفستق) إلى قطع متوسطة.$txt$;

UPDATE recipe_versions SET
  steps = $txt$[{"text": "سخّن الفرن إلى 200 درجة مئوية.", "position": 1}, {"text": "في وعاء، اخلط زيت الزيتون (15 جم) مع الثوم المفروم (5 جم)، عصير الليمون (من 50 جم ليمون)، والبهارات الجافة: كمون (2 جم)، كزبرة مطحونة (2 جم)، كركم (1 جم)، فلفل أسود (1 جم)، ملح (3 جم)، بابريكا (2 جم)، هيل (1 جم) إذا رغبت.", "position": 2}, {"text": "قطّع سمك القد إلى شرائح متساوية (300 جم) وضعها في صينية فرن.", "position": 3}, {"text": "اسكب خليط التتبيلة فوق شرائح السمك، تأكد من تغطية كل قطعة جيدًا.", "position": 4}, {"text": "قطّع الخضار: بصلة (50 جم)، جزر (50 جم)، كوسة (100 جم)، فلفل أخضر رومي (50 جم) إلى قطع متوسطة.", "position": 5}, {"text": "وزّع الخضار حول السمك في الصينية، رُشّ القليل من زيت الزيتون المتبقي والملح إذا لزم.", "position": 6}, {"text": "اخبز في الفرن المسخّن لمدة 20‑25 دقيقة حتى ينضج السمك وتصبح الخضار طرية.", "position": 7}, {"text": "أخرج الصينية، رشّ الكزبرة الخضراء الطازجة (5 جم) فوق الطبق قبل التقديم.", "position": 8}]$txt$::jsonb,
  updated_at = now()
WHERE id = 'bc0470c8-3733-4092-b53a-c51272dbe0e2' AND steps->0->>'text' = $txt$1. سخّن الفرن إلى 200 درجة مئوية.$txt$;

UPDATE recipe_versions SET
  steps = $txt$[{"text": "Preheat the oven to 190°C.", "position": 1}, {"text": "Slice the zucchini lengthwise and scoop out the flesh, reserving the scooped flesh for later.", "position": 2}, {"text": "In a skillet, heat the olive oil and sauté the onion and garlic until softened.", "position": 3}, {"text": "Add the ground beef and cook until browned, then stir in the reserved zucchini flesh, basmati rice, tomato paste, salt, black pepper, cumin, and paprika; mix well.", "position": 4}, {"text": "Remove from heat, fold in the fresh parsley, and spoon the meat‑rice mixture into the zucchini shells.", "position": 5}, {"text": "Sprinkle the crumbled feta cheese over each stuffed zucchini.", "position": 6}, {"text": "Place the stuffed zucchini on a baking tray and bake for 25‑30 minutes until the rice is cooked and the zucchini is tender; serve hot, garnished with a little extra parsley.", "position": 7}]$txt$::jsonb,
  updated_at = now()
WHERE id = '14c843af-6ac2-47ab-89e2-3b88e15e3a0c' AND steps->0->>'text' = $txt$1. Preheat the oven to 190°C.$txt$;

UPDATE recipe_versions SET
  steps = $txt$[{"text": "Rinse 100 g Egyptian short‑grain rice thoroughly under cold water, then drain well.", "position": 1}, {"text": "In a deep pot, melt 10 g ghee over medium heat and add the drained rice; stir for about 1 minute to coat the grains.", "position": 2}, {"text": "Pour in 1000 g low‑fat milk, add 2 g salt and 2 g ground cardamom. Bring to a boil, then lower the heat and simmer, stirring frequently, until the rice is tender and the mixture thickens, about 25‑30 minutes.", "position": 3}, {"text": "In a small bowl, whisk 120 g egg white with two spoonfuls of the hot rice mixture to temper the whites.", "position": 4}, {"text": "Return the tempered egg‑white mixture to the pot and stir vigorously for 1 minute to thicken the pudding.", "position": 5}, {"text": "Remove the pot from heat; stir in 80 g white sugar and 400 g nonfat Greek yogurt until the sugar dissolves and the pudding is smooth.", "position": 6}, {"text": "Spoon the pudding into serving bowls, dust with 4 g ground cinnamon, and garnish with 20 g raw almonds, 15 g raw pistachios and 30 g raisins. Serve warm or chill for a refreshing dessert.", "position": 7}]$txt$::jsonb,
  updated_at = now()
WHERE id = '2fe7e491-3c6b-42fc-960b-0f51494d2acf' AND steps->0->>'text' = $txt$1. Rinse 100 g Egyptian short‑grain rice thoroughly under cold water, then drain well.$txt$;

UPDATE recipe_versions SET
  steps = $txt$[{"text": "سخّن زيت الزيتون في مقلاة واسعة على نار متوسطة، ثم أضف البصل المفروم والثوم المهروس وقلّبهما حتى يذبلا.", "position": 1}, {"text": "أضف صدور الديك الرومي المقطعة إلى مكعبات إلى المقلاة، وقلّبها حتى يتغير لونها ويبدأ بالتحمّر.", "position": 2}, {"text": "أضف معجون الطماطم والطماطم المفرومة، ثم رشّ الكمون المطحون، البابريكا، الفلفل التشايلي المجفف، الفلفل الأسود والملح، واطبخ المزيج حتى تتكثّف الصلصة.", "position": 3}, {"text": "أضف السبانخ الطازجة إلى الصلصة وقلّبها حتى تذبل وتختلط جيداً مع باقي المكونات.", "position": 4}, {"text": "اصنع فجوات صغيرة في الصلصة باستخدام ملعقة، ثم اكسر بيضًا في كل فجوة بحرص.", "position": 5}, {"text": "غطّ المقلاة واتركها على نار هادئة حتى ينضج البيض حسب رغبتك، مع الحفاظ على صفار البيض سائلًا إذا أحببت.", "position": 6}, {"text": "رشّ البقدونس المفروم على الوجه لتزيين الطبق وقدّمه ساخنًا.", "position": 7}]$txt$::jsonb,
  updated_at = now()
WHERE id = '867ffbfe-fd12-46a8-ad68-bc99aed272d0' AND steps->0->>'text' = $txt$1. سخّن زيت الزيتون في مقلاة واسعة على نار متوسطة، ثم أضف البصل المفروم والثوم المهروس وقلّبهما حتى يذبلا.$txt$;

UPDATE recipe_versions SET
  substitutions = $txt$[{"to": "سمك السلمون أو السردين", "from": "بلطي", "note": "يمكن استبدال البلطي بسمك السلمون أو السردين للحصول على نفس القوام والنكهة."}, {"to": "برغل أو أرز بني", "from": "كينوا", "note": "البرغل أو الأرز البني يقدمان قيمة غذائية مشابهة ويمكن تحضيره بنفس طريقة السلق."}, {"to": "زيت دوار الشمس", "from": "زيت الزيتون", "note": "زيت دوار الشمس خيار صحي إذا لم يتوفر زيت الزيتون."}, {"to": "خل التفاح", "from": "عصير ليمون", "note": "خل التفاح يعطي حموضة مماثلة ويمكن استخدامه بكمية متساوية."}]$txt$::jsonb,
  updated_at = now()
WHERE id = 'cf9be14e-4dff-427d-a4b2-f1dba7483ca8' AND substitutions->0->>'from' = $txt$بلطي (بديل سمك بوري)$txt$;

UPDATE recipe_versions SET
  substitutions = $txt$[{"to": "حليب اللوز", "from": "حليب جوز الهند", "note": "يمنح نكهة أخف مع الحفاظ على القوام الكريمي"}, {"to": "شراب القيقب", "from": "عسل النحل", "note": "بديل نباتي يضيف حلاوة مماثلة"}, {"to": "بذور الكتان المطحونة", "from": "بذور الشيا", "note": "توفر أليافاً وأحماضاً دهنية أوميغا-3"}, {"to": "قليل من صودا الخبز", "from": "الملح", "note": "لتقليل محتوى الصوديوم مع الحفاظ على النكهة"}]$txt$::jsonb,
  updated_at = now()
WHERE id = '6e4d903f-0aa9-46f0-9d94-7987951f35b4' AND substitutions->0->>'from' = $txt$حليب جوز الهند$txt$;

UPDATE recipe_versions SET
  substitutions = $txt$[{"to": "شعيرية (سباجيتي) كاملة الحبوب", "from": "كينوا", "note": "نفس القيمة الغذائية تقريبًا، لكن الكينوا أعلى في البروتين قليلًا."}, {"to": "دجاج مشوي مفروم", "from": "روبيان", "note": "بديل بروتيني أرخص، مع الحفاظ على نفس كمية التوابل."}, {"to": "زيت دوار الشمس", "from": "زيت زيتون", "note": "بديل محايد النكهة، لكن زيت الزيتون صحي أكثر."}]$txt$::jsonb,
  updated_at = now()
WHERE id = '955b2fd6-01c6-4fba-94d1-e28c17ef04a8' AND substitutions->0->>'from' = $txt$كينوا$txt$;

UPDATE recipes SET
  image_alt_ar = $txt$أوراك دجاج بالزعتر وزيت الزيتون بـبطاطس وأوراك دجاج — وصفة صحية من ألكيموس$txt$
WHERE id = '725a9b42-d92f-4836-a733-ae04dc4c3c44' AND image_alt_ar = $txt$صفيحة دجاج بالزعتر وزيت الزيتون بـبطاطس وأوراك دجاج — وصفة صحية من ألكيموس$txt$;

UPDATE recipes SET
  image_alt_ar = $txt$فول مدمس بالبيض بـفول جاف وبيض كامل — وصفة صحية من ألكيموس$txt$
WHERE id = '7663638c-6d23-43c7-b487-e2b3710f9a58' AND image_alt_ar = $txt$فول مدمس بالبيض بـDry fava beans وWhole eggs — وصفة صحية من ألكيموس$txt$;

UPDATE recipes SET
  image_alt_ar = $txt$مجبوس دجاج مشوي بـفخذ دجاج وأرز بسمتي — وصفة صحية من ألكيموس$txt$
WHERE id = '4b6d0a2d-c012-490a-9ef0-7fd78d20c196' AND image_alt_ar = $txt$مجبوس دجاج مشوي بـChicken thigh وBasmati rice — وصفة صحية من ألكيموس$txt$;

UPDATE recipes SET
  image_alt_ar = $txt$سيخ حلومي مشوي مع طماطم كرزية بطماطم كرزية وجبنة حلوم — وصفة صحية من ألكيموس$txt$
WHERE id = 'dac6f9c6-612a-44f5-b32a-f76caeb03c8e' AND image_alt_ar = $txt$سيخ حلومي مشوي مع طماطم كرزية بـCherry tomatoes وHalloumi cheese — وصفة صحية من ألكيموس$txt$;

UPDATE recipes SET
  image_alt_ar = $txt$كفتة مشوية مع الخضار بلحم بقري مفروم 85% وباذنجان — وصفة صحية من ألكيموس$txt$
WHERE id = 'edb46f80-999b-4cd6-b71a-a7439d2362f7' AND image_alt_ar = $txt$كفتة مشوية مع الخضار بـGround beef, 85% lean, raw وEggplant, raw — وصفة صحية من ألكيموس$txt$;

UPDATE recipes SET
  image_alt_ar = $txt$سمك مشوي مع الفريكة والبامية بـسمك القد وبامية طازجة — وصفة صحية من ألكيموس$txt$, image_alt_en = $txt$Grilled Cod with Freekeh and Okra with Cod and Okra — grilled — Alkemos healthy recipe$txt$
WHERE id = 'e187d887-5f30-49f5-9cf3-950a95cb469a' AND image_alt_ar = $txt$سمك مشوي مع الفريكة والبامية بـسمك القد (بديل القاروص) وبامية طازجة — وصفة صحية من ألكيموس$txt$ AND image_alt_en = $txt$Grilled Sea Bass with Freekeh and Okra with Cod (sea bass substitute) and Okra, raw — grilled — Alkemos healthy recipe$txt$;

UPDATE recipes SET
  image_alt_ar = $txt$سمك بلطي مشوي مع تبولة الكينوا بـبلطي وكينوا — وصفة صحية من ألكيموس$txt$, image_alt_en = $txt$Grilled Tilapia with Quinoa Tabbouleh with Tilapia and Quinoa — grilled — Alkemos healthy recipe$txt$
WHERE id = '66e0ed49-21f6-40ec-bf9c-9cb6c1c28293' AND image_alt_ar = $txt$سمك بوري مشوي مع تبولة الكينوا بـبلطي (بديل سمك بوري) وكينوا — وصفة صحية من ألكيموس$txt$ AND image_alt_en = $txt$Grilled Sea Bream with Quinoa Tabbouleh with Tilapia (sea bream substitute) and Quinoa — grilled — Alkemos healthy recipe$txt$;

UPDATE recipes SET
  image_alt_ar = $txt$تشيز كيك التوفو الياباني بجبنة كريمية وزبادي يوناني كامل الدسم — وصفة صحية من ألكيموس$txt$
WHERE id = '05043137-2b2b-4c27-9121-86472f619227' AND image_alt_ar = $txt$تشيز كيك التوفو الياباني بـCream cheese وGreek yogurt (full fat) — وصفة صحية من ألكيموس$txt$;

UPDATE recipes SET
  image_alt_ar = $txt$تبولة البرغل الشامية بـطماطم وبقدونس طازج — وصفة صحية من ألكيموس$txt$
WHERE id = '2c13920d-d33d-4fcc-ba0d-40d8c947d8f3' AND image_alt_ar = $txt$تبولة البقوليات الكاملة بـطماطم وبقدونس طازج — وصفة صحية من ألكيموس$txt$;

UPDATE recipes SET
  image_alt_ar = $txt$سمك القد بالفرن بالبهارات بـسمك القد نيء وكوسة نيئة — وصفة صحية من ألكيموس$txt$, image_alt_en = $txt$Oven-baked cod with Arabian spices with Cod and Zucchini — baked — Alkemos healthy recipe$txt$
WHERE id = '19e5d00d-9a70-47bb-bc3c-2ebd52c78832' AND image_alt_ar = $txt$سمك هامور بالفرن بالبهارات بـسمك القد نيء وكوسة نيئة — وصفة صحية من ألكيموس$txt$ AND image_alt_en = $txt$Oven-baked grouper with Arabian spices with Cod, raw and Zucchini, raw — baked — Alkemos healthy recipe$txt$;

UPDATE recipes SET
  image_alt_ar = $txt$الكينوا بالروبيان والتوابل الشرقية بـجمبري نيء وكينوا — وصفة صحية من ألكيموس$txt$, image_alt_en = $txt$Quinoa with Shrimp and Eastern Spices with Shrimp and Quinoa — Alkemos healthy recipe$txt$
WHERE id = '7dc9bddf-f994-4941-8d43-ba808f8f7f3c' AND image_alt_ar = $txt$سباغيتي الكينوا بالروبيان والتوابل الشرقية بـجمبري نيء وكينوا — وصفة صحية من ألكيموس$txt$ AND image_alt_en = $txt$Quinoa Spaghetti with Shrimp and Eastern Spices with Shrimp and Quinoa — Alkemos healthy recipe$txt$;

UPDATE recipes SET
  image_alt_ar = $txt$جمبري مشوي مع أرز القرنبيط وصلصة الليمون والأعشاب بـقرنبيط وجمبري — وصفة صحية من ألكيموس$txt$, image_alt_en = $txt$Seared Shrimp over Cauliflower Rice with Lemon‑Herb Sauce with Cauliflower and Shrimp — grilled — Alkemos healthy recipe$txt$
WHERE id = '6d3ce236-beef-4f4a-8d59-c0546660a9df' AND image_alt_ar = $txt$أسقلوب مشوي مع أرز القرنبيط وصلصة الليمون والأعشاب بـقرنبيط وجمبري (بديل الأسقلوب) — وصفة صحية من ألكيموس$txt$ AND image_alt_en = $txt$Seared Scallops with Cauliflower Rice and Lemon Herb Sauce with Cauliflower and Shrimp (substitute for scallops) — grilled — Alkemos healthy recipe$txt$;

UPDATE recipes SET
  meal_types = ARRAY[$txt$dinner$txt$]::text[]
WHERE id = '9859c4f3-e269-4f52-9c31-ff9a771f4e0e' AND $txt$healthy-dessert$txt$ = ANY(meal_types);

UPDATE recipes SET
  meal_types = ARRAY[$txt$dinner$txt$]::text[]
WHERE id = '705244f3-689f-4617-ab0a-e2c7c76ca264' AND $txt$drink$txt$ = ANY(meal_types);

UPDATE recipe_ingredients SET
  name_ar = $txt$سمك القد$txt$, name_en = $txt$Cod$txt$
WHERE id = '38fd1d56-c4ac-4e9d-88ac-1b0798f7422b' AND name_ar = $txt$سمك القد (بديل القاروص)$txt$ AND name_en = $txt$Cod (sea bass substitute)$txt$;

UPDATE recipe_ingredients SET
  name_ar = $txt$بلطي$txt$, name_en = $txt$Tilapia$txt$
WHERE id = 'db02fd88-b405-49d1-8e7d-b173aea76bf9' AND name_ar = $txt$بلطي (بديل سمك بوري)$txt$ AND name_en = $txt$Tilapia (sea bream substitute)$txt$;

UPDATE recipe_ingredients SET
  name_ar = $txt$جمبري$txt$, name_en = $txt$Shrimp$txt$
WHERE id = '95a26a5d-8213-46b8-99ec-90de7bb543fa' AND name_ar = $txt$جمبري (بديل الأسقلوب)$txt$ AND name_en = $txt$Shrimp (substitute for scallops)$txt$;

COMMIT;
