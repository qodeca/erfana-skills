"""Reads the files that the wages office looks after."""

import csv
from dataclasses import dataclass, field
from datetime import date
from decimal import Decimal
from pathlib import Path

from .employees import load_employees
from .money import parse_cents


@dataclass(frozen=True)
class Site:
    id: str
    name: str
    allowance: int


@dataclass
class Tables:
    employees: dict
    sites: dict
    rates: dict = field(default_factory=dict)
    holidays: dict = field(default_factory=dict)
    advances: dict = field(default_factory=dict)

    def rate(self, employee, day):
        """Return the hourly rate of an employee on a day."""
        current = None
        for start, rate in self.rates.get(employee, []):
            if start > day:
                break
            current = rate
        if current is None:
            raise ValueError(f"{employee} has no rate on {day}")
        return current


def _rows(path):
    with open(path, newline="", encoding="utf-8") as handle:
        yield from csv.DictReader(handle)


def load_tables(folder):
    folder = Path(folder)
    tables = Tables(
        employees=load_employees(folder / "employees.csv"),
        sites={
            row["site"]: Site(row["site"], row["name"], parse_cents(row["allowance"]))
            for row in _rows(folder / "sites.csv")
        },
    )
    for row in _rows(folder / "rates.csv"):
        entry = (date.fromisoformat(row["from"]), Decimal(row["rate"]))
        tables.rates.setdefault(row["employee"], []).append(entry)
    for entries in tables.rates.values():
        entries.sort()
    for row in _rows(folder / "holidays.csv"):
        tables.holidays[date.fromisoformat(row["date"])] = row["name"]
    for row in _rows(folder / "advances.csv"):
        key = (row["employee"], row["month"])
        tables.advances[key] = tables.advances.get(key, 0) + parse_cents(row["amount"])
    return tables
