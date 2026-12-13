from tests.desk import DeskTest


class OpeningTest(DeskTest):
    def test_loan_period_depends_on_the_group(self):
        self.assertEqual(self.ok("2025-10-01", "lend", "HAM", "ana"), ["HAM is due on 2025-10-15"])
        self.assertEqual(self.ok("2025-10-01", "lend", "MOW", "bo"), ["MOW is due on 2025-10-15"])
        self.assertEqual(self.ok("2025-10-01", "lend", "SAW", "cy"), ["SAW is due on 2025-10-08"])

    def test_due_date_moves_to_an_opening_day(self):
        # A Thursday and a Sunday: the next opening days are Saturday and Wednesday.
        self.assertEqual(self.ok("2025-10-02", "lend", "SAW", "ana"), ["SAW is due on 2025-10-11"])
        self.assertEqual(self.ok("2025-10-02", "lend", "MOW", "ana"), ["MOW is due on 2025-10-18"])
        self.assertEqual(self.ok("2025-10-05", "lend", "HAM", "ana"), ["HAM is due on 2025-10-22"])

    def test_new_loans_skip_a_closed_day(self):
        self.ok("2025-10-01", "close-day", "2025-10-08")
        self.assertEqual(self.ok("2025-10-01", "lend", "SAW", "ana"), ["SAW is due on 2025-10-11"])

    def test_closing_a_day_moves_open_loans(self):
        self.ok("2025-10-01", "lend", "SAW", "ana")
        self.ok("2025-10-01", "lend", "HAM", "ana")
        self.ok("2025-10-01", "close-day", "2025-10-11")
        self.assertEqual(
            self.ok("2025-10-01", "close-day", "2025-10-08"),
            ["closed on 2025-10-08", "loans moved: 1", "holds moved: 0"],
        )
        self.assertEqual(
            self.ok("2025-10-01", "loans"),
            ["HAM  ana  due 2025-10-15", "SAW  ana  due 2025-10-15"],
        )

    def test_closing_a_day_leaves_returned_loans_alone(self):
        self.ok("2025-10-01", "lend", "SAW", "ana")
        self.ok("2025-10-04", "return", "SAW")
        self.assertIn("loans moved: 0", self.ok("2025-10-04", "close-day", "2025-10-08"))

    def test_closing_a_day_moves_holds(self):
        self.ok("2025-10-01", "lend", "SAW", "ana")
        self.ok("2025-10-01", "reserve", "SAW", "bo")
        self.ok("2025-10-04", "return", "SAW")
        self.assertIn("holds moved: 1", self.ok("2025-10-04", "close-day", "2025-10-15"))
        self.assertIn(
            "SAW  Circular saw  power  held for bo until 2025-10-18",
            self.ok("2025-10-18", "tools"),
        )

    def test_closing_a_day_leaves_used_holds_alone(self):
        self.ok("2025-10-01", "lend", "SAW", "ana")
        self.ok("2025-10-01", "reserve", "SAW", "bo")
        self.ok("2025-10-04", "return", "SAW")
        self.ok("2025-10-04", "lend", "SAW", "bo")
        self.assertIn("holds moved: 0", self.ok("2025-10-04", "close-day", "2025-10-15"))

    def test_days_that_cannot_be_closed(self):
        self.ok("2025-10-04", "close-day", "2025-10-04")
        for day, reason in (
            ("2025-10-04", "already"),
            ("2025-10-01", "past"),
            ("2025-10-09", "not a Wednesday"),
            ("soon", "not a date"),
        ):
            with self.subTest(day=day):
                self.assertIn(reason, self.refused("2025-10-04", "close-day", day))
