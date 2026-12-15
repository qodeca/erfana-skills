import csv
import os
from decimal import Decimal

FIELDS = ["date", "description", "amount", "currency", "source"]


def read(path):
    if not os.path.exists(path):
        return []
    with open(path, newline="") as f:
        return [dict(r, amount=Decimal(r["amount"])) for r in csv.DictReader(f)]


def append(path, rows):
    new = not os.path.exists(path)
    with open(path, "a", newline="") as f:
        w = csv.DictWriter(f, fieldnames=FIELDS)
        if new:
            w.writeheader()
        for r in rows:
            w.writerow({k: r[k] for k in FIELDS})
