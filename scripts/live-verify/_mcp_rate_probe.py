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
# Deterministic pacing: sleep 0.05s + RTT (measured 0.27-0.8s) => cycle
# 0.32-0.85s => 61 requests in 20-52s: always inside the first-request-
# aligned 60s window, and the request rate (1.2-3.1/s) stays under the
# Cloudflare /api/* edge rule (50/10s = 5/s) so only the app-level 60/min
# cap is exercised. Slower pacings (0.33s) measured able to straddle the
# window edge on a far colo and miss the 429 — see the closure report.
# The probe prints its span + per-request latency as evidence.
PACE = 0.05


def main():
    conn = http.client.HTTPSConnection(HOST, 443, timeout=20)
    results = []
    durs = []
    t0 = time.time()
    try:
        for i in range(1, N + 1):
            ts = time.time()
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
            durs.append(time.time() - ts)
            results.append((i, r.status, r.getheader("Retry-After"), len(payload)))
            if i < N:
                time.sleep(PACE)
    finally:
        conn.close()
    span = time.time() - t0
    print(
        f"probe span={span:.1f}s avg-req={sum(durs)/len(durs):.3f}s "
        f"min={min(durs):.3f} max={max(durs):.3f} (single stable identity)"
    )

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
