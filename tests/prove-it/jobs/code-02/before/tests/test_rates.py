import unittest
from datetime import date
from decimal import Decimal

from storagebill.rates import RateTable


class RateTableTest(unittest.TestCase):
    def test_rate_applies_from_its_date(self):
        table = RateTable([
            (date(2026, 2, 16), Decimal("0.91")),
            (date(2025, 1, 1), Decimal("0.845")),
        ])
        self.assertEqual(table.on(date(2026, 2, 15)), Decimal("0.845"))
        self.assertEqual(table.on(date(2026, 2, 16)), Decimal("0.91"))


if __name__ == "__main__":
    unittest.main()
