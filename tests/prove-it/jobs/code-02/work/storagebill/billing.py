"""The charging rules."""

from dataclasses import dataclass, field
from datetime import date, timedelta
from decimal import Decimal

FREE_DAYS = 3
MINIMUM = Decimal("25.00")
CENT = Decimal("0.01")


@dataclass
class Line:
    pallet: str
    arrived: date
    days: int
    amount: Decimal


@dataclass
class Invoice:
    customer: str
    lines: list = field(default_factory=list)

    @property
    def subtotal(self):
        return sum((line.amount for line in self.lines), Decimal("0.00"))

    @property
    def minimum_charge(self):
        return max(MINIMUM - self.subtotal, Decimal("0.00"))

    @property
    def total(self):
        return self.subtotal + self.minimum_charge


def month_bounds(year, month):
    """Return the first day of the month and the first day of the next one."""
    start = date(year, month, 1)
    end = date(year + month // 12, month % 12 + 1, 1)
    return start, end


def days_between(start, end):
    """Yield every day from start up to, but not including, end."""
    while start < end:
        yield start
        start += timedelta(days=1)


def bill_stay(stay, start, end, rates):
    """Return the invoice line for a stay, or None if it misses the month."""
    in_month = list(days_between(
        max(stay.arrived, start),
        min(stay.left or end, end),
    ))
    if not in_month:
        return None
    charged = in_month[FREE_DAYS:]
    amount = sum((rates.on(day) for day in charged), Decimal("0"))
    return Line(stay.pallet, stay.arrived, len(charged), amount.quantize(CENT))


def bill_month(stays, year, month, rates):
    """Return the invoices of the month, sorted by customer."""
    start, end = month_bounds(year, month)
    invoices = {}
    for stay in stays:
        line = bill_stay(stay, start, end, rates)
        if line is not None:
            invoice = invoices.setdefault(stay.customer, Invoice(stay.customer))
            invoice.lines.append(line)
    return [invoices[customer] for customer in sorted(invoices)]
