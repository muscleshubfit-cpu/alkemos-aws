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
# 2026-12-12 corrective fix (owner order): the direct :80 probe used to send
# https:// to port 80 — a TLS handshake that never exercises HTTP at all and
# times out for the wrong reason. Now :80 is probed with plain http:// and :443
# with https:// (each port with its own protocol), and every probe prints its
# REAL observed outcome (curl exit code + error text / http_code) — a bare
# timeout is never presented as the test result without the observed evidence.
set -u
ORIGIN_IP="13.49.60.100"
S1=107c069d0953817507d9b79262b3a59a4942f9be
S2=e5cf189f9fa0e6b26d61cfd184ec4fef72162cce

echo "=== [1] Lightsail firewall (AWS API, read-only) vs official Cloudflare list ==="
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
echo "=== [1b] direct-origin vs via-edge (each port probed with its OWN protocol) ==="
# 80 speaks plain HTTP, 443 speaks TLS. Read-only GETs; each probe reports its
# actual observed outcome so a timeout is evidence, never an assumption.
direct_probe() { # port scheme
  local port="$1" scheme="$2" rc out
  out=$(curl -sS -o /dev/null -w '%{http_code}' --max-time 10 \
        --resolve "alkemos.com:$port:$ORIGIN_IP" \
        "$scheme://alkemos.com:$port/" 2>&1); rc=$?
  if [ "$rc" -eq 0 ]; then
    echo "  direct :$port $scheme exit=0 http=$out — ORIGIN ANSWERED (lock NOT effective!)"
  else
    echo "  direct :$port $scheme exit=$rc — result: $(printf '%s' "$out" | head -n1 | sed 's/^curl: //') — no HTTP response of any kind: network-layer block (expected under the lockdown)"
  fi
}
direct_probe 443 https
direct_probe 80  http
curl -sS -o /dev/null -w '  via CF :443 https /   http=%{http_code} server=%header{server}\n' --max-time 20 https://alkemos.com/
curl -sS -o /dev/null -w '  via CF :443 https /ar http=%{http_code}\n' --max-time 20 https://alkemos.com/ar
curl -sS -o /dev/null -w '  via CF :80  http  /   http=%{http_code} redirect=%header{location} server=%header{server}\n' --max-time 20 http://alkemos.com/
curl -sS --max-time 20 https://alkemos.com/api/build-info | head -c 300; echo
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
