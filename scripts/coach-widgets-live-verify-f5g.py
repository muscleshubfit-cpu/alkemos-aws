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
presence no longer counts as appearance) — and FOURTH round «استكمل مراجعة
F5-ج فقط… (1) القياس الحالي يسجل اللوحة باعتبارها مرئية رغم أن التقرير
يثبت أنها داخل مساحة العرض في 0 من 7 تشغيلات. افصل بين ظهور العنصر وفق
CSS وظهوره داخل مساحة العرض فعلًا. لا تصف الأول بأنه ظهور مرئي
للمستخدم. أضف قياسًا صريحًا للظهور داخل الشاشة، ووثّق زمنه ونتائجه دون
تغيير معيار الخطة أو إخفاء النتائج السلبية…» — the fourth round SPLIT the
appearance measurement into two explicitly separated surfaces: DOM presence
(§10) → rendered-per-CSS (§11) → in-viewport (§12) are three DIFFERENT
things, and only the LAST one is what the user can actually see.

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
       7b · the panel's RENDERED-appearance time per CSS (navigation →
            the section RENDERED: computed `visibility` not hidden/collapse,
            computed `display` not none, a real box with both dimensions
            ≥1 CSS px, stamped at the NEXT PAINT FRAME). This is the CSS
            surface — it is NOT described as "visual appearance to the
            user" (the owner's round-4 order): an element rendered BELOW
            THE FOLD satisfies every CSS check yet the user sees NOTHING.
            The DOM insertion moment stays a DIAGNOSTIC only, and every
            run is cross-checked natively (locator.is_visible + bounding
            box, non-degenerate box enforced);
       7c · the panel's IN-VIEWPORT appearance — the surface the user can
            ACTUALLY see (the owner's round-4 order: «افصل بين ظهور
            العنصر وفق CSS وظهوره داخل مساحة العرض فعلًا»): the rendered
            box must INTERSECT the viewport (any-pixel overlap, stamped
            at the paint frame). Measured explicitly on TWO sub-surfaces,
            both documented honestly whatever they say:
              (a) NATURAL LOAD — no scrolling at all: does the panel ever
                  enter the viewport as the page loads? (the §11 evidence
                  said 0/7 — below the fold; this battery now measures it
                  as a first-class surface with a post-render observation
                  window, recording the honest negative when it happens);
              (b) the EARLIEST USER SCROLL — a user-style scrollIntoView
                  issued right after the natural-load window: the browser's
                  scroll→in-viewport latency, and navigation→in-viewport
                  (documented WITH the protocol window it includes; the
                  floor for any user sight is the render time itself).
            The panel being below the fold is REPORTED, never hidden, and
            the plan's threshold/definition are NOT touched in any way.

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
# وجود عنصر "section" في DOM دليلًا على ظهوره») made the recorder require
# real CSS rendering (display/visibility/box) instead of DOM presence —
# and FOURTH round (owner's order 2026-12-02 «افصل بين ظهور العنصر وفق CSS
# وظهوره داخل مساحة العرض فعلًا. لا تصف الأول بأنه ظهور مرئي للمستخدم»)
# SPLIT that surface in two, because a section rendered per CSS BELOW THE
# FOLD passes every CSS check yet the USER SEES NOTHING (the §11 battery
# itself recorded 0/7 runs with the panel inside the viewport):
#   __panelRenderedAt     — navigation → the section RENDERED per CSS
#                           (display≠none · visibility∉{hidden,collapse} ·
#                           getBoundingClientRect both dimensions ≥1px),
#                           stamped at the NEXT PAINT FRAME. THE CSS SURFACE —
#                           explicitly NOT "visual appearance to the user".
#   __panelInVpAt         — navigation → the rendered box actually INTERSECTS
#                           the viewport (any-pixel overlap), stamped at the
#                           paint frame. THE USER-VISIBLE SURFACE — fires on
#                           natural load OR on a user scroll, whichever first.
#   __panelDomAt          — diagnostic only: the section enters the DOM.
#   __panelRenderedRect / __panelInVpRect — evidence boxes (rect + viewport
#                           + overlap at each moment).
# Both recorders fire independently; the interval/observer keep running
# until the IN-VIEWPORT moment is recorded (a scroll may come long after
# the render — MutationObserver watches style/class/hidden too because
# visibility can change without a DOM insertion; the 10ms interval is the
# fallback; documentElement may not exist at init-script time so the
# observer setup is guarded).
PANEL_OBSERVER_JS = """
(() => {
  if (window.__panelRenderedAt !== undefined) return;
  window.__panelRenderedAt = null;    // navigation → panel RENDERED per CSS
  window.__panelRenderedRect = null;  // evidence: the rendered box at that moment
  window.__panelInVpAt = null;        // navigation → panel INSIDE THE VIEWPORT
  window.__panelInVpRect = null;      // evidence: rect + viewport + overlap then
  window.__panelDomAt = null;         // diagnostic: the section enters the DOM
  const SEL = 'section[aria-label="Client analytics"], section[aria-label="لوحة متابعة العميل"]';
  // RENDERED per CSS — display/visibility + a real box. This is the CSS
  // surface only: it says NOTHING about the user actually seeing anything.
  const renderedEl = () => {
    for (const el of document.querySelectorAll(SEL)) {
      if (!el.isConnected) continue;
      const cs = getComputedStyle(el);
      if (cs.display === 'none') continue;               // not rendered
      if (cs.visibility === 'hidden' || cs.visibility === 'collapse') continue;
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) continue;        // no rendered box
      return el;
    }
    return null;
  };
  // viewport overlap of a box — the USER-VISIBLE predicate (any-pixel
  // intersection with the viewport; px = the overlapping height).
  const vpOverlap = (r) => {
    const vw = innerWidth, vh = innerHeight;
    const top = Math.max(r.top, 0), bottom = Math.min(r.bottom, vh);
    const left = Math.max(r.left, 0), right = Math.min(r.right, vw);
    return { overlaps: bottom > top && right > left,
             px: Math.max(0, bottom - top) };
  };
  let rafR = false, rafV = false;
  const done = () => window.__panelRenderedAt !== null
                  && window.__panelInVpAt !== null;
  const tryRecord = () => {
    if (window.__panelDomAt === null && document.querySelector(SEL)) {
      window.__panelDomAt = performance.now();          // diagnostic only
    }
    if (done()) {
      clearInterval(iv); try { obs.disconnect(); } catch (e) {}
      return;
    }
    const el = renderedEl();
    if (!el) return;
    const r = el.getBoundingClientRect();
    // (1) the CSS surface — stamped at the NEXT PAINT FRAME; if the element
    // flips back unrendered before the frame, keep waiting.
    if (window.__panelRenderedAt === null && !rafR) {
      rafR = true;
      requestAnimationFrame(() => {
        rafR = false;
        const el2 = renderedEl();
        if (!el2 || window.__panelRenderedAt !== null) return;
        const r2 = el2.getBoundingClientRect();
        window.__panelRenderedAt = performance.now();
        window.__panelRenderedRect = {
          w: Math.round(r2.width), h: Math.round(r2.height),
          top: Math.round(r2.top), left: Math.round(r2.left),
          vw: innerWidth, vh: innerHeight,
          inViewport: vpOverlap(r2).overlaps,
        };
      });
    }
    // (2) the USER-VISIBLE surface — the rendered box INTERSECTS the
    // viewport, stamped at the paint frame. Fires on natural load OR on a
    // user scroll (the recorder keeps watching after the render for
    // exactly that reason — layout shifts and scrolling both count).
    if (window.__panelInVpAt === null && vpOverlap(r).overlaps && !rafV) {
      rafV = true;
      requestAnimationFrame(() => {
        rafV = false;
        const el3 = renderedEl();
        if (!el3) return;
        const r3 = el3.getBoundingClientRect();
        const ov = vpOverlap(r3);
        if (!ov.overlaps || window.__panelInVpAt !== null) return;
        window.__panelInVpAt = performance.now();
        window.__panelInVpRect = {
          top: Math.round(r3.top), w: Math.round(r3.width),
          h: Math.round(r3.height), vw: innerWidth, vh: innerHeight,
          overlapPx: Math.round(ov.px),
          overlapFrac: Math.round(100 * ov.px / Math.max(1, r3.height)) / 100,
        };
      });
    }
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


# ── the browser phase (RENDERED per CSS ≠ IN VIEWPORT — two surfaces) ────

# the post-render natural-load observation window: how long the battery
# watches (WITHOUT any scrolling) for the panel to enter the viewport on
# its own — late layout shifts count. The user-style scroll is issued only
# AFTER this window, so the navigation→in-viewport number it produces
# includes this protocol window (documented honestly in every report;
# the floor for ANY user sight is the render time itself).
NATURAL_WINDOW_MS = 2500

def browser_panel_phase(coach_session: dict, member_id: str) -> None:
    """The owner's orders §1 (2026-12-02, rounds 3+4): measure the panel's
    appearance in a REAL browser on TWO EXPLICITLY SEPARATED surfaces —

      7b · RENDERED per CSS (navigation → the section rendered:
      computed visibility + display + a real box, stamped at the NEXT
      PAINT FRAME), cross-checked natively (locator.is_visible +
      bounding_box, non-degenerate box enforced). THE CSS SURFACE — it is
      NEVER described as "visual appearance to the user" (round-4 order):
      a section rendered below the fold passes every CSS check yet the
      user sees nothing.

      7c · IN VIEWPORT — the surface the user can ACTUALLY see (round-4
      order «افصل بين ظهور العنصر وفق CSS وظهوره داخل مساحة العرض
      فعلًا»): the rendered box must INTERSECT the viewport. Measured
      (a) at NATURAL LOAD (no scrolling at all — an honest negative is
      recorded if the panel never enters the viewport) and (b) with the
      EARLIEST USER SCROLL (a user-style scrollIntoView issued right
      after the natural window: the scroll→in-viewport latency and the
      navigation→in-viewport total).

    Plus the panel's own fetch duration as the browser itself measured
    it (resource timing). Fresh context per run = the cold first-visit
    experience (no cache, no service worker carry-over)."""
    print("\n— the browser phase (a real headless Chromium, cold context "
          "per run — TWO separated surfaces: RENDERED per CSS (7b) vs "
          "IN VIEWPORT (7c, the user-visible one)) —")
    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        check("7 · the browser phase can run (playwright + chromium)", False,
              "python3 -m pip install playwright && python3 -m playwright "
              "install chromium — the owner's order requires the browser "
              "measurement")
        return

    nav_to_rendered: list[float] = []  # navigation → panel RENDERED per CSS
    dom_to_rendered: list[float] = []  # diagnostic: DOM insertion → rendered
    boxes: list[tuple[int, int]] = []  # evidence: the rendered box per run
    tops: list[int] = []               # evidence: the rendered top edge (px)
    viewports: set[tuple[int, int]] = set()
    natural_in_vp = 0                  # runs whose panel entered the viewport
                                       # WITHOUT any scrolling
    natural_nav_to_invp: list[float] = []  # their navigation→in-viewport
    scroll_to_invp: list[float] = []   # user scroll → in-viewport (latency)
    nav_to_invp: list[float] = []      # navigation → in-viewport with scroll
    invp_overlap_fracs: list[float] = []  # overlap fraction at that moment
    browser_req: list[float] = []      # the panel's own fetch, resource timing
    mount_at: list[float] = []         # when the fetch started (page mounted)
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
                # visibility:hidden) — the RENDER wait surface stays native.
                page.wait_for_selector(PANEL_SELECTOR, state="visible",
                                       timeout=90_000)
                # the recorder stamps the NEXT PAINT FRAME, which can
                # land a frame AFTER Playwright's poll returns — poll for
                # it briefly (it is already rendered, so the frame is due).
                rendered = page.evaluate("() => window.__panelRenderedAt")
                deadline = time.monotonic() + 10
                while rendered is None and time.monotonic() < deadline:
                    page.wait_for_timeout(50)
                    rendered = page.evaluate("() => window.__panelRenderedAt")
                dom_at = page.evaluate("() => window.__panelDomAt")
                rrect = page.evaluate("() => window.__panelRenderedRect")
                # NATIVE cross-check — independent of the in-page recorder:
                # Chromium's own CSS visibility + the real bounding box.
                loc = page.locator(PANEL_SELECTOR).first
                native_visible = loc.is_visible()
                native_box = loc.bounding_box()
                if rendered is None:
                    raise RuntimeError(
                        "the panel is natively rendered (CSS) but the in-page "
                        "RENDER recorder never fired (observer regression)")
                if not native_visible:
                    raise RuntimeError(
                        "the in-page RENDER recorder fired but Chromium's "
                        "native is_visible() disagrees — render NOT proven")
                # the box must be a REAL rendered panel, not a degenerate
                # sliver that merely satisfies the ≥1px observer floor.
                bw = int(round((native_box or {}).get("width", 0)))
                bh = int(round((native_box or {}).get("height", 0)))
                if bw < 100 or bh < 50:
                    raise RuntimeError(
                        f"the panel box is degenerate ({bw}×{bh}px) — "
                        "rendered but not visibly usable")
                vw, vh = page.evaluate("() => [innerWidth, innerHeight]")
                viewports.add((int(vw), int(vh)))
                top_px = int(round((rrect or {}).get(
                    "top", (native_box or {}).get("y", 0))))

                # ── 7c-a · the NATURAL-LOAD in-viewport observation: NO
                # scrolling — does the panel EVER enter the viewport as the
                # page loads? (the round-4 owner's order; the honest
                # negative — below the fold — is a RESULT, never hidden)
                nat_deadline = time.monotonic() + NATURAL_WINDOW_MS / 1000
                invp = page.evaluate("() => window.__panelInVpAt")
                while invp is None and time.monotonic() < nat_deadline:
                    page.wait_for_timeout(100)
                    invp = page.evaluate("() => window.__panelInVpAt")
                natural = invp is not None
                if natural:
                    natural_in_vp += 1
                    natural_nav_to_invp.append(float(invp))

                # ── 7c-b · the EARLIEST USER SCROLL: the panel is not in
                # the viewport at natural load — the ONLY way a user sees
                # it is scrolling. A user-style scrollIntoView measures the
                # browser's scroll→in-viewport latency (and proves the
                # panel is genuinely viewable content, not clipped away).
                scroll_note = "n/a (already in viewport at natural load)"
                if not natural:
                    t_scroll = page.evaluate(
                        "() => { const el = document.querySelector("
                        "'section[aria-label=\"Client analytics\"], "
                        "section[aria-label=\"لوحة متابعة العميل\"]'); "
                        "const t0 = performance.now(); "
                        "el.scrollIntoView({block: 'center'}); return t0; }")
                    invp = page.evaluate("() => window.__panelInVpAt")
                    s_deadline = time.monotonic() + 5
                    while invp is None and time.monotonic() < s_deadline:
                        page.wait_for_timeout(25)
                        invp = page.evaluate("() => window.__panelInVpAt")
                    if invp is None:
                        raise RuntimeError(
                            "the user-style scroll completed but the panel "
                            "never entered the viewport — the in-viewport "
                            "surface is NOT measurable")
                    scroll_to_invp.append(float(invp) - float(t_scroll))
                    nav_to_invp.append(float(invp))
                    irect = page.evaluate("() => window.__panelInVpRect")
                    if irect:
                        invp_overlap_fracs.append(
                            float(irect.get("overlapFrac", 0)))
                    scroll_note = (f"user scroll → in viewport "
                                   f"+{float(invp) - float(t_scroll):.0f}ms "
                                   f"(nav→in-viewport {float(invp):.0f}ms, "
                                   f"overlap {irect.get('overlapFrac') if irect else '?'}"
                                   f" of the panel)")

                nav = page.evaluate(
                    "() => { const n = performance.getEntriesByType("
                    "'navigation')[0];"
                    " return {dcl: n.domContentLoadedEventEnd,"
                    " load: n.loadEventEnd}; }")
                entries = page.evaluate(
                    "() => performance.getEntriesByType('resource')"
                    ".filter(e => e.name.includes('/api/coach/widgets'))"
                    ".map(e => ({start: e.startTime, dur: e.duration}))")
                nav_to_rendered.append(float(rendered))
                if dom_at is not None:
                    dom_to_rendered.append(float(rendered) - float(dom_at))
                boxes.append((bw, bh))
                tops.append(top_px)
                dcls.append(float(nav["dcl"]))
                loads.append(float(nav["load"]))
                if not entries:
                    raise RuntimeError(
                        "the panel rendered but no /api/coach/widgets "
                        "resource entry was recorded")
                browser_req.append(float(entries[-1]["dur"]))
                mount_at.append(float(entries[-1]["start"]))
                nat_str = (f"YES at {float(invp):.0f}ms" if natural
                           else "NO — below the fold "
                                f"(top {top_px}px ≥ viewport {vh}px)")
                dom_str = "n/a" if dom_at is None else f"{float(dom_at):.0f}"
                print(f"  run {i + 1}/{N_BROWSER_RUNS}: panel RENDERED (CSS) "
                      f"at {float(rendered):.0f}ms (box {bw}×{bh}px at top "
                      f"{top_px}px · viewport {vw}×{vh}) · in-viewport at "
                      f"natural load: {nat_str} · {scroll_note} · "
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

    vp_str = (f"{','.join(f'{w}×{h}' for w, h in sorted(viewports))}"
              if viewports else "?")
    check("7 · every browser run RENDERED the panel per CSS (in-page "
          "display/visibility/box recorder + native is_visible cross-check "
          "+ non-degenerate box — THE CSS SURFACE, not user visibility)",
          run_failures == 0,
          f"{N_BROWSER_RUNS - run_failures}/{N_BROWSER_RUNS} runs · "
          + (f"boxes {min(b[0] for b in boxes)}×{min(b[1] for b in boxes)}–"
             f"{max(b[0] for b in boxes)}×{max(b[1] for b in boxes)}px · "
             f"viewport {vp_str} · "
             f"in-viewport at natural load {natural_in_vp}/{len(boxes)}"
             if boxes else "no boxes"))

    if dom_to_rendered:
        # the honest diagnostic: how much later than DOM insertion the
        # panel became RENDERED per CSS (the old §10 surface measured
        # only the DOM moment — this gap is what that number hid).
        print(f"  DOM insertion → rendered per CSS (diagnostic, p50): "
              f"{ms(pctl(dom_to_rendered, 0.5))} "
              f"(p95 {ms(pctl(dom_to_rendered, 0.95))})")

    if browser_req:
        ok = (pctl(browser_req, 0.5) <= PERF_CRITERION_MS
              and pctl(browser_req, 0.95) <= PERF_CRITERION_MS)
        check("7a · CRITERION 3 (≤500ms) on the FULL REQUEST time as the "
              "REAL BROWSER measures it (resource timing: the panel's own "
              "fetch, warm HTTP/2 connection)", ok,
              f"{p5095(browser_req)} (threshold {PERF_CRITERION_MS}ms) · "
              f"{samples(browser_req)}")

    if nav_to_rendered:
        ok = (pctl(nav_to_rendered, 0.5) <= PERF_CRITERION_MS
              and pctl(nav_to_rendered, 0.95) <= PERF_CRITERION_MS)
        check("7b · CRITERION 3 (≤500ms) on the panel's RENDERED appearance "
              "per CSS (navigation → section rendered: display+visibility+"
              "real box verified, stamped at the paint frame — THE CSS "
              "SURFACE, explicitly NOT the user-visible surface: an element "
              "rendered below the fold passes every CSS check while the "
              "user sees nothing; the user-visible surface is 7c)", ok,
              f"{p5095(nav_to_rendered)} (threshold {PERF_CRITERION_MS}ms) · "
              f"{samples(nav_to_rendered)}")

    # 7c — the IN-VIEWPORT surface: what the user can ACTUALLY see. The
    # honest verdict on BOTH sub-surfaces, negative results included and
    # the plan's threshold/definition untouched (the round-4 order).
    if boxes:
        n_runs = len(boxes)
        fold_ev = (f"panel top {min(tops)}–{max(tops)}px vs viewport "
                   f"{vp_str}" if tops else "")
        parts: list[str] = []
        ok_7c = True
        if natural_in_vp < n_runs:
            # the honest negative: at natural load the panel does NOT
            # appear on the user's screen (no in-viewport time even exists)
            ok_7c = False
            parts.append(
                f"NATURAL LOAD: {natural_in_vp}/{n_runs} runs — the panel "
                "NEVER enters the viewport without scrolling "
                + (f"({fold_ev} — below the fold)" if fold_ev else ""))
        else:
            ok_nat = (pctl(natural_nav_to_invp, 0.5) <= PERF_CRITERION_MS
                      and pctl(natural_nav_to_invp, 0.95) <= PERF_CRITERION_MS)
            ok_7c = ok_7c and ok_nat
            parts.append(
                f"NATURAL LOAD: {natural_in_vp}/{n_runs} runs, "
                f"navigation→in-viewport {p5095(natural_nav_to_invp)}")
        if scroll_to_invp:
            ok_scroll = (pctl(nav_to_invp, 0.5) <= PERF_CRITERION_MS
                         and pctl(nav_to_invp, 0.95) <= PERF_CRITERION_MS)
            ok_7c = ok_7c and ok_scroll
            parts.append(
                f"EARLIEST USER SCROLL (issued at render+"
                f"{NATURAL_WINDOW_MS}ms, the natural-load window): "
                f"scroll→in-viewport {p5095(scroll_to_invp)} · "
                f"navigation→in-viewport {p5095(nav_to_invp)} "
                f"(includes the protocol window; the floor for ANY user "
                "sight is the render time itself, 7b)"
                + (f" · overlap at sight "
                   f"{min(invp_overlap_fracs):.0%}–"
                   f"{max(invp_overlap_fracs):.0%} of the panel"
                   if invp_overlap_fracs else ""))
        check("7c · CRITERION 3 (≤500ms) on the panel's IN-VIEWPORT "
              "appearance — the surface the user can ACTUALLY see "
              "(rendered box ∩ viewport; the round-4 order's explicit "
              "in-screen measurement — the CSS-rendered surface 7b is "
              "NOT user visibility)", ok_7c, " · ".join(parts))

    # the honest decomposition: what the browser's time is made of
    if nav_to_rendered and browser_req and dcls:
        tail = (" → RENDERED (CSS) — and NOT on the user's screen at "
                "natural load (below the fold) → the user's sight needs a "
                "scroll (+ the 7c latency)"
                if natural_in_vp < len(boxes) else
                " → RENDERED (CSS) → IN VIEWPORT")
        print("  decomposition (p50): page load (DCL) "
              f"{ms(pctl(dcls, 0.5))} → panel mounts + fetch starts at "
              f"{ms(pctl(mount_at, 0.5))} (after hydration + the page's own "
              "data fetches) → the panel's own fetch takes "
              f"{ms(pctl(browser_req, 0.5))} → the section is painted"
              + tail)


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
