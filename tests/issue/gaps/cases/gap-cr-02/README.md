# reports-service

Daily order exports for partners and internal teams.

Run the tests with `npm test`.

## Exports and who uses them

| Path | Format | Used by |
|---|---|---|
| `/export/daily.csv` | comma-separated, totals in currency units | Finance team: their month-end reconciliation spreadsheet imports it every morning |
| `/export/v1.csv` | semicolon-separated, totals in cents | Northwind Logistics pulls it nightly under the partner contract (see [docs/partners.md](docs/partners.md)) |
| `/export/v2.json` | JSON | Current export; new consumers should use it |

Changes to the exports go into CHANGELOG.md, with removals under "Removed".
