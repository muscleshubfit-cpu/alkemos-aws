import { describe, it, expect, beforeEach, vi } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * data-export-f5d.test.ts — F5-د canary (openCalory integration review
 * Wave-5 item 4 «تقارير قابلة للتصدير» — owner order 2026-12-02
 * «نفّذ البند التالي غير المنفذ حسب ترتيب الخطة المعتمدة في
 * المستودع: docs/opencalory-integration-review-2026-11-28/» — and
 * the review-fixes frame: owner order 2026-12-02 «راجع ونفّذ
 * معالجة الملاحظات المكتشفة في F5-د» — section 8 below pins the five
 * detected remarks: byte-measured caps · DB read errors never yield
 * a success file · paged full export · the Excel formula-injection
 * guard · the UTC stamp law) — and the review-CONTINUATION frame:
 * owner order 2026-12-02 «واصل معالجة مراجعة F5-د» (the quote law
 * describe pins the strict RFC-4180 quote discipline — unclosed/
 * misplaced quotes are structural refusals — and the route's
 * fail-closed conflict reads) — and the separator-law frame: owner
 * order 2026-12-03 «جولة تصحيح محدودة للملاحظة المكتشفة في محلل
 * CSV» (the FINAL describe below pins the record-separator law
 * against the RFC-4180 grammar: CRLF the one legal separator · LF
 * the documented real-world deviation kept for compatibility · bare
 * CR a line-numbered structural refusal · CR/LF inside quotes
 * verbatim content).
 *
 * Pins the THREE acceptance criteria of 04-PHASED-PLAN-AR.md §F5-د
 * («النطاق: تصدير CSV لبيانات العميل (يوميات + قياسات) من سطح
 * المدرب + تصدير عضو لبياناته الخاصة + استيراد جداول أطعمة
 * CSV/JSON للإدارة/المدرب (بتحقق مخطط — csv-food-parser مكيّف)»):
 *
 *   (1) «التصدير بمالك الصف حصرًا + حد معدل طلبات» — the ONE
 *       builder takes exactly one userId and eq-scopes every read to
 *       it on the tables' own owner columns (zero writes anywhere);
 *       both export routes carry their rate limits (source pins),
 *       and NO bulk/wildcard surface exists (the member route has no
 *       client parameter at all; the coach route exports ONE
 *       coach-over-verified client per call — R11's «صفر تصدير
 *       جماعي للأدمن بلا سجل»);
 *   (2) «صفر استيراد سجلات مستخدمين (قرار 03 §1-14)» — the import
 *       parser's accepted schema is FOOD columns only (no user field
 *       exists anywhere in it), and the import route's only write is
 *       food_catalog (source pins);
 *   (3) «كاناري: ملف CSV مستورد يفحص ويقبل/يرفض بصدق» — the parser
 *       accepts a fully-valid file into exact catalog rows and
 *       rejects EVERY dishonest case honestly: missing required
 *       columns (file-level), per-row errors with row numbers, the
 *       perServing basis refusal (the runtime reader's per-100g law
 *       — never a silently distorted row), invalid barcodes, the row
 *       and size caps, and the in-file id dedupe.
 *
 * Plus the export's own laws: RFC 4180 escaping (quotes doubled,
 * commas/quotes/newlines quoted), UTF-8 BOM + CRLF (Arabic opens
 * correctly in Excel), the frozen-history export (the row's OWN
 * denormalized macros — never re-derived from any food table), the
 * unified one-file contract (record_type column covering «يوميات +
 * قياسات»), and constraint 5 (zero source-project reference on
 * user-facing surfaces).
 */

const read = (p: string) => readFileSync(join(process.cwd(), p), "utf8");

// ── the admin client: module-mocked (the F5-ب/F5-ج canary pattern) so
// buildDataExport runs against controllable rows and EVERY write
// attempt is RECORDED (criterion 1's behavioral half) — and the
// ownership-scoping recorder proves every read is eq-bound to the
// requested userId on the table's own owner column. ──────────────────
const tableData: Record<string, Array<Record<string, unknown>>> = {};
// review-fixes remark 2 — injectable read failures (a failed read must
// REJECT the build, never yield a header-only "success" file)
const tableErrors: Record<string, { message: string } | null> = {};
// review-fixes remark 3 — the pagination recorder (which .range() pages
// each paged read walked — the full-export proof)
const rangeLog: Array<{ table: string; from: number; to: number }> = [];
const writeAttempts: string[] = [];
const eqLog: Array<{ table: string; column: string; value: unknown }> = [];
const tableReads: string[] = [];
const selectColumns: Array<{ table: string; columns: string }> = [];

vi.mock("@/lib/supabase/admin", () => ({
  supabaseAdmin: {
    from: vi.fn((table: string) => {
      tableReads.push(table);
      return makeTableChain(table);
    }),
    rpc: vi.fn(() => Promise.resolve({ data: null, error: null })),
    storage: {
      from: vi.fn(() => {
        throw new Error("storage not exercised by this canary");
      }),
    },
  },
  isSupabaseAdminConfigured: true,
}));

function makeTableChain(table: string): Record<string, unknown> {
  const rows = () => tableData[table] ?? [];
  const chain: Record<string, unknown> = {};
  // review-fixes remark 3 — the range window the query asked for (no
  // .range() call = the whole table: the pre-pagination behavior)
  let rangeFrom = 0;
  let rangeTo = Number.MAX_SAFE_INTEGER;
  const recordWrite = (m: string) => () => {
    writeAttempts.push(`${table}.${m}`);
    return Promise.resolve({ data: null, error: null });
  };
  chain.then = (
    onFulfilled: (v: unknown) => unknown,
    onRejected?: (r: unknown) => unknown,
  ) =>
    Promise.resolve({
      // remark 2 — an injected read failure answers error (never data);
      // remark 3 — the page is the .range() slice of the table
      data: tableErrors[table] ? null : rows().slice(rangeFrom, rangeTo + 1),
      error: tableErrors[table] ?? null,
    }).then(onFulfilled, onRejected);
  chain.select = vi.fn((columns: string) => {
    selectColumns.push({ table, columns });
    return chain;
  });
  for (const m of ["in", "gte", "order", "limit"]) {
    (chain as Record<string, unknown>)[m] = vi.fn(() => chain);
  }
  // remark 3 — the .range() page recorder (PostgREST ranges are
  // inclusive: .range(from, to) serves rows from..to)
  chain.range = vi.fn((from: number, to: number) => {
    rangeFrom = from;
    rangeTo = to;
    rangeLog.push({ table, from, to });
    return chain;
  });
  // the ownership-scoping recorder (criterion 1's core proof)
  chain.eq = vi.fn((column: string, value: unknown) => {
    eqLog.push({ table, column, value });
    return chain;
  });
  chain.maybeSingle = vi.fn(async () => ({ data: rows()[0] ?? null, error: null }));
  chain.insert = vi.fn(recordWrite("insert"));
  chain.update = vi.fn(recordWrite("update"));
  chain.upsert = vi.fn(recordWrite("upsert"));
  chain.delete = vi.fn(recordWrite("delete"));
  return chain;
}

import {
  EXPORT_CSV_COLUMNS,
  MEMBER_EXPORT_FILENAME_PREFIX,
  CLIENT_EXPORT_FILENAME_PREFIX,
  EXPORT_PAGE_SIZE,
  csvEscape,
  csvFormulaGuard,
  csvLine,
  utcDateOf,
  buildCsvText,
  buildDataExport,
  memberExportFilename,
  clientExportFilename,
  DataExportReadError,
  type FoodLogExportRow,
  type ProgressEntryExportRow,
} from "@/lib/nutrition/data-export";
import {
  parseFoodImportCsv,
  parseFoodImportJson,
  foodImportByteLength,
  FOOD_IMPORT_SOURCE,
  FOOD_IMPORT_ACCURACY_TIER,
  FOOD_IMPORT_DEFAULT_REGION,
  FOOD_IMPORT_ID_PREFIX,
  FOOD_IMPORT_MAX_ROWS,
  FOOD_IMPORT_MAX_BYTES,
} from "@/lib/food-import-parser";

