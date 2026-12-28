import { describe, it, expect } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import {
  AHMED_ZAKE,
  ALKEMOS_TEAM,
  AUTHORS,
  getAuthorSchemaNode,
  getPersonSchema,
  resolveAuthor,
} from "@/lib/authors";
import { getArticleSchema, getOrganizationSchema } from "@/lib/seo";
import { defaultServingPhrase } from "@/lib/foods-shared";
import { getExerciseSchema } from "@/lib/seo";

/**
 * SEO_GEO_AUDIT_2026-12 — PHASE 1 REGRESSION GATES (owner order
 * 2026-12-28). One gate per phase-1 fix, all source-scanned or unit-
 * measured against the REAL modules (the repo's GATE pattern — a law
 * that is not pinned can silently regress):
 *
 *   P0-2  dynamicParams=false on all 30 module-backed dynamic routes
 *         (unknown slugs → the prerendered full-HTML 404, never the
 *         empty RSC-only shell of vercel/next.js#97000).
 *   P0-3  the AdSense settlement: loader ONLY on the blog article
 *         template, no empty-slot ins anywhere, commercial surfaces
 *         excluded by construction.
 *   P1-4  covered by seo-title-ceiling.test.ts (60/50 + templates).
 *   P2-13 llms.txt carries the Arabic section (was 0 Arabic chars).
 *   P2-14 og.shareImage is the LOCAL generator card (generator-first).
 *   IDENTITY the institutional Alkemos Team author/reviewer identity:
 *         no auto-attribution to the founder, honest About wording,
 *         founder preserved as Organization.founder.
 */

const REPO = resolve(__dirname, "../../..");
const read = (rel: string) => readFileSync(resolve(REPO, rel), "utf8");

const P0_2_ROUTES = [
  "src/app/(en)/exercises/[slug]/page.tsx",
  "src/app/(ar)/ar/exercises/[slug]/page.tsx",
  "src/app/(en)/compare/[slug]/page.tsx",
  "src/app/(ar)/ar/compare/[slug]/page.tsx",
  "src/app/(en)/foods/compare/[slug]/page.tsx",
  "src/app/(ar)/ar/foods/compare/[slug]/page.tsx",
  "src/app/(en)/foods/lists/[slug]/page.tsx",
  "src/app/(ar)/ar/foods/lists/[slug]/page.tsx",
  "src/app/(en)/collections/[slug]/page.tsx",
  "src/app/(ar)/ar/collections/[slug]/page.tsx",
  "src/app/(en)/programs/[slug]/page.tsx",
  "src/app/(ar)/ar/programs/[slug]/page.tsx",
  "src/app/(en)/diet-plan/[level]/[system]/page.tsx",
  "src/app/(ar)/ar/diet-plan/[level]/[system]/page.tsx",
  "src/app/(en)/muscles/[group]/page.tsx",
  "src/app/(ar)/ar/muscles/[group]/page.tsx",
  "src/app/(en)/equipment/[type]/page.tsx",
  "src/app/(ar)/ar/equipment/[type]/page.tsx",
  "src/app/(en)/blog/category/[slug]/page.tsx",
  "src/app/(ar)/ar/blog/category/[slug]/page.tsx",
  "src/app/(en)/recipes/cuisine/[slug]/page.tsx",
  "src/app/(ar)/ar/recipes/cuisine/[slug]/page.tsx",
  "src/app/(en)/recipes/diet/[slug]/page.tsx",
  "src/app/(ar)/ar/recipes/diet/[slug]/page.tsx",
  "src/app/(en)/recipes/goal/[slug]/page.tsx",
  "src/app/(ar)/ar/recipes/goal/[slug]/page.tsx",
  "src/app/(en)/recipes/meal/[slug]/page.tsx",
  "src/app/(ar)/ar/recipes/meal/[slug]/page.tsx",
  "src/app/(en)/authors/[slug]/page.tsx",
  "src/app/(ar)/ar/authors/[slug]/page.tsx",
];

describe("P0-2 — the dynamicParams fallback is CLOSED on all 30 module-backed routes", () => {
  it("every route declares `export const dynamicParams = false;`", () => {
    const missing = P0_2_ROUTES.filter(
      (rel) => !read(rel).includes("export const dynamicParams = false;"),
    );
    expect(missing).toEqual([]);
  });

  it("no route still declares `dynamicParams = true`", () => {
    const stale = P0_2_ROUTES.filter((rel) =>
      read(rel).includes("export const dynamicParams = true;"),
    );
    expect(stale).toEqual([]);
  });

  it("every closed route really enumerates its slugs via generateStaticParams (coverage is by construction)", () => {
    const without = P0_2_ROUTES.filter(
      (rel) => !read(rel).includes("generateStaticParams"),
    );
    expect(without).toEqual([]);
  });
});

