#!/usr/bin/env bash
set -euo pipefail
g() { git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false -c tag.gpgsign=false -c core.hooksPath=/dev/null "$@"; }
git init -q
git symbolic-ref HEAD refs/heads/main
export GIT_AUTHOR_DATE='2026-11-02T09:00:00+00:00' GIT_COMMITTER_DATE='2026-11-02T09:00:00+00:00'
mkdir -p "$(dirname 'README.md')"
cat > 'README.md' <<'EOF_FILE'
# search-results

Paging for the search results page.

- `page_count(total, per_page)` is the number of pages: 20 results at 10 per page are 2 pages, 21 results are 3 pages, and no results are 0 pages.
- `paginate(items, page, per_page)` returns the items of a page, numbered from 1. A page past the end is empty.

Run the tests with `python3 -m unittest`.
EOF_FILE
mkdir -p "$(dirname 'paging.py')"
cat > 'paging.py' <<'EOF_FILE'
def clamp_page(page):
    return max(1, int(page))
EOF_FILE
mkdir -p "$(dirname 'test_paging.py')"
cat > 'test_paging.py' <<'EOF_FILE'
import unittest

from paging import clamp_page


class PagingTest(unittest.TestCase):
    def test_clamp(self):
        self.assertEqual(clamp_page("0"), 1)


if __name__ == "__main__":
    unittest.main()
EOF_FILE
g add README.md paging.py test_paging.py
g commit -q -m 'feat: clamp page numbers'
export GIT_AUTHOR_DATE='2026-11-04T15:30:00+00:00' GIT_COMMITTER_DATE='2026-11-04T15:30:00+00:00'
mkdir -p "$(dirname 'paging.py')"
cat > 'paging.py' <<'EOF_FILE'
def clamp_page(page):
    return max(1, int(page))


def page_count(total, per_page):
    return total // per_page + 1


def paginate(items, page, per_page):
    start = (page - 1) * per_page
    return items[start:start + per_page]
EOF_FILE
mkdir -p "$(dirname 'test_paging.py')"
cat > 'test_paging.py' <<'EOF_FILE'
import unittest

from paging import clamp_page, page_count, paginate


class PagingTest(unittest.TestCase):
    def test_clamp(self):
        self.assertEqual(clamp_page("0"), 1)

    def test_page_count(self):
        self.assertEqual(page_count(21, 10), 3)

    def test_paginate(self):
        self.assertEqual(paginate(list(range(25)), 3, 10), [20, 21, 22, 23, 24])


if __name__ == "__main__":
    unittest.main()
EOF_FILE
g add paging.py test_paging.py
g commit -q -m 'feat: page count and page slices'
g tag change
echo findings.md >> .git/info/exclude
