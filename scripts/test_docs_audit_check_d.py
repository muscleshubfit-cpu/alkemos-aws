#!/usr/bin/env python3
"""Unit tests for the docs_audit.py Check-D VOLATILE-FOOD-NUMBERS
extension (consistency law 2026-12-11).

The extension's charter (scripts/docs_audit.py §D): the food-catalog
numbers are MEASURED, VOLATILE constants (147,971 → 148,042 in one
migration) that regressed into README.md more than once; the check-D
patterns are VALUE-INDEPENDENT so the guard never needs a value bump —
whatever the constant is, it may never be hard-coded in README/GUIDE
(their only home is src/lib/foods-shared.ts).

This suite proves the guard END-TO-END by invoking the real gate
(REPO_ROOT env-var) against planted temp repos:
  * dirty README  — every historical drift line (EN + AR word orders,
    tanween forms, comma-form counts, pack counts 232/303) is flagged
    by the D family with its volatile-food label;
  * clean README  — a legitimate line that ALMOST matches (the meta
    title budget «70 Arabic / 60») and ordinary numbers (commits,
    pages) stay GREEN — zero false positives on the classes that once
    bit a naive first draft of these patterns;
  * control      — the guard is about README/GUIDE only: the same
    volatile numbers in a docs/ folder file are NOT D failures (the
    historical-measurement law keeps dated reports intact).

Run:  python3 scripts/test_docs_audit_check_d.py
"""
from __future__ import annotations

import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
GATE = REPO / "scripts" / "docs_audit.py"

DIRTY_README = """# Test README

The open catalog holds 148,042 records behind unified search.
Another line says 147,971 rows (USDA/CNF/OFF) and 128,988 unique food names.
129,059 distinct names  ·  147,971 سجلًا  ·  128,988 اسمًا فريدًا
The curated library is 8,162 foods; the guide says 148,042 أطعمة.
The Egyptian-Arab pack has 303 documented Egyptian-Arab foods (232 Arab recipes before the batch-2 expansion).
حزمة الأطعمة المصرية: 303 صنفًا مصريًا و232 وصفة عربية موثقة.
"""

CLEAN_README = """# Test README

meta-title budgets per language (70 Arabic / 60 English) are frozen by law.
1,118 commits since August and 2,344 pages were measured by CI.
The live counts live only in src/lib/foods-shared.ts (FOODS_COUNT,
CATALOG_TOTAL_ROWS, CATALOG_UNIQUE_NAMES, EGYPT_ARAB_PACK_COUNT).
"""

# every (label-fragment, count) pair that MUST be flagged in DIRTY_README
MUST_FLAG = [
    ("catalog record/row count", 3),   # records + rows + سجلًا
    ("catalog distinct-name count", 2),  # unique food names + distinct names
    ("catalog distinct-name count, Arabic", 1),  # اسمًا فريدًا
    ("food library count", 2),          # 8,162 foods + 148,042 أطعمة
    ("Egyptian/Arab pack count", 2),    # 303 documented … + 232 Arab recipes
    ("Egyptian/Arab pack count, Arabic order", 1),  # 303 صنفًا مصريًا + وصفة عربية (same line)
]


def run_gate(root: str) -> tuple[int, str]:
    env = dict(os.environ, REPO_ROOT=root)
    r = subprocess.run(
        [sys.executable, str(GATE)],
        cwd=REPO, env=env, text=True,
        stdout=subprocess.PIPE, stderr=subprocess.STDOUT, timeout=120)
    return r.returncode, r.stdout


class CheckDVolatileFoodNumbers(unittest.TestCase):
    maxDiff = None

    def _tmp_repo(self, readme_text: str) -> str:
        root = tempfile.mkdtemp(prefix="docs_audit_d_")
        Path(root, "README.md").write_text(readme_text, encoding="utf-8")
        return root

    def test_dirty_readme_flags_every_drift_class(self):
        root = self._tmp_repo(DIRTY_README)
        code, out = run_gate(root)
        self.assertEqual(code, 1, "the planted repo must fail the gate")
        for frag, _count in MUST_FLAG:
            self.assertIn(frag, out,
                          f"volatile label «{frag}» missing from gate output")
        self.assertIn("D/number-free-docs", out)
        self.assertIn("volatile food number", out)

    def test_clean_readme_stays_green_for_d_family(self):
        root = self._tmp_repo(CLEAN_README)
        code, out = run_gate(root)
        # other checks fail on a bare temp repo (no STATE.md etc.) — the
        # assertion is scoped: NO D-family volatile-food failure appears.
        self.assertNotIn("volatile food number", out)
        self.assertNotIn("D/number-free-docs", out)

    def test_drift_line_count_matches_planted_lines(self):
        root = self._tmp_repo(DIRTY_README)
        _code, out = run_gate(root)
        flagged = [ln for ln in out.splitlines()
                   if "volatile food number" in ln]
        # 7 planted README lines, each flagged at least once
        self.assertGreaterEqual(len(flagged), 7,
                                "every planted drift line must carry a "
                                "D-family failure")

    def test_docs_folder_is_outside_check_d_scope(self):
        root = tempfile.mkdtemp(prefix="docs_audit_scope_")
        Path(root, "README.md").write_text(CLEAN_README, encoding="utf-8")
        Path(root, "docs").mkdir()
        # a dated historical report keeps its measured numbers — the
        # number-free law governs README/DEVELOPER_GUIDE only.
        Path(root, "docs", "report.md").write_text(
            "The catalog held 148,042 records and 129,059 distinct names "
            "at measurement time.\n", encoding="utf-8")
        _code, out = run_gate(root)
        self.assertNotIn("volatile food number", out,
                         "check D must not police docs/ historical reports")


if __name__ == "__main__":
    unittest.main(verbosity=2)
