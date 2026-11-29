"use client";

// F2-أ (openCalory review Wave 2 item 1 — owner order 2026-11-29): the
// member food diary data layer. One row per logged food in Supabase
// `food_logs` (migration 0135), member-owned behind RLS — the browser
// client is the SAME channel progress/plans use (RLS is the boundary),
// and the demo-mode fallback keeps the app usable without env vars
// (the helpers.ts local-store precedent — NOT an offline architecture:
// Supabase is always preferred and the store never leaves the browser).

import {
  supabase,
  isSupabaseConfigured,
  read,
  write,
  uid,
  LS_PREFIX,
} from "./helpers";
import type { Database, FoodLog } from "@/lib/supabase/types";

/** food_logs Insert shape (client_id → user_id here: the diary is the
 * member's own surface — his profile id, unlike coach-scoped tables). */
export type FoodLogInsert = Database["public"]["Tables"]["food_logs"]["Insert"];

export type MealKey = "breakfast" | "lunch" | "dinner" | "snack";
export const MEAL_KEYS: MealKey[] = ["breakfast", "lunch", "dinner", "snack"];

/** The frozen per100g record (nutrition_snapshot jsonb). The four
 * macros are required; fiber/sugar ride along when the picked row
 * carried them — and F1-ب (2026-11-29) added `micros`: the per-100g
 * micronutrient record the picked row carried, FROZEN the same law (a
 * later catalog edit never rewrites a logged row). The jsonb column
 * accepts it with NO schema change — the F2-أ closure report's §6.2
 * promise ("اللقطة jsonb قابلة للتوسعة بلا ميجريشن"). */
export type NutritionSnapshot = {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber?: number;
  sugar?: number;
  /** F1-ب: the row's own per-100g micronutrients (18-key record),
   * frozen at logging time when the picked row carried them. */
  micros?: Record<string, number>;
};

const LS_FOOD_LOGS = LS_PREFIX + "food_logs";

/* -------------------------------------------------------------------------- */
/* PURE helpers — the snapshot law lives here (unit-tested; no Supabase) */
/* -------------------------------------------------------------------------- */

function num(v: unknown): number {
  const n = typeof v === "number" ? v : parseFloat(String(v ?? ""));
  return Number.isFinite(n) && n > 0 ? n : 0;
}

/**
 * Scale a per100g snapshot to a gram quantity (the ONLY math in the
 * diary — the same ×grams/100 law the plan editor uses). Acceptance
 * criterion 1: this function reads the ROW'S OWN snapshot, never any
 * library/catalog table — a later catalog edit can never reach a
 * logged row.
 */
export function macrosFromSnapshot(
  snapshot: NutritionSnapshot,
  grams: number,
): { calories: number; protein: number; carbs: number; fat: number } {
  const factor = num(grams) / 100;
  return {
    calories: Math.round(num(snapshot.calories) * factor),
    protein: Math.round(num(snapshot.protein) * factor),
    carbs: Math.round(num(snapshot.carbs) * factor),
    fat: Math.round(num(snapshot.fat) * factor),
  };
}

/** Build a full insert from a picked food — the snapshot is COPIED
 * (frozen) and the macros computed from that copy at build time. */
