/**
 * Affiliate product <title> composition — SEO_GEO_AUDIT_2026-12 §P1-4
 * (owner order 2026-12-28).
 *
 * The audit measured 89/170 affiliate product pages over the 60-char
 * display ceiling (worst 127 — a full product name + parenthetical spec
 * string + the store suffix). The store suffix alone is 26 chars
 * (" — Alkemos Affiliate Store"), so most overruns are spec parentheses
 * inside the product title.
 *
 * Three tiers, never inventing a name and never editing the stored
 * product.title (the visible page keeps the full name — only the SERP
 * <title> composes short):
 *
 *   1. Full title + suffix when it already fits 60.
 *   2. Strip parenthetical spec strings ("Optimum Nutrition Gold
 *      Standard 100% Whey (2.2 kg, Double Rich Chocolate)" →
 *      "Optimum Nutrition Gold Standard 100% Whey") + suffix when ≤60.
 *   3. The stripped name alone when even the suffix no longer fits.
 *
 * Any tier-3 result longer than 60 is an honest residual (the stripped
 * product name itself) — a hard cut would fabricate a name that is
 * neither the product nor a real description.
 */

export const AFFILIATE_STORE_TITLE_SUFFIX = " — Alkemos Affiliate Store";
export const SEO_TITLE_CEILING = 60;

/** Remove every parenthetical spec segment, then collapse spaces. */
export function stripSpecParentheses(title: string): string {
  return title
    .replace(/\([^()]*\)/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Compose the SERP-safe affiliate product <title>.
 * Mirrors the (en)/affiliate-store/[category]/[slug] page exactly.
 */
export function composeAffiliateProductTitle(productTitle: string): string {
  const full = `${productTitle}${AFFILIATE_STORE_TITLE_SUFFIX}`;
  if (full.length <= SEO_TITLE_CEILING) return full;
  const stripped = stripSpecParentheses(productTitle);
  const withSuffix = `${stripped}${AFFILIATE_STORE_TITLE_SUFFIX}`;
  if (withSuffix.length <= SEO_TITLE_CEILING) return withSuffix;
  return stripped;
}
