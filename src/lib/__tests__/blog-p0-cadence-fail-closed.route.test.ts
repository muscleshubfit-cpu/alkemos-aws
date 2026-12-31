import { describe, it, expect, beforeEach, vi } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { NextRequest } from "next/server";

/**
 * FAIL-CLOSED CADENCE GUARDS — the ARTICLE side (owner order 2026-12-31
 * «أصلح حارسي p0-research وp5-publish بنفس مبدأ الأمان المطبق على الوصفات:
 * فشل قراءة قاعدة البيانات أو تعذر التحقق من موعد النشر يجب أن يمنع الإنشاء
 * والنشر، لا أن يسمح بتجاوز الحارس»).
 *
 * The measured defect (docs/archive/SEO-GEO-FINAL-CLOSURE-2026-12-28.md
 * §10-ح/§10-ز-0): both article guards read `if (anchor.ok && anchor.at)` —
 * when the DB read failed (ok:false) the guard SKIPPED ITSELF and p0 created
 * a queue row / p5 published with NO cadence check at all (the recipes had
 * the same shape and were closed in §10-ح). The law now: one pure verdict
 * (`cadenceVerdict` in blog-queue.ts — the recipe guard delegates to it too),
 * `unverified` → refusal on every guard.
 *
 * This suite pins the CREATE side (p0-research) at the route layer plus the
 * shared pure law and the source invariants; the publish side (p5-publish)
 * is pinned by blog-cadence-quota.route.test.ts.
 */

vi.mock("@/lib/cron-auth", () => ({ verifyCronAuth: vi.fn(() => true) }));
vi.mock("@/lib/blog-server", () => ({
  normalizeCategory: vi.fn((c: string) => c || "training"),
}));
vi.mock("@/lib/blog-topics", () => ({
  getRecentPostsByLanguage: vi.fn(async () => []),
  getRecentGeneratedTopics: vi.fn(async () => []),
  getRecentContentDigests: vi.fn(async () => []),
  pickRotationCategory: vi.fn(() => "training"),
  isDuplicateTopic: vi.fn(() => ({ duplicate: false, reason: "" })),
}));
vi.mock("@/lib/blog-queue", async (importOriginal) => ({
  // The PURE helpers stay REAL (cairo-day math + the shared cadenceVerdict /
  // blogCadenceVerdict the guards consume) — only the DB surface is mocked.
  ...(await importOriginal<typeof import("@/lib/blog-queue")>()),
  getLangParam: vi.fn(),
  getQueueIdParam: vi.fn(),
  fetchQueueItem: vi.fn(),
  validateQueueStatus: vi.fn(),
  requireRowLang: vi.fn(),
  updateQueueItem: vi.fn(async () => null),
  markQueueItemFailed: vi.fn(async () => null),
  findRecentPairRows: vi.fn(async () => []),
  findAdoptablePairRow: vi.fn(async () => null),
  findResumableRow: vi.fn(async () => null),
  findResumePairCandidate: vi.fn(async () => null),
  attachPairToQueueRow: vi.fn(async () => null),
  markQueueRowCoachRequested: vi.fn(async () => null),
  countAutomatedPublishedToday: vi.fn(async () => 0),
  lastAutomatedPublishedCreatedAt: vi.fn(async () => ({ ok: true, at: null }) as { ok: true; at: string | null }),
  bundleMarksCoachRequest: vi.fn(() => false),
  stampQueueRowRepairDirective: vi.fn(async () => undefined),
}));
vi.mock("@/lib/blog-research", () => ({
  runBilingualResearchPair: vi.fn(),
  runPhase0Research: vi.fn(),
  researchUsedFallback: vi.fn(() => false),
}));
vi.mock("@/lib/blog-pipeline", async (importOriginal) => {
  const orig = await importOriginal<typeof import("@/lib/blog-pipeline")>();
  return {
    ...orig,
    buildOutline: vi.fn(async (_lang: string, topic: string) => ({
      outline: {
        title: topic,
        sections: [{ h2: "s1" }, { h2: "s2" }, { h2: "s3" }, { h2: "s4" }, { h2: "s5" }],
        imagePlan: [],
        lsiKeywords: [],
      },
    })),
  };
});
vi.mock("@/lib/supabase/admin", () => {
  const result = (data: unknown) => ({ data, error: null });
  let lastInsert: unknown = null;
  const builder: Record<string, unknown> = {};
  const chain = () => builder;
  builder.select = chain;
  // The DB generates the id on insert — the mock answers with one, so the
  // CREATE path's response carries a real-shaped queueId.
  builder.insert = vi.fn((payload: unknown) => {
    const row = Array.isArray(payload) ? payload[0] : payload;
    lastInsert = { ...(row as Record<string, unknown>), id: "created-row-id" };
    return builder;
  });
  builder.eq = chain;
  builder.ilike = chain;
  builder.order = chain;
  builder.limit = chain;
  builder.single = async () => result(lastInsert);
  builder.maybeSingle = async () => result(lastInsert);
  return {
    isSupabaseAdminConfigured: true,
    supabaseAdmin: { from: vi.fn(() => builder) },
  };
});

