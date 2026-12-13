"""The journal: one row for every time units come or go."""

import csv
import os

from pantry.checks import Refused

FIELDS = ["date", "action", "lot", "product", "code", "units", "party"]


def rows(path):
    if not os.path.exists(path):
        return []
    try:
        with open(path, newline="", encoding="utf-8-sig") as handle:
            return [
                {**row, "lot": int(row["lot"]), "units": int(row["units"])}
                for row in csv.DictReader(handle)
            ]
    except (KeyError, TypeError, ValueError, csv.Error) as error:
        raise Refused(f"{os.path.basename(path)} cannot be read, please check its columns and numbers: {error}") from error


class Journal:
    """Adds rows at the end of the file. The file is opened for the first row."""

    def __init__(self, path, today):
        self.path = path
        self.today = today
        self._handle = None
        self._writer = None

    def add(self, action, lot, units, party=""):
        """Add a row. Units are negative when they leave the shelf."""
        if self._handle is None:
            new = not os.path.exists(self.path)
            self._handle = open(self.path, "a", newline="", encoding="utf-8")
            self._writer = csv.writer(self._handle)
            if new:
                self._writer.writerow(FIELDS)
        self._writer.writerow(
            [self.today.isoformat(), action, lot.number, lot.product, lot.code, units, party]
        )

    def close(self):
        if self._handle is not None:
            self._handle.close()
            self._handle = None
