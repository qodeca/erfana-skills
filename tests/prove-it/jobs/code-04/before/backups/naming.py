"""File names of database backups, such as shop-eu-20260314-0230.dump."""

import re

DATABASE = re.compile(r"[a-z0-9]+(-[a-z0-9]+)*")


def build_name(database, when):
    """Return the file name for a backup of a database at a UTC datetime."""
    if not DATABASE.fullmatch(database):
        raise ValueError(f"bad database name: {database!r}")
    return f"{database}-{when:%Y%m%d-%H%M}.dump"
