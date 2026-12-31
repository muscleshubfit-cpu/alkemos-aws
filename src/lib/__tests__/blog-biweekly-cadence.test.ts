import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

/**
 * BIWEEKLY CADENCE laws (owner order 2026-12-28 «سياسة النشر الجديدة:
 * مقال عربي واحد كل 14 يومًا · مقال إنجليزي واحد كل 14 يومًا بفاصل 12
 * ساعة · وصفة واحدة كل أسبوعين · جميع المواعيد بتوقيت
 * Africa/Cairo»).
 *
 * The law, proven here from the single sources of truth (the exported
 * cadence constants + the workflow cron lines they pin + the runner
 * skip-gating):
 *   1. SCHEDULE — AR Monday 05:00 UTC heartbeat + EN Monday 17:00 UTC
 *      heartbeat (EXACTLY 12h later, same Cairo day) + recipes THURSDAY
 *      06:30 UTC heartbeat carrying a 14-DAY cadence (owner clarification
 *      2026-12-31: the publishing decision covers articles AND recipes); GitHub cron cannot express 14-day intervals, so the
 *      heartbeat is weekly and the CADENCE lives in the publish layer
 *      (p0 refuses to open a row, p5 refuses to publish) measured in
 *      CAIRO CALENDAR DAYS.
 *   2. CAIRO DAY MATH — midnight boundaries and DST transitions are
 *      absorbed by Intl (UTC+2 winter / UTC+3 summer): a slot at
 *      05:00–17:00 UTC is always 07:00–19:00+ Cairo on the SAME Cairo
 *      day; a publish on Cairo day D leaves the next automated
 *      article eligible on day D+14 exactly.
 *   3. BACKSTOP — computeCadenceTopUp: due = ≥14 Cairo days since the
 *      language's last automated publish (recipes too: 14; null =
 *      never published = due); the dispatch is blocked when the slot
 *      weekday's scheduled heartbeat has not elapsed its grace yet
 *      (slotPendingToday — never preempt the scheduler) or a run is
 *      inside the 3h in-flight window (never double-dispatch) or the
 *      DB is unavailable (postsCountUnknown — conservative skip; the
 *      heartbeat still fires).
 *   4. HARD CAP — BLOG_CADENCE_DAYS_PER_LANG = 14 (the p5-publish
 *      cadence guard's threshold) and RECIPES_CADENCE_DAYS = 14.
 *
 * The route-level enforcement (skipped_cadence_quota /
 * cadence_not_due) is proven in blog-cadence-quota.route.test.ts.
 */
import {
  AR_CADENCE_SLOT,
  EN_CADENCE_SLOT,
  RECIPES_CADENCE_SLOT,
  RECIPES_CADENCE_DAYS,
  AR_EN_GAP_HOURS,
  SLOT_GRACE_MINUTES,
  CADENCE_RECENT_RUN_MS,
  computeCadenceTopUp,
} from "@/lib/blog-pipeline-dispatch";
import {
  BLOG_CADENCE_DAYS_PER_LANG,
  cairoDayNumber,
  cairoDaysBetween,
} from "@/lib/blog-queue";

const AR_YML = readFileSync(resolve(process.cwd(), ".github/workflows/blog-post-ar.yml"), "utf-8");
const EN_YML = readFileSync(resolve(process.cwd(), ".github/workflows/blog-post-en.yml"), "utf-8");
const RECIPES_YML = readFileSync(resolve(process.cwd(), ".github/workflows/recipe-post.yml"), "utf-8");
const RUNNER = readFileSync(resolve(process.cwd(), "scripts/blog-runner/run-step.sh"), "utf-8");

/** Monday 2026-01-05T05:00:00Z — a canonical AR heartbeat instant. */
const MON_05Z = new Date("2026-01-05T05:00:00Z");

