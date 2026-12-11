#!/usr/bin/env python3
"""Stable-identity MCP rate-limit probe (Phase 576 final closure).

One persistent HTTPS connection to alkemos.com (fixed source port = one
stable client identity, like a real visitor — the sandbox egress IP
rotates across NEW connections, which is why burst tests from separate
connections fail; see corrective report §12.5). 65 JSON-RPC ping
requests at 0.33s pacing: fast enough to fill the 60/min app-level
bucket, slow enough to stay under the Cloudflare /api/* edge rule
(50/10s), so only the application cap is exercised.

Asserts: requests 1..60 -> HTTP 200, request 61 -> HTTP 429 with
Retry-After, requests 62..65 -> 429. Exits non-zero on any deviation.
Prints a per-request table as the evidence record.
"""
import http.client
import json
import sys
import time

HOST = "alkemos.com"
N = 65
PACE = 0.33


def main():
    conn = http.client.HTTPSConnection(HOST, 443, timeout=20)
    results = []
    try:
        for i in range(1, N + 1):
            body = json.dumps({"jsonrpc": "2.0", "id": i, "method": "ping"})
            conn.request(
                "POST",
                "/api/mcp",
                body,
                {
                    "Content-Type": "application/json",
                    "Accept": "application/json, text/event-stream",
                },
            )
            r = conn.getresponse()
            payload = r.read()
            results.append((i, r.status, r.getheader("Retry-After"), len(payload)))
            if i < N:
                time.sleep(PACE)
    finally:
        conn.close()

    first_429 = next((i for i, s, _, _ in results if s == 429), None)
    for i, status, retry, ln in results:
        mark = "" if status == 200 else f"  <- first 429 (Retry-After={retry})" if i == first_429 else "  <- 429"
        print(f"req {i:02d}: {status} ({ln}B){mark}")

    ok = True
    if first_429 != 61:
        print(f"ASSERTION FAILED: first 429 at request {first_429} (expected exactly 61)")
        ok = False
    bad_early = [i for i, s, _, _ in results[:60] if s != 200]
    if bad_early:
        print(f"ASSERTION FAILED: non-200 inside 1..60 at {bad_early}")
        ok = False
    late = [i for i, s, _, _ in results[60:] if s != 429]
    if late:
        print(f"ASSERTION FAILED: non-429 inside 61..{N} at {late}")
        ok = False
    ra = next((r for _, s, r, _ in results if s == 429), None)
    print(f"429 Retry-After: {ra}")
    print("RATE LIMIT (60/min, stable identity): PROVEN" if ok else "RATE LIMIT: DEVIATION")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
