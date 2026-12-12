"""The list of employees: id,name,iban,start,end (end is empty while employed)."""

import csv
from dataclasses import dataclass
from datetime import date
from typing import Optional


@dataclass(frozen=True)
class Employee:
    id: str
    name: str
    iban: str
    start: date
    end: Optional[date]

    def employed_on(self, day):
        return self.start <= day and (self.end is None or day <= self.end)


def iban_is_valid(iban):
    if not (iban.isascii() and iban.isalnum() and 15 <= len(iban) <= 34):
        return False
    turned = iban[4:] + iban[:4]
    return int("".join(str(int(char, 36)) for char in turned)) % 97 == 1


def load_employees(path):
    employees = {}
    with open(path, newline="", encoding="utf-8") as handle:
        for row in csv.DictReader(handle):
            iban = row["iban"].replace(" ", "").upper()
            if not iban_is_valid(iban):
                raise ValueError(f"{row['id']}: the IBAN is not valid")
            employees[row["id"]] = Employee(
                row["id"],
                row["name"],
                iban,
                date.fromisoformat(row["start"]),
                date.fromisoformat(row["end"]) if row["end"] else None,
            )
    return employees
