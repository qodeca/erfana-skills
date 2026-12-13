`python3 -m backups.prune` is ready. It shows its plan by default and deletes only with `--apply`.

- **Rules:** daily, weekly, monthly and newest work per database, and each kept file is printed with the rules that keep it. "Newest of the week" and "newest of the month" look at all backups up to today, so a week whose newest backup is already kept by the daily rule does not keep a second one.
- **Dates:** the age comes from the file name only. Backups dated after today are kept, reported on stderr and ignored by the other rules.
- **Left alone:** other files, folders, links and names with an impossible date. They are counted as skipped.
- **Failures:** a file that cannot be deleted is reported on stderr, the rest goes on, and the exit code is 1. The last line then also says how many could not be deleted.

`naming.py` gained `parse_name()`; `build_name()` is unchanged. The rules are in `backups/retention.py`, separate from the file handling in `backups/prune.py`. The README has a new section.

19 tests pass (2 of them were there before). I have not run it on your real backup folder, so please look at the plan without `--apply` first.
