import { describe, it, expect, vi, beforeEach } from "vitest";

/**
 * F-12 / E-13-residual (SITE-REVIEW-STAMP-RPC-2026-12-15 — the third
 * corrective round of the 2026-12-15 site review, owner order on commit
 * 6cb64121): the atomic server-side CAS suite for stampQueueBundleField.
 *
 * The F-11 round (§12) left a residual window: the verify-before-write
 * guard is NOT an atomic CAS — a concurrent writer landing between the
 * guard read and the id-filtered write was still silently clobbered. The
 * fix is the migration-0149 RPC (public.stamp_queue_bundle_cas): the
 * base-match check and the merge write are ONE UPDATE statement inside
 * the database, with the bundle bytes riding the POST body (never the
 * URL — the F-2 414 law holds structurally).
 *
 * The mock below models the RPC FAITHFULLY as an atomic CAS against the
 * in-memory row: the match-check and the write are one step, and the
 * race hook fires BEFORE the check evaluates — i.e. the concurrent
 * writer lands AFTER the client's base read and BEFORE the write
 * executes, the exact window this round must prove can no longer lose
 * a writer's data.
 *
 *   1. Repair stamp: a concurrent update inside the window → the stale
 *      CAS is REJECTED (nothing written), the marker re-merges onto the
 *      NEWER value — BOTH writers' data survives.
 *   2. The same window race for the coach stamp (fresh base read).
 *   3. The raced value ALREADY carries this stamp's effect (an
 *      in-flight duplicate) → done, ZERO writes — the repairLoop
 *      counter cannot double-count through the atomic path either.
 *   4. NULL-bundle CAS rides the RPC atomically (p_expected = null).
 *   5. NULL-bundle CAS LOST on the RPC (a bundle was created inside
 *      the window) → re-read fresh and merge, never overwrite.
 *   6. Replace-writer lands AFTER the RPC win (before the verify read)
 *      → retry re-stamps onto the fresh value (F-2 semantics kept).
 *   7. Merge-writer PRESERVED the marker after the win → NO re-stamp.
 *   8. EVERY window contested → ZERO writes applied + the LOUD warn;
 *      the last racing writer's value sits untouched.
 *   9. Row vanishes inside the window → warn + ZERO writes (the atomic
 *      rejection reports a clean loss, the raced read finds no row).
 *  10. RPC unavailable (PGRST202 — migration not applied / cold schema
 *      cache) → degrades LOUDLY to the F-11 guarded client write; the
 *      stamp still lands; the 414 canary holds.
 *  11. RPC unavailable + NULL bundle → falls back to the atomic .is()
 *      NULL-CAS exactly as designed (ART-16 preserved).
 */

// ── in-memory queue row + captured chains ────────────────────────────
type Row = Record<string, unknown>;
let ROW: { article_bundle: string | null } | null = null;
let READ_ERR: string | null = null;
const UPDATE_WRITES: Array<Row> = [];
/** every filter that rode a URL chain: (column, value, chain) */
const FILTERS: Array<{ column: string; value: unknown; chain: "update" | "select" }> = [];
/** "atomic" — the CAS is evaluated against ROW (a true one-step CAS);
 *  "error" — PGRST202 (function missing) → the client degrades. */
let RPC_MODE: "atomic" | "error" = "atomic";
/** every CAS attempt the client made: (expected, next) */
const RPC_CALLS: Array<{ expected: string | null; next: string }> = [];
/** the p_next values the atomic CAS actually APPLIED (the wins) */
const RPC_WINS: Array<string> = [];
let rpcCalls = 0;
/** fires ONCE at the Nth rpc call, BEFORE the CAS condition evaluates —
 *  the concurrent writer lands INSIDE the read→write window (after the
 *  base read, before the write executes). */
let ON_RPC: (() => void) | null = null;
let ON_RPC_AT = 1;
/** fires ONCE at the Nth .from() maybeSingle read (base/guard/raced/
 *  verify) — for writers landing around an applied write. */
