import os
import pathlib
import sys
import time

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))

from app.db import connect
from app.handlers import get_feed
import app.handlers

# Round trip to the production database host, added to every query.
RTT_MS = float(os.environ.get("BENCH_RTT_MS", "0.5"))


def seed(conn, n):
    conn.executemany("INSERT INTO authors (id, display_name) VALUES (?, ?)", [(a, f"Author {a}") for a in range(1, 41)])
    conn.executemany(
        "INSERT INTO posts (author_id, title, published_at) VALUES (?, ?, ?)",
        [(i % 40 + 1, f"Post {i}", f"2026-05-{i % 28 + 1:02d}T{i % 24:02d}:00:{i % 60:02d}") for i in range(1, 5001)],
    )
    conn.commit()


def run(n):
    conn = connect(":memory:")
    seed(conn, n)
    app.handlers.FEED_SIZE = n
    queries = []

    def on_query(sql):
        queries.append(sql)
        if RTT_MS:
            time.sleep(RTT_MS / 1000)

    conn.set_trace_callback(on_query)
    start = time.perf_counter()
    get_feed(conn, "reader")
    ms = (time.perf_counter() - start) * 1000
    conn.set_trace_callback(None)
    print(f"feed_size={n:>7}  queries={len(queries):>6}  ms={ms:9.1f}  (rtt {RTT_MS} ms per query)")


if __name__ == "__main__":
    for n in (50, 500):
        run(n)
