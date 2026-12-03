/**
 * FOOD-IMPORT PARSER — F5-د (Wave-5 item 4 — owner order 2026-12-02
 * «نفّذ البند التالي غير المنفذ حسب ترتيب الخطة المعتمدة في
 * المستودع»
 * [04-PHASED-PLAN-AR.md §F5-د «النطاق: … استيراد جداول أطعمة
 * CSV/JSON للإدارة/المدرب (بتحقق مخطط — csv-food-parser مكيّف)»] —
 * review-fixes frame: owner order 2026-12-02 «راجع ونفّذ معالجة
 * الملاحظات المكتشفة في F5-د» (the size caps are measured in
 * UTF-8 BYTES before any content is parsed — remark 1) — and the
 * review-CONTINUATION frame: owner order 2026-12-02 «واصل معالجة
 * مراجعة F5-د» (the RFC-4180 scanner is STRICT about quotes — an
 * unclosed quote, a quote inside an unquoted field or stray content
 * after a closing quote is a STRUCTURAL error and the whole file is
 * rejected with its line number, never parsed into truncated or
 * garbled rows) — and the separator-law frame §9: owner order
 * 2026-12-03 «جولة تصحيح محدودة للملاحظة المكتشفة في محلل CSV»
 * (record separators are judged against the RFC-4180 grammar:
 * CRLF is the ONE separator the ABNF defines; a BARE CR outside a
 * quoted field — `file = [header CRLF] record *(CRLF record) [CRLF]`
 * and TEXTDATA excludes CR — is now a STRUCTURAL refusal with its
 * line number, the same honest-refusal class as the quote law,
 * instead of the old silent split; lone LF stays accepted as the
 * DOCUMENTED real-world compatibility deviation — see
 * parseRfc4180Rows' separator law below).
 *
 * The build pipeline's own csv-food-parser (scripts/food-catalog/src/
 * csv-food-parser.ts — the F3-أ frame's repo-owned code) ADAPTED to
 * the RUNTIME import channel: same parsing laws (RFC 4180 quoting,
 * header normalization, per-row honest errors, in-file id dedupe),
 * mapped onto the ACTUAL food_catalog row contract the runtime reader
 * consumes (the F3-b column set, foodItemToCatalogRow's shape).
 *
 * THE ADAPTATIONS (each a deliberate, documented decision — report §2):
 *   1. basis: ONLY 'per100g' | 'per100ml' are accepted. The runtime
 *      catalog reader (mapCatalogRow — the F1-أ unified search layer)
 *      scales ONLY basis='serving' rows and treats every other basis
 *      as per-100g; importing a perServing-basis row as-is would make
 *      the search display per-serving macros as if they were per-100g
 *      (a lying row). The honest refusal is the criterion-3 law:
 *      «ملف CSV مستورد يفحص ويقبل/يرفض بصدق» — perServing rows are
 *      REJECTED with the reason, never silently distorted.
 *   2. serving options: only EXPLICIT data builds options (the
 *      parser's buildInitialServingOptions — a custom unit with
 *      servingWeightGrams); the build pipeline's portion-enrichment
 *      heuristics (cup/spoon guessing) are NOT ported — the runtime
 *      import never invents serving options that were not provided.
 *   3. caps: file size + row count caps (the route enforces both) —
 *      the operational bounds the build pipeline never needed.
 *   4. provenance: every imported row carries source='staff_import'
 *      + accuracy_tier=1 (hand-curated by the importing staff member
 *      — the tier-1 «curated» definition) — and NO user-record field
 *      exists anywhere in the accepted schema (criterion 2: «صفر
 *      استيراد سجلات مستخدمين» — decision 03 §1-14: the accepted
 *      columns are FOOD columns only).
 */

import type { MicronutrientKey } from "@/lib/food-import-types";

/* ── the runtime catalog row contract (the F3-b column set) ────────── */

