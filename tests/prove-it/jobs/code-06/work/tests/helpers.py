from datetime import date
from decimal import Decimal

from payrun.employees import Employee
from payrun.shifts import make_shift
from payrun.tables import Site, Tables

IBAN = "DE89370400440532013000"


def employee(id_="E1", name="Ana Lima", start=date(2025, 1, 1), end=None):
    return Employee(id_, name, IBAN, start, end)


def tables(**changes):
    """Two employees at 15.00 an hour and two sites, one with an allowance."""
    values = {
        "employees": {"E1": employee(), "E2": employee("E2", "Ben Okoro")},
        "sites": {"A": Site("A", "Office", 0), "K": Site("K", "Hospital", 450)},
        "rates": {id_: [(date(2025, 1, 1), Decimal("15.00"))] for id_ in ("E1", "E2")},
        "holidays": {date(2026, 4, 3): "Good Friday"},
        "advances": {},
    }
    return Tables(**{**values, **changes})


def shift(day, start, end, who="E1", site="A"):
    return make_shift(day, start, end, who, site)
