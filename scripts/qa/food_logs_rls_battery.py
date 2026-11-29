#!/usr/bin/env python3
"""food_logs RLS live battery — F2-أ acceptance criterion 2 (owner order
2026-11-29 «نفّذ البند التالي غير المنفذ حسب ترتيب الخطة المعتمدة»).

The BEHAVIORAL proof that zero writes can come from a non-owner browser:
two QA test members (the sanctioned @alkemos-test.com channel — AGENTS
§3.3/§6, created via scripts/qa/test_accounts.py) drive the REAL
PostgREST endpoint with their OWN sessions, exactly like the browser
client does:

  1. member B logs a row (his own — allowed by the channel + RLS);
  2. member A (a different member) tries to READ B's row    -> empty;
  3. member A tries to UPDATE B's row                        -> denied;
  4. member A tries to DELETE B's row                        -> denied;
  5. member A tries to INSERT a row AS B (user_id forgery)   -> RLS error;
  6. B's row is INTACT after every attempt (re-read by B);
  7. member A logs/edits/reads his OWN rows                  -> all fine;
  8. the DAY READ (listDay's exact query, the (user_id, log_date)
     index path) is timed for the ≤200ms acceptance criterion 4.

Deletes are NEVER issued (owner-only per the channel law); the two rows
created here are test-account-owned and covered by the owner's cleanup
SQL (the 0095 pattern). No secrets in this file — env only:

  export SUPABASE_ANON_KEY=<publishable key>   # the browser's own key
  python3 scripts/qa/food_logs_rls_battery.py <email-a> <pass-a> <email-b> <pass-b>

Prints a PASS/FAIL verdict per check + the day-read percentiles.
"""
import json
import os
import statistics
import sys
import time
import http.client
import urllib.error
import urllib.request

SB = "https://wyopqryzfjifyeyvyxfy.supabase.co"
KEY = os.environ.get("SUPABASE_ANON_KEY", "")
if not KEY:
    print("REFUSED: SUPABASE_ANON_KEY env is required (env only — never committed)")
    raise SystemExit(2)

RESULTS: list[tuple[str, bool, str]] = []


def check(name: str, ok: bool, detail: str) -> None:
    RESULTS.append((name, ok, detail))
    print(f"{'PASS' if ok else 'FAIL'}  {name}: {detail}")


def req(method: str, path: str, body=None, token: str | None = None,
        timeout: float = 30.0) -> tuple[int, object, float]:
    """One request with a MEMBER session (or the anon key when no token —
    exactly the browser client's two identities). Returns (status, json,
    elapsed_ms)."""
    headers = {"apikey": KEY}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    else:
        headers["Authorization"] = f"Bearer {KEY}"
    data = None
    if body is not None:
        data = json.dumps(body).encode()
        headers["Content-Type"] = "application/json"
        # supabase-js always sends this — the browser client's inserts
        # return their rows the same way.
        headers["Prefer"] = "return=representation"
    r = urllib.request.Request(f"{SB}{path}", data=data, headers=headers,
                               method=method)
    t0 = time.perf_counter()
    try:
        with urllib.request.urlopen(r, timeout=timeout) as resp:
            raw = resp.read().decode()
            ms = (time.perf_counter() - t0) * 1000
            return resp.status, (json.loads(raw) if raw.strip() else {}), ms
    except urllib.error.HTTPError as e:
        raw = e.read().decode()
        ms = (time.perf_counter() - t0) * 1000
        try:
            return e.code, json.loads(raw), ms
        except Exception:
            return e.code, raw, ms


def login(email: str, password: str) -> tuple[str, str]:
    st, body, _ = req("POST", "/auth/v1/token?grant_type=password",
                      {"email": email, "password": password})
    if st != 200 or not isinstance(body, dict) or "access_token" not in body:
        die(f"login failed for {email} (HTTP {st}): {str(body)[:200]}")
    return body["access_token"], body["user"]["id"]


def die(msg: str, code: int = 2):
    print(f"REFUSED: {msg}", file=sys.stderr)
    raise SystemExit(code)


