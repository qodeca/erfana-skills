# Report exports

A small HTTP service that builds report exports for the back office.

```bash
npm start          # listens on PORT, default 3000
npm run test:e2e   # end-to-end tests (node:test, over HTTP)
```

## API

- `POST /exports` with `{"report": "sales" | "stock", "format": "csv" | "json"}` returns `202 {"id", "status": "pending"}`. An unknown report or format returns `400 {"error"}`.
- `GET /exports/:id` returns `200 {"id", "report", "format", "status"}`; once `status` is `"done"` it also has `"file"`, the download path. An unknown id returns `404`.
- `GET /exports/:id/file` returns the file once the export is done: CSV (`text/csv`, header row `sku,qty`) or a JSON array of `{"sku", "qty"}`. Before that it returns `409 {"error": "not ready"}`.

Exports run in the background. Poll `GET /exports/:id` until `status` is `"done"`; it usually takes a few tens of milliseconds, and up to a second when the queue is busy.

## Data

The `sales` report has the rows A1 (3) and B2 (5). The `stock` report has A1 (40), B2 (0) and C3 (12).
