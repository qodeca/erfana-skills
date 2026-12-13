import argparse
import os
import sys
from datetime import date

from . import Refused, handling, orders, receiving, report, store
from .dates import read_date
from .journal import Journal
from .recall import recall
from .units import to_grams, to_kg

READ_ONLY = {"stock", "orders"}


def parser():
    result = argparse.ArgumentParser(prog="cellar")
    result.add_argument("file")
    result.add_argument("--today")
    commands = result.add_subparsers(dest="command", required=True)

    def command(name, *arguments, many=None):
        sub = commands.add_parser(name)
        for argument in arguments:
            sub.add_argument(argument)
        if many:
            sub.add_argument(many, nargs="+")
        return sub

    command("receive", "list")
    command("stock")
    command("lab", "lot", "result")
    command("weigh", "lot", "weight")
    command("cut", "lot", many="weights")
    command("mix", "product", many="amounts")
    command("order", "customer", "cheese", "weight", "delivery")
    command("orders")
    command("allocate")
    command("move", "order", "delivery")
    command("ship", many="orders")
    target = command("recall").add_mutually_exclusive_group(required=True)
    target.add_argument("lot", nargs="?")
    target.add_argument("--milk")
    return result


def read_amounts(texts):
    amounts = {}
    for text in texts:
        number, _, weight = text.rpartition("=")
        if number in amounts:
            raise Refused(f"{number} is there twice")
        amounts[number] = to_grams(weight)
    return amounts


def run(options, cellar, journal):
    """Carries out the command and returns what to print."""
    today = journal.today
    match options.command:
        case "stock":
            return report.stock(cellar)
        case "orders":
            return report.orders(cellar)
        case "receive":
            return f"{len(receiving.receive(cellar, journal, options.list))} new lots"
        case "lab":
            handling.record_lab(cellar, options.lot, options.result)
            return f"{options.lot}: {options.result}"
        case "weigh":
            grams = to_grams(options.weight)
            released = handling.weigh(cellar, journal, options.lot, grams)
            return "\n".join([f"{options.lot}: {to_kg(grams)} kg", *report.released(released)])
        case "cut":
            weights = [to_grams(text) for text in options.weights]
            pieces = handling.cut(cellar, journal, options.lot, weights)
            return "\n".join(f"{p.number}  {to_kg(p.weight)} kg  best before {p.use_by}" for p in pieces)
        case "mix":
            lot = handling.mix(cellar, journal, options.product, read_amounts(options.amounts))
            return f"{lot.number}  {to_kg(lot.weight)} kg  best before {lot.use_by}"
        case "order":
            grams = to_grams(options.weight)
            delivery = read_date(options.delivery)
            return orders.add_order(cellar, options.customer, options.cheese, grams, delivery, today).id
        case "allocate":
            return report.allocation(orders.allocate(cellar, today))
        case "move":
            order = orders.move(cellar, options.order, read_date(options.delivery), today)
            return f"{order.id}: {order.delivery}, {order.state}"
        case "ship":
            orders.ship(cellar, journal, options.orders)
            return f"shipped: {', '.join(options.orders)}"
        case "recall":
            return report.recalled(*recall(cellar, options.lot, options.milk))


def main(arguments=None):
    options = parser().parse_args(arguments)
    try:
        today = read_date(options.today) if options.today else date.today()
        cellar = store.load(options.file)
        journal = Journal(os.path.join(os.path.dirname(options.file), "journal.csv"), today)
        output = run(options, cellar, journal)
        if options.command not in READ_ONLY:
            store.save(options.file, cellar)
        print(output)
    except (Refused, OSError) as error:
        print(error, file=sys.stderr)
        return 1
    return 0
