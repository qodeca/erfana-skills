import unittest
from datetime import date

from payrun.hours import paid, supplements, worked

from helpers import shift

HOLIDAYS = {date(2026, 4, 3): "Good Friday", date(2026, 3, 8): "Women's Day"}


def counted(*arguments):
    minutes = supplements(shift(*arguments), HOLIDAYS)
    return minutes["night"], minutes["sunday"], minutes["holiday"]


class WorkedTest(unittest.TestCase):
    def test_break_depends_on_the_length(self):
        self.assertEqual(worked(shift("2026-03-02", "08:00", "14:00")), 360)
        self.assertEqual(worked(shift("2026-03-02", "08:00", "14:01")), 331)
        self.assertEqual(worked(shift("2026-03-02", "08:00", "17:00")), 510)
        self.assertEqual(worked(shift("2026-03-02", "08:00", "17:01")), 496)

    def test_short_shifts_are_paid_as_the_minimum(self):
        self.assertEqual(paid(shift("2026-02-02", "08:00", "09:15")), 120)
        self.assertEqual(paid(shift("2026-02-02", "08:00", "12:00")), 240)


class SupplementTest(unittest.TestCase):
    def test_night_is_from_22_to_6(self):
        self.assertEqual(counted("2026-03-02", "21:30", "06:30"), (480, 0, 0))
        self.assertEqual(counted("2026-03-02", "05:00", "23:00"), (120, 0, 0))

    def test_sunday_counts_from_midnight(self):
        self.assertEqual(counted("2026-03-14", "22:00", "06:00"), (480, 360, 0))
        self.assertEqual(counted("2026-03-15", "22:00", "06:00"), (480, 120, 0))

    def test_holiday_on_a_sunday_is_only_a_holiday(self):
        self.assertEqual(counted("2026-03-08", "08:00", "12:00"), (0, 0, 240))

    def test_holiday_counts_by_the_calendar_day(self):
        self.assertEqual(counted("2026-04-02", "20:00", "02:00"), (240, 0, 120))

    def test_the_break_does_not_reduce_the_night(self):
        self.assertEqual(counted("2026-03-02", "22:00", "05:00"), (420, 0, 0))


if __name__ == "__main__":
    unittest.main()
