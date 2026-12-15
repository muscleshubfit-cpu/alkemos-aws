import { describe, it, expect, vi, beforeEach } from "vitest";

/**
 * F-2 / E-03 (SITE-REVIEW-INDEPENDENT-2026-12-15 — owner closure order
 * 2026-12-15): the 414 Request-URI Too Large regression suite for the
 * article_bundle stamps.
 *
 * Production root cause (run #49421606969): stampQueueBundleField passed
 * the ENTIRE bundle bytes as a PostgREST URL filter
 * (.eq("article_bundle", <tens of KB>)) — filters are URL-only, so the
 * request line blew past Cloudflare's URI budget and the marker NEVER
 * landed. These tests pin the rebuilt write path:
 *
 *   1. URI CANARY (M1-1): every filter VALUE that rides an update/read
 *      chain must stay short (≤ 1024 chars) — the old pattern (a ~40KB
 *      bundle in .eq) fails this instantly. A non-null article_bundle
 *      filter is rejected outright.
 *   2. String-bundle write → short id-only write + verify read → done
 *      (one update, siblings preserved, marker stamped).
 *   3. NULL-bundle CAS (.is) → atomic win without any URI risk.
 *   4. NULL-bundle CAS lost → re-read fresh → merge (never overwrite).
 *   5. Replace-writer race (marker erased between write and verify) →
 *      retry re-stamps on the fresh value (converges, marker survives).
 *   6. Merge-writer race (phase writer re-spread the bundle and KEPT the
 *      marker) → NO re-stamp — the repairLoop counter cannot
 *      double-count.
 *   7. 3 lost attempts → 3 writes + the LOUD warn (never a silent erase).
 *   8. markQueueRowCoachRequested carries the same verify predicate.
 *   9. F-11/E-13 (SITE-REVIEW-STAMP-RACE-2026-12-16): the READ→WRITE
 *      window guard — a concurrent update landing between the base read
 *      and the write ABORTS the stale write; the marker re-merges onto
 *      the NEWER value (its data is never overwritten), a raced-in
 *      duplicate stamp that already carries the effect means done (the
 *      repairLoop counter cannot double-count), a row that keeps racing
 *      on every attempt writes NOTHING and ends in the LOUD warn, and a
 *      vanished row at the guard writes NOTHING (never a blind write).
 */

// ── in-memory queue row + captured chains ────────────────────────────
type Row = Record<string, unknown>;
let ROW: { article_bundle: string | null } | null = null;
let READ_ERR: string | null = null;
const UPDATE_WRITES: Array<Row> = [];
/** every filter that rode a URL chain: (column, value, chain) */
const FILTERS: Array<{ column: string; value: unknown; chain: "update" | "select" }> = [];
/** fires ONCE on the Nth maybeSingle read. F-11 added a pre-write guard
 *  read, so the string-path read order is: preRead attempt → guard read
 *  → [write] → verify read; fresh-base attempts (attempt ≥ 1, or the
 *  coach stamp) add one base read first. In practice: with a pre-read
 *  bundle (the repair stamp) read 1 = guard, read 2 = verify; WITHOUT a
 *  pre-read (the coach stamp) read 1 = base, read 2 = guard, read 3 =
 *  verify. Tests with an initial read use ON_VERIFY_AT accordingly. */
let ON_VERIFY: (() => void) | null = null;
let ON_VERIFY_AT = 1;
let maybeSingleCalls = 0;
/** NULL-CAS outcome switch: false = a racing writer created a bundle
 *  under the .is(null) claim (0 rows updated). */
let NULL_CAS_WINS = true;

