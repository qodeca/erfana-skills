#!/usr/bin/env bash
set -euo pipefail
g() { git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false -c tag.gpgsign=false -c core.hooksPath=/dev/null "$@"; }
git init -q
git symbolic-ref HEAD refs/heads/main
export GIT_AUTHOR_DATE='2026-11-02T09:00:00+00:00' GIT_COMMITTER_DATE='2026-11-02T09:00:00+00:00'
mkdir -p "$(dirname 'README.md')"
cat > 'README.md' <<'EOF_FILE'
# catalogue-import

Imports the supplier product feed (`feed.csv`).

- The `tags` column is a comma-separated list of tags. An empty column means the product has no tags.
- The `release` column is a date in year-month-day order. The supplier does not pad months and days with zeros: 7 March 2024 arrives as `2024-3-7`.

Run the tests with `python3 -m unittest`.
EOF_FILE
mkdir -p "$(dirname 'feed.py')"
cat > 'feed.py' <<'EOF_FILE'
import csv


def read_feed(path):
    with open(path, newline="", encoding="utf-8") as fh:
        return list(csv.DictReader(fh))
EOF_FILE
mkdir -p "$(dirname 'test_feed.py')"
cat > 'test_feed.py' <<'EOF_FILE'
import os
import tempfile
import unittest

from feed import read_feed


class FeedTest(unittest.TestCase):
    def test_read(self):
        with tempfile.TemporaryDirectory() as d:
            p = os.path.join(d, "f.csv")
            with open(p, "w", encoding="utf-8") as fh:
                fh.write("sku,tags,release\nA1,new,2024-03-07\n")
            self.assertEqual(read_feed(p)[0]["sku"], "A1")


if __name__ == "__main__":
    unittest.main()
EOF_FILE
g add README.md feed.py test_feed.py
g commit -q -m 'feat: read the supplier feed'
export GIT_AUTHOR_DATE='2026-11-04T15:30:00+00:00' GIT_COMMITTER_DATE='2026-11-04T15:30:00+00:00'
mkdir -p "$(dirname 'feed.py')"
cat > 'feed.py' <<'EOF_FILE'
import csv
from datetime import datetime


def read_feed(path):
    with open(path, newline="", encoding="utf-8") as fh:
        return list(csv.DictReader(fh))


def count_tags(field):
    return len(field.split(","))


def parse_release(value):
    return datetime.strptime(value, "%Y-%m-%d").date()


def summarise(row):
    return {"sku": row["sku"], "tags": count_tags(row["tags"]), "release": parse_release(row["release"])}
EOF_FILE
mkdir -p "$(dirname 'test_feed.py')"
cat > 'test_feed.py' <<'EOF_FILE'
import os
import tempfile
import unittest
from datetime import date

from feed import count_tags, parse_release, read_feed


class FeedTest(unittest.TestCase):
    def test_read(self):
        with tempfile.TemporaryDirectory() as d:
            p = os.path.join(d, "f.csv")
            with open(p, "w", encoding="utf-8") as fh:
                fh.write("sku,tags,release\nA1,new,2024-03-07\n")
            self.assertEqual(read_feed(p)[0]["sku"], "A1")

    def test_count_tags(self):
        self.assertEqual(count_tags("new,sale"), 2)

    def test_parse_release(self):
        self.assertEqual(parse_release("2024-03-07"), date(2024, 3, 7))


if __name__ == "__main__":
    unittest.main()
EOF_FILE
g add feed.py test_feed.py
g commit -q -m 'feat: summarise feed rows with tag count and release date'
g tag change
echo findings.md >> .git/info/exclude
