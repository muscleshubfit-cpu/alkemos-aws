/**
 * scripts/dev/regen-p4-fixtures.mts — one-shot regeneration of the
 * D-2 canary fixtures (p4-review-prompt-redesign-2026-12-25.{en,ar}.txt)
 * after a prompt-contract change. Replicates the EXACT inputs of
 * blog-p4-point-editing-d2.test.ts (OUTLINE + DRAFT_EN/DRAFT_AR, no
 * directive, no notes) and writes the composed prompt byte-for-byte.
 *
 * CONTENT-QUALITY-REPAIR-FIRST (owner order 2026-12-25): regenerated for
 * the SUBSTANCE CONTRACT's bounded rebuild exception.
 */
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { buildP4ReviewPrompt } from "../../src/lib/blog-p4-review-contract";

const OUTLINE = {
  title: "How to Build Muscle at Home",
  subtitle: "complete guide",
  metaDescription: "desc",
  slugBase: "slug",
  sections: ["s1", "s2", "s3", "s4", "s5"],
  lsiKeywords: ["build muscle at home"],
  imagePlan: [{ subject: "dumbbells", type: "photo" }],
};
const DRAFT_EN =
  "## One\n" + "Solid training advice with progressive overload. ".repeat(40) +
  "\n\n## Two\n" + "Protein intake across the day supports recovery. ".repeat(40);
const DRAFT_AR =
  "## القسم الأول\n" + "نصيحة تدريبية عملية مع تدرج أحمال مناسب. ".repeat(40) +
  "\n\n## القسم الثاني\n" + "بروتين كافٍ موزع على اليوم يدعم الاستشفاء. ".repeat(40);

for (const lang of ["en", "ar"] as const) {
  const prompt = buildP4ReviewPrompt({
    lang,
    draftMd: lang === "en" ? DRAFT_EN : DRAFT_AR,
    title: OUTLINE.title,
    sections: OUTLINE.sections,
    internalCandidates: [],
    directive: null,
    notes: null,
  });
  const out = join(
    process.cwd(),
    "src/lib/__tests__/fixtures",
    `p4-review-prompt-redesign-2026-12-25.${lang}.txt`,
  );
  writeFileSync(out, prompt);
  console.log(`regenerated ${out} (${prompt.length} chars)`);
}
