import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

/**
 * NEXT.CONFIG REDIRECTS — the self-loop canary (SEO-GEO-CLOSURE-VERIFY
 * 2026-12-28, hotfix revert class).
 *
 * THE INCIDENT (live-measured on production after the 6e6ecd5 deploy):
 * two literal rules `{ source: "/TOOLS", destination: "/tools" }` + the
 * AR twin were shipped on the premise that Next matches redirect sources
 * case-SENSITIVELY. It does not — Next compiles every redirect source
 * with path-to-regexp's default `i` flag (the compiled module's
 * `flags()` returns "i" unless `sensitive` is passed, and Next never
 * passes it for redirects; `experimental.caseSensitiveRoutes` would
 * flip EVERY route, never a fix for two paths). So `/tools` matched the
 * `/TOOLS` source and redirected to itself: 301 → /tools → 301 → …
 * (curl stopped at 50 redirects; `/ar/tools` identical). The tools hub
 * was unreachable until the rules were reverted.
 *
 * THE LAW pinned here, from the single source (next.config.ts itself):
 *   1. NO SELF-LOOP — a redirect's source may never equal its
 *      destination case-insensitively (the exact incident shape).
 *   2. NO SHADOWING — a redirect destination may not case-insensitively
 *      equal ANOTHER redirect's source (a destination that is itself a
 *      redirect source, in any letter case, chains by accident).
 *   3. THE REVERT — no `/TOOLS` or `/ar/TOOLS` rule exists (P3-18's real
 *      fix is an owner decision: a case-sensitive edge redirect or the
 *      §7-protected proxy.ts — never a Next literal rule).
 */

const CONFIG = readFileSync(resolve(process.cwd(), "next.config.ts"), "utf-8");

function redirectsBlock(): string {
  const start = CONFIG.indexOf("async redirects()");
  const end = CONFIG.indexOf("async rewrites()");
  expect(start, "next.config.ts: redirects() block start").toBeGreaterThan(-1);
  expect(end, "next.config.ts: rewrites() block start").toBeGreaterThan(start);
  return CONFIG.slice(start, end);
}

/** Single-line literal entries `{ source: "…", destination: "…"[, statusCode: N] }`. */
function literalEntries(block: string): Array<{ source: string; destination: string; statusCode?: number }> {
  const out: Array<{ source: string; destination: string; statusCode?: number }> = [];
  const re = /\{\s*source:\s*"([^"]+)",\s*destination:\s*"([^"]+)"(?:,\s*statusCode:\s*(\d+))?\s*\}/g;
  for (const m of block.matchAll(re)) {
    out.push({ source: m[1], destination: m[2], statusCode: m[3] ? Number(m[3]) : undefined });
  }
  return out;
}

describe("next.config.ts redirects — the self-loop canary", () => {
  const entries = literalEntries(redirectsBlock());

  it("PARSes the redirects block (the canary reads real entries, not an empty match)", () => {
    expect(entries.length).toBeGreaterThanOrEqual(10);
  });

  it("LAW 1 — NO SELF-LOOP: no redirect source equals its destination case-insensitively", () => {
    const loops = entries.filter((e) => e.source.toLowerCase() === e.destination.toLowerCase());
    expect(
      loops.map((e) => `${e.source} → ${e.destination}`),
      "Next matches redirect sources case-INSENSITIVELY (path-to-regexp flag i) — such a rule is an infinite loop",
    ).toEqual([]);
  });

  it("LAW 2 — NO SHADOWING: no destination case-insensitively equals another entry's source", () => {
    const sourcesLower = new Set(entries.map((e) => e.source.toLowerCase()));
    const chains = entries.filter(
      (e) =>
        sourcesLower.has(e.destination.toLowerCase()) &&
        e.destination.toLowerCase() !== e.source.toLowerCase(),
    );
    expect(chains.map((e) => `${e.source} → ${e.destination} (also a source)`)).toEqual([]);
  });

  it("LAW 3 — THE REVERT: no /TOOLS or /ar/TOOLS literal rule (the measured loop class)", () => {
    const upper = entries.filter((e) => /[A-Z]/.test(e.source));
    expect(upper.map((e) => `${e.source} → ${e.destination}`)).toEqual([]);
    expect(entries.some((e) => e.source === "/TOOLS" || e.source === "/ar/TOOLS")).toBe(false);
  });

  it("EVERY literal redirect is a permanent 3xx (statusCode 301/302/307/308 or Next's default)", () => {
    for (const e of entries) {
      if (e.statusCode !== undefined) {
        expect([301, 302, 303, 307, 308], `${e.source} statusCode`).toContain(e.statusCode);
      }
    }
  });
});
