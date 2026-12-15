import csv
from decimal import Decimal

from . import ledger


def parse_bank_a(path):
    with open(path, newline="") as f:
        for r in csv.DictReader(f):
            yield {
                "date": r["Date"],
                "description": r["Description"],
                "amount": Decimal(r["Amount"]),
                "currency": r["Currency"],
                "source": "bank_a",
            }


def import_statement(statement_path, ledger_path):
    rows = list(parse_bank_a(statement_path))
    ledger.append(ledger_path, rows)
    return len(rows)
