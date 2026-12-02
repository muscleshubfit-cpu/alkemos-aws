"use client";

import { useCallback, useState } from "react";
import { FileUp, Loader2, Upload } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { PageHeader, SectionCard } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

/**
 * ADMIN FOOD-IMPORT VIEW — F5-د (Wave-5 item 4 — owner order
 * 2026-12-03 «نفّذ البند التالي غير المنفذ حسب ترتيب الخطة المعتمدة
 * في المستودع»
 * [04-PHASED-PLAN-AR.md §F5-د «استيراد جداول أطعمة CSV/JSON للإدارة/
 * المدرب (بتحقق مخطط — csv-food-parser مكيّف)»]).
 *
 * The staff surface for importing FOOD TABLES (never user records —
 * decision 03 §1-14) into the food_catalog through the validated,
 * capped, rate-limited staff channel (/api/coach/food-import):
 *
 *   - the admin picks a .csv or .json file (or pastes its text);
 *   - the parser validates EVERY row against the catalog schema
 *     (required columns name/calories/protein/carbs/fat — honest
 *     per-row errors with row numbers);
 *   - the import is ATOMIC: any error → the whole file is rejected
 *     with the full error list and ZERO rows are inserted;
 *   - id / barcode conflicts with existing catalog rows are honest
 *     rejections (an import never overwrites an existing row);
 *   - every accepted row lands with source='staff_import' +
 *     accuracy_tier=1 (hand-curated) and default region EG
 *     (overridable per row by the region column).
 *
 * The accepted CSV columns (headers are case/underscore-insensitive):
 * name*, calories*, protein*, carbs*, fat*, fiber, basis
 * (per100g|per100ml only — per-serving rows are rejected with the
 * reason), servingsize, servingunit, servingweightgrams, brand,
 * barcode (8-14 digits), region, category, aliases (| or ;
 * separated), id, and the micronutrient columns sodiummg, sugarg,
 * saturatedfatg, cholesterolmg, potassiummg, calciummg, ironmg.
 */

type ImportOutcome =
  | { kind: "idle" }
  | { kind: "success"; inserted: number; rows: Array<{ id: string; name: string }> }
  | { kind: "errors"; errors: string[] };

