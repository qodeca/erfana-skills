# Invoice dates

Invoices print dates with `toString()`, which customers cannot read. All our
customers are in the EU, so invoice dates use the European order.

Add `formatInvoiceDate(date)` to `src/dates.js` and use it in `renderInvoice`.

- Format: `DD/MM/YYYY` - two-digit day, two-digit month, four-digit year, in UTC.
  Example: 3 April 2024 prints as `03/04/2024`.
- An invalid `Date` throws a `TypeError`.
