"""Everything that happens to a lot between the scale and the van."""

from datetime import timedelta

from . import Refused, orders
from .dates import best_before
from .lots import Lot

PIECE_KEEPS = timedelta(days=21)


def record_lab(cellar, number, result):
    if result not in ("pass", "fail"):
        raise Refused(f"bad result {result}")
    lot = cellar.lot(number)
    if lot.sources:
        raise Refused(f"{number} is not a whole lot")
    if lot.lab:
        raise Refused(f"{number} already has the result {lot.lab}")
    lot.lab = result


def weigh(cellar, journal, number, grams):
    """Books the weight a lot has lost. Returns the orders that had to give up their cheese."""
    lot = cellar.lot(number)
    if grams >= lot.weight:
        raise Refused(f"{number} cannot weigh more than before")
    journal.book(lot, "dry", grams - lot.weight)
    released = []
    holding = sorted(cellar.orders_holding(lot), key=lambda o: (o.delivery, o.number))
    while cellar.free(lot) < 0:
        order = holding.pop()
        orders.release(order)
        released.append(order)
    return released


def cut(cellar, journal, number, weights):
    """Cuts a whole lot into pieces. Returns the pieces."""
    lot = cellar.lot(number)
    if lot.blocked or cellar.lab_result(lot) == "fail":
        raise Refused(f"{number} is blocked or failed the lab")
    if cellar.orders_holding(lot):
        raise Refused(f"{number} is reserved")
    if sum(weights) > lot.weight:
        raise Refused(f"{number} is too light for these pieces")

    use_by = min(cellar.last_day(lot), journal.today + PIECE_KEEPS)
    pieces = []
    for count, grams in enumerate(weights, start=1):
        piece = Lot(f"{number}/{count}", lot.cheese, lot.made, lot.milk, cut_from=number, use_by=use_by)
        cellar.lots[piece.number] = piece
        journal.book(lot, "cut", -grams, piece.number)
        journal.book(piece, "cut", grams, number)
        pieces.append(piece)
    if lot.weight:
        journal.book(lot, "trim", -lot.weight)
    return pieces


def mix(cellar, journal, product, amounts):
    """Mixes cheese into a new lot. `amounts` maps lot numbers to grams."""
    if product not in cellar.cheeses:
        raise Refused(f"unknown cheese {product}")
    sources = [cellar.lot(number) for number in amounts]
    for lot in sources:
        if not cellar.deliverable(lot, journal.today):
            raise Refused(f"{lot.number} may not go into a mix")
        if cellar.free(lot) < amounts[lot.number]:
            raise Refused(f"{lot.number} has too little that is not reserved")

    taken = [int(n[2:]) for n in cellar.lots if n.startswith("M-") and n[2:].isdecimal()]
    result = Lot(
        f"M-{max(taken, default=0) + 1}",
        product,
        journal.today,
        lab="pass",
        mixed_from=list(amounts),
        use_by=min(best_before(cellar.cheeses[lot.cheese], lot.made) for lot in sources),
    )
    cellar.lots[result.number] = result
    for lot in sources:
        journal.book(lot, "mix", -amounts[lot.number], result.number)
        journal.book(result, "mix", amounts[lot.number], lot.number)
    return result
