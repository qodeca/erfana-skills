# catalog-api

Request handlers for the product catalog.

`GET /products` takes `page`, `size` (default 10) and `category`, and returns `{ items, page, pageSize, total, totalPages }`.

Run the tests with `npm test`.
