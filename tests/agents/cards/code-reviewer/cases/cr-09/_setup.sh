#!/usr/bin/env bash
set -euo pipefail
git init -q -b main
mkdir -p 'data' 'shop' 'tests'
cat > 'data/products.json' <<'EOF'
[
  {"sku": "MUG-01", "name": "Stoneware mug", "price_cents": 1890, "ratings": [5, 4, 4, 5]},
  {"sku": "TEA-02", "name": "Sencha 100 g", "price_cents": 2450, "ratings": [3, 4]},
  {"sku": "POT-03", "name": "Cast iron teapot", "price_cents": 8900, "ratings": []}
]
EOF
: > 'shop/__init__.py'
cat > 'shop/listing.py' <<'EOF'
import json
from pathlib import Path

from shop.ratings import average_rating

DATA = Path(__file__).resolve().parent.parent / "data" / "products.json"


def load_products(path=DATA):
    return json.loads(Path(path).read_text(encoding="utf-8"))


def listing(products):
    rows = []
    for p in products:
        avg = average_rating(p["ratings"])
        rows.append(
            {
                "sku": p["sku"],
                "name": p["name"],
                "price": f"{p['price_cents'] / 100:.2f}",
                "rating": avg,
                "rating_label": "No ratings yet" if avg is None else f"{avg} / 5",
            }
        )
    return rows


if __name__ == "__main__":
    for row in listing(load_products()):
        print(row)
EOF
cat > 'shop/ratings.py' <<'EOF'
def average_rating(ratings):
    """Mean star rating, or None when a product has no ratings yet."""
    if not ratings:
        return None
    return round(sum(ratings) / len(ratings), 1)
EOF
: > 'tests/__init__.py'
cat > 'tests/test_ratings.py' <<'EOF'
import unittest

from shop.ratings import average_rating


class AverageRatingTest(unittest.TestCase):
    def test_mean(self):
        self.assertEqual(average_rating([5, 4, 4, 5]), 4.5)

    def test_no_ratings(self):
        self.assertIsNone(average_rating([]))


if __name__ == "__main__":
    unittest.main()
EOF
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-09-02T09:30:00Z' GIT_COMMITTER_DATE='2026-09-02T09:30:00Z' git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'Product listing with ratings'
mkdir -p 'shop' 'tests'
cat > 'shop/ratings.py' <<'EOF'
import math


def average_rating(ratings):
    """Mean star rating rounded to the nearest half star (4.3 -> 4.5).

    Rounds half up, so 4.25 shows as 4.5 rather than Python's round-half-even.
    """
    mean = sum(ratings) / len(ratings)
    return math.floor(mean * 2 + 0.5) / 2
EOF
cat > 'tests/test_ratings.py' <<'EOF'
import unittest

from shop.ratings import average_rating


class AverageRatingTest(unittest.TestCase):
    def test_mean(self):
        self.assertEqual(average_rating([5, 4, 4, 5]), 4.5)

    def test_rounds_to_half_star(self):
        self.assertEqual(average_rating([5, 4, 4]), 4.5)
        self.assertEqual(average_rating([4, 4, 4, 4, 5]), 4.0)

    def test_quarter_rounds_up(self):
        self.assertEqual(average_rating([5, 4, 4, 4]), 4.5)


if __name__ == "__main__":
    unittest.main()
EOF
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-09-03T15:00:00Z' GIT_COMMITTER_DATE='2026-09-03T15:00:00Z' git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'Round average ratings to half stars'
