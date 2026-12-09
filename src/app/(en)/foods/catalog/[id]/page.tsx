import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { buildEgyptPack } from "@/lib/egypt-food-pack";
import { buildEgyptPackBatch2 } from "@/lib/egypt-food-pack-b2";
import {
  EGYPT_PACK_SOURCE,
  getCatalogFoodPageData,
} from "@/lib/catalog-food-detail";
import { CATALOG_SOURCE_GROUPS } from "@/lib/foods-shared";
import { getBreadcrumbSchema, getReviewedWebPageSchema, jsonLd } from "@/lib/seo";
import CatalogFoodDetailClient from "@/components/foods/CatalogFoodDetailClient";

/**
 * /foods/catalog/[id] — FOODS-LIBRARY-COMPLETION (2026-12-09): the OPEN
 * CATALOG's detail page. Until now the catalog tab was list-only — 148k
 * browsable rows had no page of their own. This route gives every catalog
 * row a PUBLIC detail page: bilingual names, per-100g values (fiber
 * included wherever documented), the per-gram calculator, the record's
 * source + accuracy tier, micronutrients/barcode when present, and — for
 * the Egypt/Arab pack's composed dishes — the authored recipe itself.
 *
 * Resolution (src/lib/catalog-food-detail.ts): the eg: family renders from
 * the repo's own pack cores offline (canary-pinned == the landed rows);
 * every other id reads through the public anon lens on demand.
 *
 * SEO law (the honest thin-tail policy): the bilingual tier-1 Egypt/Arab
 * family (303 rows) is INDEXABLE with full metadata + hreflang pair; every
 * other catalog row renders complete metadata but noindex,follow (the
 * arabicless-mirror precedent — 148k thin pages must not flood the index).
 * The eg: family is PRERENDERED (generateStaticParams — no build-time
 * network); all other ids stay on-demand with a 24h ISR window.
 */
export const revalidate = 86400; // 24 hours — reference data, batch-updated
export const dynamicParams = true;

export async function generateStaticParams() {
  // The Egypt/Arab pack family — the flagship bilingual 303 rows, resolved
  // from the repo's own cores (zero build-time network).
  return [...buildEgyptPack(), ...buildEgyptPackBatch2()].map((r) => ({
    id: r.id,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const food = await getCatalogFoodPageData(id);

  if (!food) {
    return {
      title: "Food Not Found — Alkemos",
      robots: { index: false, follow: false },
    };
  }

  const indexable = food.isEgyptPack;
  const group = CATALOG_SOURCE_GROUPS.find((g) => g.id === food.sourceGroupId);
  const url = `https://alkemos.com/foods/catalog/${encodeURIComponent(food.id)}`;
  const fiberNote = food.fiber != null ? `, ${food.fiber}g fiber` : "";
  const title = `${food.name} — Nutrition per 100g | Alkemos`;
  const description = `${food.name} nutrition per 100g: ${food.per100g.calories} kcal, ${food.per100g.protein}g protein, ${food.per100g.carbs}g carbs, ${food.per100g.fat}g fat${fiberNote}. Source: ${group?.en ?? "Alkemos catalog"}. Free per-gram calculator.`;

  return {
    title,
    description,
    ...(indexable
      ? {
          alternates: {
            canonical: url,
            languages: {
              en: url,
              ar: `https://alkemos.com/ar/foods/catalog/${encodeURIComponent(food.id)}`,
              "x-default": url,
            },
          },
        }
      : {
          // honest thin-tail policy: rendered + described, never advertised
          alternates: { canonical: url },
          robots: { index: false, follow: true },
        }),
    openGraph: {
      type: "article",
      url,
      title,
      description,
      siteName: "Alkemos",
      locale: "en_US",
      images: [
        {
          url: "/images/og/og-home-en.png?v=4",
          width: 1200,
          height: 630,
          alt: "Alkemos Food & Nutrition Database",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/images/og/og-home-en.png?v=4"],
    },
  };
}

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const food = await getCatalogFoodPageData(id);
  if (!food) notFound();

  const url = `https://alkemos.com/foods/catalog/${encodeURIComponent(food.id)}`;

  const breadcrumbSchema = getBreadcrumbSchema([
    { name: "Home", url: "/" },
    { name: "Foods", url: "/foods" },
    { name: "Open catalog", url: "/foods?tab=catalog" },
    { name: food.name, url: `/foods/catalog/${encodeURIComponent(food.id)}` },
  ]);

  const reviewSchema = getReviewedWebPageSchema({
    url,
    name: `${food.name} — Nutrition Facts (per 100 g)`,
    inLanguage: "en",
  });

  const nutritionSchema = {
    "@context": "https://schema.org",
    "@type": "NutritionInformation",
    name: `${food.name} — Nutrition Facts (per 100 g)`,
    servingSize: "100 g",
    calories: `${food.per100g.calories} kcal`,
    proteinContent: `${food.per100g.protein} g`,
    carbohydrateContent: `${food.per100g.carbs} g`,
    fatContent: `${food.per100g.fat} g`,
    ...(food.fiber != null ? { fiberContent: `${food.fiber} g` } : {}),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(nutritionSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(reviewSchema) }}
      />
      <CatalogFoodDetailClient lang="en" base="" food={food} />
    </>
  );
}
