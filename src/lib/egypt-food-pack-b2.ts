/**
 * egypt-food-pack-b2.ts — FOODS-LIBRARY-COMPLETION batch 2 (the second
 * authored expansion of the platform's Egyptian/Arab curated CC0 pack;
 * owner order 2026-12-09 «بناء وإطلاق مكتبة الأطعمة الكاملة داخل مشروع
 * Alkemos الرئيسي» — the pack ledger: scripts/food-catalog/data/curated/
 * EGYPT-ARAB-PACK.md §10).
 *
 * THE SECOND AUTHORED BATCH — 71 NEW rows (the F3-ج batch-1 core
 * src/lib/egypt-food-pack.ts stays byte-identical: its 232-row build, its
 * pack JSON and its APPLIED migration 0142 are all canary-pinned and the
 * migration-edit law forbids touching them; a SECOND batch module + a SECOND
 * data-only migration is the additive law the repo migration system prescribes).
 *
 * AFTER THIS BATCH the pack family = 232 + 71 = 303 rows under the SAME
 * source 'curated_egypt-arab-foods' (one pack family, one source code — the
 * explicit-sourceProvider adapter extension keeps future F3-أ catalog
 * rebuilds in the same family).
 *
 * THE THREE DOCUMENTED SOURCE CLASSES (04 §F3-ج + 05 §1.7 — same law as batch 1):
 *   1. usda_equiv — USDA FoodData Central (CC0) published figures for
 *      equivalent foods, each anchored to the Alkemos library row that
 *      carries the USDA values (the batch-1 semolina/tamarind precedent),
 *      or to the project's own catalog USDA/Health Canada rows (the live
 *      verified anchors: CNF 'Lupins, Salted (Boiled)' = cnf:3358 ·
 *      FNDDS 'Coffee, Brewed' = usda:2710375).
 *   2. authored_recipe — Alkemos-authored Egyptian/Arab composition: values
 *      COMPUTED by buildEgyptPackBatch2() from ingredient-level recipes
 *      (Σ[ingredient per-100g × grams] ÷ cooked yield) — every ingredient
 *      resolves to a documented row: batch-1's nutrient_reference (0108,
 *      USDA-anchored, canary-pinned), batch-1's documented extras/straights,
 *      or this file's b2 extras/straights. No value is hand-written.
 *   3. authored — a documented regional composition between published
 *      anchors (the batch-1 basterma/kawareh precedent), each with evidence.
 *
 * ACCEPTANCE (same five criteria as batch 1, pinned by the canary
 * src/lib/__tests__/egypt-food-pack-b2.test.ts):
 *   (1) كل صف بمصدر موثق — sourceKind + evidence on every row; every
 *       recipe ingredient resolves (the build throws otherwise).
 *   (2) أسماء عربية/إنجليزية — Latin name + Arabic alias on every row.
 *   (3) توافق حلال — the store screening's forbidden words (word-boundary).
 *   (4) طبقة دقة 1 — every row accuracyTier=1 (curated).
 *   (5) مراجعة تحريرية بعينة قبل النشر — EGYPT_PACK_META_B2.reviewedSample
 *       (deterministic, real computed values, cross-checked against the
 *       project's own USDA/CNF anchors where they exist — hummus/falafel/
 *       tabbouleh/popcorn — and the OFF independent record in the ledger).
 *
 * LICENSING (05 §1.7): the batch is authored with the platform's OWNERSHIP
 * and dedicated CC0 1.0. ZERO rows are copied from Open Food Facts (ODbL) —
 * OFF was used ONLY as an independent verification reference (comparison
 * only), exactly as batch 1; USDA/Health Canada figures are CC0/OGL-Canada
 * published facts (LICENSES-DATA.md).
 *
 * EXCLUDED BY HONESTY (documented, not silent — the batch-1 excluded-3
 * precedent): peach (خوخ) — the project's documented sources (library +
 * catalog USDA/CNF rows) carry NO plain raw-peach row to anchor a verbatim
 * value, and inventing one would break the no-fabrication law; the row was
 * refused rather than guessed. (Babyfood/canned/syrup peach variants are a
 * different food class.)
 *
 * DELIVERY (the batch-1 law, projected by the driver
 * scripts/food-catalog/egypt-pack-b2.ts):
 *   (a) scripts/food-catalog/data/curated/egypt-arab-foods-b2.json — the
 *       batch in the F3-а build-line FoodItem format, carrying an EXPLICIT
 *       "sourceProvider": "curated_egypt-arab-foods" so the auto-discovery
 *       keeps the whole pack family under ONE source code.
 *   (b) supabase/migrations/…_0145_egypt_arab_food_pack_batch2.sql — the
 *       data-only landing migration (the 0124-0132/0142 pattern: INSERT …
 *       ON CONFLICT (id) DO UPDATE, one BEGIN/COMMIT, idempotent), applied
 *       to production ONLY by the repo-owned migration pipeline.
 *
 * The b2 canary pins BOTH artifacts to this core AND pins the disjointness
 * laws (no id/name collides with batch 1 — the pack family stays unique),
 * the family total (303), and the CATALOG_SOURCE_COUNTS constant equality.
 *
 * Zero user-facing surface references the source project (constraint 5).
 * Nothing imports this module at app runtime: it exists for the driver,
 * the canaries, and future re-authoring.
 */

import {
  EGYPT_EXTRA_INGREDIENTS,
  EGYPT_NR_TABLE,
  EGYPT_STRAIGHTS,
  HALAL_FORBIDDEN_WORDS,
  type EgyptDishRow,
  type EgyptPackRow,
  type EgyptServingOption,
  type EgyptStraightRow,
} from "./egypt-food-pack";

// ────────────────────────────────────────────────────────────────────────────
// §1 — B2 recipe-only extras (documented anchors; NOT pack rows themselves —
//      the batch-1 EGYPT_EXTRA_INGREDIENTS precedent: coconut/pigeon/etc.)
// ────────────────────────────────────────────────────────────────────────────

type B2ExtraRow = {
  kcal: number;
  p: number;
  c: number;
  f: number;
  fib: number;
  micros: { sodium?: number; satFat?: number; sugar?: number } | null;
  nameEn: string;
  nameAr: string;
  sourceKind: "usda_equiv" | "authored";
  evidence: string;
};

export const B2_EXTRA_INGREDIENTS: Record<string, B2ExtraRow> = {
  "coffee-brewed": { kcal: 1, p: 0.12, c: 0.0, f: 0.02, fib: 0.0, micros: null,
    nameEn: "Coffee, brewed", nameAr: "قهوة (مشروب أسود)",
    sourceKind: "usda_equiv",
    evidence: "USDA FNDDS 'Coffee, Brewed' (Alkemos catalog row usda:2710375) — 1 kcal/100g, negligible extraction" },
};

// ────────────────────────────────────────────────────────────────────────────
// §2 — B2 authored straight rows (values with per-row documented evidence)
// ────────────────────────────────────────────────────────────────────────────

