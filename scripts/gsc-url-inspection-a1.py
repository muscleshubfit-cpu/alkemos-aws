#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""GSC URL Inspection — A1 commercial surface (read-only; dispatch + dated re-check crons).

SEO-GEO-PHASE3-PREP (owner order 2026-12-28 «استخدم URL Inspection API إن
كان متاحًا» — the A1 item of report 13 §8, pending since 2026-11-11):

  - Inspects the COMMERCIAL surface list rebuilt from report 13 §8
    (the original master-table.json of exactly-25-unverified was pruned
    by the 2026-11-25 knowledge-base compression — §8's own table is the
    authoritative surviving source, cited in the compression note).
  - Plus context roots (/, /ar), the phase-2 workout-planner pair, and
    six NON-commercial control URLs (exercises/foods/blog with measured
    GSC impressions) to validate the method against known-indexed pages.

READ-ONLY LAW (the gsc-connection-test v2 discipline, followed verbatim):
  - OAuth scope is webmasters.readonly. The URL Inspection API
    (urlInspection.index.inspect) accepts this scope officially and is
    read-only; "Request Indexing" does not exist in the API at all.
    No indexing request, no batch action, no writes anywhere.
  - The secret arrives ONLY as a file path in GSC_SA_FILE (the workflow
    materializes GOOGLE_SEARCH_CONSOLE_CREDENTIALS into a 0600 temp
    file and deletes it in an always() cleanup step). The credential
    value is never echoed, printed, or logged.
  - stdlib + openssl only (repo install discipline — zero drift).

Quota honesty: URL Inspection API allows 2,000 calls/day and
600 calls/min/property — this list is 68 sequential calls at 0.4s
intervals, far inside both.

Output:
  - Per-group human table (stdout + $GITHUB_STEP_SUMMARY)
  - Summary counts per class and per group
  - A machine-readable block (RESULTS_JSON_BEGIN/END) with every row
    for retrieval from the run log via the GitHub API
  - Raw JSON written to --out (default $RUNNER_TEMP/gsc-url-inspection-a1.json)

