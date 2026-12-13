"""The price list: price per pallet per day, with the date it applies from."""

import csv
from datetime import date
from decimal import Decimal


class RateTable:
    def __init__(self, entries):
        self._entries = sorted(entries)

    def on(self, day):
        """Return the rate that applies on the given day."""
        current = None
        for start, rate in self._entries:
            if start > day:
                break
            current = rate
        if current is None:
            raise ValueError(f"no rate for {day}")
        return current


def load_rates(path):
    with open(path, newline="", encoding="utf-8") as handle:
        return RateTable(
            (date.fromisoformat(row["from"]), Decimal(row["rate"]))
            for row in csv.DictReader(handle)
        )
