import os
import pathlib
import sys
import time

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))

from app.db import connect
from app.handlers import get_category
from app.repo import CatalogRepo

# Round trip to the production database host, added to every query.
RTT_MS = float(os.environ.get("BENCH_RTT_MS", "0.5"))


def seed(conn, n):
    conn.execute("INSERT INTO categories (id, slug) VALUES (1, 'shoes')")
    conn.executemany(
        "INSERT INTO products (sku, category_id, name, price_cents) VALUES (?, 1, ?, ?)",
        [(f"SH-{i:05d}", f"Shoe {i}", 3000 + i % 7000) for i in range(n)],
    )
    conn.executemany(
        "INSERT INTO stock (sku, warehouse, qty) VALUES (?, ?, ?)",
        [(f"SH-{i:05d}", w, (i + len(w)) % 4) for i in range(n) for w in ("north", "south")],
    )
    conn.commit()


def run(n):
    conn = connect(":memory:")
    seed(conn, n)
    repo = CatalogRepo(conn)
    queries = []

    def on_query(sql):
        queries.append(sql)
        if RTT_MS:
            time.sleep(RTT_MS / 1000)

    conn.set_trace_callback(on_query)
    start = time.perf_counter()
    get_category(repo, "shoes")
    ms = (time.perf_counter() - start) * 1000
    conn.set_trace_callback(None)
    print(f"products={n:>7}  queries={len(queries):>6}  ms={ms:9.1f}  (rtt {RTT_MS} ms per query)")


if __name__ == "__main__":
    for n in (100, 1000):
        run(n)
