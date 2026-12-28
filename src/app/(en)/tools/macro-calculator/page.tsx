"use client";

import { useState } from "react";
import Link from "next/link";
import { useI18n } from "@/lib/i18n";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { AdSenseAd } from "@/components/AdSenseAd";
import { OtherTools } from "@/components/OtherTools";
// Report 15 §5-B1 (owner order 2026-11-12): contextual guides that interpret
// the tool result — pairs from src/lib/tool-article-links.ts (reverse leg
// renders on the article pages from the same source).
import { ToolArticleLinks } from "@/components/ToolArticleLinks";
// ORGANIC-GROWTH-P0-C (docs/organic-growth-system-2026-11-18
// /10-prioritized-execution-roadmap.md): «نتيجتك → خطتك الجاهزة» — the
// result block ends the commercial dead-end (F-4) by offering the four
// ready-made day-plan cells at the level nearest the visitor's number.
import { DietPlanResultBridge } from "@/components/DietPlanResultBridge";
import { LeadCaptureCard } from "@/components/LeadCaptureCard";
import { SaveResultButton } from "@/components/SaveResultButton";
import { ShareButtons } from "@/components/ShareButtons";
import { ReviewInviteCard } from "@/components/ReviewInviteCard";
import { ToolReferenceContent } from "@/components/ToolReferenceContent";
import { ToolQuickAnswer } from "@/components/ToolQuickAnswer";
import { MACRO_CALCULATOR_CONTENT } from "@/lib/content/macro-calculator";
import { fireOncePerSession, trackGa4Event } from "@/lib/analytics";
import { AffiliateStoreSuggestStrip } from "@/components/affiliate-store/AffiliateStoreSuggestStrip";

type DietType = "balanced" | "low_carb" | "high_protein" | "keto" | "low_fat";

const DIET_PRESETS: Record<DietType, { protein: number; carbs: number; fat: number; label_ar: string; label_en: string }> = {
  balanced: { protein: 30, carbs: 40, fat: 30, label_ar: "متوازن", label_en: "Balanced" },
  low_carb: { protein: 40, carbs: 20, fat: 40, label_ar: "قليل الكربوهيدرات", label_en: "Low Carb" },
  high_protein: { protein: 45, carbs: 35, fat: 20, label_ar: "عالي البروتين", label_en: "High Protein" },
  keto: { protein: 25, carbs: 5, fat: 70, label_ar: "كيتو", label_en: "Keto" },
  low_fat: { protein: 35, carbs: 55, fat: 10, label_ar: "قليل الدهون", label_en: "Low Fat" },
};

