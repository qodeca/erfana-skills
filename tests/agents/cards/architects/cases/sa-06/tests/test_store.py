import unittest

from notes import store


class StoreTests(unittest.TestCase):
    def setUp(self):
        self.conn = store.connect(":memory:")

    def test_recent_is_per_tenant(self):
        store.add_note(self.conn, 1, "ana", "Plan", "Q3 plan")
        store.add_note(self.conn, 2, "bo", "Secret", "other company")
        titles = [r["title"] for r in store.recent(self.conn, 1)]
        self.assertEqual(titles, ["Plan"])

    def test_update_needs_the_right_tenant(self):
        nid = store.add_note(self.conn, 1, "ana", "Plan", "v1")
        store.update_note(self.conn, 2, nid, "Hacked", "x")
        row = self.conn.execute("SELECT title FROM notes WHERE id = ?", (nid,)).fetchone()
        self.assertEqual(row["title"], "Plan")


if __name__ == "__main__":
    unittest.main()
