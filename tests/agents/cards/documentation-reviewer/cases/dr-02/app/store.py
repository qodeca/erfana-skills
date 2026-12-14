import secrets
from pathlib import Path


class PasteStore:
    def __init__(self, data_dir):
        self.root = Path(data_dir)
        self.root.mkdir(parents=True, exist_ok=True)

    def put(self, text):
        key = secrets.token_urlsafe(6)
        (self.root / f"{key}.txt").write_text(text, encoding="utf-8")
        return key

    def get(self, key):
        p = self.root / f"{key}.txt"
        if not key.replace("-", "").replace("_", "").isalnum() or not p.exists():
            return None
        return p.read_text(encoding="utf-8")
