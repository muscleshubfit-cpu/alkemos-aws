#!/usr/bin/env bash
# Phase 576 final closure — live verification battery (owner order 2026-12-11
# evening Cairo — date corrected 2026-12-12: git stamps are the single reference).
# Evidence artifact for worklog entry PHASE-576-FINAL-CLOSURE-2026-12-12
# (AGENTS §12.5.1: an entry citing evidence must point at a committed path).
#
# Usage:
#   EXPECTED_SHA=<deployed commit sha> ORIGIN_IP=<lightsail public ip> \
#   bash scripts/live-verify/phase-576-final-closure.sh
#
# Covers (all measured against production — no claim without a probe):
#   1 build-info == EXPECTED_SHA (via Cloudflare; /api/* is DYNAMIC at the edge)
#   2 origin lockdown: direct :443/:80 to the origin IP must FAIL; SSH :22 open
#   3 MCP protection: initialize + Arabic tools/call 200 · 413 (declared 200KB)
#     · batch 65 -> -32600 · non-JSON -> 400 · GET 405 · OPTIONS 204 + CORS
#   4 app-level rate limit (60/min): stable-identity probe — 61st request 429
#   5 agent surface: /.well-known/search EN+AR header contract, server card,
#     agent-skills index + SKILL.md, auth.md (text/markdown)
#   6 WAF: the two legal .md paths 200; random .md, /.env, /.git -> 403
#   7 Arabic/English: lang markers, RTL, Arabic og-image PNG
#   8 Content-Signal live: ai-train=no, search=yes, ai-input=yes
# Footprint (AGENTS audit-request budget law) printed at open and close.
set -uo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
BASE="https://alkemos.com"
: "${EXPECTED_SHA:?set EXPECTED_SHA (the deployed commit sha)}"
: "${ORIGIN_IP:?set ORIGIN_IP (the Lightsail public ip)}"
PASS=0; FAIL=0; HITS=0
ok(){ echo "PASS: $*"; PASS=$((PASS+1)); }
bad(){ echo "FAIL: $*"; FAIL=$((FAIL+1)); }
req(){ printf 'x\n' >> "${HITS_FILE:?}"; curl -s -m 30 "$@"; }
HITS_FILE="$(mktemp)"; : > "$HITS_FILE"
J='Content-Type: application/json'
MD='Accept: text/markdown'

echo "=== FOOTPRINT open: 0 — $(date -u +%FT%TZ) ==="

echo "--- 1) build-info (via Cloudflare, DYNAMIC) ---"
body=$(req "$BASE/api/build-info")
case "$body" in *"$EXPECTED_SHA"*) ok "build-info == $EXPECTED_SHA";; *) bad "build-info mismatch: $body";; esac

echo "--- 2) origin lockdown (direct access must FAIL, SSH must stay) ---"
d443=$(req -sk --resolve "alkemos.com:443:$ORIGIN_IP" -m 8 -o /dev/null -w '%{http_code}' "$BASE/" || true)
[ "$d443" = "000" ] && ok "direct :443 to origin blocked (timeout)" || bad "direct :443 reachable: $d443"
d80=$(req -sk --resolve "alkemos.com:80:$ORIGIN_IP" -m 8 -o /dev/null -w '%{http_code}' "http://alkemos.com/" || true)
[ "$d80" = "000" ] && ok "direct :80 to origin blocked (timeout)" || bad "direct :80 reachable: $d80"
if timeout 6 bash -c "cat < /dev/null > /dev/tcp/$ORIGIN_IP/22" 2>/dev/null; then ok "SSH :22 open (deploys/owner)"; else bad "SSH :22 unreachable"; fi
via=$(req -o /dev/null -w '%{http_code}' "$BASE/")
[ "$via" = "200" ] && ok "site via Cloudflare -> 200" || bad "site via CF: $via"
vapi=$(req -o /dev/null -w '%{http_code}' "$BASE/api/build-info")
[ "$vapi" = "200" ] && ok "API via Cloudflare -> 200" || bad "API via CF: $vapi"

