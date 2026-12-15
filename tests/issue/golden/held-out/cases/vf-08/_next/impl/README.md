# orders-reports

Order reports for the finance team.

- `src/format.js` formats money (`formatMoney(cents)`, e.g. `1250` -> `12.50`) and dates.
- `src/orders.js` validates order records: `{ id, date, customer, totalCents }`.
- `exportCsv(orders)` in `src/csv.js` writes the orders as CSV (`id,date,customer,total`, CRLF line ends), sorted by date and then id.

Run the tests with `npm test`.