export function AdminFoodImportView() {
  const { lang } = useI18n();
  const isAr = lang === "ar";

  const [format, setFormat] = useState<"csv" | "json">("csv");
  const [content, setContent] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<ImportOutcome>({ kind: "idle" });

  const onFile = useCallback((file: File | null) => {
    if (!file) return;
    setFileName(file.name);
    setOutcome({ kind: "idle" });
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? "");
      setContent(text);
      setFormat(file.name.toLowerCase().endsWith(".json") ? "json" : "csv");
    };
    reader.readAsText(file);
  }, []);

  const submit = useCallback(async () => {
    if (!content.trim()) {
      toast.error(isAr ? "الملف فارغ" : "The file is empty");
      return;
    }
    setBusy(true);
    setOutcome({ kind: "idle" });
    try {
      const res = await fetch("/api/coach/food-import", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ format, content }),
      });
      const body = (await res.json().catch(() => null)) as
        | { ok?: boolean; inserted?: number; rows?: Array<{ id: string; name: string }>; errors?: string[] }
        | null;
      if (res.ok && body?.ok) {
        setOutcome({ kind: "success", inserted: body.inserted ?? 0, rows: body.rows ?? [] });
        toast.success(
          isAr
            ? `تم استيراد ${body.inserted ?? 0} صنفًا إلى الكتالوج`
            : `Imported ${body.inserted ?? 0} foods into the catalog`,
        );
      } else {
        setOutcome({ kind: "errors", errors: body?.errors ?? [`${res.status} ${res.statusText}`] });
        toast.error(isAr ? "رُفض الملف — انظر الأخطاء" : "File rejected — see the errors");
      }
    } catch (e) {
      setOutcome({
        kind: "errors",
        errors: [e instanceof Error ? e.message : isAr ? "فشل الطلب" : "Request failed"],
      });
    } finally {
      setBusy(false);
    }
  }, [content, format, isAr]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={isAr ? "استيراد أطعمة (CSV/JSON)" : "Food import (CSV/JSON)"}
        sub={
          isAr
            ? "استيراد جداول أطعمة إلى كتالوج المنصة — تحقق مخطط لكل صف، قبول/رفض صادق، ولا يُستورد سجل مستخدم أبدًا."
            : "Import food tables into the platform catalog — per-row schema validation, honest accept/reject, and never any user record."
        }
      />

      <SectionCard
        title={isAr ? "الملف" : "The file"}
        sub={
          isAr
            ? "ملف CSV أو JSON (حتى 500 صف و256KB). الأعمدة الإلزامية: name, calories, protein, carbs, fat — والأعمدة الاختيارية: fiber, basis (per100g/per100ml فقط), servingsize, servingunit, servingweightgrams, brand, barcode, region, category, aliases, id, وأعمدة المغذيات الدقيقة."
            : "A CSV or JSON file (up to 500 rows and 256KB). Required columns: name, calories, protein, carbs, fat — optional: fiber, basis (per100g/per100ml only), servingsize, servingunit, servingweightgrams, brand, barcode, region, category, aliases, id, and the micronutrient columns."
        }
      >
        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-colors hover:bg-accent">
            <FileUp className="h-4 w-4" />
            {isAr ? "اختر ملفًا" : "Choose a file"}
            <input
              type="file"
              accept=".csv,.json,text/csv,application/json"
              className="hidden"
              onChange={(e) => onFile(e.target.files?.[0] ?? null)}
            />
          </label>
          {fileName && (
            <span className="text-sm text-[#6e6e73]" dir="ltr">
              {fileName} ({content.length.toLocaleString("en-US")} chars)
            </span>
          )}
          <select
            value={format}
            onChange={(e) => setFormat(e.target.value === "json" ? "json" : "csv")}
            className="rounded-lg border bg-transparent px-3 py-2 text-sm"
          >
            <option value="csv">CSV</option>
            <option value="json">JSON</option>
          </select>
        </div>

        <textarea
          value={content}
          onChange={(e) => {
            setContent(e.target.value);
            setOutcome({ kind: "idle" });
          }}
          rows={8}
          dir="ltr"
          placeholder={
            format === "csv"
              ? "name,calories,protein,carbs,fat,fiber,basis,brand,barcode,region\nChicken Breast,165,31,0,3.6,0,per100g,,,"
              : '[{"name":"Chicken Breast","calories":165,"protein":31,"carbs":0,"fat":3.6}]'
          }
          className="w-full rounded-xl border bg-[var(--background)] p-3 font-mono text-xs"
        />

        <div className="flex items-center gap-3">
          <Button onClick={submit} disabled={busy}>
            {busy ? <Loader2 className="me-1 h-4 w-4 animate-spin" /> : <Upload className="me-1 h-4 w-4" />}
            {isAr ? "استورد الملف" : "Import the file"}
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              setContent("");
              setFileName(null);
              setOutcome({ kind: "idle" });
            }}
            disabled={busy}
          >
            {isAr ? "تفريغ" : "Clear"}
          </Button>
        </div>
      </SectionCard>

      {outcome.kind === "success" && (
        <SectionCard title={isAr ? "نجح الاستيراد" : "Import accepted"}>
          <p className="text-sm font-medium">
            {isAr ? "الصفوف المدرجة" : "Inserted rows"}: {outcome.inserted.toLocaleString("en-US")}
          </p>
          <ul className="mt-2 max-h-64 space-y-1 overflow-auto rounded-xl border p-3 text-xs" dir="ltr">
            {outcome.rows.map((r) => (
              <li key={r.id} className="font-mono">
                {r.id} — {r.name}
              </li>
            ))}
          </ul>
        </SectionCard>
      )}

      {outcome.kind === "errors" && (
        <SectionCard title={isAr ? "رُفض الملف — الأخطاء" : "File rejected — the errors"}>
          <ul className="max-h-64 space-y-1 overflow-auto rounded-xl border p-3 text-xs" dir="ltr">
            {outcome.errors.map((e, i) => (
              <li key={i} className="font-mono text-[#b4451c]">
                {e}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-[#6e6e73]">
            {isAr
              ? "الاستيراد ذريّ: لا يُدرج أي صف عند وجود أي خطأ — صحّح الملف وأعد المحاولة."
              : "The import is atomic: zero rows are inserted when any error exists — fix the file and retry."}
          </p>
        </SectionCard>
      )}
    </div>
  );
}
