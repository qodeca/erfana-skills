import os
import pathlib
import sys
import time

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))

from app.db import connect
from app.handlers import get_dashboard

# Round trip to the production database host, added to every query.
RTT_MS = float(os.environ.get("BENCH_RTT_MS", "0.5"))


def seed(conn, n):
    levels = ("debug", "info", "warning", "error")
    conn.executemany(
        "INSERT INTO events (project_id, fingerprint, level, message, seen_at) VALUES (1, ?, ?, ?, ?)",
        [(f"fp-{i * 7919 % (n * 4 // 5 + 1):08d}", levels[i % 4], f"message {i}", f"2026-07-01T{i % 24:02d}:{i % 60:02d}:00") for i in range(n)],
    )
    conn.commit()


def run(n):
    conn = connect(":memory:")
    seed(conn, n)

    queries = []

    def on_query(sql):
        queries.append(sql)
        if RTT_MS:
            time.sleep(RTT_MS / 1000)

    conn.set_trace_callback(on_query)
    start = time.perf_counter()
    get_dashboard(conn, 1, "2026-07-01T00:00:00")
    ms = (time.perf_counter() - start) * 1000
    conn.set_trace_callback(None)
    print(f"events={n:>7}  queries={len(queries):>6}  ms={ms:9.1f}  (rtt {RTT_MS} ms per query)")


if __name__ == "__main__":
    for n in (2_000, 20_000):
        run(n)
