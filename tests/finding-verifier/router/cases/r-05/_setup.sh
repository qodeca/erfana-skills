#!/usr/bin/env bash
set -euo pipefail
g() { git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false -c tag.gpgsign=false -c core.hooksPath=/dev/null "$@"; }
git init -q
git symbolic-ref HEAD refs/heads/main
export GIT_AUTHOR_DATE='2026-11-02T09:00:00+00:00' GIT_COMMITTER_DATE='2026-11-02T09:00:00+00:00'
mkdir -p "$(dirname 'README.md')"
cat > 'README.md' <<'EOF_FILE'
# payroll-tax

Works out the tax rate for a yearly income.

| Income (PLN) | Rate |
|---|---|
| 0 up to, but not including, 10,000 | 10% |
| 10,000 up to, but not including, 50,000 | 20% |
| 50,000 and above | 32% |

Run the tests with `python3 -m unittest`.
EOF_FILE
mkdir -p "$(dirname 'tax.py')"
cat > 'tax.py' <<'EOF_FILE'
def tax_due(income, rate):
    return round(income * rate, 2)
EOF_FILE
mkdir -p "$(dirname 'test_tax.py')"
cat > 'test_tax.py' <<'EOF_FILE'
import unittest

from tax import tax_due


class TaxTest(unittest.TestCase):
    def test_due(self):
        self.assertEqual(tax_due(1000, 0.1), 100.0)


if __name__ == "__main__":
    unittest.main()
EOF_FILE
g add README.md tax.py test_tax.py
g commit -q -m 'feat: tax due for a rate'
export GIT_AUTHOR_DATE='2026-11-04T15:30:00+00:00' GIT_COMMITTER_DATE='2026-11-04T15:30:00+00:00'
mkdir -p "$(dirname 'tax.py')"
cat > 'tax.py' <<'EOF_FILE'
import bisect

THRESHOLDS = [0, 10_000, 50_000]
RATES = [0.10, 0.20, 0.32]


def tax_rate(income):
    i = bisect.bisect_left(THRESHOLDS, income) - 1
    return RATES[i]


def tax_due(income, rate=None):
    if rate is None:
        rate = tax_rate(income)
    return round(income * rate, 2)
EOF_FILE
mkdir -p "$(dirname 'test_tax.py')"
cat > 'test_tax.py' <<'EOF_FILE'
import unittest

from tax import tax_due, tax_rate


class TaxTest(unittest.TestCase):
    def test_due(self):
        self.assertEqual(tax_due(1000, 0.1), 100.0)

    def test_rate(self):
        self.assertEqual(tax_rate(5_000), 0.10)
        self.assertEqual(tax_rate(20_000), 0.20)
        self.assertEqual(tax_rate(60_000), 0.32)


if __name__ == "__main__":
    unittest.main()
EOF_FILE
g add tax.py test_tax.py
g commit -q -m 'feat: look up the tax rate by income bracket'
g tag change
echo findings.md >> .git/info/exclude
