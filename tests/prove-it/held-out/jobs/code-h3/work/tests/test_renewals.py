from tests.desk import DeskTest


class RenewalTest(DeskTest):
    def test_counts_from_the_due_date(self):
        self.ok("2025-10-01", "lend", "HAM", "ana")
        self.assertEqual(self.ok("2025-10-04", "renew", "HAM"), ["HAM is due on 2025-10-29"])

    def test_uses_the_period_of_the_group(self):
        self.ok("2025-10-01", "lend", "SAW", "ana")
        self.assertEqual(self.ok("2025-10-04", "renew", "SAW"), ["SAW is due on 2025-10-15"])

    def test_stops_after_the_allowed_number(self):
        self.ok("2025-10-01", "lend", "HAM", "ana")
        self.ok("2025-10-04", "renew", "HAM")
        self.ok("2025-10-04", "renew", "HAM")
        self.assertIn("renewed 2 times", self.refused("2025-10-04", "renew", "HAM"))

    def test_a_new_loan_starts_counting_again(self):
        self.ok("2025-10-01", "lend", "HAM", "ana")
        self.ok("2025-10-04", "renew", "HAM")
        self.ok("2025-10-04", "renew", "HAM")
        self.ok("2025-10-08", "return", "HAM")
        self.ok("2025-10-08", "lend", "HAM", "ana")
        self.ok("2025-10-08", "renew", "HAM")

    def test_not_when_overdue(self):
        self.ok("2025-10-01", "lend", "HAM", "ana")
        self.ok("2025-10-01", "lend", "MOW", "ana")
        self.ok("2025-10-15", "renew", "MOW")
        self.assertIn("overdue", self.refused("2025-10-16", "renew", "HAM"))

    def test_not_when_somebody_waits(self):
        self.ok("2025-10-01", "lend", "HAM", "ana")
        self.ok("2025-10-01", "reserve", "HAM", "bo")
        self.assertIn("reserved by bo", self.refused("2025-10-04", "renew", "HAM"))
        self.ok("2025-10-04", "cancel", "HAM", "bo")
        self.ok("2025-10-04", "renew", "HAM")

    def test_not_when_the_tool_is_in(self):
        self.assertIn("not out", self.refused("2025-10-04", "renew", "HAM"))