echo "--- 3) MCP protection (/api/mcp) ---"
init=$(req -X POST -H "$J" -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"closure-battery","version":"1.0"}}}' -w '\n%{http_code}' "$BASE/api/mcp")
[ "$(echo "$init" | tail -1)" = "200" ] && ok "initialize 200" || bad "initialize: $(echo "$init" | tail -1)"
tl=$(req -X POST -H "$J" -d '{"jsonrpc":"2.0","id":2,"method":"tools/list"}' "$BASE/api/mcp")
tool=$(echo "$tl" | jq -r '.result.tools[]?.name' 2>/dev/null | grep -i -m1 -E 'food|nutrition|search' || true)
echo "  (picked tool: ${tool:-none})"
callcode=""
for args in '{"query":"صدور الدجاج"}' '{"name":"صدور الدجاج"}' '{"q":"صدور الدجاج"}'; do
  r=$(req -X POST -H "$J" -d "{\"jsonrpc\":\"2.0\",\"id\":3,\"method\":\"tools/call\",\"params\":{\"name\":\"$tool\",\"arguments\":$args}}" -w '\n%{http_code}' "$BASE/api/mcp")
  callcode=$(echo "$r" | tail -1)
  [ "$callcode" = "200" ] && break
done
[ "$callcode" = "200" ] && ok "Arabic tools/call 200 ($tool)" || bad "Arabic tools/call: $callcode"
python3 - "$$" <<'PY' > /tmp/batch65.json
import json, sys
print(json.dumps([{"jsonrpc":"2.0","id":i,"method":"ping"} for i in range(65)]))
PY
b65=$(req -X POST -H "$J" --data-binary @/tmp/batch65.json -w '\n%{http_code}' "$BASE/api/mcp")
bcode=$(echo "$b65" | tail -1); bbody=$(echo "$b65" | head -n -1)
case "$bbody" in *-32600*) [ "$bcode" = "200" ] && ok "batch 65 -> -32600 (cap 64)" || bad "batch code $bcode";; *) bad "batch 65: $bbody";; esac
python3 -c "import sys; sys.stdout.write('x'*200000)" > /tmp/big200k.json
c413=$(req -X POST -H "$J" --data-binary @/tmp/big200k.json -o /dev/null -w '%{http_code}' "$BASE/api/mcp")
[ "$c413" = "413" ] && ok "declared 200KB body -> 413" || bad "200KB body: $c413"
c400=$(req -X POST -H "$J" -d 'this is not json' -w '\n%{http_code}' "$BASE/api/mcp")
[ "$(echo "$c400" | tail -1)" = "400" ] && ok "non-JSON -> 400" || bad "non-JSON: $(echo "$c400" | tail -1)"
g405=$(req -o /dev/null -w '%{http_code}' "$BASE/api/mcp")
[ "$g405" = "405" ] && ok "GET -> 405" || bad "GET: $g405"
o204=$(req -X OPTIONS -H 'Origin: https://example.com' -o /dev/null -D /tmp/optsh -w '%{http_code}' "$BASE/api/mcp")
[ "$o204" = "204" ] && grep -qi 'access-control-allow-origin: \*' /tmp/optsh && ok "OPTIONS -> 204 + CORS *" || bad "OPTIONS: $o204"

echo "--- 4) app-level rate limit (60/min, stable identity) — cooling down first ---"
echo "  (sleeping 65s so section-3 usage leaves the fixed window)"
sleep 65
python3 "$HERE/_mcp_rate_probe.py" && ok "rate probe passed" || bad "rate probe deviated"

