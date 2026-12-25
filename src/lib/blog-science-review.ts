/**
 * src/lib/blog-science-review.ts — the S2 DETERMINISTIC SCIENCE
 * REVIEW (CONTENT-QUALITY-PIPELINE-REDESIGN, owner order 2026-12-25).
 *
 * WHAT THIS IS: stage 2 of the four-stage content pipeline — a
 * zero-token, zero-network, zero-DB deterministic verification pass
 * that runs on the P2 draft BEFORE the P4 polish call (and is re-run
 * on the final by the S4 post-edit gates + the P5 publish battery).
 * Pure leaf module: regex/parse only, no AI — the same doctrine as
 * blog-quality-gates.ts and content-style-scanners.ts.
 *
 * WHY IT EXISTS (the task's audit, 2026-12-25, measured on the two
 * case-study articles): the 2026-11-02 published AR nutrition-
 * periodization article carries FOUR arithmetic errors no gate ever
 * checked — (1) the woman's training-day macros sum to 1,723 kcal
 * against a stated 1,900 (177 off), (2) her rest-day macros sum to
 * 1,504 against a stated 1,615 (111 off), (3) the man's weekly
 * average is stated as a "~250 kcal/day deficit" when the article's
 * own day plan computes ~135, and (4) her loss rate is claimed as
 * "0.7% of body weight weekly" where the stated 165 kcal/day deficit
 * computes to ~0.24%. The P5 battery (G1-G6) is structural only —
 * words, H2s, FAQ, links, anchors — so every one of them shipped.
 * This module is the deterministic net for exactly that class.
 *
 * WHAT IT CHECKS (each family fires ONLY when every operand is
 * explicit in the text — no operand is ever assumed):
 *   1. MACRO SUM: protein/carbs/fat grams + a calorie claim in one
 *      segment → 4P+4C+9F vs stated kcal (flag past max(5%, 60 kcal)).
 *   2. EXPLICIT SUMS: "A + B + C = T" gram chains.
 *   3. G/KG × WEIGHT: "N g/kg" + a body weight + a grams total in one
 *      section → N×W vs the stated grams.
 *   4. PERCENT OF BASE: an explicit reduction marker ("−15%",
 *      "أقل بـ15%") + a smaller calorie figure + the larger base in
 *      the same paragraph.
 *   5. DEFICIT→RATE: a daily deficit + a body weight + a claimed
 *      weekly %BW loss rate in one section (7,700 kcal/kg energy
 *      density — the standard assumption, documented here).
 *   6. UNIT SANITY: curated wide bounds for the handful of
 *      quantities whose plausible range is settled science (protein
 *      g/kg/day, deficit %, sleep hours) — flags only extremes.
 *   7. CITATIONS: every EXTERNAL link must target an authority
 *      domain (EDITORIAL_AUTHORITY_DOMAINS — the FACT GUARD law);
 *      a zero-citation draft is an ADVISORY (P4's instruction 9 +
 *      the S1 construction mandate carry the floor), not a block.
 *   8. SECTIONS: the outline-commitment coverage (ART-15's own
 *      helper, reused — one law, no fork).
 *
 * HONEST LIMITS (deliberate, documented): the checks fire only on
 * explicitly stated operands in the same paragraph/section — a wrong
 * number whose correct value is not derivable from the text cannot be
 * caught (nothing to check against); word-referenced bases like
 * «عند الثبات» without a number in scope are not resolved; the weekly
 * average family is verified only when every day's calories are
 * numeric in one place. False-positive safety beats recall: every
 * threshold carries a wide tolerance and the burden of proof is on
 * the checker.
 */

import { EDITORIAL_AUTHORITY_DOMAINS } from "./blog-editorial-law";
import { outlineCoverageViolations } from "./blog-quality-gates";

export type ScienceLang = "en" | "ar";

export interface ScienceReviewResult {
  /** Blocking violations — arithmetic/units/citation-format/section
   *  failures. Empty array = the draft passes S2. */
  violations: string[];
  /** Non-blocking notes (a zero-citation draft, unit outliers close
   *  to bounds) — logged and (at P4) surfaced for the polish pass. */
  advisories: string[];
  /** Count of distinct authority-domain external links found. */
  authorityCitations: number;
}