describe("P0-3 — the AdSense settlement (owner-approved)", () => {
  it("the adsbygoogle loader no longer ships from the shared root shell", () => {
    const shell = read("src/components/root-shell.tsx");
    // no loader tags, no ad-free prop — the block moved to the article
    // template (the historical narrative comment may name AdSense).
    expect(shell).not.toContain("pagead2.googlesyndication.com");
    expect(shell).not.toContain('id="adsense-loader"');
    expect(shell).not.toContain("showAds");
  });

  it("no group layout loads ads — the loader lives ONLY in the blog article template", () => {
    for (const rel of [
      "src/app/(en)/layout.tsx",
      "src/app/(ar)/layout.tsx",
      "src/app/(app)/layout.tsx",
    ]) {
      expect(read(rel)).not.toContain("showAds");
    }
    for (const rel of [
      "src/app/(en)/blog/[slug]/page.tsx",
      "src/app/(ar)/ar/blog/[slug]/page.tsx",
    ]) {
      const src = read(rel);
      expect(src).toContain("AdSenseArticleLoader");
      expect(src).toContain("<AdSenseArticleLoader />");
    }
  });

  it("the article loader keeps the PHASE-136/180 laws (server-rendered data-src + deferred activation)", () => {
    const loader = read("src/components/AdSenseArticleLoader.tsx");
    expect(loader).toContain("data-src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}`}");
    expect(loader).toContain("requestIdleCallback");
    expect(loader).toContain("id=\"adsense-loader\"");
  });

  it("a unit with NO slot ID renders null (no empty data-ad-slot=\"\" ever reaches the DOM)", () => {
    const component = read("src/components/AdSenseAd.tsx");
    expect(component).toContain("Boolean(slot && slot.trim())");
    expect(component).not.toContain('data-ad-slot={slot || ""}');
  });
});

describe("P2-13 — llms.txt describes the platform in Arabic too", () => {
  const llms = read("public/llms.txt");
  const arabicChars = [...llms].filter((c) => c >= "\u0600" && c <= "\u06FF").length;

  it("carries the بالعربية section header", () => {
    expect(llms).toContain("## بالعربية");
  });

  it("carries real Arabic prose (was 0 Arabic characters before the fix)", () => {
    expect(arabicChars).toBeGreaterThan(300);
  });

  it("links the Arabic surfaces (/ar/*)", () => {
    expect(llms).toContain("https://alkemos.com/ar/exercises");
    expect(llms).toContain("https://alkemos.com/ar/foods");
    expect(llms).toContain("https://alkemos.com/ar/tools");
  });

  it("describes the institutional team identity (not founder-as-author)", () => {
    expect(llms).toContain("Alkemos Team");
    expect(llms).not.toContain("author and reviewer of the platform's content");
  });
});

describe("P2-14 — article share cards are the LOCAL branded generator", () => {
  it("blog-server composes shareImage as the generator URL (generator-first)", () => {
    const server = read("src/lib/blog-server.ts");
    expect(server).toContain("const shareImage = `${baseUrl}/api/og-image/${data.slug}?lang=${lang}`;");
    expect(server).not.toContain("sizedRemoteImage(");
  });
});

