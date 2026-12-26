/**
 * IMAGE-DIVERSITY-FINAL-PHASE — post-apply visual audit (2026-12-27).
 *
 * Same methodology as the remediation channel itself (so before/after
 * numbers are comparable): every published cover is fingerprinted via
 * signatureImageUrl (160px thumbnails, the 560467a calibration) and
 * clustered with clusterVisualFamilies (average-linkage + veto).
 *
 * Measures HONEST diversity, not URL counts:
 *  - visual families (2+ lookalike covers) + members + largest
 *  - near-duplicate sets (identical-ish covers)
 *  - legitimate twin pairs (linked AR/EN sharing a cover on purpose)
 *  - source-host mix (Pexels vs Pixabay vs other) of LIVE covers
 *  - registry creator-evidence coverage
 *  - visualDiversityScore over all covers
 *
 * ENV: NEXT_PUBLIC_SUPABASE_URL · SUPABASE_SERVICE_ROLE_KEY
 * Read-only: zero writes.
 */
import { createClient } from "@supabase/supabase-js";
import { signatureImageUrl } from "../../src/lib/blog-image-discovery";
import {
  classifyVisualRelation,
  clusterVisualFamilies,
  isSameSession,
  visualDiversityScore,
  type VisualSignature,
} from "../../src/lib/visual-diversity";
import { normalizeImageUrlForCompare } from "../../src/lib/image-safety";

const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || "";
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
if (!SUPABASE_URL || !SERVICE_KEY) {
  console.error("[post-audit] missing env");
  process.exit(2);
}
const supabase = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

type PostRow = {
  id: string;
  slug: string;
  language: "en" | "ar";
  featured_image: string | null;
  linked_post_id: string | null;
};

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "invalid";
  }
}