export function buildLogInsert(input: {
  user_id: string;
  log_date: string;
  meal: MealKey;
  name: string;
  name_ar?: string | null;
  source: FoodLogInsert["source"];
  source_id?: string | null;
  barcode?: string | null;
  grams: number;
  snapshot: NutritionSnapshot;
}): FoodLogInsert {
  // Freeze a private copy — the caller's object may be a live library
  // row that changes afterwards; the log never follows it. Zero fiber/
  // sugar are HONEST values (the picked row said so) and ride along.
  // F1-ب: micros freeze the same law — a private copy of the picked
  // row's own record, carried only when the row had one (absent means
  // absent — the data-honesty law), never re-derived later.
  const micros =
    input.snapshot.micros && typeof input.snapshot.micros === "object"
      ? Object.fromEntries(
          Object.entries(input.snapshot.micros).filter(
            ([, v]) => Number.isFinite(Number(v)),
          ),
        )
      : undefined;
  const snapshot: NutritionSnapshot = {
    calories: num(input.snapshot.calories),
    protein: num(input.snapshot.protein),
    carbs: num(input.snapshot.carbs),
    fat: num(input.snapshot.fat),
    ...(typeof input.snapshot.fiber === "number" && Number.isFinite(input.snapshot.fiber)
      ? { fiber: input.snapshot.fiber }
      : {}),
    ...(typeof input.snapshot.sugar === "number" && Number.isFinite(input.snapshot.sugar)
      ? { sugar: input.snapshot.sugar }
      : {}),
    ...(micros && Object.keys(micros).length ? { micros } : {}),
  };
  const macros = macrosFromSnapshot(snapshot, input.grams);
  return {
    user_id: input.user_id,
    log_date: input.log_date,
    meal: input.meal,
    name: input.name,
    name_ar: input.name_ar ?? null,
    source: input.source,
    source_id: input.source_id ?? null,
    barcode: input.barcode ?? null,
    grams: num(input.grams) || 100,
    nutrition_snapshot: snapshot,
    ...macros,
  };
}

/** Day totals: plain column sums — no jsonb parsing, no joins
 * (acceptance criterion 4's read path). */
export function dayTotals(logs: FoodLog[]): {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
} {
  return logs.reduce(
    (acc, l) => ({
      calories: acc.calories + num(l.calories),
      protein: acc.protein + num(l.protein),
      carbs: acc.carbs + num(l.carbs),
      fat: acc.fat + num(l.fat),
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 },
  );
}

/** The rows of one meal period (the day view groups by these). */
export function mealRows(logs: FoodLog[], meal: MealKey): FoodLog[] {
  return logs.filter((l) => l.meal === meal);
}

/** Re-scale a row to new grams — recomputed from the row's OWN frozen
 * snapshot (criterion 1's edit path: the quantity changes, the
 * nutrition truth of record does not). */
export function rescaleRow(
  row: FoodLog,
  grams: number,
): Pick<FoodLog, "grams" | "calories" | "protein" | "carbs" | "fat"> {
  return { grams: num(grams) || row.grams, ...macrosFromSnapshot(row.nutrition_snapshot, grams) };
}

/** Frequent-item grouping for the pin quick action: the member's most
 * repeated foods (count desc, recency tiebreak, stable alphabetical
 * final tiebreak — deterministic). */
export function frequentItems(
  logs: FoodLog[],
  limit = 8,
): Array<{
  name: string;
  name_ar: string | null;
  snapshot: NutritionSnapshot;
  grams: number;
  count: number;
  source: FoodLog["source"];
}> {
  const groups = new Map<
    string,
    {
      name: string;
      name_ar: string | null;
      snapshot: NutritionSnapshot;
      grams: number;
      count: number;
      last: number;
      source: FoodLog["source"];
    }
  >();
  for (const l of logs) {
    const key = l.name.trim().toLowerCase();
    const last = new Date(l.created_at).getTime() || 0;
    const g = groups.get(key);
    if (!g) {
      groups.set(key, {
        name: l.name,
        name_ar: l.name_ar,
        snapshot: l.nutrition_snapshot,
        grams: l.grams,
        count: 1,
        last,
        source: l.source,
      });
    } else {
      g.count += 1;
      if (last > g.last) {
        g.last = last;
        g.grams = l.grams; // the most recent portion is the best default
      }
    }
  }
  return [...groups.values()]
    .sort(
      (a, b) =>
        b.count - a.count ||
        b.last - a.last ||
        a.name.localeCompare(b.name),
    )
    .slice(0, limit)
    .map(({ name, name_ar, snapshot, grams, count, source }) => ({
      name,
      name_ar,
      snapshot,
      grams,
      count,
      source,
    }));
}

/** Copy-day mapping: the source day's rows become inserts for the
 * target day — the SAME frozen snapshots (copies again, never
 * references), same meals and grams, fresh rows. */
export function copyDayInserts(
  source: FoodLog[],
  targetDate: string,
  userId: string,
): FoodLogInsert[] {
  return source.map((l) =>
    buildLogInsert({
      user_id: userId,
      log_date: targetDate,
      meal: l.meal,
      name: l.name,
      name_ar: l.name_ar,
      source: l.source,
      source_id: l.source_id,
      barcode: l.barcode,
      grams: l.grams,
      snapshot: l.nutrition_snapshot,
    }),
  );
}

/* -------------------------------------------------------------------------- */
/* Data access (Supabase OR demo local store — the helpers.ts pattern) */
/* -------------------------------------------------------------------------- */

/** The day read (acceptance criterion 4): one indexed query on
 * (user_id, log_date) — RLS scopes it to the owner. */
export async function listDay(userId: string, date: string): Promise<FoodLog[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("food_logs")
      .select("*")
      .eq("user_id", userId)
      .eq("log_date", date)
      .order("created_at", { ascending: true });
    if (error) throw new Error(error.message);
    return data ?? [];
  }
  return read<FoodLog[]>(LS_FOOD_LOGS, [])
    .filter((l) => l.user_id === userId && l.log_date === date)
    .sort((a, b) => a.created_at.localeCompare(b.created_at));
}