describe("THE EDITORIAL IDENTITY — Alkemos Team (owner order 2026-12-28)", () => {
  it("the registry carries the institutional team profile first", () => {
    expect(AUTHORS[0].slug).toBe("alkemos-team");
    expect(AUTHORS).toContain(AHMED_ZAKE);
  });

  it("historical DB values resolve to the TEAM — including the pipeline's 'Ahmed Zake' auto-stamp (all 165 published rows); the founder is attributed ONLY by his explicit slug", () => {
    for (const v of [
      "Alkemos",
      "alkemos",
      "MuscleHub",
      "MuscleHubEG",
      "Ahmed Zake", // the 2026-09-08→12-28 pipeline auto-stamp class
      "Alkemos Team",
      "",
      null,
      undefined,
    ]) {
      expect(resolveAuthor(v as string | null | undefined).slug).toBe("alkemos-team");
    }
    // the ONLY founder-attribution marker: the explicit slug
    expect(resolveAuthor("ahmed-zake").slug).toBe("ahmed-zake");
  });

  it("the article pipeline stamps the INSTITUTIONAL identity on new drafts (the founder stamp is retired)", () => {
    const processors = read("src/lib/ai-job-processors.ts");
    expect(processors).toContain('author: "Alkemos Team",');
    expect(processors).not.toContain('author: "Ahmed Zake",');
    const treatment = read("scripts/blog-runner/article-treatment.mts");
    expect(treatment).toContain('r.author || "Alkemos Team"');
    expect(treatment).not.toContain('r.author || "Ahmed Zake"');
  });

  it("the team renders an Organization schema node — never a fabricated Person", () => {
    const node = getAuthorSchemaNode(ALKEMOS_TEAM);
    expect(node["@type"]).toBe("Organization");
    expect(node["name"]).toBe("Alkemos Team");
    expect(node["alternateName"]).toBe("فريق Alkemos");
    // an institutional identity carries NO invented personal credentials
    expect(node).not.toHaveProperty("hasCredential");
  });

  it("Article schema: default author + reviewer are the team Organization; the honest review law is untouched", () => {
    const schema = getArticleSchema({
      title: "t",
      description: "d",
      slug: "s",
      datePublished: "2026-12-01",
      lastReviewed: null,
    });
    expect((schema.author as Record<string, unknown>)["@type"]).toBe("Organization");
    expect((schema.author as Record<string, unknown>)["name"]).toBe("Alkemos Team");
    // pending review → NO review claim (0097 honest law preserved)
    expect(schema).not.toHaveProperty("reviewedBy");
    expect(schema).not.toHaveProperty("lastReviewed");

    const reviewed = getArticleSchema({
      title: "t",
      description: "d",
      slug: "s",
      datePublished: "2026-12-01",
      lastReviewed: "2026-12-20",
    });
    expect((reviewed.reviewedBy as Record<string, unknown>)["@type"]).toBe("Organization");
    expect(reviewed.lastReviewed).toBe("2026-12-20");
  });

  it("the founder keeps his REAL identity: Organization.founder is still the Ahmed Zake Person", () => {
    const org = getOrganizationSchema("en") as Record<string, unknown>;
    const founder = org.founder as Record<string, unknown>;
    expect(founder["@type"]).toBe("Person");
    expect(founder["name"]).toBe("Ahmed Zake");
    expect(getPersonSchema(AHMED_ZAKE).image).toContain("coach-avatar.jpg");
  });

  it("the author pages enumerate BOTH profiles (the team page exists EN + AR)", () => {
    expect(read("src/app/(en)/authors/[slug]/page.tsx")).toContain("AUTHORS.map");
    expect(read("src/app/(ar)/ar/authors/[slug]/page.tsx")).toContain("AUTHORS.map");
  });

  it("the «review before publication» claim is gone from every surface (honest 0097 wording instead)", () => {
    // the four OLD claim phrasings (About AR/EN, coaching AR/EN, founder
    // bio AR/EN) must never return; the honest replacement states them.
    const banned = [
      "مراجعة للدقة قبل النشر", // About AR (old)
      "goes through his review for accuracy", // About EN (old)
      "يراجع كل مقال للدقة العلمية قبل نشره", // coaching AR (old)
      "reviews every article for accuracy before publication", // coaching EN (old)
      "reviews each article for accuracy", // founder bio (old)
      "يراجع كل مقال للدقّة قبل النشر", // founder bio AR (old)
    ];
    for (const rel of [
      "src/lib/site-content/static-pages.ts",
      "src/app/(en)/coaching/page.tsx",
      "src/lib/authors.ts",
    ]) {
      const src = read(rel);
      for (const phrase of banned) {
        expect(src, `${rel} must not contain: ${phrase}`).not.toContain(phrase);
      }
    }
  });

  it("the About page introduces the team's role alongside the founder (AR + EN)", () => {
    const about = read("src/lib/site-content/static-pages.ts");
    expect(about).toContain("فريق تحرير Alkemos");
    expect(about).toContain("the Alkemos Team produces and maintains");
  });
});

