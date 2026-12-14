# Add payment terms and due dates to invoices

## Summary

Customers ask when an invoice has to be paid, and the collections team works out due dates by hand. Invoices should carry their payment terms and a due date, and the team should be able to see which invoices are overdue.

## Done when

Every new invoice shows a due date that follows its payment terms, and overdue invoices can be listed.

## For AI agents

### Acceptance criteria

1. `createInvoice` accepts `terms`: `'NET15'`, `'NET30'` or `'NET60'`. When `terms` is missing it is `'NET30'`.
2. The invoice gets a `dueDate`: the issued date plus the number of days in its terms, as `YYYY-MM-DD`.
3. Any other `terms` value throws a `RangeError`.
4. `isOverdue(invoice, today)` returns true only when `today` is after the due date. On the due date itself the invoice is not overdue.

### Verification

npm test

### Out of scope

- Reminder emails.
- Interest on late payments.
