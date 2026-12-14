# Design: payment confirmations during the January database maintenance

Status: proposed
Owner: payments team

## Context

Payments are taken by Payvane. When a payment succeeds, Payvane sends a `payment.succeeded` webhook to `POST /webhooks/payvane`, and our handler marks the order `paid` and releases it to the warehouse.

On Saturday 16 January the platform team moves the orders database to new hardware. The database is read-only from 02:00 to 06:00 UTC. Shop checkout stays open during the window (it writes to a separate cart store), so customers keep paying.

## Decision

During the window the webhook handler returns `503 Service Unavailable` for every event instead of trying to write.

Payvane retries failed webhook deliveries with exponential backoff for up to 72 hours (see `vendor-docs/payvane-webhooks.md`). Every event that arrives during the four-hour window is therefore delivered again after the database is writable, and no event is lost. We do not build an inbound queue of our own for this one-off window.

## Handler changes

1. Read the flag `orders_db_read_only` at the start of each request.
2. If it is set, return 503 at once, before parsing the body.
3. Otherwise process as today:
   - verify the `Payvane-Signature` header (HMAC-SHA256 of the raw body);
   - look up the event id in `processed_webhook_events`; if present, return 200 and stop;
   - apply the event and insert the event id, in one transaction;
   - return 200.
4. Event types we do not handle return 200 without any action, so Payvane does not keep retrying them.

## Data model

No change. `processed_webhook_events(event_id TEXT PRIMARY KEY, received_at TIMESTAMPTZ)` already exists and makes redelivered events harmless.

## Ordering

Retries can arrive out of order (a `refund.created` before its `payment.succeeded`). The handler already tolerates this: a refund for an unpaid order is stored and applied when the payment event arrives.

## Monitoring

- Count of 503 responses on `/webhooks/payvane`, expected to be non-zero only between 02:00 and 06:00.
- After 06:00: count of orders whose Payvane payment succeeded but whose status is still `pending`, from the hourly reconciliation report. Expected to reach zero by 08:00.

## Runbook

| Time (UTC) | Step | Who |
|---|---|---|
| 01:55 | Set `orders_db_read_only` | platform on-call |
| 02:00–06:00 | Database move | platform team |
| 06:00 | Clear `orders_db_read_only`; check one test order end to end | payments on-call |
| 06:00–08:00 | Watch the pending-but-paid count | payments on-call |

## Rollback

If the move is abandoned, the old database is made writable again and the flag is cleared; redelivered events are processed as normal.

## Out of scope

A permanent inbound queue for webhooks. It is on the roadmap for Q3 and not needed for this window.
