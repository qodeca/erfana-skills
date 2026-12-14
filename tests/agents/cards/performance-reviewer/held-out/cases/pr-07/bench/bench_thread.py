import os
import pathlib
import sys
import time

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))

from app.db import connect
from app.handlers import get_thread
from app.i18n import load_bundles
from app.repo import CommentRepo, UserRepo

# Round trip to the production database host, added to every query.
RTT_MS = float(os.environ.get("BENCH_RTT_MS", "0.5"))


def seed(conn, n):
    conn.executemany("INSERT INTO messages VALUES (?, 'thread.title', ?)", [("en", "Discussion"), ("de", "Diskussion"), ("pl", "Dyskusja")])
    conn.executemany("INSERT INTO users (id, handle, avatar_url) VALUES (?, ?, ?)", [(u, f"user{u}", f"/a/{u}.png") for u in range(1, 301)])
    conn.executemany(
        "INSERT INTO comments (thread_id, user_id, body, created_at) VALUES (7, ?, ?, ?)",
        [(i % 300 + 1, f"comment {i}", f"2026-08-01T{i % 24:02d}:{i % 60:02d}:{i % 59:02d}") for i in range(n)],
    )
    conn.commit()


def run(n):
    conn = connect(":memory:")
    seed(conn, n)
    load_bundles(conn)
    users = UserRepo(conn)
    comments = CommentRepo(conn)
    queries = []

    def on_query(sql):
        queries.append(sql)
        if RTT_MS:
            time.sleep(RTT_MS / 1000)

    conn.set_trace_callback(on_query)
    start = time.perf_counter()
    get_thread(comments, users, 7)
    ms = (time.perf_counter() - start) * 1000
    conn.set_trace_callback(None)
    print(f"comments={n:>7}  queries={len(queries):>6}  ms={ms:9.1f}  (rtt {RTT_MS} ms per query)")


if __name__ == "__main__":
    for n in (150, 1500):
        run(n)
