"""The file for the bank, see docs/bank-format.md."""

import csv
import sys

from .employees import load_employees
from .money import parse_cents, show
from .names import bank_name


def bank_line(employee, cents, month):
    return ";".join([
        employee.iban,
        bank_name(employee.name),
        show(cents, ","),
        f"WAGE {month} {employee.id}",
    ])


def bank_file(payments, month):
    """Return the text for (employee, cents) pairs."""
    lines = [bank_line(employee, cents, month) for employee, cents in payments]
    lines.append(f"TOTAL;{len(payments)};{show(sum(cents for _, cents in payments), ',')}")
    return "".join(line + "\r\n" for line in lines)


def write_bank_file(path, payments, month):
    with open(path, "w", newline="", encoding="ascii") as handle:
        handle.write(bank_file(payments, month))


def main(argv):
    """The command for special payments: list of amounts, month, target file."""
    source, month, target = argv
    employees = load_employees("data/employees.csv")
    with open(source, newline="", encoding="utf-8") as handle:
        payments = [
            (employees[row["employee"]], parse_cents(row["amount"]))
            for row in csv.DictReader(handle)
        ]
    write_bank_file(target, payments, month)


if __name__ == "__main__":
    main(sys.argv[1:])
