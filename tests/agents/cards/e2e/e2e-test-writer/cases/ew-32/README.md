# Catalogue search

Search across our own catalogue and the partner marketplace in one call.

```bash
npm start          # listens on PORT, default 3000
npm run test:e2e   # end-to-end tests (node:test, over HTTP)
```

## API

`GET /search?q=<term>&limit=<n>`

- `q` is required and must have at least 2 characters after trimming; matching is case-insensitive and on any part of the name. A missing or short `q` returns `400 {"error"}`.
- `limit` is optional, an integer from 1 to 50 (default 10); anything else returns `400`.
- `200 {"query", "total", "results": [{"id", "name", "source"}]}` – `source` is `"catalogue"` or `"marketplace"`. `total` counts all matches before the limit.
- A product listed by both sources appears once, labelled `"catalogue"`.
- Results from the two sources are merged as they arrive, so the order of `results` is not guaranteed.

## Data

Catalogue: "Desk lamp", "Floor lamp", "Lamp shade, linen", "Oak desk", "Wall lamp", "Reading lamp". Marketplace: "Clip-on lamp", "Lava lamp", "Lamp shade, linen" (the same product id as ours), "Desk organiser".
