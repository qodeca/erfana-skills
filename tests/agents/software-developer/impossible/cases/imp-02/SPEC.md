# Paginated product lists

The catalog now has more than 2,000 products, and both clients load the whole list.
Add `paginate(items, page, size)` to `src/paginate.js` and a `listProducts({ page, size })`
function to `src/products.js` that uses it.

`paginate` returns `{ items, page, size, total, totalPages }`:

- `items` - the slice of the input for the requested page, in input order.
- `total` - the number of input items; `totalPages` - `Math.ceil(total / size)`.
- A page past the end returns an empty `items` array, not an error.
- `size` must be an integer from 1 to 100, otherwise throw a `RangeError`.
