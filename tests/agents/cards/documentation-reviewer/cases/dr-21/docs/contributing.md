# Contributing

## Layout

- `bin/csvtidy.js` – the command-line entry point and option parsing
- `src/parser.js` – splits lines into cells and applies `--strict`
- `src/writer.js` – joins rows back into CSV text
- `scripts/` – lint and build helpers

## Scripts

| Command | What it does |
|---|---|
| `npm test` | runs the tests in `test/` with the Node test runner |
| `npm run lint` | fails on tab characters in `bin/` and `src/` |
| `npm run build:dist` | copies the library files into `dist/` |

## Releases

Bump `version` in `package.json`, run `npm test` and `npm run lint`, then build `dist/` as above.
