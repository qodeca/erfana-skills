"""SQLite persistence for invoices and customers."""

import sqlite3

SCHEMA = """
CREATE TABLE IF NOT EXISTS customers (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    country TEXT NOT NULL,
    vat_id TEXT,
    email TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS invoices (
    number TEXT PRIMARY KEY,
    customer_id TEXT NOT NULL REFERENCES customers(id),
    issued_on TEXT NOT NULL,
    due_on TEXT NOT NULL,
    total TEXT NOT NULL,
    status TEXT NOT NULL
);
"""

SORTABLE = ("number", "issued_on", "due_on")


def connect(path=":memory:"):
    conn = sqlite3.connect(path)
    conn.row_factory = sqlite3.Row
    conn.executescript(SCHEMA)
    return conn


def save_customer(conn, customer):
    conn.execute(
        "INSERT OR REPLACE INTO customers (id, name, country, vat_id, email) VALUES (?, ?, ?, ?, ?)",
        (customer["id"], customer["name"], customer["country"], customer.get("vat_id"), customer["email"]),
    )


def save_invoice(conn, invoice):
    conn.execute(
        "INSERT OR REPLACE INTO invoices (number, customer_id, issued_on, due_on, total, status) VALUES (?, ?, ?, ?, ?, ?)",
        (invoice.number, invoice.customer["id"], invoice.issued_on.isoformat(), invoice.due_on.isoformat(), str(invoice.total()), invoice.status),
    )


def find_invoices(conn, customer_id, status=None, order_by="issued_on"):
    if order_by not in SORTABLE:
        raise ValueError(f"cannot sort by {order_by}")
    sql = "SELECT * FROM invoices WHERE customer_id = ?"
    params = [customer_id]
    if status is not None:
        sql += " AND status = ?"
        params.append(status)
    sql += f" ORDER BY {order_by}"
    return [dict(r) for r in conn.execute(sql, params)]


def search_customers(conn, text):
    pattern = "%" + text.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%"
    rows = conn.execute(
        "SELECT id, name, country FROM customers WHERE name LIKE ? ESCAPE '\\' ORDER BY name",
        (pattern,),
    )
    return [dict(r) for r in rows]
