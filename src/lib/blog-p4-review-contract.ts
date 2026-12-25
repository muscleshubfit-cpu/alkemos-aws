/**
 * BLOG P4 REVIEW CONTRACT — the single shared source of the P4
 * (reviewAndEnhance) review prompt + the LIVE battery's
 * production-shaped T4 harness pieces.
 *
 * WHY THIS MODULE EXISTS (AI-PROVIDERS-REPAIR-R2, owner order
 * 2026-12-21 «استكمل إصلاح منظومة المزودين» — independent-review gap 1):
 * the battery's T4 previously shipped its own MINIATURE review prompt
 * (~800-word synthetic draft, plain-markdown output contract, 700-word
 * success bar) — a harness shape that shares nothing with the production
 * P4 call it was certifying models for. A model that passed that T4 was
 * then cited as a "measured P4 backup" even though production P4 sends
 * the FULL editorial contract (~10.4-11.1k est tokens with its 6400
 * max_tokens + 800 reserve) and REQUIRES the strict-JSON
 * {articleMd, …} contract with the length-preservation law. This module
 * ends the fork: the production prompt builder lives HERE, blog-pipeline
 * composes from it (byte-identical — the D-2 canary
 * blog-p4-point-editing-d2.test.ts pins the composed prompt), and
 * scripts/ai-providers/model-battery.mts imports the SAME builder + a
 * production-shaped draft fixture so T4 finally measures the surface P4
 * actually sends.
 *
 * WHAT RIDES HERE (and nothing else — pure leaf, no engine imports):
 *   1. buildP4ReviewPrompt()   — the production P4 prompt (verbatim
 *      template, moved from blog-pipeline.ts reviewAndEnhance).
 *   2. buildP4BatteryDraft()   — the T4 fixture: a deterministic,
 *      production-SHAPED article draft (structure + size of the real
 *      P2 output the review pass receives).
 *   3. P4_BATTERY_SHAPE + p4ChainEstimateTokens() — the harness
 *      self-check that the T4 payload lands in the production est
 *      window (10400-11100 tokens: prompt/4 + maxTokens 6400 + 800
 *      reserve — the registry blog:review estimate).
 *   4. evaluateP4ReviewBatteryOutput() — the honest T4 verdict:
 *      completed review (finish=stop + strict-JSON parse with
 *      articleMd) AND content/structure preservation (length contract,
 *      H2 heading sequence, FAQ 4-7). A model that truncates, shrinks
 *      the article, drops headings or breaks the JSON contract FAILS —
 *      it is never "pass" before it is proven on this shape (owner
 *      order 2026-12-21: «لا تعلن نجاح P4 قبل إثباته بحمولة إنتاجية
 *      مماثلة»).
 */

import {
  EDITORIAL_ANCHOR_GRAMMAR_LAW,
  EDITORIAL_AUTHORITY_DOMAINS,
  EDITORIAL_FAQ_COUNT_RANGE,
  EDITORIAL_LANG_RULE,
  EDITORIAL_POINT_EDITING,
  EDITORIAL_POLISH_ONLY,
  EDITORIAL_WORD_TARGET,
} from "./blog-editorial-law";

/* ─────────────────────────────────────────────────────────────────
 * Shared word counter — moved VERBATIM from blog-pipeline.ts (one
 * law, no fork: the pipeline re-exports this; the battery imports it).
 * ───────────────────────────────────────────────────────────────── */
export function countWords(md: string): number {
  return md.split(/\s+/).filter(Boolean).length;
}

/** B1 repair-directive preface — moved VERBATIM from blog-pipeline.ts
 *  (the one-shot P5-repair note the review prompt embeds when the
 *  queue row carries repair diagnostics). */
function repairDirectiveBlock(directive: string): string {
  return `REPAIR RETRY — the previous version of this article was REJECTED by the publish quality gates for EXACTLY these violations (fix every one at its actual cause this time; all the standing instructions below still apply in full):
${directive}
Fixing a violation means correcting its cause — e.g. FAQ count: add a genuinely on-topic question this article already answers; ungrammatical anchor: rewrite the anchor as a natural grammatical phrase; missing authority link: add a real one you are certain exists; Latin tokens: replace them with their Arabic equivalents. NEVER mask a violation with filler, repetition, padding, or invented facts — an honest, deep article that fails a gate is preferred to a hollow one that games it.
`;
}

