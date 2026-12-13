from tests import PantryTest


class MonthTest(PantryTest):
    def test_a_month_stays_as_printed(self):
        self.stock("beans T1 2027-03 12")
        self.assertEqual(self.list(), ["1 beans T1 2027-03 12"])

    def test_a_month_that_does_not_exist_is_refused(self):
        status, _, err = self.run_tool("receive", "beans", "T1", "2027-13", "12")
        self.assertEqual((status, err), (1, "pantry: '2027-13' is not a month.\n"))


class ImportTest(PantryTest):
    def test_every_line_is_received(self):
        self.stock("rice A1 2027-06-30 10")
        delivery = self.write(
            "delivery.csv",
            "product,code,best_before,units\r\nRice,a 1,2027-06-30,5\r\nbeans,T1,2027-03,12\r\n"
            "beans,T1,2027-03,3\r\n",
            encoding="utf-8-sig",
        )
        self.assertEqual(self.run_tool("import", delivery), (0, "3 lines taken in\n", ""))
        self.assertEqual(self.list(), ["1 rice A1 2027-06-30 15", "2 beans T1 2027-03 15"])
        self.assertEqual(
            self.read("journal.csv").splitlines()[2:],
            [
                "2027-01-10,receive,1,rice,A1,5,",
                "2027-01-10,receive,2,beans,T1,12,",
                "2027-01-10,receive,2,beans,T1,3,",
            ],
        )

    def test_all_wrong_lines_are_named_and_nothing_is_taken_in(self):
        self.stock("rice A1 2027-06-30 10")
        before = self.read("stock.csv"), self.read("journal.csv")
        delivery = self.write(
            "delivery.csv",
            "product,code,best_before,units\nrice,A1,2027-06-30,5\nbeans,T1,later,12\n"
            "beans,T1,2027-03,12\nbeans,,2027-03,12\nbeans,T1,2027-03,1.5\n",
        )
        status, out, err = self.run_tool("import", delivery)
        self.assertEqual((status, out), (1, ""))
        self.assertEqual(
            err.splitlines(),
            [
                "pantry: delivery.csv is refused.",
                "  line 3: 'later' is not a date.",
                "  line 5: The code is missing.",
                "  line 6: '1.5' is not a number of units.",
            ],
        )
        self.assertEqual((self.read("stock.csv"), self.read("journal.csv")), before)

    def test_a_file_without_the_columns_is_refused(self):
        delivery = self.write("delivery.csv", "product;code;best_before;units\n")
        status, _, err = self.run_tool("import", delivery)
        self.assertEqual(status, 1)
        self.assertIn("has no column", err)


class CountTest(PantryTest):
    def test_lots_are_set_to_what_was_counted(self):
        self.stock("rice A 2027-06-30 10", "oats B 2027-06-30 4", "beans C 2027-03 7", "peas D 2027-05 2")
        self.run_tool("recall", "C")
        sheet = self.write("sheet.csv", "lot,units\n3,9\n1,10\n2,0\n")
        status, out, _ = self.run_tool("count", sheet)
        self.assertEqual((status, out), (0, "lot 3: +2, now 9\nlot 2: -4, now 0\n"))
        self.assertEqual(
            self.list(),
            ["1 rice A 2027-06-30 10", "3 beans C 2027-03 9 HOLD", "4 peas D 2027-05 2"],
        )
        self.assertEqual(
            self.read("journal.csv").splitlines()[5:],
            ["2027-01-10,count,3,beans,C,2,", "2027-01-10,count,2,oats,B,-4,"],
        )

    def test_a_refused_sheet_leaves_the_stock_as_it_was(self):
        self.stock("rice A 2027-06-30 10")
        for sheet, message in [
            ("lot,units\n1,8\n5,2\n", "pantry: There is no lot 5 on the shelf.\n"),
            ("lot,units\n1,8\n1,8\n", "pantry: Lot 1 is on the sheet more than once.\n"),
        ]:
            status, _, err = self.run_tool("count", self.write("sheet.csv", sheet))
            self.assertEqual((status, err), (1, message))
            self.assertEqual(self.list(), ["1 rice A 2027-06-30 10"])
