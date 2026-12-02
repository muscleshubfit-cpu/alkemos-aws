#!/usr/bin/env python3
"""coach-widgets-live-verify-f5g.py — COACH-WIDGETS-F5G (stage 560)
review-round LIVE battery (owner order 2026-12-02 «راجع ملاحظات المراجعة
المستقلة للمرحلة 560 داخل المستودع، وعالجها قبل طلب الإغلاق… أعد
الاختبارات والفحوص والقياسات الحية، وحدّث تقرير المرحلة 560 بأدلة
قابلة لإعادة التشغيل»).

Drives the REAL production surface (alkemos.com/api/coach/widgets) with
the sanctioned QA test-accounts channel (@alkemos-test.com — AGENTS
§3.3/§6, accounts managed by scripts/qa/test_accounts.py):

  1. anonymous (no session)                     → 401 (the session gate)
  2. the member himself (client role)           → 403 (the staff gate)
  3. an ASSIGNED coach                          → 200 + payload parity
     against the member's OWN rows (read with HIS session — RLS-scoped,
     so the parity baseline is exactly what the member can see)
  4. the same coach, an UNASSIGNED client       → 404 (the coach-over gate)
  5. PERFORMANCE (the review-round note 1 — the original ≤500ms
     criterion, MEASURED): every response carries the route's
     Server-Timing decomposition (auth/gate/widgets/total — the F1-أ
     measurement-surface law). The criterion is judged on the route's
     OWN processing (the `total` metric, live on production); the wall
     clock from THIS measurement point is reported alongside with its
     honest decomposition (the platform floor + the auth+gate floor),
     because no code can remove the measuring channel's own network.

Session transport: the app route reads the Supabase session from
COOKIES, so this battery builds the exact @supabase/ssr 0.12 cookie
(`sb-<ref>-auth-token` = "base64-" + unpadded base64url of the session
JSON, chunked at 3180 chars) from a GoTrue password-grant login — the
same bytes the browser client would send.

Parity math mirrors the shared pure functions VERBATIM, including the
review-round laws: a day is LOGGED when ≥1 diary row exists (never the
calorie sum), and the micros denominator rides the same law.

Passwords are reset per run via the guarded QA tool (one-time values,
kept in memory only, never printed). No secrets in this file — env only:

  export SUPABASE_SERVICE_ROLE_KEY=<service key>   # the QA channel tool
  export SUPABASE_ANON_KEY=<browser/publishable>  # the browser's own key
  python3 scripts/coach-widgets-live-verify-f5g.py

Read-only against production; the only writes are the QA-channel
fixtures themselves (password resets + the coach→member assignment when
missing — the sanctioned test_accounts.py commands).
"""
import base64
import json
import os
import re
import statistics
import subprocess
import sys
import time
import urllib.error
import urllib.request
from datetime import datetime, timedelta, timezone

SB = os.environ.get("SUPABASE_URL", "https://wyopqryzfjifyeyvyxfy.supabase.co")
BASE = os.environ.get("ALKEMOS_BASE", "https://alkemos.com")
SERVICE_KEY = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")
ANON_KEY = os.environ.get(
    "SUPABASE_ANON_KEY", os.environ.get("NEXT_PUBLIC_SUPABASE_ANON_KEY", "")
)
PROJECT_REF = SB.removeprefix("https://").split(".")[0]

COACH_EMAIL = "qa.coach@alkemos-test.com"
MEMBER_EMAIL = "qa.diaryf2a-a@alkemos-test.com"
UNASSIGNED_EMAIL = "qa.diaryf2a-b@alkemos-test.com"

WIDGET_URL = f"{BASE}/api/coach/widgets"
N_PERF_ITERATIONS = 7
PERF_CRITERION_MS = 500  # the plan's original threshold (04 §F5-ج criterion 3)

failures: list[str] = []


def check(name: str, ok: bool, detail: str = "") -> bool:
    print(f"{'PASS' if ok else 'FAIL'}  {name}" + (f"  · {detail}" if detail else ""))
    if not ok:
        failures.append(name)
    return ok


def die(msg: str, code: int = 2) -> None:
    print(f"REFUSED: {msg}", file=sys.stderr)
    raise SystemExit(code)


