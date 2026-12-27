#!/usr/bin/env python3
"""Migration state gate — is the LATEST repo migration applied on production?

Part of the DB-MIGRATION-PIPELINE-2026-10-27 fix (owner order 2026-10-27:
«عالج جذريًا مشكلة عدم تطبيق ترحيل Supabase تلقائيًا … لا تعتبر نجاح نشر
الكود دليلًا على تطبيق ترحيلات قاعدة البيانات»).

WHAT IT DOES (read-only — zero writes, any environment):
  1. Enumerates the AUTO-APPLIED migration family on disk (timestamped
     `YYYYMMDDHHMMSS_NNNN_<slug>.sql` + the legacy numeric-only `0001..0005`)
     and finds the LATEST applicable migration file.
  2. Runs the declarative probes from `scripts/db/migration_probes.py`
     against PRODUCTION via PostgREST (service-role key) — schema probes from
     the OpenAPI spec, row-state probes, and (strongest) behavioral probes
     that call the real RPCs as an EPHEMERAL QA admin (auto-provisioned and
     hard-deleted within the run by `scripts/db/probe_session.py`, same
     Test-Accounts Channel guards — QA-TEST-ACCOUNTS-CLOSE 2026-10-29) —
     the same code path the admin UI uses. A behavioral probe may declare
     `use_fixture` (MIGRATION-PROBE-0102-ISOLATION 2026-11-24): it then
     runs against an EPHEMERAL ISOLATED test client provisioned by
     `scripts/db/probe_fixture.py` (deterministic subscription scenario,
     hard-deleted within the run) — NEVER against real customer data, the
     0102 false-RED lesson (issue #8).
  3. Verdict:
       APPLIED        every probe of the LATEST migration passes
       NOT-APPLIED    a probe fails (measurable drift — the exact 2026-10-27
                      incident class: 0102's active-first pick absent)
       UNVERIFIABLE   the latest migration has no registry row, or the
                      ephemeral probe session cannot be provisioned — BOTH
                      are red: the law demands a probe per migration and a
                      working probe identity.

  Exit codes: 0 = green · 1 = drift/red · 2 = configuration error.
  Never prints client PII (matched rows report asserted fields only) and never
  prints any key, password, or token.

USAGE
  SUPABASE_URL=… SUPABASE_SERVICE_ROLE_KEY=… NEXT_PUBLIC_SUPABASE_ANON_KEY=… \
  python3 scripts/db/migration_state.py
  (No QA-account secrets needed: behavioral probes self-provision an
  ephemeral test admin via scripts/db/probe_session.py — created, used,
  and deleted inside this run. The legacy QA_PROBE_EMAIL/QA_PROBE_PASSWORD
  repo secrets were retired with the 2026-10-29 closure.)
"""

from __future__ import annotations

import json
import os
import re
import sys
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import probe_fixture  # noqa: E402
import probe_session  # noqa: E402
from migration_probes import PROBES, TRANSFORMS  # noqa: E402

REPO_ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
MIGRATIONS_DIR = os.path.join(REPO_ROOT, "supabase", "migrations")

# The auto-applied family = what the apply engine (supabase db push / the old
# integration) recognizes: 14-digit timestamp prefix, or the legacy numeric
# 0001-0005 files. RUN_ON_SUPABASE_*/VERIFY_* stay manual (INDEX.md §1).
APPLICABLE_RE = re.compile(r"^(\d{14}|\d{4})_.+\.sql$")

CONFIG_ERROR = 2
DRIFT = 1
GREEN = 0


def _die_config(msg: str) -> int:
    print(f"::error::migration_state configuration error: {msg}")
    return CONFIG_ERROR


def http(method: str, url: str, key: str, token: str | None = None,
         body: dict | None = None, timeout: int = 30):
    """One HTTP call. Returns (status, parsed-json-or-text). Never raises."""
    headers = {"apikey": key, "Authorization": f"Bearer {token or key}"}
    data = None
    if body is not None:
        data = json.dumps(body).encode()
        headers["Content-Type"] = "application/json"
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            raw = r.read().decode()
            return r.status, (json.loads(raw) if raw.strip() else {})
    except urllib.error.HTTPError as e:
        raw = e.read().decode()
        try:
            return e.code, json.loads(raw)
        except Exception:
            return e.code, raw
    except Exception as e:  # network / dns / timeout
        return 0, str(e)


