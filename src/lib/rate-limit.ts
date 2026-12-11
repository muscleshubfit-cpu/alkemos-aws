/**
 * Cross-instance rate limiting (H3, performance/security audit 2026-09-05).
 *
 * The old in-memory Maps reset on every serverless cold start and are
 * per-instance — on Vercel, abuse slips through whenever a new lambda
 * handles the request. This module is a drop-in upgrade:
 *
 *   • If UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN are set →
 *     fixed-window counters live in Upstash Redis (free tier is
 *     plenty for lead/email/register volume) — shared across ALL
 *     instances, survives cold starts. Zero npm dependencies: plain
 *     fetch against the REST API.
 *   • Otherwise → falls back to the previous in-memory behavior
 *     (dev/demo mode). No env vars = no behavior change.
 *
 * Usage:
 *   const rl = await rateLimit(`lead:${ip}`, 5, 10 * 60 * 1000);
 *   if (!rl.allowed) return 429;
 */

export type RateLimitResult = {
  allowed: boolean;
  /** Requests remaining in the current window (>= 0). */
  remaining: number;
  /** Epoch ms when the window resets. */
  resetAt: number;
};

/**
 * SECURITY (audit H3, 2026-09-07; corrected 2026-12-12 by the Phase-576
 * corrective review's live re-verification): derive the client IP for
 * rate-limit keys.
 *
 * The production topology is client → Cloudflare → Caddy → PM2 (single
 * fork, ecosystem.config.js). Cloudflare sets `CF-Connecting-IP` to the
 * REAL visitor IP (overwriting anything the client sent) and forwards
 * `X-Forwarded-For: <visitor>`; Caddy then APPENDS its own peer — a
 * Cloudflare edge IP — as the LAST XFF entry. Deriving identity from
 * XFF-LAST therefore keyed buckets on the CF edge IP, which rotates per
 * connection → buckets diluted → **no rate limit on any route ever
 * fired in production** (measured live 2026-12-12: 65 concurrent
 * /api/mcp pings at a 60/min cap and 25 rapid /api/ai/feedback posts at
 * a 20/min cap → zero 429s, while the body/batch caps on the same
 * deployment demonstrably fired).
 *
 * Fix: prefer CF-Connecting-IP — the one identity that is stable per
 * visitor on this path and cannot be spoofed THROUGH Cloudflare. The
 * XFF-LAST law below stays as the fallback for chains without the
 * Cloudflare hop (local dev, tests, other proxies — same semantics as
 * audit H3: the last entry is the closest trusted proxy). Residual,
 * documented in docs/archive/CLOUDFLARE-AGENT-READINESS-CORRECTIVE-
 * 2026-12-11.md: an attacker bypassing Cloudflare to hit the origin
 * directly could forge CF-Connecting-IP — strictly better than the
 * fully-ineffective state this replaces; true origin IP allowlisting
 * is an owner/infra decision.
 */
export function clientIp(request: { headers: { get(name: string): string | null } }): string {
  const cip = request.headers.get("cf-connecting-ip")?.trim();
  if (cip) return cip;
  const xff = request.headers.get("x-forwarded-for") || "";
  const last = xff.split(",").pop()?.trim();
  if (last) return last;
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

type MemoryEntry = { count: number; resetAt: number };

const memory = new Map<string, MemoryEntry>();

const upstashUrl = () =>
  process.env.UPSTASH_REDIS_REST_URL || "";
const upstashToken = () =>
  process.env.UPSTASH_REDIS_REST_TOKEN || "";

function isUpstashConfigured(): boolean {
  return Boolean(upstashUrl() && upstashToken());
}

function memoryLimit(
  key: string,
  max: number,
  windowMs: number,
): RateLimitResult {
  const now = Date.now();
  const entry = memory.get(key);
  if (!entry || now > entry.resetAt) {
    const resetAt = now + windowMs;
    memory.set(key, { count: 1, resetAt });
    return { allowed: true, remaining: Math.max(0, max - 1), resetAt };
  }
  entry.count += 1;
  return {
    allowed: entry.count <= max,
    remaining: Math.max(0, max - entry.count),
    resetAt: entry.resetAt,
  };
}

async function upstashCommand(
  commands: (string | number)[][],
): Promise<unknown[] | null> {
  const url = upstashUrl().replace(/\/+$/, "");
  // Endpoint routing (verified live 2026-09-05 on flowing-sunbeam-103898):
  // the ROOT path accepts a SINGLE command array (["PING"]) but REJECTS
  // a nested/pipeline array with 400 "unsupported arg type: json.Delim".
  // Pipelined commands must go to the dedicated /pipeline path.
  // (Forgetting this made the whole feature silently fall back to the
  // in-memory Map even with env vars set — caught by live verification.)
  const endpoint = commands.length === 1 ? url : `${url}/pipeline`;
  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        authorization: `Bearer ${upstashToken()}`,
        "content-type": "application/json",
      },
      body: JSON.stringify(commands),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as unknown;
    // Single command → { result }, pipeline → [{ result }, …]
    if (Array.isArray(data)) {
      return (data as { result: unknown }[]).map((d) => d.result);
    }
    return [(data as { result: unknown }).result];
  } catch {
    return null; // network error → caller falls back to memory
  }
}

/**
 * Fixed-window rate limit. `key` should include the bucket + identity
 * (e.g. `sendemail:ip:1.2.3.4`). Upstash keys get a `rl:` prefix and a
 * TTL so the ledger cleans itself.
 */
export async function rateLimit(
  key: string,
  max: number,
  windowMs: number,
): Promise<RateLimitResult> {
  const now = Date.now();
  const ttlSeconds = Math.ceil(windowMs / 1000);

  if (isUpstashConfigured()) {
    const redisKey = `rl:${key}:${Math.floor(now / windowMs)}`;
    // INCR the window counter; EXPIRE (NX) only arms the TTL on first hit.
    const results = await upstashCommand([
      ["INCR", redisKey],
      ["EXPIRE", redisKey, String(ttlSeconds + 5), "NX"],
    ]);
    const count = typeof results?.[0] === "number" ? results[0] : null;
    if (count !== null) {
      const windowIndex = Math.floor(now / windowMs);
      return {
        allowed: count <= max,
        remaining: Math.max(0, max - count),
        resetAt: (windowIndex + 1) * windowMs,
      };
    }
    // Upstash unreachable → degrade to memory (still better than open).
  }

  return memoryLimit(key, max, windowMs);
}
