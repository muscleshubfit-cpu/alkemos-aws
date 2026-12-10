"use client";

// F2-أ (nutrition development plan — Wave 2 item 1, owner order
// 2026-11-29): the member food diary view. Fully bilingual (AR/EN —
// every string is an isAr ternary, the meal-planner precedent),
// member-owned rows behind RLS, and the three quick actions the plan
// names:
//   1. raw add — log a food WITHOUT searching (typed name + macros);
//   2. copy day — duplicate a whole day's rows onto the navigated day;
//   3. pin frequent items — the member's most-logged foods as one-tap
//      chips (from his own history, never a global list).
// The unified food search (Wave 1 F1-أ/F1-ج) feeds the pick flow; the
// nutrition snapshot is frozen into every row at logging time.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Trash2,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Pin,
  Search,
  CalendarDays,
  Pencil,
  Info,
  ScanLine,
  Camera,
  FileText,
  Lightbulb,
  Download,
  UserRound,
} from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  listDay,
  listRecent,
  addLog,
  addLogs,
  updateGrams,
  deleteLog,
  buildLogInsert,
  dayTotals,
  mealRows,
  frequentItems,
  copyDayInserts,
  MEAL_KEYS,
  type MealKey,
  type NutritionSnapshot,
} from "@/lib/data/food-logs";
import type { FoodLog } from "@/lib/supabase/types";
import { ServingOptionsPicker } from "@/components/foods/ServingOptionsPicker";
import { MicrosPanel } from "@/components/foods/MicrosPanel";
import { BarcodeScanner } from "@/components/foods/BarcodeScanner";
// TOOL-SERVING-TRUTH (2026-12-10): the documented-serving resolver — the
// compose form prefills ONLY the row's own documented serving weight; a
// row without one leaves the amount EMPTY and asks the member (never
// a fabricated 100).
import { documentedServingGrams } from "@/lib/nutrition-totals";
// F2-ج: the meal-photo scan panel (capture → queue → HITL review).
import { MealScanPanel } from "@/components/diary/MealScanPanel";
// F2-د (Wave 4 item 1): the nutrition-label OCR panel (capture → queue →
// HITL review → the member's own custom food).
import { LabelOcrPanel } from "@/components/diary/LabelOcrPanel";
// F2-هـ (Wave 4 item 2): the meal-ideas panel — remaining-macros budget →
// queue → HITL review → the diary (the same sheet law; no direct save).
import { MealIdeasPanel } from "@/components/diary/MealIdeasPanel";
// F5-ب (Wave 5 item 2): the weekly adjustment card — the adaptive-TDEE
// recommendation with the explicit-press acceptance (read-only for the
// coach's copy on his client page; nothing applies automatically).
import { WeeklyAdjustmentCard } from "@/components/diary/WeeklyAdjustmentCard";
import {
  findCustomByBarcode,
  upsertCustomFood,
  buildCustomInsert,
  customRowToSearchRow,
} from "@/lib/data/food-custom";
import { toast } from "sonner";

type SearchResult = {
  name: string;
  // RESOURCES-UNIFY-INPLACE-USE (2026-12-11): "recipe" = a published
  // recipe serving (the ?add=recipe:<slug> deep link — the compose
  // form freezes it as the diary's "recipe" source [0147]).
  source: "local" | "catalog" | "openfoodfacts" | "recipe";
  slug?: string;
  per100g: { calories: number; protein: number; carbs: number; fat: number };
  defaultGrams?: number;
  barcode?: string;
  brand?: string;
  catalogId?: string;
  /** F1-ب (additive): the row's serving options (cup/spoon/portion) and
   * micronutrients — carried by catalog rows that have them. */
  servingOptions?: Array<{
    id: string;
    label: string;
    unit: string;
    grams: number;
    defaultAmount: number;
  }>;
  micros?: Record<string, number>;
  accuracyTier?: number;
  /** F2-ب (additive — barcode mode): the resolved product's macros are
   * incomplete — the compose form enters the HITL completion flow and
   * the logged source becomes the member's own custom food. */
  needsCompletion?: boolean;
};

const localToday = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const shiftDate = (iso: string, days: number) => {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(y, (m ?? 1) - 1, d ?? 1);
  dt.setDate(dt.getDate() + days);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
};

const MEAL_META: Record<MealKey, { ar: string; en: string; emoji: string }> = {
  breakfast: { ar: "الفطور", en: "Breakfast", emoji: "🌅" },
  lunch: { ar: "الغداء", en: "Lunch", emoji: "☀️" },
  dinner: { ar: "العشاء", en: "Dinner", emoji: "🌙" },
  snack: { ar: "سناك", en: "Snack", emoji: "🍎" },
};

const SOURCE_LABEL = (s: FoodLog["source"], isAr: boolean) =>
  s === "library"
    ? isAr ? "المكتبة" : "Library"
    : s === "catalog"
      ? isAr ? "الكتالوج" : "Catalog"
      : s === "openfoodfacts"
        ? isAr ? "منتج" : "Product"
        : s === "custom"
          ? isAr ? "صنفك" : "Your food"
          : s === "recipe"
            ? isAr ? "وصفة" : "Recipe"
            : isAr ? "يدوي" : "Manual";

/** F2-ب — the accuracy-tier wording (the catalog's documented ladder,
 * the MicrosPanel vocabulary — one ladder, one wording, both languages). */
const TIER_TEXT = (tier: number, isAr: boolean) =>
  isAr
    ? `طبقة دقة ${tier} من 4 (1 منسّق · 2 أساسي/مسحي · 3 مرجعي · 4 جمهور)`
    : `accuracy tier ${tier} of 4 (1 curated · 2 foundation/survey · 3 sr-legacy · 4 crowd)`;

const n1 = (v: number) => Math.round(v);

