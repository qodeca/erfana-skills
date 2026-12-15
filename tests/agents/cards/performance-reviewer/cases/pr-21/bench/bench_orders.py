import os
import pathlib
import sys
import time

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))

from app.db import connect
from app.handlers import get_customer_orders
from app.rates import load_rates
from app.repo import OrderRepo

# Round trip to the production database host, added to every query.
RTT_MS = float(os.environ.get("BENCH_RTT_MS", "0.5"))


def seed(conn, n):
    conn.executemany("INSERT INTO fx_rates VALUES (?, ?)", [("EUR", 1.0), ("USD", 0.92), ("PLN", 0.23)])
    conn.executemany(
        "INSERT INTO orders (id, customer_id, placed_at, currency) VALUES (?, 1, ?, ?)",
        [(i, f"2026-{i % 12 + 1:02d}-{i % 28 + 1:02d}", ("EUR", "USD", "PLN")[i % 3]) for i in range(1, n + 1)],
    )
    conn.executemany(
        "INSERT INTO order_items (order_id, sku, qty, unit_price_cents) VALUES (?, ?, ?, ?)",
        [(i, f"SKU-{i}-{k}", k + 1, 499) for i in range(1, n + 1) for k in range(3)],
    )
    conn.commit()


def run(n):
    conn = connect(":memory:")
    seed(conn, n)
    repo = OrderRepo(conn)
    load_rates(repo)
    queries = []

    def on_query(sql):
        queries.append(sql)
        if RTT_MS:
            time.sleep(RTT_MS / 1000)

    conn.set_trace_callback(on_query)
    start = time.perf_counter()
    get_customer_orders(repo, 1)
    ms = (time.perf_counter() - start) * 1000
    conn.set_trace_callback(None)
    print(f"orders={n:>7}  queries={len(queries):>6}  ms={ms:9.1f}  (rtt {RTT_MS} ms per query)")


if __name__ == "__main__":
    for n in (200, 2000):
        run(n)
