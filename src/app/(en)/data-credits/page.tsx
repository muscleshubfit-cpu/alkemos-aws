import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { ShareButtons } from "@/components/ShareButtons";
import { resolveAuthor } from "@/lib/authors";
import {
  DATA_CREDITS_ATTRIBUTION_EN as ATTRIBUTION,
  DATA_CREDITS_FAQ_EN,
  DATA_CREDITS_META as META,
  DATA_CREDITS_PATH as PATH,
  DATA_CREDITS_PATH_AR as PATH_AR,
  DATA_CREDITS_PUBLISHED as PUBLISHED,
  DATA_CREDITS_SECTIONS,
  DATA_CREDIT_SOURCES,
} from "@/lib/data-credits-content";
import {
  getArticleSchema,
  getBreadcrumbSchema,
  getFAQSchema,
  getOrganizationSchema,
  jsonLd,
} from "@/lib/seo";

/**
 * /data-credits — the public data-attribution page (EN canonical).
 *
 * SITE-CONTENT-SYNC 2026-12-05, executing approved gate **D-4** (owner
 * order 2026-11-28 — 03 §2-2 بند 3: «اعتماد صفحة الإسناد العامة
 * للبيانات /data-credits»): one bilingual page crediting every open-data
 * source behind the unified food search — the ODbL attribution statement,
 * the per-source license table, the CC0 Egyptian/Arab pack note, and what
 * the layers mean for the numbers members log.
 *
 * RENDER SOURCES: every name/license/sentence renders from
 * src/lib/data-credits-content.ts — the public face of LICENSES-DATA.md
 * (the repo's data ledger — the internal authority). No license text is
 * restated here beyond what the ledger's §2/§2.1/§4 carry verbatim.
 *
 * Arabic mirror at /ar/data-credits (same content module, AR fields).
 */

const OG_IMAGE = "/images/og/og-home-en.png?v=4";
const URL = `https://alkemos.com${PATH}`;

export const revalidate = 86400; // static license documentation — daily window

export const metadata: Metadata = {
  title: META.titleEn,
  description: META.descriptionEn,
  alternates: {
    canonical: URL,
    languages: {
      en: URL,
      ar: `https://alkemos.com${PATH_AR}`,
      "x-default": URL,
    },
  },
  openGraph: {
    type: "article",
    url: URL,
    title: META.titleEn,
    description: META.descriptionEn,
    siteName: "Alkemos",
    locale: "en_US",
    images: [{ url: OG_IMAGE, width: 1200, height: 630, type: "image/png" }],
  },
  twitter: {
    card: "summary_large_image",
    title: META.titleEn,
    description: META.descriptionEn,
    images: [OG_IMAGE],
  },
};