/* ── fixture helpers ───────────────────────────────────────────────── */

function logRow(over: Partial<FoodLogExportRow> = {}): FoodLogExportRow {
  return {
    log_date: "2026-12-01",
    meal: "breakfast",
    name: "Chicken Breast",
    name_ar: "صدور دجاج",
    source: "library",
    source_id: null,
    barcode: null,
    grams: 150,
    calories: 247.5,
    protein: 46.5,
    carbs: 0,
    fat: 5.4,
    created_at: "2026-12-01T07:15:30.000Z",
    ...over,
  };
}

function measureRow(over: Partial<ProgressEntryExportRow> = {}): ProgressEntryExportRow {
  return {
    weight: 82.5,
    waist: 95,
    chest: 102,
    hips: null,
    arm: 36,
    neck: 40,
    energy: 8,
    adherence: 9,
    notes: "أسبوع جيد",
    created_at: "2026-12-02T18:00:00.000Z",
    ...over,
  };
}

beforeEach(() => {
  for (const k of Object.keys(tableData)) delete tableData[k];
  for (const k of Object.keys(tableErrors)) delete tableErrors[k];
  writeAttempts.length = 0;
  eqLog.length = 0;
  tableReads.length = 0;
  selectColumns.length = 0;
  rangeLog.length = 0;
});

/* ═══ 1 — Criterion 1: the export core (owner-exclusive, read-only) ══ */

describe("F5-د — criterion 1 «التصدير بمالك الصف حصرًا + حد معدل طلبات»", () => {
  it("the member route has NO client parameter — the exported identity is the session's own auth.id, and no bulk surface exists", () => {
    const src = read("src/app/api/my/export/route.ts");
    expect(src).toContain("requireUser(request)");
    expect(src).not.toMatch(/clientId|searchParams\.get/);
    expect(src).toContain('rateLimit(`export:user:${auth.id}`');
    expect(src).toContain("429");
  });

  it("the coach route: staff + coach-over + rate limit + the honest 404 (the F5-ب/F5-ج gates' law)", () => {
    const src = read("src/app/api/coach/export/route.ts");
    expect(src).toContain("requireCoach(request)");
    expect(src).toContain('from("coach_assignments")');
    expect(src).toContain(".eq");
    expect(src).toContain("404");
    expect(src).toContain('rateLimit(`export:coach:${auth.id}`');
    expect(src).toContain("429");
    // read-only by design: an export surface has no POST anywhere
    expect(src).not.toContain("export async function POST");
    expect(src).toContain("const auth = await requireCoach(request)");
  });

  it("buildDataExport eq-scopes EVERY read to the one requested userId on the tables' own owner columns (the ownership recorder)", async () => {
    tableData["food_logs"] = [logRow() as unknown as Record<string, unknown>];
    tableData["progress_entries"] = [
      measureRow() as unknown as Record<string, unknown>,
    ];
    const out = await buildDataExport("user-111");
    expect(out.foodLogs).toBe(1);
    expect(out.measurements).toBe(1);
    // the ownership scoping: food_logs on user_id, progress_entries on client_id
    expect(eqLog).toContainEqual({ table: "food_logs", column: "user_id", value: "user-111" });
    expect(eqLog).toContainEqual({
      table: "progress_entries",
      column: "client_id",
      value: "user-111",
    });
    // no other table is read
    expect(new Set(tableReads)).toEqual(new Set(["food_logs", "progress_entries"]));
  });

  it("the export path performs ZERO writes of ANY kind (the behavioral write-recorder)", async () => {
    tableData["food_logs"] = [logRow() as unknown as Record<string, unknown>];
    tableData["progress_entries"] = [];
    await buildDataExport("user-222");
    expect(writeAttempts).toEqual([]);
  });

  it("the diary read carries the row's OWN denormalized macro columns — never nutrition_snapshot (the frozen-history export law)", () => {
    const src = read("src/lib/nutrition/data-export.ts");
    const diarySelect = src.match(/from\("food_logs"\)[\s\S]{0,400}?\.select\(\s*"([^"]+)"/)?.[1] ?? "";
    expect(diarySelect).toContain("calories");
    expect(diarySelect).toContain("protein");
    expect(diarySelect).toContain("carbs");
    expect(diarySelect).toContain("fat");
    expect(diarySelect).not.toContain("nutrition_snapshot");
    // both feeds ride one parallel wave (the F5-г structural rails)
    expect(src).toContain("Promise.all");
  });

  it("file names: the member's own prefix and the coach's client prefix, UTC-dated", () => {
    expect(MEMBER_EXPORT_FILENAME_PREFIX).toBe("alkemos-my-data-");
    expect(CLIENT_EXPORT_FILENAME_PREFIX).toBe("alkemos-client-export-");
    expect(memberExportFilename()).toMatch(/^alkemos-my-data-\d{4}-\d{2}-\d{2}\.csv$/);
    expect(clientExportFilename()).toMatch(/^alkemos-client-export-\d{4}-\d{2}-\d{2}\.csv$/);
  });

  it("the export route's response headers: the RFC-4180 contract, attachment, no-store", () => {
    const src = read("src/app/api/my/export/route.ts");
    expect(src).toContain("text/csv; charset=utf-8");
    expect(src).toContain("attachment; filename=");
    expect(src).toContain("no-store");
  });
});

/* ═══ 2 — the CSV contract (RFC 4180 + BOM + CRLF) ═══════════════════ */

describe("F5-د — the CSV contract (one file covering «يوميات + قياسات»)", () => {
  it("csvEscape: plain fields untouched; commas, quotes and newlines force quoting; embedded quotes are doubled", () => {
    expect(csvEscape("plain")).toBe("plain");
    expect(csvEscape("a,b")).toBe('"a,b"');
    expect(csvEscape('say "hi"')).toBe('"say ""hi"""');
    expect(csvEscape("line1\nline2")).toBe('"line1\nline2"');
    expect(csvEscape("cr\r lf")).toBe('"cr\r lf"');
  });

  it("csvLine joins by comma and terminates with CRLF", () => {
    expect(csvLine(["a", 1, null])).toBe("a,1,\r\n");
  });

  it("utcDateOf: the UTC calendar day of the ISO timestamp (the UTC-TIME-LAW)", () => {
    expect(utcDateOf("2026-12-02T23:59:59.999Z")).toBe("2026-12-02");
    expect(utcDateOf("2026-12-03T00:00:00.000Z")).toBe("2026-12-03");
  });

  it("the unified header contract — record_type + the diary columns + the measurement columns, in order", () => {
    expect(EXPORT_CSV_COLUMNS).toEqual([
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
    ]);
  });

  it("buildCsvText: BOM + header + every diary row + every measurement row, values EXACTLY as stored (nulls empty, Arabic intact)", () => {
    const csv = buildCsvText([logRow()], [measureRow()]);
    expect(csv.startsWith("\uFEFF")).toBe(true);
    const lines = csv.split("\r\n");
    expect(lines[0]).toBe("\uFEFF" + EXPORT_CSV_COLUMNS.join(","));
    // the diary row: record_type/date/meal/name/name_ar/macros/created_at + the 9
    // measurement columns empty
    expect(lines[1]).toBe(
      "food_log,2026-12-01,breakfast,Chicken Breast,صدور دجاج,library,,,150,247.5,46.5,0,5.4,2026-12-01T07:15:30.000Z,,,,,,,,,",
    );
    // the measurement row: record_type/date + the 11 food columns empty +
    // created_at + the measurement columns
    expect(lines[2]).toBe(
      "measurement,2026-12-02,,,,,,,,,,,,2026-12-02T18:00:00.000Z,82.5,95,102,,36,40,8,9,أسبوع جيد",
    );
    expect(lines[3]).toBe(""); // final CRLF
  });

  it("empty data exports the BOM + header alone — an honest empty export, never an error", () => {
    const csv = buildCsvText([], []);
    expect(csv).toBe("\uFEFF" + EXPORT_CSV_COLUMNS.join(",") + "\r\n");
  });

  it("a field containing a comma/quote/newline is honestly escaped (RFC 4180 through the whole builder)", () => {
    const csv = buildCsvText(
      [logRow({ name: 'Dinner "special", 300g' })],
      [measureRow({ notes: "قيد, ملاحظة" })],
    );
    expect(csv).toContain('"Dinner ""special"", 300g"');
    expect(csv).toContain('"قيد, ملاحظة"');
  });

  it("buildDataExport assembles the whole file through the same builder (the routes' one core)", async () => {
    tableData["food_logs"] = [
      logRow({ name: "Rice", name_ar: "أرز", grams: 200, calories: 260 }) as unknown as Record<
        string,
        unknown
      >,
    ];
    tableData["progress_entries"] = [
      measureRow({ weight: 80, notes: null }) as unknown as Record<string, unknown>,
    ];
    const out = await buildDataExport("user-333");
    expect(out.foodLogs).toBe(1);
    expect(out.measurements).toBe(1);
    expect(out.csv).toContain("food_log,2026-12-01,breakfast,Rice,أرز");
    expect(out.csv).toContain("measurement,2026-12-02,,,,,,,,,,,,2026-12-02T18:00:00.000Z,80");
  });
});

