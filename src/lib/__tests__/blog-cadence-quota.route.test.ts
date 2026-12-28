import { describe, it, expect, vi, beforeEach } from "vitest";
import type { NextRequest } from "next/server";

/**
 * BIWEEKLY CADENCE (owner order 2026-12-28 «مقال عربي واحد كل 14 يومًا
 * ومقال إنجليزي واحد كل 14 يومًا بفاصل 12 ساعة») — the p5-publish
 * CADENCE GUARD, route-level proof (the Phase-171 daily-quota suite's
 * mock pattern, extended from the retired weekly-quota suite).
 *
 * The guard's contract, pinned here:
 *   • An AUTOMATED row refuses to publish when its language's last
 *     automated published row was created fewer than 14 CAIRO days
 *     ago → honest skip (status skipped_cadence_quota, reason
 *     cadence-not-due, ok:true — the queue row stays inspectable,
 *     exactly like the daily guard).
 *   • The DAILY guard still fires FIRST (one-article/Cairo-day law).
 *   • A row created ≥14 Cairo days after the last publish goes
 *     through normally (the healthy cycle).
 *   • COACH-marked rows (Phase 162 owner-override law) are EXEMPT.
 *   • DB unavailable (anchor ok:false) → the guard degrades OPEN
 *     (never blocks publishing on an infra hiccup).
 */
vi.mock("@/lib/cron-auth", () => ({ verifyCronAuth: vi.fn(() => true) }));
vi.mock("@/lib/blog-server", () => ({ normalizeCategory: vi.fn((c: string) => c || "training") }));
vi.mock("@/lib/blog-link-verify", () => ({
  // ART-7 (P1): the internal-link verify pass — boundary no-op here.
  verifyInternalLinks: vi.fn(async (md: string) => ({ checked: [], removed: [], md })),
  verifyBodyLinks: vi.fn(async (md: string) => ({
    checked: [],
    dead: [],
    unverified: [],
    skipped: [],
    md,
  })),
}));

vi.mock("@/lib/blog-queue", async (importOriginal) => {
  // The PURE Cairo-day helpers stay REAL (the actual module's law) —
  // only the DB-touching surface is mocked.
  const actual = await importOriginal<typeof import("@/lib/blog-queue")>();
  return {
    ...actual,
    getQueueIdParam: vi.fn(),
    fetchQueueItem: vi.fn(),
    validateQueueStatus: vi.fn(),
    requireRowLang: vi.fn(),
    updateQueueItem: vi.fn(async () => null),
    markQueueItemFailed: vi.fn(async () => null),
    findRecentPairRows: vi.fn(async () => []),
    countAutomatedPublishedToday: vi.fn(async () => 0),
    lastAutomatedPublishedCreatedAt: vi.fn(async () => ({ ok: true, at: null }) as { ok: true; at: string | null }),
    bundleMarksCoachRequest: vi.fn(() => false),
    stampQueueRowRepairDirective: vi.fn(async () => undefined),
  };
});
vi.mock("@/lib/blog-topics", () => ({
  getRecentPostsByLanguage: vi.fn(async () => [
    { title: "How to Build Muscle at Home: The Complete Guide", focusKeyword: "", category: "", slug: "a" },
    { title: "The Beginner Guide to Progressive Overload", focusKeyword: "", category: "", slug: "b" },
  ]),
}));

vi.mock("@/lib/supabase/admin", () => {
  const result = (data: unknown) => ({ data, error: null });
  const builder = () => ({
    select: () => builder(),
    // ART-6 (P1): the publish CAS claim/flip chainables + the
    // queue-table update path the claim rides.
    update: () => builder(),
    in: () => builder(),
    gte: () => builder(),
    lt: () => builder(),
    is: () => builder(),
    eq: () => builder(),
    ilike: () => builder(),
    order: () => builder(),
    limit: () => result([]),
    maybeSingle: async () => result(null),
    single: async () => result({ id: "post-123", slug: "x" }),
  });
  return {
    isSupabaseAdminConfigured: true,
    supabaseAdmin: {
      from: vi.fn((table: string) =>
        table === "blog_posts"
          ? {
              ...builder(),
              insert: () => ({ select: () => ({ single: async () => result({ id: "post-123", slug: "x" }) }) }),
              update: () => builder(),
            }
          : {
              // ART-6 (P1): the publish CAS claim/flip chain — the update
              // terminal resolves the claimed row (the claim WINS in tests).
              ...builder(),
              update: () => ({
                eq: () => ({
                  eq: () => ({
                    select: () => ({ maybeSingle: async () => result({ id: "claim-ok" }) }),
                    maybeSingle: async () => result({ id: "claim-ok" }),
                  }),
                }),
              }),
            },
      ),
    },
  };
});