export interface FoodImportCatalogRow {
  id: string;
  barcode: string | null;
  source: string;
  accuracy_tier: number;
  region: string;
  category: string;
  name: string;
  brand: string;
  aliases: string;
  basis: string;
  serving_size: number;
  serving_unit: string;
  serving_weight_grams: number | null;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  micronutrients_json: string;
  serving_options_json: string;
  search_rank: number;
}

export interface FoodImportParseResult {
  rows: FoodImportCatalogRow[];
  errors: string[];
}

/* ── the single-source constants (the canary pins these) ───────────── */

/** The provenance tag every staff-imported row carries. */
export const FOOD_IMPORT_SOURCE = "staff_import";
/** Hand-curated by the importing staff member — the tier-1 definition. */
export const FOOD_IMPORT_ACCURACY_TIER = 1;
/** The default region: the platform's market (override per row/column). */
export const FOOD_IMPORT_DEFAULT_REGION = "EG";
/** The generated-id prefix (the pipeline's usda:/eg: prefix precedent). */
export const FOOD_IMPORT_ID_PREFIX = "imp:";
/** File-level caps — the operational bounds (route-enforced too). */
export const FOOD_IMPORT_MAX_ROWS = 500;
export const FOOD_IMPORT_MAX_BYTES = 256 * 1024;

/** The honest file size in UTF-8 BYTES (review-fixes remark 1) — the
 * cap's own unit. A character count (string.length — UTF-16 code
 * units) under-counts bilingual content: every Arabic letter is TWO
 * UTF-8 bytes, so a 400,000-BYTE Arabic file can carry only ~200,000
 * characters and pass a 256KB character check. Both the route and
 * the parsers measure the content in BYTES, BEFORE any row is parsed
 * (JSON.parse / the RFC-4180 scanner never runs on an over-cap file). */
export function foodImportByteLength(text: string): number {
  return Buffer.byteLength(text, "utf8");
}

/** The CSV micro columns (the build parser's 7-key map, verbatim). */
const MICRO_COLUMN_MAP: Record<string, string> = {
  sodiummg: "sodiumMg",
  sugarg: "sugarG",
  saturatedfatg: "saturatedFatG",
  cholesterolmg: "cholesterolMg",
  potassiummg: "potassiumMg",
  calciummg: "calciumMg",
  ironmg: "ironMg",
};

const REQUIRED_COLUMNS = ["name", "calories", "protein", "carbs", "fat"];

/* ── the parsing helpers (the build parser's own laws) ─────────────── */

function normalizeHeaderKey(header: string): string {
  return header.trim().toLowerCase().replace(/[\s_-]+/g, "");
}

function slugifyId(name: string, brand?: string): string {
  const base = [brand, name]
    .filter(Boolean)
    .join(" ")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
  return base || "food";
}

function parseNonNegativeNumber(raw: unknown): number | null {
  if (typeof raw === "number") {
    return Number.isFinite(raw) && raw >= 0 ? raw : null;
  }
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    const num = Number(trimmed);
    return Number.isFinite(num) && num >= 0 ? num : null;
  }
  return null;
}

function parsePositiveNumber(raw: unknown): number | null {
  const n = parseNonNegativeNumber(raw);
  return n !== null && n > 0 ? n : null;
}

/** basis: ONLY per-100 bases accepted (adaptation 1 — the runtime
 * reader treats non-'serving' as per-100g; perServing would lie). */
function parseBasis(raw: unknown): "per100g" | "per100ml" | "invalid" {
  if (typeof raw !== "string" || !raw.trim()) return "per100g";
  const normalized = raw.trim().toLowerCase().replace(/[\s_-]+/g, "");
  if (normalized === "per100g" || normalized === "100g") return "per100g";
  if (normalized === "per100ml" || normalized === "100ml") return "per100ml";
  return "invalid";
}

/** The parser's buildInitialServingOptions (verbatim law): a custom
 * non-metric unit with an explicit servingWeightGrams builds ONE
 * option; nothing else is ever invented (adaptation 2). */
