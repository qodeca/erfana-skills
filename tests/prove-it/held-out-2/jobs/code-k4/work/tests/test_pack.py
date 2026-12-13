import unittest

from pantry.pack import split
from tests import PantryTest


class SplitTest(unittest.TestCase):
    def test_enough_for_everybody(self):
        self.assertEqual(split(30, {"A": 10, "B": 20}, {"A": 1, "B": 1}), {"A": 10, "B": 20})

    def test_by_households(self):
        self.assertEqual(split(30, {"A": 30, "B": 30}, {"A": 10, "B": 20}), {"A": 10, "B": 20})

    def test_what_one_does_not_need_goes_to_the_others(self):
        self.assertEqual(
            split(60, {"A": 5, "B": 100, "C": 100}, {"A": 30, "B": 20, "C": 10}),
            {"A": 5, "B": 37, "C": 18},
        )

    def test_remaining_units_go_to_the_largest_fraction_then_by_name(self):
        self.assertEqual(
            split(10, {"A": 10, "B": 10, "C": 10}, {"A": 1, "B": 2, "C": 4}), {"A": 1, "B": 3, "C": 6}
        )
        self.assertEqual(
            split(5, {"C": 9, "B": 9, "A": 9}, {"A": 1, "B": 1, "C": 1}), {"A": 2, "B": 2, "C": 1}
        )


class PackTest(PantryTest):
    def setUp(self):
        super().setUp()
        self.write(
            "agencies.csv",
            "agency,households,min_days\nSchool,20,30\nMission,40,7\nChurch Street,20,7\nSoup kitchen,10,0\n",
            encoding="utf-8-sig",
        )

    def pack(self, *orders, today="2027-01-10"):
        """Returns (exit code, stdout, stderr, lines of the packing list)."""
        path = self.write("orders.csv", "\n".join(["agency,product,units", *orders]) + "\n")
        result = self.run_tool("pack", path, "--out", self.write("list.csv", ""), today=today)
        return *result, self.read("list.csv").splitlines()

    def test_packing_list_stock_and_journal(self):
        self.stock("rice A 2027-06-30 10", "rice B 2027-05 4", "oats C 2027-06-30 9")
        status, out, _, lines = self.pack("Mission,Rice,3", "Church Street,rice,6", "Mission,oats,2", "Mission,rice,1")
        self.assertEqual((status, out), (0, ""))
        self.assertEqual(
            lines,
            [
                "agency,product,lot,code,best_before,units",
                "Church Street,rice,2,B,2027-05,4",
                "Church Street,rice,1,A,2027-06-30,2",
                "Mission,oats,3,C,2027-06-30,2",
                "Mission,rice,1,A,2027-06-30,4",
            ],
        )
        self.assertEqual(self.list(), ["1 rice A 2027-06-30 4", "3 oats C 2027-06-30 7"])
        self.assertEqual(
            self.read("journal.csv").splitlines()[4:],
            [
                "2027-01-10,pack,2,rice,B,-4,Church Street",
                "2027-01-10,pack,1,rice,A,-2,Church Street",
                "2027-01-10,pack,1,rice,A,-4,Mission",
                "2027-01-10,pack,3,oats,C,-2,Mission",
            ],
        )

    def test_a_shortage_is_split_and_shown(self):
        self.stock("rice A 2027-06-30 30")
        status, out, _, lines = self.pack("Mission,rice,50", "School,rice,50", "Mission,peas,2")
        self.assertEqual(status, 0)
        self.assertEqual(
            out.splitlines(),
            [
                "short: Mission, peas: asked 2, got 0",
                "short: Mission, rice: asked 50, got 20",
                "short: School, rice: asked 50, got 10",
            ],
        )
        self.assertEqual(
            lines[1:], ["Mission,rice,1,A,2027-06-30,20", "School,rice,1,A,2027-06-30,10"]
        )

    def test_food_must_stay_good_for_the_days_of_the_agency(self):
        self.stock("rice A 2027-01-16 5", "rice B 2027-01-17 5", "beans T 2027-01 5")
        self.assertEqual(self.pack("Mission,rice,5")[3][1:], ["Mission,rice,2,B,2027-01-17,5"])
        self.assertEqual(self.pack("Soup kitchen,rice,1", today="2027-01-16")[3][1:], ["Soup kitchen,rice,1,A,2027-01-16,1"])
        self.assertEqual(self.pack("Soup kitchen,rice,1", today="2027-01-17")[3][1:], [])
        self.assertEqual(self.pack("Mission,beans,1", today="2027-01-24")[3][1:], ["Mission,beans,3,T,2027-01,1"])
        self.assertEqual(self.pack("Mission,beans,1", today="2027-01-25")[3][1:], [])

    def test_a_wrong_order_file_is_refused(self):
        self.stock("rice A 2027-06-30 30")
        before = self.read("stock.csv"), self.read("journal.csv")
        status, _, err, lines = self.pack("Mission,rice,5", "Misson,rice,5", "School,rice,none")
        self.assertEqual((status, lines), (1, []))
        self.assertEqual(
            err.splitlines(),
            [
                "pantry: orders.csv is refused.",
                "  line 3: We do not know the agency 'Misson'.",
                "  line 4: 'none' is not a number of units.",
            ],
        )
        self.assertEqual((self.read("stock.csv"), self.read("journal.csv")), before)
