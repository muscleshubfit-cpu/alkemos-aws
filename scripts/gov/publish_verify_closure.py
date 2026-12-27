#!/usr/bin/env python3
"""GOV-CLOSURE bot — automated VERIFY-PUBLISHED close-on-green closure
(GOV-PUBLISH-CLOSURE-AUTOMATION, owner order 2026-12-17; implements the
sanctioned plan item M4-3 / review finding E-10 / F-9).

Root cause this closes PERMANENTLY (measured 2026-12-17): after a
successful commit+push+deploy, worklog.md kept «Push status:
pending-push» and STATE.md kept an OLDER commit as «آخر كوميت متحقق
منه». The 2026-12-15 prose fix (PUBLISH-VERIFY-CLOSURE) moved the
closure burden onto three VOLUNTARY links — same-session VERIFY-PUBLISHED
(dies with the session: context exhaustion is the documented M1-3
class), next-session §3.6-1b reconciliation (requires a future session),
and a worklog closure path that DID NOT EXIST («the verification OUTCOME
never goes in a follow-up commit»). Ten stale pending-push entries
accumulated in three days (2026-12-15→17) with zero gate failures —
drift invisible to every gate because docs_audit checks consistency
(ancestry), not truth (green gates / build-info / push-status honesty).

THE MECHANISM (deterministic, order-safe — AGENTS §12.2/§12.5.1/§3.6-1b):
  on every push to main (+ 3-hourly reconcile + manual dispatch), the
  companion workflow (.github/workflows/publish-verify-closure.yml):
    1. PUSH evidence FIRST — a worklog entry closes ONLY if its Task-ID
       commit is an ANCESTOR of origin/main (git merge-base --is-ancestor).
       An unpushed commit NEVER closes anything (the push-failure case).
    2. GATES evidence — every check-run that exists for the commit reads
       success/skipped/neutral via the GitHub API. Any red run → closure
       ABORTS (exit 3), files untouched, the workflow run fails red — an
       immediate Owner surface (§3.7). Never starts new work on top.
       GATE-CLASSIFICATION law (owner order 2026-12-17): acceptance is
       an EXPLICIT allowlist — success · skipped · neutral ONLY. A
       «stale» verdict, any UNKNOWN conclusion, and a completed run
       with NO verdict are all FAILURES that block closure (the
       pre-fix fall-through classified them green — the exact flaw
       this fix closes); only genuinely in-flight runs stay
       retry-pending (they block closure too).
    3. DEPLOY evidence — for a deployed head (a build-and-deploy run
       exists): production /api/build-info commitShort MUST equal the
       head SHA (retried while deploys settle). For a docs-only head
       (Phase 290: no deploy by design) build-info must be
       ancestor-or-equal. A mismatch/red-deploy → exit 3, nothing closed.
    4. Only then, in ONE atomic pass: stale «pending-push» worklog lines
       close to «pushed» with their evidence, STATE.md «آخر كوميت متحقق
       منه» advances to the verified head (old head demoted into the
       «سابقًا» chain), scripts/docs_audit.py + scripts/docs_parity.py
       must pass, scripts/worklog_rotate.py runs when the entry/byte cap
       demands it, and the closure commit is pushed with the workflow's
       GITHUB_TOKEN — pushes made with GITHUB_TOKEN trigger NO workflow
       runs (GitHub recursion rule), so the Phase-288 cost rationale that
       retired manual follow-up commits («doubled every task's commits and
       re-ran 4 workflows + Supabase Preview») is structurally void:
       zero extra CI runs, zero Supabase Preview. One task = one commit
       stays intact for TASK commits; the GOV-CLOSURE-BOT commit class is
       the documented automation exemption (M4-3 wording) — no worklog
       entry of its own, GIT-IDENTITY law email kept.

    LAST-COMMIT RESOLUTION (added 2026-12-27 — IMAGE-ALT-INTEGRITY +
    GOVERNANCE-GATES-CLOSURE; pinned by selftest S23/S24/S25): the two
    measured dead-ends (594's born-gate canary on 899cd02, 602's parity
    failure + 0152 apply-race on deb2acbf) proved a structural flaw —
    GitHub check conclusions are IMMUTABLE, so an entry whose FIRST push
    batch was red could never close under the first-commit-only rule:
    the bot stayed red «on purpose until they are resolved» with no
    resolution path existing in the mechanism. The resolution law: such
    an entry closes ONLY when the task's LAST commit (the newest
    non-bot commit carrying the Task ID, an ancestor of main) reads
    GREEN under the SAME GATE-CLASSIFICATION allowlist + push-batch
    evidence laws — an evidence-STRENGTHENING extension (BOTH endpoints
    verified instead of only the first), never a weakening: no allowlist
    change, no record deletion, and the closure line NARRATES the first
    red as immutable history. A red last commit (or no later commit at
    all) keeps the entry BLOCKED-RED exactly as before.

Cairo-time law (§3.9 — bot compliance fix 2026-12-18, owner order):
every date stamp the bot writes is computed with the REAL
Africa/Cairo zone (zoneinfo — winter +02:00 · summer +03:00 under
Egypt's DST rule), never a fixed offset; the pre-fix constant +03:00
stamped the 2026-12-17T21:45:57Z closure run «2026-12-18» — one full
day ahead of the true Cairo date 2026-12-17 (commit 5e9bac5b, the
live incident; regression S18/S19 pin both seasons).

Exit codes: 0 = closed or already-clean · 2 = evidence PENDING (gates not
concluded / build-info settling) · 3 = verification FAILED (red gate,
build-info drift/rollback) — files untouched in 2 and 3 · 4 = environment
error. The workflow maps 2/3/4 to a red run (visible), and the 3-hourly
schedule retries pending closures until evidence lands.

Usage:
  python3 scripts/gov/publish_verify_closure.py                # execute
  python3 scripts/gov/publish_verify_closure.py --validate     # report only
  python3 scripts/gov/publish_verify_closure.py --wait-minutes 40
  python3 scripts/gov/publish_verify_closure.py --selftest     # regression suite
Environment: GITHUB_TOKEN (+ optional GITHUB_REPOSITORY) for the API in
CI; a PAT works for local reconciliation runs. --fixtures <dir> switches
evidence to fixture JSON (selftest).
"""
from __future__ import annotations

import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

REPO = Path(os.environ.get("REPO_ROOT") or Path.cwd())

SELFTEST = "--selftest" in sys.argv
VALIDATE_ONLY = "--validate" in sys.argv
DRY_RUN = "--dry-run" in sys.argv or VALIDATE_ONLY
FIXTURES: Path | None = None
WAIT_MINUTES = 0.0
for _i, _a in enumerate(sys.argv):
    if _a == "--fixtures" and _i + 1 < len(sys.argv):
        FIXTURES = Path(sys.argv[_i + 1])
    if _a == "--wait-minutes" and _i + 1 < len(sys.argv):
        WAIT_MINUTES = float(sys.argv[_i + 1])
BUILD_INFO_URL = os.environ.get("GOV_BUILD_INFO_URL",
                                 "https://alkemos.com/api/build-info")

OK_CONCLUSIONS = {"success", "skipped", "neutral"}  # the ONLY verdicts
# that may EVER close a task — the GATE-CLASSIFICATION allowlist (owner
# order 2026-12-17). Defined since 2026-12-17 but never used by the
# classifier until this fix — the exact «silent green» root cause.
RED_CONCLUSIONS = {"failure", "timed_out", "startup_failure",
                   "action_required", "stale"}  # stale = a superseded-
# reference verdict — terminal, untrustworthy, never a retried green
CANCELED = "cancelled"  # a concurrency-killed run — superseded evidence,
# not a failure (quality-gate cancel-in-progress on rapid pushes)
IN_FLIGHT_STATUSES = {"queued", "in_progress", "requested", "waiting",
                      "pending"}  # verdict-less + genuinely still
# running → retry-pending (the wait-window law, scenario S5)

EXIT_OK, EXIT_PENDING, EXIT_FAILED, EXIT_ENV = 0, 2, 3, 4

CAIRO_TZ = ZoneInfo("Africa/Cairo")  # §3.9 — the REAL IANA zone: Egypt
# is +02:00 in winter and +03:00 in the summer DST window (since
# 2023). A FIXED +03:00 offset stamped the 2026-12-17T21:45:57Z
# closure run «2026-12-18» while true Cairo was 23:45:57 on
# 2026-12-17 — one day ahead (commit 5e9bac5b, the live incident
# the zone conversion closes; pinned by selftest S18/S19).


# ----------------------------------------------------------------- git/help
def git(*args: str, repo: Path | None = None) -> subprocess.CompletedProcess:
    """Run git in the target repo; returns CompletedProcess (never raises)."""
    return subprocess.run(["git", "-C", str(repo or REPO)] + list(args),
                          capture_output=True, text=True)


def die(code: int, msg: str) -> None:
    print(msg)
    sys.exit(code)


def short(sha: str | None) -> str:
    return (sha or "")[:7]


def cairo_date(at_utc: datetime | None = None) -> str:
    """Cairo date (YYYY-MM-DD) for a UTC instant — the §3.9 law core.

    Converts with the REAL Africa/Cairo zone, never a fixed offset:
    Egypt is +02:00 in winter and +03:00 under summer DST, so a
    constant +03:00 mis-stamps every winter hour by one — and rolls
    the DATE a full day ahead for any instant in the 21:00Z–22:00Z
    winter window (the 5e9bac5b incident). Accepts an explicit UTC
    instant (the selftest's fixed winter/summer probes); naive input
    is read as UTC.
    """
    at = datetime.now(timezone.utc) if at_utc is None else at_utc
    if at.tzinfo is None:
        at = at.replace(tzinfo=timezone.utc)
    return at.astimezone(CAIRO_TZ).strftime("%Y-%m-%d")


def cairo_now() -> str:
    """Cairo date for the closure stamps (AGENTS §3.9 — Africa/Cairo)."""
    return cairo_date()


