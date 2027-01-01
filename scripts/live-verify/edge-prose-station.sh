#!/usr/bin/env bash
# EDGE-PROSE STATION — the live-verification station of the published-repair
# channels (CONTENT-REVIEW-CLOSURE 2027-01-02 — owner order «اجعل نجاح
# الإغلاق قائمًا على قراءة مستقلة ومباشرة من الحافة، مع التمييز بين فشل
# التحقق الحقيقي وسباق إعادة التوليد. لا تعتبر نجاح المصدر وحده دليلًا
# على نجاح الإنتاج»).
#
# WHY THIS EXISTS (measured on the 2027-01-01 channel, runs 53184031048 and
# 53186093978): the 3-layer flush (data-cache tags + ISR revalidatePath +
# Cloudflare edge purge) ARMS regeneration — the next request to the page is
# answered by the origin's stale-while-revalidate render while the fresh one
# is produced in the background, and the edge (zone rule edge_ttl=43200 s)
# happily caches that stale answer. A station that only re-reads the page
# therefore reads red for as long as the re-latched copy lives (8 of 9
# stations after 5 attempts each in run 53186093978), even though the origin
# regenerated the correct prose on the very first request. Re-reading cannot
# heal a latched copy; a second targeted flush (edge purge + revalidation)
# can, because by then the origin already holds the fresh render.
#
# THE STATION LAW
#   1. A station PASSES only on a STABLE DIRECT EDGE READ: two consecutive
#      public reads (STABLE_SECS apart, no cache-busting key, no origin
#      shortcut) that both carry the expected prose. A flush «ok:true» is
#      never the evidence.
#   2. A stale read is CLASSIFIED, not retried blindly:
#        RACE-EDGE    the edge served a cached copy older than the flush
#                     (cf-cache-status HIT with an age from before it) — the
#                     purge has not propagated or the copy was re-latched;
#        RACE-ORIGIN  the edge went to the origin and the origin answered a
#                     stale render inside the regeneration window (ISR
#                     stale-while-revalidate) — the edge may have latched it.
#      Both races are healed the same way: a targeted re-flush of the row
#      (the cron-authed /api/cron/blog/flush-cache lever — a pure cache
#      action, zero DB writes) followed by a settle and a fresh read.
#   3. After MAX_CYCLES without a stable read the station FAILS with
#      kind=real-fail: the public edge never served the expected prose — a
#      genuine verification failure (the write did not land, the needle is
#      wrong, or the page is broken), never a race.
#   4. The station records cf-cache-status and age of every read, so the
#      run log shows WHERE each answer came from.
#
# USAGE
#   edge-prose-station.sh --site https://alkemos.com --path /blog/<slug> \
#     --want "<new prose>" --notwant "<retired prose>" --keep "<preserved>" \
#     --label "<station label>" [--flush "<slug>:<lang>"]
#   env: CRON_SECRET (required only with --flush — never printed)
#        MAX_CYCLES=3 · SETTLE_SECS=8 · STABLE_SECS=3 · REFLUSH_SETTLE_SECS=6
#   exit: 0 = OK (stable direct edge read) · 1 = FAIL
#   edge-prose-station.sh --selftest   # deterministic local proof (no network)
set -uo pipefail

MAX_CYCLES="${MAX_CYCLES:-3}"
SETTLE_SECS="${SETTLE_SECS:-8}"
STABLE_SECS="${STABLE_SECS:-3}"
REFLUSH_SETTLE_SECS="${REFLUSH_SETTLE_SECS:-6}"

die() { echo "FAIL  $*" >&2; exit 2; }

# body_region <html> — the measured region is the whole <body> (a patch may
# sit in the intro, a later section, or the FAQ block rendered after the ad
# slot). Empty output = no body region in the response.
body_region() {
  python3 -c 'import sys
h = sys.stdin.read()
i = h.find("<body")
j = h.find("</body>", i if i >= 0 else 0)
print(h[i:j if j > 0 else len(h)] if i >= 0 else "")'
}

# header_value <header-file> <name>
header_value() {
  tr -d '\r' < "$1" | awk -v n="$(printf '%s' "$2" | tr 'A-Z' 'a-z')" 'tolower($1)==n":"{print $2; exit}'
}

# read_edge <site><path> <hdr-out> <body-out>
read_edge() {
  curl -sS --max-time 30 -D "$2" -o "$3" "$1" || return 1
}

# is_fresh <body-file> <want> <notwant> <keep>
is_fresh() {
  [ -s "$1" ] || return 1
  grep -q -F -- "$2" "$1" && ! grep -q -F -- "$3" "$1" && grep -q -F -- "$4" "$1"
}

