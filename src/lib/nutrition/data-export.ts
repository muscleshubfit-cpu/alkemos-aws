/**
 * DATA-EXPORT SERVER CORE — F5-د (Wave-5 item 4 — owner order
 * 2026-12-03 «نفّذ البند التالي غير المنفذ حسب ترتيب الخطة المعتمدة
 * في المستودع» [04-PHASED-PLAN-AR.md §F5-د «النطاق: تصدير CSV لبيانات
 * العميل (يوميات + قياسات) من سطح المدرب + تصدير عضو لبياناته
 * الخاصة»]).
 *
 * Runs ONLY in server contexts: the member route (`/api/my/export`
 * — the member's OWN rows, auth.uid() IS the owner) and the coach
 * route (`/api/coach/export` — the same builder for the coach's
 * assigned client, after the coach-over verification). NO separate
 * math exists for either caller — the F5-ب «same core» law.
 *
 * LAWS RIDING THIS MODULE (plan 04 §F5-د acceptance criterion 1 +
 * risk R11 [05 §3]):
 *   - «التصدير بمالك الصف حصرًا»: this module takes ONE userId and
 *     eq-scopes EVERY read to it on the tables' own owner columns
 *     (food_logs.user_id / progress_entries.client_id) — the exact
 *     ownership-scoping law the F5-ج review round pinned for the
 *     service-role client (RLS is bypassed BY DESIGN there; the eq
 *     scoping IS the isolation). It performs ZERO writes of ANY kind
 *     (pinned by the canary — a data export must never mutate data).
 *   - NO bulk/wildcard export surface exists anywhere: the builder is
 *     per-one-user only (R11's «صفر تصدير جماعي للأدمن بلا سجل» —
 *     there is no admin-wide export at all; every route gates on a
 *     single concrete owner identity).
 *   - The rows are exported EXACTLY as stored (the frozen history
 *     law): the diary macros are the row's OWN denormalized values
 *     (written at logging time from the frozen snapshot — 0135), so
 *     the export never re-derives anything from the snapshot and
 *     never joins any food table. History stays what was eaten.
 *   - RFC 4180 CSV, UTF-8 with BOM (Arabic names open correctly in
 *     Excel), CRLF line endings, every field honestly escaped
 *     (quotes doubled; commas/quotes/newlines quoted).
 */

import { supabaseAdmin } from "@/lib/supabase/admin";

/* ── the read shapes (exactly the columns the export needs) ────────── */

export interface FoodLogExportRow {
  log_date: string;
  meal: string;
  name: string;
  name_ar: string | null;
  source: string;
  source_id: string | null;
  barcode: string | null;
  grams: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  created_at: string;
}

export interface ProgressEntryExportRow {
  weight: number | null;
  waist: number | null;
  chest: number | null;
  hips: number | null;
  arm: number | null;
  neck: number | null;
  energy: number | null;
  adherence: number | null;
  notes: string | null;
  created_at: string;
}

export interface DataExportResult {
  csv: string;
  foodLogs: number;
  measurements: number;
  filename: string;
}

/* ── the single-source constants (the canary pins these) ───────────── */

/** The export's CSV column contract — one header, one record_type
 * column, the diary columns then the measurement columns (a unified
 * machine-parseable file: one CSV covering «يوميات + قياسات»). */
export const EXPORT_CSV_COLUMNS = [
  "record_type",
  "date",
  "meal",
  "name",
  "name_ar",
  "source",
  "source_id",
  "barcode",
  "grams",
  "calories",
  "protein",
  "carbs",
  "fat",
  "created_at",
  "weight_kg",
  "waist_cm",
  "chest_cm",
  "hips_cm",
  "arm_cm",
  "neck_cm",
  "energy",
  "adherence",
  "notes",
] as const;

/** The member file name (UTC today, the UTC-TIME-LAW). */
export const MEMBER_EXPORT_FILENAME_PREFIX = "alkemos-my-data-";
/** The coach's client file name. */
export const CLIENT_EXPORT_FILENAME_PREFIX = "alkemos-client-export-";

