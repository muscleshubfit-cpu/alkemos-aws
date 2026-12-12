#!/usr/bin/env bash
# Phase 576 post-closure verification (owner order 2026-12-12) — EVIDENCE ONLY.
# Evidence artifact for worklog entry PHASE-576-POST-CLOSURE-VERIFY-2026-12-12
# (AGENTS §12.5.1 / F-11: an entry citing evidence must point at a committed path).
#
# READ-ONLY by design: AWS get_instance_port_states, Supabase PostgREST GETs,
# GitHub Actions API GETs, HTTP probes. No firewall/db/repo mutation of any kind.
#
# Usage (credentials from session env ONLY — never stored, never printed):
#   export AWS_ACCESS_KEY_ID=... AWS_SECRET_ACCESS_KEY=... SB_SECRET_KEY=... GH_TOKEN=...
#   bash scripts/live-verify/phase-576-post-closure-verify.sh
#
# Covers the owner's three points:
#   1) Lightsail firewall: 80/443 == official Cloudflare v4 list (live), 22 open,
#      direct origin blocked, site+deploy reachable via the edge
#   2) evo_feedback: the 25 deleted test rows gone, the real row intact (read-only)
#   3) GitHub Actions for 107c069d & e5cf189f + main ancestry order
#
# 2026-12-12 corrective fix, pass 1 (owner order): the direct :80 probe used to send
# https:// to port 80 — a TLS handshake that never exercises HTTP at all and
# times out for the wrong reason. Now :80 is probed with plain http:// and :443
# with https:// (each port with its own protocol), and every probe prints its
# REAL observed outcome (curl exit code + error text / http_code) — a bare
# timeout is never presented as the test result without the observed evidence.
#
# 2026-12-12 corrective fix, pass 2 (owner order, same day): every probe in [1b]
# now runs with --noproxy '*' (a proxy in the environment would make --resolve
# a lie and could answer for the origin); direct-probe failures are CLASSIFIED
# from curl's exit code + its own error text + time_connect (connection refused
# / connection timed out / DNS / TLS / stall-reset-other), and NO curl error is
# automatically evidence of network blocking; the closing verdict announces
# blocking as PROVEN only when both direct ports failed at the connection level
# AND the edge is provably alive — every other outcome is reported as exactly
# what it is, with the measured evidence printed on the lines above it.
#
# 2026-12-12 final-closure pass 3 (owner order «الإغلاق النهائي»): the three
# evidence LAYERS are now stated explicitly and never conflated — [1] Lightsail
# rule match is CONFIGURATION evidence only, [1b] direct probes are the origin's
# measured network behavior, and the via-edge probes are the visitor's real
# path. Sections [1] (AWS) and [2] (Supabase) were executed live in this pass
# with session credentials (closing the gap of the pass-2 session, which had no
# AWS/Supabase keys in its environment), and the [1b] classifier was validated
# by a local battery: real listeners for ANSWERED / TLS_FAIL / CONN_FAILED /
# CONN_TIMEOUT, real curl rc=6 reproduced for DNS, and classifier unit tests
# (stubbed exit codes + error text) for the CONN_REFUSED / DNS_FAIL branches.
set -u
ORIGIN_IP="13.49.60.100"
S1=107c069d0953817507d9b79262b3a59a4942f9be
S2=e5cf189f9fa0e6b26d61cfd184ec4fef72162cce

echo "=== [1] Lightsail firewall (AWS API, read-only) vs official Cloudflare list ==="
# LAYER A — CONFIGURATION ONLY: an EXACT-MATCH below proves the Lightsail rules
# equal the official Cloudflare v4 list. It is NOT by itself proof that direct
# origin access is blocked — that is Layer B (measured behavior in [1b]);
# Layer C (via the Cloudflare edge) is the visitor's real path, also measured in [1b].
# The three layers are kept distinct and never conflated.
python3 - "$ORIGIN_IP" <<'EOF'
import json, os, sys, urllib.request
import boto3
from botocore.config import Config
ip = sys.argv[1]
cli = boto3.client("lightsail", region_name="eu-north-1",
                   aws_access_key_id=os.environ["AWS_ACCESS_KEY_ID"],
                   aws_secret_access_key=os.environ["AWS_SECRET_ACCESS_KEY"],
                   config=Config(retries={"max_attempts": 3}, connect_timeout=10, read_timeout=20))
