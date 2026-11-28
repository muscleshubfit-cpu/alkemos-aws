import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import type { NextRequest } from "next/server";

/**
 * food-search-off-hardening.test.ts — F1-ج canary (openCalory integration
 * review Wave 1 item 4 «تحصين OFF الحي» — owner order 2026-11-29 «نفّذ
 * البند التالي غير المنفذ حسب ترتيب الخطة المعتمدة في المستودع»).
 *
 * Pins the two ACCEPTANCE CRITERIA of 04-PHASED-PLAN-AR.md §F1-ج:
 *
 *   (1) «فشل OFF لا يُفقد النتائج المحلية أبدًا» — every OFF failure mode
 *       (transport error / non-2xx 503 / the closed deadline / a
 *       headers-fast body-hanging response) leaves the local page
 *       BIT-IDENTICAL to a healthy-OFF run, and the response always
 *       arrives.
 *
 *   (2) «صفر مهلات معلقة» — the OFF half lives inside ONE closed window
 *       of exactly OFF_TIMEOUT_MS=2500ms covering connect + headers +
 *       BODY PARSE, and leaves ZERO pending timers in every outcome
 *       (vi.getTimerCount() === 0).
 *
 * Plus the frame's scope laws:
 *   · the CATALOG FALLBACK — a FAILED OFF (never an honest empty 200)
 *     widens the catalog's kept cap to the over-fetched budget and fires
 *     ONE bounded compensating fetch when the first budget binds — all
 *     through the SAME four-channel dedup engine (non-duplicate merge
 *     preserved in the fallback path);
 *   · the historical UA policy preserved VERBATIM;
 *   · the envelope contract unchanged (F1-أ's canary owns the details).
 *
 * The route's two external halves are controlled independently, following
 * the F1-أ canary pattern: the catalog half through a limit-aware module
 * mock (the compensating fetch's budget must be observable), the OFF half
 * through the global fetch stub.
 */

// ── the catalog-half mock: everything real EXCEPT searchFoodCatalog ──
// LIMIT-AWARE (unlike the F1-أ canary's flat mock): the fallback law's
// compensating fetch asks for a bigger budget than the first fetch, so
// the mock must honor opts.limit to expose what the route asked for.
const CATALOG_ROWS: Array<Record<string, unknown>> = [];
const catalogCalls: Array<{ q: string; limit: number }> = [];
vi.mock("@/lib/food-catalog-search", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/food-catalog-search")>();
  return {
    ...actual,
    searchFoodCatalog: vi.fn(async (q: string, opts?: { limit?: number }) => {
      const limit = opts?.limit ?? 10;
      catalogCalls.push({ q, limit });
      return CATALOG_ROWS.slice(0, limit) as Awaited<
        ReturnType<typeof actual.searchFoodCatalog>
      >;
    }),
  };
});

import { FOODS } from "@/lib/foods";

/** Minimal NextRequest shape the route actually reads: request.url. */
function req(url: string): NextRequest {
  return { url } as unknown as NextRequest;
}

async function getBody(pathAndQuery: string) {
  const mod = await import("@/app/api/food-search/route");
  const res = await mod.GET(req("http://localhost" + pathAndQuery));
  return { res, body: await res.json() };
}

type Row = {
  name: string;
  source: string;
  barcode?: string;
  per100g: { calories: number; protein: number; carbs: number; fat: number };
};

// ── the OFF half's stubs (the route's ONLY real global-fetch user here —
// the catalog half is module-mocked above) ──

/** The exact UA string the route must keep sending (OFF bot-shield law). */
const EXPECTED_UA =
  "Alkemos/1.0 (https://alkemos.com; contact via site support)";

/** A healthy OFF answer carrying one product (the F1-أ canary's shape). */
function offHealthy(capture?: Array<{ url: string; headers: Record<string, string> }>) {
  return vi.fn().mockImplementation((url: string, init?: RequestInit) => {
    capture?.push({ url, headers: (init?.headers ?? {}) as Record<string, string> });
    return Promise.resolve({
      ok: true,
      json: async () => ({
        products: [
          {
            product_name: "Ghee Butter Commercial Brand",
            code: "1234567890128",
            brands: "BrandX",
            nutriments: {
              "energy-kcal_100g": 900,
              "proteins_100g": 0,
              "carbohydrates_100g": 0,
              "fat_100g": 99,
            },
          },
        ],
      }),
    });
  });
}

/** The bot shield's intermittent 503 — a FAILURE (the fallback's trigger). */
const off503 = () =>
  vi.fn().mockImplementation(() =>
    Promise.resolve({ ok: false, status: 503, json: async () => ({}) }),
  );

