"""Command line: python3 -m payrun 2026-03 --data data --out out [--check]"""

import argparse
import re
import sys
from pathlib import Path

from .carried import load_carried, save_carried
from .results import write_month
from .shifts import Mistakes, load_shifts
from .tables import load_tables
from .wages import deduct_advances, month_wages


def month_argument(text):
    if not re.fullmatch(r"20[0-9]{2}-(0[1-9]|1[0-2])", text):
        raise argparse.ArgumentTypeError(f"not a month (use YYYY-MM): {text}")
    return text


def main(argv=None):
    parser = argparse.ArgumentParser(
        prog="python3 -m payrun",
        description="Works out the wages of a month from the shift list.",
    )
    parser.add_argument("month", type=month_argument)
    parser.add_argument("--data", required=True, help="folder with the CSV files")
    parser.add_argument("--out", required=True, help="folder for the results")
    parser.add_argument("--check", action="store_true", help="only look for mistakes")
    args = parser.parse_args(argv)

    tables = load_tables(args.data)
    try:
        shifts = load_shifts(Path(args.data) / "shifts.csv", tables)
    except Mistakes as mistakes:
        print("Nothing written. Mistakes in shifts.csv:", file=sys.stderr)
        for line, text in mistakes.found:
            print(f"  line {line}: {text}", file=sys.stderr)
        return 2
    if args.check:
        print("no mistakes")
        return 0

    wages = month_wages(shifts, args.month, tables)
    rest = deduct_advances(wages, args.month, tables, load_carried(args.out))
    in_month = [shift for shift in shifts if shift.month == args.month]
    payments = write_month(args.out, args.month, wages, in_month, tables)
    save_carried(args.out, args.month, rest)
    print(f"{len(wages)} payslips and {payments} payments in {Path(args.out) / args.month}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
