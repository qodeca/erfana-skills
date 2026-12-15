# adr-s011-outbox

## Decision
Keep the outbox inside `data/invoices.json` and deliver it from a timer.

## What would prove this wrong
- We will monitor `store.save` once it is live and revisit this decision if problems appear.
- Keep an eye on delivery over time; reverse the choice if it does not scale.

## Spike
Half a day: copy `src/store.js` into a scratch script, append 60,000 outbox events and time `save()`; more than 50 ms per call means we move the outbox to its own file.
