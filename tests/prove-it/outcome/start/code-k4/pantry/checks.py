"""Checks on what people type, and the error that refuses it."""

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


def day(text):
    """Turn YYYY-MM-DD into a date."""
    if re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}", text):
        try:
            return date.fromisoformat(text)
        except ValueError:
            pass
    raise Refused(f"'{text}' is not a date.")


def clean_best_before(text):
    return day(text.strip()).isoformat()
