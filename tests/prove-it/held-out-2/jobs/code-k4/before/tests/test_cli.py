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