/* ── number parsing (both digit systems, both separators) ────────── */

/** Arabic-Indic (٠-٩) and Extended Arabic-Indic (۰-۹) → ASCII. */
function normalizeDigits(s: string): string {
  return s
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
}

/** Parse "2700" / "2,700" / "2.700" / "2.5" / "2,5" / "−15" robustly:
 *  a comma before a group of EXACTLY 3 digits is a thousands
 *  separator, otherwise it is a decimal mark (the "2.2 غ/كغ" class). */
export function parseNum(raw: string): number | null {
  const t = normalizeDigits(raw).replace(/[−–—]/g, "-").trim();
  if (!/^-?\d[\d.,]*$/.test(t)) return null;
  const cleaned = t.replace(/,(?=\d{3}(\D|$))/g, "").replace(/,/g, ".");
  const v = Number(cleaned);
  return Number.isFinite(v) ? v : null;
}

/** All numbers in a text fragment, normalized. */
function numsIn(s: string): number[] {
  const out: number[] = [];
  for (const m of normalizeDigits(s).matchAll(/-?\d[\d.,]*/g)) {
    const v = parseNum(m[0]);
    if (v !== null) out.push(v);
  }
  return out;
}

/* ── text segmentation ───────────────────────────────────────────── */

/** Split into paragraphs on blank lines (tables/FAQ headings included
 *  in their paragraph — the macro checks skip table rows naturally:
 *  a table cell line is not a kcal-claim segment). */
function paragraphs(md: string): string[] {
  return md
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
}

/** Split into H2 sections (heading line + body; preamble included as
 *  the first section with an empty title). */
