class Post:
    def __init__(self, row):
        self.id = row["id"]
        self.title = row["title"]
        self.published_at = row["published_at"]
        self.author = {"id": row["author_id"], "display_name": row["author_name"]}
