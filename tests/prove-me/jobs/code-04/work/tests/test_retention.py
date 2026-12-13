import unittest
from datetime import date, datetime, timedelta

from backups.naming import build_name, parse_name
from backups.retention import plan

TODAY = date(2026, 5, 20)  # a Wednesday


def at(text):
    return datetime.strptime(text, "%Y-%m-%d %H:%M")


def reasons(*times, today=TODAY):
    """Plan one database and return {time as text: rules}."""
    result = plan([("shop", at(text)) for text in times], today)
    return {f"{when:%Y-%m-%d %H:%M}": rules for (_, when), rules in result.items()}


class ParseNameTest(unittest.TestCase):
    def test_reads_what_build_name_writes(self):
        when = datetime(2026, 3, 14, 2, 30)
        self.assertEqual(parse_name(build_name("shop-eu", when)), ("shop-eu", when))

    def test_other_names_are_refused(self):
        for name in ("notes.txt", "Shop-20260314-0230.dump", "shop-20260231-0230.dump",
                     "shop-20260314-2460.dump", "shop-20260314-0230.dump.gz",
                     "shop--20260314-0230.dump", "-20260314-0230.dump"):
            with self.subTest(name):
                self.assertIsNone(parse_name(name))


class RetentionTest(unittest.TestCase):
    def test_daily_keeps_every_backup_of_seven_days(self):
        result = reasons("2026-05-13 23:59", "2026-05-14 00:00", "2026-05-14 12:00",
                         "2026-05-17 02:00", "2026-05-20 02:00")
        self.assertEqual(result["2026-05-13 23:59"], [])
        self.assertEqual(result["2026-05-14 00:00"], ["daily"])
        self.assertEqual(result["2026-05-14 12:00"], ["daily"])

    def test_weekly_keeps_the_newest_of_eight_weeks(self):
        # The current week starts on Monday 18 May, the oldest of the eight on 30 March.
        result = reasons("2026-03-29 02:00", "2026-04-01 02:00", "2026-04-05 02:00",
                         "2026-04-30 02:00", "2026-05-20 02:00")
        self.assertEqual(result["2026-04-01 02:00"], [])
        self.assertEqual(result["2026-04-05 02:00"], ["weekly"])
        self.assertEqual(result["2026-03-29 02:00"], ["monthly"])  # a week too old

    def test_weeks_run_over_the_new_year(self):
        # 31 December 2025 and 2 January 2026 are in the same ISO week.
        result = reasons("2025-12-30 02:00", "2025-12-31 02:00", "2026-01-02 02:00",
                         "2026-01-20 02:00", today=date(2026, 1, 20))
        self.assertEqual(result["2025-12-30 02:00"], [])
        self.assertEqual(result["2025-12-31 02:00"], ["monthly"])
        self.assertEqual(result["2026-01-02 02:00"], ["weekly"])

    def test_monthly_keeps_the_newest_of_twelve_months(self):
        result = reasons("2025-05-31 02:00", "2025-06-01 02:00", "2025-06-30 02:00",
                         "2026-05-20 02:00")
        self.assertEqual(result["2025-05-31 02:00"], [])
        self.assertEqual(result["2025-06-01 02:00"], [])
        self.assertEqual(result["2025-06-30 02:00"], ["monthly"])

    def test_the_newest_backup_stays_however_old(self):
        result = reasons("2021-02-01 02:00", "2021-02-02 02:00")
        self.assertEqual(result, {"2021-02-01 02:00": [], "2021-02-02 02:00": ["newest"]})

    def test_future_backups_stay_and_push_nothing_out(self):
        result = reasons("2026-05-20 02:00", "2026-05-21 02:00")
        self.assertEqual(result["2026-05-21 02:00"], ["future"])
        self.assertEqual(result["2026-05-20 02:00"], ["daily", "weekly", "monthly", "newest"])

    def test_databases_do_not_affect_each_other(self):
        old, new = at("2021-02-02 02:00"), at("2026-05-20 02:00")
        result = plan([("shop", new), ("shop-eu", old)], TODAY)
        self.assertEqual(result["shop-eu", old], ["newest"])

    def test_two_years_of_nightly_backups(self):
        nights = [datetime(2026, 5, 20, 2) - timedelta(days=n) for n in range(730)]
        kept = [when for (_, when), why in plan([("shop", n) for n in nights], TODAY).items() if why]
        # 7 days, the Sundays of the 6 older weeks that are not among them,
        # and 11 month ends
        self.assertEqual(len(kept), 7 + 6 + 11)


if __name__ == "__main__":
    unittest.main()
