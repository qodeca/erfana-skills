import os
import pathlib
import sqlite3

DB_PATH = os.environ.get("DB_PATH", "/data/reports.db")
MIGRATIONS = pathlib.Path(__file__).resolve().parent.parent / "migrations"


def statements(path):
    return [s.strip() for s in path.read_text().split(";") if s.strip()]


def main():
    conn = sqlite3.connect(DB_PATH, isolation_level=None)
    conn.execute("CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY)")
    done = {row[0] for row in conn.execute("SELECT name FROM schema_migrations")}
    for path in sorted(MIGRATIONS.glob("*.sql")):
        if path.name in done:
            continue
        conn.execute("BEGIN")
        try:
            for stmt in statements(path):
                conn.execute(stmt)
            conn.execute("INSERT INTO schema_migrations (name) VALUES (?)", (path.name,))
            conn.execute("COMMIT")
        except Exception:
            conn.execute("ROLLBACK")
            raise
        print("applied", path.name)


if __name__ == "__main__":
    main()
