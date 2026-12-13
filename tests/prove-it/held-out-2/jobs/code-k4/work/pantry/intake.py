"""Boxes that come in, and the stock count."""

from pantry import checks, tables
from pantry.stock import Lot


def parse_delivery(row):
    return (
        checks.clean_product(row["product"]),
        checks.clean_code(row["code"]),
        checks.clean_best_before(row["best_before"]),
        checks.clean_units(row["units"]),
    )


def receive(warehouse, product, code, best_before, units):
    """Put units on the pile they belong to, or start a new lot."""
    for lot in warehouse.lots:
        if (
            lot.product == product
            and checks.same_code(lot.code, code)
            and lot.best_before == best_before
            and not lot.hold
        ):
            lot.units += units
            break
    else:
        lot = Lot(warehouse.next_number(), product, code, best_before, units)
        warehouse.lots.append(lot)
    warehouse.journal.add("receive", lot, units)
    return lot


def import_file(warehouse, path):
    """Take in a delivery file. Returns the lots, one for every line."""
    delivery = tables.read(path, ["product", "code", "best_before", "units"], parse_delivery)
    return [receive(warehouse, *line) for line in delivery]


def count(warehouse, path):
    """Set the lots on the sheet to the units counted. Returns (lot, difference) pairs."""
    sheet = tables.read(
        path,
        ["lot", "units"],
        lambda row: (checks.clean_lot(row["lot"]), checks.clean_units(row["units"], least=0)),
    )
    numbers = [number for number, _ in sheet]
    for number in numbers:
        if numbers.count(number) > 1:
            raise checks.Refused(f"Lot {number} is on the sheet more than once.")

    by_number = {lot.number: lot for lot in warehouse.lots}
    changes = []
    for number, units in sheet:
        lot = by_number.get(number)
        if lot is None:
            raise checks.Refused(f"There is no lot {number} on the shelf.")
        difference = units - lot.units
        if difference:
            lot.units = units
            warehouse.journal.add("count", lot, difference)
            changes.append((lot, difference))
    return changes
