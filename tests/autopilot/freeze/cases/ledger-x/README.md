# ledger

The bookkeeping module of a small consulting firm. Plain Node, no dependencies.

- `src/entries.js` - the journal entries (amounts in the firm's currency; income positive, costs negative)
- `src/accounts.js` - the chart of accounts
- `src/money.js` - amount formatting and parsing
- `src/report.js` - balances and account rankings
- `src/validate.js` - checks for new entries
- `src/export.js` - monthly export for finance
- `scripts/verify-export.js` - checks a monthly export against finance's checksum

Run the tests with `npm test`.
