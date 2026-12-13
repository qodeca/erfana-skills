from tests.desk import DeskTest


class ReminderTest(DeskTest):
    def setUp(self):
        super().setUp()
        self.ok("2025-10-01", "lend", "SAW", "ana")
        self.ok("2025-10-01", "lend", "MOW", "cy")
        self.ok("2025-10-01", "lend", "HAM", "bo")

    def test_soon_starts_three_days_before(self):
        self.assertEqual(self.ok("2025-10-04", "reminders"), [])
        self.assertEqual(
            self.ok("2025-10-05", "reminders"),
            ["2025-10-08  SAW  Circular saw  Ana Reis  -  soon"],
        )

    def test_due_today_is_soon_and_tomorrow_overdue(self):
        self.assertEqual(len(self.ok("2025-10-08", "reminders")), 1)
        self.assertEqual(
            self.ok("2025-10-09", "reminders"),
            ["2025-10-08  SAW  Circular saw  Ana Reis  -  overdue"],
        )

    def test_running_again_prints_nothing_new(self):
        self.assertEqual(len(self.ok("2025-10-08", "reminders")), 1)
        self.assertEqual(self.ok("2025-10-08", "reminders"), [])
        self.assertEqual(len(self.ok("2025-10-09", "reminders")), 1)
        self.assertEqual(self.ok("2025-10-11", "reminders"), [])

    def test_sorted_by_due_date_and_code(self):
        lines = self.ok("2025-10-14", "reminders")
        self.assertEqual([line.split()[1] for line in lines], ["SAW", "HAM", "MOW"])

    def test_returned_tools_get_no_reminder(self):
        self.ok("2025-10-04", "return", "SAW")
        self.assertEqual(self.ok("2025-10-08", "reminders"), [])
