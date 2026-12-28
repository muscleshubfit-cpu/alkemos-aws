import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { ShareButtons } from "@/components/ShareButtons";
import { AUTHORS } from "@/lib/authors";
import { getBreadcrumbSchema, getItemListSchema, jsonLd } from "@/lib/seo";
import { applySiteTokens } from "@/lib/site-content/core";

/**
 * /authors — Author index (EN).
 *
 * SEO/GEO audit fix (2026-09-28): the author PROFILE pages' visible
 * breadcrumb and BreadcrumbList JSON-LD pointed at /authors, which did
 * not exist (404) — a broken internal link on the exact entity pages
 * (@id anchors for every Article.author / Organization.founder Person).
 * This data-driven index gives that breadcrumb a real target and gives
 * crawlers/AI engines a hub that lists every human behind the content.
 *
 * Data source: src/lib/authors.ts (AUTHORS registry) — new authors
 * appear here automatically.
 *
 * SEO-GEO-FINAL-CLOSURE-3 (owner order 2026-12-28 — «معالجة صفحة /authors»):
 * the page was a 406-word card list whose intro promised «the standards
 * they review against» and listed none, and whose meta/intro claimed
 * «certified … professionals who write and review every page» — a claim
 * the institutional identity cannot carry (the team holds no personal
 * credentials; the owner's 2026-12-28 identity order made Alkemos Team
 * the unified author/reviewer). The copy now follows the honest About
 * wording (static-pages.ts) and the byline strings readers actually see
 * on articles (BlogArticlePage), and every standard below is a law that
 * is enforced in code (blog-editorial-law.ts · blog-quality-gates.ts ·
 * blog-link-verify.ts · blog-msa.ts). Library sizes ride the SAME live
 * token source as the About page — never a typed count.
 */

