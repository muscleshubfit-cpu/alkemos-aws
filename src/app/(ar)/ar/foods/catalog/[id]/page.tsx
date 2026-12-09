import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { buildEgyptPack } from "@/lib/egypt-food-pack";
import { buildEgyptPackBatch2 } from "@/lib/egypt-food-pack-b2";
import { getCatalogFoodPageData } from "@/lib/catalog-food-detail";
import { CATALOG_SOURCE_GROUPS } from "@/lib/foods-shared";
import { getBreadcrumbSchema, getReviewedWebPageSchema, jsonLd } from "@/lib/seo";
import CatalogFoodDetailClient from "@/components/foods/CatalogFoodDetailClient";

/**
 * /ar/foods/catalog/[id] — the Arabic mirror of the catalog detail page
 * (FOODS-LIBRARY-COMPLETION 2026-12-09). Same resolution law, same design,
 * full Arabic chrome. The Egypt/Arab pack family carries a real Arabic
 * name on every row, so its AR mirrors are fully bilingual and INDEXABLE;
 * every other catalog row (Latin-only sources — the arabicless law) renders
 * complete metadata but noindex,follow.
 */
export const revalidate = 86400; // 24 hours — reference data, batch-updated
export const dynamicParams = true;

export async function generateStaticParams() {
  // The Egypt/Arab pack family — bilingual, prerendered from the cores.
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
      title: "الطعام غير موجود — Alkemos",
      robots: { index: false, follow: false },
    };
  }

  const indexable = food.isEgyptPack;
  const group = CATALOG_SOURCE_GROUPS.find((g) => g.id === food.sourceGroupId);
  const url = `https://alkemos.com/ar/foods/catalog/${encodeURIComponent(food.id)}`;
  const arName = food.arabicName ?? food.name;
  const fiberNote = food.fiber != null ? ` و${food.fiber} جم ألياف` : "";
  const title = `${arName} — القيم الغذائية لكل 100 جم | Alkemos`;
  const description = `القيم الغذائية لـ${arName} لكل 100 جم: ${food.per100g.calories} سعرة و${food.per100g.protein} جم بروتين و${food.per100g.carbs} جم كربوهيدرات و${food.per100g.fat} جم دهون${fiberNote}. المصدر: ${group?.ar ?? "كتالوج Alkemos"}. حاسبة مجانية حسب الوزن.`;

  return {
    title,
    description,
    ...(indexable
      ? {
          alternates: {
            canonical: url,
            languages: {
              ar: url,
              en: `https://alkemos.com/foods/catalog/${encodeURIComponent(food.id)}`,
              "x-default": `https://alkemos.com/foods/catalog/${encodeURIComponent(food.id)}`,
            },
          },
        }
      : {
          alternates: { canonical: url },
          robots: { index: false, follow: true },
        }),
    openGraph: {
      type: "article",
      url,
      title,
      description,
      siteName: "Alkemos",
      locale: "ar_EG",
      images: [
        {
          url: "/images/og/og-home-ar.png?v=4",
          width: 1200,
          height: 630,
          alt: "قاعدة أطعمة وتغذية Alkemos",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/images/og/og-home-ar.png?v=4"],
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

  const url = `https://alkemos.com/ar/foods/catalog/${encodeURIComponent(food.id)}`;

  const breadcrumbSchema = getBreadcrumbSchema([
    { name: "الرئيسية", url: "/ar" },
    { name: "الأطعمة", url: "/ar/foods" },
    { name: "الكتالوج المفتوح", url: "/ar/foods?tab=catalog" },
    {
      name: food.arabicName ?? food.name,
      url: `/ar/foods/catalog/${encodeURIComponent(food.id)}`,
    },
  ]);

  const reviewSchema = getReviewedWebPageSchema({
    url,
    name: `${food.arabicName ?? food.name} — القيم الغذائية (لكل 100 جم)`,
    inLanguage: "ar",
  });

  const nutritionSchema = {
    "@context": "https://schema.org",
    "@type": "NutritionInformation",
    name: `${food.arabicName ?? food.name} — القيم الغذائية (لكل 100 جم)`,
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
      <CatalogFoodDetailClient lang="ar" base="/ar" food={food} />
    </>
  );
}
