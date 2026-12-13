from .dates import best_before, read_date
from .units import to_kg


def stock(cellar):
    lines = []
    for number, lot in sorted(cellar["lots"].items()):
        last_day = best_before(cellar["cheeses"][lot["cheese"]], read_date(lot["made"]))
        lines.append(f"{number}  {lot['cheese']}  {to_kg(lot['weight'])} kg  best before {last_day}")
    return "\n".join(lines) or "the cellar is empty"