vi.mock("@/lib/supabase/admin", () => ({
  isSupabaseAdminConfigured: true,
  supabaseAdmin: {
    from: vi.fn(() => {
      const fireVerifyHook = () => {
        maybeSingleCalls++;
        if (ON_VERIFY && maybeSingleCalls === ON_VERIFY_AT) {
          const hook = ON_VERIFY;
          ON_VERIFY = null; // one-shot: the race lands before our read
          hook();
        }
      };
      const selectChain: Record<string, unknown> = {
        select: () => selectChain,
        eq: (column: string, value: unknown) => {
          FILTERS.push({ column, value, chain: "select" });
          return selectChain;
        },
        gte: (column: string, value: unknown) => {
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
          fireVerifyHook();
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
  ON_VERIFY = null;
  ON_VERIFY_AT = 1;
  maybeSingleCalls = 0;
  NULL_CAS_WINS = true;
});

// ═══════════════════════════════════════════════════════════════
// 1 + 2 — the happy path AND the URI canary (one scenario, both laws)
// ═══════════════════════════════════════════════════════════════

describe("F-2/E-03: string-bundle stamp — short write + verify read", () => {
  it("stamps a 40KB bundle in ONE update, preserving siblings, with NO large filter on any URL chain", async () => {
    ROW = { article_bundle: BIG };
    await stampQueueRowRepairDirective("row-1", "p2-content", BIG);
    // one write, marker merged onto the full bundle
    expect(UPDATE_WRITES).toHaveLength(1);
    const persisted = JSON.parse(String(UPDATE_WRITES[0]?.article_bundle));
    expect(persisted.outline).toEqual({ title: "T" });
    expect(persisted.repairLoop.directives).toBe(1);
    // the row now carries the marker (the verify read confirmed our bytes)
    expect(parseBundleRepairLoop(ROW?.article_bundle ?? null)?.directives).toBe(1);
    // URI CANARY: every filter value stayed short — the pre-fix code pushed
    // the whole 40KB bundle through .eq("article_bundle", ...) here
    expect(FILTERS.length).toBeGreaterThan(0);
    for (const f of FILTERS) {
      expect(String(f.value ?? "").length).toBeLessThanOrEqual(1024);
    }
    // and NO non-null article_bundle filter ever rode a URL
    expect(
      FILTERS.filter((f) => f.column === "article_bundle" && f.value != null),
    ).toEqual([]);
  });

  it("verify read mismatch with an UNPARSEABLE fresh value → retries (start-fresh) and converges", async () => {
    ROW = { article_bundle: BIG };
    ON_VERIFY_AT = 2; // the racing garbage lands at the VERIFY read (the guard is read 1)
    ON_VERIFY = () => {
      ROW = { article_bundle: "{{{not json" };
    };
    await stampQueueRowRepairDirective("row-1", "p4-review", BIG);
    // attempt 1 wrote (BIG+marker), the verify read saw garbage; attempt 2
    // re-read garbage → start-fresh stamp → write → verify sees our bytes
    expect(UPDATE_WRITES).toHaveLength(2);
    expect(parseBundleRepairLoop(ROW?.article_bundle ?? null)?.directives).toBe(1);
  });
});

// ═══════════════════════════════════════════════════════════════
// 3 + 4 — the NULL-bundle CAS (kept atomic, tiny filter)
// ═══════════════════════════════════════════════════════════════

describe("F-2/E-03: NULL-bundle CAS", () => {
  it("first stamp on a NULL bundle wins the .is() CAS — one write", async () => {
    ROW = { article_bundle: null };
    await stampQueueRowRepairDirective("row-1", "p2-content", null);
    expect(UPDATE_WRITES).toHaveLength(1);
    expect(parseBundleRepairLoop(ROW?.article_bundle ?? null)?.directives).toBe(1);
    // the CAS filter is a few bytes (null), never a 414 source
    for (const f of FILTERS) {
      expect(String(f.value ?? "").length).toBeLessThanOrEqual(1024);
    }
  });

  it("LOST null race (a writer created a bundle under the claim) → re-read fresh and MERGE, never overwrite", async () => {
    ROW = { article_bundle: null };
    NULL_CAS_WINS = false;
    ON_VERIFY = () => {
      // the racing writer's bundle lands right after our claim fails
      ROW = { article_bundle: JSON.stringify({ outline: { title: "raced" }, content: "c" }) };
    };
    await stampQueueRowRepairDirective("row-1", "p2-content", null);
    // attempt 1 lost the CAS; attempt 2 read the raced bundle, merged the
    // marker onto it and verified
    expect(UPDATE_WRITES).toHaveLength(2);
    const persisted = JSON.parse(String(ROW?.article_bundle));
    expect(persisted.outline).toEqual({ title: "raced" }); // their content survived
    expect(persisted.repairLoop.directives).toBe(1); // our marker survived
  });
});

// ═══════════════════════════════════════════════════════════════
// 5 + 6 — the race semantics (retry vs no-retry)
// ═══════════════════════════════════════════════════════════════

describe("F-2/E-03: post-write race handling", () => {
  it("replace-writer ERASED the marker (between write and verify) → retry re-stamps on the fresh value", async () => {
    ROW = { article_bundle: BIG };
    ON_VERIFY_AT = 2; // fires at the verify read — AFTER our write landed
    ON_VERIFY = () => {
      ROW = { article_bundle: JSON.stringify({ outline: { title: "replaced" } }) };
    };
    await stampQueueRowRepairDirective("row-1", "p2-content", BIG);
    expect(UPDATE_WRITES).toHaveLength(2);
    const persisted = JSON.parse(String(ROW?.article_bundle));
    expect(persisted.outline).toEqual({ title: "replaced" });
    expect(persisted.repairLoop.directives).toBe(1);
  });

  it("merge-writer PRESERVED the marker → NO re-stamp (the counter cannot double-count)", async () => {
    ROW = { article_bundle: BIG };
    ON_VERIFY_AT = 2; // the phase writer lands at the VERIFY read (after our write)
    ON_VERIFY = () => {
      // a phase writer re-spread the bundle and kept our fresh marker
      const merged = { ...JSON.parse(String(ROW?.article_bundle)), content: "phase-added" };
      ROW = { article_bundle: JSON.stringify(merged) };
    };
    await stampQueueRowRepairDirective("row-1", "p2-content", BIG);
    expect(UPDATE_WRITES).toHaveLength(1); // predicate said done — no second write
    const persisted = JSON.parse(String(ROW?.article_bundle));
    expect(persisted.repairLoop.directives).toBe(1); // NOT 2
    expect(persisted.content).toBe("phase-added");
  });

  it("3 consecutive post-write replacements → 3 writes then the LOUD warn (never a silent erase)", async () => {
    ROW = { article_bundle: BIG };
    // The eraser lands AFTER each of our writes — at the verify read of
    // every attempt (read 2 = verify of attempt 0, then 5 and 8 = verify
    // of the fresh-base attempts 1 and 2).
    const plan = [5, 8];
    const replace = () => {
      ROW = { article_bundle: JSON.stringify({ outline: { title: "replaced" }, seq: maybeSingleCalls }) };
      const next = plan.shift();
      if (next) {
        ON_VERIFY = replace; // re-arm at the next verify position
        ON_VERIFY_AT = next;
      }
    };
    ON_VERIFY = replace;
    ON_VERIFY_AT = 2;
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      await stampQueueRowRepairDirective("row-1", "p2-content", BIG);
      expect(UPDATE_WRITES).toHaveLength(3);
      expect(warn).toHaveBeenCalledWith(
        expect.stringContaining("3 CAS attempts lost on row-1"),
      );
    } finally {
      warn.mockRestore();
    }
  });
});

// ═══════════════════════════════════════════════════════════════
// 8 — the coachRequested stamp rides the same machinery
// ═══════════════════════════════════════════════════════════════

describe("F-2/E-03: markQueueRowCoachRequested", () => {
  it("stamps onto an existing bundle and verifies (one write, short filters)", async () => {
    ROW = { article_bundle: BIG };
    await markQueueRowCoachRequested("row-1");
    expect(UPDATE_WRITES).toHaveLength(1);
    const persisted = JSON.parse(String(ROW?.article_bundle));
    expect(persisted.coachRequested).toBe(true);
    expect(persisted.outline).toEqual({ title: "T" });
    for (const f of FILTERS) {
      expect(String(f.value ?? "").length).toBeLessThanOrEqual(1024);
    }
  });

  it("merge-writer preserved coachRequested → no re-stamp", async () => {
    ROW = { article_bundle: BIG };
    // coach stamp reads: 1 = base, 2 = guard, 3 = verify — the phase
    // writer re-spread our WRITTEN bundle (coachRequested already in)
    // and added content, landing at the VERIFY read.
    ON_VERIFY_AT = 3;
    ON_VERIFY = () => {
      const merged = { ...JSON.parse(String(ROW?.article_bundle)), content: "phase-added" };
      ROW = { article_bundle: JSON.stringify(merged) };
    };
    await markQueueRowCoachRequested("row-1");
    expect(UPDATE_WRITES).toHaveLength(1);
    const persisted = JSON.parse(String(ROW?.article_bundle));
    expect(persisted.coachRequested).toBe(true);
    expect(persisted.content).toBe("phase-added");
  });

  it("unparseable pre-existing bundle → start-fresh stamp still lands (coachRequested precedent)", async () => {
    ROW = { article_bundle: "{{{not json" };
    await markQueueRowCoachRequested("row-1");
    expect(UPDATE_WRITES).toHaveLength(1);
    const persisted = JSON.parse(String(ROW?.article_bundle));
    expect(persisted.coachRequested).toBe(true);
  });
});

// ═══════════════════════════════════════════════════════════════
// 9 — F-11/E-13: the READ→WRITE window guard — a concurrent update
// landing between the base read and the write is NEVER overwritten
// ═══════════════════════════════════════════════════════════════

describe("F-11/E-13: read→write window guard", () => {
  it("a concurrent update lands BETWEEN the base read and the write → the stale write is ABORTED; the marker merges onto the NEWER value", async () => {
    ROW = { article_bundle: BIG };
    // read 1 = the guard (the pre-read BIG rode attempt 0): the racing
    // phase writer lands INSIDE the read→write window with NEWER data.
    ON_VERIFY = () => {
      const raced = { ...JSON.parse(BIG), heroImage: "raced-newer" };
      ROW = { article_bundle: JSON.stringify(raced) };
    };
    await stampQueueRowRepairDirective("row-1", "p2-content", BIG);
    // ONE write — built on the RACED value, never on the stale BIG
    // snapshot (the pre-F-11 code clobbered heroImage here and its verify
    // read saw our own bytes back and declared victory).
    expect(UPDATE_WRITES).toHaveLength(1);
    for (const w of UPDATE_WRITES) {
      expect(JSON.parse(String(w.article_bundle)).heroImage).toBe("raced-newer");
    }
    const persisted = JSON.parse(String(ROW?.article_bundle));
    expect(persisted.heroImage).toBe("raced-newer"); // the NEWER data survived
    expect(persisted.repairLoop.directives).toBe(1); // our marker survived too
    // URI canary still holds on the guarded path
    for (const f of FILTERS) {
      expect(String(f.value ?? "").length).toBeLessThanOrEqual(1024);
    }
  });

  it("same window for the coach stamp (no pre-read): base read → guard sees the newer value → merge onto it", async () => {
    ROW = { article_bundle: BIG };
    // coach stamp reads: 1 = base, 2 = guard — the race lands at the
    // guard, squarely inside the read→write window.
    ON_VERIFY_AT = 2;
    ON_VERIFY = () => {
      const raced = { ...JSON.parse(BIG), heroImage: "raced-newer" };
      ROW = { article_bundle: JSON.stringify(raced) };
    };
    await markQueueRowCoachRequested("row-1");
    expect(UPDATE_WRITES).toHaveLength(1);
    for (const w of UPDATE_WRITES) {
      expect(JSON.parse(String(w.article_bundle)).heroImage).toBe("raced-newer");
    }
    const persisted = JSON.parse(String(ROW?.article_bundle));
    expect(persisted.heroImage).toBe("raced-newer");
    expect(persisted.coachRequested).toBe(true);
  });

  it("the raced value ALREADY carries this stamp's effect (an in-flight duplicate) → done, ZERO writes — the counter cannot double-count", async () => {
    ROW = { article_bundle: BIG };
    ON_VERIFY = () => {
      // an earlier identical repair directive raced in inside the window
      const raced = {
        ...JSON.parse(BIG),
        repairLoop: { directives: 1, lastTarget: "p2-content", lastAt: new Date().toISOString() },
      };
      ROW = { article_bundle: JSON.stringify(raced) };
    };
    await stampQueueRowRepairDirective("row-1", "p2-content", BIG);
    expect(UPDATE_WRITES).toHaveLength(0); // predicate said done — no re-stamp
    expect(parseBundleRepairLoop(ROW?.article_bundle ?? null)?.directives).toBe(1);
  });

  it("row vanishes at the guard → warn + ZERO writes (never a blind write)", async () => {
    ROW = null; // the row is gone before the write — the caller still holds a pre-read bundle
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      await stampQueueRowRepairDirective("row-1", "p2-content", BIG);
      expect(UPDATE_WRITES).toHaveLength(0);
      expect(warn).toHaveBeenCalledWith(
        expect.stringContaining("vanished before write (attempt 1)"),
      );
    } finally {
      warn.mockRestore();
    }
  });

  it("EVERY attempt loses the read→write race → ZERO stale writes + the LOUD warn (never a silent overwrite)", async () => {
    ROW = { article_bundle: BIG };
    const race = () => {
      // a NEWER distinct value lands before EVERY read — the read→write
      // window is contested on all three attempts
      ROW = { article_bundle: JSON.stringify({ outline: { title: "raced" }, seq: maybeSingleCalls }) };
      ON_VERIFY = race; // re-arm
      ON_VERIFY_AT = maybeSingleCalls + 1;
    };
    ON_VERIFY = race;
    ON_VERIFY_AT = 1;
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      await stampQueueRowRepairDirective("row-1", "p2-content", BIG);
      expect(UPDATE_WRITES).toHaveLength(0); // stale bytes were never written
      expect(warn).toHaveBeenCalledWith(
        expect.stringContaining("3 CAS attempts lost on row-1"),
      );
      // the last concurrent writer's value sits untouched on the row
      const persisted = JSON.parse(String(ROW?.article_bundle));
      expect(persisted.seq).toBe(5);
      expect(persisted.repairLoop).toBeUndefined();
    } finally {
      warn.mockRestore();
    }
  });
});
