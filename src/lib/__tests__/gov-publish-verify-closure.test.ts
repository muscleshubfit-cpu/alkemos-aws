import { describe, it, expect } from "vitest";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { spawnSync } from "node:child_process";

/**
 * GOV-PUBLISH-CLOSURE-AUTOMATION canaries (owner order 2026-12-17 —
 * the permanent fix for the recurring class: after a successful
 * commit+push+green gates+production deploy, `worklog.md` kept
 * «Push status: pending-push» and `STATE.md` kept an OLDER commit as
 * «آخر كوميت متحقق منه»).
 *
 * The regression battery lives in
 * `scripts/gov/publish_verify_closure.py --selftest` (python3 is a
 * hard battery requirement here — the docs gates + this very bot run
 * python3, same precedent as the gsc-ar-weekly selftest pins). It
 * builds REAL git fixture repos + fixture evidence and asserts the
 * engine's file-level outcomes on BOTH sides of every failure mode:
 *
 *   S1  success          — pending entries closed + STATE advanced
 *   S2  push-failure     — an unpushed commit NEVER closes anything
 *   S3  gate-red         — loud abort, nothing closed, STATE untouched
 *   S4  deploy-verification-failure — STATE never claims an unverified
 *                          head (build-info ≠ SHA = no advance)
 *   S5  evidence-pending — NO closure before conclusions (the ORDER
 *                          law: push → gates → deploy → then writes)
 *   S6  idempotency      — rerun is a clean no-op (no double closure)
 *   S7  anti-lag         — STATE advances to the verified head even
 *                          with ZERO pending entries
 *   S8  docs-only head   — Phase-290 no-deploy law honored (build-info
 *                          stays ancestor-or-equal, wording says no
 *                          deploy was required)
 *   S9  superseded       — cancelled-run ancestor closes via the
 *                          verified head with honest wording
 *   S10 push-batch law   — a scheduled RED ride on an old commit (the
 *                          measured 6ef39f9e class) never blocks closure
 *   S11 BLOCKED-RED      — a task entry whose OWN push batch was red
 *                          (the live c4f4b0db class) stays pending
 *                          honestly + red-exits, WITHOUT jamming the
 *                          other closures or the STATE advance
 *   S12 self-exclusion   — the bot never waits on its own in-flight
 *                          check-run (the live run-50138819662 class)
 *   S13 automation       — a GOV-CLOSURE bot commit atop the verified
 *      exemption           task head reads CLEAN — no self-perpetuating
 *                          sync factory onto the bot's own commits
 *   S14 stale verdict    — a «stale» conclusion on the head batch is
 *                          a FAILURE that blocks closure (GATE-
 *                          CLASSIFICATION law: never a silent green)
 *   S15 unknown verdict  — any conclusion outside success/skipped/
 *                          neutral is a FAILURE that blocks closure
 *   S16 missing verdict  — a completed run with NO conclusion is
 *                          unadjudicated evidence — FAILURE, closure
 *                          blocked (incomplete data never closes)
 *   S17 entry-stale      — an entry whose own push batch was stale
 *                          stays pending honestly + loud exit, without
 *                          jamming the other closures or STATE
 *
 * These pins verify the ACTUAL engine behavior (spawned selftest), not
 * script-text presence — plus the workflow contract pins below.
 */

const read = (p: string) => readFileSync(resolve(process.cwd(), p), "utf8");
const SCRIPT_PATH = "scripts/gov/publish_verify_closure.py";
const WORKFLOW_PATH = ".github/workflows/publish-verify-closure.yml";

