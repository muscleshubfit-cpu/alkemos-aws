#!/usr/bin/env bash
# deploy/cloudflare — the alkemos-not-found-body edge Worker: deploy / verify / rollback.
#
# WHY: docs/archive/SEO-GEO-FINAL-CLOSURE-2026-12-28.md §9-ج/§10-د (P0-2 on-demand
# 404 bodies) — Next 16.3.8 serves runtime notFound() on the ISR families as an
# empty `<html id="__next_error__">` shell. The Worker rewrites ONLY that shell
# into the site's complete bilingual 404 page (status 404 + noindex preserved).
# Source: deploy/cloudflare/not-found-body.worker.js (unit-pinned by
# src/lib/__tests__/cf-not-found-body-worker.test.ts). Records: docs/TECH_REFERENCE.md
# §5.5 · SECURITY.md §10.
#
# Credentials — env ONLY, never printed, never committed (AGENTS.md §3.2):
#   CLOUDFLARE_WORKERS_TOKEN  — API token: Account › Workers Scripts › Edit ;
#                               Zone › Workers Routes › Edit (zone alkemos.com)
#   CLOUDFLARE_ACCOUNT_ID     — the account hosting the zone
#   CLOUDFLARE_ZONE_ID        — the alkemos.com zone
#
# Usage:
#   scripts/cf/deploy-not-found-body-worker.sh deploy    # upload + routes (idempotent)
#   scripts/cf/deploy-not-found-body-worker.sh status    # script + routes as they are live
#   scripts/cf/deploy-not-found-body-worker.sh verify    # live production checks (correct/wrong · AR/EN · no loop)
#   scripts/cf/deploy-not-found-body-worker.sh rollback  # delete routes, then the script (instant, no origin deploy)
#
# Rollback is one command and touches nothing on the origin: without the
# routes the zone behaves exactly as before this change (the origin's shell
# 404 — the pre-change state). Every route is created FAIL-OPEN
# (request_limit_fail_open=true): if the Workers Free daily request limit is
# exceeded, Cloudflare bypasses the Worker instead of serving error 1027.
set -euo pipefail

NAME="alkemos-not-found-body"
SCRIPT_FILE="$(cd "$(dirname "$0")/../../deploy/cloudflare" && pwd)/not-found-body.worker.js"
COMPAT_DATE="${CLOUDFLARE_WORKERS_COMPAT_DATE:-2025-01-01}"
API="https://api.cloudflare.com/client/v4"

# EXACTLY the measured on-demand (ISR, runtime notFound()) families — EN + AR.
# Never the whole zone: a catch-all route would put every request through
# the Worker (quota + blast radius). Static families (exercises, equipment,
# muscles, compare, diet-plan …) already serve full 404 pages and are not
# routed; the Worker's shell-signature check protects them anyway.
ROUTES=(
  "alkemos.com/blog/*"
  "alkemos.com/recipes/*"
  "alkemos.com/foods/*"
  "alkemos.com/coaches/*"
  "alkemos.com/affiliate-store/*"
  "alkemos.com/ar/blog/*"
  "alkemos.com/ar/recipes/*"
  "alkemos.com/ar/foods/*"
  "alkemos.com/ar/coaches/*"
)

TOK="${CLOUDFLARE_WORKERS_TOKEN:-}"
ACC="${CLOUDFLARE_ACCOUNT_ID:-}"
ZID="${CLOUDFLARE_ZONE_ID:-}"
# `verify` is a read-only production probe and needs no credentials.
if [ "${1:-}" != "verify" ]; then
  [ -n "$TOK" ] || { echo "FATAL: CLOUDFLARE_WORKERS_TOKEN missing (env only — never paste it in a shell history)" >&2; exit 2; }
  [ -n "$ACC" ] || { echo "FATAL: CLOUDFLARE_ACCOUNT_ID missing" >&2; exit 2; }
  [ -n "$ZID" ] || { echo "FATAL: CLOUDFLARE_ZONE_ID missing" >&2; exit 2; }
fi
[ -f "$SCRIPT_FILE" ] || { echo "FATAL: worker source not found at $SCRIPT_FILE" >&2; exit 2; }

