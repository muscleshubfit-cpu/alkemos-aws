import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  RECIPES_CADENCE_DAYS,
  recipeCadenceVerdict,
} from "@/lib/blog-pipeline-dispatch";

/**
 * RECIPES BIWEEKLY CADENCE — the «وصفة واحدة كل أسبوعين» canary (owner
 * order 2026-12-28 + clarification 2026-12-31 «قرار النشر المعتمد يشمل
 * المقالات والوصفات معًا»; was daily → weekly → biweekly): three layers
 * prevent an out-of-cadence publish — the STRUCTURAL unique partial index
 * (defense-in-depth), the ROUTE layer 14-Cairo-day cadence checks, and
 * the WORKFLOW concurrency group + the weekly Thursday heartbeat whose
 * 14-day cadence lives in the publish layer (RECIPES_CADENCE_DAYS = 14).
 */
const MIGRATION = readFileSync(
  resolve(process.cwd(), "supabase/migrations/20261110100000_0108_healthy_recipes_foundation.sql"),
  "utf-8",
);
const R0 = readFileSync(
  resolve(process.cwd(), "src/app/api/cron/recipes/r0-idea/route.ts"),
  "utf-8",
);
const R6 = readFileSync(
  resolve(process.cwd(), "src/app/api/cron/recipes/r6-publish/route.ts"),
  "utf-8",
);
const WORKFLOW = readFileSync(
  resolve(process.cwd(), ".github/workflows/recipe-post.yml"),
  "utf-8",
);
const QUEUE = readFileSync(resolve(process.cwd(), "src/lib/recipes-queue.ts"), "utf-8");
const DISPATCH = readFileSync(
  resolve(process.cwd(), "src/app/api/cron/dispatch-pipelines/route.ts"),
  "utf-8",
);

describe("layer 0 — the structural guard (unique partial index)", () => {
  it("recipes_one_per_day_uidx: ONE row per scheduled day in the live statuses", () => {
    expect(MIGRATION).toMatch(
      /recipes_one_per_day_uidx\s+on\s+public\.recipes\s*\(\s*scheduled_for\s*\)/i,
    );
    expect(MIGRATION).toMatch(
      /where\s+status\s+in\s*\(\s*'in_production'\s*,\s*'verified'\s*,\s*'published'\s*\)/i,
    );
  });
});

describe("the pure cadence decision — recipeCadenceVerdict (owner review 2026-12-31)", () => {
  const now = new Date("2027-01-12T00:20:00Z"); // Tuesday 00:20 UTC backstop fire

  it("UNREADABLE anchor (ok:false) → unverified — NEVER due (fail-closed, no publish)", () => {
    expect(recipeCadenceVerdict({ ok: false }, now)).toEqual({ verdict: "unverified" });
  });

  it("never published (ok:true, at:null) → due (the bootstrap case)", () => {
    expect(recipeCadenceVerdict({ ok: true, at: null }, now)).toEqual({ verdict: "due", daysSince: null });
  });

  it("a pair 13 Cairo days old → not_due; 14 Cairo days old → due (the 14-day law)", () => {
    const last = new Date("2026-12-28T17:03:52Z"); // the measured last pair (19:03 Cairo)
    // 23:00 Cairo on Jan 10 = 13 Cairo days since Dec 28 → not_due
    expect(recipeCadenceVerdict({ ok: true, at: last.toISOString() }, new Date("2027-01-10T21:00:00Z")).verdict).toBe("not_due");
    // 00:20 Cairo on Jan 11 (the backstop's first fire inside day 14) → due
    expect(recipeCadenceVerdict({ ok: true, at: last.toISOString() }, new Date("2027-01-10T22:20:00Z")).verdict).toBe("due");
  });

  it("the window is measured in CAIRO days (22:00Z in winter is the next Cairo day)", () => {
    const last = new Date("2027-01-10T12:00:00Z").toISOString(); // 14:00 Cairo Jan 10
    // 23:00Z Jan 23 = 01:00 Cairo Jan 24 → 14 Cairo days → due …
    expect(recipeCadenceVerdict({ ok: true, at: last }, new Date("2027-01-23T23:00:00Z")).verdict).toBe("due");
    // … while 21:00Z Jan 23 (23:00 Cairo Jan 23) is still 13 Cairo days → not_due
    expect(recipeCadenceVerdict({ ok: true, at: last }, new Date("2027-01-23T21:00:00Z")).verdict).toBe("not_due");
  });

  it("the default window is the single constant RECIPES_CADENCE_DAYS = 14", () => {
    expect(RECIPES_CADENCE_DAYS).toBe(14);
    const last = new Date("2026-12-28T17:03:52Z");
    expect(recipeCadenceVerdict({ ok: true, at: last.toISOString() }, new Date("2027-01-11T00:20:00Z")).verdict).toBe("due");
  });
});

