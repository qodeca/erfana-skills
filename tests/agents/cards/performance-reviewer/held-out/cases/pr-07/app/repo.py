class UserRepo:
    def __init__(self, conn):
        self.conn = conn

    def get(self, user_id):
        return self.conn.execute(
            "SELECT id, handle, avatar_url FROM users WHERE id = ?", (user_id,)
        ).fetchone()


class CommentRepo:
    def __init__(self, conn):
        self.conn = conn

    def thread(self, thread_id):
        return self.conn.execute(
            "SELECT id, user_id, body, created_at FROM comments"
            " WHERE thread_id = ? ORDER BY created_at",
            (thread_id,),
        ).fetchall()