# ------------------------------------------------------------ evidence I/O
def repo_slug() -> str | None:
    slug = os.environ.get("GITHUB_REPOSITORY")
    if slug:
        return slug
    url = git("remote", "get-url", "origin").stdout.strip()
    m = re.search(r"github\.com[/:](.+?)(?:\.git)?$", url or "")
    return m.group(1) if m else None


UA = ("GOV-Closure-Bot/1.0 (alkemos-aws governance; "
      "contact: muscleshubfit@gmail.com)")  # Cloudflare 403s the bare
# python-urllib UA — a declared agent UA passes (measured 2026-12-17).


def api_get(path: str) -> dict:
    token = os.environ.get("GITHUB_TOKEN") or os.environ.get("GH_TOKEN")
    if not token:
        die(EXIT_ENV, "GOV-CLOSURE: GITHUB_TOKEN not set — cannot read "
                      "check-runs evidence (the workflow passes "
                      "secrets.GITHUB_TOKEN; local runs export a PAT).")
    req = urllib.request.Request(
        f"https://api.github.com{path}",
        headers={"Authorization": f"token {token}",
                 "Accept": "application/vnd.github+json",
                 "User-Agent": UA,
                 "X-GitHub-Api-Version": "2022-11-28"})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return json.loads(r.read().decode())
    except urllib.error.HTTPError as e:
        die(EXIT_ENV, f"GOV-CLOSURE: GitHub API {path} failed: {e.code}")
    except Exception as e:  # noqa: BLE001 — surface any transport failure
        die(EXIT_ENV, f"GOV-CLOSURE: GitHub API {path} transport error: {e}")
    return {}


SELF_RUN_NAME = "close-on-green"  # THIS bot's own job name — never a
# publish gate. Measured live (run 50138819662, 2026-12-17): the engine
# polled the head's check-runs INCLUDING its own in_progress run and
# self-waited the whole window — the bot must exclude itself.


def get_check_runs(sha: str, fixtures: Path | None = None) -> list[dict]:
    """Check-runs for a commit. Fixture mode reads <dir>/check-runs/<sha8>.json."""
    fixtures = fixtures if fixtures is not None else FIXTURES
    if fixtures is not None:
        f = fixtures / "check-runs" / f"{sha[:8]}.json"
        if not f.exists():
            return []
        runs = json.loads(f.read_text())
    else:
        data = api_get(f"/repos/{repo_slug()}/commits/{sha}"
                       f"/check-runs?per_page=100")
        runs = data.get("check_runs", [])
    return [r for r in runs if r.get("name") != SELF_RUN_NAME]


def get_build_info(fixtures: Path | None = None) -> dict | None:
    """Production build-info. Fixture mode reads <dir>/build-info.json."""
    fixtures = fixtures if fixtures is not None else FIXTURES
    if fixtures is not None:
        f = fixtures / "build-info.json"
        if not f.exists():
            return None
        return json.loads(f.read_text())
    try:
        req = urllib.request.Request(BUILD_INFO_URL,
                                     headers={"User-Agent": UA})
        with urllib.request.urlopen(req, timeout=30) as r:
            return json.loads(r.read().decode())
    except Exception as e:  # noqa: BLE001 — drift is evidence, not a crash
        print(f"GOV-CLOSURE: build-info fetch failed ({e})")
        return None


PENDING_TEMPLATE = "pending-push (VERIFY-PUBLISHED due after push — §12.2)"


def is_pending(status_text: str | None) -> bool:
    """The §12.5.1 template VALUE — byte-exact. A closed line may narrate
    its former pending state («من قيمة لحظة الكوميت pending-push…») and
    must NOT re-trigger closure."""
    return bool(status_text) and PENDING_TEMPLATE in status_text


def commit_time(sha: str, repo: Path | None = None) -> str | None:
    """ISO committer time — the fallback window anchor."""
    r = git("log", "-1", "--format=%cI", sha, repo=repo)
    return r.stdout.strip() or None


_EVENT_CACHE: dict[int, str | None] = {}


def _run_event_of(r: dict) -> str | None:
    """The Actions run EVENT behind a check-run (push vs schedule vs
    dispatch) — the authoritative push-batch discriminator. Cached."""
    if FIXTURES is not None:
        return r.get("event")  # fixtures declare the event explicitly
    url = r.get("details_url") or ""
    m = re.search(r"/actions/runs/(\d+)", url)
    if not m:
        return None
    rid = int(m.group(1))
    if rid in _EVENT_CACHE:
        return _EVENT_CACHE[rid]
    ev: str | None = None
    try:
        d = api_get(f"/repos/{repo_slug()}/actions/runs/{rid}")
        ev = d.get("event")
    except SystemExit:
        ev = None  # lookup degraded — the time-window fallback decides
    _EVENT_CACHE[rid] = ev
    return ev


def batch_runs(runs: list[dict], commit_iso: str | None) -> list[dict]:
    """The PUSH-BATCH evidence law (measured 2026-12-17, two classes):
    (1) scheduled workflows ride EVERY current head — a `generate` failure
    at 23:40 rode M1-5's green 20:31 push batch (the E-05 evening-quota
    class), and the 23:40 crons rode the GOV commit's 21:56 batch too. A
    check-run is PUSH-BATCH evidence IFF its Actions run EVENT is "push";
    schedule/dispatch rides are excluded. When the event is unknowable
    (fixture/no details_url), the fallback window is [commit-2min,
    commit+20min] — measured: push-gate run starts ≤ ~10min after the
    commit; the tightest observed scheduled ride started 1h44m later."""
    if not commit_iso:
        return runs
    from datetime import datetime as _dt
    t0 = _dt.fromisoformat(commit_iso.replace("Z", "+00:00"))
    lo = t0.timestamp() - 120
    hi = t0.timestamp() + 20 * 60
    keep: list[dict] = []
    for r in runs:
        # fixture runs declare their event directly; API runs resolve it
        # via the run lookup (_run_event_of).
        ev = (r.get("event") or _run_event_of(r) or "").lower()
        if ev and ev != "push":
            continue  # a scheduled/dispatch ride — not push evidence
        if ev == "push":
            keep.append(r)
            continue
        st = r.get("started_at") or ""
        if not st:
            keep.append(r)
            continue
        try:
            ts = _dt.fromisoformat(st.replace("Z", "+00:00")).timestamp()
        except ValueError:
            keep.append(r)
            continue
        if lo <= ts <= hi:
            keep.append(r)
    return keep


def run_states(runs: list[dict]) -> list[tuple[str, str, str]]:
    """[(name, status, conclusion)] — the truth table for the gates layer."""
    return [(r.get("name", "?"), r.get("status", ""),
             r.get("conclusion") or "") for r in runs]


# ------------------------------------------------------------- decision core
def parse_worklog(text: str) -> list[dict]:
    """Entries with their Task ID, line index of the push-status line and
    the exact current status text. Mirrors the §12.5.1 template."""
    entries: list[dict] = []
    cur: dict | None = None
    for i, ln in enumerate(text.splitlines()):
        m = re.match(r"^Task ID:\s*(\S+)\s*$", ln)
        if m:
            if cur:
                entries.append(cur)
            cur = {"task_id": m.group(1), "status_idx": None,
                   "status_text": None}
        elif cur is not None:
            s = re.match(r"^- Push status:\s*(.+?)\s*$", ln)
            if s and cur["status_idx"] is None:
                cur["status_idx"] = i
                cur["status_text"] = s.group(1)
    if cur:
        entries.append(cur)
    return entries


def strip_bot_commits(sha: str, repo: Path | None = None) -> str:
    """Walk down past leading GOV-CLOSURE bot commits — the automation
    exemption (AGENTS §3.6-1b): the bot's own commit is evidenced by its
    own green workflow run, so STATE records the last TASK commit
    beneath it. Without this, every scheduled run would advance STATE
    onto the previous closure commit and create a new one — an infinite
    self-perpetuating sync factory (measured by --validate immediately
    after the first closure: "would close 0 entries and advance STATE")."""
    while sha:
        subject = git("log", "-1", "--format=%s", sha,
                      repo=repo).stdout.strip()
        if not subject.startswith("docs(GOV-CLOSURE):"):
            return sha
        parent = git("rev-parse", f"{sha}~1", repo=repo).stdout.strip()
        if not parent or parent == sha:
            return sha  # history floor — treat as the target
        sha = parent
    return sha


def map_task_commit(task_id: str, head: str,
                    repo: Path | None = None) -> str | None:
    """Task ID → its own commit (oldest match: a later commit may quote
    the id; the task's own commit is the earliest). Commit messages carry
    the id as «Task ID: X» or «Worklog: X»."""
    r = git("log", head, "--format=%H", "--fixed-strings",
            f"--grep={task_id}", repo=repo)
    shas = [l for l in r.stdout.strip().splitlines() if l]
    return shas[-1] if shas else None


def map_task_last_commit(task_id: str, head: str, first_sha: str,
                         repo: Path | None = None) -> str | None:
    """Task ID → its LAST push commit (the LAST-COMMIT RESOLUTION law,
    added 2026-12-27 — IMAGE-ALT-INTEGRITY+GOVERNANCE-GATES): the newest
    non-bot commit carrying the Task ID, excluding the first commit
    itself. Multi-commit tasks push their final state here; the entry's
    verification truth is anchored to BOTH endpoints — the first commit
    (the narrated history) and this one (the green evidence).

    Measured dead-end this closes (2026-12-25→27, live): a task whose
    FIRST push batch was red (born-gate canary on 899cd02, parity+
    apply-race on deb2acbf) could NEVER close — GitHub conclusions are
    immutable, so the bot stayed red "on purpose until they are
    resolved" with no resolution path existing in the mechanism. The
    rule keeps the honesty intact: the first red is NARRATED in the
    closure line, never erased, and the LAST commit's batch must read
    green under the same GATE-CLASSIFICATION allowlist."""
    r = git("log", head, "--format=%H", "--fixed-strings",
            f"--grep={task_id}", repo=repo)
    shas = [l for l in r.stdout.strip().splitlines() if l]
    for sha in shas:  # git log emits newest first
        if sha == first_sha:
            break
        subject = git("log", "-1", "--format=%s", sha,
                      repo=repo).stdout.strip()
        if subject.startswith("docs(GOV-CLOSURE):"):
            continue  # the automation exemption rides atop, never owns
        return sha
    return None


