# expenses

Library behind the expense-report screens.

- Amounts are stored as integer cents with their currency.
- `total(report)` gives the report total in EUR cents.
- `convert(cents, from, to)` gives an amount in whole units of `to`, rounded to two decimals, for display.

## Approval

1. The owner submits a draft report that has at least one expense.
2. A manager approves it. A report is never approved by its own owner.
3. When the total is above 1,000.00 EUR, finance approves it after the manager.

A manager or finance can reject a submitted report with a reason.

## Travel policy

Meals are limited to 60 EUR per calendar day and hotels to 180 EUR per night. `policyWarnings(report)` lists the days above a limit; spending exactly the limit is allowed.

## Summary

`summary(report)` gives the approver's view: the EUR total, totals per category, the date range, the roles still to approve, and the policy warnings. `overviewLine(report)` gives one line per report for the finance overview.

Run the tests with `npm test`.
