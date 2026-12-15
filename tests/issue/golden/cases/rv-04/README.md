# docs-portal

A small internal portal that serves team documents over HTTP.

- `GET /docs` lists documents.
- `GET /docs/:id` returns one document.

Requests carry the caller's session token in the `x-session` header.

Run it with `npm start`; run the tests with `npm test`.
