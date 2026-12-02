import { NextRequest, NextResponse } from "next/server";
import { requireCoach } from "@/lib/auth-server";
import { supabaseAdmin, isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { rateLimit } from "@/lib/rate-limit";
import {
  parseFoodImportCsv,
  parseFoodImportJson,
  foodImportByteLength,
  FOOD_IMPORT_MAX_ROWS,
  FOOD_IMPORT_MAX_BYTES,
  type FoodImportCatalogRow,
} from "@/lib/food-import-parser";

/**
 * STAFF FOOD-TABLE IMPORT — F5-د (Wave-5 item 4 — owner order
 * 2026-12-02 «نفّذ البند التالي غير المنفذ حسب ترتيب الخطة المعتمدة
 * في المستودع»
 * [04-PHASED-PLAN-AR.md §F5-د «استيراد جداول أطعمة CSV/JSON للإدارة/
 * المدرب (بتحقق مخطط — csv-food-parser مكيّف)»] — review-fixes
 * frame: owner order 2026-12-02 «راجع ونفّذ معالجة الملاحظات
 * المكتشفة في F5-د» (the size cap is measured in UTF-8 BYTES —
 * the pre-read guard rejects a guaranteed-overflow body BEFORE the
 * request body is read, the exact byte check runs before any
 * parsing — remark 1) — and the review-CONTINUATION frame: owner
 * order 2026-12-02 «واصل معالجة مراجعة F5-د» (the conflict-check
 * reads are FAIL-CLOSED: an errored read is an explicit 502 with
 * ZERO inserts — conflict-freedom that could not be verified is
 * never assumed).
 *
 * POST /api/coach/food-import  body: { format: "csv" | "json", content: string }
 *   → 200 { ok: true, inserted, rows } — every parsed row inserted into
 *     food_catalog in ONE batch;
 *   → 422 { ok: false, errors: string[] } — the file is checked and
 *     REJECTED honestly: ATOMIC all-or-nothing (any row error, id
 *     conflict or barcode conflict → ZERO rows inserted, the full
 *     error list returned). Acceptance criterion 3: «كاناري: ملف CSV
 *     مستورد يفحص ويقبل/يرفض بصدق».
 *
 * GATES (criterion 2 «صفر استيراد سجلات مستخدمين» — decision 03
 * §1-14 — plus the operational bounds):
 *   1. requireCoach — staff only (admin + coach: the plan's literal
 *      «للإدارة/المدرب»; members get 403 — the import is a FOOD-table
 *      channel, NEVER a user-record channel: the accepted schema has
 *      no user field anywhere and the only table ever written is
 *      food_catalog);
 *   2. rate-limited per staff member (5/hour) + file size cap (256KB
 *      — measured in UTF-8 BYTES, with a pre-read Content-Length
 *      guard on guaranteed-overflow bodies) + row cap (500) — risk
 *      R9's «قصر الاستيراد على الأعمدة المستخدمة» bounded operationally;
 *   3. id/barcode conflicts are HONEST errors: an id that already
 *      exists in the catalog, or a barcode already owned by another
 *      catalog row (the partial unique barcode index's own law), is
 *      rejected — an import NEVER overwrites an existing catalog row;
 *   4. the write happens through the service-role client (the
 *      catalog's RLS has zero write policies — the pipeline channel
 *      plus this staff-gated, validated, capped runtime channel).
 */

const IMPORT_RATE_MAX = 5;
const IMPORT_RATE_WINDOW = 60 * 60 * 1000;

/** The pre-read body bound (review-fixes remark 1): a request body
 * whose declared Content-Length ALREADY exceeds this can NEVER carry
 * a legal file — JSON string escaping's worst case is 6 output bytes
 * per input byte (a control char becomes "\\u0000"), so a ≤256KB
 * file can never exceed 6×cap + envelope bytes. Bodies beyond it are
 * rejected 413 BEFORE request.json() reads anything into memory (an
 * absent/chunked Content-Length simply falls through to the exact
 * byte check after the read). */
const IMPORT_BODY_PRE_READ_REJECT_BYTES = FOOD_IMPORT_MAX_BYTES * 6 + 4096;

export async function POST(request: NextRequest) {
  const auth = await requireCoach(request);
  if (auth instanceof Response) return auth;

  if (!isSupabaseAdminConfigured || !supabaseAdmin) {
    return NextResponse.json(
      {
        ok: false,
        code: "not_configured",
        error: "الخادم غير مهيأ للاستيراد",
        errorEn: "The server is not configured for import",
      },
      { status: 503 },
    );
  }

  // the operational bounds — the rate limit (per staff, fixed window)
  const rl = await rateLimit(`food-import:${auth.id}`, IMPORT_RATE_MAX, IMPORT_RATE_WINDOW);
  if (!rl.allowed) {
    return NextResponse.json(
      {
        ok: false,
        code: "rate_limited",
        error: "طلبات استيراد كثيرة — حاول لاحقًا",
        errorEn: "Too many import requests — try again later",
      },
      {
        status: 429,
        headers: { "Retry-After": String(Math.ceil((rl.resetAt - Date.now()) / 1000)) },
      },
    );
  }

  // review-fixes remark 1, first half — the PRE-READ guard: a body
  // that is guaranteed too large (see IMPORT_BODY_PRE_READ_REJECT_BYTES)
  // is refused BEFORE request.json() reads it into memory.
  const declaredBodyBytes = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(declaredBodyBytes) && declaredBodyBytes > IMPORT_BODY_PRE_READ_REJECT_BYTES) {
    return NextResponse.json(
      {
        ok: false,
        errors: [`File exceeds the import size cap (${FOOD_IMPORT_MAX_BYTES} bytes)`],
      },
      { status: 413 },
    );
  }

  let body: { format?: string; content?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        ok: false,
        errors: [
          'Invalid request body — expected { format: "csv" | "json", content: string }',
        ],
      },
      { status: 400 },
    );
  }

  const format = body.format === "json" ? "json" : body.format === "csv" ? "csv" : null;
  const content = typeof body.content === "string" ? body.content : "";
  if (!format || !content) {
    return NextResponse.json(
      {
        ok: false,
        errors: [
          'Invalid request body — expected { format: "csv" | "json", content: string }',
        ],
      },
      { status: 400 },
    );
  }
  // review-fixes remark 1, second half — the exact byte measurement:
  // UTF-8 BYTES (an Arabic/bilingual file carries 2 bytes per Arabic
  // letter — a character count would under-count it and let a
  // 400KB-byte file pass a 256KB cap), checked BEFORE any parsing.
  if (foodImportByteLength(content) > FOOD_IMPORT_MAX_BYTES) {
    return NextResponse.json(
      {
        ok: false,
        errors: [`File exceeds the import size cap (${FOOD_IMPORT_MAX_BYTES} bytes)`],
      },
      { status: 413 },
    );
  }

  // 1) parse + schema-validate (the adapted csv-food-parser — honest
  //    per-row errors, all-or-nothing)
  const parsed = format === "json" ? parseFoodImportJson(content) : parseFoodImportCsv(content);
  if (parsed.errors.length > 0) {
    return NextResponse.json(
      { ok: false, errors: parsed.errors },
      { status: 422 },
    );
  }
  if (parsed.rows.length === 0) {
    return NextResponse.json(
      {
        ok: false,
        errors: [format === "json" ? "JSON contained no food items" : "CSV contained no food rows"],
      },
      { status: 422 },
    );
  }
  if (parsed.rows.length > FOOD_IMPORT_MAX_ROWS) {
    return NextResponse.json(
      {
        ok: false,
        errors: [
          `File exceeds the import row cap (${parsed.rows.length} rows > ${FOOD_IMPORT_MAX_ROWS})`,
        ],
      },
      { status: 422 },
    );
  }

  const rows = parsed.rows;

  // 2) conflict check — honest id/barcode rejections (an import never
  //    overwrites an existing catalog row) — and FAIL-CLOSED (the
  //    review-continuation frame's law): a conflict query that
  //    ERRORS means conflict-freedom is UNVERIFIED, and unverified is
  //    NOT conflict-free — the import is refused outright with an
  //    explicit 502 and ZERO rows inserted. The old shape swallowed
  //    the read error (`data ?? []`) and treated a dead read as an
  //    all-clear — the exact inversion this round removes.
  const conflictErrors: string[] = [];
  const ids = rows.map((r) => r.id);
  const barcodes = rows.map((r) => r.barcode).filter((b): b is string => b !== null);

  if (ids.length > 0) {
    const { data: existingIds, error: idCheckError } = await supabaseAdmin
      .from("food_catalog")
      .select("id")
      .in("id", ids);
    if (idCheckError) {
      return NextResponse.json(
        {
          ok: false,
          code: "conflict_check_failed",
          error: "تعذّر التحقق من تعارض المعرفات — لم يُدرَج أي صف",
          errorEn: "Id-conflict check could not be verified — no rows were inserted",
          errors: [`Conflict check (ids) failed: ${idCheckError.message}`],
        },
        { status: 502 },
      );
    }
    for (const hit of existingIds ?? []) {
      conflictErrors.push(
        `id "${hit.id}" already exists in the catalog — an import never overwrites an existing row`,
      );
    }
  }
  if (barcodes.length > 0) {
    const { data: existingBarcodes, error: barcodeCheckError } = await supabaseAdmin
      .from("food_catalog")
      .select("id,barcode")
      .in("barcode", barcodes);
    if (barcodeCheckError) {
      return NextResponse.json(
        {
          ok: false,
          code: "conflict_check_failed",
          error: "تعذّر التحقق من تعارض الباركود — لم يُدرَج أي صف",
          errorEn: "Barcode-conflict check could not be verified — no rows were inserted",
          errors: [`Conflict check (barcodes) failed: ${barcodeCheckError.message}`],
        },
        { status: 502 },
      );
    }
    for (const hit of existingBarcodes ?? []) {
      conflictErrors.push(
        `barcode "${hit.barcode}" already exists in the catalog (row ${hit.id}) — an import never overwrites an existing row`,
      );
    }
  }
  if (conflictErrors.length > 0) {
    return NextResponse.json(
      { ok: false, errors: conflictErrors },
      { status: 422 },
    );
  }

  // 3) the atomic batch insert (one write, every validated row)
  const { error: insertError } = await supabaseAdmin.from("food_catalog").insert(rows);
  if (insertError) {
    return NextResponse.json(
      {
        ok: false,
        errors: [`Insert failed: ${insertError.message}`],
      },
      { status: 502 },
    );
  }

  const inserted: FoodImportCatalogRow[] = rows;
  return NextResponse.json({
    ok: true,
    inserted: inserted.length,
    rows: inserted.map((r) => ({ id: r.id, name: r.name })),
  });
}
