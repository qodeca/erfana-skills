"""Read log files into a list of readings."""

import csv
import math
from dataclasses import dataclass
from datetime import datetime, timezone

COLUMNS = ("time", "sensor", "celsius")


class LogError(Exception):
    """The log file cannot be used."""


@dataclass(frozen=True)
class Reading:
    time: datetime
    sensor: str
    celsius: float


def parse_row(row, line):
    """Turn one CSV row into a Reading, or raise LogError with the line number."""
    if any(row.get(column) in (None, "") for column in COLUMNS):
        raise LogError(f"line {line}: a value is missing")
    try:
        time = datetime.fromisoformat(row["time"])
        if time.utcoffset() is None:
            raise LogError(f"line {line}: time has no offset: {row['time']!r}")
        time = time.astimezone(timezone.utc)
    except (ValueError, OverflowError):
        raise LogError(f"line {line}: bad time {row['time']!r}") from None
    try:
        celsius = float(row["celsius"])
    except ValueError:
        celsius = math.nan
    if not math.isfinite(celsius):
        raise LogError(f"line {line}: bad temperature {row['celsius']!r}")
    return Reading(time, row["sensor"], celsius)


def read_log(path):
    """Return the readings of a log file, in file order."""
    readings = {}
    try:
        with open(path, newline="", encoding="utf-8-sig") as handle:
            rows = csv.DictReader(handle)
            if not set(COLUMNS) <= set(rows.fieldnames or ()):
                raise LogError("the header must have: " + ", ".join(COLUMNS))
            for row in rows:
                # A batch that was sent again must not count as new readings.
                readings.setdefault(parse_row(row, rows.line_num))
    except (OSError, UnicodeDecodeError, csv.Error) as error:
        raise LogError(f"cannot read {path}: {error}") from None
    return list(readings)
