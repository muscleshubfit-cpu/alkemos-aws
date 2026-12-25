/**
 * src/lib/blog-quality-gates.ts — AUDIT_REPORT.md §9-المرحلة 1, item 4
 * (2026-09-29): the EXPANDED deterministic P5 publish gate battery.
 *
 * WHY (audit F3/F6/F7): P5 previously checked only Latin contamination
 * (AR), duplicate titles and the daily quota — nothing enforced the
 * article SPEC at publish. Measured result: median 1,202 words vs the
 * 1500-2500 ask, 62/97 articles with ZERO external authority links,
 * ~124 raw keyword-list anchors, and quoted long-tail search phrases
 * pasted into prose (the §C4 stuffing pattern). Phase 0 (09dff50c)
 * added the length floor; this module adds the remaining battery —
 * every check DETERMINISTIC and cheap (regex/parse only, no AI):
 *
 *   G1  length ≥ 1000 words            (lives in p5-publish — Phase 0; value
 *                                       lowered 1300→1000 by owner order
 *                                       2026-10-02, Phase 323)
 *   G2  H2 section count ≥ 5           (the 5-7 H2 outline spec)
 *   G3  final FAQ count within 4-7     (EDITORIAL_FAQ_COUNT_RANGE)
 *   G4  ≥ 1 external AUTHORITY link    (EDITORIAL_AUTHORITY_DOMAINS —
 *                                       the whole blog is YMYL, so the
 *                                       gate applies to every article)
 *   G5  anchor grammar                 (EDITORIAL_ANCHOR_GRAMMAR_LAW:
 *                                       raw keyword-list anchors and
 *                                       >5-word stacks rejected unless
 *                                       the anchor is an exact post title)
 *   G6  quoted search phrases in prose (the §C4 keyword-stuffing pattern)
 *
 * Any violation → the P5 route throws → markQueueItemFailed with the
 * diagnostic → the 00:20 UTC dispatch backstop (M2-1) tops the day's slot up
 * with a fresh run (the audit's «أي فشل → إعادة توليد… البنية موجودة:
 * markFailed + backstop» — the exact mechanism the Phase-176 Latin gate
 * and the Phase-0 length gate already ride).
 *
 * Pure leaf module: no DB, no network — unit-testable in isolation.
 */

import { EDITORIAL_AUTHORITY_DOMAINS, EDITORIAL_FAQ_COUNT_RANGE } from "./blog-editorial-law";
// BLOG-DIVERSITY-ENGINE live fix (2026-11-13): tool-NAME anchor
// recognition — the same regex surface the deterministic tool-link pass
// uses (pure leaf, no new dependency class).
import { anchorNamesItsTool } from "./blog-tool-links";

export type GateLang = "en" | "ar";

/** G2 — count "## " H2 headings in the final body (the outline spec is
 * 5-7 H2s; the conclusion counts, the FAQ section is already lifted out
 * of the body at this point). */
export function countH2Sections(bodyMd: string): number {
  return (bodyMd.match(/^##[ \t]+\S/gm) || []).length;
}

/** Markdown links (images excluded): [anchor](url). */
const MD_LINK_RE = /\[([^\]]+)\]\(([^)\s]+)\)/g;

/** G4 — collect the AUTHORITY domains actually linked in the body.
 * Only links to EDITORIAL_AUTHORITY_DOMAINS count (audit F6 is about
 * trusted-authority linking in YMYL health content — a random external
 * link is not E-E-A-T). www. is tolerated; exact-host or subdomain of
 * a whitelisted authority passes. */
