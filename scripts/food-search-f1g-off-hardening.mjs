#!/usr/bin/env node
/**
 * food-search-f1g-off-hardening.mjs — F1-ج's live verification harness
 * («تحصين OFF الحي» — owner order 2026-11-29 «نفّذ البند التالي غير
 * المنفذ حسب ترتيب الخطة المعتمدة docs/opencalory-integration-review-
 * 2026-11-28/» = Wave 1 item 4).
 *
 * The committed, repeatable measurement the F1-ج closure report cites —
 * read-only, no secrets (public /api/food-search), bounded by design:
 *
 *   · ≤ 20 common queries × 6 reps (default) = ≤ 120 requests per run
 *     (AGENTS §10 audit-request budget: sample over sweep, ≤ 5K cap)
 *   · 1 warmup per query (excluded from percentiles)
 *   · ~350ms pacing between requests
 *
 * WHAT IT MEASURES (the F1-ج hardening's own surfaces — the route's
 * Server-Timing gained `off;dur=[;desc="failed"]` and `fallback;dur=`):
 *
 *   1. off        — the OFF half's wall clock, split by outcome
 *                   (ok vs failed — desc="failed" marks a failed half:
 *                   transport / non-2xx / the closed 2.5s deadline)
 *   2. offFailed  — the exact OFF failure rate across the battery
 *   3. fallback   — the compensating catalog fetch: how often it fired
 *                   and what it cost (it fires only when a FAILED OFF
 *                   also starved the layer below the widened cap)
 *   4. e2e/origin/local/external/total — the same decomposition the F1-أ
 *                   tool reports, for the before/after tail comparison
 *                   (F1-أ baseline: origin p95=730ms, external p95=651ms,
 *                   local p95=79ms, n=120 — the OFF-owned tail)
 *
 * Usage:
 *   node scripts/food-search-f1g-off-hardening.mjs [--base https://alkemos.com]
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

/** The F1-أ battery, unchanged for comparability (EN staples + AR staples
 * + multi-token phrases — the realistic first-page mix). */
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

/** Parse `Server-Timing: local;dur=12, external;dur=348, off;dur=933,
 * off;dur=1148;desc="failed", fallback;dur=250, total;dur=360` — returns
 * {name: {dur, failed}} per metric (desc="failed" → failed:true). */
function parseServerTiming(header) {
  const out = {};
  for (const part of String(header || "").split(",")) {
    const m = part.trim().match(/^([\w-]+);\s*dur=([\d.]+)(;\s*desc="failed")?$/);
    if (m) out[m[1]] = { dur: Number(m[2]), failed: Boolean(m[3]) };
  }
  return out;
}

const percentileSummary = (arr) => {
  if (arr.length === 0) return undefined;
  const s = [...arr].sort((a, b) => a - b);
  return {
    n: s.length,
    p50: Math.round(pct(s, 0.5)),
    p90: Math.round(pct(s, 0.9)),
    p95: Math.round(pct(s, 0.95)),
    p99: Math.round(pct(s, 0.99)),
    max: Math.round(s[s.length - 1]),
  };
};