describe("§1 SCHEDULE — the weekly Monday heartbeats + the Thursday recipe slot", () => {
  it("AR workflow carries the Monday 05:00 UTC heartbeat cron (07:00 Cairo winter)", () => {
    expect(AR_YML).toContain('cron: "0 5 * * 1"');
  });

  it("EN workflow carries the Monday 17:00 UTC heartbeat cron (19:00 Cairo winter)", () => {
    expect(EN_YML).toContain('cron: "0 17 * * 1"');
  });

  it("recipes workflow carries the THURSDAY 06:30 UTC weekly heartbeat (08:30 Cairo winter) — never a daily cron", () => {
    expect(RECIPES_YML).toContain('cron: "30 6 * * 4"');
    // The old DAILY slot is gone — one pair per WEEK, not per day.
    expect(RECIPES_YML).not.toContain('cron: "30 6 * * *"');
  });

  it("the AR→EN separation is EXACTLY 12 hours on the same weekday (policy literal)", () => {
    expect(AR_CADENCE_SLOT.day).toBe(EN_CADENCE_SLOT.day);
    expect(EN_CADENCE_SLOT.hourUTC - AR_CADENCE_SLOT.hourUTC).toBe(AR_EN_GAP_HOURS);
    expect(AR_EN_GAP_HOURS).toBe(12);
    expect(AR_CADENCE_SLOT).toEqual({ day: 0, hourUTC: 5 });
    expect(EN_CADENCE_SLOT).toEqual({ day: 0, hourUTC: 17 });
  });

  it("both heartbeats land on the SAME Cairo day (07:00 and 19:00 Cairo winter)", () => {
    expect(cairoDayNumber(new Date("2026-01-04T04:00:00Z"))).toBe(
      cairoDayNumber(new Date("2026-01-04T16:00:00Z")),
    );
  });

  it("the runner's BLOG_SKIPPED gating: a skipped:true step exports the flag and P1–P5 are gated off", () => {
    expect(RUNNER).toContain('"skipped":true');
    expect(RUNNER).toContain("BLOG_SKIPPED=1");
    for (const yml of [AR_YML, EN_YML]) {
      const gated = yml.match(/if: env\.BLOG_SKIPPED != '1'/g) ?? [];
      expect(gated.length).toBe(5); // P1..P5
    }
  });
});

describe("§2 CAIRO DAY MATH — calendar days in Africa/Cairo (the policy timezone)", () => {
  it("same Cairo day → 0 (across hours, across the UTC midnight inside a Cairo day)", () => {
    expect(cairoDaysBetween(new Date("2026-01-04T10:00:00Z"), new Date("2026-01-04T21:00:00Z"))).toBe(0);
  });

  it("Cairo midnight is 22:00 UTC in winter (UTC+2): 21:59Z and 22:01Z are different Cairo days", () => {
    expect(cairoDaysBetween(new Date("2026-01-04T21:59:00Z"), new Date("2026-01-04T22:01:00Z"))).toBe(1);
  });

  it("Cairo midnight is 21:00 UTC in summer DST (UTC+3): 20:59Z and 21:01Z are different Cairo days", () => {
    expect(cairoDaysBetween(new Date("2026-07-04T20:59:00Z"), new Date("2026-07-04T21:01:00Z"))).toBe(1);
  });

  it("the slot grid never straddles a Cairo midnight (05:00–17:00 UTC = 07:00–20:00 Cairo)", () => {
    // The EN slot 17:00 UTC in July (DST) = 20:00 Cairo — same day, 4h before midnight.
    const en = new Date("2026-07-06T17:00:00Z");
    expect(cairoDayNumber(en)).toBe(cairoDayNumber(new Date("2026-07-06T20:59:00Z")));
  });

  it("a publish on Cairo day D leaves day D+14 exactly eligible (14 whole calendar days)", () => {
    const published = new Date("2026-01-05T05:30:00Z"); // Monday slot's publish, 07:30 Cairo
    const d14 = new Date("2026-01-19T05:00:00Z"); // next-but-one Monday slot, 07:00 Cairo
    expect(cairoDaysBetween(published, d14)).toBe(14);
  });

  it("cairoDayNumber is UTC-epoch-day aligned (pure arithmetic, no drift)", () => {
    expect(cairoDayNumber(new Date("2026-01-04T12:00:00Z"))).toBe(
      Math.floor(Date.UTC(2026, 0, 4) / 86_400_000),
    );
  });
});

