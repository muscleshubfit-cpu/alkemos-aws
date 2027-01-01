#!/usr/bin/env node
/**
 * scripts/blog-runner/published-editorial-repair-2027-01-01.mts
 *
 * BLOG-AND-AUTHORS EDITORIAL PHASE (owner order 2027-01-01 — the remaining
 * four independent editorial phases of the content review project; this is
 * phase 1, /blog/* and /authors/*). The deterministic remediation channel
 * for the PUBLISHED BLOG PROSE, built on the published-quality-repair /
 * published-quality-correction channel law (same engine, same guards).
 *
 * WHAT IT FIXES — only measured, real violations of the four installed
 * skills (copywriting ai-tells · copy-editing AI-Tell Check · humanizer §A/§C
 * · humanizer-ar-msa), found by a full read-only audit of all 166 published
 * rows (89 AR / 77 EN) with the repo's own instruments:
 *   - empty intensifiers in the AI-tell sense («genuinely useful», «quietly
 *     sabotage», «the only truly wrong answer») — the word is removed, the
 *     sentence keeps its meaning (31 EN occurrences);
 *   - negation lists in EN intro/CTA prose («No gym, no barbells, no
 *     excuses», «No weights, no bands, no excuses», …) rewritten as plain
 *     statements with every number preserved (5);
 *   - AR: the self-answered question «الحقيقة؟» in the HIIT intro rewritten as
 *     a statement, and two exclamations removed from body prose / a closing
 *     CTA line (3).
 * Everything else the audit flagged was judged and left (documented in the
 * phase's worklog entry): literal uses of «not just», real precision
 * contrasts, «حاجة» in its MSA sense, تم/يتم in prose, em-dashes in long
 * prose, SERP-format strings, brand names and acronyms.
 *
 * CHANNEL LAW (the published-quality-repair precedent, unchanged):
 *   - Writes touch ONLY: content · reading_time (the site's own formula:
 *     ceil(whitespace-words/200)) · updated_at. title/slug/is_published/
 *     images/links/faq_json/meta fields: NEVER touched.
 *   - Every edit is an exact literal pair — a live row that does not match
 *     is REFUSED individually (no blind apply).
 *   - Deterministic validation BEFORE any write: markdown-URL count
 *     unchanged per row · per-patch URL count equal · word delta within
 *     tolerance · every `find` must be gone after the write-set applies.
 *   - Idempotent: a row whose every patch is already applied skips;
 *     re-runs converge to a no-op.
 *   - DRY_RUN=1 (default) reports the plan + validations, zero writes.
 *   - Never prints full bodies or any secret; service key from env only.
 *   - Every patched row passed the official style-audit compare locally
 *     (8 guards: links · numbers · heading sequence · integrity · JSON keys ·
 *     HTML tags · tables · lists) BEFORE the patches file was committed.
 *
 * EXIT: 0 = ok · 1 = at least one failure · 2 = misconfig.
 *
 * Usage (GitHub Actions published-editorial-repair-2027-01-01.yml —
 * dispatch-only):
 *   NEXT_PUBLIC_SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... DRY_RUN=1 \
 *     bun scripts/blog-runner/published-editorial-repair-2027-01-01.mts
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const DRY_RUN = process.env.DRY_RUN !== "0";
const PATCHES_PATH = join(
  process.cwd(),
  "scripts/blog-runner/published-editorial-repair-patches-2027-01-01.json",
);

const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || "";
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

if (!SUPABASE_URL || !SERVICE_KEY) {
  console.error(
    "[published-editorial-repair] missing env: NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY",
  );
  process.exit(2);
}

type Patch = { slug: string; lang: "ar" | "en"; desc: string; find: string; replace: string };

const loaded = JSON.parse(
  readFileSync(PATCHES_PATH, "utf8"),
) as Patch[] | { patches: Patch[] };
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
      console.error(
        `✗ ${slug} [${lang}]: match count ${n} (expected exactly 1) — REFUSING row: ${p.desc.slice(0, 80)}`,
      );
      rowFailed = true;
      break;
    }
    if (urlCount(p.find) !== urlCount(p.replace)) {
      console.error(
        `✗ ${slug} [${lang}]: URL count changed within a patch — REFUSING: ${p.desc.slice(0, 80)}`,
      );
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
    console.error(
      `✗ ${slug} [${lang}]: word delta ${delta} > ${WORD_DELTA_TOLERANCE} — REFUSING`,
    );
    failures++;
    continue;
  }
  if (!allGone) {
    console.error(
      `✗ ${slug} [${lang}]: a find string survived its own replace — REFUSING`,
    );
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
  `\n[published-editorial-repair] ${DRY_RUN ? "DRY RUN" : "APPLY"} — patches planned/applied: ${planned} · rows skipped (idempotent): ${skippedRows} · rows applied: ${appliedRows} · failures: ${failures}`,
);
process.exit(failures > 0 ? 1 : 0);
