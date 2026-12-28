import type { Metadata } from "next";
// SEO-GEO-PHASE2 (P1-6): AR mirror of the §12.19 schema layer.
import { ToolSchemaScripts } from "@/components/ToolSchemaScripts";

/**
 * SEO-META-WP (2026-12-17): AR metadata for /ar/workout-planner — the
 * Arabic mirror of the EN layout created in the same frame. Before this
 * layout the AR twin inherited the AR root metadata: <title> identical
 * to the /ar homepage's, NO canonical, and NO og:url at all.
 *
 * Title carries NO brand suffix — the /ar layout template appends
 * exactly one "— Alkemos" (the AR meal-planner twin pattern).
 */
export const metadata: Metadata = {
  title: "مخطط التمارين — ابنِ خطة تمرين مخصصة مجانًا",
  description:
    // The ≤160 SERP-truncation law (SEO-P2-10): 139 chars — the twin
    // shape of the AR meal-planner description (proof number + CTA kept).
    "ابنِ خطة تمارين مخصصة في دقائق: ابحث في 868+ تمرينًا، وحدد المجموعات والتكرارات لكل يوم، واحفظ خططك — مجانًا، والتصدير مع الباقات المدفوعة.",
  keywords: [
    "مخطط التمارين",
    "خطة تمرين مخصصة",
    "إنشاء برنامج تمرين",
    "جدول تمارين",
    "منشئ خطة تمرين",
    "خطة تمرين مجانية",
  ],
  alternates: {
    canonical: "https://alkemos.com/ar/workout-planner",
    languages: {
      en: "https://alkemos.com/workout-planner",
      ar: "https://alkemos.com/ar/workout-planner",
      "x-default": "https://alkemos.com/workout-planner",
    },
  },
  openGraph: {
    title: "مخطط التمارين | Alkemos",
    description: "ابنِ خطة تمرينك من 868+ تمرينًا وحدد المجموعات والتكرارات — مجانًا.",
    type: "website",
    locale: "ar_EG",
    url: "https://alkemos.com/ar/workout-planner",
    // Phase 216 (P2-1 precedent): the AR tools family card is pinned
    // explicitly instead of relying on inheritance.
    images: [
      {
        url: "/images/og/og-home-ar.png?v=4",
        width: 1200,
        height: 630,
        alt: "مخطط التمارين — Alkemos",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    images: ["/images/og/og-home-ar.png?v=4"],
  },
};

export default function ArWorkoutPlannerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <ToolSchemaScripts tool="workout-planner" lang="ar" />
      {children}
    </>
  );
}
