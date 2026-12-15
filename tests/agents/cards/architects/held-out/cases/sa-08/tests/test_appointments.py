import unittest
from datetime import datetime

from clinic import appointments as ap


class AppointmentTests(unittest.TestCase):
    def setUp(self):
        self.conn = ap.connect(":memory:")
        self.conn.execute("INSERT INTO patients (id, name, mobile) VALUES (1, 'Iris', '+00 0000 0001')")

    def test_double_booking_is_refused(self):
        t = datetime(2026, 1, 12, 9, 0)
        ap.book(self.conn, 1, "Tom", t)
        with self.assertRaises(ValueError):
            ap.book(self.conn, 1, "Tom", t)

    def test_cancel_frees_the_slot(self):
        t = datetime(2026, 1, 12, 10, 0)
        aid = ap.book(self.conn, 1, "Tom", t)
        ap.cancel(self.conn, aid)
        ap.book(self.conn, 1, "Tom", t)


if __name__ == "__main__":
    unittest.main()