import { GET as p0GET } from "@/app/api/cron/blog/p0-research/route";
import * as blogQueue from "@/lib/blog-queue";
import { runBilingualResearchPair } from "@/lib/blog-research";
import { cadenceVerdict, blogCadenceVerdict } from "@/lib/blog-queue";

function req(url: string): NextRequest {
  return { url } as unknown as NextRequest;
}

const P0_URL = "http://test.local/api/cron/blog/p0-research?lang=ar";

function researchPair() {
  return {
    mine: {
      lang: "ar",
      research: { keywords: [{ keyword: "كلمات تجريبية للموضوع", searchVolume: "high" }], faqs: [], topics: ["موضوع تجريبي طويل"] },
      category: "training",
      source: "p0-ar:groq:openai/gpt-oss-120b",
    },
    other: {
      lang: "en",
      research: { keywords: [], faqs: [], topics: ["t"] },
      category: "training",
      source: "p0-en:test",
    },
  } as unknown as Awaited<ReturnType<typeof runBilingualResearchPair>>;
}

function daysAgoISO(days: number): string {
  return new Date(Date.now() - days * 86_400_000).toISOString();
}

beforeEach(() => {
  vi.clearAllMocks();
  const bq = blogQueue as unknown as Record<string, ReturnType<typeof vi.fn>>;
  bq.getLangParam.mockImplementation(() => "ar");
  bq.getQueueIdParam.mockImplementation(() => undefined);
  bq.findResumableRow.mockImplementation(async () => null);
  bq.findAdoptablePairRow.mockImplementation(async () => null);
  bq.findResumePairCandidate.mockImplementation(async () => null);
  bq.findRecentPairRows.mockImplementation(async () => []);
  bq.lastAutomatedPublishedCreatedAt.mockImplementation(async () => ({ ok: true, at: null }));
  bq.bundleMarksCoachRequest.mockImplementation(() => false);
  vi.mocked(runBilingualResearchPair).mockResolvedValue(researchPair());
});

