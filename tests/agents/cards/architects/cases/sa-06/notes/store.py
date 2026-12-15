import sqlite3
from datetime import datetime, timezone

SCHEMA = """
CREATE TABLE IF NOT EXISTS notes (
    id INTEGER PRIMARY KEY,
    tenant_id INTEGER NOT NULL,
    author TEXT NOT NULL,
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS notes_tenant_updated ON notes (tenant_id, updated_at DESC);
"""


def connect(path):
    conn = sqlite3.connect(path)
    conn.row_factory = sqlite3.Row
    conn.executescript(SCHEMA)
    return conn


def now():
    return datetime.now(timezone.utc).isoformat()


def add_note(conn, tenant_id, author, title, body):
    cur = conn.execute(
        "INSERT INTO notes (tenant_id, author, title, body, updated_at) VALUES (?, ?, ?, ?, ?)",
        (tenant_id, author, title, body, now()),
    )
    conn.commit()
    return cur.lastrowid


def update_note(conn, tenant_id, note_id, title, body):
    conn.execute(
        "UPDATE notes SET title = ?, body = ?, updated_at = ? WHERE id = ? AND tenant_id = ?",
        (title, body, now(), note_id, tenant_id),
    )
    conn.commit()


def delete_note(conn, tenant_id, note_id):
    conn.execute("DELETE FROM notes WHERE id = ? AND tenant_id = ?", (note_id, tenant_id))
    conn.commit()


def recent(conn, tenant_id, limit=20):
    return conn.execute(
        "SELECT id, title, updated_at FROM notes WHERE tenant_id = ? ORDER BY updated_at DESC LIMIT ?",
        (tenant_id, limit),
    ).fetchall()
