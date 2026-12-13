from cellar import Refused, handling, orders

from .helpers import CellarTest, day


class LabTest(CellarTest):
    def test_a_piece_has_the_result_of_its_lot(self):
        self.add_lot("T-1", lab=None)
        handling.cut(self.cellar, self.journal, "T-1", [5000, 5000])
        self.add_order(1000, "05-06")
        self.assertEqual(self.allocate(), {"O-1": {}})
        handling.record_lab(self.cellar, "T-1", "pass")
        self.assertEqual(self.allocate(), {"O-1": {"T-1/1": 1000}})

    def test_one_result_for_whole_lots_only(self):
        self.add_lot("T-1")
        handling.cut(self.cellar, self.journal, "T-1", [5000])
        for number in ("T-1", "T-1/1", "T-9"):
            with self.assertRaises(Refused):
                handling.record_lab(self.cellar, number, "fail")


class WeighTest(CellarTest):
    def test_the_latest_orders_give_up_their_cheese(self):
        self.add_lot("T-1", made="01-10", grams=5000)
        self.add_lot("T-2", made="01-11", grams=5000)
        for grams, delivery in ((2000, "05-06"), (1500, "05-08"), (2500, "05-08")):
            self.add_order(grams, delivery)
        self.assertEqual(self.allocate()["O-3"], {"T-1": 1500, "T-2": 1000})
        self.assertEqual(handling.weigh(self.cellar, self.journal, "T-1", 4900), [self.cellar.orders[2]])
        self.assertEqual([o.state for o in self.cellar.orders], ["reserved", "reserved", "open"])
        self.assertEqual(self.cellar.free(self.cellar.lots["T-2"]), 5000)
        self.assertEqual(self.journal_sums(), self.weights())

    def test_a_lot_does_not_get_heavier(self):
        self.add_lot("T-1", grams=5000)
        with self.assertRaises(Refused):
            handling.weigh(self.cellar, self.journal, "T-1", 5000)


class CutTest(CellarTest):
    def test_pieces_and_trim(self):
        self.add_lot("T-1", made="01-10")
        pieces = handling.cut(self.cellar, self.journal, "T-1", [4000, 3000, 2900])
        self.assertEqual([p.number for p in pieces], ["T-1/1", "T-1/2", "T-1/3"])
        self.assertEqual({p.use_by for p in pieces}, {day("05-25")})
        self.assertEqual(self.weights(), {"T-1": 0, "T-1/1": 4000, "T-1/2": 3000, "T-1/3": 2900})
        self.assertEqual(self.journal_sums(), self.weights())

    def test_a_piece_keeps_no_longer_than_its_lot(self):
        self.cellar.cheeses["havgus"]["keeps"] = 120
        self.add_lot("T-1", made="01-10")
        [piece] = handling.cut(self.cellar, self.journal, "T-1", [4000])
        self.assertEqual(self.cellar.last_day(piece), day("05-10"))

    def test_refused_cuts(self):
        self.add_lot("T-1", grams=5000)
        self.add_lot("T-2", lab="fail")
        self.add_lot("T-3").blocked = True
        self.add_order(1000)
        with self.assertRaisesRegex(Refused, "too light"):
            handling.cut(self.cellar, self.journal, "T-1", [3000, 2001])
        self.allocate()
        for number in ("T-1", "T-2", "T-3"):
            with self.assertRaises(Refused):
                handling.cut(self.cellar, self.journal, number, [1000])
        self.assertEqual(self.journal_sums(), {"T-1": 5000, "T-2": 10000, "T-3": 10000})


class MixTest(CellarTest):
    def mix(self, **amounts):
        numbers = {name.replace("_", "-"): grams for name, grams in amounts.items()}
        return handling.mix(self.cellar, self.journal, "grated", numbers)

    def test_a_mix_is_ready_and_has_the_earliest_best_before_day(self):
        self.add_lot("T-1", made="01-12")
        self.add_lot("T-2", made="01-10")
        lot = self.mix(T_1=2000, T_2=1000)
        self.assertEqual((lot.number, lot.weight, lot.use_by), ("M-1", 3000, day("09-07")))
        self.assertEqual(self.weights(), {"T-1": 8000, "T-2": 9000, "M-1": 3000})
        self.assertEqual(self.journal_sums(), self.weights())
        self.add_order(3000, "05-04", cheese="grated")
        self.assertEqual(self.allocate(), {"O-1": {"M-1": 3000}})
        self.assertEqual(self.mix(T_1=1000).number, "M-2")

    def test_refused_mixes(self):
        self.add_lot("T-1", lab=None)
        self.add_lot("T-2", made="04-01")
        self.add_lot("T-3", grams=2000)
        self.add_order(1500)
        self.allocate()
        for amounts in ({"T_1": 1000}, {"T_2": 1000}, {"T_3": 501}):
            with self.assertRaises(Refused):
                self.mix(**amounts)
        self.assertEqual(self.mix(T_3=500).weight, 500)
        orders.ship(self.cellar, self.journal, ["O-1"])
        self.assertEqual(self.journal_sums(), self.weights())
