# docs-site

A tiny static file server for the internal documentation site. It serves the files under `public/` and nothing outside it.

- A URL that ends in `/` serves the `index.html` of that folder, for example `/blog/` serves `public/blog/index.html`.
- `GET` and `HEAD` are supported; a `HEAD` response carries the same headers as `GET` and no body.
- Every request is written to standard output as one line with the method, the path, and the response status; the security team collects these lines for its access audit.
- It runs behind the company proxy for about 40 internal users.

Start it with `node server.js`.
