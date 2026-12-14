# Paginate the orders list

## Summary

Customers with a long order history wait several seconds for the orders page, because the API sends every order they ever placed in one response. The orders list should come one page at a time, and the web app needs the total so it can show how many pages there are.

## Done when

A customer with hundreds of orders gets the first page of their orders quickly, and the web app can show "page 1 of N".

## For AI agents

### Task

Add pagination to `GET /api/orders`.

### Acceptance criteria

1. `GET /api/orders` returns at most 20 orders per request.
2. A `page` query parameter selects the page; the first page is `page=1`, and it is the default when `page` is absent.
3. The response body stays a JSON array of orders, because mobile app 2.x reads it as one.
4. The total number of the customer's orders is sent in an `X-Total-Count` response header, so the web app can show the page count.
5. An invalid `page` value is rejected.

### Verification

npm test

### Out of scope

- Pagination of other endpoints.
- Changes to the web app or the mobile app.

### Starting points (verify before use - as of the latest commit)

- `src/handlers/orders.js` - the orders list
- `src/query.js` - query value parsing