let ON_READ: (() => void) | null = null;
let ON_READ_AT = 1;
let readCalls = 0;
/** NULL-CAS outcome switch for the FALLBACK path: false = a racing
 *  writer created a bundle under the .is(null) claim (0 rows updated). */
let NULL_CAS_WINS = true;

vi.mock("@/lib/supabase/admin", () => ({
  isSupabaseAdminConfigured: true,
  supabaseAdmin: {
    // F-12: the migration-0149 RPC, modeled as a faithful atomic CAS —
    // the match-check and the write are ONE step against the row store.
    rpc: vi.fn((fn: string, args: Record<string, unknown>) => {
      if (fn !== "stamp_queue_bundle_cas" || RPC_MODE === "error") {
        const msg = fn !== "stamp_queue_bundle_cas"
          ? `function public.${fn} does not exist`
          : "PGRST202: Could not find the function public.stamp_queue_bundle_cas in the schema cache";
        return Promise.resolve({ data: null, error: { message: msg } });
      }
      rpcCalls++;
      if (ON_RPC && rpcCalls === ON_RPC_AT) {
        const hook = ON_RPC;
        ON_RPC = null; // one-shot: the race lands inside the window
        hook();
      }
      const expected = (args.p_expected as string | null) ?? null;
      RPC_CALLS.push({ expected, next: args.p_next as string });
      const current = ROW ? ROW.article_bundle : null;
      if (!ROW || current !== expected) {
        // the atomic rejection: NOTHING is written — the concurrent
        // writer's bytes are untouchable by this caller
        return Promise.resolve({ data: false, error: null });
      }
      RPC_WINS.push(args.p_next as string);
      ROW = { article_bundle: args.p_next as string };
      return Promise.resolve({ data: true, error: null });
    }),
    from: vi.fn(() => {
      const fireReadHook = () => {
        readCalls++;
        if (ON_READ && readCalls === ON_READ_AT) {
          const hook = ON_READ;
          ON_READ = null; // one-shot
          hook();
        }
      };
      const selectChain: Record<string, unknown> = {
        select: () => selectChain,
        eq: (column: string, value: unknown) => {
          FILTERS.push({ column, value, chain: "select" });
          return selectChain;
        },
        is: (column: string, value: unknown) => {
          FILTERS.push({ column, value, chain: "select" });
          return selectChain;
        },
        order: () => selectChain,
        limit: async () => ({ data: ROW ? [ROW] : [], error: null }),
        maybeSingle: async () => {
          fireReadHook();
          if (READ_ERR) return { data: null, error: { message: READ_ERR } };
          return { data: ROW ? { article_bundle: ROW.article_bundle } : null, error: null };
        },
        update: (payload: Row) => {
          UPDATE_WRITES.push(payload);
          if ("article_bundle" in payload) {
            ROW = { article_bundle: (payload.article_bundle as string | null) ?? null };
          }
          return updateChain;
        },
      };
      const updateChain: Record<string, unknown> = {
        eq: (column: string, value: unknown) => {
          FILTERS.push({ column, value, chain: "update" });
          return updateChain;
        },
        is: (column: string, value: unknown) => {
          FILTERS.push({ column, value, chain: "update" });
          return updateChain;
        },
        select: () => updateChain,
        maybeSingle: async () => ({ data: NULL_CAS_WINS ? { id: "row" } : null, error: null }),
        // the string-bundle write is awaited directly after .eq("id")
        then: (onOk: unknown, onErr: unknown) =>
          Promise.resolve({ error: null }).then(
            onOk as (v: unknown) => unknown,
            onErr as (e: unknown) => unknown,
          ),
      };
      return selectChain;
    }),
  },
}));

import {
  stampQueueRowRepairDirective,
  markQueueRowCoachRequested,
  parseBundleRepairLoop,
} from "@/lib/blog-queue";

/** a bundle far past any safe URI length — the exact production shape */
const BIG = JSON.stringify({
  outline: { title: "T" },
  research0: { keywords: ["k1", "k2"] },
  content: "x".repeat(40_000),
});

