# Hosted payment page – notes from the provider's documentation

- We redirect the customer to the provider's page with an order reference and amount.
- When the payment succeeds, the provider sends `POST /payments/callback` with `{ "orderRef", "status": "succeeded", "paymentId" }` and an HMAC signature header.
- Callbacks are retried for up to 72 hours until we answer 2xx, so the same callback can arrive more than once.
- A customer can stay on the payment page for up to 30 minutes.
- Refunds are made through `POST /refunds` on the provider's API with the `paymentId`.
