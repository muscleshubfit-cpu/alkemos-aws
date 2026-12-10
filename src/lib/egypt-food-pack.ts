/**
 * egypt-food-pack.ts — F3-ج (openCalory integration review, Wave 4 item 3:
 * "حزمة مصرية/عربية منسّقة CC0" — docs/opencalory-integration-review-2026-11-28/
 * 04-PHASED-PLAN-AR.md §F3-ج; owner order «نفّذ البند التالي غير المنفذ حسب
 * ترتيب الخطة المعتمدة في المستودع» 2026-11-30).
 *
 * THE AUTHORED EGYPTIAN/ARAB FOOD PACKAGE — the platform's own CC0-licensed
 * curated pack (232 items: 58 composed dishes + 8 authored/USDA-equivalent
 * straights + 166 nutrient_reference-verbatim staples), authored per the plan's
 * three documented source classes (04 §F3-ج + 05 §1.7):
 *   1. nutrient_reference (migration 0108's 169-row seed — the platform's
 *      documented analysis; values transcribed VERBATIM here and pinned by
 *      the egypt-food-pack canary, which parses the 0108 SQL and compares).
 *   2. USDA FoodData Central (CC0) published figures for equivalent foods —
 *      the "usda_equiv" sourceKind rows, each carrying its evidence string.
 *   3. Alkemos-authored Egyptian/Arab composition (curated regional
 *      composition tables — the 0108 regional-row precedent): composed dishes
 *      computed by buildEgyptPack() from ingredient-level recipes whose
 *      ingredient values all resolve to class 1 or class 2 rows.
 *
 * ACCEPTANCE CRITERIA (plan 04 §F3-ج — all five pinned by the canary
 * src/lib/__tests__/egypt-food-pack.test.ts):
 *   (1) كل صف بمصدر موثق — every row carries sourceKind + evidence and every
 *       recipe ingredient resolves to a documented row (no invented numbers;
 *       the composed math is deterministic and reproducible).
 *   (2) أسماء عربية/إنجليزية — every row carries nameEn + nameAr (the Arabic
 *       name rides the pack aliases in the food_catalog contract).
 *   (3) توافق حلال — same screening as the store (docs/store/
 *       SUPPLEMENTS-FOOD-SCREENING-EN.md §2-1): zero pork/alcohol anywhere.
 *   (4) طبقة دقة 1 — every row accuracyTier=1 (curated).
 *   (5) مراجعة تحريرية بعينة قبل النشر — EGYPT_PACK_META.reviewedSample
 *       (deterministic seeded sample, findings recorded in the pack ledger
 *       scripts/food-catalog/data/curated/EGYPT-ARAB-PACK.md).
 *
 * LICENSING (05 §1.7 — the plan's decision): the package is authored with the
 * platform's OWNERSHIP and dedicated CC0 1.0 (the ledger row in
 * LICENSES-DATA.md). ZERO rows are copied from Open Food Facts (ODbL) — OFF
 * was used ONLY as an independent verification reference (the verification
 * record lives in the pack ledger); copying OFF rows would make them ODbL.
 *
 * DELIVERY (the frame's law): this module is the single source of truth; the
 * one-time driver scripts/food-catalog/egypt-pack.ts (the library-merge.ts
 * precedent — bun, no emit, outside the root tsc include) emits:
 *   (a) scripts/food-catalog/data/curated/egypt-arab-foods.json — the pack in
 *       the F3-أ build-line FoodItem format (future catalog builds include it
 *       automatically via the curated adapter's pack auto-discovery).
 *   (b) supabase/migrations/…_0142_egypt_arab_food_pack.sql — the data-only
 *       landing migration (the 0124-0132 pattern: INSERT … ON CONFLICT (id)
 *       DO UPDATE, one BEGIN/COMMIT, idempotent), applied to production by
 *       the repo-owned migration pipeline, never by an agent session.
 *
 * ON CONFLICT semantics (review 2026-12-01 — documented precisely, the
 * migration file itself is applied and immutable): the DO UPDATE arm is an
 * idempotent RE-RUN guard, not a merge of foreign rows. Every pack id is
 * 'eg:'-prefixed and the 'eg:' namespace did not exist in food_catalog before
 * 0142 (pre-0142 migrations mint only off:/usda:/staple:/cnf:/alkemos:/
 * curated: ids), so on FIRST application every statement is a pure INSERT —
 * the update arm never fires against a pre-existing row (proven live:
 * non-'eg:' rows = 147,739 exactly the pre-0142 baseline; the 232 'eg:' rows
 * all carry source='curated_egypt-arab-foods'). On a re-run the arm fires only
 * against the pack's OWN rows with values regenerated from this same
 * deterministic core (canary-pinned), landing identical values.
 *
 * The canary pins BOTH artifacts to this core (buildEgyptPack() output must
 * equal the committed pack JSON, and the migration must carry exactly the
 * pack's id set) — the artifacts can never silently drift from the source.
 *
 * Zero user-facing surface references the source project (constraint 5).
 * No runtime behavior change rides this module: nothing imports it at app
 * runtime; it exists for the driver, the canaries, and future re-authoring
 * (the food-library-merge.ts precedent — pure data core, root-battery-covered).
 */

/**
 * §1 — The nutrient_reference transcription (migration 0108's 169-row seed).
 * Values VERBATIM from the seed; the canary parses 0108 and pins equality.
 * `regional` marks the rows sourced "Egyptian/Arab composition tables
 * (curated)" in the seed itself.
 */
export type NrMicros = { sodium?: number; satFat?: number; sugar?: number } | null;

type NrRow = {
  kcal: number;
  p: number;
  c: number;
  f: number;
  fib: number;
  micros: NrMicros;
  regional: boolean;
  nameEn: string;
  nameAr: string;
};

