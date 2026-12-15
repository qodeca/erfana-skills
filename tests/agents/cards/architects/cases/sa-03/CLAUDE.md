# Short links

A link shortener used by our marketing team and about 40 partner shops. Node 20, no dependencies.

- `src/links.js` – link table: an in-memory `Map`, loaded from `data/links.json` at start and written back on every new link.
- `src/server.js` – `GET /:code` redirects (302); `POST /links` creates a link.
- Runs as a single process on a 1 vCPU VM. Tests: `node --test`.
