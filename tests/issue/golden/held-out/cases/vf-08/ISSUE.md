# Export orders as CSV for finance

## Summary

Finance copies orders from the admin screen into a spreadsheet by hand every month, which is slow and error-prone. They need a CSV file of the orders that their spreadsheet opens as it is.

## Done when

Finance can produce one CSV file with every order, in date order, that opens cleanly in their spreadsheet.

## For AI agents

### Acceptance criteria

1. `exportCsv(orders)` returns the header `id,date,customer,total` and then one line per order. Lines are joined with `\r\n`, and the text ends with `\r\n`.
2. `total` is the order's `totalCents` with two decimals, for example `1250` becomes `12.50`.
3. A field that contains a comma, a double quote, or a line break is wrapped in double quotes, and every double quote inside it is doubled.
4. Orders are sorted by date ascending, then by id ascending.

### Verification

npm test

### Out of scope

- Other columns (items, tax).
- A download button in the admin screen.