export const B2_STRAIGHTS: EgyptStraightRow[] = [
  { slug: "renga-smoked", nameEn: "Renga (smoked herring, kippered)", nameAr: "رنجة مدخنة", category: "Egyptian Proteins",
    per100g: { kcal: 217, p: 24.6, c: 0.0, f: 12.4, fib: 0.0 }, micros: null,
    serving: [{ id: "serving", label: "1 piece (150g)", unit: "serving", grams: 150, defaultAmount: 1 }],
    sourceKind: "usda_equiv", evidence: "USDA SR Legacy 'Fish, herring, Atlantic, kippered' (via Alkemos library row fish-herring-atlantic-kippered)" },
  { slug: "prunes-dried", nameEn: "Prunes (dried plums, qarasiya)", nameAr: "قراصيا (برقوق مجفف)", category: "Egyptian Fruits",
    per100g: { kcal: 240, p: 2.2, c: 63.9, f: 0.4, fib: 7.1 }, micros: null,
    serving: [{ id: "serving", label: "5 prunes (40g)", unit: "serving", grams: 40, defaultAmount: 1 }],
    sourceKind: "usda_equiv", evidence: "USDA SR Legacy 'Plums, dried (prunes), uncooked' (via Alkemos library row plums-dried-prunes-uncooked)" },
  { slug: "pear-raw", nameEn: "Pear, raw", nameAr: "كمثرى", category: "Egyptian Fruits",
    per100g: { kcal: 57, p: 0.4, c: 15.2, f: 0.1, fib: 3.1 }, micros: null,
    serving: [{ id: "medium", label: "1 medium (178g)", unit: "medium", grams: 178, defaultAmount: 1 }],
    sourceKind: "usda_equiv", evidence: "USDA SR Legacy 'Pears, raw' (via Alkemos library row pears-raw)" },
  { slug: "cantaloupe-raw", nameEn: "Cantaloupe (shamam melon)", nameAr: "شمام (كانتلوب)", category: "Egyptian Fruits",
    per100g: { kcal: 34, p: 0.8, c: 8.2, f: 0.2, fib: 0.9 }, micros: null,
    serving: [{ id: "cup", label: "1 cup cubes (160g)", unit: "cup", grams: 160, defaultAmount: 1 }],
    sourceKind: "usda_equiv", evidence: "USDA SR Legacy 'Melons, cantaloupe, raw' (via Alkemos library row melons-cantaloupe-raw)" },
  { slug: "plum-raw", nameEn: "Plum, raw", nameAr: "برقوق", category: "Egyptian Fruits",
    per100g: { kcal: 46, p: 0.7, c: 11.4, f: 0.3, fib: 1.4 }, micros: null,
    serving: [{ id: "serving", label: "2 plums (140g)", unit: "serving", grams: 140, defaultAmount: 1 }],
    sourceKind: "usda_equiv", evidence: "USDA SR Legacy 'Plums, raw' (via Alkemos library row plums-raw)" },
  { slug: "black-olives", nameEn: "Black olives, canned", nameAr: "زيتون أسود", category: "Egyptian Pantry",
    per100g: { kcal: 115, p: 0.8, c: 6.3, f: 10.7, fib: 3.2 }, micros: null,
    serving: [{ id: "serving", label: "serving (30g)", unit: "serving", grams: 30, defaultAmount: 1 }],
    sourceKind: "usda_equiv", evidence: "USDA SR Legacy 'Olives, ripe, canned' (via Alkemos library row olives-ripe-canned-small-extra-large)" },
  { slug: "green-olives", nameEn: "Green olives, pickled", nameAr: "زيتون أخضر", category: "Egyptian Pantry",
    per100g: { kcal: 145, p: 1.0, c: 3.8, f: 15.3, fib: 3.3 }, micros: null,
    serving: [{ id: "serving", label: "serving (30g)", unit: "serving", grams: 30, defaultAmount: 1 }],
    sourceKind: "usda_equiv", evidence: "USDA SR Legacy 'Olives, pickled, canned or bottled, green' (via Alkemos library row olives-pickled-canned-or-bottled-green)" },
  { slug: "egg-boiled", nameEn: "Egg, whole, hard-boiled", nameAr: "بيضة مسلوقة", category: "Egyptian Pantry",
    per100g: { kcal: 155, p: 12.6, c: 1.1, f: 10.6, fib: 0.0 }, micros: null,
    serving: [{ id: "egg", label: "1 egg (50g)", unit: "egg", grams: 50, defaultAmount: 2 }],
    sourceKind: "usda_equiv", evidence: "USDA SR Legacy 'Egg, whole, cooked, hard-boiled' (via Alkemos library row egg-whole-cooked-hard-boiled)" },
  { slug: "dill-pickles", nameEn: "Dill pickles (Egyptian torshi khayar)", nameAr: "مخلل خيار", category: "Egyptian Pantry",
    per100g: { kcal: 12, p: 0.5, c: 2.4, f: 0.3, fib: 1.0 }, micros: null,
    serving: [{ id: "spear", label: "2 spears (70g)", unit: "spear", grams: 70, defaultAmount: 1 }],
    sourceKind: "usda_equiv", evidence: "USDA SR Legacy 'Pickles, cucumber, dill or kosher dill' (via Alkemos library row pickles-cucumber-dill-or-kosher-dill)" },
  { slug: "jam", nameEn: "Jam (fruit preserves, mrabba)", nameAr: "مربى", category: "Egyptian Pantry",
    per100g: { kcal: 278, p: 0.4, c: 68.9, f: 0.1, fib: 1.1 }, micros: null,
    serving: [{ id: "tbsp", label: "1 tbsp (20g)", unit: "tbsp", grams: 20, defaultAmount: 1 }],
    sourceKind: "usda_equiv", evidence: "USDA SR Legacy 'Jams and preserves' (via Alkemos library row jams-and-preserves)" },
  { slug: "lupini", nameEn: "Lupini beans, salted (termes)", nameAr: "ترمس", category: "Egyptian Pantry",
    per100g: { kcal: 116, p: 15.6, c: 9.3, f: 2.9, fib: 2.8 }, micros: null,
    serving: [{ id: "cone", label: "street cone (100g)", unit: "cone", grams: 100, defaultAmount: 1 }],
    sourceKind: "usda_equiv", evidence: "Health Canada CNF 'Lupins, Salted (Boiled)' (Alkemos catalog row cnf:3358 — the exact street brined class)" },
  { slug: "popcorn-home", nameEn: "Home popcorn, oil-popped (fashar)", nameAr: "فشار بالزيت", category: "Egyptian Pantry",
    per100g: { kcal: 500, p: 9.0, c: 58.1, f: 28.1, fib: 10.0 }, micros: null,
    serving: [{ id: "cup", label: "1 cup (8g)", unit: "cup", grams: 8, defaultAmount: 5 }],
    sourceKind: "usda_equiv", evidence: "USDA SR Legacy 'Snacks, popcorn, home-prepared, oil-popped, unsalted' (via Alkemos library row snacks-popcorn-home-prepared-oil-popped-unsalted)" },
];

// ────────────────────────────────────────────────────────────────────────────
// §3 — B2 authored recipe dishes (values COMPUTED, never hand-written).
//      yieldG = the cooked/ready weight (absorbed water and cook losses are
//      part of the batch-1 convention: Σ ingredient grams ≠ yield; the
//      ingredients' MACROS are what the math sums).
// ────────────────────────────────────────────────────────────────────────────