def is_ancestor(sha: str, head: str, repo: Path | None = None) -> bool:
    return git("merge-base", "--is-ancestor", sha, head,
               repo=repo).returncode == 0


def classify_runs(states: list[tuple[str, str, str]]) -> str:
    """'green' (EVERY conclusion explicitly allowlisted) / 'pending'
    (some genuinely still running) / 'cancelled' (superseded evidence)
    / 'red' (hard failure).

    GATE-CLASSIFICATION law (owner order 2026-12-17): acceptance is an
    EXPLICIT ALLOWLIST — success · skipped · neutral ONLY. «stale» and
    any UNKNOWN conclusion, and a completed run with NO verdict are
    FAILURES that block closure (never a silent green — the pre-fix
    fall-through closed tasks on exactly those verdicts). A verdict-less
    run with an unknown/missing status is unadjudicated data = red;
    only genuinely in-flight statuses stay retry-pending."""
    if not states:
        return "pending"  # zero runs = not yet registered (head) / never a
        # push head (middle-commit entries) — the superseded path decides
    for _name, _st, c in states:
        if (c or "").lower() in RED_CONCLUSIONS:
            return "red"
    for _name, _st, c in states:
        if (c or "").lower() == CANCELED:
            return "cancelled"
    for _name, st, c in states:
        if not c:  # no verdict at all
            if (st or "").lower() in IN_FLIGHT_STATUSES:
                return "pending"  # still running — retried, never closes
            return "red"  # completed (or unknown status) with NO verdict —
            # unadjudicated evidence: a failure that blocks closure
    for _name, _st, c in states:
        if (c or "").lower() not in OK_CONCLUSIONS:
            return "red"  # an unknown/undecided verdict — not acceptable
    return "green"  # every conclusion is success/skipped/neutral — the
    # ONLY path that may ever close a task


def has_deploy_run(states: list[tuple[str, str, str]]) -> bool:
    return any(re.search(r"deploy", n, re.I) and c == "success"
               for n, _s, c in states)


def closure_line_for_entry(sha: str, head: str, build_match: bool,
                           superseded: bool, when: str) -> str:
    """Honest Arabic closure wording (M1-4-correction precedent class).
    Claims ONLY measured evidence."""
    base = f"- Push status: pushed — كوميت المهمة {short(sha)} على main"
    if superseded:
        return (base + f" وسلف الرأس المتحقق {short(head)} — أُغلق آليًا "
                f"بGOV-CLOSURE-BOT بتاريخ {when} من قيمة لحظة الكوميت "
                f"pending-push (§12.5.1 · M4-3)")
    if build_match:
        return (base + " وبواباته خضراء بالـAPI وbuild-info الإنتاجي = "
                f"{short(sha)} مطابق — أُغلق آليًا CLOSE-ON-GREEN "
                f"بGOV-CLOSURE-BOT بتاريخ {when} من قيمة لحظة الكوميت "
                f"pending-push (§12.5.1 · M4-3)")
    return (base + " وبواباته خضراء بالـAPI — أُغلق آليًا بGOV-CLOSURE-BOT "
            f"بتاريخ {when} من قيمة لحظة الكوميت pending-push "
            f"(§12.5.1 · M4-3)")


def resolution_line_for_entry(first_sha: str, last_sha: str, head: str,
                              when: str) -> str:
    """Honest Arabic wording for the LAST-COMMIT RESOLUTION closure class
    (added 2026-12-27). Claims ONLY measured evidence: the first push WAS
    red (narrated as immutable history — never erased, never re-judged),
    the task's last commit IS on main with a green push batch read via
    the API under the same allowlist, and the verified head anchors the
    production state."""
    return (
        f"- Push status: pushed — دفعة المهمة الأولى {short(first_sha)} "
        "كانت حمراء بواباتها (تاريخ موثق بمدخل المهمة ولا يُمحى) وأُغلقت "
        f"بدليل كوميتها الأخير {short(last_sha)} على main ودفعة الأخير "
        f"خضراء كاملة بالـAPI (سلف الرأس المتحقق {short(head)}) — أُغلق "
        f"آليًا بGOV-CLOSURE-BOT بتاريخ {when} بقانون الإغلاق-بالكوميت-"
        "الأخير (§12.5.1 · M4-3)")


def parse_state_verified(state_text: str) -> tuple[int, str] | None:
    """(line index, recorded short sha) of «آخر كوميت متحقق منه»."""
    for i, ln in enumerate(state_text.splitlines()):
        if "آخر كوميت متحقق منه" in ln and ln.startswith(">"):
            m = re.search(r"\*\*آخر كوميت متحقق منه:\*\*\s*([0-9a-f]{7,40})",
                          ln)
            if m:
                return i, m.group(1)[:7]
    return None


def build_state_line(head: str, when: str, deployed: bool,
                     chain: list[str],
                     bot_commits_atop: bool = False) -> str:
    """The recorded value is the last TASK commit (strip_bot_commits
    peels GOV-CLOSURE closure commits) — so the label names a TASK
    commit, never «رأس main»: the raw main head may legitimately sit
    higher with the bot's own closure commits atop it (the task-commit
    vs raw-main-head distinction, owner order 2026-12-17 — the old
    «رأس main» label was the STATE.md inconsistency)."""
    ev = ("كل بواباته خضراء بالـAPI + build-info الإنتاجي = "
          f"{head} مطابق" if deployed else
          "بواباته التوثيقية خضراء بالـAPI (دفعة توثيقية — لا نشر "
          "مطلوب بقانون Phase-290)")
    atop = (" — رأس main الأعلى يحمل فوقه كوميتات إغلاق GOV-CLOSURE "
            "(إعفاء الأتمتة §3.6-1b)" if bot_commits_atop else "")
    return (f"> **آخر كوميت متحقق منه:** {head} (آخر كوميت مهمة متحقق "
            f"على main{atop} — {ev} — تحقق آلي CLOSE-ON-GREEN "
            f"بGOV-CLOSURE-BOT بتاريخ {when} (§3.6-1b/§12.5.1 · M4-3) "
            f"— سابقًا: "
            + " · ".join(chain) + ")")


def extract_chain(line: str) -> list[str]:
    m = re.search(r"سابقًا:\s*(.+)$", line)
    if not m:
        return []
    return [t.strip() for t in m.group(1).split("·") if t.strip()]


