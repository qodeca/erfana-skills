"""Run every 15 minutes from cron: refresh the stored copy of every feed."""
import db
import urllib.request

MAX_BYTES = 1024 * 1024


def refresh_all():
    rows = db.conn().execute("SELECT id, url FROM feeds").fetchall()
    for row in rows:
        try:
            with urllib.request.urlopen(row["url"], timeout=10) as resp:
                body = resp.read(MAX_BYTES).decode("utf-8", "replace")
        except Exception:
            continue
        db.conn().execute("UPDATE feeds SET last_body = ? WHERE id = ?", (body, row["id"]))
    db.conn().commit()


if __name__ == "__main__":
    refresh_all()
