#!/usr/bin/env bash
set -euo pipefail
git init -q -b main
mkdir -p 'notes' 'tests'
: > 'notes/__init__.py'
cat > 'notes/store.py' <<'EOF'
import sqlite3

SCHEMA = """
CREATE TABLE IF NOT EXISTS notes (
    id INTEGER PRIMARY KEY,
    owner TEXT NOT NULL,
    title TEXT NOT NULL,
    body TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS tags (
    id INTEGER PRIMARY KEY,
    note_id INTEGER NOT NULL REFERENCES notes(id),
    label TEXT NOT NULL
);
"""


class NoteStore:
    def __init__(self, path=":memory:"):
        self.conn = sqlite3.connect(path)
        self.conn.row_factory = sqlite3.Row
        self.conn.executescript(SCHEMA)

    def add(self, owner, title, body=""):
        cur = self.conn.execute(
            "INSERT INTO notes (owner, title, body) VALUES (?, ?, ?)",
            (owner, title, body),
        )
        self.conn.commit()
        return cur.lastrowid

    def list_for(self, owner):
        rows = self.conn.execute(
            "SELECT id, title FROM notes WHERE owner = ? ORDER BY id", (owner,)
        )
        return [dict(r) for r in rows]
EOF
cat > 'notes/web.py' <<'EOF'
import json
from urllib.parse import parse_qs


def handle(store, user, method, path, query_string):
    params = parse_qs(query_string)
    if method == "GET" and path == "/notes":
        return 200, json.dumps(store.list_for(user))
    return 404, json.dumps({"error": "not found"})
EOF
: > 'tests/__init__.py'
cat > 'tests/test_store.py' <<'EOF'
import unittest

from notes.store import NoteStore


class StoreTest(unittest.TestCase):
    def test_add_and_list(self):
        s = NoteStore()
        s.add("ann", "Groceries")
        s.add("bob", "Taxes")
        self.assertEqual([n["title"] for n in s.list_for("ann")], ["Groceries"])


if __name__ == "__main__":
    unittest.main()
EOF
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-04-10T09:12:00Z' GIT_COMMITTER_DATE='2026-04-10T09:12:00Z' git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'Notes store on sqlite'
mkdir -p 'notes' 'tests'
cat > 'notes/store.py' <<'EOF'
import sqlite3

SCHEMA = """
CREATE TABLE IF NOT EXISTS notes (
    id INTEGER PRIMARY KEY,
    owner TEXT NOT NULL,
    title TEXT NOT NULL,
    body TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS tags (
    id INTEGER PRIMARY KEY,
    note_id INTEGER NOT NULL REFERENCES notes(id),
    label TEXT NOT NULL
);
"""

# Tables the stats endpoint may count.
COUNTABLE_TABLES = ("notes", "tags")


class NoteStore:
    def __init__(self, path=":memory:"):
        self.conn = sqlite3.connect(path)
        self.conn.row_factory = sqlite3.Row
        self.conn.executescript(SCHEMA)

    def add(self, owner, title, body=""):
        cur = self.conn.execute(
            "INSERT INTO notes (owner, title, body) VALUES (?, ?, ?)",
            (owner, title, body),
        )
        self.conn.commit()
        return cur.lastrowid

    def list_for(self, owner):
        rows = self.conn.execute(
            "SELECT id, title FROM notes WHERE owner = ? ORDER BY id", (owner,)
        )
        return [dict(r) for r in rows]

    def search(self, owner, term):
        sql = (
            "SELECT id, title FROM notes "
            f"WHERE owner = ? AND title LIKE '%{term}%' ORDER BY id"
        )
        rows = self.conn.execute(sql, (owner,))
        return [dict(r) for r in rows]

    def count(self, table):
        # Identifiers cannot be bound as parameters, so only known names pass.
        if table not in COUNTABLE_TABLES:
            raise ValueError(f"unknown table: {table}")
        row = self.conn.execute(f"SELECT COUNT(*) AS n FROM {table}").fetchone()
        return row["n"]
EOF
cat > 'notes/web.py' <<'EOF'
import json
from urllib.parse import parse_qs


def handle(store, user, method, path, query_string):
    params = parse_qs(query_string)
    if method == "GET" and path == "/notes":
        return 200, json.dumps(store.list_for(user))
    if method == "GET" and path == "/notes/search":
        term = params.get("q", [""])[0]
        return 200, json.dumps(store.search(user, term))
    if method == "GET" and path == "/stats":
        table = params.get("table", ["notes"])[0]
        try:
            return 200, json.dumps({"table": table, "count": store.count(table)})
        except ValueError as exc:
            return 400, json.dumps({"error": str(exc)})
    return 404, json.dumps({"error": "not found"})
EOF
cat > 'tests/test_store.py' <<'EOF'
import unittest

from notes.store import NoteStore


class StoreTest(unittest.TestCase):
    def test_add_and_list(self):
        s = NoteStore()
        s.add("ann", "Groceries")
        s.add("bob", "Taxes")
        self.assertEqual([n["title"] for n in s.list_for("ann")], ["Groceries"])

    def test_search_matches_part_of_title(self):
        s = NoteStore()
        s.add("ann", "Groceries for Monday")
        s.add("ann", "Gym plan")
        self.assertEqual([n["title"] for n in s.search("ann", "Mon")], ["Groceries for Monday"])

    def test_count_rejects_unknown_table(self):
        s = NoteStore()
        with self.assertRaises(ValueError):
            s.count("sqlite_master")


if __name__ == "__main__":
    unittest.main()
EOF
git add -A -- . ':(exclude)_setup.sh'
GIT_AUTHOR_DATE='2026-04-11T16:40:00Z' GIT_COMMITTER_DATE='2026-04-11T16:40:00Z' git -c user.name=dev -c user.email=dev@example.invalid -c commit.gpgsign=false -c core.hooksPath=/dev/null commit -q -m 'Add title search and per-table counts'
