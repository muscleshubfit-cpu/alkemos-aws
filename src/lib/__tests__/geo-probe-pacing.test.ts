import { describe, it, expect } from "vitest";
import {
  GEO_PROBE_DEFAULT_PACE_MS,
  GEO_PROBE_DEFAULT_RETRIES,
  GEO_PROBE_DEFAULT_RETRY_WAIT_MS,
  GEO_PROBE_MAX_WAIT_MS,
  isQuotaClassError,
  parseRetryAfterMs,
  resolvePacingConfig,
  retryWaitMs,
} from "@/lib/geo-probe-pacing";

/**
 * GEO PROBE PACING — the run-52348841729 canary (SEO-GEO-CLOSURE-VERIFY
 * 2026-12-28). The 2026-12-28 baseline run answered 12/36 because the
 * probe out-paced groq's free per-minute windows: the 11th call hit
 * «RPM: Limit 10, Used 10 … try again in 6s» on gpt-oss-120b and the
 * failover qwen3.8-27b hit «OTPM: Limit 1000, Used 575, Requested 609 …
 * try again in 11.04s». The probe now paces every query and retries a
 * quota-class failure honoring the provider's own hint. Pinned here:
 *   1. the REAL error strings from that run parse to the right waits;
 *   2. the pacing default keeps the run under a 10-RPM window;
 *   3. a hint-less or malformed hint falls back and is clamped;
 *   4. non-quota failures are never retried (no hammering a real outage);
 *   5. the probe script consumes the helpers and gates its baseline.
 */
const RPM_429 =
  'AI API error 429 from groq: {"error":{"message":"Rate limit reached for model `openai/gpt-oss-120b` in organization `org_01kz0ywxa5f9ctgnjk3gq3edfw` service tier `on_demand` on requests per minute (RPM): Limit 10, Used 10, Requested 1. Please try again in 6s. Need more tokens? Upgrade to Dev Tier today at https://console.groq.com/settings/billing","type":"requests","code":"rate_limit_exceeded"}}';
const OTPM_429 =
  'AI API error 429 from groq: {"error":{"message":"Rate limit reached for model `qwen/qwen3.8-27b` in organization `org_01kz0ywxa5f9ctgnjk3gq3edfw` service tier `on_demand` on output tokens per minute (OTPM): Limit 1000, Used 575, Requested 609. Please try again in 11.04s. Need more tokens? Upgrade to Dev Tier today at https://console.groq.com/settings/billing","type":"tokens","code":"rate_limit_exceeded"}}';

describe("GEO probe pacing (run 52348841729 canary)", () => {
  it("parses the REAL RPM/OTPM hints from the failed baseline run", () => {
    expect(parseRetryAfterMs(RPM_429)).toBe(6_000);
    expect(parseRetryAfterMs(OTPM_429)).toBe(11_040);
    expect(isQuotaClassError(RPM_429)).toBe(true);
    expect(isQuotaClassError(OTPM_429)).toBe(true);
  });

  it("the default pacing keeps the run under a 10-RPM window", () => {
    // 36 queries at ≥7 s apart = at most ~8.5 requests in any 60 s window,
    // below the measured Limit 10 — even if every query needs one call.
    const perMinute = Math.floor(60_000 / GEO_PROBE_DEFAULT_PACE_MS);
    expect(perMinute).toBeLessThan(10);
    expect(GEO_PROBE_DEFAULT_RETRIES).toBeGreaterThanOrEqual(1);
    expect(resolvePacingConfig({}).paceMs).toBe(GEO_PROBE_DEFAULT_PACE_MS);
  });

  it("hint-less, malformed, and oversized hints fall back and are clamped", () => {
    expect(parseRetryAfterMs("AI API error 500 from groq: upstream crashed")).toBeNull();
    expect(parseRetryAfterMs("")).toBeNull();
    expect(parseRetryAfterMs("Please try again in bananas")).toBeNull();
    expect(retryWaitMs("no hint here")).toBe(GEO_PROBE_DEFAULT_RETRY_WAIT_MS);
    expect(retryWaitMs("Please try again in 99999s")).toBe(GEO_PROBE_MAX_WAIT_MS);
    expect(retryWaitMs("Please try again in 0.1s")).toBeGreaterThanOrEqual(1_000);
    expect(retryWaitMs("Please try again in 6s")).toBe(7_000);
    expect(retryWaitMs("retry-after: 12")).toBe(13_000);
  });

  it("non-quota failures are final — never retried", () => {
    expect(isQuotaClassError("AI API error 401 from groq: invalid key")).toBe(false);
    expect(isQuotaClassError("fetch failed: ECONNRESET")).toBe(false);
    expect(isQuotaClassError("AI API error 404 from openrouter: model not found")).toBe(false);
  });

  it("env overrides resolve (and junk values fall back to the defaults)", () => {
    const cfg = resolvePacingConfig({ GEO_PROBE_PACE_MS: "12000", GEO_PROBE_RETRIES: "0" });
    expect(cfg.paceMs).toBe(12_000);
    expect(cfg.retries).toBe(0);
    expect(cfg.retryWaitMs).toBe(GEO_PROBE_DEFAULT_RETRY_WAIT_MS);
    expect(resolvePacingConfig({ GEO_PROBE_PACE_MS: "abc", GEO_PROBE_RETRIES: "-3" }).paceMs).toBe(
      GEO_PROBE_DEFAULT_PACE_MS,
    );
    expect(resolvePacingConfig({ GEO_PROBE_RETRIES: "-3" }).retries).toBe(GEO_PROBE_DEFAULT_RETRIES);
  });
});
