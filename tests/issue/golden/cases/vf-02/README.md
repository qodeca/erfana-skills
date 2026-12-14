# billing

Invoices for the billing service.

- `createInvoice({ number, issued, items })` builds an invoice; `issued` is a `YYYY-MM-DD` date and every item has `description`, `qty` and `unitCents`.
- `src/dates.js` holds the date helpers; dates are calendar days in UTC.

Run the tests with `npm test`.