# cf <METHOD> <path> [curl args…] — prints the JSON body; exits non-zero on
# success:false. The token travels in a header built here and is never echoed.
cf() {
  local m="$1" p="$2"; shift 2
  local out
  out="$(curl -sS -X "$m" -H "Authorization: Bearer $TOK" -H "Content-Type: application/json" "$@" "$API$p")"
  if [ "$(jq -r '.success // "null"' <<<"$out" 2>/dev/null)" != "true" ]; then
    echo "Cloudflare API $m $p failed:" >&2
    jq -c '{errors}' <<<"$out" >&2 2>/dev/null || echo "  (non-JSON response)" >&2
    return 1
  fi
  printf '%s' "$out"
}

cmd_deploy() {
  echo "→ uploading script '$NAME' (compatibility_date $COMPAT_DATE)"
  # Modules format: metadata part + the ES module part.
  local up
  up="$(curl -sS -X PUT -H "Authorization: Bearer $TOK" \
    -F "metadata={\"main_module\":\"not-found-body.worker.js\",\"compatibility_date\":\"$COMPAT_DATE\"};type=application/json" \
    -F "not-found-body.worker.js=@${SCRIPT_FILE};type=application/javascript+module" \
    "$API/accounts/$ACC/workers/scripts/$NAME")"
  [ "$(jq -r '.success // "false"' <<<"$up")" = "true" ] || { echo "upload failed:" >&2; jq -c '{errors}' <<<"$up" >&2; exit 1; }
  echo "  ✓ uploaded (etag $(jq -r '.result.etag' <<<"$up"))"

  echo "→ disabling the workers.dev subdomain for this script (no second origin)"
  cf POST "/accounts/$ACC/workers/scripts/$NAME/subdomain" --data '{"enabled":false}' >/dev/null
  echo "  ✓ workers.dev disabled"

  echo "→ reconciling zone routes (idempotent, fail-open)"
  local existing
  existing="$(cf GET "/zones/$ZID/workers/routes" | jq -c '.result')"
  # 1) every expected pattern → points at this script, fail-open
  local p id cur
  for p in "${ROUTES[@]}"; do
    id="$(jq -r --arg p "$p" '[.[] | select(.pattern==$p)] | .[0].id // ""' <<<"$existing")"
    cur="$(jq -r --arg p "$p" '[.[] | select(.pattern==$p)] | .[0].script // ""' <<<"$existing")"
    local body
    body="$(jq -nc --arg p "$p" --arg s "$NAME" '{pattern:$p, script:$s, request_limit_fail_open:true}')"
    if [ -z "$id" ]; then
      cf POST "/zones/$ZID/workers/routes" --data "$body" >/dev/null
      echo "  + route $p"
    elif [ "$cur" != "$NAME" ]; then
      cf PUT "/zones/$ZID/workers/routes/$id" --data "$body" >/dev/null
      echo "  ~ route $p (was → $cur)"
    else
      echo "  = route $p (already)"
    fi
  done
  # 2) any OTHER route pointing at this script is stale → remove it
  while IFS=$'\t' read -r id p; do
    [ -n "$id" ] || continue
    cf DELETE "/zones/$ZID/workers/routes/$id" >/dev/null
    echo "  - stale route $p"
  done < <(jq -r --arg s "$NAME" --argjson keep "$(printf '%s\n' "${ROUTES[@]}" | jq -R . | jq -cs .)" \
      '.[] | select(.script==$s and (.pattern as $p | $keep | index($p) | not)) | "\(.id)\t\(.pattern)"' <<<"$existing")
  echo "✓ deploy complete"
}

cmd_status() {
  local s r
  s="$(cf GET "/accounts/$ACC/workers/scripts" | jq -r --arg n "$NAME" '([.result[] | select(.id==$n)] | .[0].modified_on) // "absent"')"
  echo "script : $NAME (${s})"
  echo "routes :"
  cf GET "/zones/$ZID/workers/routes" | jq -r --arg s "$NAME" '.result[] | select(.script==$s) | "  \(.pattern)\tfail_open=\(.request_limit_fail_open)"'
}

