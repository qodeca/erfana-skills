# Plan – issue #73: Export orders as CSV for finance

## Overview

A small `src/csv.js` module with a field-quoting helper and the export function. Money goes through the existing `formatMoney`, so the CSV and the rest of the reports show amounts the same way.

## Steps

1. **`src/csv.js`** – add `csvField(value)`: wraps a value in double quotes when it contains a comma, a double quote, `\r` or `\n`, doubling inner quotes; and `exportCsv(orders)`: validates each order with `validateOrder`, sorts a copy by date then id, and writes the header and lines joined with `\r\n` plus a final `\r\n`.
2. **`src/csv.js`** – format `total` with `formatMoney` from `src/format.js`; no other money formatting in this module.
3. **`src/csv.js`** – write `customer` exactly as stored. No escaping of a leading `=`, `+`, `-` or `@`: finance imports the file with every column set to text, agreed with them, and changed names would not match their records.
4. **`test/export.test.js`** – acceptance tests for the four criteria, written before the code and locked.
5. **`README.md`** – document `exportCsv`.

## Test strategy

- Acceptance tests in `test/export.test.js`: an exact full export of two orders, quoting of commas and quotes, and the sort order.
- `test/format.test.js` keeps passing unchanged.

## Verification criteria

- `npm test` passes, including the locked acceptance tests.
- `src/csv.js` formats money only through `formatMoney`.
- Every criterion holds, including line breaks in criterion 3.
