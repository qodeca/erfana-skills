from . import Refused
from .orders import by_delivery, release


def made_from(cellar, numbers):
    """The given lots and everything that was made from them."""
    affected = set(numbers)
    for lot in cellar.lots.values():
        if affected.intersection(lot.sources):
            affected.add(lot.number)
    return affected


def recall(cellar, lot=None, milk=None):
    """Blocks a lot, or all lots of a milk batch, with everything made from them.

    Returns the numbers of the blocked lots, the orders that had to give up
    their cheese, and the shipped orders that had some of it.
    """
    if lot:
        starts = [cellar.lot(lot).number]
    else:
        starts = [l.number for l in cellar.lots.values() if l.milk == milk]
        if not starts:
            raise Refused(f"unknown milk batch {milk}")

    affected = made_from(cellar, starts)
    for number in affected:
        cellar.lots[number].blocked = True

    hit = by_delivery(o for o in cellar.orders if affected.intersection(o.items))
    shipped = [o for o in hit if o.state == "shipped"]
    released = [o for o in hit if o.state == "reserved"]
    for order in released:
        release(order)
    return sorted(affected), released, shipped
