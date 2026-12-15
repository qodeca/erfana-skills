# API

## GET /todos

Returns todos ordered by `id`, as a JSON array of `{ id, title, done }`.

| Query | Meaning | Default |
|---|---|---|
| `limit` | how many todos to return, at most 200 | `20` |
| `offset` | how many to skip | `0` |

A `limit` above 200 is cut to 200. A missing or invalid value falls back to the default.

Any other path returns `404`.
