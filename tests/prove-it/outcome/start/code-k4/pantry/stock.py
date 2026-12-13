"""The lots on the shelves, kept in stock.csv."""

import csv
import os
from dataclasses import dataclass

FIELDS = ["lot", "product", "code", "best_before", "units"]


@dataclass
class Lot:
    number: int
    product: str
    code: str
    best_before: str
    units: int


def load(path):
    if not os.path.exists(path):
        return []
    with open(path, newline="", encoding="utf-8") as handle:
        return [
            Lot(int(row["lot"]), row["product"], row["code"], row["best_before"], int(row["units"]))
            for row in csv.DictReader(handle)
        ]


def save(path, lots):
    """Write all lots that still have units."""
    with open(path, "w", newline="", encoding="utf-8") as handle:
        writer = csv.writer(handle)
        writer.writerow(FIELDS)
        for lot in lots:
            if lot.units:
                writer.writerow([lot.number, lot.product, lot.code, lot.best_before, lot.units])


def in_pick_order(lots):
    return sorted(lots, key=lambda lot: (lot.best_before, lot.number))


def take(lots, units):
    """Take units from the lots in pick order. Returns (lot, units) pairs."""
    picks = []
    for lot in in_pick_order(lots):
        if units == 0:
            break
        taken = min(units, lot.units)
        if taken:
            lot.units -= taken
            units -= taken
            picks.append((lot, taken))
    return picks
