import os
import sqlite3
import tempfile
import unittest
from decimal import Decimal
from unittest import mock

from pipeline import run, transform


class PipelineTests(unittest.TestCase):
    def test_daily_total_skips_unknown_currency_by_default(self):
        rows = [{"amount": "10", "currency": "EUR"}, {"amount": "5", "currency": "JPY"}]
        self.assertEqual(transform.daily_total(rows), Decimal("10"))

    def test_strict_mode_rejects_unknown_currency(self):
        with mock.patch.dict(os.environ, {"STRICT": "true"}):
            with self.assertRaises(ValueError):
                transform.daily_total([{"amount": "5", "currency": "JPY"}])

    def test_end_to_end(self):
        with tempfile.TemporaryDirectory() as d:
            with open(os.path.join(d, "orders-2025-10-01.csv"), "w") as f:
                f.write("amount,currency\n10,EUR\n10,USD\n")
            env = {"EXPORT_DIR": d, "REPORT_DB": os.path.join(d, "r.db")}
            with mock.patch.dict(os.environ, env):
                run.main(["2025-10-01"])
            total = sqlite3.connect(env["REPORT_DB"]).execute("SELECT total FROM daily").fetchone()[0]
            self.assertEqual(Decimal(total), Decimal("19.20"))


if __name__ == "__main__":
    unittest.main()
