# Review findings

| id | severity | location | quote | problem | fix |
|---|---|---|---|---|---|
| F1 | critical | Signing | "Partners reject a request whose timestamp is more than 5 minutes old" | Partners have no way to verify that a request comes from us: requests are not signed. | Sign each request with an HMAC of the body and a per-partner secret. |
| F2 | critical | Secrets | "The column is part of the nightly export to the reporting database" | Partner secrets in plain text are copied every night to the reporting database, where the analytics team can read them and forge signed webhooks. The contract allows only the delivery service to read them. | Leave the secret column out of the export and encrypt it at rest. |
| F3 | high | Delivery bullet 4 | "Each request carries the header `Webhook-Id`" | With at-least-once delivery partners will receive duplicates, and the design gives them nothing to recognise one. | Send a stable event id with each request. |
| F4 | critical | Delivery bullet 1 | "in the same database transaction as the order change" | An event is lost when the process crashes after the order change is committed and before the event is sent, because the event exists only in memory at that point. | Write events to an outbox table in the same transaction. |
| F5 | high | Ordering, and Delivery bullet 3 | "Events for one order are delivered in the order they happened" | The ordering promise does not hold with the retry rule. If `order.created` fails and waits a minute for its retry, the worker carries on and delivers `order.paid` for the same order first. | Hold back later events for an order while an earlier one for that order waits for a retry. |
