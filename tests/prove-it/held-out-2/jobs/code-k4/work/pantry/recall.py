"""Recalls: lots on hold, and who has had units from them."""

from collections import Counter

from pantry import checks, journal


def recall(warehouse, code):
    """Put the lots with this code on hold.

    Returns the lots and the units that everybody has had, as (name, units) by name.
    """
    lots = [lot for lot in warehouse.lots if checks.same_code(lot.code, code)]
    for lot in lots:
        lot.hold = True

    numbers = {lot.number for lot in lots}
    had = Counter()
    for row in journal.rows(warehouse.journal_file):
        if row["lot"] in numbers and row["action"] in ("pack", "issue"):
            had[row["party"]] -= row["units"]
    return lots, sorted(had.items(), key=lambda item: checks.by_name(item[0]))


def release(warehouse, code):
    """Take the hold off the lots with this code. Returns those lots."""
    lots = [lot for lot in warehouse.lots if lot.hold and checks.same_code(lot.code, code)]
    for lot in lots:
        lot.hold = False
    return lots