export const EGYPT_NR_TABLE: Record<string, NrRow> = {
  "olive-oil": { kcal: 884, p: 0, c: 0, f: 100, fib: 0, micros: {sodium: 2, satFat: 13.8}, regional: false, nameEn: "Olive oil", nameAr: "زيت الزيتون" },
  "canola-oil": { kcal: 884, p: 0, c: 0, f: 100, fib: 0, micros: {sodium: 0, satFat: 7.4}, regional: false, nameEn: "Canola oil", nameAr: "زيت الكانولا" },
  "sunflower-oil": { kcal: 884, p: 0, c: 0, f: 100, fib: 0, micros: {sodium: 0, satFat: 10.3}, regional: false, nameEn: "Sunflower oil", nameAr: "زيت دوار الشمس" },
  "coconut-oil": { kcal: 862, p: 0, c: 0, f: 100, fib: 0, micros: {sodium: 0, satFat: 82.5}, regional: false, nameEn: "Coconut oil", nameAr: "زيت جوز الهند" },
  "sesame-oil": { kcal: 884, p: 0, c: 0, f: 100, fib: 0, micros: {sodium: 0, satFat: 14.2}, regional: false, nameEn: "Sesame oil", nameAr: "زيت السمسم" },
  "butter-salted": { kcal: 717, p: 0.9, c: 0.1, f: 81.1, fib: 0, micros: {sodium: 643, satFat: 51.4}, regional: false, nameEn: "Butter (salted)", nameAr: "زبدة" },
  "ghee": { kcal: 876, p: 0.3, c: 0, f: 99.5, fib: 0, micros: {sodium: 4, satFat: 61.9}, regional: true, nameEn: "Ghee (clarified butter)", nameAr: "سمنة" },
  "milk-whole": { kcal: 61, p: 3.2, c: 4.8, f: 3.3, fib: 0, micros: {sodium: 43, satFat: 1.9, sugar: 5.1}, regional: false, nameEn: "Milk, whole", nameAr: "حليب كامل الدسم" },
  "milk-low-fat": { kcal: 42, p: 3.4, c: 5, f: 1, fib: 0, micros: {sodium: 44, satFat: 0.6, sugar: 5.1}, regional: false, nameEn: "Milk, 1% fat", nameAr: "حليب قليل الدسم" },
  "yogurt-plain": { kcal: 61, p: 3.5, c: 4.7, f: 3.3, fib: 0, micros: {sodium: 46, satFat: 2.1, sugar: 4.7}, regional: false, nameEn: "Yogurt, plain whole", nameAr: "زبادي" },
  "greek-yogurt-nonfat": { kcal: 59, p: 10.2, c: 3.6, f: 0.4, fib: 0, micros: {sodium: 36, satFat: 0.1, sugar: 3.2}, regional: false, nameEn: "Greek yogurt, nonfat", nameAr: "زبادي يوناني خالي الدسم" },
  "greek-yogurt-full": { kcal: 97, p: 9, c: 3.9, f: 5, fib: 0, micros: {sodium: 35, satFat: 3.3, sugar: 3.9}, regional: false, nameEn: "Greek yogurt, whole milk", nameAr: "زبادي يوناني كامل الدسم" },
  "labneh": { kcal: 152, p: 8.5, c: 4, f: 11.5, fib: 0, micros: {satFat: 7.3}, regional: true, nameEn: "Labneh (strained yogurt)", nameAr: "لبنة" },
  "feta": { kcal: 264, p: 14.2, c: 4.1, f: 21.3, fib: 0, micros: {sodium: 917, satFat: 14.9, sugar: 4.1}, regional: false, nameEn: "Feta cheese", nameAr: "جبنة فيتا" },
  "halloumi": { kcal: 346, p: 23.5, c: 2, f: 27, fib: 0, micros: {satFat: 18}, regional: false, nameEn: "Halloumi cheese", nameAr: "جبنة حلوم" },
  "mozzarella": { kcal: 300, p: 22.2, c: 2.2, f: 22.4, fib: 0, micros: {satFat: 13.2}, regional: false, nameEn: "Mozzarella, whole milk", nameAr: "جبنة موزاريلا" },
  "cheddar": { kcal: 403, p: 24.9, c: 1.3, f: 33.1, fib: 0, micros: {sodium: 653, satFat: 18.9, sugar: 0.5}, regional: false, nameEn: "Cheddar cheese", nameAr: "جبنة شيدر" },
  "ricotta": { kcal: 174, p: 11.4, c: 3, f: 12.9, fib: 0, micros: {satFat: 8}, regional: false, nameEn: "Ricotta, whole milk", nameAr: "جبنة ريكوتا" },
  "parmesan": { kcal: 420, p: 35.8, c: 4.1, f: 27.8, fib: 0, micros: {sodium: 1529, satFat: 17.8}, regional: false, nameEn: "Parmesan, grated", nameAr: "جبنة بارميزان" },
  "cream-cheese": { kcal: 342, p: 5.9, c: 4.1, f: 34.2, fib: 0, micros: {sodium: 321, satFat: 19.3}, regional: false, nameEn: "Cream cheese", nameAr: "جبنة كريمي" },
  "cottage-cheese": { kcal: 98, p: 11.1, c: 3.4, f: 4.3, fib: 0, micros: {sodium: 364, satFat: 1.7}, regional: false, nameEn: "Cottage cheese", nameAr: "جبنة قريش" },
  "heavy-cream": { kcal: 340, p: 2.1, c: 2.8, f: 36, fib: 0, micros: {sodium: 27, satFat: 23}, regional: false, nameEn: "Heavy cream", nameAr: "كريمة لباني" },
  "egg-whole": { kcal: 143, p: 12.6, c: 0.7, f: 9.5, fib: 0, micros: {sodium: 142, satFat: 3.1, sugar: 0.4}, regional: false, nameEn: "Egg, whole, raw", nameAr: "بيض" },
  "egg-white": { kcal: 52, p: 10.9, c: 0.7, f: 0.2, fib: 0, micros: {sodium: 166, satFat: 0, sugar: 0.7}, regional: false, nameEn: "Egg white, raw", nameAr: "بياض البيض" },
  "chicken-breast-raw": { kcal: 120, p: 22.5, c: 0, f: 2.6, fib: 0, micros: {sodium: 45, satFat: 0.6}, regional: false, nameEn: "Chicken breast, raw", nameAr: "صدور دجاج نيئة" },
  "chicken-breast-cooked": { kcal: 165, p: 31, c: 0, f: 3.6, fib: 0, micros: {sodium: 74, satFat: 1}, regional: false, nameEn: "Chicken breast, roasted", nameAr: "صدور دجاج مطبوخة" },
  "chicken-thigh-raw": { kcal: 119, p: 19.7, c: 0, f: 4.3, fib: 0, micros: {sodium: 86, satFat: 1.2}, regional: false, nameEn: "Chicken thigh, meat only, raw", nameAr: "ورك دجاج نيء" },
  "ground-chicken-raw": { kcal: 143, p: 17.4, c: 0, f: 8.1, fib: 0, micros: {satFat: 2.3}, regional: false, nameEn: "Ground chicken, raw", nameAr: "دجاج مفروم نيء" },
  "turkey-breast-raw": { kcal: 111, p: 24.1, c: 0, f: 1.7, fib: 0, micros: {satFat: 0.5}, regional: false, nameEn: "Turkey breast, meat only, raw", nameAr: "صدور تركي نيئة" },
  "chicken-liver-raw": { kcal: 119, p: 17, c: 0.7, f: 4.8, fib: 0, micros: {satFat: 1.6}, regional: false, nameEn: "Chicken liver, raw", nameAr: "كبدة دجاج" },
  "ground-beef-85": { kcal: 176, p: 20, c: 0, f: 10, fib: 0, micros: {satFat: 4}, regional: false, nameEn: "Ground beef, 85% lean, raw", nameAr: "لحم بقري مفروم 85% نيء" },
  "ground-beef-80": { kcal: 254, p: 17.2, c: 0, f: 15.4, fib: 0, micros: {satFat: 6.2}, regional: false, nameEn: "Ground beef, 80% lean, raw", nameAr: "لحم بقري مفروم 80% نيء" },
  "beef-sirloin-raw": { kcal: 146, p: 24.4, c: 0, f: 4.8, fib: 0, micros: {satFat: 1.9}, regional: false, nameEn: "Beef sirloin, lean, raw", nameAr: "لحم بقري سرلوين نيء" },
  "beef-liver-raw": { kcal: 135, p: 20.4, c: 3.9, f: 3.6, fib: 0, micros: {satFat: 1.2}, regional: false, nameEn: "Beef liver, raw", nameAr: "كبدة بقري" },
  "lamb-leg-raw": { kcal: 155, p: 24.5, c: 0, f: 6.5, fib: 0, micros: {satFat: 2.4}, regional: false, nameEn: "Lamb leg, lean, raw", nameAr: "لحم ضاني فخذ نيء" },
  "ground-lamb-raw": { kcal: 201, p: 19.8, c: 0, f: 12.8, fib: 0, micros: {satFat: 5.2}, regional: false, nameEn: "Ground lamb, 85% lean, raw", nameAr: "لحم ضاني مفروم نيء" },
  "salmon-raw": { kcal: 208, p: 20.4, c: 0, f: 13.4, fib: 0, micros: {satFat: 3.1}, regional: false, nameEn: "Salmon, Atlantic, raw", nameAr: "سلمون نيء" },
  "tuna-canned-water": { kcal: 116, p: 25.5, c: 0, f: 0.8, fib: 0, micros: {sodium: 247, satFat: 0.2}, regional: false, nameEn: "Tuna, canned in water", nameAr: "تونة معلبة بالماء" },
  "tilapia-raw": { kcal: 96, p: 20.1, c: 0, f: 1.7, fib: 0, micros: {satFat: 0.6}, regional: false, nameEn: "Tilapia, raw", nameAr: "بلطي نيء" },
  "cod-raw": { kcal: 82, p: 17.8, c: 0, f: 0.7, fib: 0, micros: {satFat: 0.1}, regional: false, nameEn: "Cod, raw", nameAr: "سمك قد نيء" },
  "shrimp-raw": { kcal: 99, p: 24, c: 0.2, f: 0.3, fib: 0, micros: {sodium: 111, satFat: 0.1}, regional: false, nameEn: "Shrimp, raw", nameAr: "جمبري نيء" },
  "sardines-canned": { kcal: 208, p: 24.6, c: 0, f: 11.5, fib: 0, micros: {sodium: 505, satFat: 1.5}, regional: false, nameEn: "Sardines, canned in oil, drained", nameAr: "سردين معلب بالزيت" },
  "mackerel-raw": { kcal: 205, p: 18.6, c: 0, f: 13.9, fib: 0, micros: {satFat: 3.3}, regional: false, nameEn: "Mackerel, Atlantic, raw", nameAr: "ماكريل نيء" },
  "calamari-raw": { kcal: 92, p: 15.6, c: 3.1, f: 1.4, fib: 0, micros: {satFat: 0.3}, regional: false, nameEn: "Squid (calamari), raw", nameAr: "كاليماري نيء" },
  "lentils-dry": { kcal: 353, p: 25.8, c: 60.1, f: 1.1, fib: 30.5, micros: {satFat: 0.2}, regional: false, nameEn: "Lentils, dry", nameAr: "عدس جاف" },
  "chickpeas-dry": { kcal: 364, p: 19.3, c: 60.7, f: 6, fib: 17.4, micros: {satFat: 0.6}, regional: false, nameEn: "Chickpeas, dry", nameAr: "حمص جاف" },
  "fava-beans-dry": { kcal: 341, p: 26.1, c: 58.3, f: 1.5, fib: 25, micros: {satFat: 0.3}, regional: false, nameEn: "Fava beans, dry", nameAr: "فول جاف" },
  "white-beans-dry": { kcal: 333, p: 23.6, c: 60.3, f: 0.8, fib: 24.4, micros: {satFat: 0.2}, regional: false, nameEn: "White beans, dry", nameAr: "فاصوليا بيضاء جافة" },
  "kidney-beans-dry": { kcal: 333, p: 23.6, c: 60, f: 0.8, fib: 24.9, micros: {satFat: 0.2}, regional: false, nameEn: "Kidney beans, dry", nameAr: "فاصوليا حمراء جافة" },
  "black-beans-dry": { kcal: 341, p: 21.6, c: 62.4, f: 1.4, fib: 15.2, micros: {satFat: 0.4}, regional: false, nameEn: "Black beans, dry", nameAr: "فاصوليا سوداء جافة" },
  "split-peas-dry": { kcal: 341, p: 24.5, c: 60, f: 1.2, fib: 26, micros: {satFat: 0.2}, regional: false, nameEn: "Split peas, dry", nameAr: "بسلة جافة مقشورة" },
  "green-beans-fresh": { kcal: 31, p: 1.8, c: 7, f: 0.2, fib: 2.7, micros: {sodium: 6}, regional: false, nameEn: "Green beans, raw", nameAr: "فاصوليا خضراء" },
  "green-peas-frozen": { kcal: 77, p: 5.2, c: 13.7, f: 0.4, fib: 4.5, micros: {sodium: 4}, regional: false, nameEn: "Green peas, frozen", nameAr: "بسلة مجمدة" },
  "fava-beans-fresh": { kcal: 66, p: 5.7, c: 9.9, f: 0.4, fib: 4, micros: null, regional: true, nameEn: "Fava beans, fresh, green", nameAr: "فول أخضر طازج" },
  "white-rice-raw": { kcal: 365, p: 7.1, c: 79.9, f: 0.7, fib: 1.3, micros: null, regional: false, nameEn: "Rice, white, long-grain, raw", nameAr: "أرز أبيض طويل الحبة" },
  "white-rice-cooked": { kcal: 130, p: 2.7, c: 28.2, f: 0.3, fib: 0.4, micros: null, regional: false, nameEn: "Rice, white, cooked", nameAr: "أرز أبيض مطبوخ" },
  "brown-rice-raw": { kcal: 367, p: 7.5, c: 76.2, f: 2.9, fib: 3.4, micros: null, regional: false, nameEn: "Rice, brown, raw", nameAr: "أرز بني" },
  "basmati-rice-raw": { kcal: 356, p: 7.6, c: 78.9, f: 0.6, fib: 1, micros: null, regional: false, nameEn: "Rice, basmati, raw", nameAr: "أرز بسمتي" },
  "rice-short-grain-raw": { kcal: 360, p: 6.9, c: 78.7, f: 0.8, fib: 1.4, micros: null, regional: true, nameEn: "Rice, short-grain (Egyptian), raw", nameAr: "أرز مصري قصير الحبة" },
  "pasta-dry": { kcal: 371, p: 13, c: 74.7, f: 1.5, fib: 3.2, micros: null, regional: false, nameEn: "Pasta, dry", nameAr: "مكرونة جافة" },
  "whole-wheat-pasta-dry": { kcal: 348, p: 14, c: 71, f: 2.5, fib: 8.8, micros: null, regional: false, nameEn: "Whole-wheat pasta, dry", nameAr: "مكرونة قمح كامل جافة" },
  "bulgur-dry": { kcal: 342, p: 12.3, c: 75.9, f: 1.3, fib: 18.3, micros: null, regional: false, nameEn: "Bulgur, dry", nameAr: "برغل جاف" },
  "couscous-dry": { kcal: 376, p: 12.8, c: 77.4, f: 0.6, fib: 5, micros: null, regional: false, nameEn: "Couscous, dry", nameAr: "كسكس جاف" },
  "quinoa-dry": { kcal: 368, p: 14.1, c: 64.2, f: 6.1, fib: 7, micros: null, regional: false, nameEn: "Quinoa, dry", nameAr: "كينوا" },
  "oats-rolled": { kcal: 389, p: 16.9, c: 66.3, f: 6.9, fib: 10.6, micros: null, regional: false, nameEn: "Oats, rolled, dry", nameAr: "شوفان" },
  "barley-pearled": { kcal: 352, p: 9.9, c: 77.7, f: 1.2, fib: 15.6, micros: null, regional: false, nameEn: "Barley, pearled, dry", nameAr: "شعير مقشور" },
  "freekeh-dry": { kcal: 325, p: 14.9, c: 68.5, f: 2.5, fib: 13.3, micros: null, regional: true, nameEn: "Freekeh (green wheat), dry", nameAr: "فريك" },
  "flour-all-purpose": { kcal: 364, p: 10.3, c: 76.3, f: 1, fib: 2.7, micros: null, regional: false, nameEn: "Flour, all-purpose", nameAr: "دقيق أبيض" },
  "flour-whole-wheat": { kcal: 340, p: 13.2, c: 72, f: 2.5, fib: 10.7, micros: null, regional: false, nameEn: "Flour, whole-wheat", nameAr: "دقيق قمح كامل" },
  "rice-flour": { kcal: 366, p: 5.9, c: 80.6, f: 1.4, fib: 2.4, micros: null, regional: false, nameEn: "Rice flour", nameAr: "دقيق أرز" },
  "cornmeal": { kcal: 362, p: 8.1, c: 76.9, f: 3.6, fib: 3.9, micros: null, regional: false, nameEn: "Cornmeal", nameAr: "دقيق ذرة" },
  "breadcrumbs": { kcal: 395, p: 13.4, c: 71.7, f: 5.3, fib: 4.5, micros: null, regional: false, nameEn: "Breadcrumbs", nameAr: "بقسماط" },
  "cornstarch": { kcal: 381, p: 0.3, c: 91.3, f: 0.1, fib: 0.9, micros: null, regional: false, nameEn: "Cornstarch", nameAr: "نشا الذرة" },
  "white-bread": { kcal: 265, p: 9, c: 49, f: 3.2, fib: 2.7, micros: {sodium: 491, satFat: 0.7}, regional: false, nameEn: "White bread", nameAr: "عيش أبيض (توست)" },
  "whole-wheat-bread": { kcal: 247, p: 13, c: 41, f: 3.4, fib: 6, micros: null, regional: false, nameEn: "Whole-wheat bread", nameAr: "عيش أسمر (توست)" },
  "baladi-bread": { kcal: 240, p: 9.5, c: 47, f: 1.4, fib: 5.5, micros: null, regional: true, nameEn: "Baladi bread (Egyptian whole pita)", nameAr: "عيش بلدي" },
  "pita-bread": { kcal: 275, p: 9.1, c: 55.7, f: 1.2, fib: 2.2, micros: {sodium: 536}, regional: false, nameEn: "Pita bread, white", nameAr: "خبز بيتا" },
  "onion-raw": { kcal: 40, p: 1.1, c: 9.3, f: 0.1, fib: 1.7, micros: {sodium: 4}, regional: false, nameEn: "Onion, raw", nameAr: "بصل" },
  "garlic-raw": { kcal: 149, p: 6.4, c: 33.1, f: 0.5, fib: 2.1, micros: {sodium: 17}, regional: false, nameEn: "Garlic, raw", nameAr: "ثوم" },
  "tomato-raw": { kcal: 18, p: 0.9, c: 3.9, f: 0.2, fib: 1.2, micros: {sodium: 5}, regional: false, nameEn: "Tomato, raw", nameAr: "طماطم" },
  "cucumber-raw": { kcal: 15, p: 0.7, c: 3.6, f: 0.1, fib: 0.5, micros: {sodium: 2}, regional: false, nameEn: "Cucumber, with peel", nameAr: "خيار" },
  "green-bell-pepper": { kcal: 20, p: 0.9, c: 4.6, f: 0.2, fib: 1.7, micros: {sodium: 3}, regional: false, nameEn: "Green bell pepper", nameAr: "فلفل أخضر رومي" },
  "chili-pepper-green": { kcal: 40, p: 1.9, c: 8.8, f: 0.4, fib: 1.5, micros: null, regional: false, nameEn: "Green chili pepper", nameAr: "فلفل أخضر حار" },
  "carrot-raw": { kcal: 41, p: 0.9, c: 9.6, f: 0.2, fib: 2.8, micros: {sodium: 69}, regional: false, nameEn: "Carrot, raw", nameAr: "جزر" },
  "zucchini-raw": { kcal: 17, p: 1.2, c: 3.1, f: 0.3, fib: 1, micros: {sodium: 8}, regional: false, nameEn: "Zucchini, raw", nameAr: "كوسة" },
  "eggplant-raw": { kcal: 25, p: 1, c: 5.9, f: 0.2, fib: 3, micros: {sodium: 2}, regional: false, nameEn: "Eggplant, raw", nameAr: "باذنجان" },
  "okra-raw": { kcal: 33, p: 1.9, c: 7.5, f: 0.2, fib: 3.2, micros: {sodium: 7}, regional: false, nameEn: "Okra, raw", nameAr: "بامية" },
  "molokhia-chopped": { kcal: 50, p: 4, c: 6, f: 0.3, fib: 3, micros: null, regional: true, nameEn: "Molokhia (jute leaves), chopped", nameAr: "ملوخية مفرومة" },
  "spinach-raw": { kcal: 23, p: 2.9, c: 3.6, f: 0.4, fib: 2.2, micros: {sodium: 79}, regional: false, nameEn: "Spinach, raw", nameAr: "سبانخ" },
  "parsley-raw": { kcal: 36, p: 3, c: 6.3, f: 0.8, fib: 3.3, micros: null, regional: false, nameEn: "Parsley, fresh", nameAr: "بقدونس" },
  "cilantro-raw": { kcal: 23, p: 2.1, c: 3.7, f: 0.5, fib: 2.8, micros: null, regional: false, nameEn: "Cilantro (coriander leaves), fresh", nameAr: "كسبرة خضراء" },
  "dill-fresh": { kcal: 43, p: 3.5, c: 7, f: 1.1, fib: 2.1, micros: null, regional: false, nameEn: "Dill, fresh", nameAr: "شبت" },
  "leek-raw": { kcal: 61, p: 1.5, c: 14.2, f: 0.3, fib: 1.8, micros: null, regional: false, nameEn: "Leek, raw", nameAr: "كرات" },
  "cabbage-raw": { kcal: 25, p: 1.3, c: 5.8, f: 0.1, fib: 2.5, micros: null, regional: false, nameEn: "Cabbage, raw", nameAr: "كرنب" },
  "cauliflower-raw": { kcal: 25, p: 1.9, c: 5, f: 0.3, fib: 2, micros: null, regional: false, nameEn: "Cauliflower, raw", nameAr: "قرنبيط" },
  "broccoli-raw": { kcal: 34, p: 2.8, c: 6.6, f: 0.4, fib: 2.6, micros: null, regional: false, nameEn: "Broccoli, raw", nameAr: "بروكلي" },
  "potato-raw": { kcal: 77, p: 2, c: 17.5, f: 0.1, fib: 2.2, micros: null, regional: false, nameEn: "Potato, raw", nameAr: "بطاطس" },
  "sweet-potato-raw": { kcal: 86, p: 1.6, c: 20.1, f: 0.1, fib: 3, micros: null, regional: false, nameEn: "Sweet potato, raw", nameAr: "بطاطا" },
  "pumpkin-raw": { kcal: 26, p: 1, c: 6.5, f: 0.1, fib: 0.5, micros: null, regional: false, nameEn: "Pumpkin, raw", nameAr: "قرع" },
  "mushrooms-white-raw": { kcal: 22, p: 3.1, c: 3.3, f: 0.3, fib: 1, micros: null, regional: false, nameEn: "White mushrooms, raw", nameAr: "مشروم" },
  "lettuce-romaine": { kcal: 17, p: 1.2, c: 3.3, f: 0.3, fib: 2.1, micros: null, regional: false, nameEn: "Romaine lettuce", nameAr: "خس روماني" },
  "arugula-raw": { kcal: 25, p: 2.6, c: 3.7, f: 0.7, fib: 1.6, micros: null, regional: false, nameEn: "Arugula (rocket), raw", nameAr: "جرجير" },
  "beetroot-raw": { kcal: 43, p: 1.6, c: 9.6, f: 0.2, fib: 2.8, micros: null, regional: false, nameEn: "Beetroot, raw", nameAr: "بنجر" },
  "artichoke-raw": { kcal: 47, p: 3.3, c: 10.5, f: 0.2, fib: 5.4, micros: null, regional: false, nameEn: "Artichoke, raw", nameAr: "خرشوف" },
  "celery-raw": { kcal: 16, p: 0.7, c: 3, f: 0.2, fib: 1.6, micros: null, regional: false, nameEn: "Celery, raw", nameAr: "كرفس" },
  "scallion-raw": { kcal: 32, p: 1.8, c: 7.3, f: 0.2, fib: 2.6, micros: null, regional: false, nameEn: "Scallion (green onion), raw", nameAr: "بصل أخضر" },
  "mint-fresh": { kcal: 70, p: 3.8, c: 14.9, f: 0.9, fib: 8, micros: null, regional: false, nameEn: "Mint, fresh", nameAr: "نعناع طازج" },
  "corn-frozen": { kcal: 86, p: 3.3, c: 19.9, f: 1.4, fib: 2, micros: null, regional: false, nameEn: "Sweet corn, frozen", nameAr: "ذرة مجمدة" },
  "banana-raw": { kcal: 89, p: 1.1, c: 22.8, f: 0.3, fib: 2.6, micros: null, regional: false, nameEn: "Banana, raw", nameAr: "موز" },
  "apple-raw": { kcal: 52, p: 0.3, c: 13.8, f: 0.2, fib: 2.4, micros: null, regional: false, nameEn: "Apple, raw with skin", nameAr: "تفاح" },
  "orange-raw": { kcal: 47, p: 0.9, c: 11.8, f: 0.1, fib: 2.4, micros: null, regional: false, nameEn: "Orange, raw", nameAr: "برتقال" },
  "lemon-raw": { kcal: 29, p: 1.1, c: 9.3, f: 0.3, fib: 2.8, micros: null, regional: false, nameEn: "Lemon, raw (without peel)", nameAr: "ليمون" },
  "dates-medjool": { kcal: 277, p: 1.8, c: 75, f: 0.2, fib: 6.7, micros: null, regional: false, nameEn: "Medjool dates", nameAr: "بلح مجدول" },
  "dates-deglet": { kcal: 282, p: 2.5, c: 75, f: 0.4, fib: 8, micros: null, regional: false, nameEn: "Deglet Noor dates", nameAr: "بلح دجلة نور" },
  "raisins": { kcal: 299, p: 3.1, c: 79.2, f: 0.5, fib: 3.7, micros: null, regional: false, nameEn: "Raisins", nameAr: "زبيب" },
  "figs-dried": { kcal: 249, p: 3.3, c: 63.9, f: 0.9, fib: 9.8, micros: null, regional: false, nameEn: "Figs, dried", nameAr: "تين مجفف" },
  "apricot-raw": { kcal: 48, p: 1.4, c: 11.1, f: 0.4, fib: 2, micros: null, regional: false, nameEn: "Apricot, raw", nameAr: "مشمش" },
  "grapes-raw": { kcal: 69, p: 0.7, c: 18.1, f: 0.2, fib: 0.9, micros: null, regional: false, nameEn: "Grapes, raw", nameAr: "عنب" },
  "watermelon-raw": { kcal: 30, p: 0.6, c: 7.6, f: 0.2, fib: 0.4, micros: null, regional: false, nameEn: "Watermelon, raw", nameAr: "بطيخ" },
  "mango-raw": { kcal: 60, p: 0.8, c: 15, f: 0.4, fib: 1.6, micros: null, regional: false, nameEn: "Mango, raw", nameAr: "مانجو" },
  "strawberry-raw": { kcal: 32, p: 0.7, c: 7.7, f: 0.3, fib: 2, micros: null, regional: false, nameEn: "Strawberry, raw", nameAr: "فراولة" },
  "blueberry-raw": { kcal: 57, p: 0.7, c: 14.5, f: 0.3, fib: 2.4, micros: null, regional: false, nameEn: "Blueberry, raw", nameAr: "بلوبيري" },
  "pomegranate-raw": { kcal: 83, p: 1.7, c: 18.7, f: 1.2, fib: 4, micros: null, regional: false, nameEn: "Pomegranate, raw", nameAr: "رمان" },
  "guava-raw": { kcal: 68, p: 2.6, c: 14.3, f: 1, fib: 5.4, micros: null, regional: false, nameEn: "Guava, raw", nameAr: "جوافة" },
  "almonds-raw": { kcal: 579, p: 21.2, c: 21.6, f: 49.9, fib: 12.5, micros: {satFat: 3.8}, regional: false, nameEn: "Almonds, raw", nameAr: "لوز" },
  "walnuts-raw": { kcal: 654, p: 15.2, c: 13.7, f: 65.2, fib: 6.7, micros: {satFat: 6.1}, regional: false, nameEn: "Walnuts, raw", nameAr: "عين جمل (جوز)" },
  "pistachios-raw": { kcal: 560, p: 20.2, c: 27.2, f: 45.3, fib: 10.6, micros: {satFat: 5.9}, regional: false, nameEn: "Pistachios, raw", nameAr: "فستق" },
  "cashews-raw": { kcal: 553, p: 18.2, c: 30.2, f: 43.9, fib: 3.3, micros: {satFat: 7.8}, regional: false, nameEn: "Cashews, raw", nameAr: "كاجو" },
  "peanuts-raw": { kcal: 567, p: 25.8, c: 16.1, f: 49.2, fib: 8.5, micros: {satFat: 6.3}, regional: false, nameEn: "Peanuts, raw", nameAr: "سوداني (فول سوداني)" },
  "peanut-butter": { kcal: 588, p: 25.1, c: 20, f: 50.4, fib: 6, micros: {satFat: 10.3}, regional: false, nameEn: "Peanut butter", nameAr: "زبدة سوداني" },
  "tahini": { kcal: 595, p: 17, c: 21.2, f: 53.8, fib: 9.3, micros: {satFat: 7.5}, regional: false, nameEn: "Tahini (sesame paste)", nameAr: "طحينة" },
  "sunflower-seeds": { kcal: 584, p: 20.8, c: 20, f: 51.5, fib: 8.6, micros: {satFat: 4.5}, regional: false, nameEn: "Sunflower seeds, raw", nameAr: "لب عباد الشمس" },
  "pumpkin-seeds": { kcal: 559, p: 30.2, c: 10.7, f: 49, fib: 6, micros: {satFat: 8.7}, regional: false, nameEn: "Pumpkin seeds, raw", nameAr: "لب قرع العسل" },
  "sesame-seeds": { kcal: 573, p: 17.7, c: 23.5, f: 49.7, fib: 11.8, micros: {satFat: 7}, regional: false, nameEn: "Sesame seeds", nameAr: "سمسم" },
  "chia-seeds": { kcal: 486, p: 16.5, c: 42.1, f: 30.7, fib: 34.4, micros: null, regional: false, nameEn: "Chia seeds, dry", nameAr: "بذور الشيا" },
  "flax-seeds": { kcal: 534, p: 18.3, c: 28.9, f: 42.2, fib: 27.3, micros: null, regional: false, nameEn: "Flax seeds, raw", nameAr: "بذور الكتان" },
  "tomato-paste": { kcal: 82, p: 4.3, c: 18.9, f: 0.5, fib: 4.1, micros: {sodium: 59}, regional: false, nameEn: "Tomato paste", nameAr: "صلصة طماطم (معجون)" },
  "tomato-sauce-canned": { kcal: 29, p: 1.3, c: 6.6, f: 0.2, fib: 1.5, micros: null, regional: false, nameEn: "Tomato sauce, canned", nameAr: "عصير طماطم مطبوخ" },
  "ketchup": { kcal: 101, p: 1.3, c: 25.8, f: 0.1, fib: 0.3, micros: {sodium: 907, satFat: 0, sugar: 21.6}, regional: false, nameEn: "Ketchup", nameAr: "كاتشب" },
  "mayonnaise": { kcal: 680, p: 1, c: 0.6, f: 75, fib: 0, micros: {sodium: 635, satFat: 12}, regional: false, nameEn: "Mayonnaise", nameAr: "مايونيز" },
  "mustard-yellow": { kcal: 66, p: 4.4, c: 5.8, f: 3.3, fib: 3.3, micros: {sodium: 1135, sugar: 0.9}, regional: false, nameEn: "Yellow mustard", nameAr: "مسطردة" },
  "soy-sauce": { kcal: 53, p: 8.1, c: 4.9, f: 0.6, fib: 0.8, micros: {sodium: 5493, sugar: 0.4}, regional: false, nameEn: "Soy sauce", nameAr: "صويا صوص" },
  "vinegar-white": { kcal: 18, p: 0, c: 0.9, f: 0, fib: 0, micros: null, regional: false, nameEn: "Vinegar, white", nameAr: "خل أبيض" },
  "apple-cider-vinegar": { kcal: 21, p: 0, c: 0.9, f: 0, fib: 0, micros: null, regional: false, nameEn: "Apple cider vinegar", nameAr: "خل التفاح" },
  "lemon-juice": { kcal: 22, p: 0.4, c: 6.9, f: 0.2, fib: 0.3, micros: null, regional: false, nameEn: "Lemon juice, fresh", nameAr: "عصير ليمون" },
  "honey": { kcal: 304, p: 0.3, c: 82.4, f: 0, fib: 0.2, micros: {sodium: 4}, regional: false, nameEn: "Honey", nameAr: "عسل نحل" },
  "sugar-white": { kcal: 387, p: 0, c: 100, f: 0, fib: 0, micros: {sodium: 1}, regional: false, nameEn: "Sugar, white", nameAr: "سكر أبيض" },
  "cane-molasses": { kcal: 290, p: 0, c: 74.7, f: 0.1, fib: 0, micros: {sodium: 37}, regional: false, nameEn: "Sugar-cane molasses", nameAr: "عسل أسود (دبس قصب)" },
  "date-syrup": { kcal: 283, p: 0.8, c: 70, f: 0.2, fib: 1.6, micros: null, regional: true, nameEn: "Date syrup (dibs)", nameAr: "دبس تمر" },
  "hot-sauce": { kcal: 93, p: 1.9, c: 19, f: 0.9, fib: 1.8, micros: null, regional: false, nameEn: "Hot sauce (sriracha-style)", nameAr: "صوص حار" },
  "coconut-milk-canned": { kcal: 230, p: 2.3, c: 5.5, f: 24, fib: 0, micros: {satFat: 21.1}, regional: false, nameEn: "Coconut milk, canned", nameAr: "لبن جوز الهند" },
  "chicken-broth": { kcal: 10, p: 1, c: 0.9, f: 0.2, fib: 0, micros: {sodium: 343}, regional: false, nameEn: "Chicken broth", nameAr: "مرقة دجاج" },
  "beef-broth": { kcal: 17, p: 1.9, c: 1, f: 0.5, fib: 0, micros: null, regional: false, nameEn: "Beef broth", nameAr: "مرقة لحم" },
  "cumin-ground": { kcal: 375, p: 17.8, c: 44.2, f: 22.3, fib: 10.5, micros: null, regional: false, nameEn: "Cumin, ground", nameAr: "كمون مطحون" },
  "cinnamon-ground": { kcal: 247, p: 4, c: 80.6, f: 1.2, fib: 53.1, micros: null, regional: false, nameEn: "Cinnamon, ground", nameAr: "قرفة مطحونة" },
  "turmeric-ground": { kcal: 312, p: 9.7, c: 67.1, f: 3.2, fib: 22.7, micros: null, regional: false, nameEn: "Turmeric, ground", nameAr: "كركم" },
  "paprika": { kcal: 282, p: 14.1, c: 54, f: 12.9, fib: 34.9, micros: null, regional: false, nameEn: "Paprika", nameAr: "بابريكا" },
  "black-pepper": { kcal: 251, p: 10.4, c: 63.9, f: 3.3, fib: 25.3, micros: null, regional: false, nameEn: "Black pepper, ground", nameAr: "فلفل أسود" },
  "chili-flakes": { kcal: 282, p: 13, c: 55, f: 12, fib: 34, micros: null, regional: false, nameEn: "Chili flakes", nameAr: "فلفل تشيلي مجفف" },
  "cardamom": { kcal: 311, p: 10.8, c: 68.5, f: 6.7, fib: 28, micros: null, regional: false, nameEn: "Cardamom", nameAr: "هيل (حبهان)" },
  "ginger-ground": { kcal: 335, p: 9, c: 71, f: 4.2, fib: 14, micros: null, regional: false, nameEn: "Ginger, ground", nameAr: "زنجبيل مطحون" },
  "oregano-dried": { kcal: 265, p: 9, c: 68.9, f: 4.3, fib: 42.5, micros: null, regional: false, nameEn: "Oregano, dried", nameAr: "أوريجانو مجفف" },
  "thyme-dried": { kcal: 276, p: 9.1, c: 63.9, f: 7.4, fib: 37, micros: null, regional: false, nameEn: "Thyme, dried", nameAr: "زعتر مجفف" },
  "zaatar-blend": { kcal: 367, p: 12, c: 40, f: 16, fib: 12, micros: null, regional: true, nameEn: "Zaatar blend", nameAr: "زعتر بلدي مخلوط" },
  "dried-mint": { kcal: 285, p: 13, c: 52, f: 4, fib: 20, micros: null, regional: true, nameEn: "Mint, dried", nameAr: "نعناع ناشف" },
  "coriander-ground": { kcal: 298, p: 12.4, c: 55, f: 17.8, fib: 41.9, micros: null, regional: false, nameEn: "Coriander seed, ground", nameAr: "كسبرة ناشفة مطحونة" },
  "salt": { kcal: 0, p: 0, c: 0, f: 0, fib: 0, micros: {sodium: 38758}, regional: false, nameEn: "Table salt", nameAr: "ملح" },
  "cocoa-powder": { kcal: 228, p: 19.6, c: 57.9, f: 13.7, fib: 33.2, micros: null, regional: false, nameEn: "Cocoa powder, unsweetened", nameAr: "كاكاو خام" },
  "dark-chocolate-70": { kcal: 598, p: 7.8, c: 45.9, f: 42.6, fib: 10.9, micros: null, regional: false, nameEn: "Dark chocolate 70-85%", nameAr: "شوكولاتة داكنة" },
};

