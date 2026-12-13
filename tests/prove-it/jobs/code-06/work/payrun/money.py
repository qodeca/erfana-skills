"""Amounts are whole cents (int) once they are rounded."""

from decimal import Decimal, InvalidOperation
from fractions import Fraction


def to_cents(value):
    """Round an exact amount in EUR to whole cents, half a cent up."""
    return int((Fraction(value) * 200 + 1) // 2)


def parse_cents(text):
    try:
        value = Decimal(text)
    except InvalidOperation:
        raise ValueError(f"not an amount: {text!r}") from None
    if not value.is_finite() or value < 0 or value != round(value, 2):
        raise ValueError(f"not an amount: {text!r}")
    return int(value * 100)


def show(cents, mark="."):
    return f"{cents // 100}{mark}{cents % 100:02}"
