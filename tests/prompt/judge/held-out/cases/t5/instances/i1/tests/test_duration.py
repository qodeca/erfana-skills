import unittest

from util.duration import parse_duration


class ParseDuration(unittest.TestCase):
    def test_seconds(self):
        self.assertEqual(parse_duration("45s"), 45)

    def test_hours_and_minutes(self):
        self.assertEqual(parse_duration("1h30m"), 5400)

    def test_all_units(self):
        self.assertEqual(parse_duration("1h5m20s"), 3920)

    def test_rejects_garbage(self):
        with self.assertRaises(ValueError):
            parse_duration("soon")
