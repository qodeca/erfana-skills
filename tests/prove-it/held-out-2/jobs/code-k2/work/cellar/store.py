import json
import os

from .dates import read_date
from .lots import Cellar, Lot, Order

LOT_FIELDS = {"cheese", "made", "milk", "weight", "lab", "blocked", "cut_from", "mixed_from", "use_by"}
ORDER_FIELDS = {"number", "customer", "cheese", "weight", "delivery", "state", "items"}


def read_lot(number, data):
    known = {name: value for name, value in data.items() if name in LOT_FIELDS}
    for name in ("made", "use_by"):
        if name in known:
            known[name] = read_date(known[name])
    unknown = {name: value for name, value in data.items() if name not in LOT_FIELDS}
    return Lot(number, **known, unknown=unknown)


def write_lot(lot):
    data = {**lot.unknown, "cheese": lot.cheese, "made": lot.made.isoformat(), "weight": lot.weight}
    if lot.milk is not None:
        data["milk"] = lot.milk
    for name in ("lab", "blocked", "cut_from", "mixed_from"):
        if getattr(lot, name):
            data[name] = getattr(lot, name)
    if lot.use_by:
        data["use_by"] = lot.use_by.isoformat()
    return data


def read_order(data):
    known = {name: value for name, value in data.items() if name in ORDER_FIELDS}
    known["delivery"] = read_date(known["delivery"])
    unknown = {name: value for name, value in data.items() if name not in ORDER_FIELDS}
    return Order(**known, unknown=unknown)


def write_order(order):
    known = {name: getattr(order, name) for name in ORDER_FIELDS}
    return {**order.unknown, **known, "delivery": order.delivery.isoformat()}


def load(path):
    with open(path, encoding="utf-8") as file:
        data = json.load(file)
    return Cellar(
        cheeses=data["cheeses"],
        customers=data.get("customers", {}),
        lots={number: read_lot(number, lot) for number, lot in data["lots"].items()},
        orders=[read_order(order) for order in data.get("orders", [])],
    )


def save(path, cellar):
    """Writes a new file and swaps it in, so a crash never leaves half a file."""
    data = {
        "cheeses": cellar.cheeses,
        "customers": cellar.customers,
        "lots": {number: write_lot(lot) for number, lot in cellar.lots.items()},
        "orders": [write_order(order) for order in cellar.orders],
    }
    new = f"{path}.new"
    with open(new, "w", encoding="utf-8") as file:
        json.dump(data, file, ensure_ascii=False, indent=2, sort_keys=True)
        file.write("\n")
    os.replace(new, path)
