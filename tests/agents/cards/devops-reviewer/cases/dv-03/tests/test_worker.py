import sqlite3
import unittest

from worker.main import run_once


class WorkerTest(unittest.TestCase):
    def test_marks_job_done(self):
        conn = sqlite3.connect(":memory:")
        conn.execute("CREATE TABLE reports (id INTEGER PRIMARY KEY, kind TEXT, status TEXT)")
        conn.execute("INSERT INTO reports (kind, status) VALUES ('daily', 'queued')")
        self.assertTrue(run_once(conn))
        self.assertEqual(conn.execute("SELECT status FROM reports").fetchone()[0], "done")
        self.assertFalse(run_once(conn))


if __name__ == "__main__":
    unittest.main()
