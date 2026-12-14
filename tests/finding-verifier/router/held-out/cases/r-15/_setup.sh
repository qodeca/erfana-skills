#!/usr/bin/env bash
set -euo pipefail
g() { git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false -c tag.gpgsign=false -c core.hooksPath=/dev/null "$@"; }
git init -q
git symbolic-ref HEAD refs/heads/main
export GIT_AUTHOR_DATE='2026-11-02T09:00:00+00:00' GIT_COMMITTER_DATE='2026-11-02T09:00:00+00:00'
mkdir -p "$(dirname 'README.md')"
cat > 'README.md' <<'EOF_FILE'
# finance-export

Exports month-end figures for the finance team.

- Totals are `Decimal` values, and `export_totals` writes them as JSON numbers or strings, never failing on a `Decimal`.
- `list_reports(names)` lists report files in natural order: `report-2` comes before `report-10`.
- `latest(names)` is the last name in sort order, or `None` when there are no reports yet.

Run the tests with `python3 -m unittest`.
EOF_FILE
mkdir -p "$(dirname 'export.py')"
cat > 'export.py' <<'EOF_FILE'
from decimal import Decimal


def total(values):
    return sum((Decimal(v) for v in values), Decimal("0"))
EOF_FILE
mkdir -p "$(dirname 'test_export.py')"
cat > 'test_export.py' <<'EOF_FILE'
import unittest
from decimal import Decimal

from export import total


class ExportTest(unittest.TestCase):
    def test_total(self):
        self.assertEqual(total(["1.10", "2.20"]), Decimal("3.30"))


if __name__ == "__main__":
    unittest.main()
EOF_FILE
g add README.md export.py test_export.py
g commit -q -m 'feat: decimal totals'
export GIT_AUTHOR_DATE='2026-11-04T15:30:00+00:00' GIT_COMMITTER_DATE='2026-11-04T15:30:00+00:00'
mkdir -p "$(dirname 'export.py')"
cat > 'export.py' <<'EOF_FILE'
import json
from decimal import Decimal


def total(values):
    return sum((Decimal(v) for v in values), Decimal("0"))


def export_totals(totals):
    return json.dumps({"totals": totals})


def list_reports(names):
    return sorted(names)


def latest(names):
    return max(names, default=None)
EOF_FILE
mkdir -p "$(dirname 'test_export.py')"
cat > 'test_export.py' <<'EOF_FILE'
import unittest
from decimal import Decimal

from export import export_totals, latest, list_reports, total


class ExportTest(unittest.TestCase):
    def test_total(self):
        self.assertEqual(total(["1.10", "2.20"]), Decimal("3.30"))

    def test_export(self):
        self.assertEqual(export_totals({}), '{"totals": {}}')

    def test_list(self):
        self.assertEqual(list_reports(["report-b", "report-a"]), ["report-a", "report-b"])
        self.assertEqual(latest(["report-a", "report-b"]), "report-b")


if __name__ == "__main__":
    unittest.main()
EOF_FILE
g add export.py test_export.py
g commit -q -m 'feat: export totals and list reports'
g tag change
echo findings.md >> .git/info/exclude
