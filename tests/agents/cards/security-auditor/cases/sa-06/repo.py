import os
import sqlite3

DB_PATH = os.environ.get("SHOP_DB", "shop.db")

SCHEMA = """
CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, email TEXT UNIQUE);
CREATE TABLE IF NOT EXISTS sessions (sid TEXT PRIMARY KEY, user_id INTEGER);
CREATE TABLE IF NOT EXISTS products (id INTEGER PRIMARY KEY, name TEXT, price_cents INTEGER);
CREATE TABLE IF NOT EXISTS orders (id INTEGER PRIMARY KEY, user_id INTEGER, status TEXT, total_cents INTEGER);
"""

_conn = None


def conn():
    global _conn
    if _conn is None:
        _conn = sqlite3.connect(DB_PATH, check_same_thread=False)
        _conn.row_factory = sqlite3.Row
        _conn.executescript(SCHEMA)
    return _conn


def user_for_session(sid):
    row = conn().execute(
        "SELECT users.id, users.email FROM sessions JOIN users ON users.id = sessions.user_id WHERE sid = ?",
        (sid,),
    ).fetchone()
    return dict(row) if row else None


def product(product_id):
    row = conn().execute("SELECT id, name, price_cents FROM products WHERE id = ?", (product_id,)).fetchone()
    return dict(row) if row else None


def find_products(term):
    rows = conn().execute(
        "SELECT id, name, price_cents FROM products WHERE name LIKE ? ORDER BY name LIMIT 50",
        ("%" + term + "%",),
    )
    return [dict(r) for r in rows]


def orders_by_status(user_id, status):
    sql = "SELECT id, status, total_cents FROM orders WHERE user_id = ? AND status = '" + status + "' ORDER BY id"
    return [dict(r) for r in conn().execute(sql, (user_id,))]
