"""The file for the bank, see docs/bank-format.md."""

import csv
import re
import sys
import unicodedata

from .employees import load_employees
from .money import parse_cents, show

NAME_LENGTH = 27
LETTERS = str.maketrans({"ä": "ae", "ö": "oe", "ü": "ue", "ß": "ss", "ł": "l", "ø": "o"})


def bank_name(name):
    plain = unicodedata.normalize("NFKD", name.lower().translate(LETTERS))
    plain = plain.encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9 .-]", " ", plain).upper()[:NAME_LENGTH].strip()


def bank_file(payments, month):
    """Return the text for (employee, cents) pairs."""
    lines = [
        f"{employee.iban};{bank_name(employee.name)};{show(cents, ',')};WAGE {month} {employee.id}"
        for employee, cents in payments
    ]
    lines.append(f"TOTAL;{len(payments)};{show(sum(cents for _, cents in payments), ',')}")
    return "".join(line + "\r\n" for line in lines)


def main(argv):
    source, month, target = argv
    employees = load_employees("data/employees.csv")
    with open(source, newline="", encoding="utf-8") as handle:
        payments = [
            (employees[row["employee"]], parse_cents(row["amount"]))
            for row in csv.DictReader(handle)
        ]
    with open(target, "w", newline="", encoding="ascii") as handle:
        handle.write(bank_file(payments, month))


if __name__ == "__main__":
    main(sys.argv[1:])