# reflush <site> <slug:lang> — the targeted 3-layer flush (pure cache action)
reflush() {
  local pair="$2" slug="${2%%:*}" lang="${2##*:}" out
  [ -n "${CRON_SECRET:-}" ] || { echo "FLUSH  skipped — CRON_SECRET not set (cannot heal the race)"; return 1; }
  if out="$(curl -sS -f --max-time 30 -H "Authorization: Bearer $CRON_SECRET" \
      "$1/api/cron/blog/flush-cache?slug=$slug&language=$lang" 2>/dev/null)"; then
    echo "FLUSH  ok  $slug [$lang] (targeted re-flush; the bearer is never logged)"
    return 0
  fi
  echo "FLUSH  failed  $slug [$lang] — the re-flush request did not succeed"
  return 1
}

station() (
  # a subshell: the EXIT trap below sees the local tmp dir and nothing leaks
  local site="$1" path="$2" want="$3" notwant="$4" keep="$5" label="$6" flush_pair="${7:-}"
  local tmp hdr body hdr2 body2 cycle settle cf age cf2 age2 fresh_at="" verdict
  tmp="$(mktemp -d "${TMPDIR:-/tmp}/edge-station.XXXXXX")" || die "mktemp failed"
  trap 'rm -rf "$tmp"' EXIT
  local flushed_at=0
  for cycle in $(seq 1 "$MAX_CYCLES"); do
    settle="$SETTLE_SECS"; [ "$cycle" -gt 1 ] && settle="$REFLUSH_SETTLE_SECS"
    sleep "$settle"
    hdr="$tmp/h$cycle"; body="$tmp/b$cycle"
    if ! read_edge "$site$path" "$hdr" "$body"; then
      echo "READ   cycle=$cycle path=$path error=request-failed"
      echo "RACE   cycle=$cycle kind=request-failed action=reflush"
      [ -n "$flush_pair" ] && reflush "$site" "$flush_pair"
      continue
    fi
    cf="$(header_value "$hdr" cf-cache-status)"; age="$(header_value "$hdr" age)"
    if is_fresh "$body" "$want" "$notwant" "$keep"; then
      echo "READ   cycle=$cycle path=$path cf=${cf:-none} age=${age:-0} verdict=fresh"
      # the stability read: a second direct edge read STABLE_SECS later
      sleep "$STABLE_SECS"
      hdr2="$tmp/h${cycle}b"; body2="$tmp/b${cycle}b"
      if read_edge "$site$path" "$hdr2" "$body2" && is_fresh "$body2" "$want" "$notwant" "$keep"; then
        cf2="$(header_value "$hdr2" cf-cache-status)"; age2="$(header_value "$hdr2" age)"
        echo "READ   cycle=$cycle path=$path cf=${cf2:-none} age=${age2:-0} verdict=fresh (stability read)"
        if [ "$cycle" -eq 1 ]; then
          echo "OK     $label (stable direct edge read: 2 consecutive fresh reads)"
        else
          echo "OK     $label (stable direct edge read after $((cycle-1)) race cycle(s): 2 consecutive fresh reads)"
        fi
        exit 0
      fi
      cf2="$(header_value "$hdr2" cf-cache-status)"; age2="$(header_value "$hdr2" age)"
      echo "READ   cycle=$cycle path=$path cf=${cf2:-none} age=${age2:-0} verdict=unstable (fresh then not-fresh)"
      echo "RACE   cycle=$cycle kind=unstable-read action=reflush"
      [ -n "$flush_pair" ] && reflush "$site" "$flush_pair"
      continue
    fi
    if [ ! -s "$body" ] || [ -z "$(body_region < "$body")" ]; then
      echo "READ   cycle=$cycle path=$path cf=${cf:-none} age=${age:-0} verdict=no-body"
      echo "FAIL   $label kind=body-missing cycle=$cycle — no <body> region in the edge response"
      exit 1
    fi
    # stale — classify by where the answer came from
    if [ "${cf:-}" = "HIT" ] && [ "${age:-0}" -gt "$settle" ]; then
      verdict="RACE-EDGE"
      echo "READ   cycle=$cycle path=$path cf=${cf:-none} age=${age:-0} verdict=stale"
      echo "RACE   cycle=$cycle kind=edge-latch detail=\"the edge served a cached copy older than the flush (age ${age:-0}s)\" action=reflush"
    else
      verdict="RACE-ORIGIN"
      echo "READ   cycle=$cycle path=$path cf=${cf:-none} age=${age:-0} verdict=stale"
      echo "RACE   cycle=$cycle kind=origin-regeneration detail=\"the origin answered a stale render inside the regeneration window (cf=${cf:-none})\" action=reflush"
    fi
    [ -n "$flush_pair" ] && reflush "$site" "$flush_pair"
  done
  echo "FAIL   $label kind=real-fail cycles=$MAX_CYCLES — the expected prose was never read from the public edge after $MAX_CYCLES flush cycle(s)"
  exit 1
)

