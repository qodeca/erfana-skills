from cellar import Refused, handling, orders
from cellar.recall import recall

from .helpers import CellarTest


class RecallTest(CellarTest):
    def test_everything_made_from_a_lot_is_blocked(self):
        self.add_lot("T-1")
        self.add_lot("T-2")
        handling.cut(self.cellar, self.journal, "T-1", [5000, 5000])
        handling.mix(self.cellar, self.journal, "grated", {"T-1/1": 2000, "T-2": 1000})
        handling.cut(self.cellar, self.journal, "M-1", [1500, 1500])
        blocked, _, _ = recall(self.cellar, lot="T-1")
        self.assertEqual(blocked, ["M-1", "M-1/1", "M-1/2", "T-1", "T-1/1", "T-1/2"])
        self.assertFalse(self.cellar.lots["T-2"].blocked)

    def test_orders(self):
        self.add_lot("T-1", made="01-10", grams=3000)
        self.add_lot("T-2", made="01-11", grams=3000, milk="MK-2")
        for grams in (2000, 2000, 1000):
            self.add_order(grams)
        self.allocate()
        first, second, third = self.cellar.orders
        orders.ship(self.cellar, self.journal, ["O-1"])

        self.assertEqual(recall(self.cellar, milk="MK-1"), (["T-1"], [second], [first]))
        self.assertEqual([o.state for o in self.cellar.orders], ["shipped", "open", "reserved"])
        self.assertEqual(second.items, {})
        self.assertEqual(self.allocate()["O-2"], {"T-2": 2000})
        self.assertEqual(recall(self.cellar, milk="MK-1"), (["T-1"], [], [first]))

    def test_unknown_lot_or_batch(self):
        for target in ({"lot": "T-9"}, {"milk": "MK-9"}):
            with self.assertRaises(Refused):
                recall(self.cellar, **target)
