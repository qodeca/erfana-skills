from tests.desk import DeskTest


class ReservationTest(DeskTest):
    """The saw is out to ana; bo and cy wait for it, in this order."""

    def setUp(self):
        super().setUp()
        self.ok("2025-10-01", "lend", "SAW", "ana")
        self.assertEqual(
            self.ok("2025-10-01", "reserve", "SAW", "bo"),
            ["bo is number 1 in the queue for SAW"],
        )
        self.assertEqual(
            self.ok("2025-10-01", "reserve", "SAW", "cy"),
            ["cy is number 2 in the queue for SAW"],
        )

    def saw(self, day):
        line = next(line for line in self.ok(day, "tools") if line.startswith("SAW"))
        return line.removeprefix("SAW  Circular saw  power  ")

    def test_only_when_the_tool_is_out_or_held(self):
        self.assertIn("is in", self.refused("2025-10-01", "reserve", "HAM", "bo"))
        self.ok("2025-10-04", "return", "SAW")
        self.ok("2025-10-04", "reserve", "SAW", "ana")

    def test_not_twice_and_not_by_the_borrower(self):
        self.assertIn("already", self.refused("2025-10-01", "reserve", "SAW", "bo"))
        self.assertIn("has SAW now", self.refused("2025-10-01", "reserve", "SAW", "ana"))
        self.ok("2025-10-04", "return", "SAW")
        self.assertIn("already", self.refused("2025-10-04", "reserve", "SAW", "bo"))

    def test_return_holds_the_tool_for_the_first_person(self):
        # Ten days after Saturday the 4th is Tuesday the 14th.
        self.assertEqual(
            self.ok("2025-10-04", "return", "SAW"),
            ["SAW is back", "SAW is held for bo until 2025-10-15"],
        )
        self.assertEqual(self.saw("2025-10-15"), "held for bo until 2025-10-15")

    def test_held_tool_goes_only_to_its_person(self):
        self.ok("2025-10-04", "return", "SAW")
        self.assertIn("held for bo", self.refused("2025-10-04", "lend", "SAW", "cy"))
        self.ok("2025-10-15", "lend", "SAW", "bo")
        # The reservation is used up, so the next hold is for cy.
        self.assertIn("held for cy", self.ok("2025-10-15", "return", "SAW")[1])
        self.assertEqual(self.saw("2025-10-15"), "held for cy until 2025-10-25")

    def test_unused_hold_passes_to_the_next_person(self):
        self.ok("2025-10-04", "return", "SAW")
        # The hold of cy starts on the 16th; ten days later is Sunday the 26th.
        self.assertEqual(self.saw("2025-10-16"), "held for cy until 2025-10-29")
        self.assertIn("held for cy", self.refused("2025-10-16", "lend", "SAW", "bo"))
        self.assertEqual(self.saw("2025-10-29"), "held for cy until 2025-10-29")

    def test_tool_is_in_again_when_nobody_waits(self):
        self.ok("2025-10-04", "return", "SAW")
        self.assertEqual(self.saw("2025-10-30"), "in")
        self.ok("2025-10-30", "lend", "SAW", "ana")

    def test_cancel_while_waiting(self):
        self.ok("2025-10-01", "cancel", "SAW", "bo")
        self.assertIn("held for cy", self.ok("2025-10-04", "return", "SAW")[1])

    def test_cancel_a_hold_passes_the_tool_on_today(self):
        self.ok("2025-10-04", "return", "SAW")
        self.assertEqual(
            self.ok("2025-10-08", "cancel", "SAW", "bo"),
            ["bo is no longer in the queue for SAW", "SAW is held for cy until 2025-10-18"],
        )

    def test_cancel_by_somebody_behind_leaves_the_hold(self):
        self.ok("2025-10-04", "return", "SAW")
        self.ok("2025-10-08", "cancel", "SAW", "cy")
        self.assertEqual(self.saw("2025-10-08"), "held for bo until 2025-10-15")

    def test_cancel_without_a_reservation(self):
        self.assertIn("not in the queue", self.refused("2025-10-01", "cancel", "SAW", "ana"))
