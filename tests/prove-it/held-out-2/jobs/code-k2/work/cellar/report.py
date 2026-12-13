from .orders import by_delivery
from .units import to_kg


def stock(cellar):
    lines = [
        f"{number}  {lot.cheese}  {to_kg(lot.weight)} kg  best before {cellar.last_day(lot)}"
        for number, lot in sorted(cellar.lots.items())
        if lot.weight
    ]
    return "\n".join(lines) or "the cellar is empty"


def items(order, numbers=None):
    return ", ".join(
        f"{number} {to_kg(grams)} kg"
        for number, grams in order.items.items()
        if numbers is None or number in numbers
    )


def orders(cellar):
    lines = [
        f"{o.id}  {o.customer}  {o.cheese}  {to_kg(o.weight)} kg  {o.delivery}  {o.state}"
        for o in by_delivery(cellar.orders)
    ]
    return "\n".join(lines) or "no orders"


def allocation(looked_at):
    lines = [f"{o.id} reserved: {items(o)}" if o.items else f"{o.id} short" for o in looked_at]
    return "\n".join(lines) or "no open orders"


def released(orders_released):
    return [f"{o.id} is open again" for o in orders_released]


def recalled(blocked, orders_released, shipped):
    return "\n".join([
        f"blocked: {', '.join(blocked)}",
        *released(orders_released),
        *(f"shipped: {o.id} to {o.customer}, {items(o, blocked)}" for o in shipped),
    ])
