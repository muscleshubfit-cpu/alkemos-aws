#!/usr/bin/env python3
"""Apply the migration chain to the LOCAL Supabase test stack (docker).

Used by db-migrate.yml's validate job (owner order 2026-10-27: «اختبر آلية
الترحيل التلقائي على قاعدة اختبار مناسبة»). The local stack
(`supabase start`) is a REAL throwaway Supabase environment — auth schema,
platform roles, extensions — so executing the files here is an honest
rehearsal of what production will run.

FRESH-STACK PROFILES PRECONDITION (F2-أ frame 543, 2026-11-29):
  The `profiles` table PREDATES the repo (production created it in the
  pre-repo dashboard era; 0001_init.sql mirrors it with `create table
  if not exists` — but 0001's own PREAMBLE queries profiles (the
  is_coach() SECURITY DEFINER function) BEFORE that create, so under
  ON_ERROR_STOP + --single-transaction a fresh stack rolls the whole
  file back and profiles never exists. Every migration whose FK or
  policy depends on profiles (and, transitively, on the 0030/0072
  coach functions) then fails the NEW-file gate for a reason that is
  pure test-fidelity gap, not SQL error — first exposed by 0135
  (food_logs). The precondition below materializes 0001's OWN DDL
  (enum do-block + table + RLS enable, verbatim) ONCE before the
  families run, so the fresh stack is faithful to what production
  actually has. Later migrations add the columns 0001 doesn't know
  about (0067 coach_kind · 0099 invite_adopted_at · …) exactly as in
  production.

ATTRIBUTION LAW:
  Files listed in $CHANGED_FILES (added/modified by this PR/push) are
  HARD-GATED — any failure is RED.
  Pre-existing files are the historical baseline: failures there are
  reported as ::warning:: with the failing file + error (documented
  baseline drift — the history is what it is; the law covers NEW
  migrations, and the production ledger remains the sole apply authority).

Exit codes: 0 = all new files applied · 1 = a new-file failure.
"""

from __future__ import annotations

import os
import re
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
MIGRATIONS_DIR = os.path.join(REPO_ROOT, "supabase", "migrations")
CONFIG_TOML = os.path.join(REPO_ROOT, "supabase", "config.toml")
APPLICABLE_RE = re.compile(r"^(\d{14}|\d{4})_.+\.sql$")


def container_name() -> str:
    pid = "musclehubeg"
    try:
        for line in open(CONFIG_TOML, encoding="utf-8"):
            m = re.match(r'\s*project_id\s*=\s*"([^"]+)"', line)
            if m:
                pid = m.group(1)
                break
    except FileNotFoundError:
        pass
    return f"supabase_db_{pid}"


def psql_in_container(container: str, path: str,
                      single_txn: bool = True) -> tuple[int, str]:
    cmd = ["docker", "exec", "-i", container, "psql", "-U", "postgres",
           "-d", "postgres", "-v", "ON_ERROR_STOP=1"]
    if single_txn:
        cmd.append("--single-transaction")
    with open(path, "rb") as fh:
        p = subprocess.run(cmd, stdin=fh, capture_output=True, text=True)
    return p.returncode, (p.stdout + p.stderr)[-600:]


def manual_family() -> list[str]:
    """The documented manual-era bootstrap files (INDEX.md §1/§2: the
    RUN_ON_SUPABASE_* family — the files production was ACTUALLY built
    from before the auto family took over). Best-effort bootstrap order:
    numeric prefix where present, else filename order. VERIFY_* read-only
    owner scripts are excluded."""
    out = []
    for name in os.listdir(MIGRATIONS_DIR):
        if name.startswith("RUN_ON_SUPABASE_ORIGINAL_"):
            out.append(("0", name))  # originals first (0006-0023 era)
        elif name.startswith("RUN_ON_SUPABASE_"):
            out.append(("1", name))
    def key(item):
        m = re.search(r"_(\d{3,4}[A-Z]?)_", item[1])
        return (item[0], m.group(1).zfill(6) if m else "999999", item[1])
    return [n for _c, n in sorted(out, key=key)]


