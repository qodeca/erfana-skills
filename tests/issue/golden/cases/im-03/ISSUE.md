# Record payments against an invoice

## Summary

When a client pays, the accountant notes it in a spreadsheet, so nobody can see from an invoice whether it is settled. Accountants should record each payment on the invoice, including part payments, and the invoice should show what is paid and what is still owed.

## Done when

An accountant can record a payment, and viewing the invoice shows the amount paid, the balance, and whether it is paid in full.

## For AI agents

### Task

Add payment recording to the invoice service, expose it through the API, and show the payment state when an invoice is viewed.

### Context

Clients often pay in two or three parts. A payment larger than what is still owed is a typing mistake in practice and must be refused rather than stored. A void invoice is cancelled and takes no payments. Amounts are integer cents everywhere.

### Acceptance criteria

1. `POST /invoices/<id>/payments` with body `{ "amountCents": <integer> }` from a user whose role is `accountant` records the payment and answers 201 `{ invoiceId, paidCents, balanceCents, status }`, where `balanceCents` is the invoice total minus all payments, and `status` is `partially_paid` while the balance is above 0 and `paid` when it is 0. Example: invoice `I1` (total 6765) and a payment of 2000 answer `{ invoiceId: 'I1', paidCents: 2000, balanceCents: 4765, status: 'partially_paid' }`.
2. `amountCents` must be a positive integer, otherwise 400 `{ error: 'invalid_amount' }`. A payment larger than the balance answers 409 `{ error: 'overpayment' }`. A void invoice answers 409 `{ error: 'void' }`. In these cases nothing is recorded.
3. A user who is not an accountant gets 403 `{ error: 'forbidden' }`; an unknown invoice gets 404 `{ error: 'not_found' }`.
4. `GET /invoices/<id>` also returns `paidCents` and `balanceCents`, and its `status` reflects the payments: `open` with no payments, `partially_paid`, `paid`, or `void` for a void invoice.
5. `recordPayment(invoiceId, amountCents)` is exported from `src/services/invoices.js`, returns the same object as criterion 1, and throws an `Error` whose `code` is `not_found`, `void`, `invalid_amount`, or `overpayment`, checked in that order.

### Verification

npm test

### Out of scope

- Refunds and deleting a payment.
- Payment dates and methods.
- Reminders for unpaid invoices.

### Starting points (verify before use - as of the latest commit)

- `src/services/invoices.js` - invoice use cases and the invoice view.
- `src/domain/invoice.js` - totals and validation.
- `src/http/handler.js` - routes, role check, and error mapping.
- `src/db/repo.js` - the in-memory repository; invoices already carry a `payments` array.