/* ═══ 3 — Criterion 2: zero user-record imports ══════════════════════ */

describe("F5-د — criterion 2 «صفر استيراد سجلات مستخدمين» (decision 03 §1-14)", () => {
  it("the accepted import schema is FOOD columns only — no user field exists anywhere in it", () => {
    const src = read("src/lib/food-import-parser.ts");
    const interfaceMatch = src.match(
      /export interface FoodImportCatalogRow \{([\s\S]*?)\n\}/,
    )?.[1] ?? "";
    const fields = interfaceMatch
      .split("\n")
      .map((l) => l.trim().split(":")[0])
      .filter((f) => f && !f.startsWith("//"));
    for (const forbidden of ["user", "user_id", "client", "client_id", "member", "profile", "email"]) {
      expect(fields.some((f) => f.includes(forbidden))).toBe(false);
    }
    expect(fields).toContain("name");
    expect(fields).toContain("calories");
  });

  it("the import route's ONLY write is food_catalog — no member table is ever written by the import channel", () => {
    const src = read("src/app/api/coach/food-import/route.ts");
    const inserts = src.match(/\.from\("([^"]+)"\)\s*\n?\s*\.insert/g) ?? [];
    for (const ins of inserts) {
      expect(ins).toContain('from("food_catalog")');
    }
    expect(inserts.length).toBeGreaterThan(0);
    expect(src).not.toMatch(/from\("(food_logs|progress_entries|profiles|nutrition_goal_adjustments)"\)/);
  });

  it("the import gate is STAFF (admin + coach — the plan's «للإدارة/المدرب»): requireCoach, never the member session", () => {
    const src = read("src/app/api/coach/food-import/route.ts");
    expect(src).toContain("requireCoach(request)");
    expect(src).not.toContain("requireUser(request)");
    expect(src).toContain('rateLimit(`food-import:${auth.id}`');
  });
});

/* ═══ 4 — Criterion 3: the imported file is checked + accepted/ ═══════
   ═══ rejected HONESTLY (the adapted csv-food-parser) ═══════════════ */

