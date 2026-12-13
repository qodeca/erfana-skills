import os

from tests.desk import DeskTest


class CatalogueTest(DeskTest):
    def test_tools_are_listed_by_code(self):
        self.ok("2025-09-03", "tool-add", "AXE", "Felling axe", "garden")
        self.assertEqual(
            self.ok("2025-09-03", "tools"),
            [
                "AXE  Felling axe  garden  in",
                "HAM  Claw hammer  hand  in",
                "MOW  Push mower  garden  in",
                "SAW  Circular saw  power  in",
            ],
        )

    def test_a_code_or_member_is_used_once(self):
        self.assertIn("exists", self.refused("2025-09-03", "tool-add", "HAM", "X", "hand"))
        self.assertIn("exists", self.refused("2025-09-03", "member-add", "ana", "X"))

    def test_unknown_group_is_a_wrong_command_line(self):
        code, _, _ = self.run_command("2025-09-03", "tool-add", "X", "X", "kitchen")
        self.assertEqual(code, 2)

    def test_broken_data_file_is_refused(self):
        with open(self.data, "w", encoding="utf-8") as handle:
            handle.write("{")
        self.assertIn("cannot read", self.refused("2025-09-03", "tools"))

    def test_looking_does_not_create_a_data_file(self):
        self.data = os.path.join(self.folder, "new.json")
        self.assertEqual(self.ok("2025-09-03", "tools"), [])
        self.assertFalse(os.path.exists(self.data))
