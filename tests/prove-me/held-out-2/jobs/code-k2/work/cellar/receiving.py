import csv

from . import Refused
from .dates import read_date
from .lots import Lot
from .units import to_grams

COLUMNS = ["lot", "cheese", "made", "milk", "weight"]


def read_list(path, cheeses):
    """Reads the list of the scale. Returns one dict per line."""
    with open(path, encoding="utf-8-sig", newline="") as file:
        rows = csv.DictReader(file, delimiter=";")
        if rows.fieldnames != COLUMNS:
            raise Refused(f"the first line must be {';'.join(COLUMNS)}")
        lots = []
        for row in rows:
            try:
                if None in row or None in row.values() or not row["lot"]:
                    raise Refused("wrong number of fields")
                if row["cheese"] not in cheeses:
                    raise Refused(f"unknown cheese {row['cheese']}")
                lots.append({**row, "made": read_date(row["made"]), "weight": to_grams(row["weight"])})
            except Refused as error:
                raise Refused(f"line {rows.line_num}: {error}") from None
        return lots


def receive(cellar, journal, path):
    """Takes in the lots that are new. Returns their numbers."""
    new = []
    for row in read_list(path, cellar.cheeses):
        if row["lot"] in cellar.lots:
            continue
        lot = Lot(row["lot"], row["cheese"], row["made"], row["milk"])
        cellar.lots[lot.number] = lot
        journal.book(lot, "receive", row["weight"])
        new.append(lot.number)
    return new
