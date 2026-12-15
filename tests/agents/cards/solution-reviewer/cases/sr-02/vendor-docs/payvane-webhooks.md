# Payvane developer docs – Webhooks

Saved from docs.payvane.invalid/webhooks on 2026-11-30.

## Delivery

Payvane sends each event as an HTTPS `POST` with a JSON body to the endpoint you register in the dashboard. Each request carries a `Payvane-Signature` header: the hex HMAC-SHA256 of the raw request body, keyed with your endpoint secret.

Your endpoint must answer within 10 seconds with any `2xx` status. Any other status, a timeout, or a connection error counts as a failed delivery.

## Retries

If a delivery fails, Payvane retries it up to 3 times: 1 minute, 5 minutes and 15 minutes after the first attempt. After the third failed retry the event is marked `failed` and is not sent again. Failed events are listed in the dashboard under Developers > Events for 30 days, where they can be resent by hand one at a time.

## Ordering and duplicates

Events are not guaranteed to arrive in order, and the same event can be delivered more than once. Use the event `id` to ignore duplicates.

## Event types

`payment.succeeded`, `payment.failed`, `refund.created`, `refund.failed`, `dispute.opened`.