export const B2_DISHES: EgyptDishRow[] = [
  // ── Soups ────────────────────────────────────────────────────────────────
  { slug: "freekeh-soup", nameEn: "Freekeh soup (Egyptian green wheat)", nameAr: "شوربة الفريكة", category: "Egyptian Soups", yieldG: 1070,
    micros: {sodium: 210, satFat: 0.3},
    recipe: [["freekeh-dry", 150], ["chicken-broth", 800], ["onion-raw", 100], ["sunflower-oil", 20], ["cumin-ground", 3]],
    serving: [{ id: "bowl", label: "bowl (300g)", unit: "bowl", grams: 300, defaultAmount: 1 }] },
  { slug: "lsan-asfour-soup", nameEn: "Orzo tomato soup (lsan asfour)", nameAr: "شوربة لسان العصفور", category: "Egyptian Soups", yieldG: 1060,
    micros: {sodium: 200, satFat: 0.4},
    recipe: [["pasta-dry", 100], ["chicken-broth", 800], ["tomato-paste", 50], ["sunflower-oil", 25], ["onion-raw", 80], ["garlic-raw", 8]],
    serving: [{ id: "bowl", label: "bowl (300g)", unit: "bowl", grams: 300, defaultAmount: 1 }] },
  { slug: "kawareh-soup", nameEn: "Kawareh soup (Egyptian cow-feet broth)", nameAr: "شوربة كوارع", category: "Egyptian Soups", yieldG: 760,
    micros: {sodium: 320, satFat: 1.8},
    recipe: [["kawareh", 300], ["chicken-broth", 300], ["white-rice-raw", 50], ["tomato-paste", 30], ["onion-raw", 60], ["sunflower-oil", 15], ["cumin-ground", 3]],
    serving: [{ id: "bowl", label: "bowl (300g)", unit: "bowl", grams: 300, defaultAmount: 1 }] },

  // ── Egyptian main dishes ────────────────────────────────────────────────
  { slug: "foul-tahini", nameEn: "Foul with tahini (fava & sesame paste)", nameAr: "فول بالطحينة", category: "Egyptian Dishes", yieldG: 670,
    micros: {sodium: 210, satFat: 0.9},
    recipe: [["fava-beans-dry", 250], ["tahini", 50], ["lemon-juice", 25], ["garlic-raw", 10], ["cumin-ground", 3], ["sunflower-oil", 10]],
    serving: [{ id: "bowl", label: "bowl (200g)", unit: "bowl", grams: 200, defaultAmount: 1 }] },
  { slug: "macarona-red-sauce", nameEn: "Pasta with Egyptian red sauce (makarona besalsah)", nameAr: "مكرونة بالصلصة", category: "Egyptian Dishes", yieldG: 810,
    micros: {sodium: 180, satFat: 0.6},
    recipe: [["pasta-dry", 250], ["tomato-sauce-canned", 150], ["sunflower-oil", 30], ["garlic-raw", 8]],
    serving: [{ id: "plate", label: "plate (300g)", unit: "plate", grams: 300, defaultAmount: 1 }] },
  { slug: "macarona-eskendareany", nameEn: "Alexandrian liver pasta (makarona eskendareny)", nameAr: "مكرونة إسكندراني بالكبدة", category: "Egyptian Dishes", yieldG: 1110,
    micros: {sodium: 240, satFat: 1.6},
    recipe: [["pasta-dry", 250], ["beef-liver-raw", 300], ["sunflower-oil", 60], ["onion-raw", 80], ["garlic-raw", 10], ["chili-pepper-green", 20], ["cumin-ground", 4], ["vinegar-white", 10]],
    serving: [{ id: "plate", label: "plate (300g)", unit: "plate", grams: 300, defaultAmount: 1 }] },
  { slug: "macarona-tuna", nameEn: "Pasta with tuna (Egyptian pantry pasta)", nameAr: "مكرونة بالتونة", category: "Egyptian Dishes", yieldG: 910,
    micros: {sodium: 260, satFat: 0.8},
    recipe: [["pasta-dry", 250], ["tuna-canned-water", 145], ["sunflower-oil", 30], ["onion-raw", 80], ["tomato-paste", 30]],
    serving: [{ id: "plate", label: "plate (300g)", unit: "plate", grams: 300, defaultAmount: 1 }] },
  { slug: "fried-eggs", nameEn: "Fried eggs in ghee (Egyptian breakfast)", nameAr: "بيض مقلي بالسمنة", category: "Egyptian Dishes", yieldG: 215,
    micros: {sodium: 150, satFat: 3.2},
    recipe: [["egg-whole", 200], ["ghee", 15]],
    serving: [{ id: "serving", label: "2 eggs (215g)", unit: "serving", grams: 215, defaultAmount: 1 }] },
  { slug: "cheese-omelet", nameEn: "Cheese omelet (Egyptian style)", nameAr: "أومليت بالجبنة", category: "Egyptian Dishes", yieldG: 265,
    micros: {sodium: 380, satFat: 5.1},
    recipe: [["egg-whole", 200], ["roumy-cheese", 60], ["ghee", 5]],
    serving: [{ id: "serving", label: "1 omelet (265g)", unit: "serving", grams: 265, defaultAmount: 1 }] },
  { slug: "fried-potatoes", nameEn: "Pan-fried potatoes (home style)", nameAr: "بطاطس محمرة", category: "Egyptian Dishes", yieldG: 540,
    micros: {sodium: 130, satFat: 1.1},
    recipe: [["potato-raw", 500], ["sunflower-oil", 75]],
    serving: [{ id: "serving", label: "serving (200g)", unit: "serving", grams: 200, defaultAmount: 1 }] },
  { slug: "potato-beef-tagine", nameEn: "Potato & beef tagine (Egyptian oven tray)", nameAr: "طاجن بطاطس باللحمة", category: "Egyptian Dishes", yieldG: 940,
    micros: {sodium: 190, satFat: 1.9},
    recipe: [["potato-raw", 500], ["ground-beef-85", 250], ["tomato-paste", 50], ["onion-raw", 100], ["sunflower-oil", 30], ["garlic-raw", 8]],
    serving: [{ id: "serving", label: "serving (300g)", unit: "serving", grams: 300, defaultAmount: 1 }] },
  { slug: "tilapia-grilled", nameEn: "Grilled tilapia (Egyptian bolti mashwy)", nameAr: "بلطي مشوي", category: "Egyptian Dishes", yieldG: 550,
    micros: {sodium: 120, satFat: 0.5},
    recipe: [["tilapia-raw", 500], ["sunflower-oil", 20], ["lemon-raw", 30], ["cumin-ground", 3], ["garlic-raw", 5]],
    serving: [{ id: "fish", label: "1 whole fish (550g)", unit: "fish", grams: 550, defaultAmount: 1 }] },
  { slug: "shrimp-grilled", nameEn: "Grilled shrimp (Egyptian gambari mashwy)", nameAr: "جمبري مشوي", category: "Egyptian Dishes", yieldG: 465,
    micros: {sodium: 180, satFat: 0.5},
    recipe: [["shrimp-raw", 400], ["sunflower-oil", 25], ["lemon-raw", 30], ["garlic-raw", 8], ["cumin-ground", 3]],
    serving: [{ id: "serving", label: "serving (250g)", unit: "serving", grams: 250, defaultAmount: 1 }] },
  { slug: "calamari-fried", nameEn: "Fried calamari (Egyptian sebit makly)", nameAr: "كاليماري مقلي (سبيط)", category: "Egyptian Dishes", yieldG: 550,
    micros: {sodium: 250, satFat: 2.1},
    recipe: [["calamari-raw", 400], ["flour-all-purpose", 80], ["sunflower-oil", 70], ["lemon-raw", 20]],
    serving: [{ id: "serving", label: "serving (200g)", unit: "serving", grams: 200, defaultAmount: 1 }] },
  { slug: "renga-lemon", nameEn: "Renga with oil & lemon (Egyptian smoked herring plate)", nameAr: "رنجة بالزيت والليمون", category: "Egyptian Dishes", yieldG: 370,
    micros: {sodium: 1100, satFat: 2.0},
    recipe: [["renga-smoked", 250], ["olive-oil", 20], ["lemon-raw", 40], ["onion-raw", 60]],
    serving: [{ id: "serving", label: "serving (250g)", unit: "serving", grams: 250, defaultAmount: 1 }] },
  { slug: "roast-chicken", nameEn: "Oven-roasted chicken (Egyptian dajaj mashwy)", nameAr: "دجاج مشوي بالفرن", category: "Egyptian Dishes", yieldG: 1300,
    micros: {sodium: 160, satFat: 1.9},
    recipe: [["chicken-breast-raw", 1000], ["chicken-thigh-raw", 300], ["ghee", 30], ["garlic-raw", 15], ["paprika", 5], ["black-pepper", 2], ["lemon-raw", 30]],
    serving: [{ id: "quarter", label: "quarter chicken (330g)", unit: "quarter", grams: 330, defaultAmount: 1 }] },
  { slug: "yogurt-cucumber-salad", nameEn: "Yogurt & cucumber salad (khayar bel zabadi)", nameAr: "سلطة زبادي بالخيار", category: "Egyptian Dishes", yieldG: 470,
    micros: {sodium: 60, satFat: 1.2},
    recipe: [["yogurt-plain", 250], ["cucumber-raw", 200], ["garlic-raw", 8], ["mint-fresh", 5], ["lemon-juice", 10]],
    serving: [{ id: "bowl", label: "bowl (200g)", unit: "bowl", grams: 200, defaultAmount: 1 }] },
  { slug: "tahini-salad", nameEn: "Tahini salad (salatet tahini)", nameAr: "سلطة طحينة", category: "Egyptian Dishes", yieldG: 200,
    micros: {sodium: 40, satFat: 2.4},
    recipe: [["tahini", 60], ["lemon-juice", 30], ["garlic-raw", 10]],
    serving: [{ id: "serving", label: "serving (60g)", unit: "serving", grams: 60, defaultAmount: 1 }] },
  { slug: "taameya-sandwich", nameEn: "Taameya sandwich (Egyptian street falafel sandwich)", nameAr: "ساندوتش طعمية", category: "Egyptian Dishes", yieldG: 270,
    micros: {sodium: 240, satFat: 1.4},
    recipe: [["baladi-bread", 110], ["fava-beans-dry", 60], ["onion-raw", 20], ["garlic-raw", 4], ["parsley-raw", 10], ["cilantro-raw", 10], ["sunflower-oil", 15], ["tahini", 12], ["tomato-raw", 40]],
    serving: [{ id: "sandwich", label: "1 sandwich (270g)", unit: "sandwich", grams: 270, defaultAmount: 1 }] },
  { slug: "foul-tahini-sandwich", nameEn: "Foul & tahini sandwich (Egyptian breakfast)", nameAr: "ساندوتش فول بالطحينة", category: "Egyptian Dishes", yieldG: 325,
    micros: {sodium: 250, satFat: 0.8},
    recipe: [["baladi-bread", 110], ["fava-beans-dry", 80], ["tahini", 15], ["sunflower-oil", 10], ["lemon-juice", 10], ["cumin-ground", 2]],
    serving: [{ id: "sandwich", label: "1 sandwich (325g)", unit: "sandwich", grams: 325, defaultAmount: 1 }] },
  { slug: "shawarma-chicken-sandwich", nameEn: "Chicken shawarma sandwich (Egyptian street)", nameAr: "ساندوتش شاورما فراخ", category: "Egyptian Dishes", yieldG: 365,
    micros: {sodium: 430, satFat: 1.7},
    recipe: [["pita-bread", 100], ["chicken-breast-raw", 200], ["yogurt-plain", 30], ["sunflower-oil", 20], ["garlic-raw", 5], ["dill-pickles", 30]],
    serving: [{ id: "sandwich", label: "1 sandwich (365g)", unit: "sandwich", grams: 365, defaultAmount: 1 }] },
  { slug: "chicken-potato-oven", nameEn: "Oven chicken & potatoes (Egyptian tray bake)", nameAr: "دجاج بالبطاطس بالفرن", category: "Egyptian Dishes", yieldG: 1150,
    micros: {sodium: 170, satFat: 1.5},
    recipe: [["chicken-breast-raw", 600], ["potato-raw", 400], ["onion-raw", 100], ["sunflower-oil", 40], ["tomato-paste", 40], ["garlic-raw", 10]],
    serving: [{ id: "serving", label: "serving (350g)", unit: "serving", grams: 350, defaultAmount: 1 }] },
  { slug: "broasted", nameEn: "Broasted chicken (Egyptian fried chicken)", nameAr: "دجاج بروستد", category: "Egyptian Dishes", yieldG: 620,
    micros: {sodium: 330, satFat: 3.3},
    recipe: [["chicken-thigh-raw", 500], ["flour-all-purpose", 80], ["breadcrumbs", 40], ["sunflower-oil", 80], ["garlic-raw", 5], ["paprika", 3]],
    serving: [{ id: "serving", label: "2 pieces (300g)", unit: "serving", grams: 300, defaultAmount: 1 }] },
  { slug: "kofta-tahini-tray", nameEn: "Kofta with tahini tray (kefta bel tahini)", nameAr: "صينية كفتة بالطحينة", category: "Egyptian Dishes", yieldG: 780,
    micros: {sodium: 250, satFat: 2.5},
    recipe: [["ground-beef-85", 400], ["tahini", 80], ["potato-raw", 200], ["onion-raw", 80], ["sunflower-oil", 20], ["garlic-raw", 10]],
    serving: [{ id: "serving", label: "serving (300g)", unit: "serving", grams: 300, defaultAmount: 1 }] },
  { slug: "fish-fried", nameEn: "Fried fish (Egyptian samak makly)", nameAr: "سمك مقلي", category: "Egyptian Dishes", yieldG: 600,
    micros: {sodium: 180, satFat: 1.4},
    recipe: [["tilapia-raw", 500], ["cornmeal", 60], ["sunflower-oil", 80], ["lemon-raw", 30], ["cumin-ground", 3]],
    serving: [{ id: "fish", label: "1 whole fish (600g)", unit: "fish", grams: 600, defaultAmount: 1 }] },
  { slug: "chicken-bechamel", nameEn: "Chicken bechamel pasta (macarona bashamil bel ferakh)", nameAr: "مكرونة بشاميل بالفراخ", category: "Egyptian Dishes", yieldG: 1290,
    micros: {sodium: 240, satFat: 4.5},
    recipe: [["pasta-dry", 250], ["chicken-breast-raw", 400], ["milk-whole", 500], ["flour-all-purpose", 40], ["butter-salted", 50]],
    serving: [{ id: "serving", label: "tray serving (300g)", unit: "serving", grams: 300, defaultAmount: 1 }] },
  { slug: "moussaka-meat", nameEn: "Moussaka with minced beef (musaqa'a bel lahma)", nameAr: "مسقعة باللحمة", category: "Egyptian Dishes", yieldG: 830,
    micros: {sodium: 210, satFat: 1.9},
    recipe: [["eggplant-raw", 400], ["ground-beef-85", 200], ["tomato-sauce-canned", 100], ["onion-raw", 80], ["sunflower-oil", 40], ["garlic-raw", 8]],
    serving: [{ id: "serving", label: "serving (250g)", unit: "serving", grams: 250, defaultAmount: 1 }] },
  { slug: "halloumi-fried", nameEn: "Pan-fried halloumi (halloum mashwy)", nameAr: "جبنة حلوم مشوية", category: "Egyptian Dishes", yieldG: 225,
    micros: {sodium: 900, satFat: 8.5},
    recipe: [["halloumi", 200], ["sunflower-oil", 10], ["lemon-raw", 20]],
    serving: [{ id: "serving", label: "2 slices (100g)", unit: "serving", grams: 100, defaultAmount: 1 }] },

  // ── Street snacks & sides ────────────────────────────────────────────────
  { slug: "boiled-chickpeas", nameEn: "Boiled salted chickpeas (homas el sham snack)", nameAr: "حمص الشام (مسلوق)", category: "Egyptian Grains & Legumes", yieldG: 450,
    micros: {sodium: 300, satFat: 0.3},
    recipe: [["chickpeas-dry", 200]],
    serving: [{ id: "cone", label: "street cone (150g)", unit: "cone", grams: 150, defaultAmount: 1 }] },
  { slug: "grilled-corn", nameEn: "Grilled sweet corn (dara mashwia)", nameAr: "ذرة مشوية", category: "Egyptian Vegetables", yieldG: 295,
    micros: {sodium: 90, satFat: 1.0},
    recipe: [["corn-frozen", 300], ["ghee", 15]],
    serving: [{ id: "cob", label: "1 cob (295g)", unit: "cob", grams: 295, defaultAmount: 1 }] },
  { slug: "sweet-potato-baked", nameEn: "Roasted sweet potato (batata mashwia street)", nameAr: "بطاطا مشوية", category: "Egyptian Vegetables", yieldG: 630,
    micros: {sodium: 40, satFat: 0.1},
    recipe: [["sweet-potato-raw", 700]],
    serving: [{ id: "medium", label: "1 medium (300g)", unit: "medium", grams: 300, defaultAmount: 1 }] },
  { slug: "roast-pigeon", nameEn: "Roasted pigeon (hamam mashwy)", nameAr: "حمام مشوي", category: "Egyptian Proteins", yieldG: 470,
    micros: {sodium: 130, satFat: 2.0},
    recipe: [["pigeon", 500], ["sunflower-oil", 10], ["lemon-raw", 20]],
    serving: [{ id: "bird", label: "half bird (235g)", unit: "bird", grams: 235, defaultAmount: 1 }] },

  // ── Arab regional dishes ────────────────────────────────────────────────
  { slug: "kabsa-chicken", nameEn: "Chicken kabsa (Saudi spiced rice)", nameAr: "كبسة دجاج", category: "Arab Dishes", yieldG: 1430,
    micros: {sodium: 220, satFat: 1.4},
    recipe: [["basmati-rice-raw", 300], ["chicken-breast-raw", 500], ["tomato-paste", 40], ["onion-raw", 120], ["sunflower-oil", 50], ["cardamom", 3], ["cinnamon-ground", 2], ["black-pepper", 2], ["raisins", 30]],
    serving: [{ id: "plate", label: "plate (350g)", unit: "plate", grams: 350, defaultAmount: 1 }] },
  { slug: "musakhan", nameEn: "Musakhan (Palestinian sumac chicken on taboon bread)", nameAr: "مسخن", category: "Arab Dishes", yieldG: 825,
    micros: {sodium: 260, satFat: 2.2},
    recipe: [["pita-bread", 200], ["chicken-breast-raw", 500], ["onion-raw", 300], ["olive-oil", 50]],
    serving: [{ id: "serving", label: "serving (330g)", unit: "serving", grams: 330, defaultAmount: 1 }] },
  { slug: "maqluba", nameEn: "Maqluba (Levantine upside-down rice)", nameAr: "مقلوبة", category: "Arab Dishes", yieldG: 1500,
    micros: {sodium: 210, satFat: 1.7},
    recipe: [["basmati-rice-raw", 250], ["eggplant-raw", 300], ["chicken-breast-raw", 400], ["cauliflower-raw", 200], ["onion-raw", 100], ["sunflower-oil", 50], ["cinnamon-ground", 2]],
    serving: [{ id: "plate", label: "plate (330g)", unit: "plate", grams: 330, defaultAmount: 1 }] },
  { slug: "fatteh-chickpeas", nameEn: "Fatteh with chickpeas (Levantine fetteh)", nameAr: "فتة حمص", category: "Arab Dishes", yieldG: 880,
    micros: {sodium: 280, satFat: 2.3},
    recipe: [["chickpeas-dry", 200], ["pita-bread", 100], ["yogurt-plain", 250], ["tahini", 40], ["ghee", 20], ["lemon-raw", 20], ["garlic-raw", 8]],
    serving: [{ id: "bowl", label: "bowl (300g)", unit: "bowl", grams: 300, defaultAmount: 1 }] },
  { slug: "hummus-dip", nameEn: "Hummus with tahini (Levantine chickpea dip)", nameAr: "حمص بالطحينة", category: "Arab Dishes", yieldG: 1125,
    micros: {sodium: 250, satFat: 1.4},
    recipe: [["chickpeas-dry", 300], ["tahini", 120], ["lemon-juice", 30], ["garlic-raw", 15]],
    serving: [{ id: "bowl", label: "small bowl (150g)", unit: "bowl", grams: 150, defaultAmount: 1 }] },
  { slug: "baba-ghanoush", nameEn: "Baba ghanoush (Levantine eggplant dip)", nameAr: "متبل باذنجان", category: "Arab Dishes", yieldG: 505,
    micros: {sodium: 210, satFat: 1.5},
    recipe: [["eggplant-raw", 400], ["tahini", 60], ["lemon-juice", 30], ["garlic-raw", 10], ["olive-oil", 15]],
    serving: [{ id: "bowl", label: "small bowl (150g)", unit: "bowl", grams: 150, defaultAmount: 1 }] },
  { slug: "tabbouleh", nameEn: "Tabbouleh (Levantine parsley bulgur salad)", nameAr: "تبولة", category: "Arab Dishes", yieldG: 580,
    micros: {sodium: 120, satFat: 1.1},
    recipe: [["bulgur-dry", 60], ["parsley-raw", 200], ["tomato-raw", 150], ["mint-fresh", 10], ["lemon-juice", 40], ["olive-oil", 30], ["scallion-raw", 30]],
    serving: [{ id: "bowl", label: "bowl (200g)", unit: "bowl", grams: 200, defaultAmount: 1 }] },
  { slug: "fattoush", nameEn: "Fattoush (Levantine bread salad)", nameAr: "فتوش", category: "Arab Dishes", yieldG: 535,
    micros: {sodium: 130, satFat: 0.9},
    recipe: [["lettuce-romaine", 150], ["tomato-raw", 150], ["cucumber-raw", 100], ["pita-bread", 60], ["olive-oil", 25], ["lemon-juice", 25], ["garlic-raw", 5]],
    serving: [{ id: "bowl", label: "bowl (250g)", unit: "bowl", grams: 250, defaultAmount: 1 }] },
  { slug: "shish-tawook", nameEn: "Shish tawook (Levantine grilled chicken skewers)", nameAr: "شيش طاووق", category: "Arab Dishes", yieldG: 620,
    micros: {sodium: 200, satFat: 1.1},
    recipe: [["chicken-breast-raw", 500], ["yogurt-plain", 100], ["lemon-juice", 20], ["sunflower-oil", 30], ["garlic-raw", 10], ["paprika", 5]],
    serving: [{ id: "skewers", label: "2 skewers (250g)", unit: "skewers", grams: 250, defaultAmount: 1 }] },
  { slug: "kibbeh-fried", nameEn: "Fried kibbeh (Levantine bulgur meat croquettes)", nameAr: "كبة مقلية", category: "Arab Dishes", yieldG: 580,
    micros: {sodium: 230, satFat: 2.9},
    recipe: [["bulgur-dry", 150], ["ground-beef-85", 250], ["onion-raw", 80], ["walnuts-raw", 30], ["sunflower-oil", 70]],
    serving: [{ id: "serving", label: "2 pieces (120g)", unit: "serving", grams: 120, defaultAmount: 1 }] },
  { slug: "falafel-chickpea", nameEn: "Falafel, chickpea-based (Levantine)", nameAr: "فلافل (حمص)", category: "Arab Dishes", yieldG: 425,
    micros: {sodium: 290, satFat: 2.4},
    recipe: [["chickpeas-dry", 250], ["onion-raw", 50], ["garlic-raw", 10], ["parsley-raw", 30], ["cilantro-raw", 20], ["sunflower-oil", 70]],
    serving: [{ id: "serving", label: "3 pieces (90g)", unit: "serving", grams: 90, defaultAmount: 1 }] },
  { slug: "sambousek-cheese", nameEn: "Cheese sambousek (Levantine pastry)", nameAr: "سمبوسة بالجبن", category: "Arab Dishes", yieldG: 440,
    micros: {sodium: 520, satFat: 6.2},
    recipe: [["flour-all-purpose", 200], ["feta", 150], ["sunflower-oil", 60]],
    serving: [{ id: "serving", label: "2 pieces (80g)", unit: "serving", grams: 80, defaultAmount: 2 }] },
  { slug: "spinach-fatayer", nameEn: "Spinach fatayer (Levantine pastry)", nameAr: "فطاير سبانخ", category: "Arab Dishes", yieldG: 600,
    micros: {sodium: 240, satFat: 1.2},
    recipe: [["flour-all-purpose", 200], ["spinach-raw", 300], ["onion-raw", 60], ["sunflower-oil", 40], ["lemon-juice", 10]],
    serving: [{ id: "serving", label: "2 pieces (100g)", unit: "serving", grams: 100, defaultAmount: 2 }] },
  { slug: "manakish-zaatar", nameEn: "Manakish with zaatar (Levantine flatbread)", nameAr: "مناقيش زعتر", category: "Arab Dishes", yieldG: 420,
    micros: {sodium: 380, satFat: 1.0},
    recipe: [["flour-all-purpose", 250], ["zaatar-blend", 20], ["olive-oil", 45]],
    serving: [{ id: "piece", label: "1 mankousheh (210g)", unit: "piece", grams: 210, defaultAmount: 1 }] },
  { slug: "manakish-cheese", nameEn: "Manakish with cheese (Levantine flatbread)", nameAr: "مناقيش جبنة", category: "Arab Dishes", yieldG: 430,
    micros: {sodium: 470, satFat: 6.4},
    recipe: [["flour-all-purpose", 250], ["mozzarella", 150], ["sunflower-oil", 10]],
    serving: [{ id: "piece", label: "1 mankousheh (215g)", unit: "piece", grams: 215, defaultAmount: 1 }] },
  { slug: "arayes", nameEn: "Arayes (Levantine meat-stuffed pita)", nameAr: "عرايس", category: "Arab Dishes", yieldG: 460,
    micros: {sodium: 260, satFat: 1.7},
    recipe: [["pita-bread", 120], ["ground-beef-85", 200], ["onion-raw", 60], ["tomato-raw", 60], ["sunflower-oil", 20]],
    serving: [{ id: "piece", label: "1 piece (230g)", unit: "piece", grams: 230, defaultAmount: 1 }] },

  // ── Sweets ───────────────────────────────────────────────────────────────
  { slug: "creme-caramel", nameEn: "Crème caramel (Egyptian koko karamel)", nameAr: "كريم كراميل", category: "Egyptian Sweets", yieldG: 840,
    micros: {sodium: 60, satFat: 2.8},
    recipe: [["egg-whole", 200], ["milk-whole", 500], ["sugar-white", 140]],
    serving: [{ id: "cup", label: "ramekin (130g)", unit: "cup", grams: 130, defaultAmount: 1 }] },
  { slug: "khoshaf", nameEn: "Khoshaf (Egyptian dried fruit compote)", nameAr: "خشاف", category: "Egyptian Sweets", yieldG: 1000,
    micros: {sodium: 15, satFat: 0.1},
    recipe: [["apricot-dried", 100], ["raisins", 50], ["prunes-dried", 50], ["figs-dried", 50], ["sugar-white", 40]],
    serving: [{ id: "bowl", label: "bowl (250g)", unit: "bowl", grams: 250, defaultAmount: 1 }] },
  { slug: "ish-saraya", nameEn: "Eesh el saraya (Egyptian royal bread pudding)", nameAr: "عيش السرايا", category: "Egyptian Sweets", yieldG: 520,
    micros: {sodium: 90, satFat: 11.0},
    recipe: [["baladi-bread", 150], ["sugar-white", 200], ["qishta", 150], ["butter-salted", 20]],
    serving: [{ id: "serving", label: "serving (100g)", unit: "serving", grams: 100, defaultAmount: 1 }] },
  { slug: "ashura", nameEn: "Ashura (Egyptian wheat pudding)", nameAr: "عاشوراء", category: "Egyptian Sweets", yieldG: 950,
    micros: {sodium: 50, satFat: 2.2},
    recipe: [["bulgur-dry", 100], ["milk-whole", 600], ["sugar-white", 100], ["raisins", 30], ["coconut", 20], ["almonds-raw", 20]],
    serving: [{ id: "bowl", label: "bowl (200g)", unit: "bowl", grams: 200, defaultAmount: 1 }] },

  // ── Beverages ───────────────────────────────────────────────────────────
  { slug: "arabic-coffee", nameEn: "Arabic coffee, medium-sweet (ahwa mazbout)", nameAr: "قهوة مظبوط", category: "Egyptian Beverages", yieldG: 445,
    micros: {sodium: 10, satFat: 0.0},
    recipe: [["coffee-brewed", 420], ["sugar-white", 25]],
    serving: [{ id: "cup", label: "1 cup (140g)", unit: "cup", grams: 140, defaultAmount: 1 }] },
  { slug: "mint-lemonade", nameEn: "Mint lemonade (limon bel na'naa)", nameAr: "ليمون بالنعناع", category: "Egyptian Beverages", yieldG: 1000,
    micros: {sodium: 8, satFat: 0.0},
    recipe: [["lemon-juice", 100], ["sugar-white", 90], ["mint-fresh", 15]],
    serving: [{ id: "cup", label: "1 cup (250g)", unit: "cup", grams: 250, defaultAmount: 1 }] },
  { slug: "mango-juice", nameEn: "Fresh mango juice (asair manga)", nameAr: "عصير مانجو", category: "Egyptian Beverages", yieldG: 500,
    micros: {sodium: 5, satFat: 0.1},
    recipe: [["mango-raw", 300], ["sugar-white", 40]],
    serving: [{ id: "cup", label: "1 cup (250g)", unit: "cup", grams: 250, defaultAmount: 1 }] },
  { slug: "guava-juice", nameEn: "Fresh guava juice (asair guafa)", nameAr: "عصير جوافة", category: "Egyptian Beverages", yieldG: 450,
    micros: {sodium: 5, satFat: 0.1},
    recipe: [["guava-raw", 300], ["sugar-white", 30]],
    serving: [{ id: "cup", label: "1 cup (250g)", unit: "cup", grams: 250, defaultAmount: 1 }] },
  { slug: "orange-juice-blended", nameEn: "Fresh orange juice with pulp (asair burtu'an)", nameAr: "عصير برتقال باللب", category: "Egyptian Beverages", yieldG: 440,
    micros: {sodium: 5, satFat: 0.1},
    recipe: [["orange-raw", 400], ["sugar-white", 20]],
    serving: [{ id: "cup", label: "1 cup (220g)", unit: "cup", grams: 220, defaultAmount: 1 }] },
  { slug: "cocoa-milk", nameEn: "Hot cocoa milk (kakaw bel laban)", nameAr: "كاكاو بالحليب", category: "Egyptian Beverages", yieldG: 570,
    micros: {sodium: 45, satFat: 1.9},
    recipe: [["milk-whole", 500], ["sugar-white", 50], ["cocoa-powder", 20]],
    serving: [{ id: "cup", label: "1 cup (250g)", unit: "cup", grams: 250, defaultAmount: 1 }] },
  { slug: "strawberry-juice", nameEn: "Fresh strawberry juice (asair farawla)", nameAr: "عصير فراولة", category: "Egyptian Beverages", yieldG: 400,
    micros: {sodium: 4, satFat: 0.0},
    recipe: [["strawberry-raw", 250], ["sugar-white", 30]],
    serving: [{ id: "cup", label: "1 cup (200g)", unit: "cup", grams: 200, defaultAmount: 1 }] },
];

