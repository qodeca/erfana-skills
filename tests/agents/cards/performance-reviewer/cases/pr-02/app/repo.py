from .models import Post


def latest_posts(conn, limit):
    rows = conn.execute(
        "SELECT id, title, published_at, author_id FROM posts"
        " ORDER BY published_at DESC LIMIT ?",
        (limit,),
    ).fetchall()
    return [Post(conn, r) for r in rows]