cmd_verify() {
  # Live checks on production — ≤1 req/s, no cache-busting (AGENTS.md §10 audit budget).
  local fail=0
  chk() { # label path expect_status expect_marker(1/0)
    local hdr
    hdr="$(curl -sS -o /tmp/nf-body.html -D - --max-time 25 "https://alkemos.com$2" | tr -d '\r')"
    local st marker h1 shell
    # Next.js emits an interim `103 Early Hints` block before the final
    # response — take the LAST status line, and read the marker only from
    # the final block.
    st="$(grep -E '^HTTP/' <<<"$hdr" | tail -1 | awk '{print $2}')"
    marker="$(awk '/^HTTP\//{blk=""} {blk=blk $0 "\n"} END{printf "%s", blk}' <<<"$hdr" | grep -ci "^x-alkemos-404:" || true)"
    h1="$(grep -o '<h1' /tmp/nf-body.html | wc -l)"
    shell="$(grep -c '__next_error__' /tmp/nf-body.html || true)"
    local ok="yes"
    [ "$st" = "$3" ] || ok="NO(status=$st)"
    [ "$marker" = "$4" ] || ok="NO(marker=$marker)"
    if [ "$4" = "1" ]; then [ "$h1" -ge 1 ] || ok="NO(h1=$h1)"; [ "$shell" -eq 0 ] || ok="NO(shell)"; fi
    [ "$ok" = "yes" ] || fail=1
    printf "  %-44s %s  %s\n" "$1" "$st" "$ok"
    sleep 1
  }
  echo "→ on-demand 404s must be REWRITTEN (404 + marker + <h1> + no shell)"
  chk "EN foods 404"            "/foods/zz-not-a-food-404"          404 1
  chk "AR foods 404"           "/ar/foods/zz-not-a-food-404"       404 1
  chk "EN blog 404"            "/blog/zz-not-a-post-404"           404 1
  chk "AR recipes 404"         "/ar/recipes/zz-not-a-recipe-404"   404 1
  chk "EN coaches 404"         "/coaches/zz-not-a-coach-404"       404 1
  chk "EN affiliate-store 404" "/affiliate-store/zz-not-a-cat-404" 404 1
  echo "→ static-family 404s must be UNTOUCHED (404, no marker, <h1> present)"
  chk "static exercises 404"   "/exercises/zz-not-an-exercise-404" 404 0
  chk "unmatched route 404"    "/zz-unmatched-route-404"           404 0
  echo "→ VALID pages must be UNTOUCHED (200, no marker)"
  chk "VALID /recipes"         "/recipes"                          200 0
  chk "VALID /ar/recipes"      "/ar/recipes"                       200 0
  chk "VALID /ar/blog article" "/ar/blog/safe-resistance-training-after-50" 200 0
  chk "VALID /foods hub"       "/foods"                            200 0
  echo "→ no redirect loops on routed families (0 redirects expected)"
  for p in /blog /recipes /foods /coaches /affiliate-store /ar/blog /ar/recipes /ar/foods; do
    local n
    n="$(curl -sS -o /dev/null -w '%{num_redirects}' --max-time 25 "https://alkemos.com$p")"
    printf "  %-44s redirects=%s\n" "$p" "$n"; [ "$n" = "0" ] || fail=1; sleep 1
  done
  [ "$fail" = "0" ] && echo "✓ verify: all checks passed" || { echo "✗ verify: FAILURES above"; exit 1; }
}

cmd_rollback() {
  echo "→ removing every route that points at '$NAME' (the zone reverts to origin-only instantly)"
  local existing
  existing="$(cf GET "/zones/$ZID/workers/routes" | jq -c '.result')"
  while IFS=$'\t' read -r id p; do
    [ -n "$id" ] || continue
    cf DELETE "/zones/$ZID/workers/routes/$id" >/dev/null
    echo "  - route $p"
  done < <(jq -r --arg s "$NAME" '.[] | select(.script==$s) | "\(.id)\t\(.pattern)"' <<<"$existing")
  echo "→ deleting the script"
  cf DELETE "/accounts/$ACC/workers/scripts/$NAME" >/dev/null && echo "  ✓ script deleted"
  echo "✓ rollback complete — production answers with the origin's own 404 again"
}

case "${1:-}" in
  deploy)   cmd_deploy ;;
  status)   cmd_status ;;
  verify)   cmd_verify ;;
  rollback) cmd_rollback ;;
  *) echo "usage: $0 {deploy|status|verify|rollback}" >&2; exit 2 ;;
esac