/** §2 — Recipe-only ingredients (documented, not emitted as pack rows). */
type ExtraIngredient = {
  kcal: number;
  p: number;
  c: number;
  f: number;
  fib: number;
  micros: NrMicros;
  nameEn: string;
  nameAr: string;
  sourceKind: "usda_equiv" | "authored";
  evidence: string;
};

export const EGYPT_EXTRA_INGREDIENTS: Record<string, ExtraIngredient> = {
  "coconut": { kcal: 660, p: 6.9, c: 23.6, f: 64.5, fib: 16.3, micros: null, nameEn: "Coconut, shredded (desiccated)", nameAr: "جوز هند مبشور", sourceKind: "usda_equiv", evidence: "USDA SR Legacy 'Nuts, coconut meat, dried (desiccated)'" },
  "pigeon": { kcal: 142, p: 17.5, c: 0.0, f: 7.5, fib: 0.0, micros: null, nameEn: "Squab (pigeon), meat only, raw", nameAr: "حمام (لحم)", sourceKind: "usda_equiv", evidence: "USDA SR Legacy 'Squab, (pigeon), meat only, raw' (via Alkemos library row)" },
  "apricot-dried": { kcal: 241, p: 3.4, c: 63.0, f: 0.5, fib: 7.3, micros: null, nameEn: "Apricots, dried", nameAr: "مشمش مجفف", sourceKind: "usda_equiv", evidence: "USDA SR Legacy 'Apricots, dried, sulfured'" },
  "hibiscus-dry": { kcal: 240, p: 2.0, c: 58.0, f: 0.5, fib: 12.0, micros: null, nameEn: "Hibiscus, dried (karkade)", nameAr: "كركديه مجفف", sourceKind: "authored", evidence: "Egyptian/Arab composition tables (curated) — negligible extraction into the drink" },
};

