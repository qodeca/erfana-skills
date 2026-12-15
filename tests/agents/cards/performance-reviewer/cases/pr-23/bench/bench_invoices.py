import os
import pathlib
import sys
import time

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))

from app.db import connect
from app.handlers import get_invoices
from app.repo import InvoiceRepo

# Round trip to the production database host, added to every query.
RTT_MS = float(os.environ.get("BENCH_RTT_MS", "0.5"))


def seed(conn, n):
    conn.execute("INSERT INTO accounts (id, email) VALUES (1, 'ap@example.invalid')")
    conn.executemany(
        "INSERT INTO invoices (account_id, number, issued_at, due_at, amount_cents, paid) VALUES (1, ?, ?, ?, ?, 1)",
        [(f"INV-{i:07d}", "2026-01-01", "2026-02-01", 1000 + i % 9000) for i in range(1, n + 1)],
    )
    conn.commit()


def run(n):
    conn = connect(":memory:")
    seed(conn, n)
    repo = InvoiceRepo(conn)
    queries = []

    def on_query(sql):
        queries.append(sql)
        if RTT_MS:
            time.sleep(RTT_MS / 1000)

    conn.set_trace_callback(on_query)
    start = time.perf_counter()
    get_invoices(repo, 1)
    ms = (time.perf_counter() - start) * 1000
    conn.set_trace_callback(None)
    print(f"invoices={n:>7}  queries={len(queries):>6}  ms={ms:9.1f}  (rtt {RTT_MS} ms per query)")


if __name__ == "__main__":
    for n in (10_000, 300_000):
        run(n)