def applicable_migrations() -> list[str]:
    try:
        names = sorted(os.listdir(MIGRATIONS_DIR))
    except FileNotFoundError:
        return []
    return [n for n in names if APPLICABLE_RE.match(n)]


def parse_isodate(s: str) -> datetime:
    return datetime.fromisoformat(s.replace("Z", "+00:00"))


def run_probe(check: dict, env: dict, swagger: dict) -> tuple[bool, str]:
    """Run ONE declared check. Returns (passed, detail)."""
    t = check["type"]

    if t in ("swagger_rpc", "swagger_table"):
        if t == "swagger_rpc":
            path, kind = f"/rpc/{check['rpc']}", "rpc"
        else:
            path, kind = f"/{check['table']}", "table"
        present = path in swagger.get("paths", {})
        return present, f"{kind} {path[1:]}: {'present' if present else 'ABSENT'}"

    if t == "swagger_column":
        table, col = check["table"], check["column"]
        props = (swagger.get("definitions", {}).get(table, {})
                 .get("properties", {}))
        present = col in props
        return present, f"column {table}.{col}: " \
                        f"{'present' if present else 'ABSENT'}"

    if t == "rest_rows":
        st, body = http("GET", env["sb"] + check["path"], env["service"])
        if st != 200:
            return False, f"GET {check['path'][:60]}… -> HTTP {st}: " \
                          f"{str(body)[:120]}"
        rows = body if isinstance(body, list) else []
        value = TRANSFORMS[check["transform"]](rows)
        ok = value == check["expect"]
        return ok, f"{check['transform']}={value} (expect {check['expect']})"

    if t == "rpc_behavior":
        if not env.get("anon"):
            return False, (
                "NEXT_PUBLIC_SUPABASE_ANON_KEY missing — the behavioral "
                "probe needs it for the password grant (see "
                "docs/DB-MIGRATION-PIPELINE-2026-10-27.md §5)")
        if not env.get("probe_jwt"):
            return False, (
                "probe session missing — the ephemeral QA-admin session "
                "could not be provisioned this run "
                "(scripts/db/probe_session.py); see the provisioning error "
                "above")
        jwt = env["probe_jwt"]
        # ISOLATED FIXTURE variant (MIGRATION-PROBE-0102-ISOLATION
        # 2026-11-24, issue #8): the check runs against the ephemeral
        # test client provisioned by scripts/db/probe_fixture.py — a
        # deterministic, self-owned subscription scenario — never
        # against real customer data. body/find_client come from the
        # live fixture, so the registry row itself carries NO client
        # identifiers at all.
        fixture = bool(check.get("use_fixture"))
        if fixture and not env.get("fixture_uid"):
            return False, (
                "test-client fixture missing — the isolated fixture "
                "could not be provisioned this run "
                "(scripts/db/probe_fixture.py); see the provisioning "
                "error above")
        body = ({"p_limit": 5, "p_search": env["fixture_search"]}
                if fixture else check["body"])
        find_client = (env["fixture_uid"] if fixture
                       else check["find_client"])
        who = (f"fixture client …{env['fixture_search'][-6:]}" if fixture
               else f"client {check['find_client'][:8]}…")
        st, rows = http("POST",
                        env["sb"] + f"/rest/v1/rpc/{check['rpc']}",
                        env["anon"], token=jwt, body=body)
        if st != 200:
            return False, f"rpc {check['rpc']} -> HTTP {st}: " \
                          f"{str(rows)[:140]}"
        if not isinstance(rows, list):
            return False, f"rpc {check['rpc']} returned non-list payload"
        row = next((r for r in rows
                    if r.get("client_id") == find_client), None)
        if row is None:
            return False, f"{who} not found in " \
                          f"{check['rpc']} response ({len(rows)} rows)"
        # assert fields — print ONLY the asserted fields (no PII)
        for field, expected in check["expect"].items():
            if row.get(field) != expected:
                return False, (f"{who} "
                               f"{field}={row.get(field)!r} "
                               f"(migration expects {expected!r})")
        for rule in check.get("field_rules", []):
            val = row.get(rule["field"])
            if rule["op"] == "gt_now":
                ok = bool(val) and parse_isodate(val) > datetime.now(timezone.utc)
                if not ok:
                    return False, (f"{who} "
                                   f"{rule['field']}={val} is not in the "
                                   f"future (expects an ACTIVE row)")
        got = {f: row.get(f) for f in list(check["expect"])
               + [r["field"] for r in check.get("field_rules", [])]}
        return True, f"{who} picked {got}"

    if t == "self_role_patch_rejected":
        # 0105 DRIFT GUARD (ADMIN-ROLE-LOSS-FORENSICS-AND-FIX 2026-11-05):
        # the ephemeral QA-admin session must NOT be able to change its own
        # profiles.role through PostgREST. Pre-fix this exact PATCH returned
        # HTTP 204 live (profiles_update_self had lost its WITH CHECK — the
        # Phase-61 drift class) — which is the hole that let the owner's
        # admin role be rewritten. With 0105 live, BOTH the restored WITH
        # CHECK and the profiles_role_guard trigger refuse it. ALLOWED =
        # drift = RED (the daily 06:10 UTC run catches it within a day).
        if not env.get("probe_jwt"):
            return False, (
                "probe session missing — the self-role-write drift guard "
                "needs the ephemeral QA-admin session "
                "(scripts/db/probe_session.py); see the provisioning error "
                "above")
        if not env.get("anon"):
            return False, (
                "NEXT_PUBLIC_SUPABASE_ANON_KEY missing — the drift guard "
                "needs it (see docs/DB-MIGRATION-PIPELINE-2026-10-27.md §5)")
        # resolve the probe account's own profile row (service key, no PII
        # printed — the probe email is a throwaway @alkemos-test.com)
        st, rows = http("GET", env["sb"] + "/rest/v1/profiles?select=id"
                        f"&email=eq.{env['probe_email']}", env["service"])
        uid = ""
        if st == 200 and isinstance(rows, list) and rows:
            uid = rows[0].get("id", "")
        if not uid:
            return False, "probe profile row not found — cannot run the " \
                          "self-role-write drift guard"
        # the test itself: self-PATCH a role change with the probe's own JWT
        st, body = http("PATCH",
                        env["sb"] + f"/rest/v1/profiles?id=eq.{uid}",
                        env["anon"], token=env["probe_jwt"],
                        body={"role": "client"})
        ok = 400 <= st < 500
        detail = ("REJECTED (WITH CHECK + role guard live)"
                  if ok else "*** ALLOWED — ROLE-WRITE DRIFT (Phase-61 class) ***")
        return ok, f"self-PATCH own role as user -> HTTP {st}: {detail}"

    return False, f"unknown probe type {t!r}"


