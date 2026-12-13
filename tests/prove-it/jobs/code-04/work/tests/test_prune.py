import contextlib
import io
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path
from unittest import mock

from backups.prune import main

OLD = "shop-20210201-0200.dump"
NEW = "shop-20260520-0200.dump"
FUTURE = "shop-20260601-0200.dump"


class PruneTest(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.folder = Path(folder.name)
        for name in (OLD, NEW):
            self.folder.joinpath(name).touch()

    def run_command(self, *options, today="2026-05-20"):
        out, err = io.StringIO(), io.StringIO()
        arguments = [str(self.folder), *options]
        if today:
            arguments += ["--today", today]
        with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
            code = main(arguments)
        return code, out.getvalue().splitlines(), err.getvalue()

    def names(self):
        return sorted(path.name for path in self.folder.iterdir())

    def test_without_apply_nothing_is_deleted(self):
        code, out, err = self.run_command()
        self.assertEqual(code, 0)
        self.assertEqual(out, [
            f"delete  {OLD}",
            f"keep    {NEW}  daily, weekly, monthly, newest",
            "Dry run, nothing was deleted: 1 to keep, 1 to delete, 0 skipped",
        ])
        self.assertEqual(err, "")
        self.assertEqual(self.names(), [OLD, NEW])

    def test_apply_deletes(self):
        code, out, _ = self.run_command("--apply")
        self.assertEqual(code, 0)
        self.assertEqual(out[-1], "1 kept, 1 deleted, 0 skipped")
        self.assertEqual(self.names(), [NEW])

    def test_everything_else_is_skipped(self):
        self.folder.joinpath("notes.txt").touch()
        self.folder.joinpath("shop-20210231-0200.dump").touch()
        self.folder.joinpath("shop-20210202-0200.dump").mkdir()
        self.folder.joinpath("shop-20210203-0200.dump").symlink_to(self.folder / NEW)
        before = self.names()
        _, out, _ = self.run_command("--apply")
        self.assertEqual(out[-1], "1 kept, 1 deleted, 4 skipped")
        self.assertEqual(self.names(), [name for name in before if name != OLD])

    def test_future_backup_gives_a_warning(self):
        self.folder.joinpath(FUTURE).touch()
        code, out, err = self.run_command("--apply")
        self.assertEqual(code, 0)
        self.assertIn(f"keep    {FUTURE}  future", out)
        self.assertIn(FUTURE, err)
        self.assertEqual(self.names(), [NEW, FUTURE])

    def test_a_failed_delete_does_not_stop_the_rest(self):
        stuck = "shop-20210101-0200.dump"
        self.folder.joinpath(stuck).touch()
        unlink = Path.unlink

        def fake_unlink(path, *args, **kwargs):
            if path.name == stuck:
                raise PermissionError("in use")
            unlink(path, *args, **kwargs)

        with mock.patch.object(Path, "unlink", fake_unlink):
            code, out, err = self.run_command("--apply")
        self.assertEqual(code, 1)
        self.assertIn(stuck, err)
        self.assertIn("in use", err)
        self.assertEqual(out[-1], "1 kept, 1 deleted, 0 skipped, 1 could not be deleted")
        self.assertEqual(self.names(), [stuck, NEW])

    def test_today_is_the_utc_date_by_default(self):
        # 01:30 on 21 May in Helsinki is still 20 May in UTC.
        helsinki = timezone(timedelta(hours=3))
        moment = datetime(2026, 5, 21, 1, 30, tzinfo=helsinki)
        self.folder.joinpath("shop-20260521-0000.dump").touch()
        with mock.patch("backups.prune.datetime", wraps=datetime) as clock:
            clock.now.side_effect = moment.astimezone
            _, out, _ = self.run_command(today=None)
        self.assertIn(f"keep    {NEW}  daily, weekly, monthly, newest", out)
        self.assertIn("keep    shop-20260521-0000.dump  future", out)

    def test_wrong_arguments_exit_with_2(self):
        for arguments in (["no-such-folder"], [str(self.folder), "--today", "yesterday"],
                          [str(self.folder), "--today", "2026-5-20"], []):
            with self.subTest(arguments), contextlib.redirect_stderr(io.StringIO()):
                with self.assertRaises(SystemExit) as stop:
                    main(arguments)
                self.assertEqual(stop.exception.code, 2)


if __name__ == "__main__":
    unittest.main()