ps = cli.get_instance_port_states(instanceName="alkemos-test")["portStates"]
rules = {p["fromPort"]: p.get("cidrs", []) for p in ps if p["protocol"] == "tcp"}
print("port 22 :", "open" if 22 in rules else "MISSING", rules.get(22))
for port in (80, 443):
    applied = sorted(rules.get(port, []))
    req = urllib.request.Request("https://www.cloudflare.com/ips-v4",
                                 headers={"User-Agent": "curl/8.14.1"})
    official = sorted(l.strip() for l in urllib.request.urlopen(req, timeout=20).read().decode().splitlines() if l.strip())
    verdict = "EXACT-MATCH" if applied == official else f"MISMATCH official={len(official)} applied={len(applied)}"
    print(f"port {port}: {len(applied)} CIDRs -> {verdict}")
    if applied != official:
        print("  official-not-applied:", set(official) - set(applied))
        print("  applied-not-official:", set(applied) - set(official))
EOF

echo
echo "=== [1b] direct-origin vs via-edge (each port with its OWN protocol; --noproxy '*') ==="
# 80 speaks plain HTTP, 443 speaks TLS. Read-only GETs.
# Evidence discipline (owner order 2026-12-12, pass 2):
#  - every probe runs with --noproxy '*' — a proxy in the environment would
#    make --resolve a lie and could answer for the origin;
#  - each direct probe prints its REAL observed outcome (curl exit code,
#    curl's own error text, http_code, time_connect) — never an assumption;
#  - NO curl error is automatically evidence of network blocking: the error
#    CLASS decides what the observation supports —
#      no TCP connection at all (refused / connect timeout)
#        -> consistent with a network-layer block (no protocol response was possible);
#      DNS failure -> a resolver problem, not blocking;
#      TLS failure -> TCP DID connect — a TLS-layer outcome, not network blocking;
#      stall/reset/other after connecting -> not blocking evidence by itself;
#  - the closing verdict announces blocking as PROVEN only when both direct
#    ports failed at the connection level AND the edge is provably alive;
#    every other outcome is reported as exactly what it is.
PROBE_DIR=$(mktemp -d); trap 'rm -rf "$PROBE_DIR"' EXIT
conn_level_class() { # class -> 0 when it is a connection-level failure
  case "$1" in CONN_REFUSED|CONN_FAILED|CONN_TIMEOUT) return 0 ;; *) return 1 ;; esac
}
direct_probe() { # port scheme
  local port="$1" scheme="$2" rc wout errtext http tconn class detail ev tcp_up
  wout=$(curl -sS -o /dev/null -w '%{http_code} %{time_connect}' --max-time 10 \
        --noproxy '*' --resolve "alkemos.com:$port:$ORIGIN_IP" \
        "$scheme://alkemos.com:$port/" 2>"$PROBE_DIR/$port.err"); rc=$?
  errtext=$(head -n1 "$PROBE_DIR/$port.err" 2>/dev/null | sed 's/^curl: //' | tr -d '\r')
  http=${wout%% *}; tconn=${wout##* }
  tcp_up=$(awk -v t="$tconn" 'BEGIN{print (t+0>0)?1:0}')
  if [ "$rc" -eq 0 ]; then
    class="ANSWERED"; detail="origin answered at the HTTP layer — lockdown NOT effective on this port"
  elif [ "$rc" -eq 6 ]; then
    class="DNS_FAIL"; detail="DNS resolution failed — a resolver problem, NOT network blocking"
  elif [ "$tcp_up" -eq 1 ]; then
    case "$rc" in
      35) class="TLS_FAIL";            detail="TLS handshake failed AFTER TCP connected — a TLS-layer outcome, NOT network-layer blocking" ;;
      28) class="STALL_AFTER_CONNECT"; detail="timed out AFTER connecting (origin took TCP, never answered) — not a connect-level block" ;;
      56) class="RESET_AFTER_CONNECT"; detail="connection reset AFTER connecting — ambiguous, not blocking evidence by itself" ;;
      *)  class="OTHER_AFTER_CONNECT";  detail="exit $rc after TCP connected — unclassified, not blocking evidence by itself" ;;
    esac
  else
    case "$rc" in
      7)  if printf '%s' "$errtext" | grep -qi 'refus'; then
            class="CONN_REFUSED"; detail="connection REFUSED (active RST) — no TCP connection, no protocol response"
          else
            class="CONN_FAILED";  detail="connect failed — no TCP connection, no protocol response"
          fi ;;
      28) class="CONN_TIMEOUT"; detail="connection TIMED OUT (silent drop) — no TCP connection, no protocol response" ;;
      *)  class="OTHER_NO_CONNECT"; detail="exit $rc with no TCP connection — unclassified, not blocking evidence by itself" ;;
    esac
  fi
  ev=""; [ -n "$errtext" ] && ev=" — curl: $errtext"
  echo "  direct :$port $scheme exit=$rc http=$http tconn=$tconn$ev"
  echo "    -> class=$class: $detail"
  printf '%s' "$class" > "$PROBE_DIR/$port.class"
}
direct_probe 443 https
direct_probe 80  http
# via the edge — same no-proxy client condition; the :443 code feeds the verdict
e443=$(curl -sS -o /dev/null -w 'http=%{http_code} server=%header{server}' --max-time 20 --noproxy '*' https://alkemos.com/ 2>&1)
echo "  via CF :443 https /    $e443"
ear=$(curl -sS -o /dev/null -w 'http=%{http_code}' --max-time 20 --noproxy '*' https://alkemos.com/ar 2>&1)
echo "  via CF :443 https /ar $ear"
e80=$(curl -sS -o /dev/null -w 'http=%{http_code} redirect=%header{location} server=%header{server}' --max-time 20 --noproxy '*' http://alkemos.com/ 2>&1)
echo "  via CF :80  http  /    $e80"
edge_code=$(printf '%s' "$e443" | tail -n1 | sed -n 's/^http=\([0-9][0-9][0-9]\).*/\1/p')
c443=$(cat "$PROBE_DIR/443.class" 2>/dev/null || printf MISSING)
c80=$(cat "$PROBE_DIR/80.class" 2>/dev/null || printf MISSING)
echo "  ---- direct-origin blocking verdict (announced only under its conditions) ----"
echo "    three layers, kept distinct: [1] Lightsail-rule match = configuration only · direct probes here = origin network behavior · via-edge = the visitor's real path"
echo "    classes: direct :443(https)=$c443 · direct :80(http)=$c80 · via edge https=$edge_code"
if [ "$c443" = "ANSWERED" ] || [ "$c80" = "ANSWERED" ]; then
  echo "    VERDICT: blocking NOT PROVEN — the origin answered a direct probe (the lockdown is NOT effective); measured evidence above."
elif conn_level_class "$c443" && conn_level_class "$c80"; then
  case "$edge_code" in
    [23]??) echo "    VERDICT: direct-origin blocking PROVEN — neither :80(http) nor :443(https) could establish a TCP connection to the origin (exit codes, curl error text and time_connect printed above), while the same host answers via the Cloudflare edge (http=$edge_code). No curl error was assumed: each port was classified by its own measured evidence." ;;
    *)      echo "    VERDICT: NOT PROVEN — no direct connection on either port, but the edge did not answer either (http=$edge_code); the failures cannot be attributed to blocking." ;;
  esac
else
  echo "    VERDICT: INCONCLUSIVE — a non-connection-level error class is present (see classes above); by this script's law no curl error is automatic evidence of blocking."
fi
curl -sS --max-time 20 --noproxy '*' https://alkemos.com/api/build-info | head -c 300; echo
timeout 10 bash -c "cat < /dev/null > /dev/tcp/$ORIGIN_IP/22" 2>/dev/null && echo "  tcp :22 OPEN (SSH reachable)" || echo "  tcp :22 BLOCKED"

echo
echo "=== [2] evo_feedback (PostgREST, READ-ONLY GETs) ==="
python3 - <<'EOF'
import json, os, urllib.request
BASE = "https://wyopqryzfjifyeyvyxfy.supabase.co"
H = {"apikey": os.environ["SB_SECRET_KEY"], "Authorization": "Bearer " + os.environ["SB_SECRET_KEY"],
     "Accept": "application/json", "Prefer": "count=exact"}
def get(p):
    r = urllib.request.Request(BASE + p, headers=H)
    with urllib.request.urlopen(r, timeout=30) as resp:
        return resp.headers.get("content-range"), json.loads(resp.read())
rng, rows = get("/rest/v1/evo_feedback?select=*")
print("  total (content-range):", rng)
row = rows[0] if rows else {}
print("  surviving row:", json.dumps(row, ensure_ascii=False))
ids = ["28a1e3f1-0061-494b-a66a-72c6fb361ed5","89712fe0-da2e-4fa6-97f6-44f10b008a4c","258b447c-da2e-414d-8db1-63f62b8a9df2","86d7e545-d37f-491d-ae16-a09635ea7fa8","a2e90e0f-91e5-42d8-b98c-2c9e3146166e","a95b1572-9651-4d4f-976a-2480a15088e2","20eaedf8-5494-46bb-aab6-7208b501fdc6","fc352a4a-7a5b-4b74-a8a0-44ef42f66b99","0fa54569-a7f6-406e-a810-4664c0331a74","8a0fef3b-2032-4db1-95fb-7c5caadaf707","96346c56-0331-4f27-bd0f-b9ba79411006","77f1685d-5275-4c4e-8195-988428151c8c","a7d12cc0-a80e-4950-be02-a0dd64e30511","89ad6685-6d1b-4e2c-9505-e09840ccf6a0","60462b0e-56a6-4efd-857f-68a0c595c12c","79ccc770-7f05-458a-80a7-b9b95ef2cfa4","cf54e366-d4fb-4c20-b6ca-87965e9eca92","88e41f6c-f3aa-4db7-a4ab-76f6f87ce4d8","daa5a68d-4d68-4a66-93bf-e054e53c4300","e68d027e-a77d-452e-ae43-082bd21a1a28","15c39bd4-535d-4bca-8293-d213986b634c","853ad43b-4f82-43db-8f26-daf3fc335a80","2d473936-cd26-439b-9431-f0a90d74ad91","8172febd-f31a-492b-81f7-5213dea7fc1b","4e7121c6-04f2-46c5-8c04-8d04d8f57884"]
rng2, rows2 = get("/rest/v1/evo_feedback?select=id&id=in.(" + ",".join(ids) + ")")
print("  re-query of the 25 deleted test IDs ->", rng2, f"({len(rows2)} rows; expected 0)")
rng3, rows3 = get("/rest/v1/evo_feedback?select=id&client_id=is.null&feedback=eq.up&reason=is.null&message_id=is.null&snippet=is.null")
print("  bare-shape rows anywhere ->", rng3, f"({len(rows3)} rows; expected 0)")
EOF

echo
echo "=== [3] GitHub Actions for the two closure commits + main order ==="
python3 - "$S1" "$S2" <<'EOF'
import json, os, sys, urllib.request
H = {"Authorization": "Bearer " + os.environ["GH_TOKEN"], "Accept": "application/vnd.github+json"}
def api(p):
    r = urllib.request.Request("https://api.github.com" + p, headers=H)
    with urllib.request.urlopen(r, timeout=30) as resp:
        return json.loads(resp.read())
REPO = "/repos/muscleshubfit-cpu/alkemos-aws"
for sha in sys.argv[1:]:
    runs = api(f"{REPO}/actions/runs?head_sha={sha}&per_page=100").get("workflow_runs", [])
    push = [r for r in runs if r["event"] == "push"]
    other = [r for r in runs if r["event"] != "push"]
    print(f"  {sha[:8]}: {len(runs)} runs total")
    for r in sorted(push, key=lambda x: x["name"]):
        print(f"    push     | {r['name'][:44]:44} | {r['conclusion']} | {r['html_url']}")
    for r in sorted(other, key=lambda x: x["name"]):
        print(f"    {r['event'][:8]:8} | {r['name'][:44]:44} | {r['conclusion']}")
c2 = api(f"{REPO}/commits/{sys.argv[2]}")
print("  e5cf189f parent is 107c069d:", [p["sha"][:8] for p in c2["parents"]])
EOF
echo "=== done (read-only session; nothing was modified on AWS/Supabase/production) ==="