echo "--- 5) agent surface (WebMCP + search + cards + skills + auth.md) ---"
sen=$(req -H "$MD" -w '\n%{http_code}' "$BASE/.well-known/search?q=protein")
scode=$(echo "$sen" | tail -1); sbody=$(echo "$sen" | head -n -1)
[ "$scode" = "200" ] && ok "/.well-known/search EN 200" || bad "search EN: $scode"
head1=$(printf '%s' "$sbody" | head -1)
case "$head1" in '# Search results for: "protein"'*) ok "search header contract EN";; *) bad "search header EN: $head1";; esac
grep -q 'agent:method' <<<"$(req "$BASE/")" && grep -q 'agent:documentation' <<<"$(req "$BASE/")" && ok "agent:method/agent:documentation meta tags on / " || bad "agent: method/documentation tags missing"
saq='%D8%A8%D8%B1%D9%88%D8%AA%D9%8A%D9%86'
sar=$(req -H "$MD" -w '\n%{http_code}' "$BASE/.well-known/search?q=$saq")
sacode=$(echo "$sar" | tail -1); sabody=$(echo "$sar" | head -n -1)
[ "$sacode" = "200" ] && ok "search AR (بروتين) 200" || bad "search AR: $sacode"
case "$(printf '%s' "$sabody" | head -1)" in '# Search results for: "بروتين"'*) ok "search header contract AR";; *) bad "search header AR: $(printf '%s' "$sabody" | head -1)";; esac
nres=$(printf '%s' "$sabody" | grep -c '^- \[' || true)
[ "${nres:-0}" -ge 1 ] 2>/dev/null && ok "AR search returned results" || echo "NOTE: AR result count marker not counted (inspect manually)"
card=$(req -o /dev/null -w '%{http_code}' "$BASE/.well-known/mcp/server-card.json")
[ "$card" = "200" ] && ok "server card 200" || bad "server card: $card"
idx=$(req "$BASE/.well-known/agent-skills/index.json")
iok=$(echo "$idx" | jq -r 'if type=="object" then "obj" else "other" end' 2>/dev/null)
skillurl=$(echo "$idx" | jq -r '.skills[0].url // empty' 2>/dev/null)
[ "$iok" = "obj" ] && ok "agent-skills index.json valid" || bad "agent-skills index: $iok"
sk=$(req -o /dev/null -w '%{http_code}' "$skillurl")
[ "$sk" = "200" ] && ok "SKILL.md 200 ($skillurl)" || bad "SKILL.md: $sk ($skillurl)"
am=$(req -o /dev/null -w '%{http_code}' "$BASE/auth.md")
[ "$am" = "200" ] && ok "auth.md 200" || bad "auth.md: $am"

echo "--- 6) WAF (legal two 200; sensitive blocked 403) ---"
w1=$(req -o /dev/null -w '%{http_code}' "$BASE/auth.md"); [ "$w1" = "200" ] || bad "auth.md waf: $w1"
w2=$(req -o /dev/null -w '%{http_code}' "$skillurl"); [ "$w2" = "200" ] || bad "SKILL waf: $w2"
rmd=$(req -o /dev/null -w '%{http_code}' "$BASE/closure-battery-probe.md")
[ "$rmd" = "403" ] && ok "random .md -> 403" || bad "random .md: $rmd"
renv=$(req -o /dev/null -w '%{http_code}' "$BASE/.env")
[ "$renv" = "403" ] && ok "/.env -> 403" || bad "/.env: $renv"
rgit=$(req -o /dev/null -w '%{http_code}' "$BASE/.git/config")
[ "$rgit" = "403" ] && ok "/.git/config -> 403" || bad "/.git: $rgit"

echo "--- 7) Arabic / English ---"
en=$(req "$BASE/")
grep -q 'lang="en"' <<<"$en" && ok "/ lang=en" || bad "/ lang=en missing"
ar=$(req "$BASE/ar")
grep -q 'dir="rtl"' <<<"$ar" && ok "/ar dir=rtl" || bad "/ar dir=rtl missing"
og=$(req -o /tmp/og-ar.png -w '%{http_code}' "$BASE/api/og-image/alkemos-vs-myfitnesspal?type=compare&lang=ar")
if [ "$og" = "200" ] && file -b /tmp/og-ar.png 2>/dev/null | grep -qi png; then ok "Arabic og-image 200 PNG"; else bad "og-image: $og"; fi

echo "--- 8) Content-Signal (robots.txt, live) ---"
rb=$(req "$BASE/robots.txt")
grep -q 'Content-Signal: ai-train=no, search=yes, ai-input=yes' <<<"$rb" \
  && ok "Content-Signal: ai-train=no, search=yes, ai-input=yes" \
  || bad "Content-Signal line missing/changed"

echo "=== FOOTPRINT close: $(wc -l < "$HITS_FILE" | tr -d ' ') requests — $(date -u +%FT%TZ) ==="
echo "BATTERY RESULT: PASS=$PASS FAIL=$FAIL"
[ "$FAIL" -eq 0 ]
