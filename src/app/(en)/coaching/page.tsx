"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/lib/i18n";
import { COACHING_FAQ } from "@/lib/coaching-faq";
// ORGANIC-GROWTH-P1-A (09-§3.1 «كم تكلفة المدرب أونلاين؟» — قسم التسعير):
// the GEO direct-answer block — same single-source law as COACHING_FAQ.
import { COACHING_GEO_BLOCK } from "@/lib/coaching-geo-answer";
// GROWTH-PLAN batch 10 (owner order «إبراز القيمة التي تدفع المستخدم للاشتراك»):
// the yearly saving is DERIVED from memberships.ts (single source of truth)
// — 12 × monthly − yearly — instead of stating the yearly price alone.
import { MEMBERSHIPS } from "@/lib/memberships";
import { useNav } from "@/hooks/use-nav";
import { useAuth } from "@/hooks/use-auth";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { ShareButtons } from "@/components/ShareButtons";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { listBlogPosts, getCategoryLabel, type BlogPostCard } from "@/lib/blog";
import { deferIdle } from "@/lib/defer-idle";
import { EgpTwin, EgpPriceText } from "@/components/egp/EgpTwin";
import { Dumbbell, Apple, BarChart3, Bot, Check, ArrowRight, Sparkles } from "lucide-react";

// PHASE 193 (copy audit — claims honesty): the previous data here was 9
// fabricated testimonials (stock-avatar portraits + invented names and
// results like «-12kg in 3 months») plus a fabricated client-count claim — all
// unverifiable and contrary to the honesty/E-E-A-T law (§12.50-أ-1).
// The section now sells TRUST with only verifiable facts (founder review,
// transparent limits, 7-day refund) — no names, no numbers, no photos.