/* ── the pure CSV half (the canary's direct test surface) ──────────── */

/** RFC 4180 field escaping: quote a field when it contains a comma,
 * a double quote, CR or LF; escape embedded quotes by doubling them. */
export function csvEscape(field: string): string {
  if (/[",\r\n]/.test(field)) {
    return `"${field.replace(/"/g, '""')}"`;
  }
  return field;
}

/** One CSV line: the fields escaped and joined by commas + CRLF. */
export function csvLine(fields: Array<string | number | null>): string {
  return fields.map((f) => csvEscape(f === null ? "" : String(f))).join(",") + "\r\n";
}

/** The UTC calendar date of an ISO timestamp (the UTC-TIME-LAW: the
 * measurement's export date is the UTC day it was recorded on). */
export function utcDateOf(iso: string): string {
  return iso.slice(0, 10);
}

/** The UTC today as YYYY-MM-DD (file names ride it). */
export function utcTodayStamp(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Build the whole CSV text: BOM + header + every diary row (chronological)
 * + every measurement row (chronological). Empty data exports the header
 * alone — an honest empty export, never an error. */
export function buildCsvText(
  diary: FoodLogExportRow[],
  measurements: ProgressEntryExportRow[],
): string {
  const lines: string[] = ["\uFEFF"];
  lines.push(csvLine(EXPORT_CSV_COLUMNS as unknown as string[]));
  for (const r of diary) {
    lines.push(
      csvLine([
        "food_log",
        r.log_date,
        r.meal,
        r.name,
        r.name_ar ?? "",
        r.source,
        r.source_id ?? "",
        r.barcode ?? "",
        r.grams,
        r.calories,
        r.protein,
        r.carbs,
        r.fat,
        r.created_at,
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
      ]),
    );
  }
  for (const m of measurements) {
    lines.push(
      csvLine([
        "measurement",
        utcDateOf(m.created_at),
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        m.created_at,
        m.weight ?? "",
        m.waist ?? "",
        m.chest ?? "",
        m.hips ?? "",
        m.arm ?? "",
        m.neck ?? "",
        m.energy ?? "",
        m.adherence ?? "",
        m.notes ?? "",
      ]),
    );
  }
  return lines.join("");
}

/* ── the server half (the one builder for BOTH routes) ─────────────── */

/**
 * Build the member's (or the coach's client's — same core, same laws)
 * data export: the food diary rows + the progress measurements, as one
 * RFC-4180 CSV. READ-ONLY: exactly two eq-scoped selects, zero writes.
 */
export async function buildDataExport(userId: string): Promise<DataExportResult> {
  // two parallel capped-index reads (the F5-ج structural rails: the
  // (user_id, log_date) and (client_id, created_at) hot indexes)
  const [logsRes, progressRes] = await Promise.all([
    supabaseAdmin!
      .from("food_logs")
      .select(
        "log_date,meal,name,name_ar,source,source_id,barcode,grams,calories,protein,carbs,fat,created_at",
      )
      .eq("user_id", userId)
      .order("log_date", { ascending: true })
      .order("created_at", { ascending: true }),
    supabaseAdmin!
      .from("progress_entries")
      .select(
        "weight,waist,chest,hips,arm,neck,energy,adherence,notes,created_at",
      )
      .eq("client_id", userId)
      .order("created_at", { ascending: true }),
  ]);

  const diary = (logsRes.data ?? []) as FoodLogExportRow[];
  const measurements = (progressRes.data ?? []) as ProgressEntryExportRow[];

  const csv = buildCsvText(diary, measurements);
  return {
    csv,
    foodLogs: diary.length,
    measurements: measurements.length,
    filename: "",
  };
}

/** The member's own export file name (UTC today). */
export function memberExportFilename(): string {
  return `${MEMBER_EXPORT_FILENAME_PREFIX}${utcTodayStamp()}.csv`;
}

/** The coach's client export file name (UTC today). */
export function clientExportFilename(): string {
  return `${CLIENT_EXPORT_FILENAME_PREFIX}${utcTodayStamp()}.csv`;
}
