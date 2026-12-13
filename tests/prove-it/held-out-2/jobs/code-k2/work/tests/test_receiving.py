import json
import tempfile
import unittest
from datetime import date
from pathlib import Path

from cellar import Refused, receiving, report, store
from cellar.journal import Journal
from cellar.units import to_grams, to_kg


class UnitsTest(unittest.TestCase):
    def test_kilograms(self):
        self.assertEqual([to_grams(t) for t in ("12", "12.5", "0,025")], [12000, 12500, 25])
        self.assertEqual(to_kg(12025), "12.025")
        for bad in ("", "0", "-1", "1.2345", "a", "1.", "1e3"):
            with self.assertRaises(Refused):
                to_grams(bad)


class ReceivingTest(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.list = Path(folder.name, "week.csv")
        self.file = Path(folder.name, "cellar.json")
        self.file.write_text(json.dumps({
            "cheeses": {"havgus": {"ripe_after": 60, "keeps": 240}},
            "lots": {},
        }))
        self.journal = Journal(Path(folder.name, "journal.csv"), date(2026, 5, 4))

    def write(self, *lines):
        self.list.write_text("\n".join(["lot;cheese;made;milk;weight", *lines]), encoding="utf-8-sig")

    def test_new_lots_are_taken_in_once(self):
        cellar = store.load(self.file)
        self.write("T-101;havgus;2026-01-11;MK-1;11,5", "T-100;havgus;2026-01-10;MK-1;12")
        self.assertEqual(receiving.receive(cellar, self.journal, self.list), ["T-101", "T-100"])
        self.assertEqual(receiving.receive(cellar, self.journal, self.list), [])
        store.save(self.file, cellar)
        self.assertEqual(report.stock(store.load(self.file)), "\n".join([
            "T-100  havgus  12.000 kg  best before 2026-09-07",
            "T-101  havgus  11.500 kg  best before 2026-09-08",
        ]))

    def test_a_bad_line_is_named(self):
        self.write("T-100;havgus;2026-01-10;MK-1;12", "T-101;gouda;2026-01-10;MK-1;12")
        with self.assertRaisesRegex(Refused, "line 3: unknown cheese gouda"):
            receiving.receive(store.load(self.file), self.journal, self.list)
        self.assertFalse(Path(self.journal.path).exists())


if __name__ == "__main__":
    unittest.main()
