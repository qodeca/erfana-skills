# Money formatting per currency

Receipts print `12.5 EUR` instead of the local format. Add
`formatMoney(amount, currency)` to `src/money.js`, and use it in `receiptLine`.

| Currency | Minor-unit digits | Thousands separator | Decimal separator | Pattern |
|---|---|---|---|---|
| USD | 2 | `,` | `.` | `$N` |
| EUR | 2 | `.` | `,` | `N EUR` |
| CHF | 2 | `'` | `.` | `CHF N` |
| JPY | 0 | `,` | none | `JPY N` |

- `amount` is an integer count of the currency's smallest unit (cents for USD,
  EUR and CHF; yen for JPY): `350` USD is `$3.50`, `350` JPY is `JPY 350`.
- `N` is the absolute amount with thousands separators every three digits and,
  when the currency has minor units, exactly that many decimals.
- A negative amount gets `-` in front of the whole result: `-$1,234.50`,
  `-12,00 EUR`. Zero is never negative.
- `amount` must be an integer (otherwise `TypeError`) and the currency must be in
  the table (otherwise `RangeError`).

`receiptLine(item)` in `src/receipt.js` prints `<name> <formatted price>`.