beforeEach(() => {
  vi.clearAllMocks();
  ROW = null;
  READ_ERR = null;
  UPDATE_WRITES.length = 0;
  FILTERS.length = 0;
  RPC_MODE = "atomic";
  RPC_CALLS.length = 0;
  RPC_WINS.length = 0;
  rpcCalls = 0;
  ON_RPC = null;
  ON_RPC_AT = 1;
  ON_READ = null;
  ON_READ_AT = 1;
  readCalls = 0;
  NULL_CAS_WINS = true;
});

/** the shared URI canary: RPC args ride the POST body, so every filter
 *  that ever rode a URL chain must stay short, and NO non-null
 *  article_bundle filter may exist anywhere (the 414 pattern). */
function expectUriCanary() {
  for (const f of FILTERS) {
    expect(String(f.value ?? "").length).toBeLessThanOrEqual(1024);
  }
  expect(
    FILTERS.filter((f) => f.column === "article_bundle" && f.value != null),
  ).toEqual([]);
}

// ═══════════════════════════════════════════════════════════════
// 1 + 2 — THE window: a concurrent update lands between the base read
// and the write → the atomic CAS REJECTS the stale bytes (no clobber)
// ═══════════════════════════════════════════════════════════════

describe("F-12: the atomic RPC CAS — the read→write window is closed", () => {
  it("a concurrent update inside the window is NEVER clobbered: the CAS rejects the stale bytes, the marker merges onto the NEWER value — BOTH writers survive", async () => {
    ROW = { article_bundle: BIG };
    // The race lands INSIDE the window — after the (pre-read) base read,
    // before the write executes — exactly where F-11's guard could still
    // be beaten.
    ON_RPC = () => {
      const raced = { ...JSON.parse(BIG), heroImage: "raced-newer" };
      ROW = { article_bundle: JSON.stringify(raced) };
    };
    await stampQueueRowRepairDirective("row-1", "p2-content", BIG);
    // attempt 0's CAS was REJECTED atomically (nothing written over the
    // racing writer), attempt 1 merged onto the raced value and won
    expect(RPC_WINS).toHaveLength(1);
    // the ONLY applied write was built on the RACED value — never on the
    // stale BIG snapshot (the pre-F-12 code clobbered heroImage here)
    expect(JSON.parse(RPC_WINS[0] ?? "{}").heroImage).toBe("raced-newer");
    // ZERO client-side .from() writes — the fallback never fired
    expect(UPDATE_WRITES).toHaveLength(0);
    const persisted = JSON.parse(String(ROW?.article_bundle));
    expect(persisted.heroImage).toBe("raced-newer"); // their data survived
    expect(persisted.repairLoop.directives).toBe(1); // our marker survived
    // the 40KB base rode the POST body (p_expected), never a URL filter
    expect(RPC_CALLS[0]?.expected).toBe(BIG);
    expectUriCanary();
  });

  it("same window race for the coach stamp (fresh base read): the raced value survives and coachRequested lands on it", async () => {
    ROW = { article_bundle: BIG };
    ON_RPC = () => {
      const raced = { ...JSON.parse(BIG), heroImage: "raced-newer" };
      ROW = { article_bundle: JSON.stringify(raced) };
    };
    await markQueueRowCoachRequested("row-1");
    expect(RPC_WINS).toHaveLength(1);
    expect(UPDATE_WRITES).toHaveLength(0);
    expect(JSON.parse(RPC_WINS[0] ?? "{}").heroImage).toBe("raced-newer");
    const persisted = JSON.parse(String(ROW?.article_bundle));
    expect(persisted.heroImage).toBe("raced-newer"); // their data survived
    expect(persisted.coachRequested).toBe(true); // our marker survived
    expectUriCanary();
  });

  it("the raced value ALREADY carries this stamp's effect (an in-flight duplicate) → done, ZERO writes — the counter cannot double-count through the atomic path", async () => {
    ROW = { article_bundle: BIG };
    ON_RPC = () => {
      // an earlier identical repair directive raced in inside the window
      const raced = {
        ...JSON.parse(BIG),
        repairLoop: { directives: 1, lastTarget: "p2-content", lastAt: new Date().toISOString() },
      };
      ROW = { article_bundle: JSON.stringify(raced) };
    };
    await stampQueueRowRepairDirective("row-1", "p2-content", BIG);
    expect(RPC_WINS).toHaveLength(0); // predicate said done — no re-stamp
    expect(UPDATE_WRITES).toHaveLength(0);
    expect(parseBundleRepairLoop(ROW?.article_bundle ?? null)?.directives).toBe(1); // NOT 2
  });

  it("row vanishes inside the window → the atomic rejection reports a clean loss, the raced read finds nothing → warn + ZERO writes (never a blind write)", async () => {
    ROW = { article_bundle: BIG };
    ON_RPC = () => {
      ROW = null; // the row is gone inside the window
    };
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      await stampQueueRowRepairDirective("row-1", "p2-content", BIG);
      expect(RPC_WINS).toHaveLength(0);
      expect(UPDATE_WRITES).toHaveLength(0);
      expect(warn).toHaveBeenCalledWith(
        expect.stringContaining("vanished before write (attempt 1)"),
      );
    } finally {
      warn.mockRestore();
    }
  });
});

