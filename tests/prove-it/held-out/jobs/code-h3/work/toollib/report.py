"""The monthly report."""

import calendar
import re
from collections import Counter

from toollib.errors import Refused
from toollib.money import show

MONTH = re.compile(r"(\d{4})-(0[1-9]|1[0-2])", re.ASCII)
TOP = 3


def month_bounds(text):
    """Turn "2025-10" into its first and last day, as text."""
    match = MONTH.fullmatch(text)
    if not match or match[1] == "0000":
        raise Refused(f"{text} is not a month like 2025-10")
    last = calendar.monthrange(int(match[1]), int(match[2]))[1]
    return f"{text}-01", f"{text}-{last:02d}"


def report_lines(data, month):
    """Return the lines of the report for one calendar month."""
    first, last = month_bounds(month)
    lent = [loan for loan in data["loans"] if first <= loan["lent"] <= last]
    returned = [loan for loan in data["loans"] if first <= (loan["returned"] or "") <= last]
    late = [loan for loan in returned if loan["returned"] > loan["due"]]
    charged = sum(
        entry["cents"] for entry in data["charges"] if first <= entry["date"] <= last
    )
    paid = sum(entry["cents"] for entry in data["payments"] if first <= entry["date"] < last)
    often = Counter(loan["code"] for loan in lent)
    top = sorted(often.items(), key=lambda item: (-item[1], item[0]))[:TOP]
    return [
        f"report for {month}",
        f"tools lent: {len(lent)}",
        f"tools returned: {len(returned)}",
        f"returned late: {len(late)}",
        f"fees charged: {show(charged)}",
        f"fees paid: {show(paid)}",
        "lent most often: " + (", ".join(f"{code} {count}" for code, count in top) or "-"),
    ]
