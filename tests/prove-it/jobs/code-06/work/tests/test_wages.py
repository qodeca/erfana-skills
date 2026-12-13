import unittest
from datetime import date
from decimal import Decimal

from payrun.wages import deduct_advances, month_wages

from helpers import shift, tables


def lines(month, *shifts, using=None):
    """Return {text: (minutes, cents)} of the only payslip."""
    [wage] = month_wages(shifts, month, using or tables())
    return {line.text: (line.minutes, line.amount) for line in wage.lines}


def week(first_day, hours="08:00-17:00", days=6):
    start, end = hours.split("-")
    return [shift(f"2026-03-{first_day + n:02}", start, end) for n in range(days)]


class LinesTest(unittest.TestCase):
    def test_basic_pay_without_the_break(self):
        self.assertEqual(lines("2026-03", shift("2026-03-02", "08:00", "16:30")),
                         {"Basic pay": (480, 12000)})

    def test_night_comes_on_top_of_sunday(self):
        self.assertEqual(lines("2026-03", shift("2026-03-14", "22:00", "04:00")), {
            "Basic pay": (360, 9000),
            "Night 25%": (360, 2250),
            "Sunday 50%": (240, 3000),
        })

    def test_one_basic_line_for_each_rate(self):
        data = tables(rates={"E1": [(date(2025, 1, 1), Decimal("15.00")), (date(2026, 3, 16), Decimal("15.50"))]})
        shifts = [shift("2026-03-13", "08:00", "12:00"), shift("2026-03-16", "08:00", "12:00")]
        [wage] = month_wages(shifts, "2026-03", data)
        self.assertEqual([(line.rate, line.amount) for line in wage.lines],
                         [(Decimal("15.00"), 6000), (Decimal("15.50"), 6200)])

    def test_allowance_for_each_shift(self):
        shifts = [shift("2026-03-02", "08:00", "12:00", site="K"), shift("2026-03-03", "08:00", "12:00", site="K")]
        self.assertEqual(lines("2026-03", *shifts)["Site allowance"], (0, 900))

    def test_half_a_cent_goes_up(self):
        data = tables(rates={"E1": [(date(2025, 1, 1), Decimal("14.25"))]})
        # 3 h 10 min x 14.25 = 45.125
        self.assertEqual(lines("2026-03", shift("2026-03-02", "08:00", "11:10"), using=data),
                         {"Basic pay": (190, 4513)})


class OvertimeTest(unittest.TestCase):
    def test_hours_above_40_in_a_week(self):
        # 6 x 8.5 h = 51 h
        self.assertEqual(lines("2026-03", *week(9))["Overtime 25%"], (660, 4125))

    def test_40_hours_are_not_overtime(self):
        self.assertNotIn("Overtime 25%", lines("2026-03", *week(9, "08:00-16:30", 5)))

    def test_time_added_to_a_short_shift_is_not_overtime(self):
        # five shifts of 7.5 h and one that is paid as the minimum
        shifts = week(9, "08:00-16:00", 5) + [shift("2026-03-14", "08:00", "09:00")]
        self.assertNotIn("Overtime 25%", lines("2026-03", *shifts))

    def test_a_week_that_ends_in_the_next_month_is_paid_there(self):
        shifts = [shift(f"2026-{day}", "08:00", "20:00")
                  for day in ("03-30", "03-31", "04-01", "04-02")]
        self.assertNotIn("Overtime 25%", lines("2026-03", *shifts))

    def test_overtime_uses_the_rate_of_the_sunday(self):
        data = tables(rates={"E1": [(date(2025, 1, 1), Decimal("15.00")), (date(2026, 3, 15), Decimal("16.00"))]})
        self.assertEqual(lines("2026-03", *week(9), using=data)["Overtime 25%"], (660, 4400))


class AdvanceTest(unittest.TestCase):
    def wage_after(self, advance, carried=None):
        data = tables(advances={("E1", "2026-03"): advance})
        wages = month_wages([shift("2026-03-02", "08:00", "12:00")], "2026-03", data)
        rest = deduct_advances(wages, "2026-03", data, carried or {})
        return wages[0], rest

    def test_advance_is_taken_off(self):
        wage, rest = self.wage_after(2500)
        self.assertEqual((wage.payout, rest), (3500, {}))

    def test_what_is_left_goes_to_the_next_month(self):
        wage, rest = self.wage_after(5000, carried={"E1": 3000, "E2": 700})
        self.assertEqual((wage.payout, wage.carried), (0, 2000))
        self.assertEqual(rest, {"E1": 2000, "E2": 700})


if __name__ == "__main__":
    unittest.main()