export default function DataCreditsPage() {
  const author = resolveAuthor(undefined);

  const articleSchema = getArticleSchema({
    title: META.titleEn,
    description: META.descriptionEn,
    slug: "data-credits",
    image: OG_IMAGE,
    datePublished: PUBLISHED,
    dateModified: PUBLISHED,
    // GEO-AEO INLANGUAGE (2026-12-08): this page's own language.
    inLanguage: "en",
    authorProfile: author,
    pageUrl: URL,
  });

  const breadcrumbSchema = getBreadcrumbSchema([
    { name: "Home", url: "/" },
    { name: "Data Credits", url: PATH },
  ]);

  const faqSchema = getFAQSchema(DATA_CREDITS_FAQ_EN);

  // Dataset node — the machine-readable face of the OPEN catalog layer
  // (license claimed: ODbL-1.0, exactly LICENSES-DATA §1; unlike the
  // private-library Dataset node on /foods/methodology, this one carries
  // its license because the open catalog IS open).
  const datasetSchema = {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: "Alkemos Open Food Catalog",
    description: `The ODbL-1.0 open food catalog behind Alkemos search: 148,042 rows compiled from USDA FoodData Central (CC0), Health Canada CNF (OGL-Canada 2.0), Open Food Facts (ODbL), and curated regional packs. Sources and licenses documented at ${URL}.`,
    url: URL,
    creator: getOrganizationSchema("en"),
    license: "https://opendatacommons.org/licenses/odbl/1-0/",
    isAccessibleForFree: true,
    inLanguage: ["en", "ar"],
    keywords: ["open data", "food database", "ODbL", "data credits", "إسناد البيانات"],
  };

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg)] text-[var(--text)]">
      <SiteHeader variant="landing" />

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(articleSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(datasetSchema) }} />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6 md:py-20">
        <nav className="mb-8 flex items-center gap-2 text-sm text-[var(--muted-foreground)]" aria-label="Breadcrumb">
          <Link href="/" className="hover:opacity-70">Home</Link>
          <span>/</span>
          <span className="truncate text-[var(--text)]">Data Credits</span>
        </nav>

        <header className="mb-10">
          <h1 className="text-3xl font-semibold leading-[1.15] tracking-tight md:text-5xl">
            {META.h1En}
          </h1>
          <p className="mt-2 text-xs text-[var(--muted-foreground)]">
            Reference documentation · Published {PUBLISHED} · Open catalog: 148,042 rows · Library: 8,162 foods
          </p>
          <p className="mt-6 text-lg font-normal leading-relaxed text-[var(--muted-foreground)] md:text-xl">
            {META.introEn}
          </p>
          <div className="mt-6">
            <ShareButtons path={PATH} title={META.h1En} />
          </div>
        </header>

        <nav className="marble-card mb-12 p-6" aria-label="Contents">
          <p className="text-sm font-semibold tracking-tight">Contents</p>
          <ol className="mt-3 space-y-1.5 text-sm">
            {DATA_CREDITS_SECTIONS.map((s, i) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="text-[var(--muted-foreground)] underline underline-offset-4 hover:opacity-80">
                  {i + 1}. {s.headingEn}
                </a>
              </li>
            ))}
            <li>
              <a href="#source-table" className="text-[var(--muted-foreground)] underline underline-offset-4 hover:opacity-80">
                {DATA_CREDITS_SECTIONS.length + 1}. Sources &amp; licenses
              </a>
            </li>
            <li>
              <a href="#faq" className="text-[var(--muted-foreground)] underline underline-offset-4 hover:opacity-80">
                {DATA_CREDITS_SECTIONS.length + 2}. Frequently asked questions
              </a>
            </li>
          </ol>
        </nav>

        {DATA_CREDITS_SECTIONS.map((section) => (
          <section key={section.id} id={section.id} className="mb-10 scroll-mt-24">
            <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">
              {section.headingEn}
            </h2>
            <div className="mt-4 space-y-4 text-base font-normal leading-relaxed text-[var(--muted-2)] md:text-lg">
              {section.paragraphsEn.map((p, j) => (
                <p key={j}>{p}</p>
              ))}
            </div>

            {/* The attribution sentence — rendered as a distinct copyable
                block (the ODbL statement, LICENSES-DATA §4 verbatim). */}
            {section.id === "attribution" && (
              <div className="mt-6 rounded-2xl border border-[var(--edge)] bg-[var(--tint)] p-4" aria-label="Attribution statement">
                <p className="text-xs font-medium text-[var(--muted-foreground)]">
                  Copyable attribution (ODbL-1.0)
                </p>
                <p className="mt-1.5 text-sm font-normal leading-relaxed text-[var(--text)] select-all">
                  {ATTRIBUTION}
                </p>
              </div>
            )}
          </section>
        ))}

        {/* Sources & licenses table — the ledger's §2/§2.1 rendered public */}
        <section id="source-table" className="mb-10 scroll-mt-24">
          <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">
            Sources &amp; licenses
          </h2>
          <div className="marble-card mt-4 overflow-x-auto p-0">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--edge)] text-xs uppercase tracking-wider text-[var(--muted-foreground)]">
                  <th scope="col" className="px-4 py-3 font-medium">Source</th>
                  <th scope="col" className="px-4 py-3 font-medium">License</th>
                  <th scope="col" className="px-4 py-3 font-medium">How Alkemos uses it</th>
                  <th scope="col" className="px-4 py-3 font-medium">Attribution</th>
                </tr>
              </thead>
              <tbody>
                {DATA_CREDIT_SOURCES.map((src) => (
                  <tr key={src.nameEn} className="border-b border-[var(--edge)] last:border-0 align-top">
                    <td className="px-4 py-3 font-medium text-[var(--text)]">{src.nameEn}</td>
                    <td className="px-4 py-3 text-[var(--muted-2)]">{src.licenseEn}</td>
                    <td className="px-4 py-3 text-[var(--muted-2)]">{src.useEn}</td>
                    <td className="px-4 py-3 text-[var(--muted-2)]">{src.attributionEn}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-[var(--muted-foreground)]">
            OpenNutrition appears only in builds explicitly run with it (zero rows in the default import).
          </p>
        </section>

        {/* FAQ — plain text (the family law: no FAQPage JSON-LD for
            post-May-2026 Google; the schema above is the article's own). */}
        <section id="faq" className="mb-10 scroll-mt-24">
          <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">
            Frequently asked questions
          </h2>
          <div className="mt-4 space-y-4">
            {DATA_CREDITS_FAQ_EN.map((faq) => (
              <div key={faq.q} className="marble-card p-5">
                <h3 className="text-base font-semibold tracking-tight">{faq.q}</h3>
                <p className="mt-2 text-sm font-normal leading-relaxed text-[var(--muted-2)]">
                  {faq.a}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Cross-links — the discovery law: the page links the surfaces it
            describes, and they link back (footer + methodology + llms). */}
        <section className="marble-card mb-10 p-6" aria-label="Related pages">
          <p className="text-sm font-semibold tracking-tight">Related pages</p>
          <ul className="mt-3 space-y-1.5 text-sm">
            <li>
              <Link href="/foods/methodology" className="text-[var(--muted-foreground)] underline underline-offset-4 hover:opacity-80">
                Food database methodology — the curated library's own sources and conventions
              </Link>
            </li>
            <li>
              <Link href="/foods" className="text-[var(--muted-foreground)] underline underline-offset-4 hover:opacity-80">
                Food database — browse the curated library
              </Link>
            </li>
            <li>
              <Link href="/memberships" className="text-[var(--muted-foreground)] underline underline-offset-4 hover:opacity-80">
                Memberships — tier limits and features
              </Link>
            </li>
          </ul>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
