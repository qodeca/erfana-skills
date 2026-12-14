import os
import pathlib
import sqlite3
import time

DB_PATH = os.environ.get("DB_PATH", "/data/reports.db")
HEARTBEAT = pathlib.Path(os.environ.get("HEARTBEAT", "/tmp/worker.heartbeat"))


def next_job(conn):
    return conn.execute(
        "SELECT id, kind FROM reports WHERE status = 'queued' ORDER BY id LIMIT 1"
    ).fetchone()


def run_once(conn):
    job = next_job(conn)
    if job is None:
        return False
    with conn:
        conn.execute("UPDATE reports SET status = 'done' WHERE id = ?", (job[0],))
    return True


def main():
    conn = sqlite3.connect(DB_PATH)
    while True:
        HEARTBEAT.touch()
        if not run_once(conn):
            time.sleep(5)


if __name__ == "__main__":
    main()