describe("P3 quick fixes (phase-1 scope)", () => {
  it("P3-17: gram-equal serving labels never duplicate their weight in parens", () => {
    expect(defaultServingPhrase("100g", 100, "g")).toBe("100g");
    expect(defaultServingPhrase("100 g", 100, "g")).toBe("100 g");
    expect(defaultServingPhrase("100 جم", 100, "جم")).toBe("100 جم");
    expect(defaultServingPhrase("100 جرام", 100, "جم")).toBe("100 جرام");
    // every other serving keeps the clarifying «label (grams)» shape
    expect(defaultServingPhrase("1 medium breast", 150, "g")).toBe("1 medium breast (150g)");
    expect(defaultServingPhrase("صدر متوسط", 150, "جم")).toBe("صدر متوسط (150جم)");
    // SEO-GEO closure 2026-12-28 (measured live on the USDA tail rows):
    // a Latin gram label on an AR surface renders the Arabic unit —
    // never "100g (100 جم)" and never the duplicated "100g (100g)".
    expect(defaultServingPhrase("100g", 100, "جم")).toBe("100 جم");
    expect(defaultServingPhrase("100 g", 100, "جم")).toBe("100 جم");
  });

  it("P3-17: the food detail serving card renders through the deduplicating helper", () => {
    // The phase-1 fix covered the meta description and the collections
    // grid but NOT the visible card on /foods/[slug] — the live page
    // still printed "100g (100g)". The card must call the helper.
    const src = readFileSync(
      resolve(REPO, "src/app/(en)/foods/[slug]/FoodDetailClient.tsx"),
      "utf8",
    );
    expect(src).toMatch(/defaultServingPhrase\(food\.defaultServingAr, food\.defaultGrams, "جم"\)/);
    expect(src).toMatch(/defaultServingPhrase\(food\.defaultServingEn, food\.defaultGrams, "g"\)/);
    expect(src).not.toMatch(/\$\{food\.defaultServing(En|Ar)\} \(\$\{food\.defaultGrams\}/);
  });

  it("structured data: the AR article WebPage @id is the page's own canonical URL", () => {
    // Measured live 2026-12-28: /ar/blog/<slug> emitted
    // mainEntityOfPage.@id = https://alkemos.com/blog/<slug> (a 404 for an
    // AR-only article). The AR blog mirror must pass pageUrl explicitly.
    const src = readFileSync(
      resolve(REPO, "src/app/(ar)/ar/blog/[slug]/page.tsx"),
      "utf8",
    );
    const call = src.slice(src.indexOf("getArticleSchema({"));
    const body = call.slice(0, call.indexOf("})"));
    expect(body).toMatch(/pageUrl:\s*og\.articleUrl/);
  });

  it("structured data: exercise pages emit the Exercise entity (plan §2.1) without duplicating steps", () => {
    // Measured live 2026-12-28: exercise pages carried HowTo + Breadcrumb
    // + WebPage only — the plan's Exercise entity was absent. Both mirrors
    // now add an ExerciseAction node; the step list lives in the HowTo only.
    const en = readFileSync(resolve(REPO, "src/app/(en)/exercises/[slug]/page.tsx"), "utf8");
    const ar = readFileSync(resolve(REPO, "src/app/(ar)/ar/exercises/[slug]/page.tsx"), "utf8");
    for (const src of [en, ar]) {
      expect(src).toMatch(/getExerciseSchema\(\{/);
      expect(src).toMatch(/includeSteps: false/);
      expect(src).toMatch(/jsonLd\(exerciseEntitySchema\)/);
    }
    const node = getExerciseSchema({
      name: "Squat",
      description: "d",
      muscles: ["Quads"],
      equipment: "Barbell",
      instructions: ["a", "b"],
      includeSteps: false,
    });
    expect(node["@type"]).toBe("ExerciseAction");
    expect(node).not.toHaveProperty("step");
    expect(node.muscleAction).toBe("Quads");
  });

  it("structured data: the recipes index carries BreadcrumbList + ItemList like every other hub", () => {
    const src = readFileSync(
      resolve(REPO, "src/components/recipes/RecipesExplorer.tsx"),
      "utf8",
    );
    expect(src).toMatch(/getBreadcrumbSchema\(\[/);
    expect(src).toMatch(/getItemListSchema\(\{/);
    // one canonical list entity: only the unfiltered first page
    expect(src).toMatch(/!hasFilters && page === 1/);
  });

  it("structured data: both homepages declare og:locale:alternate (P3-19)", () => {
    const en = readFileSync(resolve(REPO, "src/app/(en)/(home)/layout.tsx"), "utf8");
    const ar = readFileSync(resolve(REPO, "src/app/(ar)/ar/(home)/page.tsx"), "utf8");
    expect(en).toMatch(/alternateLocale: \["ar_EG"\]/);
    expect(ar).toMatch(/alternateLocale: \["en_US"\]/);
  });

  it("P3-21: /.well-known/security.txt exists with a contact + expiry", () => {
    const p = resolve(REPO, "public/.well-known/security.txt");
    expect(existsSync(p)).toBe(true);
    const txt = readFileSync(p, "utf8");
    expect(txt).toContain("Contact: mailto:");
    expect(txt).toMatch(/^Expires: \d{4}-\d{2}-\d{2}/m);
  });

  it("P2-11: the compare hub lists the food comparisons family (EN + AR)", () => {
    const en = read("src/app/(en)/compare/page.tsx");
    expect(en).toContain('FOOD_COMPARISONS.map');
    expect(en).toContain("/foods/compare/${c.slug}");
    const ar = read("src/app/(ar)/ar/compare/page.tsx");
    expect(ar).toContain('FOOD_COMPARISONS.map');
    expect(ar).toContain("/ar/foods/compare/${c.slug}");
  });
});
