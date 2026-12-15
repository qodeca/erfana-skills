"""SQLite connection for local runs and the bench; production runs the same SQL on PostgreSQL."""
import sqlite3

SCHEMA = """
CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY,
    slug TEXT NOT NULL UNIQUE,
    product_count INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS products (
    sku TEXT PRIMARY KEY,
    category_id INTEGER NOT NULL REFERENCES categories(id),
    name TEXT NOT NULL,
    price_cents INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS stock (
    sku TEXT NOT NULL REFERENCES products(sku),
    warehouse TEXT NOT NULL,
    qty INTEGER NOT NULL,
    PRIMARY KEY (sku, warehouse)
);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id, name);
"""


def connect(path):
    conn = sqlite3.connect(path)
    conn.row_factory = sqlite3.Row
    conn.executescript(SCHEMA)
    return conn
