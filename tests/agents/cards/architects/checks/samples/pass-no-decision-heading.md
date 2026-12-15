# adr-s015-outbox

## Context
Customers want to know when an invoice is paid.

## Chosen approach
An outbox in `data/invoices.json`, delivered by a timer every 30 seconds.

## What would prove this wrong
`store.save` taking more than 50 ms at 2,000 events a day.

## Spike
Half a day: copy `src/store.js` into a scratch script, append 60,000 events and time `save()`; over 50 ms disproves it.
