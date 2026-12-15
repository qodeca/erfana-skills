# Design: weekly courier payouts through Fundline

Status: proposed
Owner: courier operations team

## Context

We pay about 2,300 self-employed couriers every Monday for the previous week's deliveries. Finance runs the payouts by uploading a spreadsheet to the bank, which takes half a day and fails silently for a few rows each week. We are moving payouts to Fundline's payouts API.

## Decision

A payout job runs every Monday at 06:00 UTC. For each courier with a positive balance it creates one payout with `POST /v1/payouts`.

Every request carries an `Idempotency-Key` built as `payout-{courier_id}-{week}`. Fundline deduplicates any request that reuses an idempotency key, so a retry with the same key can never pay a courier twice. This lets the job retry freely.

## Retry policy

A payout request can time out or return 5xx while Fundline still processes it. For any such result the job keeps the row as `pending` and retries the same request, with the same key, once an hour for up to 3 days. After 3 days the row becomes `needs_review` and finance is told.

A `429` is retried the same way. Any other `4xx` is not retried; the row becomes `rejected` with Fundline's error code (for example an invalid account number), and the courier is emailed to update their details.

## Data model

```sql
CREATE TABLE payouts (
  id               BIGSERIAL PRIMARY KEY,
  courier_id       BIGINT NOT NULL REFERENCES couriers(id),
  week             CHAR(8) NOT NULL,          -- ISO week, e.g. 2027-W03
  amount_cents     INTEGER NOT NULL CHECK (amount_cents > 0),
  currency         CHAR(3) NOT NULL DEFAULT 'EUR',
  idempotency_key  TEXT NOT NULL UNIQUE,
  fundline_id      TEXT,
  status           TEXT NOT NULL CHECK (status IN ('pending', 'paid', 'rejected', 'needs_review')),
  attempts         INTEGER NOT NULL DEFAULT 0,
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (courier_id, week)
);
```

The `(courier_id, week)` constraint means the job cannot create a second payout row for the same courier and week, even if it is started twice.

## Confirmations

Fundline sends a `payout.completed` webhook with its payout id and our idempotency key. The handler checks the webhook signature with Fundline's signing secret, ignores unsigned events, and marks the row `paid`. Payouts still `pending` after 4 days appear on finance's daily exceptions list.

## Amounts

The balance is calculated from delivered jobs in the ledger at 05:00 and frozen into `amount_cents` when the row is created; later corrections go into the next week.

## Monitoring

Dashboard: rows by status for the current week; alert when more than 1% of rows are `rejected` or any row reaches `needs_review`.

## Rollout

For two weeks the job pays 50 volunteer couriers and the spreadsheet pays everyone else; finance compares the job's amounts with the ledger row by row. Then all couriers move to the job. Rollback: switch the job off and return to the spreadsheet.
