"use client";

// F2-ب (openCalory review Wave 3 item 1 — owner order 2026-11-29): the
// member's own custom-food data layer. A custom food is born from the
// barcode-scan HITL completion — the member scanned a product, NO layer
// resolved it completely (library aliases → catalog → live OFF), and he
// completed the values by hand. Saving the completed row to food_custom
// (migration 0137 — member-owned, RLS owner-only CRUD) makes his NEXT
// scan of the same barcode resolve instantly.
//
// The browser client is the SAME channel food-logs.ts uses (RLS is the
// boundary), and the demo-mode local-store fallback keeps the app
// usable without env vars (the helpers.ts precedent — NOT an offline
// architecture: Supabase is always preferred, the store never leaves
// the browser, and the DIARY row remains the truth of record either way).

import {
  supabase,
  isSupabaseConfigured,
  read,
  write,
  uid,
  LS_PREFIX,
} from "./helpers";
import type { Database, FoodCustom } from "@/lib/supabase/types";
// F2-د REVIEW-FIXES (Phase 554): the shared member-edited-values law —
// the record-building guard (assertCustomFoodBounds) + the fiber
// coercion ride the SAME pure client-safe module every surface uses.
import { assertCustomFoodBounds, fiberOrNull } from "@/lib/custom-food-values";

/** food_custom Insert shape. */
export type FoodCustomInsert = Database["public"]["Tables"]["food_custom"]["Insert"];

const LS_FOOD_CUSTOM = LS_PREFIX + "food_custom";

/* -------------------------------------------------------------------------- */
/* PURE helpers (unit-tested; no Supabase) */
/* -------------------------------------------------------------------------- */

/** Normalize a scanned/typed barcode with the shared law (digits only,
 * 8-14, UPC-A zero-padded to EAN-13) — null when not a barcode. The
 * SAME normalizeBarcode the route applies server-side (criterion 1:
 * one law, two sides, never forked) — imported from the CLIENT-SAFE
 * slice (foods-shared), never from the server-only chain (the bundle
 * law — the calculateNutrition precedent). */
export { normalizeBarcode } from "@/lib/foods-shared";

/** Build a custom-food insert from the HITL completion — the values the
 * member just reviewed and confirmed (his manual truth for this
 * barcode).
 *
 *  F2-د REVIEW-FIXES (Phase 554 — the review's two defects):
 *  - `fiber` rides the insert (defect 2): the label's fiber — extracted,
 *    displayed and edited in the HITL sheet — is now SAVED with the
 *    member's custom food (migration 0140's column) instead of dying at
 *    this boundary. Blank/invalid/negative fiber stores NULL (no fiber
 *    data); a fiber of 0 is an HONEST zero and SAVES as 0 (554 round 2 —
 *    owner order «أصلح فقدان قيمة الألياف الصفرية»: 0140's CHECK
 *    already allows 0 ≤ fiber, so this is a TS-law fix only).
 *  - The RECORD-BUILDING-LAYER GUARD (defect 1's additional protection):
 *    after the honest coercion (negatives/NaN → 0, the unchanged F2-ب
 *    law), the values are checked against the shared bounds family
 *    (calories ≤5000 · macros ≤100g · fiber ≤80 — the plan's criterion-2
 *    law, ONE family with the Zod schema) and an out-of-bounds value
 *    THROWS: no caller — the label sheet, the barcode completion, or a
 *    future surface — can smuggle an impossible value into food_custom.
 *    (0140's DB CHECKs are the same guard's belt-and-braces twin.) */
export function buildCustomInsert(input: {
  user_id: string;
  barcode: string | null;
  name: string;
  name_ar?: string | null;
  brand?: string | null;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber?: number | string | null;
}): FoodCustomInsert {
  const n = (v: number) => (Number.isFinite(v) && v > 0 ? v : 0);
  const values = {
    calories: n(input.calories),
    protein: n(input.protein),
    carbs: n(input.carbs),
    fat: n(input.fat),
    fiber: fiberOrNull(input.fiber),
  };
  assertCustomFoodBounds(values);
  return {
    user_id: input.user_id,
    barcode: input.barcode,
    name: input.name.trim(),
    name_ar: input.name_ar?.trim() || null,
    brand: input.brand?.trim() || null,
    ...values,
  };
}