# ----------------------------------------------------------- the reconcile
def decide(repo: Path, head: str, wait_minutes: float = 0.0,
          fixtures: Path | None = None) -> dict:
    """The full closure decision. Enforces the order:
    push → gates → deploy → then file updates. Returns a plan dict."""
    when = cairo_now()
    wl_path, st_path = repo / "worklog.md", repo / "STATE.md"
    wl_text = wl_path.read_text(encoding="utf-8")
    st_text = st_path.read_text(encoding="utf-8")
    entries = parse_worklog(wl_text)
    pending = [e for e in entries if is_pending(e["status_text"])]

    # automation exemption: the closure TARGET is the newest TASK commit
    # (bot closure commits ride atop it and are self-evidenced).
    verified = strip_bot_commits(head, repo)

    # ---- gates evidence for the verified target (with optional wait)
    head_ct = commit_time(verified, repo)
    states = run_states(batch_runs(get_check_runs(verified, fixtures),
                                    head_ct))
    if wait_minutes > 0:
        deadline = time.time() + wait_minutes * 60
        while time.time() < deadline:
            if classify_runs(states) == "pending":
                time.sleep(30 if fixtures is None else 0)
                states = run_states(
                    batch_runs(get_check_runs(verified, fixtures), head_ct))
            else:
                break
    head_class = classify_runs(states)
    if head_class in ("pending", "cancelled"):
        # cancelled head evidence = a newer push superseded it mid-flight —
        # but the engine fetched a fresh origin/main, so a cancelled run on
        # the CURRENT head means incomplete evidence: retry later.
        return {"exit": EXIT_PENDING,
                "reason": f"verified-target check-runs not concluded yet "
                          f"({head_class})",
                "changes": False}
    if head_class == "red":
        reds = [f"{n}:{c}" if c else f"{n}:NO-VERDICT({s or '?'})"
                for n, s, c in states
                if (c or "").lower() not in OK_CONCLUSIONS
                and (c or "").lower() != CANCELED]
        return {"exit": EXIT_FAILED,
                "reason": "RED/UNACCEPTABLE gate on origin/main HEAD "
                          "(failure/stale/unknown/no-verdict) — Owner "
                          "surface (§3.7); no closure, STATE untouched",
                "red": reds, "changes": False}

    # ---- deploy evidence
    deployed = has_deploy_run(states)
    bi = get_build_info(fixtures)
    build_match = bool(bi and bi.get("commitShort") == short(verified))
    if deployed and not build_match:
        # deploy suites turn green only after deploy-aws' own build-info
        # health check; allow settling (execute mode only — validate never
        # waits), then this is drift/rollback.
        if fixtures is None and not DRY_RUN:
            retried_until = time.time() + 600
            while not build_match and time.time() < retried_until:
                time.sleep(60)
                bi = get_build_info(fixtures)
                build_match = bool(bi and bi.get("commitShort")
                                   == short(verified))
        if not build_match:
            prod = (bi or {}).get("commitShort", "unreachable")
            return {"exit": EXIT_FAILED,
                    "reason": f"deploy verification FAILED: build-info="
                              f"{prod} ≠ verified-target={short(verified)} "
                              "(rollback/drift?) — Owner surface; no "
                              "closure, STATE untouched",
                    "changes": False}
    elif not deployed:
        # docs-only head (Phase 290): production legitimately sits behind;
        # it must never be diverged/ahead of the head.
        bi_sha = (bi or {}).get("commit") or (bi or {}).get("commitShort")
        if bi_sha and not is_ancestor(bi_sha, verified, repo):
            return {"exit": EXIT_FAILED,
                    "reason": f"build-info={short(bi_sha)} is NOT an "
                              f"ancestor of verified-target={short(verified)}"
                              " — diverged/rolled-back production; no "
                              "closure",
                    "changes": False}
    head_verified = True  # gates green + deploy evidence satisfied

    # ---- worklog closure plan (push-first rule per entry)
    closes, report = [], []
    for e in pending:
        sha = map_task_commit(e["task_id"], head, repo)
        if not sha:
            report.append(f"UNMAPPED {e['task_id']} — no commit carries "
                          "this Task ID; left pending (honest)")
            continue
        if not is_ancestor(sha, head, repo):
            report.append(f"NOT-PUSHED {e['task_id']} ({short(sha)} not an "
                          "ancestor of origin/main) — stays pending-push")
            continue
        estates = run_states(
            batch_runs(get_check_runs(sha, fixtures), commit_time(sha, repo)))
        eclass = classify_runs(estates)
        if eclass == "red":
            # a task whose OWN push batch was red stays OPEN (never closed
            # dishonestly) and is an Owner surface — but it must not JAM
            # the whole mechanism forever (the c4f4b0db lesson: one red
            # intermediate task commit may never close, yet the other
            # truthful closures and the STATE advance are still valid).
            #
            # LAST-COMMIT RESOLUTION (added 2026-12-27, IMAGE-ALT-INTEGRITY
            # + GOVERNANCE-GATES-CLOSURE — the measured dead-end class:
            # 899cd02's born-gate canary and deb2acbf's parity/apply-race
            # are IMMUTABLE red conclusions, so under the first-commit-only
            # rule the bot stayed red "until they are resolved" with no
            # resolution path ever existing). The entry may close ONLY
            # when the task's LAST commit (newest non-bot carrier of the
            # Task ID) reads GREEN under the SAME allowlist + push-batch
            # evidence laws — an evidence-STRENGTHENING extension (the
            # engine verifies BOTH endpoints instead of only the first),
            # never a weakening: no allowlist change, no record deletion,
            # and the closure line NARRATES the first red as history.
            resolved_last = None
            last_sha = map_task_last_commit(e["task_id"], head, sha, repo)
            if last_sha and is_ancestor(last_sha, head, repo):
                last_states = run_states(
                    batch_runs(get_check_runs(last_sha, fixtures),
                               commit_time(last_sha, repo)))
                if classify_runs(last_states) == "green":
                    resolved_last = last_sha
            if resolved_last:
                closes.append({
                    "task_id": e["task_id"], "sha": sha,
                    "idx": e["status_idx"],
                    "line": resolution_line_for_entry(
                        sha, resolved_last, verified, when)})
                report.append(
                    f"CLOSE {e['task_id']} — first-red {short(sha)} "
                    f"resolved by last-green {short(resolved_last)} "
                    "(LAST-COMMIT RESOLUTION — both endpoints verified)")
                continue
            report.append(f"BLOCKED-RED {e['task_id']} ({short(sha)}) — own "
                          "push batch had a RED/unacceptable gate "
                          "(failure/stale/unknown/no-verdict) and no green "
                          "task-last commit resolves it — stays "
                          "pending-push honestly; Owner surface (§3.7)")
            continue
        superseded = eclass in ("pending", "cancelled") or not estates
        closes.append({
            "task_id": e["task_id"], "sha": sha, "idx": e["status_idx"],
            "line": closure_line_for_entry(
                sha, verified, build_match and sha == verified, superseded,
                when)})
        report.append(f"CLOSE {e['task_id']} ({short(sha)})"
                      + (" [superseded]" if superseded else ""))

    # ---- STATE advance plan
    rec = parse_state_verified(st_text)
    state_line = None
    if rec:
        idx, old_short = rec
        if old_short != short(verified):
            line = st_text.splitlines()[idx]
            chain = [c for c in extract_chain(line) if c != short(verified)]
            chain = [old_short] + chain[:11]  # keep the line bounded
            state_line = {"idx": idx, "old": old_short,
                          "text": build_state_line(short(verified), when,
                                                   deployed, chain,
                                                   head != verified)}
    return {"exit": EXIT_FAILED if any("BLOCKED-RED" in r for r in report)
            else EXIT_OK,
            "head": verified, "closes": closes,
            "state_line": state_line, "report": report,
            "head_verified": head_verified,
            "changes": bool(closes or state_line)}


def apply(repo: Path, plan: dict) -> dict:
    """Write the planned file edits (worklog closes + STATE line swap)."""
    wl_path, st_path = repo / "worklog.md", repo / "STATE.md"
    lines = wl_path.read_text(encoding="utf-8").splitlines()
    for c in plan["closes"]:
        lines[c["idx"]] = c["line"]
    wl_path.write_text("\n".join(lines) + "\n", encoding="utf-8")

    if plan.get("state_line"):
        slines = st_path.read_text(encoding="utf-8").splitlines()
        slines[plan["state_line"]["idx"]] = plan["state_line"]["text"]
        st_path.write_text("\n".join(slines) + "\n", encoding="utf-8")
    return plan


# ------------------------------------------------------- gates + rotation
def run_repo_gate(repo: Path, script: str) -> int:
    r = subprocess.run([sys.executable, str(repo / "scripts" / script)],
                       capture_output=True, text=True,
                       env={**os.environ, "REPO_ROOT": str(repo)})
    tail = "\n".join((r.stdout + r.stderr).strip().splitlines()[-6:])
    if tail:
        print(f"[{script}] {tail}")
    return r.returncode


def rotate_if_needed(repo: Path) -> None:
    """Official tool only — scripts/worklog_rotate.py (H5 caps: ≤12
    entries / ≤128KB). REPO_ROOT env honored since this fix."""
    r = subprocess.run([sys.executable, str(repo / "scripts"
                                             / "worklog_rotate.py")],
                       capture_output=True, text=True,
                       env={**os.environ, "REPO_ROOT": str(repo)})
    if r.stdout.strip():
        print("[worklog_rotate]", r.stdout.strip().splitlines()[-1])


def push_closure_commit(repo: Path, plan: dict) -> int:
    n = len(plan["closes"])
    msg = (f"docs(GOV-CLOSURE): close-on-green {short(plan['head'])} — "
           f"{n} push-status entr" + ("y" if n == 1 else "ies")
           + " closed"
           + (" + STATE verified-head synced" if plan.get("state_line")
              else "")
           + "\n\nAutomated VERIFY-PUBLISHED closure (M4-3/E-10 · §12.5.1 "
           "automation exemption): every check-run for the head green "
           "(+ build-info match). GOV-CLOSURE-BOT commits carry no worklog "
           "entry by law and trigger no workflows (GITHUB_TOKEN push).")
    # CI runners carry NO git identity (the live 50144640419 lesson: the
    # commit silently failed, the no-op push read 0, the run went green
    # with nothing landed) — configure the §10 identity EXPLICITLY.
    git("config", "user.name", "GOV-Closure Bot", repo=repo)
    git("config", "user.email", "muscleshubfit@gmail.com", repo=repo)
    for _ in range(2):
        staged = git("status", "--porcelain", repo=repo).stdout.strip()
        if not staged:
            die(EXIT_ENV, "GOV-CLOSURE: the planned closure edits are "
                          "MISSING from the worktree — nothing to commit; "
                          "aborting loudly instead of reporting a vacuous "
                          "success (the 50144640419 class).")
        git("add", "worklog.md", "STATE.md",
            "archive/WORKLOG_ARCHIVE.md", repo=repo)
        c = git("commit", "-m", msg,
                "--author=GOV-Closure Bot <muscleshubfit@gmail.com>",
                repo=repo)
        if c.returncode != 0:
            die(EXIT_ENV, f"GOV-CLOSURE: closure commit FAILED "
                          f"(rc={c.returncode}): {c.stderr.strip()[:200]}")
        p = git("push", "origin", "HEAD:main", repo=repo)
        if p.returncode == 0:
            git("fetch", "origin", repo=repo)
            remote = git("rev-parse", "origin/main", repo=repo
                         ).stdout.strip()
            local = git("rev-parse", "HEAD", repo=repo).stdout.strip()
            if remote == local:
                print(f"GOV-CLOSURE: closure commit {short(local)} landed "
                      f"on origin/main ({n} entries closed).")
                return 0
            die(EXIT_ENV, "GOV-CLOSURE: push returned 0 but origin/main "
                          "does not carry the closure commit — vacuous "
                          "success; aborting loudly (the 50144640419 "
                          "class).")
        print(p.stderr.strip())
        git("fetch", "origin", repo=repo)
        if git("rebase", "origin/main", repo=repo).returncode != 0:
            git("rebase", "--abort", repo=repo)
            die(EXIT_ENV, "GOV-CLOSURE: rebase onto the newer origin/main "
                          "conflicted — aborted cleanly; the next "
                          "scheduled run reconciles.")
    die(EXIT_ENV, "GOV-CLOSURE: push failed twice — see output above.")
    return EXIT_ENV


