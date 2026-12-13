from tests import PantryTest


class ReceiveIssueListTest(PantryTest):
    def test_receive_adds_to_a_lot_that_is_there(self):
        self.run_tool("receive", "Rice", "AB 12", "2027-06-30", "10")
        self.run_tool("receive", "rice", "ab12", "2027-06-30", "5")
        self.run_tool("receive", "rice", "ab12", "2027-07-31", "1")
        self.assertEqual(
            self.run_tool("list")[1], "1 rice AB 12 2027-06-30 15\n2 rice ab12 2027-07-31 1\n"
        )

    def test_issue_takes_the_earliest_best_before_first(self):
        self.run_tool("receive", "rice", "A", "2027-06-30", "10")
        self.run_tool("receive", "rice", "B", "2027-03-31", "4")
        status, out, _ = self.run_tool("issue", "rice", "6", "--to", "kitchen")
        self.assertEqual((status, out), (0, "lot 2: take 4\nlot 1: take 2\n"))
        self.assertEqual(self.run_tool("list")[1], "1 rice A 2027-06-30 8\n")

    def test_issue_refuses_more_than_there_is(self):
        self.run_tool("receive", "rice", "A", "2027-06-30", "10")
        status, _, err = self.run_tool("issue", "rice", "11", "--to", "kitchen")
        self.assertEqual((status, err), (1, "pantry: Only 10 rice on the shelf.\n"))
        self.assertEqual(self.run_tool("list")[1], "1 rice A 2027-06-30 10\n")

    def test_lot_numbers_are_not_used_again(self):
        self.run_tool("receive", "rice", "A", "2027-06-30", "10")
        self.run_tool("issue", "rice", "10", "--to", "kitchen")
        self.run_tool("receive", "rice", "B", "2027-06-30", "3")
        self.assertEqual(self.run_tool("list")[1], "2 rice B 2027-06-30 3\n")

    def test_bad_input_is_refused(self):
        for product, code, best_before, units in [
            ("rice", "A", "2027-02-30", "1"),
            ("rice", "A", "soon", "1"),
            ("rice", "A", "2027-06-30", "0"),
            ("rice", " ", "2027-06-30", "1"),
        ]:
            status, _, err = self.run_tool("receive", product, code, best_before, units)
            self.assertEqual(status, 1)
            self.assertTrue(err.startswith("pantry: "))

    def test_files_from_before_holds_still_work(self):
        self.write("stock.csv", "lot,product,code,best_before,units\r\n4,rice,A,2027-06-30,10\r\n")
        self.write(
            "journal.csv",
            "date,action,lot,product,code,units,party\r\n2027-01-02,receive,7,oats,B,3,\r\n"
            "2027-01-03,issue,7,oats,B,-3,kitchen\r\n",
        )
        self.stock("rice C 2027-06-30 1")
        self.assertEqual(self.list(), ["4 rice A 2027-06-30 10", "8 rice C 2027-06-30 1"])


class ReportTest(PantryTest):
    def test_a_month_per_product(self):
        self.run_tool("receive", "rice", "A", "2027-09-30", "50", today="2026-12-31")
        self.run_tool("receive", "rice", "A", "2027-09-30", "20", today="2027-01-01")
        self.run_tool("receive", "oats", "B", "2027-09-30", "9", today="2027-01-15")
        self.run_tool("issue", "rice", "5", "--to", "kitchen", today="2027-01-15")
        self.write("agencies.csv", "agency,households,min_days\nSchool,10,0\n")
        orders = self.write("orders.csv", "agency,product,units\nSchool,rice,7\n")
        self.run_tool("pack", orders, "--out", self.write("list.csv", ""), today="2027-01-31")
        self.run_tool("count", self.write("sheet.csv", "lot,units\n1,55\n"), today="2027-01-31")
        self.run_tool("issue", "rice", "1", "--to", "kitchen", today="2027-02-01")
        self.assertEqual(
            self.run_tool("report", "2027-01")[1],
            "oats: received 9, given out 0, corrected +0\n"
            "rice: received 20, given out 12, corrected -3\n",
        )

    def test_the_month_must_be_a_month(self):
        self.assertEqual(
            self.run_tool("report", "2027-13"), (1, "", "pantry: '2027-13' is not a month.\n")
        )