describe("GOV-CLOSURE bot — the close-on-green mechanism (M4-3/E-10)", () => {
  it("engine + companion workflow are committed at their law paths", () => {
    expect(existsSync(resolve(process.cwd(), SCRIPT_PATH))).toBe(true);
    expect(existsSync(resolve(process.cwd(), WORKFLOW_PATH))).toBe(true);
  });

  it("spawns the full regression battery — all 17 scenarios PASS", () => {
    const res = spawnSync("python3", [SCRIPT_PATH, "--selftest"], {
      cwd: process.cwd(),
      encoding: "utf8",
      timeout: 120_000,
    });
    expect(res.status).toBe(0);
    expect(res.stdout).toContain("ALL SCENARIOS PASS");
    // every scenario reports PASS — no silent skips
    const passes = res.stdout.match(/\[PASS\]/g) ?? [];
    expect(passes.length).toBe(17);
    // the exact regression classes the owner ordered covered — failure
    // paths included, not just the success case
    expect(res.stdout).toContain("S2 push-failure");
    expect(res.stdout).toContain("S3 gate-red");
    expect(res.stdout).toContain("S4 deploy-verification-failure");
    expect(res.stdout).toContain("S5 evidence-pending");
    expect(res.stdout).toContain("S6 idempotency");
    expect(res.stdout).toContain("S7 anti-lag");
    expect(res.stdout).toContain("S10 push-batch");
    expect(res.stdout).toContain("S11 BLOCKED-RED");
    expect(res.stdout).toContain("S12 self-exclusion");
    expect(res.stdout).toContain("S13 automation exemption");
    // the GATE-CLASSIFICATION law (owner order 2026-12-17): stale /
    // unknown / missing-verdict conclusions are failures that BLOCK
    // closure — never a silent green
    expect(res.stdout).toContain("S14 stale verdict");
    expect(res.stdout).toContain("S15 unknown conclusion");
    expect(res.stdout).toContain("S16 missing verdict");
    expect(res.stdout).toContain("S17 entry-stale");
  });

  it("workflow contract: triggers push(main)+schedule+dispatch, waits for gates", () => {
    const wf = read(WORKFLOW_PATH);
    expect(wf).toContain("on:");
    expect(wf).toMatch(/push:\s*\n\s*branches:\s*\[ main \]/);
    expect(wf).toContain("cron: '23 */3 * * *'");
    expect(wf).toContain("workflow_dispatch: {}");
    // the closure evidence wait — the engine never closes before the
    // push batch concludes
    expect(wf).toContain("--wait-minutes 40");
    // full history checkout — Task-ID → commit mapping greps git log
    expect(wf).toContain("fetch-depth: 0");
  });

  it("engine gate acceptance is an EXPLICIT allowlist — stale/unknown/missing verdict never green", () => {
    const py = read(SCRIPT_PATH);
    // acceptance is restricted to success/skipped/neutral ONLY
    expect(py).toContain(
      'OK_CONCLUSIONS = {"success", "skipped", "neutral"}',
    );
    // stale is an explicit RED conclusion now (a superseded-reference
    // verdict is terminal untrustworthy evidence)
    expect(py).toMatch(/RED_CONCLUSIONS[\s\S]*?"stale"/);
    // the allowlist is ENFORCED in the classifier — green requires
    // EVERY conclusion to be allowlisted (the fall-through that read
    // stale/unknown as green is gone)
    expect(py).toContain("not in OK_CONCLUSIONS");
    // a verdict-less completed run is unadjudicated evidence = red
    expect(py).toContain("IN_FLIGHT_STATUSES");
    expect(py).toMatch(/NO-VERDICT/);
  });

  it("workflow pushes ONLY with the workflow GITHUB_TOKEN (no PAT secrets) — the zero-CI-cost closure", () => {
    const wf = read(WORKFLOW_PATH);
    // contents:write = the closure commit; checks:read = the evidence
    expect(wf).toMatch(/contents:\s*write/);
    expect(wf).toMatch(/checks:\s*read/);
    expect(wf).toContain("${{ secrets.GITHUB_TOKEN }}");
    // no personal token secret may ever appear in the closure bot
    expect(wf).not.toMatch(/secrets\.(?!(GITHUB_TOKEN)\b)\w+/);
  });

  it("engine keeps the honest-wording + exemption laws in its closure lines", () => {
    const py = read(SCRIPT_PATH);
    // §12.5.1 byte-exact template detector (a closed line narrates its
    // former state and must never re-trigger closure)
    expect(py).toContain(
      'PENDING_TEMPLATE = "pending-push (VERIFY-PUBLISHED due after push — §12.2)"',
    );
    // honest Arabic closure wording anchored to measured evidence only
    expect(py).toContain("كوميت المهمة");
    expect(py).toContain("build-info الإنتاجي");
    // the GIT-IDENTITY law email on the bot's own commits (§10)
    expect(py).toContain("muscleshubfit@gmail.com");
    // the official tools, by path — never a private reimplementation
    expect(py).toContain("docs_audit.py");
    expect(py).toContain("docs_parity.py");
    expect(py).toContain("worklog_rotate.py");
  });

  it("rotation tool honors REPO_ROOT (the official-tool invocation contract)", () => {
    const rot = read("scripts/worklog_rotate.py");
    expect(rot).toContain('os.environ.get(\n    "REPO_ROOT"');
    // the default stays the repo of the script itself
    expect(rot).toContain("Path(__file__).resolve().parent.parent");
  });
});
