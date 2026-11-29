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
import { toast } from "sonner";

type SearchResult = {
  name: string;
  source: "local" | "catalog" | "openfoodfacts";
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
        : isAr ? "يدوي" : "Manual";

const n1 = (v: number) => Math.round(v);

export function DiaryView() {
  const { lang } = useI18n();
  const isAr = lang === "ar";
  const { profile } = useAuth();

  const [date, setDate] = useState(localToday);
  const [logs, setLogs] = useState<FoodLog[]>([]);
  const [recent, setRecent] = useState<FoodLog[]>([]);
  const [loading, setLoading] = useState(true);

  // add dialog (search pick / raw add / pin prefill — one compose form)
  const [addOpen, setAddOpen] = useState(false);
  const [addMeal, setAddMeal] = useState<MealKey>("breakfast");
  const [composeSource, setComposeSource] = useState<FoodLog["source"]>("manual");
  const [composeSourceId, setComposeSourceId] = useState<string | null>(null);
  const [composeBarcode, setComposeBarcode] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", grams: "100", cal: "", protein: "", carbs: "", fat: "" });
  const [saving, setSaving] = useState(false);
  // F1-ب: the picked row's serving options + micronutrients (catalog rows
  // that carry them — the additive search fields) ride the compose form:
  // the picker resolves a serving into grams, and the micros preview
  // scales with the CURRENT grams (live, from the row's per-100g record).
  const [composeServingOptions, setComposeServingOptions] = useState<SearchResult["servingOptions"]>(undefined);
  const [composeMicros, setComposeMicros] = useState<SearchResult["micros"]>(undefined);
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
      grams: String(prefill?.grams ?? 100),
      cal: prefill?.snapshot ? String(prefill.snapshot.calories) : "",
      protein: prefill?.snapshot ? String(prefill.snapshot.protein) : "",
      carbs: prefill?.snapshot ? String(prefill.snapshot.carbs) : "",
      fat: prefill?.snapshot ? String(prefill.snapshot.fat) : "",
    });
    // F1-ب: a pin prefill carries its own frozen micros (the row's own
    // record) — surfaced with the same panel; serving options are NOT
    // re-attached on a pin (the row's grams are the portion of record).
    setComposeServingOptions(undefined);
    setComposeMicros(prefill?.snapshot?.micros);
    setComposeTier(undefined);
    setQuery("");
    setResults([]);
    setShowResults(false);
    setAddOpen(true);
  };

  const pick = (r: SearchResult) => {
    // the search contract says "local" for the Alkemos library; the
    // diary's frozen provenance column says "library" (0135 CHECK).
    setComposeSource(r.source === "local" ? "library" : r.source);
    setComposeSourceId(r.catalogId ?? r.slug ?? null);
    setComposeBarcode(r.barcode ?? null);
    // F1-ب: the row's serving options + micronutrients ride the pick —
    // the default prefill stays defaultGrams ?? 100 (criterion 1: the
    // historical law untouched; a serving option is applied only when
    // the member actually picks one), and the micros preview scales with
    // whatever grams the form holds (the row's per-100g record).
    setComposeServingOptions(r.servingOptions);
    setComposeMicros(r.micros);
    setComposeTier(r.accuracyTier);
    setForm({
      name: r.name,
      grams: String(r.defaultGrams ?? 100),
      cal: String(r.per100g.calories),
      protein: String(r.per100g.protein),
      carbs: String(r.per100g.carbs),
      fat: String(r.per100g.fat),
    });
    setQuery("");
    setResults([]);
    setShowResults(false);
  };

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
            // F1-ب: freeze the picked row's own micros record at logging
            // time (absent for rows without them — the data-honesty law).
            ...(composeMicros && Object.keys(composeMicros).length
              ? { micros: composeMicros }
              : {}),
          },
        }),
      );
      toast.success(isAr ? "تم تسجيل الصنف" : "Food logged");
      setAddOpen(false);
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
        <div className="flex items-center gap-2">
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

      {/* ── quick actions: frequent pins + copy day + raw add ───── */}
      <div className="mt-6 rounded-2xl border border-[var(--edge)] bg-[var(--card)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-2 text-sm font-medium">
            <Pin className="h-4 w-4 text-[var(--muted-foreground)]" />
            {isAr ? "الأصناف المتكررة" : "Frequent foods"}
          </p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setCopyOpen(true)}>
              <Copy className="me-1 h-3.5 w-3.5" />
              {isAr ? "نسخ يوم" : "Copy day"}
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
              className="ps-10"
              autoComplete="off"
            />
            {searching && (
              <Loader2 className="absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-[var(--muted-foreground)]" />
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
            <div className="col-span-2">
              <Label htmlFor="diary-fat">{isAr ? "دهون / 100جم" : "Fat / 100g"}</Label>
              <Input
                id="diary-fat"
                type="number"
                min={0}
                value={form.fat}
                onChange={(e) => setForm({ ...form, fat: e.target.value })}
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
