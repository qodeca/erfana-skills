from datetime import date, timedelta

LOAN_DAYS = 21


class NotAvailable(Exception):
    pass


def is_on_loan(conn, book_id):
    row = conn.execute(
        "SELECT 1 FROM loans WHERE book_id = ? AND returned_on IS NULL", (book_id,)
    ).fetchone()
    return row is not None


def lend(conn, book_id, member_id, today=None):
    today = today or date.today()
    if is_on_loan(conn, book_id):
        raise NotAvailable(f"book {book_id} is on loan")
    cur = conn.execute(
        "INSERT INTO loans (book_id, member_id, lent_on, due_on) VALUES (?, ?, ?, ?)",
        (book_id, member_id, today.isoformat(), (today + timedelta(days=LOAN_DAYS)).isoformat()),
    )
    conn.commit()
    return cur.lastrowid


def return_book(conn, book_id, today=None):
    today = today or date.today()
    conn.execute(
        "UPDATE loans SET returned_on = ? WHERE book_id = ? AND returned_on IS NULL",
        (today.isoformat(), book_id),
    )
    conn.commit()
