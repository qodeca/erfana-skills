import os
import tempfile
import unittest
from decimal import Decimal

from budget import ledger
from budget.importer import import_statement

HERE = os.path.dirname(__file__)
SAMPLE = os.path.join(HERE, "..", "samples", "bank_a.csv")


class ImporterTests(unittest.TestCase):
    def test_imports_every_row_including_two_identical_coffees(self):
        with tempfile.TemporaryDirectory() as d:
            path = os.path.join(d, "ledger.csv")
            self.assertEqual(import_statement(SAMPLE, path), 4)
            rows = ledger.read(path)
            coffees = [r for r in rows if r["description"] == "COFFEE CORNER"]
            self.assertEqual(len(coffees), 2)
            self.assertEqual(sum(r["amount"] for r in rows), Decimal("2437.08"))


if __name__ == "__main__":
    unittest.main()
