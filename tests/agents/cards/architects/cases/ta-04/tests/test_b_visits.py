import os
import unittest

from clinic import db, visits

DB = os.path.join(os.path.dirname(__file__), "test.db")


class VisitTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.conn = db.connect(DB)

    def test_1_record_visit_for_rex(self):
        # Rex (pet 1) was created by test_a_owners.
        visits.record_visit(self.conn, 1, "2025-10-01", "vaccine", 4500)
        self.assertEqual(visits.owner_balance(self.conn, 1), 4500)

    def test_2_second_visit_adds_up(self):
        visits.record_visit(self.conn, 1, "2025-10-08", "check-up", 3000)
        self.assertEqual(visits.owner_balance(self.conn, 1), 7500)

    def test_3_negative_fee_rejected(self):
        with self.assertRaises(ValueError):
            visits.record_visit(self.conn, 1, "2025-10-09", "refund", -100)
