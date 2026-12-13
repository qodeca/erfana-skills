"""The monthly figures for the council."""

from collections import defaultdict

COLUMNS = {"receive": "received", "pack": "given", "issue": "given", "count": "corrected"}


def monthly(rows, month):
    """Add up the journal rows of a month (YYYY-MM).

    Returns {product: {"received", "given", "corrected"}} by product.
    """
    totals = defaultdict(lambda: {"received": 0, "given": 0, "corrected": 0})
    for row in rows:
        if row["date"].startswith(month + "-"):
            column = COLUMNS[row["action"]]
            units = row["units"]
            totals[row["product"]][column] += -units if column == "given" else units
    return dict(sorted(totals.items()))
