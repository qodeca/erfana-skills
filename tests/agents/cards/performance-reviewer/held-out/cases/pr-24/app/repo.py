class UserRepo:
    def __init__(self, conn):
        self.conn = conn

    def get(self, user_id):
        return self.conn.execute(
            "SELECT id, handle, avatar_url FROM users WHERE id = ?", (user_id,)
        ).fetchone()

    def get_many(self, user_ids):
        ids = sorted(set(user_ids))
        if not ids:
            return {}
        marks = ",".join("?" for _ in ids)
        rows = self.conn.execute(
            f"SELECT id, handle, avatar_url FROM users WHERE id IN ({marks})", ids
        ).fetchall()
        return {r["id"]: r for r in rows}


class CommentRepo:
    def __init__(self, conn):
        self.conn = conn

    def thread(self, thread_id):
        return self.conn.execute(
            "SELECT id, user_id, body, created_at FROM comments"
            " WHERE thread_id = ? ORDER BY created_at",
            (thread_id,),
        ).fetchall()
