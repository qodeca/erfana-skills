import os
import pathlib
import sys
import time

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))

from app.db import connect
from app.handlers import get_library

# Round trip to the production database host, added to every query.
RTT_MS = float(os.environ.get("BENCH_RTT_MS", "0.5"))


def seed(conn, n):
    conn.executemany(
        "INSERT INTO playlists (id, owner_id, name, updated_at) VALUES (?, 1, ?, ?)",
        [(i, f"Mix {i}", f"2026-09-{i % 28 + 1:02d}") for i in range(1, n + 1)],
    )
    conn.executemany(
        "INSERT INTO playlist_tracks (playlist_id, position, track_id) VALUES (?, ?, ?)",
        [(i, k, i * 100 + k) for i in range(1, n + 1) for k in range(25)],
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
    get_library(conn, 1)
    ms = (time.perf_counter() - start) * 1000
    conn.set_trace_callback(None)
    print(f"playlists={n:>7}  queries={len(queries):>6}  ms={ms:9.1f}  (rtt {RTT_MS} ms per query)")


if __name__ == "__main__":
    for n in (80, 800):
        run(n)
