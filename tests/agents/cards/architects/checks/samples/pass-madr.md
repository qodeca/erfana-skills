# Use a separate outbox file

## Context and Problem Statement
Webhook events must survive restarts.

## Decision Drivers
* Durability
* One process

## Considered Options
* Outbox in `data/invoices.json`
* Separate `data/outbox.jsonl`

## Decision Outcome
Chosen option: separate `data/outbox.jsonl`, appended on every payment.

### Confirmation
This choice is wrong if appending to the outbox ever takes longer than 5 ms on the production VM.
Spike, 30 minutes: append 100,000 lines to a copy of `data/invoices.json`'s folder with `node -e` and read the slowest append; above 5 ms disproves it.
