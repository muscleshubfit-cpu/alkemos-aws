#!/usr/bin/env node
/**
 * scripts/blog-runner/published-quality-repair-2026-12-25.mts
 *
 * PUBLISHED-ARTICLES-QUALITY-REPAIR-2026-12-25 (owner order — «أصلح المقالات
 * الضعيفة مباشرة»): the deterministic remediation channel for the measured
 * defects in the latest published articles, both languages. The companion
 * patches file is scripts/blog-runner/published-quality-repair-patches.json
 * (26 exact-match replacements over 8 published rows) — every `find` was
 * extracted byte-precisely from the LIVE rendered article and validated to
 * occur exactly once (the content-audit-db-remediation / editorial pattern).
 *
 * WHAT IT FIXES (per the task doc docs/PUBLISHED-ARTICLES-QUALITY-REPAIR-2026-12-25.md):
 *   A. Proven calculation errors (case-study §1, recomputed independently):
 *      nutrition-periodization (AR): 63g→83g fat (1,903≈1,900) · 60g→72g fat
 *      (1,612≈1,615) · weekly average 1,735→~1,737, deficit 165→~163, rate
 *      0.7%→0.24% · week-table deficit 250→135; the EN twin's same 250→135
 *      claim (real parity, the hreflang pair carries the same table).
 *   B. An internal numeric inconsistency: pre-workout meal (AR) main-meal carbs
 *      40–60g cannot reach the stated 400–600 kcal under the article's own
 *      ≤10g fat rule (max 450) → 60–120g (matches its own 1–1.5 g/kg rule).
 *   C. Three misattributed PubMed citations in creatine-brain-muscle-over-50
 *      (AR) pointing at off-topic papers (plant chloroplasts / copepods /
 *      porcine embryos) → the REAL matching references, verified via the NCBI
 *      API this session (JISSN 2025 review 40673730 · Chrusch 2001 RCT
 *      11740307 · Avgerinos 2018 systematic review 29704637), with the claim
 *      sentences adjusted to what those papers actually report. Plus the two
 *      dangling keyword fragments («الماكرز/البروتين» misspelled + «الماء/الترطيب»)
 *      merged into fluent sentences (links preserved 1:1).
 *   D. Proven language defects in the newest EN articles (keyword-splice
 *      grammar breaks + one unprovable scientific claim): magnesium glycinate
 *      («GABA agonist» dropped — NMDA antagonism stays; broken query-echo
 *      sentence rebuilt with the WHO link preserved) · EAAs (7 broken splices)
 *      · sleep protocol (5 broken splices) · supplement labels (3 broken
 *      splices). No keyword is deleted — each is re-seated in a grammatical
 *      sentence.
 *
 * CHANNEL LAW (the legacy-ar-msa / editorial-db-remediation precedent):
 *   - Writes touch ONLY: content · reading_time (the site's own formula:
 *     ceil(whitespace-words/200)) · updated_at (honest-lastmod D-4 — content
 *     changes ARE visible changes). title/slug/is_published/images/links/
 *     faq_json/meta fields: NEVER touched.
 *   - Every edit is an exact literal pair with an expected match count — a
 *     live row that does not match is REFUSED individually (no blind apply).
 *   - Deterministic validation BEFORE any write: markdown-URL count unchanged
 *     per row · per-patch URL count equal · word delta within tolerance ·
 *     every `find` must be gone after the write-set is applied.
 *   - Idempotent: a row whose every patch is already applied (0 matches with
 *     the replacement present) skips; re-runs converge to a no-op.
 *   - DRY_RUN=1 (default) reports the plan + validations, zero writes.
 *   - Never prints full bodies or any secret; service key from env only.
 *
 * EXIT: 0 = ok · 1 = at least one failure · 2 = misconfig.
 *
 * Usage (GitHub Actions published-quality-repair-2026-12-25.yml — dispatch-only):
 *   NEXT_PUBLIC_SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... DRY_RUN=1 \
 *     bun scripts/blog-runner/published-quality-repair-2026-12-25.mts
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const DRY_RUN = process.env.DRY_RUN !== "0";
const PATCHES_PATH = join(
  process.cwd(),
  "scripts/blog-runner/published-quality-repair-patches.json",
);

const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || "";
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

if (!SUPABASE_URL || !SERVICE_KEY) {
  console.error("[published-quality-repair] missing env: NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY");
  process.exit(2);
}

type Patch = { slug: string; lang: "ar" | "en"; desc: string; find: string; replace: string };

const loaded = JSON.parse(readFileSync(PATCHES_PATH, "utf8")) as Patch[] | { patches: Patch[] };
const patches: Patch[] = Array.isArray(loaded) ? loaded : loaded.patches;

const supabase: SupabaseClient = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

// ── the site's own word metric (article-treatment.mts / blog-admin mirror) ──
function wordCount(md: string): number {
  const stripped = md
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`[^`]*`/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_~|-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return stripped ? stripped.split(" ").filter(Boolean).length : 0;
}

const urlCount = (s: string): number =>
  (s.match(/\]\((https?:\/\/[^)\s]+|\/[^)\s]+)\)/g) || []).length;

const WORD_DELTA_TOLERANCE = 40; // per-row absolute visible-word delta cap

let failures = 0;
let planned = 0;
let skippedRows = 0;
let appliedRows = 0;

// group patches per row ONCE (a row updates in ONE write)
const byRow = new Map<string, Patch[]>();
for (const p of patches) {
  const key = `${p.lang}::${p.slug}`;
  if (!byRow.has(key)) byRow.set(key, []);
  byRow.get(key)!.push(p);
}

async function getRow(slug: string, language: "ar" | "en") {
  const { data, error } = await supabase
    .from("blog_posts")
    .select("id,slug,language,title,is_published,content,reading_time,updated_at")
    .eq("slug", slug)
    .eq("language", language)
    .maybeSingle();
  if (error) throw new Error(`read ${slug}/${language}: ${error.message}`);
  return data;
}

for (const [key, rowPatches] of byRow) {
  const [lang, slug] = key.split("::") as ["ar" | "en", string];
  const row = await getRow(slug, lang);
  if (!row) {
    console.error(`✗ ${slug} [${lang}]: NOT FOUND`);
    failures++;
    continue;
  }
  if (!row.is_published) {
    console.error(`✗ ${slug} [${lang}]: not published — refusing`);
    failures++;
    continue;
  }
  const content = row.content ?? "";
  let next = content;
  const appliedHere: string[] = [];
  let rowFailed = false;

  for (const p of rowPatches) {
    const n = next.split(p.find).length - 1;
    const alreadyDone = n === 0 && next.includes(p.replace);
    if (alreadyDone) {
      console.log(`  ↷ already applied: ${p.desc.slice(0, 70)}…`);
      continue;
    }
    if (n !== 1) {
      console.error(`✗ ${slug} [${lang}]: match count ${n} (expected exactly 1) — REFUSING row: ${p.desc.slice(0, 80)}`);
      rowFailed = true;
      break;
    }
    if (urlCount(p.find) !== urlCount(p.replace)) {
      console.error(`✗ ${slug} [${lang}]: URL count changed within a patch — REFUSING: ${p.desc.slice(0, 80)}`);
      rowFailed = true;
      break;
    }
    next = next.replace(p.find, p.replace);
    appliedHere.push(p.desc);
  }

  if (rowFailed) {
    failures++;
    continue;
  }
  if (appliedHere.length === 0) {
    console.log(`↷ ${slug} [${lang}]: fully treated — idempotent skip`);
    skippedRows++;
    continue;
  }

  // post-edit validations on the assembled row content
  const oldWords = wordCount(content);
  const newWords = wordCount(next);
  const delta = Math.abs(newWords - oldWords);
  const urlsOld = urlCount(content);
  const urlsNew = urlCount(next);
  const allGone = rowPatches.every(
    (p) => !next.includes(p.find) || next.includes(p.replace),
  );
  if (urlsOld !== urlsNew) {
    console.error(`✗ ${slug} [${lang}]: row URL count ${urlsOld}→${urlsNew} — REFUSING`);
    failures++;
    continue;
  }
  if (delta > WORD_DELTA_TOLERANCE) {
    console.error(`✗ ${slug} [${lang}]: word delta ${delta} > ${WORD_DELTA_TOLERANCE} — REFUSING`);
    failures++;
    continue;
  }
  if (!allGone) {
    console.error(`✗ ${slug} [${lang}]: a find string survived its own replace — REFUSING`);
    failures++;
    continue;
  }

  console.log(
    `✓ ${slug} [${lang}]: ${appliedHere.length} patch(es) · ${oldWords}w → ${newWords}w · urls=${urlsNew} — ${DRY_RUN ? "DRY RUN" : "APPLYING"}`,
  );
  for (const d of appliedHere) console.log(`    · ${d}`);
  planned += appliedHere.length;

  if (DRY_RUN) continue;

  const { error } = await supabase
    .from("blog_posts")
    .update({
      content: next,
      reading_time: Math.max(1, Math.ceil(newWords / 200)),
      updated_at: new Date().toISOString(),
    })
    .eq("id", row.id);
  if (error) {
    console.error(`✗ ${slug} [${lang}]: PATCH failed — ${error.message}`);
    failures++;
    continue;
  }
  appliedRows++;
}

console.log(
  `\n[published-quality-repair] ${DRY_RUN ? "DRY RUN" : "APPLY"} — patches planned/applied: ${planned} · rows skipped (idempotent): ${skippedRows} · rows applied: ${appliedRows} · failures: ${failures}`,
);
process.exit(failures > 0 ? 1 : 0);