export function DiaryView() {
  const { lang } = useI18n();
  const isAr = lang === "ar";
  const { profile } = useAuth();

  const [date, setDate] = useState(localToday);
  const [logs, setLogs] = useState<FoodLog[]>([]);
  const [recent, setRecent] = useState<FoodLog[]>([]);
  const [loading, setLoading] = useState(true);

  // F5-د: the member's own-data CSV export (one button, one rate-limited
  // route — /api/my/export; failure surfaces the honest bilingual error)
  const [exporting, setExporting] = useState(false);

  // add dialog (search pick / raw add / pin prefill — one compose form)
  const [addOpen, setAddOpen] = useState(false);
  const [addMeal, setAddMeal] = useState<MealKey>("breakfast");
  const [composeSource, setComposeSource] = useState<FoodLog["source"]>("manual");
  const [composeSourceId, setComposeSourceId] = useState<string | null>(null);
  const [composeBarcode, setComposeBarcode] = useState<string | null>(null);
  // F2-د REVIEW-FIXES (defect 2): the compose form carries a FIBER field
  // (per-100g) — prefilled from the label sheet's saved custom row / the
  // barcode rung-0 row / a pin snapshot, and FROZEN into the log's
  // nutrition snapshot at logging time (blank = no fiber data — absent
  // means absent, the data-honesty law).
  // TOOL-SERVING-TRUTH: grams starts EMPTY — an amount enters the form
  // only from a documented serving or the member's own entry (never a
  // silent 100; save() enforces grams > 0).
  const [form, setForm] = useState({ name: "", grams: "", cal: "", protein: "", carbs: "", fat: "", fiber: "" });
  const [saving, setSaving] = useState(false);
  // F1-ب: the picked row's serving options + micronutrients (catalog rows
  // that carry them — the additive search fields) ride the compose form:
  // the picker resolves a serving into grams, and the micros preview
  // scales with the CURRENT grams (live, from the row's per-100g record).
  const [composeServingOptions, setComposeServingOptions] = useState<SearchResult["servingOptions"]>(undefined);
  const [composeMicros, setComposeMicros] = useState<SearchResult["micros"]>(undefined);
  // TOOL-SERVING-TRUTH: true while the picked row documents NO serving —
  // the compose form shows the honest ask under the amount field
  // (the member sets the grams; nothing is presented as documented).
  const [composeNoServing, setComposeNoServing] = useState(false);
  const [composeTier, setComposeTier] = useState<number | undefined>(undefined);

  // search (debounced — the meal-planner pattern)
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // edit-grams dialog
  const [editRow, setEditRow] = useState<FoodLog | null>(null);
  const [editGrams, setEditGrams] = useState("");

  // F1-ب: the frozen-micros dialog of a logged row (its own snapshot,
  // scaled to its own grams — the history's truth, never the live catalog).
  const [microsRow, setMicrosRow] = useState<FoodLog | null>(null);

  // F2-ب: the barcode-scan flow. `scanFlow` drives the banner + the
  // custom-food save law: "resolved" = a layer resolved the product
  // COMPLETELY (library/catalog/OFF-complete — log as-is, no custom
  // row); "custom" = the member's own manual truth owns this barcode
  // (his saved custom food, or a HITL completion — needsCompletion /
  // not-found — whose values save to food_custom on log).
  const [scanOpen, setScanOpen] = useState(false);
  // F2-ج: the meal-photo scan panel state (paid-members eligibility is
  // enforced server-side; the panel renders the honest upgrade surface).
  const [mealScanOpen, setMealScanOpen] = useState(false);
  // F2-د: the nutrition-label OCR panel state (same server-side
  // eligibility + the shared image-scan budget; honest upgrade surface).
  const [labelScanOpen, setLabelScanOpen] = useState(false);
  // F2-هـ: the meal-ideas panel state (the swap-quota gate + the honest
  // no-targets/depleted prechecks are server-side; the panel renders
  // every refusal honestly).
  const [mealIdeasOpen, setMealIdeasOpen] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanFlow, setScanFlow] = useState<"none" | "resolved" | "custom">("none");
  const [scanTier, setScanTier] = useState<number | undefined>(undefined);
  const [scanFound, setScanFound] = useState(false); // not-found banner flag

  // copy-day dialog
  const [copyOpen, setCopyOpen] = useState(false);
  const [copyFrom, setCopyFrom] = useState(() => shiftDate(localToday(), -1));
  const [copying, setCopying] = useState(false);

  const load = useCallback(async () => {
    if (!profile) return;
    setLoading(true);
    try {
      const [day, rec] = await Promise.all([
        listDay(profile.id, date),
        listRecent(profile.id, 250),
      ]);
      setLogs(day);
      setRecent(rec);
    } catch (e) {
      console.error("[DiaryView] load failed:", e instanceof Error ? e.message : e);
    } finally {
      setLoading(false);
    }
  }, [profile, date]);

  useEffect(() => {
    void load();
  }, [load]);

  // FEATURE-DISCOVERY-REPAIR (2026-12-05): the tool deep links — every
  // nutrition-tool card links straight to the tool that actually works:
  // ?tool=barcode opens the barcode scanner, ?tool=meal-scan the AI
  // meal-photo panel, ?tool=label-scan the label OCR panel, ?tool=ideas
  // the meal-ideas panel, ?tool=export scrolls to the CSV export button.
  // Client-only, read once on mount (window.location — no route change,
  // no Suspense constraint); the auth gate still guards guests first.
  useEffect(() => {
    const tool = new URLSearchParams(window.location.search).get("tool");
    if (tool === "barcode") {
      setScanOpen(true);
    } else if (tool === "meal-scan") {
      setMealScanOpen(true);
    } else if (tool === "label-scan") {
      setLabelScanOpen(true);
    } else if (tool === "ideas") {
      setMealIdeasOpen(true);
    } else if (tool === "export") {
      // give the render a beat, then bring the button into view
      requestAnimationFrame(() => {
        document
          .getElementById("export-csv")
          ?.scrollIntoView({ behavior: "smooth", block: "center" });
      });
    }
  }, []);


  // debounced search over the unified route (Wave 1)
  useEffect(() => {
    if (!addOpen) return;
    const q = query.trim();
    if (q.length < 2) {
      setResults([]);
      setShowResults(false);
      return;
    }
    setSearching(true);
    const controller = new AbortController();
    const { signal } = controller;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/food-search?q=${encodeURIComponent(q)}&lang=${isAr ? "ar" : "en"}&limit=10`,
          { signal },
        );
        if (res.ok) {
          const data = await res.json();
          if (signal.aborted) return;
          setResults(data.results || []);
          setShowResults(true);
        }
      } catch {
        /* silent — includes the AbortError of a superseded query */
      } finally {
        if (!signal.aborted) setSearching(false);
      }
    }, 300);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      controller.abort();
    };
  }, [query, addOpen, isAr]);

  const totals = useMemo(() => dayTotals(logs), [logs]);
  const frequent = useMemo(() => frequentItems(recent, 8), [recent]);

  // F5-د: the member's own-data export — fetch + blob download (the
  // route streams the RFC-4180 CSV; the rate limit's 429 surfaces the
  // honest bilingual message, never a broken download)
  const downloadMyExport = useCallback(async () => {
    setExporting(true);
    try {
      const res = await fetch("/api/my/export");
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as
          | { error?: string; errorEn?: string }
          | null;
        const message =
          body?.[isAr ? "error" : "errorEn"] ??
          (isAr ? "تعذر التصدير — حاول لاحقًا" : "Export failed — try again later");
        alert(message);
        return;
      }
      const disposition = res.headers.get("Content-Disposition") ?? "";
      const match = disposition.match(/filename="([^"]+)"/);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = match?.[1] ?? "alkemos-my-data.csv";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  }, [isAr]);

  const openAdd = (
    meal: MealKey,
    prefill?: {
      name?: string;
      grams?: number;
      snapshot?: NutritionSnapshot;
      source?: FoodLog["source"];
      sourceId?: string | null;
      barcode?: string | null;
    },
  ) => {
    setAddMeal(meal);
    setComposeSource(prefill?.source ?? "manual");
    setComposeSourceId(prefill?.sourceId ?? null);
    setComposeBarcode(prefill?.barcode ?? null);
    setForm({
      name: prefill?.name ?? "",
      // TOOL-SERVING-TRUTH: only a pin's OWN frozen grams (the member's
      // own logged amount) prefill the amount — a raw add starts EMPTY
      // (never a 100 the member never chose).
      grams:
        prefill?.grams != null && prefill.grams > 0
          ? String(prefill.grams)
          : "",
      cal: prefill?.snapshot ? String(prefill.snapshot.calories) : "",
      protein: prefill?.snapshot ? String(prefill.snapshot.protein) : "",
      carbs: prefill?.snapshot ? String(prefill.snapshot.carbs) : "",
      fat: prefill?.snapshot ? String(prefill.snapshot.fat) : "",
      // F2-د REVIEW-FIXES (defect 2): a pin prefill carries its own
      // FROZEN fiber — the compose form passes it through to the new
      // row's snapshot (absent = absent, never invented).
      fiber:
        prefill?.snapshot && typeof prefill.snapshot.fiber === "number"
          ? String(prefill.snapshot.fiber)
          : "",
    });
    // F1-ب: a pin prefill carries its own frozen micros (the row's own
    // record) — surfaced with the same panel; serving options are NOT
    // re-attached on a pin (the row's grams are the portion of record).
    setComposeServingOptions(undefined);
    setComposeMicros(prefill?.snapshot?.micros);
    setComposeTier(undefined);
    // TOOL-SERVING-TRUTH: a plain/pin open has no catalog serving claim —
    // the no-serving ask belongs to a pick that documented none.
    setComposeNoServing(false);
    // F2-ب: a plain open (per-meal + / raw add / pin) starts with NO
    // scan flow — the banner belongs to the scan handoff only.
    setScanFlow("none");
    setScanTier(undefined);
    setScanFound(false);
    setQuery("");
    setResults([]);
    setShowResults(false);
    setAddOpen(true);
  };

  /**
   * F2-ب — the scan handoff. Resolution order (the member's private
   * truth first, then the public ladder):
   *   0. HIS OWN food_custom row for the barcode (RLS-private — only
   *      the browser channel can read it; the route never can);
   *   1. /api/food-search?barcode=… — the server ladder (library
   *      aliases → catalog → live OFF), needsCompletion-tagged;
   *   2. nothing anywhere → the creation banner (the member completes
   *      the values; they save to food_custom on log — his next scan
   *      of the same product resolves instantly from rung 0).
   * A resolved-complete row prefills the compose form exactly like a
   * search pick (the same pick() law); a needsCompletion/not-found row
   * enters the HITL mini flow (criterion 4): the form carries whatever
   * the source knew and the banner asks the member to review/complete.
   */
  const handleBarcode = async (raw: string) => {
    setScanOpen(false);
    if (!profile) return;
    setScanning(true);
    setScanFlow("none");
    setScanTier(undefined);
    setScanFound(false);
    try {
      // rung 0 — the member's own saved completion (client channel).
      const own = await findCustomByBarcode(profile.id, raw).catch(() => null);
      if (own) {
        const row = customRowToSearchRow(own, isAr);
        setComposeSource("custom");
        setComposeSourceId(own.id);
        setComposeBarcode(own.barcode);
        setComposeServingOptions(undefined);
        setComposeMicros(undefined);
        setComposeTier(4);
        setForm({
          name: row.name,
          // TOOL-SERVING-TRUTH: the member's own custom row carries no
          // serving documentation — the amount is his to enter (empty,
          // never a 100).
          grams: "",
          cal: String(row.per100g.calories),
          protein: String(row.per100g.protein),
          carbs: String(row.per100g.carbs),
          fat: String(row.per100g.fat),
          // F2-د REVIEW-FIXES (defect 2): the saved custom row's fiber
          // prefills the compose form (customRowToSearchRow carries it).
          fiber:
            typeof row.per100g.fiber === "number" ? String(row.per100g.fiber) : "",
        });
        setScanFlow("custom");
        setScanTier(4);
        setScanFound(true);
        setQuery("");
        setResults([]);
        setShowResults(false);
        setAddOpen(true);
        return;
      }
      // rung 1 — the server ladder.
      const res = await fetch(
        `/api/food-search?barcode=${encodeURIComponent(raw)}&lang=${isAr ? "ar" : "en"}`,
      );
      const data = res.ok ? await res.json() : null;
      const row: SearchResult | undefined = data?.results?.[0];
      if (res.ok && row) {
        pick(row);
        setScanFlow(row.needsCompletion ? "custom" : "resolved");
        setScanTier(row.accuracyTier ?? (row.source === "openfoodfacts" ? 4 : undefined));
        setScanFound(true);
        setAddOpen(true);
      } else {
        // rung 2 — nothing anywhere: the honest creation banner.
        setComposeSource("custom");
        setComposeSourceId(null);
        setComposeBarcode(raw);
        setComposeServingOptions(undefined);
        setComposeMicros(undefined);
        setComposeTier(4);
        setForm({ name: "", grams: "", cal: "", protein: "", carbs: "", fat: "", fiber: "" });
        setScanFlow("custom");
        setScanTier(4);
        setScanFound(false);
        setQuery("");
        setResults([]);
        setShowResults(false);
        setAddOpen(true);
      }
    } catch (e) {
      toast.error(
        isAr ? "تعذّر البحث عن الباركود — حاول مجددًا" : "Barcode lookup failed — try again",
      );
      console.error("[DiaryView] barcode lookup failed:", e instanceof Error ? e.message : e);
    } finally {
      setScanning(false);
    }
  };

  const pick = (r: SearchResult) => {
    // the search contract says "local" for the Alkemos library; the
    // diary's frozen provenance column says "library" (0135 CHECK).
    setComposeSource(r.source === "local" ? "library" : r.source);
    setComposeSourceId(r.catalogId ?? r.slug ?? null);
    setComposeBarcode(r.barcode ?? null);
    // F1-ب: the row's serving options + micronutrients ride the pick —
    // and TOOL-SERVING-TRUTH (2026-12-10, the corrective review of the
    // deep-link commit): the amount prefill is the row's DOCUMENTED
    // serving only (its recorded serving weight, else its documented
    // household serving — the card's «حصة موثقة»). A row that documents
    // NO serving leaves the amount EMPTY and shows the honest ask —
    // a fabricated 100 presented as a serving is the removed defect
    // (save() still enforces grams > 0). The micros preview scales with
    // whatever grams the form holds (the row's per-100g record).
    const doc = documentedServingGrams(r);
    setComposeServingOptions(r.servingOptions);
    setComposeMicros(r.micros);
    setComposeTier(r.accuracyTier);
    setComposeNoServing(doc === null);
    setForm({
      name: r.name,
      grams: doc !== null ? String(doc) : "",
      cal: String(r.per100g.calories),
      protein: String(r.per100g.protein),
      carbs: String(r.per100g.carbs),
      fat: String(r.per100g.fat),
      // search rows carry no fiber field today — absent = absent (the
      // data-honesty law; never invented from nothing).
      fiber: "",
    });
    setQuery("");
    setResults([]);
    setShowResults(false);
  };

  // TOOL-DEEPLINKS (2026-12-10, owner order «إصلاح أزرار الإجراءات»): the
  // row buttons' deep link — /diary?add=catalog:<id> (the food library's
  // rows) or ?add=library:<slug> (the curated detail pages) opens the
  // compose form with THIS food prefilled: its data, its id, and its
  // documented serving ride the exact same pick() law as a search pick
  // (source id frozen into the log, micros + serving options attached;
  // TOOL-SERVING-TRUTH: no documented serving → the amount stays EMPTY
  // and the honest ask shows — never a fabricated 100).
  // One-shot: the param is stripped after the handoff so a refresh does
  // not reopen the dialog. The auth bounce (LOGIN-FLOW-REPAIR-2) already
  // preserves the full ?add= URL through /auth?next=, so the selected
  // item survives the login hop. A FAILED fetch is SHOWN (toast),
  // never silent — the member acted on a button.
  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const add = sp.get("add");
    if (!add) return;
    // strip the one-shot param (history.replaceState — no route change,
    // no re-render)
    sp.delete("add");
    const qs = sp.toString();
    window.history.replaceState(
      null,
      "",
      window.location.pathname + (qs ? `?${qs}` : "") + window.location.hash,
    );

    const sep = add.indexOf(":");
    const kind = sep > 0 ? add.slice(0, sep) : "";
    const ref = sep > 0 ? add.slice(sep + 1) : "";
    // RESOURCES-UNIFY-INPLACE-USE (2026-12-11): "recipe" joins the
    // deep-link kinds — a recipe serving prefills the compose form from
    // /api/recipes/add-row (its documented serving weight + its own
    // converted per100g; the log freezes as the "recipe" source [0147]).
    if (!ref || (kind !== "catalog" && kind !== "library" && kind !== "recipe")) return;

    const url =
      kind === "recipe"
        ? `/api/recipes/add-row?slug=${encodeURIComponent(ref)}&lang=${isAr ? "ar" : "en"}`
        : kind === "catalog"
        ? `/api/catalog-foods?id=${encodeURIComponent(ref)}`
        : `/api/catalog-foods?slug=${encodeURIComponent(ref)}&lang=${isAr ? "ar" : "en"}`;

    let cancelled = false;
    (async () => {
      const failToast = () =>
        toast.error(
          isAr
            ? "تعذّر جلب الصنف المحدد — جرّب مرة أخرى أو ابحث عنه هنا"
            : "Couldn't load the selected food — try again or search for it here",
        );
      try {
        const res = await fetch(url);
        if (!res.ok) {
          // VISIBLE failure — never a silent nothing (honest-failure law).
          if (!cancelled) failToast();
          return;
        }
        const data = (await res.json()) as {
          rows?: Array<{
            name: string;
            source: "local" | "catalog";
            slug?: string;
            catalogId?: string;
            per100g: { calories: number; protein: number; carbs: number; fat: number };
            defaultGrams?: number;
            barcode?: string;
            brand?: string;
            servingOptions?: SearchResult["servingOptions"];
            micros?: Record<string, number>;
            accuracyTier?: number;
          }>;
          // The recipe channel's shape — one unified add row.
          row?: {
            name: string;
            nameAr?: string | null;
            sourceId?: string | null;
            per100g: { calories: number; protein: number; carbs: number; fat: number };
            defaultGrams?: number;
            servingOptions?: SearchResult["servingOptions"];
          };
        };
        if (kind === "recipe") {
          const rrow = data.row;
          if (cancelled || !rrow) {
            if (!cancelled) failToast();
            return;
          }
          pick({
            name: rrow.name,
            source: "recipe",
            slug: rrow.sourceId ?? undefined,
            per100g: rrow.per100g,
            defaultGrams: rrow.defaultGrams,
            servingOptions: rrow.servingOptions,
          });
          setAddOpen(true);
          return;
        }
        const row = data.rows?.[0];
        if (cancelled || !row) {
          if (!cancelled) failToast();
          return;
        }
        pick({
          name: row.name,
          source: row.source,
          slug: row.slug,
          catalogId: row.catalogId,
          per100g: row.per100g,
          defaultGrams: row.defaultGrams,
          barcode: row.barcode,
          brand: row.brand,
          servingOptions: row.servingOptions,
          micros: row.micros,
          accuracyTier: row.accuracyTier,
        });
        setAddOpen(true);
      } catch {
        // VISIBLE failure (network/abort) — never a silent fake prefill.
        if (!cancelled) failToast();
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const save = async () => {
    if (!profile) return;
    const name = form.name.trim();
    const grams = parseFloat(form.grams);
    const cal = parseFloat(form.cal);
    if (!name) {
      toast.error(isAr ? "اكتب اسم الصنف أولًا" : "Enter the food name first");
      return;
    }
    if (!Number.isFinite(grams) || grams <= 0) {
      toast.error(isAr ? "أدخل كمية بالجرام أكبر من صفر" : "Enter a gram amount above zero");
      return;
    }
    if (!Number.isFinite(cal)) {
      toast.error(isAr ? "أدخل السعرات لكل 100 جرام" : "Enter calories per 100g");
      return;
    }
    // F2-د REVIEW-FIXES (defect 2, 554 round 2 «فقدان قيمة الألياف
    // الصفرية»): the member-reviewed fiber — blank stays ABSENT (data
    // honesty), and 0 is an HONEST zero (the label/row said 0g — it
    // SAVES to the custom-food master and FREEZES into the snapshot;
    // the old >0 test silently turned a real zero into "no data").
    const fiber = parseFloat(form.fiber);
    const fiberVal = Number.isFinite(fiber) && fiber >= 0 ? fiber : undefined;
    setSaving(true);
    try {
      await addLog(
        buildLogInsert({
          user_id: profile.id,
          log_date: date,
          meal: addMeal,
          name,
          source: composeSource,
          source_id: composeSourceId,
          barcode: composeBarcode,
          grams,
          snapshot: {
            calories: cal,
            protein: parseFloat(form.protein) || 0,
            carbs: parseFloat(form.carbs) || 0,
            fat: parseFloat(form.fat) || 0,
            // F2-د REVIEW-FIXES (defect 2): the member-reviewed FIBER
            // freezes into the daily snapshot here — carried from the
            // label sheet / the custom row / a pin, scaled never (the
            // per-100g law), absent when blank (data honesty).
            ...(fiberVal !== undefined ? { fiber: fiberVal } : {}),
            // F1-ب: freeze the picked row's own micros record at logging
            // time (absent for rows without them — the data-honesty law).
            ...(composeMicros && Object.keys(composeMicros).length
              ? { micros: composeMicros }
              : {}),
          },
        }),
      );
      toast.success(isAr ? "تم تسجيل الصنف" : "Food logged");
      // F2-ب — the custom-food save law: a "custom" scan flow (the
      // member's own saved food, a needsCompletion completion, or a
      // not-found creation) UPSERTS the reviewed values to food_custom
      // so his next scan of the same barcode resolves instantly. The
      // DIARY row above is already the truth of record — a failed
      // custom save never fails the log (best-effort, honest warning).
      if (scanFlow === "custom" && composeBarcode) {
        try {
          await upsertCustomFood(
            buildCustomInsert({
              user_id: profile.id,
              barcode: composeBarcode,
              name,
              name_ar: null,
              brand: null,
              calories: cal,
              protein: parseFloat(form.protein) || 0,
              carbs: parseFloat(form.carbs) || 0,
              fat: parseFloat(form.fat) || 0,
              // F2-د REVIEW-FIXES (defect 2): the fiber the member
              // completed rides the custom-food master too (blank =
              // NULL — no data). The record-builder guard throws on any
              // out-of-bounds value → caught below → the honest
              // "logged, but the custom food was not saved" warning.
              fiber: fiberVal,
            }),
          );
        } catch (e) {
          console.warn("[DiaryView] custom-food save failed:", e instanceof Error ? e.message : e);
          toast(
            isAr
              ? "تم التسجيل، لكن لم يُحفظ الصنف المخصص — ستحتاج إكماله مرة أخرى في المسحة القادمة"
              : "Logged, but the custom food was not saved — you will complete it again on the next scan",
          );
        }
      }
      setAddOpen(false);
      // Reset the scan flow with the dialog it belongs to.
      setScanFlow("none");
      setScanTier(undefined);
      setScanFound(false);
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  const saveEdit = async () => {
    if (!editRow) return;
    const grams = parseFloat(editGrams);
    if (!Number.isFinite(grams) || grams <= 0) {
      toast.error(isAr ? "أدخل كمية بالجرام أكبر من صفر" : "Enter a gram amount above zero");
      return;
    }
    setSaving(true);
    try {
      await updateGrams(editRow, grams);
      toast.success(isAr ? "تم تحديث الكمية" : "Quantity updated");
      setEditRow(null);
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (row: FoodLog) => {
    try {
      await deleteLog(row.id);
      toast.success(isAr ? "تم حذف الصنف" : "Entry deleted");
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e));
    }
  };

  const runCopyDay = async () => {
    if (!profile) return;
    if (copyFrom === date) {
      toast.error(isAr ? "اختر يومًا مختلفًا للنسخ منه" : "Pick a different source day");
      return;
    }
    setCopying(true);
    try {
      const source = await listDay(profile.id, copyFrom);
      if (!source.length) {
        toast.error(isAr ? "لا توجد أصناف مسجلة في اليوم المصدري" : "No entries on the source day");
        return;
      }
      const inserts = copyDayInserts(source, date, profile.id);
      await addLogs(inserts);
      toast.success(
        isAr
          ? `تم نسخ ${inserts.length} ${inserts.length === 1 ? "صنف" : "أصناف"}`
          : `Copied ${inserts.length} ${inserts.length === 1 ? "entry" : "entries"}`,
      );
      setCopyOpen(false);
      await load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : String(e));
    } finally {
      setCopying(false);
    }
  };

  if (!profile) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-[var(--muted-foreground)]" />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 md:px-6">
      {/* ── header: title + date navigation ─────────────────────── */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">
            {isAr ? "يومية الطعام" : "Food Diary"}
          </h1>
          <p className="mt-1 text-sm text-[var(--muted-foreground)]">
            {isAr
              ? "سجّل وجباتك يومًا بيوم — القيم تُحفظ كما سجّلتها"
              : "Log your meals day by day — values are saved as you logged them"}
          </p>
        </div>
        {/* MOBILE-VIEWPORT-OVERFLOW (2026-12-10): the date-nav row must
            wrap — the native date input's intrinsic width plus the three
            buttons measures ~405px on a 390px phone (the measured +15px
            layout-viewport expansion; hiding this row is what dropped
            scrollWidth back to 390 in the bisect). Wrapping keeps the
            picker + arrows on the first line and «اليوم/Today» flows to
            the second only when needed. */}
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            aria-label={isAr ? "اليوم السابق" : "Previous day"}
            onClick={() => setDate(shiftDate(date, -1))}
          >
            {isAr ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </Button>
          <div className="relative">
            <CalendarDays className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]" />
            <Input
              type="date"
              value={date}
              onChange={(e) => e.target.value && setDate(e.target.value)}
              className="ps-10"
            />
          </div>
          <Button
            variant="outline"
            size="icon"
            aria-label={isAr ? "اليوم التالي" : "Next day"}
            onClick={() => setDate(shiftDate(date, 1))}
          >
            {isAr ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
          </Button>
          <Button variant="outline" size="sm" onClick={() => setDate(localToday())}>
            {isAr ? "اليوم" : "Today"}
          </Button>
        </div>
      </div>

      {/* ── day totals ──────────────────────────────────────────── */}
      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          { label: isAr ? "السعرات" : "Calories", value: `${n1(totals.calories)}`, unit: "kcal", color: "text-[#b4451c]" },
          { label: isAr ? "بروتين" : "Protein", value: `${n1(totals.protein)}`, unit: "g", color: "text-[#1d5f4a]" },
          { label: isAr ? "كارب" : "Carbs", value: `${n1(totals.carbs)}`, unit: "g", color: "text-[#8a6116]" },
          { label: isAr ? "دهون" : "Fat", value: `${n1(totals.fat)}`, unit: "g", color: "text-[#5b3a8a]" },
        ].map((s) => (
          <div key={s.label} className="rounded-2xl border border-[var(--edge)] bg-[var(--card)] p-4 text-center">
            <p className={`text-2xl font-semibold ${s.color}`}>
              {s.value}
              <span className="ms-1 text-xs font-normal text-[var(--muted-foreground)]">{s.unit}</span>
            </p>
            <p className="mt-1 text-xs text-[var(--muted-foreground)]">{s.label}</p>
          </div>
        ))}
      </div>

      {/* ── F5-ب: the weekly adjustment card (the member's explicit-press
          recommendation surface — zero auto-application) ───────── */}
      <WeeklyAdjustmentCard isAr={isAr} mode="member" />

      {/* ── quick actions: frequent pins + copy day + raw add ───── */}
      <div className="mt-6 rounded-2xl border border-[var(--edge)] bg-[var(--card)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-2 text-sm font-medium">
            <Pin className="h-4 w-4 text-[var(--muted-foreground)]" />
            {isAr ? "الأصناف المتكررة" : "Frequent foods"}
          </p>
          {/* MOBILE-VIEWPORT-OVERFLOW (2026-12-10, owner order «إصلاح
              تجربة إضافة الأطعمة» item 2): this row MUST wrap — five
              action buttons measure ~654px side by side, which on a
              390px phone expanded the layout viewport to ~703px (the
              measured mobile distortion: every fixed bar stretched, the
              whole diary became horizontally pannable behind the compose
              dialog). flex-wrap keeps the actions one tap away on every
              width without leaking document overflow. */}
          <div className="flex flex-wrap gap-2">
            {/* F5-هـ (Wave 5 item 5): the member's nutrition profile —
                the summary page (trend · adherence · frequent foods ·
                notes) linking the next plan and the coach chat. */}
            <Button variant="outline" size="sm" asChild>
              <Link href="/nutrition-profile" title={isAr ? "ملفك الغذائي — ملخص من بياناتك المسجّلة" : "Your nutrition profile — a summary from your own logged data"}>
                <UserRound className="me-1 h-3.5 w-3.5" />
                {isAr ? "ملفك الغذائي" : "Nutrition profile"}
              </Link>
            </Button>
            {/* F2-هـ (Wave 4 item 2): the ideas button — suggestions for
                what's LEFT of today's targets (the server owns the
                targets/remaining math and the swap-quota gate). */}
            <Button variant="outline" size="sm" onClick={() => setMealIdeasOpen(true)}>
              <Lightbulb className="me-1 h-3.5 w-3.5" />
              {isAr ? "أفكار للوجبات" : "Meal ideas"}
            </Button>
            <Button variant="outline" size="sm" onClick={() => setCopyOpen(true)}>
              <Copy className="me-1 h-3.5 w-3.5" />
              {isAr ? "نسخ يوم" : "Copy day"}
            </Button>
            {/* F5-د (Wave 5 item 4): the member's own-data CSV export —
                one rate-limited button (the whole diary + measurements,
                exactly as stored). FEATURE-DISCOVERY-REPAIR: the id is
                the ?tool=export deep-link anchor (scrollIntoView). */}
            <Button
              id="export-csv"
              variant="outline"
              size="sm"
              onClick={downloadMyExport}
              disabled={exporting}
              title={isAr ? "تصدير بياناتك (اليوميات + القياسات) بملف CSV" : "Export your data (diary + measurements) as a CSV file"}
            >
              {exporting ? (
                <Loader2 className="me-1 h-3.5 w-3.5 animate-spin" />
              ) : (
                <Download className="me-1 h-3.5 w-3.5" />
              )}
              {isAr ? "تصدير CSV" : "Export CSV"}
            </Button>
            <Button size="sm" onClick={() => openAdd("breakfast")}>
              <Plus className="me-1 h-3.5 w-3.5" />
              {isAr ? "إضافة خام" : "Raw add"}
            </Button>
          </div>
        </div>
        {frequent.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {frequent.map((f) => (
              <button
                key={f.name}
                onClick={() =>
                  openAdd("breakfast", {
                    name: isAr && f.name_ar ? f.name_ar : f.name,
                    grams: f.grams,
                    snapshot: f.snapshot,
                    source: f.source,
                  })
                }
                className="rounded-full border border-[var(--edge)] bg-[var(--tint)] px-3 py-1.5 text-xs transition-colors hover:border-[var(--chrome-edge)]"
                title={isAr ? "تثبيت سريع" : "Quick pin"}
              >
                {isAr && f.name_ar ? f.name_ar : f.name}
                <span className="ms-1.5 text-[var(--muted-foreground)]">×{f.count}</span>
              </button>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-xs text-[var(--muted-foreground)]">
            {isAr
              ? "سجّل أصنافك المتكررة وستظهر هنا للتثبيت بضغطة واحدة"
              : "Log your foods and your most frequent ones appear here as one-tap pins"}
          </p>
        )}
      </div>

      {/* ── meal sections ───────────────────────────────────────── */}
      {loading ? (
        <div className="flex min-h-[30vh] items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-[var(--muted-foreground)]" />
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {MEAL_KEYS.map((meal) => {
            const rows = mealRows(logs, meal);
            const mt = dayTotals(rows);
            return (
              <div key={meal} className="rounded-2xl border border-[var(--edge)] bg-[var(--card)] p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="flex items-center gap-2 text-sm font-semibold">
                    <span>{MEAL_META[meal].emoji}</span>
                    {isAr ? MEAL_META[meal].ar : MEAL_META[meal].en}
                    {rows.length > 0 && (
                      <span className="text-xs font-normal text-[var(--muted-foreground)]">
                        · {n1(mt.calories)} {isAr ? "سعرة" : "kcal"}
                      </span>
                    )}
                  </p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openAdd(meal)}
                    aria-label={isAr ? `إضافة إلى ${MEAL_META[meal].ar}` : `Add to ${MEAL_META[meal].en}`}
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </Button>
                </div>
                {rows.length === 0 ? (
                  <p className="mt-3 text-xs text-[var(--muted-foreground)]">
                    {isAr ? "لا أصناف مسجلة بعد" : "No entries yet"}
                  </p>
                ) : (
                  <ul className="mt-3 divide-y divide-[var(--edge)]">
                    {rows.map((row) => (
                      <li key={row.id} className="flex items-center gap-3 py-2.5">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">
                            {isAr && row.name_ar ? row.name_ar : row.name}
                          </p>
                          <p className="text-xs text-[var(--muted-foreground)]">
                            {SOURCE_LABEL(row.source, isAr)} · {n1(row.grams)}
                            {isAr ? "جم" : "g"} · {n1(row.calories)} {isAr ? "سعرة" : "kcal"} · P
                            {n1(row.protein)} C{n1(row.carbs)} F{n1(row.fat)}
                          </p>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={isAr ? "تعديل الكمية" : "Edit quantity"}
                          onClick={() => {
                            setEditRow(row);
                            setEditGrams(String(row.grams));
                          }}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        {/* F1-ب: the row's FROZEN micronutrients (snapshot
                            micros) — an honest info peek, never a verdict. */}
                        {row.nutrition_snapshot?.micros &&
                          Object.keys(row.nutrition_snapshot.micros).length > 0 && (
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={isAr ? "المغذيات الدقيقة" : "Micronutrients"}
                              onClick={() => setMicrosRow(row)}
                            >
                              <Info className="h-3.5 w-3.5 text-[var(--muted-2)]" />
                            </Button>
                          )}
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={isAr ? "حذف" : "Delete"}
                          onClick={() => void remove(row)}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-[#b4451c]" />
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ── add dialog: search + raw compose (one form) ─────────── */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {isAr ? `إضافة إلى ${MEAL_META[addMeal].ar}` : `Add to ${MEAL_META[addMeal].en}`}
            </DialogTitle>
          </DialogHeader>
          <div className="relative">
            <Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted-foreground)]" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={isAr ? "ابحث عن صنف غذائي أو اكتب الصنف يدويًا…" : "Search foods or type your own…"}
              className="ps-10 pe-[6.25rem]"
              autoComplete="off"
            />
            {/* F2-ب — the scan button: one tap replaces the typing (the
                wave's whole point — lowest daily friction). */}
            <button
              type="button"
              onClick={() => setScanOpen(true)}
              disabled={scanning}
              aria-label={isAr ? "مسح باركود" : "Scan a barcode"}
              title={isAr ? "مسح باركود" : "Scan a barcode"}
              className="absolute end-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[var(--muted-foreground)] transition-colors hover:bg-[var(--tint)] hover:text-[var(--foreground)] disabled:opacity-50"
            >
              {scanning ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ScanLine className="h-4 w-4" />
              )}
            </button>
            {/* F2-ج — the MEAL-PHOTO scan button: one photo instead of
                typing a whole meal (paid memberships — D-3 بند 1; the
                server gate is the authority, this is the honest entry). */}
            <button
              type="button"
              onClick={() => setMealScanOpen(true)}
              aria-label={isAr ? "مسح صورة الوجبة" : "Scan a meal photo"}
              title={isAr ? "مسح صورة الوجبة" : "Scan a meal photo"}
              className="absolute end-9 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[var(--muted-foreground)] transition-colors hover:bg-[var(--tint)] hover:text-[var(--foreground)]"
            >
              <Camera className="h-4 w-4" />
            </button>
            {/* F2-د (Wave 4 item 1) — the NUTRITION-LABEL scan button:
                photograph a packaged product's label → the member's own
                reviewed custom food (paid memberships — the same shared
                image-scan budget; the server gate is the authority). */}
            <button
              type="button"
              onClick={() => setLabelScanOpen(true)}
              aria-label={isAr ? "قراءة ملصق التغذية" : "Scan a nutrition label"}
              title={isAr ? "قراءة ملصق التغذية" : "Scan a nutrition label"}
              className="absolute end-16 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[var(--muted-foreground)] transition-colors hover:bg-[var(--tint)] hover:text-[var(--foreground)]"
            >
              <FileText className="h-4 w-4" />
            </button>
            {searching && !scanning && (
              <Loader2 className="absolute end-[5.75rem] top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-[var(--muted-foreground)]" />
            )}
            {showResults && results.length > 0 && (
              <div className="absolute z-20 mt-1 max-h-60 w-full overflow-y-auto rounded-2xl border border-[var(--edge)] bg-[var(--card)] shadow-xl">
                {results.map((r, i) => (
                  <button
                    key={i}
                    onClick={() => pick(r)}
                    className="flex w-full items-center justify-between gap-2 border-b border-[var(--edge)] px-4 py-2.5 text-start transition-colors last:border-b-0 hover:bg-[var(--tint)]"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{r.name}</p>
                      <p className="text-xs text-[var(--muted-foreground)]">
                        {SOURCE_LABEL(
                          r.source === "local" ? "library" : r.source,
                          isAr,
                        )}
                        {" · "}
                        {r.per100g.calories} {isAr ? "سعرة" : "kcal"} · P{r.per100g.protein} C{r.per100g.carbs} F{r.per100g.fat}
                      </p>
                    </div>
                    <Plus className="h-4 w-4 shrink-0 text-[var(--muted-2)]" />
                  </button>
                ))}
              </div>
            )}
          </div>
          {/* F2-ب — the scan-flow banner (the HITL mini interface's face,
              criterion 4): resolved-complete = the honest source+tier
              line; needsCompletion = the review-and-complete ask;
              not-found = the creation ask. Neutral wording only. */}
          {scanFlow !== "none" && composeBarcode && (
            <div
              className={
                scanFlow === "resolved"
                  ? "rounded-2xl border border-[var(--edge)] bg-[var(--tint)] p-3 text-xs"
                  : "rounded-2xl border border-[#8a6116]/40 bg-[#8a6116]/10 p-3 text-xs"
              }
            >
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <ScanLine className="h-3.5 w-3.5 shrink-0" />
                <span className="font-mono" dir="ltr">{composeBarcode}</span>
                {" · "}
                {scanFlow === "resolved" ? (
                  <span>
                    {isAr ? "تم التعرف على المنتج — " : "Product recognized — "}
                    {SOURCE_LABEL(composeSource, isAr)}
                    {scanTier !== undefined && ` · ${TIER_TEXT(scanTier, isAr)}`}
                  </span>
                ) : scanFound ? (
                  <span>
                    {isAr
                      ? "المنتج ببيانات ناقصة — راجع وأكمل القيم قبل التسجيل، وستُحفظ كصنفك الخاص لهذا الرقم"
                      : "The product has incomplete data — review and complete the values before logging; they save as your own food for this code"}
                    {" · "}
                    {TIER_TEXT(4, isAr)}
                  </span>
                ) : (
                  <span>
                    {isAr
                      ? "لا يوجد منتج بهذا الرقم في المصادر — أكمل الاسم والقيم وسيُحفظ كصنفك الخاص"
                      : "No product found for this code — complete the name and values and it saves as your own food"}
                  </span>
                )}
              </p>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <Label htmlFor="diary-name">{isAr ? "اسم الصنف" : "Food name"}</Label>
              <Input
                id="diary-name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder={isAr ? "مثال: صدور دجاج مشوية" : "e.g. Grilled chicken breast"}
              />
            </div>
            <div>
              <Label htmlFor="diary-grams">{isAr ? "الكمية (جرام)" : "Amount (grams)"}</Label>
              <Input
                id="diary-grams"
                type="number"
                min={1}
                value={form.grams}
                onChange={(e) => setForm({ ...form, grams: e.target.value })}
              />
              {/* TOOL-SERVING-TRUTH: the picked row documents NO serving —
                  the amount is the member's to enter; nothing is presented
                  as a documented portion (never a fabricated 100). */}
              {composeNoServing && !form.grams && (
                <p className="mt-1 text-[11px] font-medium text-[#8a6116]">
                  {isAr
                    ? "المصدر لا يوثّق حصة — أدخل الكمية بالجرام"
                    : "The source documents no serving — enter the amount in grams"}
                </p>
              )}
            </div>
            {/* F1-ب: serving options of the picked row (cup/spoon/portion) —
                renders ONLY when the row carries them; resolving a serving
                writes the grams above (the per-100g scaling law downstream
                is unchanged — criterion 2). */}
            {composeServingOptions && composeServingOptions.length > 0 && (
              <div className="col-span-2">
                <ServingOptionsPicker
                  isAr={isAr}
                  options={composeServingOptions}
                  onGrams={(grams) => setForm({ ...form, grams: String(grams) })}
                />
              </div>
            )}
            <div>
              <Label htmlFor="diary-cal">
                {isAr ? "سعرات / 100جم" : "Calories / 100g"}
              </Label>
              <Input
                id="diary-cal"
                type="number"
                min={0}
                value={form.cal}
                onChange={(e) => setForm({ ...form, cal: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="diary-protein">{isAr ? "بروتين / 100جم" : "Protein / 100g"}</Label>
              <Input
                id="diary-protein"
                type="number"
                min={0}
                value={form.protein}
                onChange={(e) => setForm({ ...form, protein: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="diary-carbs">{isAr ? "كارب / 100جم" : "Carbs / 100g"}</Label>
              <Input
                id="diary-carbs"
                type="number"
                min={0}
                value={form.carbs}
                onChange={(e) => setForm({ ...form, carbs: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="diary-fat">{isAr ? "دهون / 100جم" : "Fat / 100g"}</Label>
              <Input
                id="diary-fat"
                type="number"
                min={0}
                value={form.fat}
                onChange={(e) => setForm({ ...form, fat: e.target.value })}
              />
            </div>
            {/* F2-د REVIEW-FIXES (defect 2): the fiber field — prefilled
                from the label sheet / custom row / pin snapshot, frozen
                into the log's nutrition snapshot; blank = no data. */}
            <div>
              <Label htmlFor="diary-fiber">{isAr ? "ألياف / 100جم" : "Fiber / 100g"}</Label>
              <Input
                id="diary-fiber"
                type="number"
                min={0}
                value={form.fiber}
                onChange={(e) => setForm({ ...form, fiber: e.target.value })}
              />
            </div>
          </div>
          {/* F1-ب: the picked row's micronutrients, previewed live for the
              CURRENT grams (the row's per-100g record × grams/100) — neutral
              values only (حياد الالتزام), source-documented (no invention). */}
          {composeMicros && (
            <div className="mt-3">
              <MicrosPanel
                isAr={isAr}
                micros={composeMicros}
                grams={parseFloat(form.grams) || 0}
                source={
                  composeSource === "catalog"
                    ? {
                        source: "catalog",
                        ...(composeTier !== undefined ? { accuracyTier: composeTier } : {}),
                      }
                    : undefined
                }
              />
            </div>
          )}
          <p className="mt-3 text-xs text-[var(--muted-foreground)]">
            {isAr
              ? "القيم تُحفظ لحظة التسجيل — أي تحديث لاحق لقاعدة الأغذية لا يغيّر ما سجّلته."
              : "Values are frozen at logging time — later food-database updates never change what you logged."}
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddOpen(false)} disabled={saving}>
              {isAr ? "إلغاء" : "Cancel"}
            </Button>
            <Button onClick={() => void save()} disabled={saving}>
              {saving && <Loader2 className="me-1 h-4 w-4 animate-spin" />}
              {isAr ? "تسجيل" : "Log it"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── barcode scanner dialog (F2-ب) ──────────────────────── */}
      <BarcodeScanner
        open={scanOpen}
        isAr={isAr}
        onCode={(raw) => void handleBarcode(raw)}
        onClose={() => setScanOpen(false)}
      />

      {/* ── meal-photo scan panel (F2-ج): capture → queue → HITL review →
          explicit confirm → diary save. Always mounted so the recovery
          card (a finished-but-unsaved scan) surfaces on the next visit. */}
      <MealScanPanel
        open={mealScanOpen}
        onClose={() => setMealScanOpen(false)}
        isAr={isAr}
        profileId={profile?.id ?? ""}
        date={date}
        mealKey={addMeal}
        onSaved={() => void load()}
      />

      {/* ── nutrition-label OCR panel (F2-د — Wave 4 item 1): capture →
          queue → HITL review → the member's own custom food, then the
          compose form opens prefilled for an immediate log (the barcode
          flow's completion law). Always mounted so the recovery card
          (a finished-but-unsaved read) surfaces on the next visit. */}
      <LabelOcrPanel
        open={labelScanOpen}
        onClose={() => setLabelScanOpen(false)}
        isAr={isAr}
        profileId={profile?.id ?? ""}
        onSaved={(row) => {
          // The saved custom row prefills the compose form exactly like
          // the barcode rung-0 pick (source "custom", tier 4, own row).
          const display = customRowToSearchRow(row, isAr);
          setComposeSource("custom");
          setComposeSourceId(row.id);
          setComposeBarcode(row.barcode);
          setComposeServingOptions(undefined);
          setComposeMicros(undefined);
          setComposeTier(4);
          setForm({
            name: display.name,
            // TOOL-SERVING-TRUTH: the member's own saved food carries no
            // serving documentation — the amount is his to enter.
            grams: "",
            cal: String(display.per100g.calories),
            protein: String(display.per100g.protein),
            carbs: String(display.per100g.carbs),
            fat: String(display.per100g.fat),
            // F2-د REVIEW-FIXES (defect 2): the JUST-SAVED fiber (the
            // member reviewed it on the label sheet) prefills here —
            // and freezes into the day's log snapshot on save (the
            // pass-through the review demanded, proven by the canary).
            fiber:
              typeof display.per100g.fiber === "number"
                ? String(display.per100g.fiber)
                : "",
          });
          setScanFlow("custom");
          setScanTier(4);
          setScanFound(true);
          setQuery("");
          setResults([]);
          setShowResults(false);
          setAddOpen(true);
        }}
      />

      {/* ── meal-ideas panel (F2-هـ — Wave 4 item 2): remaining-macros
          budget → queue → HITL review (pick ONE idea, edit grams, swap
          items) → explicit confirm → diary save. Always mounted so the
          recovery card (a finished-but-unsaved result the member already
          paid a swap unit for) surfaces on the next visit. */}
      <MealIdeasPanel
        open={mealIdeasOpen}
        onClose={() => setMealIdeasOpen(false)}
        isAr={isAr}
        profileId={profile?.id ?? ""}
        date={date}
        onSaved={() => void load()}
      />

      {/* ── frozen-micros dialog (F1-ب) ─────────────────────────── */}
      <Dialog open={!!microsRow} onOpenChange={(o) => !o && setMicrosRow(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {isAr ? "المغذيات الدقيقة" : "Micronutrients"}
            </DialogTitle>
          </DialogHeader>
          {microsRow && (
            <>
              <p className="text-sm text-[var(--muted-foreground)]">
                {isAr && microsRow.name_ar ? microsRow.name_ar : microsRow.name}
                {" · "}
                {n1(microsRow.grams)} {isAr ? "جم" : "g"}
              </p>
              <MicrosPanel
                isAr={isAr}
                micros={microsRow.nutrition_snapshot?.micros}
                grams={microsRow.grams}
              />
              <p className="text-xs text-[var(--muted-foreground)]">
                {isAr
                  ? "القيم مجمَّدة لحظة التسجيل — تُعرض من لقطة الصف نفسه بلا أي تقييم."
                  : "Frozen at logging time — shown from the row's own snapshot, no verdicts."}
              </p>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* ── edit-grams dialog ───────────────────────────────────── */}
      <Dialog open={!!editRow} onOpenChange={(o) => !o && setEditRow(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>
              {isAr ? "تعديل الكمية" : "Edit amount"}
            </DialogTitle>
          </DialogHeader>
          {editRow && (
            <>
              <p className="text-sm text-[var(--muted-foreground)]">
                {isAr && editRow.name_ar ? editRow.name_ar : editRow.name}
              </p>
              <div>
                <Label htmlFor="diary-edit-grams">{isAr ? "الكمية (جرام)" : "Amount (grams)"}</Label>
                <Input
                  id="diary-edit-grams"
                  type="number"
                  min={1}
                  value={editGrams}
                  onChange={(e) => setEditGrams(e.target.value)}
                />
              </div>
              <p className="text-xs text-[var(--muted-foreground)]">
                {isAr
                  ? "يُعاد حساب السعرات والماكروز من قيم الصنف المحفوظة وقت التسجيل."
                  : "Calories and macros re-scale from the values frozen at logging time."}
              </p>
              <DialogFooter>
                <Button variant="outline" onClick={() => setEditRow(null)} disabled={saving}>
                  {isAr ? "إلغاء" : "Cancel"}
                </Button>
                <Button onClick={() => void saveEdit()} disabled={saving}>
                  {saving && <Loader2 className="me-1 h-4 w-4 animate-spin" />}
                  {isAr ? "حفظ" : "Save"}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* ── copy-day dialog ─────────────────────────────────────── */}
      <Dialog open={copyOpen} onOpenChange={setCopyOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{isAr ? "نسخ يوم كامل" : "Copy a full day"}</DialogTitle>
          </DialogHeader>
          <div>
            <Label htmlFor="diary-copy-from">
              {isAr ? "انسخ أصناف يوم…" : "Copy entries from…"}
            </Label>
            <Input
              id="diary-copy-from"
              type="date"
              value={copyFrom}
              onChange={(e) => e.target.value && setCopyFrom(e.target.value)}
            />
          </div>
          <p className="text-xs text-[var(--muted-foreground)]">
            {isAr
              ? "تُضاف كل أصناف اليوم المصدري إلى اليوم المعروض بنفس الكميات."
              : "Every entry of the source day is added to the day you are viewing, same amounts."}
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCopyOpen(false)} disabled={copying}>
              {isAr ? "إلغاء" : "Cancel"}
            </Button>
            <Button onClick={() => void runCopyDay()} disabled={copying}>
              {copying && <Loader2 className="me-1 h-4 w-4 animate-spin" />}
              {isAr ? "نسخ" : "Copy"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
