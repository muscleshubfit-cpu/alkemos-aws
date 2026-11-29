"use client";

// F1-ب (nutrition development plan — Wave 2 item 2, owner order
// 2026-11-29 «نفّذ البند التالي غير المنفذ حسب ترتيب الخطة المعتمدة في
// المستودع»): the micronutrients display panel — the "حياد الالتزام" surface
// (acceptance criterion 3): the 18 micronutrients the row actually
// carries, shown as NEUTRAL values+units only — no red/yellow badges, no
// warnings, no "high/low/exceeds" verdicts, no RDA comparisons. The
// member sees what the row said, full stop — adherence judgment belongs
// to no surface in this frame.
//
// Criterion 4 («مصدر كل قيمة موثق — لا اختلاق»): every VALUE flows from
// the row's own micros record (the additive /api/food-search field of
// the catalog layer — F1-أ), scaled by the pure ×grams/100 law; a
// nutrient absent from the record is absent from the panel (never a
// zero that reads as measured); the panel names its SOURCE line (the
// layer + accuracy tier of the row it came from). This component never
// produces a number of its own.
//
// Client-safe by construction: labels + math come from
// nutrition-totals (pure), no data import (the foods-shared bundle law).

import { MICROS_18, scaleMicros } from "@/lib/nutrition-totals";

export type MicrosSourceLine = {
  /** the search layer the row came from ("catalog" — the only micros
   * carrier today, by the measured import). */
  source: "catalog" | "local" | "openfoodfacts";
  /** the row's accuracy tier when it carries one (1 curated · 2
   * foundation/survey · 3 sr-legacy/cnf · 4 crowd — the catalog's own
   * documented ladder). */
  accuracyTier?: number;
};

/** Bilingual tier wording (the catalog's own documented ladder). */
const TIER_TEXT = (tier: number, isAr: boolean) =>
  isAr
    ? `مستوى دقة ${tier} من 4 (1 منسّق · 2 أساسي/مسحي · 3 مرجعي · 4 جمهور)`
    : `accuracy tier ${tier} of 4 (1 curated · 2 foundation/survey · 3 sr-legacy · 4 crowd)`;

/**
 * The neutral micronutrients panel. Renders NOTHING when the scaled
 * record is empty (absent means absent — the honest-display law).
 */
export function MicrosPanel({
  isAr,
  micros,
  grams,
  source,
}: {
  isAr: boolean;
  /** the row's per-100g micros record (as the search API returned it). */
  micros: Record<string, number> | null | undefined;
  /** the quantity the values scale to (the same ×grams/100 law). */
  grams: number;
  source?: MicrosSourceLine;
}) {
  const scaled = scaleMicros(micros, grams);
  const keys = MICROS_18.filter((m) => m.key in scaled);
  if (!keys.length) return null;

  const sourceText = source
    ? source.source === "catalog"
      ? isAr
        ? "المصدر: كتالوج الأغذية المفتوح" + (source.accuracyTier ? ` — ${TIER_TEXT(source.accuracyTier, isAr)}` : "")
        : "Source: the open food catalog" + (source.accuracyTier ? ` — ${TIER_TEXT(source.accuracyTier, isAr)}` : "")
      : isAr
        ? "المصدر: صف الصنف المسجَّل"
        : "Source: the logged row"
    : null;

  return (
    <div className="rounded-2xl border border-[var(--edge)] bg-[var(--card)] p-3">
      <p className="text-xs font-medium">
        {isAr ? "المغذيات الدقيقة (حسب الكمية)" : "Micronutrients (for this amount)"}
      </p>
      <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 sm:grid-cols-3">
        {keys.map((m) => (
          <li key={m.key} className="flex items-baseline justify-between gap-2 text-xs">
            <span className="text-[var(--muted-foreground)]">
              {isAr ? m.labelAr : m.labelEn}
            </span>
            <span className="font-medium tabular-nums" dir="ltr">
              {scaled[m.key]}
              <span className="ms-0.5 text-[10px] font-normal text-[var(--muted-foreground)]">
                {m.unit}
              </span>
            </span>
          </li>
        ))}
      </ul>
      {sourceText && (
        <p className="mt-2 text-[10px] text-[var(--muted-foreground)]">
          {sourceText}
          {" · "}
          {isAr ? "تُعرض القيم كما وردت بالصف بلا أي تقييم" : "values shown as the row carries them, no verdicts"}
        </p>
      )}
    </div>
  );
}