export const metadata: Metadata = {
  title: "Authors & Reviewers | Alkemos",
  description:
    // SEO-GEO-FINAL-CLOSURE-3: the old «certified … professionals who
    // write and review every page» claim is not defensible under the
    // institutional identity (P1-7 honest-review law) — 144 chars, still
    // inside the ≤160 SERP-truncation law (seo-meta-description-length).
    "Who writes and reviews Alkemos content: the Alkemos Team and founder Ahmed Zake, how articles are reviewed, and how to report an error.",
  alternates: {
    canonical: "/authors",
    languages: {
      en: "https://alkemos.com/authors",
      ar: "https://alkemos.com/ar/authors",
      "x-default": "https://alkemos.com/authors",
    },
  },
  openGraph: {
    title: "Authors & Reviewers | Alkemos",
    description:
      "The Alkemos Team and founder Ahmed Zake: who produces and reviews the content, what the review status on an article means, and the standards it is held to.",
    url: "https://alkemos.com/authors",
    type: "website",
    siteName: "Alkemos",
    locale: "en_US",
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

export default function AuthorsIndexPage() {
  const breadcrumbSchema = getBreadcrumbSchema([
    { name: "Home", url: "/" },
    { name: "Authors", url: "/authors" },
  ]);
  // SEO-GEO-FINAL-CLOSURE-3: the hub declares its members as an ItemList
  // (the closure-2 index-page pattern — /recipes) so the two profile
  // @ids (Article.author / reviewedBy targets) are reachable from the
  // hub by machines as well as by the visible cards.
  const profilesSchema = getItemListSchema({
    name: "Authors & Reviewers — Alkemos",
    description:
      "The Alkemos Team and founder Ahmed Zake: who produces and reviews the content published on Alkemos.",
    items: AUTHORS.map((author) => ({
      name: author.nameEn,
      url: `/authors/${author.slug}`,
    })),
  });

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg)] text-[var(--text)]">
      <SiteHeader variant="landing" />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(profilesSchema) }}
      />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-16 sm:px-6 md:py-24">
        <nav
          className="mb-8 flex items-center gap-2 text-sm text-[var(--muted-foreground)]"
          aria-label="Breadcrumb"
        >
          <Link href="/" className="hover:opacity-70">Home</Link>
          <span>/</span>
          <span className="text-[var(--text)]">Authors</span>
        </nav>

        <h1 className="text-3xl font-semibold tracking-tight md:text-5xl">
          Authors &amp; Reviewers
        </h1>
        <p className="mt-4 max-w-2xl text-base font-normal leading-relaxed text-[var(--muted-2)] md:text-lg">
          {/* SEO-GEO-FINAL-CLOSURE-3: the old «reviewed and curated by real
              professionals» / «certified professionals» wording over-claimed
              for the institutional identity (the team carries no personal
              credentials — authors.ts) — the honest two-identity statement
              replaces it (About wording, owner order 2026-12-28). */}
          Two names appear on Alkemos content. The Alkemos Team produces and
          maintains the exercise library, the food database, the recipes, and
          the blog. Ahmed Zake, the founder, sets the editorial standards the
          team works to and oversees what gets published.
        </p>

        <div className="mt-6">
          <ShareButtons path="/authors" title="Authors & Reviewers — Alkemos" />
        </div>

        <ul className="mt-12 space-y-6">
          {AUTHORS.map((author) => (
            <li key={author.slug}>
              <Link
                href={`/authors/${author.slug}`}
                className="marble-card flex flex-col gap-6 p-6 transition-opacity hover:opacity-90 sm:flex-row sm:items-center"
              >
                {author.avatarUrl && (
                  <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-full border border-[var(--edge)] bg-[var(--tint)]">
                    <Image
                      src={author.avatarUrl}
                      alt={author.nameEn}
                      fill
                      sizes="80px"
                      className="object-cover"
                    />
                  </div>
                )}
                <div className="flex-1">
                  <h2 className="text-xl font-semibold tracking-tight">
                    {author.nameEn}
                  </h2>
                  <p className="mt-1 text-sm font-normal text-[var(--muted-2)]">
                    {author.jobTitleEn}
                  </p>
                  <p className="mt-3 line-clamp-3 text-sm font-normal leading-relaxed text-[var(--muted-foreground)]">
                    {author.bioEn}
                  </p>
                  <p className="mt-3 text-sm font-medium text-[var(--text)]">
                    View profile →
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>

        {/* SEO-GEO-FINAL-CLOSURE-3: the sections the intro used to promise
            («the standards they review against») — every sentence below is
            traceable to a repo single source (comment per section). */}
        <section className="mt-16">
          <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">
            How content is produced and reviewed
          </h2>
          {/* static-pages.ts (About) — the honest process wording. */}
          <p className="mt-4 text-base font-normal leading-relaxed text-[var(--muted-2)]">
            The reference libraries, meaning the exercise library of{" "}
            {applySiteTokens("{exercises}")} movements with step-by-step
            instructions, the food database, and the recipes, are curated by
            the team and re-verified periodically. Food values come from
            documented sources: the{" "}
            <Link
              href="/foods/methodology"
              className="underline decoration-[var(--edge)] underline-offset-4 hover:text-[var(--text)]"
            >
              methodology page
            </Link>{" "}
            lists them, explains the conventions behind each per-100-gram
            figure, and shows how to cite the data.
          </p>
          <p className="mt-4 text-base font-normal leading-relaxed text-[var(--muted-2)]">
            Blog articles are drafted with AI assistance, checked by automated
            quality checks, and published immediately. A human review follows
            publication, and articles are reviewed and corrected on an ongoing
            basis. Each article displays its own review status and dates on its
            page, so you can see whether a review has been recorded before you
            read further.
          </p>
        </section>

        <section className="mt-12">
          <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">
            What the byline on an article means
          </h2>
          {/* BlogArticlePage.tsx — the exact byline strings + the 0097 law
              (last_reviewed_at is written by a real review record only). */}
          <p className="mt-4 text-base font-normal leading-relaxed text-[var(--muted-2)]">
            The byline names the Alkemos Editorial Team and states the review
            status in one line:
          </p>
          <ul className="mt-4 space-y-3 text-base font-normal leading-relaxed text-[var(--muted-2)]">
            <li className="flex items-start gap-3">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--muted-2)]" />
              <span>
                <strong className="font-medium text-[var(--text)]">Reviewed</strong>{" "}
                means a human review has been recorded, and its date appears
                under &quot;Last reviewed&quot;.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--muted-2)]" />
              <span>
                <strong className="font-medium text-[var(--text)]">
                  AI-generated · medical review pending
                </strong>{" "}
                means the article is live and its review has not been recorded
                yet.
              </span>
            </li>
          </ul>
          <p className="mt-4 text-base font-normal leading-relaxed text-[var(--muted-2)]">
            The &quot;Last reviewed&quot; date appears only after a review has
            actually taken place. It is never filled in automatically.
          </p>
        </section>

        <section className="mt-12">
          <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">
            The standards content is held to
          </h2>
          {/* blog-editorial-law.ts (ANSWER-FIRST · FACT GUARD · authority
              domains · word target · FAQ range · MSA) + blog-link-verify.ts
              (every external link is HEAD-verified before publish). */}
          <ul className="mt-4 space-y-3 text-base font-normal leading-relaxed text-[var(--muted-2)]">
            <li className="flex items-start gap-3">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--muted-2)]" />
              <span>
                <strong className="font-medium text-[var(--text)]">The answer comes first.</strong>{" "}
                The opening paragraphs answer the question in the title
                directly, with numbers, before any background.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--muted-2)]" />
              <span>
                <strong className="font-medium text-[var(--text)]">Claims carry a source.</strong>{" "}
                Health and training claims link to recognized bodies such as
                the World Health Organization, the US Centers for Disease
                Control and Prevention, the National Institutes of Health, the
                Mayo Clinic, the American College of Sports Medicine, the
                International Society of Sports Nutrition, and the National
                Strength and Conditioning Association.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--muted-2)]" />
              <span>
                <strong className="font-medium text-[var(--text)]">Evidence is never invented.</strong>{" "}
                Studies, statistics, quotations, and client stories are not
                fabricated, and every external link is checked before an
                article is published.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--muted-2)]" />
              <span>
                <strong className="font-medium text-[var(--text)]">Length follows the subject.</strong>{" "}
                Articles aim for 1,500 to 2,500 words and earn them with worked
                examples, specific numbers, and tables where they help.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--muted-2)]" />
              <span>
                <strong className="font-medium text-[var(--text)]">Arabic is Modern Standard Arabic.</strong>{" "}
                English appears only as a brand name or a short gloss in
                parentheses.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--muted-2)]" />
              <span>
                <strong className="font-medium text-[var(--text)]">Each article answers its own questions.</strong>{" "}
                Four to seven questions about the article&apos;s specific topic
                are answered on the page.
              </span>
            </li>
          </ul>
        </section>

        <section className="mt-12">
          <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">
            Found an error?
          </h2>
          {/* ContactView.tsx — the «Content corrections & topic ideas» block
              (page link + exact sentence → sourced corrections ship as a
              visible update on the page itself). */}
          <p className="mt-4 text-base font-normal leading-relaxed text-[var(--muted-2)]">
            Send the page link and the exact sentence to contact@alkemos.com
            or through the{" "}
            <Link
              href="/contact"
              className="underline decoration-[var(--edge)] underline-offset-4 hover:text-[var(--text)]"
            >
              contact page
            </Link>
            . Corrections supported by a source are published as a visible
            update on the page itself.
          </p>
          <p className="mt-4 text-base font-normal leading-relaxed text-[var(--muted-2)]">
            More about the platform and its founder is on the{" "}
            <Link
              href="/about"
              className="underline decoration-[var(--edge)] underline-offset-4 hover:text-[var(--text)]"
            >
              About page
            </Link>
            .
          </p>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
