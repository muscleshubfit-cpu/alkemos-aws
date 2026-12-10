"use client";

/**
 * CatalogFoodDetailClient.tsx — FOODS-LIBRARY-COMPLETION (2026-12-09):
 * the shared (EN/AR) client surface of a catalog food's detail page.
 *
 * What it renders (the user's library requirements, one surface):
 *   - the bilingual names (Latin name + the pack rows' Arabic name)
 *   - per-100g reference (calories/protein/carbs/fat + FIBER when documented)
 *   - THE GRAMS CALCULATOR (slider + input + presets + serving options →
 *     calories/macros/fiber for any gram amount from 1 g up)
 *   - the data SOURCE and its accuracy tier — per record, upfront
 *     (USDA / Health Canada CNF / Open Food Facts / Alkemos curated packs)
 *   - micronutrients when the row documents them, the barcode when present
 *   - the authored recipe + evidence for the Egypt/Arab pack's composed
 *     dishes (transparency: the values are COMPUTED from exactly this)
 *   - links into the existing nutrition tools (diary / meal planner) and
 *     the methodology + data-credits pages — zero auth gates on the page.
 *
 * Design: the foods family's Apple-clean tokens (white cards #f5f5f7,
 * the macro color quartet, rounded-3xl) — same as the curated detail page.
 */
import { useMemo, useState } from "react";
import Link from "next/link";
import { Calculator, ChevronDown, ChevronUp, Utensils, Pizza } from "lucide-react";
// FOODS-UNIFY-INPLACE-ADD (2026-12-11): the detail page's two tool
// actions now ADD IN PLACE — the SAME panel + the ONE mapping module
// every food surface uses (the unify law).
import { InPlaceAddPanel } from "@/components/foods/InPlaceAddPanel";
import { catalogDetailToAddRow } from "@/lib/foods-add-shared";
import { SiteHeader } from "@/components/SiteHeader";
import {
  CATALOG_SOURCE_GROUPS,
  CATALOG_TIER_LABELS,
} from "@/lib/foods-shared";
import type { CatalogFoodPageData } from "@/lib/catalog-food-detail";

const MICRO_LABELS: Array<{ key: string; ar: string; en: string }> = [
  { key: "sodiumMg", ar: "صوديوم", en: "Sodium" },
  { key: "satFatG", ar: "دهون مشبعة", en: "Saturated fat" },
  { key: "sugarG", ar: "سكريات", en: "Sugars" },
  { key: "calciumMg", ar: "كالسيوم", en: "Calcium" },
  { key: "ironMg", ar: "حديد", en: "Iron" },
  { key: "potassiumMg", ar: "بوتاسيوم", en: "Potassium" },
  { key: "magnesiumMg", ar: "مغنيسيوم", en: "Magnesium" },
  { key: "zincMg", ar: "زنك", en: "Zinc" },
  { key: "vitaminCMg", ar: "فيتامين C", en: "Vitamin C" },
  { key: "vitaminB12Mcg", ar: "فيتامين B12", en: "Vitamin B12" },
  { key: "vitaminAMcg", ar: "فيتامين A", en: "Vitamin A" },
  { key: "folateMcg", ar: "فولات", en: "Folate" },
  { key: "vitaminB6Mg", ar: "فيتامين B6", en: "Vitamin B6" },
  { key: "cholesterolMg", ar: "كوليسترول", en: "Cholesterol" },
  { key: "caffeineMg", ar: "كافيين", en: "Caffeine" },
];

