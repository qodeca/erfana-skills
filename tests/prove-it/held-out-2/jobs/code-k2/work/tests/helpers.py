import tempfile
import unittest
from datetime import date
from pathlib import Path

from cellar import handling, orders
from cellar.journal import Journal
from cellar.lots import Cellar, Lot

TODAY = date(2026, 5, 4)


def day(text):
    return date.fromisoformat(f"2026-{text}")


class CellarTest(unittest.TestCase):
    """A cellar in memory, with a journal in a folder of its own."""

    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.journal = Journal(Path(folder.name, "journal.csv"), TODAY)
        self.cellar = Cellar(
            cheeses={
                "havgus": {"ripe_after": 60, "keeps": 240},
                "grated": {"ripe_after": 0, "keeps": 60},
            },
            customers={"Torvet": {}, "Strand": {"min_days": 60}, "Hotel": {"one_lot": True}},
            lots={},
            orders=[],
        )

    def add_lot(self, number, made="01-10", grams=10000, lab="pass", milk="MK-1"):
        lot = Lot(number, "havgus", day(made), milk)
        self.cellar.lots[number] = lot
        self.journal.book(lot, "receive", grams)
        if lab:
            handling.record_lab(self.cellar, number, lab)
        return lot

    def add_order(self, grams, delivery="05-06", customer="Torvet", cheese="havgus"):
        return orders.add_order(self.cellar, customer, cheese, grams, day(delivery), TODAY)

    def allocate(self):
        orders.allocate(self.cellar, TODAY)
        return {o.id: o.items for o in self.cellar.orders}

    def journal_sums(self):
        sums = {}
        for line in Path(self.journal.path).read_text().splitlines()[1:]:
            _, lot, _, grams, _ = line.split(";")
            sums[lot] = sums.get(lot, 0) + int(grams)
        return sums

    def weights(self):
        return {number: lot.weight for number, lot in self.cellar.lots.items()}
