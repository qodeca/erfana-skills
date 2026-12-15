# Price service

Product prices for the shop front (EUR).

```bash
npm start          # listens on PORT, default 3000
npm run test:e2e   # end-to-end tests (node:test, over HTTP)
```

## API

- `GET /products?maxPrice=<x>` lists products with a price at or below `maxPrice` (all products without it), cheapest first; equal prices are ordered by id.
- `GET /products/:id` returns `{"id", "name", "price", "currency": "EUR"}`, or `404`.
- `PUT /products/:id` with `{"price"}` sets a new price and returns the updated product. The price must be a number above 0 with at most 2 decimals, otherwise `400`. An unknown id returns `404`.

## Caching

`GET /products/:id` is served from a cache. An update clears the cached entry through the message bus; when the bus is busy a read can still return the old price for up to a second after the update.

## Starting data

p-1 Kettle 39.90, p-2 Toaster 24.50, p-3 Blender 59.00, p-4 Mixer 24.50.
