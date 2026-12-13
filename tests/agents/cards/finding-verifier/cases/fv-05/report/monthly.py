import csv
from datetime import date
from decimal import Decimal


def month_bounds(year, month):
    start = date(year, month, 1)
    if month == 12:
        end = date(year + 1, 1, 1)
    else:
        end = date(year, month + 1, 1)
    return start, end


def load_rows(path):
    with open(path, newline="", encoding="utf-8") as fh:
        return list(csv.DictReader(fh))


def monthly_revenue(rows, year, month):
    start, end = month_bounds(year, month)
    total = Decimal("0")
    for row in rows:
        day = date.fromisoformat(row["date"])
        if start <= day <= end:
            total += Decimal(row["amount"])
    return total


def average_order(rows, year, month):
    start, end = month_bounds(year, month)
    in_month = [r for r in rows if start <= date.fromisoformat(r["date"]) < end]
    return monthly_revenue(rows, year, month) / len(in_month)
