import type { Metadata } from "next";
import { Resources } from "@/components/hub-head-resources";

/**
 * M30 fix: English-first metadata for /foods and /foods/[slug].
 * Arabic mirrors (/ar/foods) have their own layout with Arabic metadata.
 */
export const metadata: Metadata = {
  title: "Food Database | Alkemos",
  description:
    "Complete food database with calories and macros per 100g: a curated 8,162-food library plus an open catalog of 147,971 food records. Search foods in English or Arabic, filter by protein/carbs/fat, and calculate the grams you need for your goals.",
  keywords: [
    "food database",
    "calories",
    "macros",
    "nutrition facts",
    "protein foods",
    "food calories",
    "macro calculator",
  ],
  alternates: {
    canonical: "https://alkemos.com/foods",
    // Homepage AR mirror follow-up (2026-08-30): declare the Arabic mirror
    // (src/app/ar/foods/page.tsx declares the reciprocal pair).
    languages: {
      en: "https://alkemos.com/foods",
      ar: "https://alkemos.com/ar/foods",
      "x-default": "https://alkemos.com/foods",
    },
  },
  openGraph: {
    title: "Food Database | Alkemos",
    description: "Complete food database with calories and macros. Search, filter, and calculate grams.",
    type: "website",
    locale: "en_US",
    url: "https://alkemos.com/foods",
    // §12.53 item 4 (2026-09-15): og:image for the EN list surface —
    // same family card the food DETAIL pages already use (Phase 187).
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
    images: ["/images/og/og-home-en.png?v=4"],
  },
};

export default function FoodsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Resources banner="foods">{children}</Resources>
  );
}
