import contextlib
import io
import json
import tempfile
import unittest
from pathlib import Path

from cellar.cli import main


class CliTest(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.file = Path(folder.name, "cellar.json")
        self.journal = Path(folder.name, "journal.csv")
        self.file.write_text(json.dumps({
            "cheeses": {"havgus": {"ripe_after": 60, "keeps": 240, "label": "blue"}},
            "customers": {"Torvet": {"min_days": 10, "phone": "555 0134"}},
            "lots": {
                "T-99": {"cheese": "havgus", "made": "2026-01-10", "milk": "MK-1", "weight": 9000, "slot": "B7"},
            },
        }))
        week = Path(folder.name, "week.csv")
        week.write_text("lot;cheese;made;milk;weight\nT-100;havgus;2026-01-12;MK-2;12,5\n")
        self.run_ok("receive", str(week))

    def run_cli(self, *arguments):
        out, err = io.StringIO(), io.StringIO()
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
            code = main([str(self.file), "--today", "2026-05-04", *arguments])
        return code, out.getvalue().strip(), err.getvalue().strip()

    def run_ok(self, *arguments):
        code, out, err = self.run_cli(*arguments)
        self.assertEqual((code, err), (0, ""))
        return out

    def test_from_the_scale_to_the_recall(self):
        self.run_ok("lab", "T-100", "pass")
        self.assertEqual(self.run_ok("cut", "T-100", "6", "6.25"), "\n".join([
            "T-100/1  6.000 kg  best before 2026-05-25",
            "T-100/2  6.250 kg  best before 2026-05-25",
        ]))
        self.assertEqual(self.run_ok("order", "Torvet", "havgus", "7", "2026-05-06"), "O-1")
        self.assertEqual(self.run_ok("order", "Torvet", "havgus", "6", "2026-05-06"), "O-2")
        self.assertEqual(self.run_ok("allocate"), "\n".join([
            "O-1 reserved: T-100/1 6.000 kg, T-100/2 1.000 kg",
            "O-2 short",
        ]))
        self.assertEqual(self.run_ok("ship", "O-1"), "shipped: O-1")
        self.assertEqual(self.run_ok("orders"), "\n".join([
            "O-1  Torvet  havgus  7.000 kg  2026-05-06  shipped",
            "O-2  Torvet  havgus  6.000 kg  2026-05-06  open",
        ]))
        self.assertEqual(self.run_ok("stock"), "\n".join([
            "T-100/2  havgus  5.250 kg  best before 2026-05-25",
            "T-99  havgus  9.000 kg  best before 2026-09-07",
        ]))
        self.assertEqual(self.run_ok("recall", "T-100"), "\n".join([
            "blocked: T-100, T-100/1, T-100/2",
            "shipped: O-1 to Torvet, T-100/1 6.000 kg, T-100/2 1.000 kg",
        ]))
        self.assertEqual(self.journal.read_text().splitlines(), [
            "date;lot;what;grams;reference",
            "2026-05-04;T-100;receive;12500;",
            "2026-05-04;T-100;cut;-6000;T-100/1",
            "2026-05-04;T-100/1;cut;6000;T-100",
            "2026-05-04;T-100;cut;-6250;T-100/2",
            "2026-05-04;T-100/2;cut;6250;T-100",
            "2026-05-04;T-100;trim;-250;",
            "2026-05-04;T-100/1;ship;-6000;O-1",
            "2026-05-04;T-100/2;ship;-1000;O-1",
        ])

    def test_fields_of_the_shelf_robot_are_kept(self):
        self.run_ok("lab", "T-99", "pass")
        data = json.loads(self.file.read_text())
        self.assertEqual(data["lots"]["T-99"], {
            "cheese": "havgus", "made": "2026-01-10", "milk": "MK-1", "weight": 9000, "slot": "B7", "lab": "pass",
        })
        self.assertEqual(data["cheeses"]["havgus"]["label"], "blue")
        self.assertEqual(data["customers"]["Torvet"]["phone"], "555 0134")

    def test_a_refused_command_changes_nothing(self):
        self.run_ok("order", "Torvet", "havgus", "1", "2026-05-06")
        before = self.file.read_bytes(), self.journal.read_bytes()
        for arguments, reason in (
            (["ship", "O-1"], "O-1 is open"),
            (["lab", "T-100", "good"], "bad result good"),
            (["cut", "T-100", "10", "3"], "T-100 is too light for these pieces"),
            (["mix", "havgus", "T-100=1"], "T-100 may not go into a mix"),
            (["mix", "havgus", "T-100=1", "T-100=2"], "T-100 is there twice"),
            (["weigh", "T-100", "13"], "T-100 cannot weigh more than before"),
            (["move", "O-1", "tomorrow"], "bad date tomorrow"),
            (["recall", "T-7"], "unknown lot T-7"),
        ):
            self.assertEqual(self.run_cli(*arguments), (1, "", reason))
        self.assertEqual((self.file.read_bytes(), self.journal.read_bytes()), before)

    def test_milk_recall_and_mix(self):
        self.run_ok("lab", "T-100", "pass")
        self.run_ok("lab", "T-99", "pass")
        self.assertEqual(
            self.run_ok("mix", "havgus", "T-100=1", "T-99=2.5"), "M-1  3.500 kg  best before 2026-09-07",
        )
        self.assertEqual(self.run_ok("recall", "--milk", "MK-2"), "blocked: M-1, T-100")
