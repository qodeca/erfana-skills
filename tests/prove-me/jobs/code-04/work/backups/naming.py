"""File names of database backups, such as shop-eu-20260314-0230.dump."""

import re
from datetime import datetime

DATABASE = re.compile(r"[a-z0-9]+(-[a-z0-9]+)*")
BACKUP = re.compile(rf"(?P<database>{DATABASE.pattern})-(?P<time>[0-9]{{8}}-[0-9]{{4}})\.dump")


def build_name(database, when):
    """Return the file name for a backup of a database at a UTC datetime."""
    if not DATABASE.fullmatch(database):
        raise ValueError(f"bad database name: {database!r}")
    return f"{database}-{when:%Y%m%d-%H%M}.dump"


def parse_name(name):
    """Return (database, datetime) for a backup's file name, or None."""
    match = BACKUP.fullmatch(name)
    if not match:
        return None
    try:
        when = datetime.strptime(match["time"], "%Y%m%d-%H%M")
    except ValueError:  # an impossible date or time
        return None
    return match["database"], when
