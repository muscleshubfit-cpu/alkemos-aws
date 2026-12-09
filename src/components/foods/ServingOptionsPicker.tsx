"use client";

// F1-ب (nutrition development plan — Wave 2 item 2, owner order
// 2026-11-29 «نفّذ البند التالي غير المنفذ حسب ترتيب الخطة المعتمدة في
// المستودع»): the serving selector — مكون منضد الحصص. A household
// serving (cup / spoon / piece / pack…) picked from the row's own
// servingOptions (the additive /api/food-search field of Wave 1) resolves to
// a GRAMS quantity via the pure resolver (servingGramsFor) and pushes it
// to the caller's gram field. Acceptance criterion 2 («خيار التقديم
// يُطبَّق بتحجيم per-100g الحالي»): the option ONLY names a gram weight —
// every macro number downstream still comes from the row's per-100g
// values through the existing scaling; this component computes NO
// nutrition of its own.
//
// Criterion 1 («defaultGrams القائم لا يُمس» — the 2026-12-10
// TOOL-SERVING-TRUTH restatement): the picker renders ONLY when the
// picked row actually carries servingOptions; rows without them leave
// the amount to the member (the honest ask) — a documented serving is
// applied only from the row's own fields, never a fabricated 100.
//
// Client-safe by construction: no data import (the foods-shared bundle
// law) — everything arrives via props.

import { useMemo, useState } from "react";
import { Utensils } from "lucide-react";
import { servingGramsFor } from "@/lib/nutrition-totals";

export type ServingOptionUi = {
  id: string;
  label: string;
  unit: string;
  grams: number;
  defaultAmount: number;
};

/**
 * Bilingual serving-option picker. Renders nothing when the row carries
 * no serving options (absent means absent — the honest-display law).
 */
export function ServingOptionsPicker({
  isAr,
  options,
  onGrams,
}: {
  isAr: boolean;
  options: ServingOptionUi[];
  /** the resolved grams push (the caller writes it into its gram field). */
  onGrams: (grams: number) => void;
}) {
  const [selectedId, setSelectedId] = useState<string>(options[0]?.id ?? "");
  const [amount, setAmount] = useState<string>(
    String(options[0]?.defaultAmount ?? 1),
  );

  const selected = useMemo(
    () => options.find((o) => o.id === selectedId) ?? options[0],
    [options, selectedId],
  );

  if (!options.length || !selected) return null;

  const push = (option: ServingOptionUi, amountStr: string) => {
    const grams = servingGramsFor(option, Number(amountStr));
    if (grams != null && grams > 0) onGrams(grams);
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Utensils className="h-3.5 w-3.5 text-[var(--muted-foreground)]" />
      <select
        value={selected.id}
        onChange={(e) => {
          const id = e.target.value;
          setSelectedId(id);
          const next = options.find((o) => o.id === id);
          if (next) {
            setAmount(String(next.defaultAmount ?? 1));
            push(next, String(next.defaultAmount ?? 1));
          }
        }}
        aria-label={isAr ? "وحدة التقديم" : "Serving unit"}
        className="h-8 rounded-lg border border-[var(--edge)] bg-[var(--card)] px-2 text-xs outline-none focus:border-[var(--chrome-edge)]"
      >
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.label}
          </option>
        ))}
      </select>
      <input
        type="number"
        min={0}
        step="0.5"
        value={amount}
        onChange={(e) => {
          setAmount(e.target.value);
          push(selected, e.target.value);
        }}
        aria-label={isAr ? "عدد الوحدات" : "Number of units"}
        className="h-8 w-16 rounded-lg border border-[var(--edge)] bg-[var(--card)] px-2 text-center text-xs outline-none focus:border-[var(--chrome-edge)]"
        dir="ltr"
      />
      <span className="text-xs text-[var(--muted-foreground)]">
        {selected.grams} {isAr ? "جم للوحدة" : "g each"}
      </span>
    </div>
  );
}
