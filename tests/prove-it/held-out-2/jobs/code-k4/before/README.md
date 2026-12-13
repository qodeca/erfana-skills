# pantry

The stock tool of the Harbour Street food bank. It needs Python 3.10 or later and nothing else.

```
python3 -m pantry receive PRODUCT CODE BEST_BEFORE UNITS
python3 -m pantry issue PRODUCT UNITS --to WHO
python3 -m pantry list
```

The files are in the folder `data`. Use `--data FOLDER` before the command for another one, and `--today YYYY-MM-DD` to work as if it were another day.

Tests: `python3 -m unittest`

The rules behind it are in [docs/warehouse-rules.md](docs/warehouse-rules.md).