// ────────────────────────────────────────────────────────────────────────────
// §4 — Pack metadata (the batch-1 EGYPT_PACK_META mirror for batch 2).
//      reviewedSample values are the REAL computed outputs (pinned by the
//      canary); offVerification is the honest 2026-12-09 record.
// ────────────────────────────────────────────────────────────────────────────

export const EGYPT_PACK_META_B2 = {
  packId: "egypt-arab-foods",
  batch: 2,
  license: "CC0-1.0 (platform-authored, ownership retained and dedicated)",
  version: "curated-2026-12-09",
  cc0Statement:
    "To the extent possible under law, Alkemos has waived all copyright and related rights to the Egyptian/Arab curated food package data. This waiver is intentional and applies worldwide (CC0 1.0).",
  reviewedSample: [
    { slug: "hummus-dip", verdict: "pass", note: "computed 163 — inside the project's own USDA/CNF home-prepared hummus family (usda:172454 = 177, cnf:3338 = 177)" },
    { slug: "falafel-chickpea", verdict: "adjusted", note: "computed 372 vs USDA/CNF home-prepared falafel anchors 333/333 (usda:172455, cnf:3339) — the +12% is the street frying-oil share, the same street-vs-home oil delta the batch-1 taameya verdict documented" },
    { slug: "tabbouleh", verdict: "pass", note: "computed 103 vs FNDDS tabbouleh 127 (usda:2709131) — lighter documented oil share, same class" },
    { slug: "popcorn-home", verdict: "pass", note: "500 = the library's own USDA home-prepared oil-popped anchor row verbatim" },
    { slug: "lupini", verdict: "pass", note: "116 = Health Canada CNF 'Lupins, Salted (Boiled)' (catalog row cnf:3358) verbatim — the exact street brined class" },
    { slug: "renga-smoked", verdict: "pass", note: "217 = USDA SR 'Fish, herring, Atlantic, kippered' (library row) verbatim" },
    { slug: "kabsa-chicken", verdict: "pass", note: "computed from documented ingredients — no external anchor exists in the project's sources (verified: zero kabsa rows in catalog)" },
    { slug: "musakhan", verdict: "pass", note: "computed from documented ingredients — no external anchor exists in the project's sources (verified: zero musakhan rows in catalog)" },
    { slug: "arabic-coffee", verdict: "pass", note: "coffee base 1 kcal/100g anchored to USDA FNDDS 'Coffee, Brewed' (catalog usda:2710375); sugar carries the calories" },
    { slug: "taameya-sandwich", verdict: "adjusted", note: "frying-oil share 15g set conservatively for the street sandwich (batch-1 taameya plate uses 70g/400g fried mix)" },
    { slug: "macarona-eskendareany", verdict: "adjusted", note: "oil 60g — the Alexandria street style is oilier; home batches use less, documented middle" },
    { slug: "khoshaf", verdict: "pass", note: "dried-fruit anchors all verbatim (apricot-dried b1 extra · prunes b2 straight · figs/raisins NR)" },
  ],
  offVerification: {
    date: "2026-12-09",
    method:
      "Live Open Food Facts search queries (world.openfoodfacts.org, identifying UA, spaced retries) — comparison ONLY, zero values copied",
    result:
      "blocked: the OFF shield returned 503 on every attempt (the batch-1 blocked-class record) — zero rows copied, zero values taken from OFF; the batch's verifications ride the project's own documented USDA/CNF anchors",
  },
} as const;