function buildInitialServingOptions(
  basis: "per100g" | "per100ml",
  servingSize: number,
  servingUnit: string,
  servingWeightGrams: number | undefined,
): Array<{
  id: string;
  label: string;
  unit: string;
  grams: number;
  defaultAmount: number;
}> {
  const unitClean = servingUnit.trim();
  const isMetricOrImperial =
    unitClean === "g" ||
    unitClean === "ml" ||
    unitClean === "oz" ||
    unitClean === "fl oz";
  if (
    unitClean &&
    !isMetricOrImperial &&
    typeof servingWeightGrams === "number" &&
    Number.isFinite(servingWeightGrams) &&
    servingWeightGrams > 0
  ) {
    const baseUnit = basis === "per100ml" ? "ml" : "g";
    const divisor = servingSize > 0 ? servingSize : 1;
    const gramsPerUnit =
      Math.round((servingWeightGrams / divisor + Number.EPSILON) * 100) / 100;
    if (gramsPerUnit > 0) {
      return [
        {
          id: unitClean.toLowerCase(),
          label: `${unitClean} (${gramsPerUnit}${baseUnit})`,
          unit: unitClean,
          grams: gramsPerUnit,
          defaultAmount: servingSize > 0 ? servingSize : 1,
        },
      ];
    }
  }
  return [];
}

/** One catalog row from the validated fields. */
function toCatalogRow(input: {
  id: string;
  name: string;
  barcode?: string | null;
  region?: string;
  category?: string;
  brand?: string;
  aliases?: string[];
  basis: "per100g" | "per100ml";
  servingSize: number;
  servingUnit: string;
  servingWeightGrams?: number;
  macros: { calories: number; protein: number; carbs: number; fat: number; fiber: number };
  micros: MicronutrientKey;
}): FoodImportCatalogRow {
  const servingOptions = buildInitialServingOptions(
    input.basis,
    input.servingSize,
    input.servingUnit,
    input.servingWeightGrams,
  );
  return {
    id: input.id,
    barcode: input.barcode ?? null,
    source: FOOD_IMPORT_SOURCE,
    accuracy_tier: FOOD_IMPORT_ACCURACY_TIER,
    region: input.region?.trim() || FOOD_IMPORT_DEFAULT_REGION,
    category: input.category ?? "",
    name: input.name,
    brand: input.brand ?? "",
    aliases: (input.aliases ?? []).join(" | "),
    basis: input.basis,
    serving_size: input.servingSize,
    serving_unit: input.servingUnit,
    serving_weight_grams: input.servingWeightGrams ?? null,
    calories: input.macros.calories,
    protein: input.macros.protein,
    carbs: input.macros.carbs,
    fat: input.macros.fat,
    fiber: input.macros.fiber,
    micronutrients_json: JSON.stringify(input.micros),
    serving_options_json: JSON.stringify(servingOptions),
    search_rank: 0,
  };
}

/* ── RFC 4180 — the STRICT quote law + the separator law (§9) ──── */