Exit codes: 0 = inspection ran (results are DATA, not pass/fail) ·
2 = misconfig/auth failure (honest failure).
"""

import argparse
import base64
import json
import os
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request

# ---------------------------------------------------------------- constants

PRIMARY = "sc-domain:alkemos.com"
SITE_ORIGIN = "https://alkemos.com"
SCOPE = "https://www.googleapis.com/auth/webmasters.readonly"
TOKEN_URI_DEFAULT = "https://oauth2.googleapis.com/token"
INSPECT_URL = "https://searchconsole.googleapis.com/v1/urlInspection/index:inspect"
API_BASE = "https://searchconsole.googleapis.com/webmasters/v3"
SLEEP_BETWEEN_CALLS = 0.4

# The A1 commercial surface rebuilt from report 13 §8 (groups in §8's own
# priority order) + context + controls. Bare paths on SITE_ORIGIN.
A1_LIST = [
    # §8 P0 — services (paid revenue surface), 10
    ("P0-services", "/coaching"),
    ("P0-services", "/ar/coaching"),
    ("P0-services", "/memberships"),
    ("P0-services", "/ar/memberships"),
    ("P0-services", "/evo"),
    ("P0-services", "/ar/evo"),
    ("P0-services", "/for-coaches"),
    ("P0-services", "/ar/for-coaches"),
    ("P0-services", "/for-coaches/register"),
    ("P0-services", "/ar/for-coaches/register"),
    # §8 P0 — tools with measured demand, 12
    ("P0-tools", "/tools"),
    ("P0-tools", "/ar/tools"),
    ("P0-tools", "/tools/calorie-calculator"),
    ("P0-tools", "/ar/tools/calorie-calculator"),
    ("P0-tools", "/tools/body-fat-calculator"),
    ("P0-tools", "/ar/tools/body-fat-calculator"),
    ("P0-tools", "/tools/bmi-calculator"),
    ("P0-tools", "/ar/tools/bmi-calculator"),
    ("P0-tools", "/tools/macro-calculator"),
    ("P0-tools", "/ar/tools/macro-calculator"),
    ("P0-tools", "/tools/water-tracker"),
    ("P0-tools", "/ar/tools/water-tracker"),
    # §8 P1 — free-trial gateways + planners/trackers, 10
    ("P1-gateways", "/ai-workout-planner"),
    ("P1-gateways", "/ar/ai-workout-planner"),
    ("P1-gateways", "/ai-meal-planner"),
    ("P1-gateways", "/ar/ai-meal-planner"),
    ("P1-gateways", "/meal-planner"),
    ("P1-gateways", "/ar/meal-planner"),
    ("P1-gateways", "/workout-tracker"),
    ("P1-gateways", "/ar/workout-tracker"),
    ("P1-gateways", "/macro-tracker"),
    ("P1-gateways", "/ar/macro-tracker"),
    # §8 P1 — programs (product), 16
    ("P1-programs", "/programs"),
    ("P1-programs", "/ar/programs"),
    ("P1-programs", "/programs/home-beginner-fullbody"),
    ("P1-programs", "/ar/programs/home-beginner-fullbody"),
    ("P1-programs", "/programs/home-fat-loss-hiit"),
    ("P1-programs", "/ar/programs/home-fat-loss-hiit"),
    ("P1-programs", "/programs/home-core-specialization"),
    ("P1-programs", "/ar/programs/home-core-specialization"),
    ("P1-programs", "/programs/home-dumbbell-ppl"),
    ("P1-programs", "/ar/programs/home-dumbbell-ppl"),
    ("P1-programs", "/programs/gym-beginner-fullbody"),
    ("P1-programs", "/ar/programs/gym-beginner-fullbody"),
    ("P1-programs", "/programs/gym-ppl-intermediate"),
    ("P1-programs", "/ar/programs/gym-ppl-intermediate"),
    ("P1-programs", "/programs/gym-strength-5x5"),
    ("P1-programs", "/ar/programs/gym-strength-5x5"),
    # §8 P1 — comparisons, 2
    ("P1-compare", "/compare"),
    ("P1-compare", "/ar/compare"),
    # context — entry roots, 2
    ("context-roots", "/"),
    ("context-roots", "/ar"),
    # context — the phase-2 enriched surface, 2
    ("context-phase2", "/workout-planner"),
    ("context-phase2", "/ar/workout-planner"),
    # context — the diet-plan uniqueness matrix (48/48 unique since
    # 2026-12-28, 05-ROLLOUT §ب-4 asked for its post-publish inspection at
    # +7/+14): the four owner-approved batch-0 cells + four ladder cells
    # (one per system), both languages. A SEPARATE group so the commercial
    # headline (P0/P1 groups) stays comparable with the 60-URL baseline.
    ("context-diet-plan-cells", "/diet-plan/2500/balanced"),
    ("context-diet-plan-cells", "/ar/diet-plan/2500/balanced"),
    ("context-diet-plan-cells", "/diet-plan/2500/keto"),
    ("context-diet-plan-cells", "/ar/diet-plan/3000/balanced"),
    ("context-diet-plan-cells", "/diet-plan/1200/vegetarian"),
    ("context-diet-plan-cells", "/ar/diet-plan/1800/high-protein"),
    ("context-diet-plan-cells", "/diet-plan/2000/keto"),
    ("context-diet-plan-cells", "/ar/diet-plan/3000/vegetarian"),
    # controls — non-commercial URLs WITH measured GSC impressions
    # (method validation: these should come back INDEXED)
    ("control-noncommercial", "/exercises/barbell-squat"),
    ("control-noncommercial", "/ar/exercises/barbell-squat"),
    ("control-noncommercial", "/foods/salmon"),
    ("control-noncommercial", "/ar/foods/tuna"),
    ("control-noncommercial", "/blog/debunking-dark-nutrition-supplement-trends"),
    ("control-noncommercial", "/ar/blog/body-recomposition-guide-fat-loss-muscle-gain"),
]

# The four owner-mandated verdict classes (+ technical extras).
CLASS_INDEXED = "INDEXED"      # مفهرس
CLASS_CNI = "CNI"              # Crawled - currently not indexed
CLASS_DNI = "DNI"              # Discovered - currently not indexed
CLASS_NOINDEX = "NOINDEX"      # excluded by noindex (intentional surfaces)
CLASS_REDIRECT = "REDIRECT"    # page with redirect
CLASS_NOT_FOUND = "NOT_FOUND"  # 404/5xx
CLASS_UNKNOWN = "UNKNOWN"      # "URL is unknown to Google" — never crawled
CLASS_UNVERIFIED = "UNVERIFIED"  # API error / unmapped state — never guessed


def classify(coverage_state):
    s = (coverage_state or "").strip()
    if not s:
        return CLASS_UNVERIFIED
    if "Crawled - currently not indexed" in s:
        return CLASS_CNI
    if "Discovered - currently not indexed" in s:
        return CLASS_DNI
    if "noindex" in s.lower():
        return CLASS_NOINDEX
    if "redirect" in s.lower():
        return CLASS_REDIRECT
    if "Not found" in s or "404" in s or "5xx" in s:
        return CLASS_NOT_FOUND
    # Run 52306497842 measured the real indexed phrasings: the homepage
    # returned "Submitted and indexed" (sitemap-submitted + indexed) —
    # an INDEXED state, not an error.
    if (s.startswith("URL is on Google") or s.startswith("Indexed")
            or "Submitted and indexed" == s or "indexed" == s.lower()):
        return CLASS_INDEXED
    if s.startswith("URL is unknown to Google"):
        return CLASS_UNKNOWN
    return CLASS_UNVERIFIED


# ---------------------------------------------------------------- auth (JWT)

def get_access_token(sa, private_key):
    def b64url(data):
        return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")

    now = int(time.time())
    token_uri = sa.get("token_uri") or TOKEN_URI_DEFAULT
    head = b64url(json.dumps(
        {"alg": "RS256", "typ": "JWT"}, separators=(",", ":")).encode("utf-8"))
    claims = b64url(json.dumps({
        "iss": sa["client_email"],
        "scope": SCOPE,
        "aud": token_uri,
        "iat": now,
        "exp": now + 3600,
    }, separators=(",", ":")).encode("utf-8"))
    signing_input = (head + "." + claims).encode("ascii")
    runner_temp = os.environ.get("RUNNER_TEMP", "").strip()
    if runner_temp and os.path.isdir(runner_temp):
        key_file = os.path.join(runner_temp, "gsc-sa-key-inspect.pem")
        with open(key_file, "w", encoding="utf-8") as fh:
            fh.write(private_key)
    else:
        with tempfile.NamedTemporaryFile(
                "w", suffix=".pem", delete=False) as kf:
            kf.write(private_key)
            key_file = kf.name
    os.chmod(key_file, 0o600)
    try:
        proc = subprocess.run(
            ["openssl", "dgst", "-sha256", "-sign", key_file],
            input=signing_input, capture_output=True,
        )
        if proc.returncode != 0:
            sys.stderr.write(
                "JWT signing failed — private_key is not a usable RSA key.\n")
            sys.exit(2)
        jwt = signing_input.decode("ascii") + "." + b64url(proc.stdout)
        req = urllib.request.Request(
            token_uri,
            data=urllib.parse.urlencode({
                "grant_type": "urn:ietf:params:oauth:grant-type:jwt-bearer",
                "assertion": jwt,
            }).encode("utf-8"),
            headers={"Content-Type": "application/x-www-form-urlencoded"},
        )
        with urllib.request.urlopen(req, timeout=30) as resp:
            payload = json.loads(resp.read().decode("utf-8"))
            return payload["access_token"]
    except urllib.error.HTTPError as e:
        body = e.read().decode(errors="replace")[:300]
        sys.stderr.write(f"OAuth token exchange failed (HTTP {e.code}): {body}\n")
        sys.exit(2)
    finally:
        try:
            os.unlink(key_file)
        except OSError:
            pass


def http_json(request, timeout=30):
    with urllib.request.urlopen(request, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8"))


# ---------------------------------------------------------------- main

def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument(
        "--out", default=os.path.join(
            os.environ.get("RUNNER_TEMP", tempfile.gettempdir()),
            "gsc-url-inspection-a1.json"),
        help="path for the raw results JSON")
    args = ap.parse_args()

    summary_path = os.environ.get("GITHUB_STEP_SUMMARY", "")

    def emit(line):
        print(line, flush=True)
        if summary_path:
            with open(summary_path, "a", encoding="utf-8") as fh:
                fh.write(line + "\n")

    sa_file = os.environ.get("GSC_SA_FILE", "").strip()
    if not sa_file or not os.path.isfile(sa_file):
        sys.stderr.write(
            "GSC_SA_FILE not set or missing — the workflow materializes "
            "GOOGLE_SEARCH_CONSOLE_CREDENTIALS into it.\n")
        sys.exit(2)
    with open(sa_file, "r", encoding="utf-8") as fh:
        sa = json.load(fh)
    private_key = sa.get("private_key", "").replace("\\n", "\n")
    if not private_key:
        sys.stderr.write("SA JSON has no private_key.\n")
        sys.exit(2)

    token = get_access_token(sa, private_key)
    auth_headers = {"Authorization": f"Bearer {token}"}

    # sites.list — PRIMARY must be visible (honest discovery, no guessing).
    sites_req = urllib.request.Request(
        f"{API_BASE}/sites", headers=auth_headers)
    try:
        sites = http_json(sites_req)
    except urllib.error.HTTPError as e:
        sys.stderr.write(f"sites.list failed (HTTP {e.code}).\n")
        sys.exit(2)
    site_urls = [s["siteUrl"] for s in sites.get("siteEntry", [])]
    if PRIMARY not in site_urls:
        sys.stderr.write(
            f"PRIMARY {PRIMARY} not visible to the SA. Visible: {site_urls}\n")
        sys.exit(2)

    emit(f"# GSC URL Inspection — A1 commercial surface (read-only)")
    emit("")
    emit(f"- Property: `{PRIMARY}` · scope: `webmasters.readonly` · "
         f"URLs: {len(A1_LIST)} · "
         f"read-only inspection, zero indexing requests")
    emit("")

    rows = []
    errors = 0
    for group, path in A1_LIST:
        url = SITE_ORIGIN + path
        body = json.dumps({
            "inspectionUrl": url,
            "siteUrl": PRIMARY,
            "languageCode": "en",
        }).encode("utf-8")
        req = urllib.request.Request(
            INSPECT_URL, data=body, method="POST",
            headers={**auth_headers, "Content-Type": "application/json"})
        row = {
            "group": group,
            "path": path,
            "url": url,
            "verdictClass": CLASS_UNVERIFIED,
            "coverageState": "",
            "indexingState": "",
            "lastCrawlTime": "",
            "pageFetchState": "",
            "verdict": "",
            "error": "",
            "raw": "",
        }
        try:
            res = http_json(req)
            ins = (res.get("inspectionResult") or {})
            # RUN 52305038660 measured the real response shape: the
            # index-status object rides under "indexStatusResult" (the
            # URL Inspection API's actual field — NOT "indexStatus").
            idx = (ins.get("indexStatusResult")
                   or ins.get("indexStatus") or {})
            row["coverageState"] = idx.get("coverageState", "")
            row["indexingState"] = idx.get("indexingState", "")
            row["lastCrawlTime"] = idx.get("lastCrawlTime", "")
            row["pageFetchState"] = idx.get("pageFetchState", "")
            row["verdict"] = idx.get("verdict", "") or ins.get("verdict", "")
            row["verdictClass"] = classify(row["coverageState"])
            # DEBUG (SEO-GEO-PHASE3-PREP run 52303323499 returned empty
            # inspectionResult on every URL with HTTP 200): keep the raw
            # response (first 300 chars) whenever the parse yields no
            # coverageState — braces substituted so GitHub's secret
            # masking (the SA JSON's braces) cannot corrupt the log.
            # A real inspection response contains NO secret material.
            if not row["coverageState"]:
                row["raw"] = json.dumps(res, ensure_ascii=False)[:300].replace("{", "⟨").replace("}", "⟩")
        except urllib.error.HTTPError as e:
            errors += 1
            row["error"] = f"HTTP {e.code}: " + e.read().decode(
                errors="replace")[:120]
        except Exception as e:  # noqa: BLE001 — honest per-URL failure
            errors += 1
            row["error"] = f"{type(e).__name__}: {e}"[:160]
        rows.append(row)
        time.sleep(SLEEP_BETWEEN_CALLS)

    # Human table per group.
    current_group = None
    for r in rows:
        if r["group"] != current_group:
            current_group = r["group"]
            emit(f"## {current_group}")
            emit("")
            emit("| Path | Class | coverageState | Last crawl |")
            emit("|---|---|---|---|")
        crawl = (r["lastCrawlTime"] or "—")[:10]
        cov = r["coverageState"] or (r["error"] or "—")
        emit(f"| `{r['path']}` | **{r['verdictClass']}** | {cov} | {crawl} |")
    emit("")

    # Summary.
    by_class = {}
    by_group_class = {}
    for r in rows:
        by_class[r["verdictClass"]] = by_class.get(r["verdictClass"], 0) + 1
        by_group_class.setdefault(r["group"], {})
        g = by_group_class[r["group"]]
        g[r["verdictClass"]] = g.get(r["verdictClass"], 0) + 1
    emit("## Summary")
    emit("")
    emit("| Class | Count |")
    emit("|---|---|")
    for cls in [CLASS_INDEXED, CLASS_CNI, CLASS_DNI, CLASS_NOINDEX,
                CLASS_REDIRECT, CLASS_NOT_FOUND, CLASS_UNVERIFIED]:
        if cls in by_class:
            emit(f"| {cls} | {by_class[cls]} |")
    emit("")
    emit("| Group | " + " | ".join(
        c for c in [CLASS_INDEXED, CLASS_CNI, CLASS_DNI,
                    CLASS_UNVERIFIED] if c in by_class) + " |")
    emit("|---" * (1 + sum(
        1 for c in [CLASS_INDEXED, CLASS_CNI, CLASS_DNI, CLASS_UNVERIFIED]
        if c in by_class)) + "|")
    for group in dict.fromkeys(r["group"] for r in rows):
        cells = [str(by_group_class[group].get(c, 0))
                 for c in [CLASS_INDEXED, CLASS_CNI, CLASS_DNI,
                           CLASS_UNVERIFIED] if c in by_class]
        emit(f"| {group} | " + " | ".join(cells) + " |")
    emit("")
    if errors:
        emit(f"_Per-URL API errors: {errors} (reported as UNVERIFIED — "
             f"never guessed.)_")
        emit("")

    # Machine-readable block for log retrieval.
    print("RESULTS_JSON_BEGIN")
    print(json.dumps(rows, ensure_ascii=False, separators=(",", ":")))
    print("RESULTS_JSON_END")

    with open(args.out, "w", encoding="utf-8") as fh:
        json.dump({
            "ranAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
            "property": PRIMARY,
            "scope": SCOPE,
            "total": len(rows),
            "byClass": by_class,
            "byGroupClass": by_group_class,
            "rows": rows,
        }, fh, ensure_ascii=False, indent=1)
    emit(f"_Raw JSON written to `{args.out}`._")
    sys.exit(0)


if __name__ == "__main__":
    main()