describe("FAIL-CLOSED CADENCE · p0-research (the CREATE side)", () => {
  it("ANCHOR UNREADABLE (ok:false) → 503 cadence_unverified — NO research burned, NO queue row created", async () => {
    (blogQueue.lastAutomatedPublishedCreatedAt as ReturnType<typeof vi.fn>).mockResolvedValue({ ok: false });
    const res = await p0GET(req(P0_URL));
    expect(res.status).toBe(503);
    const body = (await res.json()) as { ok?: boolean; error?: string; step?: string; lang?: string; skipped?: boolean };
    expect(body.ok).toBe(false);
    expect(body.error).toBe("cadence_unverified");
    expect(body.step).toBe("p0");
    expect(body.lang).toBe("ar");
    // A transient refusal is NOT a clean skip (no BLOG_SKIPPED semantics).
    expect(body.skipped).toBeUndefined();
    // Zero AI burn and zero writes: the refusal precedes the research pair
    // and the queue insert.
    expect(runBilingualResearchPair).not.toHaveBeenCalled();
    // No queue INSERT (the earlier from() reads are the RESUME/ADOPT/JOIN
    // lookups that legitimately precede the guard).
    const admin = await import("@/lib/supabase/admin");
    const builder = admin.supabaseAdmin!.from("blog_generation_queue") as unknown as { insert: ReturnType<typeof vi.fn> };
    expect(builder.insert).not.toHaveBeenCalled();
    expect(blogQueue.updateQueueItem).not.toHaveBeenCalled();
  });

  it("RECOVERY: once the anchor reads again the SAME heartbeat creates the row (a transient DB hiccup costs a retry, never the cycle)", async () => {
    const anchor = blogQueue.lastAutomatedPublishedCreatedAt as ReturnType<typeof vi.fn>;
    anchor.mockResolvedValueOnce({ ok: false }).mockResolvedValueOnce({ ok: true, at: null });
    const first = await p0GET(req(P0_URL));
    expect(first.status).toBe(503);
    expect(runBilingualResearchPair).not.toHaveBeenCalled();
    const second = await p0GET(req(P0_URL));
    expect(second.status).toBe(200);
    const body = (await second.json()) as { ok?: boolean; queueId?: string; skipped?: boolean };
    expect(body.ok).toBe(true);
    expect(typeof body.queueId).toBe("string");
    expect(body.skipped).toBeFalsy();
    expect(runBilingualResearchPair).toHaveBeenCalledTimes(1);
    expect(anchor).toHaveBeenCalledTimes(2);
    const admin = await import("@/lib/supabase/admin");
    const builder = admin.supabaseAdmin!.from("blog_generation_queue") as unknown as { insert: ReturnType<typeof vi.fn> };
    expect(builder.insert).toHaveBeenCalledTimes(1);
  });

  it("ANCHOR READ, INSIDE THE WINDOW → the clean zero-AI skip stays exactly as before (cadence_not_due, 200)", async () => {
    (blogQueue.lastAutomatedPublishedCreatedAt as ReturnType<typeof vi.fn>).mockResolvedValue({ ok: true, at: daysAgoISO(5) });
    const res = await p0GET(req(P0_URL));
    expect(res.status).toBe(200);
    const body = (await res.json()) as { ok?: boolean; skipped?: boolean; reason?: string; daysSinceLastPublish?: number };
    expect(body.ok).toBe(true);
    expect(body.skipped).toBe(true);
    expect(body.reason).toBe("cadence_not_due");
    expect(body.daysSinceLastPublish).toBeLessThan(14);
    expect(runBilingualResearchPair).not.toHaveBeenCalled();
  });

  it("ANCHOR READ, NEVER PUBLISHED (at:null) → due → the row is created (bootstrap)", async () => {
    const res = await p0GET(req(P0_URL));
    expect(res.status).toBe(200);
    const body = (await res.json()) as { ok?: boolean; queueId?: string };
    expect(body.ok).toBe(true);
    expect(typeof body.queueId).toBe("string");
    expect(runBilingualResearchPair).toHaveBeenCalledTimes(1);
  });

  it("COACH RUN (a topic rides the request) IS EXEMPT — an unreadable anchor never blocks an owner request (Phase 162)", async () => {
    (blogQueue.lastAutomatedPublishedCreatedAt as ReturnType<typeof vi.fn>).mockResolvedValue({ ok: false });
    const res = await p0GET(req(`${P0_URL}&topic=${encodeURIComponent("موضوع مطلوب من المالك لتمرين الصدر")}`));
    expect(res.status).toBe(200);
    const body = (await res.json()) as { ok?: boolean; queueId?: string };
    expect(body.ok).toBe(true);
    expect(typeof body.queueId).toBe("string");
    expect(blogQueue.lastAutomatedPublishedCreatedAt).not.toHaveBeenCalled();
  });
});

describe("FAIL-CLOSED CADENCE · the shared pure verdict (one law for articles AND recipes)", () => {
  const now = new Date("2027-01-25T12:00:00Z");

  it("unreadable anchor → unverified, regardless of clock or cadence", () => {
    expect(cadenceVerdict({ ok: false }, now, 14)).toEqual({ verdict: "unverified" });
    expect(cadenceVerdict({ ok: false }, now, 7)).toEqual({ verdict: "unverified" });
    expect(blogCadenceVerdict({ ok: false }, now)).toEqual({ verdict: "unverified" });
  });

  it("never published (at:null) → due (bootstrap) — 'never published' and 'DB down' are never conflated", () => {
    expect(blogCadenceVerdict({ ok: true, at: null }, now)).toEqual({ verdict: "due", daysSince: null });
  });

  it("13 Cairo days → not_due · exactly 14 → due · 15 (missed slot) → due", () => {
    const last = "2027-01-11T05:00:00Z";
    expect(blogCadenceVerdict({ ok: true, at: last }, new Date("2027-01-24T12:00:00Z")).verdict).toBe("not_due");
    expect(blogCadenceVerdict({ ok: true, at: last }, new Date("2027-01-25T12:00:00Z")).verdict).toBe("due");
    expect(blogCadenceVerdict({ ok: true, at: last }, new Date("2027-01-26T12:00:00Z")).verdict).toBe("due");
  });

  it("the window is measured in CAIRO calendar days: Cairo midnight (22:00Z winter) is the boundary, not UTC midnight", () => {
    // Published 2027-01-11 23:00Z = 2027-01-12 01:00 Cairo → Cairo day D=Jan 12.
    const last = "2027-01-11T23:00:00Z";
    // 2027-01-25 21:59Z = Jan 25 23:59 Cairo → 13 Cairo days → not_due.
    expect(blogCadenceVerdict({ ok: true, at: last }, new Date("2027-01-25T21:59:00Z")).verdict).toBe("not_due");
    // 2027-01-25 22:00Z = Jan 26 00:00 Cairo → 14 Cairo days → due.
    expect(blogCadenceVerdict({ ok: true, at: last }, new Date("2027-01-25T22:00:00Z")).verdict).toBe("due");
  });

  it("the cadence length is the caller's law (articles 14 · recipes 14 — the single approved decision)", () => {
    const last = "2027-01-11T00:00:00Z";
    const t = new Date("2027-01-17T00:00:00Z"); // 6 days later
    expect(cadenceVerdict({ ok: true, at: last }, t, 7).verdict).toBe("not_due");
    expect(cadenceVerdict({ ok: true, at: last }, t, 14).verdict).toBe("not_due");
    expect(cadenceVerdict({ ok: true, at: last }, new Date("2027-01-18T00:00:00Z"), 7).verdict).toBe("due");
    expect(cadenceVerdict({ ok: true, at: last }, new Date("2027-01-18T00:00:00Z"), 14).verdict).toBe("not_due");
  });

  it("APPROVED CADENCE CONSTANTS: articles 14 Cairo days per language · recipes 14 — never daily or weekly", async () => {
    expect(blogQueue.BLOG_CADENCE_DAYS_PER_LANG).toBe(14);
    const dispatch = await import("@/lib/blog-pipeline-dispatch");
    expect(dispatch.RECIPES_CADENCE_DAYS).toBe(14);
  });
});

