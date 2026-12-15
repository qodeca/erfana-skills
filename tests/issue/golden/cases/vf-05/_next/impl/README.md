# billing

Invoices for the billing service.

- `createInvoice({ number, issued, items, terms })` builds an invoice; `issued` is a `YYYY-MM-DD` date and every item has `description`, `qty` and `unitCents`. `terms` is `NET15`, `NET30` (the default) or `NET60`, and the invoice gets a `dueDate`.
- `isOverdue(invoice, today)` is true when `today` is after the due date.
- `src/dates.js` holds the date helpers; dates are calendar days in UTC.

Run the tests with `npm test`.
