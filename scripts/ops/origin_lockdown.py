#!/usr/bin/env python3
"""Lightsail origin firewall for alkemos.com — Cloudflare-only ingress.

Phase 576 final closure (owner order 2026-12-11 evening Cairo — date corrected
2026-12-12: git stamps are the single reference; governing report:
docs/archive/CLOUDFLARE-AGENT-READINESS-FINAL-CLOSURE-2026-12-12.md).

Target state (one atomic put_instance_public_ports call — the op
REPLACES the whole firewall, so apply and revert are symmetric):
  22/tcp  -> 0.0.0.0/0        (SSH: GitHub Actions deploys + owner access — unchanged by design)
  80/tcp  -> Cloudflare ips-v4 (HTTP->HTTPS redirect via the edge)
  443/tcp -> Cloudflare ips-v4 (all site + API traffic via the edge)

The instance has no IPv6 address (ipv6Cidrs stay empty): edge->origin
is IPv4, so the Cloudflare IPv6 list is irrelevant for ingress.

Subcommands:
  status             print the current port states (read-only)
  apply   --yes      print the RECOVERY payload (current state) first,
                     refuse without --yes, then atomically set the target
  revert  [--from F] restore the state in JSON file F; without --from,
                     the documented pre-lockdown state (22/80/443 all
                     open to 0.0.0.0/0)

Credentials: AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY (or AWS_KEY_ID /
AWS_SECRET) session env only — never stored, never printed. The
Cloudflare range list is fetched live from https://www.cloudflare.com/ips-v4.
"""
import argparse
import json
import os
import sys
import time
import urllib.request

import boto3
from botocore.exceptions import ClientError

REGION = "eu-north-1"
INSTANCE = "alkemos-test"
CF_V4_URL = "https://www.cloudflare.com/ips-v4"
# The documented pre-lockdown state (measured 2026-12-11 evening Cairo, before apply —
# date corrected 2026-12-12 from the git stamps).
PRE_LOCKDOWN = [
    {"fromPort": 22, "toPort": 22, "protocol": "tcp", "cidrs": ["0.0.0.0/0"]},
    {"fromPort": 80, "toPort": 80, "protocol": "tcp", "cidrs": ["0.0.0.0/0"]},
    {"fromPort": 443, "toPort": 443, "protocol": "tcp", "cidrs": ["0.0.0.0/0"]},
]


def client():
    key = os.environ.get("AWS_ACCESS_KEY_ID") or os.environ.get("AWS_KEY_ID")
    sec = os.environ.get("AWS_SECRET_ACCESS_KEY") or os.environ.get("AWS_SECRET")
    if not key or not sec:
        sys.exit("FATAL: set AWS_ACCESS_KEY_ID / AWS_SECRET_ACCESS_KEY (session env)")
    return boto3.client(
        "lightsail", region_name=REGION, aws_access_key_id=key, aws_secret_access_key=sec
    )


def fetch_cf_v4():
    req = urllib.request.Request(
        CF_V4_URL,
        headers={
            # www.cloudflare.com 403s the default python-urllib UA (measured
            # 2026-12-11 evening Cairo; date corrected 2026-12-12); curl works —
            # send a curl-like UA.
            "User-Agent": "curl/8.14.1"
        },
    )
    with urllib.request.urlopen(req, timeout=20) as r:
        ranges = [ln.strip() for ln in r.read().decode().splitlines() if ln.strip()]
    if len(ranges) < 10:
        sys.exit(f"FATAL: Cloudflare list implausible ({len(ranges)} ranges) — aborting")
    return ranges


def get_state(c):
    rows = c.get_instance_port_states(instanceName=INSTANCE)["portStates"]
    return [
        {
            "fromPort": r["fromPort"],
            "toPort": r["toPort"],
            "protocol": r["protocol"],
            "cidrs": sorted(r.get("cidrs") or []),
        }
        for r in rows
        if r.get("state") == "open"
    ]


def put(c, rules, label):
    try:
        c.put_instance_public_ports(instanceName=INSTANCE, portInfos=rules)
    except ClientError as e:
        print(f"PUT FAILED ({label}): {e.response['Error']['Code']} — {e.response['Error'].get('Message', '')}")
        return False
    # the op replaces state; re-read until it matches (usually immediate)
    for _ in range(10):
        time.sleep(2)
        current = get_state(c)
        if normalize(current) == normalize(rules):
            return True
    print(f"WARNING ({label}): state did not converge to the requested rules; current:")
    print(json.dumps(get_state(c), indent=1))
    return False


def normalize(rules):
    return sorted(
        (r["fromPort"], r["toPort"], r["protocol"], tuple(sorted(r["cidrs"])))
        for r in rules
    )


def print_state(label, rules):
    print(f"--- {label} ---")
    for r in sorted(rules, key=lambda x: x["fromPort"]):
        src = ",".join(r["cidrs"])
        print(f"  {r['fromPort']}-{r['toPort']}/{r['protocol']}: {src}")


def main():
    p = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    sub = p.add_subparsers(dest="cmd", required=True)
    pa = sub.add_parser("apply")
    pa.add_argument("--yes", action="store_true", help="actually change state")
    pa.add_argument("--save", help="write the recovery payload to this JSON file")
    pr = sub.add_parser("revert")
    pr.add_argument("--from", dest="frm", help="recovery JSON file (default: pre-lockdown state)")
    sub.add_parser("status")
    args = p.parse_args()
    c = client()

    if args.cmd == "status":
        print_state("current Lightsail firewall (alkemos-test)", get_state(c))
        return

    if args.cmd == "apply":
        current = get_state(c)
        recovery = json.dumps(current, indent=1)
        print("=== RECOVERY PAYLOAD (the state being replaced — keep this) ===")
        print(recovery)
        if args.save:
            with open(args.save, "w") as f:
                f.write(recovery)
            print(f"(also written to {args.save})")
        cf = fetch_cf_v4()
        target = [
            {"fromPort": 22, "toPort": 22, "protocol": "tcp", "cidrs": ["0.0.0.0/0"]},
            {"fromPort": 80, "toPort": 80, "protocol": "tcp", "cidrs": list(cf)},
            {"fromPort": 443, "toPort": 443, "protocol": "tcp", "cidrs": list(cf)},
        ]
        print(f"Cloudflare ips-v4: {len(cf)} ranges (fetched live)")
        print_state("target", target)
        if not args.yes:
            print("DRY — nothing changed (pass --yes to apply; revert = put the recovery payload above)")
            return
        if not put(c, target, "apply"):
            sys.exit(1)
        print_state("state after apply", get_state(c))
        print("APPLIED — origin now accepts 80/443 from Cloudflare ranges only (22 unchanged)")
        return

    if args.cmd == "revert":
        if args.frm:
            with open(args.frm) as f:
                rules = json.load(f)
        else:
            rules = PRE_LOCKDOWN
            print("(no --from: using the documented pre-lockdown state 22/80/443 -> 0.0.0.0/0)")
        print_state("reverting to", rules)
        if not put(c, rules, "revert"):
            sys.exit(1)
        print_state("state after revert", get_state(c))
        print("REVERTED")


if __name__ == "__main__":
    main()
