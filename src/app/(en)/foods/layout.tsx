import type { Metadata } from "next";
import { Resources } from "@/components/hub-head-resources";

/**
 * M30 fix: English-first metadata for /foods and /foods/[slug].
 * Arabic mirrors (/ar/foods) have their own layout with Arabic metadata.
 */
export const metadata: Metadata = {
  // SEO_GEO_AUDIT_2026-12 §P3-16: 23 rendered chars was under the audit's
  // 25-char floor — added the key descriptor (nutrition facts per 100g).
    title: "Food Database — Nutrition Facts per 100g | Alkemos",
  // SEO-DESC-BUDGET (2026-12-08 GEO/AEO audit; refreshed by
  // FOODS-LIBRARY-VISIBILITY 2026-12-10 — the three libraries each get
  // their count inside the ~155-char window: 8,162 curated · 303
  // Egyptian & Arabic · 148,042 catalog · per-100g · EN/AR · gram math).
  description:
    "Food database: 8,162 curated foods, 303 Egyptian & Arabic foods, plus a 148,042-record open catalog — per-100g macros, Arabic/English search, gram math.",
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
    // SEO_GEO_AUDIT_2026-12 §P3-16: 23 rendered chars was under the audit's
  // 25-char floor — added the key descriptor (nutrition facts per 100g).
    title: "Food Database — Nutrition Facts per 100g | Alkemos",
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
