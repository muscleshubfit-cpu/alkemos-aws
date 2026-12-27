/**
 * blog-cover-alt.ts — the PURE leaf of the single shared COVER-ALT-INTEGRITY
 * law (owner order 2026-12-27 «IMAGE-ALT-INTEGRITY + GOVERNANCE-GATES-CLOSURE»).
 *
 * CLIENT-SAFE BY CONSTRUCTION (the parse-json precedent, SEO-COLLAPSE-AUDIT
 * 2026-10-18): blog-admin.ts — which the admin editor's client bundle
 * imports — needs isValidCoverAlt, so THIS module must never statically
 * reach a server-only module (ai-router → ai-provider-cooldown → node:fs
 * broke the /(app)/admin/blog/page build once, run 52136989665). The
 * AI-calling half (translateCoverAltToArabic + localizedCoverAlt) lives
 * in the SERVER-ONLY twin ./blog-cover-alt-ai.ts — import that from
 * server routes, runner scripts and the AI pipelines.
 *
 * WHY THIS EXISTS (the measured 2026-12-27 gaps, none assumed):
 *   1. p5-publish wrote `cover_alt: title` for EVERY new article — the
 *      sourced-and-screened stock alt (P3's images[0].alt) was DISCARDED,
 *      so the pipeline was the standing generator of title-dump alts
 *      (the exact class Phase D had to patch by hand).
 *   2. The unified channel's repair arms (B/C) wrote an ENGLISH stock
 *      alt on ARABIC rows — 20 live AR rows carried EN/mixed alts
 *      (measured 2026-12-27), violating the correct-language law.
 *   3. remediate-images.mts wrote the new image with the alt only
 *      `if (cover.alt)` — an empty candidate alt silently kept the OLD
 *      image's description under the NEW photo (the lying-alt class).
 *   4. No writer enforced "a new featured_image never lands without a
 *      valid, matching cover_alt in the same write" — the admin lib
 *      accepted arbitrary partial updates.
 *
 * THE LAW (all image-change paths share THIS module):
 *   • the alt TRAVELS WITH THE IMAGE — a write that changes
 *     featured_image must carry the new image's own description in the
 *     SAME operation, never inherit the previous photo's text;
 *   • the alt must DESCRIBE THE ACTUAL IMAGE in the ARTICLE'S language
 *     (the AI twin handles the AR translation with the article title as
 *     the honest same-language fallback — never an English alt on an
 *     Arabic row);
 *   • an image whose own description is missing/unsafe NEVER displaces
 *     a live cover (honest skip at the callers, fallback here for the
 *     publish path where skipping is impossible);
 *   • every candidate alt passes the SAME five screens the selection
 *     pool uses (image-safety.ts) — single-source with the channel.
 */
import {
  hasChildOrAnimalSubjectSignal,
  hasFemaleSubjectSignal,
  hasImmodestSignal,
  hasNsfwVocabulary,
  hasReligiousSymbolSignal,
} from "@/lib/image-safety";

/** remediate-images' historical clamp; the DB column is free text. */
export const COVER_ALT_MAX = 300;

export const ARABIC_RE = /[\u0600-\u06FF]/;
export const LATIN_LETTER_RE = /[A-Za-z]/;

/** Whitespace/control normalization + the historical length clamp. */
export function sanitizeCoverAlt(raw: string | null | undefined): string {
  if (!raw) return "";
  return raw
    .replace(/[\u0000-\u001F\u007F]/g, " ") // control chars/newlines
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, COVER_ALT_MAX);
}

/**
 * The SAME five selection screens the channel pool applies
 * (unified-image-remediation's altUnsafe, verbatim) — single-source:
 * an alt accepted here is accepted there, and vice versa.
 */
export function coverAltUnsafe(alt: string | null | undefined): boolean {
  if (!alt) return false;
  return (
    hasNsfwVocabulary(alt) ||
    hasImmodestSignal(alt) ||
    hasFemaleSubjectSignal(alt) ||
    hasReligiousSymbolSignal(alt) ||
    hasChildOrAnimalSubjectSignal(alt)
  );
}

/** A VALID cover alt: non-empty post-sanitize, inside the clamp, screen-clean. */
export function isValidCoverAlt(alt: string | null | undefined): boolean {
  const s = sanitizeCoverAlt(alt);
  if (!s || s.length > COVER_ALT_MAX) return false;
  return !coverAltUnsafe(s);
}

/**
 * The travels-with-image resolution for SAME-LANGUAGE rows (and the
 * honest fallback for every path): the pick's own alt when valid, else
 * the fallback text (the article title — same language by construction).
 * Callers that CAN skip (repair channels) skip instead of falling back;
 * callers that MUST write (publish) fall back — never an empty/unsafe alt.
 */
export function resolveCoverAlt(
  pickAlt: string | null | undefined,
  fallbackText: string,
): string {
  const s = sanitizeCoverAlt(pickAlt);
  if (s && !coverAltUnsafe(s)) return s;
  return sanitizeCoverAlt(fallbackText);
}

/**
 * The Phase-D guard, extracted single-source (the alt-resync class):
 * decides whether a measured patch row may touch a live row. Order:
 *   1. image moved on (featured_image no longer contains the audited
 *      hash) → SKIP (the row changed since the audit — never a blind
 *      overwrite);
 *   2. already synced (current alt === patch alt) → SKIP (idempotent
 *      re-runs are a clean no-op);
 *   3. otherwise → APPLY (the write itself stays with the caller, whose
 *      exact-value CAS guard is untouched).
 */
export function altPatchDecision(args: {
  currentFeaturedImage: string | null;
  currentAlt: string | null;
  patchImageHash: string;
  patchAlt: string;
}): "apply" | "skip-image-changed" | "skip-already-synced" {
  const { currentFeaturedImage, currentAlt, patchImageHash, patchAlt } = args;
  if (
    !currentFeaturedImage ||
    !currentFeaturedImage.includes(patchImageHash)
  ) {
    return "skip-image-changed";
  }
  if ((currentAlt ?? "") === patchAlt) {
    return "skip-already-synced";
  }
  return "apply";
}
