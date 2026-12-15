import os
from decimal import Decimal

RATES = {"EUR": Decimal("1"), "USD": Decimal("0.92"), "GBP": Decimal("1.17")}


def to_base(row):
    base = os.getenv("BASE_CURRENCY") or "EUR"
    if base != "EUR":
        raise ValueError("only EUR base is supported")
    rate = RATES[row["currency"]]
    return Decimal(row["amount"]) * rate


def daily_total(rows):
    strict = os.environ.get("STRICT", "false") == "true"
    total = Decimal("0")
    for r in rows:
        if r["currency"] not in RATES:
            if strict:
                raise ValueError(f"unknown currency {r['currency']}")
            continue
        total += to_base(r)
    return total