import { GET as p5Publish } from "@/app/api/cron/blog/p5-publish/route";
import * as blogQueue from "@/lib/blog-queue";

const QUEUE_ID = "cadence-quota-test-row";

/** The canonical COMPLIANT draft (blog-phase1-quality-gates.test.ts):
 *  ≥1000 words, 5+ H2s, 4 relevant FAQs, one live authority link. */
function compliantDraft(): string {
  const filler = `Home training builds strength when you follow a sensible plan and recover well. `.repeat(92);
  const faq = [
    "## Frequently Asked Questions",
    "**How many days a week should I build muscle at home?**",
    "Answer for home muscle days.",
    "**Can I build muscle at home without equipment?**",
    "Answer for equipment.",
    "**How long until I see results building muscle at home?**",
    "Answer for results.",
    "**Is home training enough to build muscle?**",
    "Answer for sufficiency.",
  ].join("\n");
  return [
    "## Why Training at Home Works",
    filler,
    "Start with [the complete guide](/blog/a) for the fundamentals.",
    "## Equipment You Actually Need",
    filler,
    "## The Weekly Training Split",
    filler,
    "## Nutrition That Supports Growth",
    "General guidance from [WHO healthy diets](https://www.who.int/news-room/fact-sheets/healthy-diet) supports a balanced approach.",
    filler,
    "## Tracking Your Progress",
    filler,
    faq,
  ].join("\n");
}

function makeRow(bundleOverride?: Record<string, unknown>) {
  return {
    id: QUEUE_ID,
    language: "en" as const,
    status: "reviewed",
    topic: "home muscle building",
    focus_keyword: "build muscle at home",
    category: "training",
    article_bundle: JSON.stringify({
      outline: {
        title: "How to Build Muscle at Home: The Complete Guide",
        slugBase: "build-muscle-home-complete-guide",
        metaDescription: "How to build muscle at home with a weekly plan, nutrition and tracking.",
        lsiKeywords: [],
      },
      review: { markdown: compliantDraft() },
      images: [],
      ...bundleOverride,
    }),
  };
}

function makeRequest(): NextRequest {
  return {
    url: `http://localhost:3000/api/cron/blog/p5-publish?queueId=${QUEUE_ID}`,
  } as unknown as NextRequest;
}

/** A created_at ISO N whole days before now (same Cairo-day arithmetic
 *  the guard runs — the value itself is a plain instant). */
function daysAgoISO(days: number): string {
  return new Date(Date.now() - days * 86_400_000).toISOString();
}

beforeEach(() => {
  vi.clearAllMocks();
  (blogQueue.getQueueIdParam as ReturnType<typeof vi.fn>).mockImplementation(
    (r: { url: string }) => new URL(r.url).searchParams.get("queueId"),
  );
  (blogQueue.validateQueueStatus as ReturnType<typeof vi.fn>).mockReturnValue(null);
  (blogQueue.requireRowLang as ReturnType<typeof vi.fn>).mockImplementation(
    (qi: { language: string }) => qi.language,
  );
  (blogQueue.countAutomatedPublishedToday as ReturnType<typeof vi.fn>).mockResolvedValue(0);
  (blogQueue.lastAutomatedPublishedCreatedAt as ReturnType<typeof vi.fn>).mockResolvedValue({
    ok: true,
    at: null,
  });
  (blogQueue.bundleMarksCoachRequest as ReturnType<typeof vi.fn>).mockReturnValue(false);
  (blogQueue.fetchQueueItem as ReturnType<typeof vi.fn>).mockResolvedValue({
    data: makeRow(),
    error: null,
  });
});

