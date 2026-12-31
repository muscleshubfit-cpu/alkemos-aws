import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { GEO_SAMPLE_QUERIES } from "@/lib/geo-sample-queries";
import {
  RETRIEVAL_TOP_N,
  armError,
  isAlkemosUrl,
  judgeResults,
  summarizePresence,
  toRankedRows,
  urlsFromExa,
  urlsFromTavily,
} from "@/lib/geo-retrieval-presence";

/**
 * GEO RETRIEVAL PRESENCE (plan §8.5 L8) — the pure laws of the
 * retrieval-presence arm, pinned (owner order 2026-12-31 «أداة حضور
 * الاسترجاع GEO… دون تكاليف»): the shared 36-query sample, the
 * host match, the top-N rank judgment, the completeness law, and the
 * structural pins (both probes read ONE query source; the workflow is
 * read-only and monthly).
 */

describe("the shared GEO sample — single source", () => {
  it("is the fixed 36-query set: 18 EN + 18 AR, no duplicates", () => {
    expect(GEO_SAMPLE_QUERIES).toHaveLength(36);
    expect(GEO_SAMPLE_QUERIES.filter((q) => q.lang === "en")).toHaveLength(18);
    expect(GEO_SAMPLE_QUERIES.filter((q) => q.lang === "ar")).toHaveLength(18);
    expect(new Set(GEO_SAMPLE_QUERIES.map((q) => q.q)).size).toBe(36);
    // Arabic queries carry no Latin letters (MSA-only measurement set).
    for (const q of GEO_SAMPLE_QUERIES.filter((x) => x.lang === "ar")) {
      expect(/[A-Za-z]/.test(q.q)).toBe(false);
    }
  });

  it("the answer-visibility probe reads the SAME module (no local copy)", () => {
    const probe = readFileSync(resolve(process.cwd(), "scripts/geo/answer-visibility-probe.mts"), "utf-8");
    expect(probe).toContain('from "../../src/lib/geo-sample-queries"');
    expect(probe).not.toContain('q: "how many calories should I eat to lose weight and build muscle" }');
  });

  it("the retrieval-presence probe reads the SAME module and judges top-10", () => {
    const probe = readFileSync(resolve(process.cwd(), "scripts/geo/retrieval-presence-probe.mts"), "utf-8");
    expect(probe).toContain('from "../../src/lib/geo-sample-queries"');
    expect(probe).toContain("RETRIEVAL_TOP_N");
    expect(RETRIEVAL_TOP_N).toBe(10);
  });
});

describe("isAlkemosUrl — the host law", () => {
  it("accepts apex and www over http/https, any path", () => {
    expect(isAlkemosUrl("https://alkemos.com/")).toBe(true);
    expect(isAlkemosUrl("https://www.alkemos.com/ar/tools/calorie-calculator?x=1")).toBe(true);
    expect(isAlkemosUrl("http://alkemos.com/blog/a")).toBe(true);
    expect(isAlkemosUrl("HTTPS://ALKEMOS.COM")).toBe(true);
  });

  it("rejects look-alikes, other subdomains, non-http schemes, and junk", () => {
    expect(isAlkemosUrl("https://alkemos.com.evil.tld/")).toBe(false);
    expect(isAlkemosUrl("https://notalkemos.com/")).toBe(false);
    expect(isAlkemosUrl("https://blog.alkemos.com/")).toBe(false);
    expect(isAlkemosUrl("ftp://alkemos.com/")).toBe(false);
    expect(isAlkemosUrl("javascript:alert(1)")).toBe(false);
    expect(isAlkemosUrl("")).toBe(false);
    expect(isAlkemosUrl("not a url")).toBe(false);
  });
});

