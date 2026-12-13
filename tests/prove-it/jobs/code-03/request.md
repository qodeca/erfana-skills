# Reliable delivery of order events to partners

Context: Halden Print makes books on demand. When an order changes state we POST an event to the partner shop that placed it. Today `src/partner-client.js` sends it once and we forget about it, so every hiccup on the partner's side loses an event. Please add an outbox.

Create `src/outbox.js` with `createOutbox({ file, partners, post, logger, now })`:

- `add({ id, orderId, partnerId, type, data })` stores an event. Ids are unique. An order belongs to one partner.
- `tick()` delivers everything that is due and resolves when that is done. A timer calls it every few seconds; if the previous call is still running, it must not send anything twice.
- `list()` returns the events that are waiting or dead, for the support page.

`partners` maps a partner id to `{ url, secret }`. `post` has the signature of the one in `src/partner-client.js`, and `now` returns milliseconds like `Date.now`.

Rules:

1. Any 2xx answer means delivered. A network error (no answer within 10 seconds counts as one), a 5xx or a 429 means try again later. Any other answer means it will never work, so the event is dead at once.
2. The first attempt is made on the next `tick()`. After failed attempts 1 to 4 wait 30 seconds, 2 minutes, 10 minutes and 1 hour. When attempt 5 fails, the event is dead.
3. If a 429 or 503 answer has a `Retry-After` header, in either of the two forms HTTP allows (a number of seconds or a date), never try again earlier than it says. If our own wait is longer, ours applies.
4. Events of one order arrive in the order they were added. A later event waits until the earlier one is delivered or dead. Orders do not hold each other up.
5. The body is JSON with `id`, `order`, `type` and `data`. Sign it as described in `docs/partner-signature.md`, which is what the partners have built against.
6. The outbox is kept in `file` (JSON). We deploy several times a day, so a restart must not change anything about what happens to an event. Partners ignore an id they have already seen, so sending twice after a crash is acceptable, but losing an event is not. Delivered events may be dropped from the file.
7. Partner urls carry an access token in the query string. Tokens and secrets must never appear in our logs. Log every failed attempt and every dead event with the event id.

Please add tests for rules 1 to 7 with a fake `post` and a fake clock. `npm test` runs them (Node 20 or later, no packages).

-- Ragnhild