/** The recency scan feeding the frequent-items quick action (the
 * (user_id, created_at) index path). */
export async function listRecent(userId: string, limit = 250): Promise<FoodLog[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from("food_logs")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) throw new Error(error.message);
    return data ?? [];
  }
  return read<FoodLog[]>(LS_FOOD_LOGS, [])
    .filter((l) => l.user_id === userId)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, limit);
}

/** Log a food (the diary's INSERT). */
export async function addLog(entry: FoodLogInsert): Promise<FoodLog> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.from("food_logs").insert(entry).select().single();
    if (error) throw new Error(error.message);
    return data;
  }
  const all = read<FoodLog[]>(LS_FOOD_LOGS, []);
  // Explicit Row build: Insert fields are optional, Row requires all.
  const newRow: FoodLog = {
    id: uid(),
    user_id: entry.user_id,
    log_date: entry.log_date,
    meal: entry.meal ?? "snack",
    name: entry.name,
    name_ar: entry.name_ar ?? null,
    source: entry.source ?? "manual",
    source_id: entry.source_id ?? null,
    barcode: entry.barcode ?? null,
    grams: entry.grams,
    nutrition_snapshot: entry.nutrition_snapshot,
    calories: entry.calories,
    protein: entry.protein,
    carbs: entry.carbs,
    fat: entry.fat,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
  all.push(newRow);
  write(LS_FOOD_LOGS, all);
  return newRow;
}

/** Batch log (copy-day): one round-trip for the whole day. */
export async function addLogs(entries: FoodLogInsert[]): Promise<FoodLog[]> {
  if (!entries.length) return [];
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.from("food_logs").insert(entries).select();
    if (error) throw new Error(error.message);
    return data ?? [];
  }
  const out: FoodLog[] = [];
  for (const e of entries) out.push(await addLog(e));
  return out;
}

/** Change a row's quantity — macros re-scale from the row's OWN frozen
 * snapshot server-of-record (RLS: owner only). */
export async function updateGrams(row: FoodLog, grams: number): Promise<void> {
  const next = rescaleRow(row, grams);
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase
      .from("food_logs")
      .update({ ...next, updated_at: new Date().toISOString() })
      .eq("id", row.id);
    if (error) throw new Error(error.message);
    return;
  }
  const all = read<FoodLog[]>(LS_FOOD_LOGS, []);
  const idx = all.findIndex((l) => l.id === row.id);
  if (idx >= 0) {
    all[idx] = { ...all[idx], ...next, updated_at: new Date().toISOString() };
    write(LS_FOOD_LOGS, all);
  }
}

/** Remove a row (RLS: owner only). */
export async function deleteLog(id: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from("food_logs").delete().eq("id", id);
    if (error) throw new Error(error.message);
    return;
  }
  write(
    LS_FOOD_LOGS,
    read<FoodLog[]>(LS_FOOD_LOGS, []).filter((l) => l.id !== id),
  );
}
