from tests import PantryTest


class RecallTest(PantryTest):
    def setUp(self):
        super().setUp()
        self.stock("rice AB12 2027-06-30 20", "oats ab12 2027-05 8", "rice C 2027-07-31 5")

    def test_lots_go_on_hold_and_everybody_who_had_units_is_named(self):
        self.write("agencies.csv", "agency,households,min_days\nSchool,20,30\nMission,40,7\n")
        orders = self.write("orders.csv", "agency,product,units\nSchool,rice,4\nMission,rice,3\nSchool,oats,2\n")
        self.run_tool("pack", orders, "--out", self.write("list.csv", ""))
        self.run_tool("issue", "rice", "1", "--to", "kitchen")
        journal = self.read("journal.csv")
        self.assertEqual(
            self.run_tool("recall", "AB 12", today="2027-02-20")[1].splitlines(),
            [
                "lot 1: 12 rice on hold",
                "lot 2: 6 oats on hold",
                "call kitchen: had 1",
                "call Mission: had 3",
                "call School: had 6",
            ],
        )
        self.assertEqual(
            self.list(),
            ["1 rice AB12 2027-06-30 12 HOLD", "2 oats ab12 2027-05 6 HOLD", "3 rice C 2027-07-31 5"],
        )
        self.assertEqual(self.read("journal.csv"), journal)

    def test_food_on_hold_does_not_leave_the_shelf(self):
        self.run_tool("recall", "AB12")
        status, _, err = self.run_tool("issue", "rice", "6", "--to", "kitchen")
        self.assertEqual((status, err), (1, "pantry: Only 5 rice on the shelf.\n"))
        self.write("agencies.csv", "agency,households,min_days\nMission,40,7\n")
        orders = self.write("orders.csv", "agency,product,units\nMission,rice,9\n")
        self.assertEqual(
            self.run_tool("pack", orders, "--out", self.write("list.csv", ""))[1],
            "short: Mission, rice: asked 9, got 5\n",
        )

    def test_release_takes_the_hold_off(self):
        self.run_tool("recall", "AB12")
        self.assertEqual(
            self.run_tool("release", "ab12")[1], "lot 1: 20 rice released\nlot 2: 8 oats released\n"
        )
        self.assertEqual(self.run_tool("issue", "rice", "20", "--to", "kitchen")[0], 0)

    def test_new_boxes_with_a_recalled_code_are_a_new_lot(self):
        self.run_tool("recall", "AB12")
        self.stock("rice AB12 2027-06-30 7", "rice AB12 2027-06-30 1")
        self.assertEqual(
            self.list(),
            [
                "1 rice AB12 2027-06-30 20 HOLD",
                "2 oats ab12 2027-05 8 HOLD",
                "3 rice C 2027-07-31 5",
                "4 rice AB12 2027-06-30 8",
            ],
        )
