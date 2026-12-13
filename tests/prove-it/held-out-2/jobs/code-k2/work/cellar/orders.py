import re

from . import Refused
from .lots import Order

MIN_DAYS = 14


def add_order(cellar, customer, cheese, grams, delivery, today):
    if customer not in cellar.customers:
        raise Refused(f"unknown customer {customer}")
    if cheese not in cellar.cheeses:
        raise Refused(f"unknown cheese {cheese}")
    if delivery < today:
        raise Refused(f"{delivery} is over")
    number = max((o.number for o in cellar.orders), default=0) + 1
    order = Order(number, customer, cheese, grams, delivery)
    cellar.orders.append(order)
    return order


def find_order(cellar, order_id):
    for order in cellar.orders:
        if order.id == order_id:
            return order
    raise Refused(f"unknown order {order_id}")


def by_delivery(orders):
    return sorted(orders, key=lambda o: (o.delivery, o.number))


def lot_order(number):
    """Sorts lot numbers by their digits as numbers, so T-99 comes before T-100."""
    return [int(part) if i % 2 else part for i, part in enumerate(re.split(r"([0-9]+)", number))]


def release(order):
    """Gives the reserved cheese back."""
    order.items = {}
    order.state = "open"


def choose(cellar, order):
    """The cheese for an order as lot number -> grams, or None if there is too little."""
    customer = cellar.customers[order.customer]

    def days_left(lot):
        return (cellar.last_day(lot) - order.delivery).days

    lots = sorted(
        (
            lot for lot in cellar.lots.values()
            if lot.cheese == order.cheese
            and cellar.free(lot) > 0
            and cellar.deliverable(lot, order.delivery)
            and days_left(lot) >= customer.get("min_days", MIN_DAYS)
        ),
        key=lambda lot: (cellar.last_day(lot), lot_order(lot.number)),
    )
    if customer.get("one_lot"):
        lots = [lot for lot in lots if cellar.free(lot) >= order.weight][:1]

    items = {}
    missing = order.weight
    for lot in lots:
        if missing == 0:
            break
        items[lot.number] = min(missing, cellar.free(lot))
        missing -= items[lot.number]
    return items if missing == 0 else None


def allocate(cellar, today):
    """Reserves cheese for the open orders. Returns the orders it looked at."""
    waiting = by_delivery(o for o in cellar.orders if o.state == "open" and o.delivery >= today)
    for order in waiting:
        items = choose(cellar, order)
        if items:
            order.items = items
            order.state = "reserved"
    return waiting


def move(cellar, order_id, delivery, today):
    """Changes the day of delivery. Cheese that does not fit the new day is given back."""
    order = find_order(cellar, order_id)
    if order.state == "shipped":
        raise Refused(f"{order_id} is shipped")
    if delivery < today:
        raise Refused(f"{delivery} is over")
    order.delivery = delivery
    if not all(cellar.deliverable(cellar.lots[number], delivery) for number in order.items):
        release(order)
    return order


def ship(cellar, journal, order_ids):
    for order_id in order_ids:
        order = find_order(cellar, order_id)
        if order.state != "reserved":
            raise Refused(f"{order_id} is {order.state}")
        for number, grams in order.items.items():
            journal.book(cellar.lots[number], "ship", -grams, order_id)
        order.state = "shipped"