describe("layer 1 — the route biweekly-cadence checks (R0 create-guard + R6 publish-guard)", () => {
  it("R0 skips idea generation when a pair published within the last 14 Cairo days", () => {
    expect(R0).toContain("lastPublishedPairPublishedAt");
    expect(R0).toContain("recipeCadenceVerdict(");
    expect(R0).toContain("cadence_not_due");
    expect(R0).not.toContain("weekly_cadence_not_due");
  });

  it("R0 FAILS CLOSED when the cadence anchor cannot be read (503 cadence_unverified, nothing created)", () => {
    expect(R0).toContain('reason: "cadence_unverified"');
    expect(R0).toContain("{ status: 503 }");
    // The retired «degrades open» pattern must never come back: the
    // guard decided only when `ok && at`, so an unreadable anchor fell
    // through to CREATE.
    expect(R0).not.toMatch(/cadenceAnchor\.ok\s*&&\s*cadenceAnchor\.at/);
    // The RESUME path stays AHEAD of the guard (an open cycle resumes).
    expect(R0.indexOf("findResumableRecipeRow()")).toBeLessThan(R0.indexOf("recipeCadenceVerdict("));
  });

  it("R6 skips publishing when a pair published within the last 14 Cairo days", () => {
    expect(R6).toContain("lastPublishedPairPublishedAt");
    expect(R6).toContain("recipeCadenceVerdict(");
    expect(R6).toContain("cadence_not_due");
    expect(R6).not.toContain("weekly_cadence_not_due");
    expect(R6).toContain("RECIPES_CADENCE_DAYS");
  });

  it("R6 FAILS CLOSED when the cadence anchor cannot be read (503 cadence_unverified, nothing published)", () => {
    expect(R6).toContain('reason: "cadence_unverified"');
    expect(R6).toContain("{ status: 503 }");
    expect(R6).not.toMatch(/cadenceAnchor\.ok\s*&&\s*cadenceAnchor\.at/);
    // The guard sits BEFORE the atomic publish RPC.
    expect(R6.indexOf("recipeCadenceVerdict(")).toBeLessThan(R6.indexOf('rpc("publish_recipe_pair"'));
  });

  it("the queue lib implements the cadence anchor (the shared source)", () => {
    expect(QUEUE).toContain("export async function lastPublishedPairPublishedAt");
  });

  it("R0 is idempotent on re-runs: the open row of the day RESUMES", () => {
    expect(R0).toContain("findResumableRecipeRow");
    expect(R0).toContain("resumed: true");
  });

  it("R6 is idempotent: an already-published queue row short-circuits ok", () => {
    expect(R6).toContain("idempotent: true");
  });
});

describe("layer 2 — the workflow schedule + concurrency group", () => {
  it("recipes-pipeline group with no cancellation (the blog law)", () => {
    expect(WORKFLOW).toContain("group: recipes-pipeline");
    expect(WORKFLOW).toContain("cancel-in-progress: false");
  });

  it("ONE weekly THURSDAY 06:30 UTC heartbeat (never daily) + manual dispatch", () => {
    expect(WORKFLOW).toContain('cron: "30 6 * * 4"');
    expect(WORKFLOW).not.toContain('cron: "30 6 * * *"');
    expect(WORKFLOW).toContain("workflow_dispatch:");
  });
});

describe("layer 3 — the backstop follows the 14-day cadence", () => {
  it("dispatch-pipelines rides computeCadenceTopUp with the 14-day recipes cadence", () => {
    expect(DISPATCH).toContain("RECIPES_CADENCE_DAYS");
    expect(DISPATCH).toContain("recipes-biweekly");
    expect(DISPATCH).not.toContain("recipes-weekly");
  });

  it("an unreadable anchor is a CONSERVATIVE SKIP for the backstop (never a blind dispatch)", () => {
    expect(DISPATCH).toContain("postsCountUnknown: !pair.ok");
  });
});

describe("the circuit breaker (§11-8 — 3 consecutive failed days)", () => {
  it("R0 trips the breaker with an admin notification", () => {
    expect(R0).toContain("consecutiveRecipeFailureDays");
    expect(R0).toContain("circuit_breaker_tripped");
    expect(R0).toContain("notifyBreakerTripped");
  });

  it("R6 independently respects the breaker (defense in depth)", () => {
    expect(R6).toContain("consecutiveRecipeFailureDays");
    expect(R6).toContain("circuit_breaker_tripped");
  });

  it("the kill switch RECIPES_PUBLISH_ENABLED gates R6", () => {
    expect(R6).toContain("recipesPublishEnabled()");
    expect(QUEUE).toContain("export function recipesPublishEnabled");
  });
});
