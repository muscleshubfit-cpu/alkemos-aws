/**
 * GEO RETRIEVAL PRESENCE (plan §8.5 lever L8) — the pure decision unit.
 *
 * WHY: the monthly answer-visibility probe (§8.4) asks a FREE LLM with NO
 * browsing whether it mentions Alkemos — a proxy for an answer engine's
 * MEMORY. Retrieval presence measures the other half: does alkemos.com
 * appear in the TOP results a retrieval layer returns for the SAME fixed
 * 36 queries? An answer engine can only cite a page that its retrieval
 * arm surfaces, so this is the «حضور» (presence) indicator GEO-90 pairs
 * with the «ذكر» (mention) indicator.
 *
 * ARMS (both FREE, keys already in the repo's Actions secrets — search
 * ONLY, never generation, the AGENTS §8 search-arm law):
 *   • Tavily search API  — free Researcher plan
 *   • Exa search API     — free $10/month recurring credit
 *
 * Zero imports — no DB, no network, never a publish gate. The networked
 * runner is `scripts/geo/retrieval-presence-probe.mts`.
 */

import { GEO_PRESENCE_HOST } from "./geo-sample-queries";

export type RetrievalArm = "tavily" | "exa";

/** Results inspected per query per arm — the plan's «أفضل 10 نتائج». */
export const RETRIEVAL_TOP_N = 10;

export type SearchResultRow = { url: string; rank: number };

export type QueryArmVerdict = {
  arm: RetrievalArm;
  /** True when the arm ANSWERED the query (HTTP ok + a parsed result list). */
  ok: boolean;
  /** Results inspected (≤ RETRIEVAL_TOP_N). */
  resultsCount: number;
  /** 1-based rank of the first alkemos.com hit inside the top-N; null = absent. */
  alkemosRank: number | null;
  /** The first alkemos.com URL found, if any. */
  alkemosUrl: string | null;
  /** Every alkemos.com URL inside the top-N (a page can appear more than once). */
  alkemosUrls: string[];
  error?: string;
};

/** True when `raw` is an alkemos.com URL (apex or www, http or https).
 *  Other subdomains and look-alike hosts (alkemos.com.evil.tld,
 *  notalkemos.com) are rejected. */
export function isAlkemosUrl(raw: string): boolean {
  if (typeof raw !== "string" || raw.length === 0) return false;
  let host: string;
  try {
    const u = new URL(raw);
    if (u.protocol !== "http:" && u.protocol !== "https:") return false;
    host = u.hostname.toLowerCase();
  } catch {
    return false;
  }
  const bare = host.replace(/\.$/, "");
  return bare === GEO_PRESENCE_HOST || bare === `www.${GEO_PRESENCE_HOST}`;
}

/** Normalize a search arm's result list into ranked rows (1-based, in the
 *  arm's own order). Non-string / unparsable entries are skipped WITHOUT
 *  consuming a rank — rank is the position among valid URLs. */
export function toRankedRows(urls: ReadonlyArray<unknown>): SearchResultRow[] {
  const rows: SearchResultRow[] = [];
  for (const u of urls) {
    if (typeof u !== "string") continue;
    try {
      new URL(u);
    } catch {
      continue;
    }
    rows.push({ url: u, rank: rows.length + 1 });
  }
  return rows;
}

/** Judge one query's result list for one arm. An answered query with zero
 *  alkemos hits is ok:true with alkemosRank:null (an honest absence). */
export function judgeResults(
  arm: RetrievalArm,
  urls: ReadonlyArray<unknown>,
  topN: number = RETRIEVAL_TOP_N,
): QueryArmVerdict {
  const ranked = toRankedRows(urls).slice(0, Math.max(0, topN));
  const hits = ranked.filter((r) => isAlkemosUrl(r.url));
  return {
    arm,
    ok: true,
    resultsCount: ranked.length,
    alkemosRank: hits.length > 0 ? hits[0].rank : null,
    alkemosUrl: hits.length > 0 ? hits[0].url : null,
    alkemosUrls: hits.map((h) => h.url),
  };
}

/** A failed arm verdict (HTTP error / unparsable body / no key). */
export function armError(arm: RetrievalArm, error: string): QueryArmVerdict {
  return { arm, ok: false, resultsCount: 0, alkemosRank: null, alkemosUrl: null, alkemosUrls: [], error };
}

/** One query's verdicts, keyed by arm (an arm may be absent when its key
 *  is not configured — counted as a failure for completeness). */
export type QueryVerdictPair = Partial<Record<RetrievalArm, QueryArmVerdict>>;

export type PresenceSummary = {
  queries: number;
  /** Per arm: answered / failed / queries with ≥1 alkemos hit / hit rate. */
  perArm: Record<RetrievalArm, { answered: number; failed: number; present: number; rate: number }>;
  /** Queries present on AT LEAST one arm. */
  presentAny: number;
  /** Queries present on BOTH arms. */
  presentBoth: number;
  /** True when every query × arm answered — the only state that may be
   *  recorded as a reading (the §8.5 «لا تُسجل قراءة إلا مكتملة» law). */
  complete: boolean;
  /** 1-based rank list of every alkemos hit, ascending. */
  ranks: number[];
};

export function summarizePresence(pairs: ReadonlyArray<QueryVerdictPair>): PresenceSummary {
  const perArm = {
    tavily: { answered: 0, failed: 0, present: 0, rate: 0 },
    exa: { answered: 0, failed: 0, present: 0, rate: 0 },
  };
  const ranks: number[] = [];
  let presentAny = 0;
  let presentBoth = 0;
  const arms: RetrievalArm[] = ["tavily", "exa"];
  for (const pair of pairs) {
    let any = false;
    let both = true;
    for (const arm of arms) {
      const v = pair[arm];
      if (v && v.ok) {
        perArm[arm].answered += 1;
        if (v.alkemosRank !== null) {
          perArm[arm].present += 1;
          ranks.push(v.alkemosRank);
          any = true;
        } else {
          both = false;
        }
      } else {
        perArm[arm].failed += 1;
        both = false;
      }
    }
    if (any) presentAny += 1;
    if (both) presentBoth += 1;
  }
  const rate = (arm: RetrievalArm) => (perArm[arm].answered > 0 ? perArm[arm].present / perArm[arm].answered : 0);
  const totalFailed = perArm.tavily.failed + perArm.exa.failed;
  return {
    queries: pairs.length,
    perArm: {
      tavily: { ...perArm.tavily, rate: rate("tavily") },
      exa: { ...perArm.exa, rate: rate("exa") },
    },
    presentAny,
    presentBoth,
    complete: pairs.length > 0 && totalFailed === 0,
    ranks: ranks.sort((x, y) => x - y),
  };
}

/** Parse the Tavily /search response body (`results[].url`). */
export function urlsFromTavily(body: unknown): string[] {
  const results = (body as { results?: unknown } | null)?.results;
  if (!Array.isArray(results)) return [];
  return results.map((r) => (r as { url?: unknown } | null)?.url).filter((u): u is string => typeof u === "string");
}

/** Parse the Exa /search response body (`results[].url`). */
export function urlsFromExa(body: unknown): string[] {
  const results = (body as { results?: unknown } | null)?.results;
  if (!Array.isArray(results)) return [];
  return results.map((r) => (r as { url?: unknown } | null)?.url).filter((u): u is string => typeof u === "string");
}
