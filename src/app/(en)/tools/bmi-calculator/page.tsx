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
import { LeadCaptureCard } from "@/components/LeadCaptureCard";
import { SaveResultButton } from "@/components/SaveResultButton";
import { ShareButtons } from "@/components/ShareButtons";
import { ReviewInviteCard } from "@/components/ReviewInviteCard";
import { ToolReferenceContent } from "@/components/ToolReferenceContent";
import { ToolQuickAnswer } from "@/components/ToolQuickAnswer";
import { BMI_CALCULATOR_CONTENT } from "@/lib/content/bmi-calculator";
// ORGANIC-GROWTH-P1-D (roadmap «جسور السلسلة»): the result→next-tool
// chain bridge — renders inside the FIRST result container, after the
// value cards, before the commercial CTA (value → free next step →
// the memberships bridge stays where P0-A put it).
import { ToolChainResultBridge } from "@/components/ToolChainResultBridge";
import { fireOncePerSession, trackGa4Event } from "@/lib/analytics";
import { AffiliateStoreSuggestStrip } from "@/components/affiliate-store/AffiliateStoreSuggestStrip";

type Unit = "metric" | "imperial";

export default function BMICalculatorPage() {
  const { lang } = useI18n();
  const isAr = lang === "ar";

  const [unit, setUnit] = useState<Unit>("metric");
  const [weight, setWeight] = useState("");
  const [height, setHeight] = useState("");
  const [result, setResult] = useState<{
    bmi: number;
    category: string;
    color: string;
    idealWeightMin: number;
    idealWeightMax: number;
  } | null>(null);
  /* Phase 144 (2026-09-08, live QA finding «silent calculator
   * validation»): the calculate() guard returned silently when the
   * inputs were empty/zero/invalid — the button appeared broken. Now
   * an inline, bilingual, aria-live error tells the user what to fix. */
  const [error, setError] = useState<string | null>(null);

  const calculate = () => {
    setError(null);
    const w = parseFloat(weight);
    const h = parseFloat(height);
    if (!w || !h || w <= 0 || h <= 0) {
      setError(
        isAr
          ? "من فضلك أدخل وزنًا وطولًا صحيحين أكبر من صفر."
          : "Please enter a valid weight and height (greater than zero).",
      );
      setResult(null);
      return;
    }

    let bmi: number;
    let weightKg: number;
    let heightM: number;

    if (unit === "metric") {
      weightKg = w;
      heightM = h / 100;
      bmi = weightKg / (heightM * heightM);
    } else {
      // Imperial: weight in lbs, height in inches
      weightKg = w * 0.453592;
      heightM = (h * 0.0254);
      bmi = weightKg / (heightM * heightM);
    }

    bmi = Math.round(bmi * 10) / 10;

    let category: string;
    let color: string;

    if (bmi < 18.5) {
      category = isAr ? "نقص في الوزن" : "Underweight";
      color = "#ff9500";
    } else if (bmi < 25) {
      category = isAr ? "وزن مثالي" : "Normal weight";
      color = "#34c759";
    } else if (bmi < 30) {
      category = isAr ? "زيادة في الوزن" : "Overweight";
      color = "#ff9500";
    } else {
      category = isAr ? "سمنة" : "Obese";
      color = "#ff3b30";
    }

    // Ideal weight range (BMI 18.5 - 24.9)
    const idealWeightMin = Math.round(18.5 * heightM * heightM * (unit === "metric" ? 1 : 2.20462));
    const idealWeightMax = Math.round(24.9 * heightM * heightM * (unit === "metric" ? 1 : 2.20462));

    setResult({ bmi, category, color, idealWeightMin, idealWeightMax });
    // ORGANIC-GROWTH-P0-G (08-§4): tool_result — REAL computation moment,
    // once per session per tool. tool + lang only (zero PII; geo/source
    // stay GA4-automatic).
    fireOncePerSession("tool_result:bmi-calculator", () =>
      trackGa4Event("tool_result", { tool: "bmi-calculator", lang }),
    );
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <SiteHeader variant="landing" />

      <main className="mx-auto max-w-2xl px-4 py-12 md:py-16">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-3xl font-semibold tracking-tight md:text-5xl">
            {isAr ? "حاسبة مؤشر كتلة الجسم" : "BMI Calculator"}
          </h1>
          <p className="mx-auto mt-3 max-w-md text-base font-normal text-[var(--muted-foreground)] md:text-lg">
            {isAr
              ? "احسب مؤشر كتلة الجسم (BMI) واعرف إن كان وزنك ضمن المعدل الصحي."
              : "Calculate your Body Mass Index (BMI) and check if your weight is healthy."}
          </p>
          {/* SEO_GEO_AUDIT_2026-12 §4-3 — answer-first: the key number before the form */}
          <ToolQuickAnswer tool="bmi-calculator" />
        </div>

        {/* Calculator */}
        <div className="mt-10 rounded-3xl bg-[var(--tint)] p-6 md:p-8">
          {/* Unit toggle */}
          <div className="mb-6">
            <div className="inline-flex rounded-full border border-[var(--edge)] bg-[var(--card)] p-1">
              <button
                onClick={() => setUnit("metric")}
                className={`rounded-full px-5 py-2 text-sm font-normal transition-all ${
                  unit === "metric" ? "bg-[var(--text)] text-[var(--bg)]" : "text-[var(--muted-foreground)]"
                }`}
              >
                {isAr ? "متري (كجم/سم)" : "Metric (kg/cm)"}
              </button>
              <button
                onClick={() => setUnit("imperial")}
                className={`rounded-full px-5 py-2 text-sm font-normal transition-all ${
                  unit === "imperial" ? "bg-[var(--text)] text-[var(--bg)]" : "text-[var(--muted-foreground)]"
                }`}
              >
                {isAr ? "إمبراطوري (رطل/إنش)" : "Imperial (lb/in)"}
              </button>
            </div>
          </div>

          {/* Weight + Height */}
          <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium">
                {isAr ? `الوزن (${unit === "metric" ? "كجم" : "رطل"})` : `Weight (${unit === "metric" ? "kg" : "lb"})`}
              </label>
              <input
                type="number"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                placeholder={unit === "metric" ? "75" : "165"}
                className="w-full rounded-full border border-[var(--edge)] bg-[var(--card)] px-4 py-2.5 text-base font-normal outline-none focus:border-[var(--chrome-edge)]"
              />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium">
                {isAr ? `الطول (${unit === "metric" ? "سم" : "إنش"})` : `Height (${unit === "metric" ? "cm" : "in"})`}
              </label>
              <input
                type="number"
                value={height}
                onChange={(e) => setHeight(e.target.value)}
                placeholder={unit === "metric" ? "175" : "69"}
                className="w-full rounded-full border border-[var(--edge)] bg-[var(--card)] px-4 py-2.5 text-base font-normal outline-none focus:border-[var(--chrome-edge)]"
              />
            </div>
          </div>

          {/* Calculate */}
          <button
            onClick={calculate}
            className="w-full btn-chrome px-6 py-3 text-base"
          >
            {isAr ? "احسب" : "Calculate"}
          </button>

          {/* Phase 144 — inline validation feedback (was silent) */}
          {error && (
            <p
              role="alert"
              className="mt-3 rounded-xl bg-[#ff3b30]/10 px-4 py-2.5 text-center text-sm font-normal text-[#ff3b30]"
            >
              {error}
            </p>
          )}
        </div>

        {/* Results */}
        {result && (
          <div className="mt-8 space-y-6">
            {/* BMI Score */}
            <div className="rounded-[var(--radius-chrome)] bg-black p-8 text-center text-white">
              <p className="text-xs font-normal uppercase tracking-wide text-gray-400">
                {isAr ? "مؤشر كتلة الجسم" : "Your BMI"}
              </p>
              <p className="mt-3 text-5xl font-semibold tracking-tight md:text-6xl">
                {result.bmi}
              </p>
              <p className="mt-3 inline-block rounded-full px-4 py-1 text-sm font-medium" style={{ backgroundColor: `${result.color}20`, color: result.color }}>
                {result.category}
              </p>
            </div>

            {/* BMI Scale */}
            <div className="rounded-3xl bg-[var(--tint)] p-6 md:p-8">
              <h3 className="text-lg font-semibold tracking-tight">
                {isAr ? "مقياس BMI" : "BMI Scale"}
              </h3>
              <div className="mt-4 space-y-2">
                {[
                  { range: isAr ? "أقل من 18.5" : "Below 18.5", label: isAr ? "نقص وزن" : "Underweight", color: "#ff9500", active: result.bmi < 18.5 },
                  { range: "18.5 - 24.9", label: isAr ? "وزن مثالي" : "Normal", color: "#34c759", active: result.bmi >= 18.5 && result.bmi < 25 },
                  { range: "25 - 29.9", label: isAr ? "زيادة وزن" : "Overweight", color: "#ff9500", active: result.bmi >= 25 && result.bmi < 30 },
                  { range: isAr ? "30 فأكثر" : "30 and above", label: isAr ? "سمنة" : "Obese", color: "#ff3b30", active: result.bmi >= 30 },
                ].map((row, i) => (
                  <div
                    key={i}
                    className={`flex items-center justify-between rounded-xl px-4 py-2.5 ${
                      row.active ? "bg-[var(--card)]" : ""
                    }`}
                  >
                    <span className="flex items-center gap-2 text-sm font-normal">
                      <span className="h-3 w-3 rounded-full" style={{ backgroundColor: row.color }} />
                      {row.label}
                    </span>
                    <span className="text-sm font-normal text-[var(--muted-foreground)]">{row.range}</span>
                  </div>
                ))}
              </div>

              {/* Ideal weight */}
              <div className="marble-card mt-6 p-4 text-center">
                <p className="text-sm font-normal text-[var(--muted-foreground)]">
                  {isAr ? "وزنك المثالي" : "Your ideal weight"}
                </p>
                <p className="mt-1 text-xl font-semibold">
                  {result.idealWeightMin} - {result.idealWeightMax} {unit === "metric" ? (isAr ? "كجم" : "kg") : (isAr ? "رطل" : "lb")}
                </p>
              </div>
            </div>

            {/* ORGANIC-GROWTH-P1-D (10-prioritized-execution-roadmap.md):
                the result→calorie-calculator chain bridge — inside the
                FIRST result container (after the value cards, before the
                commercial CTA below: value → free next step → the
                memberships bridge stays where P0-A put it). The two result
                gates of the P0-A split signature are unchanged. */}
            <ToolChainResultBridge
              source="bmi-calculator"
              bmi={result.bmi}
              lang={lang}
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
          <p className="text-base font-normal text-[var(--text)]">
            {isAr
              ? "تحتاج خطة مخصصة للوصول إلى وزنك الصحي؟"
              : "Need a personalized plan to reach a healthy weight?"}
          </p>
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
              toolSlug="bmi-calculator"
              title={`BMI: ${result.bmi} (${result.category})`}
              resultData={result}
            />

            {/* Lead Capture (Email / WhatsApp) — optional */}
            <LeadCaptureCard
              toolSlug="bmi-calculator"
              resultSummary={
                isAr
                  ? `BMI: ${result.bmi} (${result.category}) · الوزن المثالي: ${result.idealWeightMin}-${result.idealWeightMax} ${unit === "metric" ? "كجم" : "lb"}`
                  : `BMI: ${result.bmi} (${result.category}) · Ideal weight: ${result.idealWeightMin}-${result.idealWeightMax} ${unit === "metric" ? "kg" : "lb"}`
              }
              resultJson={result}
            />

            {/* Share buttons */}
            <div className="rounded-2xl bg-[var(--tint)] p-4">
              <ShareButtons
                path="/tools/bmi-calculator"
                title={
                  isAr
                    ? `نتائجي من حاسبة BMI: ${result.bmi} (${result.category}) | Alkemos`
                    : `My BMI results: ${result.bmi} (${result.category}) | Alkemos`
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
            bound to this tool's surface (tool:bmi-calculator); EN only
            (store law §0 — drops out when the UI language is Arabic). */}
        <AffiliateStoreSuggestStrip lang={lang} surfaceType="tool" surfaceKey="bmi-calculator" />
        <ToolArticleLinks toolSlug="bmi-calculator" />

        <OtherTools current="bmi-calculator" />

        {/* Deep reference content — Phase SEO-GEO-6.5 (§12.19 P1-6):
            calculator.net-standard deep content, bilingual, standalone per
            tool (owner law «كل أداة صفحة مستقلة») — replaces legacy block */}
        <ToolReferenceContent content={BMI_CALCULATOR_CONTENT} />
      </main>


      {/* Access-point fix (2026-09-14): shared marble footer — this
          public page now carries the same persistent link grid as the
          homepage (SiteFooter component). */}
      <SiteFooter />
    </div>
  );
}