#!/usr/bin/env node
/**
 * food-search-f1a-p95.mjs — F1-أ's p95 measurement harness (acceptance
 * criterion 2: «p95 ≤ 300ms للاستعلامات الشائعة (قياس موثق)»).
 *
 * Owner order 2026-11-29 «نفّذ البند التالي غير المنفذ حسب ترتيب الخطة
 * المعتمدة docs/opencalory-integration-review-2026-11-28/» = F1-أ (توحيد
 * البحث خلف الكتالوج). This script is the COMMITTED, repeatable
 * measurement the closure report cites — read-only, no secrets (it hits
 * the public /api/food-search endpoint), bounded by design:
 *
 *   · ≤ 20 common queries × 6 reps (default) = ≤ 120 requests per run
 *     (AGENTS §10 audit-request budget: sample over sweep, ≤ 5K cap)
 *   · 1 warmup per query (excluded from percentiles)
 *   · ~350ms pacing between requests (crawls and hammers are for tools
 *     that say so)
 *
 * WHAT IT MEASURES (the honest decomposition — the criterion is about the
 * unified search's own cost, and the vantage RTT is NOT that cost):
 *   1. e2e      — client wall clock of the full response (includes the
 *                 caller's network RTT to the site edge)
 *   2. origin   — the route's Server-Timing `total;dur` (the origin's own
 *                 wall clock: local scoring + max(catalog, OFF) in the
 *                 parallel phase)
 *   3. local    — Server-Timing `local;dur` (the in-memory library half)
 *   4. external — Server-Timing `external;dur` (the parallel catalog+OFF
 *                 phase — dominated by live OFF, whose hardening is the
 *                 NEXT plan item F1-ج, not this frame)
 *
 * Usage:
 *   node scripts/food-search-f1a-p95.mjs [--base https://alkemos.com]
 *        [--reps 6] [--json out.json] [--quiet]
 *
 * Exit 0 always (a measurement tool reports, it does not gate).
 */
import { writeFileSync } from "node:fs";

const args = process.argv.slice(2);
const argOf = (name, dflt) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : dflt;
};
const BASE = argOf("--base", "https://alkemos.com").replace(/\/+$/, "");
const REPS = Math.max(1, Number(argOf("--reps", 6)));
const JSON_OUT = argOf("--json", "");
const QUIET = args.includes("--quiet");

/** Common queries — the realistic first-page battery: EN staples (the
 * catalog's strength), an AR staple (the library's strength), and
 * multi-token phrases (the typical combobox input). */
const QUERIES = [
  "chicken breast",
  "chicken",
  "rice",
  "white rice",
  "milk",
  "greek yogurt",
  "eggs",
  "oats",
  "banana",
  "apple",
  "bread",
  "tuna",
  "salmon",
  "peanut butter",
  "olive oil",
  "whey protein",
  "butter",
  "لوز",
  "ارز",
  "صدور دجاج",
];

const pct = (sorted, p) => sorted[Math.min(sorted.length - 1, Math.floor((sorted.length - 1) * p))];
const f = (ms) => `${Math.round(ms)}ms`;

/** Parse `Server-Timing: local;dur=12, external;dur=348, total;dur=360`. */
function parseServerTiming(header) {
  const out = {};
  for (const part of String(header || "").split(",")) {
    const m = part.trim().match(/^([\w-]+);\s*dur=([\d.]+)$/);
    if (m) out[m[1]] = Number(m[2]);
  }
  return out;
}

async function measure() {
  const perQuery = [];
  const all = { e2e: [], origin: [], local: [], external: [] };
  let requests = 0;

  for (const q of QUERIES) {
    const url = `${BASE}/api/food-search?q=${encodeURIComponent(q)}&limit=10`;
    const rows = { e2e: [], origin: [], local: [], external: [] };
    for (let i = 0; i <= REPS; i++) {
      // rep 0 = warmup (excluded): cold TLS + route compile are not the
      // steady-state the criterion describes
      const t0 = performance.now();
      const res = await fetch(url, {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(20000),
      });
      await res.arrayBuffer();
      requests += 1;
      if (i === 0) continue;
      const e2e = performance.now() - t0;
      const st = parseServerTiming(res.headers.get("server-timing"));
      rows.e2e.push(e2e);
      if (typeof st.total === "number") {
        rows.origin.push(st.total);
        if (typeof st.local === "number") rows.local.push(st.local);
        if (typeof st.external === "number") rows.external.push(st.external);
      }
      await new Promise((r) => setTimeout(r, 350)); // pacing
    }
    for (const k of Object.keys(rows)) all[k].push(...rows[k]);
    const s = [...rows.e2e].sort((a, b) => a - b);
    perQuery.push({
      q,
      status: "ok",
      n: rows.e2e.length,
      e2e_p50: Math.round(pct(s, 0.5)),
      e2e_p95: Math.round(pct(s, 0.95)),
      catalogCount: undefined, // filled below per-run aggregate if needed
    });
    if (!QUIET) {
      console.log(
        `  ${q.padEnd(16)} n=${rows.e2e.length}  e2e p50=${f(pct(s, 0.5))} p95=${f(pct(s, 0.95))}` +
          (rows.origin.length
            ? `  | origin p50=${f(pct([...rows.origin].sort((a, b) => a - b), 0.5))}`
            : ""),
      );
    }
  }

  const summary = {};
  for (const k of Object.keys(all)) {
    const s = [...all[k]].sort((a, b) => a - b);
    if (s.length) {
      summary[k] = {
        n: s.length,
        p50: Math.round(pct(s, 0.5)),
        p90: Math.round(pct(s, 0.9)),
        p95: Math.round(pct(s, 0.95)),
        p99: Math.round(pct(s, 0.99)),
        max: Math.round(s[s.length - 1]),
      };
    }
  }
  const report = {
    tool: "scripts/food-search-f1a-p95.mjs",
    frame: "F1-أ (food-search unification behind the catalog)",
    base: BASE,
    reps: REPS,
    requestsIssued: requests, // the session footprint (AGENTS §10)
    measuredAt: new Date().toISOString(),
    summary,
    perQuery,
  };
  if (!QUIET) {
    console.log("\nPERCENTILES (all queries pooled):");
    for (const [k, v] of Object.entries(summary)) {
      console.log(
        `  ${k.padEnd(8)} p50=${f(v.p50)} p90=${f(v.p90)} p95=${f(v.p95)} p99=${f(v.p99)} max=${f(v.max)} (n=${v.n})`,
      );
    }
    console.log(`\nfootprint: ${requests} read-only GET requests`);
  }
  if (JSON_OUT) {
    writeFileSync(JSON_OUT, JSON.stringify(report, null, 2) + "\n");
    if (!QUIET) console.log(`json → ${JSON_OUT}`);
  }
  return report;
}

measure().catch((e) => {
  console.error("measurement failed:", e?.message ?? e);
  process.exit(1);
});
