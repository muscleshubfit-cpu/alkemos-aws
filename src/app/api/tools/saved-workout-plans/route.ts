import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { requireUser, authRequired } from "@/lib/auth-server";
import { isSupabaseAdminConfigured } from "@/lib/supabase/admin";
import { savedToolDeleteIdSchema } from "@/lib/validation/schemas";

/**
 * GET /api/tools/saved-workout-plans
 *   Returns all saved workout plans for the authenticated user
 *   (RESOURCES-UNIFY-INPLACE-USE 2026-12-11 — the saved-meal-plans twin
 *   over the workout_plans table, migration 0146).
 *
 * DELETE /api/tools/saved-workout-plans?id=xxx
 *   Deletes a specific workout plan.
 *
 * Same DELETE id gate as saved-meal-plans/saved-results — missing id
 * keeps the legacy «Missing id» 400 verbatim; garbage ids 400 before
 * the doomed DB roundtrip. Ownership stays .eq("user_id", auth.id).
 */
export async function GET(request: NextRequest) {
  if (!authRequired) {
    return NextResponse.json({ results: [] });
  }

  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;

  if (!isSupabaseAdminConfigured) {
    return NextResponse.json({ error: "Server not configured" }, { status: 500 });
  }
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data, error } = await supabase
    .from("workout_plans")
    .select("*")
    .eq("user_id", auth.id)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ results: data || [] });
}

export async function DELETE(request: NextRequest) {
  if (!authRequired) {
    return NextResponse.json({ ok: true });
  }

  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;

  const id = request.nextUrl.searchParams.get("id");
  const parsedId = savedToolDeleteIdSchema.safeParse(id);
  if (!parsedId.success) {
    return NextResponse.json({ error: "Missing id" }, { status: 400 });
  }

  if (!isSupabaseAdminConfigured) {
    return NextResponse.json({ error: "Server not configured" }, { status: 500 });
  }
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { error } = await supabase
    .from("workout_plans")
    .delete()
    .eq("id", parsedId.data)
    .eq("user_id", auth.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