def main() -> int:
    sb = (os.environ.get("SUPABASE_URL")
          or os.environ.get("NEXT_PUBLIC_SUPABASE_URL", "")).rstrip("/")
    service = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")
    anon = os.environ.get("NEXT_PUBLIC_SUPABASE_ANON_KEY",
                          os.environ.get("SUPABASE_ANON_KEY", ""))

    if not sb or not service:
        return _die_config(
            "SUPABASE_URL/NEXT_PUBLIC_SUPABASE_URL + "
            "SUPABASE_SERVICE_ROLE_KEY must be set (repo Actions secrets "
            "already carry them)")

    env = {"sb": sb, "service": service, "anon": anon}

    files = applicable_migrations()
    if not files:
        print("::error::no applicable migration files found under "
              "supabase/migrations/ — cannot compute the latest version")
        return DRIFT
    latest_file = files[-1]

    # fetch the OpenAPI spec once (schema probes)
    st, swagger = http("GET", sb + "/rest/v1/", service)
    if st != 200 or not isinstance(swagger, dict) or "paths" not in swagger:
        print(f"::error::cannot read the PostgREST OpenAPI spec "
              f"(HTTP {st}) — {str(swagger)[:160]}")
        return DRIFT
    env["swagger"] = swagger

    by_file = {p["file"]: p for p in PROBES}

    # ---- ephemeral QA-admin session for the behavioral probes ----------
    # (QA-TEST-ACCOUNTS-CLOSE 2026-10-29: the gate no longer depends on a
    # persistent test admin or QA_PROBE_* secrets. The session is created,
    # used, and hard-deleted inside THIS run — cleanup happens even when a
    # probe fails, and crashed-run leftovers are swept by the next run.)
    needs_session = any(c["type"] in ("rpc_behavior", "self_role_patch_rejected")
                        for p in PROBES for c in p["checks"])
    probe_email = ""
    if needs_session:
        for note in probe_session.cleanup_stale(sb, service):
            print(f"- probe-session stale sweep: {note}")
        try:
            probe_email, probe_password = probe_session.create(sb, service)
            env["probe_email"] = probe_email
            env["probe_jwt"] = probe_session.signin(sb, anon,
                                                    probe_email, probe_password)
            print(f"- probe session: {probe_email} (ephemeral QA admin, "
                  "deleted at the end of this run)")
        except Exception as e:
            print(f"::error::ephemeral probe session could not be "
                  f"provisioned: {e}")
            env["probe_jwt"] = ""

    # ---- ephemeral ISOLATED test-client fixture (the 0102 lesson, issue
    # #8 — MIGRATION-PROBE-0102-ISOLATION 2026-11-24): same lifecycle as
    # the probe session — created, used, hard-deleted inside THIS run;
    # crashed-run leftovers are swept by the next run. Carries its own
    # deterministic subscription scenario so behavioral probes never
    # depend on (or print) real customer data.
    needs_fixture = any(c.get("use_fixture")
                        for p in PROBES for c in p["checks"])
    fixture_email = ""
    if needs_fixture:
        for note in probe_fixture.cleanup_stale(sb, service):
            print(f"- probe-fixture stale sweep: {note}")
        try:
            fixture_email, fixture_uid, fixture_search = \
                probe_fixture.create(sb, service)
            env["fixture_uid"] = fixture_uid
            env["fixture_search"] = fixture_search
            print(f"- probe fixture: {fixture_email} (ephemeral isolated "
                  "test client — expired premium + active coaching; "
                  "deleted at the end of this run)")
        except Exception as e:
            print(f"::error::isolated test-client fixture could not be "
                  f"provisioned: {e}")
            env["fixture_uid"] = ""

    try:
        def run_probe_row(p: dict) -> dict:
            """One registry row → its verdict row (re-runnable for retries)."""
            checks = []
            for c in p["checks"]:
                ok, detail = run_probe(c, env, swagger)
                checks.append({"check": c["type"], "ok": ok, "detail": detail})
            return {"label": p["label"], "strength": p["strength"],
                    "applies_to": p["file"],
                    "passed": all(c["ok"] for c in checks), "checks": checks}

        results = []
        for p in PROBES:  # ordered registry — advisory anchors first
            results.append(run_probe_row(p))

        # ---- PUSH-EVENT APPLY-RACE WINDOW (added 2026-12-27 —
        # MIGRATION-GATE stability, IMAGE-ALT-INTEGRITY task): on the push
        # that INTRODUCES migration N, the batch's db-migrate job applies N
        # WHILE this audit runs concurrently — the probe for N reads
        # absent/column-missing and the gate goes red for a migration that
        # the SAME batch lands minutes later (measured live: 0151 raced on
        # fff9c1cb #855, 0152 raced on deb2acbf #864 — both green on the
        # next run, both burned a red batch that BLOCKED-REDs their task
        # entries in the closure bot). NOT gate-weakening: the bounded
        # retry applies on PUSH events ONLY, ONLY while the LATEST
        # migration's own probe row is the failing one, ONLY within the
        # retry window — schedule/dispatch runs and genuinely-missing
        # older migrations still fail RED instantly, and the final verdict
        # after the window is exactly what the probes read, nothing less.
        retry_min = int(os.environ.get("MIGRATION_APPLY_RACE_RETRY_MINUTES", "12"))
        if (os.environ.get("GITHUB_EVENT_NAME") == "push"
                and by_file.get(latest_file) is not None and retry_min > 0):
            deadline = time.time() + retry_min * 60
            while (any(r["applies_to"] == latest_file and not r["passed"]
                       for r in results) and time.time() < deadline):
                print("::notice::push-event apply-race window — the LATEST "
                      f"migration's probe ({latest_file}) is failing while "
                      "the same batch's db-migrate apply is in flight; "
                      "re-reading it in 60s (bounded retry, verdict "
                      "unchanged at the end)")
                time.sleep(60)
                for i, r in enumerate(results):
                    if r["applies_to"] == latest_file and not r["passed"]:
                        row = by_file.get(r["applies_to"])
                        if row:
                            results[i] = run_probe_row(row)
    finally:
        if probe_email:
            print(f"- probe session cleanup: "
                  f"{probe_session.destroy(sb, service, probe_email)}")
        if fixture_email:
            print(f"- probe fixture cleanup: "
                  f"{probe_fixture.destroy(sb, service, fixture_email)}")

    # ---- verdict: EVERY registered probe must pass --------------------------
    # (not just the latest — the 2026-10-27 reconciliation proved why: 0103
    # (latest) is a no-op-on-prod reconciliation that passes while the OLDER
    # 0102 is the pending one that breaks the admin list. A retired
    # observable (0083-rollback class) is handled by REMOVING its registry
    # row, per the law in migration_probes.py.)
    latest_probe = by_file.get(latest_file)
    failing = [r for r in results if not r["passed"]]
    unverifiable = any(
        ("session missing" in c["detail"]
         or "ANON_KEY missing" in c["detail"]
         or "fixture missing" in c["detail"])
        for r in results for c in r["checks"] if not c["ok"])
    if latest_probe is None:
        verdict = "UNVERIFIABLE"
        reason = (f"latest migration {latest_file} has NO probe row in "
                  f"scripts/db/migration_probes.py — the 2026-10-27 law "
                  f"requires every migration to ship its probe")
    elif failing:
        verdict = "UNVERIFIABLE" if unverifiable else "NOT-APPLIED"
        details = "; ".join(
            f"{r['label']}: " + " | ".join(
                c["detail"] for c in r["checks"] if not c["ok"])
            for r in failing)
        reason = (f"{len(failing)} registered migration probe(s) failing — "
                  f"{details}")
    else:
        verdict, reason = "APPLIED", (
            f"latest migration {latest_file} probes PASS on production "
            f"(all {len(results)} registered probes green)")

    # ---- report ------------------------------------------------------------
    lines = ["## Migration state gate (DB-MIGRATION-PIPELINE)",
             "",
             f"- **Latest applicable migration:** `{latest_file}`",
             f"- **Verdict:** **{verdict}** — {reason}",
             "",
             "| migration | strength | verdict | evidence |",
             "|---|---|---|---|"]
    for r in results:
        ev = "<br>".join(c["detail"] for c in r["checks"])
        lines.append(f"| {r['label']} | {r['strength']} | "
                     f"{'PASS' if r['passed'] else 'FAIL'} | {ev} |")
    summary = "\n".join(lines)
    print(summary)
    step_summary = os.environ.get("GITHUB_STEP_SUMMARY")
    if step_summary:
        with open(step_summary, "a", encoding="utf-8") as fh:
            fh.write(summary + "\n\n")

    if os.environ.get("MIGRATION_STATE_JSON"):
        payload = {"latest": latest_file, "verdict": verdict,
                   "reason": reason, "probes": results}
        with open(os.environ["MIGRATION_STATE_JSON"], "w",
                  encoding="utf-8") as fh:
            json.dump(payload, fh, ensure_ascii=False, indent=2)

    if verdict == "APPLIED":
        return GREEN

    print(f"::error::MIGRATION DRIFT — {verdict}: {reason}")
    print("::error::A code deploy is NOT proof of DB migration application. "
          "Apply the pending migration(s) via the pipeline "
          "(SUPABASE_DB_URL secret → db-migrate) or the documented manual "
          "channel, then this gate turns green automatically.")
    return DRIFT


if __name__ == "__main__":
    raise SystemExit(main())
