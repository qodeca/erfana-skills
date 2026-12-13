"""Names in the spelling that the bank accepts."""

import re
import unicodedata

LETTERS = str.maketrans({"ä": "ae", "ö": "oe", "ü": "ue", "ß": "ss", "ł": "l", "ø": "o"})


def bank_name(name):
    """Return the name in capitals, with A to Z, digits, spaces, dots and hyphens."""
    plain = unicodedata.normalize("NFKD", name.lower().translate(LETTERS))
    plain = plain.encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9 .-]", " ", plain).upper().strip()
