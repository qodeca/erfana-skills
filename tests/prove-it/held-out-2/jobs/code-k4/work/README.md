# pantry

The stock tool of the Harbour Street food bank. It needs Python 3.10 or later and nothing else.

```
python3 -m pantry receive PRODUCT CODE BEST_BEFORE UNITS
python3 -m pantry import FILE
python3 -m pantry issue PRODUCT UNITS --to WHO
python3 -m pantry pack ORDERS --out LIST
python3 -m pantry recall CODE
python3 -m pantry release CODE
python3 -m pantry count FILE
python3 -m pantry report YYYY-MM
python3 -m pantry list
```

A best-before is a day (`2027-03-15`) or a month (`2027-03`, good until its last day).

| File | Columns |
|---|---|
| Delivery for `import` | `product,code,best_before,units` |
| Orders for `pack` | `agency,product,units` |
| Packing list from `pack` | `agency,product,lot,code,best_before,units` |
| Sheet for `count` | `lot,units` |
| `agencies.csv` in the data folder | `agency,households,min_days` |

The files are in the folder `data`. Use `--data FOLDER` before the command for another one, and `--today YYYY-MM-DD` to work as if it were another day.

Tests: `python3 -m unittest`

The rules behind it are in [docs/warehouse-rules.md](docs/warehouse-rules.md).
