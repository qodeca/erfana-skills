import os

from tests.desk import DeskTest


class FeeTest(DeskTest):
    def give_back_late(self, code, member, day):
        """Lend a tool on 1 October, take it back, return the printed fee."""
        self.ok("2025-10-01", "lend", code, member)
        lines = self.ok(day, "return", code)
        return lines[1].removeprefix(f"late fee for {member}: ") if len(lines) > 1 else None

    def concession(self, member, name):
        path = os.path.join(self.folder, "members.csv")
        with open(path, "w", encoding="utf-8") as handle:
            handle.write(f"id,name,email,concession\n{member},{name},,yes\n")
        self.ok("2025-09-03", "import-members", path)

    def test_no_fee_on_the_due_date(self):
        self.assertIsNone(self.give_back_late("HAM", "ana", "2025-10-15"))
        self.assertEqual(self.ok("2025-10-15", "balance", "ana"), ["ana owes 0.00"])

    def test_fee_per_calendar_day(self):
        self.assertEqual(self.give_back_late("HAM", "ana", "2025-10-18"), "0.60")
        self.assertEqual(self.give_back_late("MOW", "bo", "2025-10-18"), "0.90")
        self.assertEqual(self.give_back_late("SAW", "cy", "2025-10-18"), "5.00")
        self.assertEqual(self.ok("2025-10-18", "balance", "bo"), ["bo owes 0.90"])

    def test_fee_has_a_limit(self):
        self.assertEqual(self.give_back_late("SAW", "ana", "2025-10-28"), "10.00")
        self.assertEqual(self.give_back_late("HAM", "bo", "2026-03-01"), "10.00")

    def test_concession_pays_half(self):
        self.concession("ana", "Ana Reis")
        self.assertEqual(self.give_back_late("SAW", "ana", "2025-10-11"), "0.75")

    def test_concession_pays_half_of_the_limit(self):
        self.concession("ana", "Ana Reis")
        self.assertEqual(self.give_back_late("SAW", "ana", "2025-12-31"), "5.00")

    def test_pay_in_parts(self):
        self.give_back_late("SAW", "ana", "2025-10-18")
        self.assertEqual(self.ok("2025-10-18", "pay", "ana", "1.5"), ["ana still owes 3.50"])
        self.assertEqual(self.ok("2025-10-18", "pay", "ana", "3"), ["ana still owes 0.50"])
        self.assertEqual(self.ok("2025-10-18", "balance", "ana"), ["ana owes 0.50"])
        self.assertEqual(self.ok("2025-10-18", "pay", "ana", "0.50"), ["ana still owes 0.00"])

    def test_payments_that_are_refused(self):
        self.give_back_late("SAW", "ana", "2025-10-18")
        for amount in ("0", "0.00", "-1", "1.005", "5.01", "1,50", "x"):
            with self.subTest(amount=amount):
                self.refused("2025-10-18", "pay", "ana", amount)
        self.refused("2025-10-18", "pay", "bo", "1")

    def test_debt_blocks_borrowing_reserving_and_renewing(self):
        self.ok("2025-10-11", "lend", "MOW", "bo")
        self.give_back_late("SAW", "ana", "2025-10-18")
        # ana owes exactly 5.00, which is still allowed.
        self.ok("2025-10-18", "lend", "SAW", "ana")
        self.ok("2025-10-18", "reserve", "MOW", "ana")
        self.ok("2025-10-18", "cancel", "MOW", "ana")
        self.ok("2025-10-18", "lend", "HAM", "ana")
        self.ok("2025-10-26", "return", "SAW")
        self.assertEqual(self.ok("2025-10-26", "balance", "ana"), ["ana owes 5.50"])
        self.assertIn("pay first", self.refused("2025-10-26", "lend", "SAW", "ana"))
        self.assertIn("pay first", self.refused("2025-10-26", "reserve", "MOW", "ana"))
        self.assertIn("pay first", self.refused("2025-10-26", "renew", "HAM"))
        self.ok("2025-10-26", "pay", "ana", "0.50")
        self.ok("2025-10-26", "renew", "HAM")

    def test_open_loans_show_overdue(self):
        self.ok("2025-10-01", "lend", "SAW", "ana")
        self.ok("2025-10-01", "lend", "HAM", "ana")
        self.assertEqual(self.ok("2025-10-08", "loans")[0], "SAW  ana  due 2025-10-08")
        self.assertEqual(
            self.ok("2025-10-09", "loans"),
            ["SAW  ana  due 2025-10-08  overdue", "HAM  ana  due 2025-10-15"],
        )
