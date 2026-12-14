"""SQLite store for bookings, used by the admin reports."""

import sqlite3

SCHEMA = """
CREATE TABLE IF NOT EXISTS bookings (
    id TEXT PRIMARY KEY,
    resource TEXT NOT NULL,
    customer TEXT NOT NULL,
    starts_at TEXT NOT NULL,
    ends_at TEXT NOT NULL,
    status TEXT NOT NULL
);
"""

COLUMNS = ("id", "resource", "customer", "starts_at", "ends_at", "status")


def connect(path=":memory:"):
    conn = sqlite3.connect(path)
    conn.row_factory = sqlite3.Row
    conn.executescript(SCHEMA)
    return conn


def save(conn, booking):
    conn.execute(
        "INSERT OR REPLACE INTO bookings (id, resource, customer, starts_at, ends_at, status) VALUES (?, ?, ?, ?, ?, ?)",
        (booking.id, booking.resource, booking.customer, booking.start.isoformat(), booking.end.isoformat(), booking.status),
    )


def by_customer(conn, customer, status=None):
    sql = "SELECT * FROM bookings WHERE customer = ?"
    params = [customer]
    if status:
        sql += " AND status = ?"
        params.append(status)
    return [dict(r) for r in conn.execute(sql + " ORDER BY starts_at", params)]


def export(conn, columns):
    picked = [c for c in columns if c in COLUMNS]
    if not picked:
        raise ValueError("no known columns requested")
    return [tuple(r) for r in conn.execute(f"SELECT {', '.join(picked)} FROM bookings ORDER BY starts_at")]