describe("FAIL-CLOSED CADENCE · source invariants (every guard, both families)", () => {
  const read = (rel: string) => readFileSync(resolve(process.cwd(), rel), "utf8");

  it("the fail-open shape `anchor.ok && …` is gone from ALL FOUR guards (p0 · p5 · r0 · r6)", () => {
    for (const f of [
      "src/app/api/cron/blog/p0-research/route.ts",
      "src/app/api/cron/blog/p5-publish/route.ts",
      "src/app/api/cron/recipes/r0-idea/route.ts",
      "src/app/api/cron/recipes/r6-publish/route.ts",
    ]) {
      expect(read(f), f).not.toMatch(/anchor\.ok\s*&&/);
    }
  });

  it("every guard consumes the shared verdict and names its unverified refusal", () => {
    const p0 = read("src/app/api/cron/blog/p0-research/route.ts");
    const p5 = read("src/app/api/cron/blog/p5-publish/route.ts");
    const r0 = read("src/app/api/cron/recipes/r0-idea/route.ts");
    const r6 = read("src/app/api/cron/recipes/r6-publish/route.ts");
    expect(p0).toContain("blogCadenceVerdict(");
    expect(p5).toContain("blogCadenceVerdict(");
    expect(r0).toContain("recipeCadenceVerdict(");
    expect(r6).toContain("recipeCadenceVerdict(");
    for (const src of [p0, p5, r0, r6]) expect(src).toContain("cadence_unverified");
    // The recipe verdict DELEGATES to the one law (no second copy of the arithmetic).
    const dispatch = read("src/lib/blog-pipeline-dispatch.ts");
    expect(dispatch).toContain("return cadenceVerdict(anchor, now, cadenceDays);");
    expect(dispatch).not.toContain("if (!anchor.ok) return");
  });

  it("p0 ORDER: RESUME/ADOPT/JOIN stay AHEAD of the guard (an open cycle is continued), the guard AHEAD of the research pair (zero burn on refusal)", () => {
    const p0 = read("src/app/api/cron/blog/p0-research/route.ts");
    const guardAt = p0.indexOf("blogCadenceVerdict(");
    expect(guardAt).toBeGreaterThan(-1);
    expect(p0.indexOf("findResumableRow()")).toBeLessThan(guardAt);
    expect(p0.indexOf("findAdoptablePairRow(")).toBeLessThan(guardAt);
    expect(p0.indexOf("runBilingualResearchPair(lang")).toBeGreaterThan(guardAt);
    // The refusal returns BEFORE the skip and before the create walk.
    expect(p0.indexOf('"cadence_unverified"')).toBeLessThan(p0.indexOf('"cadence_not_due"'));
  });

  it("the runner treats a 503 as a RETRY, never as a clean skip: BLOG_SKIPPED is exported only inside the exit-0 branch", () => {
    const sh = read("scripts/blog-runner/run-step.sh");
    const zeroBranch = sh.indexOf('if [ "$CODE" -eq 0 ]; then');
    const skipExport = sh.indexOf('echo "BLOG_SKIPPED=1"');
    const retryBranch = sh.indexOf("attempt $attempt failed");
    expect(zeroBranch).toBeGreaterThan(-1);
    expect(skipExport).toBeGreaterThan(zeroBranch);
    expect(skipExport).toBeLessThan(retryBranch);
  });

  it("the backstop stays conservative on an unreadable anchor (postsCountUnknown → skip, never a blind dispatch)", () => {
    const dispatch = read("src/app/api/cron/dispatch-pipelines/route.ts");
    expect(dispatch).toContain("postsCountUnknown: !anchor.ok");
  });
});