describe("F5-د — criterion 3 «ملف CSV مستورد يفحص ويقبل/يرفض بصدق»", () => {
  const VALID_CSV = [
    "name,calories,protein,carbs,fat,fiber,basis,brand,barcode,region,category,aliases",
    "Chicken Breast,165,31,0,3.6,0,per100g,,,EG,protein,دجاج | chicken",
    "Milk 3.25%,61,3.2,4.8,3.3,0,per100ml,BrandA,6291234567890,EG,dairy,لبن",
  ].join("\n");

  it("a fully-valid CSV is ACCEPTED into exact catalog rows (the F3-b contract)", () => {
    const { rows, errors } = parseFoodImportCsv(VALID_CSV);
    expect(errors).toEqual([]);
    expect(rows).toHaveLength(2);
    const first = rows[0];
    expect(first.name).toBe("Chicken Breast");
    expect(first.basis).toBe("per100g");
    expect(first.calories).toBe(165);
    expect(first.protein).toBe(31);
    expect(first.carbs).toBe(0);
    expect(first.fat).toBe(3.6);
    expect(first.fiber).toBe(0);
    expect(first.source).toBe(FOOD_IMPORT_SOURCE);
    expect(first.accuracy_tier).toBe(FOOD_IMPORT_ACCURACY_TIER);
    expect(first.region).toBe("EG");
    expect(first.category).toBe("protein");
    expect(first.aliases).toBe("دجاج | chicken");
    expect(first.id.startsWith(FOOD_IMPORT_ID_PREFIX)).toBe(true);
    expect(JSON.parse(first.micronutrients_json)).toEqual({});
    expect(JSON.parse(first.serving_options_json)).toEqual([]);
    const second = rows[1];
    expect(second.basis).toBe("per100ml");
    expect(second.barcode).toBe("6291234567890");
    expect(second.serving_unit).toBe("ml");
    expect(second.brand).toBe("BrandA");
  });

  it("the single-source constants (provenance, tier, region, caps) are pinned", () => {
    expect(FOOD_IMPORT_SOURCE).toBe("staff_import");
    expect(FOOD_IMPORT_ACCURACY_TIER).toBe(1);
    expect(FOOD_IMPORT_DEFAULT_REGION).toBe("EG");
    expect(FOOD_IMPORT_ID_PREFIX).toBe("imp:");
    expect(FOOD_IMPORT_MAX_ROWS).toBe(500);
    expect(FOOD_IMPORT_MAX_BYTES).toBe(256 * 1024);
  });

  it("missing required columns → the FILE is rejected with the named columns (Row 1)", () => {
    const { rows, errors } = parseFoodImportCsv("name,calories\nRice,130");
    expect(rows).toEqual([]);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toBe("Row 1: missing required column(s): protein, carbs, fat");
  });

  it("per-row honest rejections, each with its row number: missing name, negative macros, bad fiber, bad servingSize, bad barcode", () => {
    const csv = [
      "name,calories,protein,carbs,fat,fiber,servingsize,barcode",
      ",100,10,10,10,0,100,", // missing name
      "Rice,130,2.8,28,0.4,0,100,", // valid row between errors
      "Bad,-5,10,10,10,0,100,", // negative calories
      "FiberBad,100,10,10,10,-1,100,", // negative fiber
      "SizeBad,100,10,10,10,0,abc,", // invalid servingSize
      "BarBad,100,10,10,10,0,100,12345", // barcode not 8-14 digits
    ].join("\n");
    const { rows, errors } = parseFoodImportCsv(csv);
    expect(rows).toHaveLength(1); // Rice survives — errors are per-row, honest
    expect(errors).toHaveLength(5);
    expect(errors[0]).toContain('Row 2: missing required "name"');
    expect(errors[1]).toContain("Row 4: invalid or negative required macro(s): calories");
    expect(errors[2]).toContain('Row 5: invalid or negative "fiber"');
    expect(errors[3]).toContain('Row 6: invalid "servingSize"');
    expect(errors[4]).toContain('Row 7: invalid "barcode"');
  });

  it("the perServing basis is REFUSED with the honest reason — never a silently distorted row (the runtime reader's per-100g law)", () => {
    const csv = "name,calories,protein,carbs,fat,basis\nPizza slice,470,22,56,17,perServing";
    const { rows, errors } = parseFoodImportCsv(csv);
    expect(rows).toEqual([]);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain("Row 2");
    expect(errors[0]).toContain("perServing");
    expect(errors[0]).toContain("per-100g");
    // JSON path: the SAME refusal
    const json = JSON.stringify([
      { name: "Pizza slice", calories: 470, protein: 22, carbs: 56, fat: 17, basis: "perServing" },
    ]);
    const jsonResult = parseFoodImportJson(json);
    expect(jsonResult.rows).toEqual([]);
    expect(jsonResult.errors[0]).toContain("perServing");
  });

  it("unknown/invalid basis values are refused (not silently defaulted)", () => {
    const csv = "name,calories,protein,carbs,fat,basis\nRice,130,2.8,28,0.4,perLiter";
    const { rows, errors } = parseFoodImportCsv(csv);
    expect(rows).toEqual([]);
    expect(errors[0]).toContain("perServing");
  });

  it("in-file duplicate ids are deduped with a suffix; an explicit id is honored", () => {
    const csv =
      "name,calories,protein,carbs,fat,id\nRice,130,2.8,28,0.4,same:1\nRice again,130,2.8,28,0.4,same:1";
    const { rows, errors } = parseFoodImportCsv(csv);
    expect(errors).toEqual([]);
    expect(rows[0].id).toBe("same:1");
    expect(rows[1].id).toBe("same:1-2");
  });

  it("the row cap: a file beyond 500 rows is rejected file-level (zero rows parsed)", () => {
    const header = "name,calories,protein,carbs,fat";
    const many = [header, ...Array.from({ length: 501 }, (_, i) => `Food ${i},1,1,1,1`)].join("\n");
    const { rows, errors } = parseFoodImportCsv(many);
    expect(rows).toEqual([]);
    expect(errors[0]).toContain("row cap");
  });

  it("the size cap: content beyond 256KB is rejected file-level", () => {
    const huge = "name,calories,protein,carbs,fat\n" + "x".repeat(FOOD_IMPORT_MAX_BYTES + 1);
    const { rows, errors } = parseFoodImportCsv(huge);
    expect(rows).toEqual([]);
    expect(errors[0]).toContain("size cap");
  });

  it("empty input is rejected honestly ('CSV input is empty' — never a silent zero)", () => {
    expect(parseFoodImportCsv("   ").errors).toEqual(["CSV input is empty"]);
  });

  it("RFC 4180 quoted fields parse correctly (embedded commas, escaped quotes, newlines)", () => {
    const csv = [
      'name,calories,protein,carbs,fat',
      '"Yogurt, greek",59,10,3.6,0.4',
      '"Say ""pure"" honey",304,0.3,82,0,',
    ].join("\n");
    const { rows, errors } = parseFoodImportCsv(csv);
    expect(errors).toEqual([]);
    expect(rows[0].name).toBe("Yogurt, greek");
    expect(rows[1].name).toBe('Say "pure" honey');
  });

  it("a UTF-8 BOM on the file header is handled (Excel-saved files)", () => {
    const { rows, errors } = parseFoodImportCsv("\uFEFF" + VALID_CSV);
    expect(errors).toEqual([]);
    expect(rows).toHaveLength(2);
  });

  it("the micronutrient columns land in micronutrients_json; an invalid micro column is a per-row honest error", () => {
    const csv = [
      "name,calories,protein,carbs,fat,sodiummg,sugarg,ironmg",
      "Soup,40,2,6,1.2,320,1.5,0.4",
      "BadMicro,40,2,6,1.2,-5,1,1",
    ].join("\n");
    const { rows, errors } = parseFoodImportCsv(csv);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('Row 3: invalid or negative "sodiummg"');
    expect(JSON.parse(rows[0].micronutrients_json)).toEqual({
      sodiumMg: 320,
      sugarG: 1.5,
      ironMg: 0.4,
    });
  });

  it("an explicit servingWeightGrams + custom unit builds ONE serving option; nothing is ever invented without it", () => {
    const csv = [
      "name,calories,protein,carbs,fat,servingunit,servingsize,servingweightgrams",
      "Cookie,480,6,60,22,pc,1,30",
    ].join("\n");
    const { rows, errors } = parseFoodImportCsv(csv);
    expect(errors).toEqual([]);
    const options = JSON.parse(rows[0].serving_options_json);
    expect(options).toEqual([
      { id: "pc", label: "pc (30g)", unit: "pc", grams: 30, defaultAmount: 1 },
    ]);
    // without an explicit weight: no invented options
    const plain = parseFoodImportCsv("name,calories,protein,carbs,fat\nRice,130,2.8,28,0.4");
    expect(JSON.parse(plain.rows[0].serving_options_json)).toEqual([]);
  });
});

/* ═══ 5 — the JSON importer (the same laws, JSON shape) ═══════════════ */

describe("F5-د — the JSON importer", () => {
  it("an array root of valid items is accepted; nutrientsPerBasis or flat macros both work", () => {
    const json = JSON.stringify([
      {
        name: "Chicken Breast",
        nutrientsPerBasis: { calories: 165, protein: 31, carbs: 0, fat: 3.6, fiber: 0 },
        basis: "per100g",
      },
      { name: "Rice", calories: 130, protein: 2.8, carbs: 28, fat: 0.4 },
    ]);
    const { rows, errors } = parseFoodImportJson(json);
    expect(errors).toEqual([]);
    expect(rows).toHaveLength(2);
    expect(rows[0].calories).toBe(165);
    expect(rows[1].basis).toBe("per100g");
    expect(rows[1].fiber).toBe(0);
  });

  it('an object root with a "foods" (or "items") array is accepted; any other root is refused', () => {
    const foods = parseFoodImportJson(JSON.stringify({ foods: [{ name: "Milk", calories: 61, protein: 3.2, carbs: 4.8, fat: 3.3 }] }));
    expect(foods.errors).toEqual([]);
    expect(foods.rows).toHaveLength(1);
    const items = parseFoodImportJson(JSON.stringify({ items: [{ name: "Milk", calories: 61, protein: 3.2, carbs: 4.8, fat: 3.3 }] }));
    expect(items.rows).toHaveLength(1);
    const bad = parseFoodImportJson(JSON.stringify({ data: [] }));
    expect(bad.rows).toEqual([]);
    expect(bad.errors[0]).toContain('"foods" or "items"');
  });

  it("invalid JSON is refused with the parse error; per-item honest errors carry their item numbers", () => {
    const broken = parseFoodImportJson("{ not json");
    expect(broken.rows).toEqual([]);
    expect(broken.errors[0]).toContain("Invalid JSON");
    const badItems = parseFoodImportJson(
      JSON.stringify([
        { calories: 100, protein: 1, carbs: 1, fat: 1 }, // missing name
        { name: "Rice", calories: 130, protein: 2.8, carbs: 28, fat: 0.4 },
        { name: "Bad", calories: "abc", protein: 1, carbs: 1, fat: 1 },
      ]),
    );
    expect(badItems.rows).toHaveLength(1);
    expect(badItems.errors).toHaveLength(2);
    expect(badItems.errors[0]).toContain('Item 1: missing required "name"');
    expect(badItems.errors[1]).toContain("Item 3: invalid or negative required macro(s): calories");
  });

  it("the row cap applies to JSON too (501 items → file-level refusal)", () => {
    const many = JSON.stringify(
      Array.from({ length: 501 }, () => ({ name: "x", calories: 1, protein: 1, carbs: 1, fat: 1 })),
    );
    const { rows, errors } = parseFoodImportJson(many);
    expect(rows).toEqual([]);
    expect(errors[0]).toContain("row cap");
  });
});

/* ═══ 6 — the import route's atomic + conflict laws (source pins) ════ */

