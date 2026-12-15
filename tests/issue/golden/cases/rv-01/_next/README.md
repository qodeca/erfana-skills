# docs-portal

A small internal portal that serves team documents over HTTP.

- `GET /docs` lists documents.
- `GET /docs/:id` returns one document.
- `PUT /docs/:id` replaces the body (owner only); the old body is kept as a version.
- `GET /docs/:id/versions?page=1&size=10` lists saved versions, newest first. `page` starts at 1; `size` is at most 50.
- `GET /docs/:id/versions/:n` returns one saved version.
- `GET /docs/:id/attachments` lists the files attached to a document.
- `GET /docs/:id/attachment?name=<file>` downloads one attached file. Attachments live under `data/attachments/<document id>/`.

Requests carry the caller's session token in the `x-session` header. At most 200 versions are kept per document.

Run it with `npm start`; run the tests with `npm test`.
