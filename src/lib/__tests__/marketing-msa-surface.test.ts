import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { scanArabicDialect, scanLatinContamination } from "@/lib/blog-msa";

/**
 * PHASE 178 (§12.42) — marketing-surface MSA law. The 2026-09-12 live
 * content audit found the two highest-authority Arabic marketing pages
 * (/ar/evo — 12 STRONG Egyptian markers, /ar — 5) plus coaching/
 * memberships FAQ copy written in Egyptian dialect while the whole blog
 * + tools surface rides the Pan-Arab MSA law 175/176. The owner approved
 * unification; these guards keep the marketing surface MSA forever.
 *
 * Same tokenizer as tool-msa-surface.test.ts (comments stripped — law
 * TEXTS quoting dialect examples can never false-positive; string
 * literals with Arabic feed the scanners; EN-only literals are skipped
 * for Latin; ${...} interpolation is code, not copy).
 */

const MARKETING_SURFACE_FILES = [
  // EVO landing (shared by /evo and /ar/evo — the AR mirror re-exports)
  "src/app/(en)/evo/page.tsx",
  // Homepage landing (shared by / and /ar)
  "src/components/views/LandingView.tsx",
  // SEO-P1-6 (frame 315): the homepage's client islands carry the same
  // marketing literals that used to live inline in the view (moved
  // verbatim) — the scanner follows the text to its new files.
  "src/components/views/LandingViewIslands.tsx",
  "src/components/views/LandingViewDynamicIslands.tsx",
  // Memberships (FAQ + tier copy — the §12.41-هـ pending item, now MSA)
  "src/app/(en)/memberships/page.tsx",
  // Coaching landing (EVO FAQ + program copy)
  "src/app/(en)/coaching/page.tsx",
  // Phase 193 (§12.50-B3): the two B2B/B2C marketing surfaces converted
  // from full-Egyptian copy to Pan-Arab MSA in the same pass.
  "src/components/views/AffiliateProgramView.tsx",
  "src/app/(en)/for-coaches/page.tsx",
  "src/app/(en)/for-coaches/content.ts",
  // Phase 193 (§12.50-B3): the tools hub + the foods hub intro are public marketing
  // headlines too (كوبساتك / شوف الماكروز findings).
  "src/app/(en)/tools/page.tsx",
  "src/components/foods/FoodsExplorer.tsx",
  // Phase 194 (Copy Refinement Pass): the remaining public surfaces
  // converted to MSA — the food detail CTA, programs empty state,
  // contact hero, the floating EVO widget (public on every page), the
  // auth/checkout funnel, and the for-coaches AR mirror metadata.
  "src/app/(en)/foods/[slug]/FoodDetailClient.tsx",
  "src/app/(en)/programs/page.tsx",
  "src/components/views/ContactView.tsx",
  "src/components/EvoFloatingWidget.tsx",
  "src/components/views/AuthView.tsx",
  "src/app/(en)/for-coaches/register/page.tsx",
  "src/app/(ar)/ar/for-coaches/layout.tsx",
  "src/app/(ar)/ar/for-coaches/register/layout.tsx",
  // PHASE 204 (owner order 2026-09-15 — internal-pages MSA cleanup): the
  // program library data + program detail CTA, the affiliate share
  // templates + toolkit UI, the static pages (about/terms/faq visible
  // copy), the FAQ JSON-LD source, and the foods-library labels joined
  // the law — the whole public non-blog surface is MSA-guarded now.
  "src/lib/workout-programs.ts",
  "src/app/(en)/programs/[slug]/ProgramDetailClient.tsx",
  // NOTE: src/lib/affiliate-content.ts is deliberately NOT in the scanned
  // manifest — its escapeHtml() quote-regexes desync the naive string
  // tokenizer (pre-existing). It stays guarded by the raw Phase 204
  // banned-phrase canary below.
  "src/components/views/AffiliateToolkit.tsx",
  "src/components/views/StaticPageView.tsx",
  // SITE-CONTENT-281: the extracted copy sources are marketing surfaces
  // (the same text that used to live inline in the views, verbatim).
  "src/lib/site-content/static-pages.ts",
  "src/lib/site-content/home.ts",
  "src/lib/faq-content.ts",
  // ORGANIC-GROWTH-P0-E (2026-11-19, roadmap 10 field 4): the affiliate
  // FAQ copy moved from AffiliateProgramView's inline getCopy to the
  // single-source module src/lib/affiliate-faq.ts (view renders + both
  // language layouts emit FAQPage JSON-LD) — the scanner follows the
  // text to its new file (the SITE-CONTENT-281 pattern; same as
  // memberships-faq's move under this manifest's law).
  "src/lib/affiliate-faq.ts",
  // ORGANIC-GROWTH-P1-G (2026-11-20, roadmap 10 §P1-G): the affiliate
  // recruitment kit (partner segments + outreach templates) lives in its
  // own single-source module rendered by AffiliateProgramView — the
  // scanner follows the AR text to its new file (same pattern).
  "src/lib/affiliate-kit.ts",
  // ORGANIC-GROWTH-P1-A (2026-11-20, roadmap 10 / 09-§3.1): the /evo and
  // /coaching GEO direct-answer blocks live in their own single-source
  // modules (the pages render them) — same SITE-CONTENT-281 pattern: the
  // scanner follows the AR text to its new file.
  "src/lib/evo-geo-answer.ts",
  "src/lib/coaching-geo-answer.ts",
  "src/lib/tools-shared.ts",
  "src/lib/foods-shared.ts",
  "src/components/foods/FoodsFilters.tsx",
  // PHASE 205 (owner order 2026-09-15 — Final Internal Copy Audit): the
  // collections/equipment/muscles hub depth content, the AR foods mirror
  // (metadata + breadcrumb JSON-LD), the external-plan text renderer, and
  // the site-wide SEO description joined the MSA law. NOTE:
  // src/lib/exercises.ts stays OUT of this manifest — its 8 legitimate
  // MSA «حاجة» (need) hits exceed the weak<5 tolerance; it is guarded by
  // the dedicated no-cjk-contamination test instead.
  "src/lib/hub-collections.ts",
  "src/lib/hub-depth-collections.ts",
  "src/lib/hub-depth-equipment.ts",
  "src/lib/hub-depth-muscles.ts",
  "src/lib/hub-depth.ts",
  "src/app/(ar)/ar/foods/page.tsx",
  "src/app/(ar)/ar/foods/[slug]/page.tsx",
  "src/lib/external-plan-text.ts",
  "src/lib/seo.ts",
  // PHASE 205 round 2 (live production verification caught the prefixed
  // «الأكلة/أكلة» forms the word-boundary audit list missed): the foods
  // explorer counts/filters, the bottom promo cluster, the meal-planner
  // page + AR metadata, and the EVO chat local-fallback copy joined too.
  "src/app/(en)/meal-planner/page.tsx",
  "src/app/(ar)/ar/meal-planner/layout.tsx",
  "src/components/PageBottomPromo.tsx",
  "src/app/api/ai/chat/route.ts",
  // PHASE 205 round 3 (production sweep caught the library-strip +
  // visible-breadcrumb + keywords leftovers): OtherTools (the libraries
  // cluster strip on tool/planner pages) and the AR for-coaches metadata.
  "src/components/OtherTools.tsx",
  "src/app/(ar)/ar/for-coaches/layout.tsx",
] as const;

const AR_RUN = /[\u0600-\u06FF]/;

interface SurfaceCopy {
  arLiterals: string[];
  dialectText: string;
}

function extractCopy(src: string): SurfaceCopy {
  let out = "";
  const literals: string[] = [];
  let buf = "";
  let inString: '"' | "'" | "`" | null = null;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    const next = i + 1 < src.length ? src[i + 1] : "";
    if (inString) {
      if (c === "\\") {
        buf += c + next;
        i++;
        continue;
      }
      if (c === inString) {
        if (buf) literals.push(buf);
        buf = "";
        inString = null;
        out += " ";
        continue;
      }
      buf += c;
      continue;
    }
    if (c === "/" && next === "/") {
      while (i < src.length && src[i] !== "\n") i++;
      out += " ";
      continue;
    }
    if (c === "/" && next === "*") {
      i += 2;
      while (i < src.length && !(src[i] === "*" && src[i + 1] === "/")) i++;
      i++;
      out += " ";
      continue;
    }
    if (c === '"' || c === "'" || c === "`") {
      inString = c;
      continue;
    }
    out += c;
  }
  const arLiterals = literals.filter((l) => AR_RUN.test(l));
  return { arLiterals, dialectText: out + "\n" + literals.join("\n") };
}

