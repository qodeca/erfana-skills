import os

from tests.desk import DeskTest

HEADER = "id,name,email,concession\n"


class ImportTest(DeskTest):
    def file(self, text):
        path = os.path.join(self.folder, "members.csv")
        with open(path, "w", encoding="utf-8") as handle:
            handle.write(text)
        return path

    def members(self):
        return {member["id"]: member for member in self.stored()["members"]}

    def test_adds_updates_and_keeps(self):
        path = self.file(
            HEADER
            + "dee,Dee Moss,dee@example.org,yes\n"
            + "bo,Bo Lindh,,no\n"
            + "cy,Cy Okafor,,no\n"
        )
        self.assertEqual(
            self.ok("2025-10-01", "import-members", path),
            ["added: 1", "updated: 1", "unchanged: 1"],
        )
        members = self.members()
        self.assertEqual(sorted(members), ["ana", "bo", "cy", "dee"])
        self.assertEqual(
            members["dee"],
            {"id": "dee", "name": "Dee Moss", "email": "dee@example.org", "concession": True},
        )
        self.assertEqual(members["bo"]["name"], "Bo Lindh")

    def test_the_file_can_empty_the_email_and_end_the_concession(self):
        path = self.file(HEADER + "bo,Bo Lind,bo@example.org,yes\n")
        self.ok("2025-10-01", "import-members", path)
        self.ok("2025-10-01", "import-members", self.file(HEADER + "bo,Bo Lind,,no\n"))
        self.assertEqual(
            self.members()["bo"],
            {"id": "bo", "name": "Bo Lind", "email": "", "concession": False},
        )

    def test_the_same_file_again_changes_nothing(self):
        path = self.file(HEADER + "dee,Dee Moss,,yes\n")
        self.ok("2025-10-01", "import-members", path)
        self.assertEqual(
            self.ok("2025-10-01", "import-members", path),
            ["added: 0", "updated: 0", "unchanged: 1"],
        )

    def test_every_wrong_line_is_listed_and_nothing_imported(self):
        path = self.file(
            HEADER
            + "dee,Dee Moss,,yes\n"
            + ",No Id,,no\n"
            + "eva,,,no\n"
            + "fay,Fay Orr,,maybe\n"
            + "dee,Dee Again,,no\n"
            + "gus,Gus Hall,,no\n"
        )
        err = self.refused("2025-10-01", "import-members", path)
        for line in ("line 3: no id", "line 4: no name", "line 5: concession", "line 6: dee"):
            self.assertIn(line, err)
        self.assertEqual(err.count("line "), 4)

    def test_spreadsheet_mark_and_spaces(self):
        mark = "\N{ZERO WIDTH NO-BREAK SPACE}"
        path = self.file(mark + "id, name ,email,concession\n dee , Dee Moss ,, yes \n")
        self.ok("2025-10-01", "import-members", path)
        self.assertEqual(self.members()["dee"]["name"], "Dee Moss")

    def test_missing_column_and_missing_file(self):
        path = self.file("id,name,email\ndee,Dee Moss,\n")
        self.assertIn("concession", self.refused("2025-10-01", "import-members", path))
        self.assertIn("cannot read", self.refused("2025-10-01", "import-members", path + "x"))