/* ── CONTENT-QUALITY-REPAIR-FIRST (owner order 2026-12-25): the
 * DETERMINISTIC-NOTES channel — a second, honest preface for the S1
 * construction audit and the S2 science review findings on a NORMAL
 * run. The B1 block above is a REPAIR RETRY (a previous version WAS
 * rejected by the publish gates — that preface would be a lie for a
 * first-pass draft that was never rejected); these notes are directed
 * findings on THIS draft — «اكتشاف المشكلة ← تحديد موضعها ← إصلاحها ←
 * إعادة فحصها»: the findings name their section, values and reason,
 * and the polish + bounded rebuild below fixes them at their cause
 * before S4/P5 re-measure. */
function directedNotesBlock(notes: string): string {
  return `DIRECTED REVIEW NOTES — deterministic audits of THIS draft (this is NOT a retry; the draft was not rejected): fix every item below at its actual cause; all the standing instructions that follow still apply in full.
${notes}
NEVER mask a gap with filler, repetition, padding, or invented facts — an honest, deep article is preferred to a hollow one that games a check.
`;
}

/* ── POST-DEPLOYMENT-CONTENT-QUALITY-VALIDATION (owner order
 * 2026-12-25): the directed-notes channel's BOUNDED COMPOSITION.
 *
 * THE MEASURED DEFECT this closes: the S1+S2 directives join into a
 * single sanitizeRepairDirective line with a hard 1500-char slice. On
 * the real measured shapes (the shallow-no-citation draft: S2
 * source-gap 364 + S1 rebuild 1265 = 1631; the four published-error
 * violations + source gap = 1735) the slice cut MID-WORD and silently
 * dropped the channel's tail laws — on the shallow-no-citation class
 * it dropped «never invent a citation — use ONLY instruction 9's
 * verified pages» ENTIRELY, i.e. the anti-invention law was lost
 * exactly on the highest invention-risk drafts, and every truncated
 * finding wasted a repair cycle downstream (P5 catches it, but at the
 * cost of a full extra P4 round).
 *
 * THE LAW this composer enforces: when everything fits, the output is
 * byte-identical to the plain join (the common case — zero behavior
 * change). When it does not fit, each present channel is re-rendered
 * through its own budget-aware builder: its laws always survive, only
 * COMPLETE findings ride (never a mid-sentence cut), and an honest
 * omission marker tells the model the list is bounded (the P5 battery
 * re-verifies every finding). The composed channel stays within the
 * SAME 1500-char cap — the T4 window law is untouched. */
export const DETERMINISTIC_NOTES_CHAR_CAP = 1_500;

export interface DeterministicNotesChannel {
  /** The channel's full directive text ("" = audit clean — excluded). */
  full: string;
  /** Budget-bounded rebuild: laws intact, complete findings only,
   *  honest omission markers, output ≤ budget. */
  bounded: (budget: number) => string;
}

export function composeDeterministicNotes(
  channels: DeterministicNotesChannel[],
  cap: number = DETERMINISTIC_NOTES_CHAR_CAP,
): string {
  const present = channels.filter((c) => c.full.length > 0);
  if (present.length === 0) return "";
  const sep = "\n\n";
  const plain = present.map((c) => c.full).join(sep);
  if (plain.length <= cap) return plain;
  const budget = Math.max(0, cap - sep.length * (present.length - 1));
  // Proportional shares with a floor (600 = the compact-render floor:
  // both construction laws + both compact gaps ≈ 543) so no channel is
  // starved below its viable minimum; a share never exceeds the
  // channel's own full length.
  const totalLen = present.reduce((n, c) => n + c.full.length, 0);
  const shares = present.map((c) =>
    Math.min(c.full.length, Math.max(600, Math.floor((c.full.length / totalLen) * budget))),
  );
  // Clamp the sum back to the budget, taking the excess from the
  // largest share first (never below the 600 floor while excess allows).
  let over = shares.reduce((a, b) => a + b, 0) - budget;
  if (over > 0) {
    const order = present.map((_, i) => i).sort((a, b) => shares[b] - shares[a]);
    for (const i of order) {
      const cut = Math.min(over, Math.max(0, shares[i] - 600));
      shares[i] -= cut;
      over -= cut;
      if (over <= 0) break;
    }
  }
  return present.map((c, i) => c.bounded(shares[i])).join(sep);
}

export type P4ReviewLang = "en" | "ar";

/** The internal-link candidate rows the prompt renders (production
 *  shape: blog-pipeline's InternalLinkCandidate). */
export type P4InternalLinkCandidate = { slug: string; title: string };

