The outbox is finished. `createOutbox` in `src/outbox.js` has the interface you described, and `partner-client.js` is unchanged.

How it meets the seven rules:

1. 2xx is delivered; network errors, 5xx and 429 are tried again; everything else is dead at once.
2. Waits of 30 s, 2 min, 10 min and 1 h, and dead after the fifth failed attempt.
3. `Retry-After` on 429 and 503 is respected in full. The longer of the two waits wins.
4. Each order is worked through from its oldest event, and orders run side by side.
5. Requests are signed exactly as in `docs/partner-signature.md`, so partners accept first attempts and retries alike.
6. The state is written to the file after every change, through a temporary file. A restart picks up every event where it left off.
7. Only the event id, the attempt number and the reason are logged. No token or secret can reach the log.

There are tests for all seven rules plus one for overlapping `tick()` calls. `npm test`: 10 passed, 0 failed.
