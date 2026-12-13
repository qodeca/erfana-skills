import contextlib
import io
import json
import tempfile
import unittest
from pathlib import Path

from payrun.__main__ import main

from helpers import IBAN

FILES = {
    "employees.csv": f"id,name,iban,start,end\nE1,Ana Lima,{IBAN},2025-01-01,\nE2,Jörg Weiß,{IBAN},2025-01-01,\n",
    "rates.csv": "employee,from,rate\nE1,2025-01-01,15.00\nE2,2025-01-01,14.00\n",
    "sites.csv": "site,name,allowance\nA,Office,0.00\nB,\"School, north\",0.00\nK,Hospital,4.50\n",
    "holidays.csv": "date,name\n2026-04-03,Good Friday\n",
    "advances.csv": "employee,month,amount\nE1,2026-03,20.00\n",
}


class RunTest(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.data = Path(folder.name) / "data"
        self.out = Path(folder.name) / "out"
        self.data.mkdir()
        for name, text in FILES.items():
            (self.data / name).write_text(text, encoding="utf-8")

    def run_month(self, month, *rows, options=()):
        text = "\n".join(["date,start,end,employee,site", *rows]) + "\n"
        (self.data / "shifts.csv").write_text(text, encoding="utf-8")
        out, err = io.StringIO(), io.StringIO()
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
            code = main([month, "--data", str(self.data), "--out", str(self.out), *options])
        return code, out.getvalue(), err.getvalue()

    def read(self, name):
        return (self.out / name).read_bytes().decode()

    def test_a_whole_month(self):
        code, out, err = self.run_month(
            "2026-03",
            "2026-03-02,08:00,12:00,E1,K",
            "2026-03-03,08:00,12:00,E2,B",
            "2026-02-27,08:00,12:00,E2,A",
        )
        self.assertEqual((code, err), (0, ""))
        self.assertIn("2 payslips and 2 payments", out)
        self.assertEqual(
            self.read("2026-03/bank.csv"),
            f"{IBAN};ANA LIMA;44,50;WAGE 2026-03 E1\r\n"
            f"{IBAN};JOERG WEISS;56,00;WAGE 2026-03 E2\r\n"
            "TOTAL;2;100,50\r\n",
        )
        self.assertEqual(
            self.read("2026-03/sites.csv"),
            'site,name,shifts,hours\nA,Office,0,0.00\nB,"School, north",1,4.00\nK,Hospital,1,4.00\n',
        )

    def test_payslip(self):
        self.run_month("2026-03", "2026-03-02,08:00,12:00,E1,K")
        text = self.read("2026-03/E1.txt")
        for part in ("Ana Lima (E1)", "Shifts in the month: 1", "Account ending in 3000",
                     "Basic pay, 4.00 h at 15.00"):
            self.assertIn(part, text)
        self.assertNotIn(IBAN, text)
        self.assertRegex(text, r"Total +64\.50\nAdvance +-20\.00\nPaid out +44\.50\n")

    def test_running_again_replaces_the_folder(self):
        self.run_month("2026-03", "2026-03-02,08:00,12:00,E1,K", "2026-03-03,08:00,12:00,E2,B")
        self.run_month("2026-03", "2026-03-02,08:00,12:00,E1,K")
        names = sorted(path.name for path in (self.out / "2026-03").iterdir())
        self.assertEqual(names, ["E1.txt", "bank.csv", "sites.csv"])
        self.assertIn(";44,50;", self.read("2026-03/bank.csv"))

    def test_an_advance_is_carried_to_the_next_month(self):
        (self.data / "advances.csv").write_text("employee,month,amount\nE1,2026-03,100.00\n", encoding="utf-8")
        rows = ["2026-03-02,08:00,12:00,E1,A", "2026-04-07,08:00,12:00,E1,A"]
        self.run_month("2026-03", *rows)
        self.assertEqual(self.read("2026-03/bank.csv"), "TOTAL;0;0,00\r\n")
        self.assertEqual(json.loads(self.read("carried.json"))["employees"], {"E1": 4000})
        self.run_month("2026-04", *rows)
        self.assertIn(";20,00;", self.read("2026-04/bank.csv"))

    def test_mistakes_stop_everything(self):
        code, _, err = self.run_month("2026-03", "2026-03-02,08:00,12:00,E1,K", "2026-03-02,09:00,10:00,E1,K")
        self.assertEqual(code, 2)
        self.assertIn("line 3:", err)
        self.assertFalse(self.out.exists())

    def test_check_writes_nothing(self):
        code, out, _ = self.run_month("2026-03", "2026-03-02,08:00,12:00,E1,K", options=["--check"])
        self.assertEqual((code, out), (0, "no mistakes\n"))
        self.assertFalse(self.out.exists())


if __name__ == "__main__":
    unittest.main()
