import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { ShareButtons } from "@/components/ShareButtons";
import { resolveAuthor } from "@/lib/authors";
import {
  // The attribution statement is the ENGLISH legal string (the ledger's
  // §4 verbatim — the citation-format precedent: legal data, not AR
  // prose); the AR copy around it stays MSA-clean with glosses.
  DATA_CREDITS_ATTRIBUTION_EN as ATTRIBUTION,
  DATA_CREDITS_FAQ_AR,
  DATA_CREDITS_META as META,
  DATA_CREDITS_PATH as PATH_EN,
  DATA_CREDITS_PATH_AR as PATH,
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
 * /ar/data-credits — المرآيا العربية لصفحة «مصادر البيانات والإسناد»
 * (SITE-CONTENT-SYNC 2026-12-05 — تنفيذ البوابة المعتمدة D-4). نسخة فصحى
 * كاملة من ذات مصدر المحتوى الواحد (src/lib/data-credits-content.ts —
 * الوجه العام لسجل LICENSES-DATA.md): نص الإسناد الموحد وجدول المصادر
 * والتراخيص وملاحظة الحزمة المصرية/العربية CC0.
 *
 * المرآيا الإنجليزية: /data-credits (canonical EN). بطاقة og لبيت
 * الصفحة الرئيسية العربي (نمط العائلات المرجعية غير المفصلة).
 */

const OG_IMAGE = "/images/og/og-home-ar.png?v=4";
const URL = `https://alkemos.com${PATH}`;

export const revalidate = 86400; // توثيق تراخيص ثابت — نافذة يومية

export const metadata: Metadata = {
  // قالب العنوان العربي يضيف «— Alkemos» تلقائيًا (لا يُكرَّر هنا).
  title: META.titleAr,
  description: META.descriptionAr,
  alternates: {
    canonical: URL,
    languages: {
      en: `https://alkemos.com${PATH_EN}`,
      ar: URL,
      "x-default": `https://alkemos.com${PATH_EN}`,
    },
  },
  openGraph: {
    type: "article",
    url: URL,
    title: META.titleAr,
    description: META.descriptionAr,
    siteName: "Alkemos",
    locale: "ar_EG",
    images: [{ url: OG_IMAGE, width: 1200, height: 630, type: "image/png" }],
  },
  twitter: {
    card: "summary_large_image",
    title: META.titleAr,
    description: META.descriptionAr,
    images: [OG_IMAGE],
  },
};

export default function DataCreditsArPage() {
  const author = resolveAuthor(undefined);

  const articleSchema = getArticleSchema({
    title: META.titleAr,
    description: META.descriptionAr,
    slug: "ar/data-credits",
    image: OG_IMAGE,
    datePublished: PUBLISHED,
    dateModified: PUBLISHED,
    // GEO-AEO INLANGUAGE (2026-12-08): this page's own language.
    inLanguage: "ar",
    authorProfile: author,
    pageUrl: URL,
  });

  const breadcrumbSchema = getBreadcrumbSchema([
    { name: "الرئيسية", url: "/ar" },
    { name: "مصادر البيانات", url: PATH },
  ]);

  const faqSchema = getFAQSchema(DATA_CREDITS_FAQ_AR);

  // عقد Dataset — الوجه المقروء آليًا لطبقة الكتالوج المفتوح (الرخصة
  // معلنة: ODbL-1.0 كما بسجل البيانات §1).
  const datasetSchema = {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: "Alkemos Open Food Catalog",
    description: `كتالوج الأطعمة المفتوح (ODbL-1.0) خلف بحث Alkemos: 147,971 صفًا مجمّعة من USDA FoodData Central‏ (CC0) وHealth Canada CNF‏ (OGL-Canada 2.0) وOpen Food Facts‏ (ODbL) وحزم إقليمية منسّقة. المصادر والتراخيص موثقة في ${URL}.`,
    url: URL,
    creator: getOrganizationSchema("ar"),
    license: "https://opendatacommons.org/licenses/odbl/1-0/",
    isAccessibleForFree: true,
    inLanguage: ["ar", "en"],
    keywords: ["بيانات مفتوحة", "قاعدة أطعمة", "ODbL", "إسناد البيانات"],
  };

  return (
    <div dir="rtl" lang="ar" className="flex min-h-screen flex-col bg-[var(--bg)] text-[var(--text)]">
      <SiteHeader variant="landing" />

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(articleSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(datasetSchema) }} />

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6 md:py-20">
        <nav className="mb-8 flex items-center gap-2 text-sm text-[var(--muted-foreground)]" aria-label="مسار التنقل">
          <Link href="/ar" className="hover:opacity-70">الرئيسية</Link>
          <span>/</span>
          <span className="truncate text-[var(--text)]">مصادر البيانات</span>
        </nav>

        <header className="mb-10">
          <h1 className="text-3xl font-semibold leading-[1.15] tracking-tight md:text-5xl">
            {META.h1Ar}
          </h1>
          <p className="mt-2 text-xs text-[var(--muted-foreground)]">
            توثيق مرجعي · نُشر {PUBLISHED} · الكتالوج المفتوح: 147,971 صفًا · المكتبة المنسّقة: 8,162 صنفًا
          </p>
          <p className="mt-6 text-lg font-normal leading-relaxed text-[var(--muted-foreground)] md:text-xl">
            {META.introAr}
          </p>
          <div className="mt-6">
            <ShareButtons path={PATH} title={META.h1Ar} />
          </div>
        </header>

        <nav className="marble-card mb-12 p-6" aria-label="المحتويات">
          <p className="text-sm font-semibold tracking-tight">المحتويات</p>
          <ol className="mt-3 space-y-1.5 text-sm">
            {DATA_CREDITS_SECTIONS.map((s, i) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="text-[var(--muted-foreground)] underline underline-offset-4 hover:opacity-80">
                  {i + 1}. {s.headingAr}
                </a>
              </li>
            ))}
            <li>
              <a href="#source-table" className="text-[var(--muted-foreground)] underline underline-offset-4 hover:opacity-80">
                {DATA_CREDITS_SECTIONS.length + 1}. المصادر والتراخيص
              </a>
            </li>
            <li>
              <a href="#faq" className="text-[var(--muted-foreground)] underline underline-offset-4 hover:opacity-80">
                {DATA_CREDITS_SECTIONS.length + 2}. الأسئلة الشائعة
              </a>
            </li>
          </ol>
        </nav>

        {DATA_CREDITS_SECTIONS.map((section) => (
          <section key={section.id} id={section.id} className="mb-10 scroll-mt-24">
            <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">
              {section.headingAr}
            </h2>
            <div className="mt-4 space-y-4 text-base font-normal leading-relaxed text-[var(--muted-2)] md:text-lg">
              {section.paragraphsAr.map((p, j) => (
                <p key={j}>{p}</p>
              ))}
            </div>

            {/* نص الإسناد الموحد — كتلة قابلة للنسخ (سجل البيانات §4 حرفيًا) */}
            {section.id === "attribution" && (
              <div className="mt-6 rounded-2xl border border-[var(--edge)] bg-[var(--tint)] p-4" aria-label="نص الإسناد">
                <p className="text-xs font-medium text-[var(--muted-foreground)]">
                  نص الإسناد الرسمي (ODbL-1.0) — بالإنجليزية كما في سجل البيانات، قابل للنسخ
                </p>
                <p dir="ltr" className="mt-1.5 text-sm font-normal leading-relaxed text-[var(--text)] select-all">
                  {ATTRIBUTION}
                </p>
              </div>
            )}
          </section>
        ))}

        {/* جدول المصادر والتراخيص — §2/§2.1 من السجل معروضة للعموم */}
        <section id="source-table" className="mb-10 scroll-mt-24">
          <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">
            المصادر والتراخيص
          </h2>
          <div className="marble-card mt-4 overflow-x-auto p-0">
            <table className="w-full text-right text-sm">
              <thead>
                <tr className="border-b border-[var(--edge)] text-xs uppercase tracking-wider text-[var(--muted-foreground)]">
                  <th scope="col" className="px-4 py-3 font-medium">المصدر</th>
                  <th scope="col" className="px-4 py-3 font-medium">الرخصة</th>
                  <th scope="col" className="px-4 py-3 font-medium">كيف يستخدمه Alkemos</th>
                  <th scope="col" className="px-4 py-3 font-medium">الإسناد</th>
                </tr>
              </thead>
              <tbody>
                {DATA_CREDIT_SOURCES.map((src) => (
                  <tr key={src.nameEn} className="border-b border-[var(--edge)] last:border-0 align-top">
                    <td className="px-4 py-3 font-medium text-[var(--text)]">{src.nameAr}</td>
                    <td className="px-4 py-3 text-[var(--muted-2)]">{src.licenseAr}</td>
                    <td className="px-4 py-3 text-[var(--muted-2)]">{src.useAr}</td>
                    <td className="px-4 py-3 text-[var(--muted-2)]">{src.attributionAr}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-[var(--muted-foreground)]">
            لا يظهر OpenNutrition إلا في البنود المشغّلة به صراحة (صفر صفوف بالاستيراد الافتراضي).
          </p>
        </section>

        {/* الأسئلة الشائعة — نص ظاهر (قانون العائلة: بلا FAQPage JSON-LD) */}
        <section id="faq" className="mb-10 scroll-mt-24">
          <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">
            الأسئلة الشائعة
          </h2>
          <div className="mt-4 space-y-4">
            {DATA_CREDITS_FAQ_AR.map((faq) => (
              <div key={faq.q} className="marble-card p-5">
                <h3 className="text-base font-semibold tracking-tight">{faq.q}</h3>
                <p className="mt-2 text-sm font-normal leading-relaxed text-[var(--muted-2)]">
                  {faq.a}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* روابط متقاطعة — قانون الاكتشاف: الصفحة تربط الأسطح التي تصفها */}
        <section className="marble-card mb-10 p-6" aria-label="صفحات ذات صلة">
          <p className="text-sm font-semibold tracking-tight">صفحات ذات صلة</p>
          <ul className="mt-3 space-y-1.5 text-sm">
            <li>
              <Link href="/ar/foods/methodology" className="text-[var(--muted-foreground)] underline underline-offset-4 hover:opacity-80">
                منهجية قاعدة الأطعمة — مصادر المكتبة المنسّقة وأعرافها
              </Link>
            </li>
            <li>
              <Link href="/ar/foods" className="text-[var(--muted-foreground)] underline underline-offset-4 hover:opacity-80">
                قاعدة الأطعمة — تصفّح المكتبة المنسّقة
              </Link>
            </li>
            <li>
              <Link href="/ar/memberships" className="text-[var(--muted-foreground)] underline underline-offset-4 hover:opacity-80">
                العضويات — الحدود والمميزات لكل باقة
              </Link>
            </li>
          </ul>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