describe("§3 BACKSTOP — computeCadenceTopUp (the daily 00:20 UTC fire's decision)", () => {
  it("THE CADENCE: 13 Cairo days → NOT due; 14 → due; 15 (missed slot) → due (backstop fills)", () => {
    const now = new Date("2026-01-20T00:20:00Z"); // Tuesday 00:20 UTC fire (02:20 Cairo Jan 20)
    // Anchor Cairo Jan 7 (12:00 Cairo) → 13 Cairo days → not due.
    const d13 = computeCadenceTopUp({
      now, lastPublishedAt: new Date("2026-01-07T10:00:00Z"), lastRunAt: null,
      slot: AR_CADENCE_SLOT, cadenceDays: BLOG_CADENCE_DAYS_PER_LANG,
    });
    expect(d13.due).toBe(false);
    expect(d13.dispatchNow).toBe(0);
    // Anchor Cairo Jan 6 (12:00 Cairo) → 14 Cairo days → due → dispatch.
    const d14 = computeCadenceTopUp({
      now, lastPublishedAt: new Date("2026-01-06T10:00:00Z"), lastRunAt: null,
      slot: AR_CADENCE_SLOT, cadenceDays: BLOG_CADENCE_DAYS_PER_LANG,
    });
    expect(d14.due).toBe(true);
    expect(d14.dispatchNow).toBe(1);
  });

  it("NEVER PUBLISHED (null anchor) → due (the bootstrap case)", () => {
    // A WEDNESDAY fire (never preempt the Monday heartbeat — see below).
    const d = computeCadenceTopUp({
      now: new Date("2026-01-07T00:20:00Z"), lastPublishedAt: null, lastRunAt: null,
      slot: AR_CADENCE_SLOT, cadenceDays: BLOG_CADENCE_DAYS_PER_LANG,
    });
    expect(d.due).toBe(true);
    expect(d.dispatchNow).toBe(1);
    expect(d.daysSinceLastPublish).toBeNull();
  });

  it("SLOT PENDING TODAY: Monday 00:20 UTC fire never preempts the 05:00 scheduled heartbeat", () => {
    // The 09-04/09-05 double-publish race law (Phase 171) carried into
    // the cadence engine: the scheduled run owns its day until
    // slot+grace elapses.
    const mondayFire = new Date("2026-01-05T00:20:00Z");
    const due = computeCadenceTopUp({
      now: mondayFire, lastPublishedAt: new Date("2025-12-22T05:00:00Z"), lastRunAt: null,
      slot: AR_CADENCE_SLOT, cadenceDays: BLOG_CADENCE_DAYS_PER_LANG,
    });
    expect(due.due).toBe(true); // 14 Cairo days elapsed
    expect(due.slotPendingToday).toBe(true);
    expect(due.dispatchNow).toBe(0); // the heartbeat serves it
  });

  it("SLOT PENDING TODAY: the EN 17:00 heartbeat is likewise protected on Monday", () => {
    const mondayEvening = new Date("2026-01-05T10:00:00Z"); // after AR's slot, before EN's
    const d = computeCadenceTopUp({
      now: mondayEvening, lastPublishedAt: new Date("2025-12-22T17:00:00Z"), lastRunAt: null,
      slot: EN_CADENCE_SLOT, cadenceDays: BLOG_CADENCE_DAYS_PER_LANG,
    });
    expect(d.slotPendingToday).toBe(true);
    expect(d.dispatchNow).toBe(0);
  });

  it("AFTER GRACE on the slot day with no coverage → the backstop may dispatch (rescue)", () => {
    const mondayAfterGrace = new Date("2026-01-05T06:35:00Z"); // 05:00 slot + 95 min
    const d = computeCadenceTopUp({
      now: mondayAfterGrace, lastPublishedAt: new Date("2025-12-22T05:00:00Z"), lastRunAt: null,
      slot: AR_CADENCE_SLOT, cadenceDays: BLOG_CADENCE_DAYS_PER_LANG,
    });
    expect(d.slotPendingToday).toBe(false);
    expect(d.dispatchNow).toBe(1);
  });

  it("IN-FLIGHT PROTECTION: a run inside the 3h window blocks the dispatch", () => {
    const d = computeCadenceTopUp({
      now: new Date("2026-01-06T00:20:00Z"),
      lastPublishedAt: new Date("2025-12-22T05:00:00Z"),
      lastRunAt: new Date("2026-01-06T00:05:00Z"), // 15 min ago
      slot: AR_CADENCE_SLOT, cadenceDays: BLOG_CADENCE_DAYS_PER_LANG,
    });
    expect(d.recentRun).toBe(true);
    expect(d.dispatchNow).toBe(0);
    const d4h = computeCadenceTopUp({
      now: new Date("2026-01-06T00:20:00Z"),
      lastPublishedAt: new Date("2025-12-22T05:00:00Z"),
      lastRunAt: new Date("2026-01-05T20:00:00Z"), // 4.3h ago — outside
      slot: AR_CADENCE_SLOT, cadenceDays: BLOG_CADENCE_DAYS_PER_LANG,
    });
    expect(d4h.recentRun).toBe(false);
    expect(d4h.dispatchNow).toBe(1);
  });

  it("DB UNAVAILABLE (postsCountUnknown) → conservative skip, never a blind dispatch", () => {
    const d = computeCadenceTopUp({
      now: MON_05Z, lastPublishedAt: null, lastRunAt: null,
      slot: AR_CADENCE_SLOT, cadenceDays: BLOG_CADENCE_DAYS_PER_LANG,
      postsCountUnknown: true,
    });
    expect(d.dispatchNow).toBe(0);
    expect(d.reason).toContain("posts count unavailable");
  });

  it("NON-SLOT DAYS: a due language on a Tuesday/Wednesday/… gets its top-up (self-correcting 14-day cycle)", () => {
    // The anchor drifted to a Wednesday (backstop-served publish); the
    // next due day is Wednesday+14 — the daily backstop serves it there
    // even though no heartbeat exists on Wednesday.
    const wedDue = new Date("2026-01-21T00:20:00Z"); // Wednesday
    const d = computeCadenceTopUp({
      now: wedDue, lastPublishedAt: new Date("2026-01-07T02:30:00Z"), lastRunAt: null,
      slot: AR_CADENCE_SLOT, cadenceDays: BLOG_CADENCE_DAYS_PER_LANG,
    });
    expect(d.due).toBe(true);
    expect(d.slotPendingToday).toBe(false);
    expect(d.dispatchNow).toBe(1);
  });

  it("RECIPES: the 14-Cairo-day cadence (one pair every two weeks) + the THURSDAY slot protection", () => {
    expect(RECIPES_CADENCE_DAYS).toBe(14);
    expect(RECIPES_CADENCE_SLOT).toEqual({ day: 3, hourUTC: 6 });
    // Published Thursday 2026-01-08 → the NEXT Thursday (15th) is NOT due…
    const nextThu = new Date("2026-01-15T08:30:00Z");
    const early = computeCadenceTopUp({
      now: nextThu, lastPublishedAt: new Date("2026-01-08T07:00:00Z"), lastRunAt: null,
      slot: RECIPES_CADENCE_SLOT, cadenceDays: RECIPES_CADENCE_DAYS,
    });
    expect(early.due).toBe(false);
    expect(early.dispatchNow).toBe(0);
    // …and the Thursday fourteen days later (22nd) is due exactly.
    const dueThu = new Date("2026-01-22T08:30:00Z");
    const d = computeCadenceTopUp({
      now: dueThu, lastPublishedAt: new Date("2026-01-08T07:00:00Z"), lastRunAt: null,
      slot: RECIPES_CADENCE_SLOT, cadenceDays: RECIPES_CADENCE_DAYS,
    });
    expect(d.due).toBe(true);
    expect(d.dispatchNow).toBe(1);
    // The Thursday 06:20 UTC backstop fire does not preempt the 06:30 heartbeat
    const beforeSlot = new Date("2026-01-22T06:20:00Z");
    const db = computeCadenceTopUp({
      now: beforeSlot, lastPublishedAt: new Date("2026-01-08T07:00:00Z"), lastRunAt: null,
      slot: RECIPES_CADENCE_SLOT, cadenceDays: RECIPES_CADENCE_DAYS,
    });
    expect(db.slotPendingToday).toBe(true);
    expect(db.dispatchNow).toBe(0);
    // Thirteen Cairo days since the last pair → still not due
    const notYet = computeCadenceTopUp({
      now: new Date("2026-01-21T06:20:00Z"), lastPublishedAt: new Date("2026-01-08T07:00:00Z"),
      lastRunAt: null, slot: RECIPES_CADENCE_SLOT, cadenceDays: RECIPES_CADENCE_DAYS,
    });
    expect(notYet.due).toBe(false);
  });

  it("the blog cadence engine carries the SAME cadence for articles and recipes (one policy)", () => {
    expect(RECIPES_CADENCE_DAYS).toBe(BLOG_CADENCE_DAYS_PER_LANG);
    expect(RECIPES_CADENCE_DAYS).toBe(14);
  });

  it("grace + in-flight constants stay the documented values", () => {
    expect(SLOT_GRACE_MINUTES).toBe(90);
    expect(CADENCE_RECENT_RUN_MS).toBe(3 * 3_600_000);
    expect(BLOG_CADENCE_DAYS_PER_LANG).toBe(14);
  });
});
