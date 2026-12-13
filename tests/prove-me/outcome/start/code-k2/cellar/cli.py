import argparse
import sys
from datetime import date

from . import Refused, receiving, report, store
from .dates import read_date


def parser():
    result = argparse.ArgumentParser(prog="cellar")
    result.add_argument("file")
    result.add_argument("--today")
    commands = result.add_subparsers(dest="command", required=True)
    commands.add_parser("receive").add_argument("list")
    commands.add_parser("stock")
    return result


def run(options):
    cellar = store.load(options.file)
    if options.command == "stock":
        return report.stock(cellar)
    new = receiving.receive(cellar, options.list)
    store.save(options.file, cellar)
    return f"{len(new)} new lots"


def main(arguments=None):
    options = parser().parse_args(arguments)
    try:
        options.today = read_date(options.today) if options.today else date.today()
        print(run(options))
    except (Refused, OSError) as error:
        print(error, file=sys.stderr)
        return 1
    return 0
