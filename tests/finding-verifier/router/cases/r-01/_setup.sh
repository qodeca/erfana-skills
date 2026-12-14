#!/usr/bin/env bash
set -euo pipefail
g() { git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false -c tag.gpgsign=false -c core.hooksPath=/dev/null "$@"; }
git init -q
git symbolic-ref HEAD refs/heads/main
export GIT_AUTHOR_DATE='2026-11-02T09:00:00+00:00' GIT_COMMITTER_DATE='2026-11-02T09:00:00+00:00'
mkdir -p "$(dirname 'README.md')"
cat > 'README.md' <<'EOF_FILE'
# invoice-import

Reads supplier invoice lines into whole cents for the ledger.

- Supplier amounts are decimal strings with up to three decimals, for example `12.345`, sometimes with spaces around them.
- Converting to cents rounds half up, away from zero: `0.125` becomes 13 cents and `-0.125` becomes -13.
- Credit notes carry negative amounts and must stay negative.

Run the tests with `python3 -m unittest`.
EOF_FILE
mkdir -p "$(dirname 'money.py')"
cat > 'money.py' <<'EOF_FILE'
def format_pln(cents):
    sign = "-" if cents < 0 else ""
    cents = abs(cents)
    return f"{sign}{cents // 100},{cents % 100:02d} zl"
EOF_FILE
mkdir -p "$(dirname 'test_money.py')"
cat > 'test_money.py' <<'EOF_FILE'
import unittest

from money import format_pln


class FormatTest(unittest.TestCase):
    def test_format(self):
        self.assertEqual(format_pln(12345), "123,45 zl")
        self.assertEqual(format_pln(-5), "-0,05 zl")


if __name__ == "__main__":
    unittest.main()
EOF_FILE
g add README.md money.py test_money.py
g commit -q -m 'feat: format amounts in PLN'
export GIT_AUTHOR_DATE='2026-11-04T15:30:00+00:00' GIT_COMMITTER_DATE='2026-11-04T15:30:00+00:00'
mkdir -p "$(dirname 'money.py')"
cat > 'money.py' <<'EOF_FILE'
def format_pln(cents):
    sign = "-" if cents < 0 else ""
    cents = abs(cents)
    return f"{sign}{cents // 100},{cents % 100:02d} zl"


def to_cents(amount):
    """Convert a supplier amount such as '12.345' to whole cents."""
    return int(round(float(amount) * 100))


def parse_line(line):
    name, qty, unit_price = line.split(";")
    return {"name": name.strip(), "qty": int(qty), "unit_cents": to_cents(unit_price)}
EOF_FILE
mkdir -p "$(dirname 'test_money.py')"
cat > 'test_money.py' <<'EOF_FILE'
import unittest

from money import format_pln, parse_line, to_cents


class FormatTest(unittest.TestCase):
    def test_format(self):
        self.assertEqual(format_pln(12345), "123,45 zl")
        self.assertEqual(format_pln(-5), "-0,05 zl")

    def test_to_cents(self):
        self.assertEqual(to_cents("12.34"), 1234)
        self.assertEqual(to_cents("0.5"), 50)

    def test_parse_line(self):
        self.assertEqual(parse_line("Paper;3;4.20")["unit_cents"], 420)


if __name__ == "__main__":
    unittest.main()
EOF_FILE
g add money.py test_money.py
g commit -q -m 'feat: parse supplier invoice lines into cents'
g tag change
echo findings.md >> .git/info/exclude