async function measure() {
  const all = { e2e: [], origin: [], local: [], external: [], offOk: [], offFailed: [], fallback: [] };
  const counters = {
    requests: 0,
    offRan: 0,
    offFailed: 0,
    fallbackFired: 0,
    responsesWithOffRows: 0,
    catalogRowsTotal: 0,
    offRowsTotal: 0,
    localRowsTotal: 0,
  };
  const perQuery = [];

  for (const q of QUERIES) {
    const url = `${BASE}/api/food-search?q=${encodeURIComponent(q)}&limit=10`;
    const rows = { e2e: [], origin: [], local: [], external: [] };
    for (let i = 0; i <= REPS; i++) {
      // rep 0 = warmup (excluded): cold TLS + route compile are not the
      // steady-state the hardening describes
      const t0 = performance.now();
      const res = await fetch(url, {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(20000),
      });
      const body = await res.json();
      counters.requests += 1;
      if (i === 0) continue;
      const e2e = performance.now() - t0;
      const st = parseServerTiming(res.headers.get("server-timing"));
      rows.e2e.push(e2e);
      if (st.total) {
        rows.origin.push(st.total.dur);
        if (st.local) rows.local.push(st.local.dur);
        if (st.external) rows.external.push(st.external.dur);
      }
      // F1-ج surfaces
      if (st.off) {
        counters.offRan += 1;
        if (st.off.failed) {
          counters.offFailed += 1;
          all.offFailed.push(st.off.dur);
        } else {
          all.offOk.push(st.off.dur);
        }
      }
      if (st.fallback) {
        counters.fallbackFired += 1;
        all.fallback.push(st.fallback.dur);
      }
      if (body && Array.isArray(body.results)) {
        const offRows = body.results.filter((r) => r.source === "openfoodfacts").length;
        const catRows = body.results.filter((r) => r.source === "catalog").length;
        const locRows = body.results.filter((r) => r.source === "local").length;
        if (offRows > 0) counters.responsesWithOffRows += 1;
        counters.offRowsTotal += offRows;
        counters.catalogRowsTotal += catRows;
        counters.localRowsTotal += locRows;
      }
      await new Promise((r) => setTimeout(r, 350)); // pacing
    }
    for (const k of Object.keys(rows)) all[k].push(...rows[k]);
    const s = [...rows.e2e].sort((a, b) => a - b);
    perQuery.push({
      q,
      n: rows.e2e.length,
      e2e_p50: Math.round(pct(s, 0.5)),
      e2e_p95: Math.round(pct(s, 0.95)),
    });
    if (!QUIET) {
      console.log(
        `  ${q.padEnd(16)} n=${rows.e2e.length}  e2e p50=${f(pct(s, 0.5))} p95=${f(pct(s, 0.95))}`,
      );
    }
  }

  const summary = {};
  for (const k of ["e2e", "origin", "local", "external", "offOk", "offFailed", "fallback"]) {
    const s = percentileSummary(all[k]);
    if (s) summary[k] = s;
  }
  const measured = REPS * QUERIES.length;
  const report = {
    tool: "scripts/food-search-f1g-off-hardening.mjs",
    frame: "F1-ج (OFF hardening — strict closed timeout + catalog fallback)",
    base: BASE,
    reps: REPS,
    requestsIssued: counters.requests, // the session footprint (AGENTS §10)
    measuredAt: new Date().toISOString(),
    offOutcome: {
      ran: counters.offRan,
      failed: counters.offFailed,
      failedRate: counters.offRan ? counters.offFailed / counters.offRan : null,
      responsesWithOffRows: counters.responsesWithOffRows,
    },
    fallback: {
      fired: counters.fallbackFired,
      firedRate: measured ? counters.fallbackFired / measured : null,
    },
    rows: {
      local: counters.localRowsTotal,
      catalog: counters.catalogRowsTotal,
      off: counters.offRowsTotal,
    },
    summary,
    perQuery,
  };
  if (!QUIET) {
    console.log("\nPERCENTILES (all queries pooled):");
    for (const [k, v] of Object.entries(summary)) {
      console.log(
        `  ${k.padEnd(10)} p50=${f(v.p50)} p90=${f(v.p90)} p95=${f(v.p95)} p99=${f(v.p99)} max=${f(v.max)} (n=${v.n})`,
      );
    }
    console.log(
      `\nOFF outcomes: ${counters.offFailed}/${counters.offRan} failed` +
        ` (${counters.offRan ? Math.round((100 * counters.offFailed) / counters.offRan) : 0}%) · ` +
        `fallback fired ${counters.fallbackFired}/${measured} · ` +
        `rows local=${counters.localRowsTotal} catalog=${counters.catalogRowsTotal} off=${counters.offRowsTotal}`,
    );
    console.log(`\nfootprint: ${counters.requests} read-only GET requests`);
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
