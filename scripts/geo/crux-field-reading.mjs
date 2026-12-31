#!/usr/bin/env node
// CrUX FIELD READING — Chrome UX Report (real-user Core Web Vitals) for alkemos.com.
//
// WHY (SEO/GEO closure 4 · §12.66 LCP mobile): every LCP number in the repo is
// LAB (Lighthouse, throttled). The field truth lives in the Chrome UX Report,
// which the anonymous PageSpeed Insights API only mirrors until its shared
// daily quota is gone (HTTP 429 measured 2026-12-28 and 2026-12-31) and the
// CrUX API itself answers 403 ACCESS_DENIED without a key. This script is the
// repo's read-only mechanism: with a FREE Google Cloud API key that has the
// "Chrome UX Report API" enabled, it reads the origin-level record for both
// form factors and prints one honest row per form factor (p75 LCP / FCP /
// CLS / INP + the share of "good" LCP loads) — or states precisely why no
// field data exists. Zero cost, zero writes, no AI.
//
//   node scripts/geo/crux-field-reading.mjs            # reads CRUX_API_KEY from env
//   CRUX_API_KEY=… node scripts/geo/crux-field-reading.mjs --origin https://alkemos.com
//
// Exit codes (the L8 probe's honest-exit law):
//   0 = reading complete (data OR an explicit NO_FIELD_DATA verdict)
//   2 = CRUX_API_KEY absent (nothing attempted)
//   3 = the API refused (bad key / quota / network) — never recorded as a reading
//
// Workflow: .github/workflows/cwv-crux-field.yml (dispatch + monthly, contents: read,
// artifact only — a reading is recorded by a human-law commit, never auto-committed).

import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export const CRUX_ENDPOINT = "https://chromeuxreport.googleapis.com/v1/records:queryRecord";
export const FORM_FACTORS = ["PHONE", "DESKTOP"];
export const DEFAULT_ORIGIN = "https://alkemos.com";

/** CrUX histogram → share of loads inside the "good" range (0..1). */
export function goodShare(metric, goodBelow) {
  if (!metric?.histogram || !Array.isArray(metric.histogram) || metric.histogram.length === 0) return null;
  // CrUX bins are [start, end) ranges; the "good" range is "below the
  // threshold", so every bin that ENDS at or before it is a good load (for
  // LCP the first bin is [0, 2500) — its density IS the good share). A bin
  // straddling the threshold is conservatively not counted.
  const density = metric.histogram.reduce(
    (sum, bin) => sum + (bin && bin.end !== undefined && bin.end !== null && Number(bin.end) <= goodBelow ? Number(bin.density ?? 0) : 0),
    0,
  );
  return Math.round(density * 1000) / 1000;
}

/** One CrUX record (or null) → the honest summary row. Pure; unit-pinned. */
export function summarizeCruxRecord(record, formFactor) {
  const keyNorm = (k) => k.replace(/([a-z])([A-Z])/g, "$1_$2").toLowerCase();
  // The records:queryRecord response is { record: { key, collectionPeriod, metrics } }.
  const metrics = record?.record?.metrics ? Object.fromEntries(Object.entries(record.record.metrics).map(([k, v]) => [keyNorm(k), v])) : {};
  const p75 = (name) => {
    const m = metrics[name];
    const v = m?.percentiles?.p75;
    return v === undefined || v === null ? null : Number(v);
  };
  const lcp = p75("largest_contentful_paint");
  const fcp = p75("first_contentful_paint");
  const cls = p75("cumulative_layout_shift");
  const inp = p75("interaction_to_next_paint");
  const row = {
    formFactor,
    origin: record?.record?.key?.origin ?? null,
    period: record?.record?.collectionPeriod ? `${record.record.collectionPeriod.year}-${String(record.record.collectionPeriod.month).padStart(2, "0")}` : null,
    sample: Array.isArray(metrics.largest_contentful_paint?.histogram) && metrics.largest_contentful_paint.histogram.length > 0,
    lcpP75Ms: lcp,
    lcpGoodShare: goodShare(metrics.largest_contentful_paint, 2500),
    fcpP75Ms: fcp,
    clsP75: cls,
    inpP75Ms: inp,
    inpGoodShare: goodShare(metrics.interaction_to_next_paint, 200),
    verdict: lcp === null ? "NO_FIELD_DATA" : lcp <= 2500 ? "GOOD" : lcp <= 4000 ? "NEEDS_IMPROVEMENT" : "POOR",
  };
  return row;
}

