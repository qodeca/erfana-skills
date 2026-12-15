# logslice

Print the lines of a log file that fall inside a time window. One file, Python standard library only.

## Usage

```bash
python3 logslice.py samples/app.log --from 2026-05-01T08:00:00 --to 2026-05-01T08:01:30
```

- `--from` is required; `--to` defaults to the end of the file.
- Pass `-` instead of a file name to read standard input.
- `--level WARN` (short form `-l WARN`) keeps only `WARN` and `ERROR` lines.

Try it on the bundled example log, `samples/app.log`.

Details: [docs/formats.md](docs/formats.md).
