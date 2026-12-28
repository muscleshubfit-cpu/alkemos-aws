/**
 * blog-daily-quota.test.ts — Phase 171 double-publish race closure laws
 * (blog-audit proposal ج, owner order «نفذ المقترحات كلها»), re-anchored
 * to the BIWEEKLY CADENCE engine (owner order 2026-12-28).
 *
 * Pure cores under test (no DB, no network — the codebase's testing law):
 *   • The publish-layer coach-exemption marker (bundleMarksCoachRequest —
 *     the P5 daily/cadence guards' input) — unchanged law.
 *   • The DAILY guard's Cairo-day attribution window (cairoDayNumber —
 *     «جميع المواعيد بتوقيت Africa/Cairo»): two automated rows created
 *     inside one Cairo day collide; rows on adjacent Cairo days never
 *     do, even when they share a UTC day.
 *
 * The retired expectedSlotsThrough/computeTopUp helpers live in git
 * history; their race law survives verbatim inside computeCadenceTopUp
 * (pinned in blog-biweekly-cadence.test.ts §3).
 */
import { describe, it, expect } from "vitest";
import { bundleMarksCoachRequest, cairoDayNumber } from "@/lib/blog-queue";

describe("cairoDayNumber — the daily guard's Cairo-day window", () => {
  it("two runs inside one Cairo day collide (the daily quota's unit)", () => {
    // 05:00 UTC (the AR slot) and 17:00 UTC (the EN slot) on the same
    // UTC day are 07:00 and 19:00 Cairo — SAME Cairo day.
    expect(cairoDayNumber(new Date("2026-01-05T05:00:00Z"))).toBe(
      cairoDayNumber(new Date("2026-01-05T17:00:00Z")),
    );
  });

  it("a run at 22:01 UTC belongs to the NEXT Cairo day (22:00 UTC = Cairo midnight, winter)", () => {
    expect(cairoDayNumber(new Date("2026-01-05T21:59:00Z"))).toBe(
      cairoDayNumber(new Date("2026-01-05T10:00:00Z")),
    );
    expect(cairoDayNumber(new Date("2026-01-05T22:01:00Z"))).toBe(
      cairoDayNumber(new Date("2026-01-06T10:00:00Z")),
    );
  });

  it("summer DST: Cairo midnight moves to 21:00 UTC (UTC+3)", () => {
    expect(cairoDayNumber(new Date("2026-07-05T20:59:00Z"))).toBe(
      cairoDayNumber(new Date("2026-07-05T10:00:00Z")),
    );
    expect(cairoDayNumber(new Date("2026-07-05T21:01:00Z"))).toBe(
      cairoDayNumber(new Date("2026-07-06T10:00:00Z")),
    );
  });
});

describe("bundleMarksCoachRequest — P5 quota exemption marker", () => {
  it("recognizes a stamped coach bundle", () => {
    expect(bundleMarksCoachRequest(JSON.stringify({ research0: {}, coachRequested: true }))).toBe(true);
  });

  it("plain automated bundles are NOT coach-marked", () => {
    expect(bundleMarksCoachRequest(JSON.stringify({ research0: { topics: ["x"] } }))).toBe(false);
    expect(bundleMarksCoachRequest(JSON.stringify({ research0: {}, sharedBrief: { pairId: "p" } }))).toBe(false);
  });

  it("defensive: null / garbage / raw-string bundles never count as coach", () => {
    expect(bundleMarksCoachRequest(null)).toBe(false);
    expect(bundleMarksCoachRequest("")).toBe(false);
    expect(bundleMarksCoachRequest("not-an-object")).toBe(false);
    expect(bundleMarksCoachRequest("42")).toBe(false);
  });

  it("falsy marker values are not the boolean true", () => {
    expect(bundleMarksCoachRequest(JSON.stringify({ coachRequested: "true" }))).toBe(false);
    expect(bundleMarksCoachRequest(JSON.stringify({ coachRequested: 1 }))).toBe(false);
  });
});
