# Cellar

Stock of the cheese cellar. Python 3.11 or later, no packages. Everything is in one file, `cellar.json`.

```
python3 -m cellar cellar.json receive week.csv    take in the list of the scale
python3 -m cellar cellar.json stock               list what is in the cellar
```

`--today 2026-05-04` before the file name uses another day than today. A refused command prints the reason on stderr and ends with exit code 1.

## The cellar file

```json
{
  "cheeses": { "havgus": { "ripe_after": 60, "keeps": 240 } },
  "lots": {
    "T-100": { "cheese": "havgus", "made": "2026-01-10", "milk": "MK-1", "weight": 12000 }
  }
}
```

The office adds new cheeses by hand. The shelf robot works on the same file and keeps its own data in it, so the tool must leave everything it does not know as it is.

## The list of the scale

Semicolons, a header line `lot;cheese;made;milk;weight`, weight in kilograms.

## Rules

See [docs/cellar-rules.md](docs/cellar-rules.md).