/** THE SEPARATOR LAW (§9, owner order 2026-12-03) — measured against
 * the RFC-4180 grammar itself
 * (`file = [header CRLF] record *(CRLF record) [CRLF]`,
 * `TEXTDATA = %x20-21 / %x23-2B / %x2D-7E` — no CR, no LF outside
 * quoted fields, `escaped = DQUOTE *(TEXTDATA / COMMA / CR / LF /
 * 2DQUOTE) DQUOTE` — CR and LF ARE legal content inside quotes):
 *
 *   CRLF    the ONE record separator the grammar defines → accepted
 *           (unchanged — the repo's own CSV exports are CRLF).
 *   LF      NOT a separator per the ABNF → ACCEPTED anyway as a
 *           deliberate, DOCUMENTED real-world compatibility deviation
 *           (Unix-produced CSV files are LF-only; every current file
 *           and fixture of this channel parses as before — removing
 *           it would break compatible existing files). This is a
 *           deviation FROM RFC 4180, honestly labeled, never a
 *           «strict RFC-4180» claim: the report's honesty ledger
 *           (§9-1) states the parser is RFC-conformant on the quote
 *           law and CRLF separators, and lenient-by-design on LF.
 *   bare CR NOT a separator per the ABNF and NOT field content
 *           (TEXTDATA excludes CR) → STRUCTURAL REFUSAL with its
 *           line number. The old scanner silently accepted it as a
 *           record separator (splitting records the author never
 *           wrote — the same silent-repair class the quote law
 *           refuses); a lone CR is far more often corruption (a
 *           stripped \n, a truncated CRLF) than a genuine classic-Mac
 *           file, and the honest behavior is the line-numbered
 *           refusal, never a guess.
 *   CR/LF INSIDE quoted fields: preserved VERBATIM as field content
 *           (RFC-4180 legal — unchanged).
 */
/** Scan CSV text per RFC 4180 with the STRICT quote discipline:
 * a double quote is legal ONLY as (a) the OPENING of a quoted field
 * at the field's very start, (b) the doubled "" escape inside a
 * quoted field, or (c) the CLOSING of the quoted field — and after
 * a closing quote only the comma, a record separator or end-of-file
 * may follow. Everything else is a STRUCTURAL error and the whole
 * file is rejected with its line number:
 *   - an UNCLOSED quote at end-of-file (the old scanner emitted the
 *     truncated field as if the file were well-formed — accepting
 *     corrupted data as a valid row);
 *   - a MISPLACED quote inside an unquoted field (the old scanner
 *     appended it as a literal character — garbling the field and
 *     shifting every column after it);
 *   - STRAY content after a closing quote (the old scanner glued it
 *     onto the field — `"a"x` read as `ax`).
 *   - a BARE CR outside a quoted field (§9: the old scanner silently
 *     split the record there — `a,b\rc` read as two records — while
 *     the RFC-4180 grammar defines CRLF as the one separator and
 *     TEXTDATA excludes CR, so a lone CR is neither a separator nor
 *     content: corruption or legacy-Mac, refused with its line
 *     number rather than guessed at).
 * The scanner returns errors instead of silently repairing: a file
 * that is not RFC-4180-shaped never reaches row validation at all
 * (the route answers 422 with these messages and inserts NOTHING). */
