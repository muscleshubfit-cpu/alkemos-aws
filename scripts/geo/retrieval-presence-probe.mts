/**
 * scripts/geo/retrieval-presence-probe.mts
 *
 * GEO RETRIEVAL PRESENCE — plan §8.5 lever L8 (owner order 2026-12-31
 * «أداة حضور الاسترجاع GEO: نفّذها واختبرها إن أمكن دون تكاليف»).
 *
 * Asks the SAME fixed 36 queries as the answer-visibility probe
 * (src/lib/geo-sample-queries.ts — single source) to the repo's TWO
 * existing search arms — Tavily and Exa (free plans, keys already in
 * Actions secrets; search ONLY, never generation — AGENTS §8) — and
 * reports whether alkemos.com appears in each arm's TOP 10 results.
 * Pairs with the mention proxy: an answer engine can only cite what its
 * retrieval layer surfaces.
 *
 * COST LAW: 36 queries × 2 arms = 72 basic search calls per reading —
 * well inside Tavily's free monthly allowance and Exa's free $10 credit
 * (the blog pipeline already spends far more on both). No new service,
 * no card, no subscription.
 *
 * PACING: one request per GEO_RETRIEVAL_PACE_MS (default 1.5 s) — far
 * under both arms' free QPS ceilings; a quota-class failure is retried
 * up to GEO_RETRIEVAL_RETRIES honoring the provider's Retry-After.
 *
 * OUTPUT: per-query table (run log + $GITHUB_STEP_SUMMARY) and a JSON
 * artifact at geo-retrieval-presence.json (the re-verifiable evidence).
 *
 * EXIT: 0 = every query × arm answered (a complete reading) ·
 *       3 = INCOMPLETE — at least one arm failed (never a reading) ·
 *       2 = misconfiguration (no key for either arm).
 * Never auto-commits results (identity law §10).
 */
import { writeFileSync, mkdirSync } from "node:fs";
import { GEO_SAMPLE_QUERIES } from "../../src/lib/geo-sample-queries";
import {
  armError,
  judgeResults,
  summarizePresence,
  urlsFromExa,
  urlsFromTavily,
  RETRIEVAL_TOP_N,
  type QueryArmVerdict,
  type QueryVerdictPair,
  type RetrievalArm,
} from "../../src/lib/geo-retrieval-presence";
import { isQuotaClassError, parseRetryAfterMs, sleep } from "../../src/lib/geo-probe-pacing";

const TAVILY_URL = "https://api.tavily.com/search";
const EXA_URL = "https://api.exa.ai/search";
const PACE_MS = Number(process.env.GEO_RETRIEVAL_PACE_MS ?? 1500);
const RETRIES = Number(process.env.GEO_RETRIEVAL_RETRIES ?? 2);
const TIMEOUT_MS = 25_000;
const OUT_DIR = process.env.GEO_RETRIEVAL_OUT_DIR ?? ".";
const OUT_FILE = `${OUT_DIR}/geo-retrieval-presence.json`;

type ArmResponse = { urls: string[] } | { error: string };

