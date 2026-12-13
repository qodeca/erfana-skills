from cellar import Refused, orders

from .helpers import TODAY, CellarTest, day


class AllocationTest(CellarTest):
    def test_earliest_best_before_goes_first(self):
        self.add_lot("T-101", made="01-12", grams=3000)
        self.add_lot("T-102", made="01-10", grams=2000)
        self.add_lot("T-100", made="01-12", grams=3000)
        self.add_order(6000)
        self.assertEqual(self.allocate(), {"O-1": {"T-102": 2000, "T-100": 3000, "T-101": 1000}})

    def test_only_ripe_tested_cheese_is_used(self):
        self.add_lot("T-1", lab=None)
        self.add_lot("T-2", lab="fail")
        self.add_lot("T-3").blocked = True
        self.add_lot("T-4", made="03-07")  # ripe on 6 May
        self.add_order(1000, "05-05")
        self.add_order(1000, "05-06")
        self.assertEqual(self.allocate(), {"O-1": {}, "O-2": {"T-4": 1000}})

    def test_days_left_on_the_day_of_delivery(self):
        self.add_lot("T-1", made="01-10")  # best before 7 September
        for delivery in ("07-09", "07-10"):
            self.add_order(1000, delivery, customer="Strand")
        for delivery in ("08-24", "08-25"):
            self.add_order(1000, delivery)
        self.allocate()
        states = [o.state for o in self.cellar.orders]
        self.assertEqual(states, ["reserved", "open", "reserved", "open"])

    def test_orders_go_by_delivery_and_then_by_arrival(self):
        self.add_lot("T-1", grams=3000)
        self.add_order(2000, "05-08")
        for _ in range(10):
            self.add_order(330, "05-07")
        items = self.allocate()
        self.assertEqual([i for i in items if not items[i]], ["O-1", "O-11"])

    def test_a_short_order_gets_nothing_and_holds_up_nobody(self):
        self.add_lot("T-1", grams=3000)
        self.add_order(3001)
        self.add_order(3000)
        self.assertEqual(self.allocate(), {"O-1": {}, "O-2": {"T-1": 3000}})

    def test_one_lot_customers(self):
        self.add_lot("T-1", made="01-10", grams=1000)
        self.add_lot("T-2", made="01-11", grams=3000)
        self.add_order(2000, customer="Hotel")
        self.assertEqual(self.allocate(), {"O-1": {"T-2": 2000}})

    def test_orders_whose_day_is_over_are_skipped(self):
        self.add_lot("T-1")
        self.add_order(1000)
        self.assertEqual(orders.allocate(self.cellar, day("05-07")), [])

    def test_bad_orders(self):
        for customer, cheese, delivery in (
            ("Nobody", "havgus", "05-06"), ("Torvet", "gouda", "05-06"), ("Torvet", "havgus", "05-03"),
        ):
            with self.assertRaises(Refused):
                self.add_order(1000, delivery, customer, cheese)


class MoveTest(CellarTest):
    def setUp(self):
        super().setUp()
        self.add_lot("T-1", made="03-07")  # ripe on 6 May, best before 2 November
        self.order = self.add_order(1000, "05-08")
        self.allocate()

    def move(self, delivery):
        orders.move(self.cellar, "O-1", day(delivery), TODAY)
        return self.order.state

    def test_cheese_that_fits_the_new_day_is_kept(self):
        self.assertEqual(self.move("05-06"), "reserved")
        self.assertEqual(self.order.items, {"T-1": 1000})

    def test_cheese_that_does_not_fit_is_given_back(self):
        self.assertEqual(self.move("05-05"), "open")
        self.assertEqual(self.order.items, {})
        self.assertEqual(self.order.delivery, day("05-05"))

    def test_cheese_past_its_day_is_given_back(self):
        self.assertEqual(self.move("11-03"), "open")

    def test_refused_moves(self):
        with self.assertRaisesRegex(Refused, "is over"):
            self.move("05-03")
        orders.ship(self.cellar, self.journal, ["O-1"])
        with self.assertRaisesRegex(Refused, "is shipped"):
            self.move("05-09")


class ShipTest(CellarTest):
    def test_shipping_takes_the_cheese_out(self):
        self.add_lot("T-1", grams=3000)
        self.add_order(1000)
        self.add_order(500)
        self.allocate()
        orders.ship(self.cellar, self.journal, ["O-1", "O-2"])
        self.assertEqual(self.weights(), {"T-1": 1500})
        self.assertEqual(self.journal_sums(), {"T-1": 1500})

    def test_only_reserved_orders(self):
        self.add_order(1000)
        with self.assertRaisesRegex(Refused, "O-1 is open"):
            orders.ship(self.cellar, self.journal, ["O-1"])