describe("judgeResults — rank inside the top-N", () => {
  it("reports the 1-based rank of the first alkemos hit and every hit URL", () => {
    const v = judgeResults("tavily", [
      "https://example.com/a",
      "https://www.alkemos.com/tools/calorie-calculator",
      "https://other.example/",
      "https://alkemos.com/ar",
    ]);
    expect(v.ok).toBe(true);
    expect(v.resultsCount).toBe(4);
    expect(v.alkemosRank).toBe(2);
    expect(v.alkemosUrl).toBe("https://www.alkemos.com/tools/calorie-calculator");
    expect(v.alkemosUrls).toHaveLength(2);
  });

  it("an answered query with no hit is an honest absence (ok:true, rank null)", () => {
    const v = judgeResults("exa", ["https://a.example/", "https://b.example/"]);
    expect(v.ok).toBe(true);
    expect(v.alkemosRank).toBeNull();
    expect(v.alkemosUrls).toEqual([]);
  });

  it("a hit beyond the top-N does NOT count", () => {
    const urls = Array.from({ length: 12 }, (_, i) => (i === 10 ? "https://alkemos.com/" : `https://x${i}.example/`));
    expect(judgeResults("tavily", urls).alkemosRank).toBeNull();
    const urls2 = Array.from({ length: 12 }, (_, i) => (i === 9 ? "https://alkemos.com/" : `https://x${i}.example/`));
    expect(judgeResults("tavily", urls2).alkemosRank).toBe(10);
  });

  it("unparsable entries never consume a rank", () => {
    const rows = toRankedRows(["junk", "https://a.example/", 42, null, "https://alkemos.com/"]);
    expect(rows.map((r) => r.rank)).toEqual([1, 2]);
    expect(rows[1].url).toBe("https://alkemos.com/");
  });

  it("parsers read results[].url and fail soft on a foreign body", () => {
    expect(urlsFromTavily({ results: [{ url: "https://a.example/" }, { url: "https://b.example/" }] })).toHaveLength(2);
    expect(urlsFromExa({ results: [{ url: "https://a.example/" }] })).toHaveLength(1);
    expect(urlsFromTavily({ detail: "unauthorized" })).toEqual([]);
    expect(urlsFromExa(null)).toEqual([]);
  });
});

describe("summarizePresence — the completeness law", () => {
  const ok = (arm: "tavily" | "exa", rank: number | null) =>
    judgeResults(arm, rank === null ? ["https://a.example/"] : ["https://a.example/", "https://alkemos.com/"]);
  const present = (arm: "tavily" | "exa", rank: number) => ({ ...judgeResults(arm, []), alkemosRank: rank, alkemosUrl: "https://alkemos.com/", alkemosUrls: ["https://alkemos.com/"] });

  it("counts per-arm presence, any-arm presence and both-arm presence", () => {
    const s = summarizePresence([
      { tavily: present("tavily", 3), exa: present("exa", 7) },
      { tavily: present("tavily", 1), exa: ok("exa", null) },
      { tavily: ok("tavily", null), exa: ok("exa", null) },
    ]);
    expect(s.queries).toBe(3);
    expect(s.perArm.tavily).toMatchObject({ answered: 3, failed: 0, present: 2 });
    expect(s.perArm.exa).toMatchObject({ answered: 3, failed: 0, present: 1 });
    expect(s.presentAny).toBe(2);
    expect(s.presentBoth).toBe(1);
    expect(s.complete).toBe(true);
    expect(s.ranks).toEqual([1, 3, 7]);
  });

  it("any arm failure or a missing arm ⇒ INCOMPLETE (never a reading)", () => {
    expect(summarizePresence([{ tavily: ok("tavily", null), exa: armError("exa", "HTTP 401") }]).complete).toBe(false);
    expect(summarizePresence([{ tavily: ok("tavily", null) }]).complete).toBe(false);
    expect(summarizePresence([]).complete).toBe(false);
  });

  it("rate is present/answered on that arm; zero answered ⇒ 0", () => {
    const s = summarizePresence([{ tavily: armError("tavily", "x"), exa: ok("exa", null) }]);
    expect(s.perArm.tavily.rate).toBe(0);
    expect(s.perArm.exa.rate).toBe(0);
    const s2 = summarizePresence([{ tavily: present("tavily", 2), exa: ok("exa", null) }]);
    expect(s2.perArm.tavily.rate).toBe(1);
  });
});

describe("workflow — read-only monthly arm", () => {
  const yml = readFileSync(resolve(process.cwd(), ".github/workflows/geo-retrieval-presence.yml"), "utf-8");
  it("fires monthly on the 1st at 07:30 UTC (after the 07:00 mention probe) + manual dispatch", () => {
    expect(yml).toContain('cron: "30 7 1 * *"');
    expect(yml).toContain("workflow_dispatch:");
  });
  it("is read-only and never commits (identity law §10)", () => {
    expect(yml).toContain("permissions:");
    expect(yml).toContain("contents: read");
    expect(yml).not.toMatch(/git commit|git push/);
  });
  it("passes the two existing search-arm secrets only", () => {
    expect(yml).toContain("TAVILY_API_KEY: ${{ secrets.TAVILY_API_KEY }}");
    expect(yml).toContain("EXA_API_KEY: ${{ secrets.EXA_API_KEY }}");
    expect(yml).not.toContain("GROQ_API_KEY");
  });
  it("uploads the JSON evidence artifact", () => {
    expect(yml).toContain("geo-retrieval-presence.json");
  });
});
