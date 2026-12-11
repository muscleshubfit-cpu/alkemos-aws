#!/usr/bin/env bash
# Cloudflare /api/* edge rate rule — behavioral probe (Phase 576 final closure).
#
# The zone rule (created 2026-09-06 via dashboard, documented in
# docs/seo-growth-audit-2026-11-18/google-agent-access-audit.md §5-3/§7):
#   /api/*  50 requests / 10s per (cf.colo.id + ip.src) -> 429 + 10-min block.
# It is a LEGACY dashboard rule, so it is NOT readable through the Rulesets
# API with the current token scopes (7003 on both endpoints — measured);
# this probe proves it behaviorally instead.
#
# Sends 60 GETs to /api/build-info as fast as possible (well above 50/10s)
# and expects 429s to appear. WARNING: a successful probe self-blocks this
# egress IP at the edge for ~10 minutes — run it LAST in any session.
set -uo pipefail
BASE="https://alkemos.com"
N="${1:-60}"
echo "bursting $N requests to /api/build-info (expect 429 after ~50)..."
first=$(seq 1 "$N" | xargs -P 12 -I{} curl -s -o /dev/null -w '%{http_code}\n' -m 15 "$BASE/api/build-info" \
  | sort | uniq -c | sort -rn)
echo "$first"
echo "---"
n429=$(echo "$first" | awk '/429/{sum+=$1} END{print sum+0}')
n200=$(echo "$first" | awk '/200/{sum+=$1} END{print sum+0}')
echo "429=$n429 200=$n200"
if [ "$n429" -gt 0 ]; then
  echo "CF EDGE RATE RULE ON /api/*: PROVEN (this egress IP is now blocked ~10 min — by design)"
  exit 0
else
  echo "CF EDGE RATE RULE: NOT TRIGGERED — treat as unverified"
  exit 1
fi
