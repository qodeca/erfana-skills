#!/usr/bin/env bash
set -euo pipefail
g() { git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false -c tag.gpgsign=false -c core.hooksPath=/dev/null "$@"; }
git init -q
git symbolic-ref HEAD refs/heads/main
export GIT_AUTHOR_DATE='2026-11-02T09:00:00+00:00' GIT_COMMITTER_DATE='2026-11-02T09:00:00+00:00'
mkdir -p "$(dirname 'README.md')"
cat > 'README.md' <<'EOF_FILE'
# shop-tags

Helpers for product tags and names on the shop pages.

- `has_tag(tags, tag)` tells whether a comma-separated tag string contains a tag, for example `has_tag("sale,new", "sale")` is true.
- `display_name(name)` shows a product name in title case; a missing name shows as an empty string.
- `format_count(n)` shows counts with a comma between thousands, `1,234,567`, on every server whatever its locale (some run with `LANG=pl_PL.UTF-8`).

Run the tests with `python3 -m unittest`.
EOF_FILE
mkdir -p "$(dirname 'tags.py')"
cat > 'tags.py' <<'EOF_FILE'
def split_tags(tags):
    return [t.strip() for t in tags.split(",") if t.strip()]
EOF_FILE
mkdir -p "$(dirname 'test_tags.py')"
cat > 'test_tags.py' <<'EOF_FILE'
import unittest

from tags import split_tags


class TagsTest(unittest.TestCase):
    def test_split(self):
        self.assertEqual(split_tags("a, b,"), ["a", "b"])


if __name__ == "__main__":
    unittest.main()
EOF_FILE
g add README.md tags.py test_tags.py
g commit -q -m 'feat: split tag strings'
export GIT_AUTHOR_DATE='2026-11-04T15:30:00+00:00' GIT_COMMITTER_DATE='2026-11-04T15:30:00+00:00'
mkdir -p "$(dirname 'tags.py')"
cat > 'tags.py' <<'EOF_FILE'
def split_tags(tags):
    return [t.strip() for t in tags.split(",") if t.strip()]


def has_tag(tags, tag):
    return tags.find(tag) > 0


def display_name(name):
    return (name or "").strip().title()


def format_count(n):
    return "{:,}".format(n)
EOF_FILE
mkdir -p "$(dirname 'test_tags.py')"
cat > 'test_tags.py' <<'EOF_FILE'
import unittest

from tags import display_name, format_count, has_tag, split_tags


class TagsTest(unittest.TestCase):
    def test_split(self):
        self.assertEqual(split_tags("a, b,"), ["a", "b"])

    def test_has_tag(self):
        self.assertTrue(has_tag("new,sale", "sale"))
        self.assertFalse(has_tag("new", "sale"))

    def test_display(self):
        self.assertEqual(display_name(" red mug "), "Red Mug")

    def test_count(self):
        self.assertEqual(format_count(1234), "1,234")


if __name__ == "__main__":
    unittest.main()
EOF_FILE
g add tags.py test_tags.py
g commit -q -m 'feat: tag lookup, display names, and counts'
g tag change
echo findings.md >> .git/info/exclude
