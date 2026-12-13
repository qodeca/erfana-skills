# Cellar

Stock of the cheese cellar. Python 3.11 or later, no packages. Everything is in one file, `cellar.json`.

```
python3 -m cellar cellar.json receive week.csv                        take in the list of the scale
python3 -m cellar cellar.json stock                                   list what is in the cellar
python3 -m cellar cellar.json lab T-100 pass                          record a lab result, pass or fail
python3 -m cellar cellar.json weigh T-100 11.8                        set the new weight of a lot that has dried
python3 -m cellar cellar.json cut T-100 4 4 3.5                       cut a whole lot into pieces
python3 -m cellar cellar.json mix grated T-100/1=2 T-101=1.5          mix cheese into a new lot
python3 -m cellar cellar.json order Torvet havgus 4 2026-05-06        add an order
python3 -m cellar cellar.json orders                                  list all orders
python3 -m cellar cellar.json allocate                                reserve cheese for the open orders
python3 -m cellar cellar.json move O-1 2026-05-08                     change the day of delivery
python3 -m cellar cellar.json ship O-1 O-2                            ship reserved orders
python3 -m cellar cellar.json recall T-100                            block a lot and all that was made from it
python3 -m cellar cellar.json recall --milk MK-1                      the same for all lots of a milk batch
```

`--today 2026-05-04` before the file name uses another day than today. A refused command prints the reason on stderr and ends with exit code 1.

## The cellar file

```json
{
  "cheeses": { "havgus": { "ripe_after": 60, "keeps": 240 } },
  "customers": { "Torvet": { "min_days": 30, "one_lot": true } },
  "lots": {
    "T-100": { "cheese": "havgus", "made": "2026-01-10", "milk": "MK-1", "weight": 12000 }
  }
}
```

The office adds new cheeses and customers by hand. Both fields of a customer can be left out: `min_days` is then 14, and the order may come from several lots. Orders, lab results, blocks, pieces and mixes are added by the tool. The shelf robot works on the same file and keeps its own data in it, so the tool must leave everything it does not know as it is.

## The list of the scale

Semicolons, a header line `lot;cheese;made;milk;weight`, weight in kilograms.

## The journal

`journal.csv` is in the same folder as the cellar file and has one line for every change of weight. Semicolons, a header line, and these columns:

| Column | Content |
|---|---|
| `date` | Day of the change |
| `lot` | Lot whose weight changed |
| `what` | `receive`, `dry`, `cut`, `trim`, `mix` or `ship` |
| `grams` | Change in grams, negative when the lot got lighter |
| `reference` | `cut` and `mix`: the lot on the other side. `ship`: the order. Otherwise empty |

The lines of a lot add up to its weight in the cellar file. Lots that were in the cellar before there was a journal have no `receive` line.

## Rules

See [docs/cellar-rules.md](docs/cellar-rules.md).