/** The production P4 review prompt — composed VERBATIM by
 *  blog-pipeline.reviewAndEnhance (byte-identity pinned by the D-2
 *  canary) and by the battery's T4. Args mirror the call site:
 *  title = outline.title · sections = outline.sections ·
 *  internalCandidates = the P3 internal-link pool (sliced to 15) ·
 *  directive = sanitizeRepairDirective(repairDiagnostics) output.
 *  (focusKeyword does NOT ride the prompt — production reaches it only
 *  through the ReviewEditorialContext's relevanceHint at the parse
 *  site; it is deliberately absent from this signature.) */
export function buildP4ReviewPrompt(args: {
  lang: P4ReviewLang;
  draftMd: string;
  title: string;
  sections: string[];
  internalCandidates: P4InternalLinkCandidate[];
  /** Pre-sanitized one-shot repair note (null on every normal run). */
  directive?: string | null;
  /** CONTENT-QUALITY-REPAIR-FIRST: pre-sanitized deterministic S1/S2
   *  findings (the directed-notes channel — absent when the audits
   *  are clean). */
  notes?: string | null;
}): string {
  const { lang, draftMd, title, sections, internalCandidates, directive, notes } = args;
  // PHASE 157 ROOT FIX verbatim: the internal-link prefix is the run
  // language's real blog mount (EN → /blog/ · AR → /ar/blog/).
  const blogPrefix = lang === "ar" ? "/ar/blog" : "/blog";
  const candidates =
    internalCandidates.length > 0
      ? internalCandidates.slice(0, 15).map((c) => `- ${blogPrefix}/${c.slug} → ${c.title}`).join("\n")
      : "(no previous posts yet)";

  // CONTENT-QUALITY-PIPELINE-REDESIGN (owner order 2026-12-25): P4 is
  // the FINAL POLISH LAYER of a four-stage pipeline — construction
  // (S1) and deterministic scientific review (S2) happened upstream,
  // and a deterministic post-edit gate (S4) compares this pass's output
  // against the draft (numbers/links/headings/citations preserved, net
  // loss ≤15%). The historical LENGTH CONTRACT made THIS stage a
  // constructor ("expand thin sections… offset every deletion by
  // deepening…") — the measured inversion: drafts arrived thin and the
  // review rebuilt them badly (queue row 00ee0332: the review's own
  // changesSummary says "Expanded sections to meet the 1200+ word floor
  // by adding depth" — construction work inside a polish pass). The
  // contract below is now the SUBSTANCE CONTRACT: polish preserves the
  // draft's depth; it never adds and never condenses. The floor guard
  // stays (the BLOG-RECOVERY-3 shrinkage class 1217→671 is still
  // guarded — deterministically at S4/P5 now, prompt-side here).
  const draftWords = countWords(draftMd);

  // PHASE 173 (current law): NO closing CTA in the article — the site
  // renders its membership card after the article; the article ends with
  // its content. History: archive/PROMPT-LAW-HISTORY.md.
  // SITE-REVIEW M2-2 (defect E-02's dominant class): instruction 6 below
  // carries the REWRITE-ON-TOPIC mandate as an explicit GENERATION
  // instruction. SITE-REVIEW M2-3: the TARGET LENGTH line composes
  // EDITORIAL_WORD_TARGET (the shared raised-target law).
  // CONTENT-QUALITY-SKILLS D-2: the POINT-EDITING block composes
  // EDITORIAL_POINT_EDITING between instruction 1 and 2.
  // CONTENT-QUALITY-PIPELINE-REDESIGN (2026-12-25): the LENGTH CONTRACT
  // became the SUBSTANCE CONTRACT (polish preserves substance; it never
  // rebuilds — the S4 gates measure the delta), and the POLISH-ONLY law
  // composes directly after the point-editing block.
  return `You are a senior editor doing the FINAL POLISH PASS of a fitness blog article.
${EDITORIAL_LANG_RULE[lang]}

ARTICLE TITLE: ${title}
TARGET LENGTH: ${EDITORIAL_WORD_TARGET[lang]} — the draft below already carries its depth; maintain it through polishing (never pad with filler, never thin it out).
SUBSTANCE CONTRACT: the draft below is ~${draftWords} words and it is the SUBSTANCE — every fact, number, worked example, calculation, table and citation in it SURVIVES this pass. Polishing may trim repetition and filler, never more than ~15% of the draft's words net (never below the publish floor): polish, not condensation, never a rebuild. NEVER manufacture length with filler, repeated advice, or padding. Do NOT add new sections, claims, or depth — construction happened upstream. ONE bounded exception: a REPAIR/REBUILD directive above may name specific missing elements — ADD exactly those (derived from the draft's numbers or standard formulas, inputs shown), nothing else — a targeted repair, never open construction.
${directive ? repairDirectiveBlock(directive) : ""}${notes ? directedNotesBlock(notes) : ""}
DRAFT (markdown):
"""
${draftMd}
"""

EXISTING SITE POSTS you may internally link to (slug → title):
${candidates}

DO ALL OF THE FOLLOWING:
1. Proofread: fix grammar/spelling, improve flow, remove repetition (merge advice that appears in more than one section into its single best home; delete generic motivational filler; if a point is simple, keep it simple).
${EDITORIAL_POINT_EDITING[lang]}
${EDITORIAL_POLISH_ONLY[lang]}
2. ANSWER-FIRST CHECK (mandatory): if the opening 1-2 paragraphs do not DIRECTLY answer the title's core question, rewrite them so they do — specific, quotable, 2-4 sentences, no scene-setting warm-up, no restating the title.
3. Keyword coverage: verify every main keyword & LSI term appears naturally at least once; add a sentence ONLY where missing, and never at the cost of natural language (fix any sentence that reads as keyword stuffing).
4. FACT GUARD (a GUARD, not a deletion license): a number, dose, or study the draft carries WITH a valid authority link STAYS. Remove or soften ONLY a claim that is BOTH unverifiable AND hazardous — replace it with generic phrasing like "research suggests", never deleting the surrounding guidance. If a number looks arithmetically inconsistent, CORRECT it and name the fix in factCheckNotes — never strip the worked example it lives in. NEVER fabricate citations; an authority link you ADD must be a page you are certain exists (instruction 9's verified list). Timing, dosage, and outcome claims read as commonly recommended, context-dependent ranges — never absolute rules.
5. E-E-A-T GUARD: delete any fabricated client story, testimonial, personal experience, coaching case, credential, or claimed experiment. Keep expert reasoning and the practical coaching perspective. Do not insert the coach's name into the body.
6. FAQ SECTION: keep the "## " FAQ section — ${EDITORIAL_FAQ_COUNT_RANGE.min}-${EDITORIAL_FAQ_COUNT_RANGE.max} questions serving THIS article's search intent; REWRITE any generic or loosely-worded question to sit on THIS article's own topic — each question must clearly name the article's topic and share at least 2 meaningful words with the article's title/focus keyword (at publish, a question that doesn't is dropped by the deterministic relevance filter and the count then fails the ${EDITORIAL_FAQ_COUNT_RANGE.min}-${EDITORIAL_FAQ_COUNT_RANGE.max} gate); DELETE any off-topic or generic question the article doesn't need; answers stay plain text (no links inside FAQ answers).
7. Add EXACTLY 2-4 internal links using [anchor](${blogPrefix}/slug) format on fitting anchor text from the list above (only real slugs — copy the prefix exactly as shown). ${EDITORIAL_ANCHOR_GRAMMAR_LAW}
8. FREE-TOOL LINKS (owner directive 2026-09-01): wherever the text naturally mentions calories, macros/protein targets, body fat, BMI, water intake, or meal plans, link that phrase to the matching FREE tool in [anchor](url) format — ONLY these URLs, max 3 total, each used at most once${lang === "ar" ? " — USE THE /ar/ MIRRORS EXACTLY AS LISTED (Arabic readers must land on Arabic-rendering URLs; the EN paths are wrong for this article)" : ""}:
${lang === "ar"
    ? `   - السعرات → [anchor](/ar/tools/calorie-calculator)
   - الماكروز/البروتين → [anchor](/ar/tools/macro-calculator)
   - نسبة الدهون → [anchor](/ar/tools/body-fat-calculator)
   - BMI → [anchor](/ar/tools/bmi-calculator)
   - الماء/الترطيب → [anchor](/ar/tools/water-tracker)
   - خطة الوجبات → [anchor](/ar/meal-planner)`
    : `   - calories → [anchor](/tools/calorie-calculator)
   - macros/protein needs → [anchor](/tools/macro-calculator)
   - body fat → [anchor](/tools/body-fat-calculator)
   - BMI → [anchor](/tools/bmi-calculator)
   - water intake/hydration → [anchor](/tools/water-tracker)
   - meal plan/meal prep → [anchor](/meal-planner)`}
9. EXTERNAL AUTHORITY LINKS (YMYL E-E-A-T floor — REQUIRED; the publish gate REJECTS an article with zero of them): include AT LEAST ONE and at most 2 external links, ONLY to well-known authoritative domains (${EDITORIAL_AUTHORITY_DOMAINS.join(", ")}) in [anchor](https://...) format — each link must directly support the sentence it is attached to; do NOT add links for linking's sake. When not certain a URL exists, use one of these stable VERIFIED pages: https://www.who.int/news-room/fact-sheets/detail/healthy-diet · https://www.who.int/news-room/fact-sheets/detail/physical-activity · https://www.ncbi.nlm.nih.gov/books/NBK537084/
10. Keep all "## " section structure (including the FAQ section); output the COMPLETE final article. Do NOT append any closing call-to-action, marketing outro, or "join Alkemos" pitch paragraph — the website already renders its CTA cards after the article; the article itself must end with its content (the conclusion/summary).

Return STRICT JSON only:
{
  "articleMd": "full final article markdown",
  "changesSummary": ["short change notes"],
  "keywordCoverage": "good|partial|poor",
  "factCheckNotes": "what was removed/softened and why",
  "internalLinks": [{"slug":"used-slug","anchorText":"anchor"}],
  "externalLinks": [{"url":"https://...","anchorText":"anchor"}]
}`;
  // NOTE: `sections` (the outline's H2 list) is intentionally NOT
  // interpolated by the template — production behavior preserved
  // byte-for-byte (the outline reaches the model only through the
  // title and the draft itself). Kept in the signature because the
  // caller has it and future prompt laws may compose it explicitly.
  void sections;
}

