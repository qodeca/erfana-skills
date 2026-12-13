import contextlib
import io
import tempfile
import unittest
from datetime import date
from decimal import Decimal
from pathlib import Path

from storagebill.__main__ import main
from storagebill.billing import bill_month
from storagebill.movements import Stay
from storagebill.rates import RateTable

RATES = RateTable([
    (date(2025, 1, 1), Decimal("0.845")),
    (date(2026, 2, 16), Decimal("0.91")),
])


def february(*stays):
    return bill_month(stays, 2026, 2, RATES)


class ChargingTest(unittest.TestCase):
    def test_first_three_days_are_free_and_last_day_does_not_count(self):
        [invoice] = february(Stay("P1", "ACME", date(2026, 2, 2), date(2026, 2, 12)))
        self.assertEqual(invoice.lines[0].days, 7)

    def test_stay_over_the_month_end_is_billed_again(self):
        stay = Stay("P1", "ACME", date(2026, 1, 10))
        [invoice] = february(stay)
        self.assertEqual(invoice.lines[0].arrived, date(2026, 1, 10))
        self.assertGreater(invoice.lines[0].amount, 0)

    def test_each_day_uses_its_own_rate(self):
        # 14 and 15 February at 0.845, 16 and 17 February at 0.91
        [invoice] = february(Stay("P1", "ACME", date(2026, 2, 11), date(2026, 2, 18)))
        self.assertEqual(invoice.lines[0].amount, Decimal("3.51"))

    def test_half_a_cent_goes_up(self):
        # 3 x 0.845 = 2.535
        [invoice] = february(Stay("P1", "ACME", date(2026, 2, 2), date(2026, 2, 8)))
        self.assertEqual(invoice.lines[0].amount, Decimal("2.54"))

    def test_small_invoices_come_to_the_minimum(self):
        stays = [Stay(f"P{n}", "ACME", date(2026, 2, 2), date(2026, 2, 15)) for n in range(3)]
        [invoice] = february(*stays)
        self.assertGreaterEqual(invoice.total, Decimal("25.00"))

    def test_no_day_in_the_month_means_no_invoice(self):
        self.assertEqual(february(Stay("P1", "ACME", date(2026, 1, 5), date(2026, 2, 1))), [])


class CommandTest(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.folder = Path(folder.name)
        self.out = self.folder / "invoices"
        (self.folder / "rates.csv").write_text("from,rate\n2025-01-01,0.845\n", encoding="utf-8")

    def run_command(self, *rows):
        path = self.folder / "movements.csv"
        path.write_text("\n".join(["date,type,pallet,customer", *rows]) + "\n", encoding="utf-8")
        errors = io.StringIO()
        with contextlib.redirect_stderr(errors), contextlib.redirect_stdout(io.StringIO()):
            code = main(["2026-02", "--movements", str(path),
                         "--rates", str(self.folder / "rates.csv"), "--out", str(self.out)])
        return code, errors.getvalue()

    def test_running_again_replaces_the_invoice(self):
        self.run_command("2026-02-01,IN,P1,ACME", "2026-02-20,OUT,P1,ACME")
        self.run_command("2026-02-01,IN,P2,ACME", "2026-02-20,OUT,P2,ACME")
        text = (self.out / "2026-02_ACME.txt").read_text(encoding="utf-8")
        self.assertIn("P2", text)
        self.assertNotIn("P1", text)

    def test_bad_rows_are_all_named_and_nothing_is_written(self):
        code, errors = self.run_command(
            "2026-02-01,IN,P1,ACME",
            "2026-02-30,IN,P2,ACME",
            "2026-02-03,MOVE,P3,ACME",
            "2026-02-04,IN,,ACME",
        )
        self.assertEqual(code, 2)
        for line in (3, 4, 5):
            self.assertIn(f"line {line}:", errors)
        self.assertFalse(self.out.exists())

    def test_rows_that_do_not_fit_the_stock_are_bad(self):
        for row in ("2026-02-02,IN,P1,ACME", "2026-02-02,OUT,P2,ACME", "2026-02-02,OUT,P1,OTHER"):
            with self.subTest(row):
                code, errors = self.run_command("2026-02-01,IN,P1,ACME", row)
                self.assertEqual(code, 2)
                self.assertIn("line 3:", errors)


if __name__ == "__main__":
    unittest.main()
