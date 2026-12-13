"""The data file (one JSON document with everything in it) and the journal.

Version 1 is the format without a version number. It has only tools, members
and loans. Version 2 adds the fields and lists that upgrade() fills in.
"""

import json
import os
from contextlib import contextmanager

from toollib.errors import Refused

VERSION = 2


def empty():
    return upgrade({"tools": [], "members": [], "loans": []})


def upgrade(data):
    """Turn version 1 data into version 2. Nothing that is there changes."""
    for member in data["members"]:
        member.setdefault("email", "")
        member.setdefault("concession", False)
    for loan in data["loans"]:
        loan.setdefault("renewals", 0)
        loan.setdefault("reminded", [])
    for name in ("reservations", "closed", "charges", "payments"):
        data.setdefault(name, [])
    data["version"] = VERSION
    return data


def load(path):
    """Return the data in the file, or empty data when there is no file yet."""
    if not os.path.exists(path):
        return empty()
    try:
        with open(path, encoding="utf-8") as handle:
            data = json.load(handle)
    except (OSError, ValueError) as error:
        raise Refused(f"cannot read {path}: {error}") from None
    if not isinstance(data, dict) or not {"tools", "members", "loans"} <= set(data):
        raise Refused(f"cannot read {path}: it is not a data file of toollib")
    if "version" not in data:
        return upgrade(data)
    if data["version"] != VERSION:
        raise Refused(f"{path} was written by another version of toollib")
    return data


def save(path, data):
    """Replace the data file in one step, so that it is never half written."""
    path = os.path.realpath(path)
    temporary = path + ".new"
    with open(temporary, "w", encoding="utf-8") as handle:
        json.dump(data, handle, indent=2, ensure_ascii=False)
        handle.write("\n")
        handle.flush()
        os.fsync(handle.fileno())
    os.replace(temporary, path)


def journal_path(path):
    return path + ".journal"


@contextmanager
def journal_line(path, day, command, arguments):
    """Add one line to the journal when the block inside succeeds."""
    entry = {"date": day.isoformat(), "command": command, "arguments": arguments}
    with open(journal_path(path), "a", encoding="utf-8") as handle:
        yield
        handle.write(json.dumps(entry, ensure_ascii=False) + "\n")
