import type { Metadata } from "next";
import Link from "next/link";
import { COMPARISONS } from "@/lib/comparisons";
import { FOOD_COMPARISONS } from "@/lib/food-comparisons";
import { getBreadcrumbSchema, getItemListSchema, jsonLd } from "@/lib/seo";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { ShareButtons } from "@/components/ShareButtons";

/**
 * /compare — Comparison index page (EN).
 *
 * SEO-GEO-4 (2026-09-08, owner directive «ابدأ (ج) ثم (أ)»): the three
 * comparison DETAIL pages were live and in sitemap-comparisons.xml, but
 * the index route 404'd (live-verified) — wasted internal linking and a
 * broken discovery path for high-intent visitors. This hub lists every
 * comparison in the library (new entries are picked up automatically
 * from COMPARISONS), ships ItemList + Breadcrumb schema, and links the
 * AR mirror.
 */
export const metadata: Metadata = {
  title: "Alkemos vs Competitors — Honest Platform Comparisons (2026) | Alkemos",
  description:
    // P0 SEO audit (2026-09-30): Cronometer joined the comparison set.
    // SEO-P2-10 (2026-10-01, SEO audit item 10): 182 → 150 chars — the
    // ≤160 SERP-truncation law now holds exactly.
    "Alkemos vs MyFitnessPal, Freeletics, ExRx.net, and Cronometer: features, prices, content depth, AI coach, and languages — with an honest verdict each.",
  alternates: {
    canonical: "https://alkemos.com/compare",
    languages: {
      en: "https://alkemos.com/compare",
      ar: "https://alkemos.com/ar/compare",
      "x-default": "https://alkemos.com/compare",
    },
  },
  openGraph: {
    title: "Alkemos vs Competitors — Honest Platform Comparisons | Alkemos",
    description:
      "Feature, price, and content-depth tables: Alkemos vs MyFitnessPal, Freeletics, ExRx.net, and Cronometer.",
    type: "website",
    locale: "en_US",
    url: "https://alkemos.com/compare",
    // Phase 216 (P2-1 — deep-audit confirmed-7): the openGraph block had
    // no images (replace-not-inherit) and the twitter card was "summary"
    // (which ignores images) — pin the home card + upgrade to
    // summary_large_image so the 1200×630 asset actually shows.
    images: [
      {
        // SOCIAL-OG-3 (2026-09-30): dedicated family card (was og-home — audit round 2: ~90 URLs across ~15 surface types shared the generic home card) + share-cache-bust v=4 (SOCIAL-OG-4).
        url: "/images/og/og-home-en.png?v=4",
        width: 1200,
        height: 630,
        alt: "Alkemos — The Smart Fitness & Nutrition Platform",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    images: ["/images/og/og-home-en.png?v=4"],
  },
};

export default function CompareIndexPage() {
  const breadcrumbSchema = getBreadcrumbSchema([
    { name: "Home", url: "/" },
    { name: "Comparisons", url: "/compare" },
  ]);
  const itemListSchema = getItemListSchema({
    name: "Alkemos Platform Comparisons — Alkemos",
    description:
      "Every Alkemos vs competitor comparison: features, pricing, content depth, AI coach, and language support.",
    items: [
      ...COMPARISONS.map((c) => ({
        name: c.titleEn,
        url: `/compare/${c.slug}`,
      })),
      // SEO_GEO_AUDIT_2026-12 §P2-11: the hub now also lists the food
      // comparisons family (mirrors the visible section below).
      ...FOOD_COMPARISONS.map((c) => ({
        name: c.titleEn,
        url: `/foods/compare/${c.slug}`,
      })),
    ],
  });

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <SiteHeader variant="landing" />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(itemListSchema) }}
      />
      <main className="mx-auto max-w-3xl px-4 py-12 md:py-16">
        <nav className="mb-4 text-sm text-muted-foreground" aria-label="Breadcrumb">
          <Link href="/" className="hover:underline">Home</Link>
          <span className="mx-2">/</span>
          <span className="text-foreground font-medium">Comparisons</span>
        </nav>

        <header className="text-center">
          <h1 className="text-3xl font-semibold tracking-tight md:text-5xl">
            Alkemos vs Competitors
          </h1>
          <p className="mx-auto mt-3 max-w-md text-base font-normal text-[var(--muted-foreground)] md:text-lg">
            Honest, feature-by-feature comparisons — pricing, content depth,
            AI coaching, and language support. Data verified against the
            competitors&apos; public pages.
          </p>
        </header>

        <div className="mt-10 space-y-4">
        <div className="mt-6 flex justify-center">
          <ShareButtons path="/compare" title="Alkemos vs Competitors — Alkemos" />
        </div>

          {COMPARISONS.map((c) => (
            <Link
              key={c.slug}
              href={`/compare/${c.slug}`}
              className="marble-card group flex items-center justify-between gap-4 p-6 transition-transform duration-300 hover:-translate-y-0.5"
            >
              <div className="min-w-0">
                <h2 className="text-lg font-semibold tracking-tight text-[var(--text)]">
                  {c.h1En}
                </h2>
                <p className="mt-1 line-clamp-2 text-sm font-normal text-[var(--muted-foreground)]">
                  {c.introEn}
                </p>
              </div>
              <span className="chrome-text shrink-0 text-2xl font-semibold" aria-hidden="true">
                ›
              </span>
            </Link>
          ))}
        </div>

        {/* SEO_GEO_AUDIT_2026-12 §P2-11 (owner order 2026-12-28): the
            ten head-to-head FOOD comparisons were discoverable only from
            two links inside single food pages — the hub now lists them
            (the reciprocal links already exist on each food page). */}
        <section className="mt-12">
          <h2 className="text-xl font-semibold tracking-tight">
            Food vs Food — head-to-head comparisons
          </h2>
          <p className="mt-1.5 text-sm font-normal text-[var(--muted-foreground)]">
            Per-100g and per-serving tables with a verdict per goal (cutting, building, everyday use) — e.g. tuna vs chicken breast, dates vs banana, white rice vs brown rice.
          </p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {FOOD_COMPARISONS.map((c) => (
              <Link
                key={`food-${c.slug}`}
                href={`/foods/compare/${c.slug}`}
                className="marble-card group flex items-center justify-between gap-3 p-4 transition-transform duration-300 hover:-translate-y-0.5"
              >
                <span className="truncate text-sm font-medium text-[var(--text)] group-hover:underline">
                  {c.h1En}
                </span>
                <span className="chrome-text shrink-0 text-lg font-semibold" aria-hidden="true">
                  ›
                </span>
              </Link>
            ))}
          </div>
        </section>

        <p className="mt-8 text-center text-sm text-[var(--muted-foreground)]">
          النسخة العربية:{" "}
          <Link href="/ar/compare" className="underline hover:text-[var(--text)]">
            المقارنات بالعربية
          </Link>
        </p>
      </main>


      {/* Access-point fix (2026-09-14): shared marble footer — this
          public page now carries the same persistent link grid as the
          homepage (SiteFooter component). */}
      <SiteFooter />
    </div>
  );
}