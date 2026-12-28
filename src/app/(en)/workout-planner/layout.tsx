import type { Metadata } from "next";
// SEO-GEO-PHASE2 (P1-6): the workout planner joins the §12.19 schema
// layer — WebApplication + Offer($0) + BreadcrumbList + HowTo, own
// language on each side of the hreflang pair.
import { ToolSchemaScripts } from "@/components/ToolSchemaScripts";

/**
 * /workout-planner — SEO layout (server component under a client page).
 *
 * SEO-META-WP (2026-12-17, owner order via chat): this page shipped in
 * the RESOURCES-UNIFY-INPLACE-USE expansion (2026-12-11) as the
 * /meal-planner TWIN for the training domain, but WITHOUT a metadata
 * layout — and a client page exports no metadata, so the route
 * INHERITED the root metadata: <title> identical to the homepage's,
 * NO canonical, and og:url = https://alkemos.com. sitemap-commercial
 * already advertises the EN+AR pair, so the page told crawlers it was a
 * duplicate of "/" while being announced at its own URL. Same defect
 * class and same fix as the meal-planner precedent (FULL-SITE AUDIT
 * FIX 2026-08-30): a server layout owns the metadata.
 *
 * EN CANONICAL of the twin pair (the meal-planner hreflang pattern):
 *   EN canonical: /workout-planner      ← this layout (EN-first metadata)
 *   AR mirror:    /ar/workout-planner    (Arabic-first metadata)
 *   The pair (en/ar/x-default) is declared on BOTH sides.
 *
 * No ToolSchemaScripts: "workout-planner" is not a tool-schema.ts
 * entry (adding one would be a separate feature decision, not part
 * of this metadata fix). [SUPERSEDED 2026-12-28, SEO-GEO-PHASE2: it
 * now IS a tool-schema.ts entry with the full layered schema — see
 * the ToolSchemaScripts render below.]
 */
export const metadata: Metadata = {
  title: "Workout Planner — Build Custom Workout Plans Free | Alkemos",
  description:
    // The ≤160 SERP-truncation law (SEO-P2-10): 140 chars — the twin
    // shape of the meal-planner description (proof number + CTA kept).
    "Create a workout plan in minutes: search 868+ exercises, set sets and reps per day, and save plans — free to try, JSON export on paid tiers.",
  keywords: [
    "workout planner",
    "custom workout plan",
    "workout plan creator",
    "exercise plan builder",
    "free workout planner",
    "workout routine builder",
  ],
  alternates: {
    // ORGANIC-GROWTH-P1-F: absolute canonical — the in-scope site
    // convention (pinned by tracker-titles-canonical-p1f.test.ts).
    canonical: "https://alkemos.com/workout-planner",
    // Reciprocal pair with the AR mirror (the meal-planner pattern).
    languages: {
      en: "https://alkemos.com/workout-planner",
      ar: "https://alkemos.com/ar/workout-planner",
      "x-default": "https://alkemos.com/workout-planner",
    },
  },
  openGraph: {
    title: "Workout Planner | Alkemos",
    description:
      "Build a personalized workout plan from 868+ exercises — free to try.",
    type: "website",
    url: "https://alkemos.com/workout-planner",
    // og:locale symmetry (P3-10): this EN block replaces the root's, so
    // it states its own locale.
    locale: "en_US",
    // Phase 216 (P2-1 precedent): the tools family card is pinned
    // explicitly instead of relying on inheritance.
    images: [
      {
        url: "/images/og/og-home-en.png?v=4",
        width: 1200,
        height: 630,
        alt: "Workout Planner — Alkemos",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    images: ["/images/og/og-home-en.png?v=4"],
  },
};

export default function WorkoutPlannerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <ToolSchemaScripts tool="workout-planner" lang="en" />
      {children}
    </>
  );
}