describe("BIWEEKLY CADENCE · P5 cadence guard (one automated article / language / 14 Cairo days)", () => {
  it("THE CAP: a second automated article inside the 14-day window is refused — skipped_cadence_quota, no insert", async () => {
    (blogQueue.lastAutomatedPublishedCreatedAt as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      at: daysAgoISO(5),
    });
    const res = await p5Publish(makeRequest());
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      ok?: boolean;
      skipped?: boolean;
      reason?: string;
      daysSinceLastPublish?: number;
    };
    expect(body.ok).toBe(true);
    expect(body.skipped).toBe(true);
    expect(body.reason).toBe("cadence-not-due");
    expect(body.daysSinceLastPublish).toBeLessThan(14);
    // The row is marked honestly (inspectable in the queue) — with the
    // cadence law named in the error message.
    const upd = (blogQueue.updateQueueItem as ReturnType<typeof vi.fn>).mock.calls[0];
    expect(upd?.[1]?.status).toBe("skipped_cadence_quota");
    expect(String(upd?.[1]?.error_message)).toContain("cadence-quota-en");
    expect(String(upd?.[1]?.error_message)).toContain("14 Cairo days");
    // NOTHING touched blog_posts (the guard precedes every blog_posts
    // query — title dedup, slug, insert).
    const admin = await import("@/lib/supabase/admin");
    expect(admin.supabaseAdmin?.from).not.toHaveBeenCalled();
    expect(blogQueue.markQueueItemFailed).not.toHaveBeenCalled();
  });

  it("ACCUMULATED ROWS: a retry/repair/dispatch landing 13 days after the last publish is still refused (queue accumulation cannot break the cadence)", async () => {
    (blogQueue.lastAutomatedPublishedCreatedAt as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      at: daysAgoISO(13),
    });
    const res = await p5Publish(makeRequest());
    const body = (await res.json()) as { skipped?: boolean; reason?: string };
    expect(body.skipped).toBe(true);
    expect(body.reason).toBe("cadence-not-due");
  });

  it("THE DAILY GUARD STILL FIRES FIRST (one-article/Cairo-day — Phase 171 law intact)", async () => {
    (blogQueue.countAutomatedPublishedToday as ReturnType<typeof vi.fn>).mockResolvedValue(1);
    const res = await p5Publish(makeRequest());
    const body = (await res.json()) as { reason?: string };
    expect(body.reason).toBe("daily-quota-met");
    const upd = (blogQueue.updateQueueItem as ReturnType<typeof vi.fn>).mock.calls[0];
    expect(upd?.[1]?.status).toBe("skipped_daily_quota");
  });

  it("THE HEALTHY CYCLE: a row created 14+ days after the last publish goes through", async () => {
    (blogQueue.lastAutomatedPublishedCreatedAt as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      at: daysAgoISO(14),
    });
    const res = await p5Publish(makeRequest());
    expect(res.status).toBe(200);
    const body = (await res.json()) as { ok?: boolean; postId?: string };
    expect(body.ok).toBe(true);
    expect(body.postId).toBe("post-123");
    const upd = (blogQueue.updateQueueItem as ReturnType<typeof vi.fn>).mock.calls[0];
    expect(upd?.[1]?.status).toBe("published");
  });

  it("COACH ROWS ARE EXEMPT (Phase 162 owner-override law — the cadence never blocks owner requests)", async () => {
    (blogQueue.lastAutomatedPublishedCreatedAt as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      at: daysAgoISO(1),
    });
    (blogQueue.bundleMarksCoachRequest as ReturnType<typeof vi.fn>).mockReturnValue(true);
    const res = await p5Publish(makeRequest());
    expect(res.status).toBe(200);
    const body = (await res.json()) as { ok?: boolean; postId?: string };
    expect(body.ok).toBe(true);
    expect(body.postId).toBe("post-123");
  });

  it("DB UNAVAILABLE (anchor ok:false) → the cadence guard degrades OPEN (never blocks on an infra hiccup)", async () => {
    (blogQueue.lastAutomatedPublishedCreatedAt as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: false,
    });
    const res = await p5Publish(makeRequest());
    expect(res.status).toBe(200);
    const body = (await res.json()) as { ok?: boolean; postId?: string };
    expect(body.ok).toBe(true);
    expect(body.postId).toBe("post-123");
  });

  it("NEVER PUBLISHED (anchor at:null) → the first article publishes (bootstrap)", async () => {
    (blogQueue.lastAutomatedPublishedCreatedAt as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      at: null,
    });
    const res = await p5Publish(makeRequest());
    const body = (await res.json()) as { ok?: boolean; postId?: string };
    expect(body.ok).toBe(true);
    expect(body.postId).toBe("post-123");
  });
});