/** An honest empty 200 — NOT a failure, never the fallback's trigger. */
const offEmpty200 = () =>
  vi.fn().mockImplementation(() =>
    Promise.resolve({ ok: true, json: async () => ({ products: [] }) }),
  );

/** A response that NEVER settles on its own — only the deadline frees it
 * (the stub honors the abort signal exactly like undici does). */
const offHanging = () =>
  vi.fn().mockImplementation(
    (_url: string, init?: RequestInit) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => reject(new Error("aborted")));
      }),
  );

/** Headers arrive fast, the BODY never does — the closed-window law must
 * cut the BODY READ at the same deadline, not just the connect phase. */
const offBodyDripping = () =>
  vi.fn().mockImplementation(
    (_url: string, init?: RequestInit) =>
      Promise.resolve({
        ok: true,
        json: () =>
          new Promise((_resolve, reject) => {
            init?.signal?.addEventListener("abort", () =>
              reject(new Error("aborted-mid-body")),
            );
          }),
      }),
  );

beforeEach(() => {
  CATALOG_ROWS.length = 0;
  catalogCalls.length = 0;
  // Safe default: OFF transport-dead (the F1-أ canary pattern) — every
  // test that cares about a specific OFF outcome stubs over it.
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline-test")));
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

/** The local page of a query — the thing OFF failure must never touch. */
const localPageOf = (body: { results: Row[] }) =>
  body.results.filter((r) => r.source === "local").map((r) => r.name);

/** 30 distinct catalog rows for the fallback battery: the first 12
 * DUPLICATE real library foods (built from the library itself — no guessed
 * names), the other 18 are unique. Deterministic order: the limit-aware
 * mock slices by the asked budget, so the first fetch (budget 20) sees the
 * 12 dups + 8 unique while the compensating fetch (budget 30) sees all. */
function seedCatalog() {
  CATALOG_ROWS.length = 0;
  for (let i = 0; i < 12; i++) {
    CATALOG_ROWS.push({
      name: FOODS[i].nameEn, // a REAL library food → channel-2 collision
      source: "catalog",
      per100g: FOODS[i].per100g,
    });
  }
  for (let i = 1; i <= 18; i++) {
    CATALOG_ROWS.push({
      name: `Quarkfall Unique Product ${String(i).padStart(2, "0")}`,
      source: "catalog",
      barcode: `9${String(100000000000 + i)}`, // distinct EAN-13s
      per100g: { calories: 80 + i, protein: 5, carbs: 6, fat: 2 },
    });
  }
}

// ────────────────────────────────────────────────────────────────────────────
// (1) «فشل OFF لا يُفقد النتائج المحلية أبدًا»
// ────────────────────────────────────────────────────────────────────────────

describe("F1-ج (1) — OFF failure never loses the local results", () => {
  it("transport error: the local page is bit-identical to a healthy-OFF run", async () => {
    vi.stubGlobal("fetch", offHealthy());
    const healthy = await getBody("/api/food-search?q=butter");
    expect(healthy.body.offCount).toBe(1); // the control: OFF really answered

    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network down")));
    const failed = await getBody("/api/food-search?q=butter");
    expect(failed.res.status).toBe(200);
    expect(failed.body.localCount).toBe(healthy.body.localCount);
    expect(failed.body.totalLocal).toBe(healthy.body.totalLocal);
    expect(localPageOf(failed.body)).toEqual(localPageOf(healthy.body));
    expect(failed.body.offCount).toBe(0);
  });

  it("non-2xx (the shield's 503): same invariance — local page intact, offCount 0", async () => {
    vi.stubGlobal("fetch", offHealthy());
    const healthy = await getBody("/api/food-search?q=greek+yogurt");

    vi.stubGlobal("fetch", off503());
    const failed = await getBody("/api/food-search?q=greek+yogurt");
    expect(failed.res.status).toBe(200);
    expect(failed.body.localCount).toBe(healthy.body.localCount);
    expect(localPageOf(failed.body)).toEqual(localPageOf(healthy.body));
    expect(failed.body.offCount).toBe(0);
  });

  it("OFF failed with the catalog EMPTY too: local page intact, zero crash (silent-fail chain)", async () => {
    const { body } = await getBody("/api/food-search?q=chicken+breast");
    expect(body.localCount).toBeGreaterThan(0);
    expect(body.catalogCount).toBe(0);
    expect(body.offCount).toBe(0);
    expect(body.count).toBe(body.localCount);
    // the fallback still fired its (empty) compensating fetch honestly
    expect(catalogCalls.length).toBe(2);
    expect(catalogCalls[0].limit).toBe(20); // the first parallel fetch (2× limit)
    expect(catalogCalls[1].limit).toBe(30); // the compensating fetch at max budget
  });

  it("the envelope contract is unchanged by a failed OFF (keys + count arithmetic)", async () => {
    const { body } = await getBody("/api/food-search?q=butter");
    expect(Object.keys(body).sort()).toEqual(
      ["catalogCount", "count", "localCount", "nextOffset", "offCount", "results", "totalLocal"].sort(),
    );
    expect(body.count).toBe(body.results.length);
    expect(body.count).toBe(body.localCount + body.catalogCount + body.offCount);
  });
});

// ────────────────────────────────────────────────────────────────────────────
// (2) «صفر مهلات معلقة» — the closed window
// ────────────────────────────────────────────────────────────────────────────

describe("F1-ج (2) — the strict closed timeout (zero pending timeouts)", () => {
  it("the window is exactly 2500ms: at 2499ms the OFF call is still pending; at 2500ms the abort frees the response", async () => {
    const mod = await import("@/app/api/food-search/route");
    // healthy baseline with real timers
    vi.stubGlobal("fetch", offHealthy());
    const healthy = await mod.GET(req("http://localhost/api/food-search?q=butter"));
    const healthyBody = await healthy.json();

    vi.useFakeTimers();
    try {
      vi.stubGlobal("fetch", offHanging());
      let settled = false;
      const p = mod.GET(req("http://localhost/api/food-search?q=butter"));
      p.then(() => {
        settled = true;
      }).catch(() => {});
      await vi.advanceTimersByTimeAsync(2499);
      expect(settled).toBe(false); // still inside the window — no early abort
      await vi.advanceTimersByTimeAsync(1); // the deadline fires
      const res = await p;
      const body = await res.json();
      expect(body.localCount).toBe(healthyBody.localCount);
      expect(localPageOf(body)).toEqual(localPageOf(healthyBody));
      expect(body.offCount).toBe(0);
      // the closed window left NOTHING pending
      expect(vi.getTimerCount()).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });

  it("a headers-fast BODY-HANGING response is aborted at the same deadline (the window covers the body, not just connect)", async () => {
    const mod = await import("@/app/api/food-search/route");
    vi.useFakeTimers();
    try {
      vi.stubGlobal("fetch", offBodyDripping());
      const p = mod.GET(req("http://localhost/api/food-search?q=butter"));
      await vi.advanceTimersByTimeAsync(2500);
      const res = await p;
      const body = await res.json();
      expect(res.status).toBe(200);
      expect(body.localCount).toBeGreaterThan(0);
      expect(body.offCount).toBe(0); // the body never arrived → failed → no OFF rows
      expect(vi.getTimerCount()).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });

  it("zero pending timers after EVERY outcome (healthy 200 / 503 / deadline)", async () => {
    const mod = await import("@/app/api/food-search/route");
    vi.useFakeTimers();
    try {
      // healthy 200: the finally-clear is the only thing that can zero the count
      vi.stubGlobal("fetch", offHealthy());
      await mod.GET(req("http://localhost/api/food-search?q=butter")).then((r) => r.json());
      expect(vi.getTimerCount()).toBe(0);
      // 503
      vi.stubGlobal("fetch", off503());
      await mod.GET(req("http://localhost/api/food-search?q=butter")).then((r) => r.json());
      expect(vi.getTimerCount()).toBe(0);
      // the deadline
      vi.stubGlobal("fetch", offHanging());
      const p = mod.GET(req("http://localhost/api/food-search?q=butter"));
      await vi.advanceTimersByTimeAsync(2500);
      await p.then((r) => r.json());
      expect(vi.getTimerCount()).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });
});

// ────────────────────────────────────────────────────────────────────────────
// The catalog fallback («fallback للكتالوج عند فشل OFF»)
// ────────────────────────────────────────────────────────────────────────────

describe("F1-ج — the catalog fallback when OFF fails", () => {
  it("a FAILED OFF widens the catalog cap to the budget + fires ONE compensating fetch, deduped (never a duplicate row)", async () => {
    seedCatalog();
    // OFF is transport-dead (the beforeEach default) — limit defaults to 10
    const { body } = await getBody("/api/food-search?q=butter");
    // budget = min(30, 2×10) = 20 → first fetch returns rows 0-19 (12 dups
    // + 8 unique) → dedup keeps 8 < the widened cap 20 → the compensating
    // fetch at budget 30 returns all 30 → dedup keeps 18 → cap 20 → 18.
    expect(body.catalogCount).toBe(18);
    // exactly two catalog calls, budgets exposed: 20 then 30
    expect(catalogCalls.map((c) => c.limit)).toEqual([20, 30]);
    // the non-duplicate merge law holds in the fallback path: NONE of the
    // 12 library-duplicating rows leaked into the response
    const dupNames = new Set(FOODS.slice(0, 12).map((f) => f.nameEn));
    const catalogRows = body.results.filter((r: Row) => r.source === "catalog");
    expect(catalogRows.some((r: Row) => dupNames.has(r.name))).toBe(false);
    // the bounded envelope: local ≤ limit + catalog ≤ budget — never more
    // rows than a healthy three-layer page
    expect(body.localCount + body.catalogCount).toBeLessThanOrEqual(10 + 20);
    expect(body.offCount).toBe(0);
  });

  it("a HEALTHY OFF keeps the historical cap: catalogCount ≤ limit, exactly ONE catalog call (no compensating fetch)", async () => {
    seedCatalog();
    vi.stubGlobal("fetch", offHealthy());
    const { body } = await getBody("/api/food-search?q=butter");
    expect(body.offCount).toBe(1);
    // same data, OFF healthy → cap = page limit 10 → the 8 deduped survivors
    expect(body.catalogCount).toBe(8);
    expect(catalogCalls.map((c) => c.limit)).toEqual([20]); // NO second fetch
  });

  it("an honest empty 200 from OFF is NOT a failure: no fallback, the cap stays at the page limit", async () => {
    seedCatalog();
    vi.stubGlobal("fetch", offEmpty200());
    const { body } = await getBody("/api/food-search?q=butter");
    expect(body.offCount).toBe(0); // honest empty — no OFF rows
    expect(body.catalogCount).toBe(8); // the historical cap, not the budget
    expect(catalogCalls.map((c) => c.limit)).toEqual([20]); // no compensation
  });

  it("a short query (<3 chars) SKIPS OFF entirely — no OFF request, no off metric (skipped is not failed)", async () => {
    const calls: Array<string> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation((url: string) => {
        calls.push(url);
        return Promise.resolve({ ok: true, json: async () => ({ products: [] }) });
      }),
    );
    const { res, body } = await getBody("/api/food-search?q=ab");
    expect(calls.length).toBe(0); // OFF was never even asked
    expect(body.offCount).toBe(0);
    expect(body.catalogCount).toBe(0);
    expect(res.headers.get("Server-Timing") ?? "").not.toMatch(/off;dur=/);
  });

  it("offset>0 pages stay local-only — no OFF call, no catalog call (the historical pagination law)", async () => {
    seedCatalog();
    const calls: Array<string> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation((url: string) => {
        calls.push(url);
        return Promise.resolve({ ok: true, json: async () => ({ products: [] }) });
      }),
    );
    const { body } = await getBody("/api/food-search?q=butter&limit=3&offset=3");
    expect(body.results.every((r: Row) => r.source === "local")).toBe(true);
    expect(body.catalogCount).toBe(0);
    expect(body.offCount).toBe(0);
    expect(calls.length).toBe(0);
    expect(catalogCalls.length).toBe(0);
  });
});

// ────────────────────────────────────────────────────────────────────────────
// The UA policy + the measurement surface
// ────────────────────────────────────────────────────────────────────────────

describe("F1-ج — the UA policy and the Server-Timing surface", () => {
  it("the OFF request carries the EXACT historical User-Agent + Accept headers (the bot-shield law, verbatim)", async () => {
    const capture: Array<{ url: string; headers: Record<string, string> }> = [];
    vi.stubGlobal("fetch", offHealthy(capture));
    await getBody("/api/food-search?q=butter");
    expect(capture.length).toBe(1);
    expect(capture[0].url).toContain("world.openfoodfacts.org/api/v2/search");
    expect(capture[0].headers["User-Agent"]).toBe(EXPECTED_UA);
    expect(capture[0].headers["Accept"]).toBe("application/json");
  });

  it("Server-Timing: local/external/total always; off;dur when OFF ran; fallback;dur only when the compensating fetch fired", async () => {
    seedCatalog();
    // healthy OFF → off metric present, no fallback metric
    vi.stubGlobal("fetch", offHealthy());
    const healthy = await getBody("/api/food-search?q=butter");
    const ht = healthy.res.headers.get("Server-Timing") ?? "";
    expect(ht).toMatch(/local;dur=\d+/);
    expect(ht).toMatch(/external;dur=\d+/);
    expect(ht).toMatch(/total;dur=\d+/);
    expect(ht).toMatch(/off;dur=\d+/);
    expect(ht).not.toMatch(/fallback;dur=/);

    // failed OFF (transport) with a dedup-starved catalog → the
    // compensating fetch fires → the fallback metric appears, and the off
    // metric carries the externally observable ;desc="failed" flag
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline-test")));
    const failed = await getBody("/api/food-search?q=butter");
    const ft = failed.res.headers.get("Server-Timing") ?? "";
    expect(ft).toMatch(/off;dur=\d+;desc="failed"/);
    expect(ft).toMatch(/fallback;dur=\d+/);
    expect(ft).toMatch(/total;dur=\d+/);
  });
});
