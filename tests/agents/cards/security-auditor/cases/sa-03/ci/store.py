import os
import sqlite3

DB_PATH = os.environ.get("CI_DB", "/srv/ci/jobs.db")


def _conn():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute(
        "CREATE TABLE IF NOT EXISTS jobs (id INTEGER PRIMARY KEY, pr INTEGER, sha TEXT,"
        " state TEXT DEFAULT 'running', code INTEGER, log TEXT)"
    )
    return conn


def create_job(pr, sha):
    with _conn() as conn:
        return conn.execute("INSERT INTO jobs (pr, sha) VALUES (?, ?)", (pr, sha)).lastrowid


def finish_job(job_id, code, log):
    with _conn() as conn:
        conn.execute(
            "UPDATE jobs SET state = ?, code = ?, log = ? WHERE id = ?",
            ("passed" if code == 0 else "failed", code, log, job_id),
        )


def recent(limit):
    with _conn() as conn:
        rows = conn.execute("SELECT id, pr, sha, state FROM jobs ORDER BY id DESC LIMIT ?", (limit,))
        return [dict(r) for r in rows]


def get(job_id):
    with _conn() as conn:
        row = conn.execute("SELECT id, pr, sha, state, code FROM jobs WHERE id = ?", (job_id,)).fetchone()
        return dict(row) if row else None