export default function MacroCalculatorPage() {
  const { lang } = useI18n();
  const isAr = lang === "ar";

  const [calories, setCalories] = useState("");
  const [diet, setDiet] = useState<DietType>("balanced");
  // ORGANIC-GROWTH-P0-C: `cal` snapshots the number the CURRENT result was
  // computed from (the raw `calories` input can be edited afterwards
  // without recalculating — the bridge must never show plan links for a
  // number the visible macros were not computed from).
  const [result, setResult] = useState<{
    cal: number;
    protein_g: number; carbs_g: number; fat_g: number;
    protein_cal: number; carbs_cal: number; fat_cal: number;
  } | null>(null);

  const calculate = () => {
    const cal = parseInt(calories);
    if (!cal || cal <= 0) return;

    const preset = DIET_PRESETS[diet];
    const protein_cal = Math.round(cal * preset.protein / 100);
    const carbs_cal = Math.round(cal * preset.carbs / 100);
    const fat_cal = Math.round(cal * preset.fat / 100);

    setResult({
      cal,
      protein_g: Math.round(protein_cal / 4),
      carbs_g: Math.round(carbs_cal / 4),
      fat_g: Math.round(fat_cal / 9),
      protein_cal, carbs_cal, fat_cal,
    });
    // ORGANIC-GROWTH-P0-G (08-§4): tool_result — REAL computation moment,
    // once per session per tool. tool + lang only (zero PII; geo/source
    // stay GA4-automatic).
    fireOncePerSession("tool_result:macro-calculator", () =>
      trackGa4Event("tool_result", { tool: "macro-calculator", lang }),
    );
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <SiteHeader variant="landing" />
      <main className="mx-auto max-w-2xl px-4 py-12 md:py-16">
        <div className="text-center">
          <h1 className="text-3xl font-semibold tracking-tight md:text-5xl">
            {isAr ? "حاسبة الماكروز" : "Macro Calculator"}
          </h1>
          <p className="mx-auto mt-3 max-w-md text-base font-normal text-[var(--muted-foreground)] md:text-lg">
            {isAr ? "وزّع سعراتك على بروتين وكربوهيدرات ودهون حسب نظامك الغذائي." : "Split your calories into protein, carbs, and fat."}
          </p>
          {/* SEO_GEO_AUDIT_2026-12 §4-3 — answer-first: the key number before the form */}
          <ToolQuickAnswer tool="macro-calculator" />
        </div>

        <div className="mt-10 rounded-3xl bg-[var(--tint)] p-6 md:p-8">
          <div className="mb-6">
            <label className="mb-2 block text-sm font-medium">{isAr ? "السعرات اليومية" : "Daily Calories"}</label>
            <input type="number" value={calories} onChange={(e) => setCalories(e.target.value)} placeholder="2000"
              className="w-full rounded-full border border-[var(--edge)] bg-[var(--card)] px-4 py-2.5 text-base font-normal outline-none focus:border-[var(--chrome-edge)]" />
          </div>

          <div className="mb-6">
            <label className="mb-2 block text-sm font-medium">{isAr ? "نظام غذائي" : "Diet Type"}</label>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(DIET_PRESETS) as DietType[]).map((d) => (
                <button key={d} onClick={() => setDiet(d)}
                  className={`rounded-full px-4 py-2 text-sm font-normal transition-all ${diet === d ? "bg-[var(--text)] text-[var(--bg)]" : "bg-[var(--card)] text-[var(--muted-foreground)]"}`}>
                  {isAr ? DIET_PRESETS[d].label_ar : DIET_PRESETS[d].label_en}
                </button>
              ))}
            </div>
          </div>

          <button onClick={calculate} className="w-full btn-chrome px-6 py-3 text-base">
            {isAr ? "احسب" : "Calculate"}
          </button>
        </div>

        {result && (
          <div className="mt-8 space-y-6">
            <div className="grid grid-cols-3 gap-4">
              <div className="rounded-[var(--radius-chrome)] bg-black p-6 text-center text-white">
                <p className="text-3xl font-semibold tracking-tight">{isAr ? `${result.protein_g} جم` : `${result.protein_g}g`}</p>
                <p className="mt-1 text-xs font-normal text-blue-100">{isAr ? "بروتين" : "Protein"}</p>
                <p className="mt-1 text-xs font-normal text-blue-200">{result.protein_cal} {isAr ? "سعرة" : "cal"}</p>
              </div>
              <div className="rounded-[var(--radius-chrome)] bg-black p-6 text-center text-white">
                <p className="text-3xl font-semibold tracking-tight">{isAr ? `${result.carbs_g} جم` : `${result.carbs_g}g`}</p>
                <p className="mt-1 text-xs font-normal text-gray-400">{isAr ? "كربوهيدرات" : "Carbs"}</p>
                <p className="mt-1 text-xs font-normal text-gray-500">{result.carbs_cal} {isAr ? "سعرة" : "cal"}</p>
              </div>
              <div className="rounded-3xl bg-[var(--muted-foreground)] p-6 text-center text-white">
                <p className="text-3xl font-semibold tracking-tight">{isAr ? `${result.fat_g} جم` : `${result.fat_g}g`}</p>
                <p className="mt-1 text-xs font-normal text-gray-300">{isAr ? "دهون" : "Fat"}</p>
                <p className="mt-1 text-xs font-normal text-gray-400">{result.fat_cal} {isAr ? "سعرة" : "cal"}</p>
              </div>
            </div>

            {/* ORGANIC-GROWTH-P0-C: the result→ready-made-plan bridge —
                inside the FIRST result container (after the value cards,
                before the commercial CTA below: value → free next step →
                the memberships bridge stays where P0-A put it). The two
                result gates of the P0-A split signature are unchanged. */}
            <DietPlanResultBridge
              calories={result.cal}
              lang={lang}
              source="macro-calculator"
            />
          </div>
        )}

        {/* CTA — ORGANIC-GROWTH-P0-A (docs/organic-growth-system-2026-11-18
            /10-prioritized-execution-roadmap.md): the commercial bridge to
            /memberships is now a REAL crawlable <a> that ships in the server
            HTML. It was a result-gated JS button (F-1) — invisible to
            crawlers until a visitor calculated. Same card, same texts, same
            classes; the results container is split AROUND it so the visual
            order after a calculation is unchanged (value first — law 413). */}
        <div className="mt-6 rounded-3xl border border-[var(--edge)] bg-[var(--tint)] p-6 text-center">
          <p className="text-base font-normal text-[var(--text)]">{isAr ? "تحتاج خطة وجبات بهذه الماكروز؟" : "Need a meal plan with these macros?"}</p>
          <Link
            href={isAr ? "/ar/memberships" : "/memberships"}
            className="mt-4 btn-chrome px-6 py-2.5 text-sm"
          >
            {isAr ? "احصل على خطة مخصصة ›" : "Get a personalized plan ›"}
          </Link>
        </div>

        {/* Result follow-ups (save/lead/share) — result-gated as before */}
        {result && (
          <div className="mt-6 space-y-6">
            {/* Save + Download */}
            <SaveResultButton
              toolSlug="macro-calculator"
              title={`Macros: P${result.protein_g}g C${result.carbs_g}g F${result.fat_g}g`}
              resultData={{ ...result, calories, diet }}
            />

            {/* Lead Capture (Email / WhatsApp) — optional */}
            <LeadCaptureCard
              toolSlug="macro-calculator"
              resultSummary={
                isAr
                  ? `السعرات: ${calories} · ${DIET_PRESETS[diet].label_ar} · بروتين: ${result.protein_g} جم · كربوهيدرات: ${result.carbs_g} جم · دهون: ${result.fat_g} جم`
                  : `Calories: ${calories} · ${DIET_PRESETS[diet].label_en} · Protein: ${result.protein_g}g · Carbs: ${result.carbs_g}g · Fat: ${result.fat_g}g`
              }
              resultJson={{ ...result, calories, diet }}
            />

            {/* Share buttons */}
            <div className="rounded-2xl bg-[var(--tint)] p-4">
              <ShareButtons
                path="/tools/macro-calculator"
                title={
                  isAr
                    ? `ماكروزي: بروتين ${result.protein_g} جم · كربوهيدرات ${result.carbs_g} جم · دهون ${result.fat_g} جم | Alkemos`
                    : `My macros: Protein ${result.protein_g}g · Carbs ${result.carbs_g}g · Fat ${result.fat_g}g | Alkemos`
                }
              />
            </div>

            {/* Review invite (SEO-GEO-6.3 §12.22 + §12.24) — always-on slim strip below results, never blocks them */}
            <ReviewInviteCard />

            {/* AdSense */}
            <AdSenseAd format="auto" />
          </div>
        )}

        {/* DELIVERY 0050: other-tools links always visible at the bottom (owner request) */}
        {/* Report 15 §5-B1: «كيف تستخدم نتيجتك» guide strip (marble cards) */}
        {/* ALKEMOS-STORE (VISIBILITY-PREVIEW 2026-11-26): the store's
            suggest strip — honest-empty until PUBLISHED products are
            bound to this tool's surface (tool:macro-calculator); EN only
            (store law §0 — drops out when the UI language is Arabic). */}
        <AffiliateStoreSuggestStrip lang={lang} surfaceType="tool" surfaceKey="macro-calculator" />
        <ToolArticleLinks toolSlug="macro-calculator" />

        <OtherTools current="macro-calculator" />

        {/* Deep reference content — Phase SEO-GEO-6.5 (§12.19 P1-6):
            calculator.net-standard deep content, bilingual, standalone per
            tool (owner law «كل أداة صفحة مستقلة») — replaces legacy block */}
        <ToolReferenceContent content={MACRO_CALCULATOR_CONTENT} />
      </main>


      {/* Access-point fix (2026-09-14): shared marble footer — this
          public page now carries the same persistent link grid as the
          homepage (SiteFooter component). */}
      <SiteFooter />
    </div>
  );
}