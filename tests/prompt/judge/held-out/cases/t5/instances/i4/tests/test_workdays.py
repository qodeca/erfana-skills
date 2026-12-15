import datetime
import unittest

from util.workdays import business_days

D = datetime.date


class BusinessDays(unittest.TestCase):
    def test_week_with_holiday(self):
        self.assertEqual(business_days(D(2026, 11, 9), D(2026, 11, 13)), 4)

    def test_year_end(self):
        self.assertEqual(business_days(D(2026, 12, 28), D(2027, 1, 8)), 8)
