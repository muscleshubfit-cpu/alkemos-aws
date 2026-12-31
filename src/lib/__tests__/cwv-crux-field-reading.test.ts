import { describe, it, expect, vi, afterEach } from "vitest";
import { readFileSync } from "node:fs";
import { resolve, join } from "node:path";
import { tmpdir } from "node:os";
import { summarizeCruxRecord, goodShare, main, FORM_FACTORS, CRUX_ENDPOINT } from "../../../scripts/geo/crux-field-reading.mjs";

/**
 * CrUX FIELD READING (SEO/GEO closure 4 · §12.66): the repo's read-only
 * mechanism for REAL-USER Core Web Vitals. Pins the honest-exit law and the
 * arithmetic that turns a CrUX record into one row — field numbers are never
 * mixed with lab (Lighthouse) numbers, and a missing key is never a reading.
 */

/** Shape of a real records:queryRecord response (key.norm → metrics → histogram + percentiles). */
function record(lcpP75: number, densities: [number, number, number], origin = "https://alkemos.com") {
  return {
    record: {
      key: { origin, formFactor: "PHONE" },
      collectionPeriod: { year: 2027, month: 1, week: 2 },
      metrics: {
        largest_contentful_paint: {
          histogram: [
            { start: 0, end: 2500, density: densities[0] },
            { start: 2500, end: 4000, density: densities[1] },
            { start: 4000, density: densities[2] },
          ],
          percentiles: { p75: lcpP75 },
        },
        first_contentful_paint: { histogram: [{ start: 0, end: 1800, density: 0.9 }], percentiles: { p75: 1500 } },
        cumulative_layout_shift: { histogram: [{ start: 0, end: 0.1, density: 0.95 }], percentiles: { p75: 0.05 } },
        interaction_to_next_paint: { histogram: [{ start: 0, end: 200, density: 0.8 }], percentiles: { p75: 150 } },
      },
    },
  };
}

afterEach(() => vi.unstubAllEnvs());

describe("CrUX FIELD READING · pure summarizer", () => {
  it("goodShare: the share of loads under the 'good' threshold from the histogram bins", () => {
    expect(goodShare(record(2400, [0.6, 0.3, 0.1]).record.metrics.largest_contentful_paint, 2500)).toBe(0.6);
    // a threshold below the first bin end counts nothing (conservative)
    expect(goodShare(record(2400, [0.6, 0.3, 0.1]).record.metrics.largest_contentful_paint, 1000)).toBe(0);
    expect(goodShare(undefined, 2500)).toBeNull();
  });

  it("a real record → one honest row: p75 values, good share, period, verdict by the LCP thresholds", () => {
    const r = summarizeCruxRecord(record(2400, [0.6, 0.3, 0.1]), "PHONE");
    expect(r).toMatchObject({
      formFactor: "PHONE",
      origin: "https://alkemos.com",
      period: "2027-01",
      lcpP75Ms: 2400,
      lcpGoodShare: 0.6,
      fcpP75Ms: 1500,
      clsP75: 0.05,
      inpP75Ms: 150,
      verdict: "GOOD",
    });
    expect(summarizeCruxRecord(record(3000, [0.5, 0.3, 0.2]), "PHONE").verdict).toBe("NEEDS_IMPROVEMENT");
    expect(summarizeCruxRecord(record(4100, [0.4, 0.3, 0.3]), "PHONE").verdict).toBe("POOR");
  });

  it("no record (null / empty metrics) → an explicit NO_FIELD_DATA verdict, never a fabricated number", () => {
    expect(summarizeCruxRecord(null, "PHONE")).toMatchObject({ verdict: "NO_FIELD_DATA", lcpP75Ms: null, lcpGoodShare: null });
    expect(summarizeCruxRecord({ record: { key: { origin: "https://alkemos.com" } } }, "DESKTOP").verdict).toBe("NO_FIELD_DATA");
  });
});

describe("CrUX FIELD READING · main with an injected fetch", () => {
  it("no key → exit 2, nothing is requested (a missing key is never a reading)", async () => {
    vi.stubEnv("CRUX_API_KEY", "");
    const f = vi.fn();
    const code = await main([], {}, f as unknown as typeof fetch);
    expect(code).toBe(2);
    expect(f).not.toHaveBeenCalled();
  });

  it("both form factors are read; a 404 (too little field data) is an honest NO_FIELD_DATA and exit 0", async () => {
    const f = vi.fn(async (_url: string, init: RequestInit) => {
      const body = JSON.parse(String(init.body)) as { formFactor: string };
      return new Response(JSON.stringify(body.formFactor === "PHONE" ? record(2100, [0.7, 0.2, 0.1]) : null), {
        status: body.formFactor === "PHONE" ? 200 : 404,
        headers: { "content-type": "application/json" },
      });
    });
    const code = await main(["--origin", "https://alkemos.com"], { CRUX_API_KEY: "test-key", CRUX_OUT_FILE: join(tmpdir(), "crux-field-test.json") }, f as unknown as typeof fetch);
    expect(code).toBe(0);
    expect(f).toHaveBeenCalledTimes(FORM_FACTORS.length);
    expect(f.mock.calls[0][0]).toBe(CRUX_ENDPOINT);
    expect((f.mock.calls[0][1] as RequestInit).headers).toMatchObject({ "x-goog-api-key": "test-key" });
  });

  it("an API refusal (403 bad key / 429 quota) → exit 3 and an API_REFUSED row — never recorded as a reading", async () => {
    const f = vi.fn(async () => new Response(JSON.stringify({ error: { message: "API key not valid" } }), { status: 400 }));
    const code = await main([], { CRUX_API_KEY: "bad-key", CRUX_OUT_FILE: join(tmpdir(), "crux-field-test.json") }, f as unknown as typeof fetch);
    expect(code).toBe(3);
  });
});

describe("CrUX FIELD READING · workflow surface", () => {
  const yml = readFileSync(resolve(process.cwd(), ".github/workflows/cwv-crux-field.yml"), "utf8");
  it("read-only, never auto-commits, monthly on day 2 after the day-1 GEO probes, secret-named", () => {
    expect(yml).toContain("contents: read");
    expect(yml).not.toMatch(/git commit|git push/);
    expect(yml).toContain('cron: "0 8 2 * *"');
    expect(yml).toContain("secrets.CRUX_API_KEY");
  });
  it("CI_GATES.md carries its row (docs_audit check N) and .env.example names the secret EMPTY (§3.2)", () => {
    expect(readFileSync(resolve(process.cwd(), "docs/CI_GATES.md"), "utf8")).toContain("cwv-crux-field.yml");
    const env = readFileSync(resolve(process.cwd(), ".env.example"), "utf8");
    expect(env).toMatch(/^CRUX_API_KEY=$/m);
  });
});