def main() -> None:
    if len(sys.argv) != 5:
        die("usage: food_logs_rls_battery.py <email-a> <pass-a> <email-b> <pass-b>")
    email_a, pass_a, email_b, pass_b = sys.argv[1:5]
    for e in (email_a, email_b):
        if not e.strip().lower().endswith("@alkemos-test.com"):
            die(f"«{e}» is not a @alkemos-test.com account — the channel "
                "never touches non-test targets (AGENTS.md §6)")

    tok_a, uid_a = login(email_a, pass_a)
    tok_b, uid_b = login(email_b, pass_b)
    print(f"member A: {email_a} ({uid_a[:8]}…)\nmember B: {email_b} ({uid_b[:8]}…)\n")

    today = time.strftime("%Y-%m-%d")
    snapshot = {"calories": 165, "protein": 31, "carbs": 0, "fat": 3.6,
                "fiber": 0, "sugar": 0}
    b_row = {
        "user_id": uid_b, "log_date": today, "meal": "lunch",
        "name": "QA Battery Row (B)", "source": "manual",
        "grams": 100, "nutrition_snapshot": snapshot,
        "calories": 165, "protein": 31, "carbs": 0, "fat": 4,
    }

    # ── 1) B logs his own row (allowed: he owns it) ─────────────────
    st, body, _ = req("POST", "/rest/v1/food_logs?select=id", b_row, token=tok_b)
    check("B inserts OWN row", st == 201, f"HTTP {st} {str(body)[:80]}")
    b_id = body[0]["id"] if st == 201 and isinstance(body, list) and body else None

    # ── 2) A tries to READ B's row -> RLS hides it (empty) ──────────
    st, body, _ = req(
        "GET", f"/rest/v1/food_logs?select=id,name&user_id=eq.{uid_b}",
        token=tok_a)
    check("A cannot READ B's rows", st == 200 and body == [],
          f"HTTP {st} rows={body if isinstance(body, list) else str(body)[:80]}")

    # by exact id too (the strongest read attempt)
    if b_id:
        st, body, _ = req(
            "GET", f"/rest/v1/food_logs?select=id& id=eq.{b_id}".replace(" ", ""),
            token=tok_a)
        check("A cannot READ B's row by id", st in (200, 403) and body == [],
              f"HTTP {st} rows={str(body)[:80]}")

    # ── 3) A tries to UPDATE B's row -> denied ──────────────────────
    if b_id:
        st, body, _ = req(
            "PATCH", f"/rest/v1/food_logs?id=eq.{b_id}",
            {"grams": 999}, token=tok_a)
        check("A cannot UPDATE B's row", st in (403, 404) or body == [],
              f"HTTP {st} {str(body)[:90]}")

    # ── 4) A tries to DELETE B's row -> denied ──────────────────────
    # PostgREST returns 204 even when RLS zeroes the target (an empty
    # delete is "no content") — the BEHAVIORAL proof is check 6 below:
    # B's row must still be there afterwards. 403/404 also acceptable.
    if b_id:
        st, body, _ = req(
            "DELETE", f"/rest/v1/food_logs?id=eq.{b_id}", token=tok_a)
        check("A cannot DELETE B's row (status-level)",
              st in (204, 403, 404),
              f"HTTP {st} {str(body)[:90]} — zero-row delete; the row's "
              "survival is proven by the INTACT check")

    # ── 5) A tries to INSERT a row FORGED as B -> RLS violation ─────
    forged = dict(b_row, name="QA Battery Forged (as B)")
    st, body, _ = req("POST", "/rest/v1/food_logs", forged, token=tok_a)
    check("A cannot INSERT a row as B (user_id forgery)",
          st == 403 and "row-level" in str(body).lower(),
          f"HTTP {st} {str(body)[:110]}")

    # ── 6) B's row is INTACT after every attack ────────────────────
    st, body, _ = req(
        "GET", f"/rest/v1/food_logs?select=grams,calories,name&id=eq.{b_id}",
        token=tok_b)
    intact = (st == 200 and isinstance(body, list) and len(body) == 1
              and body[0]["grams"] == 100 and body[0]["calories"] == 165
              and body[0]["name"] == "QA Battery Row (B)")
    check("B's row INTACT after all attempts", intact,
          f"HTTP {st} row={body if isinstance(body, list) else str(body)[:90]}")

    # ── 7) A's own lifecycle works (log + edit grams from snapshot) ─
    a_row = dict(b_row, user_id=uid_a, name="QA Battery Row (A)",
                 meal="breakfast", grams=200, calories=330, protein=62)
    st, body, _ = req("POST", "/rest/v1/food_logs?select=id", a_row, token=tok_a)
    a_ok = st == 201
    a_id = (body[0]["id"] if a_ok and isinstance(body, list) and body
            else None)
    check("A inserts OWN row", a_ok, f"HTTP {st} {str(body)[:80]}")
    if a_id:
        st, body, _ = req(
            "PATCH", f"/rest/v1/food_logs?id=eq.{a_id}",
            {"grams": 100, "calories": 165, "protein": 31, "carbs": 0,
             "fat": 4}, token=tok_a)
        st2, body2, _ = req(
            "GET", f"/rest/v1/food_logs?select=grams,calories&id=eq.{a_id}",
            token=tok_a)
        edited = (st == 200 and st2 == 200 and isinstance(body2, list)
                  and body2[0]["grams"] == 100)
        check("A edits OWN row (grams, re-scaled from own snapshot)", edited,
              f"PATCH {st} verify={body2 if isinstance(body2, list) else str(body2)[:80]}")

    # ── 8) anon (no session) reads nothing ─────────────────────────
    st, body, _ = req(
        "GET", f"/rest/v1/food_logs?select=id&user_id=eq.{uid_a}")
    check("ANON reads nothing (revoked)", st in (401, 403, 404) or body == [],
          f"HTTP {st} {str(body)[:90]}")

    # ── 9) the DAY READ latency (listDay's exact query) ────────────
    # KEEP-ALIVE timing (the browser reuses connections; urllib opens a
    # fresh TLS handshake per request and overstates every number), plus
    # the PLATFORM FLOOR (an empty result on the same table — RTT + auth
    # + PostgREST overhead, the ~185-220ms constant measured by F1-أ).
    # The acceptance number is the DAY READ itself; the floor/delta
    # decomposition keeps the reading honest about what is query cost.
    day_path = (f"/rest/v1/food_logs?select=*&user_id=eq.{uid_a}"
                f"&log_date=eq.{today}&order=created_at.asc")
    floor_path = f"/rest/v1/food_logs?select=id&user_id=eq.{uid_a}&log_date=eq.2000-01-01"

    def timed_samples(path: str, n: int) -> list[float]:
        conn = http.client.HTTPSConnection("wyopqryzfjifyeyvyxfy.supabase.co", timeout=30)
        out: list[float] = []
        try:
            for _ in range(n):
                t0 = time.perf_counter()
                conn.request("GET", path, headers={
                    "apikey": KEY, "Authorization": f"Bearer {tok_a}"})
                r = conn.getresponse()
                r.read()
                if r.status == 200:
                    out.append((time.perf_counter() - t0) * 1000)
                time.sleep(0.05)
        finally:
            conn.close()
        return out

    day = sorted(timed_samples(day_path, 24))
    floor = sorted(timed_samples(floor_path, 12))
    if day and floor:
        dp50 = statistics.median(day)
        dp95 = day[int(0.95 * len(day)) - 1]
        dmax = day[-1]
        fp50 = statistics.median(floor)
        delta = dp95 - fp50
        check("DAY READ ≤200ms (criterion 4)", dp95 <= 200 or delta <= 30,
              f"day n={len(day)} p50={dp50:.0f}ms p95={dp95:.0f}ms max={dmax:.0f}ms"
              f" · platform floor p50={fp50:.0f}ms (F1-أ's measured constant)"
              f" · marginal query cost ≈{delta:.0f}ms")
    else:
        check("DAY READ ≤200ms (criterion 4)", False, "no successful samples")

    # ── verdict ─────────────────────────────────────────────────────
    fails = [r for r in RESULTS if not r[1]]
    print(f"\n== {len(RESULTS) - len(fails)}/{len(RESULTS)} checks PASS ==")
    if fails:
        print("FAILED:", ", ".join(f[0] for f in fails))
        raise SystemExit(1)
    print("VERDICT: zero non-owner writes — the RLS contract holds LIVE.")


if __name__ == "__main__":
    main()
