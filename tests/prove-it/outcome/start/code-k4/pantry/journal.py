"""The journal: one row for every time units come or go."""

import csv
import os

FIELDS = ["date", "action", "lot", "product", "code", "units", "party"]


def rows(path):
    if not os.path.exists(path):
        return []
    with open(path, newline="", encoding="utf-8") as handle:
        return list(csv.DictReader(handle))


def add(path, today, action, lot, units, party=""):
    """Append a row. Units are negative when they leave the shelf."""
    new = not os.path.exists(path)
    with open(path, "a", newline="", encoding="utf-8") as handle:
        writer = csv.writer(handle)
        if new:
            writer.writerow(FIELDS)
        writer.writerow([today.isoformat(), action, lot.number, lot.product, lot.code, units, party])