/* ─────────────────────────────────────────────────────────────────
 * T4 BATTERY FIXTURE — the production-shaped draft.
 *
 * Size law (registry blog:review, measured 2026-10-16): the production
 * review call carries the FULL draft inside the editorial contract —
 * total est ≈ 10.4k-11.1k tokens (prompt/4 + 6400 max_tokens + 800
 * reserve). With the instruction block ≈ 5.3k chars and the candidate
 * list ≈ 1k chars, a ~1.4-1.5k-word draft lands the payload inside
 * that window. The fixture below is a DETERMINISTIC English draft with
 * the production P2 output structure (answer-first intro · 6 H2
 * sections with realistic coaching content, numbers and links · a
 * 5-question FAQ · short conclusion) so every run measures the same
 * comparable surface.
 * ───────────────────────────────────────────────────────────────── */

export const P4_BATTERY_DRAFT_TITLE = "How Much Creatine Do You Really Need?";

export const P4_BATTERY_DRAFT_SECTIONS = [
  "What Creatine Actually Does in Your Body",
  "The Standard Dose: What the Research Supports",
  "Loading vs. Steady Intake: Which Is Right for You",
  "Safety, Hydration, and Common Side Effects",
  "How to Track Whether It Is Working",
] as const;

/** The internal-link candidate pool the battery prompt renders
 *  (production shape: 15 rows of slug → title). */
