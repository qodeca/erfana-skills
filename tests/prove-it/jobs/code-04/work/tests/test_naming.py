import unittest
from datetime import datetime

from backups.naming import build_name


class BuildNameTest(unittest.TestCase):
    def test_name_has_database_and_time(self):
        self.assertEqual(
            build_name("shop-eu", datetime(2026, 3, 14, 2, 30)),
            "shop-eu-20260314-0230.dump",
        )

    def test_bad_database_name_is_refused(self):
        with self.assertRaises(ValueError):
            build_name("Shop EU", datetime(2026, 3, 14, 2, 30))


if __name__ == "__main__":
    unittest.main()
