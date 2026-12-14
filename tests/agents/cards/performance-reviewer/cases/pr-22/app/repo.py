from .models import Post


def latest_posts(conn, limit):
    rows = conn.execute(
        "SELECT p.id, p.title, p.published_at, p.author_id, a.display_name AS author_name"
        " FROM posts p JOIN authors a ON a.id = p.author_id"
        " ORDER BY p.published_at DESC LIMIT ?",
        (limit,),
    ).fetchall()
    return [Post(r) for r in rows]