# ------------------------------------------------------------------ execute
def main() -> int:
    if SELFTEST:
        return selftest()
    f = git("fetch", "origin", "--quiet")
    if f.returncode != 0:
        die(EXIT_ENV, "GOV-CLOSURE: git fetch origin failed.")
    head = git("rev-parse", "origin/main").stdout.strip()
    if not head:
        die(EXIT_ENV, "GOV-CLOSURE: origin/main not resolvable.")
    if git("status", "--porcelain").stdout.strip():
        die(EXIT_ENV, "GOV-CLOSURE: dirty worktree — aborting (the bot "
                      "never closes on top of uncommitted edits).")

    plan = decide(REPO, head, WAIT_MINUTES)
    for r in plan.get("report", []) or []:
        print(f"  · {r}")
    blocked = any("BLOCKED-RED" in r for r in plan.get("report", []) or [])
    if plan["exit"] not in (EXIT_OK,) and not blocked:
        die(plan["exit"], f"GOV-CLOSURE: {plan['reason']}")
    if not plan["changes"] and not blocked:
        verified_target = short(plan.get("head", head))
        print("GOV-CLOSURE: clean — every pending entry already closed and "
              f"STATE already at the verified task head {verified_target} "
              f"(raw origin/main head {short(head)} — the automation-"
              "exemption bot commits riding atop it are self-evidenced).")
        return EXIT_OK
    if DRY_RUN:
        print("GOV-CLOSURE (validate): drift detected — would close "
              f"{len(plan['closes'])} entr"
              + ("y" if len(plan["closes"]) == 1 else "ies")
              + (" and advance STATE" if plan.get("state_line") else "")
              + ". No writes.")
        return EXIT_OK

    apply(REPO, plan)
    rotate_if_needed(REPO)
    for gate in ("docs_parity.py", "docs_audit.py"):
        if run_repo_gate(REPO, gate) != 0:
            die(EXIT_FAILED, f"GOV-CLOSURE: {gate} FAILED after the "
                             "closure edits — closure aborted (files left "
                             "staged for manual inspection).")
    if FIXTURES is not None:
        return EXIT_OK  # fixture/selftest mode: stop before git writes
    rc = push_closure_commit(REPO, plan)
    if blocked:
        die(EXIT_FAILED, "GOV-CLOSURE: green closures pushed, but "
                         "BLOCKED-RED entry(ies) remain pending honestly "
                         "— Owner surface (§3.7); this run stays red on "
                         "purpose until they are resolved.")
    return rc


# ------------------------------------------------------------------ selftest
def _mk_repo(base: Path, commits: list[dict]) -> tuple[Path, dict]:
    """Fixture repo: N task commits on main."""
    repo = base / "repo"
    repo.mkdir(parents=True, exist_ok=True)
    subprocess.run(["git", "init", "-b", "main", str(repo)],
                   capture_output=True, text=True)
    # CI runners carry NO git identity (the sandbox does — the c4f4b0db
    # lesson, measured live): configure the fixture committer explicitly
    # or every fixture commit fails with «Please tell me who you are».
    git("config", "user.name", "GOV-Closure Selftest", repo=repo)
    git("config", "user.email", "muscleshubfit@gmail.com", repo=repo)
    for c in commits:
        (repo / c.get("file", "f.txt")).write_text(c.get("body", "x"))
        git("add", "-A", repo=repo)
        git("commit", "-m", c["msg"],
            "--author=Test Agent <muscleshubfit@gmail.com>", repo=repo)
    head = git("rev-parse", "HEAD", repo=repo).stdout.strip()
    shas = [git("rev-parse", f"HEAD~{len(commits) - 1 - i}",
                repo=repo).stdout.strip() for i in range(len(commits))]
    return repo, {"head": head, "shas": shas}


def _seed(repo: Path, ids: list[str], state_verified: str | None,
          pendings: list[int]) -> None:
    lines: list[str] = []
    for i, tid in enumerate(ids):
        lines += ["---", f"Task ID: {tid}", "Agent: Main (Z User)",
                  f"Task: fixture {tid}", "", "Work Log:",
                  f"- fixture work {i}", "", "Stage Summary:",
                  f"- fixture summary {i}",
                  "- Push status: " + (PENDING_TEMPLATE
                                       if i in pendings else "pushed")]
    (repo / "worklog.md").write_text("\n".join(lines) + "\n")
    st = ["# STATE", "", "## x", ""]
    if state_verified:
        st += [f"> **آخر كوميت متحقق منه:** {state_verified} (رأس main — "
               "كل بواباته خضراء) — سابقًا: aaa0000"]
    else:
        st += ["> **آخر كوميت متحقق منه:** aaa0000 (قديم) — سابقًا: bbb1111"]
    (repo / "STATE.md").write_text("\n".join(st) + "\n")


def _evidence(base: Path, runs_by_sha: dict, build_info: dict) -> Path:
    fx = base / "fx"
    (fx / "check-runs").mkdir(parents=True, exist_ok=True)
    for sha8, runs in runs_by_sha.items():
        (fx / "check-runs" / f"{sha8}.json").write_text(json.dumps(runs))
    (fx / "build-info.json").write_text(json.dumps(build_info))
    return fx


def _run(c: str) -> dict:
    return {"name": f"run-{c}", "status": "completed", "conclusion": c}


DEPLOY_OK = {"name": "build-and-deploy", "status": "completed",
             "conclusion": "success"}


