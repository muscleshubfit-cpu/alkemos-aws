/**
 * src/lib/geo-probe-pacing.ts — pure helpers for the GEO answer-visibility
 * probe's rate-limit handling (SEO-GEO-CLOSURE-VERIFY 2026-12-28).
 *
 * WHY (run 52348841729, measured): the probe fired 36 queries back-to-back
 * (~1.2 s each on groq). The first 10 answered; then `openai/gpt-oss-120b`
 * returned 429 «Rate limit reached … requests per minute (RPM): Limit 10,
 * Used 10 … Please try again in 6s», the failover `qwen/qwen3.8-27b`
 * returned 429 «output tokens per minute (OTPM): Limit 1000, Used 575,
 * Requested 609 … try again in 11.04s», and the cooldown froze both — 24/36
 * queries failed with no answer. The free tier was never "down": the probe
 * simply out-ran its per-minute windows.
 *
 * THE FIX, two pure pieces (no engine change — the chain stays byte-identical):
 *   - pacing: a minimum interval between consecutive queries so the run
 *     stays under a 10-RPM window with margin (default 7 s ⇒ ~8.5 req/min);
 *   - bounded retry on a quota-class failure that honors the provider's
 *     own «try again in Xs» hint when present, else a default wait.
 *
 * Guarded by src/lib/__tests__/geo-probe-pacing.test.ts (consumed by scripts/geo/answer-visibility-probe.mts).
 */

/** Default pause between consecutive probe queries (ms). ≈8.5 req/min. */
export const GEO_PROBE_DEFAULT_PACE_MS = 7_000;

/** Default retries after a quota-class chain failure. */
export const GEO_PROBE_DEFAULT_RETRIES = 2;

/** Default wait before a retry when the provider gave no hint (ms). */
export const GEO_PROBE_DEFAULT_RETRY_WAIT_MS = 20_000;

/** Upper bound on any single wait so a malformed hint cannot stall the run. */
export const GEO_PROBE_MAX_WAIT_MS = 90_000;

function readIntEnv(env: Record<string, string | undefined>, name: string, fallback: number): number {
  const raw = env[name];
  if (!raw) return fallback;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : fallback;
}

/**
 * Extract the provider's «Please try again in 6s» / «in 11.04s» / «in
 * 1.2 minutes» hint from a quota error message. Returns null when the
 * message carries no hint (the caller falls back to the default wait).
 */
export function parseRetryAfterMs(message: string): number | null {
  if (!message) return null;
  let m = /try again in\s+([\d.]+)\s*s\b/i.exec(message);
  if (m) return Math.round(Number(m[1]) * 1000);
  m = /try again in\s+([\d.]+)\s*(?:ms)\b/i.exec(message);
  if (m) return Math.round(Number(m[1]));
  m = /try again in\s+([\d.]+)\s*min/i.exec(message);
  if (m) return Math.round(Number(m[1]) * 60_000);
  // Generic retry-after styles: "retry after 12s", "retry-after: 12"
  m = /retry[- ]after[^0-9]{0,10}([\d.]+)/i.exec(message);
  if (m) return Math.round(Number(m[1]) * 1000);
  return null;
}

/** Is this failure a quota/rate-limit class (retryable by waiting)? */
export function isQuotaClassError(message: string): boolean {
  if (!message) return false;
  return /\b429\b|rate.?limit|quota|too many requests|try again in/i.test(message);
}

/**
 * The wait before the next retry: the provider's hint + a 1 s cushion,
 * clamped to [default, max] when the hint is absent or out of range.
 */
export function retryWaitMs(
  message: string,
  fallbackMs: number = GEO_PROBE_DEFAULT_RETRY_WAIT_MS,
  maxMs: number = GEO_PROBE_MAX_WAIT_MS,
): number {
  const hinted = parseRetryAfterMs(message);
  const base = hinted === null ? fallbackMs : hinted + 1_000;
  return Math.max(1_000, Math.min(maxMs, base));
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export interface PacingConfig {
  paceMs: number;
  retries: number;
  retryWaitMs: number;
}

/** Resolve the run's pacing from env (all optional; defaults are safe). */
export function resolvePacingConfig(env: Record<string, string | undefined> = process.env): PacingConfig {
  return {
    paceMs: readIntEnv(env, "GEO_PROBE_PACE_MS", GEO_PROBE_DEFAULT_PACE_MS),
    retries: readIntEnv(env, "GEO_PROBE_RETRIES", GEO_PROBE_DEFAULT_RETRIES),
    retryWaitMs: readIntEnv(env, "GEO_PROBE_RETRY_WAIT_MS", GEO_PROBE_DEFAULT_RETRY_WAIT_MS),
  };
}
