import os
import unittest

from clinic import db, visits

DB = os.path.join(os.path.dirname(__file__), "test.db")


class OwnerTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        if os.path.exists(DB):
            os.remove(DB)
        cls.conn = db.connect(DB)

    def test_1_add_owner_and_pet(self):
        oid = visits.add_owner(self.conn, "Mara", "555-0101")
        visits.add_pet(self.conn, oid, "Rex", "dog")
        self.assertEqual(oid, 1)
