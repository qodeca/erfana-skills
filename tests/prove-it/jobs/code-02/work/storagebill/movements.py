"""Reads the gate export and turns it into stays."""

import csv
from dataclasses import dataclass
from datetime import date
from typing import Optional

FIELDS = ("date", "type", "pallet", "customer")


class BadRows(Exception):
    """The export has rows that cannot be used."""

    def __init__(self, problems):
        super().__init__("; ".join(f"line {n}: {text}" for n, text in problems))
        self.problems = problems


@dataclass
class Stay:
    pallet: str
    customer: str
    arrived: date
    left: Optional[date] = None


def _read_rows(path):
    """Return (line number, date, type, pallet, customer) for every row."""
    rows, problems = [], []
    with open(path, newline="", encoding="utf-8") as handle:
        reader = csv.DictReader(handle)
        for row in reader:
            line = reader.line_num
            values = [(row.get(name) or "").strip() for name in FIELDS]
            missing = [name for name, value in zip(FIELDS, values) if not value]
            if missing:
                problems.append((line, f"missing {', '.join(missing)}"))
                continue
            try:
                day = date.fromisoformat(values[0])
            except ValueError:
                problems.append((line, f"cannot read date {values[0]!r}"))
                continue
            if values[1] not in ("IN", "OUT"):
                problems.append((line, f"unknown type {values[1]!r}"))
                continue
            rows.append((line, day, *values[1:]))
    if problems:
        raise BadRows(problems)
    return rows


def load_stays(path):
    stays, in_store = [], {}
    for line, day, kind, pallet, customer in _read_rows(path):
        stay = in_store.get(pallet)
        if kind == "IN":
            if stay is not None:
                raise BadRows([(line, f"pallet {pallet} is already in store")])
            in_store[pallet] = Stay(pallet, customer, day)
            stays.append(in_store[pallet])
        else:
            if stay is None or stay.customer != customer:
                raise BadRows([(line, f"pallet {pallet} is not in store for {customer}")])
            stay.left = day
            del in_store[pallet]
    return stays