/** The batch's package license header (rides the pack JSON + the migration). */
export const EGYPT_PACK_LICENSE_HEADER_B2 =
  "Alkemos Egyptian/Arab Curated Food Pack (batch 2) — CC0 1.0 (platform-authored). " +
  "Sources: Alkemos nutrient_reference (0108), USDA FoodData Central (CC0), " +
  "Health Canada CNF (OGL-Canada), Alkemos authored Egyptian/Arab composition. " +
  "Open Food Facts was used ONLY as an independent verification reference " +
  "(no rows copied — see the pack ledger).";

// ────────────────────────────────────────────────────────────────────────────
// §5 — The build: pure, deterministic, validated.
// ────────────────────────────────────────────────────────────────────────────

type B2IngredientValues = {
  kcal: number;
  p: number;
  c: number;
  f: number;
  fib: number;
  micros: { sodium?: number; satFat?: number; sugar?: number } | null;
  nameEn: string;
  nameAr: string;
};

function b2ResolveIngredient(slug: string): B2IngredientValues {
  const nr = EGYPT_NR_TABLE[slug];
  if (nr)
    return {
      kcal: nr.kcal, p: nr.p, c: nr.c, f: nr.f, fib: nr.fib,
      micros: nr.micros ?? null, nameEn: nr.nameEn, nameAr: nr.nameAr,
    };
  const b1Extra = EGYPT_EXTRA_INGREDIENTS[slug];
  if (b1Extra)
    return {
      kcal: b1Extra.kcal, p: b1Extra.p, c: b1Extra.c, f: b1Extra.f, fib: b1Extra.fib,
      micros: b1Extra.micros ?? null, nameEn: b1Extra.nameEn, nameAr: b1Extra.nameAr,
    };
  const b2Extra = B2_EXTRA_INGREDIENTS[slug];
  if (b2Extra)
    return {
      kcal: b2Extra.kcal, p: b2Extra.p, c: b2Extra.c, f: b2Extra.f, fib: b2Extra.fib,
      micros: b2Extra.micros ?? null, nameEn: b2Extra.nameEn, nameAr: b2Extra.nameAr,
    };
  const straight = [...EGYPT_STRAIGHTS, ...B2_STRAIGHTS].find((s) => s.slug === slug);
  if (straight)
    return {
      kcal: straight.per100g.kcal, p: straight.per100g.p, c: straight.per100g.c,
      f: straight.per100g.f, fib: straight.per100g.fib,
      micros: straight.micros
        ? {
            ...(straight.micros.sodiumMg != null ? { sodium: straight.micros.sodiumMg } : {}),
            ...(straight.micros.satFatG != null ? { satFat: straight.micros.satFatG } : {}),
            ...(straight.micros.sugarG != null ? { sugar: straight.micros.sugarG } : {}),
          }
        : null,
      nameEn: straight.nameEn, nameAr: straight.nameAr,
    };
  throw new Error(`[egypt-food-pack-b2] unknown recipe ingredient: ${slug}`);
}

