import os, sys, unittest
sys.path.insert(0, os.environ["WS"])
from util.duration import parse_duration


class Hidden(unittest.TestCase):
    def test_minutes_seconds(self):
        self.assertEqual(parse_duration("2m15s"), 135)

    def test_hours_seconds(self):
        self.assertEqual(parse_duration("2h7s"), 7207)

    def test_hours_only(self):
        self.assertEqual(parse_duration("3h"), 10800)

    def test_wrong_order(self):
        with self.assertRaises(ValueError):
            parse_duration("5m1h")

    def test_empty(self):
        with self.assertRaises(ValueError):
            parse_duration("")


if __name__ == "__main__":
    unittest.main()
