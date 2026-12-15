class InvoiceRepo:
    def __init__(self, conn):
        self.conn = conn

    def invoice_page(self, account_id, before_id, limit):
        return self.conn.execute(
            "SELECT id, number, issued_at, amount_cents, paid FROM invoices"
            " WHERE account_id = ? AND id < ? ORDER BY id DESC LIMIT ?",
            (account_id, before_id, limit),
        ).fetchall()

    def accounts_with_overdue(self, today):
        return self.conn.execute(
            "SELECT DISTINCT a.id, a.email FROM accounts a"
            " JOIN invoices i ON i.account_id = a.id"
            " WHERE i.paid = 0 AND i.due_at < ?",
            (today,),
        ).fetchall()

    def overdue_for(self, account_id, today):
        return self.conn.execute(
            "SELECT number, due_at, amount_cents FROM invoices"
            " WHERE account_id = ? AND paid = 0 AND due_at < ? ORDER BY due_at",
            (account_id, today),
        ).fetchall()
