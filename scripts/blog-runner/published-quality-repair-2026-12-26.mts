#!/usr/bin/env node
/**
 * scripts/blog-runner/published-quality-repair-2026-12-26.mts
 *
 * PUBLISHED-CONTENT-QUALITY-REVIEW-FIX-2026-12-26 (owner order — «راجع
 * المحتوى المنشور وأصلح العيوب المثبتة فقط»): the deterministic remediation
 * channel for the two proven scientific-attribution defects left OPEN by the
 * original plan (docs/PUBLISHED-ARTICLES-QUALITY-REPAIR-2026-12-25.md §5 —
 * «نقاط لم تُتحقق بوضوح كامل»), now verified this session against primary
 * sources and repaired. The companion patches file is
 * scripts/blog-runner/published-quality-repair-patches-2026-12-26.json
 * (2 exact-match replacements over 2 published rows) — every `find` was
 * extracted byte-precisely from the LIVE database row and validated to occur
 * exactly once (the published-quality-repair / editorial channel pattern).
 *
 * WHAT IT FIXES (per the plan §5 open items, evidence opened this session):
 *   A. AR pre-workout-meal-timing-muscle-performance-guide: the daily
 *      «25 ml/kg» rule was ATTRIBUTED to WHO. WHO's own guidance (Domestic
 *      water quantity, service level and health, 2nd ed 2020) recommends NO
 *      per-kg adult formula — its adult figures are the IOM AIs 3.7/2.7
 *      L/day total water (its comparative table lists 25–35 ml/kg as FRANCE
 *      2001 and 30 ml/kg as the Nordic guidance; its own adapted Table 5
 *      gives adults 16 ml/kg DRINKING water). The 25 ml/kg value itself is a
 *      real clinical-guideline floor (NICE maintenance fluids 25–30 ml/kg/day
 *      — France/AFSSA 2001 25–35 ml/kg), so ONLY the attribution is
 *      defective: «من منظمة الصحة العالمية» → «الشائعة في الإرشاد السريري».
 *      The number, the +0.5–1 L/h training add-on, and every link are
 *      preserved byte-exactly.
 *   B. EN sleep-optimization-muscle-recovery-fat-loss-protocol: stage
 *      classification «can vary by ±15 %» is contradicted by the validation
 *      literature (Robbins et al. 2024, Sensors 24(20):6532 — PSG-determined
 *      stage matched the device's stage 51–83 % of the time, deep-sleep
 *      sensitivity 50.5–79.5 %, REM 67–83 %; Herberger et al. 2025 rings
 *      ~50–53 % all-stages accuracy). Replaced with the measured range:
 *      «is far less reliable — validation studies find roughly 50–80 %
 *      agreement with polysomnography». The follow-on trend advice is kept.
 *
 * CHANNEL LAW (the published-quality-repair-2026-12-25 / editorial precedent):
 *   - Writes touch ONLY: content · reading_time (the site's own formula:
 *     ceil(whitespace-words/200)) · updated_at (honest-lastmod D-4 — content
 *     changes ARE visible changes). title/slug/is_published/images/links/
 *     faq_json/meta fields: NEVER touched.
 *   - Every edit is an exact literal pair — a live row that does not match
 *     is REFUSED individually (no blind apply).
 *   - Deterministic validation BEFORE any write: markdown-URL count unchanged
 *     per row · per-patch URL count equal · word delta within tolerance ·
 *     every `find` must be gone after the write-set is applied.
 *   - Idempotent: a row whose every patch is already applied skips; re-runs
 *     converge to a no-op.
 *   - DRY_RUN=1 (default) reports the plan + validations, zero writes.
 *   - Never prints full bodies or any secret; service key from env only.
 *
 * EXIT: 0 = ok · 1 = at least one failure · 2 = misconfig.
 *
 * Usage (GitHub Actions published-quality-repair-2026-12-26.yml — dispatch-only):
 *   NEXT_PUBLIC_SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... DRY_RUN=1 \
 *     bun scripts/blog-runner/published-quality-repair-2026-12-26.mts
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const DRY_RUN = process.env.DRY_RUN !== "0";
const PATCHES_PATH = join(
  process.cwd(),
  "scripts/blog-runner/published-quality-repair-patches-2026-12-26.json",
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