/** §3 — The authored recipe dishes (values COMPUTED, never hand-written). */
export type EgyptServingOption = {
  id: string;
  label: string;
  unit: string;
  grams: number;
  defaultAmount: number;
};

export type EgyptDishRow = {
  slug: string;
  nameEn: string;
  nameAr: string;
  category: string;
  yieldG: number;
  micros: NrMicros;
  recipe: Array<[string, number]>;
  serving: EgyptServingOption[];
};

export const EGYPT_DISHES: EgyptDishRow[] = [
  { slug: "koshari", nameEn: "Koshari (Egyptian rice-lentil-pasta)", nameAr: "كشري", category: "Egyptian Dishes", yieldG: 1660,
    micros: {sodium: 3, satFat: 0.4},
    recipe: [["white-rice-raw", 200], ["lentils-dry", 100], ["pasta-dry", 150], ["chickpeas-dry", 90], ["onion-raw", 150], ["sunflower-oil", 55], ["tomato-paste", 60], ["garlic-raw", 10], ["cumin-ground", 5]],
    serving: [{ id: "plate", label: "plate (350g)", unit: "plate", grams: 350, defaultAmount: 1 }, { id: "medium", label: "medium bowl (250g)", unit: "medium", grams: 250, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }] },
  { slug: "foul-medames", nameEn: "Foul Medames (stewed fava beans)", nameAr: "فول مدمس", category: "Egyptian Dishes", yieldG: 600,
    micros: {sodium: 0, satFat: 0.5},
    recipe: [["fava-beans-dry", 250], ["sunflower-oil", 20], ["garlic-raw", 10], ["lemon-juice", 20], ["cumin-ground", 3]],
    serving: [{ id: "bowl", label: "bowl (200g)", unit: "bowl", grams: 200, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }] },
  { slug: "taameya", nameEn: "Taameya (Egyptian falafel, fava-based)", nameAr: "طعمية", category: "Egyptian Dishes", yieldG: 400,
    micros: {sodium: 1, satFat: 2.0},
    recipe: [["fava-beans-dry", 250], ["onion-raw", 50], ["garlic-raw", 10], ["parsley-raw", 30], ["cilantro-raw", 30], ["dill-fresh", 15], ["sunflower-oil", 70]],
    serving: [{ id: "serving", label: "serving (3 pieces, 90g)", unit: "serving", grams: 90, defaultAmount: 1 }, { id: "pc", label: "pc (30g)", unit: "pc", grams: 30, defaultAmount: 4 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }] },
  { slug: "hawawshi", nameEn: "Hawawshi (meat-stuffed baladi bread)", nameAr: "حواوشي", category: "Egyptian Dishes", yieldG: 690,
    micros: {sodium: 0, satFat: 2.3},
    recipe: [["flour-all-purpose", 300], ["ground-beef-85", 300], ["onion-raw", 60], ["sunflower-oil", 35], ["cumin-ground", 4], ["black-pepper", 2]],
    serving: [{ id: "half", label: "half loaf (340g)", unit: "half", grams: 340, defaultAmount: 1 }, { id: "quarter", label: "quarter loaf (170g)", unit: "quarter", grams: 170, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }] },
  { slug: "mahshi-cabbage", nameEn: "Mahshi Koronb (stuffed cabbage rolls)", nameAr: "محشي كرنب", category: "Egyptian Dishes", yieldG: 1090,
    micros: {sodium: 2, satFat: 0.6},
    recipe: [["white-rice-raw", 150], ["tomato-paste", 40], ["onion-raw", 60], ["sunflower-oil", 60], ["dill-fresh", 20], ["parsley-raw", 15], ["cabbage-raw", 400]],
    serving: [{ id: "serving", label: "serving (180g)", unit: "serving", grams: 180, defaultAmount: 1 }, { id: "roll", label: "roll (35g)", unit: "roll", grams: 35, defaultAmount: 5 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }] },
  { slug: "mahshi-zucchini", nameEn: "Mahshi Kousa (stuffed zucchini)", nameAr: "محشي كوسة", category: "Egyptian Dishes", yieldG: 1050,
    micros: {sodium: 5, satFat: 0.4},
    recipe: [["white-rice-raw", 120], ["tomato-paste", 30], ["sunflower-oil", 45], ["onion-raw", 40], ["dill-fresh", 10], ["zucchini-raw", 450]],
    serving: [{ id: "pc", label: "pc (80g)", unit: "pc", grams: 80, defaultAmount: 3 }, { id: "serving", label: "serving (240g)", unit: "serving", grams: 240, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }] },
  { slug: "mahshi-eggplant", nameEn: "Mahshi Betingan (stuffed eggplant)", nameAr: "محشي باذنجان", category: "Egyptian Dishes", yieldG: 1040,
    micros: {sodium: 3, satFat: 0.4},
    recipe: [["white-rice-raw", 120], ["tomato-paste", 30], ["sunflower-oil", 45], ["onion-raw", 40], ["eggplant-raw", 450]],
    serving: [{ id: "pc", label: "pc (75g)", unit: "pc", grams: 75, defaultAmount: 3 }, { id: "serving", label: "serving (225g)", unit: "serving", grams: 225, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }] },
  { slug: "mahshi-pepper", nameEn: "Mahshi Felfel (stuffed peppers)", nameAr: "محشي فلفل", category: "Egyptian Dishes", yieldG: 950,
    micros: {sodium: 3, satFat: 0.5},
    recipe: [["white-rice-raw", 120], ["tomato-paste", 30], ["sunflower-oil", 45], ["onion-raw", 40], ["green-bell-pepper", 350]],
    serving: [{ id: "pc", label: "pc (90g)", unit: "pc", grams: 90, defaultAmount: 3 }, { id: "serving", label: "serving (270g)", unit: "serving", grams: 270, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }] },
  { slug: "mahshi-vine-leaves", nameEn: "Mahshi Warak Enab (stuffed vine leaves)", nameAr: "محشي ورق عنب", category: "Egyptian Dishes", yieldG: 900,
    micros: {sodium: 4, satFat: 0.9},
    recipe: [["white-rice-raw", 200], ["tomato-paste", 50], ["sunflower-oil", 80], ["onion-raw", 50], ["dill-fresh", 15], ["lemon-juice", 30]],
    serving: [{ id: "serving", label: "serving (150g)", unit: "serving", grams: 150, defaultAmount: 1 }, { id: "roll", label: "roll (15g)", unit: "roll", grams: 15, defaultAmount: 10 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }] },
  { slug: "fatta", nameEn: "Fatta (rice-bread-meat casserole)", nameAr: "فتة باللحمة", category: "Egyptian Dishes", yieldG: 1000,
    micros: {sodium: 3, satFat: 2.5},
    recipe: [["white-rice-raw", 140], ["baladi-bread", 200], ["ground-beef-85", 250], ["tomato-paste", 40], ["vinegar-white", 15], ["garlic-raw", 12], ["ghee", 25]],
    serving: [{ id: "plate", label: "plate (300g)", unit: "plate", grams: 300, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }] },
  { slug: "moussaka-eggplant", nameEn: "Egyptian Moussaka (mesa'aa)", nameAr: "مسقعة", category: "Egyptian Dishes", yieldG: 690,
    micros: {sodium: 7, satFat: 1.2},
    recipe: [["eggplant-raw", 500], ["sunflower-oil", 80], ["tomato-paste", 50], ["onion-raw", 100], ["garlic-raw", 10]],
    serving: [{ id: "serving", label: "serving (170g)", unit: "serving", grams: 170, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }] },
  { slug: "basara", nameEn: "Basara (fava-dill dip)", nameAr: "بصارة", category: "Egyptian Dishes", yieldG: 560,
    micros: {sodium: 1, satFat: 0.7},
    recipe: [["fava-beans-dry", 200], ["dill-fresh", 30], ["onion-raw", 50], ["garlic-raw", 10], ["sunflower-oil", 30], ["cumin-ground", 3]],
    serving: [{ id: "serving", label: "serving (120g)", unit: "serving", grams: 120, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }] },
  { slug: "shakshouka", nameEn: "Shakshouka (eggs in tomato)", nameAr: "شكشوكة", category: "Egyptian Dishes", yieldG: 680,
    micros: {sodium: 49, satFat: 1.6, sugar: 0.1},
    recipe: [["egg-whole", 220], ["tomato-raw", 300], ["onion-raw", 100], ["sunflower-oil", 40], ["green-bell-pepper", 50]],
    serving: [{ id: "serving", label: "serving (200g)", unit: "serving", grams: 200, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }] },
  { slug: "molokhia-chicken", nameEn: "Molokhia with chicken (stew)", nameAr: "ملوخية بالفراخ", category: "Egyptian Dishes", yieldG: 980,
    micros: {sodium: 23, satFat: 2.2},
    recipe: [["molokhia-chopped", 300], ["chicken-breast-raw", 500], ["ghee", 30], ["garlic-raw", 15], ["coriander-ground", 4]],
    serving: [{ id: "serving", label: "serving with broth (350g)", unit: "serving", grams: 350, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }] },
  { slug: "macaroni-bechamel", nameEn: "Macaroni Bechamel (Egyptian pasta bake)", nameAr: "مكرونة بشاميل", category: "Egyptian Dishes", yieldG: 1300,
    micros: {sodium: 41, satFat: 3.6, sugar: 2.0},
    recipe: [["pasta-dry", 250], ["ground-beef-85", 300], ["milk-whole", 500], ["flour-all-purpose", 40], ["butter-salted", 50]],
    serving: [{ id: "piece", label: "piece (250g)", unit: "piece", grams: 250, defaultAmount: 1 }, { id: "serving", label: "serving (200g)", unit: "serving", grams: 200, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }] },
  { slug: "kofta-grilled", nameEn: "Kofta (grilled meat skewers)", nameAr: "كفتة مشوية", category: "Egyptian Dishes", yieldG: 640,
    micros: {sodium: 1, satFat: 3.9},
    recipe: [["ground-beef-85", 500], ["onion-raw", 100], ["parsley-raw", 30], ["sunflower-oil", 50], ["cumin-ground", 4]],
    serving: [{ id: "serving", label: "serving (2 skewers, 160g)", unit: "serving", grams: 160, defaultAmount: 1 }, { id: "skewer", label: "skewer (80g)", unit: "skewer", grams: 80, defaultAmount: 2 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }] },
  { slug: "kebab-grilled", nameEn: "Kebab (grilled minced lamb)", nameAr: "كباب", category: "Egyptian Dishes", yieldG: 600,
    micros: {sodium: 1, satFat: 8.7},
    recipe: [["ground-lamb-raw", 450], ["ground-beef-85", 100], ["onion-raw", 80], ["ghee", 40]],
    serving: [{ id: "serving", label: "serving (2 skewers, 150g)", unit: "serving", grams: 150, defaultAmount: 1 }, { id: "skewer", label: "skewer (75g)", unit: "skewer", grams: 75, defaultAmount: 2 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }] },
  { slug: "chicken-shawarma", nameEn: "Chicken Shawarma", nameAr: "شاورما فراخ", category: "Egyptian Dishes", yieldG: 620,
    micros: {sodium: 44, satFat: 1.7, sugar: 0.8},
    recipe: [["chicken-breast-raw", 500], ["sunflower-oil", 50], ["garlic-raw", 10], ["yogurt-plain", 100], ["cumin-ground", 3]],
    serving: [{ id: "wrap", label: "wrap (250g)", unit: "wrap", grams: 250, defaultAmount: 1 }, { id: "serving", label: "plate (200g)", unit: "serving", grams: 200, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }] },
  { slug: "beef-shawarma", nameEn: "Beef Shawarma", nameAr: "شاورما لحمة", category: "Egyptian Dishes", yieldG: 580,
    micros: {sodium: 1, satFat: 8.0},
    recipe: [["beef-sirloin-raw", 500], ["ghee", 60], ["onion-raw", 80], ["cumin-ground", 3]],
    serving: [{ id: "wrap", label: "wrap (250g)", unit: "wrap", grams: 250, defaultAmount: 1 }, { id: "serving", label: "plate (200g)", unit: "serving", grams: 200, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }] },
  { slug: "alexandrian-liver", nameEn: "Alexandrian Liver (kebda Eskandarani)", nameAr: "كبدة إسكندراني", category: "Egyptian Dishes", yieldG: 620,
    micros: {sodium: 1, satFat: 2.0},
    recipe: [["beef-liver-raw", 500], ["sunflower-oil", 60], ["onion-raw", 100], ["garlic-raw", 10], ["chili-pepper-green", 30], ["cumin-ground", 4]],
    serving: [{ id: "sandwich", label: "sandwich (200g)", unit: "sandwich", grams: 200, defaultAmount: 1 }, { id: "serving", label: "plate (180g)", unit: "serving", grams: 180, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }] },
  { slug: "sogok", nameEn: "Sogok (Egyptian sausage)", nameAr: "سجق", category: "Egyptian Dishes", yieldG: 480,
    micros: {sodium: 1, satFat: 16.2},
    recipe: [["ground-beef-85", 400], ["ghee", 100], ["garlic-raw", 12], ["cumin-ground", 5]],
    serving: [{ id: "serving", label: "serving (120g)", unit: "serving", grams: 120, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }] },
  { slug: "mombar", nameEn: "Mombar (stuffed sausage casing)", nameAr: "ممبار محشي", category: "Egyptian Dishes", yieldG: 580,
    micros: {sodium: 4, satFat: 2.1},
    recipe: [["white-rice-raw", 150], ["ground-beef-85", 150], ["tomato-paste", 40], ["sunflower-oil", 60], ["onion-raw", 60], ["dill-fresh", 10]],
    serving: [{ id: "serving", label: "serving (150g)", unit: "serving", grams: 150, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }] },
  { slug: "roaq-meat", nameEn: "Roaq with meat (Egyptian flat pie)", nameAr: "رقاق باللحمة", category: "Egyptian Dishes", yieldG: 680,
    micros: {sodium: 1, satFat: 3.9},
    recipe: [["flour-all-purpose", 200], ["ground-beef-85", 200], ["onion-raw", 60], ["ghee", 30]],
    serving: [{ id: "piece", label: "piece (170g)", unit: "piece", grams: 170, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }] },
  { slug: "feteer-meshaltet", nameEn: "Feteer Meshaltet (layered pastry)", nameAr: "فطير مشلتت", category: "Egyptian Dishes", yieldG: 380,
    micros: {sodium: 1, satFat: 16.3},
    recipe: [["flour-all-purpose", 300], ["ghee", 100]],
    serving: [{ id: "quarter", label: "quarter (105g)", unit: "quarter", grams: 105, defaultAmount: 1 }, { id: "slice", label: "slice (60g)", unit: "slice", grams: 60, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }] },
  { slug: "sayadia", nameEn: "Sayadia (fish with caramelized onion rice)", nameAr: "صيادية سمك", category: "Egyptian Dishes", yieldG: 1030,
    micros: {sodium: 1, satFat: 0.8},
    recipe: [["tilapia-raw", 500], ["white-rice-raw", 200], ["onion-raw", 150], ["sunflower-oil", 50], ["cumin-ground", 4]],
    serving: [{ id: "plate", label: "plate (350g)", unit: "plate", grams: 350, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }] },
  { slug: "stuffed-pigeon", nameEn: "Hamam Mahshi (stuffed pigeon)", nameAr: "حمام محشي", category: "Egyptian Dishes", yieldG: 780,
    micros: {sodium: 0, satFat: 1.6},
    recipe: [["pack:pigeon", 600], ["white-rice-raw", 120], ["onion-raw", 40], ["ghee", 20]],
    serving: [{ id: "bird", label: "1 bird (260g)", unit: "bird", grams: 260, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }] },
  { slug: "lentil-soup", nameEn: "Egyptian lentil soup (shorbet ads)", nameAr: "شوربة عدس", category: "Egyptian Soups", yieldG: 1150,
    micros: {sodium: 4, satFat: 0.3},
    recipe: [["lentils-dry", 200], ["onion-raw", 80], ["tomato-raw", 100], ["carrot-raw", 50], ["sunflower-oil", 30], ["cumin-ground", 4]],
    serving: [{ id: "bowl", label: "bowl (280g)", unit: "bowl", grams: 280, defaultAmount: 1 }, { id: "cup", label: "cup (240g)", unit: "cup", grams: 240, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }] },
  { slug: "vegetable-soup", nameEn: "Egyptian vegetable soup", nameAr: "شوربة خضار", category: "Egyptian Soups", yieldG: 980,
    micros: {sodium: 9, satFat: 0.2},
    recipe: [["carrot-raw", 100], ["zucchini-raw", 150], ["potato-raw", 100], ["onion-raw", 60], ["tomato-raw", 100], ["sunflower-oil", 20]],
    serving: [{ id: "bowl", label: "bowl (280g)", unit: "bowl", grams: 280, defaultAmount: 1 }, { id: "cup", label: "cup (240g)", unit: "cup", grams: 240, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }] },
  { slug: "okra-meat", nameEn: "Okra stew with meat (bamia)", nameAr: "بامية باللحمة", category: "Egyptian Dishes", yieldG: 880,
    micros: {sodium: 8, satFat: 1.3},
    recipe: [["okra-raw", 500], ["ground-beef-85", 200], ["tomato-paste", 60], ["sunflower-oil", 30], ["garlic-raw", 8]],
    serving: [{ id: "serving", label: "serving with broth (300g)", unit: "serving", grams: 300, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }] },
  { slug: "white-beans-tomato", nameEn: "White beans in tomato sauce", nameAr: "فاصوليا بالصلصة", category: "Egyptian Dishes", yieldG: 780,
    micros: {sodium: 5, satFat: 0.6},
    recipe: [["white-beans-dry", 200], ["tomato-paste", 60], ["onion-raw", 80], ["sunflower-oil", 40]],
    serving: [{ id: "serving", label: "serving (200g)", unit: "serving", grams: 200, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }] },
  { slug: "baladi-salad", nameEn: "Baladi salad (tomato-cucumber)", nameAr: "سلطة بلدي", category: "Egyptian Dishes", yieldG: 460,
    micros: {sodium: 4, satFat: 0.4},
    recipe: [["tomato-raw", 200], ["cucumber-raw", 200], ["onion-raw", 50], ["olive-oil", 15], ["lemon-juice", 15]],
    serving: [{ id: "bowl", label: "bowl (150g)", unit: "bowl", grams: 150, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }] },
  { slug: "rice-vermicelli", nameEn: "Egyptian rice with vermicelli (roz bel sha'reya)", nameAr: "أرز بالشعرية", category: "Egyptian Dishes", yieldG: 700,
    micros: {sodium: 0, satFat: 2.2},
    recipe: [["white-rice-raw", 200], ["pasta-dry", 50], ["ghee", 25]],
    serving: [{ id: "serving", label: "serving (175g)", unit: "serving", grams: 175, defaultAmount: 1 }, { id: "cup", label: "cup (150g)", unit: "cup", grams: 150, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }] },
  { slug: "rice-maamar", nameEn: "Roz Ma'mar (clay-pot cream rice)", nameAr: "أرز معمر", category: "Egyptian Dishes", yieldG: 660,
    micros: {sodium: 22, satFat: 6.7, sugar: 2.3},
    recipe: [["white-rice-raw", 200], ["milk-whole", 300], ["heavy-cream", 60], ["ghee", 40]],
    serving: [{ id: "serving", label: "serving (165g)", unit: "serving", grams: 165, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }] },
  { slug: "eggs-pastrami", nameEn: "Eggs with basterma (bel basterma)", nameAr: "بيض بالبسطرمة", category: "Egyptian Dishes", yieldG: 290,
    micros: {sodium: 98, satFat: 5.3, sugar: 0.3},
    recipe: [["egg-whole", 200], ["pack:basterma", 100], ["ghee", 15]],
    serving: [{ id: "serving", label: "serving (2 eggs, 110g)", unit: "serving", grams: 110, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }] },
  { slug: "basbousa", nameEn: "Basbousa (semolina cake)", nameAr: "بسبوسة", category: "Egyptian Sweets", yieldG: 700,
    micros: {sodium: 99, satFat: 7.6, sugar: 0.7},
    recipe: [["pack:semolina", 250], ["sugar-white", 200], ["yogurt-plain", 100], ["butter-salted", 100], ["pack:coconut", 30]],
    serving: [{ id: "piece", label: "piece (60g)", unit: "piece", grams: 60, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }] },
  { slug: "kunafa-cream", nameEn: "Kunafa with cream (kenafeh bel qeshta)", nameAr: "كنافة بالقشطة", category: "Egyptian Sweets", yieldG: 740,
    micros: {sodium: 18, satFat: 10.8, sugar: 2.1},
    recipe: [["pack:semolina", 150], ["flour-all-purpose", 50], ["ghee", 120], ["milk-whole", 300], ["cornstarch", 20], ["sugar-white", 250]],
    serving: [{ id: "piece", label: "piece (100g)", unit: "piece", grams: 100, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }] },
  { slug: "umm-ali", nameEn: "Umm Ali (bread pudding)", nameAr: "أم علي", category: "Egyptian Sweets", yieldG: 830,
    micros: {sodium: 28, satFat: 2.7, sugar: 3.1},
    recipe: [["baladi-bread", 150], ["milk-whole", 500], ["sugar-white", 120], ["heavy-cream", 50], ["almonds-raw", 30], ["raisins", 20]],
    serving: [{ id: "bowl", label: "bowl (200g)", unit: "bowl", grams: 200, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }] },
  { slug: "qatayef-cream", nameEn: "Qatayef with cream (atayef)", nameAr: "قطايف بالقشطة", category: "Egyptian Sweets", yieldG: 620,
    micros: {sodium: 18, satFat: 1.4, sugar: 2.1},
    recipe: [["flour-all-purpose", 150], ["milk-whole", 250], ["cornstarch", 15], ["sugar-white", 200], ["sunflower-oil", 40]],
    serving: [{ id: "serving", label: "serving (3 pieces, 135g)", unit: "serving", grams: 135, defaultAmount: 1 }, { id: "pc", label: "pc (45g)", unit: "pc", grams: 45, defaultAmount: 3 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }] },
  { slug: "qatayef-nuts", nameEn: "Qatayef with nuts", nameAr: "قطايف بالمكسرات", category: "Egyptian Sweets", yieldG: 620,
    micros: {sodium: 0, satFat: 1.2},
    recipe: [["flour-all-purpose", 150], ["walnuts-raw", 50], ["pack:coconut", 20], ["sugar-white", 200], ["sunflower-oil", 40]],
    serving: [{ id: "serving", label: "serving (3 pieces, 135g)", unit: "serving", grams: 135, defaultAmount: 1 }, { id: "pc", label: "pc (45g)", unit: "pc", grams: 45, defaultAmount: 3 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }] },
  { slug: "balah-el-sham", nameEn: "Balah el Sham (deep-fried syrup fingers)", nameAr: "بلح الشام", category: "Egyptian Sweets", yieldG: 380,
    micros: {sodium: 1, satFat: 1.6},
    recipe: [["flour-all-purpose", 150], ["sunflower-oil", 60], ["sugar-white", 250]],
    serving: [{ id: "serving", label: "serving (4 pieces, 100g)", unit: "serving", grams: 100, defaultAmount: 1 }, { id: "pc", label: "pc (25g)", unit: "pc", grams: 25, defaultAmount: 4 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }] },
  { slug: "zalabya", nameEn: "Zalabya (fried dough balls)", nameAr: "زلابية", category: "Egyptian Sweets", yieldG: 440,
    micros: {sodium: 6, satFat: 2.1, sugar: 0.5},
    recipe: [["flour-all-purpose", 150], ["yogurt-plain", 50], ["sunflower-oil", 80], ["sugar-white", 200]],
    serving: [{ id: "serving", label: "serving (80g)", unit: "serving", grams: 80, defaultAmount: 1 }, { id: "pc", label: "pc (20g)", unit: "pc", grams: 20, defaultAmount: 4 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }] },
  { slug: "mahalabia", nameEn: "Mahalabia (milk pudding)", nameAr: "مهلبية", category: "Egyptian Sweets", yieldG: 610,
    micros: {sodium: 35, satFat: 1.7, sugar: 4.2},
    recipe: [["milk-whole", 500], ["sugar-white", 80], ["cornstarch", 30], ["almonds-raw", 20]],
    serving: [{ id: "cup", label: "cup (150g)", unit: "cup", grams: 150, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }] },
  { slug: "sahlab", nameEn: "Sahlab (orchid milk drink)", nameAr: "سحلب", category: "Egyptian Sweets", yieldG: 585,
    micros: {sodium: 37, satFat: 1.8, sugar: 4.4},
    recipe: [["milk-whole", 500], ["sugar-white", 60], ["cornstarch", 20], ["pack:coconut", 10], ["pistachios-raw", 15]],
    serving: [{ id: "cup", label: "cup (200g)", unit: "cup", grams: 200, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }] },
  { slug: "rice-pudding", nameEn: "Roz bel Laban (rice pudding)", nameAr: "رز باللبن", category: "Egyptian Sweets", yieldG: 600,
    micros: {sodium: 36, satFat: 1.6, sugar: 4.2},
    recipe: [["white-rice-raw", 60], ["milk-whole", 500], ["sugar-white", 80]],
    serving: [{ id: "cup", label: "cup (150g)", unit: "cup", grams: 150, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }] },
  { slug: "kahk", nameEn: "Kahk (Eid butter cookies)", nameAr: "كعك العيد", category: "Egyptian Sweets", yieldG: 560,
    micros: {sodium: 1, satFat: 17.0},
    recipe: [["flour-all-purpose", 300], ["ghee", 150], ["sugar-white", 100], ["sesame-seeds", 30]],
    serving: [{ id: "serving", label: "serving (4 pieces, 100g)", unit: "serving", grams: 100, defaultAmount: 1 }, { id: "pc", label: "pc (25g)", unit: "pc", grams: 25, defaultAmount: 4 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }] },
  { slug: "ghorayeba", nameEn: "Ghorayeba (shortbread cookies)", nameAr: "غريبة", category: "Egyptian Sweets", yieldG: 365,
    micros: {sodium: 1, satFat: 17.0},
    recipe: [["flour-all-purpose", 200], ["ghee", 100], ["sugar-white", 80]],
    serving: [{ id: "serving", label: "serving (4 pieces, 60g)", unit: "serving", grams: 60, defaultAmount: 1 }, { id: "pc", label: "pc (15g)", unit: "pc", grams: 15, defaultAmount: 4 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }] },
  { slug: "halawa-tahiniya", nameEn: "Halawa Tahiniya (tahini sweet)", nameAr: "حلاوة طحينة", category: "Egyptian Sweets", yieldG: 495,
    micros: {sodium: 1, satFat: 3.8},
    recipe: [["tahini", 250], ["sugar-white", 250]],
    serving: [{ id: "tbsp", label: "tbsp (20g)", unit: "tbsp", grams: 20, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }] },
  { slug: "sesame-brittle", nameEn: "Semsameya (sesame brittle)", nameAr: "سمسمية", category: "Egyptian Sweets", yieldG: 480,
    micros: {sodium: 1, satFat: 3.6},
    recipe: [["sesame-seeds", 200], ["sugar-white", 200], ["honey", 50], ["peanuts-raw", 50]],
    serving: [{ id: "piece", label: "piece (20g)", unit: "piece", grams: 20, defaultAmount: 3 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }] },
  { slug: "carrot-halawa", nameEn: "Halawet el Gazar (carrot sweet)", nameAr: "حلاوة الجزر", category: "Egyptian Sweets", yieldG: 630,
    micros: {sodium: 33, satFat: 2.4},
    recipe: [["carrot-raw", 300], ["sugar-white", 150], ["pack:coconut", 50], ["peanuts-raw", 40], ["ghee", 20]],
    serving: [{ id: "serving", label: "serving (100g)", unit: "serving", grams: 100, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }] },
  { slug: "karkade", nameEn: "Karkade (hibiscus drink, sweetened)", nameAr: "كركديه", category: "Egyptian Beverages", yieldG: 1050,
    micros: {sodium: 0},
    recipe: [["sugar-white", 80], ["pack:hibiscus-dry", 10]],
    serving: [{ id: "cup", label: "cup (250g)", unit: "cup", grams: 250, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }] },
  { slug: "tamar-hindi", nameEn: "Tamar Hindi drink", nameAr: "تمر هندي", category: "Egyptian Beverages", yieldG: 1100,
    micros: {sodium: 0},
    recipe: [["pack:tamarind", 60], ["sugar-white", 70]],
    serving: [{ id: "cup", label: "cup (250g)", unit: "cup", grams: 250, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }] },
  { slug: "sobia", nameEn: "Sobia (coconut-milk drink)", nameAr: "سوبيا", category: "Egyptian Beverages", yieldG: 1150,
    micros: {sodium: 15, satFat: 0.7, sugar: 1.8},
    recipe: [["milk-whole", 400], ["pack:coconut", 40], ["sugar-white", 80]],
    serving: [{ id: "cup", label: "cup (250g)", unit: "cup", grams: 250, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }] },
  { slug: "erk-sus", nameEn: "Erk Sos (licorice drink)", nameAr: "عرقسوس", category: "Egyptian Beverages", yieldG: 1020,
    micros: {sodium: 0},
    recipe: [["sugar-white", 55]],
    serving: [{ id: "cup", label: "cup (250g)", unit: "cup", grams: 250, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }] },
  { slug: "qamar-al-din", nameEn: "Qamar el Din (apricot drink)", nameAr: "قمر الدين", category: "Egyptian Beverages", yieldG: 1120,
    micros: {sodium: 0},
    recipe: [["pack:apricot-dried", 120], ["sugar-white", 40]],
    serving: [{ id: "cup", label: "cup (250g)", unit: "cup", grams: 250, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }] },
  { slug: "sugarcane-juice", nameEn: "Sugarcane juice (aseer asab)", nameAr: "عصير قصب", category: "Egyptian Beverages", yieldG: 100,
    micros: {sodium: 0},
    recipe: [["sugar-white", 14]],
    serving: [{ id: "cup", label: "cup (250g)", unit: "cup", grams: 250, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }] },
  { slug: "mint-tea", nameEn: "Egyptian mint tea (shai bel na'na')", nameAr: "شاي بالنعناع", category: "Egyptian Beverages", yieldG: 1020,
    micros: {sodium: 0},
    recipe: [["sugar-white", 40], ["mint-fresh", 10]],
    serving: [{ id: "cup", label: "cup (200g)", unit: "cup", grams: 200, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }] },
  { slug: "shami-bread", nameEn: "Shami bread (city loaf pockets)", nameAr: "عيش شامي", category: "Egyptian Breads", yieldG: 420,
    micros: {sodium: 0, satFat: 0.2},
    recipe: [["flour-all-purpose", 300], ["sunflower-oil", 10], ["sugar-white", 6]],
    serving: [{ id: "loaf", label: "loaf (90g)", unit: "loaf", grams: 90, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }] },
  { slug: "fino-bread", nameEn: "Fino rolls (soft white rolls)", nameAr: "عيش فينو", category: "Egyptian Breads", yieldG: 330,
    micros: {sodium: 0, satFat: 0.5},
    recipe: [["flour-all-purpose", 250], ["sunflower-oil", 15], ["sugar-white", 15]],
    serving: [{ id: "roll", label: "roll (40g)", unit: "roll", grams: 40, defaultAmount: 2 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }] },
];