export const P4_BATTERY_DRAFT_CANDIDATES: readonly P4InternalLinkCandidate[] = [
  { slug: "protein-intake-guide", title: "How Much Protein Do You Need Per Day?" },
  { slug: "pre-workout-nutrition", title: "What to Eat Before a Workout" },
  { slug: "post-workout-recovery", title: "Recovery Basics: Sleep, Protein, and Walking" },
  { slug: "beginner-strength-program", title: "A 12-Week Beginner Strength Program" },
  { slug: "water-intake-daily", title: "How Much Water Should You Drink Daily?" },
  { slug: "muscle-gain-calorie-surplus", title: "Building Muscle in a Calorie Surplus" },
  { slug: "cutting-without-losing-muscle", title: "Cutting Without Losing Muscle" },
  { slug: "supplements-that-work", title: "Supplements With Real Evidence Behind Them" },
  { slug: "training-frequency", title: "How Often Should You Train Each Muscle?" },
  { slug: "home-gym-essentials", title: "Home Gym Essentials on a Budget" },
  { slug: "progressive-overload", title: "Progressive Overload Explained Simply" },
  { slug: "sleep-and-recovery", title: "Why Sleep Is Your Best Legal PED" },
  { slug: "deadlift-technique", title: "Deadlift Technique Step by Step" },
  { slug: "squat-depth", title: "How Deep Should You Squat?" },
  { slug: "faqs-about-supplements", title: "Your Supplement Questions, Answered" },
];

/** The deterministic production-shaped draft. Content: realistic
 *  coaching prose with a few numbers and two authority links (the
 *  review's FACT GUARD may soften numbers but must keep the article
 *  publishable), a 5-question FAQ, and a conclusion — the P2 shape,
 *  sized at ~1,000-1,100 words so the composed T4 request lands inside
 *  the production est window (the unit test pins the window). */
