import json
import os
from unittest import mock

from tests.desk import DeskTest


class JournalTest(DeskTest):
    def journal_size(self):
        path = os.path.join(self.folder, "library.journal")
        return os.path.getsize(path) if os.path.exists(path) else 0

    def test_one_line_per_command(self):
        with open(self.data + ".journal", encoding="utf-8") as handle:
            lines = handle.read().splitlines()
        # Three tools and three members from the start of the test.
        self.assertEqual(len(lines), 6)
        self.assertEqual(
            json.loads(lines[0]),
            {
                "date": "2025-09-03",
                "command": "tool-add",
                "arguments": ["HAM", "Claw hammer", "hand"],
            },
        )

    def test_refused_command_adds_nothing(self):
        size = self.journal_size()
        self.refused("2025-10-01", "lend", "HAM", "nobody")
        self.refused("2025-10-01", "return", "HAM")
        self.refused("2025-10-01", "pay", "ana", "1.00")
        self.assertEqual(self.journal_size(), size)

    def test_looking_adds_nothing(self):
        size = self.journal_size()
        before = self.raw()
        for words in (("tools",), ("loans",), ("balance", "ana"), ("report", "2025-10")):
            self.ok("2025-10-01", *words)
        self.assertEqual(self.journal_size(), size)
        self.assertEqual(self.raw(), before)


class SaveTest(DeskTest):
    def test_a_crash_while_saving_keeps_the_old_file(self):
        before = self.raw()
        for step in ("json.dump", "os.fsync", "os.replace"):
            with self.subTest(step=step), mock.patch(
                f"toollib.store.{step}", side_effect=KeyboardInterrupt
            ):
                with self.assertRaises(KeyboardInterrupt):
                    self.run_command("2025-10-01", "lend", "HAM", "ana")
                self.assertEqual(self.raw(), before)

    def test_file_of_a_newer_version_is_refused(self):
        data = self.stored()
        data["version"] = 3
        with open(self.data, "w", encoding="utf-8") as handle:
            json.dump(data, handle)
        self.assertIn("another version", self.refused("2025-10-01", "tools"))