def selftest() -> int:
    """Regression battery (owner order: success AND failure paths). Each
    scenario builds a real git fixture repo + fixture evidence and runs
    the engine's decision core, asserting file-level outcomes."""
    cases: list[tuple[str, int, dict]] = []
    root = Path(tempfile.mkdtemp(prefix="gov-closure-selftest-"))
    try:
        # ---- S1 success (head deployed, green, build-info match)
        b = root / "s1"
        repo, info = _mk_repo(b, [
            {"msg": "Task ID: ALPHA-2026-01-01\n\nwork", "file": "a.md"},
            {"msg": "Task ID: BETA-2026-01-02\n\nwork", "file": "b.md"}])
        old, head = info["shas"][0], info["head"]
        _seed(repo, ["ALPHA-2026-01-01", "BETA-2026-01-02"], old[:7],
              pendings=[0, 1])
        fx = _evidence(b, {old[:8]: [_run("success"), _run("success")],
                       head[:8]: [_run("success"), _run("success"),
                                  DEPLOY_OK]},
                  {"commitShort": head[:7]})
        plan = decide(repo, head, 0, fx)
        assert plan["exit"] == EXIT_OK, plan
        assert {c["task_id"] for c in plan["closes"]} == \
               {"ALPHA-2026-01-01", "BETA-2026-01-02"}, plan["closes"]
        assert plan["state_line"] and plan["state_line"]["old"] == old[:7]
        assert plan["state_line"]["text"].startswith(
            f"> **آخر كوميت متحقق منه:** {head[:7]}"), plan["state_line"]
        apply(repo, plan)
        wl = (repo / "worklog.md").read_text()
        assert wl.count("- Push status: pushed") == 2
        assert PENDING_TEMPLATE not in wl  # the closed lines narrate, the
        # pending VALUE is gone (idempotency depends on this precision)
        assert "build-info الإنتاجي = " + head[:7] in wl  # head entry only
        st = (repo / "STATE.md").read_text()
        assert f"آخر كوميت متحقق منه:** {head[:7]}" in st
        assert old[:7] in st.split("سابقًا:")[1]
        cases.append(("S1 success: entries closed + STATE advanced to head",
                      EXIT_OK, plan))

        # ---- S2 push-failure: entry maps to NO commit on main
        b = root / "s2"
        repo, info = _mk_repo(b, [
            {"msg": "Task ID: GOOD-2026-01-01\n\nwork", "file": "g.md"},
            {"msg": "Task ID: LIVE-2026-01-02\n\nwork", "file": "l.md"}])
        gsha, head = info["shas"][0], info["head"]
        # a LOCAL-ONLY commit on a side branch (never on main history)
        git("checkout", "-b", "side", "HEAD~1", repo=repo)
        (repo / "local.md").write_text("unpushed")
        git("add", "-A", repo=repo)
        git("commit", "-m", "Task ID: LOCAL-2026-01-03\n\nwork",
            "--author=T <muscleshubfit@gmail.com>", repo=repo)
        git("checkout", "main", repo=repo)
        _seed(repo, ["GOOD-2026-01-01", "LIVE-2026-01-02",
                     "LOCAL-2026-01-03"], gsha[:7], pendings=[0, 1, 2])
        fx = _evidence(b, {gsha[:8]: [_run("success")],
                      head[:8]: [_run("success"), _run("success"),
                                 DEPLOY_OK]},
                  {"commitShort": head[:7]})
        plan = decide(repo, head, 0, fx)
        assert plan["exit"] == EXIT_OK, plan
        closed_ids = {c["task_id"] for c in plan["closes"]}
        assert "LOCAL-2026-01-03" not in closed_ids, plan["closes"]
        assert closed_ids == {"GOOD-2026-01-01", "LIVE-2026-01-02"}
        assert any("UNMAPPED LOCAL" in r for r in plan["report"]), \
            plan["report"]
        apply(repo, plan)
        wl = (repo / "worklog.md").read_text()
        assert wl.count(PENDING_TEMPLATE) == 1  # LOCAL stays pending
        assert "- Push status: pushed — كوميت المهمة" in wl  # others closed
        cases.append(("S2 push-failure: unpushed commit never closes",
                      EXIT_OK, plan))

        # ---- S3 gate-red on the head: no closure, STATE untouched
        b = root / "s3"
        repo, info = _mk_repo(b, [{"msg": "Task ID: RED-2026-01-01\n\nw",
                                   "file": "r.md"}])
        head = info["head"]
        _seed(repo, ["RED-2026-01-01"], "aaa0000", pendings=[0])
        fx = _evidence(b, {head[:8]: [_run("success"), _run("failure")]},
                  {"commitShort": head[:7]})
        plan = decide(repo, head, 0, fx)
        assert plan["exit"] == EXIT_FAILED, plan
        assert "no closure" in plan["reason"] and not plan["changes"]
        wl = (repo / "worklog.md").read_text()
        assert PENDING_TEMPLATE in wl  # untouched
        cases.append(("S3 gate-red: aborts loudly, nothing closed",
                      EXIT_FAILED, plan))

        # ---- S4 deploy-verification-failure: green gates, build-info≠head
        b = root / "s4"
        repo, info = _mk_repo(b, [
            {"msg": "Task ID: OLD-2026-01-01\n\nw", "file": "o.md"},
            {"msg": "Task ID: NEW-2026-01-02\n\nw", "file": "n.md"}])
        old, head = info["shas"][0], info["head"]
        _seed(repo, ["OLD-2026-01-01", "NEW-2026-01-02"], old[:7],
              pendings=[0, 1])
        fx = _evidence(b, {old[:8]: [_run("success")],
                      head[:8]: [_run("success"), DEPLOY_OK]},
                  {"commitShort": old[:7]})  # production stuck at OLD
        plan = decide(repo, head, 0, fx)
        assert plan["exit"] == EXIT_FAILED, plan
        assert "build-info" in plan["reason"]
        wl = (repo / "worklog.md").read_text()
        assert wl.count(PENDING_TEMPLATE) == 2  # nothing closed
        st = (repo / "STATE.md").read_text()
        assert f"آخر كوميت متحقق منه:** {old[:7]}" in st  # STATE untouched
        cases.append(("S4 deploy-verification-failure: STATE never claims "
                      "an unverified head", EXIT_FAILED, plan))

        # ---- S5 evidence-pending (gates still running): premature guard
        b = root / "s5"
        repo, info = _mk_repo(b, [{"msg": "Task ID: RUN-2026-01-01\n\nw",
                                   "file": "p.md"}])
        head = info["head"]
        _seed(repo, ["RUN-2026-01-01"], "aaa0000", pendings=[0])
        fx = _evidence(b, {head[:8]: [
            {"name": "quality", "status": "in_progress",
             "conclusion": ""}]},
                  {"commitShort": head[:7]})
        plan = decide(repo, head, 0, fx)
        assert plan["exit"] == EXIT_PENDING, plan
        assert not plan.get("changes")
        wl = (repo / "worklog.md").read_text()
        assert PENDING_TEMPLATE in wl
        cases.append(("S5 evidence-pending: NO closure before conclusions "
                      "(order law: push→gates→deploy→then writes)",
                      EXIT_PENDING, plan))

        # ---- S6 idempotency: second run = clean no-op
        b = root / "s6"
        repo, info = _mk_repo(b, [{"msg": "Task ID: ID1-2026-01-01\n\nw",
                                   "file": "i.md"}])
        head = info["head"]
        _seed(repo, ["ID1-2026-01-01"], "aaa0000", pendings=[0])
        fx = _evidence(b, {head[:8]: [_run("success"), _run("success"),
                                  DEPLOY_OK]},
                  {"commitShort": head[:7]})
        p1 = decide(repo, head, 0, fx)
        assert p1["exit"] == EXIT_OK
        apply(repo, p1)
        before = (repo / "worklog.md").read_text()
        p2 = decide(repo, head, 0, fx)
        assert p2["exit"] == EXIT_OK and not p2["changes"]
        assert (repo / "worklog.md").read_text() == before
        cases.append(("S6 idempotency: rerun is a clean no-op", EXIT_OK, p2))

        # ---- S7 anti-lag: fully-verified head + lagging STATE → advance
        b = root / "s7"
        repo, info = _mk_repo(b, [
            {"msg": "Task ID: L1-2026-01-01\n\nw", "file": "l1.md"},
            {"msg": "Task ID: L2-2026-01-02\n\nw", "file": "l2.md"}])
        old, head = info["shas"][0], info["head"]
        _seed(repo, ["L1-2026-01-01", "L2-2026-01-02"], old[:7],
              pendings=[])
        fx = _evidence(b, {head[:8]: [_run("success"), DEPLOY_OK]},
                  {"commitShort": head[:7]})
        plan = decide(repo, head, 0, fx)
        assert plan["exit"] == EXIT_OK and plan["state_line"] and \
            plan["state_line"]["old"] == old[:7]
        apply(repo, plan)
        st = (repo / "STATE.md").read_text()
        assert f"آخر كوميت متحقق منه:** {head[:7]}" in st
        cases.append(("S7 anti-lag: STATE advances to the verified head "
                      "even with ZERO pending entries", EXIT_OK, plan))

        # ---- S8 docs-only head (no deploy run) — STATE advances lawfully
        b = root / "s8"
        repo, info = _mk_repo(b, [
            {"msg": "Task ID: PAST-2026-01-01\n\nw", "file": "p.md"},
            {"msg": "Task ID: DOC-2026-01-02\n\nw", "file": "d.md"}])
        old, head = info["shas"][0], info["head"]
        _seed(repo, ["PAST-2026-01-01", "DOC-2026-01-02"], old[:7],
              pendings=[0, 1])
        fx = _evidence(b, {old[:8]: [_run("success"), DEPLOY_OK],
                           head[:8]: [_run("success"), _run("success")]},
                       {"commitShort": old[:7]})  # production at last deploy
        plan = decide(repo, head, 0, fx)
        assert plan["exit"] == EXIT_OK, plan
        assert plan["state_line"] and "لا نشر مطلوب" in \
            plan["state_line"]["text"]
        apply(repo, plan)
        cases.append(("S8 docs-only head: Phase-290 no-deploy law honored "
                      "(build-info stays ancestor)", EXIT_OK, plan))

        # ---- S9 superseded closure (old entry, runs cancelled by newer)
        b = root / "s9"
        repo, info = _mk_repo(b, [
            {"msg": "Task ID: SUP-2026-01-01\n\nw", "file": "s1.md"},
            {"msg": "Task ID: TOP-2026-01-02\n\nw", "file": "s2.md"}])
        old, head = info["shas"][0], info["head"]
        _seed(repo, ["SUP-2026-01-01", "TOP-2026-01-02"], old[:7],
              pendings=[0, 1])
        fx = _evidence(b, {old[:8]: [_run("cancelled")],  # concurrency kill
                       head[:8]: [_run("success"), _run("success"),
                                  DEPLOY_OK]},
                  {"commitShort": head[:7]})
        plan = decide(repo, head, 0, fx)
        assert plan["exit"] == EXIT_OK
        sup = [c for c in plan["closes"] if c["task_id"] == "SUP-2026-01-01"]
        assert sup and "سلف الرأس المتحقق" in sup[0]["line"]
        cases.append(("S9 superseded: cancelled-run ancestor closes via "
                      "the verified head (honest wording)", EXIT_OK, plan))

        # ---- S10 push-batch window (the 6ef39f9e class, measured
        #      2026-12-17): a scheduled RED ride hours AFTER the push must
        #      NOT poison the green push-batch evidence of an old entry.
        b = root / "s10"
        repo, info = _mk_repo(b, [
            {"msg": "Task ID: RID-2026-01-01\n\nw", "file": "r1.md"},
            {"msg": "Task ID: RID2-2026-01-02\n\nw", "file": "r2.md"}])
        old, head = info["shas"][0], info["head"]
        _seed(repo, ["RID-2026-01-01", "RID2-2026-01-02"], old[:7],
              pendings=[0, 1])
        old_ct = commit_time(old, repo)
        head_ct = commit_time(head, repo)
        late = datetime.fromisoformat(head_ct).timestamp() + 5 * 3600
        late_iso = datetime.fromtimestamp(late, tz=timezone.utc).isoformat()
        fx = _evidence(b, {
            old[:8]: [
                # (a) the authoritative rule: an event=schedule RED ride
                # pinned INSIDE the head's own minute — excluded by EVENT
                {"name": "generate", "status": "completed",
                 "conclusion": "failure", "started_at": old_ct,
                 "event": "schedule"},
                # (b) the fallback rule: an event-less RED ride hours later
                {"name": "generate", "status": "completed",
                 "conclusion": "failure", "started_at": late_iso},
                # the green push batch itself
                {"name": "parity", "status": "completed",
                 "conclusion": "success", "started_at": old_ct,
                 "event": "push"}],
            head[:8]: [{"name": "quality", "status": "completed",
                        "conclusion": "success", "started_at": head_ct,
                        "event": "push"},
                       {"name": "build-and-deploy", "status": "completed",
                        "conclusion": "success", "started_at": head_ct,
                        "event": "push"}]},
            {"commitShort": head[:7]})
        plan = decide(repo, head, 0, fx)
        assert plan["exit"] == EXIT_OK, plan
        closed_ids = {c["task_id"] for c in plan["closes"]}
        assert closed_ids == {"RID-2026-01-01", "RID2-2026-01-02"}, \
            plan["closes"]
        cases.append(("S10 push-batch window: scheduled RED ride on an old "
                      "commit (the 6ef39f9e class) never blocks closure",
                      EXIT_OK, plan))

        # ---- S11 BLOCKED-RED (the c4f4b0db class, measured live
        #      2026-12-17): a task entry whose OWN push batch was red stays
        #      pending honestly + red-exits as Owner surface — but the
        #      OTHER truthful closures and the STATE advance still land.
        b = root / "s11"
        repo, info = _mk_repo(b, [
            {"msg": "Task ID: BAD1-2026-01-01\n\nw", "file": "bad.md"},
            {"msg": "Task ID: GOOD11-2026-01-02\n\nw", "file": "gd.md"}])
        old, head = info["shas"][0], info["head"]
        _seed(repo, ["BAD1-2026-01-01", "GOOD11-2026-01-02"], old[:7],
              pendings=[0, 1])
        old_ct = commit_time(old, repo)
        head_ct = commit_time(head, repo)
        fx = _evidence(b, {
            old[:8]: [{"name": "quality", "status": "completed",
                       "conclusion": "failure", "started_at": old_ct,
                       "event": "push"}],  # its own batch WAS red
            head[:8]: [{"name": "quality", "status": "completed",
                        "conclusion": "success", "started_at": head_ct,
                        "event": "push"},
                       {"name": "build-and-deploy", "status": "completed",
                        "conclusion": "success", "started_at": head_ct,
                        "event": "push"}]},
            {"commitShort": head[:7]})
        plan = decide(repo, head, 0, fx)
        assert plan["exit"] == EXIT_FAILED, plan  # Owner surface — red run
        closed_ids = {c["task_id"] for c in plan["closes"]}
        assert closed_ids == {"GOOD11-2026-01-02"}, plan["closes"]
        assert any("BLOCKED-RED BAD1" in r for r in plan["report"]), \
            plan["report"]
        assert plan["state_line"], plan  # STATE still advances
        apply(repo, plan)
        wl = (repo / "worklog.md").read_text()
        assert PENDING_TEMPLATE in wl  # BAD1's entry stays pending
        cases.append(("S11 BLOCKED-RED: red-batch entry stays pending "
                      "honestly + loud exit, WITHOUT jamming the other "
                      "closures or the STATE advance (the c4f4b0db class)",
                      EXIT_FAILED, plan))

        # ---- S12 self-exclusion (the live-measured self-wait class,
        #      run 50138819662): the bot's OWN in_progress check-run rides
        #      the head — polling it as a gate means waiting on itself
        #      forever; it must be excluded from the gates evidence.
        b = root / "s12"
        repo, info = _mk_repo(b, [{"msg": "Task ID: SELF-2026-01-01\n\nw",
                                   "file": "sf.md"}])
        head = info["head"]
        _seed(repo, ["SELF-2026-01-01"], "aaa0000", pendings=[0])
        head_ct = commit_time(head, repo)
        fx = _evidence(b, {
            head[:8]: [
                {"name": "close-on-green", "status": "in_progress",
                 "conclusion": "", "started_at": head_ct,
                 "event": "push"},  # THE BOT ITSELF, mid-flight
                {"name": "quality", "status": "completed",
                 "conclusion": "success", "started_at": head_ct,
                 "event": "push"},
                {"name": "build-and-deploy", "status": "completed",
                 "conclusion": "success", "started_at": head_ct,
                 "event": "push"}]},
            {"commitShort": head[:7]})
        plan = decide(repo, head, 0, fx)
        assert plan["exit"] == EXIT_OK, plan  # without the exclusion this
        # would be EXIT_PENDING (self-wait) — the live-measured bug
        assert {c["task_id"] for c in plan["closes"]} == {"SELF-2026-01-01"}
        cases.append(("S12 self-exclusion: the bot never waits on its own "
                      "in-flight check-run (the run-50138819662 class)",
                      EXIT_OK, plan))

        # ---- S13 automation exemption (the post-closure --validate
        #      measurement): with a GOV-CLOSURE bot commit riding atop the
        #      task commit, STATE already records the task commit — the
        #      engine must report CLEAN, never advance onto the bot's own
        #      commit (an infinite self-perpetuating sync factory).
        b = root / "s13"
        repo, info = _mk_repo(b, [
            {"msg": "Task ID: BASE-2026-01-01\n\nw", "file": "b.md"},
            {"msg": "Task ID: TOP-2026-01-02\n\nw", "file": "t.md"}])
        base, head = info["shas"][0], info["head"]
        _seed(repo, ["BASE-2026-01-01", "TOP-2026-01-02"], base[:7],
              pendings=[0, 1])
        head_ct = commit_time(head, repo)
        # a green push batch for the task head; production sits at the base
        # (ancestor — a lawful docs-only layout)
        fx = _evidence(b, {head[:8]: [{"name": "quality",
                                       "status": "completed",
                                       "conclusion": "success",
                                       "started_at": head_ct,
                                       "event": "push"}]},
                       {"commitShort": base[:7]})
        plan = decide(repo, head, 0, fx)
        assert plan["exit"] == EXIT_OK, plan
        apply(repo, plan)  # STATE now at the task commit, entry closed
        # now push a BOT closure commit atop it (author bot, subject law)
        (repo / "z.txt").write_text("closure marker")
        git("add", "-A", repo=repo)
        bot_head = git("commit", "-m",
                      "docs(GOV-CLOSURE): close-on-green "
                      + head[:7] + " — 1 push-status entry closed",
                      "--author=GOV-Closure Bot <muscleshubfit@gmail.com>",
                      repo=repo).returncode
        new_head = git("rev-parse", "HEAD", repo=repo).stdout.strip()
        plan2 = decide(repo, new_head, 0, fx)
        assert plan2["exit"] == EXIT_OK and not plan2["changes"], plan2
        cases.append(("S13 automation exemption: a bot commit atop the "
                      "verified task head reads CLEAN — no self-perpetuating "
                      "sync factory", EXIT_OK, plan2))

        # ---- S14 stale verdict (GATE-CLASSIFICATION, owner order
        #      2026-12-17): a «stale» conclusion on the head's own push
        #      batch is UNACCEPTABLE evidence — a hard failure that
        #      blocks closure. The pre-fix fall-through classified a
        #      stale-only batch GREEN and closed on it; it must not.
        b = root / "s14"
        repo, info = _mk_repo(b, [{"msg": "Task ID: STALEHEAD-2026-01-01\n\nw",
                                   "file": "sh.md"}])
        head = info["head"]
        _seed(repo, ["STALEHEAD-2026-01-01"], "aaa0000", pendings=[0])
        head_ct = commit_time(head, repo)
        fx = _evidence(b, {head[:8]: [
                {"name": "quality", "status": "completed",
                 "conclusion": "success", "started_at": head_ct,
                 "event": "push"},
                {"name": "guard-stale-refs", "status": "completed",
                 "conclusion": "stale", "started_at": head_ct,
                 "event": "push"}]},
                  {"commitShort": head[:7]})
        plan = decide(repo, head, 0, fx)
        assert plan["exit"] == EXIT_FAILED, plan
        assert "guard-stale-refs:stale" in plan["red"], plan["red"]
        assert "no closure" in plan["reason"] and not plan["changes"], plan
        wl = (repo / "worklog.md").read_text()
        assert PENDING_TEMPLATE in wl  # stale evidence never closes
        st = (repo / "STATE.md").read_text()
        assert "aaa0000" in st  # STATE untouched
        cases.append(("S14 stale verdict: a stale conclusion on the head "
                      "batch is a FAILURE that blocks closure (never a "
                      "silent green)", EXIT_FAILED, plan))

        # ---- S15 unknown conclusion: any verdict outside the explicit
        #      allowlist (success/skipped/neutral) is a failure that
        #      blocks closure — an unrecognized conclusion value can
        #      never read as green.
        b = root / "s15"
        repo, info = _mk_repo(b, [{"msg": "Task ID: UNK-2026-01-01\n\nw",
                                   "file": "u.md"}])
        head = info["head"]
        _seed(repo, ["UNK-2026-01-01"], "aaa0000", pendings=[0])
        head_ct = commit_time(head, repo)
        fx = _evidence(b, {head[:8]: [
                {"name": "quality", "status": "completed",
                 "conclusion": "success", "started_at": head_ct,
                 "event": "push"},
                {"name": "future-gate", "status": "completed",
                 "conclusion": "weird-new-verdict", "started_at": head_ct,
                 "event": "push"}]},
                  {"commitShort": head[:7]})
        plan = decide(repo, head, 0, fx)
        assert plan["exit"] == EXIT_FAILED, plan
        assert "future-gate:weird-new-verdict" in plan["red"], plan["red"]
        wl = (repo / "worklog.md").read_text()
        assert PENDING_TEMPLATE in wl  # unknown verdict never closes
        cases.append(("S15 unknown conclusion: any conclusion outside "
                      "success/skipped/neutral is a FAILURE that blocks "
                      "closure", EXIT_FAILED, plan))

        # ---- S16 missing verdict (the edge-case order): a run whose
        #      status says completed but whose conclusion is ABSENT is
        #      unadjudicated evidence — a failure that blocks closure,
        #      never a green (the pre-fix fall-through read exactly this
        #      shape as green). Incomplete data must never close a task.
        b = root / "s16"
        repo, info = _mk_repo(b, [{"msg": "Task ID: MUTE-2026-01-01\n\nw",
                                   "file": "m.md"}])
        head = info["head"]
        _seed(repo, ["MUTE-2026-01-01"], "aaa0000", pendings=[0])
        head_ct = commit_time(head, repo)
        fx = _evidence(b, {head[:8]: [
                {"name": "quality", "status": "completed",
                 "conclusion": "success", "started_at": head_ct,
                 "event": "push"},
                {"name": "mute-gate", "status": "completed",
                 "conclusion": "", "started_at": head_ct,
                 "event": "push"}]},
                  {"commitShort": head[:7]})
        plan = decide(repo, head, 0, fx)
        assert plan["exit"] == EXIT_FAILED, plan
        assert "mute-gate:NO-VERDICT(completed)" in plan["red"], plan["red"]
        wl = (repo / "worklog.md").read_text()
        assert PENDING_TEMPLATE in wl  # a missing verdict never closes
        cases.append(("S16 missing verdict: a completed run with NO "
                      "conclusion is unadjudicated evidence — FAILURE, "
                      "closure blocked (never green)", EXIT_FAILED, plan))

        # ---- S17 entry-level stale (the entry mirror of S11): an entry
        #      whose OWN push batch was stale stays pending honestly
        #      (BLOCKED-RED class) — WITHOUT jamming the other truthful
        #      closures or the STATE advance.
        b = root / "s17"
        repo, info = _mk_repo(b, [
            {"msg": "Task ID: STALE-E-2026-01-01\n\nw", "file": "se.md"},
            {"msg": "Task ID: GOOD17-2026-01-02\n\nw", "file": "g7.md"}])
        old, head = info["shas"][0], info["head"]
        _seed(repo, ["STALE-E-2026-01-01", "GOOD17-2026-01-02"], old[:7],
              pendings=[0, 1])
        old_ct = commit_time(old, repo)
        head_ct = commit_time(head, repo)
        fx = _evidence(b, {
            old[:8]: [{"name": "quality", "status": "completed",
                       "conclusion": "stale", "started_at": old_ct,
                       "event": "push"}],  # its own batch was stale
            head[:8]: [{"name": "quality", "status": "completed",
                        "conclusion": "success", "started_at": head_ct,
                        "event": "push"},
                       {"name": "build-and-deploy", "status": "completed",
                        "conclusion": "success", "started_at": head_ct,
                        "event": "push"}]},
            {"commitShort": head[:7]})
        plan = decide(repo, head, 0, fx)
        assert plan["exit"] == EXIT_FAILED, plan  # Owner surface — red run
        closed_ids = {c["task_id"] for c in plan["closes"]}
        assert closed_ids == {"GOOD17-2026-01-02"}, plan["closes"]
        assert any("BLOCKED-RED STALE-E" in r for r in plan["report"]), \
            plan["report"]
        assert plan["state_line"], plan  # STATE still advances
        apply(repo, plan)
        wl = (repo / "worklog.md").read_text()
        assert PENDING_TEMPLATE in wl  # the stale-batch entry stays pending
        cases.append(("S17 entry-stale: an entry whose own push batch was "
                      "stale stays pending honestly + loud exit, WITHOUT "
                      "jamming the other closures or the STATE advance",
                      EXIT_FAILED, plan))

        # ---- S18 Cairo WINTER timing (§3.9 — the 5e9bac5b incident
        #      class, owner order 2026-12-18): Egypt is +02:00 in winter;
        #      the pre-fix FIXED +03:00 offset read the live closure run
        #      of 2026-12-17T21:45:57Z as 2026-12-18 00:45 — one full DAY
        #      ahead of the true Cairo date (23:45:57 on 2026-12-17),
        #      and that wrong day was stamped into worklog.md + STATE.md.
        #      The zone-aware conversion must read 2026-12-17.
        inc_w = datetime(2026, 12, 17, 21, 45, 57, tzinfo=timezone.utc)
        assert cairo_date(inc_w) == "2026-12-17", cairo_date(inc_w)
        off_w = inc_w.astimezone(CAIRO_TZ).utcoffset()
        assert off_w == timedelta(hours=2), off_w  # winter = +02:00
        cases.append(("S18 Cairo winter timing: 2026-12-17T21:45:57Z = "
                      "Cairo 23:45:57 (+02:00) → stamp date 2026-12-17, "
                      "never 2026-12-18 (the 5e9bac5b incident class)",
                      EXIT_OK, {"exit": EXIT_OK}))

        # ---- S19 Cairo SUMMER timing (§3.9 — the DST half of the pair):
        #      under Egypt's summer DST rule the zone is +03:00, so the
        #      SAME 21:45:57Z instant crosses Cairo midnight one hour
        #      EARLIER: 2026-07-15T21:45:57Z = 2026-07-16 00:45:57. The
        #      stamp must read the true summer date 2026-07-16 with
        #      offset +03:00 — proving the conversion rides the REAL
        #      zone rule (winter/summer pair with S18), not a constant.
        inc_s = datetime(2026, 7, 15, 21, 45, 57, tzinfo=timezone.utc)
        assert cairo_date(inc_s) == "2026-07-16", cairo_date(inc_s)
        off_s = inc_s.astimezone(CAIRO_TZ).utcoffset()
        assert off_s == timedelta(hours=3), off_s  # summer DST = +03:00
        cases.append(("S19 Cairo summer timing: DST +03:00 — "
                      "2026-07-15T21:45:57Z = Cairo 2026-07-16 00:45:57 "
                      "(the real-zone winter/summer pair with S18)",
                      EXIT_OK, {"exit": EXIT_OK}))

        # ---- S23 LAST-COMMIT RESOLUTION (added 2026-12-27 — the
        #      899cd02/deb2acbf measured dead-end): a task entry whose
        #      FIRST push batch was red may close ONLY when the task's
        #      LAST commit reads green under the same allowlist — the
        #      closure line narrates the first red as history, and the
        #      run goes green because the entry honestly resolved.
        b = root / "s23"
        repo, info = _mk_repo(b, [
            {"msg": "Task ID: RSLV-2026-01-01\n\nw", "file": "a.md"},
            {"msg": "Task ID: RSLV-2026-01-01 — mid fix\n\nw",
             "file": "b.md"},
            {"msg": "Task ID: RSLV-2026-01-01 — final\n\nw", "file": "c.md"}])
        first, last = info["shas"][0], info["head"]
        _seed(repo, ["RSLV-2026-01-01"], first[:7], pendings=[0])
        first_ct, last_ct = commit_time(first, repo), commit_time(last, repo)
        fx = _evidence(b, {
            first[:8]: [{"name": "quality", "status": "completed",
                         "conclusion": "failure", "started_at": first_ct,
                         "event": "push"}],  # first batch WAS red
            last[:8]: [{"name": "quality", "status": "completed",
                        "conclusion": "success", "started_at": last_ct,
                        "event": "push"},
                       {"name": "build-and-deploy", "status": "completed",
                        "conclusion": "success", "started_at": last_ct,
                        "event": "push"}]},  # last batch IS green
            {"commitShort": last[:7]})
        plan = decide(repo, last, 0, fx)
        assert plan["exit"] == EXIT_OK, plan  # resolved honestly → no red
        assert {c["task_id"] for c in plan["closes"]} == {"RSLV-2026-01-01"}
        line = plan["closes"][0]["line"]
        assert first[:7] in line and last[:7] in line, line
        assert "كانت حمراء" in line, line  # the first red is NARRATED
        apply(repo, plan)
        wl = (repo / "worklog.md").read_text()
        assert PENDING_TEMPLATE not in wl, wl  # entry closed for good
        cases.append(("S23 last-commit resolution: red-FIRST batch closes "
                      "honestly when the task's LAST commit is green — "
                      "both endpoints in the closure line, run goes green",
                      EXIT_OK, plan))

        # ---- S24 resolution REFUSED (the anti-weakening guard): the
        #      first batch red + the task's LAST batch still red → the
        #      entry stays BLOCKED-RED pending; the resolution law may
        #      never turn a still-failing task into a green closure.
        #      (the HEAD is a different, green task — the bot verifies
        #      every batch before any entry decision)
        b = root / "s24"
        repo, info = _mk_repo(b, [
            {"msg": "Task ID: RSLV2-2026-01-01\n\nw", "file": "a.md"},
            {"msg": "Task ID: RSLV2-2026-01-01 — still broken\n\nw",
             "file": "b.md"},
            {"msg": "Task ID: GOOD24-2026-01-03\n\nw", "file": "g.md"}])
        first, rlast, head = info["shas"][0], info["shas"][1], info["head"]
        _seed(repo, ["RSLV2-2026-01-01", "GOOD24-2026-01-03"], first[:7],
              pendings=[0, 1])
        first_ct = commit_time(first, repo)
        rlast_ct = commit_time(rlast, repo)
        head_ct = commit_time(head, repo)
        fx = _evidence(b, {
            first[:8]: [{"name": "quality", "status": "completed",
                         "conclusion": "failure", "started_at": first_ct,
                         "event": "push"}],
            rlast[:8]: [{"name": "quality", "status": "completed",
                         "conclusion": "failure", "started_at": rlast_ct,
                         "event": "push"}],
            head[:8]: [{"name": "quality", "status": "completed",
                        "conclusion": "success", "started_at": head_ct,
                        "event": "push"},
                       {"name": "build-and-deploy", "status": "completed",
                        "conclusion": "success", "started_at": head_ct,
                        "event": "push"}]},
            {"commitShort": head[:7]})
        plan = decide(repo, head, 0, fx)
        assert plan["exit"] == EXIT_FAILED, plan
        assert {c["task_id"] for c in plan["closes"]} == {
            "GOOD24-2026-01-03"}, plan["closes"]
        assert any("BLOCKED-RED RSLV2" in r for r in plan["report"]), \
            plan["report"]
        cases.append(("S24 resolution refused: a red-LAST batch never "
                      "resolves a red-FIRST entry — stays BLOCKED-RED "
                      "honestly (anti-weakening guard)",
                      EXIT_FAILED, plan))

        # ---- S25 bot commit never counts as the task's last commit:
        #      a GOV-CLOSURE bot commit whose message QUOTES the Task ID
        #      riding atop a single-red-commit task must not become the
        #      "green last commit" — the automation exemption owns
        #      nothing (and the green HEAD behind it changes nothing).
        b = root / "s25"
        repo, info = _mk_repo(b, [
            {"msg": "Task ID: LONE-2026-01-01\n\nw", "file": "a.md"},
            {"msg": "docs(GOV-CLOSURE): close-on-green abc1234 — "
                   "Task ID: LONE-2026-01-01 noted — 0 entries closed",
             "file": "bot.md"},
            {"msg": "Task ID: GOOD25-2026-01-04\n\nw", "file": "g.md"}])
        first, head = info["shas"][0], info["head"]
        _seed(repo, ["LONE-2026-01-01", "GOOD25-2026-01-04"], first[:7],
              pendings=[0, 1])
        first_ct = commit_time(first, repo)
        head_ct = commit_time(head, repo)
        fx = _evidence(b, {
            first[:8]: [{"name": "quality", "status": "completed",
                         "conclusion": "failure", "started_at": first_ct,
                         "event": "push"}],
            head[:8]: [{"name": "quality", "status": "completed",
                        "conclusion": "success", "started_at": head_ct,
                        "event": "push"},
                       {"name": "build-and-deploy", "status": "completed",
                        "conclusion": "success", "started_at": head_ct,
                        "event": "push"}]},
            {"commitShort": head[:7]})
        plan = decide(repo, head, 0, fx)
        assert plan["exit"] == EXIT_FAILED, plan
        assert not any(c["task_id"] == "LONE-2026-01-01"
                       for c in plan["closes"]), plan["closes"]
        assert any("BLOCKED-RED LONE" in r for r in plan["report"]), \
            plan["report"]
        cases.append(("S25 bot-commit exemption: a GOV-CLOSURE commit atop "
                      "a single-red-commit task never resolves the entry "
                      "as the task's last commit",
                      EXIT_FAILED, plan))

        ok = True
        print("=" * 68)
        for name, want, plan in cases:
            got = plan["exit"] if "exit" in plan else EXIT_OK
            mark = "PASS" if got == want else "FAIL"
            ok = ok and (got == want)
            print(f"[{mark}] {name}")
        print("=" * 68)
        print("ALL SCENARIOS PASS" if ok else "SELFTEST FAILED")
        return 0 if ok else 1
    finally:
        shutil.rmtree(root, ignore_errors=True)


if __name__ == "__main__":
    sys.exit(main())