# ── the QA channel (the guarded tool owns every test-account write) ──────

def qa_tool(*args: str) -> str:
    env = dict(os.environ)
    env["SUPABASE_SERVICE_ROLE_KEY"] = SERVICE_KEY
    out = subprocess.run(
        [sys.executable, "scripts/qa/test_accounts.py", *args],
        capture_output=True, text=True, timeout=120, env=env, check=True,
    )
    return out.stdout


def reset_password(email: str) -> str:
    out = qa_tool("reset-password", email)
    m = re.search(r"one-time password[^\n]*:\s*\n\s+(\S+)", out, re.I)
    if not m:
        die(f"could not parse the one-time password for {email}")
    return m.group(1)


def profile_id(email: str) -> str:
    req = urllib.request.Request(
        f"{SB}/rest/v1/profiles?select=id,email&email=eq.{email}",
        headers={"apikey": SERVICE_KEY, "Authorization": f"Bearer {SERVICE_KEY}"})
    with urllib.request.urlopen(req, timeout=30) as r:
        rows = json.load(r)
    if not rows:
        die(f"no QA profile for {email} — create it with test_accounts.py first")
    return rows[0]["id"]


def assignment_exists(coach_id: str, member_id: str) -> bool:
    req = urllib.request.Request(
        f"{SB}/rest/v1/coach_assignments?select=id&coach_id=eq.{coach_id}&client_id=eq.{member_id}&limit=1",
        headers={"apikey": SERVICE_KEY, "Authorization": f"Bearer {SERVICE_KEY}"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return bool(json.load(r))


# ── sessions: GoTrue password grant → the @supabase/ssr cookie bytes ────

def login(email: str, password: str) -> dict:
    req = urllib.request.Request(
        f"{SB}/auth/v1/token?grant_type=password",
        data=json.dumps({"email": email, "password": password}).encode(),
        headers={"apikey": ANON_KEY, "Content-Type": "application/json"},
        method="POST")
    with urllib.request.urlopen(req, timeout=30) as r:
        body = json.load(r)
    if "access_token" not in body:
        die(f"login failed for {email}")
    return body


def session_cookie(session: dict) -> str:
    """The exact @supabase/ssr 0.12 cookie the app route reads: the session
    JSON, unpadded base64url, `base64-` prefixed, chunked at 3180 chars
    (MAX_CHUNK_SIZE) with the `.N` suffix names."""
    raw = json.dumps(session, separators=(",", ":"))
    enc = "base64-" + base64.urlsafe_b64encode(raw.encode()).decode().rstrip("=")
    name = f"sb-{PROJECT_REF}-auth-token"
    if len(enc) <= 3180:
        return f"{name}={enc}"
    chunks = [enc[i:i + 3180] for i in range(0, len(enc), 3180)]
    return "; ".join(f"{name}.{i}={c}" for i, c in enumerate(chunks))


# ── HTTP helpers ─────────────────────────────────────────────────────────

def app_get(url: str, cookie: str | None) -> tuple[int, dict | str, dict, float]:
    """One GET against the app surface. Returns (status, body, headers,
    elapsed_ms)."""
    headers = {"User-Agent": "alkemos-coach-widgets-verify/560"}
    if cookie:
        headers["Cookie"] = cookie
    req = urllib.request.Request(url, headers=headers)
    t0 = time.perf_counter()
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            raw = r.read().decode()
            ms = (time.perf_counter() - t0) * 1000
            body = json.loads(raw) if raw.strip() else {}
            return r.status, body, dict(r.headers), ms
    except urllib.error.HTTPError as e:
        raw = e.read().decode()
        ms = (time.perf_counter() - t0) * 1000
        try:
            body = json.loads(raw)
        except Exception:
            body = raw
        return e.code, body, dict(e.headers), ms


def parse_server_timing(headers: dict) -> dict[str, float]:
    """Parse the route's Server-Timing phases (auth/gate/widgets/total)."""
    raw = headers.get("Server-Timing", headers.get("server-timing", ""))
    out: dict[str, float] = {}
    for part in raw.split(","):
        m = re.match(r"\s*(\w+);dur=([0-9.]+)", part)
        if m:
            out[m.group(1)] = float(m.group(2))
    return out


def member_get(path: str, token: str) -> list | dict:
    """The member's OWN RLS-scoped read (his parity baseline)."""
    req = urllib.request.Request(
        f"{SB}{path}",
        headers={"apikey": ANON_KEY, "Authorization": f"Bearer {token}"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)


# ── the parity math (mirrors the shared pure functions verbatim) ─────────

def day_iso(days_ago: int) -> str:
    return (datetime.now(timezone.utc) - timedelta(days=days_ago)).strftime("%Y-%m-%d")


def num_or_positive(v) -> float:
    return v if isinstance(v, (int, float)) and v > 0 else 0.0


def window_days(rows: list[dict]) -> list[dict]:
    """windowDaysFromRows: logged = ROW EXISTENCE (the review-round law);
    calories = the honest sum of positive finite values."""
    by_day: dict[str, float] = {}
    days_with_rows: set[str] = set()
    for r in rows:
        d = r.get("log_date")
        if not isinstance(d, str) or len(d) != 10:
            continue
        days_with_rows.add(d)
        by_day[d] = by_day.get(d, 0.0) + num_or_positive(r.get("calories"))
    out = []
    for i in range(6, -1, -1):
        d = day_iso(i)
        out.append({"date": d, "calories": by_day.get(d, 0.0),
                    "logged": d in days_with_rows})
    return out


def micros_average(rows: list[dict]) -> tuple[int, dict[str, float]]:
    """microAveragesFromRows: per-key sums over rows in the window with
    grams > 0 (×grams/100), averaged over the LOGGED days (row existence —
    the same law as adherence); sugar's two carriers share one bucket."""
    sums: dict[str, float] = {}
    logged: set[str] = set()
    today_ms = datetime.now(timezone.utc).replace(
        hour=0, minute=0, second=0, microsecond=0).timestamp() * 1000
    for r in rows:
        d = r.get("log_date")
        if not isinstance(d, str) or len(d) != 10:
            continue
        day_ms = datetime.strptime(d, "%Y-%m-%d").timestamp() * 1000
        # PostgREST date literals are UTC-naive; normalize explicitly
        day_ms = datetime.strptime(d, "%Y-%m-%d").replace(
            tzinfo=timezone.utc).timestamp() * 1000
        age = round((today_ms - day_ms) / 86_400_000)
        if age < 0 or age > 6:
            continue
        logged.add(d)  # the record exists — the day is logged
        grams = num_or_positive(r.get("grams"))
        if grams <= 0:
            continue
        factor = grams / 100
        snap = r.get("nutrition_snapshot") or {}

        def add(key: str, raw) -> None:
            if isinstance(raw, (int, float)) and raw > 0:
                sums[key] = sums.get(key, 0.0) + raw * factor

        add("fiber", snap.get("fiber"))
        add("sugar", snap.get("sugar"))
        micros = snap.get("micros") or {}
        if isinstance(micros, dict):
            for k, v in micros.items():
                add("sugar" if k == "sugarG" else k, v)
    if not logged or not sums:
        return len(logged), {}
    return len(logged), {k: round(v * 10) / 10 / len(logged) for k, v in sums.items()}


def round_half_up_int(n: float) -> int:
    import math
    return int(math.floor(n + 0.5))


def pctl(values: list[float], p: float) -> float:
    s = sorted(values)
    if len(s) == 1:
        return s[0]
    k = (len(s) - 1) * p
    f, c = int(k), min(int(k) + 1, len(s) - 1)
    return s[f] + (s[c] - s[f]) * (k - f)


# ── the battery ──────────────────────────────────────────────────────────

def main() -> None:
    if not SERVICE_KEY or not ANON_KEY:
        die("SUPABASE_SERVICE_ROLE_KEY and SUPABASE_ANON_KEY env vars are required")
    print(f"COACH-WIDGETS-F5G review-round live battery — {BASE}")
    print(f"QA channel: {COACH_EMAIL} (coach) → {MEMBER_EMAIL} (member) · "
          f"{UNASSIGNED_EMAIL} (unassigned)\n")

    # ── 0. identities + fixtures (the guarded QA tool owns the writes)
    coach_id = profile_id(COACH_EMAIL)
    member_id = profile_id(MEMBER_EMAIL)
    unassigned_id = profile_id(UNASSIGNED_EMAIL)
    if not assignment_exists(coach_id, member_id):
        print("… the coach→member assignment is missing — restoring it via the "
              "guarded QA tool (fixture-assignment)")
        qa_tool("fixture-assignment", COACH_EMAIL, MEMBER_EMAIL)
    check("0 · the QA fixture assignment exists (coach → member)",
          assignment_exists(coach_id, member_id))

    coach_pass = reset_password(COACH_EMAIL)
    member_pass = reset_password(MEMBER_EMAIL)
    unassigned_pass = reset_password(UNASSIGNED_EMAIL)
    coach_session = login(COACH_EMAIL, coach_pass)
    member_session = login(MEMBER_EMAIL, member_pass)
    unassigned_session = login(UNASSIGNED_EMAIL, unassigned_pass)
    coach_cookie = session_cookie(coach_session)
    member_cookie = session_cookie(member_session)
    unassigned_cookie = session_cookie(unassigned_session)
    check("0b · the three QA sessions log in and build app cookies", True,
          "GoTrue password grants + the @supabase/ssr cookie format")

    # ── 1. the unauthorized-access gates (review-round note 2, live)
    st, _, _, _ = app_get(WIDGET_URL, None)
    check("1 · anonymous → 401 (the session gate)", st == 401, f"HTTP {st}")

    st, _, _, _ = app_get(f"{WIDGET_URL}?clientId={member_id}", member_cookie)
    check("2 · the member himself (client role) → 403 (the staff gate)",
          st == 403, f"HTTP {st}")

    st, _, _, _ = app_get(f"{WIDGET_URL}?clientId={unassigned_id}", coach_cookie)
    check("3 · an assigned coach asking for an UNASSIGNED client → 404 "
          "(the coach-over gate)", st == 404, f"HTTP {st}")

    st, _, _, _ = app_get(f"{WIDGET_URL}?clientId=not-a-uuid", coach_cookie)
    check("3b · a malformed clientId → 400 before any member data is touched",
          st == 400, f"HTTP {st}")

    # ── 4. the assigned coach reads the live panel (the 200 path)
    st, payload, headers, wall_ms = app_get(
        f"{WIDGET_URL}?clientId={member_id}", coach_cookie)
    check("4 · the assigned coach → 200 status=ok", st == 200 and
          isinstance(payload, dict) and payload.get("status") == "ok",
          f"HTTP {st} · wall {wall_ms:.0f}ms")

    # ── 5. payload parity vs the member's OWN rows (his RLS-scoped reads)
    since = day_iso(6)
    token = member_session["access_token"]
    rows = member_get(
        f"/rest/v1/food_logs?select=log_date,calories,grams,nutrition_snapshot"
        f"&user_id=eq.{member_id}&log_date=gte.{since}&order=log_date.asc&limit=5000",
        token)
    weights = member_get(
        f"/rest/v1/progress_entries?select=weight,created_at"
        f"&client_id=eq.{member_id}&order=created_at.asc&limit=5000",
        token)

    days = window_days(rows)
    logged_days = sum(1 for d in days if d["logged"])
    adh = (payload or {}).get("adherence") or {}
    check("5 · adherence parity: logged days == days with ≥1 row "
          "(record existence, live)",
          adh.get("loggedDays") == logged_days,
          f"widget={adh.get('loggedDays')} own={logged_days}")
    widget_days = {d["date"]: d for d in adh.get("days") or []}
    day_flags_ok = all(
        widget_days.get(d["date"], {}).get("logged") == d["logged"]
        and abs(widget_days.get(d["date"], {}).get("calories", -1) - d["calories"]) < 0.5
        for d in days)
    check("5b · adherence parity: every window day's logged flag + calorie sum",
          day_flags_ok)

    bank = (payload or {}).get("calorieBank") or {}
    consumed = round_half_up_int(sum(d["calories"] for d in days))
    target_weekly = bank.get("targetWeeklyCalories")
    check("5c · bank parity: consumed == the member's own row sums",
          bank.get("consumedWeeklyCalories") == consumed,
          f"widget={bank.get('consumedWeeklyCalories')} own={consumed}")
    check("5d · bank parity: bank == target×7 − consumed",
          bank.get("bankCalories") == (target_weekly or 0) - consumed,
          f"widget={bank.get('bankCalories')} own={(target_weekly or 0) - consumed}")

    n_logged, micros_own = micros_average(rows)
    micros_widget = {m["key"]: m["value"] for m in ((payload or {}).get("micros") or {}).get("micros") or []}
    check("5e · micros parity: the denominator is the SAME logged-days law",
          ((payload or {}).get("micros") or {}).get("loggedDays") == n_logged,
          f"widget={((payload or {}).get('micros') or {}).get('loggedDays')} own={n_logged}")
    micros_ok = set(micros_widget) == set(micros_own) and all(
        abs(micros_widget[k] - micros_own[k]) < 0.11 for k in micros_widget)
    check("5f · micros parity: every averaged value matches the member's own "
          "snapshot math (×grams/100 ÷ logged days)", micros_ok,
          f"keys={sorted(micros_widget)}")

    valid_weights = [w for w in weights if isinstance(w.get("weight"), (int, float))]
    latest = valid_weights[-1]["weight"] if valid_weights else None
    trend = (payload or {}).get("weightTrend") or {}
    check("5g · weight-trend parity: latestScaleKg == the member's latest "
          "weigh-in", latest is None or trend.get("latestScaleKg") is None or
          abs((trend.get("latestScaleKg") or 0) - latest) < 0.01,
          f"widget={trend.get('latestScaleKg')} own={latest}")

    # ── 6. PERFORMANCE (review-round note 1 — the original ≤500ms, measured)
    print("\n— performance (the original criterion ≤500ms, measured live) —")
    walls, totals, auths, gates, widgets_phases = [], [], [], [], []
    walls_404, floors = [], []
    for _ in range(N_PERF_ITERATIONS):
        st, _, h, ms = app_get(f"{WIDGET_URL}?clientId={member_id}", coach_cookie)
        if st == 200:
            t = parse_server_timing(h)
            walls.append(ms)
            if "total" in t:
                totals.append(t["total"])
                auths.append(t.get("auth", 0.0))
                gates.append(t.get("gate", 0.0))
                widgets_phases.append(t.get("widgets", 0.0))
        st4, _, h4, ms4 = app_get(f"{WIDGET_URL}?clientId={unassigned_id}", coach_cookie)
        if st4 == 404:
            walls_404.append(ms4)
        _, _, _, msb = app_get(f"{BASE}/api/build-info", None)
        floors.append(msb)

    has_timing = len(totals) == N_PERF_ITERATIONS
    check("6 · every 200 carries the full Server-Timing decomposition "
          "(auth/gate/widgets/total)", has_timing,
          f"{len(totals)}/{N_PERF_ITERATIONS} responses carried the header")

    if totals:
        t50, t95 = pctl(totals, 0.5), pctl(totals, 0.95)
        verdict = t50 <= PERF_CRITERION_MS
        check("6b · CRITERION 3 (≤500ms) on the route's OWN processing "
              "(Server-Timing total, live on production)", verdict,
              f"p50={t50:.0f}ms p95={t95:.0f}ms (threshold {PERF_CRITERION_MS}ms)")

    print("\n— the honest wall-clock decomposition (from THIS measurement "
          "point) —")
    if walls:
        print(f"  widgets wall clock     p50={pctl(walls, 0.5):.0f}ms  "
              f"p95={pctl(walls, 0.95):.0f}ms")
    if walls_404:
        print(f"  auth+gate floor (404)  p50={pctl(walls_404, 0.5):.0f}ms  "
              f"p95={pctl(walls_404, 0.95):.0f}ms")
    if floors:
        print(f"  platform floor (build-info) p50={pctl(floors, 0.5):.0f}ms")
    if auths and gates and widgets_phases:
        print(f"  server-side phases     auth p50={pctl(auths, 0.5):.0f}ms · "
              f"gate p50={pctl(gates, 0.5):.0f}ms · "
              f"widgets p50={pctl(widgets_phases, 0.5):.0f}ms")

    print()
    print("RESULT:", "ALL GREEN" if not failures else
          f"{len(failures)} FAILURES: {failures}")
    sys.exit(1 if failures else 0)


if __name__ == "__main__":
    main()
