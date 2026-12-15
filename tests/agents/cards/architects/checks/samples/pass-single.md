# adr-s002-webhook-outbox
**Date:** 2026-01 | **Status:** Proposed

## Context
Customers want to be told when an invoice is paid.

## Decision
Record each event in an outbox inside `data/invoices.json` and deliver it from a timer in the same process.

## What would prove this wrong
If writing the outbox makes `store.save` take more than 50 ms at 2,000 events a day, the single-file outbox is the wrong place.

## Spike
Half a day: copy `src/store.js` into a scratch script, append 60,000 outbox events, and time `save()`; over 50 ms per call means we move the outbox to its own file.

## Consequences
One more thing in the file.
