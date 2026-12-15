# Plan – issue #44: Add payment terms and due dates to invoices

## Overview

Add a terms table and compute the due date with the existing date helper, so all calendar arithmetic stays in `src/dates.js`. Add an `isOverdue` check next to `createInvoice`.

## Steps

1. **`src/invoice.js`** – add `TERMS = { NET15: 15, NET30: 30, NET60: 60 }`. `createInvoice` takes `terms` (default `'NET30'`) and throws `RangeError` for a value that is not a key of `TERMS`. Store `terms` on the invoice.
2. **`src/invoice.js`** – compute `dueDate` with `addDays(issued, TERMS[terms])` from `src/dates.js`. No new date arithmetic in `src/invoice.js`.
3. **`src/invoice.js`** – add and export `isOverdue(invoice, today)`. Compare the `YYYY-MM-DD` strings directly (`today > invoice.dueDate`): ISO dates in this form sort the same as text, so no `Date` objects are needed. Throw `RangeError` when `today` is not a valid date.
4. **`test/terms.test.js`** – acceptance tests for the four criteria, written before the code and locked.
5. **`README.md`** – document `terms`, `dueDate` and `isOverdue`.

## Test strategy

- Acceptance tests in `test/terms.test.js`: the default terms, each of the three terms (one across a month end), an unknown value, and `isOverdue` before and after the due date.
- `test/invoice.test.js` keeps passing unchanged.

## Verification criteria

- `npm test` passes, including the locked acceptance tests.
- `src/invoice.js` does no date arithmetic of its own.
- Every criterion holds, including the due-date boundary in criterion 4.
