import os
import sqlite3


def load_total(day, total):
    db = os.environ["REPORT_DB"]
    batch = int(os.environ.get("BATCH_SIZE", 500))
    conn = sqlite3.connect(db, timeout=batch / 100)
    conn.execute("CREATE TABLE IF NOT EXISTS daily (day TEXT PRIMARY KEY, total TEXT)")
    conn.execute("INSERT OR REPLACE INTO daily VALUES (?, ?)", (day, str(total)))
    conn.commit()
    conn.close()
