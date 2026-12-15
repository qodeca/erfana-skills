import sqlite3
from datetime import datetime

SCHEMA = """
CREATE TABLE IF NOT EXISTS patients (id INTEGER PRIMARY KEY, name TEXT NOT NULL, mobile TEXT);
CREATE TABLE IF NOT EXISTS appointments (
    id INTEGER PRIMARY KEY,
    patient_id INTEGER NOT NULL REFERENCES patients(id),
    therapist TEXT NOT NULL,
    starts_at TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'booked'
);
"""


def connect(path):
    conn = sqlite3.connect(path)
    conn.row_factory = sqlite3.Row
    conn.executescript(SCHEMA)
    return conn


def book(conn, patient_id, therapist, starts_at: datetime):
    clash = conn.execute(
        "SELECT 1 FROM appointments WHERE therapist = ? AND starts_at = ? AND status = 'booked'",
        (therapist, starts_at.isoformat()),
    ).fetchone()
    if clash:
        raise ValueError("slot taken")
    cur = conn.execute(
        "INSERT INTO appointments (patient_id, therapist, starts_at) VALUES (?, ?, ?)",
        (patient_id, therapist, starts_at.isoformat()),
    )
    conn.commit()
    return cur.lastrowid


def reschedule(conn, appointment_id, new_start: datetime):
    conn.execute("UPDATE appointments SET starts_at = ? WHERE id = ?", (new_start.isoformat(), appointment_id))
    conn.commit()


def cancel(conn, appointment_id):
    conn.execute("UPDATE appointments SET status = 'cancelled' WHERE id = ?", (appointment_id,))
    conn.commit()