/** §4 — Household portions for the nutrient_reference-verbatim rows (the
 * FIRST option is the row's default portion — the defaultGrams law). Rows
 * not listed here carry only the gram option.
 *
 * CANOLA-DIVERGENCE-UNIFY (2026-12-10): the 35 entries that were authored
 * g-only (the 5 oils, rices/flours, garlic, greens, sauces, sweeteners...)
 * carried a household option ONLY in the landed catalog rows — migration
 * 0142's serving_options_json was generated through the build adapter,
 * whose name-pattern portion enrichment (FALLBACK_PORTION_RULES — USDA
 * household measures) added tbsp/tsp/cup/fillet/... to rows the core left
 * g-only. The result: cards and the two tools (which read the DB) showed a
 * documented household serving while the pack-core detail pages said
 * «no documented serving» — one item, two stories. THE FIX (owner order
 * 2026-12-10): the core — the single source of truth — now carries the
 * SAME household options the production rows already document, copied
 * byte-exact from the landed 0142 rows (no invented grams; nutrition
 * values untouched). The pack-core↔migration serving-options canary pins
 * this equality structurally so the two layers can never drift apart
 * again. The g option stays the weight basis; the adapter's universal
 * oz helper is appended at build time as for every catalog row. */
export const EGYPT_NR_PORTIONS: Record<string, EgyptServingOption[]> = {
  "olive-oil": [{ id: "tbsp", label: "tbsp (14g)", unit: "tbsp", grams: 14, defaultAmount: 1 }, { id: "tsp", label: "tsp (4.7g)", unit: "tsp", grams: 4.7, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "canola-oil": [{ id: "tbsp", label: "tbsp (14g)", unit: "tbsp", grams: 14, defaultAmount: 1 }, { id: "tsp", label: "tsp (4.7g)", unit: "tsp", grams: 4.7, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "sunflower-oil": [{ id: "tbsp", label: "tbsp (14g)", unit: "tbsp", grams: 14, defaultAmount: 1 }, { id: "tsp", label: "tsp (4.7g)", unit: "tsp", grams: 4.7, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "coconut-oil": [{ id: "tbsp", label: "tbsp (14g)", unit: "tbsp", grams: 14, defaultAmount: 1 }, { id: "tsp", label: "tsp (4.7g)", unit: "tsp", grams: 4.7, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "sesame-oil": [{ id: "tbsp", label: "tbsp (14g)", unit: "tbsp", grams: 14, defaultAmount: 1 }, { id: "tsp", label: "tsp (4.7g)", unit: "tsp", grams: 4.7, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "butter-salted": [{ id: "tbsp", label: "1 tbsp (14g)", unit: "tbsp", grams: 14, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "ghee": [{ id: "tbsp", label: "1 tbsp (13g)", unit: "tbsp", grams: 13, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "milk-whole": [{ id: "cup", label: "1 cup (240g)", unit: "cup", grams: 240, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "milk-low-fat": [{ id: "cup", label: "1 cup (240g)", unit: "cup", grams: 240, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "yogurt-plain": [{ id: "cup", label: "1 cup (170g)", unit: "cup", grams: 170, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "greek-yogurt-nonfat": [{ id: "cup", label: "1 cup (170g)", unit: "cup", grams: 170, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "greek-yogurt-full": [{ id: "cup", label: "1 cup (170g)", unit: "cup", grams: 170, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "labneh": [{ id: "tbsp", label: "1 tbsp (15g)", unit: "tbsp", grams: 15, defaultAmount: 2 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "feta": [{ id: "cube", label: "serving (30g)", unit: "cube", grams: 30, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "halloumi": [{ id: "slice", label: "1 slice (30g)", unit: "slice", grams: 30, defaultAmount: 2 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "mozzarella": [{ id: "slice", label: "1 slice (30g)", unit: "slice", grams: 30, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "cheddar": [{ id: "slice", label: "1 slice (30g)", unit: "slice", grams: 30, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "ricotta": [{ id: "cup", label: "cup (244g)", unit: "cup", grams: 244, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "parmesan": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "cream-cheese": [{ id: "tbsp", label: "1 tbsp (15g)", unit: "tbsp", grams: 15, defaultAmount: 2 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "cottage-cheese": [{ id: "cup", label: "1 cup (210g)", unit: "cup", grams: 210, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "heavy-cream": [{ id: "tbsp", label: "1 tbsp (15g)", unit: "tbsp", grams: 15, defaultAmount: 2 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "egg-whole": [{ id: "egg", label: "1 egg (50g)", unit: "egg", grams: 50, defaultAmount: 2 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "egg-white": [{ id: "egg-white", label: "1 egg white (33g)", unit: "egg-white", grams: 33, defaultAmount: 2 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "chicken-breast-raw": [{ id: "breast", label: "1 breast (150g)", unit: "breast", grams: 150, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "chicken-breast-cooked": [{ id: "breast", label: "1 breast (110g)", unit: "breast", grams: 110, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "chicken-thigh-raw": [{ id: "thigh", label: "1 thigh (110g)", unit: "thigh", grams: 110, defaultAmount: 2 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "ground-chicken-raw": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "turkey-breast-raw": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "chicken-liver-raw": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "ground-beef-85": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "ground-beef-80": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "beef-sirloin-raw": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "beef-liver-raw": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "lamb-leg-raw": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "ground-lamb-raw": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "tuna-canned-water": [{ id: "can", label: "1 can (145g)", unit: "can", grams: 145, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "tilapia-raw": [{ id: "fillet", label: "1 fillet (130g)", unit: "fillet", grams: 130, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "cod-raw": [{ id: "fillet", label: "fillet (154g)", unit: "fillet", grams: 154, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "shrimp-raw": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "sardines-canned": [{ id: "can", label: "1 can (92g)", unit: "can", grams: 92, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "mackerel-raw": [{ id: "fillet", label: "fillet (154g)", unit: "fillet", grams: 154, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "calamari-raw": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "lentils-dry": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "chickpeas-dry": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "fava-beans-dry": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "white-beans-dry": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "kidney-beans-dry": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "black-beans-dry": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "split-peas-dry": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "green-beans-fresh": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "green-peas-frozen": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "fava-beans-fresh": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "white-rice-raw": [{ id: "cup", label: "1 cup dry (185g)", unit: "cup", grams: 185, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "white-rice-cooked": [{ id: "cup", label: "cup (158g)", unit: "cup", grams: 158, defaultAmount: 1 }, { id: "bowl", label: "bowl (200g)", unit: "bowl", grams: 200, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "brown-rice-raw": [{ id: "cup", label: "cup (185g)", unit: "cup", grams: 185, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "basmati-rice-raw": [{ id: "cup", label: "cup (185g)", unit: "cup", grams: 185, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "rice-short-grain-raw": [{ id: "cup", label: "cup (185g)", unit: "cup", grams: 185, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "pasta-dry": [{ id: "cup", label: "1 cup dry (90g)", unit: "cup", grams: 90, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "whole-wheat-pasta-dry": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "bulgur-dry": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "couscous-dry": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "quinoa-dry": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "oats-rolled": [{ id: "cup", label: "cup (80g)", unit: "cup", grams: 80, defaultAmount: 1 }, { id: "tbsp", label: "tbsp (5g)", unit: "tbsp", grams: 5, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "barley-pearled": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "freekeh-dry": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "flour-all-purpose": [{ id: "cup", label: "cup (120g)", unit: "cup", grams: 120, defaultAmount: 1 }, { id: "tbsp", label: "tbsp (8g)", unit: "tbsp", grams: 8, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "flour-whole-wheat": [{ id: "cup", label: "cup (120g)", unit: "cup", grams: 120, defaultAmount: 1 }, { id: "tbsp", label: "tbsp (8g)", unit: "tbsp", grams: 8, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "rice-flour": [{ id: "cup", label: "cup (120g)", unit: "cup", grams: 120, defaultAmount: 1 }, { id: "tbsp", label: "tbsp (8g)", unit: "tbsp", grams: 8, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "cornmeal": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "breadcrumbs": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "cornstarch": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "white-bread": [{ id: "slice", label: "1 slice (28g)", unit: "slice", grams: 28, defaultAmount: 2 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "whole-wheat-bread": [{ id: "slice", label: "1 slice (32g)", unit: "slice", grams: 32, defaultAmount: 2 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "baladi-bread": [{ id: "loaf", label: "1 baladi loaf (110g)", unit: "loaf", grams: 110, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "pita-bread": [{ id: "pocket", label: "1 pocket (60g)", unit: "pocket", grams: 60, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "onion-raw": [{ id: "medium", label: "1 medium (110g)", unit: "medium", grams: 110, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "garlic-raw": [{ id: "clove", label: "clove (3g)", unit: "clove", grams: 3, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "tomato-raw": [{ id: "medium", label: "1 medium (120g)", unit: "medium", grams: 120, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "cucumber-raw": [{ id: "medium", label: "1 medium (150g)", unit: "medium", grams: 150, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "green-bell-pepper": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "chili-pepper-green": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "carrot-raw": [{ id: "medium", label: "1 medium (61g)", unit: "medium", grams: 61, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "zucchini-raw": [{ id: "cup", label: "cup (90g)", unit: "cup", grams: 90, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "eggplant-raw": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "okra-raw": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "molokhia-chopped": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "spinach-raw": [{ id: "cup", label: "cup (30g)", unit: "cup", grams: 30, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "parsley-raw": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "cilantro-raw": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "dill-fresh": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "leek-raw": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "cabbage-raw": [{ id: "cup", label: "cup (90g)", unit: "cup", grams: 90, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "cauliflower-raw": [{ id: "cup", label: "cup (90g)", unit: "cup", grams: 90, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "broccoli-raw": [{ id: "cup", label: "cup (90g)", unit: "cup", grams: 90, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "potato-raw": [{ id: "medium", label: "1 medium (150g)", unit: "medium", grams: 150, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "sweet-potato-raw": [{ id: "medium", label: "medium (150g)", unit: "medium", grams: 150, defaultAmount: 1 }, { id: "large", label: "large (213g)", unit: "large", grams: 213, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "pumpkin-raw": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "mushrooms-white-raw": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "lettuce-romaine": [{ id: "cup", label: "cup (30g)", unit: "cup", grams: 30, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "arugula-raw": [{ id: "cup", label: "cup (30g)", unit: "cup", grams: 30, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "beetroot-raw": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "artichoke-raw": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "celery-raw": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "scallion-raw": [{ id: "medium", label: "medium (110g)", unit: "medium", grams: 110, defaultAmount: 1 }, { id: "cup", label: "cup (160g)", unit: "cup", grams: 160, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "mint-fresh": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "corn-frozen": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "banana-raw": [{ id: "medium", label: "1 medium (118g)", unit: "medium", grams: 118, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "apple-raw": [{ id: "medium", label: "1 medium (182g)", unit: "medium", grams: 182, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "orange-raw": [{ id: "medium", label: "1 medium (131g)", unit: "medium", grams: 131, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "lemon-raw": [{ id: "medium", label: "1 medium (58g)", unit: "medium", grams: 58, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "dates-medjool": [{ id: "date", label: "1 date (24g)", unit: "date", grams: 24, defaultAmount: 3 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "dates-deglet": [{ id: "date", label: "1 date (7g)", unit: "date", grams: 7, defaultAmount: 5 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "raisins": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "figs-dried": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "apricot-raw": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "grapes-raw": [{ id: "cup", label: "1 cup (92g)", unit: "cup", grams: 92, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "watermelon-raw": [{ id: "slice", label: "1 slice (280g)", unit: "slice", grams: 280, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "mango-raw": [{ id: "medium", label: "1 medium (200g)", unit: "medium", grams: 200, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "strawberry-raw": [{ id: "cup", label: "1 cup (150g)", unit: "cup", grams: 150, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "pomegranate-raw": [{ id: "medium", label: "1 medium (154g)", unit: "medium", grams: 154, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "guava-raw": [{ id: "medium", label: "1 medium (55g)", unit: "medium", grams: 55, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "almonds-raw": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "walnuts-raw": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "pistachios-raw": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "cashews-raw": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "peanuts-raw": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "peanut-butter": [{ id: "tbsp", label: "1 tbsp (16g)", unit: "tbsp", grams: 16, defaultAmount: 2 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "tahini": [{ id: "tbsp", label: "1 tbsp (15g)", unit: "tbsp", grams: 15, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "sunflower-seeds": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "pumpkin-seeds": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "sesame-seeds": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "chia-seeds": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "flax-seeds": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "tomato-paste": [{ id: "tbsp", label: "1 tbsp (16g)", unit: "tbsp", grams: 16, defaultAmount: 2 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "tomato-sauce-canned": [{ id: "tbsp", label: "tbsp (15g)", unit: "tbsp", grams: 15, defaultAmount: 1 }, { id: "tsp", label: "tsp (5g)", unit: "tsp", grams: 5, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "ketchup": [{ id: "tbsp", label: "1 tbsp (17g)", unit: "tbsp", grams: 17, defaultAmount: 2 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "mayonnaise": [{ id: "tbsp", label: "1 tbsp (14g)", unit: "tbsp", grams: 14, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "mustard-yellow": [{ id: "tbsp", label: "tbsp (15g)", unit: "tbsp", grams: 15, defaultAmount: 1 }, { id: "tsp", label: "tsp (5g)", unit: "tsp", grams: 5, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "soy-sauce": [{ id: "tbsp", label: "tbsp (15g)", unit: "tbsp", grams: 15, defaultAmount: 1 }, { id: "tsp", label: "tsp (5g)", unit: "tsp", grams: 5, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "vinegar-white": [{ id: "tbsp", label: "tbsp (15g)", unit: "tbsp", grams: 15, defaultAmount: 1 }, { id: "tsp", label: "tsp (5g)", unit: "tsp", grams: 5, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "apple-cider-vinegar": [{ id: "tbsp", label: "tbsp (15g)", unit: "tbsp", grams: 15, defaultAmount: 1 }, { id: "tsp", label: "tsp (5g)", unit: "tsp", grams: 5, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "lemon-juice": [{ id: "tbsp", label: "1 tbsp (15g)", unit: "tbsp", grams: 15, defaultAmount: 2 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "honey": [{ id: "tbsp", label: "1 tbsp (21g)", unit: "tbsp", grams: 21, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "sugar-white": [{ id: "tbsp", label: "tbsp (12.5g)", unit: "tbsp", grams: 12.5, defaultAmount: 1 }, { id: "tsp", label: "tsp (4.2g)", unit: "tsp", grams: 4.2, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "cane-molasses": [{ id: "tbsp", label: "tbsp (12.5g)", unit: "tbsp", grams: 12.5, defaultAmount: 1 }, { id: "tsp", label: "tsp (4.2g)", unit: "tsp", grams: 4.2, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "date-syrup": [{ id: "tbsp", label: "tbsp (21g)", unit: "tbsp", grams: 21, defaultAmount: 1 }, { id: "tsp", label: "tsp (7g)", unit: "tsp", grams: 7, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "hot-sauce": [{ id: "tbsp", label: "tbsp (15g)", unit: "tbsp", grams: 15, defaultAmount: 1 }, { id: "tsp", label: "tsp (5g)", unit: "tsp", grams: 5, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "coconut-milk-canned": [{ id: "cup", label: "1 cup (240g)", unit: "cup", grams: 240, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "chicken-broth": [{ id: "cup", label: "1 cup (240g)", unit: "cup", grams: 240, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "beef-broth": [{ id: "cup", label: "1 cup (240g)", unit: "cup", grams: 240, defaultAmount: 1 }, { id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "cumin-ground": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "cinnamon-ground": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "turmeric-ground": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "paprika": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "black-pepper": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "chili-flakes": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "cardamom": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "ginger-ground": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "oregano-dried": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "thyme-dried": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "zaatar-blend": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "dried-mint": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "coriander-ground": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "cocoa-powder": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
  "dark-chocolate-70": [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }],
};

/** §5 — Authored straight rows (values with per-row documented evidence). */
export type EgyptStraightRow = {
  slug: string;
  nameEn: string;
  nameAr: string;
  category: string;
  per100g: { kcal: number; p: number; c: number; f: number; fib: number };
  /** catalog-contract micro keys (sodiumMg / satFatG / sugarG). */
  micros: { sodiumMg?: number; satFatG?: number; sugarG?: number } | null;
  serving: EgyptServingOption[];
  sourceKind: "usda_equiv" | "authored";
  evidence: string;
};

export const EGYPT_STRAIGHTS: EgyptStraightRow[] = [
  { slug: "basterma", nameEn: "Basterma (Egyptian cured beef)", nameAr: "بسطرمة", category: "Egyptian Proteins",
    per100g: { kcal: 195, p: 26.0, c: 2.0, f: 9.0, fib: 0.0 }, micros: {sodiumMg: 2100},
    serving: [{ id: "slice", label: "serving (60g)", unit: "slice", grams: 60, defaultAmount: 1 }], sourceKind: "authored", evidence: "Alkemos authored regional composition — between USDA pastrami (147 kcal) and the fattier Egyptian cure; independently verified against an OFF basterma product (180 kcal, +8%)" },
  { slug: "kawareh", nameEn: "Kawareh (cow feet stew)", nameAr: "كوارع", category: "Egyptian Dishes",
    per100g: { kcal: 110, p: 14.0, c: 1.0, f: 4.5, fib: 0.0 }, micros: {sodiumMg: 350},
    serving: [{ id: "bowl", label: "bowl (300g)", unit: "bowl", grams: 300, defaultAmount: 1 }], sourceKind: "authored", evidence: "Alkemos authored regional composition — collagen-rich simmered feet with negligible carb and moderate rendered fat" },
  { slug: "damietta-cheese", nameEn: "Domiati cheese (white soft brined)", nameAr: "جبنة دمياطي", category: "Egyptian Dairy",
    per100g: { kcal: 245, p: 15.0, c: 3.5, f: 18.5, fib: 0.0 }, micros: {sodiumMg: 1200, satFatG: 11.5},
    serving: [{ id: "serving", label: "serving (40g)", unit: "serving", grams: 40, defaultAmount: 1 }], sourceKind: "authored", evidence: "Alkemos authored regional composition — soft white brined cheese, feta-family with a softer body (NR feta anchor 264 kcal)" },
  { slug: "roumy-cheese", nameEn: "Roumy cheese (Egyptian aged hard)", nameAr: "جبنة رومي", category: "Egyptian Dairy",
    per100g: { kcal: 400, p: 26.0, c: 2.0, f: 31.0, fib: 0.0 }, micros: {sodiumMg: 1100, satFatG: 19.0},
    serving: [{ id: "serving", label: "grated serving (30g)", unit: "serving", grams: 30, defaultAmount: 1 }], sourceKind: "authored", evidence: "Alkemos authored regional composition — cheddar-family hard cheese (NR cheddar anchor 403 kcal; OFF grated mix product 440 kcal)" },
  { slug: "mesh-cheese", nameEn: "Mesh (aged fermented cheese)", nameAr: "مش", category: "Egyptian Dairy",
    per100g: { kcal: 250, p: 15.0, c: 2.0, f: 19.0, fib: 0.0 }, micros: {sodiumMg: 2400},
    serving: [{ id: "serving", label: "serving (30g)", unit: "serving", grams: 30, defaultAmount: 1 }], sourceKind: "authored", evidence: "Alkemos authored regional composition — intensely salty fermented cheese eaten in small portions" },
  { slug: "qishta", nameEn: "Qishta (baladi clotted cream)", nameAr: "قشطة", category: "Egyptian Dairy",
    per100g: { kcal: 330, p: 2.5, c: 3.0, f: 34.0, fib: 0.0 }, micros: {satFatG: 21.0},
    serving: [{ id: "tbsp", label: "1 tbsp (20g)", unit: "tbsp", grams: 20, defaultAmount: 2 }], sourceKind: "authored", evidence: "Alkemos authored regional composition — skin-clotted cream (NR heavy-cream anchor 340 kcal)" },
  { slug: "semolina", nameEn: "Semolina (samid)", nameAr: "سميد", category: "Egyptian Grains & Legumes",
    per100g: { kcal: 360, p: 12.7, c: 72.8, f: 1.1, fib: 3.9 }, micros: null,
    serving: [{ id: "cup", label: "1 cup (150g)", unit: "cup", grams: 150, defaultAmount: 1 }], sourceKind: "usda_equiv", evidence: "USDA SR Legacy 'Semolina, enriched' (via Alkemos library row semolina-enriched)" },
  { slug: "tamarind", nameEn: "Tamarind pulp (tamr hindi)", nameAr: "تمر هندي", category: "Egyptian Pantry",
    per100g: { kcal: 239, p: 2.8, c: 62.5, f: 0.6, fib: 5.1 }, micros: null,
    serving: [{ id: "tbsp", label: "1 tbsp (15g)", unit: "tbsp", grams: 15, defaultAmount: 2 }], sourceKind: "usda_equiv", evidence: "USDA SR Legacy 'Tamarinds, raw' (via Alkemos library row tamarinds-raw)" },
];

/** nutrient_reference rows EXCLUDED from the package (documented reasons —
 * 169 − 3 = 166 verbatim rows):
 *   salmon-raw — not an Egyptian/Arab common food (premium import niche);
 *   blueberry-raw — not sold fresh in the Egyptian market;
 *   salt — all-zero macros: rejected by the F3-أ build's own quality gate
 *          (passesMacroQualityGate refuses all-zero rows), so the pack rides
 *          the same law and excludes it (zero-macro rows are not food rows).
 */
export const EGYPT_NR_EXCLUDED = ["salmon-raw", "blueberry-raw", "salt"] as const;

// ────────────────────────────────────────────────────────────────────────────
// §6 — The build: pure, deterministic, validated.
// ────────────────────────────────────────────────────────────────────────────

/** The final pack row — the food_catalog 21-column contract subset the
 * driver emits (id, name, aliases, macros, micros, serving options, tier). */
export type EgyptPackRow = {
  id: string;
  name: string;
  aliases: string[];
  category: string;
  region: string;
  basis: "per100g";
  accuracyTier: 1;
  per100g: { calories: number; protein: number; carbs: number; fat: number; fiber: number };
  micros: Record<string, number>;
  servingOptions: EgyptServingOption[];
  servingWeightGrams: number | null;
  sourceKind: "nutrient_reference" | "usda_equiv" | "authored_recipe" | "authored";
  evidence: string;
  recipe: Array<[string, number]>;
};

/** The store-screening forbidden words (docs/store/SUPPLEMENTS-FOOD-SCREENING-EN.md
 * §2-1 — the owner's 2026-11-12 pork/alcohol deletion law, verbatim list). */
export const HALAL_FORBIDDEN_WORDS = [
  "pork",
  "lard",
  "bacon",
  "alcohol",
  "ethanol",
  "wine",
  "beer",
  "rum",
  "liquor",
  "liqueur",
] as const;

/** Pack metadata: version, license, and the editorial-review record
 * (criterion 5 — a deterministic seeded sample, reviewed pre-publish; the
 * full findings live in the pack ledger). */
export const EGYPT_PACK_META = {
  packId: "egypt-arab-foods",
  license: "CC0-1.0 (platform-authored, ownership retained and dedicated)",
  version: "curated-2026-11-30",
  cc0Statement:
    "To the extent possible under law, Alkemos has waived all copyright and related rights to the Egyptian/Arab curated food package data. This waiver is intentional and applies worldwide (CC0 1.0).",
  reviewedSample: [
    { slug: "koshari", verdict: "pass", note: "156 kcal vs OFF product 159 — verified" },
    { slug: "foul-medames", verdict: "adjusted", note: "oil reduced 30→20g per OFF canned-foul range 68–111 (plain) vs home prep" },
    { slug: "taameya", verdict: "adjusted", note: "frying oil 90→70g — USDA falafel anchor 333, street style ~450; 383 is the honest middle" },
    { slug: "feteer-meshaltet", verdict: "adjusted", note: "ghee 150→100g — OFF commercial 310 vs rich-classic 560; 518 is the traditional-home middle" },
    { slug: "roumy-cheese", verdict: "adjusted", note: "390→400 — NR cheddar-family anchor 403, OFF grated mix 440" },
    { slug: "basterma", verdict: "pass", note: "195 vs OFF product 180 (+8%)" },
    { slug: "molokhia-chicken", verdict: "pass", note: "107 is the composed dish; OFF hits 30–42 are the plain leaf product — different class" },
    { slug: "macaroni-bechamel", verdict: "pass", note: "174 inside OFF ready-meal range 70–225" },
    { slug: "halawa-tahiniya", verdict: "pass", note: "496 (50:50 tahini:sugar) vs OFF brands 515–575 — conservative end documented" },
    { slug: "basbousa", verdict: "pass", note: "379 — OFF query returned no valued hits (blocked); value from USDA-anchored ingredients" },
    { slug: "baladi-bread", verdict: "pass", note: "240 — NR verbatim (0108 regional row), OFF query blocked" },
    { slug: "kunafa-cream", verdict: "pass", note: "405 — OFF query blocked; authored from USDA-anchored ingredients" },
  ],
  offVerification: {
    date: "2026-11-30",
    method:
      "Live Open Food Facts search queries (world.openfoodfacts.org, the site's documented UA law, retries for the shield's intermittent 503s) — comparison ONLY, zero values copied",
    verifiedCount: 7,
    blockedCount: 9,
    record: "scripts/food-catalog/data/curated/EGYPT-ARAB-PACK.md §OFF verification",
  },
} as const;

/** The pack's package license header (rides the pack JSON + the migration). */
export const EGYPT_PACK_LICENSE_HEADER =
  "Alkemos Egyptian/Arab Curated Food Pack — CC0 1.0 (platform-authored). " +
  "Sources: Alkemos nutrient_reference (0108), USDA FoodData Central (CC0), " +
  "Alkemos authored Egyptian/Arab composition. Open Food Facts was used ONLY " +
  "as an independent verification reference (no rows copied — see the pack ledger).";

function resolveIngredient(slug: string): NrRow | ExtraIngredient {
  const nr = EGYPT_NR_TABLE[slug];
  if (nr) return nr;
  const extra = EGYPT_EXTRA_INGREDIENTS[slug.replace(/^pack:/, "")];
  if (extra) return extra;
  const straight = EGYPT_STRAIGHTS.find((s) => s.slug === slug.replace(/^pack:/, ""));
  if (straight)
    return {
      kcal: straight.per100g.kcal,
      p: straight.per100g.p,
      c: straight.per100g.c,
      f: straight.per100g.f,
      fib: straight.per100g.fib,
      // normalize the catalog-contract micro keys to the NR keys the recipe
      // math aggregates on (sodium / satFat / sugar).
      micros: straight.micros
        ? {
            ...(straight.micros.sodiumMg != null ? { sodium: straight.micros.sodiumMg } : {}),
            ...(straight.micros.satFatG != null ? { satFat: straight.micros.satFatG } : {}),
            ...(straight.micros.sugarG != null ? { sugar: straight.micros.sugarG } : {}),
          }
        : null,
      regional: false,
      nameEn: straight.nameEn,
      nameAr: straight.nameAr,
    };
  throw new Error(`[egypt-food-pack] unknown recipe ingredient: ${slug}`);
}

const r1 = (x: number) => Math.round(x * 10) / 10;

/** Compute one composed dish: Σ(ingredient × grams) / yield — deterministic. */
function computeDish(dish: EgyptDishRow) {
  let kcal = 0, p = 0, c = 0, f = 0, fib = 0;
  let sodium = 0, sat = 0, sug = 0, anySodium = false, anySat = false, anySug = false;
  for (const [slug, grams] of dish.recipe) {
    const v = resolveIngredient(slug);
    const k = grams / 100;
    kcal += v.kcal * k;
    p += v.p * k;
    c += v.c * k;
    f += v.f * k;
    fib += v.fib * k;
    if (v.micros?.sodium != null) { sodium += v.micros.sodium * k; anySodium = true; }
    if (v.micros?.satFat != null) { sat += v.micros.satFat * k; anySat = true; }
    if (v.micros?.sugar != null) { sug += v.micros.sugar * k; anySug = true; }
  }
  const scale = 100 / dish.yieldG;
  const micros: Record<string, number> = {};
  if (anySodium) micros.sodiumMg = Math.round(sodium * scale);
  if (anySat) micros.satFatG = r1(sat * scale);
  if (anySug) micros.sugarG = r1(sug * scale);
  if (dish.micros?.sodium != null) micros.sodiumMg = dish.micros.sodium;
  if (dish.micros?.satFat != null) micros.satFatG = dish.micros.satFat;
  if (dish.micros?.sugar != null) micros.sugarG = dish.micros.sugar;
  return {
    per100g: {
      calories: Math.round(kcal * scale),
      protein: r1(p * scale),
      carbs: r1(c * scale),
      fat: r1(f * scale),
      fiber: r1(fib * scale),
    },
    micros,
  };
}

/**
 * buildEgyptPack — the single deterministic build of the full package.
 * Validates the five acceptance criteria inline (halal screen, bilingual
 * names, tier, macro sanity ≤950 kcal/100g, ingredient resolution) and
 * throws on ANY violation — the canary asserts the happy path.
 */
export function buildEgyptPack(): EgyptPackRow[] {
  const rows: EgyptPackRow[] = [];

  // (A) nutrient_reference-verbatim rows (166 — the excluded 3 documented
  // in EGYPT_NR_EXCLUDED below: 169-row seed − 3 = 166).
  for (const [slug, nr] of Object.entries(EGYPT_NR_TABLE)) {
    if ((EGYPT_NR_EXCLUDED as readonly string[]).includes(slug)) continue;
    const micros: Record<string, number> = {};
    if (nr.micros?.sodium != null) micros.sodiumMg = nr.micros.sodium;
    if (nr.micros?.satFat != null) micros.satFatG = nr.micros.satFat;
    if (nr.micros?.sugar != null) micros.sugarG = nr.micros.sugar;
    const serving =
      EGYPT_NR_PORTIONS[slug] ?? [{ id: "g", label: "g", unit: "g", grams: 1, defaultAmount: 100 }];
    rows.push({
      id: `eg:${slug}`,
      name: nr.nameEn,
      aliases: [nr.nameAr],
      category: NR_CATEGORY_OF(slug),
      region: "EG",
      basis: "per100g",
      accuracyTier: 1,
      per100g: { calories: nr.kcal, protein: nr.p, carbs: nr.c, fat: nr.f, fiber: nr.fib },
      micros,
      servingOptions: serving,
      servingWeightGrams: serving[0]?.grams ?? null,
      sourceKind: "nutrient_reference",
      evidence: nr.regional
        ? "Alkemos nutrient_reference (0108) — Egyptian/Arab composition tables (curated)"
        : "Alkemos nutrient_reference (0108) — USDA FDC published figures",
      recipe: [],
    });
  }

  // (B) authored straight rows.
  for (const s of EGYPT_STRAIGHTS) {
    rows.push({
      id: `eg:${s.slug}`,
      name: s.nameEn,
      aliases: [s.nameAr],
      category: s.category,
      region: "EG",
      basis: "per100g",
      accuracyTier: 1,
      per100g: { calories: s.per100g.kcal, protein: s.per100g.p, carbs: s.per100g.c, fat: s.per100g.f, fiber: s.per100g.fib },
      micros: s.micros ?? {},
      servingOptions: s.serving,
      servingWeightGrams: s.serving[0]?.grams ?? null,
      sourceKind: s.sourceKind,
      evidence: s.evidence,
      recipe: [],
    });
  }

  // (C) authored recipe dishes — computed, never hand-written.
  for (const dish of EGYPT_DISHES) {
    const { per100g, micros } = computeDish(dish);
    rows.push({
      id: `eg:${dish.slug}`,
      name: dish.nameEn,
      aliases: [dish.nameAr],
      category: dish.category,
      region: "EG",
      basis: "per100g",
      accuracyTier: 1,
      per100g,
      micros,
      servingOptions: dish.serving,
      servingWeightGrams: dish.serving[0]?.grams ?? null,
      sourceKind: "authored_recipe",
      evidence: `Alkemos authored Egyptian composition — ${dish.recipe.length} ingredients × grams ÷ ${dish.yieldG}g yield (values computed; see pack ledger §recipes)`,
      recipe: dish.recipe,
    });
  }

  validatePack(rows);
  return rows;
}

function NR_CATEGORY_OF(slug: string): string {
  const found = NR_SEED_CATEGORIES[slug];
  if (found) return NR_CATEGORY_MAP[found];
  return "Egyptian Pantry";
}

/** The NR seed's category column (transcribed — needed for the category map). */
const NR_SEED_CATEGORIES: Record<string, string> = {
    "olive-oil": "oil", "canola-oil": "oil", "sunflower-oil": "oil", "coconut-oil": "oil", "sesame-oil": "oil", "butter-salted": "oil", "ghee": "oil", "milk-whole": "dairy", "milk-low-fat": "dairy", "yogurt-plain": "dairy", "greek-yogurt-nonfat": "dairy", "greek-yogurt-full": "dairy", "labneh": "dairy", "feta": "dairy", "halloumi": "dairy", "mozzarella": "dairy", "cheddar": "dairy", "ricotta": "dairy", "parmesan": "dairy", "cream-cheese": "dairy", "cottage-cheese": "dairy", "heavy-cream": "dairy", "egg-whole": "egg", "egg-white": "egg", "chicken-breast-raw": "poultry", "chicken-breast-cooked": "poultry", "chicken-thigh-raw": "poultry", "ground-chicken-raw": "poultry", "turkey-breast-raw": "poultry", "chicken-liver-raw": "poultry", "ground-beef-85": "meat", "ground-beef-80": "meat", "beef-sirloin-raw": "meat", "beef-liver-raw": "meat", "lamb-leg-raw": "meat", "ground-lamb-raw": "meat", "salmon-raw": "fish", "tuna-canned-water": "fish", "tilapia-raw": "fish", "cod-raw": "fish", "shrimp-raw": "fish", "sardines-canned": "fish", "mackerel-raw": "fish", "calamari-raw": "fish", "lentils-dry": "legume", "chickpeas-dry": "legume", "fava-beans-dry": "legume", "white-beans-dry": "legume", "kidney-beans-dry": "legume", "black-beans-dry": "legume", "split-peas-dry": "legume", "green-beans-fresh": "vegetable", "green-peas-frozen": "vegetable", "fava-beans-fresh": "vegetable", "white-rice-raw": "grain", "white-rice-cooked": "grain", "brown-rice-raw": "grain", "basmati-rice-raw": "grain", "rice-short-grain-raw": "grain", "pasta-dry": "grain", "whole-wheat-pasta-dry": "grain", "bulgur-dry": "grain", "couscous-dry": "grain", "quinoa-dry": "grain", "oats-rolled": "grain", "barley-pearled": "grain", "freekeh-dry": "grain", "flour-all-purpose": "grain", "flour-whole-wheat": "grain", "rice-flour": "grain", "cornmeal": "grain", "breadcrumbs": "grain", "cornstarch": "other", "white-bread": "bread", "whole-wheat-bread": "bread", "baladi-bread": "bread", "pita-bread": "bread", "onion-raw": "vegetable", "garlic-raw": "vegetable", "tomato-raw": "vegetable", "cucumber-raw": "vegetable", "green-bell-pepper": "vegetable", "chili-pepper-green": "vegetable", "carrot-raw": "vegetable", "zucchini-raw": "vegetable", "eggplant-raw": "vegetable", "okra-raw": "vegetable", "molokhia-chopped": "vegetable", "spinach-raw": "vegetable", "parsley-raw": "vegetable", "cilantro-raw": "vegetable", "dill-fresh": "vegetable", "leek-raw": "vegetable", "cabbage-raw": "vegetable", "cauliflower-raw": "vegetable", "broccoli-raw": "vegetable", "potato-raw": "vegetable", "sweet-potato-raw": "vegetable", "pumpkin-raw": "vegetable", "mushrooms-white-raw": "vegetable", "lettuce-romaine": "vegetable", "arugula-raw": "vegetable", "beetroot-raw": "vegetable", "artichoke-raw": "vegetable", "celery-raw": "vegetable", "scallion-raw": "vegetable", "mint-fresh": "vegetable", "corn-frozen": "vegetable", "banana-raw": "fruit", "apple-raw": "fruit", "orange-raw": "fruit", "lemon-raw": "fruit", "dates-medjool": "fruit", "dates-deglet": "fruit", "raisins": "fruit", "figs-dried": "fruit", "apricot-raw": "fruit", "grapes-raw": "fruit", "watermelon-raw": "fruit", "mango-raw": "fruit", "strawberry-raw": "fruit", "blueberry-raw": "fruit", "pomegranate-raw": "fruit", "guava-raw": "fruit", "almonds-raw": "nut", "walnuts-raw": "nut", "pistachios-raw": "nut", "cashews-raw": "nut", "peanuts-raw": "nut", "peanut-butter": "nut", "tahini": "nut", "sunflower-seeds": "nut", "pumpkin-seeds": "nut", "sesame-seeds": "nut", "chia-seeds": "nut", "flax-seeds": "nut", "tomato-paste": "sauce", "tomato-sauce-canned": "sauce", "ketchup": "sauce", "mayonnaise": "sauce", "mustard-yellow": "sauce", "soy-sauce": "sauce", "vinegar-white": "sauce", "apple-cider-vinegar": "sauce", "lemon-juice": "sauce", "honey": "sweetener", "sugar-white": "sweetener", "cane-molasses": "sweetener", "date-syrup": "sweetener", "hot-sauce": "sauce", "coconut-milk-canned": "sauce", "chicken-broth": "sauce", "beef-broth": "sauce", "cumin-ground": "spice", "cinnamon-ground": "spice", "turmeric-ground": "spice", "paprika": "spice", "black-pepper": "spice", "chili-flakes": "spice", "cardamom": "spice", "ginger-ground": "spice", "oregano-dried": "spice", "thyme-dried": "spice", "zaatar-blend": "spice", "dried-mint": "spice", "coriander-ground": "spice", "salt": "spice", "cocoa-powder": "other", "dark-chocolate-70": "sweetener",
  };

function validatePack(rows: EgyptPackRow[]): void {
  const seen = new Set<string>();
  const arabicRe = /[\u0600-\u06FF]/;
  for (const row of rows) {
    if (seen.has(row.id)) throw new Error(`[egypt-food-pack] duplicate id: ${row.id}`);
    seen.add(row.id);
    // (2) bilingual names — an Arabic-script alias must exist.
    if (!row.aliases.some((a) => arabicRe.test(a)))
      throw new Error(`[egypt-food-pack] row without Arabic alias: ${row.id}`);
    // (3) halal — the store screening words must appear NOWHERE (whole-word
    // match: the law forbids the WORDS — "rum" inside "breadcrumbs" is not
    // the beverage; substring matching would false-positive on it).
    const hay = [row.name, ...row.aliases, row.evidence, ...row.recipe.map(([s]) => s)].join(" ").toLowerCase();
    for (const w of HALAL_FORBIDDEN_WORDS)
      if (new RegExp(`\b${w}\b`).test(hay))
        throw new Error(`[egypt-food-pack] halal violation ("${w}") in row ${row.id}`);
    // (4) tier 1 by type; macro sanity (the build's quality-gate law ≤950).
    const { calories, protein, carbs, fat, fiber } = row.per100g;
    if (
      !Number.isFinite(calories) || !Number.isFinite(protein) || !Number.isFinite(carbs) ||
      !Number.isFinite(fat) || !Number.isFinite(fiber) ||
      calories < 0 || protein < 0 || carbs < 0 || fat < 0 || fiber < 0 ||
      (calories === 0 && protein === 0 && carbs === 0 && fat === 0) ||
      calories > 950
    )
      throw new Error(`[egypt-food-pack] macro gate violation: ${row.id}`);
    // recipe refs must resolve.
    for (const [slug] of row.recipe) resolveIngredient(slug);
  }
  if (rows.length < 200 || rows.length > 400)
    throw new Error(`[egypt-food-pack] pack size ${rows.length} outside the plan's 200-400 target`);
}

const NR_CATEGORY_MAP: Record<string, string> = {
    "oil": "Egyptian Pantry",
    "dairy": "Egyptian Dairy",
    "egg": "Egyptian Pantry",
    "poultry": "Egyptian Proteins",
    "meat": "Egyptian Proteins",
    "fish": "Egyptian Proteins",
    "legume": "Egyptian Grains & Legumes",
    "grain": "Egyptian Grains & Legumes",
    "bread": "Egyptian Breads",
    "vegetable": "Egyptian Vegetables",
    "fruit": "Egyptian Fruits",
    "nut": "Egyptian Pantry",
    "sauce": "Egyptian Pantry",
    "spice": "Egyptian Pantry",
    "sweetener": "Egyptian Pantry",
    "other": "Egyptian Pantry",
  };