selftest() {
  # A deterministic local proof with no network: a python3 server plays the
  # edge+origin. Scenario A: the first read after a flush is stale (ISR
  # stale-while-revalidate) and the second cycle reads fresh. Scenario B:
  # the prose never appears (a real failure). Scenario C: fresh on the first
  # read (no race). The fake flush endpoint flips the server state.
  local port=18599 base pid
  base="http://127.0.0.1:$port"
  python3 - "$port" <<'PY' &
import sys, json
from http.server import BaseHTTPRequestHandler, HTTPServer
state = {"flushes": 0, "reads": 0}
class H(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        state["reads"] += 1
        if self.path.startswith("/api/cron/blog/flush-cache"):
            if self.headers.get("Authorization") != "Bearer test-secret":
                self.send_response(401); self.end_headers(); return
            state["flushes"] += 1; state["reads"] = 0
            body = json.dumps({"ok": True}).encode()
            self.send_response(200); self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body))); self.end_headers(); self.wfile.write(body); return
        # /race: read before any flush = a latched stale HIT; the first read
        # after a flush = a stale MISS (the origin's regeneration window);
        # from the second flush on = fresh. /never: stale forever. /fresh: fresh.
        if self.path.startswith("/race"):
            fresh = state["flushes"] >= 2
            latched = state["flushes"] == 0
        elif self.path.startswith("/never"):
            fresh, latched = False, True
        else:
            fresh, latched = True, False
        never = self.path.startswith("/never")
        html = ("<html><body>" + ("NEW PROSE kept token" if (fresh and not never) else "OLD PROSE kept token") + "</body></html>").encode()
        self.send_response(200)
        # the stale answer arrives as a latched HIT with an old age; a fresh one as a MISS
        if fresh and not never:
            self.send_header("cf-cache-status", "MISS")
        elif latched:
            self.send_header("cf-cache-status", "HIT"); self.send_header("age", "900")
        else:
            self.send_header("cf-cache-status", "MISS")
        self.send_header("Content-Length", str(len(html))); self.end_headers(); self.wfile.write(html)
HTTPServer(("127.0.0.1", int(sys.argv[1])), H).serve_forever()
PY
  pid=$!
  sleep 1
  local fail=0
  echo "== scenario A: race on the first read, healed by a targeted re-flush"
  CRON_SECRET=test-secret MAX_CYCLES=3 SETTLE_SECS=0 STABLE_SECS=0 REFLUSH_SETTLE_SECS=0 \
    station "$base" "/race/page" "NEW PROSE" "OLD PROSE" "kept token" "A" "race:en" || fail=1
  echo "== scenario B: the prose never appears — a real failure"
  CRON_SECRET=test-secret MAX_CYCLES=2 SETTLE_SECS=0 STABLE_SECS=0 REFLUSH_SETTLE_SECS=0 \
    station "$base" "/never/page" "NEW PROSE" "OLD PROSE" "kept token" "B" "never:en" && fail=1
  echo "== scenario C: fresh on the first read — no race"
  MAX_CYCLES=2 SETTLE_SECS=0 STABLE_SECS=0 \
    station "$base" "/fresh/page" "NEW PROSE" "OLD PROSE" "kept token" "C" || fail=1
  kill "$pid" 2>/dev/null; wait "$pid" 2>/dev/null
  if [ "$fail" = "0" ]; then echo "SELFTEST PASS — race healed, real failure reported, clean read accepted"; return 0; fi
  echo "SELFTEST FAIL"; return 1
}

[ $# -ge 1 ] || { sed -n '2,40p' "$0"; exit 2; }
if [ "$1" = "--selftest" ]; then selftest; exit $?; fi

SITE="" PATH_="" WANT="" NOTWANT="" KEEP="" LABEL="" FLUSH=""
while [ $# -gt 0 ]; do
  case "$1" in
    --site) SITE="$2"; shift 2 ;;
    --path) PATH_="$2"; shift 2 ;;
    --want) WANT="$2"; shift 2 ;;
    --notwant) NOTWANT="$2"; shift 2 ;;
    --keep) KEEP="$2"; shift 2 ;;
    --label) LABEL="$2"; shift 2 ;;
    --flush) FLUSH="$2"; shift 2 ;;
    *) die "unknown argument: $1" ;;
  esac
done
[ -n "$SITE" ] && [ -n "$PATH_" ] && [ -n "$WANT" ] && [ -n "$NOTWANT" ] && [ -n "$KEEP" ] && [ -n "$LABEL" ] \
  || die "usage: --site --path --want --notwant --keep --label [--flush slug:lang]"
station "$SITE" "$PATH_" "$WANT" "$NOTWANT" "$KEEP" "$LABEL" "$FLUSH"
