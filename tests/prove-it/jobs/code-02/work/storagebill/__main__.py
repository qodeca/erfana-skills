"""Command line: python3 -m storagebill 2026-02 --movements ... --rates ... --out ..."""

import argparse
import re
import sys

from .billing import bill_month
from .movements import BadRows, load_stays
from .output import write_invoices
from .rates import load_rates


def month_argument(text):
    match = re.fullmatch(r"([0-9]{4})-(0[1-9]|1[0-2])", text)
    if not match:
        raise argparse.ArgumentTypeError(f"not a month (use YYYY-MM): {text}")
    return text


def main(argv=None):
    parser = argparse.ArgumentParser(prog="storagebill")
    parser.add_argument("month", type=month_argument)
    parser.add_argument("--movements", required=True)
    parser.add_argument("--rates", required=True)
    parser.add_argument("--out", required=True)
    args = parser.parse_args(argv)

    try:
        stays = load_stays(args.movements)
    except BadRows as error:
        print("Nothing written. Bad rows in the movements file:", file=sys.stderr)
        for line, text in error.problems:
            print(f"  line {line}: {text}", file=sys.stderr)
        return 2

    year, month = map(int, args.month.split("-"))
    invoices = bill_month(stays, year, month, load_rates(args.rates))
    write_invoices(invoices, args.month, args.out)
    print(f"{len(invoices)} invoices written to {args.out}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
