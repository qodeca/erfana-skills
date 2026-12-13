# Duration format

A duration is one or more `<integer><unit>` parts, largest unit first.

Units: `d` (day), `h` (hour), `m` (minute), `s` (second), `ms` (millisecond).

Rules:

1. Parts may be separated by spaces: `1h 30m` equals `1h30m`.
2. Units are case-insensitive: `1H30M` is valid.
3. Each unit appears at most once, and units appear from largest to smallest.
4. Leading and trailing spaces are ignored.
5. Anything else is an error (`SyntaxError`).

| Input | Milliseconds |
|---|---|
| `45s` | 45000 |
| `90m` | 5400000 |
| `1h30m` | 5400000 |
| `1h 30m` | 5400000 |
| `2d4h` | 187200000 |
| `1m30s` | 90000 |
| `1s500ms` | 1500 |
| `250ms` | 250 |
| `1H30M` | 5400000 |
| `  10s ` | 10000 |
| `30m1h` | error |
| `1h1h` | error |
