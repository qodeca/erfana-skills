"""Remembers the part of an advance that is taken off in the next month."""

import json
from pathlib import Path

FILE = "carried.json"


def load_carried(out):
    path = Path(out) / FILE
    if not path.exists():
        return {}
    return json.loads(path.read_text(encoding="utf-8"))["employees"]


def save_carried(out, month, employees):
    text = json.dumps({"after": month, "employees": employees}, indent=2, sort_keys=True)
    (Path(out) / FILE).write_text(text + "\n", encoding="utf-8")
