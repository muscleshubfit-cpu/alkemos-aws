/**
 * scripts/geo/answer-visibility-probe.mts
 *
 * AUDIT_REPORT.md §9-المرحلة 2, item 4 (2026-09-29) — GEO MEASUREMENT.
 * The audit measured that the plan's AI-Answers visibility KPI had NO
 * tracking at all (F14). This probe is the tool-based half of the
 * monthly measurement protocol:
 *
 *   • A FIXED, committed sample of real user questions (18 EN + 18 AR —
 *     the 36-QUERY GEO SET: the original 24 content-intent queries +
 *     the 12 tool/service-intent queries of GSC-A1-PHASE3 §7, added by
 *     the owner order 2026-12-28 — Cairo date per AGENTS §3.9; the
 *     earlier «2026-12-28/29» was a device-clock slip, corrected
 *     2026-12-28 in SEO-GEO-CLOSURE-VERIFY)
 *     covering the site's core intents (calories, protein, home
 *     workouts, sleep/recovery, supplements).
 *   • Each query is asked to the site's OWN free AI chain
 *     (callFreeAIFallbackChain — no new service, no cost, no key
 *     changes) as a PROXY for generative answer engines.
 *   • The answer text is scanned for alkemos.com / Alkemos mentions
 *     and for any cited URL.
 *   • Results print to the run log AND $GITHUB_STEP_SUMMARY (monthly
 *     numbers get recorded into docs/SEO-GEO-MASTER-PLAN.md §GEO-M).
 *
 * HONESTY NOTE (documented in the plan section): a free-model answer
 * is a PROXY, not ChatGPT/Perplexity ground truth. It measures
 * citability of the corpus from the perspective of A generative
 * engine with no browsing. The manual monthly protocol (5 minutes via
 * ChatGPT + Perplexity + Google AI Overviews) rides the same query
 * set and is the owner's half — see docs/SEO-GEO-MASTER-PLAN.md.
 *
 * PACING (SEO-GEO-CLOSURE-VERIFY 2026-12-28 — run 52348841729 measured
 * 24/36 chain failures: the run out-paced groq's free per-minute windows
 * — RPM 10 on gpt-oss-120b, OTPM 1000 on qwen3.8-27b): every query waits
 * GEO_PROBE_PACE_MS (default 7 s) after the previous one, and a quota-class
 * failure is retried up to GEO_PROBE_RETRIES times honoring the provider's
 * own «try again in Xs» hint (src/lib/geo-probe-pacing.ts — pure, tested).
 *
 * EXIT: 0 = probe ran AND every query answered (a complete reading) ·
 *       3 = INCOMPLETE — one or more queries got no answer (the run is
 *           NOT a baseline; the summary says so and the step reads red) ·
 *       2 = misconfig.
 * Never auto-commits results (identity law §10 — only owner-email
 * commits land on main).
 */
import { callFreeAIFallbackChain } from "../../src/lib/ai-provider";
import { GEO_SAMPLE_QUERIES } from "../../src/lib/geo-sample-queries";
import {
  isQuotaClassError,
  resolvePacingConfig,
  retryWaitMs,
  sleep,
} from "../../src/lib/geo-probe-pacing";

/** The fixed monthly sample — the SAME 36-query set the retrieval-presence
 *  probe (L8) asks the search arms, from the single source
 *  src/lib/geo-sample-queries.ts (never a local copy: a changed sample is
 *  a NEW baseline, never a comparable reading). */
const SAMPLE_QUERIES = GEO_SAMPLE_QUERIES;

const MENTION_RES = [
  /alkemos\.com/i,
  /\balkemos\b/i,
  /ألكيموس/,
];

