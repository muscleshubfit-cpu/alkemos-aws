/**
 * scripts/blog-runner/abc-experiment-gates.mts — the A/B/C experiment's
 * deterministic gates harness (CONTENT-QUALITY-PIPELINE-REDESIGN, owner
 * order 2026-12-25).
 *
 * WHAT THIS IS: the reproducible measurement surface of the redesign's
 * A/B/C comparison experiment — same topic, same research inputs, three
 * pipeline configurations. It runs the REAL production gate code
 * (blog-science-review S2 + blog-post-edit-gates S4) over experiment
 * artifact files (read-only, zero tokens, zero network, zero DB) and
 * prints the per-arm metrics + violations table.
 *
 * THE EXPERIMENT'S HONEST CONTRACT (the plan §16.3 precedent): arms A
 * and C were executed by the TASK AGENT following the respective
 * prompts (A = the pre-redesign review prompt minus the skills block;
 * C = the redesigned four-stage pipeline); arm B is the REAL production
 * pair (queue row 00ee0332's P2 draft + P4 output — model-executed).
 * The artifacts live OUTSIDE the repo tree (test environment, per the
 * task's order); this harness is the committed, re-runnable measurement.
 *
 * Usage: bun scripts/blog-runner/abc-experiment-gates.mts <dir>
 *   where <dir> holds: b-p2-draft.md, b-p4-output.md, a-p4-output.md,
 *   c-s1-draft.md, c-s3-output.md (S2/S4 run on the C pair + S4 on the
 *   A/B pairs; S2 also runs standalone on every arm).
 */
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import {
  runScienceReview,
  type ScienceReviewResult,
} from "../../src/lib/blog-science-review";
import {
  runPostEditGates,
  stripFaqSectionBody,
  distinctProseNumbers,
  type PostEditGateResult,
} from "../../src/lib/blog-post-edit-gates";
import { countProseWords } from "../../src/lib/blog-word-count";

const dir = process.argv[2];
if (!dir) {
  console.error("usage: bun scripts/blog-runner/abc-experiment-gates.mts <experiment-dir>");
  process.exit(1);
}
const read = (name: string): string => readFileSync(join(dir, name), "utf-8");
const maybe = (name: string): string | null => {
  try {
    return read(name);
  } catch {
    return null;
  }
};

const OUTLINE_HEADINGS = [
  "الخطوة الأولى: كيف تحسب السعرات الحرارية بدقة لخسارة الوزن وبناء العضلات؟",
  "الخطوة الثانية: ما هي كمية البروتين اليومية المثالية لدعم استشفاء العضلات؟",
  "الخطوة الثالثة: كيف تختار أفضل جدول تمارين للمبتدئين في كمال الأجسام لزيادة القوة؟",
  "الخطوة الرابعة: كيف تتخلص من دهون البطن العنيدة للرجال عبر إدارة الهرمونات والنوم؟",
  "الخطوة الخامسة: هل مكملات حوارق الدهون آمنة للاستخدام اليومي أم أنها مجرد تسويق؟",
];

/** Arm C runs on the REDESIGNED S1 outline (its own must-answer-shaped
 *  sections — the redesign's construction output), not the original
 *  row's outline: C rebuilds construction from the same research inputs,
 *  and its outline commitment is its own. */
const C_OUTLINE_HEADINGS = [
  "الجواب المباشر: عجز صغير وبروتين مرتفع ومقاومة تقدمية",
  "الخطوة الأولى: كيف تحسب السعرات والماكروز لهدفين متزامنين؟",
  "جدول أسبوع عملي لتوزيع السعرات والكربوهيدرات",
  "كيف تحمي العضلة أثناء العجز؟ التدريب قبل المكملات",
  "النوم والهرمونات: المكمن الذي يهمله المتسرعون",
  "لمن تنجح إعادة التشكيل ولمن لا؟ ومتى تتوقف؟",
];