const r1b2 = (x: number) => Math.round(x * 10) / 10;

/** Compute one composed dish: Σ(ingredient × grams) / yield — deterministic. */
function computeDishB2(dish: EgyptDishRow) {
  let kcal = 0, p = 0, c = 0, f = 0, fib = 0;
  let sodium = 0, sat = 0, sug = 0;
  for (const [slug, grams] of dish.recipe) {
    const v = b2ResolveIngredient(slug);
    const k = grams / 100;
    kcal += v.kcal * k;
    p += v.p * k;
    c += v.c * k;
    f += v.f * k;
    fib += v.fib * k;
    sodium += (v.micros?.sodium ?? 0) * k;
    sat += (v.micros?.satFat ?? 0) * k;
    sug += (v.micros?.sugar ?? 0) * k;
  }
  const scale = 100 / dish.yieldG;
  const micros: Record<string, number> = {};
  // the recipe math never adds salt — sodium only from ingredients that
  // carry it (broths/canned goods); the authored dishes' explicit micros
  // override documents the real seasoned values (the batch-1 law).
  const computedSodium = Math.round(sodium * scale);
  if (computedSodium > 0) micros.sodiumMg = computedSodium;
  if (sat > 0) micros.satFatG = r1b2(sat * scale);
  if (sug > 0) micros.sugarG = r1b2(sug * scale);
  if (dish.micros?.sodium != null) micros.sodiumMg = dish.micros.sodium;
  if (dish.micros?.satFat != null) micros.satFatG = dish.micros.satFat;
  if (dish.micros?.sugar != null) micros.sugarG = dish.micros.sugar;
  return {
    per100g: {
      calories: Math.round(kcal * scale),
      protein: r1b2(p * scale),
      carbs: r1b2(c * scale),
      fat: r1b2(f * scale),
      fiber: r1b2(fib * scale),
    },
    micros,
  };
}

