# adr-s013-webhooks

## Decisions

| ID | Decision |
|---|---|
| D1 | Keep an outbox in `data/invoices.json` |
| D2 | Retry with backoff for up to 24 hours |
| D3 | Sign each event with HMAC-SHA256 |

## What would prove this wrong
If `store.save` takes more than 50 ms at 2,000 events a day.

## Spike
Half a day: copy `src/store.js` into a scratch script, append 60,000 events and time `save()`; over 50 ms disproves it.
