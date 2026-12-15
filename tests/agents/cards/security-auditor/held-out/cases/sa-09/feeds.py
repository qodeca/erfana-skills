import db


def add(user_id, url):
    cur = db.conn().execute("INSERT INTO feeds (user_id, url) VALUES (?, ?)", (user_id, url))
    db.conn().commit()
    return {"id": cur.lastrowid, "url": url}


def list_for(user_id):
    rows = db.conn().execute("SELECT id, url, last_body FROM feeds WHERE user_id = ? ORDER BY id", (user_id,))
    return [dict(r) for r in rows]
