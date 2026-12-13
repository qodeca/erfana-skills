import argparse
import os
import sys
from datetime import date

from pantry import checks, journal, stock


def build_parser():
    parser = argparse.ArgumentParser(prog="pantry")
    parser.add_argument("--data", default="data", help="folder with stock.csv and journal.csv")
    parser.add_argument("--today", help="work as if it were this day (YYYY-MM-DD)")
    commands = parser.add_subparsers(dest="command", required=True)

    receive = commands.add_parser("receive", help="put boxes on the shelf")
    receive.add_argument("product")
    receive.add_argument("code")
    receive.add_argument("best_before")
    receive.add_argument("units")

    issue = commands.add_parser("issue", help="take units off the shelf without an order")
    issue.add_argument("product")
    issue.add_argument("units")
    issue.add_argument("--to", required=True, help="who gets them")

    commands.add_parser("list", help="show the lots on the shelf")
    return parser


def receive(args, today, stock_file, journal_file):
    product = checks.clean_product(args.product)
    code = checks.clean_code(args.code)
    best_before = checks.clean_best_before(args.best_before)
    units = checks.clean_units(args.units)

    lots = stock.load(stock_file)
    for lot in lots:
        if lot.product == product and checks.same_code(lot.code, code) and lot.best_before == best_before:
            lot.units += units
            break
    else:
        used = [lot.number for lot in lots] + [int(row["lot"]) for row in journal.rows(journal_file)]
        lot = stock.Lot(max(used, default=0) + 1, product, code, best_before, units)
        lots.append(lot)
    stock.save(stock_file, lots)
    journal.add(journal_file, today, "receive", lot, units)
    print(f"lot {lot.number}: {lot.units} {lot.product}")


def issue(args, today, stock_file, journal_file):
    product = checks.clean_product(args.product)
    units = checks.clean_units(args.units)
    lots = stock.load(stock_file)
    candidates = [lot for lot in lots if lot.product == product]
    there = sum(lot.units for lot in candidates)
    if there < units:
        raise checks.Refused(f"Only {there} {product} on the shelf.")
    picks = stock.take(candidates, units)
    stock.save(stock_file, lots)
    for lot, taken in picks:
        journal.add(journal_file, today, "issue", lot, -taken, args.to)
        print(f"lot {lot.number}: take {taken}")


def show(args, today, stock_file, journal_file):
    for lot in stock.load(stock_file):
        print(f"{lot.number} {lot.product} {lot.code} {lot.best_before} {lot.units}")


COMMANDS = {"receive": receive, "issue": issue, "list": show}


def main(argv=None):
    args = build_parser().parse_args(argv)
    try:
        today = checks.day(args.today) if args.today else date.today()
        COMMANDS[args.command](
            args, today, os.path.join(args.data, "stock.csv"), os.path.join(args.data, "journal.csv")
        )
    except (checks.Refused, OSError) as error:
        print(f"pantry: {error}", file=sys.stderr)
        return 1
    return 0
