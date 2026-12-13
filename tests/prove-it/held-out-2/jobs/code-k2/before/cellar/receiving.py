import csv

from . import Refused
from .dates import read_date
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


def receive(cellar, path):
    """Takes in the lots that are new. Returns their numbers."""
    new = []
    for row in read_list(path, cellar["cheeses"]):
        if row["lot"] in cellar["lots"]:
            continue
        cellar["lots"][row["lot"]] = {
            "cheese": row["cheese"],
            "made": row["made"].isoformat(),
            "milk": row["milk"],
            "weight": row["weight"],
        }
        new.append(row["lot"])
    return new
