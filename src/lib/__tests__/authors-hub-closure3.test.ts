import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { AUTHORS } from "@/lib/authors";
import { getItemListSchema } from "@/lib/seo";
import { scanLatinContamination } from "@/lib/blog-msa";
import { applySiteTokens } from "@/lib/site-content/core";
import { EDITORIAL_AUTHORITY_DOMAINS } from "@/lib/blog-editorial-law";

/**
 * SEO-GEO-FINAL-CLOSURE-3 — the /authors hub (owner order 2026-12-28
 * «معالجة صفحة /authors وتطوير محتواها بما يتوافق مع هوية Alkemos»).
 *
 * The hub used to (a) claim «certified … professionals who write and
 * review every page» — a claim the institutional identity cannot carry,
 * (b) promise «the standards they review against» and list none, and
 * (c) sit at 406 words with no statement of how content is produced and
 * reviewed. These gates pin the honest replacement against its SINGLE
 * SOURCES, so a later edit to the byline, the law, or the registry that
 * forgets the hub fails here:
 *
 *   HONESTY   the over-claim phrasings never return on the hub or the
 *             profile pages (P1-7 honest-review law · owner identity
 *             order 2026-12-28).
 *   BYLINE    the review-status wording the hub explains is the wording
 *             BlogArticlePage actually prints (one source, two surfaces).
 *   STANDARDS the authority bodies the hub names resolve to the
 *             EDITORIAL_AUTHORITY_DOMAINS whitelist (no invented source).
 *   TOKENS    the hub never types a library size — it rides the same
 *             {exercises} token as the About page.
 *   SCHEMA    the hub declares its members as an ItemList pointing at
 *             the profile @ids.
 *   MSA       the Arabic hub prose carries no bare Latin (law 176).
 */

const REPO = resolve(__dirname, "../../..");
const read = (rel: string) => readFileSync(resolve(REPO, rel), "utf8");

const EN_HUB = "src/app/(en)/authors/page.tsx";
const AR_HUB = "src/app/(ar)/ar/authors/page.tsx";
const EN_PROFILE = "src/app/(en)/authors/[slug]/page.tsx";
const AR_PROFILE = "src/app/(ar)/ar/authors/[slug]/page.tsx";
const BYLINE = "src/components/blog/BlogArticlePage.tsx";

