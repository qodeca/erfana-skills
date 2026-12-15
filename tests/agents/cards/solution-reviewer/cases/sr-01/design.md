# Design: public order tracking page

Status: proposed
Owner: checkout team

## Context

Customers phone support to ask where their parcel is – about 1,900 calls a month, a quarter of all support calls. Most of them only need the carrier's tracking number. We want a page they can open from the shipping email without signing in.

## Decision

Add a public page `/track/{order_id}` that shows the order's status and its carrier tracking number. No sign-in is required.

Order ids are random UUIDs, so a link cannot be worked out from another customer's link, and the id itself acts as the access secret. We therefore do not add a separate tracking token or a new column.

The shipping email already contains the order id; the new link is built from it.

## What the page shows

- Order status (`paid`, `shipped`, `delivered`, `cancelled`)
- Carrier name and tracking number, once shipped
- Ship date

It never shows the customer's name, address, email, phone or the items ordered.

## Data model

No new tables or columns. The page reads:

- `orders`: `id`, `status`, `created_at`
- `shipments`: `order_id`, `carrier`, `tracking_number`, `shipped_at`

The index on `shipments(order_id)` already exists.

## API

`GET /api/public/orders/{order_id}/tracking`

| Response | When | Body |
|---|---|---|
| 200 | order found | `{status, carrier, tracking_number, shipped_at}` |
| 404 | no order with that id, or the id is malformed | `{error: "not_found"}` |
| 503 | database unavailable | `{error: "unavailable"}`, `Retry-After: 30` |

The handler validates the path parameter before querying. Unknown and malformed ids get the same 404 so the response does not reveal which ids exist.

## Freshness

Status comes from our own tables, which the carrier sync updates every hour. We do not call the carrier API from this page, so the status can be up to one hour behind the carrier's own site. The support lead accepted this: the tracking number links to the carrier, which has the live state.

## Security and privacy

- The page sets `Referrer-Policy: no-referrer` and `Cache-Control: private, max-age=60`.
- Edge rate limit: 60 requests per minute per IP on `/api/public/*`.
- Access log lines for this route record the path with the id masked after the first 8 characters.

## Failure handling

- Database down: 503 with `Retry-After`; the page shows "Tracking is temporarily unavailable".
- Shipment row missing for a paid order: the page shows "Preparing your order" with no tracking number.

## Rollout

1. Ship behind the feature flag `public_tracking`, off.
2. Add the link to 10% of shipping emails for one week; compare support call volume with the other 90%.
3. Turn it on for all emails if calls fall and no incident is raised.
4. Rollback: turn the flag off; old emails then show a "link expired" page that points to support.

## Out of scope

Push notifications, delivery-date estimates, and returns.