// ═══════════════════════════════════════════════════════════════
// 4 + 5 — the NULL-bundle CAS rides the RPC atomically
// ═══════════════════════════════════════════════════════════════

describe("F-12: the NULL-bundle CAS via the RPC", () => {
  it("first stamp on a NULL bundle wins atomically — ONE rpc (p_expected = null), ZERO client writes", async () => {
    ROW = { article_bundle: null };
    await stampQueueRowRepairDirective("row-1", "p2-content", null);
    expect(RPC_WINS).toHaveLength(1);
    expect(UPDATE_WRITES).toHaveLength(0);
    expect(RPC_CALLS[0]?.expected).toBeNull(); // the atomic NULL-CAS
    expect(parseBundleRepairLoop(ROW?.article_bundle ?? null)?.directives).toBe(1);
    expectUriCanary();
  });

  it("LOST null race (a writer created a bundle inside the window) → re-read fresh and MERGE, never overwrite", async () => {
    ROW = { article_bundle: null };
    ON_RPC = () => {
      // the racing writer's bundle lands right after our claim fails
      ROW = { article_bundle: JSON.stringify({ outline: { title: "raced" }, content: "c" }) };
    };
    await stampQueueRowRepairDirective("row-1", "p2-content", null);
    expect(RPC_WINS).toHaveLength(1);
    expect(UPDATE_WRITES).toHaveLength(0);
    const persisted = JSON.parse(String(ROW?.article_bundle));
    expect(persisted.outline).toEqual({ title: "raced" }); // their data survived
    expect(persisted.repairLoop.directives).toBe(1); // our marker survived
  });
});

// ═══════════════════════════════════════════════════════════════
// 6 + 7 + 8 — the post-win races (F-2 semantics preserved through RPC)
// ═══════════════════════════════════════════════════════════════