// Disabled Reveal — animations were causing jarring "shake" effects
// during scroll. Now just renders children directly.
function Reveal({
  children,
  className = "",
  delay: _delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  return <div className={className}>{children}</div>;
}

function CenteredSection({
  children,
  bg = "bg-[var(--bg)]",
}: {
  children: React.ReactNode;
  bg?: string;
}) {
  return (
    <section className={`${bg} px-4 py-16 md:py-24`}>
      <div className="mx-auto max-w-4xl text-center">{children}</div>
    </section>
  );
}

export default function CoachingPage() {
  const { lang } = useI18n();
  const { navigate } = useNav();
  const router = useRouter();
  const { profile } = useAuth();
  const isAr = lang === "ar";
  // EGP-DISPLAY (owner order 2026-11-13): single-source derivations for the
  // pricing card — the same memberships.ts lookups the card already used,
  // now also feeding the daily EGP twins (exact local_prices rows).
  const coachingMembership = MEMBERSHIPS.find((m) => m.id === "coaching");
  const coachingMonthlyUsd = coachingMembership?.priceMonthly ?? 39.99;
  const coachingYearlyUsd = coachingMembership?.priceYearly ?? 359;
  const [latestPosts, setLatestPosts] = useState<BlogPostCard[]>([]);

  // Smooth scroll to pricing section
  const scrollToPricing = () => {
    document.getElementById("coaching-pricing")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  // 0046 OWNER DECREE — «الأسعار اللي شيلتها هي الصحيحة والمربوطة مع باي بال،
  // والسعر الجديد 39 هو الغلط»: this page keeps selling the ORIGINAL
  // Starter ($20/mo) / Elite ($40/mo) products — the PayPal-tied prices.
  // The 0045 unified $39.99/$359 cards here were REVERTED. The real 0045
  // fix (the /memberships coaching card dead-end) stays: /checkout accepts
  // starter/elite AND coaching. At activation these legacy products are
  // written under their canonical model tiers (starter → premium,
  // elite → pro) via canonicalModelTier() so feature gates + the 0045 DB
  // guard keep working — clients pay the exact price they clicked.
  const goToCheckout = (tier: string) => {
    const checkoutUrl = `/checkout?tier=${tier}&months=1`;
    if (profile) {
      router.push(checkoutUrl);
    } else {
      router.push(`/auth?mode=signup&next=${encodeURIComponent(checkoutUrl)}`);
    }
  };

  useEffect(() => {
    // PHASE 182: below-fold latest-posts strip — its fetch pulls the
    // Supabase client chunk on demand, deferred past the LCP window.
    deferIdle(() => {
      void (async () => {
        const posts = await listBlogPosts(lang);
        setLatestPosts(posts.slice(0, 3));
      })();
    }, 2500);
  }, [lang]);

  const blogHref = isAr ? "/ar/blog" : "/blog";

  const features = [
    {
      icon: Apple,
      titleAr: "خطط تغذية مخصصة",
      titleEn: "Personalized Nutrition Plans",
      descAr: "خطة تغذية بالجرام والسعرات والماكروز، مبنية على هدفك ووزنك وعاداتك — مع تبديل ذكي للوجبات.",
      descEn: "Nutrition plan with precise macros, calories, and gram-level detail based on your goal, weight, and dietary habits. Smart meal swaps included.",
      color: "#34c759",
    },
    {
      icon: Dumbbell,
      titleAr: "برامج تمارين متكيفة",
      titleEn: "Adaptive Workout Programs",
      descAr: "برنامج تمارين يتكيف مع مستواك ومعداتك المتاحة وتقدمك — مع شرح كامل لكل تمرين، وتبديل ذكي عند الحاجة.",
      descEn: "Workout program that adapts to your level, available equipment, and progress. Smart exercise swaps with full instructions.",
      color: "#0071e3",
    },
    {
      icon: BarChart3,
      titleAr: "تتبع التقدم الذكي",
      titleEn: "Smart Progress Tracking",
      descAr: "تتبع وزنك وقياساتك وصورك — ويحلل EVO أنماط تقدمك ليخبرك بما ينجح وما يحتاج إلى تعديل.",
      descEn: "Track your weight, measurements, and photos. EVO analyzes your progress patterns and tells you what's working and what needs adjustment.",
      color: "#ff9500",
    },
    {
      icon: Bot,
      titleAr: "EVO — مدربك الذكي على مدار الساعة",
      titleEn: "EVO — Your AI Assistant 24/7",
      descAr: "اسأل EVO عن التغذية أو التمارين أو التحفيز متى شئت — محرك ذكي يقرأ بياناتك ويتذكرها، ويتعلم أسبوعيًا من خطط المنصة الحقيقية (مجهولة الهوية).",
      descEn: "Ask EVO anything about nutrition, training, or motivation, anytime — a smart engine that reads and remembers your data, and learns weekly from real (anonymized) platform plans.",
      color: "#8b5cf6",
    },
  ];

  return (
    /* Phase 132 (owner feedback: «باقي الموقع إعادة التنسيق ليتبع هوية
       الصفحة الرئيسية»): the coaching page joins the Marble & Chrome
       identity — token surfaces/text, marble-cards, seal-chip eyebrow,
       btn-chrome/btn-outline CTAs, chrome-text result numbers, helmet
       brand mark. The old Apple palette (bg-white / #f5f5f7 stripes /
       #0071e3 blue CTAs) and the flag emojis (zero-emoji law) are
       retired. */
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <SiteHeader variant="landing" />

      <main>
        {/* ===================== HERO ===================== */}
        {/* Image 1 (coaching-1) directly under the title */}
        <section className="bg-gradient-to-b from-[var(--tint)] to-[var(--bg)] px-4 py-16 md:py-24">
          <div className="mx-auto max-w-4xl text-center">
            <span className="seal-chip">
              <Sparkles className="h-3.5 w-3.5" />
              {isAr ? "التدريب الأونلاين" : "Online Coaching"}
            </span>
            <h1 className="mt-6 text-4xl font-semibold leading-[1.1] tracking-tight md:text-6xl lg:text-7xl">
              {/* SEO/GEO audit (2026-09-28): the trailing space keeps the
                  H1 textContent "Professional coaches & nutrition
                  specialists." — without it, crawlers/screen readers read
                  the <br/>-split heading as "coaches& nutrition". Visual
                  output (two lines) is unchanged. */}
              {isAr ? "مدربون محترفون " : "Professional coaches "}
              <br />
              {isAr ? "وأخصائيو تغذية." : "& nutrition specialists."}
            </h1>
            {/* Image 1 — directly under the hero title.
                P0-4 (PERFORMANCE-AUDIT-2026-11-08, owner order 2026-11-08):
                this image IS the page's LCP (measured 4.1s mobile — the
                160,042B coaching-1.jpg alone took 2,522ms of it). Responsive
                WebP triplet (640/828/1200 — the hero-light-* pattern) cuts
                the mobile payload ~63% (60.3KB at 640w). next/image cannot
                emit srcset under images.unoptimized (the Hobby-quota guard
                law), so this is the plain-<img> prebuilt-variant pattern the
                repo already uses (ThemeImg/PageBanner). The layout preloads
                the same candidates at TTFB (imageSrcSet parity law). */}
            <div className="relative mt-8 aspect-[3/2] w-full overflow-hidden rounded-3xl shadow-2xl">
              {/* eslint-disable-next-line @next/next/no-img-element -- prebuilt responsive WebP variants (unoptimized law) */}
              <img
                src="/images/hero/coaching-1.webp"
                srcSet="/images/hero/coaching-1-640.webp 640w, /images/hero/coaching-1-828.webp 828w, /images/hero/coaching-1.webp 1200w"
                sizes="(max-width: 895px) calc(100vw - 32px), 864px"
                alt={isAr ? "التدريب الأونلاين مع مدربك على Alkemos" : "Online fitness coaching with your Alkemos coach"}
                width={1200}
                height={800}
                className="absolute inset-0 h-full w-full object-cover"
                loading="eager"
                fetchPriority="high"
                decoding="async"
              />
            </div>
            <p className="mx-auto mt-8 max-w-xl text-lg font-normal leading-snug text-[var(--muted-foreground)] md:text-xl">
              {/* CONVERSION-2026 (competitor study §2 — Trainwell's problem-
                  first hero): the buyer's felt problem (generic plans that
                  fit everyone and follow no one) opens the pitch; the
                  solution (certified personal coach + EVO) answers it.
                  Copy-only, claims unchanged. */}
              {isAr
                ? "الخطط الجاهزة تناسب الجميع ولا تتابع أحدًا. هنا مدرب خاص معتمد يبني خطتك بنفسه، ويقرأ أرقامك كل أسبوع — ومعه EVO للإجابة والتكييف على مدار الساعة."
                : "Generic plans fit everyone and follow no one. Here, a certified personal coach builds your plan and checks your numbers weekly — with EVO answering and adapting around the clock."}
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <button
                onClick={scrollToPricing}
                className="btn-chrome px-7 py-3 text-base font-medium"
              >
                {isAr ? "ابدأ التدريب الأونلاين" : "Start coaching now"}
              </button>
              <a
                href="#how-it-works"
                className="btn-outline px-7 py-3 text-base"
              >
                {isAr ? "كيف يعمل التدريب الأونلاين؟" : "How coaching works"}
              </a>
            </div>
          </div>
        </section>

        {/* ===================== HOW IT WORKS ===================== */}
        <section id="how-it-works" className="scroll-mt-20 bg-[var(--bg)] px-4 py-16 md:py-24">
          <div className="mx-auto max-w-4xl">
            <Reveal>
              <h2 className="text-center text-3xl font-semibold tracking-tight md:text-5xl">
                {isAr ? "رحلتك في 4 خطوات." : "Your journey in 4 steps."}
              </h2>
            </Reveal>
            <div className="mt-12 space-y-8 md:space-y-12">
              {[
                { n: "01", title: isAr ? "أنشئ حسابك" : "Create your account", desc: isAr ? "في ثوانٍ — بالبريد الإلكتروني أو عبر Google." : "In seconds. Email or Google." },
                { n: "02", title: isAr ? "أكمل الاستبيانات" : "Complete questionnaires", desc: isAr ? "حدّد هدفك ووزنك وعاداتك اليومية." : "Tell us your goal, weight, habits." },
                { n: "03", title: isAr ? "EVO يحلل والمدرب يبني" : "EVO analyzes, your coach builds", desc: isAr ? "خطتك تُبنى بأيدٍ بشرية مدعومة بتحليل EVO." : "Your plan is built by your coach, backed by EVO's analysis." },
                { n: "04", title: isAr ? "ابدأ التحوّل" : "Start transforming", desc: isAr ? "تتبع تقدمك، اطلب التبديلات، واسأل EVO متى شئت." : "Track, swap, and ask EVO." },
              ].map((s, i) => (
                <Reveal key={s.n} delay={i * 80}>
                  <div className="grid grid-cols-[auto_1fr] gap-6 border-t border-[var(--edge)] pt-6 md:grid-cols-[120px_1fr] md:gap-12 md:pt-8">
                    <div className="text-sm font-normal text-[var(--muted-foreground)]">{s.n}</div>
                    <div>
                      <h3 className="text-xl font-semibold tracking-tight md:text-3xl">{s.title}</h3>
                      <p className="mt-2 text-base font-normal text-[var(--muted-foreground)] md:text-lg">{s.desc}</p>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ===================== PRIORITY-PAGES Implementation 3
            (2026-10-19, audit §D-1 + Improvement 3): "Your week with the
            coach, as it actually happens" — the highest-priced page's
            copy never showed the weekly follow-up mechanism. Every step
            below mirrors the verified service set (memberships.ts):
            weekly check-in with automatic reminder · manual swaps made by
            the coach · direct contact · EVO 24/7 between check-ins. */}
        <section className="bg-[var(--tint)] px-4 py-16 md:py-24">
          <div className="mx-auto max-w-4xl">
            <Reveal>
              <h2 className="text-center text-3xl font-semibold tracking-tight md:text-5xl">
                {isAr ? "أسبوعك مع المدرب كما يحدث فعلًا." : "Your week with the coach, as it actually happens."}
              </h2>
            </Reveal>
            <div className="mt-12 space-y-6">
              {[
                {
                  n: "01",
                  titleAr: "في يوم المتابعة يصلك التذكير تلقائيًا",
                  titleEn: "Check-in day: the reminder arrives automatically",
                  descAr: "ترسل وزنك وقياساتك وما تودّ ملاحظته في دقائق — بلا تقارير طويلة ولا جلسات.",
                  descEn: "You send your weight, measurements, and any notes in minutes — no reports, no sessions.",
                },
                {
                  n: "02",
                  titleAr: "خلال يوم واحد يرد مدربك بتعديلات الأسبوع القادم",
                  titleEn: "Within a day: your coach replies with next week's adjustments",
                  descAr: "يبدّل بنفسه وجبة أو تمرينًا بما يناسب أرقامك — ويسألك عن أي عائق في طريقك.",
                  descEn: "A meal or exercise swapped by hand to match your numbers — and a question about anything standing in your way.",
                },
                {
                  n: "03",
                  titleAr: "بين المتابعات، EVO معك على مدار الساعة",
                  titleEn: "Between check-ins: EVO is with you around the clock",
                  descAr: "أسئلتك اليومية تجد جوابها فورًا، والمدرب على بُعد رسالة مباشرة إن احتجته.",
                  descEn: "Your daily questions get instant answers, and the coach is one direct message away if you need them.",
                },
              ].map((s) => (
                <Reveal key={s.n}>
                  <div className="grid grid-cols-[auto_1fr] gap-6 border-t border-[var(--edge)] pt-6 md:gap-12 md:pt-8">
                    <div className="text-sm font-normal text-[var(--muted-foreground)]">{s.n}</div>
                    <div>
                      <h3 className="text-xl font-semibold tracking-tight md:text-2xl">
                        {isAr ? s.titleAr : s.titleEn}
                      </h3>
                      <p className="mt-2 text-base font-normal text-[var(--muted-foreground)] md:text-lg">
                        {isAr ? s.descAr : s.descEn}
                      </p>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
            <Reveal delay={200}>
              <p className="mx-auto mt-10 max-w-xl text-center text-base font-normal text-[var(--muted-foreground)] md:text-lg">
                {isAr
                  ? "هذا كل الالتزام: دقائق أسبوعية منك، ومدرب يقرأ أرقامك ويعدّل مسارك حول حياتك — سفرك ومطبخك وجدولك."
                  : "That's the whole commitment: minutes a week from you, and a coach reading your numbers and adjusting your course around your life — your travel, your kitchen, your schedule."}
              </p>
            </Reveal>
          </div>
        </section>

        {/* ===================== FEATURES ===================== */}
        <section className="bg-[var(--tint)] px-4 py-16 md:py-24">
          <div className="mx-auto max-w-5xl">
            <Reveal>
              <h2 className="text-center text-3xl font-semibold tracking-tight md:text-5xl">
                {isAr ? "كل ما تحتاجه في منصة واحدة." : "Every tool you need."}
              </h2>
            </Reveal>
            <div className="mt-12 grid gap-5 md:grid-cols-2">
              {features.map((f, i) => {
                const Icon = f.icon;
                return (
                  <Reveal key={i} delay={i * 100}>
                    <div className="marble-card h-full p-8">
                      <span className="grid h-14 w-14 place-items-center rounded-2xl border border-[var(--edge)] bg-[var(--tint)]">
                        <Icon className="h-7 w-7 text-[var(--muted-2)]" />
                      </span>
                      <h3 className="mt-5 text-xl font-semibold tracking-tight">
                        {isAr ? f.titleAr : f.titleEn}
                      </h3>
                      <p className="mt-3 text-base font-normal leading-relaxed text-[var(--muted-foreground)]">
                        {isAr ? f.descAr : f.descEn}
                      </p>
                    </div>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>

        {/* ===================== COACHING VISUALS ===================== */}
        {/* Image 2 (coaching-2) — placed between Features and EVO sections.
            P0-4 (same frame as image 1): responsive WebP triplet
            (640/828/1024) — lazy (below the fold) per the original law. */}
        <section className="bg-[var(--bg)] px-4 py-12 md:py-20">
          <div className="relative mx-auto aspect-[3/2] w-full max-w-4xl overflow-hidden rounded-3xl shadow-2xl">
            {/* eslint-disable-next-line @next/next/no-img-element -- prebuilt responsive WebP variants (unoptimized law) */}
            <img
              src="/images/hero/coaching-2.webp"
              srcSet="/images/hero/coaching-2-640.webp 640w, /images/hero/coaching-2-828.webp 828w, /images/hero/coaching-2.webp 1024w"
              sizes="(max-width: 895px) calc(100vw - 32px), 864px"
              alt={isAr ? "تدريب احترافي مدعوم بالذكاء الاصطناعي" : "Professional AI-assisted training"}
              width={1024}
              height={1024}
              className="absolute inset-0 h-full w-full object-cover"
              loading="lazy"
              decoding="async"
            />
          </div>
        </section>

        {/* ===================== EVO INTEGRATION ===================== */}
        <section className="bg-[var(--tint)] px-4 py-16 text-[var(--text)] md:py-24">
          <div className="mx-auto max-w-4xl text-center">
            <h2 className="text-3xl font-semibold tracking-tight md:text-5xl">
              {isAr ? "المدرب + EVO معك على مدار الساعة." : "Your coach + EVO, 24/7."}
            </h2>
            <p className="mx-auto mt-3 max-w-md text-lg font-normal text-[var(--muted-foreground)] md:text-xl">
              {/* Phase 196 (owner directive): EVO is part of EVERY Alkemos
                  membership (free tier + Premium/Pro) — the old wording said
                  EVO belongs to the coaching package and framed it against a
                  hypothetical separate subscription, which implied
                  exclusivity. The unified message keeps the coaching
                  reassurance (included in full) without the exclusivity
                  implication — zero entitlement change. */}
              {isAr
                ? "محرك أداء ذكي يقرأ بياناتك وهدفك، ويبني خططًا مخصصة، ويقترح تبديلات ذكية للوجبات والتمارين — EVO جزء من كل عضويات Alkemos، وباقة التدريب الأونلاين تشمله بكل ميزاته دون أي اشتراك إضافي."
                : "A smart engine that reads your data and goal, builds personalized plans, and suggests smart meal and exercise swaps — EVO is part of every Alkemos membership, and your coaching plan includes it in full with no extra subscription."}
            </p>
            {/* Owner directive 2026-08-30: EVO is a service inside the
                subscriptions, NOT a CTA. The old twin promo buttons
                ("Learn more about EVO" + "Start chatting") are demoted to a
                single quiet informational link. */}
            <div className="mt-6">
              <a
                /* F-2-A regression fix (2026-11-07 follow-up): locale-aware —
                   /ar/evo mirror exists; a hardcoded /evo dropped the Arabic
                   reader into a full-English UI once the URL (not localStorage)
                   became the sole governor of the interface language. */
                href={isAr ? "/ar/evo" : "/evo"}
                className="btn-outline inline-flex items-center gap-2 px-5 py-2.5 text-sm"
              >
                {isAr ? "اعرف المزيد عن EVO" : "Learn more about EVO"}
                <ArrowRight className="h-4 w-4 rtl:rotate-180" />
              </a>
            </div>
            {/* ORGANIC-GROWTH-P1-B (2026-11-20, roadmap 10/P1-B + 05-§3
                item 2 + matrix 07-§2 row «coaching — قسم EVO والثقة →
                /evo + /tools»): the page's only exits were the checkout
                — a not-ready-to-pay reader had no free path (the audit's
                one-way commercial sheet). The two matrix free-bridge
                exits now sit in the EVO section, built on the section's
                own every-membership message plus the published free-tier
                fact (EVO chat: 10 messages a day — memberships.ts). The
                roadmap's literal EVO wording (free PLAN-building) is NOT
                usable: AI plan generation is subscriber-only
                (AI-QUOTAS 2026-11-14) — the honest free offer is the
                chat, so the anchor is the matrix's core «جرّب EVO
                مجانًا» with the quota number. Plain quiet <a>s (the
                page's own contextual-link precedent — the for-coaches/
                affiliate end-zone lines); the informational EVO link
                above (owner directive 2026-08-30) is untouched.
                Language-aware (SEO-GEO-4). */}
            <p className="mx-auto mt-4 max-w-lg text-sm font-normal leading-relaxed text-[var(--muted-foreground)]">
              {isAr ? (
                <>
                  EVO جزء من كل عضويات Alkemos — والعضوية المجانية تشمل محادثته
                  اليومية (10 رسائل):{" "}
                  <a
                    href="/ar/evo"
                    className="font-medium underline underline-offset-4 hover:text-[var(--text)]"
                  >
                    جرّب EVO مجانًا
                  </a>{" "}
                  أو{" "}
                  <a
                    href="/ar/tools"
                    className="font-medium underline underline-offset-4 hover:text-[var(--text)]"
                  >
                    ابدأ بالأدوات المجانية
                  </a>{" "}
                  — وأضف مدربًا بشريًا حين تكون جاهزًا.
                </>
              ) : (
                <>
                  EVO is part of every Alkemos membership — and the free
                  membership includes its daily chat (10 messages):{" "}
                  <a
                    href="/evo"
                    className="font-medium underline underline-offset-4 hover:text-[var(--text)]"
                  >
                    try EVO free
                  </a>{" "}
                  or{" "}
                  <a
                    href="/tools"
                    className="font-medium underline underline-offset-4 hover:text-[var(--text)]"
                  >
                    start with the free tools
                  </a>{" "}
                  — and add a human coach whenever you are ready.
                </>
              )}
            </p>
          </div>
        </section>

        {/* ===================== TRUST (replaces fabricated testimonials, Phase 193) ====
            Honest trust section: only verifiable facts — founder-led human
            review (About-page owner content), fully published limits, 7-day
            refund. No invented names, numbers, or photos. ===================== */}
        <section className="bg-[var(--tint)] px-4 py-16 md:py-24">
          <div className="mx-auto max-w-4xl">
            <Reveal>
              <h2 className="text-center text-3xl font-semibold tracking-tight md:text-5xl">
                {isAr ? "التزام يمكن الاعتماد عليه." : "A commitment you can count on."}
              </h2>
            </Reveal>
            <Reveal delay={150}>
              <p className="mx-auto mt-4 max-w-xl text-center text-lg font-normal text-[var(--muted-foreground)] md:text-xl">
                {isAr
                  ? "التدريب الأونلاين في Alkemos يقوم على إشراف بشري حقيقي وقواعد واضحة تُنشر كما هي — بلا وعود مبالغ فيها."
                  : "Coaching at Alkemos is built on real human oversight and clear rules published as they are — no inflated promises."}
              </p>
            </Reveal>

            {/* Alkemos brand mark — helmet emblem (identity) */}
            <Reveal delay={200}>
              <div className="mt-10 flex flex-col items-center">
                {/* PHASE 137: loading=lazy (kills the React Float auto-preload
                    of this artwork on the critical path). */}
                {/* eslint-disable-next-line @next/next/no-img-element -- local fixed asset (helmet mark, decorative) */}
                <img
                  src="/images/brand/mark-helmet.png"
                  alt=""
                  width={56}
                  height={56}
                  loading="lazy"
                  className="h-14 w-14 object-contain"
                  aria-hidden="true"
                />
                <p className="mt-3 text-sm font-semibold">Alkemos</p>
                <p className="text-xs font-normal text-[var(--muted-foreground)]">
                  {isAr ? "منصة اللياقة والتغذية الذكية المتكاملة" : "The smart, all-in-one fitness & nutrition platform"}
                </p>
              </div>
            </Reveal>

            {/* Honest trust cards — every claim verified in §12.50-أ */}
            <div className="mt-10 grid gap-4 md:grid-cols-3">
              {[
                {
                  title: isAr ? "إشراف بشري على كل خطة" : "Human oversight on every plan",
                  // PRIORITY-PAGES Implementation 3 (2026-10-19, audit §D-1):
                  // the four certification bodies are now named on the page
                  // (verified source: the author page + llms-full route —
                  // "certified fitness & nutrition coach — ACSM, ACE, ISSA
                  // and NASM"), and the card links to the author page where
                  // the certificates are shown as issued (strongest E-E-A-T
                  // surface, authors/ahmed-zake renders the certificate scans).
                  body: isAr
                    ? "المؤسس أحمد زكي — مدرب لياقة وتغذية معتمد (شهادات من ACSM و ACE و ISSA و NASM) بخبرة تدريبية تناهز عشرين عامًا، نحو عشر منها في التدريب الأونلاين — يضع معايير المحتوى ويشرف على توجهه، وفريق تحرير Alkemos ينتج المحتوى ويحافظ عليه، ويعرض كل مقال حالة مراجعته وتواريخه بصراحة."
                    : "Founder Ahmed Zake — a certified fitness and nutrition coach (ACSM, ACE, ISSA, and NASM certifications) with about twenty years of training experience, around ten of them coaching online — sets the platform's content standards and oversees its direction; the Alkemos Team produces and maintains the content, and every article displays its own review status and dates.",
                  href: isAr ? "/ar/authors/ahmed-zake" : "/authors/ahmed-zake",
                  cta: isAr ? "شهادات المؤسس كما صدرت ›" : "The founder's certificates, as issued ›",
                },
                {
                  title: isAr ? "حدود شفافة بلا شروط خفية" : "Transparent limits, no fine print",
                  body: isAr
                    ? "كل الأسعار وحدود الاستخدام — توليد الخطط، التبديلات، الحفظ — منشورة بالكامل على صفحة العضويات، كما هي دون تجميل."
                    : "Every price and usage limit (plan generations, swaps, saves) is published in full on the memberships page — what you see is what you get.",
                  href: isAr ? "/ar/memberships" : "/memberships",
                  cta: isAr ? "قارن العضويات ›" : "Compare memberships ›",
                },
                {
                  title: isAr ? "استرداد كامل خلال 7 أيام" : "Full 7-day refund",
                  body: isAr
                    ? "إن لم تُستخدم أي ميزة مدفوعة، نعيد لك كامل قيمة الاشتراك خلال 7 أيام من التفعيل — والشروط واضحة ومعروفة مقدمًا."
                    : "If no paid feature has been used, we refund your full subscription within 7 days of activation — the conditions are simple and stated up front.",
                  href: isAr ? "/ar/memberships" : "/memberships",
                  cta: isAr ? "سياسة الاسترداد ›" : "Refund policy ›",
                },
              ].map((card, i) => (
                <Reveal key={i} delay={250 + i * 80}>
                  <div className="marble-card flex h-full flex-col p-6">
                    <h3 className="text-base font-semibold tracking-tight">{card.title}</h3>
                    <p className="mt-2 text-sm font-normal leading-relaxed text-[var(--muted-foreground)]">{card.body}</p>
                    <a
                      href={card.href}
                      className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--text)] underline decoration-[var(--edge)] underline-offset-4 transition-opacity hover:opacity-70"
                    >
                      {card.cta}
                    </a>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ===================== PRICING ===================== */}
        <section id="coaching-pricing" className="scroll-mt-20 bg-[var(--bg)] px-4 py-16 md:py-24">
          <div className="mx-auto max-w-5xl">
            {/* ORGANIC-GROWTH-P1-A (09-§3.1): the GEO direct-answer block —
                the pricing section's mother question «كم تكلفة المدرب
                أونلاين؟» answered in 40-60 words at the TOP of the pricing
                section (the roadmap's placement for coaching) + the sources
                line (pricing verified against memberships.ts). */}
            <Reveal>
              <section className="mx-auto mb-10 max-w-3xl rounded-xl border border-[var(--edge)] bg-[var(--tint)]/50 p-4 md:p-5">
                <h2 className="text-lg font-semibold tracking-tight text-[var(--text)] md:text-xl">
                  {isAr ? COACHING_GEO_BLOCK.qAr : COACHING_GEO_BLOCK.qEn}
                </h2>
                <p className="mt-2 text-sm font-normal leading-relaxed text-[var(--muted-foreground)] md:text-base">
                  {isAr ? COACHING_GEO_BLOCK.aAr : COACHING_GEO_BLOCK.aEn}
                </p>
                <p className="mt-3 text-xs font-normal leading-relaxed text-[var(--muted-2)]">
                  {isAr ? COACHING_GEO_BLOCK.sourcesAr : COACHING_GEO_BLOCK.sourcesEn}
                </p>
              </section>
            </Reveal>
            <Reveal>
              <h2 className="text-center text-3xl font-semibold tracking-tight md:text-5xl">
                {isAr ? "مدرب خاص. باقة واحدة." : "A personal coach. One simple plan."}
              </h2>
            </Reveal>
            <Reveal delay={150}>
              <p className="mx-auto mt-4 max-w-xl text-center text-lg font-normal text-[var(--muted-foreground)] md:text-xl">
                {/* CONVERSION-2026 (competitor study §5 — the MyFitnessPal
                    cost-anchor pattern, honestly): coaching = every Pro
                    feature + the personal coach. $39.99 − $29.99 = $10/month
                    is direct arithmetic from memberships.ts (no multiplier
                    phrasing, the 2026-09-13 owner directive).
                    EGP-DISPLAY (2026-11-13): ONLY the $39.99 price figure
                    is wrapped (EgpPriceText product-maps it to the coaching
                    row); the $10/10 دولارات difference stays a pure USD
                    arithmetic note — same law in both languages. */}
                {isAr ? (
                  <>
                    <EgpPriceText text="$39.99 شهريًا" isAr />
                    {"، شاملة كل مزايا برو مع متابعة المدرب — والفرق عن باقة برو: 10 دولارات شهريًا مقابل مدرب خاص يقرأ أرقامك ويعدّل خطتك بيده."}
                  </>
                ) : (
                  <>
                    <EgpPriceText text="$39.99/month" isAr={false} />
                    {", including every Pro feature plus your coach's follow-up — the difference from Pro: $10 a month for a personal coach who reads your numbers and adjusts your plan."}
                  </>
                )}
              </p>
            </Reveal>
            {/* PHASE 68 (owner-approved): the legacy Starter $20 / Elite $40
                cards are REMOVED from display — they silently remapped to
                premium/pro at activation and confused pricing. The canonical
                Coaching membership (memberships.ts) is the single offer.
                Old checkout links (?tier=starter/elite) stay valid. */}
            <div className="mx-auto mt-16 max-w-xl">
              <Reveal>
                {/* Dark marble card with a 2px chrome ring — the identity
                    treatment of premium cards (mirrors the Pro card on
                    /memberships). Dark in BOTH themes by design. */}
                <div className="h-full rounded-[var(--radius-chrome)] bg-black p-8 text-white md:p-10" style={{ boxShadow: "0 0 0 2px #C9CED3, var(--shadow)" }}>
                  <h3 className="text-xl font-semibold tracking-tight md:text-2xl">
                    {isAr ? "التدريب الأونلاين" : "Coaching"}
                  </h3>
                  <div className="mt-4 flex items-baseline gap-1">
                    {/* chrome-text-on-dark (Phase 198, audit C3): black card in BOTH themes */}
                    <span className="chrome-text chrome-text-on-dark text-4xl font-semibold tracking-tight md:text-5xl">${coachingMonthlyUsd.toFixed(2)}</span>
                    <span className="text-base font-normal opacity-60">{isAr ? "/شهر" : "/mo"}</span>
                  </div>
                  {/* EGP-DISPLAY (2026-11-13): the coaching monthly twin — the
                      exact local_prices row (fallback stored-rate conversion). */}
                  <EgpTwin
                    block
                    usd={coachingMonthlyUsd}
                    planTier="coaching"
                    durationMonths={1}
                    isAr={isAr}
                    className="mt-1.5 text-xs font-medium opacity-60"
                  />
                  {/* GROWTH-PLAN batch 10: the derived dollar saving rides the yearly line (12 × $39.99 − $359 = $120.88) — value stated at the decision moment, zero new facts (pure arithmetic from memberships.ts). EGP-DISPLAY (2026-11-13): the yearly figure gains its twin right after the price; the saving stays a pure USD arithmetic note (not a price). */}
                  <p className="mt-1 text-sm font-normal opacity-60">
                    {isAr ? (
                      <>
                        {`أو $${coachingYearlyUsd.toFixed(0)} سنويًا`}{" "}
                        <EgpTwin
                          usd={coachingYearlyUsd}
                          planTier="coaching"
                          durationMonths={12}
                          isAr={isAr}
                        />
                        {` — وفّر $${(12 * coachingMonthlyUsd - coachingYearlyUsd).toFixed(2)}`}
                      </>
                    ) : (
                      <>
                        {`or $${coachingYearlyUsd.toFixed(0)}/yr`}{" "}
                        <EgpTwin
                          usd={coachingYearlyUsd}
                          planTier="coaching"
                          durationMonths={12}
                          isAr={isAr}
                        />
                        {` — save $${(12 * coachingMonthlyUsd - coachingYearlyUsd).toFixed(2)}`}
                      </>
                    )}
                  </p>
                  <ul className="mt-8 space-y-3 text-base font-normal">
                    {/* 2026-09-15 (consistency fix — memberships.ts says
                        coaching inherits every Pro limit; this card now says
                        so explicitly, same numbers, copy-only): */}
                    {[isAr ? "كل مميزات برو (8 خطط ذكاء اصطناعي شهريًا، 16 تبديلًا شهريًا، بلا إعلانات)" : "All Pro features (8 AI plans/month, 16 swaps/month, ad-free)",
                      isAr ? "خطط تغذية وتمارين من مدرب خاص" : "Nutrition + workout plans from a personal coach",
                      isAr ? "EVO: محادثة غير محدودة وذاكرة دائمة" : "EVO: unlimited chat + cross-session memory",
                      isAr ? "متابعة أسبوعية بتذكير تلقائي" : "Weekly check-in reminders",
                      isAr ? "تبديلات يدوية من المدرب" : "Manual swaps by the coach",
                      isAr ? "دعم أولوية" : "Priority support",
                      isAr ? "تواصل مباشر مع المدرب" : "Direct contact with the coach"].map((f, j) => (
                      <li key={j} className="flex items-start gap-3">
                        <Check className="mt-0.5 h-5 w-5 shrink-0 opacity-60" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                  <button
                    onClick={() => goToCheckout("coaching")}
                    className="btn-chrome mt-8 w-full px-6 py-3 text-base"
                  >
                    {/* BILINGUAL-CONTENT Phase 2 (owner order: «وحّد أزرار
                        الاشتراك بإزالة «الآن»»): the checkout button drops
                        the pressure word and carries the page's own
                        established CTA label. GROWTH-PLAN batch 10 (owner
                        order «أولوية خاصة لصفحات الخدمات المدفوعة»): the
                        previously-pending optional item 9 is executed by
                        the blanket improvement order — the EN twin now
                        matches the AR label and the hero ("Start coaching"). */}
                    {isAr ? "ابدأ التدريب الأونلاين" : "Start coaching"}
                  </button>
                  {/* CONVERSION-2026 (competitor study §4): the REAL risk
                      terms surfaced beside the money moment — no
                      auto-renewal + the honest 7-day conditional refund
                      (refund.ts). Same facts the memberships FAQ states. */}
                  <p className="mt-3 text-center text-xs font-normal leading-relaxed opacity-60">
                    {isAr
                      ? "لا تجديد تلقائي · استرداد كامل خلال 7 أيام ما لم تُستخدم المزايا المدفوعة"
                      : "No auto-renewal · Full refund within 7 days if no paid features were used"}
                  </p>
                  <a
                    href={isAr ? "/ar/memberships" : "/memberships"}
                    className="mt-4 block text-center text-sm font-normal opacity-60 transition-opacity hover:opacity-90"
                  >
                    {isAr ? "مقارنة كل الباقات ›" : "Compare all memberships ›"}
                  </a>
                </div>
              </Reveal>
            </div>
            <Reveal delay={400}>
              <div className="mt-12 text-center">
                <button onClick={scrollToPricing} className="font-normal text-[var(--muted-2)] underline-offset-4 transition-opacity hover:opacity-70 hover:underline">
                  {isAr ? "كل التفاصيل ›" : "See all details ›"}
                </button>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ===================== FAQ ===================== */}
        <section className="bg-[var(--tint)] px-4 py-16 md:py-24">
          <div className="mx-auto max-w-3xl">
            <Reveal>
              <h2 className="text-center text-3xl font-semibold tracking-tight md:text-5xl">
                {isAr ? "أسئلة شائعة" : "Coaching questions"}
              </h2>
            </Reveal>
            <Reveal delay={150}>
              <Accordion type="single" collapsible className="mt-12">
                {/* CONTENT-AUDIT P1-2 (2026-09-28): the FAQ array moved to
                    src/lib/coaching-faq.ts (single source) so the language
                    layouts can emit the same Q&A as FAQPage JSON-LD — the
                    closed Accordion panels are not in the served DOM, and
                    non-JS crawlers (AI answer engines) need the answers in
                    the server HTML. */}
                {COACHING_FAQ[isAr ? "ar" : "en"].map((faq, i) => (
                  <AccordionItem key={i} value={`item-${i}`} className="border-b border-[var(--edge)]">
                    <AccordionTrigger className="py-5 text-start text-lg font-normal hover:no-underline">
                      {faq.q}
                    </AccordionTrigger>
                    <AccordionContent className="pb-5 text-base font-normal leading-relaxed text-[var(--muted-foreground)]">
                      {faq.a}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </Reveal>
          </div>
        </section>

        {/* ===================== FINAL CTA ===================== */}
        <section className="bg-[var(--bg)] px-4 py-16 text-center md:py-24">
          <Reveal>
            <h2 className="mx-auto max-w-3xl text-4xl font-semibold leading-[1.05] tracking-tight md:text-6xl lg:text-7xl">
              {isAr ? "مدربك جاهز عندما تكون جاهزًا." : "Your coach is ready when you are."}
            </h2>
          </Reveal>
          <Reveal delay={200}>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4 md:gap-6">
              <button
                onClick={scrollToPricing}
                className="btn-chrome px-7 py-3 text-base font-medium"
              >
                {isAr ? "ابدأ التدريب الأونلاين" : "Start coaching now"}
              </button>
              {/* Owner 2026-08-30: removed the old "اعرف عن EVO ›" link —
                  EVO is part of the subscription, not a destination CTA. */}
            </div>
          </Reveal>
          <Reveal delay={300}>
            {/* SEO-RECOVERY (2026-11-11, audit 13 §6-نمط 5): the coach
                recruitment funnel (/for-coaches/register) had 3 measured
                inlinks — the weakest conversion page. A contextual link
                from the coaching page (the natural reading context for a
                coach visiting the site) more than doubles its discovery
                without any sitewide noise. */}
            <p className="mx-auto mt-8 max-w-xl text-sm text-[var(--muted-foreground)]">
              {isAr ? (
                <>
                  أنت مدرب معتمد وتريد الانضمام لمنصة Alkemos؟{" "}
                  <a href="/ar/for-coaches/register" className="font-medium underline underline-offset-4 hover:text-[var(--text)]">
                    سجّل كمدرب على المنصة
                  </a>
                  {" "}— أو{" "}
                  <a href="/ar/for-coaches" className="underline underline-offset-4 hover:text-[var(--text)]">
                    اطّلع على برنامج المدربين
                  </a>
                  .
                </>
              ) : (
                <>
                  Are you a certified coach?{" "}
                  <a href="/for-coaches/register" className="font-medium underline underline-offset-4 hover:text-[var(--text)]">
                    Register as an Alkemos coach
                  </a>{" "}
                  — or{" "}
                  <a href="/for-coaches" className="underline underline-offset-4 hover:text-[var(--text)]">
                    read the coach program
                  </a>
                  .
                </>
              )}
            </p>
            {/* ORGANIC-GROWTH-P0-E (2026-11-19, roadmap 10 field 4
                «رابطان واردان (memberships/coaching → «برنامج الشركاء»)»
                + matrix 07-§2 row «memberships/coaching — الفوتر
                التجاري»): the same commercial end-zone channel bridge as
                memberships — ONE muted crawlable line to the affiliate
                program (this page's own $39.99 coaching subscription is
                the strongest internal affiliate product, $8 commission —
                05-§6). Language-aware (SEO-GEO-4); plain <a> per the
                section's own contextual-link precedent directly above. */}
            <p className="mx-auto mt-3 max-w-xl text-sm text-[var(--muted-foreground)]">
              {isAr ? (
                <>
                  أو{" "}
                  <a
                    href="/ar/affiliate"
                    className="font-medium underline underline-offset-4 hover:text-[var(--text)]"
                  >
                    اصنع دخلًا بترشيح أصدقائك عبر برنامج الشركاء (20%)
                  </a>
                  .
                </>
              ) : (
                <>
                  Or{" "}
                  <a
                    href="/affiliate"
                    className="font-medium underline underline-offset-4 hover:text-[var(--text)]"
                  >
                    make income by referring your friends through the Affiliate Program (20%)
                  </a>
                  .
                </>
              )}
            </p>
          </Reveal>
        </section>

        {/* ===================== SHARE ===================== */}
        <div className="mx-auto max-w-4xl px-4 pb-12">
          <div className="marble-card flex items-center justify-between gap-4 p-4">
            <p className="text-sm font-medium text-[var(--text)]">
              {isAr ? "شارك صفحة التدريب الأونلاين" : "Share coaching page"}
            </p>
            <ShareButtons
              path="/coaching"
              title={isAr ? "التدريب الأونلاين | Alkemos" : "Online Coaching | Alkemos"}
              text={isAr ? "مدرب خاص يبني خططك ويتابعك أسبوعيًا — ومعه EVO بلا حدود. $39.99/شهر." : "A personal coach builds your plans and checks in weekly — with unlimited EVO. $39.99/mo."}
            />
          </div>
        </div>
      </main>


      {/* Access-point fix (2026-09-14): shared marble footer — this
          public page now carries the same persistent link grid as the
          homepage (SiteFooter component). */}
      <SiteFooter />
    </div>
  );
}