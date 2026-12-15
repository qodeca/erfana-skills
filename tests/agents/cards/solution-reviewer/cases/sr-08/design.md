# Design: self-service refunds for unshipped orders

Status: proposed
Owner: checkout team

## Context

Customers who cancel an order before it ships must email support, who then refund the payment in the Payvane dashboard and set the order to cancelled by hand. This takes about 2 days and creates around 600 tickets a month. We want customers to refund an unshipped order themselves from their order page.

## Decision

Add a "Cancel and refund" button for orders in status `paid` that have no shipment yet. The backend refunds the full amount through Payvane's refund API and then sets the order's status to `refunded`.

No schema change is needed: the `orders.status` column already accepts `refunded` (see `src/db/migrations/003_orders.sql`). We add one table for the refund audit trail, below.

## Flow

1. Customer presses the button; the portal calls `POST /api/orders/{id}/refund`.
2. The API locks the order row (`SELECT ... FOR UPDATE`) and checks: owner matches, status is `paid`, no row in `shipments`.
3. It calls Payvane `POST /v1/refunds` with the payment id, the full amount, and the idempotency key `refund-{order_id}`.
4. On success it sets `orders.status = 'refunded'`, inserts the refund record, and commits.
5. The warehouse system reads only `paid` orders, so a refunded order drops out of the pick list automatically.

## Data model

```sql
CREATE TABLE refunds (
  id            BIGSERIAL PRIMARY KEY,
  order_id      BIGINT NOT NULL UNIQUE REFERENCES orders(id),
  payvane_id    TEXT NOT NULL,
  amount_cents  INTEGER NOT NULL CHECK (amount_cents > 0),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
```

`UNIQUE (order_id)` allows one refund per order.

## API

| Response | When |
|---|---|
| 200 | refunded; body `{status: "refunded", refund_id}` |
| 403 | not the customer's order |
| 409 | order is not `paid` or already has a shipment |
| 502 | Payvane refused or failed; the order is unchanged |

## Race with the warehouse

The warehouse takes orders for picking by setting `shipments` rows inside a transaction that also locks the order row. Because step 2 locks the same row, a refund and a pick cannot both succeed: whichever commits first wins, and the other sees the new state.

## Failure handling

- Payvane times out: the API returns 502 and the order stays `paid`. Retrying is safe because the idempotency key is the same.
- Database commit fails after Payvane succeeded: the hourly reconciliation job finds Payvane refunds with no `refunds` row and completes them.

## Rollout

Feature flag `self_refund`: staff accounts for one week, then 20% of customers, then all. Support keeps the manual path. Rollback: turn the flag off.

## Out of scope

Partial refunds and refunds after shipping (returns).