# The fresh-stack precondition — 0001_init.sql's OWN profiles DDL,
# verbatim (enum do-block + table + RLS enable). See the module
# docstring: 0001's preamble queries profiles before its own create,
# so a fresh stack never gets the table without this materialization.
FRESH_STACK_PRECONDITION = r"""
do $$ begin
  create type user_role as enum ('client', 'coach');
exception when duplicate_object then null; end $$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  phone text,
  role user_role not null default 'client',
  avatar_url text,
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
"""


def apply_precondition(container: str) -> bool:
    """Materialize the pre-repo `profiles` table on a fresh stack (0001's
    own DDL). Returns True when it ran (fresh stack), False when the
    table already exists (re-run). A failure here is FATAL: without
    profiles nothing downstream can be validated honestly."""
    probe = subprocess.run(
        ["docker", "exec", container, "psql", "-U", "postgres", "-d",
         "postgres", "-tAc", "select to_regclass('public.profiles')"],
        capture_output=True, text=True)
    if probe.returncode == 0 and probe.stdout.strip():
        print("fresh-stack precondition: profiles already present — skipped")
        return False
    p = subprocess.run(
        ["docker", "exec", "-i", container, "psql", "-U", "postgres",
         "-d", "postgres", "-v", "ON_ERROR_STOP=1", "--single-transaction"],
        input=FRESH_STACK_PRECONDITION, capture_output=True, text=True)
    if p.returncode != 0:
        print(f"::error::fresh-stack precondition FAILED (profiles DDL):\n"
              f"{(p.stdout + p.stderr)[-500:]}")
        raise SystemExit(1)
    print("fresh-stack precondition: profiles materialized (0001's own "
          "DDL — the pre-repo table production has always had)")
    return True


def main() -> int:
    container = container_name()
    probe = subprocess.run(["docker", "inspect", container],
                           capture_output=True)
    if probe.returncode != 0:
        print(f"::error::local stack DB container {container} not found — "
              f"did `supabase start` succeed?")
        return 1

    changed = {os.path.basename(line.strip())
               for line in os.environ.get("CHANGED_FILES", "").splitlines()
               if line.strip()}
    files = sorted(n for n in os.listdir(MIGRATIONS_DIR)
                   if APPLICABLE_RE.match(n))

    print(f"test-stack bootstrap: the documented manual family first "
          f"(best-effort — the auto family alone cannot bootstrap a fresh "
          f"database; production was built from the manual era: "
          f"docs/DB-MIGRATION-PIPELINE-2026-10-27.md §4)")
    apply_precondition(container)
    for name in manual_family():
        path = os.path.join(MIGRATIONS_DIR, name)
        rc, out = psql_in_container(container, path)
        if rc == 0:
            print(f"  ok        {name}")
        else:
            print(f"  warn      {name} (manual-era file — best-effort "
                  f"bootstrap, non-gated):\n    {out[:200]}")

    print(f"test-stack apply: {len(files)} applicable files "
          f"({len(changed)} attributed to this change)")

    baseline_failures = 0
    for name in files:
        path = os.path.join(MIGRATIONS_DIR, name)
        rc, out = psql_in_container(container, path)
        if rc == 0:
            print(f"  ok        {name}")
            continue
        if name in changed:
            print(f"::error::NEW migration FAILED on the test stack: "
                  f"{name}\n{out}")
            return 1
        baseline_failures += 1
        print(f"::warning::baseline (pre-existing) migration failed — "
              f"historical drift, not gated: {name}\n  {out[:300]}")

    if baseline_failures:
        print(f"\n{baseline_failures} pre-existing baseline failure(s) — "
              f"documented above as warnings; production apply stays "
              f"ledger-driven (scripts/db/apply_migrations.py)")
    print(f"test-stack apply: NEW files all green "
          f"({len(changed) - 0} attributed)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
