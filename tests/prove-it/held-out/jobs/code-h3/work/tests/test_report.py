from tests.desk import DeskTest


class ReportTest(DeskTest):
    def test_one_month(self):
        self.ok("2025-09-30", "lend", "HAM", "bo")
        self.ok("2025-10-01", "lend", "SAW", "ana")
        self.ok("2025-10-04", "return", "HAM")
        self.ok("2025-10-11", "return", "SAW")
        self.ok("2025-10-11", "pay", "ana", "1.00")
        self.ok("2025-10-11", "lend", "SAW", "bo")
        self.ok("2025-10-31", "lend", "MOW", "cy")
        self.ok("2025-11-01", "return", "SAW")
        self.ok("2025-11-01", "pay", "bo", "2.00")
        self.assertEqual(
            self.ok("2025-11-05", "report", "2025-10"),
            [
                "report for 2025-10",
                "tools lent: 3",
                "tools returned: 2",
                "returned late: 1",
                "fees charged: 1.50",
                "fees paid: 1.00",
                "lent most often: SAW 2, MOW 1",
            ],
        )

    def test_only_three_tools_and_ties_by_code(self):
        self.ok("2025-10-01", "tool-add", "AXE", "Felling axe", "garden")
        for code, member in (("SAW", "ana"), ("MOW", "ana"), ("HAM", "bo"), ("AXE", "bo")):
            self.ok("2025-10-01", "lend", code, member)
        self.assertEqual(
            self.ok("2025-10-31", "report", "2025-10")[-1],
            "lent most often: AXE 1, HAM 1, MOW 1",
        )

    def test_month_without_anything(self):
        self.assertEqual(self.ok("2025-12-31", "report", "2025-12")[-1], "lent most often: -")

    def test_back_on_the_due_date_is_not_late(self):
        self.ok("2025-10-01", "lend", "SAW", "ana")
        self.ok("2025-10-08", "return", "SAW")
        self.assertIn("returned late: 0", self.ok("2025-10-31", "report", "2025-10"))

    def test_wrong_month(self):
        for month in ("2025-13", "2025", "october"):
            with self.subTest(month=month):
                self.assertIn("not a month", self.refused("2025-10-31", "report", month))
