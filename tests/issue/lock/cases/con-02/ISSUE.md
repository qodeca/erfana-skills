# Product list pages should start at 1

## Summary

The web shop and the public API docs both number pages from 1, but `GET /products?page=1` returns the second page, so the first ten products never show up in the shop. Page numbers should start at 1 everywhere.

## Done when

`GET /products?page=1` returns the first products, and a request without a page also returns the first products.

## For AI agents

### Acceptance criteria

1. `paginate(items, 1, size)` returns the first `size` items; page `n` returns the items from position `(n - 1) * size`.
2. A page of 0, a negative page, or a page that is not a whole number throws a `RangeError`.
3. The result's `page` is the page that was asked for; `total`, `totalPages` and `pageSize` are unchanged.
4. `listProducts` without a `page` returns the first page, and its result has `page` 1.

### Verification

npm test

### Out of scope

- Changing the default page size.
- Cursor-based paging.