function sections(md: string): Array<{ title: string; body: string }> {
  const parts = md.split(/^##[ \t]+.*$/m);
  const heads = [...md.matchAll(/^##[ \t]+(.*)$/gm)].map((m) => m[1]);
  const out: Array<{ title: string; body: string }> = [];
  if (parts[0] && parts[0].trim()) out.push({ title: "", body: parts[0] });
  for (let i = 1; i < parts.length; i++) {
    out.push({ title: heads[i - 1] ?? "", body: parts[i] });
  }
  return out;
}

/* ── CONTENT-QUALITY-REPAIR-FIRST (owner order 2026-12-25): every
 * finding must name its LOCATION (the owning section) so the repair
 * directive is targeted — values + position + reason, the order's
 * «طلب إصلاح محدد» law. Section-scoped paragraph walk: each paragraph
 * carries the H2 it lives under. */
function paragraphsWithHeadings(md: string): Array<{ heading: string; para: string }> {
  const out: Array<{ heading: string; para: string }> = [];
  for (const sec of sections(md)) {
    for (const para of sec.body.split(/\n{2,}/)) {
      const t = para.trim();
      if (t) out.push({ heading: sec.title, para: t });
    }
  }
  return out;
}

/** The location suffix — ` [in section: «…»]`, omitted for the
 *  preamble (no heading). Appending (never prefixing) keeps every
 *  existing consumer's startsWith/contains contracts intact. */
function loc(heading: string): string {
  return heading ? ` [in section: «${heading.slice(0, 70)}»]` : "";
}

/* ── family 1: MACRO SUM (protein/carbs/fat vs calories) ─────────── */

const RE_KCAL_AR = /(\d[\d.,\u0660-\u0669]*)\s*(?:سعرة|سعرات|كالوري|كيلوكالوري)/g;
const RE_KCAL_EN = /(\d[\d.,]*)\s*(?:kcal|calories|cals)\b/gi;

const MACRO_LABELS: Array<{ key: "p" | "c" | "f"; ar: RegExp[]; en: RegExp[] }> = [
  { key: "p", ar: [/بروتين/], en: [/protein/i] },
  { key: "c", ar: [/كربوهيدرات|كاربوهيدرات|كارب/], en: [/carb/i] },
  { key: "f", ar: [/دهون|دهن\b/], en: [/\bfat/i] },
];

/** Bind macros to their grams figures by LIST-ITEM co-occurrence —
 *  the deterministic cure for the position-ambiguity bug (measured on
 *  the A/B/C experiment: «بروتين 170 غ، كربوهيدرات 320 غ، دهون 85 غ»
 *  must bind 170→P / 320→C / 85→F; the reversed «160 غ بروتين
 *  و320 غ كربوهيدرات» form binds identically). Items are split on the
 *  list separators ، ؛ ; ( ) and the و-conjunction, then the label and
 *  the grams figure living in the SAME item bind. A grams figure
 *  followed by /كغ (a g/kg RATE, not an amount) never binds. */
export function bindMacrosInSegment(segment: string): Partial<Record<"p" | "c" | "f", number>> {
  const found: Partial<Record<"p" | "c" | "f", number>> = {};
  const items = segment.split(/[،,؛;()]|\sو/);
  for (const item of items) {
    for (const { key, ar, en } of MACRO_LABELS) {
      const res = ar.concat(en);
      if (found[key] !== undefined) continue;
      if (!res.some((re) => re.test(item))) continue;
      const grams = [...item.matchAll(/(\d[\d.,\u0660-\u0669]*)\s*(?:غ|غرام|جرام|g\b|gram)(?!\s*\/)/g)]
        .map((m) => parseNum(m[1]))
        .filter((v): v is number => v !== null && v >= 5);
      if (grams.length > 0) found[key] = grams[0];
    }
  }
  return found;
}

/** Family 1 — for every calorie claim, the macros that FOLLOW it (up
 *  to the next calorie claim) must sum to it. Catches the measured
 *  1,723-vs-1,900 and 1,504-vs-1,615 published errors. */
function macroSumViolations(md: string, lang: ScienceLang): string[] {
  const out: string[] = [];
  for (const { heading, para } of paragraphsWithHeadings(md)) {
    const norm = normalizeDigits(para);
    const kcalHits = [
      ...norm.matchAll(lang === "ar" ? RE_KCAL_AR : RE_KCAL_EN),
    ].map((m) => ({ v: parseNum(m[1]), at: m.index ?? 0 }))
      .filter((x): x is { v: number; at: number } => x.v !== null && x.v >= 300);
    if (kcalHits.length === 0) continue;
    for (let i = 0; i < kcalHits.length; i++) {
      const segStart = kcalHits[i].at;
      const segEnd = i + 1 < kcalHits.length ? kcalHits[i + 1].at : norm.length;
      const segment = norm.slice(segStart, segEnd);
      const found = bindMacrosInSegment(segment);
      const { p, c, f } = found as Record<"p" | "c" | "f", number | undefined>;
      if (p === undefined || c === undefined || f === undefined) continue;
      const stated = kcalHits[i].v;
      const computed = 4 * p + 4 * c + 9 * f;
      const tolerance = Math.max(0.05 * stated, 60);
      if (Math.abs(computed - stated) > tolerance) {
        out.push(
          `arithmetic: macros sum to ${Math.round(computed)} kcal but the text states ${stated} kcal (protein ${p}g × 4 + carbs ${c}g × 4 + fat ${f}g × 9) — a ${Math.abs(computed - stated) > 0 ? Math.round(computed - stated) : Math.round(stated - computed)} kcal gap${loc(heading)}`,
        );
      }
    }
  }
  return out;
}

/* ── family 2: EXPLICIT SUMS ("A + B + C = T") ───────────────────── */

function explicitSumViolations(md: string): string[] {
  const out: string[] = [];
  for (const sec of sections(md)) {
    for (const line of normalizeDigits(sec.body).split("\n")) {
      if (!line.includes("+") || !line.includes("=")) continue;
      const eq = line.indexOf("=");
      const lhs = line.slice(0, eq);
      // The CLAIMED result: the first number of the first clause after
      // the «=» (later sentences on the same line are not the claim).
      const rhs = line.slice(eq + 1).split(/[.؛;،,]/)[0];
      const operands = numsIn(lhs).filter((v) => v > 0);
      const total = numsIn(rhs).find((v) => v > 0);
      if (operands.length < 2 || total === undefined) continue;
      const sum = operands.reduce((a, b) => a + b, 0);
      // Explicit sums are EXACT claims («بالضبط») — a tight tolerance:
      // 1% or 1 unit, never a 5% band.
      if (total > 0 && Math.abs(sum - total) > Math.max(0.01 * total, 1)) {
        out.push(
          `arithmetic: explicit sum adds to ${Math.round(sum * 100) / 100} but the text states ${total} ("${line.trim().slice(0, 60)}…")${loc(sec.title)}`,
        );
      }
    }
  }
  return out;
}

/* ── family 3: G/KG × WEIGHT = GRAMS (section scope) ─────────────── */

function gkgViolations(md: string, lang: ScienceLang): string[] {
  const out: string[] = [];
  for (const sec of sections(md)) {
    const norm = normalizeDigits(sec.body + " " + sec.title);
    const weightM = norm.match(/(\d[\d.,]*)\s*(?:كغ|كيلوغرام|كيلوجرام|kg\b)/);
    if (!weightM) continue;
    const weight = parseNum(weightM[1]);
    if (weight === null || weight < 25 || weight > 250) continue;
    for (const m of norm.matchAll(/(\d+(?:\.\d+)?)\s*(?:غ|غرام|g)\s*\/\s*(?:كغ|كيلوغرام|kg)/g)) {
      const rate = parseNum(m[1]);
      if (rate === null) continue;
      // The stated grams total: the nearest number followed by a bare
      // grams unit in the same section (e.g. «بروتين 124 غ»). NOTE: no
      // \b after the AR units — \b never fires after Arabic letters
      // (the G6 lesson, blog-quality-gates).
      const totals = [
        ...norm.matchAll(/(?:بروتين|protein)[^\d]{0,12}(\d[\d.,]*)\s*(?:غ|غرام|g)(?![\w\u0600-\u06FF]|\/)/g),
      ]
        .map((t) => parseNum(t[1]))
        .filter((v): v is number => v !== null);
      if (totals.length === 0) continue;
      // A consistent pair satisfies the family; a 3×+ mismatch in
      // EITHER direction is a decimal/unit slip.
      let satisfied = false;
      let slip: string | null = null;
      for (const total of totals) {
        const expected = rate * weight;
        if (total > 0 && Math.abs(total - expected) <= Math.max(0.12 * expected, 3)) {
          satisfied = true;
          break;
        }
        if (total > 0 && (total > 3 * expected || total < expected / 3)) {
          slip =
            `arithmetic: ${rate} g/kg × ${weight} kg = ${Math.round(rate * weight)} g, but the text states ${total} g — a 3×+ mismatch in either direction (check for a unit or decimal slip)${loc(sec.title)}`;
        }
      }
      if (!satisfied && slip) out.push(slip);
      void lang;
    }
  }
  return out;
}

/* ── family 4: PERCENT OF BASE (explicit reduction markers) ──────── */

const REDUCTION_MARKERS: RegExp[] = [
  /−\s*(\d[\d.,]*)\s*%?/,
  /أقل\s+بـ?\s*(\d[\d.,]*)\s*%/,
  /خفض|تخفيض|خصم|reduced?|minus/i,
];

function percentOfBaseViolations(md: string): string[] {
  const out: string[] = [];
  for (const { heading, para } of paragraphsWithHeadings(md)) {
    const norm = normalizeDigits(para);
    const kcals = [
      ...norm.matchAll(RE_KCAL_AR),
    ].map((m) => ({ v: parseNum(m[1]), at: m.index ?? 0 }))
      .filter((x): x is { v: number; at: number } => x.v !== null && x.v >= 300);
    if (kcals.length < 2) continue;
    const pct = norm.match(/(\d[\d.,]*)\s*(?:%|٪|بالمئة|بالمائة)/);
    const hasReductionMarker = REDUCTION_MARKERS.some((re) => re.test(norm));
    if (!pct || !hasReductionMarker) continue;
    const p = parseNum(pct[1]);
    if (p === null || p <= 0 || p >= 100) continue;
    const values = kcals.map((k) => k.v).sort((a, b) => b - a);
    const base = values[0];
    const derived = values[values.length - 1];
    const expected = base * (1 - p / 100);
    if (Math.abs(expected - derived) > Math.max(0.05 * base, 60)) {
      out.push(
        `arithmetic: −${p}% of the ${base} kcal base computes to ${Math.round(expected)} kcal, but the text states ${derived} kcal${loc(heading)}`,
      );
    }
  }
  return out;
}

/* ── family 5: DEFICIT → WEEKLY RATE (energy-density check) ─────── */

/** 7,700 kcal ≈ 1 kg of body fat (the standard ≈3,500 kcal/lb) —
 *  documented assumption; the check only catches ORDER-OF-MAGNITUDE
 *  errors (outside 0.67–1.5×), never rounding. */
const KCAL_PER_KG_FAT = 7700;

function deficitRateViolations(md: string): string[] {
  const out: string[] = [];
  for (const sec of sections(md)) {
    const norm = normalizeDigits(sec.body + " " + sec.title);
    const weightM = norm.match(/(\d[\d.,]*)\s*(?:كغ|كيلوغرام|كيلوجرام|kg\b)/);
    // The DEFICIT number: «عجز 165 سعرة يوميًا» / "a 165 kcal daily
    // deficit" — the marker must ride WITH the number (the section's
    // maintenance figure «1,900 سعرة» is NOT a deficit and must never
    // be picked up instead).
    const deficitM = norm.match(
      /(?:عجز|deficit)[^\d%]{0,15}(\d[\d.,]*)\s*(?:سعرة|سعرات|kcal|calories?)/i,
    );
    const rateM = norm.match(
      /(\d[\d.]*)\s*%\s*(?:من\s*وزن|of\s*(?:body\s*)?weight)/i,
    );
    if (!weightM || !deficitM || !rateM) continue;
    const weight = parseNum(weightM[1]);
    const deficit = parseNum(deficitM[1]);
    const claimed = parseNum(rateM[1]);
    if (weight === null || deficit === null || claimed === null) continue;
    if (weight < 25 || weight > 250 || deficit < 50 || deficit > 3000) continue;
    const computed = (deficit * 7 * 100) / (KCAL_PER_KG_FAT * weight);
    const ratio = claimed / (computed || 1e-9);
    if (ratio > 1.5 || ratio < 0.67) {
      out.push(
        `arithmetic: a ${deficit} kcal/day deficit computes to ~${computed.toFixed(2)}% of body weight per week (at ${weight} kg, 7,700 kcal/kg), but the text claims ${claimed}%${loc(sec.title)}`,
      );
    }
  }
  return out;
}

/* ── family 6: UNIT SANITY (curated wide bounds, extremes only) ─── */

interface UnitBound {
  re: RegExp;
  min: number;
  max: number;
  label: string;
}

const UNIT_BOUNDS: UnitBound[] = [
  // Protein intake g/kg/day — settled range 0.8 (RDA) to ~4.5 (extreme
  // upper studies); a «16 غ/كغ» decimal slip is 10× the ceiling.
  // NOTE: \b never fires after Arabic letters (the G6 lesson) — the AR
  // units close by adjacency, never by \b.
  { re: /(\d+(?:\.\d+)?)\s*(?:غ|غرام|g)\s*\/\s*(?:كغ|كيلوغرام|kg(?![\w]))/g, min: 0.5, max: 4.5, label: "protein g/kg/day" },
  // Caloric deficit % — below 5% is noise, above 35% is crash-diet
  // territory no evidence-based fitness article recommends.
  { re: /(?:عجز|deficit)[^\d%]{0,12}(\d[\d.]*)\s*(?:%|٪|بالمئة)/gi, min: 5, max: 35, label: "caloric deficit %" },
  // Sleep recommendation hours.
  { re: /(\d[\d.]*)\s*(?:إلى|to|-|–)\s*(\d[\d.]*)\s*(?:ساعات|ساعة|hours?)\s*(?:من\s*)?(?:النوم|sleep)/gi, min: 4, max: 12, label: "sleep hours" },
];

function unitSanityViolations(md: string): string[] {
  const out: string[] = [];
  for (const sec of sections(md)) {
    for (const bound of UNIT_BOUNDS) {
      for (const m of normalizeDigits(sec.body).matchAll(bound.re)) {
        const groups = m.slice(1).filter(Boolean).map((g) => parseNum(String(g)));
        for (const v of groups) {
          if (v === null) continue;
          if (v < bound.min || v > bound.max) {
            out.push(
              `unit sanity: ${bound.label} value ${v} is outside the plausible ${bound.min}-${bound.max} range ("${m[0].slice(0, 40)}") — check for a decimal or unit slip${loc(sec.title)}`,
            );
          }
        }
      }
    }
  }
  return out;
}

/* ── family 7: CITATIONS (format + authority floor) ──────────────── */

const MD_LINK_RE = /\[([^\]]*)\]\(([^)\s]+)\)/g;

export function externalLinks(md: string): string[] {
  const out: string[] = [];
  for (const m of md.matchAll(MD_LINK_RE)) {
    const url = m[2];
    if (/^https?:\/\//i.test(url)) out.push(url);
  }
  return out;
}

export function isAuthorityUrl(url: string): boolean {
  try {
    const host = new URL(url).hostname.toLowerCase();
    const bare = host.startsWith("www.") ? host.slice(4) : host;
    return EDITORIAL_AUTHORITY_DOMAINS.some((d) => bare === d || bare.endsWith(`.${d}`));
  } catch {
    return false;
  }
}

function citationFindings(md: string): { violations: string[]; advisories: string[]; count: number } {
  const violations: string[] = [];
  const externals = externalLinks(md);
  const nonAuthority = externals.filter((u) => !isAuthorityUrl(u));
  if (nonAuthority.length > 0) {
    violations.push(
      `${nonAuthority.length} external citation(s) outside the authority whitelist: ${nonAuthority.slice(0, 3).join(", ")}`,
    );
  }
  const authority = externals.filter(isAuthorityUrl);
  const advisories: string[] = [];
  if (authority.length === 0) {
    advisories.push(
      "no authority citation in the draft — the review pass must place at least one verified seed link (instruction 9 / CONSTRUCTION MANDATE)",
    );
  }
  return { violations, advisories, count: authority.length };
}

/* ── the aggregate entry ─────────────────────────────────────────── */

export function runScienceReview(args: {
  lang: ScienceLang;
  draftMd: string;
  /** The outline's H2 headings (ART-15 coverage — reused helper). */
  outlineHeadings?: string[];
}): ScienceReviewResult {
  const { lang, draftMd, outlineHeadings } = args;
  const violations: string[] = [];
  const advisories: string[] = [];

  const arithmetic = [
    ...macroSumViolations(draftMd, lang),
    ...explicitSumViolations(draftMd),
    ...gkgViolations(draftMd, lang),
    ...percentOfBaseViolations(draftMd),
    ...deficitRateViolations(draftMd),
  ];
  // De-duplicate identical messages (families can converge).
  violations.push(...[...new Set(arithmetic)]);
  violations.push(...unitSanityViolations(draftMd));

  const citations = citationFindings(draftMd);
  violations.push(...citations.violations);
  advisories.push(...citations.advisories);

  if (outlineHeadings && outlineHeadings.length > 0) {
    violations.push(...outlineCoverageViolations(outlineHeadings, draftMd));
  }

  return {
    violations: [...new Set(violations)],
    advisories,
    authorityCitations: citations.count,
  };
}

/* ── CONTENT-QUALITY-REPAIR-FIRST (owner order 2026-12-25): the
 * classified repair-directive builder. The order's S2 law: «عند
 * اكتشاف خطأ، أنشئ طلب إصلاح محددًا يتضمن القيم والموضع والسبب…
 * ميّز بين الخطأ المثبت والمعلومة التي تحتاج مصدرًا إضافيًا». PROVEN
 * defects (the violations — every one already names its values,
 * section and reason) and SOURCE GAPS (the zero-citation advisory)
 * are two different repair orders with two different honesty
 * contracts: a proven error is FIXED at its cause; a source gap is
 * filled ONLY from the verified seed pages — never invented. The
 * builder is pure so the p4-review route composes it byte-stably and
 * the unit battery pins its contract. */
export function buildScienceRepairDirective(
  result: ScienceReviewResult,
  /** POST-DEPLOYMENT-CONTENT-QUALITY-VALIDATION (owner order
   *  2026-12-25): the channel's CHAR BUDGET from the directed-notes
   *  composer. Default = unbounded — the output stays byte-identical
   *  to the original contract (every existing pin holds). Under a
   *  budget the builder keeps the never-delete law header and as many
   *  COMPLETE violation bullets as fit, closes with an honest omission
   *  marker (the P5 battery re-verifies every finding), and keeps a
   *  compact never-invent source-gap line when the full advisory does
   *  not fit — a bounded directive is NEVER a silent mid-sentence cut
   *  (the measured defect: the 1500-char sanitize slice used to drop
   *  the channel's tail laws exactly on the highest-risk drafts). */
  budgetChars: number = Number.POSITIVE_INFINITY,
): string {
  const parts: string[] = [];
  if (result.violations.length > 0) {
    parts.push(
      `SCIENCE REVIEW — PROVEN DEFECTS (deterministic checks found these in the draft; each names the values, its section and the reason — fix every one AT ITS CAUSE inside your polished output; correct the arithmetic or the wording, NEVER delete the worked example, table or citation it lives in):\n${result.violations
        .map((v) => `- ${v}`)
        .join("\n")}`,
    );
  }
  if (result.advisories.some((a) => a.includes("no authority citation"))) {
    parts.push(
      `SOURCE GAP (advisory — distinct from the proven defects above): the draft carries no authority citation. Fill the floor with ONLY a verified page from instruction 9's list, attached to a sentence it directly supports. NEVER invent a URL, study, or number to compensate for a missing source — an unattributed general phrasing is honest; an invented citation is not.`,
    );
  }
  const full = parts.join("\n\n");
  if (full.length <= budgetChars) return full;

  /* ── bounded mode: laws first, complete findings only, honest
   * omission markers — output guaranteed ≤ budgetChars. ── */
  const header =
    "SCIENCE REVIEW — PROVEN DEFECTS (fix every one AT ITS CAUSE; correct the arithmetic or the wording — NEVER delete the worked example, table or citation it lives in):";
  const compactGap =
    "SOURCE GAP: the draft carries no authority citation — fill the floor ONLY from instruction 9's verified pages; never invent a URL, study, or number.";
  const hasSourceGap = result.advisories.some((a) => a.includes("no authority citation"));
  const out: string[] = [];
  let used = 0;
  // The never-delete law header rides BEFORE any bullet — defect bullets
  // without it would invite deletion (worse than an honest summary).
  const headerIncluded = result.violations.length > 0 && header.length <= budgetChars;
  if (headerIncluded) {
    out.push(header);
    used += header.length;
  }
  let omitted = 0;
  if (headerIncluded) {
    let collected = 0;
    for (const v of result.violations) {
      const bullet = `- ${v}`;
      if (used + 1 + bullet.length > budgetChars) break;
      out.push(bullet);
      used += 1 + bullet.length;
      collected += 1;
    }
    omitted = result.violations.length - collected;
    if (omitted > 0) {
      // The honesty marker is NON-NEGOTIABLE when findings were omitted:
      // drop the last fitted bullet(s) to make room for it — a bounded
      // list without its omission marker would be a silent cut.
      const markerFor = (n: number) =>
        `(+${n} further deterministic finding(s) omitted here for space — every finding re-verifies at the P5 battery; fix the listed ones first)`;
      while (
        out.length > 1 &&
        used + 1 + markerFor(omitted).length > budgetChars
      ) {
        const last = out.pop();
        if (!last) break;
        used -= 1 + last.length;
        omitted += 1;
      }
      const marker = markerFor(omitted);
      if (used + 1 + marker.length <= budgetChars) {
        out.push(marker);
        used += 1 + marker.length;
      } else {
        // pathological budget: the honest minimum instead of a bare header
        return `SCIENCE REVIEW found ${result.violations.length} deterministic defect(s) — fix every one at its cause, never deleting the example it lives in (the P5 battery re-verifies each)`.slice(
          0,
          Math.max(0, budgetChars),
        );
      }
    }
  }
  if (hasSourceGap) {
    const line = compactGap;
    if (used + (out.length > 0 ? 1 : 0) + line.length <= budgetChars) {
      out.push(line);
      used += (out.length > 0 ? 1 : 0) + line.length;
    }
  }
  if (out.length === 0) {
    // pathological budget (< the law header): the honest minimum.
    return `SCIENCE REVIEW found ${result.violations.length} deterministic defect(s) — fix every one at its cause, never deleting the example it lives in (the P5 battery re-verifies each)`.slice(
      0,
      Math.max(0, budgetChars),
    );
  }
  return out.join("\n");
}
