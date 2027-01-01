import type { Metadata } from "next";
import { Resources } from "@/components/hub-head-resources";

/**
 * RECIPES SECTION LAYOUT (EN) — HEALTHY-RECIPES-PLATFORM plan §9.1.
 *
 * The foods-layout precedent: English-first metadata for the /recipes
 * tree; the AR mirror (src/app/(ar)/ar/recipes/layout.tsx) carries its
 * own Arabic metadata. One index URL pair, canonical + full hreflang
 * (en · ar · x-default→EN — the recipes hreflang is complete by
 * construction: pairs publish atomically).
 */
export const metadata: Metadata = {
  title: "Healthy Recipes | Alkemos",
  // SEO-DESC-BUDGET (2026-12-08 GEO/AEO audit): trimmed 202 → 156
  // chars — every filter axis preserved; the daily-cadence claim was
  // removed 2027-01-01 (approved publishing policy 2026-12-28 is biweekly).
  description:
    "Healthy recipes with gram-weighted ingredients and per-serving nutrition — filter by cuisine, diet, goal, meal, calories, or protein.",
  keywords: [
    "healthy recipes",
    "high protein recipes",
    "calorie recipes",
    "meal prep recipes",
    "arabic healthy recipes",
    "egyptian healthy recipes",
    "keto recipes",
  ],
  alternates: {
    canonical: "https://alkemos.com/recipes",
    languages: {
      en: "https://alkemos.com/recipes",
      ar: "https://alkemos.com/ar/recipes",
      "x-default": "https://alkemos.com/recipes",
    },
  },
  openGraph: {
    title: "Healthy Recipes | Alkemos",
    description:
      "Healthy recipes with gram-weighed ingredients and clear per-serving nutrition from trusted references — matched to your training and nutrition goals.",
    type: "website",
    locale: "en_US",
    url: "https://alkemos.com/recipes",
    images: [
      {
        url: "/images/og/og-home-en.png?v=4",
        width: 1200,
        height: 630,
        alt: "Alkemos Healthy Recipes",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    images: ["/images/og/og-home-en.png?v=4"],
  },
};

export default function RecipesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <Resources banner="foods">{children}</Resources>;
}
