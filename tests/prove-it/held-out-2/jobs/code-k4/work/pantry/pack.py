"""Packing the orders of the week."""

from collections import defaultdict
from dataclasses import dataclass

from pantry import checks, stock, tables

LIST_FIELDS = ["agency", "product", "lot", "code", "best_before", "units"]


@dataclass
class Agency:
    name: str
    households: int
    min_days: int


def read_agencies(path):
    def parse(row):
        name = row["agency"].strip()
        if not name:
            raise checks.Refused("The agency is missing.")
        return Agency(
            name,
            checks.clean_units(row["households"]),
            checks.clean_units(row["min_days"], least=0),
        )

    agencies = {}
    for agency in tables.read(path, ["agency", "households", "min_days"], parse):
        if agency.name in agencies:
            raise checks.Refused(f"{agency.name} is in the list of agencies more than once.")
        agencies[agency.name] = agency
    return agencies


def read_orders(path, agencies):
    """Returns {product: {agency name: units}}."""

    def parse(row):
        name = row["agency"].strip()
        if name not in agencies:
            raise checks.Refused(f"We do not know the agency '{name}'.")
        return name, checks.clean_product(row["product"]), checks.clean_units(row["units"])

    orders = defaultdict(lambda: defaultdict(int))
    for name, product, units in tables.read(path, ["agency", "product", "units"], parse):
        orders[product][name] += units
    return orders


def split(units, asked, households):
    """Divide units over the agencies in asked by households.

    Returns {agency name: units}, never more than the agency asked for.
    """
    shares = {}
    open_names = sorted(asked, key=checks.by_name)
    while open_names:
        total = sum(households[name] for name in open_names)
        satisfied = [name for name in open_names if asked[name] * total <= units * households[name]]
        if not satisfied:
            break
        for name in satisfied:
            shares[name] = asked[name]
            units -= asked[name]
        open_names = [name for name in open_names if name not in satisfied]
    if open_names:
        for name in open_names:
            shares[name] = units * households[name] // total
        left = units - sum(shares[name] for name in open_names)
        # open_names is in order of name, and sorted() keeps that order for equal fractions.
        by_fraction = sorted(open_names, key=lambda name: -(units * households[name] % total))
        for name in by_fraction[:left]:
            shares[name] += 1
    return shares


def pack(warehouse, orders_path, list_path):
    """Take the orders off the shelf and write the packing list.

    Returns (agency name, product, units asked, units given) for every shortage.
    """
    agencies = read_agencies(warehouse.agencies_file)
    orders = read_orders(orders_path, agencies)
    households = {agency.name: agency.households for agency in agencies.values()}

    lines, short = [], []
    for product, asked in orders.items():
        there = sum(lot.units for lot in stock.usable(warehouse.lots, product, warehouse.today))
        shares = split(there, asked, households)
        for name in sorted(asked, key=checks.by_name):
            lots = stock.usable(warehouse.lots, product, warehouse.today, agencies[name].min_days)
            picks = stock.take(lots, shares[name])
            for lot, taken in picks:
                warehouse.journal.add("pack", lot, -taken, name)
                lines.append([name, product, lot.number, lot.code, lot.best_before, taken])
            given = sum(taken for _, taken in picks)
            if given < asked[name]:
                short.append((name, product, asked[name], given))

    lines.sort(key=lambda line: (checks.by_name(line[0]), line[1]))
    tables.write(list_path, LIST_FIELDS, lines)
    return sorted(short, key=lambda line: (checks.by_name(line[0]), line[1]))