export default function CatalogFoodDetailClient({
  lang,
  base,
  food,
}: {
  lang: "en" | "ar";
  base: string;
  food: CatalogFoodPageData;
}) {
  const isAr = lang === "ar";
  const [grams, setGrams] = useState<number>(food.defaultGrams ?? 100);
  const [showRecipe, setShowRecipe] = useState(false);
  // FOODS-UNIFY-INPLACE-ADD: which tool panel is open on this page
  // ("diary" | "meal" | null) — one at a time.
  const [adding, setAdding] = useState<"diary" | "meal" | null>(null);

  const group = CATALOG_SOURCE_GROUPS.find((g) => g.id === food.sourceGroupId);
  const tierLabel = CATALOG_TIER_LABELS[food.accuracyTier];

  const nutrition = useMemo(() => {
    if (!grams || grams <= 0 || Number.isNaN(grams)) return null;
    const f = grams / 100;
    return {
      grams,
      calories: Math.round(food.per100g.calories * f),
      protein: Math.round(food.per100g.protein * f * 10) / 10,
      carbs: Math.round(food.per100g.carbs * f * 10) / 10,
      fat: Math.round(food.per100g.fat * f * 10) / 10,
      ...(food.fiber != null
        ? { fiber: Math.round(food.fiber * f * 10) / 10 }
        : {}),
    };
  }, [grams, food]);

  const presets = useMemo(() => {
    const fromServings =
      (food.servingOptions ?? [])
        .filter((s) => s.id !== "g" && s.grams >= 5)
        .map((s) => s.grams) ?? [];
    return [...new Set([...fromServings, 50, 100, 150, 200])].slice(0, 6);
  }, [food]);

  const micros = food.micros ?? null;
  const otherAliases = food.aliases.filter(
    (a) => a !== food.arabicName && a !== food.name,
  );

  return (
    <div className="min-h-screen bg-white text-[#1d1d1f]" dir={isAr ? "rtl" : "ltr"}>
      <SiteHeader variant="landing" />

      <main className="mx-auto max-w-4xl px-4 py-8 md:py-12">
        {/* Breadcrumb */}
        <nav
          aria-label="breadcrumb"
          className="mb-6 flex flex-wrap items-center gap-1.5 text-sm text-[#6e6e73]"
        >
          <Link href={isAr ? "/ar" : "/"} className="hover:text-[#0071e3]">
            {isAr ? "الرئيسية" : "Home"}
          </Link>
          <span className="text-[#d2d2d7]">›</span>
          <Link href={`${base}/foods`} className="hover:text-[#0071e3]">
            {isAr ? "الأطعمة" : "Foods"}
          </Link>
          <span className="text-[#d2d2d7]">›</span>
          <Link
            href={`${base}/foods?tab=catalog`}
            className="hover:text-[#0071e3]"
          >
            {isAr ? "الكتالوج المفتوح" : "Open catalog"}
          </Link>
          <span className="text-[#d2d2d7]">›</span>
          <span className="font-medium text-[#1d1d1f]">
            {isAr ? food.arabicName ?? food.name : food.name}
          </span>
        </nav>

        {/* Header card */}
        <div className="mt-6 grid gap-8 md:grid-cols-2">
          <div className="rounded-3xl bg-[#f5f5f7] p-6 md:p-8">
            {/* Source + accuracy + category badges — per RECORD, upfront */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#0071e3]/10 px-3 py-1 text-xs font-medium text-[#0071e3]">
                {isAr ? group?.ar ?? "كتالوج" : group?.en ?? "Catalog"}
              </span>
              {tierLabel && (
                <span className="rounded-full bg-[#34c759]/10 px-3 py-1 text-xs font-medium text-[#1d4ed8]">
                  {isAr ? tierLabel.ar : tierLabel.en}
                </span>
              )}
              {food.category && (
                <span
                  className="rounded-full bg-[#6e6e73]/10 px-3 py-1 text-xs font-medium text-[#6e6e73]"
                  dir="auto"
                >
                  {food.category}
                </span>
              )}
            </div>

            <h1 className="mt-4 text-3xl font-semibold tracking-tight md:text-4xl" dir="auto">
              {isAr ? food.arabicName ?? food.name : food.name}
            </h1>
            {food.arabicName && (
              <p className="mt-1 text-base font-normal text-[#6e6e73]" dir={isAr ? "ltr" : "rtl"}>
                {isAr ? food.name : food.arabicName}
              </p>
            )}
            {food.brand && (
              <p className="mt-1 text-sm text-[#6e6e73]" dir="auto">
                {food.brand}
              </p>
            )}
            {otherAliases.length > 0 && (
              <p className="mt-2 text-xs text-[#6e6e73]" dir="auto">
                {isAr ? "يعرف أيضًا باسم: " : "Also known as: "}
                {otherAliases.slice(0, 4).join(" · ")}
              </p>
            )}

            {/* Per-100g reference grid */}
            <div className="mt-4">
              <p className="text-xs font-medium text-[#6e6e73]">
                {isAr ? "القيم الغذائية لكل 100 جم:" : "Nutrition per 100g:"}
              </p>
              <div className="mt-2 grid grid-cols-5 gap-2">
                <div className="rounded-lg bg-white p-2 text-center">
                  <p className="text-sm font-semibold text-[#0071e3]">{food.per100g.calories}</p>
                  <p className="text-[10px] font-normal text-[#6e6e73]">{isAr ? "سعرة" : "kcal"}</p>
                </div>
                <div className="rounded-lg bg-white p-2 text-center">
                  <p className="text-sm font-semibold text-[#34c759]">
                    {isAr ? `${food.per100g.protein} جم` : `${food.per100g.protein}g`}
                  </p>
                  <p className="text-[10px] font-normal text-[#6e6e73]">{isAr ? "بروتين" : "Protein"}</p>
                </div>
                <div className="rounded-lg bg-white p-2 text-center">
                  <p className="text-sm font-semibold text-[#ff9500]">
                    {isAr ? `${food.per100g.carbs} جم` : `${food.per100g.carbs}g`}
                  </p>
                  <p className="text-[10px] font-normal text-[#6e6e73]">{isAr ? "كربوهيدرات" : "Carbs"}</p>
                </div>
                <div className="rounded-lg bg-white p-2 text-center">
                  <p className="text-sm font-semibold text-[#ff3b30]">
                    {isAr ? `${food.per100g.fat} جم` : `${food.per100g.fat}g`}
                  </p>
                  <p className="text-[10px] font-normal text-[#6e6e73]">{isAr ? "دهون" : "Fat"}</p>
                </div>
                <div className="rounded-lg bg-white p-2 text-center">
                  <p className="text-sm font-semibold text-[#8b5cf6]">
                    {food.fiber != null ? (isAr ? `${food.fiber} جم` : `${food.fiber}g`) : "—"}
                  </p>
                  <p className="text-[10px] font-normal text-[#6e6e73]">{isAr ? "ألياف" : "Fiber"}</p>
                </div>
              </div>
            </div>

            {/* Serving options */}
            {food.servingOptions && food.servingOptions.length > 0 && (
              <div className="mt-4 rounded-2xl bg-white p-3">
                <p className="text-xs font-medium text-[#6e6e73]">
                  {isAr ? "حصص التقديم" : "Serving options"}
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {food.servingOptions.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setGrams(s.grams)}
                      className={`rounded-full px-3 py-1 text-xs font-medium transition-all ${
                        grams === s.grams
                          ? "bg-[#1d1d1f] text-white"
                          : "bg-[#f5f5f7] text-[#6e6e73] hover:text-[#1d1d1f]"
                      }`}
                      dir="auto"
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* The grams calculator */}
        <section className="mt-10 rounded-3xl bg-[#f5f5f7] p-6 md:p-8">
          <h2 className="flex items-center gap-2 text-xl font-semibold tracking-tight">
            <Calculator className="h-5 w-5 text-[#0071e3]" />
            {isAr ? "حاسبة القيم الغذائية حسب الوزن" : "Nutrition calculator by weight"}
          </h2>
          <p className="mt-1 text-sm font-normal text-[#6e6e73]">
            {isAr
              ? "أدخل أي كمية بالجرام — من 1 جم فأكثر — فتُحسب السعرات والماكروز والألياف للكمية التي أدخلتها (قيم كل 100 جم أعلاه مرجع القياس)."
              : "Enter any gram amount — from 1 g up — and calories, macros and fiber are computed for the amount you entered (the per-100g values above are the measuring reference)."}
          </p>

          <div className="mt-6">
            <label className="block text-sm font-medium text-[#1d1d1f]" htmlFor="catalog-grams-input">
              {isAr ? "الجرامات" : "Grams"}
            </label>
            {/* TOOL-SERVING-TRUTH: the calculator's starting amount is
                the DOCUMENTED serving when the record carries one; when
                the source documents none, 100g is the CALCULATION BASIS
                ONLY (the per-100g reference above) — stated as such,
                never presented as a serving. */}
            <p className="mt-1 text-xs text-[#6e6e73]">
              {food.defaultGrams != null
                ? isAr
                  ? `الحصة الموثقة في المصدر: ${food.defaultGrams} جم — نقطة البدء.`
                  : `Documented serving in the source: ${food.defaultGrams}g — the starting point.`
                : isAr
                  ? "لا حصة موثقة في المصدر — الكمية المبدئية 100 جم أساس حسابي فقط (القيم لكل 100 جم)؛ أدخل كميتك."
                  : "No documented serving in the source — the starting 100g is a calculation basis only (values are per 100g); enter your amount."}
            </p>
            <div className="mt-2 flex items-center gap-3">
              <input
                id="catalog-grams-input"
                type="range"
                min="5"
                max="500"
                step="5"
                value={Math.min(grams, 500)}
                onChange={(e) => setGrams(Number(e.target.value))}
                className="flex-1 accent-[#0071e3]"
              />
              <input
                type="number"
                value={grams}
                onChange={(e) => setGrams(Math.max(0, Number(e.target.value)))}
                min="0"
                className="w-24 rounded-lg border border-[#d2d2d7] bg-white px-3 py-2 text-sm font-semibold outline-none focus:border-[#0071e3]"
              />
              <span className="text-sm font-normal text-[#6e6e73]">{isAr ? "جم" : "g"}</span>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {presets.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGrams(g)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition-all ${
                    grams === g
                      ? "bg-[#1d1d1f] text-white"
                      : "bg-white text-[#6e6e73] hover:text-[#1d1d1f]"
                  }`}
                >
                  {g}
                  {isAr ? " جم" : "g"}
                </button>
              ))}
            </div>
          </div>

          {nutrition && (
            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
              <div className="rounded-2xl bg-[#1d1d1f] p-4 text-center text-white">
                <p className="text-2xl font-semibold">{nutrition.calories}</p>
                <p className="mt-0.5 text-[10px] font-normal text-gray-400">
                  {isAr ? "سعرة حرارية" : "Calories"}
                </p>
              </div>
              <div className="rounded-2xl bg-white p-4 text-center">
                <p className="text-2xl font-semibold text-[#34c759]">
                  {isAr ? `${nutrition.protein} جم` : `${nutrition.protein}g`}
                </p>
                <p className="mt-0.5 text-[10px] font-normal text-[#6e6e73]">{isAr ? "بروتين" : "Protein"}</p>
              </div>
              <div className="rounded-2xl bg-white p-4 text-center">
                <p className="text-2xl font-semibold text-[#ff9500]">
                  {isAr ? `${nutrition.carbs} جم` : `${nutrition.carbs}g`}
                </p>
                <p className="mt-0.5 text-[10px] font-normal text-[#6e6e73]">{isAr ? "كربوهيدرات" : "Carbs"}</p>
              </div>
              <div className="rounded-2xl bg-white p-4 text-center">
                <p className="text-2xl font-semibold text-[#ff3b30]">
                  {isAr ? `${nutrition.fat} جم` : `${nutrition.fat}g`}
                </p>
                <p className="mt-0.5 text-[10px] font-normal text-[#6e6e73]">{isAr ? "دهون" : "Fat"}</p>
              </div>
              <div className="col-span-2 rounded-2xl bg-white p-4 text-center sm:col-span-1">
                <p className="text-2xl font-semibold text-[#8b5cf6]">
                  {nutrition.fiber != null
                    ? isAr
                      ? `${nutrition.fiber} جم`
                      : `${nutrition.fiber}g`
                    : "—"}
                </p>
                <p className="mt-0.5 text-[10px] font-normal text-[#6e6e73]">{isAr ? "ألياف" : "Fiber"}</p>
              </div>
            </div>
          )}
        </section>

        {/* Source & accuracy — the honest record */}
        <section className="mt-10 rounded-3xl bg-[#f5f5f7] p-6 md:p-8">
          <h2 className="text-xl font-semibold tracking-tight">
            {isAr ? "مصدر البيانات ودقتها" : "Data source & accuracy"}
          </h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl bg-white p-4">
              <p className="text-xs font-medium text-[#6e6e73]">
                {isAr ? "المصدر" : "Source"}
              </p>
              <p className="mt-1 text-sm font-semibold">
                {isAr ? group?.ar ?? "كتالوج Alkemos" : group?.en ?? "Alkemos catalog"}
              </p>
              <p className="mt-1 text-xs text-[#6e6e73]" dir="ltr">
                {food.sourceCode}
              </p>
            </div>
            <div className="rounded-2xl bg-white p-4">
              <p className="text-xs font-medium text-[#6e6e73]">
                {isAr ? "مستوى الدقة" : "Accuracy tier"}
              </p>
              <p className="mt-1 text-sm font-semibold">
                {tierLabel ? (isAr ? tierLabel.ar : tierLabel.en) : `Tier ${food.accuracyTier}`}
              </p>
              <p className="mt-1 text-xs text-[#6e6e73]">
                {isAr
                  ? `الطبقة ${food.accuracyTier} من 4 — كل مصادر الكتالوج وتراخيصها مُسندة في صفحة مصادر البيانات.`
                  : `Tier ${food.accuracyTier} of 4 — every catalog source and its license is credited on the data-credits page.`}
              </p>
            </div>
          </div>
          {food.evidence && (
            <p className="mt-4 rounded-2xl bg-white p-4 text-xs leading-relaxed text-[#6e6e73]" dir="auto">
              {isAr ? "الأساس التوثيقي: " : "Documented basis: "}
              {food.evidence}
            </p>
          )}
          <div className="mt-4 flex flex-wrap gap-3 text-sm">
            <Link
              href={isAr ? "/ar/data-credits" : "/data-credits"}
              className="font-medium text-[#0071e3] hover:underline"
            >
              {isAr ? "مصادر البيانات والتراخيص" : "Data sources & licenses"}
            </Link>
            <Link
              href={isAr ? "/ar/foods/methodology" : "/foods/methodology"}
              className="font-medium text-[#0071e3] hover:underline"
            >
              {isAr ? "كيف تُبنى هذه البيانات" : "How this data is built"}
            </Link>
          </div>
        </section>

        {/* The authored recipe (pack composed dishes only) */}
        {food.recipe && food.recipe.length > 0 && (
          <section className="mt-10 rounded-3xl bg-[#f5f5f7] p-6 md:p-8">
            <h2 className="text-xl font-semibold tracking-tight">
              {isAr ? "الوصفة التي حُسبت منها القيم" : "The recipe behind the values"}
            </h2>
            <p className="mt-1 text-sm text-[#6e6e73]">
              {isAr
                ? "قيم هذا الطبق محسوبة وليست مكتوبة يدويًا: مجموع (قيمة كل مكوّن لكل 100 جم × جراماته) على المخرج المطبوخ — الشفافية الكاملة."
                : "This dish's values are computed, never hand-written: the sum of (each ingredient's per-100g value × its grams) over the cooked yield — full transparency."}
            </p>
            <button
              type="button"
              onClick={() => setShowRecipe(!showRecipe)}
              aria-expanded={showRecipe}
              className="mt-4 inline-flex items-center gap-1 rounded-full bg-white px-4 py-2 text-sm font-medium text-[#0071e3] transition-colors hover:bg-[#f5f5f7]"
            >
              {showRecipe ? (
                <ChevronUp className="h-4 w-4" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-4 w-4" aria-hidden="true" />
              )}
              {isAr ? "المكونات والجرامات" : "Ingredients & grams"}
            </button>
            {showRecipe && (
              <ul className="mt-4 divide-y divide-[#d2d2d7] rounded-2xl bg-white px-4">
                {food.recipe.map((ing) => (
                  <li key={ing.slug} className="flex items-center justify-between gap-3 py-2 text-sm">
                    <span dir="auto">
                      {isAr ? ing.nameAr : ing.nameEn}
                    </span>
                    <span className="font-semibold text-[#1d1d1f]" dir="ltr">
                      {ing.grams}
                      {isAr ? " جم" : " g"}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {/* Micronutrients (when documented) */}
        {micros && Object.keys(micros).length > 0 && (
          <section className="mt-10 rounded-3xl bg-[#f5f5f7] p-6 md:p-8">
            <h2 className="text-xl font-semibold tracking-tight">
              {isAr ? "المغذيات الدقيقة لكل 100 جم (عند توافرها)" : "Micronutrients per 100g (when documented)"}
            </h2>
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
              {MICRO_LABELS.filter((m) => typeof micros[m.key] === "number").map((m) => (
                <div key={m.key} className="rounded-2xl bg-white p-3 text-center">
                  <p className="text-sm font-semibold text-[#1d1d1f]">{micros[m.key]}</p>
                  <p className="text-[10px] text-[#6e6e73]">{isAr ? m.ar : m.en}</p>
                </div>
              ))}
            </div>
            <p className="mt-4 text-xs text-[#6e6e73]">
              {isAr
                ? "تُعرض القيم الموثقة فقط — الغائب يعني غير موثق في المصدر، لا صفرًا."
                : "Only documented values are shown — an absent value means the source did not record it, not zero."}
            </p>
          </section>
        )}

        {/* Barcode + tools */}
        {food.barcode && (
          <section className="mt-10">
            <div className="rounded-3xl bg-[#f5f5f7] p-6">
              <p className="text-xs font-medium text-[#6e6e73]">
                {isAr ? "الباركود" : "Barcode"}
              </p>
              <p className="mt-1 font-mono text-sm" dir="ltr">
                {food.barcode}
              </p>
            </div>
          </section>
        )}

        <section className="mt-10 rounded-3xl bg-[#f5f5f7] p-6 md:p-8">
          <h2 className="text-xl font-semibold tracking-tight">
            {isAr ? "استخدم هذا الطعام في أدواتك" : "Use this food in your tools"}
          </h2>
          {/* FOODS-UNIFY-INPLACE-ADD (2026-12-11, owner order «نفّذ مراجعة
              تصحيحية لتجربة إضافة الأطعمة» item 2): both actions now ADD
              IN PLACE — the SAME panel + the SAME write paths as every
              other food surface (the unify law): addLog's frozen snapshot
              for the diary, the planner's own draft for the meal. The
              ?add= deep link survives only as the anonymous diary ask's
              login hop (LOGIN-FLOW-REPAIR-2 preserved it through login). */}
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setAdding(adding === "diary" ? null : "diary")}
              aria-expanded={adding === "diary"}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#0071e3] px-5 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90"
            >
              <Utensils className="h-4 w-4" aria-hidden="true" />
              {isAr ? "سجّله في يوميتك" : "Log it in your diary"}
            </button>
            <button
              type="button"
              onClick={() => setAdding(adding === "meal" ? null : "meal")}
              aria-expanded={adding === "meal"}
              className="inline-flex items-center gap-1.5 rounded-full bg-white px-5 py-2.5 text-sm font-medium text-[#1d1d1f] transition-colors hover:bg-[#f5f5f7]"
            >
              <Pizza className="h-4 w-4" aria-hidden="true" />
              {isAr ? "ابنِ وجبة" : "Build a meal"}
            </button>
          </div>
          <p className="mt-3 text-xs text-[#6e6e73]">
            {/* TOOL-SERVING-TRUTH: the caption describes the tools'
                behavior precisely and always-truthfully — a documented
                serving fills the amount when the source records one;
                otherwise the tool ASKS. No unconditional «documented
                servings» claim (a g-only row documents a weight basis,
                not a serving). */}
            {isAr
              ? "الإضافة هنا دون مغادرة الصفحة — حصته الموثقة تعبّئ الكمية إن وثّقها المصدر، وإلا فتُطلب منك. بناء الوجبة لا يتطلب حسابًا، والتسجيل في اليومية يتطلب حسابًا مجانيًا (الصنف يبقى محفوظًا في رابط الدخول)."
              : "Adds right here without leaving the page — a documented serving fills the amount when the source records one, otherwise you'll be asked. Building a meal needs no account; logging to the diary needs a free one (the item rides the sign-in link)."}
          </p>
          {adding && (
            <InPlaceAddPanel
              row={catalogDetailToAddRow(food)}
              lang={lang}
              mode={adding}
              origin="detail"
              onClose={() => setAdding(null)}
            />
          )}
        </section>
      </main>
    </div>
  );
}
