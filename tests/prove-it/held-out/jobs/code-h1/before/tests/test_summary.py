import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from tests.helpers import HEADER, run


class SummaryTest(unittest.TestCase):
    def test_one_line_per_sensor(self):
        code, out, _ = run(
            "summary",
            HEADER
            + "2026-03-04T10:00:00Z,rear,4.0\n"
            + "2026-03-04T10:00:00Z,front,5.0\n"
            + "2026-03-04T10:05:00Z,front,6.5\n",
        )
        self.assertEqual(code, 0)
        self.assertEqual(
            out,
            "sensor,readings,min,max,mean\n"
            "front,2,5.0,6.5,5.75\n"
            "rear,1,4.0,4.0,4.00\n",
        )

    def test_bad_temperature_is_an_error(self):
        code, out, err = run("summary", HEADER + "2026-03-04T10:00:00Z,rear,warm\n")
        self.assertEqual((code, out), (2, ""))
        self.assertIn("line 2", err)

    def test_time_without_offset_is_an_error(self):
        code, _, err = run("summary", HEADER + "2026-03-04T10:00:00,rear,4.0\n")
        self.assertEqual(code, 2)
        self.assertIn("no offset", err)


if __name__ == "__main__":
    unittest.main()
