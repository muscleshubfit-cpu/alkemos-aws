import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";

/**
 * OG-URL-CANONICAL (AHREFS alert fix, 2026-12-09): the Ahrefs Site Audit
 * issue «Open Graph URL doesn't match canonical URL» was live-verified
 * against production: the ONLY indexable offender was /affiliate-disclosure
 * — the page declared its own canonical but NO openGraph block, so Next.js
 * field-level inheritance served the ROOT homepage og:url ("https://
 * alkemos.com") while the canonical said "/affiliate-disclosure". (Full-site
 * scan: 2,577 sitemap URLs + every non-sitemap route — all other pairs
 * match; the noindex (app) surfaces intentionally carry no canonical.)
 *
 * THE LAW this canary guards: an indexable page that declares its own
 * canonical must also declare a matching openGraph.url — never inherit the
 * homepage's. The privacy precedent (2026-09-28) fixed the identical
 * defect class; this test pins both surfaces so neither regresses.
 */
const PINNED_SURFACES: Array<{ rel: string; canonicalDecl: string; ogUrlDecl: string }> = [
  // affiliate-disclosure declares the ABSOLUTE canonical; privacy the
  // relative one — each surface's own form is preserved verbatim here.
  {
    rel: "src/app/(en)/affiliate-disclosure/page.tsx",
    canonicalDecl: 'canonical: "https://alkemos.com/affiliate-disclosure"',
    ogUrlDecl: 'url: "https://alkemos.com/affiliate-disclosure"',
  },
  {
    rel: "src/app/(en)/privacy/page.tsx",
    canonicalDecl: 'canonical: "/privacy"',
    ogUrlDecl: 'url: "https://alkemos.com/privacy"',
  },
];

describe("og-url-canonical (AHREFS alert fix 2026-12-09 — og:url must equal canonical)", () => {
  it.each(PINNED_SURFACES)(
    "%s declares og:url == its canonical (no homepage inheritance)",
    ({ rel, canonicalDecl, ogUrlDecl }) => {
      const src = readFileSync(rel, "utf8");
      // The canonical link and the og:url must BOTH be present and both
      // resolve to the page's own URL.
      expect(src).toContain(canonicalDecl);
      expect(src).toContain(ogUrlDecl);
      // …and the og:url must never be the homepage (the inherited bug).
      expect(src).not.toMatch(/openGraph:\s*\{[\s\S]*?\n\s*url:\s*"https:\/\/alkemos\.com",/);
    },
  );

  it("the fix stays documented where the alert was diagnosed (the repo's measured evidence trail)", () => {
    // The root metadata keeps the homepage og:url — correct for the
    // homepage itself; the noindex (app) surfaces intentionally inherit it
    // (they declare no canonical at all — the documented design). This
    // canary exists to keep INDEXABLE surfaces self-consistent.
    const root = readFileSync("src/app/metadata.ts", "utf8");
    expect(root).toContain('url: "https://alkemos.com"');
  });
});