export function findAuthorityLinks(bodyMd: string): string[] {
  const found = new Set<string>();
  for (const m of bodyMd.matchAll(MD_LINK_RE)) {
    const url = m[2];
    if (!/^https:\/\//i.test(url)) continue;
    let host: string;
    try {
      host = new URL(url).hostname.toLowerCase();
    } catch {
      continue;
    }
    const bare = host.startsWith("www.") ? host.slice(4) : host;
    for (const d of EDITORIAL_AUTHORITY_DOMAINS) {
      if (bare === d || bare.endsWith(`.${d}`)) {
        found.add(d);
        break;
      }
    }
  }
  return [...found];
}

/**
 * Function words for the anchor-grammar gate: a 4+-word anchor with
 * NONE of these is a raw keyword list, not a grammatical phrase (the
 * audit's live evidence: "training adjustments menstrual cycle female
 * lifters" — 5 words, zero function words).
 */
const ANCHOR_FUNCTION_WORDS: Record<GateLang, Set<string>> = {
  en: new Set([
    "the", "a", "an", "of", "to", "for", "in", "on", "at", "with", "without",
    "and", "or", "but", "your", "you", "its", "it", "that", "which", "when",
    "while", "how", "what", "why", "where", "who", "is", "are", "was", "were",
    "be", "been", "do", "does", "did", "can", "could", "should", "would",
    "will", "from", "by", "as", "into", "over", "under", "between", "during",
    "before", "after", "about", "against", "per", "each", "every", "not",
    "no", "more", "most", "less", "least", "vs", "versus", "if", "than",
    "then", "so", "such", "both", "either", "neither", "own", "same", "s",
  ]),
  ar: new Set([
    "في", "من", "إلى", "الى", "على", "عن", "مع", "أو", "او", "و", "ثم",
    "بدون", "دون", "خلال", "بين", "عند", "بعد", "قبل", "لكي", "حتى", "كما",
    "إن", "أن", "ان", "التي", "الذي", "هذا", "هذه", "ذلك", "تلك", "كل",
    "بعض", "أفضل", "كيف", "لماذا", "متى", "أين", "هل", "ما", "كم", "لمن",
    "لذا", "حيث", "بينما", "أثناء", "ضمن", "عبر", "نحو", "داخل", "خارج",
    "فوق", "تحت", "أمام", "خلف", "لدى", "ليس", "بدلا", "بدل", "مثل", "مثلا",
    "يجب", "يمكن", "عندما", "إذا", "اذا", "أي", "اي", "هناك", "هنا",
  ]),
};

/** True iff the URL's host is (or is a subdomain of) an EDITORIAL
 *  AUTHORITY domain (www. tolerated) — the G4 citation surface. */
function isAuthorityUrl(url: string): boolean {
  try {
    const host = new URL(url).hostname.toLowerCase();
    const bare = host.replace(/^www\./, "");
    return EDITORIAL_AUTHORITY_DOMAINS.some(
      (d) => bare === d || bare.endsWith(`.${d}`),
    );
  } catch {
    return false;
  }
}

/** G5 — anchors that violate the grammar law: raw keyword lists (≥4
 * words, zero function words) or keyword stacks (>5 words) that are not
 * an exact published-post title. `legalTitles` = the exact titles of
 * published posts in the article's language (the P4 law allows the
 * article's exact title as an anchor) — case/punctuation-insensitive
 * comparison. Tool links and FAQ cards never plant such anchors; this
 * catches what the MODEL planted. */
export function findUngrammaticalAnchors(
  bodyMd: string,
  lang: GateLang,
  legalTitles: string[],
): string[] {
  const normalize = (s: string) =>
    s.trim().toLowerCase().replace(/[\u064B-\u0652]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const legal = new Set(legalTitles.map((t) => normalize(t)).filter(Boolean));
  const violations: string[] = [];
  for (const m of bodyMd.matchAll(MD_LINK_RE)) {
    const anchor = m[1].trim();
    if (!anchor) continue;
    // Image-syntax survivors and pure-symbol anchors are not prose.
    if (!/[\p{L}]/u.test(anchor)) continue;
    if (legal.has(normalize(anchor))) continue; // exact post title — allowed
    const words = anchor.split(/\s+/).filter(Boolean);
    // BLOG-RECOVERY-3 round-2 (2026-10-21, live run 39628616769): an anchor
    // pointing at an EDITORIAL AUTHORITY domain is a SOURCE CITATION — a
    // natural proper-noun name («إرشادات الكلية الأمريكية للطب الرياضي» →
    // acsm.org), not keyword stuffing (stuffing targets the site's OWN search
    // surface). Authority anchors within the AR word-economy threshold (≤7)
    // pass without the function-word check.
    if (words.length <= 7 && isAuthorityUrl(m[2])) continue;
    // BLOG-DIVERSITY-ENGINE live fix (2026-11-13, live runs 43462878375 +
    // 43466380856): an anchor that NAMES the tool it links — it contains
    // one of that exact tool route's trigger phrases — is the canonical
    // tool-name form instruction 8 (owner SEO directive 2026-09-01)
    // REQUIRES the review model to plant. Arabic tool names are idafa
    // construct chains («حاسبة مؤشر كتلة الجسم») — grammatical noun
    // phrases that structurally carry no function words, so the
    // keyword-list heuristic rejected them on EVERY repair cycle while
    // the model kept re-planting the same canonical name (the
    // instruction is mandatory; the name is the tool's) — a measured
    // publish deadlock. Same shape as the round-2 authority exemption: a
    // name-bound citation, not keyword stuffing — and PRECISION-bound:
    // the URL must resolve to the tool AND the anchor must contain one
    // of THAT tool's trigger phrases, within the ≤7 word-economy cap
    // (an 8+ word stack on a tool URL stays judged; a stuffing anchor
    // on a tool URL stays judged; the r2 canary below pins that).
    if (words.length <= 7 && anchorNamesItsTool(m[2], anchor)) continue;
    // BLOG-RECOVERY-3 (2026-10-21, live run 39580182779): the EN-calibrated
    // >5 auto-reject killed legitimate 6-word ARABIC noun clauses — measured
    // «كمية الماء التي يحتاجها الرياضي يوميًا» (6 words, carries the function
    // word التي, still auto-rejected). Arabic spends ~30-50% more words than
    // English on the same phrase; the stack threshold is per-language now.
    if (words.length > (lang === "ar" ? 7 : 5)) {
      violations.push(anchor);
      continue;
    }
    if (words.length >= 4) {
      const fn = ANCHOR_FUNCTION_WORDS[lang];
      let hasFunctionWord = words.some((w) =>
        fn.has(w.replace(/[^\p{L}\p{N}']/gu, "").toLowerCase()),
      );
      // BLOG-RECOVERY-3 (2026-10-21, same run): ARABIC FUSED MORPHOLOGY —
      // Arabic fuses prepositions + the definite article INTO the noun
      // (لـ+الطب = للطب، بـ+المنزل = بالمنزل)، so the standalone
      // function-word check can NEVER see them. Measured false positives
      // that kept failing every P4 repair cycle: «إرشادات الكلية الأمريكية
      // للطب الرياضي»، «الكلية الأمريكية للطب الرياضي» — both perfectly
      // grammatical authority anchors. A word carrying لل/بال/كال/وال/فال
      // is a PREPOSITIONED definite token — a construct-chain word, not a
      // bare keyword-list entry (the stuffing shape stacks bare nouns:
      // «تمارين بناء العضلات المنزل» — still flagged, canary-pinned). The
      // precision set is deliberately narrow (fused-with-article forms
      // only): plain-ال words stay insufficient, so the existing Arabic
      // keyword-list canary keeps failing as designed. EN is unchanged.
      if (lang === "ar" && !hasFunctionWord) {
        hasFunctionWord = words.some(
          (w) => w.length >= 4 && /^(?:لل|بال|كال|وال|فال)/.test(w),
        );
      }
      if (!hasFunctionWord) violations.push(anchor);
    }
  }
  return [...new Set(violations)];
}

/**
 * BLOG-DIVERSITY-ENGINE batch finding (2026-11-13, run 43438011549) —
 * DETERMINISTIC TITLE-PREFIX ANCHOR COMPLETION. The live failure class:
 * the review model plants an anchor that is the LINKED POST'S TITLE
 * HEAD (everything before the subtitle colon — e.g. «best protein
 * timing after a workout» for the post «Best Protein Timing After a
 * Workout: Maximize Muscle Growth»). The exact FULL title is the
 * explicitly-legal anchor form (the gate's legalTitles whitelist), but
 * the truncated head is not — it is 6+ words or a function-word-less
 * keyword list, so G5 rejects it and weak models keep re-planting a
 * DIFFERENT near-miss head every repair cycle (three cycles measured).
 * This pass completes any internal-blog-link anchor that normalizes to
 * a strict PREFIX of its linked post's title to that exact title —
 * URL untouched (link verification upstream is unaffected), prose
 * stays true to what the model cited, and the anchor lands on the
 * always-legal form. Same publish-layer philosophy as the deterministic
 * FAQ relevance filter (P5 edits only what is provably intended).
 */
export function completeTitlePrefixAnchors(
  bodyMd: string,
  posts: Array<{ title: string; slug: string }>,
): { bodyMd: string; completed: Array<{ from: string; to: string }> } {
  const bySlug = new Map<string, { title: string; slug: string }>();
  for (const p of posts) {
    if (p?.slug && p?.title) bySlug.set(p.slug, p);
  }
  const normalize = (s: string) =>
    s.trim().toLowerCase().replace(/[\u064B-\u0652]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const completed: Array<{ from: string; to: string }> = [];
  const out = bodyMd.replace(
    MD_LINK_RE,
    (full: string, anchorRaw: string, url: string) => {
      const internal = url.match(/\/(?:ar\/)?blog\/([^/?#]+)/);
      if (!internal) return full;
      let post: { title: string; slug: string } | undefined;
      try {
        post = bySlug.get(decodeURIComponent(internal[1]));
      } catch {
        post = bySlug.get(internal[1]);
      }
      if (!post) return full;
      const anchor = anchorRaw.trim();
      const na = normalize(anchor);
      const nt = normalize(post.title);
      if (!na || na === nt) return full; // already the exact legal title
      if (nt.startsWith(`${na} `)) {
        completed.push({ from: anchor, to: post.title });
        return `[${post.title}](${url})`;
      }
      return full;
    },
  );
  return { bodyMd: out, completed };
}

/**
 * G6 — quoted long-tail SEARCH phrases pasted into prose (audit §C4:
 * «your daily target for "how many calories should i eat to lose
 * weight" while still feeding muscle»). Deliberately CONSERVATIVE so a
 * legitimate quotation never false-fails:
 *   EN: a double-quoted span of ≥4 words, ALL lowercase, containing a
 *       search-intent marker (how / what / best / why / when / vs / for).
 *       Real prose quotes keep capitalization or punctuation.
 *   AR: a quoted span (double quotes or «guillemets») of ≥4 words that
 *       OPENS with a search-question word (كم / كيف / ما / متى / هل /
 *       أفضل / لماذا / أين) — the exact shape of the stuffed queries.
 */
export function findQuotedSearchPhrases(bodyMd: string, lang: GateLang): string[] {
  const violations: string[] = [];
  const push = (phrase: string) => {
    const p = phrase.trim();
    if (p && !violations.includes(p)) violations.push(p);
  };

  if (lang === "en") {
    // ART-12 (audit AI-GENERATION-PIPELINES 2026-11-15, P1): case-fold
    // BEFORE judging — the old `q !== q.toLowerCase()` guard treated a
    // capitalized query ("How to lose belly fat fast") as prose and let
    // it through (any capital letter bypassed the gate). The fold runs
    // first; the punctuation and question-word checks see the folded form.
    for (const m of bodyMd.matchAll(/"([^"\n]{8,200})"/g)) {
      const q = m[1].trim();
      const folded = q.toLowerCase();
      const words = folded.split(/\s+/).filter(Boolean);
      if (words.length < 4) continue;
      // No sentence punctuation = a raw pasted query (folded form).
      if (/[.!?;:]/.test(folded)) continue;
      if (/\b(how|what|best|why|when|vs|for|can|should|do)\b/.test(folded)) push(q);
    }
    return violations;
  }

  // ART-12: the AR regex now includes the CURLY quotes (“…”) — models
  // raised on typographic quotes planted pasted queries the straight-quote
  // class never saw.
  for (const m of bodyMd.matchAll(/[«“"]([^«»”“"\n]{8,200})[»”"]/g)) {
    const q = m[1].trim();
    const words = q.split(/\s+/).filter(Boolean);
    if (words.length < 4) continue;
    // NOTE: \b is ASCII-\w-boundary defined — it does NOT fire between
    // Arabic letters and space, so the question-word prefix uses an
    // explicit whitespace/end anchor instead.
    if (/^(كم|كيف|ما|ماذا|متى|هل|أفضل|لماذا|أين|افضل)(?:\s|$)/.test(q)) push(q);
  }
  return violations;
}

/** ART-15's heading normalizer + coverage check, extracted verbatim
 *  from runP5QualityGates (CONTENT-QUALITY-PIPELINE-REDESIGN 2026-12-25:
 *  the S2 science review reuses the SAME outline-commitment law — one
 *  law, no fork). Normalization: case-folded, punctuation stripped,
 *  Arabic diacritics/article/letter-variants folded. Returns the
 *  violation messages (empty = covered). */
export function outlineCoverageViolations(
  outlineHeadings: string[],
  bodyMd: string,
): string[] {
  const normalizeHeading = (h: string) =>
    String(h ?? "")
      .toLowerCase()
      .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
      .replace(/[إأآا]/g, "ا")
      .replace(/ى/g, "ي")
      .replace(/ة/g, "ه")
      .replace(/ال(?=\S)/g, "")
      .replace(/[^\p{L}\p{N}\s]/gu, " ")
      .replace(/\s+/g, " ")
      .trim();
  const bodyNorm = normalizeHeading(bodyMd);
  // CONTENT-QUALITY-PIPELINE-REDESIGN (2026-12-25): only STRING headings
  // are enforceable commitments — legacy queue rows may carry object-
  // shaped section entries (measured in the wild: [{h2: "s1"}, …]),
  // and a non-string entry is not a heading to enforce (String({…})
  // would read "[object Object]" and false-fail every row that carries
  // the legacy shape).
  const headings = outlineHeadings.filter(
    (h): h is string => typeof h === "string" && h.trim().length > 0,
  );
  const missing = headings
    .map(normalizeHeading)
    .filter((h) => h.length > 2 && !bodyNorm.includes(h));
  if (missing.length > 0) {
    return [
      `${missing.length} outline section heading(s) missing from the final body: ${missing.slice(0, 3).map((h) => `"${h}"`).join(", ")}`,
    ];
  }
  return [];
}

/** The full battery's verdict for one article. `args` carries the two
 * computed artifacts P5 already has: the final BODY markdown (post
 * FAQ-lift + tool-link pass) and the final FAQ list (post relevance +
 * Latin gates, incl. the research0 degraded path — capped at max by the
 * caller). Returns every violation message — empty array = publish. */
export function runP5QualityGates(args: {
  lang: GateLang;
  bodyMd: string;
  faqCount: number;
  legalTitles: string[];
  /** ART-15 (audit P1): the outline's H2 headings — every one must appear
   *  in the final body (P4 may polish wording but not DROP sections). */
  outlineHeadings?: string[];
}): string[] {
  const { lang, bodyMd, faqCount, legalTitles } = args;
  const violations: string[] = [];

  const h2 = countH2Sections(bodyMd);
  if (h2 < 5) {
    violations.push(`only ${h2} H2 sections (< 5 floor)`);
  }

  // ART-15 (audit AI-GENERATION-PIPELINES 2026-11-15, P1 bucket 9): the
  // OUTLINE COMMITMENT check — the review pass could silently drop or
  // rename sections and nothing verified the delivered body still covers
  // the outline the article promised. Every outline heading (normalized:
  // case-folded, punctuation stripped, Arabic diacritics/article removed)
  // must appear in the normalized body. A missing heading is a battery
  // violation → p4-review repairs by restoring the section.
  // CONTENT-QUALITY-PIPELINE-REDESIGN (2026-12-25): the logic now lives
  // in the exported outlineCoverageViolations helper (S2 reuses it —
  // one law, no fork); the composed behavior is unchanged.
  if (args.outlineHeadings && args.outlineHeadings.length > 0) {
    violations.push(...outlineCoverageViolations(args.outlineHeadings, bodyMd));
  }

  if (faqCount < EDITORIAL_FAQ_COUNT_RANGE.min || faqCount > EDITORIAL_FAQ_COUNT_RANGE.max) {
    violations.push(
      `FAQ count ${faqCount} outside the ${EDITORIAL_FAQ_COUNT_RANGE.min}-${EDITORIAL_FAQ_COUNT_RANGE.max} range`,
    );
  }

  const authority = findAuthorityLinks(bodyMd);
  if (authority.length < 1) {
    violations.push(
      `no external authority link (${EDITORIAL_AUTHORITY_DOMAINS.slice(0, 3).join("/")}… — YMYL E-E-A-T floor)`,
    );
  }

  const badAnchors = findUngrammaticalAnchors(bodyMd, lang, legalTitles);
  if (badAnchors.length > 0) {
    violations.push(
      `${badAnchors.length} ungrammatical keyword-list anchor(s): ${badAnchors.slice(0, 3).map((a) => `"${a}"`).join(", ")}`,
    );
  }

  const quotedQueries = findQuotedSearchPhrases(bodyMd, lang);
  if (quotedQueries.length > 0) {
    violations.push(
      `${quotedQueries.length} quoted search phrase(s) in prose: ${quotedQueries.slice(0, 3).map((q) => `"${q}"`).join(", ")}`,
    );
  }

  return violations;
}

// ─────────────────────────────────────────────────────────────────────
// PHASE 5-D (stage د — owner order 2026-10-31 «نفّذ جميع المراحل المتبقية»
// approving Phase-4 §12-5): the MANUAL-PUBLISH BATTERY for AI drafts.
//
// THE GAP IT CLOSES (Phase-2 §7-د honest verdict): the article_generate
// fallback path ships drafts with NO grounded research (by design) and
// CANNOT publish itself (is_published=false always — humans are the
// publish point), but the manual publish carried NO battery: the
// Phase-2 measurement found 3/3 published ai:article_generate posts with
// ZERO authority links and 2/3 below the length floor. The automated
// path's deterministic battery lives in /api/cron/blog/p5-publish; the
// editor writes straight to Supabase (no server hook) — so THIS light
// battery runs in the editor (client-side) at the publish click, for
// rows whose source === "ai:article_generate" ONLY (manual articles are
// untouched — a human who wrote the content IS the review).
//
// THE BATTERY (Phase-2 §7-د verbatim — reuse, no new logic):
//   1. Word floor 1000 — the SAME floor the automated P5 enforces
//      (P5_WORD_FLOOR, Phase 323 owner order 1300→1000).
//   2. G4 authority link ≥ 1 — the same findAuthorityLinks the P5
//      battery uses (YMYL E-E-A-T floor).
//   3. HEAD verification — the same verifyBodyLinks the P5 publish runs:
//      CONFIRMED-dead (404/410) links are a VIOLATION named for the
//      human to fix or remove (the automated path auto-removes them;
//      the manual gate teaches instead of editing the owner's text).
//      Inconclusive verdicts (403/405/429/timeout/CORS-opaque) stay
//      fail-open exactly like P5 — an authority that refuses HEAD must
//      never cost a good citation.
// ─────────────────────────────────────────────────────────────────────

import { verifyBodyLinks } from "./blog-link-verify";

/** The ONE source value the battery applies to (Phase-2 measurement
 *  class). Anything else — including every manual article — is exempt. */
export const AI_DRAFT_SOURCE = "ai:article_generate";

/** The manual-publish word floor — mirrors P5_WORD_FLOOR (blog-pipeline
 *  keeps the automated constant; this is the SAME number by law). */
export const AI_DRAFT_PUBLISH_WORD_FLOOR = 1000;

/** Pure scoping decision (unit-tested): the battery applies ONLY when
 *  the row is going published AND its source is the AI-draft class. */
export function manualPublishBatteryApplies(
  source: string | null | undefined,
  goingPublished: boolean,
): boolean {
  return goingPublished && source === AI_DRAFT_SOURCE;
}

/**
 * The light deterministic battery for a manually-published AI draft.
 * Returns the violations (empty = publish may proceed) plus the link
 * verdicts for the editor's teaching message. Pure reuse: the word
 * count is the exact countWords expression from blog-pipeline (kept
 * inline here so this module stays dependency-light and CLIENT-SAFE —
 * blog-pipeline imports the server-only ai-provider layer; a parity
 * canary in blog-draft-publish-battery.test.ts pins the two identical).
 */
export async function runAiDraftPublishBattery(args: {
  lang: GateLang;
  bodyMd: string;
  /** TEST seam — verifyBodyLinks' own injectable fetch (no network in
   *  canaries); production omits it and the real fetch runs. */
  fetchImpl?: (url: string, init?: RequestInit) => Promise<Response>;
}): Promise<{
  violations: string[];
  deadLinks: string[];
  unverifiedLinks: string[];
  wordCount: number;
}> {
  const { bodyMd } = args;

  // (1) word floor — the countWords expression, byte-identical.
  const wordCount = bodyMd.split(/\s+/).filter(Boolean).length;
  const violations: string[] = [];
  if (wordCount < AI_DRAFT_PUBLISH_WORD_FLOOR) {
    violations.push(
      `only ${wordCount} words (< ${AI_DRAFT_PUBLISH_WORD_FLOOR} floor — the automated pipeline enforces the same floor at P5)`,
    );
  }

  // (3) HEAD verification FIRST (the P5 order): confirmed-dead links are
  // named for the human; inconclusive stays fail-open.
  const linkVerify = await verifyBodyLinks(
    bodyMd,
    args.fetchImpl ? { fetchImpl: args.fetchImpl } : undefined,
  );
  if (linkVerify.dead.length > 0) {
    violations.push(
      `${linkVerify.dead.length} confirmed-dead citation link(s): ${linkVerify.dead.slice(0, 3).join(", ")}`,
    );
  }

  // (2) G4 authority floor — on the body the human is about to publish.
  const authority = findAuthorityLinks(bodyMd);
  if (authority.length < 1) {
    violations.push(
      `no external authority link (${EDITORIAL_AUTHORITY_DOMAINS.slice(0, 3).join("/")}… — YMYL E-E-A-T floor)`,
    );
  }

  return {
    violations,
    deadLinks: linkVerify.dead,
    unverifiedLinks: linkVerify.unverified,
    wordCount,
  };
}


/* ─────────────────────────────────────────────────────────────────────
 * ART-15 (audit P1 bucket 9): the 5-gram PROSE-SIMILARITY check. The
 * topic-level dedup protects TITLES; nothing compared the BODY against
 * the last published articles — a regenerated article could ship
 * near-identical prose to last week's. The measure: 5-token shingles
 * (normalized), CONTAINMENT = |new ∩ published| / |new| against each of
 * the last N published bodies of the same language; a containment above
 * the ceiling means a quarter-plus of the new article's sentences already
 * exist verbatim — regeneration, not review, is the repair.
 * ───────────────────────────────────────────────────────────────────── */

/** Tokenize + normalize prose into comparable tokens. */
function shingleTokens(text: string): string[] {
  return String(text ?? "")
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .filter((t) => t.length > 0);
}

/** The set of 5-token shingles of a text (fewer tokens → the whole text
 *  as one shingle; empty for empty input). */
export function shingle5Grams(text: string): Set<string> {
  const tokens = shingleTokens(text);
  const grams = new Set<string>();
  if (tokens.length === 0) return grams;
  if (tokens.length < 5) {
    grams.add(tokens.join(" "));
    return grams;
  }
  for (let i = 0; i + 5 <= tokens.length; i++) {
    grams.add(tokens.slice(i, i + 5).join(" "));
  }
  return grams;
}

/** The containment ceiling — ≥ this fraction of the NEW body's 5-grams
 *  appearing inside ONE published body is wholesale prose reuse. */
export const SHINGLE_CONTAINMENT_CEILING = 0.2;

/** Max 5-gram containment of the new body against each published body.
 * Returns null when either side carries too little prose to judge. */
export function maxShingleContainment(
  newBody: string,
  publishedBodies: string[],
): { ratio: number; againstIndex: number } | null {
  const mine = shingle5Grams(newBody);
  if (mine.size < 40) return null; // too short to judge honestly
  let best = { ratio: 0, againstIndex: -1 };
  publishedBodies.forEach((pub, i) => {
    const theirs = shingle5Grams(pub);
    if (theirs.size === 0) return;
    let hits = 0;
    for (const g of mine) if (theirs.has(g)) hits++;
    const ratio = hits / mine.size;
    if (ratio > best.ratio) best = { ratio, againstIndex: i };
  });
  return best.againstIndex >= 0 ? best : null;
}