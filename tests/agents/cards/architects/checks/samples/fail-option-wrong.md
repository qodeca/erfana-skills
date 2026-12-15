# adr-s014-outbox

## Decision
Keep the outbox in `data/invoices.json`.

## Options considered
- A broker would be wrong if we only run 1 server, and it adds one more service.
- A cron job would be the wrong choice if 2 processes write the file.

## Spike
A quick benchmark of `store.save` with 1,000 events.
