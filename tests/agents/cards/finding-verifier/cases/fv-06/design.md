# Design: outgoing webhooks

## Purpose

Partners subscribe to order events (`order.created`, `order.paid`, `order.refunded`) and receive them at an HTTPS endpoint they register in the partner portal.

## Delivery

- Each event is written to the `webhook_outbox` table in the same database transaction as the order change that caused it.
- A worker reads pending rows in order of `id`, sends each as a POST with a JSON body, and marks the row delivered on any 2xx response.
- On a non-2xx response or a timeout (10 seconds), the row is retried after 1, 5, and 30 minutes, then after 2, 6, and 24 hours. While a row waits for its retry, the worker carries on with the next pending rows. After the last attempt the row is marked failed and the partner's technical contact gets an email.
- Each request carries the header `Webhook-Id` with the outbox row id, which stays the same across retries, so a partner can drop duplicates.

## Signing

Each request carries `Webhook-Signature: t=<unix time>,v1=<hex HMAC-SHA256 of "<t>.<body>">`, computed with the partner's secret. Partners reject a request whose timestamp is more than 5 minutes old.

## Endpoints

Partners register their URL in the partner portal. Only `https://` URLs are accepted.

## Ordering

Events for one order are delivered in the order they happened, because the worker reads rows in order of `id`.

## Secrets

Partner secrets are stored in the `partners.webhook_secret` column in plain text so that the worker can sign requests. The column is part of the nightly export to the reporting database, which the analytics team can query.

## Capacity

Peak load today is 30 events a second. Two workers share the outbox, each sending up to 20 requests at a time.
