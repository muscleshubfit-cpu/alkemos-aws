#!/usr/bin/env python3
"""SITE-REVIEW M2-1 dispatch-window evidence probe (2026-12-19 — reusable).

Read-only PostgREST census for the M2-1 verification criterion
(docs/archive/SITE-REVIEW-IMPLEMENTATION-PLAN-2026-12-15.md row M2-1:
«first 00:20 UTC dispatch measured at the pick-topic/content steps —
zero 429 or announced/managed 429»). The criterion's primary evidence
channel is the SERVER RUN LOG (PM2) which only the owner can read; this
probe is the repo-side observational complement over the same tables and
the same read-only channel as scripts/blog-queue-weekly-roi.mjs
(blog_generation_queue + ai_jobs — plain GETs, zero write verbs).

What it measures:
  1. latest queue rows (created_at = P0/pick-topic insert time, status,
     language, resume_count, error class) — the nightly dispatch pattern;
  2. queue rows created inside a given hour-window per day (default:
     00:00-01:00Z and 23:00-24:00Z for the last 4 days) — distinguishes
     the old 23:40 cron pattern from the new 00:20 one;
  3. a 429 census over the latest ai_jobs rows (the rate-limit class
     M2-1 exists to avoid).

Honest-exit discipline (the gemini-weekly precedent): missing env vars
fail with a clear message; a failed read fails with the PostgREST error
and prints nothing partial. Never prints credentials. Respects the
AGENTS.md §10 audit budget: a handful of sequential GETs, no cache
busting.

Usage:
  SUPABASE_URL=https://<ref>.supabase.co SUPABASE_KEY=<secret-key> \
      python3 scripts/qa/blog_dispatch_m21_probe.py [--days 4] [--limit 12]
"""
import argparse
import json
import os
import sys
import urllib.error
import urllib.request

QUEUE_COLS = "id,created_at,status,language,resume_count,error_message"


def rest(url, key, path):
    req = urllib.request.Request(
        f"{url}/rest/v1/{path}",
        headers={"apikey": key, "Authorization": f"Bearer {key}"},
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return json.loads(r.read().decode())
    except urllib.error.HTTPError as e:
        sys.exit(f"probe: PostgREST read failed ({e.code}) on {path.split('?')[0]}: "
                 f"{e.read().decode()[:200]}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--days", type=int, default=4, help="per-day window scan depth")
    ap.add_argument("--limit", type=int, default=12, help="latest-rows listing size")
    args = ap.parse_args()

    url = os.environ.get("SUPABASE_URL", "")
    key = os.environ.get("SUPABASE_KEY", "")
    if not url or not key:
        sys.exit("probe: SUPABASE_URL / SUPABASE_KEY env vars required "
                 "(the weekly-roi channel's own inputs) — nothing read.")

    rows = rest(url, key, f"blog_generation_queue?select={QUEUE_COLS}"
                          f"&order=created_at.desc&limit={args.limit}")
    print(f"== blog_generation_queue (latest {len(rows)}) ==")
    for r in rows:
        err = (r.get("error_message") or "").split("\n")[0][:70]
        print(f"{r.get('created_at')} | {str(r.get('status')):12} | "
              f"{str(r.get('language')):3} | resume={r.get('resume_count')} | {err}")

    # per-day hour windows: the old cron fires 23:40Z (rows ~23:4x), the
    # M2-1 line fires 00:20Z (rows expected shortly after 00:20).
    import datetime as dt
    today = dt.datetime.now(dt.timezone.utc).date()
    for back in range(args.days - 1, -1, -1):
        day = today - dt.timedelta(days=back)
        for lo, hi, label in (("00:00", "01:00", "00:00-01:00Z (new-cron window)"),
                              ("23:00", "24:00", "23:00-24:00Z (old-cron window)")):
            w = rest(url, key, f"blog_generation_queue?select=created_at,status,language"
                               f"&created_at=gte.{day}T{lo}:00Z"
                               f"&created_at=lt.{day}T{hi}:00Z&order=created_at.asc&limit=50")
            times = ", ".join(f"{r['created_at'][11:19]}({r['status'][:4]})" for r in w) or "—"
            print(f"{day} {label}: {len(w)} rows {times if w else ''}")

    jobs = rest(url, key, "ai_jobs?select=created_at,status,job_type,error_message"
                          "&order=created_at.desc&limit=500")
    n429 = [j for j in jobs if j.get("error_message") and "429" in str(j.get("error_message"))]
    print(f"\n== ai_jobs census: {len(jobs)} latest rows · 429-bearing errors: {len(n429)} ==")
    for j in n429[:10]:
        print(f"{j.get('created_at')} | {j.get('status')} | {str(j.get('error_message'))[:100]}")


if __name__ == "__main__":
    main()