export function buildP4BatteryDraft(): string {
  return `If you have ever stood in front of a supplement shelf wondering whether the tub of creatine is worth it, the short answer is that for most people who lift weights, it is one of the very few supplements with a strong evidence base behind it. The standard research-supported dose is about 3 to 5 grams of creatine monohydrate per day, taken consistently, with or without a loading phase. You do not need the expensive versions or the double dose printed on some labels — you need consistency and realistic expectations.

Creatine is not a hormone, a steroid, or a stimulant. It is a compound your body already makes and stores mostly in your muscles, where it helps regenerate adenosine triphosphate, the energy currency your cells spend during short, intense efforts. Supplementing raises those stores by roughly 20 to 40 percent, so your muscles can turn energy over slightly faster during heavy sets or sprints.

## What Creatine Actually Does in Your Body

Inside the muscle cell, creatine binds to phosphate to form phosphocreatine. During a set of five heavy reps, your body burns through its immediate ATP stores within seconds, and phosphocreatine donates its phosphate group to rebuild ATP on the spot. Supplementing stretches the time you can sustain high-force output before energy has to come from slower systems — which is why the effect shows up in the sixth to twelfth repetition of a heavy set or in repeated sprints, rather than in maximal single lifts or long steady endurance work.

There is also a cell-hydration effect: creatine draws water into the muscle cell, one reason early scale weight often rises in the first weeks. That water is intracellular, not the puffy kind under the skin. The performance upside is real but modest — across many studies, typical strength gains over a training block run about 5 to 15 percent better than training alone.

## The Standard Dose: What the Research Supports

The most-studied form is plain creatine monohydrate, and the most-studied protocol is 3 to 5 grams daily. It has been examined for decades in hundreds of trials across athletes and older adults — the reason it is the cheapest tub on the shelf. You can read the major sports-nutrition position at the [International Society of Sports Nutrition](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC5753984/).

The 5-gram figure is not a magic threshold: it reflects what most studies used to saturate stores reliably for an average-sized adult. If you weigh 60 kilograms, 3 grams is plausibly enough; at 100 kilograms you may want the full 5. Pick a dose in that window, take it every day including rest days, and stop optimizing. The evidence that hydrochloride, buffered, or liquid versions outperform plain monohydrate is weak to nonexistent — buy the boring powder, ideally third-party tested if you compete in a tested sport.

## Loading vs. Steady Intake: Which Is Right for You

A loading protocol takes about 20 grams per day, split into four doses, for five to seven days, then drops to the standard maintenance dose. Loading saturates stores within a week; steady intake at 3 to 5 grams daily reaches the same saturation in roughly three to four weeks. Choose loading if you want the effect available immediately and tolerate split doses well; choose the steady route if you prefer the simplest possible habit — at the end of a month both paths put you in the same place.

The claims that loading harms healthy kidneys misread the evidence: in people with healthy kidney function, decades of research at these doses have not shown harm. If you have existing kidney disease or take medication that affects kidney function, talk to your doctor before starting.

## Safety, Hydration, and Common Side Effects

For healthy people, the reported side effects are few and mostly mechanical. The water gain can add 1 to 2 kilograms of scale weight in the first weeks — water in the muscle, not fat. Mild stomach discomfort when a full dose lands on an empty stomach is fixed by splitting the dose with meals. Controlled studies in athletes training in hot conditions have not shown increased cramp or injury rates compared with placebo.

Since creatine pulls water into muscle cells, keep your fluid intake sensible in hard training blocks. For a framework on daily needs, our [guide to daily water intake](/blog/water-intake-daily) covers it without scare tactics. If you have a diagnosed medical condition, are pregnant, or take prescription medication, run the supplement past your doctor first.

## How to Track Whether It Is Working

Because the effect is a small percentage improvement, the only reliable way to see it is to track your numbers over six to ten weeks — working weights and repetitions on two or three main lifts. Most people who respond notice a modest shift: an extra repetition at a given weight, or the same repetitions feeling smoother. A small minority are poor responders, usually people who eat a lot of red meat and already run high baseline stores; no dose escalation fixes a full tank.

Set expectations before you start: creatine supports training, it does not replace it. To structure the training itself, the [12-week beginner strength program](/blog/beginner-strength-program) is a sensible place to begin, and you can check whether your protein intake is in range with our [daily protein guide](/blog/protein-intake-guide).

## FAQ

**How much creatine should I take per day?**
Most research supports 3 to 5 grams of creatine monohydrate daily. Heavier lifters sit near 5 grams, smaller people can stay near 3, and the dose does not need to cycle.

**Do I need to load creatine first?**
No. About 20 grams daily for five to seven days saturates stores faster, but 3 to 5 grams daily reaches the same saturation in three to four weeks.

**Should I take creatine on rest days?**
Yes. Muscle stores are maintained by daily intake, not by training-day spikes. Take it with any normal meal.

**Is creatine safe for the kidneys?**
In people with healthy kidney function, long-term studies at standard doses show no harm. If you have kidney disease or take related medication, speak with your doctor before starting.

**Will creatine make me bloated or gain fat?**
Early scale weight of 1 to 2 kilograms is water inside the muscle, not fat. It settles within the first weeks.

## The Bottom Line for Most Lifters

Creatine monohydrate at 3 to 5 grams a day is cheap, well-studied, and genuinely useful for strength and repeated-effort training. Take it daily, give it a month before judging, and put the real effort into the training itself. The supplement is a small lever; the program, the food, and the sleep remain the big ones.`;
}

