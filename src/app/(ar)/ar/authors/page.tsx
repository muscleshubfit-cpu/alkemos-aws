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
 * /ar/authors — Arabic mirror of /authors (author index).
 *
 * SEO/GEO audit fix (2026-09-28): mirrors the EN index — the author
 * profile pages' breadcrumb («الكُتّاب») needed a real hub instead of a
 * self-link/404, and the hreflang pair needs both sides to exist.
 * Data-driven from src/lib/authors.ts (AUTHORS registry).
 *
 * SEO-GEO-FINAL-CLOSURE-3 (أمر المالك 2026-12-28 — «معالجة صفحة /authors»):
 * مرآة عربية للنسخة الإنجليزية بأربع فقرات جديدة (الإنتاج والمراجعة ·
 * معنى التوقيع · المعايير · التصحيح) — كل جملة لها مصدر واحد في المستودع
 * (static-pages.ts لصياغة «من نحن» · BlogArticlePage لنصوص التوقيع ·
 * blog-editorial-law.ts للمعايير). العربية فصحى بلا لاتيني (قانون 176) —
 * حتى عنوان البريد لم يُكتب هنا وعُوّض برابط صفحة التواصل.
 */

const SITE_URL = "https://alkemos.com";

export const metadata: Metadata = {
  // The /ar layout template appends «— Alkemos» exactly once.
  title: "الكُتّاب والمراجعون",
  description:
    // SEO-GEO-FINAL-CLOSURE-3: صيغة «مدربون وأخصائيو تغذية معتمدون يكتبون
    // ويراجعون كل صفحة» ادعاء لا تحمله الهوية المؤسسية (الفريق بلا شهادات
    // شخصية) — الصياغة الصادقة للهويتين داخل سقف الـ160 حرفًا.
    "من يكتب محتوى Alkemos ويراجعه: فريق Alkemos والمؤسس أحمد زكي، وكيف تُراجع المقالات، وكيف تبلغ عن خطأ.",
  alternates: {
    canonical: `${SITE_URL}/ar/authors`,
    languages: {
      en: `${SITE_URL}/authors`,
      ar: `${SITE_URL}/ar/authors`,
      "x-default": `${SITE_URL}/authors`,
    },
  },
  openGraph: {
    title: "الكُتّاب والمراجعون | Alkemos",
    description:
      "فريق Alkemos والمؤسس أحمد زكي: من ينتج المحتوى ويراجعه، وماذا تعني حالة المراجعة على المقال، والمعايير التي يُحاسب عليها.",
    url: `${SITE_URL}/ar/authors`,
    type: "website",
    siteName: "Alkemos",
    locale: "ar_EG",
    images: [
      {
        // SOCIAL-OG-3 (2026-09-30): dedicated family card (was og-home — audit round 2: ~90 URLs across ~15 surface types shared the generic home card) + share-cache-bust v=4 (SOCIAL-OG-4).
        url: "/images/og/og-home-ar.png?v=4",
        width: 1200,
        height: 630,
        alt: "Alkemos — منصة اللياقة والتغذية الذكية المتكاملة",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    images: ["/images/og/og-home-ar.png?v=4"],
  },
};

export default function ArabicAuthorsIndexPage() {
  const breadcrumbSchema = getBreadcrumbSchema([
    { name: "الرئيسية", url: "/ar" },
    { name: "الكُتّاب", url: "/ar/authors" },
  ]);
  // SEO-GEO-FINAL-CLOSURE-3: قائمة الكيانات ItemList كما في المرآة الإنجليزية.
  const profilesSchema = getItemListSchema({
    name: "الكُتّاب والمراجعون — Alkemos",
    description:
      "فريق Alkemos والمؤسس أحمد زكي: من ينتج المحتوى المنشور على Alkemos ويراجعه.",
    items: AUTHORS.map((author) => ({
      name: author.nameAr,
      url: `/ar/authors/${author.slug}`,
    })),
  });

  return (
    <div
      className="flex min-h-screen flex-col bg-[var(--bg)] text-[var(--text)]"
      dir="rtl"
    >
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
          aria-label="مسار التنقل"
        >
          <Link href="/ar" className="hover:opacity-70">الرئيسية</Link>
          <span>/</span>
          <span className="text-[var(--text)]">الكُتّاب</span>
        </nav>

        <h1 className="text-3xl font-semibold tracking-tight md:text-5xl">
          الكُتّاب والمراجعون
        </h1>
        <p className="mt-4 max-w-2xl text-base font-normal leading-relaxed text-[var(--muted-2)] md:text-lg">
          {/* SEO-GEO-FINAL-CLOSURE-3: صيغة «يراجعه ويشرف عليه متخصصون
              حقيقيون» ادعاء أوسع من الهوية المؤسسية — عبارة الهويتين الصادقة
              (صياغة «من نحن»، أمر المالك 2026-12-28). */}
          يظهر على محتوى Alkemos اسمان. فريق Alkemos ينتج المحتوى المنشور
          ويحافظ عليه: مكتبة التمارين وقاعدة الأطعمة والوصفات والمدونة. وأحمد
          زكي، المؤسس، وضع المعايير التحريرية التي يعمل بها الفريق ويشرف على
          ما يُنشر.
        </p>

        <div className="mt-6">
          <ShareButtons path="/authors" title="الكُتّاب والمراجعون — Alkemos" />
        </div>

        <ul className="mt-12 space-y-6">
          {AUTHORS.map((author) => (
            <li key={author.slug}>
              <Link
                href={`/ar/authors/${author.slug}`}
                className="marble-card flex flex-col gap-6 p-6 transition-opacity hover:opacity-90 sm:flex-row sm:items-center"
              >
                {author.avatarUrl && (
                  <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-full border border-[var(--edge)] bg-[var(--tint)]">
                    <Image
                      src={author.avatarUrl}
                      alt={author.nameAr}
                      fill
                      sizes="80px"
                      className="object-cover"
                    />
                  </div>
                )}
                <div className="flex-1">
                  <h2 className="text-xl font-semibold tracking-tight">
                    {author.nameAr}
                  </h2>
                  <p className="mt-1 text-sm font-normal text-[var(--muted-2)]">
                    {author.jobTitleAr}
                  </p>
                  <p className="mt-3 line-clamp-3 text-sm font-normal leading-relaxed text-[var(--muted-foreground)]">
                    {author.bioAr}
                  </p>
                  <p className="mt-3 text-sm font-medium text-[var(--text)]">
                    عرض الملف الشخصي ←
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>

        {/* SEO-GEO-FINAL-CLOSURE-3: الأقسام التي كانت المقدمة تعد بها
            («المعايير التي يراجعون عليها») — كل جملة لها مصدر واحد. */}
        <section className="mt-16">
          <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">
            كيف يُنتج المحتوى ويُراجع
          </h2>
          {/* static-pages.ts («من نحن») — صياغة العملية الصادقة. */}
          <p className="mt-4 text-base font-normal leading-relaxed text-[var(--muted-2)]">
            المكتبات المرجعية، وهي مكتبة التمارين ({applySiteTokens("{exercises}")}{" "}
            حركة بخطواتها وصورها) وقاعدة الأطعمة والوصفات، يحررها الفريق
            تحريريًا ويعيد التحقق منها دوريًا. أما بيانات الأطعمة فمصادرها
            موثقة:{" "}
            <Link
              href="/ar/foods/methodology"
              className="underline decoration-[var(--edge)] underline-offset-4 hover:text-[var(--text)]"
            >
              صفحة المنهجية
            </Link>{" "}
            تذكرها وتشرح الأعراف المتبعة في كل قيمة لكل 100 جرام وتبين كيفية
            الاستشهاد بها.
          </p>
          <p className="mt-4 text-base font-normal leading-relaxed text-[var(--muted-2)]">
            تصاغ مقالات المدونة بمساعدة الذكاء الاصطناعي، ثم تمر بفحوص جودة
            آلية وتُنشر مباشرة. وبعد النشر تخضع لمراجعة بشرية مستمرة يصحح خلالها
            ما تكشف عنه المراجعة. ويعرض كل مقال حالة مراجعته وتواريخها على
            صفحته، فيعرف القارئ قبل أن يواصل القراءة هل سُجلت مراجعة أم لا.
          </p>
        </section>

        <section className="mt-12">
          <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">
            ماذا يعني توقيع المقال
          </h2>
          {/* BlogArticlePage.tsx — نصوص التوقيع نفسها + قانون 0097 (تاريخ
              المراجعة يُكتب بسجل مراجعة حقيقي فقط). */}
          <p className="mt-4 text-base font-normal leading-relaxed text-[var(--muted-2)]">
            يحمل توقيع المقال على Alkemos اسم فريق تحرير Alkemos وحالة المراجعة
            في سطر واحد:
          </p>
          <ul className="mt-4 space-y-3 text-base font-normal leading-relaxed text-[var(--muted-2)]">
            <li className="flex items-start gap-3">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--muted-2)]" />
              <span>
                <strong className="font-medium text-[var(--text)]">تمت المراجعة</strong>:
                سُجلت مراجعة بشرية، ويظهر تاريخها تحت «آخر مراجعة».
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--muted-2)]" />
              <span>
                <strong className="font-medium text-[var(--text)]">
                  مولّد بالذكاء الاصطناعي · بانتظار المراجعة البشرية
                </strong>
                : المقال منشور ولم تُسجل مراجعته بعد.
              </span>
            </li>
          </ul>
          <p className="mt-4 text-base font-normal leading-relaxed text-[var(--muted-2)]">
            ولا يظهر تاريخ «آخر مراجعة» إلا بعد حدوث المراجعة فعلًا، ولا يُملأ
            تلقائيًا.
          </p>
        </section>

        <section className="mt-12">
          <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">
            المعايير التي يُحاسب عليها المحتوى
          </h2>
          {/* blog-editorial-law.ts (الإجابة أولًا · حارس الحقائق · جهات
              الاستشهاد · هدف الطول · نطاق الأسئلة · الفصحى) +
              blog-link-verify.ts (كل رابط خارجي يُفحص قبل النشر). */}
          <ul className="mt-4 space-y-3 text-base font-normal leading-relaxed text-[var(--muted-2)]">
            <li className="flex items-start gap-3">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--muted-2)]" />
              <span>
                <strong className="font-medium text-[var(--text)]">الإجابة أولًا.</strong>{" "}
                تجيب الفقرات الافتتاحية عن سؤال العنوان مباشرة وبالأرقام قبل أي
                خلفية.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--muted-2)]" />
              <span>
                <strong className="font-medium text-[var(--text)]">كل ادعاء له مصدر.</strong>{" "}
                تحمل الادعاءات الصحية والتدريبية روابط إلى جهات معترف بها، مثل
                منظمة الصحة العالمية، ومراكز مكافحة الأمراض والوقاية منها
                الأمريكية، والمعاهد الوطنية للصحة الأمريكية، وعيادة مايو،
                والكلية الأمريكية للطب الرياضي، والجمعية الدولية للتغذية
                الرياضية، والرابطة الوطنية للقوة والتكييف.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--muted-2)]" />
              <span>
                <strong className="font-medium text-[var(--text)]">لا اختراع للأدلة.</strong>{" "}
                لا تُختلق دراسات ولا إحصاءات ولا اقتباسات ولا قصص عملاء، ويُفحص
                كل رابط خارجي قبل نشر المقال.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--muted-2)]" />
              <span>
                <strong className="font-medium text-[var(--text)]">الطول تابع للموضوع.</strong>{" "}
                يهدف المقال إلى ما بين 1,500 و2,500 كلمة، ويبلغها بأمثلة محلولة
                وأرقام محددة وجداول حيث تفيد.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--muted-2)]" />
              <span>
                <strong className="font-medium text-[var(--text)]">العربية فصحى.</strong>{" "}
                لا يظهر الإنجليزية في المحتوى العربي إلا في اسم علامة تجارية أو
                شرح موجز بين قوسين.
              </span>
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--muted-2)]" />
              <span>
                <strong className="font-medium text-[var(--text)]">لكل مقال أسئلته.</strong>{" "}
                يجيب المقال على الصفحة عن أربعة إلى سبعة أسئلة تخص موضوعه نفسه.
              </span>
            </li>
          </ul>
        </section>

        <section className="mt-12">
          <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">
            وجدت خطأ؟
          </h2>
          {/* ContactView.tsx — قسم «تصحيح محتوى أو اقتراح موضوع» (رابط
              الصفحة والجملة المقصودة → التصحيح الموثق يُنشر بتحديث مرئي). */}
          <p className="mt-4 text-base font-normal leading-relaxed text-[var(--muted-2)]">
            أرسل رابط الصفحة والجملة المقصودة تحديدًا عبر{" "}
            <Link
              href="/ar/contact"
              className="underline decoration-[var(--edge)] underline-offset-4 hover:text-[var(--text)]"
            >
              صفحة التواصل
            </Link>
            . التصحيحات الموثقة بمصدر تُنشر بتحديث مرئي على الصفحة نفسها.
          </p>
          <p className="mt-4 text-base font-normal leading-relaxed text-[var(--muted-2)]">
            ولمعرفة المزيد عن المنصة ومؤسسها، راجع{" "}
            <Link
              href="/ar/about"
              className="underline decoration-[var(--edge)] underline-offset-4 hover:text-[var(--text)]"
            >
              صفحة من نحن
            </Link>
            .
          </p>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
