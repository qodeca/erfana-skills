import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from tests.helpers import HEADER, run

COLUMNS = "sensor,start,end,minutes,peak\n"


def log(*rows):
    """Build a log body from (clock, sensor, celsius) on one day, in UTC."""
    return HEADER + "".join(
        f"2026-03-04T{clock}:00Z,{sensor},{celsius}\n" for clock, sensor, celsius in rows
    )


def excursions(body, low="2", high="8", grace="10"):
    return run("excursions", body, "--low", low, "--high", high, "--grace", grace)


class ExcursionTest(unittest.TestCase):
    def check(self, body, *lines, **options):
        code, out, err = excursions(body, **options)
        self.assertEqual(out, COLUMNS + "".join(line + "\n" for line in lines))
        self.assertEqual(code, 1 if lines else 0)
        self.assertEqual(err, "")

    def test_rule_1_limits_are_in_range(self):
        self.check(log(("10:00", "rear", "8.0"), ("10:20", "rear", "2.0")), grace="0")
        self.check(
            log(("10:00", "rear", "8.1"), ("10:20", "rear", "8.0")),
            "rear,2026-03-04T10:00:00Z,2026-03-04T10:20:00Z,20,8.1",
        )
        self.check(
            log(("10:00", "rear", "1.9"), ("10:20", "rear", "2.0")),
            "rear,2026-03-04T10:00:00Z,2026-03-04T10:20:00Z,20,1.9",
        )

    def test_rule_2_ends_at_the_next_reading_in_range(self):
        self.check(
            log(
                ("10:00", "rear", "5.0"),
                ("10:05", "rear", "8.6"),
                ("10:10", "rear", "9.4"),
                ("10:25", "rear", "7.0"),
                ("10:30", "rear", "6.0"),
            ),
            "rear,2026-03-04T10:05:00Z,2026-03-04T10:25:00Z,20,9.4",
        )

    def test_rule_2_ends_at_the_last_reading_when_never_back(self):
        self.check(
            log(("10:00", "rear", "9.0"), ("10:15", "rear", "9.5")),
            "rear,2026-03-04T10:00:00Z,2026-03-04T10:15:00Z,15,9.5",
        )

    def test_rule_2_rows_out_of_time_order(self):
        self.check(
            log(
                ("10:10", "rear", "9.0"),
                ("10:25", "rear", "5.0"),
                ("10:00", "front", "9.2"),
                ("10:15", "front", "5.0"),
            ),
            "front,2026-03-04T10:00:00Z,2026-03-04T10:15:00Z,15,9.2",
            "rear,2026-03-04T10:10:00Z,2026-03-04T10:25:00Z,15,9.0",
        )

    def test_rule_3_grace(self):
        body = log(("10:00", "rear", "9.0"), ("10:10", "rear", "5.0"))
        line = "rear,2026-03-04T10:00:00Z,2026-03-04T10:10:00Z,10,9.0"
        self.check(body, line, grace="10")
        self.check(body, grace="11")

    def test_rule_4_hole_splits_the_run(self):
        self.check(
            log(
                ("10:00", "rear", "9.0"),
                ("10:15", "rear", "9.1"),
                ("11:00", "rear", "9.3"),
                ("11:20", "rear", "5.0"),
            ),
            "rear,2026-03-04T10:00:00Z,2026-03-04T10:15:00Z,15,9.1",
            "rear,2026-03-04T11:00:00Z,2026-03-04T11:20:00Z,20,9.3",
        )

    def test_rule_5_times_are_utc_and_minutes_round_down(self):
        body = (
            HEADER
            + "2026-03-04T10:00:00+01:00,rear,9.04\n"
            + "2026-03-04T09:12:50Z,rear,5.0\n"
        )
        self.check(body, "rear,2026-03-04T09:00:00Z,2026-03-04T09:12:50Z,12,9.0")

    def test_rule_5_peak_too_warm_and_too_cold(self):
        self.check(
            log(
                ("10:00", "rear", "8.5"),
                ("10:05", "rear", "11.2"),
                ("10:10", "rear", "5.0"),
                ("10:15", "rear", "1.0"),
                ("10:20", "rear", "-0.4"),
                ("10:25", "rear", "5.0"),
            ),
            "rear,2026-03-04T10:00:00Z,2026-03-04T10:10:00Z,10,11.2",
            "rear,2026-03-04T10:15:00Z,2026-03-04T10:25:00Z,10,-0.4",
        )

    def test_rule_5_frozen_range(self):
        self.check(
            log(("10:00", "rear", "-17.2"), ("10:20", "rear", "-19.0")),
            "rear,2026-03-04T10:00:00Z,2026-03-04T10:20:00Z,20,-17.2",
            low="-25",
            high="-18",
        )

    def test_rule_6_sorted_by_start_then_sensor(self):
        self.check(
            log(
                ("10:10", "axle", "9.0"),
                ("10:25", "axle", "5.0"),
                ("10:00", "rear", "9.0"),
                ("10:00", "front", "9.0"),
                ("10:15", "rear", "5.0"),
                ("10:15", "front", "5.0"),
            ),
            "front,2026-03-04T10:00:00Z,2026-03-04T10:15:00Z,15,9.0",
            "rear,2026-03-04T10:00:00Z,2026-03-04T10:15:00Z,15,9.0",
            "axle,2026-03-04T10:10:00Z,2026-03-04T10:25:00Z,15,9.0",
        )

    def test_rule_6_header_only_when_nothing_to_report(self):
        self.check(HEADER)

    def test_rule_7_bad_input(self):
        good = log(("10:00", "rear", "5.0"))
        for body, options in (
            ("time,sensor\n", {}),
            (log(("10:00", "rear", "warm")), {}),
            (good, {"grace": "-1"}),
            (good, {"grace": "2.5"}),
            (good, {"low": "9"}),
            (good, {"high": "nan"}),
        ):
            with self.subTest(body=body, options=options):
                code, out, err = excursions(body, **options)
                self.assertEqual((code, out), (2, ""))
                self.assertNotEqual(err, "")


if __name__ == "__main__":
    unittest.main()
