"""Amounts of money. Inside the program they are whole cents."""

import re

from toollib.errors import Refused

AMOUNT = re.compile(r"(\d+)(?:\.(\d{1,2}))?", re.ASCII)


def parse_amount(text):
    """Turn "2.5" into 250. Refuse anything that is not a positive amount."""
    match = AMOUNT.fullmatch(text)
    if not match:
        raise Refused(f"{text} is not an amount like 2.50")
    cents = int(match[1]) * 100 + int((match[2] or "").ljust(2, "0"))
    if cents == 0:
        raise Refused("the amount must be more than zero")
    return cents


def show(cents):
    return f"{cents // 100}.{cents % 100:02d}"
