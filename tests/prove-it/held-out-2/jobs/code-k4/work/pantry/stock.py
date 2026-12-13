"""The lots on the shelves, kept in stock.csv."""

import csv
import os
from dataclasses import dataclass

from pantry import checks, tables

FIELDS = ["lot", "product", "code", "best_before", "units", "hold"]


@dataclass
class Lot:
    number: int
    product: str
    code: str
    best_before: str
    units: int
    hold: bool = False


def load(path):
    if not os.path.exists(path):
        return []
    try:
        with open(path, newline="", encoding="utf-8-sig") as handle:
            return [
                Lot(
                    int(row["lot"]),
                    row["product"],
                    row["code"],
                    row["best_before"],
                    int(row["units"]),
                    row.get("hold") == "yes",
                )
                for row in csv.DictReader(handle)
            ]
    except (KeyError, TypeError, ValueError, csv.Error) as error:
        raise checks.Refused(f"{os.path.basename(path)} cannot be read, please check its columns and numbers: {error}") from error


def save(path, lots):
    """Write all lots that still have units."""
    tables.write(
        path,
        FIELDS,
        [
            [lot.number, lot.product, lot.code, lot.best_before, lot.units, "yes" if lot.hold else ""]
            for lot in lots
            if lot.units
        ],
    )


def usable(lots, product, today, min_days=0):
    """The lots of a product that may leave the shelf and are good for min_days more days."""
    return [
        lot
        for lot in lots
        if lot.product == product
        and not lot.hold
        and (checks.last_good_day(lot.best_before) - today).days >= min_days
    ]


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