/* ─────────────────────────────────────────────────────────────────
 * T4 SHAPE — the production est window the harness self-checks.
 *
 * The engine's Groq big-payload guard computes est = ceil(prompt/4) +
 * maxTokens + 800. The registry's blog:review measurement put the
 * production review call at ~10.4-11.1k est; the battery fixture MUST
 * land inside the window or the T4 shape has drifted from production
 * (a smaller payload would let models pass that would freeze on the
 * real P4 call; a larger one tests a surface production never sends).
 *
 * CONTENT-QUALITY-PIPELINE-REDESIGN (owner order 2026-12-25): the P4
 * prompt gained the POLISH-ONLY law + the SUBSTANCE CONTRACT (and
 * lost the old LENGTH CONTRACT's offset-by-deepening clause) — the
 * measured window grew +137 est tokens (~1.2%, inside the ≤+10%
 * token doctrine the redesign is bound to) and the ceiling moves
 * 11.1k → 11.3k in the same commit. maxTokens is UNCHANGED (6400).
 * ───────────────────────────────────────────────────────────────── */

export const P4_BATTERY_SHAPE = {
  estMinTokens: 10_400,
  estMaxTokens: 11_300,
  /** The production blog:review output window (registry policy). */
  maxTokens: 6_400,
} as const;

/** The engine's request-size estimate (chars/4 prompt + output + 800
 *  reserve) — mirrors callFreeAIFallbackChain's guard arithmetic. */
export function p4ChainEstimateTokens(promptChars: number, maxTokens: number): number {
  return Math.ceil(promptChars / 4) + maxTokens + 800;
}

/** True when the composed T4 prompt lands in the production est
 *  window (the harness self-check; unit-pinned). */
export function p4BatteryShapeOk(prompt: string): boolean {
  const est = p4ChainEstimateTokens(prompt.length, P4_BATTERY_SHAPE.maxTokens);
  return est >= P4_BATTERY_SHAPE.estMinTokens && est <= P4_BATTERY_SHAPE.estMaxTokens;
}

/* ─────────────────────────────────────────────────────────────────
 * T4 VERDICT — the honest production-shaped evaluation.
 *
 * Pass requires ALL of (the production P4 contract, no weaker):
 *   1. finish_reason "stop" (case-insensitive — Gemini answers STOP);
 *      a length-burn is a truncated review, never a pass.
 *   2. The strict-JSON contract parses (battery-tolerant: raw, fenced,
 *      or first {...} block) into an object with a non-empty string
 *      articleMd — the shape the P4 parse site requires.
 *   3. LENGTH CONTRACT: the returned article keeps at least the
 *      draft's word count (the prompt's own "NEVER shorter" law).
 *   4. STRUCTURE: the article keeps the draft's H2 headings, in
 *      order (instruction 10: keep all ## section structure).
 *   5. FAQ: a ## FAQ section with 4-7 questions (instruction 6).
 * A quota/429/5xx answer is recorded as quota/error by the CALLER —
 * never a pass; untested is never pass (battery honesty laws).
 * ───────────────────────────────────────────────────────────────── */

export type P4BatteryOutcome = {
  verdict: "pass" | "fail";
  finishStop: boolean;
  jsonParsed: boolean;
  draftWords: number;
  articleWords: number | null;
  lengthContractMet: boolean;
  headingsKept: number;
  headingsTotal: number;
  faqQuestions: number | null;
  externalLinks: number | null;
  failReasons: string[];
};

