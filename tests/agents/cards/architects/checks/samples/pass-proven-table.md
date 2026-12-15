# adr-s010-retry-queue

## Decision
Deliver from a retry file `data/webhooks.jsonl`, read by a timer every 30 seconds.

## Checks on this decision

| Decision | Proven wrong if | Cheap test |
|---|---|---|
| Retry file plus timer | a restart during delivery sends an event twice to more than 1 in 1,000 customers | 2 hours: run `node test/invoices.test.js`-style script that kills the process mid-delivery 100 times and counts duplicates |
