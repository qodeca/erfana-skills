# adr-s012-queue

## Decision
Deliver webhooks through a hosted message queue.

## What would prove this wrong
More than 1 in 1,000 events delivered twice after a restart of `src/server.js`.

## Spike
2 hours: sign up for a paid cloud account, create a queue, point `src/server.js` at it and send 10,000 events; more than 10 duplicates disproves it.
