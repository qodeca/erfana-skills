"""Money helpers. Amounts are Decimal with two places; rounding is half up."""

from decimal import Decimal, ROUND_HALF_UP

CENT = Decimal("0.01")


def to_money(value):
    if isinstance(value, float):
        value = repr(value)
    return Decimal(value).quantize(CENT, rounding=ROUND_HALF_UP)


def percent_of(amount, rate_percent):
    """rate_percent is a Decimal or string such as "23" for 23 %."""
    return to_money(Decimal(amount) * Decimal(rate_percent) / Decimal(100))


def allocate(amount, weights):
    """Split amount by weights; the parts sum exactly to amount."""
    amount = to_money(amount)
    total_weight = sum(Decimal(w) for w in weights)
    if total_weight <= 0:
        raise ValueError("weights must sum to a positive number")
    parts = []
    allocated = Decimal("0")
    for i, w in enumerate(weights):
        if i == len(weights) - 1:
            part = amount - allocated
        else:
            part = to_money(amount * Decimal(w) / total_weight)
        parts.append(part)
        allocated += part
    return parts


def fmt(amount, currency):
    return f"{to_money(amount):,.2f} {currency}"