/** Map a saved custom row to the unified search row shape (the SAME
 * shape a /api/food-search pick produces — the diary compose form
 * consumes it unchanged). The source maps to "custom" (0137's CHECK
 * value); accuracyTier 4 keeps the honest crowd/member-entered tag. */
export function customRowToSearchRow(
  row: FoodCustom,
  isAr: boolean,
): {
  name: string;
  source: "custom";
  per100g: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    fiber?: number;
  };
  barcode: string | null;
  brand?: string;
  accuracyTier: number;
} {
  return {
    name: isAr && row.name_ar ? row.name_ar : row.name,
    source: "custom",
    per100g: {
      calories: row.calories,
      protein: row.protein,
      carbs: row.carbs,
      fat: row.fat,
      // F2-د REVIEW-FIXES (defect 2): the row's SAVED fiber rides the
      // search-row shape — the compose form prefills it and the daily
      // log's snapshot freezes it (the pass-through the review demanded).
      ...(row.fiber !== null && row.fiber !== undefined ? { fiber: row.fiber } : {}),
    },
    barcode: row.barcode,
    ...(row.brand ? { brand: row.brand } : {}),
    accuracyTier: 4,
  };
}

/* -------------------------------------------------------------------------- */
/* Data access (Supabase OR demo local store — the helpers.ts pattern) */
/* -------------------------------------------------------------------------- */

/** The member's own custom food for a barcode (his latest completion —
 * the UNIQUE (user_id, barcode) row), null when he never completed it. */
export async function findCustomByBarcode(
  userId: string,
  barcode: string,
): Promise<FoodCustom | null> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("food_custom")
      .select("*")
      .eq("user_id", userId)
      .eq("barcode", barcode)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data ?? null;
  }
  const rows = read<FoodCustom[]>(LS_FOOD_CUSTOM, [])
    .filter((r) => r.user_id === userId && r.barcode === barcode)
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  return rows[0] ?? null;
}

/** Save (upsert) the member's completion for a barcode — his LATEST
 * manual truth wins for HIM (the second completion of the same product
 * replaces the first, never duplicates it). A NULL-barcode custom food
 * (pure hand-typed) always inserts. */
export async function upsertCustomFood(entry: FoodCustomInsert): Promise<FoodCustom> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("food_custom")
      .upsert(entry, { onConflict: "user_id,barcode" })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data;
  }
  const all = read<FoodCustom[]>(LS_FOOD_CUSTOM, []);
  const idx = entry.barcode
    ? all.findIndex(
        (r) => r.user_id === entry.user_id && r.barcode === entry.barcode,
      )
    : -1;
  const now = new Date().toISOString();
  if (idx >= 0) {
    const updated: FoodCustom = {
      ...all[idx],
      barcode: entry.barcode ?? null,
      name: entry.name,
      name_ar: entry.name_ar ?? null,
      brand: entry.brand ?? null,
      calories: entry.calories,
      protein: entry.protein,
      carbs: entry.carbs,
      fat: entry.fat,
      // 0140: the saved fiber rides the demo store the same law (0 is an
      // honest zero and saves; NULL only when the completion carried no
      // fiber data).
      fiber: entry.fiber ?? null,
      updated_at: now,
    };
    all[idx] = updated;
    write(LS_FOOD_CUSTOM, all);
    return updated;
  }
  const newRow: FoodCustom = {
    id: uid(),
    user_id: entry.user_id,
    barcode: entry.barcode ?? null,
    name: entry.name,
    name_ar: entry.name_ar ?? null,
    brand: entry.brand ?? null,
    calories: entry.calories,
    protein: entry.protein,
    carbs: entry.carbs,
    fat: entry.fat,
    fiber: entry.fiber ?? null,
    created_at: now,
    updated_at: now,
  };
  all.push(newRow);
  write(LS_FOOD_CUSTOM, all);
  return newRow;
}
