# Usage

```text
csvtidy --input <file> [options]
```

| Option | Meaning | Default |
|---|---|---|
| `-i`, `--input <file>` | CSV file to read | required |
| `--output <file>` | where to write the result | standard output |
| `-d`, `--delimiter <char>` | input delimiter | `,` |
| `--strict` | fail when a row has a different number of cells than the first row | off |
| `-h`, `--help` | show the help text | |

## Examples

Semicolon-separated input:

```bash
csvtidy -i export.csv -d ';' --output export-clean.csv
```

Refuse ragged files:

```bash
csvtidy --input data.csv --strict
```

## Exit codes

- `0` – success
- `1` – the input could not be read or failed `--strict`
- `2` – a missing or unknown option
