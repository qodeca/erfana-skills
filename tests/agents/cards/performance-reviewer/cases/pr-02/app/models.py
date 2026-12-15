class Post:
    def __init__(self, conn, row):
        self._conn = conn
        self.id = row["id"]
        self.title = row["title"]
        self.published_at = row["published_at"]
        self.author_id = row["author_id"]
        self._author = None

    @property
    def author(self):
        if self._author is None:
            self._author = self._conn.execute(
                "SELECT id, display_name FROM authors WHERE id = ?", (self.author_id,)
            ).fetchone()
        return self._author
