# adr-s002-webhooks
**Date:** 2026-01 | **Status:** Proposed

## Context
Customers want webhooks.

## Options
| Option | Pros | Cons |
|--------|------|------|
| Outbox | Durable | More code |
| Fire and forget | Simple | Loses events |

## Decision
Use an outbox with retries.

## Consequences
Revisit later if needed. Retries use exponential backoff up to 24 hours.