describe("F5-د — the import route: atomic, conflict-honest, capped", () => {
  it("the import is ATOMIC: parse errors → 422 BEFORE any insert (the insert is never reached)", () => {
    const src = read("src/app/api/coach/food-import/route.ts");
    const errorReturn = src.indexOf("status: 422");
    const insertCall = src.indexOf(".insert(");
    expect(errorReturn).toBeGreaterThan(-1);
    expect(insertCall).toBeGreaterThan(errorReturn);
    // the conflict checks ride BEFORE the insert too
    const conflictCheck = src.indexOf('.in("id"');
    expect(conflictCheck).toBeGreaterThan(-1);
    expect(insertCall).toBeGreaterThan(conflictCheck);
  });

  it("id and barcode conflicts are honest errors (an import never overwrites an existing catalog row)", () => {
    const src = read("src/app/api/coach/food-import/route.ts");
    expect(src).toContain('already exists in the catalog');
    expect(src).toContain('.in("id", ids)');
    expect(src).toContain('.in("barcode", barcodes)');
  });

  it("the body contract: { format, content } with the size cap (413) and the row cap (422)", () => {
    const src = read("src/app/api/coach/food-import/route.ts");
    expect(src).toContain("413");
    expect(src).toContain("FOOD_IMPORT_MAX_BYTES");
    expect(src).toContain("FOOD_IMPORT_MAX_ROWS");
  });
});

/* ═══ 7 — bilingual UI + constraint 5 (zero source-project reference) ═ */

describe("F5-د — bilingual surfaces + constraint 5", () => {
  it("the member's export button exists on the diary in BOTH languages (distinct)", () => {
    const src = read("src/components/views/DiaryView.tsx");
    expect(src).toContain('isAr ? "تصدير CSV" : "Export CSV"');
    expect(src).toContain("/api/my/export");
  });

  it("the coach's export button exists on the client page in BOTH languages (distinct)", () => {
    const src = read("src/components/coach/ClientExportButton.tsx");
    expect(src).toContain('isAr ? "تصدير تقرير CSV" : "Export CSV report"');
    expect(src).toContain("/api/coach/export?clientId=");
  });

  it("the admin import page is bilingual (distinct titles, errors, success)", () => {
    const src = read("src/components/views/AdminFoodImportView.tsx");
    expect(src).toContain('isAr ? "استيراد أطعمة (CSV/JSON)" : "Food import (CSV/JSON)"');
    expect(src).toContain('isAr ? "رُفض الملف — الأخطاء" : "File rejected — the errors"');
    expect(src).toContain("Imported");
  });

  it("constraint 5 — zero source-project reference on the four user-facing surfaces", () => {
    for (const p of [
      "src/components/views/DiaryView.tsx",
      "src/components/coach/ClientExportButton.tsx",
      "src/components/views/AdminFoodImportView.tsx",
      "src/app/api/my/export/route.ts",
      "src/app/api/coach/export/route.ts",
      "src/app/api/coach/food-import/route.ts",
    ]) {
      const src = read(p);
      expect(src.toLowerCase()).not.toContain("opencalory");
    }
  });

  it("the coach client page change is addition-only: one import + one mount after the F5-г widgets", () => {
    const src = read("src/components/views/CoachClientView.tsx");
    expect(src.match(/import \{ ClientExportButton \}/g)?.length).toBe(1);
    expect(src.match(/<ClientExportButton /g)?.length).toBe(1);
    const widgetsMount = src.indexOf("<CoachWidgets ");
    const exportMount = src.indexOf("<ClientExportButton ");
    expect(exportMount).toBeGreaterThan(widgetsMount);
  });

  it("the admin nav carries the import entry (bilingual)", () => {
    const src = read("src/components/admin/AdminShell.tsx");
    expect(src).toContain('href: "/admin/food-import"');
    expect(src).toContain('ar: "استيراد أطعمة"');
    expect(src).toContain('en: "Food import"');
  });
});

/* ═══ 8 — the review-fixes frame: the five detected remarks ═════════ */

