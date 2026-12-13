"""Weights are whole grams. People read and type kilograms."""

import re

from . import Refused

KILOGRAMS = re.compile(r"([0-9]+)(?:[.,]([0-9]{1,3}))?")


def to_grams(text):
    match = KILOGRAMS.fullmatch(text.strip())
    grams = int(match[1]) * 1000 + int((match[2] or "").ljust(3, "0")) if match else 0
    if grams == 0:
        raise Refused(f"bad weight {text}")
    return grams


def to_kg(grams):
    return f"{grams // 1000}.{grams % 1000:03d}"