function loadSurface(rel: string): SurfaceCopy {
  return extractCopy(readFileSync(rel, "utf8"));
}

describe("marketing-surface MSA (Phase 178 — §12.42)", () => {
  it.each(MARKETING_SURFACE_FILES)(
    "dialect law 175: %s — zero STRONG markers, fewer than 5 weak",
    (rel) => {
      const { dialectText } = loadSurface(rel);
      const scan = scanArabicDialect(dialectText);
      expect(
        scan.strong,
        `strong dialect markers: ${JSON.stringify(scan.strongHits)}`,
      ).toBe(0);
      expect(
        scan.weak,
        `weak dialect markers: ${JSON.stringify(scan.weakHits)}`,
      ).toBeLessThan(5);
    },
  );

  it.each(MARKETING_SURFACE_FILES)(
    "marketing Latin law: %s — no bare 'vs' / 'limits' inside Arabic copy",
    (rel) => {
      // The audit's two Latin-in-Arabic finds on the marketing surface:
      // «EVO للزوار vs EVO للمشتركين» and «الزوار بـ limits» — the MSA
      // rewrite uses «مقابل» and «بحدود استخدام». Pin both classes.
      const { arLiterals } = loadSurface(rel);
      const offenders = arLiterals.filter((l) =>
        /\b(?:vs|limits?)\b/i.test(l.replace(/\$\{[^}]*\}/g, " ")),
      );
      expect(
        offenders,
        `bare Latin "vs"/"limits" in Arabic copy: ${JSON.stringify(offenders)}`,
      ).toEqual([]);
    },
  );

  it("EVO page: the hero/subtitle copy is MSA, not dialect (the live finding)", () => {
    const src = readFileSync("src/app/(en)/evo/page.tsx", "utf8");
    // The exact dialect phrases the live audit found on /ar/evo — none
    // of them may return in ANY string literal.
    for (const banned of [
      "مش مجرد شات بوت",
      "عشان يساعدك",
      "بيرد على أسئلتك",
      "إزاي EVO",
      "بيشتغل",
      "دلوقتي",
      "مفيش زيادة",
      "شوف الباقات",
    ]) {
      expect(src, `dialect phrase returned: "${banned}"`).not.toContain(banned);
    }
  });

  it("LandingView: the CTA/FAQ dialect phrases stay dead (the live finding)", () => {
    // SEO-P1-6: the homepage surface spans the view + both islands
    // files — the ban covers every file (the readBoth pattern).
    const src =
      readFileSync("src/components/views/LandingView.tsx", "utf8") +
      readFileSync("src/components/views/LandingViewIslands.tsx", "utf8") +
      readFileSync("src/components/views/LandingViewDynamicIslands.tsx", "utf8");
    for (const banned of [
      "دلوقتي مجانًا",
      "مالكش عذر",
      "علشان تفتح",
      "اللي عايزين",
      "كام عدد",
      "أكتر من 868",
      "أيوه بالكامل",
    ]) {
      expect(src, `dialect phrase returned: "${banned}"`).not.toContain(banned);
    }
  });

  it("memberships/coaching FAQ: the documented §12.41-هـ dialect stays dead", () => {
    const memberships = readFileSync("src/app/(en)/memberships/page.tsx", "utf8");
    const coaching = readFileSync("src/app/(en)/coaching/page.tsx", "utf8");
    for (const banned of ["مفيش تجربة مجانية", "هتفضل شغالة", "لو ما جدّدتش"]) {
      expect(memberships, `dialect phrase returned: "${banned}"`).not.toContain(banned);
    }
    for (const banned of ["مش مجرد شات بوت", "بتتبني", "وتقدر تطلب", "بكل حاجة"]) {
      expect(coaching, `dialect phrase returned: "${banned}"`).not.toContain(banned);
    }
  });

  // PHASE 193 (§12.50-B3) — the scanner missed b-prefixed Egyptian verbs
  // and a few lexical items; every phrase REMOVED in the copy audit is
  // pinned dead here (the canary law: removed copy never returns).
  it("Phase 193 copy audit: the removed Egyptian phrases stay dead across the marketing surface", () => {
    const surfaces: Record<string, string[]> = {
      // Phase 193 lists — extended in Phase 194 with the phrases removed by
      // the Copy Refinement Pass (merged per-file; no duplicate keys).
      "src/app/(en)/coaching/page.tsx": ["بيحلل الأنماط", "إيه اللي شغال", "بيستناك", "ابدأ تحوّلي", "المدربين حقيقيين", "كل أداة محتاجها", "EVO معاك", "بتتعدل مع تقدمك"],
      "src/components/views/LandingView.tsx": ["اختار وابدأ", "قبل ما تاكلها", "ابني بيزنسك", "بدون تخطيط زيادة", "10 دولار بس", "تعرّف على مدربينا المعتمدين", "كوتش بيتابعك", "أسعارك إيدك", "أدوات المنصة معاك", "شغال معاك", "صفر٪ عمولة", "Your complete fitness platform.", "منصتك الرياضية المتكاملة."],
      // SEO-P1-6: the moved homepage literals carry the same ban into
      // the islands files (no weakening — banned in EVERY surface file).
      "src/components/views/LandingViewIslands.tsx": ["اختار وابدأ", "قبل ما تاكلها", "ابني بيزنسك", "بدون تخطيط زيادة", "10 دولار بس", "تعرّف على مدربينا المعتمدين", "كوتش بيتابعك", "أسعارك إيدك", "أدوات المنصة معاك", "شغال معاك", "صفر٪ عمولة", "Your complete fitness platform.", "منصتك الرياضية المتكاملة."],
      "src/components/views/LandingViewDynamicIslands.tsx": ["اختار وابدأ", "قبل ما تاكلها", "ابني بيزنسك", "بدون تخطيط زيادة", "10 دولار بس", "تعرّف على مدربينا المعتمدين", "كوتش بيتابعك", "أسعارك إيدك", "أدوات المنصة معاك", "شغال معاك", "صفر٪ عمولة", "Your complete fitness platform.", "منصتك الرياضية المتكاملة."],
      "src/app/(en)/tools/page.tsx": ["كوبساتك", "شوف الماكروز"],
      "src/components/foods/FoodsExplorer.tsx": ["شوف السعرات", "اللي محتاجها"],
      "src/components/views/AffiliateProgramView.tsx": ["مفيش معالجة دفعات", "إزاي بيشتغل", "لمين ده مناسب", "بتاعك", "هتلاقي رابط"],
      "src/app/(en)/for-coaches/page.tsx": ["اقبض بنفسك", "ضيف عملاءك", "شوف العضويات", "يستهل يشتغل", "عايز مميزات", "بيتم من محفظتك", "كوتش بيتابع عميله", "0% Commission — fixed fee only"],
      "src/app/(en)/for-coaches/content.ts": ["بتدفع", "مين اللي", "إزاي بحصّل", "إيه اللي بيدفعه", "هيبقوا تابعين", "تقدر تشترك"],
      "src/lib/i18n.tsx": ["2 meal + 2 exercise swaps / day", "Unlimited daily swaps"],
      // Phase 194 — the newly-converted surfaces pin their removed phrases:
      "src/app/(en)/foods/[slug]/FoodDetailClient.tsx": ["عايز توصل", "دوس على زرار", "عايز خطة وجبات"],
      "src/app/(en)/for-coaches/register/page.tsx": ["بنحوّلك دلوقتي", "عندك حساب بالفعل"],
      "src/app/(ar)/ar/for-coaches/layout.tsx": ["في إيدك", "بتحددها", "إنت اللي"],
      "src/components/views/AuthView.tsx": ["عشان تكمّل", "هترجع تلقائيًا"],
      "src/components/EvoFloatingWidget.tsx": ["إزاي أعمل", "عايز برنامج", "جرب تاني", "عشان تكمل"],
      "src/app/(en)/programs/page.tsx": ["مفيش برامج"],
      "src/components/views/ContactView.tsx": ["ابعتلنا رسالة وهنرد"],
      "src/app/(en)/evo/page.tsx": ["وتستمر معك على كل جهاز", "يتذكّر وزنك وهدفك وتقدّمك"],
    };
    for (const [rel, bannedList] of Object.entries(surfaces)) {
      const src = readFileSync(rel, "utf8");
      for (const banned of bannedList) {
        expect(src, `${rel}: removed phrase returned: "${banned}"`).not.toContain(banned);
      }
    }
  });

  // PHASE 193 — claims-accuracy canaries (the P0 findings): fabricated
  // testimonials and the «500+ clients» claim must never return, and the
  // dead wrong i18n swap claims stay deleted.
  it("Phase 193 claims honesty: no fabricated testimonials / client counts / wrong swap limits", () => {
    const coaching = readFileSync("src/app/(en)/coaching/page.tsx", "utf8");
    for (const banned of [
      "randomuser.me",
      "500+ clients",
      "+500 عميل",
      "Real results",
      "نتائج حقيقية",
      "Lost 12kg in 3 months",
      "testimonialsData",
      "TestimonialCard",
    ]) {
      expect(coaching, `fabricated-claim string returned: "${banned}"`).not.toContain(banned);
    }
    const i18n = readFileSync("src/lib/i18n.tsx", "utf8");
    for (const banned of ["feat.swaps2", "feat.swapsUnlimited"]) {
      expect(i18n, `dead wrong-claims key returned: "${banned}"`).not.toContain(banned);
    }
  });

  // PHASE 195 (owner directive — numbers-as-proof + swaps clarity): (1) the
  // tools count is 8 (not 5) and the homepage derives ALL content-volume
  // numbers from the shared verified constants — the hardcoded literals may
  // not return; (2) bare «swaps» wording that could read as a full plan
  // regeneration is replaced with «meal/exercise swaps» everywhere the
  // limits are shown; (3) "+" marks content volume ONLY — membership limits
  // never carry it.
  it("Phase 195: dynamic counts + swaps clarity canaries across the marketing surface", () => {
    const surfaces: Record<string, string[]> = {
      "src/components/views/LandingView.tsx": [
        "8830",
        "8162",
        "5 حاسبات",
        "6 تبديلات أسبوعيًا",
        "6 تبديلات أسبوعياً",
        "3 تبديلات/أسبوع",
        "6 تبديلات/أسبوع",
        "3 swaps/week",
        "6 swaps/week",
        "868+ تمرين\"",
        "868+ EXERCISES\"",
        "8830+ صنفًا",
        "8,830+ FOODS\"",
        "8,162+ صنفًا",
        "8,162+ FOODS\"",
      ],
      // SEO-P1-6: the moved homepage literals carry the same ban into
      // the islands files (no weakening).
      "src/components/views/LandingViewIslands.tsx": [
        "8830",
        "8162",
        "5 حاسبات",
        "6 تبديلات أسبوعيًا",
        "6 تبديلات أسبوعياً",
        "3 تبديلات/أسبوع",
        "6 تبديلات/أسبوع",
        "3 swaps/week",
        "6 swaps/week",
        "868+ تمرين\"",
        "868+ EXERCISES\"",
        "8830+ صنفًا",
        "8,830+ FOODS\"",
        "8,162+ صنفًا",
        "8,162+ FOODS\"",
      ],
      "src/components/views/LandingViewDynamicIslands.tsx": [
        "8830",
        "8162",
        "5 حاسبات",
        "6 تبديلات أسبوعيًا",
        "6 تبديلات أسبوعياً",
        "3 تبديلات/أسبوع",
        "6 تبديلات/أسبوع",
        "3 swaps/week",
        "6 swaps/week",
        "868+ تمرين\"",
        "868+ EXERCISES\"",
        "8830+ صنفًا",
        "8,830+ FOODS\"",
        "8,162+ صنفًا",
        "8,162+ FOODS\"",
      ],
      "src/lib/memberships.ts": [
        "8830",
        "8162",
        "5 حاسبات",
        "5 free fitness calculators",
        "EVO: 3 تبديلات/أسبوع",
        "EVO: 6 تبديلات/أسبوع",
        "EVO: 3 swaps/week",
        "EVO: 6 swaps/week",
        "قاعدة بيانات الأكلات",
        "feature: \"EVO: تبديلات\"",
        "featureEn: \"EVO: Swaps\"",
      ],
      "src/app/(en)/memberships/layout.tsx": ["6 swaps/week"],
      "src/lib/faq-content.ts": ["3 swaps/week", "3 استبدالات", "كم عدد الاستبدالات", "ويقترح تبديلات ذكية. متاح"],
      "src/components/views/StaticPageView.tsx": [
        "3 swaps/week",
        "6 swaps/week",
        "3 تبديلات/أسبوع",
        "6 تبديلات/أسبوع",
        "3 تبديلات أسبوعياً",
        "6 تبديلات أسبوعياً",
        "8830",
        "8162",
        "868-exercise",
        "8,830-food",
        "كم تبديل أسبوعياً",
        "heading: \"Swaps\"",
        "heading: \"التبديلات\"",
      ],
      "src/lib/comparisons.ts": [
        "six free fitness calculators",
        "all six calculators",
        "six free calculators",
        "ست حاسبات",
        "doubles plan limits",
        "يُضاعف حدود الخطط",
        "8,830-food",
        "868-exercise",
        "(868 exercises)",
        "(868 تمرينًا)",
        "alkemosValue: \"868 exercises\"",
        "8,830 طعام",
      ],
      "src/lib/seo.ts": ["8830", "8162"],
    };
    for (const [rel, bannedList] of Object.entries(surfaces)) {
      const src = readFileSync(rel, "utf8");
      for (const banned of bannedList) {
        expect(src, `${rel}: Phase 195 phrase returned: "${banned}"`).not.toContain(banned);
      }
    }
    // (4) The dynamic contract: the homepage derives its numbers from
    // the shared constants (grow automatically with data).
    // HOME-REBUILD-258 (owner directive 2026-09-24): the PROOF STRIP
    // carries the platform's auditable numbers — exercises (EX_PLUS),
    // foods (FOODS_PLUS), and the tools count (TOOLS_COUNT, the
    // "no account needed" hook). The old TOOLS_PLUS constant stays off
    // the homepage (the raw "8+" claim chip remains retired).
    const landing = readFileSync("src/components/views/LandingView.tsx", "utf8");
    for (const required of ["EX_PLUS", "FOODS_PLUS", "TOOLS_COUNT"]) {
      expect(landing, `dynamic count constant missing: ${required}`).toContain(required);
    }
    expect(landing, "the retired TOOLS_PLUS chip must not return").not.toContain("TOOLS_PLUS");
    // (5) The tools hub + memberships consume the single source.
    const toolsPage = readFileSync("src/app/(en)/tools/page.tsx", "utf8");
    expect(toolsPage).toContain('from "@/lib/tools-shared"');
    const memberships = readFileSync("src/lib/memberships.ts", "utf8");
    expect(memberships).toContain('from "@/lib/tools-shared"');
    // (6) The Memberships page carries the owner's swaps clarification.
    const membershipsPage = readFileSync("src/app/(en)/memberships/page.tsx", "utf8");
    expect(membershipsPage).toContain("دون إعادة إنشاء الخطة كاملة");
    expect(membershipsPage).toContain("never a full plan regeneration");
  });

  // PHASE 196 (owner directive — copy micro-fixes): the four error classes
  // may not return: (1) a bare «5 calculators» tools-count phrase on the
  // homepage (the count is 8+ — the «eight free tools — five calculators
  // (…)» enumeration lives only in comparisons/llms, never as a count
  // claim); (2) the double-marked «أكثر من 868+» — a count carries EITHER
  // «أكثر من N» OR «N+», never both, and AR/EN stay in the same marking;
  // (3) user-facing copy of the RETIRED weekly generation cap (1+1 / 2+2 —
  // the unified monthly pool is the only truth; memberships.ts keeps the
  // historical code comment, which is not copy); (4) copy implying EVO
  // belongs to Coaching alone (EVO is part of every membership — coaching
  // includes it in full, zero entitlement change).
  it("Phase 196: tools-count + count-marking + retired weekly cap + EVO-ownership canaries", () => {
    const surfaces: Record<string, string[]> = {
      "src/components/views/LandingView.tsx": [
        "the 5 calculators",
        "الحاسبات الخمس",
        "5 حاسبات",
        "أكثر من ${EX_PLUS}",
        "أكثر من 868",
      ],
      // SEO-P1-6: the moved homepage literals carry the same ban into
      // the islands files (no weakening).
      "src/components/views/LandingViewIslands.tsx": [
        "the 5 calculators",
        "الحاسبات الخمس",
        "5 حاسبات",
        "أكثر من ${EX_PLUS}",
        "أكثر من 868",
      ],
      "src/components/views/LandingViewDynamicIslands.tsx": [
        "the 5 calculators",
        "الحاسبات الخمس",
        "5 حاسبات",
        "أكثر من ${EX_PLUS}",
        "أكثر من 868",
      ],
      "src/lib/seo.ts": ["أكثر من 868", "868-exercise"],
      "src/lib/authors.ts": ["868-exercise", "الـ868 تمرينًا"],
      "src/app/(ar)/ar/meal-planner/layout.tsx": ["8830", "8162"],
      "src/app/(en)/ai-workout-planner/page.tsx": ["أكثر من 868"],
      "src/lib/blog-category-content.ts": ["868 تمريناً", "868 entries"],
      "src/app/(en)/coaching/page.tsx": [
        "not a separate subscription",
        "لا اشتراك منفصل",
        "جزء من باقة الكوتشينج",
      ],
    };
    for (const [rel, bannedList] of Object.entries(surfaces)) {
      const src = readFileSync(rel, "utf8");
      for (const banned of bannedList) {
        expect(src, `${rel}: Phase 196 phrase returned: "${banned}"`).not.toContain(banned);
      }
    }
    // (3) The RETIRED weekly generation cap (1+1 / 2+2) may never appear on
    // a user-facing marketing surface.
    for (const rel of [
      "src/components/views/LandingView.tsx",
      "src/app/(en)/memberships/layout.tsx",
      "src/lib/faq-content.ts",
      "src/components/views/StaticPageView.tsx",
      "src/lib/site-content/static-pages.ts",
      "src/lib/site-content/home.ts",
      "src/lib/comparisons.ts",
    ]) {
      const src = readFileSync(rel, "utf8");
      for (const banned of ["1+1", "2+2", "weekly cap"]) {
        expect(src, `${rel}: retired weekly-cap phrase returned: "${banned}"`).not.toContain(banned);
      }
    }
    // (4) The unified EVO-ownership message: the coaching page carries the
    // every-membership fact in BOTH languages.
    const coaching = readFileSync("src/app/(en)/coaching/page.tsx", "utf8");
    expect(coaching).toContain("part of every Alkemos membership");
    expect(coaching).toContain("جزء من كل عضويات Alkemos");
  });

  // PHASE 197 (owner directive — competitor comparison tables refresh):
  // the three /compare pages + the shared comparisons.ts data must carry
  // only VERIFIED-CURRENT competitor facts (re-verified 2026-09-14 against
  // the competitors' own pages) and must reflect the CURRENT Alkemos
  // service set (8 free tools · 868+/8,830+ libraries · Coaching) — stale
  // numbers and unverified claims may never return.
  it("Phase 197: competitor-comparison accuracy + Alkemos service coverage canaries", async () => {
    const src = readFileSync("src/lib/comparisons.ts", "utf8");
    // Stale / unverified competitor claims (banned):
    for (const banned of [
      "6 free (calorie", // tools miscount — 8 tools since Phase 195
      "5 calculators", // 2026-09-15 accuracy fix: 4 calculators + water tracker
      "خمس حاسبات", // same miscount in Arabic
      "2,100", // stale ExRx count (2,200+ verified from exrx.net)
      "350M", // stale MFP user count
      "280M", // CONTENT-AUDIT P1-5 (2026-09-28): softened to 200M+ — audit found 280M+ unsourced (estimates range 200–300M)
      "~$95/yr", // stale Freeletics pricing
      "~$150/yr", // stale Freeletics pricing
      "roughly $150/year", // stale Freeletics body claim
      "حوالي $150/سنة", // stale Freeletics body claim (AR)
      "$5/mo ad-free", // unverified ExRx pricing claim
      "$5/month ad-free", // unverified ExRx pricing claim
      "$5/شهر", // unverified ExRx pricing claim (AR)
      "8,830 foods", // content volume always carries "+"
      "8,162 foods", // content volume always carries "+"
      "English + 8 European languages", // stale Freeletics language list
    ]) {
      expect(src, `Phase 197 stale/unverified claim returned: "${banned}"`).not.toContain(banned);
    }
    // Verified-current claims + Alkemos service coverage (required):
    for (const required of [
      "8 free tools (4 calculators, water tracker, meal planner, 2 AI planners)",
      "8,162+ foods",
      "2,200+",
      "200M+",
      "~$80/yr", // Freeletics 12-mo Training Coach (App Store, verified)
      'dataAsOf: "2026-09-15"', // re-verification date on the Phase-197 trio
      "Premium+ tier ($24.99/month or $99.99/year)", // MFP Premium+
      "AI Nutrition Coach (meal plans & recipes — no food tracking)",
    ]) {
      expect(src, `Phase 197 verified claim missing: "${required}"`).toContain(required);
    }
    // P0 SEO audit (2026-09-30): the per-slug dataAsOf pins — the Phase-197
    // trio was live-re-verified 2026-09-15; the Cronometer comparison was
    // web-verified 2026-09-30 (Gold $10.99/mo·$59.99/yr per Sep-2026
    // sources, 80+ micronutrients, ShareASale affiliate). A new comparison
    // MUST be added here with its own verified date before it ships.
    const PINNED_DATA_AS_OF: Record<string, string> = {
      "alkemos-vs-myfitnesspal": "2026-09-15",
      "alkemos-vs-freeletics": "2026-09-15",
      "alkemos-vs-exrx": "2026-09-15",
      "alkemos-vs-cronometer": "2026-09-30",
    };
    // Every comparison covers the personal-coaching + affiliate services of
    // Alkemos (2026-09-15 owner directive — service coverage), and every
    // table row carries bilingual cells (the AR pages render the Ar fields).
    const { COMPARISONS } = await import("@/lib/comparisons");
    for (const c of COMPARISONS) {
      expect(
        c.rows.some((r) => r.labelEn === "Personal coaching" && r.alkemosValue.length > 0),
        `${c.slug}: missing the Personal coaching row`,
      ).toBe(true);
      expect(
        c.rows.some((r) => r.labelEn === "Affiliate program"),
        `${c.slug}: missing the Affiliate program row`,
      ).toBe(true);
      expect(
        PINNED_DATA_AS_OF[c.slug],
        `${c.slug}: no pinned dataAsOf — verify the competitor facts live and pin the date here (Phase-197 law)`,
      ).toBeDefined();
      expect(c.dataAsOf, `${c.slug}: dataAsOf not re-verified`).toBe(PINNED_DATA_AS_OF[c.slug]);
      for (const r of c.rows) {
        expect(
          r.alkemosValueAr.length > 0 && r.competitorValueAr.length > 0,
          `${c.slug} row "${r.labelEn}": missing Arabic cell values`,
        ).toBe(true);
      }
      // Structural EN/AR parity: body sections align 1:1 (headings + counts).
      expect(c.bodyEn.length, `${c.slug}: bodyEn/bodyAr section count drift`).toBe(c.bodyAr.length);
      c.bodyEn.forEach((section, i) => {
        expect(
          section.paragraphs.length,
          `${c.slug}: bodyEn[${i}] paragraph count drift`,
        ).toBe(c.bodyAr[i].paragraphs.length);
      });
      // "+" law: content-volume numbers always carry "+" in table cells
      // (EN and AR cells alike — 2026-09-15 bilingual-cells refresh).
      for (const row of c.rows) {
        for (const value of [row.alkemosValue, row.competitorValue, row.alkemosValueAr, row.competitorValueAr]) {
          if (value.includes("8,830") || value.includes("8,162")) {
            expect(value, `row "${row.labelEn}": food count without "+"`).toContain(value.includes("8,830") ? "8,830+" : "8,162+");
          }
          if (value.includes("868")) {
            expect(value, `row "${row.labelEn}": 868 without "+"`).toContain("868+");
          }
        }
      }
    }
    // Homepage quick-comparison: heterogeneous app classes use honest
    // class-level cells (بعضها/Some) — never a bare assumption ❌.
    // PHASE 202 (owner order 2026-09-15: «قلل لغة الشرح التسويقي» — the
    // homepage quick-comparison table retired with the memberships
    // section, see homepage-adoption.test.ts): the honest-cell law now
    // applies to the /compare tables exclusively — verified by the
    // c.rows loop above over comparisons.ts. The homepage pins below
    // keep the retired table dead (it must not return as inline rows).
    const landing = readFileSync("src/components/views/LandingView.tsx", "utf8");
    expect(landing).not.toContain("appsAr:");
    expect(landing).not.toContain("appsEn:");
    expect(landing).not.toContain("comparisonRows");
  });

  // PHASE 204 (owner order — تنظيف وتوحيد النصوص في الصفحات الداخلية):
  // every phrase removed by the internal-pages cleanup stays dead, and
  // the contradictory «حجز جلسة/Book» framing of the Coaching SUBSCRIPTION
  // (ai-job-processors.ts already bans it in generated CTAs) is pinned
  // dead on the static surfaces too — the service is a subscription you
  // join, never a session you book.
  it("Phase 204: the removed internal-page phrases stay dead (dialect + old claims + terminology)", () => {
    const surfaces: Record<string, string[]> = {
      "src/lib/workout-programs.ts": [
        "الجيم", "اللي ", "عايز", "تمرينة", "الكور", "تعلية",
        "بالوزن الجسم", "في البيت", "بس. مثالي",
      ],
      "src/app/(en)/programs/[slug]/ProgramDetailClient.tsx": [
        "عايز خطة", "ليك؟", "بتعمل خطط",
      ],
      "src/lib/affiliate-content.ts": [
        "بتدور", "الرابط ده", "مفيش", "إيه الأخبار", "حابب", "بتتعمل",
        "بتوريك", "بيحمّسك", "اسكتشات", "بيأثرش", "equipment اللي",
        "affiliate link — أقدر", "رابط affiliate،",
      ],
      "src/components/views/AffiliateToolkit.tsx": [
        "بتاعك", "الرابط ده", "متشاركوش", "هتشوفها", "بتتسجل", "مكان بتعمل",
      ],
      "src/components/views/StaticPageView.tsx": [
        "هل فيه كوتش", "كوتش ذكاء", "شات بوت", "وأكلات (", "من هو EVO",
        "وصول لخطط", "من الكوتش", "الكوتش بمراجعته", "كم يستغرق رؤية نتائج",
      ],
      "src/lib/faq-content.ts": [
        "حجزه", "you can book", "Who is EVO",
      ],
      "src/app/(en)/memberships/page.tsx": [
        "كوتش بشري", "يراجعه الكوتش", 'q: isAr ? "طرق الدفع؟"',
        "Pro يعطيك صلاحيات المنصة",
      ],
      "src/app/(en)/coaching/page.tsx": [
        "من هو EVO", "Who is EVO", "مشفرة على Supabase",
        'q: isAr ? "طرق الدفع؟"', 'q: isAr ? "بياناتي آمنة؟"',
      ],
      "src/app/(en)/evo/page.tsx": ["كوتش ذكاء اصطناعي", "شات بوت"],
      "src/app/(en)/coaches/[slug]/page.tsx": ["Book private coaching"],
      "src/app/(ar)/ar/coaches/[slug]/page.tsx": ["احجز متابعة"],
      "src/app/(en)/for-coaches/page.tsx": [
        "للكوتشات", "أسئلة الكوتشات", "ابدأ شغلك", "في الجيم",
      ],
      "src/app/(ar)/ar/for-coaches/layout.tsx": ["فلوسك", "شغل كوتش"],
      "src/app/(ar)/ar/for-coaches/register/layout.tsx": ["انشاء حساب كوتش"],
      "src/components/views/ContactView.tsx": ['"سجل دخول وافتح'],
      "src/lib/comparisons.ts": ["والجيم،"],
    };
    for (const [rel, bannedList] of Object.entries(surfaces)) {
      const src = readFileSync(rel, "utf8");
      for (const banned of bannedList) {
        expect(src, `${rel}: Phase 204 phrase returned: "${banned}"`).not.toContain(banned);
      }
    }
    // The unified replacements are present (terminology + facts):
    const workoutPrograms = readFileSync("src/lib/workout-programs.ts", "utf8");
    expect(workoutPrograms).toContain('gym: { ar: "النادي الرياضي"');
    const faqJsonld = readFileSync("src/lib/faq-content.ts", "utf8");
    expect(faqJsonld).toContain("اشتراك تدريب أونلاين مع مدرب خاص منفصل يمكنك الانضمام إليه");
    expect(faqJsonld).toContain("coaching subscription you can join");
    // Content-strategy v1 (2026-09-20): the FAQ visible copy is DERIVED
    // from faq-content.ts (single source with the JSON-LD) — the visible
    // pins therefore target the same module, plus the derivation itself.
    const faqVisible = readFileSync("src/lib/faq-content.ts", "utf8");
    expect(faqVisible).toContain('q: "هل يوجد مدرب خاص؟"');
    expect(faqVisible).toContain('q: "ما هو EVO؟"');
    const staticView = readFileSync(
      "src/components/views/StaticPageView.tsx",
      "utf8",
    );
    // SITE-CONTENT-281 re-pin: the visible copy source moved from inline
    // StaticPageView literals to site-content/static-pages.ts (which keeps
    // importing FAQS_AR/FAQS_EN from faq-content.ts — the single source
    // law holds, one import hop deeper).
    const staticDefaults = readFileSync(
      "src/lib/site-content/static-pages.ts",
      "utf8",
    );
    expect(staticDefaults).toContain("FAQS_AR, FAQS_EN");
    expect(staticView).toContain("site-content/static-pages");
    const aboutVisible = staticDefaults;
    // token form: the about counts ride {exercises}/{foods} now
    // PHASE 217 (P3-10/م4) + content-strategy v1: the about counts derive
    // from FOODS_COUNT — the pin follows the derived template (still proves
    // the AR about copy carries the food-library size claim), in the
    // rewritten About wording.
    // FEATURE-DISCOVERY-REPAIR (2026-12-05): the claim names its LAYERS —
    // a CURATED library of {foods} foods on top of the open catalog with
    // its own record count (never one number posing as the whole base).
    expect(aboutVisible).toContain("ومكتبة أطعمة منسّقة تضم {foods} صنفًا غذائيًا");
    expect(aboutVisible).toContain("فوق كتالوج مفتوح يضم");
    expect(aboutVisible).toContain("وبرو $29.99 شهريًا أو $239 سنويًا");
    const arCoaches = readFileSync("src/app/(ar)/ar/coaches/[slug]/page.tsx", "utf8");
    expect(arCoaches).toContain("اشترك في متابعة خاصة");
  });

  // PHASE 205 (owner order — Final Internal Copy Audit): every phrase
  // removed by the final sweep stays dead — the residual كارب/الجيم/
  // الصالة/الأكلات terminology drift on the hub + foods surfaces, the
  // dialect strings on the member/coach app surfaces, and the CJK
  // machine-translation splices in the exercise library.
  it("Phase 205: the final-sweep removed phrases stay dead (terminology + dialect + stale copy)", () => {
    const surfaces: Record<string, string[]> = {
      "src/lib/hub-collections.ts": [
        "أطعمة قليلة الكارب", "والبروتين والكارب", "الكارب، والدهون",
        "الأكل قليل", "الكاربوهيدرات الأدنى", "جرام كاربوهيدرات يوميًا",
      ],
      "src/lib/hub-depth-collections.ts": [
        "أسطورة الجيم", "تُجوّع الجيم", "في الجيم", "كما يفعل أي أحد",
        "والتونا", "التلبية", "في الصالة", "ما تزن الأدلة أكثر",
      ],
      "src/lib/hub-depth-equipment.ts": ["في الصالة"],
      "src/components/EvoFloatingWidget.tsx": [
        "أي حاجة رياضية", "الأكلات، التغذية",
      ],
      "src/lib/seo.ts": ["مكتبة أكلات"],
      "src/app/(ar)/ar/foods/page.tsx": [
        "قاعدة بيانات الأكلات", "أكلة 8,830", "احسب جرامك",
        "قاعدة بيانات الأطعمة | Alkemos",
      ],
      "src/app/(ar)/ar/foods/[slug]/page.tsx": ['{ name: "الأكلات"', "الأكلة غير موجودة"],
      "src/components/views/PlansView.tsx": [
        "هتحتاج تعمله", "كوتش أونلاين", 'stat-label">كارب', "ليتمكن الكوتش",
      ],
      "src/components/views/CoachView.tsx": ["مفيش نتايج", "هيوصله", "وتشوف بياناته"],
      "src/components/views/CheckoutView.tsx": ["موافقة الكوتش"],
      "src/lib/ai-local.ts": [
        "وجبة رئيسية — ركز على البروتين والكارب", "الكارب: ${carbsG}",
      ],
      "src/lib/external-plan-text.ts": ["جم • كارب ${m.carbs_g}"],
      "src/lib/exercises.ts": [
        "这将有助于", "拉伸", "面向", "远离", "滚动", "以便", "而是",
        "或在", "放松", "挂在", "引き", "几次", "后退", "立正",
      ],
      // PHASE 205 round 2 — the prefixed food-term forms + EVO fallback:
      "src/components/foods/FoodsExplorer.tsx": ['? "أكلة"'],
      "src/components/foods/FoodsFilters.tsx": ["ابحث عن أكلة", "مكتبة الأكلات"],
      "src/components/PageBottomPromo.tsx": ["مكتبة الأكلات", "8,830+ أكلة", "شوف خطط"],
      "src/app/(en)/meal-planner/page.tsx": ["أضف أكلة", "٨٨٣٠+ أكلة", "وشوف الماكروز", "بحث عن أكلة"],
      "src/app/(ar)/ar/meal-planner/layout.tsx": ["8,830+ أكلة"],
      "src/app/(en)/foods/[slug]/FoodDetailClient.tsx": ["الأكلة غير موجودة", "شارك الأكلة دي", '? "الأكلات"'],
      "src/app/api/ai/chat/route.ts": ["مقدرش ألاقي", "دلوقتي", "سؤال تاني", "مكتبة الأكلات", "8830+ أكلة", "تقدر تتصفح"],
      // PHASE 205 round 3 — library strip + breadcrumb + keywords:
      "src/components/OtherTools.tsx": ["مكتبة الأكلات"],
      "src/app/(ar)/ar/for-coaches/layout.tsx": ["عمل كوتش اونلاين", "إدارة عملاء الكوتش", "كوتش جيم"],
    };
    for (const [rel, bannedList] of Object.entries(surfaces)) {
      const src = readFileSync(rel, "utf8");
      for (const banned of bannedList) {
        expect(src, `${rel}: Phase 205 phrase returned: "${banned}"`).not.toContain(banned);
      }
    }
    // The unified replacements are present (terminology + facts):
    const hubCollections = readFileSync("src/lib/hub-collections.ts", "utf8");
    expect(hubCollections).toContain('titleAr: "أطعمة قليلة الكربوهيدرات');
    expect(hubCollections).toContain('h1Ar: "أطعمة قليلة الكربوهيدرات"');
    const hubDepthCollections = readFileSync("src/lib/hub-depth-collections.ts", "utf8");
    expect(hubDepthCollections).toContain("أسطورة النادي الرياضي");
    expect(hubDepthCollections).toContain("تُجوّع تدريبك");
    expect(hubDepthCollections).toContain("كما يفعل أي متدرب آخر");
    const arFoods = readFileSync("src/app/(ar)/ar/foods/page.tsx", "utf8");
    expect(arFoods).toContain('title: "مكتبة الأطعمة — السعرات والماكروز لكل 100 جرام"');
    // GEO/AEO audit 2026-12-08: the description was re-trimmed into the
    // 160-char budget — the curated-count fact survives as «8,162 صنفًا
    // منسّقًا» (the «+» was redundant with صنفًا منسّقًا numbering).
    expect(arFoods).toContain("8,162 صنفًا منسّقًا");
    const widget = readFileSync("src/components/EvoFloatingWidget.tsx", "utf8");
    expect(widget).toContain("أي موضوع يخص اللياقة");
    const plans = readFileSync("src/components/views/PlansView.tsx", "utf8");
    expect(plans).toContain("مدرب أونلاين للتغذية واللياقة");
    expect(plans).toContain('stat-label">كربوهيدرات');
    expect(plans).toContain("ستحتاج إلى إعادته");
    const coachView = readFileSync("src/components/views/CoachView.tsx", "utf8");
    expect(coachView).toContain("لا توجد نتائج مطابقة");
    const checkout = readFileSync("src/components/views/CheckoutView.tsx", "utf8");
    expect(checkout).toContain("موافقة المدرب");
    const aiLocal = readFileSync("src/lib/ai-local.ts", "utf8");
    expect(aiLocal).toContain("الكربوهيدرات: ${carbsG}");
    // NUTRITION-FALLBACK 2026-10-25: the meal note dropped «والكربوهيدرات»
    // deliberately — «ركّز على البروتين والكربوهيدرات» was diet-blind advice
    // inside a keto plan's meals; the MSA-clean core phrase survives.
    expect(aiLocal).toContain("ركّز على البروتين");
    const externalPlan = readFileSync("src/lib/external-plan-text.ts", "utf8");
    expect(externalPlan).toContain("كربوهيدرات ${m.carbs_g ?? 0} جم");
    const seo = readFileSync("src/lib/seo.ts", "utf8");
    expect(seo).toContain("مكتبة أطعمة");
    const exercises = readFileSync("src/lib/exercises.ts", "utf8");
    expect(exercises).toContain("مما سيساعد على الاستشفاء");
    expect(exercises).toContain("حتى تتمدد عضلات الصدر بالكامل");
    expect(exercises).toContain("عندما يقفون منتبهين");
    // PHASE 205 round 2 — replacements present:
    const filters = readFileSync("src/components/foods/FoodsFilters.tsx", "utf8");
    expect(filters).toContain("ابحث عن صنف غذائي");
    expect(filters).toContain("ابحث في مكتبة الأطعمة");
    const explorer = readFileSync("src/components/foods/FoodsExplorer.tsx", "utf8");
    expect(explorer).toContain('? "صنف غذائي"');
    const promo = readFileSync("src/components/PageBottomPromo.tsx", "utf8");
    expect(promo).toContain('nameAr: "مكتبة الأطعمة"');
    expect(promo).toContain("8,162+ صنف غذائي بالسعرات والماكروز");
    expect(promo).toContain("استعرض خطط الاشتراك");
    const mealPlanner = readFileSync("src/app/(en)/meal-planner/page.tsx", "utf8");
    // SITE-CONTENT-SYNC 2026-12-05: the planner's claim now names the
    // curated library AND the open catalog behind unified search.
    expect(mealPlanner).toContain("8,162+ صنف غذائي فوقها كتالوج مفتوح بـ147,971 صفًا وبيانات منتجات حية، وتابع الماكروز");
    const arMealPlanner = readFileSync("src/app/(ar)/ar/meal-planner/layout.tsx", "utf8");
    expect(arMealPlanner).toContain("8,162+ صنف غذائي وتتبّع الماكروز");
    const foodDetail = readFileSync("src/app/(en)/foods/[slug]/FoodDetailClient.tsx", "utf8");
    expect(foodDetail).toContain("شارك هذا الصنف الغذائي");
    expect(foodDetail).toContain("الصنف الغذائي غير موجود");
    const coachView2 = readFileSync("src/components/views/CoachView.tsx", "utf8");
    expect(coachView2).toContain("سيصله بريد إلكتروني بدعوة");
    const chatRoute = readFileSync("src/app/api/ai/chat/route.ts", "utf8");
    expect(chatRoute).toContain("لم أجد معلومات محددة");
    expect(chatRoute).toContain("مكتبة الأطعمة (8,162+ صنف غذائي)");
    expect(chatRoute).toContain("اسألني سؤالًا آخر");
    // PHASE 205 round 3 — replacements present:
    const otherTools = readFileSync("src/components/OtherTools.tsx", "utf8");
    expect(otherTools).toContain('nameAr: "مكتبة الأطعمة"');
    const foodDetail2 = readFileSync("src/app/(en)/foods/[slug]/FoodDetailClient.tsx", "utf8");
    expect(foodDetail2).toContain('? "الأطعمة"');
    const arForCoaches = readFileSync("src/app/(ar)/ar/for-coaches/layout.tsx", "utf8");
    expect(arForCoaches).toContain("العمل كمدرب أونلاين");
    expect(arForCoaches).toContain("مدرب نادي رياضي");
  });

  // BILINGUAL-LANGUAGE-AUDIT-R2 (2026-11-13): the second comprehensive
  // AR/EN sweep completed what Phases 204/205 started — the coach/admin/
  // member surfaces those frames did not enumerate (client detail, blog
  // editor, external plans, landing editor, wallets, admin pages, the
  // coach/member API messages, email validation) carried the same banned
  // dialect class. Every phrase removed stays dead; the unified MSA
  // replacements are pinned present.
  it("BILINGUAL-LANGUAGE-AUDIT-R2 2026-11-13: the swept dialect stays dead on the coach/admin/member surfaces", () => {
    const surfaces: Record<string, string[]> = {
      "src/app/api/paypal/capture-order/route.ts": ["اتشحن"],
      "src/app/api/admin/wallets/topups/route.ts": ["اتقبل طلب"],
      "src/app/api/coach/ads/route.ts": ["مش كفاية", "حاول تاني", "اشحن المحفظة الأول"],
      "src/app/api/coach/subscriptions/activate/route.ts": ["مش كفاية", "حاول تاني", "ده مش عميل", "وهيتم التفعيل"],
      "src/app/api/coach/register/route.ts": ["البريد ده", "كلمة السر دي", "بريدًا تاني"],
      "src/app/api/ai/jobs/route.ts": ["مش ضمن", "لخلص", "بيخصم", "بيتصفّر", "من غير حدود"],
      "src/app/api/plans/normalize/route.ts": ["اشتراكه الأول من صفحته", "٣ شهور"],
      "src/app/api/admin/coach-kind/route.ts": ["مش مدرب"],
      "src/app/api/admin/site-assignments/route.ts": ["مش مدرب", "مش عميل"],
      "src/app/api/admin/wallets/adjust/route.ts": ["مش كفاية", "للخصم ده"],
      "src/app/api/admin/external-plans/route.ts": ["الخطة دي", "مش قادر", "فاضية"],
      "src/app/api/ai/queue-health/route.ts": ["الطابور فيه", "اضغطي", "راجعي"],
      "src/lib/email-validation.ts": ["الشكل ده", "أكتر من اللازم", "لازم يحتوي", "زي: name"],
      "src/components/views/CoachClientView.tsx": ["لحد ما", "بتخصم", "هتوصل", "هيوصل", "هتتجمع", "هيتضاف", "هيبدأ", "هينتهي", "اتاخد", "بره الموقع", "هتتولّد", "دخل الطابور", "الصنف فاضي", "العميل ده", "+ ايفو", "بتأكيد"],
      "src/components/views/BlogEditorView.tsx": ["علشان نقترح", "اتبديلت", "اتبدلت الصورة", "اتمسحت", "هترجع", "وهتجيب", "ليها زر", "اتكملت", "٢–٥"],
      "src/components/views/AdminExternalPlansView.tsx": ["بتاعة", "سيبها فاضية", "زي نموذج", "ابعتها", "بيحب", "مش بيأكل", "ممكن ياخد", "منخفض الكارب", "الكارب الحاد", "الركبة اليمين", "مش محتاج", "ومفيش", "اسم الشخص الأول"],
      "src/components/views/CoachLandingEditor.tsx": ["تاني قبل رفع", "مش ظاهرة", "بتقدر", "براحتك", "مش بتظهر", "سيبت القسم فاضي", "اتسيبها فاضية", "مش عايزها", "هتضيفها", "هتعرض", "الأدمن", "السوشيال", "٥ ميجا", "ابعته"],
      "src/components/views/CoachHelpView.tsx": ["كل ده", "بتساعد", "وهنرد", "رسايل"],
      "src/components/views/QuestionnairesView.tsx": ["دي قيم", "تقدر تعدّل", "5 ميجا)"],
      "src/components/views/AdminWalletsView.tsx": ["اتشحن", "اتعدل", "الواقفة", "طلعات", "اختار", "بسببه"],
      "src/app/(app)/admin/coaches/page.tsx": ["بيتابع", "ليه عملاءه"],
      "src/app/(app)/admin/finances/page.tsx": ["فلوس المدربين", "مش إيراد ليك"],
      "src/app/(app)/admin/site-assignments/page.tsx": ["اللي هيتابعهم", "بتنتقل", "الجدول ده", "والفلوس"],
      "src/app/(app)/admin/clients/page.tsx": ["حاول تاني"],
      "src/app/(app)/profile/page.tsx": ["هيتابع الدعم", "مستخدمتش"],
    };
    for (const [rel, bannedList] of Object.entries(surfaces)) {
      const src = readFileSync(rel, "utf8");
      for (const banned of bannedList) {
        expect(src, `${rel}: R2 dialect phrase returned: "${banned}"`).not.toContain(banned);
      }
    }
    // The unified MSA replacements are present:
    const capture = readFileSync("src/app/api/paypal/capture-order/route.ts", "utf8");
    expect(capture).toContain("تم شحن ${usd}$ في محفظتك");
    const activate = readFileSync("src/app/api/coach/subscriptions/activate/route.ts", "utf8");
    expect(activate).toContain("لا يكفي لتفعيل");
    expect(activate).toContain("حاول مرة أخرى");
    const register = readFileSync("src/app/api/coach/register/route.ts", "utf8");
    expect(register).toContain("هذا البريد الإلكتروني مسجَّل بالفعل");
    const ccv = readFileSync("src/components/views/CoachClientView.tsx", "utf8");
    expect(ccv).toContain("مغلق حتى تفعّل اشتراك العميل");
    expect(ccv).toContain("ستصل الخطة خلال ~10 دقائق");
    expect(ccv).toContain("خارج الموقع (كاش / فودافون كاش / انستاباي)");
    expect(ccv).toContain("توليدك + إيفو");
    const landing = readFileSync("src/components/views/CoachLandingEditor.tsx", "utf8");
    expect(landing).toContain("مراجعة الإدارة");
    expect(landing).toContain("روابط التواصل الاجتماعي");
    const profile = readFileSync("src/app/(app)/profile/page.tsx", "utf8");
    expect(profile).toContain("سيتابع الدعم الطلب");
    const email = readFileSync("src/lib/email-validation.ts", "utf8");
    expect(email).toContain("يجب أن يحتوي على @ ونقطة، مثل: name@example.com");
  });

  // ─────────────────────────────────────────────────────────────────────
  // AI-QUOTAS INDEPENDENT AUDIT (2026-11-14, post-53d39156 audit round):
  // the audit found post-completion-order STALE copy on surfaces the
  // 53d39156 sweep missed — the EN memberships OfferCatalog (2 free
  // generations + 3/6 weekly swaps), the Terms page (the entire retired
  // weekly law), the planner pages' meta (free-trial framing), the
  // for-coaches FAQ (رصيد + 1st-of-month renewal), a live EVO chat
  // message claiming the retired per-type swap split, and "رصيد" quota
  // wording across AR product copy. All fixed in the audit round —
  // these bans keep every one of those regressions out for good.
  // ─────────────────────────────────────────────────────────────────────
  it("AI-QUOTAS audit round: no retired quota law may return to any surface (numbers, renewal windows, رصيد wording, free-trial claims)", () => {
    const surfaces: Record<string, string[]> = {
      // The Terms page + About (the retired weekly law + old free-generation claims).
      "src/lib/site-content/static-pages.ts": [
        "3 تبديلات للوجبات أو التمارين أسبوعيًا",
        "بريميوم: 3 تبديلات",
        "التبديلات تتجدد كل يوم اثنين",
        "3 meal/exercise swaps per week",
        "Swaps reset every Monday",
        "2 plan generations per month",
        "2 توليد خطة",
      ],
      // The EN memberships OfferCatalog JSON-LD (the completion order's
      // AR twin was fixed in 53d39156; the EN twin was missed there).
      "src/app/(en)/memberships/layout.tsx": [
        "2 AI plan generations per month",
        "3 swaps/week",
        "6 meal/exercise swaps per week",
        "6 swaps/week",
        "13 swaps",
        "26 swaps",
      ],
      // The for-coaches FAQ (visible copy + FAQPage JSON-LD source).
      "src/app/(en)/for-coaches/content.ts": [
        "رصيد واحد شهري",
        "من رصيده الموحد",
        "يتجدد الرصيد في أول كل شهر",
        "ONE balance",
        "resets on the 1st of each month",
      ],
      "src/app/(en)/for-coaches/page.tsx": ["رصيد شهري موحد", "monthly balance"],
      // The planner surfaces' machine-readable schema.
      "src/lib/tool-schema.ts": [
        "Free AI meal planner trial",
        "Free AI workout planner trial",
        "free to try",
        "تجربة مجانية",
        "تجربة مخطط الوجبات",
        "تجربة مخطط التمارين",
        "— مجانًا؛",
      ],
      // The planner pages' metadata (title/description/OG/keywords).
      "src/app/(en)/ai-meal-planner/layout.tsx": [
        "Free Day Plan Generator",
        "free to try",
        "free trial",
        "free ai meal planner",
      ],
      "src/app/(ar)/ar/ai-meal-planner/layout.tsx": ["تجربة مجانية", "مجانًا"],
      "src/app/(en)/ai-workout-planner/layout.tsx": [
        "Free Weekly Split Generator",
        "free to try",
        "Free trial",
        "free ai workout plan",
      ],
      "src/app/(ar)/ar/ai-workout-planner/layout.tsx": ["تجربة مجانية", "مجانًا"],
      // The tools hub (OG + intro copy).
      "src/app/(en)/tools/layout.tsx": ["free to try", "AI plan generators — free"],
      "src/app/(en)/tools/page.tsx": [
        "دون حاجة إلى حساب: ابدأ",
        "generate a full plan with AI in seconds — then",
      ],
      // The tracker landing pages (FAQ JSON-LD sources + feature cards).
      "src/app/(en)/workout-tracker/content.ts": [
        "every visitor 2 successful generations",
        "توليديْن ناجحيْن",
        "التوليد الشهري المجاني",
        "ترفع رصيد توليد الخطط",
      ],
      "src/app/(en)/macro-tracker/content.ts": [
        "توليدَا خطة الوجبات الشهريان المجانيان",
        "ترفع رصيد التوليد",
      ],
      "src/app/(en)/workout-tracker/page.tsx": [
        "توليدان مجانًا شهريًا",
        "لا يُحسب رصيدك",
        "ولّد خطة مجانية",
        "Generate a free plan",
      ],
      "src/app/(en)/macro-tracker/page.tsx": ["توليدان مجانًا شهريًا بلا حساب"],
      // The diet-plan library (parent + leaf, AR + EN).
      "src/app/(en)/diet-plan/page.tsx": ["free without any account"],
      "src/app/(ar)/ar/diet-plan/page.tsx": ["مجانًا —", "وملاحظاتك مجانًا"],
      "src/app/(en)/diet-plan/[level]/[system]/page.tsx": [
        "Make it your plan — free",
        "free for everyone",
      ],
      "src/app/(ar)/ar/diet-plan/[level]/[system]/page.tsx": [
        "مجانًا للجميع",
        "اجعلها خطتك أنت — مجانًا",
      ],
      // The EVO meta/SEO cluster ("Free for everyone" adjacent to plan
      // building/swap claims — chat is free; generation and swaps are not).
      "src/lib/seo.ts": ["offerDescription: \"Free for everyone\"", 'offerDescription: "مجاني للجميع"'],
      "src/app/(en)/evo/layout.tsx": ["Free for everyone."],
      "src/app/(ar)/ar/evo/layout.tsx": ["مجاني للجميع.", "مجاني للجميع\""],
      "src/app/(en)/evo/page.tsx": ["خطة تغذية كاملة — مجانًا", "nutrition plan — free to try"],
      // The live EVO chat gate + the planner demo error toasts.
      "src/app/api/ai/chat/route.ts": ["each type has its own monthly quota"],
      "src/app/api/ai/meal-plan-demo/route.ts": ["لا يُخصم من رصيدك"],
      "src/app/api/ai/workout-plan-demo/route.ts": ["لا يُخصم من رصيدك"],
      // رصيد wording on quota surfaces (the corrective order: quotas are
      // NEVER credits — the coach MONEY wallet surfaces are a different,
      // legitimate domain and are not in this list).
      "src/app/(en)/ai-meal-planner/page.tsx": [
        "رصيد الشهر",
        "يرتفع رصيدك",
        "من رصيدك",
        "نفاد رصيد",
        "يتجدد رصيدك في أول الشهر",
      ],
      "src/app/(en)/ai-workout-planner/page.tsx": [
        "رصيد الشهر",
        "يرتفع رصيدك",
        "من رصيدك",
        "رصيدك إلا",
      ],
      "src/lib/comparisons.ts": ["يرفع الرصيد الموحد"],
      "src/lib/site-content/home.ts": ["رصيدًا أكبر"],
      "src/app/(en)/memberships/page.tsx": ["رصيدك أو سعتك"],
      "src/components/views/CoachClientView.tsx": [
        "رصيد خطط العميل",
        "رصيد توليد الخطط",
        "من رصيده الشهري",
        "unified plan balance",
        "monthly balance",
      ],
      "src/components/views/LandingView.tsx": ["رصيد الخطط المجاني"],
      "src/lib/memberships-faq.ts": ["لا رصيدًا"],
      "src/lib/evo-intent.ts": ["weekly quota"],
      "src/lib/ai-jobs.ts": ["tier-limited weekly"],
      "src/lib/coach-limits.ts": ["free 2 ·"],
      "src/app/api/coach/ai-usage/route.ts": ["free 2 ·"],
      "src/app/api/ai/jobs/route.ts": ["premium 3 · pro 6"],
    };
    for (const [rel, bannedList] of Object.entries(surfaces)) {
      const src = readFileSync(rel, "utf8");
      for (const banned of bannedList) {
        expect(
          src,
          `${rel}: retired AI-quota phrase returned: "${banned}"`,
        ).not.toContain(banned);
      }
    }
    // The required CURRENT law anchors (the audit's positive pins — if
    // these drift, the surface stopped stating the real law):
    const terms = readFileSync("src/lib/site-content/static-pages.ts", "utf8");
    expect(terms).toContain("حصة التبديلات شهرية موحدة واحدة");
    expect(terms).toContain("ONE unified monthly quota (meal and exercise swaps combined)");
    expect(terms).toContain("تتجدد حصة التبديلات مع دورة اشتراكك");
    const enLayout = readFileSync("src/app/(en)/memberships/layout.tsx", "utf8");
    expect(enLayout).toContain("8 swaps/month (one unified quota)");
    expect(enLayout).toContain("16 swaps/month (one unified quota)");
    expect(enLayout).toContain("AI plan generation and swaps are subscriber features");
    const coachesFaq = readFileSync("src/app/(en)/for-coaches/content.ts", "utf8");
    expect(coachesFaq).toContain("تتجدد مع دورة اشتراكه");
    expect(coachesFaq).toContain("renews with his subscription cycle");
    expect(coachesFaq).toContain("حصة التبديلات الشهرية الموحدة للعميل (بريميوم 8");
    const toolSchema = readFileSync("src/lib/tool-schema.ts", "utf8");
    expect(toolSchema).toContain("AI generation for subscribers (Premium and above)");
    expect(toolSchema).toContain("التوليد لمشتركي بريميوم وأعلى");
    const chatRoute = readFileSync("src/app/api/ai/chat/route.ts", "utf8");
    expect(chatRoute).toContain("one unified monthly swap quota: meal and exercise combined");
  });
});