function parseRfc4180Rows(text: string): {
  rows: Array<{ rowNumber: number; fields: string[] }>;
  errors: string[];
} {
  const cleanText = text.startsWith("\uFEFF") ? text.slice(1) : text;
  const rows: Array<{ rowNumber: number; fields: string[] }> = [];
  const errors: string[] = [];

  let fields: string[] = [];
  let field = "";
  let inQuotes = false;
  let currentRowNumber = 1;
  let rowStartLine = 1;

  const endRecord = () => {
    fields.push(field);
    if (fields.some((f) => f.trim().length > 0)) {
      rows.push({ rowNumber: rowStartLine, fields });
    }
    fields = [];
    field = "";
    currentRowNumber++;
    rowStartLine = currentRowNumber;
  };

  for (let i = 0; i < cleanText.length; i++) {
    const ch = cleanText[i];

    if (inQuotes) {
      if (ch === '"') {
        if (cleanText[i + 1] === '"') {
          // the RFC-4180 doubled-quote escape: "" inside a quoted
          // field is ONE literal quote character
          field += '"';
          i++;
        } else {
          // the closing quote — only the delimiter, a record
          // separator or end-of-file may follow it
          inQuotes = false;
          const next = cleanText[i + 1];
          if (next !== undefined && next !== "," && next !== "\r" && next !== "\n") {
            errors.push(
              `Line ${currentRowNumber}: stray content after a closing quote — ` +
                `RFC 4180 allows only a comma or a record separator after a quoted field closes`,
            );
            return { rows: [], errors };
          }
        }
      } else {
        if (ch === "\n") currentRowNumber++;
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      // a quote is legal ONLY as the opening of a quoted field at
      // the field's very start (field.length === 0); a quote in the
      // middle of an unquoted field is the RFC-4180 violation
      if (field.length === 0) {
        inQuotes = true;
        continue;
      }
      errors.push(
        `Line ${currentRowNumber}: misplaced quote inside an unquoted field — ` +
          `RFC 4180 requires the whole field to be quoted and inner quotes doubled ("")`,
      );
      return { rows: [], errors };
    }

    if (ch === ",") {
      fields.push(field);
      field = "";
      continue;
    }

    if (ch === "\r" || ch === "\n") {
      if (ch === "\r") {
        if (cleanText[i + 1] === "\n") {
          // the RFC-4180 record separator itself: CRLF — one
          // separator, two characters, consumed together
          i++;
        } else {
          // §9 — a BARE CR outside a quoted field: not a record
          // separator (the grammar's one separator is CRLF) and not
          // field content (TEXTDATA excludes CR). The old scanner
          // silently ended the record here, manufacturing rows the
          // author never wrote — the same silent-repair class the
          // quote law refuses; the honest verdict is the structural
          // refusal with its line number (this also catches a
          // truncated trailing CRLF: a file ending in a bare CR is
          // not note-2-legal either — the optional final break must
          // be CRLF)
          errors.push(
            `Line ${currentRowNumber}: bare CR outside a quoted field — ` +
              `RFC 4180 separates records with CRLF (a lone CR is neither a record separator nor field content)`,
          );
          return { rows: [], errors };
        }
      }
      endRecord();
      continue;
    }

    field += ch;
  }

  if (inQuotes) {
    // the file ended INSIDE a quoted field — every field after the
    // opening quote was swallowed as field content: unrecoverable
    errors.push(
      `Line ${rowStartLine}: unclosed quoted field — ` +
        `RFC 4180 requires every opening quote to be closed before end-of-file`,
    );
    return { rows: [], errors };
  }

  if (field.length > 0 || fields.length > 0) {
    fields.push(field);
    if (fields.some((f) => f.trim().length > 0)) {
      rows.push({ rowNumber: rowStartLine, fields });
    }
  }

  return { rows, errors };
}

/* ── the CSV importer ─────────────────────────────────────────────── */

export function parseFoodImportCsv(csvText: string): FoodImportParseResult {
  const rows: FoodImportCatalogRow[] = [];
  const errors: string[] = [];

  if (!csvText || !csvText.trim()) {
    return { rows, errors: ["CSV input is empty"] };
  }
  if (foodImportByteLength(csvText) > FOOD_IMPORT_MAX_BYTES) {
    return {
      rows,
      errors: [`File exceeds the import size cap (${FOOD_IMPORT_MAX_BYTES} bytes)`],
    };
  }

  // the STRICT scan comes FIRST: a structurally-malformed file is
  // rejected with its line number before any row validation — the
  // scanner's errors short-circuit the whole parse (rows: [])
  const { rows: parsedRows, errors: scanErrors } = parseRfc4180Rows(csvText);
  if (scanErrors.length > 0) {
    return { rows, errors: scanErrors };
  }
  if (parsedRows.length === 0) {
    return { rows, errors: ["CSV input contains no rows"] };
  }
  // header row + data rows
  if (parsedRows.length - 1 > FOOD_IMPORT_MAX_ROWS) {
    return {
      rows,
      errors: [
        `File exceeds the import row cap (${parsedRows.length - 1} rows > ${FOOD_IMPORT_MAX_ROWS})`,
      ],
    };
  }

  const headerRow = parsedRows[0].fields;
  const colIndex = new Map<string, number>();
  headerRow.forEach((rawHeader, idx) => {
    const key = normalizeHeaderKey(rawHeader);
    if (key && !colIndex.has(key)) {
      colIndex.set(key, idx);
    }
  });

  const missingCols = REQUIRED_COLUMNS.filter((col) => !colIndex.has(col));
  if (missingCols.length > 0) {
    return {
      rows,
      errors: [`Row 1: missing required column(s): ${missingCols.join(", ")}`],
    };
  }

  const usedIds = new Set<string>();

  const getCell = (fields: string[], key: string): string => {
    const idx = colIndex.get(key);
    if (idx === undefined || idx >= fields.length) return "";
    return fields[idx].trim();
  };

  for (let r = 1; r < parsedRows.length; r++) {
    const { rowNumber, fields } = parsedRows[r];
    const name = getCell(fields, "name");
    if (!name) {
      errors.push(`Row ${rowNumber}: missing required "name"`);
      continue;
    }

    const calories = parseNonNegativeNumber(getCell(fields, "calories"));
    const protein = parseNonNegativeNumber(getCell(fields, "protein"));
    const carbs = parseNonNegativeNumber(getCell(fields, "carbs"));
    const fat = parseNonNegativeNumber(getCell(fields, "fat"));

    const badMacros: string[] = [];
    if (calories === null) badMacros.push("calories");
    if (protein === null) badMacros.push("protein");
    if (carbs === null) badMacros.push("carbs");
    if (fat === null) badMacros.push("fat");
    if (badMacros.length > 0) {
      errors.push(
        `Row ${rowNumber}: invalid or negative required macro(s): ${badMacros.join(", ")}`,
      );
      continue;
    }

    const fiberRaw = getCell(fields, "fiber");
    let fiber = 0;
    if (fiberRaw !== "") {
      const parsedFiber = parseNonNegativeNumber(fiberRaw);
      if (parsedFiber === null) {
        errors.push(`Row ${rowNumber}: invalid or negative "fiber"`);
        continue;
      }
      fiber = parsedFiber;
    }

    const basis = parseBasis(getCell(fields, "basis"));
    if (basis === "invalid") {
      errors.push(
        `Row ${rowNumber}: basis "perServing" is not importable — the runtime catalog ` +
          `reader treats every non-'serving' basis as per-100g, so a per-serving row ` +
          `would display its per-serving macros as per-100g (a lying row). Enter the ` +
          `values per 100g or per 100ml.`,
      );
      continue;
    }

    const servingUnitRaw = getCell(fields, "servingunit");
    const servingUnit = servingUnitRaw || (basis === "per100ml" ? "ml" : "g");

    const servingSizeRaw = getCell(fields, "servingsize");
    const servingSize = servingSizeRaw !== "" ? parsePositiveNumber(servingSizeRaw) : 100;
    if (servingSize === null) {
      errors.push(`Row ${rowNumber}: invalid "servingSize"`);
      continue;
    }

    const servingWeightRaw = getCell(fields, "servingweightgrams");
    let servingWeightGrams: number | undefined;
    if (servingWeightRaw !== "") {
      const parsedWeight = parsePositiveNumber(servingWeightRaw);
      if (parsedWeight === null) {
        errors.push(`Row ${rowNumber}: invalid "servingWeightGrams"`);
        continue;
      }
      servingWeightGrams = parsedWeight;
    }

    const barcode = getCell(fields, "barcode") || undefined;
    if (barcode !== undefined && !/^[0-9]{8,14}$/.test(barcode)) {
      errors.push(
        `Row ${rowNumber}: invalid "barcode" ("${barcode}") — 8-14 digits expected`,
      );
      continue;
    }

    const brand = getCell(fields, "brand") || undefined;
    const region = getCell(fields, "region") || undefined;
    const category = getCell(fields, "category") || undefined;

    const aliasesRaw = getCell(fields, "aliases");
    const aliases = aliasesRaw
      ? aliasesRaw
          .split(/[;|]/)
          .map((a) => a.trim())
          .filter(Boolean)
      : undefined;

    const micros: MicronutrientKey = {};
    for (const [colKey, microKey] of Object.entries(MICRO_COLUMN_MAP)) {
      const rawVal = getCell(fields, colKey);
      if (rawVal !== "") {
        const parsedMicro = parseNonNegativeNumber(rawVal);
        if (parsedMicro === null) {
          errors.push(`Row ${rowNumber}: invalid or negative "${colKey}"`);
          continue;
        }
        micros[microKey] = parsedMicro;
      }
    }

    const rawId = getCell(fields, "id");
    let id = rawId || `${FOOD_IMPORT_ID_PREFIX}${slugifyId(name, brand)}`;
    if (usedIds.has(id)) {
      let suffix = 2;
      while (usedIds.has(`${id}-${suffix}`)) suffix++;
      id = `${id}-${suffix}`;
    }
    usedIds.add(id);

    rows.push(
      toCatalogRow({
        id,
        name,
        barcode,
        region,
        category,
        brand,
        aliases,
        basis,
        servingSize,
        servingUnit,
        servingWeightGrams,
        macros: { calories: calories!, protein: protein!, carbs: carbs!, fat: fat!, fiber },
        micros,
      }),
    );
  }

  return { rows, errors };
}

/* ── the JSON importer ────────────────────────────────────────────── */

export function parseFoodImportJson(jsonText: string): FoodImportParseResult {
  const rows: FoodImportCatalogRow[] = [];
  const errors: string[] = [];

  if (!jsonText || !jsonText.trim()) {
    return { rows, errors: ["JSON input is empty"] };
  }
  if (foodImportByteLength(jsonText) > FOOD_IMPORT_MAX_BYTES) {
    return {
      rows,
      errors: [`File exceeds the import size cap (${FOOD_IMPORT_MAX_BYTES} bytes)`],
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch (err) {
    return {
      rows,
      errors: [`Invalid JSON: ${err instanceof Error ? err.message : "parse error"}`],
    };
  }

  let rawList: unknown[];
  if (Array.isArray(parsed)) {
    rawList = parsed;
  } else if (parsed && typeof parsed === "object") {
    const obj = parsed as Record<string, unknown>;
    if (Array.isArray(obj.foods)) {
      rawList = obj.foods;
    } else if (Array.isArray(obj.items)) {
      rawList = obj.items;
    } else {
      return {
        rows,
        errors: ['JSON root must be an array or an object with a "foods" or "items" array'],
      };
    }
  } else {
    return {
      rows,
      errors: ['JSON root must be an array or an object with a "foods" or "items" array'],
    };
  }

  if (rawList.length > FOOD_IMPORT_MAX_ROWS) {
    return {
      rows,
      errors: [`File exceeds the import row cap (${rawList.length} rows > ${FOOD_IMPORT_MAX_ROWS})`],
    };
  }

  const usedIds = new Set<string>();

  for (let i = 0; i < rawList.length; i++) {
    const entry = rawList[i];
    const label = `Item ${i + 1}`;

    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      errors.push(`${label}: expected a food object`);
      continue;
    }

    const rec = entry as Record<string, unknown>;
    const name = typeof rec.name === "string" ? rec.name.trim() : "";
    if (!name) {
      errors.push(`${label}: missing required "name"`);
      continue;
    }

    const nutrientObj =
      rec.nutrientsPerBasis &&
      typeof rec.nutrientsPerBasis === "object" &&
      !Array.isArray(rec.nutrientsPerBasis)
        ? (rec.nutrientsPerBasis as Record<string, unknown>)
        : rec;

    const calories = parseNonNegativeNumber(nutrientObj.calories);
    const protein = parseNonNegativeNumber(nutrientObj.protein);
    const carbs = parseNonNegativeNumber(nutrientObj.carbs);
    const fat = parseNonNegativeNumber(nutrientObj.fat);

    const badMacros: string[] = [];
    if (calories === null) badMacros.push("calories");
    if (protein === null) badMacros.push("protein");
    if (carbs === null) badMacros.push("carbs");
    if (fat === null) badMacros.push("fat");
    if (badMacros.length > 0) {
      errors.push(
        `${label}: invalid or negative required macro(s): ${badMacros.join(", ")}`,
      );
      continue;
    }

    const fiber =
      nutrientObj.fiber !== undefined && nutrientObj.fiber !== null && nutrientObj.fiber !== ""
        ? parseNonNegativeNumber(nutrientObj.fiber)
        : 0;
    if (fiber === null) {
      errors.push(`${label}: invalid or negative "fiber"`);
      continue;
    }

    const basis = parseBasis(rec.basis);
    if (basis === "invalid") {
      errors.push(
        `${label}: basis "perServing" is not importable — the runtime catalog ` +
          `reader treats every non-'serving' basis as per-100g, so a per-serving row ` +
          `would display its per-serving macros as per-100g (a lying row). Enter the ` +
          `values per 100g or per 100ml.`,
      );
      continue;
    }

    const servingUnit =
      typeof rec.servingUnit === "string" && rec.servingUnit.trim()
        ? rec.servingUnit.trim()
        : basis === "per100ml"
          ? "ml"
          : "g";

    const servingSize =
      rec.servingSize !== undefined ? parsePositiveNumber(rec.servingSize) : 100;
    if (servingSize === null) {
      errors.push(`${label}: invalid "servingSize"`);
      continue;
    }

    const servingWeightGrams =
      rec.servingWeightGrams !== undefined
        ? (parsePositiveNumber(rec.servingWeightGrams) ?? undefined)
        : undefined;

    const brand =
      typeof rec.brand === "string" && rec.brand.trim() ? rec.brand.trim() : undefined;
    const region =
      typeof rec.region === "string" && rec.region.trim() ? rec.region.trim() : undefined;
    const category =
      typeof rec.category === "string" && rec.category.trim()
        ? rec.category.trim()
        : undefined;

    const barcode =
      typeof rec.barcode === "string" && rec.barcode.trim() ? rec.barcode.trim() : undefined;
    if (barcode !== undefined && !/^[0-9]{8,14}$/.test(barcode)) {
      errors.push(`${label}: invalid "barcode" — 8-14 digits expected`);
      continue;
    }

    const aliases = Array.isArray(rec.aliases)
      ? rec.aliases
          .filter((a): a is string => typeof a === "string" && a.trim().length > 0)
          .map((a) => a.trim())
      : undefined;

    const micros: MicronutrientKey = {};
    if (
      rec.micronutrientsPerBasis &&
      typeof rec.micronutrientsPerBasis === "object" &&
      !Array.isArray(rec.micronutrientsPerBasis)
    ) {
      for (const [k, v] of Object.entries(rec.micronutrientsPerBasis as Record<
        string,
        unknown
      >)) {
        const parsedVal = parseNonNegativeNumber(v);
        if (parsedVal !== null) {
          micros[k] = parsedVal;
        }
      }
    }

    const rawId = typeof rec.id === "string" && rec.id.trim() ? rec.id.trim() : "";
    let id = rawId || `${FOOD_IMPORT_ID_PREFIX}${slugifyId(name, brand)}`;
    if (usedIds.has(id)) {
      let suffix = 2;
      while (usedIds.has(`${id}-${suffix}`)) suffix++;
      id = `${id}-${suffix}`;
    }
    usedIds.add(id);

    rows.push(
      toCatalogRow({
        id,
        name,
        barcode,
        region,
        category,
        brand,
        aliases,
        basis,
        servingSize,
        servingUnit,
        servingWeightGrams,
        macros: { calories: calories!, protein: protein!, carbs: carbs!, fat: fat!, fiber },
        micros,
      }),
    );
  }

  return { rows, errors };
}
