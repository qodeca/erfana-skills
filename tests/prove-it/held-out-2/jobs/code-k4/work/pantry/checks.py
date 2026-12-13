"""Checks on what people type, and the error that refuses it."""

import calendar
import re
from datetime import date


class Refused(Exception):
    """The command cannot be carried out. The message is for the user."""


def clean_product(text):
    product = text.strip().lower()
    if not product:
        raise Refused("The product is missing.")
    return product


def clean_code(text):
    code = text.strip()
    if not code:
        raise Refused("The code is missing.")
    return code


def same_code(one, other):
    return _plain(one) == _plain(other)


def _plain(code):
    return "".join(code.split()).upper()


def clean_units(text, least=1):
    digits = text.strip()
    if not re.fullmatch(r"[0-9]{1,9}", digits) or int(digits) < least:
        raise Refused(f"'{text}' is not a number of units.")
    return int(digits)


def by_name(name):
    """Sort key for names: capitals make no difference."""
    return name.casefold(), name


def clean_lot(text):
    digits = text.strip()
    if not re.fullmatch(r"[0-9]{1,9}", digits):
        raise Refused(f"'{text}' is not a lot number.")
    return int(digits)


def day(text):
    """Turn YYYY-MM-DD into a date."""
    if re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}", text):
        try:
            return date.fromisoformat(text)
        except ValueError:
            pass
    raise Refused(f"'{text}' is not a date.")


def month(text):
    """Turn YYYY-MM into the first day of that month."""
    if re.fullmatch(r"[0-9]{4}-[0-9]{2}", text):
        try:
            return date.fromisoformat(text + "-01")
        except ValueError:
            pass
    raise Refused(f"'{text}' is not a month.")


def last_good_day(best_before):
    """The day a best-before stands for. A month stands for its last day."""
    if len(best_before) == len("YYYY-MM"):
        first = month(best_before)
        return first.replace(day=calendar.monthrange(first.year, first.month)[1])
    return day(best_before)


def clean_best_before(text):
    best_before = text.strip()
    last_good_day(best_before)
    return best_before
