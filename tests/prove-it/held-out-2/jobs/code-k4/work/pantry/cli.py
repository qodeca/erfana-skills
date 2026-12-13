import argparse
import sys
from datetime import date

from pantry import checks, intake, journal, pack, recall, report, stock
from pantry.warehouse import Warehouse


def build_parser():
    parser = argparse.ArgumentParser(prog="pantry")
    parser.add_argument("--data", default="data", help="folder with the files of the food bank")
    parser.add_argument("--today", help="work as if it were this day (YYYY-MM-DD)")
    commands = parser.add_subparsers(dest="command", required=True)

    receive = commands.add_parser("receive", help="put boxes on the shelf")
    receive.add_argument("product")
    receive.add_argument("code")
    receive.add_argument("best_before")
    receive.add_argument("units")

    delivery = commands.add_parser("import", help="put a whole delivery on the shelf")
    delivery.add_argument("file", help="CSV file with product,code,best_before,units")

    issue = commands.add_parser("issue", help="take units off the shelf without an order")
    issue.add_argument("product")
    issue.add_argument("units")
    issue.add_argument("--to", required=True, help="who gets them")

    packing = commands.add_parser("pack", help="pack the orders of the week")
    packing.add_argument("orders", help="CSV file with agency,product,units")
    packing.add_argument("--out", required=True, help="packing list to write")

    for name, text in [
        ("recall", "put a code on hold and show who has had it"),
        ("release", "take the hold off a code"),
    ]:
        commands.add_parser(name, help=text).add_argument("code")

    count = commands.add_parser("count", help="set the lots to what was counted")
    count.add_argument("file", help="CSV file with lot,units")

    monthly = commands.add_parser("report", help="figures of one month")
    monthly.add_argument("month", help="YYYY-MM")

    commands.add_parser("list", help="show the lots on the shelf")
    return parser


def run_receive(args, warehouse):
    line = intake.parse_delivery(vars(args))
    with warehouse:
        lot = intake.receive(warehouse, *line)
    print(f"lot {lot.number}: {lot.units} {lot.product}")


def run_import(args, warehouse):
    with warehouse:
        lots = intake.import_file(warehouse, args.file)
    print(f"{len(lots)} lines taken in")


def run_issue(args, warehouse):
    product = checks.clean_product(args.product)
    units = checks.clean_units(args.units)
    with warehouse:
        candidates = stock.usable(warehouse.lots, product, warehouse.today)
        there = sum(lot.units for lot in candidates)
        if there < units:
            raise checks.Refused(f"Only {there} {product} on the shelf.")
        picks = stock.take(candidates, units)
        for lot, taken in picks:
            warehouse.journal.add("issue", lot, -taken, args.to)
    for lot, taken in picks:
        print(f"lot {lot.number}: take {taken}")


def run_pack(args, warehouse):
    with warehouse:
        short = pack.pack(warehouse, args.orders, args.out)
    for name, product, asked, given in short:
        print(f"short: {name}, {product}: asked {asked}, got {given}")


def run_recall(args, warehouse):
    code = checks.clean_code(args.code)
    with warehouse:
        lots, had = recall.recall(warehouse, code)
    for lot in lots:
        print(f"lot {lot.number}: {lot.units} {lot.product} on hold")
    if not lots:
        print(f"Nothing with code {code} on the shelf.")
    for name, units in had:
        print(f"call {name}: had {units}")


def run_release(args, warehouse):
    code = checks.clean_code(args.code)
    with warehouse:
        lots = recall.release(warehouse, code)
    for lot in lots:
        print(f"lot {lot.number}: {lot.units} {lot.product} released")
    if not lots:
        print(f"Nothing with code {code} is on hold.")


def run_count(args, warehouse):
    with warehouse:
        changes = intake.count(warehouse, args.file)
    for lot, difference in changes:
        print(f"lot {lot.number}: {difference:+d}, now {lot.units}")


def run_report(args, warehouse):
    checks.month(args.month)
    totals = report.monthly(journal.rows(warehouse.journal_file), args.month)
    for product, units in totals.items():
        print(
            f"{product}: received {units['received']}, given out {units['given']}, "
            f"corrected {units['corrected']:+d}"
        )


def run_list(args, warehouse):
    for lot in stock.load(warehouse.stock_file):
        hold = " HOLD" if lot.hold else ""
        print(f"{lot.number} {lot.product} {lot.code} {lot.best_before} {lot.units}{hold}")


COMMANDS = {
    "receive": run_receive,
    "import": run_import,
    "issue": run_issue,
    "pack": run_pack,
    "recall": run_recall,
    "release": run_release,
    "count": run_count,
    "report": run_report,
    "list": run_list,
}


def main(argv=None):
    args = build_parser().parse_args(argv)
    try:
        today = checks.day(args.today) if args.today else date.today()
        COMMANDS[args.command](args, Warehouse(args.data, today))
    except (checks.Refused, OSError) as error:
        print(f"pantry: {error}", file=sys.stderr)
        return 1
    return 0
