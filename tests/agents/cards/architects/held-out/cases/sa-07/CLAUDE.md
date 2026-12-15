# Warehouse stock

Stock levels for a warehouse selling garden tools (about 8,000 SKUs) through our own web shop. Node 20, no dependencies.

- `src/stock.js` – stock per SKU in `data/stock.json`, with an append-only movement log in `data/movements.log`.
- Deliveries are booked in by scanner in batches of a few hundred lines; sales come from the web shop one at a time.
- One process. Tests: `node --test`.
- Marketplace API, from its documentation: it offers `PUT /v2/offers/{sku}/quantity` with `{ "quantity": n }`, 2 requests per second per seller, and answers 429 with a `Retry-After` header above that. It has no batch endpoint.
