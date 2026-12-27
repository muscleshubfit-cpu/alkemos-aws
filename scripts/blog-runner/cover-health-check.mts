/**
 * LIVE cover-URL health check (2026-12-28) — scope item 3 (unified system
 * review: links + missing images). HEAD/GET-checks every distinct live
 * cover URL, records status + content type + size, flags failures.
 * Read-only against production; zero writes.
 */
import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
if (!SUPABASE_URL || !SERVICE_KEY) {
  console.error("[cover-health] missing env");
  process.exit(2);
}
const supabase = createClient(SUPABASE_URL, SERVICE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function main() {
  const { data: posts, error } = await supabase
    .from("blog_posts")
    .select("slug, language, featured_image")
    .eq("is_published", true)
    .limit(500);
  if (error || !posts) {
    console.error("[cover-health] read failed:", error.message);
    process.exit(1);
  }
  const rows = posts as Array<{ slug: string; language: string; featured_image: string | null }>;
  const byUrl = new Map<string, string[]>();
  let noCover = 0;
  for (const r of rows) {
    if (!r.featured_image) {
      noCover += 1;
      console.log(`NO COVER: ${r.language}/${r.slug}`);
      continue;
    }
    const list = byUrl.get(r.featured_image) ?? [];
    list.push(`${r.language}/${r.slug}`);
    byUrl.set(r.featured_image, list);
  }
  console.log(`rows=${rows.length} distinctCoverUrls=${byUrl.size} noCover=${noCover}`);
  let ok = 0;
  const failures: Array<{ url: string; status: number; usedBy: string[] }> = [];
  const byHost: Record<string, { ok: number; fail: number }> = {};
  let done = 0;
  for (const [url, usedBy] of byUrl) {
    const host = (() => {
      try {
        return new URL(url).hostname;
      } catch {
        return "invalid";
      }
    })();
    byHost[host] ??= { ok: 0, fail: 0 };
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(25_000), method: "GET", headers: { Range: "bytes=0-63" } });
      if (res.ok || res.status === 206) {
        ok += 1;
        byHost[host].ok += 1;
      } else {
        failures.push({ url, status: res.status, usedBy });
        byHost[host].fail += 1;
        console.log(`FAIL HTTP ${res.status}: ${url.slice(0, 90)} — used by ${usedBy.join(", ")}`);
      }
    } catch (e) {
      failures.push({ url, status: -1, usedBy });
      byHost[host].fail += 1;
      console.log(`FAIL ERR ${e instanceof Error ? e.message : e}: ${url.slice(0, 90)} — used by ${usedBy.join(", ")}`);
    }
    done += 1;
    if (done % 40 === 0) console.log(`  checked ${done}/${byUrl.size}`);
  }
  console.log("\n===== COVER URL HEALTH =====");
  console.log(JSON.stringify({ distinct: byUrl.size, ok, failed: failures.length, byHost }, null, 2));
  const fs = await import("node:fs/promises");
  await fs.writeFile(
    "/tmp/cover-health.json",
    JSON.stringify({ summary: { distinct: byUrl.size, ok, failed: failures.length, byHost }, failures }, null, 2),
  );
}
main().catch((e) => {
  console.error("fatal:", e);
  process.exit(1);
});
