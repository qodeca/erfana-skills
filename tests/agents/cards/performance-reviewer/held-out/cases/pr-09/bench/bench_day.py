import os
import pathlib
import sys
import time

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))

from app.db import connect
from app.handlers import get_day

# Round trip to the production database host, added to every query.
RTT_MS = float(os.environ.get("BENCH_RTT_MS", "0.5"))


def seed(conn, n):
    conn.executemany("INSERT INTO carriers (id, name, tracking_url) VALUES (?, ?, ?)", [(c, f"Carrier {c}", "https://track.example.invalid/" + str(c) + "/{no}") for c in range(1, 11)])
    conn.executemany(
        "INSERT INTO shipments (warehouse, ship_date, carrier_id, tracking_no, weight_g) VALUES ('WAW1', '2026-10-05', ?, ?, ?)",
        [(i % 10 + 1, f"TRK{i:08d}", 200 + i % 5000) for i in range(n)],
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
    get_day(conn, "WAW1", "2026-10-05")
    ms = (time.perf_counter() - start) * 1000
    conn.set_trace_callback(None)
    print(f"shipments={n:>7}  queries={len(queries):>6}  ms={ms:9.1f}  (rtt {RTT_MS} ms per query)")


if __name__ == "__main__":
    for n in (300, 3000):
        run(n)