describe("F5-د review-fixes — the five detected remarks (owner order 2026-12-02)", () => {
  /* ── remark 1 — the size caps measured in UTF-8 BYTES, before any parsing ── */

  it("remark 1 — foodImportByteLength measures UTF-8 BYTES (an Arabic letter = 2 bytes: the char-count under-counter)", () => {
    expect(foodImportByteLength("")).toBe(0);
    expect(foodImportByteLength("a")).toBe(1);
    expect(foodImportByteLength("ab")).toBe(2);
    expect(foodImportByteLength("ب")).toBe(2);
    expect(foodImportByteLength("aب")).toBe(3); // mixed: 1 + 2
    expect(foodImportByteLength("صدور دجاج")).toBe(17); // 8 Arabic letters (16) + 1 space
  });

  it("remark 1 — a CSV whose CHAR count passes the cap but whose BYTES exceed it is refused (the Arabic under-count case)", () => {
    // 131,073 chars (< 262,144) but 262,146 UTF-8 BYTES (> 262,144):
    // the old character check passed this file; the byte check refuses it.
    const arabic = "ب".repeat(FOOD_IMPORT_MAX_BYTES / 2 + 1);
    const { rows, errors } = parseFoodImportCsv(arabic);
    expect(rows).toEqual([]);
    expect(errors[0]).toContain("size cap");
  });

  it("remark 1 — the boundary: content of EXACTLY 262,144 bytes passes the size gate (proceeds to the honest parse errors)", () => {
    const exactly = "ب".repeat(FOOD_IMPORT_MAX_BYTES / 2); // exactly the cap in bytes
    const { errors } = parseFoodImportCsv(exactly);
    expect(errors[0]).not.toContain("size cap");
    expect(errors[0]).toContain("missing required column");
  });

  it("remark 1 — the same byte law on the JSON importer (over-cap Arabic refused; at-cap passes the gate to JSON.parse)", () => {
    const over = parseFoodImportJson("ب".repeat(FOOD_IMPORT_MAX_BYTES / 2 + 1));
    expect(over.rows).toEqual([]);
    expect(over.errors[0]).toContain("size cap");
    const atCap = parseFoodImportJson("ب".repeat(FOOD_IMPORT_MAX_BYTES / 2));
    expect(atCap.errors[0]).not.toContain("size cap");
    expect(atCap.errors[0]).toContain("Invalid JSON");
  });

  it("remark 1 — the route measures in BYTES and refuses BEFORE parsing: the byte helper is the cap's law (source pin)", () => {
    const src = read("src/app/api/coach/food-import/route.ts");
    expect(src).toContain("foodImportByteLength(content)");
    expect(src).not.toContain("content.length > FOOD_IMPORT_MAX_BYTES");
    // the PRE-READ guard: a guaranteed-overflow body is refused before request.json()
    expect(src).toContain("IMPORT_BODY_PRE_READ_REJECT_BYTES");
    expect(src.indexOf("IMPORT_BODY_PRE_READ_REJECT_BYTES")).toBeLessThan(
      src.indexOf("await request.json()"),
    );
  });

  /* ── remark 2 — a failed DB read is an error, never a success file ── */

  it("remark 2 — a food_logs read failure REJECTS the build (DataExportReadError carrying the DB message)", async () => {
    tableData["progress_entries"] = [measureRow() as unknown as Record<string, unknown>];
    tableErrors["food_logs"] = { message: "connection closed" };
    await expect(buildDataExport("user-e1")).rejects.toThrow(DataExportReadError);
    await expect(buildDataExport("user-e2")).rejects.toThrow("connection closed");
  });

  it("remark 2 — a progress_entries read failure REJECTS the build too (either read failing = no file)", async () => {
    tableData["food_logs"] = [logRow() as unknown as Record<string, unknown>];
    tableErrors["progress_entries"] = { message: "statement timeout" };
    await expect(buildDataExport("user-e3")).rejects.toThrow("statement timeout");
  });

  it("remark 2 — the routes translate the failure into 502 JSON, never a CSV (source pin)", () => {
    for (const p of ["src/app/api/my/export/route.ts", "src/app/api/coach/export/route.ts"]) {
      const src = read(p);
      expect(src).toContain("export_read_failed");
      expect(src).toContain("502");
      // the error return sits INSIDE the catch that guards the build
      expect(src.indexOf("catch")).toBeGreaterThan(src.indexOf("await buildDataExport"));
      expect(src.indexOf("export_read_failed")).toBeGreaterThan(src.indexOf("catch"));
    }
  });

  /* ── remark 3 — the paged full export (zero records lost) ────────── */

  it("remark 3 — EXPORT_PAGE_SIZE is 1000 and both reads ride .range() with the deterministic uuid tie-breaker", () => {
    expect(EXPORT_PAGE_SIZE).toBe(1000);
    const src = read("src/lib/nutrition/data-export.ts");
    expect(src).toContain(".range(from, to)");
    expect(src.match(/\.order\("id"/g)?.length).toBe(2); // both paged queries tie-break
  });

  it("remark 3 — a member with 2,500 diary rows + 1,000 measurements exports EVERY row (no silent truncation at the server's page cap)", async () => {
    tableData["food_logs"] = Array.from({ length: 2500 }, (_, i) =>
      logRow({ name: `Food ${i}`, grams: 100 + i }) as unknown as Record<string, unknown>,
    );
    tableData["progress_entries"] = Array.from({ length: 1000 }, (_, i) =>
      measureRow({ weight: 80 + i }) as unknown as Record<string, unknown>,
    );
    const out = await buildDataExport("user-paged");
    expect(out.foodLogs).toBe(2500);
    expect(out.measurements).toBe(1000);
    // the CSV carries every row: header + 2,500 diary + 1,000 measurements
    expect(out.csv.split("\r\n").length).toBe(2500 + 1000 + 1 + 1);
    // the pages each read walked: food_logs 3 pages, progress_entries 2
    expect(rangeLog.filter((r) => r.table === "food_logs").map(({ from, to }) => [from, to])).toEqual([
      [0, 999],
      [1000, 1999],
      [2000, 2999],
    ]);
    expect(
      rangeLog.filter((r) => r.table === "progress_entries").map(({ from, to }) => [from, to]),
    ).toEqual([
      [0, 999],
      [1000, 1999], // exactly-at-cap tail: the empty follow-up page ends the walk
    ]);
    // ordering stays chronological across the pages: first and last both present
    expect(out.csv).toContain("food_log,2026-12-01,breakfast,Food 0");
    expect(out.csv).toContain(`food_log,2026-12-01,breakfast,Food ${2499}`);
  });

  it("remark 3 — an EXACT page multiple ends the walk on the empty follow-up page (2500→3 pages documented above; 2000 rows = 2 full + 1 empty)", async () => {
    tableData["food_logs"] = Array.from({ length: 2000 }, (_, i) =>
      logRow({ name: `Row ${i}` }) as unknown as Record<string, unknown>,
    );
    tableData["progress_entries"] = [];
    const out = await buildDataExport("user-exact");
    expect(out.foodLogs).toBe(2000);
    expect(rangeLog.filter((r) => r.table === "food_logs").length).toBe(3); // 2 full + the empty confirm page
  });

  /* ── remark 4 — the Excel formula-injection guard ───────────────── */

  it("remark 4 — csvFormulaGuard neutralizes the Excel formula triggers (= + - @ tab CR) with the apostrophe prefix", () => {
    expect(csvFormulaGuard("=SUM(1+1)")).toBe("'=SUM(1+1)");
    expect(csvFormulaGuard("+1|cmd")).toBe("'+1|cmd");
    expect(csvFormulaGuard("-2+3")).toBe("'-2+3");
    expect(csvFormulaGuard("@x")).toBe("'@x");
    expect(csvFormulaGuard("\tdde")).toBe("'\tdde");
    expect(csvFormulaGuard("\rcrlf")).toBe("'\rcrlf");
    // plain text is untouched: ASCII, Arabic, digits, empty
    expect(csvFormulaGuard("plain")).toBe("plain");
    expect(csvFormulaGuard("أسبوع جيد")).toBe("أسبوع جيد");
    expect(csvFormulaGuard("2026-12-01")).toBe("2026-12-01");
    expect(csvFormulaGuard("")).toBe("");
  });

  it("remark 4 — csvLine guards TEXT cells only: numbers stay numbers (a negative macro is an honest number, never a formula)", () => {
    expect(csvLine(["=cmd", -5, null, "+x", 3.5])).toBe("'=cmd,-5,,'+x,3.5\r\n");
  });

  it("remark 4 — buildCsvText guards the stored user text (food names, Arabic names, notes) at CSV render time", () => {
    const csv = buildCsvText(
      [logRow({ name: "=SUM(1+1)", name_ar: "@محارب" })],
      [measureRow({ notes: "+cmd" })],
    );
    expect(csv).toContain("food_log,2026-12-01,breakfast,'=SUM(1+1)");
    expect(csv).toContain(",'@محارب,");
    expect(csv).toContain(",'+cmd");
    // the raw payload never appears at a cell start
    expect(csv).not.toContain(",=SUM(1+1)");
    expect(csv).not.toContain(",@محارب,");
    expect(csv).not.toContain(",+cmd");
  });

  it("remark 4 — the guard is render-time ONLY: the import channel still ACCEPTS a formula-looking name verbatim (stored data is never rewritten)", () => {
    const { rows, errors } = parseFoodImportCsv("name,calories,protein,carbs,fat\n=SUM(1+1),40,2,6,1.2");
    expect(errors).toEqual([]);
    expect(rows[0].name).toBe("=SUM(1+1)"); // stored EXACTLY as provided
  });

  /* ── remark 5 — the UTC stamp law (git is the governor) ─────────── */

  it("remark 5 — the UTC stamp law (git is the governor): the 2026-12-02 frames stay 2026-12-02 on every F5-د surface, and the §9 separator-law frame alone carries 2026-12-03 — that round's order truly IS 2026-12-03 UTC (the law is each frame's TRUE order date, never a stale next-day stamp)", () => {
    // the six production surfaces §9 did not touch: every frame in
    // them belongs to a 2026-12-02 order, so the §9 date must not
    // appear in them at all (built dynamically so this assertion's
    // own literals cannot satisfy it)
    const later = ["2026-12", "03"].join("-");
    for (const p of [
      "src/lib/nutrition/data-export.ts",
      "src/app/api/my/export/route.ts",
      "src/app/api/coach/export/route.ts",
      "src/app/api/coach/food-import/route.ts",
      "src/components/coach/ClientExportButton.tsx",
      "src/components/views/AdminFoodImportView.tsx",
    ]) {
      expect(read(p), p).not.toContain(later);
    }
    // the route suite: no FRAME stamp may carry the §9 date (its own
    // mocked export FILENAMES legitimately use a fixture date — they
    // are data, not stamps; the dynamic phrase keeps this honest)
    const staleFrame = ["owner", "order", later].join(" ");
    expect(read("src/lib/__tests__/data-export-routes-f5d.test.ts")).not.toContain(staleFrame);
    // the two §9-touched files — the parser (the production source)
    // and this canary: the earlier 2026-12-02 frames remain stamped
    // 2026-12-02 (§7-5's fix intact), and every line bearing the
    // later date is a §9-frame line, its pin, or the utc-engine DATA
    // tests (a date VALUE is not a frame stamp)
    for (const p of [
      "src/lib/food-import-parser.ts",
      "src/lib/__tests__/data-export-f5d.test.ts",
    ]) {
      const src = read(p);
      expect(src, p).toContain("owner order 2026-12-02");
      for (const line of src.split("\n")) {
        if (line.includes(later)) {
          expect(line, p).toMatch(/§9|جولة تصحيح|later|utcDateOf/);
        }
      }
    }
  });
});

describe("F5-د review-continuation — strict RFC-4180 quotes + fail-closed conflict reads (owner order 2026-12-02)", () => {
  /* ── the STRICT quote law: malformed structure is a structural
   * refusal with the line number — never silently repaired into
   * truncated/garbled rows (the old scanner accepted all three
   * malformations; each pinned here through the REAL parse path). ── */

  it("an UNCLOSED quote at end-of-file → the file is rejected with its line number (the old scanner emitted the truncated field as a row)", () => {
    const csv = "name,calories,protein,carbs,fat\n\"Rice,130,2.8,28,0.4";
    const { rows, errors } = parseFoodImportCsv(csv);
    expect(rows).toEqual([]); // atomic: zero rows survive a structural break
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain("Line 2: unclosed quoted field");
    expect(errors[0]).toContain("RFC 4180");
  });

  it("an unclosed quote on a LATER line carries THAT line's number (the accounting survives multi-line files)", () => {
    const csv = "name,calories,protein,carbs,fat\nRice,130,2.8,28,0.4\nOats,389,16.9,66,6.9\n\"Milk,61,3.2,4.8,3.3";
    const { rows, errors } = parseFoodImportCsv(csv);
    expect(rows).toEqual([]);
    expect(errors[0]).toContain("Line 4: unclosed quoted field");
  });

  it("a MISPLACED quote inside an unquoted field → rejected (a bare quote is not literal data — RFC 4180 requires the whole field quoted and inner quotes doubled)", () => {
    const csv = 'name,calories,protein,carbs,fat\nRi"ce,130,2.8,28,0.4';
    const { rows, errors } = parseFoodImportCsv(csv);
    expect(rows).toEqual([]);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain("Line 2: misplaced quote inside an unquoted field");
    expect(errors[0]).toContain('doubled ("")');
  });

  it("a leading space before an opening quote → rejected the same way (a quoted field must start at the field's very start)", () => {
    const csv = 'name,calories,protein,carbs,fat\n "Rice",130,2.8,28,0.4';
    const { rows, errors } = parseFoodImportCsv(csv);
    expect(rows).toEqual([]);
    expect(errors[0]).toContain("Line 2: misplaced quote inside an unquoted field");
  });

  it("STRAY content after a closing quote → rejected ('\"Rice\"x' is neither a quoted nor a plain field)", () => {
    const csv = 'name,calories,protein,carbs,fat\n"Rice"x,130,2.8,28,0.4';
    const { rows, errors } = parseFoodImportCsv(csv);
    expect(rows).toEqual([]);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain("Line 2: stray content after a closing quote");
  });

  it("a quoted field spanning lines is STILL legal (the strict machine did not tighten the legal quoted cases)", () => {
    const csv = 'name,calories,protein,carbs,fat\n"Multi\nline food",10,1,1,1';
    const { rows, errors } = parseFoodImportCsv(csv);
    expect(errors).toEqual([]);
    expect(rows[0].name).toBe("Multi\nline food");
  });

  it("REGRESSION — well-formed quoted fields parse EXACTLY as before: embedded commas, doubled quotes, a fully-quoted header", () => {
    const csv = [
      '"name","calories","protein","carbs","fat"',
      '"Yogurt, greek",59,10,3.6,0.4',
      '"Say ""pure"" honey",304,0.3,82,0',
    ].join("\n");
    const { rows, errors } = parseFoodImportCsv(csv);
    expect(errors).toEqual([]);
    expect(rows).toHaveLength(2);
    expect(rows[0].name).toBe("Yogurt, greek");
    expect(rows[1].name).toBe('Say "pure" honey');
  });

  it("CRLF records and a quoted multi-line field keep the honest ROW numbering for later per-row errors (the line accounting is unchanged)", () => {
    const csv =
      "name,calories,protein,carbs,fat\r\nRice,130,2.8,28,0.4\r\n\"Milk,\r\nwhole\",61,3.2,4.8,3.3\r\nBad,-5,1,1,1\r\n";
    const { rows, errors } = parseFoodImportCsv(csv);
    // the structural scan passes (the file IS well-formed RFC 4180)…
    expect(errors).toHaveLength(1);
    // …and the per-row validation keeps its honest number: the Milk record
    // spans lines 3-4 (its embedded newline counts), so Bad is record 5
    expect(errors[0]).toContain("Row 5: invalid or negative required macro(s)");
    // the parser reports the two VALID rows it would import — the ROUTE is
    // the atomic surface: one bad row → 422 with the full list, zero inserts
    expect(rows).toHaveLength(2);
    expect(rows[1].name).toBe("Milk,\r\nwhole");
  });

  it("the structural refusal wins BEFORE any row validation (a broken file never reaches per-row checks)", () => {
    // unclosed quote AND an invalid negative macro later in the same file —
    // the scanner's structural error is the verdict, rows stay zero
    const csv = 'name,calories,protein,carbs,fat\n"Rice,130,2.8,28,0.4\nBad,-5,1,1,1';
    const { rows, errors } = parseFoodImportCsv(csv);
    expect(rows).toEqual([]);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain("unclosed quoted field");
    expect(errors[0]).not.toContain("macro");
  });

  it("the scanner's rejection is surfaced by the ROUTE contract (422, error list, zero inserts — pinned in the route suite) and the parser never repairs: source pin", () => {
    const src = read("src/lib/food-import-parser.ts");
    // the scanner returns an ERROR CHANNEL (never a silently-repaired row set)
    expect(src).toContain("errors: string[]");
    // §9 widened the channel to FOUR structural verdicts (the §9
    // describe below pins the bare-CR behavior itself)
    expect(src.match(/return \{ rows: \[\], errors \};/g)?.length).toBe(4); // unclosed · misplaced · stray · bare CR
    // the structural verdicts exist verbatim
    expect(src).toContain("unclosed quoted field");
    expect(src).toContain("misplaced quote inside an unquoted field");
    expect(src).toContain("stray content after a closing quote");
    // the CSV importer short-circuits on the scanner's errors
    expect(src).toContain("if (scanErrors.length > 0)");
  });

  /* ── the route: FAIL-CLOSED conflict reads (source pin — the
   * behavioral proof lives in the route suite) ── */

  it("the route is FAIL-CLOSED on conflict reads: both queries destructure error and answer conflict_check_failed BEFORE the insert (source pin)", () => {
    const src = read("src/app/api/coach/food-import/route.ts");
    expect(src).toContain("conflict_check_failed");
    expect(src.match(/error: (?:idCheckError|barcodeCheckError)/g)?.length).toBe(2);
    // both 502 fail-closed returns sit BEFORE the single batch insert
    const insertAt = src.indexOf(".insert(rows)");
    const firstFailAt = src.indexOf("conflict_check_failed");
    const lastFailAt = src.lastIndexOf("conflict_check_failed");
    expect(firstFailAt).toBeGreaterThan(-1);
    expect(lastFailAt).toBeLessThan(insertAt);
    // the swallowed-read shape is gone (the `?? []`-on-error defect)
    expect(src).not.toMatch(/const \{ data: existingIds \} =/);
    expect(src).not.toMatch(/const \{ data: existingBarcodes \} =/);
  });
});

describe("F5-د §9 — the record-separator law (owner order 2026-12-03 «جولة تصحيح محدودة للملاحظة المكتشفة في محلل CSV»)", () => {
  /* ── THE INTENDED BEHAVIOR, documented and pinned. The RFC-4180
   * grammar (rfc-editor.org/rfc/rfc4180 §2 + ABNF):
   *   file = [header CRLF] record *(CRLF record) [CRLF]
   *   TEXTDATA = %x20-21 / %x23-2B / %x2D-7E   (no CR, no LF)
   *   escaped  = DQUOTE *(TEXTDATA / COMMA / CR / LF / 2DQUOTE) DQUOTE
   * → CRLF is the ONE record separator; a lone CR outside a quoted
   * field is neither a separator nor content. The parser's law:
   *   CRLF  → accepted (unchanged — the repo's own exports are CRLF)
   *   LF    → accepted — a DOCUMENTED real-world compatibility
   *           deviation (NOT an RFC-legal case; kept so every
   *           existing LF file keeps parsing as before)
   *   bare CR → structural refusal with its line number (was a
   *           silent record split — the confirmed violation)
   *   CR/LF inside quotes → verbatim field content (RFC-legal) ── */

  it("CRLF — the RFC-4180 separator: a full file parses row-for-row, and note 2 holds BOTH ways (trailing CRLF and no trailing break on the last record)", () => {
    const withTrailing =
      "name,calories,protein,carbs,fat\r\nRice,130,2.8,28,0.4\r\nOats,389,16.9,66,6.9\r\n";
    const withoutTrailing =
      "name,calories,protein,carbs,fat\r\nRice,130,2.8,28,0.4\r\nOats,389,16.9,66,6.9";
    const a = parseFoodImportCsv(withTrailing);
    const b = parseFoodImportCsv(withoutTrailing);
    expect(a.errors).toEqual([]);
    expect(b.errors).toEqual([]);
    expect(a.rows.map((r) => r.name)).toEqual(["Rice", "Oats"]);
    expect(b.rows.map((r) => r.name)).toEqual(["Rice", "Oats"]);
    // no phantom empty record from the trailing CRLF
    expect(a.rows).toHaveLength(2);
  });

  it("LF — the documented real-world deviation: an LF-only file parses EXACTLY as before (existing files keep working — the compatibility constraint of the round)", () => {
    const csv = "name,calories,protein,carbs,fat\nRice,130,2.8,28,0.4\nOats,389,16.9,66,6.9\n";
    const { rows, errors } = parseFoodImportCsv(csv);
    expect(errors).toEqual([]);
    expect(rows.map((r) => r.name)).toEqual(["Rice", "Oats"]);
    // the §8-2 legal LF cases are untouched too: a quoted field with
    // an embedded LF stays ONE field with the LF preserved verbatim
    const multi = 'name,calories,protein,carbs,fat\n"Multi\nline food",10,1,1,1';
    const m = parseFoodImportCsv(multi);
    expect(m.errors).toEqual([]);
    expect(m.rows[0].name).toBe("Multi\nline food");
  });

  it("a BARE CR between records → the file is REFUSED with its line number, zero rows (the confirmed violation: the old scanner silently split the record the author never wrote)", () => {
    const csv = "name,calories,protein,carbs,fat\rRice,130,2.8,28,0.4";
    const { rows, errors } = parseFoodImportCsv(csv);
    expect(rows).toEqual([]); // atomic: zero rows survive a structural break
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain("Line 1: bare CR outside a quoted field");
    expect(errors[0]).toContain("RFC 4180 separates records with CRLF");
  });

  it("a CR-only (classic-Mac line endings) file → refused the same honest way (never guessed into rows)", () => {
    const csv =
      "name,calories,protein,carbs,fat\rRice,130,2.8,28,0.4\rOats,389,16.9,66,6.9\r";
    const { rows, errors } = parseFoodImportCsv(csv);
    expect(rows).toEqual([]);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain("Line 1: bare CR outside a quoted field");
  });

  it("a truncated trailing CRLF (the file ENDS with a bare CR) → refused (the optional final break of note 2 must be CRLF, not its first half)", () => {
    const csv = "name,calories,protein,carbs,fat\nRice,130,2.8,28,0.4\r";
    const { rows, errors } = parseFoodImportCsv(csv);
    expect(rows).toEqual([]);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain("Line 2: bare CR outside a quoted field");
  });

  it("a bare CR right AFTER a closing quote → refused by the separator law (the quote check admits the CRLF's CR — then the separator law judges the lone CR)", () => {
    const csv = 'name,calories,protein,carbs,fat\n"Rice"\r130,2.8,28,0.4';
    const { rows, errors } = parseFoodImportCsv(csv);
    expect(rows).toEqual([]);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain("Line 2: bare CR outside a quoted field");
    // the quote law's own verdicts stay distinguishable: "Rice"x is
    // still the stray-content refusal, NOT the separator one
    const stray = 'name,calories,protein,carbs,fat\n"Rice"x,130,2.8,28,0.4';
    const s = parseFoodImportCsv(stray);
    expect(s.errors[0]).toContain("stray content after a closing quote");
  });

  it("mixed CRLF + LF separators in ONE file → both accepted (each separator is judged on its own — the LF deviation is per-separator, not all-or-nothing)", () => {
    const csv =
      "name,calories,protein,carbs,fat\r\nRice,130,2.8,28,0.4\nOats,389,16.9,66,6.9\r\n";
    const { rows, errors } = parseFoodImportCsv(csv);
    expect(errors).toEqual([]);
    expect(rows.map((r) => r.name)).toEqual(["Rice", "Oats"]);
  });

  it("CR and CRLF INSIDE quoted fields stay VERBATIM field content (RFC-4180 escaped content — never a separator, byte-for-byte preserved)", () => {
    const csv =
      'name,calories,protein,carbs,fat\r\n"Milk,\r\nwhole",61,3.2,4.8,3.3\r\n"Cr\ronly",61,3.2,4.8,3.3\r\n';
    const { rows, errors } = parseFoodImportCsv(csv);
    expect(errors).toEqual([]);
    expect(rows).toHaveLength(2);
    expect(rows[0].name).toBe("Milk,\r\nwhole"); // CRLF inside quotes: preserved
    expect(rows[1].name).toBe("Cr\ronly"); // lone CR inside quotes: preserved (legal content)
  });

  it("REGRESSION — the §8 CRLF legal case with a multi-line quoted field is UNCHANGED (honest row numbers, exact field bytes)", () => {
    const csv =
      "name,calories,protein,carbs,fat\r\nRice,130,2.8,28,0.4\r\n\"Milk,\r\nwhole\",61,3.2,4.8,3.3\r\nBad,-5,1,1,1\r\n";
    const { rows, errors } = parseFoodImportCsv(csv);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain("Row 5: invalid or negative required macro(s)");
    expect(rows).toHaveLength(2);
    expect(rows[1].name).toBe("Milk,\r\nwhole");
  });

  it("the repo's OWN export shape is importable as before: fully-quoted CRLF header + quoted fields round-trip (the export→import compatibility constraint)", () => {
    const csv =
      '"name","calories","protein","carbs","fat"\r\n"Yogurt, greek",59,10,3.6,0.4\r\n"Say ""pure"" honey",304,0.3,82,0\r\n';
    const { rows, errors } = parseFoodImportCsv(csv);
    expect(errors).toEqual([]);
    expect(rows).toHaveLength(2);
    expect(rows[0].name).toBe("Yogurt, greek");
    expect(rows[1].name).toBe('Say "pure" honey');
  });

  it("source pin — the separator law lives in the scanner: the fourth refusal verbatim + this round's owner-order frame date + the old silent CR-split shape gone", () => {
    const src = read("src/lib/food-import-parser.ts");
    expect(src).toContain("bare CR outside a quoted field");
    // the separator-law frame is dated with THIS round's owner order
    // (dynamically built so this assertion's own literal cannot
    // satisfy the remark-5 line filter)
    const later = ["2026-12", "03"].join("-");
    expect(src).toContain(later);
    // the old silent shape (CR-or-LF both end the record, CRLF pair
    // skipped) must not return: the separator branch now checks the
    // CR's follower BEFORE ending the record
    expect(src).not.toContain('if (ch === "\\r" && cleanText[i + 1] === "\\n") {');
  });
});