describe("F-12: post-win race handling (verify semantics kept)", () => {
  it("replace-writer ERASED the marker (between the RPC win and the verify read) → retry re-stamps onto the fresh value", async () => {
    ROW = { article_bundle: BIG };
    // read 1 = the verify read of attempt 0 (the pre-read BIG rode the
    // CAS; the eraser lands AFTER our win, before our verify)
    ON_READ_AT = 1;
    ON_READ = () => {
      ROW = { article_bundle: JSON.stringify({ outline: { title: "replaced" } }) };
    };
    await stampQueueRowRepairDirective("row-1", "p2-content", BIG);
    expect(RPC_WINS).toHaveLength(2); // attempt 0 won, verify saw the eraser, attempt 1 re-stamped
    expect(UPDATE_WRITES).toHaveLength(0);
    const persisted = JSON.parse(String(ROW?.article_bundle));
    expect(persisted.outline).toEqual({ title: "replaced" });
    expect(persisted.repairLoop.directives).toBe(1);
  });

  it("merge-writer PRESERVED the marker after the win → NO re-stamp (the counter cannot double-count)", async () => {
    ROW = { article_bundle: BIG };
    ON_READ_AT = 1; // the phase writer lands at the verify read (after our win)
    ON_READ = () => {
      // a phase writer re-spread our WRITTEN bundle (marker already in)
      // and replaced content, landing at the VERIFY read
      const merged = { ...JSON.parse(String(ROW?.article_bundle)), content: "phase-added" };
      ROW = { article_bundle: JSON.stringify(merged) };
    };
    await stampQueueRowRepairDirective("row-1", "p2-content", BIG);
    expect(RPC_WINS).toHaveLength(1); // predicate said done — no second write
    expect(UPDATE_WRITES).toHaveLength(0);
    const persisted = JSON.parse(String(ROW?.article_bundle));
    expect(persisted.repairLoop.directives).toBe(1); // NOT 2
    expect(persisted.content).toBe("phase-added");
  });

  it("EVERY window contested (a newer writer lands inside every CAS) → ZERO writes applied + the LOUD warn (never a silent overwrite)", async () => {
    ROW = { article_bundle: BIG };
    const race = () => {
      // a NEWER distinct value lands before EVERY CAS evaluation — the
      // read→write window is contested on all three attempts
      ROW = { article_bundle: JSON.stringify({ outline: { title: "raced" }, seq: rpcCalls }) };
      ON_RPC = race; // re-arm at the next CAS position
      ON_RPC_AT = rpcCalls + 1;
    };
    ON_RPC = race;
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      await stampQueueRowRepairDirective("row-1", "p2-content", BIG);
      expect(RPC_WINS).toHaveLength(0); // stale bytes were never written
      expect(UPDATE_WRITES).toHaveLength(0);
      expect(warn).toHaveBeenCalledWith(
        expect.stringContaining("3 CAS attempts lost on row-1"),
      );
      // the last concurrent writer's value sits untouched on the row
      const persisted = JSON.parse(String(ROW?.article_bundle));
      expect(persisted.seq).toBe(3);
      expect(persisted.repairLoop).toBeUndefined();
    } finally {
      warn.mockRestore();
    }
  });
});

// ═══════════════════════════════════════════════════════════════
// 10 + 11 — RPC unavailable → the LOUD degrade to the F-11 client path
// ═══════════════════════════════════════════════════════════════

describe("F-12: RPC unavailable → the F-11 guarded fallback", () => {
  it("PGRST202 (migration not applied / cold schema cache) → degrades LOUDLY once, the guarded write still lands, the 414 canary holds", async () => {
    ROW = { article_bundle: BIG };
    RPC_MODE = "error";
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      await stampQueueRowRepairDirective("row-1", "p2-content", BIG);
      // the F-11 client path wrote once (guard read → write → verify)
      expect(UPDATE_WRITES).toHaveLength(1);
      const persisted = JSON.parse(String(UPDATE_WRITES[0]?.article_bundle));
      expect(persisted.repairLoop.directives).toBe(1);
      expect(persisted.outline).toEqual({ title: "T" });
      // the degrade was LOUD (exactly one wasted rpc round trip)
      expect(warn).toHaveBeenCalledWith(
        expect.stringContaining("rpc degraded to the guarded write (attempt 1)"),
      );
      expectUriCanary();
    } finally {
      warn.mockRestore();
    }
  });

  it("PGRST202 + NULL bundle → falls back to the atomic .is() NULL-CAS exactly as designed (ART-16 preserved)", async () => {
    ROW = { article_bundle: null };
    RPC_MODE = "error";
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      await stampQueueRowRepairDirective("row-1", "p2-content", null);
      expect(UPDATE_WRITES).toHaveLength(1); // the .is() CAS wrote
      expect(parseBundleRepairLoop(ROW?.article_bundle ?? null)?.directives).toBe(1);
      expect(warn).toHaveBeenCalledWith(
        expect.stringContaining("rpc degraded to the guarded write (attempt 1)"),
      );
      expectUriCanary();
    } finally {
      warn.mockRestore();
    }
  });
});