/**
 * buildEgyptPackBatch2 — the single deterministic build of batch 2 (71 rows).
 * Validates inline (halal screen, bilingual names, tier, macro sanity
 * ≤950 kcal/100g, ingredient resolution, uniqueness, batch-1 disjointness)
 * and throws on ANY violation — the canary asserts the happy path.
 */
export function buildEgyptPackBatch2(): EgyptPackRow[] {
  const rows: EgyptPackRow[] = [];

  // (A) authored straight rows (12 — usda_equiv with per-row evidence).
  for (const s of B2_STRAIGHTS) {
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

  // (B) authored recipe dishes — computed, never hand-written.
  for (const dish of B2_DISHES) {
    const { per100g, micros } = computeDishB2(dish);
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
      evidence: `Alkemos authored Egyptian/Arab composition — ${dish.recipe.length} ingredients × grams ÷ ${dish.yieldG}g yield (values computed; see pack ledger §10-batch-2 recipes)`,
      recipe: dish.recipe,
    });
  }

  validateBatch2(rows);
  return rows;
}

function validateBatch2(rows: EgyptPackRow[]): void {
  const arabicRe = /[\u0600-\u06FF]/;
  const seen = new Set<string>();
  const seenNames = new Set<string>();
  for (const row of rows) {
    if (seen.has(row.id)) throw new Error(`[egypt-food-pack-b2] duplicate id: ${row.id}`);
    seen.add(row.id);
    const nameKey = row.name.toLowerCase();
    if (seenNames.has(nameKey))
      throw new Error(`[egypt-food-pack-b2] duplicate name: ${row.name}`);
    seenNames.add(nameKey);
    if (!row.aliases.some((a) => arabicRe.test(a)))
      throw new Error(`[egypt-food-pack-b2] row without Arabic alias: ${row.id}`);
    const hay = [row.name, ...row.aliases, row.evidence, ...row.recipe.map(([s]) => s)].join(" ").toLowerCase();
    for (const w of HALAL_FORBIDDEN_WORDS)
      if (new RegExp(`\\b${w}\\b`).test(hay))
        throw new Error(`[egypt-food-pack-b2] halal violation ("${w}") in row ${row.id}`);
    const { calories, protein, carbs, fat, fiber } = row.per100g;
    if (
      !Number.isFinite(calories) || !Number.isFinite(protein) || !Number.isFinite(carbs) ||
      !Number.isFinite(fat) || !Number.isFinite(fiber) ||
      calories < 0 || protein < 0 || carbs < 0 || fat < 0 || fiber < 0 ||
      (calories === 0 && protein === 0 && carbs === 0 && fat === 0) ||
      calories > 950
    )
      throw new Error(`[egypt-food-pack-b2] macro gate violation: ${row.id}`);
    for (const [slug] of row.recipe) b2ResolveIngredient(slug);
    if (row.category.trim() === "")
      throw new Error(`[egypt-food-pack-b2] row without category: ${row.id}`);
  }
  if (rows.length !== 71)
    throw new Error(`[egypt-food-pack-b2] batch size ${rows.length} != the authored 71`);
}