const URL_RES = [/https?:\/\/[^\s)"']+[^\s)"'.]/g];

function extractUrls(text: string): string[] {
  const urls = new Set<string>();
  for (const m of text.matchAll(URL_RES)) {
    const u = m[0];
    if (/alkemos\.com/i.test(u)) urls.add(u);
  }
  return [...urls];
}

async function main(): Promise<number> {
  const openrouter = process.env.OPENROUTER_API || process.env.OPENROUTER_API_KEY;
  const groq = process.env.GROQ_API_KEY;
  const nvidia = process.env.NVIDIA_API_KEY;
  if (!openrouter && !groq && !nvidia) {
    console.error(
      "answer-visibility-probe: at least one AI key required (OPENROUTER_API / GROQ_API_KEY / NVIDIA_API_KEY)",
    );
    return 2;
  }

  const date = new Date().toISOString().slice(0, 10);
  const lines: string[] = [];
  let hits = 0;
  let answered = 0;
  let failures = 0;
  const perLang = { en: { asked: 0, hit: 0 }, ar: { asked: 0, hit: 0 } };

  lines.push(`## GEO answer-visibility probe — ${date}`);
  lines.push("");
  lines.push(
    `Proxy: the site's free AI chain (no browsing). ${SAMPLE_QUERIES.length} fixed sample queries (the GEO 36-query set: 18 EN + 18 AR).`,
  );
  lines.push("");
  lines.push("| # | Lang | Query | Mentioned? | Cited URL |");
  lines.push("|---|------|-------|------------|-----------|");

  const pacing = resolvePacingConfig();
  console.log(
    `pacing: ${pacing.paceMs}ms between queries · ${pacing.retries} quota retry(ies) · ` +
      `retry wait ${pacing.retryWaitMs}ms default (hint-honoring)`,
  );
  for (let i = 0; i < SAMPLE_QUERIES.length; i += 1) {
    const { lang, q } = SAMPLE_QUERIES[i];
    perLang[lang].asked += 1;
    // Pacing: stay under the free tier's per-minute windows (run 52348841729).
    if (i > 0 && pacing.paceMs > 0) await sleep(pacing.paceMs);
    let answer = "";
    let source = "chain-failure";
    let lastError = "";
    // Bounded retry on quota-class failures (RPM/OTPM/TPD windows); a
    // non-quota failure is final — never hammer a real outage.
    for (let attempt = 0; attempt <= pacing.retries; attempt += 1) {
      if (attempt > 0) {
        const wait = retryWaitMs(lastError, pacing.retryWaitMs);
        console.warn(`  retry ${attempt}/${pacing.retries} on "${q.slice(0, 40)}" after ${wait}ms (quota window)`);
        await sleep(wait);
      }
      try {
        const res = await callFreeAIFallbackChain(
          `${q}\n\n(Answer this search question as a helpful fitness assistant. You may cite sources you are confident exist.)`,
          {
            tag: `geo-probe:${lang}`,
            temperature: 0.4,
            maxTokens: 700,
            timeoutMs: 45_000,
            maxModels: 3,
          },
        );
        answer = res.text;
        source = `${res.provider}:${res.model}`;
        break;
      } catch (e) {
        lastError = e instanceof Error ? e.message : String(e);
        if (!isQuotaClassError(lastError) || attempt === pacing.retries) {
          failures += 1;
          console.warn(`  probe chain failure on "${q}": ${lastError}`);
          break;
        }
      }
    }
    if (!answer) {
      lines.push(`| ${i + 1} | ${lang} | ${q.slice(0, 40)} | ⚠ no answer | — |`);
      continue;
    }
    answered += 1;
    const mentioned = MENTION_RES.some((re) => re.test(answer));
    const urls = extractUrls(answer);
    if (mentioned || urls.length > 0) {
      hits += 1;
      perLang[lang].hit += 1;
    }
    lines.push(
      `| ${i + 1} | ${lang} | ${q.slice(0, 40)} | ${mentioned ? "✅ yes" : "—"} | ${urls.join(", ") || "—"} |`,
    );
    // per-query console detail (full answer excerpt for the run log)
    console.log(`\n[${i + 1}/${SAMPLE_QUERIES.length}] (${lang}) ${q}`);
    console.log(`  source=${source} · mentioned=${mentioned} · urls=${urls.join(",") || "none"}`);
  }

  const pct = answered > 0 ? Math.round((hits / answered) * 100) : 0;
  const complete = answered === SAMPLE_QUERIES.length && failures === 0;
  const verdict = complete
    ? `GEO BASELINE COMPLETE: ${answered}/${SAMPLE_QUERIES.length} answered`
    : `GEO BASELINE INCOMPLETE: ${answered}/${SAMPLE_QUERIES.length} answered (${failures} failure(s)) — NOT a baseline; rerun`;
  const summary = [
    "",
    `**Result: ${hits}/${answered} answered queries mentioned Alkemos (${pct}%)** · ${failures} chain failure(s) · EN ${perLang.en.hit}/${perLang.en.asked} · AR ${perLang.ar.hit}/${perLang.ar.asked}`,
    "",
    `**${verdict}**`,
    "",
    `Record this row into docs/SEO-GEO-MASTER-PLAN.md §GEO-M (monthly log) ONLY when the verdict above reads COMPLETE:`,
    "",
    `| ${date} | ${hits}/${answered} (${pct}%) | EN ${perLang.en.hit}/${perLang.en.asked} · AR ${perLang.ar.hit}/${perLang.ar.asked} | proxy=free-chain · answered=${answered}/${SAMPLE_QUERIES.length} · fails=${failures} |`,
  ].join("\n");
  lines.push(summary);

  console.log(`\n${summary}`);
  const fs = await import("node:fs");
  const summaryPath = process.env.GITHUB_STEP_SUMMARY;
  if (summaryPath) {
    fs.appendFileSync(summaryPath, lines.join("\n") + "\n", "utf-8");
    console.log(`(written to $GITHUB_STEP_SUMMARY)`);
  }
  return complete ? 0 : 3;
}

main()
  .then((code) => process.exit(code))
  .catch((e) => {
    console.error(`answer-visibility-probe fatal: ${e instanceof Error ? e.message : e}`);
    process.exit(2);
  });