/** Visible JSX text of a component file: comments, tags and {expressions} stripped, whitespace-normalized. */
function visibleText(source: string): string {
  const noComments = source.replace(/\{\/\*[\s\S]*?\*\/\}/g, "");
  // Only the JSX return block carries visible text (the `=>` of an arrow
  // outside it would otherwise open a phantom node).
  const jsx = noComments.slice(noComments.indexOf("return ("));
  const nodes = jsx.match(/>([^<>]+)</g) ?? [];
  return nodes
    .map((node) => {
      // JSX expression containers ({expr}) are dynamic — strip them innermost-first.
      let text = node.slice(1, -1);
      let prev = "";
      while (prev !== text) {
        prev = text;
        text = text.replace(/\{[^{}]*\}/g, "");
      }
      return text;
    })
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

describe("SEO-GEO-FINAL-CLOSURE-3 — the /authors hub is honest, sourced and complete", () => {
  const en = read(EN_HUB);
  const ar = read(AR_HUB);

  it("HONESTY: the over-claim phrasings are gone from the hub and the profile pages", () => {
    const banned: Array<[string, string]> = [
      [EN_HUB, "certified fitness and nutrition professionals who write and review"],
      [EN_HUB, "reviewed and curated by real professionals"],
      [AR_HUB, "مدربون وأخصائيو تغذية معتمدون يكتبون ويراجعون"],
      [AR_HUB, "يراجعه ويشرف عليه متخصصون حقيقيون"],
      [EN_PROFILE, "all reviewed by {author.nameEn}"],
      [AR_PROFILE, "كلها راجعها {author.nameAr}"],
    ];
    for (const [file, phrase] of banned) {
      expect(read(file), `${file} still carries «${phrase}»`).not.toContain(phrase);
    }
  });

  it("HONESTY: the hub states the two-identity model (team produces · founder sets standards)", () => {
    expect(visibleText(en)).toContain("Two names appear on Alkemos content.");
    expect(visibleText(en)).toContain("Ahmed Zake, the founder, sets the editorial standards");
    expect(visibleText(ar)).toContain("يظهر على محتوى Alkemos اسمان");
    expect(visibleText(ar)).toContain("المعايير التحريرية التي يعمل بها الفريق");
  });

  it("HONESTY: the profile card no longer credits the profiled identity with every review", () => {
    expect(visibleText(read(EN_PROFILE))).toContain(
      "Each article shows its author and review status on its page.",
    );
    expect(visibleText(read(AR_PROFILE))).toContain(
      "كل مقال يعرض مؤلفه وحالة مراجعته على صفحته.",
    );
  });

  it("BYLINE: the status wording the hub explains is the wording BlogArticlePage prints", () => {
    const byline = read(BYLINE);
    // The four literal byline strings (reviewed / pending × EN / AR).
    const enReviewed = "Alkemos Editorial Team · Reviewed";
    const enPending = /"Alkemos Editorial Team · (AI-generated · medical review pending)"/.exec(byline);
    const arReviewed = /"فريق تحرير Alkemos · (تمت المراجعة)"/.exec(byline);
    const arPending = /"فريق تحرير Alkemos · (مولّد بالذكاء الاصطناعي · بانتظار المراجعة الطبية)"/.exec(byline);
    expect(byline).toContain(`"${enReviewed}"`);
    expect(enPending?.[1]).toBeTypeOf("string");
    expect(arReviewed?.[1]).toBeTypeOf("string");
    expect(arPending?.[1]).toBeTypeOf("string");
    const enText = visibleText(en);
    const arText = visibleText(ar);
    expect(enText).toContain("Reviewed");
    expect(enText).toContain(enPending?.[1] as string);
    expect(arText).toContain(arReviewed?.[1] as string);
    expect(arText).toContain(arPending?.[1] as string);
    // …and the review-date label the hub names is the label the article prints.
    expect(byline).toContain('"Last reviewed"');
    expect(byline).toContain('"آخر مراجعة"');
    expect(enText).toContain("Last reviewed");
    expect(arText).toContain("آخر مراجعة");
  });

  it("BYLINE: the hub's «the review date is never filled in automatically» matches the 0097 law in code", () => {
    // BlogArticlePage renders the review row ONLY from the real
    // last_reviewed_at record — the law the hub describes in prose.
    const byline = read(BYLINE);
    expect(byline).toMatch(/\{lastReviewedAt\s*\n?\s*\?\s*isAr/);
    expect(visibleText(en)).toContain("It is never filled in automatically.");
    expect(visibleText(ar)).toContain("ولا يُملأ تلقائيًا");
  });

  it("HONESTY: the team profile no longer prints the founder's certificates under its own Credentials heading", () => {
    // authors.ts: the institutional identity carries NO credentials (an
    // empty list is honest) — so the certificate list/scan must be gated
    // on the profile actually holding them, and the team says so.
    expect(AUTHORS.find((a) => a.slug === "alkemos-team")?.credentials).toEqual([]);
    for (const [file, line] of [
      [EN_PROFILE, "holds no personal certifications"],
      [AR_PROFILE, "ولا يحمل شهادات شخصية"],
    ] as const) {
      const src = read(file);
      expect(src).toContain("{author.credentials.length > 0 ? (");
      expect(visibleText(src)).toContain(line);
      expect(src).toContain(
        file === EN_PROFILE ? 'href="/authors/ahmed-zake"' : 'href="/ar/authors/ahmed-zake"',
      );
    }
  });

  it("STANDARDS: every authority body the hub names maps to the citation whitelist", () => {
    const whitelist = EDITORIAL_AUTHORITY_DOMAINS.join(" ");
    // (hub phrase → whitelist domain)
    const named: Array<[string, string]> = [
      ["World Health Organization", "who.int"],
      ["Centers for Disease Control and Prevention", "cdc.gov"],
      ["National Institutes of Health", "ods.od.nih.gov"],
      ["Mayo Clinic", "mayoclinic.org"],
      ["American College of Sports Medicine", "acsm.org"],
      ["International Society of Sports Nutrition", "issn-online.org"],
      ["National Strength and Conditioning Association", "nsca.com"],
    ];
    const enText = visibleText(en);
    for (const [phrase, domain] of named) {
      expect(enText, `hub names «${phrase}»`).toContain(phrase);
      expect(whitelist.split(" "), `«${domain}» must stay on the whitelist`).toContain(domain);
    }
    // The Arabic mirror names the same seven bodies in Arabic.
    const arText = visibleText(ar);
    for (const phrase of [
      "منظمة الصحة العالمية",
      "مراكز مكافحة الأمراض والوقاية منها الأمريكية",
      "المعاهد الوطنية للصحة الأمريكية",
      "عيادة مايو",
      "الكلية الأمريكية للطب الرياضي",
      "الجمعية الدولية للتغذية الرياضية",
      "الرابطة الوطنية للقوة والتكييف",
    ]) {
      expect(arText).toContain(phrase);
    }
  });

  it("STANDARDS: the word target and FAQ range the hub states are the law's numbers", () => {
    const law = read("src/lib/blog-editorial-law.ts");
    expect(law).toContain("1500-2500 words");
    expect(visibleText(en)).toContain("1,500 to 2,500 words");
    expect(visibleText(ar)).toContain("1,500 و2,500 كلمة");
    expect(law).toMatch(/EDITORIAL_FAQ_COUNT_RANGE\s*=\s*\{\s*min:\s*4,\s*max:\s*7\s*\}/);
    expect(visibleText(en)).toContain("Four to seven questions");
    expect(visibleText(ar)).toContain("أربعة إلى سبعة أسئلة");
  });

  it("TOKENS: the hub never types a library size — it rides the About page's live token", () => {
    for (const file of [EN_HUB, AR_HUB]) {
      const src = read(file);
      expect(src).toContain('applySiteTokens("{exercises}")');
      expect(src).toMatch(/import \{ applySiteTokens \} from "@\/lib\/site-content\/core";/);
      // No hard-coded library count anywhere in the hub source.
      expect(src).not.toMatch(/\b868\b/);
      expect(src).not.toMatch(/\b8,?162\b/);
    }
    // The token resolves to the live size with the growth marker.
    expect(applySiteTokens("{exercises}")).toMatch(/^\d[\d,]*\+$/);
  });

  it("SCHEMA: both hubs declare an ItemList of the registry profiles", () => {
    expect(en).toContain("getItemListSchema(");
    expect(ar).toContain("getItemListSchema(");
    const schema = getItemListSchema({
      name: "Authors & Reviewers — Alkemos",
      description: "test",
      items: AUTHORS.map((a) => ({ name: a.nameEn, url: `/authors/${a.slug}` })),
    });
    const items = schema.itemListElement as Array<{ position: number; url: string }>;
    expect(items.map((i) => i.position)).toEqual(AUTHORS.map((_, i) => i + 1));
    expect(items.map((i) => i.url)).toEqual(
      AUTHORS.map((a) => `https://alkemos.com/authors/${a.slug}`),
    );
  });

  it("STRUCTURE: the four new sections exist on both locales", () => {
    const enHeadings = ["How content is produced and reviewed", "What the byline on an article means", "The standards content is held to", "Found an error?"];
    const arHeadings = ["كيف يُنتج المحتوى ويُراجع", "ماذا يعني توقيع المقال", "المعايير التي يُحاسب عليها المحتوى", "وجدت خطأ؟"];
    for (const h of enHeadings) expect(visibleText(en)).toContain(h);
    for (const h of arHeadings) expect(visibleText(ar)).toContain(h);
  });

  it("MSA: the Arabic hub prose carries no bare Latin (law 176 — brand names excepted)", () => {
    const scan = scanLatinContamination(visibleText(ar));
    expect(scan.tokens).toEqual([]);
    // The e-mail address is deliberately absent from the Arabic prose —
    // the contact page (which prints it) is linked instead.
    expect(visibleText(ar)).not.toContain("@");
  });
});
