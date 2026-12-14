#!/usr/bin/env bash
set -euo pipefail
g() { git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false -c tag.gpgsign=false -c core.hooksPath=/dev/null "$@"; }
git init -q
git symbolic-ref HEAD refs/heads/main
export GIT_AUTHOR_DATE='2026-11-02T09:00:00+00:00' GIT_COMMITTER_DATE='2026-11-02T09:00:00+00:00'
mkdir -p "$(dirname 'README.md')"
cat > 'README.md' <<'EOF_FILE'
# survey-stats

Statistics for the survey dashboard.

- `chunk(items, size)` splits answers into batches of `size` for the export; the last batch holds what is left.
- `percent(part, whole)` is a share in percent with one decimal. A question nobody answered shows `0.0`.

Run the tests with `python3 -m unittest`.
EOF_FILE
mkdir -p "$(dirname 'stats.py')"
cat > 'stats.py' <<'EOF_FILE'
def mean(values):
    return sum(values) / len(values) if values else 0.0
EOF_FILE
mkdir -p "$(dirname 'test_stats.py')"
cat > 'test_stats.py' <<'EOF_FILE'
import unittest

from stats import mean


class StatsTest(unittest.TestCase):
    def test_mean(self):
        self.assertEqual(mean([]), 0.0)
        self.assertEqual(mean([1, 3]), 2.0)


if __name__ == "__main__":
    unittest.main()
EOF_FILE
g add README.md stats.py test_stats.py
g commit -q -m 'feat: mean of answers'
export GIT_AUTHOR_DATE='2026-11-04T15:30:00+00:00' GIT_COMMITTER_DATE='2026-11-04T15:30:00+00:00'
mkdir -p "$(dirname 'stats.py')"
cat > 'stats.py' <<'EOF_FILE'
def mean(values):
    return sum(values) / len(values) if values else 0.0


def chunk(items, size):
    return [items[i:i + size] for i in range(0, len(items), size)]


def percent(part, whole):
    return round(part / whole * 100, 1)
EOF_FILE
mkdir -p "$(dirname 'test_stats.py')"
cat > 'test_stats.py' <<'EOF_FILE'
import unittest

from stats import chunk, mean, percent


class StatsTest(unittest.TestCase):
    def test_mean(self):
        self.assertEqual(mean([]), 0.0)
        self.assertEqual(mean([1, 3]), 2.0)

    def test_percent(self):
        self.assertEqual(percent(1, 3), 33.3)

    def test_chunk(self):
        self.assertEqual(chunk([1, 2, 3, 4], 2), [[1, 2], [3, 4]])


if __name__ == "__main__":
    unittest.main()
EOF_FILE
g add stats.py test_stats.py
g commit -q -m 'feat: batches and percentages for the dashboard'
g tag change
echo findings.md >> .git/info/exclude
