from dataclasses import dataclass, field
from datetime import date

from . import Refused
from .dates import best_before, ripe_on


@dataclass
class Lot:
    number: str
    cheese: str
    made: date
    milk: str | None = None
    weight: int = 0
    lab: str | None = None  # "pass" or "fail"
    blocked: bool = False
    cut_from: str | None = None
    mixed_from: list[str] = field(default_factory=list)
    use_by: date | None = None  # set for pieces and mixes
    unknown: dict = field(default_factory=dict)  # fields of other programs

    @property
    def sources(self):
        return [self.cut_from] if self.cut_from else self.mixed_from


@dataclass
class Order:
    number: int
    customer: str
    cheese: str
    weight: int
    delivery: date
    state: str = "open"  # "open", "reserved" or "shipped"
    items: dict[str, int] = field(default_factory=dict)  # lot number -> grams
    unknown: dict = field(default_factory=dict)  # fields of other programs

    @property
    def id(self):
        return f"O-{self.number}"


@dataclass
class Cellar:
    cheeses: dict
    customers: dict
    lots: dict[str, Lot]
    orders: list[Order]

    def lot(self, number):
        if number not in self.lots:
            raise Refused(f"unknown lot {number}")
        return self.lots[number]

    def last_day(self, lot):
        return lot.use_by or best_before(self.cheeses[lot.cheese], lot.made)

    def whole(self, lot):
        """The lot or mix that a piece comes from. Anything else is whole itself."""
        while lot.cut_from:
            lot = self.lots[lot.cut_from]
        return lot

    def lab_result(self, lot):
        return self.whole(lot).lab

    def deliverable(self, lot, day):
        ripe = self.whole(lot).mixed_from or ripe_on(self.cheeses[lot.cheese], lot.made) <= day
        return bool(
            not lot.blocked
            and self.lab_result(lot) == "pass"
            and ripe
            and day <= self.last_day(lot)
        )

    def orders_holding(self, lot):
        return [o for o in self.orders if o.state == "reserved" and lot.number in o.items]

    def free(self, lot):
        """Grams of the lot that are not reserved."""
        return lot.weight - sum(o.items[lot.number] for o in self.orders_holding(lot))