async function main() {
  // 1) all published covers
  const { data: posts, error } = await supabase
    .from("blog_posts")
    .select("id, slug, language, featured_image, linked_post_id")
    .eq("is_published", true)
    .limit(500);
  if (error || !posts) {
    console.error("[post-audit] blog_posts read failed:", error?.message);
    process.exit(1);
  }
  const rows = posts as PostRow[];
  const withCover = rows.filter((p) => !!p.featured_image);
  console.log(`[post-audit] published rows: ${rows.length}, with cover: ${withCover.length}`);

  // 2) registry creator evidence + usage
  const { data: reg } = await supabase
    .from("image_asset_registry")
    .select("normalized_url, creator, source_host, usage_count")
    .limit(5000);
  const regRows = (reg ?? []) as Array<{
    normalized_url: string;
    creator: string | null;
    source_host: string | null;
    usage_count: number | null;
  }>;
  const creatorByNorm = new Map<string, string | null>();
  for (const r of regRows) if (r.normalized_url && r.creator) creatorByNorm.set(r.normalized_url, r.creator);
  console.log(
    `[post-audit] registry rows: ${regRows.length}, creator evidence rows: ${creatorByNorm.size}`,
  );

  // 3) fingerprint every DISTINCT cover (twin pairs share URLs — sign once)
  const byUrl = new Map<string, PostRow[]>();
  for (const p of withCover) {
    const list = byUrl.get(p.featured_image!) ?? [];
    list.push(p);
    byUrl.set(p.featured_image!, list);
  }
  console.log(`[post-audit] distinct cover URLs: ${byUrl.size}`);
  const sigByUrl = new Map<string, VisualSignature | null>();
  let done = 0;
  for (const [url] of byUrl) {
    sigByUrl.set(url, await signatureImageUrl(url));
    done += 1;
    if (done % 25 === 0) console.log(`  fingerprinted ${done}/${byUrl.size}`);
  }
  const failed = [...sigByUrl.entries()].filter(([, s]) => !s).length;
  console.log(`[post-audit] signatures: ${byUrl.size - failed}/${byUrl.size} (failed/empty: ${failed})`);

  // 4) cluster (average-linkage + veto) — distinct covers as assets
  const assets = [...byUrl.keys()].map((url) => ({
    key: url,
    signature: sigByUrl.get(url) ?? null,
    url,
    creator: creatorByNorm.get(normalizeImageUrlForCompare(url)) ?? null,
  }));
  const families = clusterVisualFamilies(assets);

  // 5) twin pairs: linked AR/EN rows sharing the SAME url (deliberate)
  const slugById = new Map(rows.map((r) => [r.id, r.slug]));
  const twinSharedUrls = new Map<string, string[]>();
  for (const [url, list] of byUrl) {
    if (list.length < 2) continue;
    // pairs of rows on this URL that are linked to each other
    const slugs = list.map((r) => `${r.language}/${r.slug}`);
    const linked = list.some((r) =>
      list.some((o) => o !== r && (o.linked_post_id === r.id || r.linked_post_id === o.id)),
    );
    if (linked) twinSharedUrls.set(url, slugs);
  }
  const twinUrlSet = new Set(twinSharedUrls.keys());
  console.log(
    `[post-audit] deliberate twin-pair shared covers: ${twinSharedUrls.size} URL(s) used by ${[...twinSharedUrls.values()].reduce((a, v) => a + v.length, 0)} articles`,
  );

  // 6) near-duplicate pairs among distinct covers
  let nearDupPairs = 0;
  const nearDupExamples: string[][] = [];
  const keys = assets.map((a) => a.key);
  for (let i = 0; i < keys.length; i++) {
    for (let j = i + 1; j < keys.length; j++) {
      const a = assets[i];
      const b = assets[j];
      if (a.key === b.key) continue;
      const rel = classifyVisualRelation(a.signature, b.signature);
      if (rel === "near-duplicate") {
        nearDupPairs += 1;
        if (nearDupExamples.length < 10) nearDupExamples.push([a.key, b.key]);
      }
    }
  }

  // 7) family stats — twin-only families are LEGITIMATE (one image pair
  // shared by design); mixed/unrelated families are the debt class.
  const familyReport = families.map((members) => {
    const slugsPerUrl = members.map((u) => (byUrl.get(u) ?? []).map((r) => `${r.language}/${r.slug}`));
    const allSlugs = slugsPerUrl.flat();
    const allTwin =
      members.length === 2 &&
      members.every((u) => twinUrlSet.has(u));
    return { members, articles: allSlugs, twinOnly: allTwin };
  });
  const legit = familyReport.filter((f) => f.twinOnly);
  const debt = familyReport.filter((f) => !f.twinOnly);
  const membersIn = (fs: typeof familyReport) =>
    fs.reduce((a, f) => a + f.members.length, 0);

  // 8) source-host mix of live covers (distinct URLs)
  const hostCount = new Map<string, number>();
  for (const url of byUrl.keys()) {
    const h = hostOf(url);
    hostCount.set(h, (hostCount.get(h) ?? 0) + 1);
  }
  const sourceMix = [...hostCount.entries()].sort((a, b) => b[1] - a[1]);

  // 9) same-session pairs with creator evidence now armed
  let sessionPairs = 0;
  for (let i = 0; i < assets.length; i++) {
    for (let j = i + 1; j < assets.length; j++) {
      if (isSameSession(assets[i], assets[j])) sessionPairs += 1;
    }
  }

  // 10) true diversity score across all distinct covers
  const score = visualDiversityScore(assets);

  const summary = {
    measuredAt: new Date().toISOString(),
    publishedRows: rows.length,
    rowsWithCover: withCover.length,
    distinctCoverUrls: byUrl.size,
    signaturesOk: byUrl.size - failed,
    visualFamilies: families.length,
    familiesTwinOnlyLegit: legit.length,
    familiesDebtClass: debt.length,
    membersInAllFamilies: membersIn(familyReport),
    membersInLegitTwinFamilies: membersIn(legit),
    membersInDebtFamilies: membersIn(debt),
    largestFamily: families.reduce((m, f) => Math.max(m, f.length), 0),
    largestDebtFamily: debt.reduce((m, f) => Math.max(m, f.members.length), 0),
    nearDuplicatePairs: nearDupPairs,
    sameSessionPairsDetected: sessionPairs,
    deliberateTwinSharedCovers: twinSharedUrls.size,
    registryRows: regRows.length,
    registryCreatorEvidenceRows: creatorByNorm.size,
    sourceMix,
    visualDiversityScore: Number(score.toFixed(4)),
  };
  console.log("\n===== POST-APPLY VISUAL AUDIT SUMMARY =====");
  console.log(JSON.stringify(summary, null, 2));
  console.log("\n--- debt families (non-twin) ---");
  for (const f of debt) {
    console.log(`  family(${f.members.length}): ${f.articles.join(" | ")}`);
  }
  console.log("\n--- twin-only families (legitimate, shared on purpose) ---");
  for (const f of legit) {
    console.log(`  family(${f.members.length}): ${f.articles.join(" | ")}`);
  }
  if (nearDupExamples.length) {
    console.log("\n--- near-duplicate pairs (must be 0) ---");
    for (const p of nearDupExamples) console.log(`  ${p[0]}  ~  ${p[1]}`);
  }

  const fs = await import("node:fs/promises");
  await fs.writeFile(
    process.env.OUT_PATH ?? "post-apply-visual-audit.json",
    JSON.stringify({ summary, families: familyReport, twinSharedCovers: [...twinSharedUrls.entries()], nearDupExamples, sourceMix }, null, 2),
  );
  console.log("\n[post-audit] report written");
}

main().catch((e) => {
  console.error("[post-audit] fatal:", e);
  process.exit(1);
});
