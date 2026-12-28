"use client";

import { useState, useMemo } from "react";
import { useI18n, type Lang } from "@/lib/i18n";
import { weeksUnitAr } from "@/lib/utils";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { PageBanner } from "@/components/PageBanner";
import {
  WORKOUT_PROGRAMS,
  LOCATION_LABELS,
  LEVEL_LABELS,
  GOAL_LABELS,
  filterPrograms,
  type ProgramLocation,
  type ProgramLevel,
  type ProgramGoal,
} from "@/lib/workout-programs";
import { getFAQSchema, jsonLd } from "@/lib/seo";
import Image from "next/image";
import Link from "next/link";

/**
 * Workout programs grid — /programs (canonical EN) + /ar/programs mirror.
 * Accepts an optional `lang` prop: the /ar mirror passes lang="ar" to
 * force Arabic rendering (same pattern as ExercisesPage), otherwise the
 * page follows the user's toggle preference.
 */
export default function ProgramsPage({ lang: langProp }: { lang?: Lang } = {}) {
  const { lang: ctxLang } = useI18n();
  const lang = langProp ?? ctxLang;
  const isAr = lang === "ar";

  const [location, setLocation] = useState<ProgramLocation | "all">("all");
  const [level, setLevel] = useState<ProgramLevel | "all">("all");
  const [goal, setGoal] = useState<ProgramGoal | "all">("all");
  const [search, setSearch] = useState("");

  const filtered = useMemo(
    () => filterPrograms({ location, level, goal, search }),
    [location, level, goal, search],
  );

  const locations: (ProgramLocation | "all")[] = ["all", "home", "home-equipment", "gym"];
  const levels: (ProgramLevel | "all")[] = ["all", "beginner", "intermediate", "advanced"];
  const goals: (ProgramGoal | "all")[] = ["all", "general", "strength", "hypertrophy", "fat-loss", "endurance"];
  // Card links stay inside the current language's URL space (AR mirror keeps
  // users on /ar/programs/[slug] instead of bouncing to the EN canonical).
  const base = isAr ? "/ar/programs" : "/programs";

  // PRIORITY-PAGES-2 (2026-10-19, audit §D-2 hub gaps — "~150-200 words,
  // no FAQ, no visible H2 beyond the card badges"): the hub FAQ array —
  // one array feeding BOTH the visible section and the FAQPage JSON-LD
  // below (this component SSRs, so the schema ships in the server HTML
  // of each language's route with its own language's questions).
  const HUB_FAQ = [
    {
      q: {
        ar: "كيف أعرف مستواي فعلًا؟",
        en: "How do I know my real level?",
      },
      a: {
        ar: "إن شككت فابدأ بالأسفل: مبتدئ يعني أنك تتعلم الأنماط أو عدت بعد انقطاع طويل، ومتوسط أنك تتمرن بجد منذ أشهر بثبات. المعيار العملي: إن كنت تُكمل الحد الأعلى لتكرارات برنامجك في جلستين متتاليتين بلا تعثر فأنت جاهز للمستوى التالي — والترقية دائمًا أسهل من التراجع.",
        en: "When in doubt, start lower: beginner means you are still learning the patterns or returning after a long break; intermediate means months of consistent, honest training. The practical test: if you complete the top of your program's rep ranges two sessions in a row without a miss, you are ready for the next level — moving up is always easier than walking it back.",
      },
    },
    {
      q: {
        ar: "هل أستطيع التبديل بين البرامج؟",
        en: "Can I switch between programs?",
      },
      a: {
        ar: "نعم — والاستمرارية أهم من الكمال: برنامج تلتزم به ثمانية أسابيع يتفوق على برنامج مثالي تهمله بعد أسبوعين. عند التبديل ابدأ بأوزان أقل بنحو 10 إلى 20 بالمئة أسبوعًا واحدًا لتتعلم حركات البرنامج الجديد، ثم عد لتقدمك المعتاد.",
        en: "Yes — and consistency beats perfection: a program you follow for eight weeks outperforms a perfect one you abandon after two. When switching, open with loads about 10-20 percent lighter for a week to learn the new movements, then return to your usual progression.",
      },
    },
    {
      q: {
        ar: "هل أحتاج حسابًا لمتابعة البرامج؟",
        en: "Do I need an account to follow the programs?",
      },
      a: {
        ar: "لا — كل صفحات البرامج تعمل لكل زائر بلا تسجيل، والجداول والشرح وأسئلة كل صفحة في متناول الجميع. الحساب المجاني يخدم ما بعدها: حفظ الخطط التي تولّدها بالذكاء الاصطناعي ومتابعتها من أي جهاز.",
        en: "No — every program page works for any visitor without signup: the schedules, the guidance, and each page's questions are open to all. A free account serves what comes after: saving the plans you generate with AI and reaching them from any device.",
      },
    },
    {
      q: {
        ar: "ما الفرق بين هذه البرامج الجاهزة والمخطط بالذكاء الاصطناعي؟",
        en: "What's the difference between these ready programs and the AI planner?",
      },
      a: {
        ar: "البرامج الجاهزة منهج مجرّب بجدول ثابت وتدرّج موثق — تبدأ به اليوم وتعرف أين ستكون بعد ثمانية أسابيع. والمخطط بالذكاء الاصطناعي يبني جدولًا من مدخلاتك أنت: هدفك ومستواك وأيامك ومعداتك. مسار شائع ناجح: ابدأ ببرنامج جاهز، وولّد نسختك المخصصة حين تحدده أرقامك.",
        en: "The ready programs are proven methodology with a fixed schedule and a documented progression — you start today and know where you land in eight weeks. The AI planner builds a schedule from your own inputs: goal, level, days, and equipment. A common, working route: start with a ready program, then generate your customized version once your numbers are settled.",
      },
    },
  ];
  const hubFaqSchema = getFAQSchema(
    HUB_FAQ.map((f) => ({ q: isAr ? f.q.ar : f.q.en, a: isAr ? f.a.ar : f.a.en })),
  );

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)]">
      <SiteHeader variant="landing" />

      <main className="mx-auto max-w-6xl px-4 py-12 md:py-16">
        {/* Owner artwork page banner (Phase 127 — 12 header images are PAGE banners) */}
        <PageBanner section="programs" className="mb-10" />

        {/* Header */}
        <div className="text-center">
          <h1 className="text-3xl font-semibold tracking-tight md:text-5xl">
            {isAr ? "برامج التدريب" : "Workout Programs"}
          </h1>
          <p className="mx-auto mt-3 max-w-md text-base font-normal text-[var(--muted-foreground)] md:text-lg">
            {isAr
              ? "برامج تدريبية جاهزة لكل المستويات والأهداف — في المنزل أو النادي الرياضي أو بمعدات بسيطة."
              : "Ready-to-use training programs for all levels and goals — home, gym, or minimal equipment."}
          </p>

          {/* THIN-PAGE ENRICHMENT (SEO/GEO Phase 3, owner order 2026-12-29 —
              audit P1-6: /programs measured 866 words): the selection
              methodology the hub was missing (the same class of intro the
              tools hub gained in PRIORITY-PAGES Improvement 5) — how to
              pick by equipment, level, and days/week, plus what every
              program below actually contains. Real guidance, not padding. */}
          <p className="mx-auto mt-4 max-w-2xl text-sm font-normal leading-relaxed text-[var(--muted-foreground)] md:text-base">
            {isAr
              ? "اختر برنامجك بثلاثة قرارات بالترتيب: المعدات المتاحة لديك فعلًا (لا وزنًا إطلاقًا، دمبلان، أو نادٍ كامل) — ثم مستواك الصادق لا المأمول (مبتدئ يعني أنك تتعلم الحركات الآن، لا أنها صارت سهلة) — ثم عدد الأيام التي تلتزم بها أسبوعيًا (برنامج ثلاثي أيام يُنفَّذ أفضل من خماسي يُكسر). كل برنامج أدناه يفتح على جدوله الأسبوعي كاملًا: كل تمرين فيه ينفتح على صفحته المستقلة بالشرح والفيديو والأداء الصحيح، وكل يوم قابل للزرع في مخطط تمارينك أنت — فابدأ جاهزًا ثم عدّل على مقاسك."
              : "Pick your program with three decisions in order: the equipment you actually have (none, a pair of dumbbells, or a full gym) — then your honest level, not the hoped-for one (beginner means you are learning the movements now, not that they have become easy) — then the days per week you will truly keep (a three-day program executed beats a five-day one broken). Every program below opens on its full weekly schedule: each exercise inside links to its standalone page with the setup, the video, and the honest cues, and every day can be planted into your own workout planner — start ready-made, then adjust to your measure."}
          </p>
          {/* FINAL-CORRECTIVE-REVIEW (2026-12-11, owner order §3): the
              programs hub carries a direct entry to the manual workout
              planner — every program detail page already plants its days
              via «Start this program» (ProgramDetailClient); the hub
              surface itself had no planner link. The planner's source
              grid already links back here (the round trip). Bilingual
              (AR/EN mirrors share this page) and a real crawlable <Link>. */}
          <p className="mt-4">
            <Link
              href={isAr ? "/ar/workout-planner" : "/workout-planner"}
              className="inline-flex items-center rounded-full border border-[var(--edge)] bg-[var(--card)] px-4 py-2 text-sm font-medium transition-colors hover:border-[var(--chrome-edge)]"
            >
              {isAr
                ? "ابدأ أيًا منها في خطة تمرينك — افتح مخطط التمارين"
                : "Start any of them in your own plan — open the Workout Planner"}
            </Link>
          </p>
        </div>

        {/* Search + Filters */}
        <div className="mt-10 space-y-4">
          {/* Search */}
          <div className="relative">
            <svg
              className="absolute start-3 top-1/2 h-5 w-5 -translate-y-1/2 text-[var(--muted-foreground)]"
              viewBox="0 0 20 20"
              fill="currentColor"
            >
              <path fillRule="evenodd" d="M9 3.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11zM2 9a7 7 0 1112.452 4.391l3.328 3.329a.75.75 0 11-1.06 1.06l-3.329-3.328A7 7 0 012 9z" clipRule="evenodd" />
            </svg>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isAr ? "ابحث عن برنامج..." : "Search programs..."}
              className="w-full rounded-full border border-[var(--edge)] bg-[var(--tint)] ps-11 pe-4 py-3 text-base font-normal outline-none focus:border-[var(--chrome-edge)]"
            />
          </div>

          {/* Location pills */}
          <div>
            <p className="mb-2 text-xs font-medium text-[var(--muted-foreground)]">
              {isAr ? "مكان التمرين" : "Workout Location"}
            </p>
            <div className="flex flex-wrap gap-2">
              {locations.map((loc) => (
                <button
                  key={loc}
                  onClick={() => setLocation(loc)}
                  className={`rounded-full px-4 py-2 text-sm font-normal transition-all ${
                    location === loc
                      ? "bg-[var(--text)] text-[var(--bg)]"
                      : "bg-[var(--tint)] text-[var(--muted-foreground)] hover:text-[var(--text)]"
                  }`}
                >
                  {loc === "all"
                    ? isAr ? "الكل" : "All"
                    : `${isAr ? LOCATION_LABELS[loc].ar : LOCATION_LABELS[loc].en}`}
                </button>
              ))}
            </div>
          </div>

          {/* Level + Goal filters */}
          <div className="flex flex-wrap gap-4">
            <div className="flex-1 min-w-[180px]">
              <label className="mb-1.5 block text-xs font-medium text-[var(--muted-foreground)]">
                {isAr ? "المستوى" : "Level"}
              </label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value as ProgramLevel | "all")}
                className="w-full rounded-xl border border-[var(--edge)] bg-[var(--card)] px-3 py-2 text-sm font-normal outline-none focus:border-[var(--chrome-edge)]"
              >
                {levels.map((lv) => (
                  <option key={lv} value={lv}>
                    {lv === "all"
                      ? isAr ? "كل المستويات" : "All levels"
                      : isAr ? LEVEL_LABELS[lv].ar : LEVEL_LABELS[lv].en}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex-1 min-w-[180px]">
              <label className="mb-1.5 block text-xs font-medium text-[var(--muted-foreground)]">
                {isAr ? "الهدف" : "Goal"}
              </label>
              <select
                value={goal}
                onChange={(e) => setGoal(e.target.value as ProgramGoal | "all")}
                className="w-full rounded-xl border border-[var(--edge)] bg-[var(--card)] px-3 py-2 text-sm font-normal outline-none focus:border-[var(--chrome-edge)]"
              >
                {goals.map((g) => (
                  <option key={g} value={g}>
                    {g === "all"
                      ? isAr ? "كل الأهداف" : "All goals"
                      : isAr ? GOAL_LABELS[g].ar : GOAL_LABELS[g].en}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Results count */}
        <p className="mt-6 text-sm font-normal text-[var(--muted-foreground)]">
          {filtered.length} {isAr ? "برنامج" : "programs"}
        </p>

        {/* Programs grid */}
        {filtered.length === 0 ? (
          <div className="marble-card mt-10 p-12 text-center">
            <p className="text-base font-normal text-[var(--muted-foreground)]">
              {isAr ? "لا توجد برامج مطابقة لبحثك" : "No programs match your search"}
            </p>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((program) => (
              <a
                key={program.slug}
                href={`${base}/${program.slug}`}
                className="marble-card group overflow-hidden transition-transform duration-300 hover:-translate-y-0.5"
              >
                {/* Image */}
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-[var(--card)]">
                  <Image
                    src={program.image}
                    alt={isAr ? program.imageAltAr : program.imageAltEn}
                    fill
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                    loading="lazy"
                  />
                </div>
                {/* Content */}
                <div className="p-5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="seal-chip">
                      {isAr ? LOCATION_LABELS[program.location].ar : LOCATION_LABELS[program.location].en}
                    </span>
                    <span className="seal-chip">
                      {isAr ? LEVEL_LABELS[program.level].ar : LEVEL_LABELS[program.level].en}
                    </span>
                  </div>
                  <h3 className="mt-2 text-lg font-semibold tracking-tight">
                    {isAr ? program.nameAr : program.nameEn}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs font-normal text-[var(--muted-foreground)]">
                    {isAr ? program.descriptionAr : program.descriptionEn}
                  </p>
                  <div className="mt-3 flex items-center gap-3 text-xs font-normal text-[var(--muted-foreground)]">
                    <span>{program.durationWeeks} {isAr ? weeksUnitAr(program.durationWeeks) : "weeks"}</span>
                    <span>·</span>
                    <span>{program.daysPerWeek} {isAr ? "أيام/أسبوع" : "days/week"}</span>
                  </div>
                  <p className="chrome-text mt-3 text-sm font-semibold">
                    {isAr ? "اعرف أكثر ›" : "Learn more ›"}
                  </p>
                </div>
              </a>
            ))}
          </div>
        )}

        {/* PRIORITY-PAGES-2 (2026-10-19, audit §D-2 hub gap): the
            how-to-choose guidance the hub never had (measured: no visible
            H2 beyond the card badges). Three steps matching the filters
            above, then the hub FAQ. */}
        <section className="mt-14">
          <h2 className="text-xl font-semibold tracking-tight">
            {isAr ? "كيف تختار برنامجك؟" : "How to choose your program"}
          </h2>
          <p className="mt-3 text-base font-normal leading-relaxed text-[var(--muted-foreground)]">
            {isAr
              ? "ثلاثة أسئلة بالترتيب تقودك إلى برنامجك: أين ستتمرن (المنزل بلا معدات، أو بدمبل، أو نادٍ كامل)؛ وكم يومًا يمنحه أسبوعك بصدق (برنامج ثلاثة أيام تلتزم به يتفوق على ستة لا تلحق به)؛ ثم هدفك — قوة أو تضخيمًا أو حرقًا أو لياقة عامة. ومنظّم البحث أعلاه يقرأ اختياراتك الثلاثة ويقصّ القائمة نيابة عنك."
              : "Three questions in order lead you to your program: where you will train (home with nothing, home with dumbbells, or a full gym); how many days your week honestly gives (a three-day program you keep beats a six-day one you cannot); then your goal — strength, muscle, fat loss, or general fitness. The search organizer above reads all three and shortens the list for you."}
          </p>
          <p className="mt-3 text-base font-normal leading-relaxed text-[var(--muted-foreground)]">
            {isAr
              ? "وكل صفحة برنامج تحمل ما تحتاجه للبدء: الجدول الأسبوعي كاملًا بالتمارين والمجموعات والتكرارات والراحة، وتدرّج الحمل بالأرقام (من أين تبدأ وكم تضيف ومتى تثبّت)، وقسم «لمن هذا البرنامج ولمن ليس»، وأسئلة القرار الخاصة به."
              : "And every program page carries what you need to start: the full weekly schedule with exercises, sets, reps, and rest; the load progression in numbers (where to start, what to add, when to hold); the honest for-whom and not-for-whom card; and that program's decision questions."}
          </p>
        </section>

        {/* PRIORITY-PAGES-2: the hub FAQ (same array as the JSON-LD above). */}
        <section className="mt-10">
          <h2 className="text-xl font-semibold tracking-tight">
            {isAr ? "أسئلة شائعة حول البرامج" : "Workout programs FAQ"}
          </h2>
          <div className="mt-4 space-y-4">
            {HUB_FAQ.map((f) => (
              <div key={f.q.en} className="marble-card p-5">
                <h3 className="text-sm font-semibold text-[var(--text)]" dir="auto">
                  {isAr ? f.q.ar : f.q.en}
                </h3>
                <p className="mt-1.5 text-sm font-normal leading-relaxed text-[var(--muted-foreground)]" dir="auto">
                  {isAr ? f.a.ar : f.a.en}
                </p>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* PRIORITY-PAGES-2: hub FAQ as FAQPage JSON-LD — client components
          SSR, so this ships in the server HTML of each language route
          (AR mirror renders this component with lang="ar" → Arabic
          schema on /ar/programs). */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(hubFaqSchema) }}
      />


      {/* Access-point fix (2026-09-14): shared marble footer — this
          public page now carries the same persistent link grid as the
          homepage (SiteFooter component). */}
      <SiteFooter />
    </div>
  );
}