#!/usr/bin/env python3
"""coach-widgets-live-verify-f5g.py — COACH-WIDGETS-F5G (stage 560)
closure-completion LIVE battery (owner orders 2026-12-02 — SECOND round
«نفّذ استكمال إصلاح تحفظات إغلاق المرحلة 560 (F5-ج)… (1) إثبات معيار
الأداء على زمن الطلب الكامل، وليس "Server-Timing" وحده، مع قياس زمن ظهور
اللوحة فعليًا في المتصفح. (2) توثيق "p50" و"p95" لكل قياس، والتحقق من شرط
≤500ms وفق تعريف الخطة الأصلي؛ لا تغيّر تعريف المعيار لتجاوز الإخفاق…»
and THIRD round «استكمل مراجعة وإصلاح تحفظات الجولة الأخيرة… (1) أصلح قياس
ظهور اللوحة: لا تعتبر وجود عنصر "section" في DOM دليلًا على ظهوره. استخدم
تحققًا فعليًا من ظهوره المرئي في Chromium، مع التحقق من "visibility"
و"display" والأبعاد المرئية، ثم أعد القياس الحي ووثّق p50 وp95. (2) لا
تغيّر عتبة 500ms ولا تعريف معيار الخطة…» — this file carries both rounds'
judgment surfaces; the third round replaced the appearance surface: DOM
presence no longer counts as appearance).

Drives the REAL production surface (alkemos.com/api/coach/widgets) with
the sanctioned QA test-accounts channel (@alkemos-test.com — AGENTS
§3.3/§6, accounts managed by scripts/qa/test_accounts.py):

  1. anonymous (no session)                     → 401 (the session gate)
  2. the member himself (client role)           → 403 (the staff gate)
  3. an ASSIGNED coach                          → 200 + payload parity
     against the member's OWN rows (read with HIS session — RLS-scoped,
     so the parity baseline is exactly what the member can see)
  4. the same coach, an UNASSIGNED client       → 404 (the coach-over gate)
  5. PERFORMANCE — the owner's judgment surfaces (order §1/§2): the plan
     criterion «أداء: تحميل اللوحة ≤500ms» (04 §F5-ج criterion 3) is
     measured and judged HONESTLY, with p50 AND p95 documented for every
     surface, and the threshold is NOT redefined in either direction:

       6b · the FULL REQUEST time of the API (the complete GET, wall
            clock from this client — a fresh TCP+TLS connection per
            request, i.e. the conservative cold-connection bound);
       7a · the FULL REQUEST time AS THE REAL BROWSER MEASURES IT (the
            panel's own fetch on the warm HTTP/2 connection — Chromium
            resource timing, startTime→responseEnd);
       7b · the panel's ACTUAL VISUAL appearance time in the browser
            (navigation → the panel section VISIBLY RENDERED in real
            Chromium). DOM presence is NOT appearance (owner's order
            2026-12-02 «لا تعتبر وجود عنصر "section" في DOM دليلًا على
            ظهوره»): the in-page recorder only fires when the section is
            RENDERED — computed `visibility` not hidden/collapse, computed
            `display` not none, and a REAL visible box (both dimensions
            ≥1 CSS px via getBoundingClientRect) — and the timestamp is
            taken at the NEXT PAINT FRAME (requestAnimationFrame), the
            frame Chromium actually paints the visible panel. The DOM
            insertion moment is kept as a DIAGNOSTIC only, and every run
            is cross-checked natively (locator.is_visible + bounding box).

     The route's Server-Timing decomposition (auth/gate/widgets/total)
     stays as the DIAGNOSTIC of the route's own server-side processing
     (the F1-أ measurement-surface law) — reported with its own p50/p95,
     but it is no longer the surface the criterion is judged on
     (the owner's order: «وليس Server-Timing وحده»).

     A criterion check FAILS when p50 OR p95 exceeds 500ms — the honest
     verdict; an unproven success is never reported (order §3).

  6. build-info evidence (the deployed commit the numbers were measured
     against — the closure report cites it).

Session transport: the app route reads the Supabase session from
COOKIES, so this battery builds the exact @supabase/ssr 0.12 cookie
(`sb-<ref>-auth-token` = "base64-" + unpadded base64url of the session
JSON, chunked at 3180 chars) from a GoTrue password-grant login — the
same bytes the browser client would send. The BROWSER phase sets the
same cookie on a real Chromium context (NOT httpOnly — @supabase/ssr's
browser client reads the session back from document.cookie).

Browser dependency (phase 7): python3 -m pip install playwright &&
python3 -m playwright install chromium — the battery FAILS loudly if
it is missing (the browser measurement is the owner's requirement, not
an optional extra).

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
N_PERF_ITERATIONS = 12
N_BROWSER_RUNS = 7
PERF_CRITERION_MS = 500  # the plan's original threshold (04 §F5-ج criterion 3)

# the F5-ج panel section (the success state — the loading/error cards
# render plain Cards, never this section; English default surface + the
# Arabic /ar twin, so the selector is locale-proof)
PANEL_SELECTOR = (
    'section[aria-label="Client analytics"], '
    'section[aria-label="لوحة متابعة العميل"]'
)

# in-page recorder — THIRD review round (owner's order 2026-12-02 «لا تعتبر
# وجود عنصر "section" في DOM دليلًا على ظهوره»): the OLD §10 observer fired
# on querySelector alone (DOM insertion), which is NOT visual appearance —
# an element can sit in the DOM display:none / visibility:hidden / with a
# zero-size box. The recorder now fires ONLY on ACTUAL visual appearance:
# computed visibility (not hidden/collapse) + computed display (not none) +
# a real visible box (getBoundingClientRect, both dimensions ≥1 CSS px), and
# the timestamp is taken at the NEXT PAINT FRAME (requestAnimationFrame) —
# the frame Chromium actually paints the visible section. The DOM insertion
# moment (__panelDomAt) stays as a DIAGNOSTIC, and the visible box at record
# time is kept as EVIDENCE (__panelVisibleRect). MutationObserver is the
# primary detector (childList + style/class/hidden attributes — visibility
# can change without a DOM insertion); the 10ms interval is the fallback.
# documentElement may not exist at init-script time, so the observer is
# guarded (the interval always runs).
PANEL_OBSERVER_JS = """
(() => {
  if (window.__panelVisibleAt !== undefined) return;
  window.__panelVisibleAt = null;   // navigation → the panel VISIBLY rendered
  window.__panelDomAt = null;      // diagnostic: the section enters the DOM
  window.__panelVisibleRect = null; // evidence: the visible box when recorded
  const SEL = 'section[aria-label="Client analytics"], section[aria-label="لوحة متابعة العميل"]';
  // ACTUAL visual-appearance check — DOM presence alone proves nothing.
  const visibleEl = () => {
    for (const el of document.querySelectorAll(SEL)) {
      if (!el.isConnected) continue;
      const cs = getComputedStyle(el);
      if (cs.display === 'none') continue;               // not rendered
      if (cs.visibility === 'hidden' || cs.visibility === 'collapse') continue;
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) continue;        // no visible box
      return el;
    }
    return null;
  };
  let rafPending = false;
  const tryRecord = () => {
    if (window.__panelDomAt === null && document.querySelector(SEL)) {
      window.__panelDomAt = performance.now();          // diagnostic only
    }
    if (window.__panelVisibleAt !== null) {
      clearInterval(iv); try { obs.disconnect(); } catch (e) {}
      return;
    }
    const el = visibleEl();
    if (!el || rafPending) return;
    rafPending = true;
    // record at the NEXT PAINT FRAME — the moment Chromium paints the
    // visible panel; if it flipped back hidden before the frame, keep waiting.
    requestAnimationFrame(() => {
      rafPending = false;
      const el2 = visibleEl();
      if (!el2 || window.__panelVisibleAt !== null) return;
      const r = el2.getBoundingClientRect();
      const vw = innerWidth, vh = innerHeight;
      window.__panelVisibleAt = performance.now();
      window.__panelVisibleRect = {
        w: Math.round(r.width), h: Math.round(r.height),
        inViewport: r.top < vh && r.bottom > 0 && r.left < vw && r.right > 0,
      };
      clearInterval(iv); try { obs.disconnect(); } catch (e) {}
    });
  };
  let obs = { disconnect: () => {} };
  try {
    obs = new MutationObserver(tryRecord);
    obs.observe(document.documentElement, {
      childList: true, subtree: true, attributes: true,
      attributeFilter: ['style', 'class', 'hidden'],
    });
  } catch (e) { /* documentElement not ready yet — the interval is the fallback */ }
  const iv = setInterval(tryRecord, 10);
  tryRecord();
})();
"""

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
    """The exact @supabase/ssr 0.12 cookie header the app route reads."""
    return "; ".join(f"{n}={v}" for n, v in session_cookie_pairs(session))


def session_cookie_pairs(session: dict) -> list[tuple[str, str]]:
    """The @supabase/ssr 0.12 cookie(s): the session JSON, unpadded
    base64url, `base64-` prefixed, chunked at 3180 chars (MAX_CHUNK_SIZE)
    with the `.N` suffix names."""
    raw = json.dumps(session, separators=(",", ":"))
    enc = "base64-" + base64.urlsafe_b64encode(raw.encode()).decode().rstrip("=")
    name = f"sb-{PROJECT_REF}-auth-token"
    if len(enc) <= 3180:
        return [(name, enc)]
    chunks = [enc[i:i + 3180] for i in range(0, len(enc), 3180)]
    return [(f"{name}.{i}", c) for i, c in enumerate(chunks)]


# ── HTTP helpers ─────────────────────────────────────────────────────────

def app_get(url: str, cookie: str | None) -> tuple[int, dict | str, dict, float]:
    """One GET against the app surface. Returns (status, body, headers,
    elapsed_ms). NOTE: urllib opens a FRESH TCP+TLS connection per call —
    this is the CONSERVATIVE cold-connection bound of the full request
    time; the realistic warm-connection number is the browser's own
    resource timing (phase 7)."""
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


def ms(v: float) -> str:
    return f"{v:.0f}ms"


def p5095(values: list[float]) -> str:
    return f"p50={ms(pctl(values, 0.5))} p95={ms(pctl(values, 0.95))}"


def samples(values: list[float]) -> str:
    return "samples=[" + ", ".join(f"{v:.0f}" for v in values) + "]"


# ── the browser phase (the panel's ACTUAL VISUAL appearance in Chromium) ──

def browser_panel_phase(coach_session: dict, member_id: str) -> None:
    """The owner's orders §1 (2026-12-02): measure the panel's actual
    appearance time in a REAL browser — navigation → the panel section
    VISIBLY rendered (NOT its mere presence in the DOM: the in-page
    recorder verifies computed visibility + display + a real visible box
    and timestamps the NEXT PAINT FRAME), cross-checked natively
    (locator.is_visible + bounding_box, non-degenerate box enforced) —
    plus the panel's own fetch duration as the browser itself measured
    it (resource timing, startTime→responseEnd). Fresh context per run =
    the cold first-visit experience (no cache, no service worker
    carry-over)."""
    print("\n— the browser phase (a real headless Chromium, cold context "
          "per run — appearance = VISIBLY RENDERED, never DOM presence) —")
    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        check("7 · the browser phase can run (playwright + chromium)", False,
              "python3 -m pip install playwright && python3 -m playwright "
              "install chromium — the owner's order requires the browser "
              "measurement")
        return

    nav_to_panel: list[float] = []   # navigation → panel VISIBLY rendered
    dom_to_visible: list[float] = []  # diagnostic: DOM insertion → visible
    boxes: list[tuple[int, int]] = [] # evidence: the visible box per run
    in_vp = 0                         # evidence: runs with box∩viewport ≠ ∅
    browser_req: list[float] = []    # the panel's own fetch, resource timing
    mount_at: list[float] = []       # when the fetch started (page mounted)
    dcls: list[float] = []
    loads: list[float] = []
    run_failures = 0

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        for i in range(N_BROWSER_RUNS):
            ctx = browser.new_context()
            # NOT httpOnly: @supabase/ssr's BROWSER client reads the
            # session back from document.cookie — httpOnly would leave
            # the app unauthenticated (login redirect, no panel).
            for name, value in session_cookie_pairs(coach_session):
                ctx.add_cookies([{
                    "name": name, "value": value, "domain": ".alkemos.com",
                    "path": "/", "secure": True, "httpOnly": False,
                    "sameSite": "Lax",
                }])
            page = ctx.new_page()
            page.add_init_script(PANEL_OBSERVER_JS)
            try:
                page.goto(f"{BASE}/coach/{member_id}", wait_until="commit",
                          timeout=90_000)
                # Playwright's OWN visibility gate (non-empty box, not
                # visibility:hidden) — the wait surface stays native.
                page.wait_for_selector(PANEL_SELECTOR, state="visible",
                                       timeout=90_000)
                # the recorder stamps the NEXT PAINT FRAME, which can
                # land a frame AFTER Playwright's poll returns — poll for
                # it briefly (it is already visible, so the frame is due).
                seen = page.evaluate("() => window.__panelVisibleAt")
                deadline = time.monotonic() + 10
                while seen is None and time.monotonic() < deadline:
                    page.wait_for_timeout(50)
                    seen = page.evaluate("() => window.__panelVisibleAt")
                dom_at = page.evaluate("() => window.__panelDomAt")
                rect = page.evaluate("() => window.__panelVisibleRect")
                # NATIVE cross-check — independent of the in-page recorder:
                # Chromium's own visibility + the real bounding box.
                loc = page.locator(PANEL_SELECTOR).first
                native_visible = loc.is_visible()
                native_box = loc.bounding_box()
                nav = page.evaluate(
                    "() => { const n = performance.getEntriesByType("
                    "'navigation')[0];"
                    " return {dcl: n.domContentLoadedEventEnd,"
                    " load: n.loadEventEnd}; }")
                entries = page.evaluate(
                    "() => performance.getEntriesByType('resource')"
                    ".filter(e => e.name.includes('/api/coach/widgets'))"
                    ".map(e => ({start: e.startTime, dur: e.duration}))")
                if seen is None:
                    raise RuntimeError(
                        "the panel is natively visible but the in-page "
                        "visual-appearance recorder never fired (observer "
                        "regression)")
                if not native_visible:
                    raise RuntimeError(
                        "the in-page recorder fired but Chromium's native "
                        "is_visible() disagrees — appearance NOT proven")
                # the box must be a REAL rendered panel, not a degenerate
                # sliver that merely satisfies the ≥1px observer floor.
                bw = int(round((native_box or {}).get("width", 0)))
                bh = int(round((native_box or {}).get("height", 0)))
                if bw < 100 or bh < 50:
                    raise RuntimeError(
                        f"the panel box is degenerate ({bw}×{bh}px) — "
                        "rendered but not visibly usable")
                nav_to_panel.append(float(seen))
                if dom_at is not None:
                    dom_to_visible.append(float(seen) - float(dom_at))
                boxes.append((bw, bh))
                if rect and rect.get("inViewport"):
                    in_vp += 1
                dcls.append(float(nav["dcl"]))
                loads.append(float(nav["load"]))
                if not entries:
                    raise RuntimeError(
                        "the panel rendered but no /api/coach/widgets "
                        "resource entry was recorded")
                browser_req.append(float(entries[-1]["dur"]))
                mount_at.append(float(entries[-1]["start"]))
                in_vp_run = " in viewport" if (rect and rect.get("inViewport")) else ""
                dom_str = "n/a" if dom_at is None else f"{float(dom_at):.0f}"
                print(f"  run {i + 1}/{N_BROWSER_RUNS}: panel VISIBLE at "
                      f"{seen:.0f}ms (box {bw}×{bh}px{in_vp_run}) · "
                      f"DOM at {dom_str}ms · "
                      f"panel fetch {entries[-1]['dur']:.0f}ms "
                      f"(started {entries[-1]['start']:.0f}ms) · "
                      f"DCL {nav['dcl']:.0f}ms")
            except Exception as e:
                run_failures += 1
                print(f"  run {i + 1}/{N_BROWSER_RUNS}: FAILED — {e}")
            finally:
                ctx.close()
        browser.close()

    check("7 · every browser run VISIBLY rendered the panel (in-page "
          "visibility/display/box recorder + native is_visible cross-check "
          "+ non-degenerate box)", run_failures == 0,
          f"{N_BROWSER_RUNS - run_failures}/{N_BROWSER_RUNS} runs · "
          + (f"boxes {min(b[0] for b in boxes)}×{min(b[1] for b in boxes)}–"
             f"{max(b[0] for b in boxes)}×{max(b[1] for b in boxes)}px · "
             f"{in_vp}/{len(boxes)} in viewport" if boxes else "no boxes"))

    if dom_to_visible:
        # the honest diagnostic: how much later than DOM insertion the
        # panel became VISIBLY rendered (the old §10 surface measured
        # only the DOM moment — this gap is what that number hid).
        print(f"  DOM insertion → visually rendered (diagnostic, p50): "
              f"{ms(pctl(dom_to_visible, 0.5))} "
              f"(p95 {ms(pctl(dom_to_visible, 0.95))})")

    if browser_req:
        ok = (pctl(browser_req, 0.5) <= PERF_CRITERION_MS
              and pctl(browser_req, 0.95) <= PERF_CRITERION_MS)
        check("7a · CRITERION 3 (≤500ms) on the FULL REQUEST time as the "
              "REAL BROWSER measures it (resource timing: the panel's own "
              "fetch, warm HTTP/2 connection)", ok,
              f"{p5095(browser_req)} (threshold {PERF_CRITERION_MS}ms) · "
              f"{samples(browser_req)}")

    if nav_to_panel:
        ok = (pctl(nav_to_panel, 0.5) <= PERF_CRITERION_MS
              and pctl(nav_to_panel, 0.95) <= PERF_CRITERION_MS)
        check("7b · CRITERION 3 (≤500ms) on the panel's ACTUAL VISUAL "
              "appearance in the browser (navigation → section VISIBLY "
              "rendered: visibility+display+visible box verified, stamped "
              "at the paint frame — DOM presence alone counts for nothing)",
              ok,
              f"{p5095(nav_to_panel)} (threshold {PERF_CRITERION_MS}ms) · "
              f"{samples(nav_to_panel)}")

    # the honest decomposition: what the browser's time is made of
    if nav_to_panel and browser_req and dcls:
        print("  decomposition (p50): page load (DCL) "
              f"{ms(pctl(dcls, 0.5))} → panel mounts + fetch starts at "
              f"{ms(pctl(mount_at, 0.5))} (after hydration + the page's own "
              "data fetches) → the panel's own fetch takes "
              f"{ms(pctl(browser_req, 0.5))} → the section renders and is "
              "VISIBLY painted")


# ── the battery ──────────────────────────────────────────────────────────

def main() -> None:
    if not SERVICE_KEY or not ANON_KEY:
        die("SUPABASE_SERVICE_ROLE_KEY and SUPABASE_ANON_KEY env vars are required")
    print(f"COACH-WIDGETS-F5G closure-completion live battery — {BASE}")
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

    # ── 1. the unauthorized-access gates (live)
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

    # ── 6. PERFORMANCE (the owner's judgment surfaces, p50 AND p95 each)
    print("\n— performance: the full request time (the criterion) + the "
          "Server-Timing decomposition (the diagnostic) —")
    walls, totals, auths, gates, widgets_phases = [], [], [], [], []
    walls_404, floors = [], []
    for _ in range(N_PERF_ITERATIONS):
        st, _, h, w = app_get(f"{WIDGET_URL}?clientId={member_id}", coach_cookie)
        if st == 200:
            walls.append(w)
            t = parse_server_timing(h)
            if "total" in t:
                totals.append(t["total"])
                auths.append(t.get("auth", 0.0))
                gates.append(t.get("gate", 0.0))
                widgets_phases.append(t.get("widgets", 0.0))
        st4, _, h4, w4 = app_get(f"{WIDGET_URL}?clientId={unassigned_id}", coach_cookie)
        if st4 == 404:
            walls_404.append(w4)
        _, _, _, msb = app_get(f"{BASE}/api/build-info", None)
        floors.append(msb)

    has_timing = len(totals) == N_PERF_ITERATIONS
    check("6a · every 200 carries the full Server-Timing decomposition "
          "(auth/gate/widgets/total) — the permanent diagnostic surface",
          has_timing,
          f"{len(totals)}/{N_PERF_ITERATIONS} responses carried the header")

    # THE CRITERION (order §2): the FULL REQUEST time, honest p50 AND p95 —
    # the threshold is the plan's original ≤500ms, unchanged.
    if walls:
        ok = (pctl(walls, 0.5) <= PERF_CRITERION_MS
              and pctl(walls, 0.95) <= PERF_CRITERION_MS)
        check("6b · CRITERION 3 (≤500ms) on the FULL REQUEST time — the "
              "complete GET from this client (cold connection per request: "
              "fresh TCP+TLS — the conservative bound)", ok,
              f"{p5095(walls)} (threshold {PERF_CRITERION_MS}ms) · "
              f"{samples(walls)}")

    # the honest decomposition of the full request (all measured, not assumed)
    if walls_404:
        print(f"  auth+gate floor (404 path, cold)   {p5095(walls_404)}")
    if floors:
        print(f"  platform floor (build-info, cold) {p5095(floors)}")
    if totals:
        print(f"  route's OWN processing (Server-Timing total — DIAGNOSTIC) "
              f"{p5095(totals)}")
    if auths and gates and widgets_phases:
        print(f"    server phases (p50): auth {ms(pctl(auths, 0.5))} · "
              f"gate {ms(pctl(gates, 0.5))} · "
              f"widgets {ms(pctl(widgets_phases, 0.5))}")

    # ── 7. the browser phase (the panel's ACTUAL display in a real browser)
    browser_panel_phase(coach_session, member_id)

    # ── 8. build-info evidence (the deployed commit these numbers measured)
    st, bi, _, _ = app_get(f"{BASE}/api/build-info", None)
    if st == 200 and isinstance(bi, dict):
        print(f"\n— measured against production build-info: commit "
              f"{bi.get('commit', '?')[:8]} checkedAt {bi.get('checkedAt')} —")

    print()
    print("RESULT:", "ALL GREEN" if not failures else
          f"{len(failures)} FAILURES: {failures}")
    sys.exit(1 if failures else 0)


if __name__ == "__main__":
    main()
