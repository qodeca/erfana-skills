import os
import pathlib
import sys
import time

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))

from app.db import connect
from app.handlers import list_open
from app.startup import warm_queue_ids

# Round trip to the production database host, added to every query.
RTT_MS = float(os.environ.get("BENCH_RTT_MS", "0.5"))


def seed(conn, n):
    conn.executemany("INSERT INTO queues (id, name) VALUES (?, ?)", [(1, "support"), (2, "billing"), (3, "sales")])
    conn.executemany("INSERT INTO tags (id, name) VALUES (?, ?)", [(t, f"tag-{t}") for t in range(1, 31)])
    conn.executemany(
        "INSERT INTO tickets (id, queue_id, subject, status, opened_at) VALUES (?, 1, ?, 'open', ?)",
        [(i, f"Ticket {i}", f"2026-06-{i % 28 + 1:02d}") for i in range(1, n + 1)],
    )
    conn.executemany(
        "INSERT INTO ticket_tags (ticket_id, tag_id) VALUES (?, ?)",
        [(i, (i + k) % 30 + 1) for i in range(1, n + 1) for k in range(2)],
    )
    conn.commit()


def run(n):
    conn = connect(":memory:")
    seed(conn, n)
    warm_queue_ids(conn)
    queries = []

    def on_query(sql):
        queries.append(sql)
        if RTT_MS:
            time.sleep(RTT_MS / 1000)

    conn.set_trace_callback(on_query)
    start = time.perf_counter()
    list_open(conn, "support")
    ms = (time.perf_counter() - start) * 1000
    conn.set_trace_callback(None)
    print(f"open_tickets={n:>7}  queries={len(queries):>6}  ms={ms:9.1f}  (rtt {RTT_MS} ms per query)")


if __name__ == "__main__":
    for n in (300, 3000):
        run(n)
