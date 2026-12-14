"""SQLite connection for local runs and the bench; production runs the same SQL on PostgreSQL."""
import sqlite3

SCHEMA = """
CREATE TABLE IF NOT EXISTS carriers (
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    tracking_url TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS shipments (
    id INTEGER PRIMARY KEY,
    warehouse TEXT NOT NULL,
    ship_date TEXT NOT NULL,
    carrier_id INTEGER NOT NULL REFERENCES carriers(id),
    tracking_no TEXT NOT NULL,
    weight_g INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_shipments_day ON shipments(warehouse, ship_date);
CREATE INDEX IF NOT EXISTS idx_shipments_carrier_day ON shipments(carrier_id, ship_date);
"""


def connect(path):
    conn = sqlite3.connect(path)
    conn.row_factory = sqlite3.Row
    conn.executescript(SCHEMA)
    return conn
