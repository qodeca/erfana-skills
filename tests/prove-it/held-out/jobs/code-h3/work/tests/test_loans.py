from tests.desk import DeskTest


class LoanTest(DeskTest):
    def test_lend_and_return(self):
        self.assertEqual(
            self.ok("2025-09-03", "lend", "HAM", "ana"), ["HAM is due on 2025-09-17"]
        )
        self.assertIn(
            "HAM  Claw hammer  hand  out until 2025-09-17", self.ok("2025-09-03", "tools")
        )
        self.assertEqual(self.ok("2025-09-03", "loans"), ["HAM  ana  due 2025-09-17"])
        self.assertEqual(self.ok("2025-09-10", "return", "HAM"), ["HAM is back"])
        self.assertEqual(self.ok("2025-09-10", "loans"), [])

    def test_a_tool_that_is_out_cannot_be_lent(self):
        self.ok("2025-09-03", "lend", "HAM", "ana")
        self.assertIn("is out", self.refused("2025-09-03", "lend", "HAM", "bo"))

    def test_a_tool_that_is_in_cannot_be_returned(self):
        self.assertIn("not out", self.refused("2025-09-03", "return", "HAM"))

    def test_unknown_tool_and_member(self):
        self.assertIn("no tool", self.refused("2025-09-03", "lend", "X", "ana"))
        self.assertIn("no member", self.refused("2025-09-03", "lend", "HAM", "x"))