/** Query one record. `fetchImpl` injected for tests. Returns { status, json }. */
export async function fetchCruxRecord(apiKey, origin, formFactor, fetchImpl = fetch) {
  const res = await fetchImpl(CRUX_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
    body: JSON.stringify({ origin, formFactor }),
  });
  let json = null;
  try {
    json = await res.json();
  } catch {
    json = null;
  }
  return { status: res.status, json };
}

/**
 * @param {string[]} argv
 * @param {Record<string, string | undefined>} env
 * @param {typeof fetch} [fetchImpl]
 * @returns {Promise<number>} the process exit code
 */
export async function main(argv = process.argv.slice(2), env = /** @type {Record<string, string | undefined>} */ (process.env), fetchImpl = fetch) {
  const originArg = argv.indexOf("--origin");
  const origin = originArg >= 0 ? argv[originArg + 1] : DEFAULT_ORIGIN;
  const apiKey = env.CRUX_API_KEY || "";
  if (!apiKey) {
    console.error("CRUX_API_KEY missing — field (CrUX) reading NOT attempted. A free Google Cloud API key with the Chrome UX Report API enabled is required (docs/archive/SEO-GEO-FINAL-CLOSURE-2026-12-28.md §11).");
    return 2;
  }
  const rows = [];
  let worst = 0;
  for (const formFactor of FORM_FACTORS) {
    let result;
    try {
      result = await fetchCruxRecord(apiKey, origin, formFactor, fetchImpl);
    } catch (e) {
      console.error(`[${formFactor}] CrUX request failed: ${e instanceof Error ? e.message : e}`);
      worst = Math.max(worst, 3);
      rows.push({ formFactor, verdict: "REQUEST_FAILED" });
      continue;
    }
    if (result.status === 200 && result.json) {
      rows.push(summarizeCruxRecord(result.json, formFactor));
      continue;
    }
    if (result.status === 404) {
      // CrUX answers 404 when the origin has too little (or no) field data — a
      // legitimate measured verdict, not an error.
      rows.push({ formFactor, origin, verdict: "NO_FIELD_DATA" });
      continue;
    }
    const msg = result.json?.error?.message ?? `HTTP ${result.status}`;
    console.error(`[${formFactor}] CrUX API refused: HTTP ${result.status} — ${msg}`);
    worst = Math.max(worst, 3);
    rows.push({ formFactor, verdict: "API_REFUSED", httpStatus: result.status, message: msg });
  }
  const out = { origin, readAt: new Date().toISOString(), source: "Chrome UX Report API (field)", rows };
  // Output path is overridable (tests point it at a temp dir; CI keeps the default).
  writeFileSync(env.CRUX_OUT_FILE || "crux-field.json", JSON.stringify(out, null, 2));
  console.log("FORM_FACTOR  PERIOD    LCP p75    LCP good   FCP p75   CLS p75  INP p75   VERDICT");
  for (const r of rows) {
    const sec = (ms) => (ms === null || ms === undefined ? "n/a" : `${(ms / 1000).toFixed(2)}s`);
    const pct = (s) => (s === null || s === undefined ? "n/a" : `${Math.round(s * 100)}%`);
    console.log(
      `${String(r.formFactor).padEnd(12)} ${String(r.period ?? "—").padEnd(10)} ${sec(r.lcpP75Ms).padEnd(10)} ${pct(r.lcpGoodShare).padEnd(10)} ${sec(r.fcpP75Ms).padEnd(9)} ${String(r.clsP75 ?? "n/a").padEnd(8)} ${sec(r.inpP75Ms).padEnd(9)} ${r.verdict}`,
    );
  }
  console.log("NOTE: field (CrUX) and lab (Lighthouse) numbers are never mixed — this reading is FIELD only.");
  return worst === 0 ? 0 : 3;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().then(
    (code) => process.exit(code),
    (e) => {
      console.error("crux-field-reading crashed:", e instanceof Error ? e.message : e);
      process.exit(3);
    },
  );
}