async function callTavily(query: string, key: string): Promise<ArmResponse> {
  try {
    const res = await fetch(TAVILY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({ query, search_depth: "basic", max_results: RETRIEVAL_TOP_N, include_answer: false }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) return { error: `HTTP ${res.status} ${res.statusText}` };
    const body = (await res.json()) as unknown;
    const urls = urlsFromTavily(body);
    if (urls.length === 0) return { error: "no parsable results[]" };
    return { urls };
  } catch (e) {
    return { error: e instanceof Error ? e.message : String(e) };
  }
}

async function callExa(query: string, key: string): Promise<ArmResponse> {
  try {
    const res = await fetch(EXA_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": key },
      body: JSON.stringify({ query: query.slice(0, 400), numResults: RETRIEVAL_TOP_N, type: "auto" }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) return { error: `HTTP ${res.status} ${res.statusText}` };
    const body = (await res.json()) as unknown;
    const urls = urlsFromExa(body);
    if (urls.length === 0) return { error: "no parsable results[]" };
    return { urls };
  } catch (e) {
    return { error: e instanceof Error ? e.message : String(e) };
  }
}

async function askArm(arm: RetrievalArm, query: string, key: string): Promise<QueryArmVerdict> {
  let lastError = "";
  for (let attempt = 0; attempt <= RETRIES; attempt++) {
    const r = arm === "tavily" ? await callTavily(query, key) : await callExa(query, key);
    if ("urls" in r) return judgeResults(arm, r.urls);
    lastError = r.error;
    if (!isQuotaClassError(r.error)) break;
    const hint = parseRetryAfterMs(r.error) ?? 20_000;
    if (attempt < RETRIES) {
      console.log(`  [${arm}] quota-class failure (${r.error}) — retry ${attempt + 1}/${RETRIES} in ${hint}ms`);
      await sleep(hint);
    }
  }
  return armError(arm, lastError);
}

function pct(n: number): string {
  return `${(n * 100).toFixed(0)}%`;
}

async function main(): Promise<number> {
  const tavilyKey = process.env.TAVILY_API_KEY ?? "";
  const exaKey = process.env.EXA_API_KEY ?? "";
  if (!tavilyKey && !exaKey) {
    console.error("GEO RETRIEVAL MISCONFIG: neither TAVILY_API_KEY nor EXA_API_KEY is set.");
    return 2;
  }
  const arms: Array<{ arm: RetrievalArm; key: string; label: string }> = [];
  if (tavilyKey) arms.push({ arm: "tavily", key: tavilyKey, label: "tavily" });
  if (exaKey) arms.push({ arm: "exa", key: exaKey, label: "exa" });
  if (!tavilyKey) console.warn("⚠ TAVILY_API_KEY absent — the tavily arm reports a configuration failure (honest, not fatal)");
  if (!exaKey) console.warn("⚠ EXA_API_KEY absent — the exa arm reports a configuration failure (honest, not fatal)");

  const startedAt = new Date().toISOString();
  const pairs: QueryVerdictPair[] = [];
  const lines: string[] = [];
  let n = 0;
  for (const { lang, q } of GEO_SAMPLE_QUERIES) {
    n += 1;
    const pair: QueryVerdictPair = {};
    const cells: string[] = [];
    for (const { arm, key } of arms) {
      if (n > 1 || arm !== arms[0].arm) await sleep(PACE_MS);
      const v = await askArm(arm, q, key);
      pair[arm] = v;
      if (!v.ok) {
        cells.push(`${arm}=FAIL(${v.error})`);
        console.log(`  ${arm}: FAILED — ${v.error}`);
      } else if (v.alkemosRank !== null) {
        cells.push(`${arm}=#${v.alkemosRank}`);
        console.log(`  ${arm}: PRESENT at rank ${v.alkemosRank} of ${v.resultsCount} — ${v.alkemosUrl}`);
      } else {
        cells.push(`${arm}=absent(${v.resultsCount})`);
      }
    }
    pairs.push(pair);
    const row = `[${n}/${GEO_SAMPLE_QUERIES.length}] (${lang}) ${q} · ${cells.join(" · ")}`;
    lines.push(row);
    console.log(row);
  }

  const summary = summarizePresence(pairs);
  const t = summary.perArm.tavily;
  const e = summary.perArm.exa;
  const verdict = summary.complete ? "COMPLETE" : "INCOMPLETE";
  const headline = `GEO RETRIEVAL PRESENCE ${verdict}: ${summary.presentAny}/${summary.queries} queries show alkemos.com in a top-${RETRIEVAL_TOP_N} result on ≥1 arm (${pct(summary.queries ? summary.presentAny / summary.queries : 0)}) · both arms ${summary.presentBoth} · tavily ${t.present}/${t.answered} answered (${pct(t.rate)}, failed ${t.failed}) · exa ${e.present}/${e.answered} answered (${pct(e.rate)}, failed ${e.failed})`;
  console.log(`\n${headline}`);
  if (summary.ranks.length > 0) {
    const best = summary.ranks[0];
    const median = summary.ranks[Math.floor(summary.ranks.length / 2)];
    console.log(`Ranks of every alkemos hit — best #${best} · median #${median} · hits ${summary.ranks.length}`);
  }

  const artifact = {
    tool: "geo-retrieval-presence-probe",
    planRef: "docs/SEO-GEO-MASTER-PLAN.md §8.5 L8",
    startedAt,
    finishedAt: new Date().toISOString(),
    topN: RETRIEVAL_TOP_N,
    complete: summary.complete,
    summary,
    queries: GEO_SAMPLE_QUERIES.map((sq, i) => ({ ...sq, ...pairs[i] })),
  };
  try {
    mkdirSync(OUT_DIR, { recursive: true });
    writeFileSync(OUT_FILE, JSON.stringify(artifact, null, 2));
    console.log(`Artifact written: ${OUT_FILE}`);
  } catch (err) {
    console.warn(`Artifact write failed (non-fatal): ${err instanceof Error ? err.message : err}`);
  }

  if (process.env.GITHUB_STEP_SUMMARY) {
    writeFileSync(process.env.GITHUB_STEP_SUMMARY, `## ${headline}\n\n| # | lang | query | tavily | exa |\n|---|---|---|---|---|\n${lines.map((l, i) => {
      const sq = GEO_SAMPLE_QUERIES[i];
      const tv = pairs[i].tavily;
      const ev = pairs[i].exa;
      const cell = (v?: QueryArmVerdict) => (!v ? "n/a" : !v.ok ? `FAIL: ${v.error}` : v.alkemosRank !== null ? `**#${v.alkemosRank}**` : `absent (${v.resultsCount})`);
      return `| ${i + 1} | ${sq.lang} | ${sq.q.replaceAll("|", "\\|")} | ${cell(tv)} | ${cell(ev)} |`;
    }).join("\n")}\n\n(Record into docs/SEO-GEO-MASTER-PLAN.md §8.5 L8 ONLY when the verdict reads COMPLETE.)\n`);
  }
  return summary.complete ? 0 : 3;
}

main().then(
  (code) => {
    process.exit(code);
  },
  (e) => {
    console.error(e);
    process.exit(2);
  },
);
