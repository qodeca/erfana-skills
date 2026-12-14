# csvtidy

Clean up CSV files: trim cells, drop empty rows, and turn any delimiter into commas.

## Requirements

Node.js 20.11 or later.

## Install

```bash
npm install -g .
```

This puts the `csvtidy` command on your PATH (it runs `bin/csvtidy.js`).

## Quick start

```bash
csvtidy --input data.csv --out clean.csv
```

`-i` is the short form of `--input`, so `csvtidy -i data.csv` works too. Without `--out` the result goes to standard output.

## Limits

Files with more than 100,000 rows are refused. Raise the limit with the `CSVTIDY_MAX_ROWS` environment variable.

Quoted fields are not supported: a cell must not contain the delimiter, and cells are written without quotes.

## More

- [Usage](docs/usage.md) – every option
- [Contributing](docs/contributing.md) – layout, scripts, and releases
