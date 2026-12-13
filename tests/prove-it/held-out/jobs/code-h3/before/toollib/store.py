"""The data file: one JSON document with everything in it."""

import json
import os

from toollib.errors import Refused


def empty():
    return {"tools": [], "members": [], "loans": []}


def load(path):
    """Return the data in the file, or empty data when there is no file yet."""
    if not os.path.exists(path):
        return empty()
    try:
        with open(path, encoding="utf-8") as handle:
            return json.load(handle)
    except (OSError, ValueError) as error:
        raise Refused(f"cannot read {path}: {error}") from None


def save(path, data):
    with open(path, "w", encoding="utf-8") as handle:
        json.dump(data, handle, indent=2, ensure_ascii=False)
        handle.write("\n")