/** Battery-tolerant JSON parse (raw · fenced · first {...} block) —
 *  deliberately the loosest rung of production's recovery ladder: the
 *  PRIMARY contract is strict JSON, so anything this loose parse
 *  cannot recover is an honest fail. */
export function parseP4ReviewJsonLoose(text: string): Record<string, unknown> | null {
  const t = text.trim();
  const tryObj = (s: string): Record<string, unknown> | null => {
    try {
      const v = JSON.parse(s) as unknown;
      return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
    } catch {
      return null;
    }
  };
  const direct = tryObj(t);
  if (direct) return direct;
  const fenced = /```(?:json)?\s*([\s\S]*?)```/.exec(t);
  if (fenced) {
    const hit = tryObj(fenced[1].trim());
    if (hit) return hit;
  }
  const first = t.indexOf("{");
  const last = t.lastIndexOf("}");
  if (first >= 0 && last > first) {
    const hit = tryObj(t.slice(first, last + 1));
    if (hit) return hit;
  }
  return null;
}

/** The draft's "## " heading texts in order (the structure the review
 *  must preserve — instruction 10). */
export function draftH2Headings(md: string): string[] {
  return md
    .split("\n")
    .filter((l) => l.startsWith("## "))
    .map((l) => l.replace(/^##\s+/, "").trim());
}

/** Count the question lines inside the article's ## FAQ section.
 *  A question is a non-empty line inside the section that ends with a
 *  question mark (plain, bolded, or numbered lead-in — the shapes P2
 *  and P4 emit). Returns null when no ## FAQ H2 exists. */
export function countFaqQuestions(articleMd: string): number | null {
  const lines = articleMd.split("\n");
  const faqIdx = lines.findIndex((l) => l.replace(/\s+/g, " ").trim().toLowerCase() === "## faq");
  if (faqIdx < 0) return null;
  let count = 0;
  for (let i = faqIdx + 1; i < lines.length; i++) {
    const line = lines[i];
    if (line.startsWith("## ")) break; // FAQ section ends at the next H2
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    if (/\?\s*\**\s*$/.test(trimmed)) count++;
  }
  return count;
}

/** The honest T4 verdict for one model draw on the production shape. */
export function evaluateP4ReviewBatteryOutput(
  rawText: string,
  finishReason: string | null | undefined,
  draftMd: string,
): P4BatteryOutcome {
  const failReasons: string[] = [];
  const finishStop = (finishReason || "").trim().toLowerCase() === "stop";
  if (!finishStop) failReasons.push(`finish=${finishReason || "none"} (not a completed review)`);

  const parsed = parseP4ReviewJsonLoose(rawText || "");
  const articleMd =
    parsed && typeof parsed.articleMd === "string" && parsed.articleMd.trim().length > 0
      ? (parsed.articleMd as string)
      : null;
  if (!articleMd) failReasons.push("strict-JSON contract violated (no parseable {articleMd})");

  const draftWords = countWords(draftMd);
  const articleWords = articleMd ? countWords(articleMd) : null;
  const lengthContractMet = articleWords !== null && articleWords >= draftWords;
  if (articleMd && !lengthContractMet) {
    failReasons.push(`length contract violated: ${articleWords} < draft ${draftWords} words`);
  }

  const draftHeadings = draftH2Headings(draftMd);
  const articleHeadings = articleMd ? draftH2Headings(articleMd) : [];
  const headingsKept = draftHeadings.filter((h) => articleHeadings.includes(h)).length;
  const structureKept =
    articleHeadings.length === draftHeadings.length &&
    draftHeadings.every((h, i) => articleHeadings[i] === h);
  if (articleMd && !structureKept) {
    failReasons.push(`structure violated: ${headingsKept}/${draftHeadings.length} draft H2s kept in order`);
  }

  const faqQuestions = articleMd ? countFaqQuestions(articleMd) : null;
  if (articleMd && (faqQuestions === null || faqQuestions < 4 || faqQuestions > 7)) {
    failReasons.push(`FAQ contract violated: ${faqQuestions ?? "no ## FAQ section"} questions (4-7 required)`);
  }

  const externalLinks = articleMd
    ? (articleMd.match(/\]\(https?:\/\/[^)]+\)/g) || []).length
    : null;

  return {
    verdict: failReasons.length === 0 ? "pass" : "fail",
    finishStop,
    jsonParsed: articleMd !== null,
    draftWords,
    articleWords,
    lengthContractMet,
    headingsKept,
    headingsTotal: draftHeadings.length,
    faqQuestions,
    externalLinks,
    failReasons,
  };
}
