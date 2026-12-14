import os
import sqlite3

DB_PATH = os.environ.get("READER_DB", "reader.db")
_conn = None


def conn():
    global _conn
    if _conn is None:
        _conn = sqlite3.connect(DB_PATH, check_same_thread=False)
        _conn.row_factory = sqlite3.Row
        _conn.executescript(
            "CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, email TEXT, token_hash TEXT);"
            "CREATE TABLE IF NOT EXISTS feeds (id INTEGER PRIMARY KEY, user_id INTEGER, url TEXT, last_body TEXT);"
        )
    return _conn
