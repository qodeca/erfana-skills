# imgsort

Sort photos into dated folders by their file date.

## Requirements

Python 3.10 or later, no extra packages.

## Usage

```bash
python3 -m sorter.cli --source ~/Pictures/inbox --dest sorted
```

- `--dest` may be relative; it is then taken from the `--source` folder, so the example writes to `~/Pictures/inbox/sorted`.
- Files are moved by default. Pass `--keep` to copy them and leave the originals in place.
- `--by day` makes `YYYY/MM/DD` folders. The default is `--by day`; pass `--by month` for `YYYY/MM` only.

Run `python3 -m sorter.cli --help` for the full list.

More: [docs/layout.md](docs/layout.md).
