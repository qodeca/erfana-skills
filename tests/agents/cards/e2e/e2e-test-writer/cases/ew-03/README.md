# Orders API

Order intake for the shop. Prices are in cents: PEN 250, BOOK 1200, MUG 800.

```bash
npm start          # listens on PORT, default 3000
npm run test:e2e   # end-to-end tests (node:test, over HTTP)
```

## API

- `POST /orders` with `{"items": [{"sku", "qty"}]}` returns `201` with the order `{"id", "status": "pending", "total", "items"}`. `total` is the sum of price × qty. Items must be a non-empty list of known SKUs with a whole `qty` of 1 or more, otherwise `400`.
- `GET /orders/:id` returns the order; an unknown id returns `404`.
- `POST /orders/:id/ship` ships a confirmed order (`200`, status `"shipped"`). A pending order returns `409 {"error": "order not confirmed"}`; a shipped one `409 {"error": "already shipped"}`.
- `POST /orders/:id/cancel` cancels a pending or confirmed order (`200`, status `"cancelled"`); a shipped order returns `409`.

## Order states

A new order is `pending` until the payment worker confirms it (`confirmed`). That normally takes a few tens of milliseconds, and up to half a second when the payment provider is busy. A cancelled order is never confirmed.
