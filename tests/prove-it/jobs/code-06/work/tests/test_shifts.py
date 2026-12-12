import tempfile
import unittest
from datetime import date
from pathlib import Path

from payrun.shifts import Mistakes, load_shifts

from helpers import employee, shift, tables


class ShiftTest(unittest.TestCase):
    def test_end_before_start_is_on_the_next_day(self):
        night = shift("2026-03-31", "22:00", "06:00")
        self.assertEqual(night.finish.isoformat(), "2026-04-01T06:00:00")
        self.assertEqual((night.day, night.month), (date(2026, 3, 31), "2026-03"))

    def test_week_ends_on_sunday(self):
        self.assertEqual(shift("2026-03-02", "08:00", "12:00").sunday, date(2026, 3, 8))
        self.assertEqual(shift("2026-03-08", "08:00", "12:00").sunday, date(2026, 3, 8))


class LoadTest(unittest.TestCase):
    def load(self, *rows, using=None):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "shifts.csv"
            path.write_text("\n".join(["date,start,end,employee,site", *rows]) + "\n", encoding="utf-8")
            return load_shifts(path, using or tables())

    def mistakes(self, *rows, using=None):
        with self.assertRaises(Mistakes) as caught:
            self.load(*rows, using=using)
        return caught.exception.found

    def test_shifts_are_sorted(self):
        shifts = self.load("2026-03-03,08:00,12:00,E1,A", "2026-03-02,08:00,12:00,E2,K")
        self.assertEqual([s.employee for s in shifts], ["E2", "E1"])

    def test_every_mistake_is_named(self):
        found = self.mistakes(
            "2026-03-02,08:00,12:00,E1,A",
            "2026-02-30,08:00,12:00,E1,A",
            "2026-03-02,8:00,12:00,E1,A",
            "2026-03-02,08:00,24:00,E1,A",
            "2026-03-02,08:00,08:00,E1,A",
            "2026-03-02,08:00,12:00,E9,A",
            "2026-03-02,08:00,12:00,E1,Z",
            "2026-03-02,08:00,,E1,A",
            "2026-03-02,11:00,13:00,E1,A",
        )
        self.assertEqual([line for line, _ in found], [3, 4, 5, 6, 7, 8, 9, 10])
        self.assertIn("overlaps with line 2", found[-1][1])

    def test_employment_dates(self):
        data = tables(employees={"E1": employee(start=date(2026, 3, 2), end=date(2026, 3, 3))})
        found = self.mistakes(
            "2026-03-01,08:00,12:00,E1,A",
            "2026-03-02,08:00,12:00,E1,A",
            "2026-03-03,08:00,12:00,E1,A",
            "2026-03-04,08:00,12:00,E1,A",
            using=data,
        )
        self.assertEqual([line for line, _ in found], [2, 5])

    def test_overlaps(self):
        found = self.mistakes(
            "2026-03-02,06:00,14:00,E1,A",
            "2026-03-02,07:00,08:00,E1,A",
            "2026-03-02,13:59,15:00,E1,A",
            "2026-03-02,15:00,16:00,E1,A",
            "2026-03-02,07:00,08:00,E2,A",
        )
        self.assertEqual([line for line, _ in found], [3, 4])


if __name__ == "__main__":
    unittest.main()
