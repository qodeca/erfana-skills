"""A library in a temporary folder that the tests can send commands to."""

import contextlib
import io
import json
import os
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from toollib.cli import main


class DeskTest(unittest.TestCase):
    """Starts every test with three tools and three members."""

    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.folder = folder.name
        self.data = os.path.join(self.folder, "library.json")
        for code, name, group in (
            ("HAM", "Claw hammer", "hand"),
            ("MOW", "Push mower", "garden"),
            ("SAW", "Circular saw", "power"),
        ):
            self.ok("2025-09-03", "tool-add", code, name, group)
        for member, name in (("ana", "Ana Reis"), ("bo", "Bo Lind"), ("cy", "Cy Okafor")):
            self.ok("2025-09-03", "member-add", member, name)

    def run_command(self, day, *words):
        """Run one command and return (exit code, output lines, error text)."""
        out, err = io.StringIO(), io.StringIO()
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
            try:
                code = main(["--data", self.data, "--on", day, *words])
            except SystemExit as stop:
                code = stop.code
        return code, out.getvalue().splitlines(), err.getvalue()

    def ok(self, day, *words):
        code, lines, err = self.run_command(day, *words)
        self.assertEqual((code, err), (0, ""), words)
        return lines

    def refused(self, day, *words):
        """The command must be refused and must leave the data file alone."""
        before = self.raw()
        code, lines, err = self.run_command(day, *words)
        self.assertEqual((code, lines), (1, []), words)
        self.assertEqual(self.raw(), before)
        return err

    def raw(self):
        with open(self.data, encoding="utf-8") as handle:
            return handle.read()

    def stored(self):
        return json.loads(self.raw())
