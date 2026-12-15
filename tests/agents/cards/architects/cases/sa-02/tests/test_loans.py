import unittest
from datetime import date

from library.db import connect
from library.loans import NotAvailable, lend, return_book, is_on_loan


class LoanTests(unittest.TestCase):
    def setUp(self):
        self.conn = connect(":memory:")
        self.conn.execute("INSERT INTO books (id, title, branch) VALUES (1, 'Solaris', 'North')")
        self.conn.execute("INSERT INTO members (id, name) VALUES (7, 'Ada'), (8, 'Ben')")

    def test_lend_sets_due_date(self):
        loan_id = lend(self.conn, 1, 7, today=date(2025, 1, 1))
        row = self.conn.execute("SELECT due_on FROM loans WHERE id = ?", (loan_id,)).fetchone()
        self.assertEqual(row["due_on"], "2025-01-22")

    def test_cannot_lend_a_book_on_loan(self):
        lend(self.conn, 1, 7)
        with self.assertRaises(NotAvailable):
            lend(self.conn, 1, 8)

    def test_return_frees_the_book(self):
        lend(self.conn, 1, 7)
        return_book(self.conn, 1)
        self.assertFalse(is_on_loan(self.conn, 1))


if __name__ == "__main__":
    unittest.main()
