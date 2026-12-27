import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { requireAdmin, authRequired } from "@/lib/auth-server";
import { fetchFeaturedImage } from "@/lib/blog-images";
import { isValidCoverAlt } from "@/lib/blog-cover-alt";

/**
 * Backfill featured images for published blog posts that don't have one.
 *
 * POST /api/blog/fetch-images   (coach-only)
 * → { updated, failed, total, details: [{ title, status, image? }] }
 *
 * OWNER DEEP-AUDIT FIX (2026-08-28): this endpoint was ORPHANED (no UI
 * caller) and predated IMAGE SOURCE LAW v3.1 — it hit Pexels raw with NO
 * query sanitization, NO alt-text modesty screening, and stored the
 * heavyweight src.large variant. One call could have reintroduced exactly
 * the shirtless-cover class of incident v3.1 exists to prevent. It is now
 * a thin loop over `fetchFeaturedImage()` — the SAME unified pipeline the
 * cron pipeline uses (sanitizeImageQuery → the PARALLEL
 * Pexels+Unsplash+Pixabay pool → NSFW/immodest alt screening →
 * deterministic rotation → compressed landscape CDN variant — FINAL-PHASE
 * law: no sequential-ladder bypass) — and is wired into BlogAdminView as
 * the "fill missing covers" button.
 *
 * NOTE: posts that ALREADY have a featured_image are never touched —
 * re-sourcing existing covers stays the job of the GHA remediate runner.
 */
export const maxDuration = 120;

export async function POST(request: NextRequest) {
  // Coach-only — writes to blog_posts using the service-role key.
  if (authRequired) {
    const auth = await requireAdmin(request);
    if (auth instanceof Response) return auth;
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const stockKeys = [
    process.env.PEXELS_API_KEY,
    process.env.UNSPLASH_ACCESS_KEY,
    process.env.PIXABAY_API_KEY,
  ].filter(Boolean);

  if (!supabaseUrl || !serviceKey) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 500 });
  }
  if (stockKeys.length === 0) {
    return NextResponse.json({ error: "No stock source key set" }, { status: 500 });
  }

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: posts, error } = await supabase
    .from("blog_posts")
    .select("id, title, language, focus_keyword, featured_image, cover_alt")
    .eq("is_published", true);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Only posts WITHOUT a cover are candidates.
  type CoverCandidate = {
    id: string;
    title: string | null;
    language: string | null;
    focus_keyword: string | null;
    featured_image: string | null;
    cover_alt: string | null;
  };
  const rows = (posts as CoverCandidate[] | null) ?? [];
  const needsImage = rows.filter((p) => !p.featured_image);
  const results: { title: string | null; status: string; image?: string }[] = [];
  let updated = 0;
  let failed = 0;

  for (const post of needsImage) {
    const query = (post.focus_keyword || post.title || "").trim();
    if (!query) {
      results.push({ title: post.title, status: "skipped — no query" });
      continue;
    }

    try {
      // unified pipeline: sanitized query → the PARALLEL
      // Pexels+Unsplash+Pixabay pool → alt-screened → rotated pool pick
      // → light CDN variant (FINAL-PHASE: no sequential-ladder bypass).
      const photo = await fetchFeaturedImage(query, {
        variationKey: `${post.id}-cover-backfill`,
      });

      if (!photo) {
        failed++;
        results.push({ title: post.title, status: "no safe photo found" });
        continue;
      }

      // COVER-ALT-INTEGRITY (owner order 2026-12-27): a backfilled cover
      // lands ONLY with its own valid matching alt — a candidate whose
      // description is empty/unsafe skips the row honestly instead of
      // planting an image with a missing/lying description.
      if (!isValidCoverAlt(photo.alt)) {
        failed++;
        results.push({
          title: post.title,
          status: "skipped — candidate alt missing/unsafe (cover left empty)",
        });
        continue;
      }

      const { error: updErr } = await supabase
        .from("blog_posts")
        .update({ featured_image: photo.url, cover_alt: photo.alt })
        .eq("id", post.id);

      if (updErr) {
        failed++;
        results.push({ title: post.title, status: updErr.message });
      } else {
        updated++;
        results.push({ title: post.title, status: "updated", image: photo.url });
      }
      // Small pacing so a large backfill stays polite to the search APIs.
      await new Promise((r) => setTimeout(r, 400));
    } catch (e) {
      failed++;
      results.push({ title: post.title, status: e instanceof Error ? e.message : String(e) });
    }
  }

  return NextResponse.json({ updated, failed, total: needsImage.length, details: results });
}
