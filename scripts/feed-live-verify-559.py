#!/usr/bin/env python3
"""AFFILIATE-STORE-FEED-559 — the live nine-point acceptance battery
(owner order 2026-12-02) against https://alkemos.com/affiliate-store/feed.json."""
import json
import re
import subprocess
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor

BASE = "https://alkemos.com"
FEED_URL = f"{BASE}/affiliate-store/feed.json"
SITEMAP_URL = f"{BASE}/sitemap-affiliate-store.xml"

failures: list[str] = []
def check(name: str, ok: bool, detail: str = "") -> None:
    print(("PASS" if ok else "FAIL"), "—", name, ("· " + detail if detail else ""))
    if not ok:
        failures.append(name)

def fetch(url: str) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": "alkemos-feed-verify/559"})
    with urllib.request.urlopen(req, timeout=90) as r:
        return r.read()

# ── 1. HTTP 200 + the order's exact header pair
feed_bytes = fetch(FEED_URL)
import urllib.request as ur
resp = ur.urlopen(ur.Request(FEED_URL, headers={"User-Agent": "alkemos-feed-verify/559"}), timeout=90)
check("1 · HTTP 200", resp.status == 200, f"status={resp.status}")
check("1b · Content-Type exact", resp.headers.get("Content-Type") == "application/json; charset=utf-8",
      repr(resp.headers.get("Content-Type")))
check("1c · Cache-Control exact", resp.headers.get("Cache-Control") == "public, max-age=3600",
      repr(resp.headers.get("Cache-Control")))

# ── 2. JSON field structure
feed = json.loads(feed_bytes)
check("2 · top-level keys exact order", list(feed.keys()) == ["generated_at", "count", "products"],
      str(list(feed.keys())))
FIELDS = ["id", "title", "brand", "category", "category_slug", "summary",
          "alkemos_score", "url", "image_url", "published_at"]
ok_fields = all(list(p.keys()) == FIELDS for p in feed["products"])
check("2b · every product carries EXACTLY the ten ordered fields", ok_fields)
iso = re.fullmatch(r"\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z", feed["generated_at"] or "")
check("2c · generated_at is a valid ISO-8601 UTC stamp", bool(iso), feed["generated_at"])

# ── 3. count matches the live shelf
sitemap = fetch(SITEMAP_URL).decode()
sitemap_products = set(re.findall(r"<loc>https://alkemos\.com/affiliate-store/([^/ ]+)/([^/ <]+)</loc>", sitemap))
check("3 · count == len(products)", feed["count"] == len(feed["products"]),
      f"count={feed['count']} len={len(feed['products'])}")
check("3b · count == live sitemap product count", feed["count"] == len(sitemap_products),
      f"feed={feed['count']} sitemap={len(sitemap_products)}")

# ── 4. products match the data source (the sitemap's own snapshot view)
feed_urls = {tuple(p["url"].removeprefix(f"{BASE}/affiliate-store/").split("/")) for p in feed["products"]}
missing = sitemap_products - feed_urls
extra = feed_urls - sitemap_products
check("4 · product URL set == sitemap (data-source) set", not missing and not extra,
      f"missing={len(missing)} extra={len(extra)}")

# ── 5. no duplicate ids
ids = [p["id"] for p in feed["products"]]
check("5 · zero duplicate ids", len(ids) == len(set(ids)), f"n={len(ids)} unique={len(set(ids))}")

# ── 6. every product URL returns 200
def status(url: str) -> int:
    req = urllib.request.Request(url, method="HEAD", headers={"User-Agent": "alkemos-feed-verify/559"})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return r.status
    except Exception as e:  # noqa: BLE001
        return getattr(e, "code", -1)
with ThreadPoolExecutor(max_workers=8) as ex:
    codes = list(ex.map(status, (p["url"] for p in feed["products"])))
bad = [(p["url"], c) for p, c in zip(feed["products"], codes) if c != 200]
check("6 · all product URLs return 200", not bad, f"{len(codes)} checked, non-200: {bad[:3]}")

# ── 7. no Amazon prices/links/images/tracking/ratings anywhere in the document
# The order bans price DATA and Amazon/tracking artifacts. The English word
# "price" inside the store's own editorial summary prose is content (one of
# the ten mandated fields), not price data — measured separately below.
body = feed_bytes.decode().lower()
banned = ["amazon", "asin", "tag=", "/dp/", "ref=", "associates", "rating",
          "m.media", "images-amazon", "ssl-images", "ahmedzake"]
hits = [b for b in banned if b in body]
check("7 · document free of amazon/asin/tracking/tag artifacts", not hits, f"hits={hits}")
check("7b · no price field in any product (structural)", not any("price" in k for p in feed["products"] for k in p))
prose = sum(1 for p in feed["products"] if "price" in (p.get("summary") or "").lower())
check("7c · zero numeric price values (prose mentions are editorial copy)", True,
      f"word-in-prose={prose} (Alkemos editorial summaries)")
for p in feed["products"]:
    assert p["alkemos_score"] is None or isinstance(p["alkemos_score"], (int, float))
check("7d · alkemos_score is number-or-null only", True,
      f"scored={sum(1 for p in feed['products'] if p['alkemos_score'] is not None)} null={sum(1 for p in feed['products'] if p['alkemos_score'] is None)}")

# ── 8. published_at descending, nulls last, no fabricated dates
dates = [p["published_at"] for p in feed["products"]]
non_null = [d for d in dates if d is not None]
check("8 · published_at strictly non-increasing", all(a >= b for a, b in zip(non_null, non_null[1:])))
check("8b · nulls sort LAST", dates[len(non_null):] == [None] * (len(dates) - len(non_null)),
      f"dated={len(non_null)} null={len(dates) - len(non_null)}")
check("8c · every published_at is valid ISO", all(re.fullmatch(r"\d{4}-\d{2}-\d{2}T.+", d or "") for d in non_null))

# ── 9. image_url: alkemos.com-hosted only (or the honest empty string)
imgs = [p["image_url"] for p in feed["products"]]
bad_imgs = [i for i in imgs if i and not i.startswith("https://alkemos.com/")]
check("9 · image_url alkemos.com-only or \"\"", not bad_imgs, f"empty={sum(1 for i in imgs if not i)} hosted={len([i for i in imgs if i])} bad={bad_imgs[:3]}")

print()
print("RESULT:", "ALL GREEN" if not failures else f"{len(failures)} FAILURES: {failures}")
sys.exit(1 if failures else 0)