interface ArmMetrics {
  arm: string;
  body: string;
  words: number;
  h2: number;
  distinctNumbers: number;
  authorityCitations: number;
  tables: number;
  science: ScienceReviewResult;
}

const metrics = (arm: string, md: string, outline: string[]): ArmMetrics => {
  const body = stripFaqSectionBody(md);
  return {
    arm,
    body,
    words: countProseWords(body),
    h2: (body.match(/^##[ \t]+\S/gm) || []).length,
    distinctNumbers: distinctProseNumbers(md).size,
    authorityCitations: [...md.matchAll(/\]\((https?:\/\/[^)\s]+)\)/g)]
      .map((m) => m[1])
      .filter((u) => /who\.int|cdc\.gov|nih\.gov|pubmed|acsm|nsca\.com|health\.gov|nasm|acefitness|eatright|issn|mayoclinic/.test(u))
      .length,
    tables: (body.match(/^\|/gm) || []).length,
    science: runScienceReview({ lang: "ar", draftMd: md, outlineHeadings: outline }),
  };
};

const arms: ArmMetrics[] = [];
const bDraft = maybe("b-p2-draft.md");
const bFinal = maybe("b-p4-output.md");
const aFinal = maybe("a-p4-output.md");
const cDraft = maybe("c-s1-draft.md");
const cFinal = maybe("c-s3-output.md");

if (bDraft) arms.push(metrics("B-P2-draft (real)", bDraft, OUTLINE_HEADINGS));
if (bFinal) arms.push(metrics("B-P4-output (real)", bFinal, OUTLINE_HEADINGS));
if (aFinal) arms.push(metrics("A-P4-output (agent, no-skills)", aFinal, OUTLINE_HEADINGS));
if (cDraft) arms.push(metrics("C-S1-draft (agent, redesigned)", cDraft, C_OUTLINE_HEADINGS));
if (cFinal) arms.push(metrics("C-S3-output (agent, redesigned)", cFinal, C_OUTLINE_HEADINGS));

console.log("=== A/B/C deterministic metrics (the REAL gate code) ===\n");
for (const m of arms) {
  console.log(
    `${m.arm.padEnd(34)} prose=${String(m.words).padStart(5)} h2=${m.h2} numbers=${String(m.distinctNumbers).padStart(3)} citations=${m.authorityCitations} tableLines=${m.tables}`,
  );
  const s2 = m.science.violations;
  console.log(`  S2 violations (${s2.length}):${s2.length ? "" : " none"}`);
  for (const v of s2) console.log(`    - ${v}`);
  const adv = m.science.advisories;
  if (adv.length) console.log(`  S2 advisories: ${adv.join(" | ")}`);
}

console.log("\n=== S4 draft→final (information preservation) ===\n");
for (const [name, draft, final, outline] of [
  ["B (current pipeline)", bDraft, bFinal, OUTLINE_HEADINGS],
  ["A (no-skills review)", bDraft, aFinal, OUTLINE_HEADINGS],
  ["C (redesigned S1→S3)", cDraft, cFinal, C_OUTLINE_HEADINGS],
] as Array<[string, string | null, string | null, string[]]>) {
  if (!draft || !final) continue;
  const r = runPostEditGates({
    lang: "ar",
    draftMd: draft,
    finalMd: final,
    outlineHeadings: outline,
  });
  console.log(
    `${name}: violations=${r.violations.length} | prose ${r.metrics.draftProseWords}→${r.metrics.finalProseWords} | numbers ${r.metrics.draftDistinctNumbers}→${r.metrics.finalDistinctNumbers} | citations ${r.metrics.draftAuthorityCitations}→${r.metrics.finalAuthorityCitations} | h2 ${r.metrics.draftH2}→${r.metrics.finalH2}`,
  );
  for (const v of r.violations) console.log(`    - ${v}`);
  for (const a of r.advisories) console.log(`    (advisory) ${a}`);
}

console.log("\n=== files in the experiment dir ===");
for (const f of readdirSync(dir)) console.log(` - ${f}`);
